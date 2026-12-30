import { beforeEach, describe, expect, it, vi } from "vitest";

const prisma = {
  order: { findMany: vi.fn(), findFirst: vi.fn() },
  event: { findFirst: vi.fn() },
};

vi.mock("server-only", () => ({}));
vi.mock("@/lib/prisma", () => ({ prisma }));
vi.mock("@/lib/stripe", () => ({ stripe: { balance: { retrieve: vi.fn() } } }));

const { getAttendees, getOrganizerOrders } = await import("@/lib/queries/orders");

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
