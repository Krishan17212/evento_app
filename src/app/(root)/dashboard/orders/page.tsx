import { Suspense } from "react";
import type { Metadata } from "next";
import OrdersTable from "@/components/orders/OrdersTable";
import { getOrganizerOrders } from "@/lib/queries/orders";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Orders" };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

const Orders = async ({ searchParams }: { searchParams: PageProps<"/dashboard/orders">["searchParams"] }) => {
  const sp = await searchParams;
  const user = await requireUser();
  const [orders, events] = await Promise.all([
    getOrganizerOrders({ organizerId: user.id, eventId: one(sp.event), status: one(sp.status), q: one(sp.q) }),
    prisma.event.findMany({ where: { organizerId: user.id }, select: { id: true, title: true }, orderBy: { startDateTime: "desc" } }),
  ]);
  return <OrdersTable orders={orders} events={events} />;
};

export default function OrdersPage({ searchParams }: PageProps<"/dashboard/orders">) {
  return (
    <div className="wrap py-10">
      <h1 className="text-[34px] font-extrabold">Orders</h1>
      <p className="mt-1 mb-7 text-muted-foreground">Everyone who booked your events. Refund, check in or export to CSV.</p>
      <Suspense fallback={<div className="h-[480px] animate-pulse rounded-[18px] bg-secondary" />}>
        <Orders searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
