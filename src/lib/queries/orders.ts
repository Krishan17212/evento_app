import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { eventInclude, toEventItem } from "@/lib/queries/events";
import { stripe } from "@/lib/stripe";

const buyerSelect = { select: { id: true, firstName: true, lastName: true, email: true } };

export const getNotifications = async (userId: string) => {
  const [sales, mine] = await Promise.all([
    prisma.order.findMany({
      where: { status: "paid", event: { organizerId: userId } },
      include: { buyer: buyerSelect, event: { select: { title: true } } },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.order.findMany({
      where: { buyerId: userId, status: "paid" },
      include: { event: { select: { title: true } } },
      orderBy: { createdAt: "desc" },
      take: 3,
    }),
  ]);

  return [
    ...sales.map((o) => ({
      id: `s-${o.id}`,
      kind: "sale" as const,
      text: `${o.buyer.firstName || "Someone"} bought ${o.quantity} × ${o.tierName} for ${o.event.title}`,
      href: "/dashboard/orders",
      at: o.createdAt,
    })),
    ...mine.map((o) => ({
      id: `t-${o.id}`,
      kind: "ticket" as const,
      text: `Your ticket for ${o.event.title} is confirmed`,
      href: "/tickets",
      at: o.createdAt,
    })),
  ]
    .sort((a, b) => +b.at - +a.at)
    .slice(0, 6);
};

export const getOrderForBuyer = async (orderId: string, userId: string) => {
  const order = await prisma.order.findFirst({
    where: { id: orderId, buyerId: userId },
    include: { event: { include: eventInclude } },
  });
  return order ? { ...order, event: toEventItem(order.event, true) } : null;
};

export const getMyTickets = async (userId: string) => {
  const orders = await prisma.order.findMany({
    where: { buyerId: userId, status: "paid" },
    include: { event: { include: eventInclude } },
    orderBy: { createdAt: "desc" },
  });
  // ticket holders can see the meeting link
  return orders.map((o) => ({ ...o, event: toEventItem(o.event, true) }));
};

const DAY = 864e5;

const dayKey = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d);

export const getDashboard = async (organizerId: string) => {
  const today = dayKey(new Date());
  const since = new Date(+new Date(`${today}T00:00:00+05:30`) - 13 * DAY);
  const before = new Date(+since - 14 * DAY);
  const paid: Prisma.OrderWhereInput = { status: "paid", event: { organizerId } };

  const [totals, views, recentRows, previous, byTier, recent] = await Promise.all([
    prisma.order.aggregate({ where: paid, _sum: { totalAmount: true, quantity: true }, _count: true }),
    prisma.event.aggregate({ where: { organizerId }, _sum: { views: true } }),
    prisma.order.findMany({ where: { ...paid, createdAt: { gte: since } }, select: { createdAt: true, totalAmount: true, quantity: true } }),
    prisma.order.aggregate({ where: { ...paid, createdAt: { gte: before, lt: since } }, _sum: { totalAmount: true } }),
    prisma.order.groupBy({ by: ["tierName"], where: paid, _sum: { quantity: true }, orderBy: { _sum: { quantity: "desc" } } }),
    prisma.order.findMany({
      where: { event: { organizerId } },
      include: { buyer: buyerSelect, event: { select: { id: true, title: true } } },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
  ]);

  const days = Array.from({ length: 14 }, (_, i) => {
    const key = dayKey(new Date(+since + i * DAY + 12 * 36e5));
    const rows = recentRows.filter((r) => dayKey(r.createdAt) === key);
    return { key, total: rows.reduce((s, r) => s + r.totalAmount, 0), tickets: rows.reduce((s, r) => s + r.quantity, 0) };
  });
  const last14 = days.reduce((s, d) => s + d.total, 0);
  const prev = previous._sum.totalAmount || 0;

  let payout: { available: number; pending: number } | null = null;
  try {
    const balance = await stripe.balance.retrieve();
    const sum = (list: { amount: number; currency: string }[]) =>
      list.filter((b) => b.currency === "usd").reduce((s, b) => s + b.amount, 0) / 100;
    payout = { available: sum(balance.available), pending: sum(balance.pending) };
  } catch (error: any) {
    payout = null;
  }

  const totalViews = views._sum.views || 0;
  return {
    revenue: totals._sum.totalAmount || 0,
    tickets: totals._sum.quantity || 0,
    orders: totals._count,
    views: totalViews,
    conversion: totalViews ? (totals._count / totalViews) * 100 : 0,
    days,
    last14,
    change: prev ? ((last14 - prev) / prev) * 100 : null,
    byTier: byTier.map((t) => ({ name: t.tierName, tickets: t._sum.quantity || 0 })),
    recent,
    payout,
  };
};

type OrderFilters = { organizerId: string; eventId?: string; status?: string; q?: string };

export const getOrganizerOrders = async ({ organizerId, eventId, status, q }: OrderFilters) => {
  const where: Prisma.OrderWhereInput = { event: { organizerId } };
  if (eventId && eventId !== "all") where.eventId = eventId;
  if (status === "paid") Object.assign(where, { status: "paid", checkedInAt: null });
  if (status === "checked_in") Object.assign(where, { status: "paid", checkedInAt: { not: null } });
  if (status === "refunded") where.status = "refunded";
  if (q?.trim()) {
    const contains = { contains: q.trim(), mode: "insensitive" as const };
    where.OR = [
      { ticketCode: contains },
      { buyer: { firstName: contains } },
      { buyer: { lastName: contains } },
      { buyer: { email: contains } },
    ];
  }

  return prisma.order.findMany({
    where,
    include: { buyer: buyerSelect, event: { select: { id: true, title: true, timezone: true } } },
    orderBy: { createdAt: "desc" },
  });
};

export const getAttendees = async (eventId: string, organizerId: string) => {
  const event = await prisma.event.findFirst({
    where: { id: eventId, organizerId },
    select: { id: true, title: true, startDateTime: true, timezone: true, isOnline: true, city: true, location: true },
  });
  if (!event) return null;
  const attendees = await prisma.order.findMany({
    where: { eventId, status: "paid" },
    include: { buyer: buyerSelect },
    orderBy: { createdAt: "desc" },
  });
  return { event, attendees };
};
