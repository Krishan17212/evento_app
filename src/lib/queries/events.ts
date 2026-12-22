import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { DEFAULT_CATEGORIES, PAGE_SIZE } from "@/lib/constants";
import { utcToZonedInput, zonedToUtc } from "@/lib/utils";
import type { EventFormValues } from "@/lib/validator";
import type { AgendaItem, EventItem } from "@/types";

const DAY = 864e5;
const TZ = "Asia/Kolkata";

export const eventInclude = {
  organizer: { select: { id: true, firstName: true, lastName: true, photo: true } },
  category: { select: { id: true, name: true } },
  tiers: { orderBy: { position: "asc" } },
} satisfies Prisma.EventInclude;

type EventRow = Prisma.EventGetPayload<{ include: typeof eventInclude }>;

// The meeting link only goes to the organizer and ticket holders
export const toEventItem = (event: EventRow, keepPrivate = false): EventItem => {
  const { meetingUrl, organizerId, categoryId, createdAt, updatedAt, ...rest } = event;
  return {
    ...rest,
    agenda: (event.agenda as AgendaItem[]) || [],
    ...(keepPrivate ? { meetingUrl } : {}),
  };
};

const listed = (): Prisma.EventWhereInput => ({
  status: "published",
  visibility: "public",
  endDateTime: { gte: new Date() },
});

export const getCategories = async () => {
  let categories = await prisma.category.findMany({ orderBy: { name: "asc" } });
  if (!categories.length) {
    await prisma.category.createMany({ data: DEFAULT_CATEGORIES.map((name) => ({ name })), skipDuplicates: true });
    categories = await prisma.category.findMany({ orderBy: { name: "asc" } });
  }
  return categories;
};

// Day boundaries are worked out in IST, where most events are
const dateRange = (date?: string): Prisma.DateTimeFilter | null => {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
  const start = zonedToUtc(`${today}T00:00`, TZ);
  if (date === "today") return { gte: start, lt: new Date(+start + DAY) };
  if (date === "weekend") {
    const dow = new Date(`${today}T00:00:00Z`).getUTCDay();
    const sat = new Date(+start + (dow === 0 ? -1 : 6 - dow) * DAY);
    return { gte: sat, lt: new Date(+sat + 2 * DAY) };
  }
  if (date === "month") {
    const [y, m] = today.split("-").map(Number);
    const next = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, "0")}-01`;
    return { lt: zonedToUtc(`${next}T00:00`, TZ) };
  }
  return null;
};

type EventFilters = {
  q?: string;
  category?: string;
  date?: string;
  price?: string;
  mode?: string;
  city?: string;
  sort?: string;
  page?: number;
};

export const getEvents = async (filters: EventFilters) => {
  const page = Math.max(1, filters.page || 1);
  const where: Prisma.EventWhereInput = listed();

  if (filters.q?.trim()) {
    const contains = { contains: filters.q.trim(), mode: "insensitive" as const };
    where.OR = [{ title: contains }, { city: contains }, { location: contains }, { description: contains }];
  }
  if (filters.category && filters.category !== "all") where.category = { name: filters.category };
  const range = dateRange(filters.date);
  if (range) where.startDateTime = range;
  if (filters.price === "free") where.isFree = true;
  if (filters.price === "paid") where.isFree = false;
  if (filters.mode === "online") where.isOnline = true;
  if (filters.mode === "venue") where.isOnline = false;
  if (filters.city && filters.city !== "all") where.city = { endsWith: filters.city, mode: "insensitive" };

  const orderBy: Record<string, Prisma.EventOrderByWithRelationInput[]> = {
    date: [{ startDateTime: "asc" }],
    popular: [{ soldCount: "desc" }, { startDateTime: "asc" }],
    low: [{ minPrice: "asc" }, { startDateTime: "asc" }],
    high: [{ minPrice: "desc" }, { startDateTime: "asc" }],
  };

  const [events, total] = await Promise.all([
    prisma.event.findMany({
      where,
      include: eventInclude,
      orderBy: orderBy[filters.sort || "date"] || orderBy.date,
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.event.count({ where }),
  ]);

  return { data: events.map((e) => toEventItem(e)), total, totalPages: Math.ceil(total / PAGE_SIZE) };
};

export const getCities = async () => {
  const rows = await prisma.event.findMany({
    where: { ...listed(), isOnline: false },
    select: { city: true },
    distinct: ["city"],
  });
  return [...new Set(rows.map((r) => r.city.split(",").pop()?.trim() || r.city))].filter(Boolean).sort();
};

export const getEventById = async (id: string, viewerId?: string, countView = false) => {
  const event = await prisma.event.findUnique({ where: { id }, include: eventInclude });
  if (!event) return null;

  const isOrganizer = !!viewerId && event.organizerId === viewerId;
  if (event.status === "draft" && !isOrganizer) return null;

  if (countView && !isOrganizer) await prisma.event.update({ where: { id }, data: { views: { increment: 1 } } });

  const [ticket, saved, waiting] = viewerId
    ? await Promise.all([
        prisma.order.findFirst({ where: { eventId: id, buyerId: viewerId, status: "paid" }, select: { id: true } }),
        prisma.savedEvent.findUnique({ where: { userId_eventId: { userId: viewerId, eventId: id } } }),
        prisma.waitlistEntry.findUnique({ where: { userId_eventId: { userId: viewerId, eventId: id } } }),
      ])
    : [null, null, null];

  return {
    event: toEventItem(event, isOrganizer || !!ticket),
    isOrganizer,
    hasTicket: !!ticket,
    isSaved: !!saved,
    onWaitlist: !!waiting,
  };
};

export const getRelatedEvents = async (event: EventItem) => {
  const same = await prisma.event.findMany({
    where: { ...listed(), id: { not: event.id }, categoryId: event.category?.id },
    include: eventInclude,
    orderBy: { startDateTime: "asc" },
    take: 3,
  });
  const more =
    same.length < 3
      ? await prisma.event.findMany({
          where: { ...listed(), id: { notIn: [event.id, ...same.map((e) => e.id)] } },
          include: eventInclude,
          orderBy: { startDateTime: "asc" },
          take: 3 - same.length,
        })
      : [];
  return [...same, ...more].map((e) => toEventItem(e));
};

export const getSavedEvents = async (userId: string) => {
  const rows = await prisma.savedEvent.findMany({
    where: { userId, event: { status: "published" } },
    include: { event: { include: eventInclude } },
    orderBy: { event: { startDateTime: "asc" } },
  });
  return rows.map((r) => toEventItem(r.event));
};

export const getSavedIds = async (userId?: string) => {
  if (!userId) return [];
  const rows = await prisma.savedEvent.findMany({ where: { userId }, select: { eventId: true } });
  return rows.map((r) => r.eventId);
};

export const getMyEvents = async (userId: string) => {
  const events = await prisma.event.findMany({
    where: { organizerId: userId },
    include: eventInclude,
    orderBy: { startDateTime: "desc" },
  });
  return events.map((e) => toEventItem(e, true));
};

export const getEventForEdit = async (id: string, userId: string) => {
  const e = await prisma.event.findFirst({
    where: { id, organizerId: userId },
    include: { tiers: { orderBy: { position: "asc" } }, promoCodes: true },
  });
  if (!e) return null;

  const values: EventFormValues = {
    title: e.title,
    categoryId: e.categoryId || "",
    description: e.description,
    imageUrl: e.imageUrl,
    isOnline: e.isOnline,
    location: e.location,
    city: e.city,
    meetingUrl: e.meetingUrl,
    startDateTime: utcToZonedInput(e.startDateTime, e.timezone),
    endDateTime: utcToZonedInput(e.endDateTime, e.timezone),
    timezone: e.timezone,
    agenda: ((e.agenda as AgendaItem[]) || []).map((a) => ({ time: a.time, title: a.title, host: a.host || "" })),
    isFree: e.isFree,
    tiers: e.tiers.map((t) => ({ id: t.id, name: t.name, price: String(t.price), quantity: String(t.quantity) })),
    promoCodes: e.promoCodes.map((p) => ({ code: p.code, percentOff: String(p.percentOff) })),
    refundPolicy: e.refundPolicy as EventFormValues["refundPolicy"],
    showRemaining: e.showRemaining,
    visibility: e.visibility as EventFormValues["visibility"],
  };

  return { values, status: e.status, sold: Object.fromEntries(e.tiers.map((t) => [t.id, t.sold])) as Record<string, number> };
};

export const getStats = async () => {
  const [events, tickets, cities, featured] = await Promise.all([
    prisma.event.count({ where: { status: "published" } }),
    prisma.event.aggregate({ _sum: { soldCount: true } }),
    getCities(),
    prisma.event.findFirst({ where: listed(), include: eventInclude, orderBy: [{ soldCount: "desc" }, { startDateTime: "asc" }] }),
  ]);
  return { events, tickets: tickets._sum.soldCount || 0, cities: cities.length, featured: featured ? toEventItem(featured) : null };
};
