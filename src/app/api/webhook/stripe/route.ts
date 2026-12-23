import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { fulfillCheckout } from "@/lib/orders";

export async function POST(request: Request) {
  const body = await request.text();
  const signature = request.headers.get("stripe-signature") || "";
  const secret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!secret) return NextResponse.json({ message: "Webhook secret missing" }, { status: 500 });

  let event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, secret);
  } catch (error: any) {
    return NextResponse.json({ message: `Webhook error: ${error?.message}` }, { status: 400 });
  }

  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const order = await fulfillCheckout(event.data.object.id);
    return NextResponse.json({ message: "OK", order: order?.id });
  }

  return new Response("", { status: 200 });
}
