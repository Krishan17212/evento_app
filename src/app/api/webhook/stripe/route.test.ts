import { beforeEach, describe, expect, it, vi } from "vitest";

const stripe = { webhooks: { constructEvent: vi.fn() } };
const fulfillCheckout = vi.fn();

vi.mock("@/lib/stripe", () => ({ stripe }));
vi.mock("@/lib/orders", () => ({ fulfillCheckout }));

const { POST } = await import("./route");

const call = () =>
  POST(
    new Request("http://localhost:3000/api/webhook/stripe", {
      method: "POST",
      body: "{}",
      headers: { "stripe-signature": "sig" },
    })
  );

beforeEach(() => {
  vi.clearAllMocks();
  process.env.STRIPE_WEBHOOK_SECRET = "whsec_test";
});

describe("stripe webhook", () => {
  it("returns 500 when the secret is missing", async () => {
    delete process.env.STRIPE_WEBHOOK_SECRET;
    const res = await call();
    expect(res.status).toBe(500);
    expect(stripe.webhooks.constructEvent).not.toHaveBeenCalled();
  });

  it("returns 400 when the signature is wrong", async () => {
    stripe.webhooks.constructEvent.mockImplementation(() => {
      throw new Error("bad signature");
    });
    const res = await call();
    expect(res.status).toBe(400);
    expect((await res.json()).message).toContain("bad signature");
    expect(fulfillCheckout).not.toHaveBeenCalled();
  });

  it("fulfills the order when checkout completes", async () => {
    stripe.webhooks.constructEvent.mockReturnValue({
      type: "checkout.session.completed",
      data: { object: { id: "cs_1" } },
    });
    fulfillCheckout.mockResolvedValue({ id: "o1" });
    const res = await call();
    expect(fulfillCheckout).toHaveBeenCalledWith("cs_1");
    expect(await res.json()).toEqual({ message: "OK", order: "o1" });
  });

  it("fulfills the order for async payments too", async () => {
    stripe.webhooks.constructEvent.mockReturnValue({
      type: "checkout.session.async_payment_succeeded",
      data: { object: { id: "cs_2" } },
    });
    fulfillCheckout.mockResolvedValue({ id: "o2" });
    await call();
    expect(fulfillCheckout).toHaveBeenCalledWith("cs_2");
  });

  it("ignores other event types", async () => {
    stripe.webhooks.constructEvent.mockReturnValue({ type: "charge.refunded", data: { object: {} } });
    const res = await call();
    expect(res.status).toBe(200);
    expect(fulfillCheckout).not.toHaveBeenCalled();
  });
});
