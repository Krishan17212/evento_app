import { beforeEach, describe, expect, it, vi } from "vitest";

const prisma = {
  event: { findUnique: vi.fn(), findFirst: vi.fn(), update: vi.fn() },
  order: { findFirst: vi.fn(), update: vi.fn() },
  user: { findFirst: vi.fn() },
  tier: { updateMany: vi.fn() },
  $transaction: vi.fn(),
};

const stripe = { refunds: { create: vi.fn() }, checkout: { sessions: { create: vi.fn() } } };
const getCurrentUser = vi.fn();
const placeOrder = vi.fn();

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma }));
vi.mock("@/lib/stripe", () => ({ stripe }));
vi.mock("@/lib/session", () => ({ getCurrentUser }));
vi.mock("@/lib/orders", () => ({ placeOrder }));

const { checkInTicket, registerFree, requestRefund, toggleCheckIn, transferTicket } = await import("@/lib/actions/order.actions");

const user = { id: "u1", email: "me@example.com" };
const future = (hours: number) => new Date(Date.now() + hours * 36e5);

const event = (tierPrice = 0) => ({
  id: "e1",
  status: "published",
  endDateTime: future(48),
  tiers: [{ id: "t1", name: "General", price: tierPrice, quantity: 10, sold: 4 }],
  promoCodes: [],
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  getCurrentUser.mockResolvedValue(user);
});

describe("registerFree", () => {
  const params = { eventId: "e1", tierId: "t1", quantity: 2 };

  it("needs a signed in user", async () => {
    getCurrentUser.mockResolvedValue(null);
    const res = await registerFree(params);
    expect(res).toEqual({ success: false, message: "Please sign in first" });
  });

  it("places a free order", async () => {
    prisma.event.findUnique.mockResolvedValue(event(0));
    placeOrder.mockResolvedValue({ id: "o1" });
    const res = await registerFree(params);
    expect(res).toEqual({ success: true, data: { orderId: "o1" } });
    expect(placeOrder).toHaveBeenCalledWith(expect.objectContaining({ buyerId: "u1", quantity: 2, totalAmount: 0 }));
  });

  it("rejects a paid ticket", async () => {
    prisma.event.findUnique.mockResolvedValue(event(25));
    const res = await registerFree(params);
    expect(res).toEqual({ success: false, message: "This ticket isn't free" });
    expect(placeOrder).not.toHaveBeenCalled();
  });

  it("only allows 1 to 10 tickets", async () => {
    prisma.event.findUnique.mockResolvedValue(event(0));
    const res = await registerFree({ ...params, quantity: 11 });
    expect(res).toEqual({ success: false, message: "You can book 1 to 10 tickets at a time" });
  });

  it("says how many are left", async () => {
    prisma.event.findUnique.mockResolvedValue(event(0));
    const res = await registerFree({ ...params, quantity: 7 });
    expect(res).toEqual({ success: false, message: "Only 6 left for General" });
  });

  it("rejects an event that has ended", async () => {
    prisma.event.findUnique.mockResolvedValue({ ...event(0), endDateTime: future(-1) });
    const res = await registerFree(params);
    expect(res).toEqual({ success: false, message: "This event has ended" });
  });
});

describe("requestRefund", () => {
  const order = (refundPolicy: string, hours: number, extra = {}) => ({
    id: "o1",
    totalAmount: 40,
    paymentIntent: "pi_1",
    tierId: "t1",
    eventId: "e1",
    quantity: 2,
    checkedInAt: null,
    event: { refundPolicy, startDateTime: future(hours) },
    ...extra,
  });

  it("refunds when the policy allows it", async () => {
    prisma.order.findFirst.mockResolvedValue(order("24h", 72));
    const res = await requestRefund("o1");
    expect(res).toEqual({ success: true, data: { amount: 40 } });
    expect(stripe.refunds.create).toHaveBeenCalledWith({ payment_intent: "pi_1" });
    expect(prisma.$transaction).toHaveBeenCalled();
  });

  it("blocks refunds on a no refund event", async () => {
    prisma.order.findFirst.mockResolvedValue(order("none", 500));
    const res = await requestRefund("o1");
    expect(res).toEqual({ success: false, message: "This event doesn't offer refunds" });
    expect(stripe.refunds.create).not.toHaveBeenCalled();
  });

  it("blocks refunds inside the 7 day window", async () => {
    prisma.order.findFirst.mockResolvedValue(order("7d", 100));
    const res = await requestRefund("o1");
    expect(res).toEqual({ success: false, message: "Refunds closed 7 days before the event" });
  });

  it("blocks refunds inside the 24 hour window", async () => {
    prisma.order.findFirst.mockResolvedValue(order("24h", 5));
    const res = await requestRefund("o1");
    expect(res).toEqual({ success: false, message: "Refunds closed 24 hours before the event" });
  });

  it("blocks refunds on a used ticket", async () => {
    prisma.order.findFirst.mockResolvedValue(order("24h", 72, { checkedInAt: new Date() }));
    const res = await requestRefund("o1");
    expect(res).toEqual({ success: false, message: "This ticket was already used" });
  });

  it("skips Stripe for a free order", async () => {
    prisma.order.findFirst.mockResolvedValue(order("24h", 72, { totalAmount: 0, paymentIntent: "" }));
    const res = await requestRefund("o1");
    expect(res.success).toBe(true);
    expect(stripe.refunds.create).not.toHaveBeenCalled();
  });
});

describe("transferTicket", () => {
  it("needs a valid email", async () => {
    const res = await transferTicket("o1", "not-an-email");
    expect(res).toEqual({ success: false, message: "Enter a valid email" });
  });

  it("won't send a ticket to yourself", async () => {
    const res = await transferTicket("o1", " ME@example.com ");
    expect(res).toEqual({ success: false, message: "That's your own email" });
  });

  it("needs an existing account", async () => {
    prisma.order.findFirst.mockResolvedValue({ id: "o1", checkedInAt: null });
    prisma.user.findFirst.mockResolvedValue(null);
    const res = await transferTicket("o1", "friend@example.com");
    expect(res.success).toBe(false);
    expect(prisma.order.update).not.toHaveBeenCalled();
  });

  it("moves the ticket to the friend with a new code", async () => {
    prisma.order.findFirst.mockResolvedValue({ id: "o1", checkedInAt: null });
    prisma.user.findFirst.mockResolvedValue({ id: "u2" });
    const res = await transferTicket("o1", "Friend@Example.com");
    expect(res).toEqual({ success: true, data: { email: "friend@example.com" } });
    expect(prisma.order.update).toHaveBeenCalledWith({
      where: { id: "o1" },
      data: { buyerId: "u2", ticketCode: expect.any(String) },
    });
  });
});

describe("checkInTicket", () => {
  const ticket = (extra = {}) => ({
    id: "o1",
    tierName: "General",
    quantity: 2,
    status: "paid",
    checkedInAt: null,
    buyer: { firstName: "Asha", lastName: "Rao", email: "asha@example.com" },
    ...extra,
  });

  it("only works for the organizer", async () => {
    prisma.event.findFirst.mockResolvedValue(null);
    const res = await checkInTicket("e1", "ABC123");
    expect(res).toEqual({ success: false, message: "Event not found" });
  });

  it("says when there is no ticket for the code", async () => {
    prisma.event.findFirst.mockResolvedValue({ id: "e1" });
    prisma.order.findFirst.mockResolvedValue(null);
    const res = await checkInTicket("e1", " abc123 ");
    expect(res).toEqual({ success: true, data: { kind: "bad", message: 'No ticket found for "ABC123"' } });
  });

  it("checks in a valid ticket", async () => {
    prisma.event.findFirst.mockResolvedValue({ id: "e1" });
    prisma.order.findFirst.mockResolvedValue(ticket());
    const res = await checkInTicket("e1", "abc123");
    expect(res.success && res.data.kind).toBe("ok");
    expect(prisma.order.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { eventId: "e1", ticketCode: "ABC123" } }));
    expect(prisma.order.update).toHaveBeenCalledTimes(1);
  });

  it("flags a ticket that was already scanned", async () => {
    prisma.event.findFirst.mockResolvedValue({ id: "e1" });
    prisma.order.findFirst.mockResolvedValue(ticket({ checkedInAt: new Date() }));
    const res = await checkInTicket("e1", "abc123");
    expect(res.success && res.data.kind).toBe("dup");
    expect(prisma.order.update).not.toHaveBeenCalled();
  });

  it("rejects a refunded ticket", async () => {
    prisma.event.findFirst.mockResolvedValue({ id: "e1" });
    prisma.order.findFirst.mockResolvedValue(ticket({ status: "refunded" }));
    const res = await checkInTicket("e1", "abc123");
    expect(res.success && res.data.kind).toBe("bad");
    expect(prisma.order.update).not.toHaveBeenCalled();
  });
});

describe("toggleCheckIn", () => {
  it("checks a ticket in", async () => {
    prisma.order.findFirst.mockResolvedValue({ id: "o1", checkedInAt: null });
    const res = await toggleCheckIn("o1");
    expect(res).toEqual({ success: true, data: { checkedIn: true } });
  });

  it("undoes a check in", async () => {
    prisma.order.findFirst.mockResolvedValue({ id: "o1", checkedInAt: new Date() });
    const res = await toggleCheckIn("o1");
    expect(res).toEqual({ success: true, data: { checkedIn: false } });
    expect(prisma.order.update).toHaveBeenCalledWith({ where: { id: "o1" }, data: { checkedInAt: null } });
  });

  it("rejects an order the organizer doesn't own", async () => {
    prisma.order.findFirst.mockResolvedValue(null);
    const res = await toggleCheckIn("o9");
    expect(res).toEqual({ success: false, message: "Ticket not found" });
  });
});
