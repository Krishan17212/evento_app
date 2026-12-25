"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Eye, MoreHorizontal, Pencil, QrCode, Receipt, Trash2 } from "lucide-react";
import { toast } from "sonner";
import EventArt from "@/components/shared/EventArt";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { deleteEvent } from "@/lib/actions/event.actions";
import { capacity, cn, formatDate, formatNumber, isEnded } from "@/lib/utils";
import type { EventItem } from "@/types";

const statusOf = (e: EventItem) => {
  if (e.status === "draft") return { label: "Draft", cls: "pill-info" };
  if (isEnded(e)) return { label: "Ended", cls: "pill-bad" };
  if (e.soldCount >= capacity(e)) return { label: "Sold out", cls: "pill-warn" };
  return { label: e.visibility === "unlisted" ? "Unlisted" : "On sale", cls: "pill-ok" };
};

const MyEvents = ({ events }: { events: EventItem[] }) => {
  const [deleting, setDeleting] = useState<EventItem | null>(null);
  const [pending, startTransition] = useTransition();

  const handleDelete = () => {
    if (!deleting) return;
    startTransition(async () => {
      const res = await deleteEvent(deleting.id);
      if (!res.success) return void toast.error(res.message);
      toast.success(res.data.refunded ? `Event deleted. ${res.data.refunded} orders refunded` : "Event deleted");
      setDeleting(null);
    });
  };

  return (
    <>
      <div className="flex flex-col divide-y divide-border">
        <AnimatePresence initial={false}>
          {events.map((event) => {
            const status = statusOf(event);
            const cap = capacity(event);
            const pct = cap ? Math.round((event.soldCount / cap) * 100) : 0;
            const date = formatDate(event.startDateTime, event.timezone);
            return (
              <motion.div key={event.id} layout exit={{ opacity: 0, height: 0 }} className="flex items-center gap-4 py-3.5">
                <EventArt title={event.title} imageUrl={event.imageUrl} category={event.category?.name} seed={event.id} glyph="none" className="size-14 shrink-0 rounded-xl" sizes="56px" />
                <div className="min-w-0 flex-1">
                  <Link href={`/events/${event.id}`} className="block truncate font-bold hover:text-primary">{event.title}</Link>
                  <span className="text-[13px] text-muted-foreground">{date.day} · {date.time}</span>
                </div>
                <div className="hidden w-40 sm:block">
                  <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
                    <motion.i initial={{ width: 0 }} whileInView={{ width: `${pct}%` }} viewport={{ once: true }} transition={{ duration: 0.8 }} className="bg-grad block h-full" />
                  </div>
                  <span className="mt-1 block text-xs text-muted-foreground">{formatNumber(event.soldCount)} / {formatNumber(cap)} sold</span>
                </div>
                <span className={cn("pill hidden md:inline-flex", status.cls)}>{status.label}</span>
                <DropdownMenu>
                  <DropdownMenuTrigger className="icon-btn icon-btn-sm" aria-label={`Actions for ${event.title}`}>
                    <MoreHorizontal className="size-4" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48 rounded-xl p-1.5">
                    <DropdownMenuItem className="gap-2.5 rounded-lg px-2.5 py-2" render={<Link href={`/events/${event.id}`} />}><Eye /> View</DropdownMenuItem>
                    <DropdownMenuItem className="gap-2.5 rounded-lg px-2.5 py-2" render={<Link href={`/events/${event.id}/edit`} />}><Pencil /> Edit</DropdownMenuItem>
                    <DropdownMenuItem className="gap-2.5 rounded-lg px-2.5 py-2" render={<Link href={`/dashboard/checkin/${event.id}`} />}><QrCode /> Check-in</DropdownMenuItem>
                    <DropdownMenuItem className="gap-2.5 rounded-lg px-2.5 py-2" render={<Link href={`/dashboard/orders?event=${event.id}`} />}><Receipt /> Orders</DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem variant="destructive" className="gap-2.5 rounded-lg px-2.5 py-2" onClick={() => setDeleting(event)}><Trash2 /> Delete</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      <Dialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <DialogContent className="rounded-[22px] p-6 sm:max-w-[420px]">
          <DialogTitle className="text-lg font-bold">Delete this event?</DialogTitle>
          <DialogDescription>
            <b className="text-foreground">{deleting?.title}</b> goes away for good.
            {deleting?.soldCount ? ` Everyone who paid gets a full refund through Stripe.` : ""}
          </DialogDescription>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button type="button" className="btn btn-ghost" onClick={() => setDeleting(null)}>Keep it</button>
            <button type="button" className="btn btn-danger" disabled={pending} onClick={handleDelete}>{pending ? "Deleting…" : "Delete"}</button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default MyEvents;
