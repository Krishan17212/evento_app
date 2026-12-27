import { beforeEach, describe, expect, it, vi } from "vitest";

const tx = {
  order: { create: vi.fn() },
  tier: { update: vi.fn() },
  event: { update: vi.fn() },
};

const prisma = {
  $transaction: vi.fn((fn: (t: typeof tx) => unknown) => fn(tx)),
  order: { findUnique: vi.fn() },
};

const stripe = { checkout: { sessions: { retrieve: vi.fn() } } };

vi.mock("server-only", () => ({}));
vi.mock("@/lib/prisma", () => ({ prisma }));
vi.mock("@/lib/stripe", () => ({ stripe }));

const { fulfillCheckout, placeOrder } = await import("@/lib/orders");

const data = {
  eventId: "e1",
  buyerId: "u1",
  tierId: "t1",
  tierName: "General",
  quantity: 2,
  unitPrice: 20,
  discount: 0,
  totalAmount: 40,
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("placeOrder", () => {
  it("creates the order and moves the sold counters", async () => {
    tx.order.create.mockResolvedValue({ id: "o1" });
    const order = await placeOrder(data);

    expect(order).toEqual({ id: "o1" });
    expect(tx.order.create.mock.calls[0][0].data.ticketCode).toMatch(/^EVT-/);
    expect(tx.tier.update).toHaveBeenCalledWith({
      where: { id: "t1" },
      data: { sold: { increment: 2 } },
    });
    expect(tx.event.update).toHaveBeenCalledWith({
      where: { id: "e1" },
      data: { soldCount: { increment: 2 } },
    });
  });

  it("saves an empty promo code when there is none", async () => {
    tx.order.create.mockResolvedValue({ id: "o1" });
    await placeOrder(data);
    expect(tx.order.create.mock.calls[0][0].data.promoCode).toBe("");
  });
});

describe("fulfillCheckout", () => {
  const session = {
    id: "cs_1",
    payment_status: "paid",
    payment_intent: "pi_1",
    amount_total: 4000,
    metadata: {
      eventId: "e1",
      buyerId: "u1",
      tierId: "t1",
      tierName: "General",
      quantity: "2",
      unitPrice: "20",
    },
  };

  it("returns the order that already exists", async () => {
    prisma.order.findUnique.mockResolvedValue({ id: "o1" });
    expect(await fulfillCheckout("cs_1")).toEqual({ id: "o1" });
    expect(stripe.checkout.sessions.retrieve).not.toHaveBeenCalled();
  });

  it("does nothing for an unpaid session", async () => {
    prisma.order.findUnique.mockResolvedValue(null);
    stripe.checkout.sessions.retrieve.mockResolvedValue({ ...session, payment_status: "unpaid" });
    expect(await fulfillCheckout("cs_1")).toBeNull();
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("turns a paid session into an order", async () => {
    prisma.order.findUnique.mockResolvedValue(null);
    stripe.checkout.sessions.retrieve.mockResolvedValue(session);
    tx.order.create.mockResolvedValue({ id: "o2" });

    expect(await fulfillCheckout("cs_1")).toEqual({ id: "o2" });
    const created = tx.order.create.mock.calls[0][0].data;
    expect(created.totalAmount).toBe(40);
    expect(created.quantity).toBe(2);
    expect(created.stripeId).toBe("cs_1");
  });

  it("returns the other order when both callers race", async () => {
    prisma.order.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: "o3" });
    stripe.checkout.sessions.retrieve.mockResolvedValue(session);
    tx.order.create.mockRejectedValue({ code: "P2002" });

    expect(await fulfillCheckout("cs_1")).toEqual({ id: "o3" });
  });

  it("passes other errors on", async () => {
    prisma.order.findUnique.mockResolvedValue(null);
    stripe.checkout.sessions.retrieve.mockResolvedValue(session);
    tx.order.create.mockRejectedValue(new Error("db down"));

    await expect(fulfillCheckout("cs_1")).rejects.toThrow("db down");
  });
});
