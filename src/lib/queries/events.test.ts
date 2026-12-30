import { beforeEach, describe, expect, it, vi } from "vitest";

const prisma = {
  event: { findMany: vi.fn(), count: vi.fn() },
};

vi.mock("server-only", () => ({}));
vi.mock("@/lib/prisma", () => ({ prisma }));

const { getEvents, toEventItem } = await import("@/lib/queries/events");

const row = {
  id: "e1",
  title: "Jazz night",
  meetingUrl: "https://meet.example.com/abc",
  organizerId: "u1",
  categoryId: "c1",
  createdAt: new Date(),
  updatedAt: new Date(),
  agenda: null,
  status: "published",
  tiers: [],
} as any;

beforeEach(() => {
  vi.clearAllMocks();
  prisma.event.findMany.mockResolvedValue([]);
  prisma.event.count.mockResolvedValue(0);
});

describe("toEventItem", () => {
  it("keeps the meeting link private by default", () => {
    const item = toEventItem(row) as any;
    expect(item.meetingUrl).toBeUndefined();
    expect(item.organizerId).toBeUndefined();
    expect(item.agenda).toEqual([]);
  });

  it("keeps the meeting link when asked to", () => {
    const item = toEventItem(row, true) as any;
    expect(item.meetingUrl).toBe("https://meet.example.com/abc");
  });
});

describe("getEvents", () => {
  it("only lists published public events that have not ended", async () => {
    await getEvents({});
    const { where } = prisma.event.findMany.mock.calls[0][0];
    expect(where.status).toBe("published");
    expect(where.visibility).toBe("public");
    expect(where.endDateTime.gte).toBeInstanceOf(Date);
  });

  it("searches title, city, location and description", async () => {
    await getEvents({ q: "  jazz " });
    const { where } = prisma.event.findMany.mock.calls[0][0];
    expect(where.OR).toHaveLength(4);
    expect(where.OR[0]).toEqual({ title: { contains: "jazz", mode: "insensitive" } });
  });

  it("applies the price, mode and category filters", async () => {
    await getEvents({ price: "free", mode: "online", category: "Music" });
    const { where } = prisma.event.findMany.mock.calls[0][0];
    expect(where.isFree).toBe(true);
    expect(where.isOnline).toBe(true);
    expect(where.category).toEqual({ name: "Music" });
  });

  it("ignores the all option for category and city", async () => {
    await getEvents({ category: "all", city: "all" });
    const { where } = prisma.event.findMany.mock.calls[0][0];
    expect(where.category).toBeUndefined();
    expect(where.city).toBeUndefined();
  });

  it("sorts by popularity and falls back to date", async () => {
    await getEvents({ sort: "popular" });
    expect(prisma.event.findMany.mock.calls[0][0].orderBy[0]).toEqual({ soldCount: "desc" });
    await getEvents({ sort: "nope" });
    expect(prisma.event.findMany.mock.calls[1][0].orderBy).toEqual([{ startDateTime: "asc" }]);
  });

  it("pages the results and counts the total pages", async () => {
    prisma.event.count.mockResolvedValue(13);
    const res = await getEvents({ page: 3 });
    const args = prisma.event.findMany.mock.calls[0][0];
    expect(args.skip).toBe(12);
    expect(args.take).toBe(6);
    expect(res.totalPages).toBe(3);
  });

  it("treats a bad page number as the first page", async () => {
    await getEvents({ page: -4 });
    expect(prisma.event.findMany.mock.calls[0][0].skip).toBe(0);
  });
});
