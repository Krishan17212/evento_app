import { Suspense } from "react";
import type { Metadata } from "next";
import TicketList from "@/components/tickets/TicketList";
import GridSkeleton from "@/components/home/GridSkeleton";
import { getMyTickets } from "@/lib/queries/orders";
import { getSavedEvents } from "@/lib/queries/events";
import { requireUser } from "@/lib/session";
import { formatDate, isEnded } from "@/lib/utils";

export const metadata: Metadata = { title: "My tickets" };

const Tickets = async () => {
  const user = await requireUser();
  const [orders, saved] = await Promise.all([getMyTickets(user.id), getSavedEvents(user.id)]);
  const today = formatDate(new Date()).long;

  const tickets = orders.map((o) => {
    const date = formatDate(o.event.startDateTime, o.event.timezone);
    return {
      id: o.id,
      ticketCode: o.ticketCode,
      tierName: o.tierName,
      quantity: o.quantity,
      totalAmount: o.totalAmount,
      checkedInAt: o.checkedInAt,
      event: o.event,
      when: `${date.day} · ${date.time}`,
      place: o.event.isOnline ? "Online event" : `${o.event.location}, ${o.event.city}`,
      past: isEnded(o.event),
      used: !!o.checkedInAt,
      today: date.long === today,
    };
  });

  return <TicketList tickets={tickets} saved={saved} />;
};

export default function TicketsPage() {
  return (
    <div className="wrap max-w-[960px] py-10">
      <h1 className="text-[34px] font-extrabold">My tickets</h1>
      <p className="mt-1 mb-6 text-muted-foreground">Your QR tickets, past events and saved events in one place.</p>
      <Suspense fallback={<GridSkeleton count={3} />}>
        <Tickets />
      </Suspense>
    </div>
  );
}
