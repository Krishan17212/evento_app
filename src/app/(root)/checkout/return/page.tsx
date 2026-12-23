import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import SuccessView from "@/components/checkout/SuccessView";
import { fulfillCheckout } from "@/lib/orders";
import { getOrderForBuyer } from "@/lib/queries/orders";
import { requireUser } from "@/lib/session";
import { stripe } from "@/lib/stripe";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "You're going" };

const Result = async ({ searchParams }: { searchParams: PageProps<"/checkout/return">["searchParams"] }) => {
  const sp = await searchParams;
  const user = await requireUser();
  let orderId = typeof sp.order === "string" ? sp.order : "";

  // Paid: Stripe sends us back here with the session id
  if (typeof sp.session_id === "string") {
    const session = await stripe.checkout.sessions.retrieve(sp.session_id);
    if (session.status === "open") redirect(`/events/${session.metadata?.eventId}/checkout?tier=${session.metadata?.tierId}&qty=${session.metadata?.quantity}`);
    const order = await fulfillCheckout(sp.session_id);
    if (!order) {
      return (
        <div className="surface mx-auto max-w-md p-8 text-center">
          <h1 className="text-2xl font-bold">Payment is processing</h1>
          <p className="mt-2 text-muted-foreground">Your ticket shows up in My tickets as soon as Stripe confirms the payment.</p>
          <Link href="/tickets" className="btn btn-primary mt-5">My tickets</Link>
        </div>
      );
    }
    orderId = order.id;
  }

  const order = orderId ? await getOrderForBuyer(orderId, user.id) : null;
  if (!order) redirect("/tickets");

  const date = formatDate(order.event.startDateTime, order.event.timezone);
  return (
    <SuccessView
      order={{ code: order.ticketCode, tierName: order.tierName, quantity: order.quantity, total: order.totalAmount, discount: order.discount, promoCode: order.promoCode }}
      event={{
        id: order.event.id,
        title: order.event.title,
        when: `${date.day} · ${date.time}`,
        place: order.event.isOnline ? "Online event" : `${order.event.location}, ${order.event.city}`,
      }}
    />
  );
};

export default function ReturnPage({ searchParams }: PageProps<"/checkout/return">) {
  return (
    <div className="wrap py-14">
      <Suspense fallback={<div className="mx-auto h-[560px] max-w-[560px] animate-pulse rounded-[18px] bg-secondary" />}>
        <Result searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
