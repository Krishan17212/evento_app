"use server";

import { refresh } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { stripe } from "@/lib/stripe";
import { placeOrder } from "@/lib/orders";
import { fullName, genTicketCode, handleError } from "@/lib/utils";
import type { ActionResult } from "@/types";

const signedIn = async () => {
  const user = await getCurrentUser();
  if (!user) throw new Error("Please sign in first");
  return user;
};

const loadTier = async ({ eventId, tierId, quantity }: { eventId: string; tierId: string; quantity: number }) => {
  const event = await prisma.event.findUnique({ where: { id: eventId }, include: { tiers: true, promoCodes: true } });
  if (!event || event.status !== "published") throw new Error("Event not found");
  if (event.endDateTime < new Date()) throw new Error("This event has ended");

  const tier = event.tiers.find((t) => t.id === tierId);
  if (!tier) throw new Error("Pick a ticket type");

  const qty = Math.floor(quantity);
  if (!(qty >= 1 && qty <= 10)) throw new Error("You can book 1 to 10 tickets at a time");
  const left = tier.quantity - tier.sold;
  if (left < qty) throw new Error(left ? `Only ${left} left for ${tier.name}` : `${tier.name} is sold out`);

  return { event, tier, qty };
};

// Paid tickets: creates an embedded Stripe Checkout session (test mode keys)
export const startCheckout = async (params: {
  eventId: string;
  tierId: string;
  quantity: number;
  promoCode?: string;
}): Promise<ActionResult<{ clientSecret?: string; orderId?: string }>> => {
  try {
    const user = await signedIn();
    const { event, tier, qty } = await loadTier(params);
    if (!tier.price) throw new Error("This ticket is free, register instead");

    const code = (params.promoCode || "").trim().toUpperCase();
    const promo = code ? event.promoCodes.find((p) => p.code === code) : null;
    if (code && !promo) throw new Error(`"${code}" isn't a valid code for this event`);
    const percent = promo?.percentOff || 0;
    const discount = Math.round(tier.price * qty * percent) / 100;

    // 100% off codes skip Stripe
    const unitCents = Math.round(tier.price * (100 - percent));
    if (unitCents === 0) {
      const order = await placeOrder({
        eventId: event.id, buyerId: user.id, tierId: tier.id, tierName: tier.name, quantity: qty,
        unitPrice: tier.price, discount, totalAmount: 0, promoCode: code,
      });
      return { success: true, data: { orderId: order.id } };
    }
    if (unitCents * qty < 50) throw new Error("The total is too low for a card payment");

    const session = await stripe.checkout.sessions.create({
      ui_mode: "embedded_page",
      mode: "payment",
      customer_email: user.email,
      line_items: [
        {
          quantity: qty,
          price_data: {
            currency: "usd",
            unit_amount: unitCents,
            product_data: {
              name: `${event.title} · ${tier.name}`,
              ...(percent ? { description: `Promo ${code} applied (−${percent}%)` } : {}),
              ...(event.imageUrl ? { images: [event.imageUrl] } : {}),
            },
          },
        },
      ],
      metadata: {
        eventId: event.id,
        buyerId: user.id,
        tierId: tier.id,
        tierName: tier.name,
        quantity: String(qty),
        unitPrice: String(tier.price),
        discount: discount.toFixed(2),
        promoCode: code,
      },
      expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
      return_url: `${process.env.NEXT_PUBLIC_SERVER_URL}/checkout/return?session_id={CHECKOUT_SESSION_ID}`,
    });

    return { success: true, data: { clientSecret: session.client_secret || "" } };
  } catch (error: any) {
    return handleError(error);
  }
};

// Free tickets
export const registerFree = async (params: { eventId: string; tierId: string; quantity: number }): Promise<ActionResult<{ orderId: string }>> => {
  try {
    const user = await signedIn();
    const { event, tier, qty } = await loadTier(params);
    if (tier.price) throw new Error("This ticket isn't free");
    const order = await placeOrder({
      eventId: event.id, buyerId: user.id, tierId: tier.id, tierName: tier.name, quantity: qty,
      unitPrice: 0, discount: 0, totalAmount: 0,
    });
    return { success: true, data: { orderId: order.id } };
  } catch (error: any) {
    return handleError(error);
  }
};

const refund = async (order: { id: string; paymentIntent: string; totalAmount: number; tierId: string | null; eventId: string; quantity: number }) => {
  if (order.paymentIntent && order.totalAmount > 0) {
    await stripe.refunds.create({ payment_intent: order.paymentIntent });
  }
  await prisma.$transaction([
    prisma.order.update({ where: { id: order.id }, data: { status: "refunded", refundedAt: new Date() } }),
    ...(order.tierId ? [prisma.tier.updateMany({ where: { id: order.tierId }, data: { sold: { decrement: order.quantity } } })] : []),
    prisma.event.update({ where: { id: order.eventId }, data: { soldCount: { decrement: order.quantity } } }),
  ]);
};

// Buyer asks for a refund, follows the organizer's policy
export const requestRefund = async (orderId: string): Promise<ActionResult<{ amount: number }>> => {
  try {
    const user = await signedIn();
    const order = await prisma.order.findFirst({ where: { id: orderId, buyerId: user.id, status: "paid" }, include: { event: true } });
    if (!order) throw new Error("Ticket not found");
    if (order.checkedInAt) throw new Error("This ticket was already used");

    const hoursLeft = (+order.event.startDateTime - Date.now()) / 36e5;
    if (order.event.refundPolicy === "none") throw new Error("This event doesn't offer refunds");
    if (order.event.refundPolicy === "7d" && hoursLeft < 168) throw new Error("Refunds closed 7 days before the event");
    if (order.event.refundPolicy === "24h" && hoursLeft < 24) throw new Error("Refunds closed 24 hours before the event");

    await refund(order);
    refresh();
    return { success: true, data: { amount: order.totalAmount } };
  } catch (error: any) {
    return handleError(error);
  }
};

// Organizer refunds an order from the orders page
export const refundByOrganizer = async (orderId: string): Promise<ActionResult<{ amount: number }>> => {
  try {
    const user = await signedIn();
    const order = await prisma.order.findFirst({ where: { id: orderId, status: "paid", event: { organizerId: user.id } } });
    if (!order) throw new Error("Order not found");

    await refund(order);
    refresh();
    return { success: true, data: { amount: order.totalAmount } };
  } catch (error: any) {
    return handleError(error);
  }
};

// Send a ticket to another Evento account
export const transferTicket = async (orderId: string, email: string): Promise<ActionResult<{ email: string }>> => {
  try {
    const user = await signedIn();
    const clean = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(clean)) throw new Error("Enter a valid email");
    if (clean === user.email.toLowerCase()) throw new Error("That's your own email");

    const order = await prisma.order.findFirst({ where: { id: orderId, buyerId: user.id, status: "paid" } });
    if (!order) throw new Error("Ticket not found");
    if (order.checkedInAt) throw new Error("This ticket was already used");

    const friend = await prisma.user.findFirst({ where: { email: { equals: clean, mode: "insensitive" } } });
    if (!friend) throw new Error("No Evento account with that email. Ask them to sign up first");

    await prisma.order.update({ where: { id: orderId }, data: { buyerId: friend.id, ticketCode: genTicketCode() } });
    refresh();
    return { success: true, data: { email: clean } };
  } catch (error: any) {
    return handleError(error);
  }
};

export type ScanResult = { kind: "ok" | "dup" | "bad"; message: string; name?: string; ticket?: string };

// Door check-in from a scanned QR code or a typed code
export const checkInTicket = async (eventId: string, code: string): Promise<ActionResult<ScanResult>> => {
  try {
    const user = await signedIn();
    const owns = await prisma.event.findFirst({ where: { id: eventId, organizerId: user.id }, select: { id: true } });
    if (!owns) throw new Error("Event not found");

    const ticketCode = code.trim().toUpperCase();
    const order = await prisma.order.findFirst({ where: { eventId, ticketCode }, include: { buyer: true } });
    if (!order) return { success: true, data: { kind: "bad", message: `No ticket found for "${ticketCode || "empty"}"` } };

    const name = fullName(order.buyer);
    const ticket = `${order.tierName} × ${order.quantity}`;
    if (order.status === "refunded") return { success: true, data: { kind: "bad", message: "This ticket was refunded", name, ticket } };
    if (order.checkedInAt) return { success: true, data: { kind: "dup", message: "Already checked in", name, ticket } };

    await prisma.order.update({ where: { id: order.id }, data: { checkedInAt: new Date() } });
    refresh();
    return { success: true, data: { kind: "ok", message: "Valid ticket", name, ticket } };
  } catch (error: any) {
    return handleError(error);
  }
};

export const toggleCheckIn = async (orderId: string): Promise<ActionResult<{ checkedIn: boolean }>> => {
  try {
    const user = await signedIn();
    const order = await prisma.order.findFirst({ where: { id: orderId, status: "paid", event: { organizerId: user.id } } });
    if (!order) throw new Error("Ticket not found");

    await prisma.order.update({ where: { id: orderId }, data: { checkedInAt: order.checkedInAt ? null : new Date() } });
    refresh();
    return { success: true, data: { checkedIn: !order.checkedInAt } };
  } catch (error: any) {
    return handleError(error);
  }
};
