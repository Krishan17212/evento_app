"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Globe, MapPin } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import EventArt from "@/components/shared/EventArt";
import EmptyState from "@/components/shared/EmptyState";
import EventGrid from "@/components/home/EventGrid";
import TicketDialog from "@/components/tickets/TicketDialog";
import { cn, formatMoney } from "@/lib/utils";
import type { EventItem } from "@/types";

export type TicketRow = {
  id: string;
  ticketCode: string;
  tierName: string;
  quantity: number;
  totalAmount: number;
  checkedInAt: Date | null;
  event: EventItem;
  when: string;
  place: string;
  past: boolean;
  used: boolean;
  today: boolean;
};

const tabs = [
  { value: "upcoming", label: "Upcoming" },
  { value: "past", label: "Past" },
  { value: "saved", label: "Saved" },
];

const TicketCard = ({ ticket, onOpen }: { ticket: TicketRow; onOpen: () => void }) => (
  <motion.article
    layout
    initial={{ opacity: 0, y: 16 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, scale: 0.97 }}
    className={cn("ticket_card surface flex flex-col overflow-hidden sm:flex-row", ticket.past && "opacity-70")}
  >
    <EventArt title={ticket.event.title} imageUrl={ticket.event.imageUrl} category={ticket.event.category?.name} seed={ticket.event.id} glyph="none" className="h-32 shrink-0 sm:h-auto sm:w-48" sizes="200px" />
    <div className="flex min-w-0 flex-1 flex-col gap-1.5 p-5">
      <span className="text-[13px] font-bold tracking-wide text-primary uppercase">{ticket.when}</span>
      <Link href={`/events/${ticket.event.id}`} className="text-lg leading-snug font-bold hover:text-primary">{ticket.event.title}</Link>
      <span className="flex items-center gap-1.5 truncate text-sm text-muted-foreground">
        {ticket.event.isOnline ? <Globe className="size-[15px] shrink-0" /> : <MapPin className="size-[15px] shrink-0" />}
        <span className="truncate">{ticket.place}</span>
      </span>
      <div className="mt-auto flex flex-wrap gap-1.5 pt-2 text-xs font-bold">
        <span className="rounded-md bg-secondary px-2 py-1">{ticket.tierName}</span>
        <span className="rounded-md bg-secondary px-2 py-1">× {ticket.quantity}</span>
        <span className="rounded-md bg-secondary px-2 py-1">{ticket.totalAmount ? formatMoney(ticket.totalAmount) : "Free"}</span>
        {ticket.used && <span className="rounded-md bg-success/12 px-2 py-1 text-success">Checked in</span>}
        {ticket.today && !ticket.past && <span className="rounded-md bg-warning/13 px-2 py-1 text-warning">Today</span>}
      </div>
    </div>
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Open ticket ${ticket.ticketCode}`}
      className="flex shrink-0 items-center gap-4 border-t-2 border-dashed border-border p-5 text-left transition-colors hover:bg-secondary sm:flex-col sm:justify-center sm:border-t-0 sm:border-l-2 sm:text-center"
    >
      <span className="rounded-lg bg-white p-1.5">
        <QRCodeSVG value={ticket.ticketCode} size={72} fgColor="#0b1530" />
      </span>
      <span>
        <span className="block font-mono text-[13px] font-bold">{ticket.ticketCode}</span>
        <small className="text-xs text-muted-foreground">{ticket.used ? "Used" : "Tap to open"}</small>
      </span>
    </button>
  </motion.article>
);

const TicketList = ({ tickets, saved }: { tickets: TicketRow[]; saved: EventItem[] }) => {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const tab = tabs.some((t) => t.value === params.get("tab")) ? params.get("tab")! : "upcoming";
  const [openId, setOpenId] = useState<string | null>(null);

  const upcoming = tickets.filter((t) => !t.past).sort((a, b) => +new Date(a.event.startDateTime) - +new Date(b.event.startDateTime));
  const past = tickets.filter((t) => t.past);
  const counts: Record<string, number> = { upcoming: upcoming.length, past: past.length, saved: saved.length };
  const list = tab === "past" ? past : upcoming;

  const handleTab = (value: string) => router.replace(value === "upcoming" ? pathname : `${pathname}?tab=${value}`, { scroll: false });

  return (
    <>
      <div role="tablist" aria-label="Tickets" className="mb-6 inline-flex rounded-full border border-border bg-card p-1">
        {tabs.map((item) => (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={tab === item.value}
            onClick={() => handleTab(item.value)}
            className={cn("relative rounded-full px-4 py-2 text-sm font-semibold transition-colors sm:px-5", tab === item.value ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground")}
          >
            {tab === item.value && <motion.span layoutId="tickets-tab" className="glow absolute inset-0 rounded-full bg-primary" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
            <span className="relative">
              {item.label} <span className="opacity-70">{counts[item.value]}</span>
            </span>
          </button>
        ))}
      </div>

      {tab === "saved" ? (
        saved.length ? (
          <EventGrid events={saved} savedIds={saved.map((e) => e.id)} signedIn />
        ) : (
          <EmptyState title="Nothing saved yet" text="Tap the heart on any event to keep it here for later.">
            <Link href="/" className="btn btn-primary">Explore events</Link>
          </EmptyState>
        )
      ) : list.length ? (
        <div className="flex flex-col gap-4">
          <AnimatePresence mode="popLayout">
            {list.map((ticket) => (
              <TicketCard key={ticket.id} ticket={ticket} onOpen={() => setOpenId(ticket.id)} />
            ))}
          </AnimatePresence>
        </div>
      ) : (
        <EmptyState title={tab === "past" ? "No past events" : "No upcoming tickets"} text={tab === "past" ? "Events you went to show up here." : "Book something fun and your QR ticket shows up here."}>
          <Link href="/" className="btn btn-primary">Explore events</Link>
        </EmptyState>
      )}

      <TicketDialog ticket={tickets.find((t) => t.id === openId) || null} onClose={() => setOpenId(null)} />
    </>
  );
};

export default TicketList;
