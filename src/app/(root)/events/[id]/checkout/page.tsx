import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import CheckoutView from "@/components/checkout/CheckoutView";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { formatDate, isEnded } from "@/lib/utils";

export const metadata: Metadata = { title: "Checkout" };

const Checkout = async ({ params, searchParams }: PageProps<"/events/[id]/checkout">) => {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  await requireUser();

  const event = await prisma.event.findUnique({ where: { id }, include: { tiers: { orderBy: { position: "asc" } }, category: true } });
  if (!event || event.status !== "published") notFound();
  if (isEnded(event)) redirect(`/events/${id}`);

  const tier = event.tiers.find((t) => t.id === sp.tier) || event.tiers.find((t) => t.price > 0 && t.quantity > t.sold);
  if (!tier || !tier.price) redirect(`/events/${id}`);
  const qty = Math.min(10, Math.max(1, Number(sp.qty) || 1));
  const date = formatDate(event.startDateTime, event.timezone);

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-2 text-sm text-muted-foreground">
        <Link href={`/events/${id}`} className="truncate hover:text-primary">{event.title}</Link>/
        <span className="font-semibold text-foreground">Checkout</span>
      </nav>
      <CheckoutView
        event={{
          id: event.id,
          title: event.title,
          imageUrl: event.imageUrl,
          category: event.category?.name,
          when: `${date.day} · ${date.time}`,
          place: event.isOnline ? "Online event" : `${event.location}, ${event.city}`,
        }}
        tier={{ id: tier.id, name: tier.name, price: tier.price }}
        qty={qty}
      />
    </>
  );
};

export default function CheckoutPage(props: PageProps<"/events/[id]/checkout">) {
  return (
    <div className="wrap max-w-[1080px] pt-6 pb-12">
      <Suspense fallback={<div className="h-[600px] animate-pulse rounded-[18px] bg-secondary" />}>
        <Checkout {...props} />
      </Suspense>
    </div>
  );
}
