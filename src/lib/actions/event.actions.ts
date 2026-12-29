"use server";

import { refresh, revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { stripe } from "@/lib/stripe";
import { eventFormSchema, type EventFormValues } from "@/lib/validator";
import { handleError, zonedToUtc } from "@/lib/utils";
import type { ActionResult } from "@/types";

const signedIn = async () => {
  const user = await getCurrentUser();
  if (!user) throw new Error("Please sign in first");
  return user;
};

const toPrice = (v: EventFormValues, price: string) => (v.isFree ? 0 : Math.round(Number(price) * 100) / 100);

const toEventData = (v: EventFormValues) => ({
  title: v.title,
  description: v.description,
  imageUrl: v.imageUrl,
  categoryId: v.categoryId,
  isOnline: v.isOnline,
  location: v.isOnline ? "" : v.location,
  city: v.isOnline ? "" : v.city,
  meetingUrl: v.isOnline ? v.meetingUrl : "",
  startDateTime: zonedToUtc(v.startDateTime, v.timezone),
  endDateTime: zonedToUtc(v.endDateTime, v.timezone),
  timezone: v.timezone,
  agenda: v.agenda.filter((a) => a.title && a.time),
  isFree: v.isFree,
  refundPolicy: v.refundPolicy,
  showRemaining: v.showRemaining,
  visibility: v.visibility,
  minPrice: Math.min(...v.tiers.map((t) => toPrice(v, t.price))),
});

const toPromos = (v: EventFormValues) =>
  v.isFree ? [] : v.promoCodes.map((p) => ({ code: p.code.toUpperCase(), percentOff: Number(p.percentOff) }));

// Categories
export const createCategory = async (name: string): Promise<ActionResult<{ id: string; name: string }>> => {
  try {
    await signedIn();
    const clean = name.trim().replace(/\s+/g, " ");
    if (clean.length < 2 || clean.length > 30) throw new Error("Use 2 to 30 characters");

    const existing = await prisma.category.findFirst({ where: { name: { equals: clean, mode: "insensitive" } } });
    const category = existing || (await prisma.category.create({ data: { name: clean } }));
    return { success: true, data: category };
  } catch (error: any) {
    return handleError(error);
  }
};

// Create event
export const createEvent = async (values: EventFormValues, status: "published" | "draft"): Promise<ActionResult<{ id: string }>> => {
  try {
    const user = await signedIn();
    const v = eventFormSchema.parse(values);
    const data = toEventData(v);
    if (data.startDateTime < new Date()) throw new Error("The start date is in the past");

    const event = await prisma.event.create({
      data: {
        ...data,
        status,
        organizerId: user.id,
        tiers: {
          create: v.tiers.map((t, i) => ({ name: t.name, price: toPrice(v, t.price), quantity: Number(t.quantity), position: i })),
        },
        promoCodes: { create: toPromos(v) },
      },
    });

    revalidatePath("/", "layout");
    return { success: true, data: { id: event.id } };
  } catch (error: any) {
    return handleError(error);
  }
};

// Update event, keeps sold counts for ticket types that already exist
export const updateEvent = async (
  id: string,
  values: EventFormValues,
  status: "published" | "draft"
): Promise<ActionResult<{ id: string }>> => {
  try {
    const user = await signedIn();
    const v = eventFormSchema.parse(values);

    const event = await prisma.event.findFirst({ where: { id, organizerId: user.id }, include: { tiers: true } });
    if (!event) throw new Error("Event not found");

    v.tiers.forEach((t) => {
      const old = event.tiers.find((o) => o.id === t.id);
      if (old && Number(t.quantity) < old.sold) throw new Error(`${t.name} already sold ${old.sold}, so the quantity can't be lower`);
    });
    const removed = event.tiers.filter((o) => !v.tiers.some((t) => t.id === o.id));
    const withSales = removed.find((o) => o.sold > 0);
    if (withSales) throw new Error(`${withSales.name} has sales, so it can't be removed`);

    await prisma.$transaction([
      prisma.tier.deleteMany({ where: { id: { in: removed.map((t) => t.id) } } }),
      ...v.tiers.map((t, i) => {
        const data = { name: t.name, price: toPrice(v, t.price), quantity: Number(t.quantity), position: i };
        return t.id && event.tiers.some((o) => o.id === t.id)
          ? prisma.tier.update({ where: { id: t.id }, data })
          : prisma.tier.create({ data: { ...data, eventId: id } });
      }),
      prisma.promoCode.deleteMany({ where: { eventId: id } }),
      prisma.promoCode.createMany({ data: toPromos(v).map((p) => ({ ...p, eventId: id })) }),
      prisma.event.update({ where: { id }, data: { ...toEventData(v), status } }),
    ]);

    revalidatePath("/", "layout");
    return { success: true, data: { id } };
  } catch (error: any) {
    return handleError(error);
  }
};

// Delete event and refund everyone who paid
export const deleteEvent = async (id: string): Promise<ActionResult<{ refunded: number }>> => {
  try {
    const user = await signedIn();
    const event = await prisma.event.findFirst({ where: { id, organizerId: user.id } });
    if (!event) throw new Error("Event not found");

    const orders = await prisma.order.findMany({ where: { eventId: id, status: "paid", totalAmount: { gt: 0 } } });
    for (const order of orders) {
      if (order.paymentIntent) await stripe.refunds.create({ payment_intent: order.paymentIntent });
    }

    await prisma.event.delete({ where: { id } });

    revalidatePath("/", "layout");
    return { success: true, data: { refunded: orders.length } };
  } catch (error: any) {
    return handleError(error);
  }
};

// Save / unsave
export const toggleSave = async (eventId: string): Promise<ActionResult<{ saved: boolean }>> => {
  try {
    const user = await signedIn();
    const key = { userId_eventId: { userId: user.id, eventId } };
    const existing = await prisma.savedEvent.findUnique({ where: key });

    if (existing) await prisma.savedEvent.delete({ where: key });
    else {
      const event = await prisma.event.findUnique({ where: { id: eventId }, select: { id: true } });
      if (!event) throw new Error("Event not found");
      await prisma.savedEvent.create({ data: { userId: user.id, eventId } });
    }

    refresh();
    return { success: true, data: { saved: !existing } };
  } catch (error: any) {
    return handleError(error);
  }
};

// Waitlist for sold out events
export const joinWaitlist = async (eventId: string): Promise<ActionResult> => {
  try {
    const user = await signedIn();
    const event = await prisma.event.findUnique({ where: { id: eventId }, select: { id: true } });
    if (!event) throw new Error("Event not found");
    await prisma.waitlistEntry.upsert({
      where: { userId_eventId: { userId: user.id, eventId } },
      update: {},
      create: { userId: user.id, eventId },
    });
    refresh();
    return { success: true, data: undefined };
  } catch (error: any) {
    return handleError(error);
  }
};

// Promo code preview on the checkout page
export const checkPromo = async (eventId: string, code: string): Promise<ActionResult<{ code: string; percentOff: number }>> => {
  try {
    const clean = code.trim().toUpperCase();
    const promo = await prisma.promoCode.findUnique({ where: { eventId_code: { eventId, code: clean } } });
    if (!promo) throw new Error(`"${clean}" isn't a valid code for this event`);
    return { success: true, data: { code: promo.code, percentOff: promo.percentOff } };
  } catch (error: any) {
    return handleError(error);
  }
};
