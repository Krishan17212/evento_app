import "server-only";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { genTicketCode } from "@/lib/utils";

// Creates the order and moves the sold counters in one transaction
export const placeOrder = async (data: {
  eventId: string;
  buyerId: string;
  tierId: string;
  tierName: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  totalAmount: number;
  promoCode?: string;
  stripeId?: string;
  paymentIntent?: string;
}) => {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.create({ data: { ...data, promoCode: data.promoCode || "", ticketCode: genTicketCode() } });
    await tx.tier.update({ where: { id: data.tierId }, data: { sold: { increment: data.quantity } } });
    await tx.event.update({ where: { id: data.eventId }, data: { soldCount: { increment: data.quantity } } });
    return order;
  });
};

// Turns a paid Stripe Checkout session into an order. Safe to call twice:
// the webhook and the return page both call it, whichever comes first wins.
export const fulfillCheckout = async (sessionId: string) => {
  const existing = await prisma.order.findUnique({ where: { stripeId: sessionId } });
  if (existing) return existing;

  const session = await stripe.checkout.sessions.retrieve(sessionId);
  if (session.payment_status !== "paid") return null;

  const m = session.metadata || {};
  try {
    return await placeOrder({
      stripeId: session.id,
      paymentIntent: typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id || "",
      eventId: m.eventId,
      buyerId: m.buyerId,
      tierId: m.tierId,
      tierName: m.tierName,
      quantity: Number(m.quantity),
      unitPrice: Number(m.unitPrice),
      discount: Number(m.discount || 0),
      totalAmount: (session.amount_total || 0) / 100,
      promoCode: m.promoCode,
    });
  } catch (error: any) {
    // P2002: the other caller already created it
    if (error?.code === "P2002") return prisma.order.findUnique({ where: { stripeId: sessionId } });
    throw error;
  }
};
