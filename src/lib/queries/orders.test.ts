import { beforeEach, describe, expect, it, vi } from "vitest";

const prisma = {
  order: { findMany: vi.fn(), findFirst: vi.fn(), aggregate: vi.fn(), groupBy: vi.fn() },
  event: { findFirst: vi.fn(), aggregate: vi.fn() },
};

const stripe = { balance: { retrieve: vi.fn() } };

vi.mock("server-only", () => ({}));
vi.mock("@/lib/prisma", () => ({ prisma }));
vi.mock("@/lib/stripe", () => ({ stripe }));

const { getAttendees, getDashboard, getOrganizerOrders } = await import("@/lib/queries/orders");

const whereOf = () => prisma.order.findMany.mock.calls[0][0].where;

beforeEach(() => {
  vi.clearAllMocks();
  prisma.order.findMany.mockResolvedValue([]);
});

describe("getOrganizerOrders", () => {
  it("only looks at orders for the organizer's events", async () => {
    await getOrganizerOrders({ organizerId: "u1" });
    expect(whereOf()).toEqual({ event: { organizerId: "u1" } });
  });

  it("filters by event unless it is all", async () => {
    await getOrganizerOrders({ organizerId: "u1", eventId: "e1" });
    expect(whereOf().eventId).toBe("e1");
    prisma.order.findMany.mockClear();
    await getOrganizerOrders({ organizerId: "u1", eventId: "all" });
    expect(whereOf().eventId).toBeUndefined();
  });

  it("maps the status filters", async () => {
    await getOrganizerOrders({ organizerId: "u1", status: "paid" });
    expect(whereOf()).toMatchObject({ status: "paid", checkedInAt: null });
    prisma.order.findMany.mockClear();
    await getOrganizerOrders({ organizerId: "u1", status: "checked_in" });
    expect(whereOf()).toMatchObject({ status: "paid", checkedInAt: { not: null } });
    prisma.order.findMany.mockClear();
    await getOrganizerOrders({ organizerId: "u1", status: "refunded" });
    expect(whereOf().status).toBe("refunded");
  });

  it("searches ticket code, name and email", async () => {
    await getOrganizerOrders({ organizerId: "u1", q: " ann " });
    const { OR } = whereOf();
    expect(OR).toHaveLength(4);
    expect(OR[0]).toEqual({ ticketCode: { contains: "ann", mode: "insensitive" } });
  });

  it("skips the search when it is blank", async () => {
    await getOrganizerOrders({ organizerId: "u1", q: "   " });
    expect(whereOf().OR).toBeUndefined();
  });
});

describe("getAttendees", () => {
  it("returns nothing for an event the user does not own", async () => {
    prisma.event.findFirst.mockResolvedValue(null);
    expect(await getAttendees("e1", "u2")).toBeNull();
    expect(prisma.order.findMany).not.toHaveBeenCalled();
  });

  it("lists paid orders for the event", async () => {
    prisma.event.findFirst.mockResolvedValue({ id: "e1", title: "Jazz night" });
    prisma.order.findMany.mockResolvedValue([{ id: "o1" }]);
    const res = await getAttendees("e1", "u1");
    expect(res?.attendees).toEqual([{ id: "o1" }]);
    expect(whereOf()).toEqual({ eventId: "e1", status: "paid" });
  });
});

describe("getDashboard", () => {
  const setup = (last: number, previous: number, views: number, orders = 2) => {
    prisma.order.aggregate
      .mockResolvedValueOnce({ _sum: { totalAmount: last, quantity: 5 }, _count: orders })
      .mockResolvedValueOnce({ _sum: { totalAmount: previous } });
    prisma.event.aggregate.mockResolvedValue({ _sum: { views } });
    prisma.order.groupBy.mockResolvedValue([{ tierName: "VIP", _sum: { quantity: 3 } }]);
    prisma.order.findMany.mockResolvedValue([]);
  };

  beforeEach(() => {
    stripe.balance.retrieve.mockResolvedValue({
      available: [{ amount: 12050, currency: "usd" }, { amount: 900, currency: "eur" }],
      pending: [{ amount: 500, currency: "usd" }],
    });
  });

  it("returns totals, conversion and tier sales", async () => {
    setup(100, 0, 50);
    const res = await getDashboard("u1");
    expect(res.revenue).toBe(100);
    expect(res.tickets).toBe(5);
    expect(res.orders).toBe(2);
    expect(res.conversion).toBe(4);
    expect(res.byTier).toEqual([{ name: "VIP", tickets: 3 }]);
  });

  it("builds 14 days with no sales", async () => {
    setup(0, 0, 0);
    const res = await getDashboard("u1");
    expect(res.days).toHaveLength(14);
    expect(res.last14).toBe(0);
    expect(res.conversion).toBe(0);
  });

  it("has no change figure without earlier sales", async () => {
    setup(0, 0, 10);
    expect((await getDashboard("u1")).change).toBeNull();
  });

  it("adds up usd balances only, in dollars", async () => {
    setup(0, 0, 0);
    const res = await getDashboard("u1");
    expect(res.payout).toEqual({ available: 120.5, pending: 5 });
  });

  it("still loads when stripe fails", async () => {
    setup(0, 0, 0);
    stripe.balance.retrieve.mockRejectedValue(new Error("no key"));
    expect((await getDashboard("u1")).payout).toBeNull();
  });
});
