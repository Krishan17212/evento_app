import { beforeEach, describe, expect, it, vi } from "vitest";
import { eventDefaultValues } from "@/lib/validator";

const prisma = {
  event: { findUnique: vi.fn(), findFirst: vi.fn(), update: vi.fn(), delete: vi.fn() },
  tier: { deleteMany: vi.fn(), update: vi.fn(), create: vi.fn() },
  promoCode: { findUnique: vi.fn(), deleteMany: vi.fn(), createMany: vi.fn() },
  $transaction: vi.fn(),
  order: { findMany: vi.fn() },
  category: { findFirst: vi.fn(), create: vi.fn() },
  waitlistEntry: { upsert: vi.fn() },
  savedEvent: { findUnique: vi.fn(), create: vi.fn(), delete: vi.fn() },
};

const getCurrentUser = vi.fn();

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ refresh: vi.fn(), revalidatePath: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma }));
const stripe = { refunds: { create: vi.fn() } };

vi.mock("@/lib/stripe", () => ({ stripe }));
vi.mock("@/lib/session", () => ({ getCurrentUser }));

const { checkPromo, createCategory, deleteEvent, joinWaitlist, toggleSave, updateEvent } = await import("@/lib/actions/event.actions");

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  getCurrentUser.mockResolvedValue({ id: "u1", email: "me@example.com" });
});

describe("createCategory", () => {
  it("needs a signed in user", async () => {
    getCurrentUser.mockResolvedValue(null);
    const res = await createCategory("Music");
    expect(res).toEqual({ success: false, message: "Please sign in first" });
  });

  it("rejects names that are too short or too long", async () => {
    const short = await createCategory(" a ");
    const long = await createCategory("x".repeat(31));
    expect(short).toEqual({ success: false, message: "Use 2 to 30 characters" });
    expect(long).toEqual({ success: false, message: "Use 2 to 30 characters" });
    expect(prisma.category.create).not.toHaveBeenCalled();
  });

  it("cleans up extra spaces before saving", async () => {
    prisma.category.findFirst.mockResolvedValue(null);
    prisma.category.create.mockResolvedValue({ id: "c1", name: "Live Music" });
    await createCategory("  Live    Music ");
    expect(prisma.category.create).toHaveBeenCalledWith({ data: { name: "Live Music" } });
  });

  it("reuses a category that already exists", async () => {
    prisma.category.findFirst.mockResolvedValue({ id: "c1", name: "Music" });
    const res = await createCategory("music");
    expect(res).toEqual({ success: true, data: { id: "c1", name: "Music" } });
    expect(prisma.category.create).not.toHaveBeenCalled();
  });
});

describe("checkPromo", () => {
  it("looks the code up in upper case", async () => {
    prisma.promoCode.findUnique.mockResolvedValue({ code: "SAVE20", percentOff: 20 });
    const res = await checkPromo("e1", " save20 ");
    expect(res).toEqual({ success: true, data: { code: "SAVE20", percentOff: 20 } });
    expect(prisma.promoCode.findUnique).toHaveBeenCalledWith({ where: { eventId_code: { eventId: "e1", code: "SAVE20" } } });
  });

  it("says when the code isn't valid", async () => {
    prisma.promoCode.findUnique.mockResolvedValue(null);
    const res = await checkPromo("e1", "nope");
    expect(res).toEqual({ success: false, message: '"NOPE" isn\'t a valid code for this event' });
  });
});

describe("toggleSave", () => {
  it("saves an event that isn't saved yet", async () => {
    prisma.savedEvent.findUnique.mockResolvedValue(null);
    prisma.event.findUnique.mockResolvedValue({ id: "e1" });
    const res = await toggleSave("e1");
    expect(res).toEqual({ success: true, data: { saved: true } });
    expect(prisma.savedEvent.create).toHaveBeenCalledWith({ data: { userId: "u1", eventId: "e1" } });
  });

  it("removes a saved event", async () => {
    prisma.savedEvent.findUnique.mockResolvedValue({ userId: "u1", eventId: "e1" });
    const res = await toggleSave("e1");
    expect(res).toEqual({ success: true, data: { saved: false } });
    expect(prisma.savedEvent.delete).toHaveBeenCalled();
    expect(prisma.savedEvent.create).not.toHaveBeenCalled();
  });

  it("won't save an event that doesn't exist", async () => {
    prisma.savedEvent.findUnique.mockResolvedValue(null);
    prisma.event.findUnique.mockResolvedValue(null);
    const res = await toggleSave("nope");
    expect(res).toEqual({ success: false, message: "Event not found" });
    expect(prisma.savedEvent.create).not.toHaveBeenCalled();
  });
});

describe("joinWaitlist", () => {
  it("needs a signed in user", async () => {
    getCurrentUser.mockResolvedValue(null);
    const res = await joinWaitlist("e1");
    expect(res).toEqual({ success: false, message: "Please sign in first" });
  });

  it("won't join the waitlist of an event that doesn't exist", async () => {
    prisma.event.findUnique.mockResolvedValue(null);
    const res = await joinWaitlist("nope");
    expect(res).toEqual({ success: false, message: "Event not found" });
    expect(prisma.waitlistEntry.upsert).not.toHaveBeenCalled();
  });

  it("adds the user once", async () => {
    prisma.event.findUnique.mockResolvedValue({ id: "e1" });
    const res = await joinWaitlist("e1");
    expect(res.success).toBe(true);
    expect(prisma.waitlistEntry.upsert).toHaveBeenCalledWith({
      where: { userId_eventId: { userId: "u1", eventId: "e1" } },
      update: {},
      create: { userId: "u1", eventId: "e1" },
    });
  });
});

describe("deleteEvent", () => {
  it("only deletes events the user organizes", async () => {
    prisma.event.findFirst.mockResolvedValue(null);
    const res = await deleteEvent("e1");
    expect(res).toEqual({ success: false, message: "Event not found" });
    expect(prisma.event.findFirst).toHaveBeenCalledWith({ where: { id: "e1", organizerId: "u1" } });
    expect(prisma.event.delete).not.toHaveBeenCalled();
  });

  it("refunds paid orders before deleting", async () => {
    prisma.event.findFirst.mockResolvedValue({ id: "e1" });
    prisma.order.findMany.mockResolvedValue([{ paymentIntent: "pi_1" }, { paymentIntent: "pi_2" }]);
    const res = await deleteEvent("e1");
    expect(res).toEqual({ success: true, data: { refunded: 2 } });
    expect(stripe.refunds.create).toHaveBeenCalledTimes(2);
    expect(stripe.refunds.create).toHaveBeenCalledWith({ payment_intent: "pi_1" });
    expect(prisma.event.delete).toHaveBeenCalledWith({ where: { id: "e1" } });
  });

  it("skips the refund for orders without a payment", async () => {
    prisma.event.findFirst.mockResolvedValue({ id: "e1" });
    prisma.order.findMany.mockResolvedValue([{ paymentIntent: null }]);
    await deleteEvent("e1");
    expect(stripe.refunds.create).not.toHaveBeenCalled();
    expect(prisma.event.delete).toHaveBeenCalled();
  });
});

describe("updateEvent", () => {
  const values = {
    ...eventDefaultValues,
    title: "Sunset walk",
    categoryId: "cat1",
    description: "A relaxed evening walk along the river.",
    location: "River park",
    city: "Pune",
    startDateTime: "2027-01-15T18:00",
    endDateTime: "2027-01-15T20:00",
    tiers: [{ id: "t1", name: "General", price: "10", quantity: "20" }],
  };

  it("only updates events the user organizes", async () => {
    prisma.event.findFirst.mockResolvedValue(null);
    const res = await updateEvent("e1", values, "published");
    expect(res).toEqual({ success: false, message: "Event not found" });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("won't drop the quantity below what is already sold", async () => {
    prisma.event.findFirst.mockResolvedValue({ id: "e1", tiers: [{ id: "t1", name: "General", sold: 30 }] });
    const res = await updateEvent("e1", values, "published");
    expect(res).toEqual({ success: false, message: "General already sold 30, so the quantity can't be lower" });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("won't remove a ticket type that has sales", async () => {
    prisma.event.findFirst.mockResolvedValue({
      id: "e1",
      tiers: [
        { id: "t1", name: "General", sold: 0 },
        { id: "t2", name: "VIP", sold: 3 },
      ],
    });
    const res = await updateEvent("e1", values, "published");
    expect(res).toEqual({ success: false, message: "VIP has sales, so it can't be removed" });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("saves the changes when everything checks out", async () => {
    prisma.event.findFirst.mockResolvedValue({ id: "e1", tiers: [{ id: "t1", name: "General", sold: 5 }] });
    const res = await updateEvent("e1", values, "draft");
    expect(res).toEqual({ success: true, data: { id: "e1" } });
    expect(prisma.tier.update).toHaveBeenCalledWith({
      where: { id: "t1" },
      data: { name: "General", price: 10, quantity: 20, position: 0 },
    });
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
  });
});
