"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { CalendarDays, Check, Globe, Lock, MapPin, Minus, Plus, Share2 } from "lucide-react";
import { toast } from "sonner";
import SaveButton from "@/components/home/SaveButton";
import { registerFree } from "@/lib/actions/order.actions";
import { joinWaitlist } from "@/lib/actions/event.actions";
import { REFUND_POLICIES } from "@/lib/constants";
import { capacity, cn, formatDate, formatMoney, formatNumber, formatPrice, isEnded, ticketsLeft } from "@/lib/utils";
import type { EventItem } from "@/types";

type Props = {
  event: EventItem;
  signedIn: boolean;
  isOrganizer: boolean;
  hasTicket: boolean;
  isSaved: boolean;
  onWaitlist: boolean;
};

const tzLabel = (tz: string, date: Date) =>
  new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "short" }).formatToParts(date).find((p) => p.type === "timeZoneName")?.value || "";

export const StatusPill = ({ event }: { event: EventItem }) => {
  const left = ticketsLeft(event);
  if (isEnded(event)) return <span className="pill pill-bad">Ended</span>;
  if (left <= 0) return <span className="pill pill-bad">Sold out</span>;
  if (left / capacity(event) < 0.2) return <span className="pill pill-warn">Selling fast</span>;
  return <span className="pill pill-ok">On sale</span>;
};

const TicketBox = ({ event, signedIn, isOrganizer, hasTicket, isSaved, onWaitlist }: Props) => {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const firstOpen = event.tiers.findIndex((t) => t.quantity - t.sold > 0);
  const [tierId, setTierId] = useState(event.tiers[Math.max(0, firstOpen)]?.id);
  const [qty, setQty] = useState(1);

  const start = formatDate(event.startDateTime, event.timezone);
  const end = formatDate(event.endDateTime, event.timezone);
  const ended = isEnded(event);
  const left = ticketsLeft(event);
  const cap = capacity(event);
  const pct = cap ? Math.min(100, Math.round((event.soldCount / cap) * 100)) : 0;
  const tier = event.tiers.find((t) => t.id === tierId) || event.tiers[0];
  const max = Math.max(1, Math.min(10, tier ? tier.quantity - tier.sold : 1));
  const total = (tier?.price || 0) * qty;

  const handlePickTier = (id: string) => {
    setTierId(id);
    const t = event.tiers.find((x) => x.id === id);
    if (t) setQty((q) => Math.min(q, Math.max(1, Math.min(10, t.quantity - t.sold))));
  };

  const handleBuy = () => {
    if (!signedIn) return router.push(`/sign-in?redirect_url=/events/${event.id}`);
    if (tier.price) return router.push(`/events/${event.id}/checkout?tier=${tier.id}&qty=${qty}`);

    startTransition(async () => {
      const res = await registerFree({ eventId: event.id, tierId: tier.id, quantity: qty });
      if (!res.success) return void toast.error(res.message);
      router.push(`/checkout/return?order=${res.data.orderId}`);
    });
  };

  const handleWaitlist = () => {
    if (!signedIn) return router.push(`/sign-in?redirect_url=/events/${event.id}`);
    startTransition(async () => {
      const res = await joinWaitlist(event.id);
      if (!res.success) return void toast.error(res.message);
      toast.success("You're on the waitlist. We'll let you know if a spot opens up");
    });
  };

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: event.title, url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success("Link copied");
      }
    } catch (error: any) {
      if (error?.name !== "AbortError") toast.error("Couldn't share this link");
    }
  };

  return (
    <aside id="ticket-box" className="ticket_box surface flex flex-col gap-4 p-6 lg:sticky lg:top-24">
      <div className="flex items-center justify-between gap-2">
        {event.category ? <span className="cat-badge">{event.category.name}</span> : <span />}
        <StatusPill event={event} />
      </div>
      <h1 className="text-[27px] leading-tight font-extrabold">{event.title}</h1>

      <div className="flex gap-3">
        <span className="grid size-[42px] shrink-0 place-items-center rounded-xl bg-primary/12 text-primary">
          <CalendarDays className="size-[18px]" />
        </span>
        <div className="min-w-0 text-sm">
          <b className="block text-[15px]">{start.long}</b>
          <span className="text-muted-foreground">
            {start.time} – {start.long === end.long ? end.time : `${end.short}, ${end.time}`} {tzLabel(event.timezone, new Date(event.startDateTime))}
          </span>
        </div>
      </div>
      <div className="flex gap-3">
        <span className="grid size-[42px] shrink-0 place-items-center rounded-xl bg-primary/12 text-primary">
          {event.isOnline ? <Globe className="size-[18px]" /> : <MapPin className="size-[18px]" />}
        </span>
        <div className="min-w-0 text-sm">
          <b className="block text-[15px]">{event.isOnline ? "Online event" : event.location}</b>
          <span className="text-muted-foreground">
            {event.isOnline ? (event.meetingUrl ? <a href={event.meetingUrl} target="_blank" rel="noreferrer" className="font-semibold text-primary underline">Join link</a> : "Join link unlocks after booking") : event.city}
          </span>
        </div>
      </div>

      {event.showRemaining && cap > 0 && (
        <div>
          <div className="h-2 overflow-hidden rounded-full bg-secondary">
            <motion.i initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} className="bg-grad block h-full rounded-full" />
          </div>
          <span className="mt-2 block text-[13px] text-muted-foreground">
            {formatNumber(event.soldCount)} of {formatNumber(cap)} spots taken
          </span>
        </div>
      )}

      {isOrganizer ? (
        <div className="flex flex-col gap-2.5 rounded-2xl bg-secondary p-4">
          <b className="text-sm">You&apos;re hosting this event</b>
          <div className="grid grid-cols-2 gap-2">
            <Link href={`/events/${event.id}/edit`} className="btn btn-ghost btn-sm">Edit</Link>
            <Link href={`/dashboard/checkin/${event.id}`} className="btn btn-primary btn-sm">Check-in</Link>
            <Link href={`/dashboard/orders?event=${event.id}`} className="btn btn-ghost btn-sm col-span-2">View orders</Link>
          </div>
        </div>
      ) : ended ? (
        <div className="rounded-xl bg-destructive/10 p-3.5 text-sm font-semibold text-destructive">This event has ended. Tickets are no longer available.</div>
      ) : left <= 0 ? (
        <>
          <div className="rounded-xl bg-destructive/10 p-3.5 text-sm font-semibold text-destructive">Sold out. Join the waitlist and we&apos;ll let you know if a spot opens up.</div>
          <button type="button" className="btn btn-primary w-full" onClick={handleWaitlist} disabled={pending || onWaitlist}>
            {onWaitlist ? <><Check /> On the waitlist</> : "Join the waitlist"}
          </button>
        </>
      ) : (
        <>
          {hasTicket && (
            <Link href="/tickets" className="flex items-center gap-2 rounded-xl bg-success/12 p-3 text-sm font-semibold text-success">
              <Check className="size-4" /> You&apos;re going. See your ticket
            </Link>
          )}
          <div role="radiogroup" aria-label="Ticket type" className="flex flex-col gap-2.5">
            {event.tiers.map((t) => {
              const tLeft = t.quantity - t.sold;
              const on = t.id === tier?.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  disabled={tLeft <= 0}
                  onClick={() => handlePickTier(t.id)}
                  className={cn(
                    "relative flex items-center justify-between gap-3 rounded-[14px] border-2 p-3.5 text-left transition-colors disabled:opacity-50",
                    on ? "border-primary" : "border-border hover:border-primary/50"
                  )}
                >
                  {on && <motion.span layoutId="tier-bg" className="absolute inset-0 rounded-xl bg-primary/8" transition={{ type: "spring", stiffness: 450, damping: 35 }} />}
                  <span className="relative min-w-0">
                    <b className="block text-[15px]">{t.name}</b>
                    <small className="text-[12.5px] text-muted-foreground">{tLeft <= 0 ? "Sold out" : event.showRemaining ? `${formatNumber(tLeft)} left` : "Available"}</small>
                  </span>
                  <strong className="relative text-lg">{formatPrice(t.price)}</strong>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold">Quantity</span>
            <div className="flex items-center gap-1 rounded-full border border-border p-1">
              <button type="button" className="grid size-8 place-items-center rounded-full hover:bg-secondary disabled:opacity-40" aria-label="Fewer tickets" disabled={qty <= 1} onClick={() => setQty(qty - 1)}>
                <Minus className="size-4" />
              </button>
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.b key={qty} aria-live="polite" initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 10, opacity: 0 }} className="w-7 text-center tabular-nums">
                  {qty}
                </motion.b>
              </AnimatePresence>
              <button type="button" className="grid size-8 place-items-center rounded-full hover:bg-secondary disabled:opacity-40" aria-label="More tickets" disabled={qty >= max} onClick={() => setQty(qty + 1)}>
                <Plus className="size-4" />
              </button>
            </div>
          </div>

          <div className="flex items-baseline justify-between border-t border-border pt-3.5">
            <span className="text-sm text-muted-foreground">Total</span>
            <strong className="text-2xl tabular-nums">{total ? formatMoney(total) : "Free"}</strong>
          </div>
          <motion.button whileTap={{ scale: 0.97 }} type="button" className="btn btn-primary h-12 w-full text-[15px]" onClick={handleBuy} disabled={pending}>
            {pending ? "Booking…" : total ? `Checkout · ${formatMoney(total)}` : "Register for free"}
          </motion.button>
          <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
            <Lock className="size-3.5" />
            {total ? `Secure payment with Stripe · Refunds: ${REFUND_POLICIES[event.refundPolicy as keyof typeof REFUND_POLICIES].toLowerCase()}` : "Free ticket"}
          </p>
        </>
      )}

      <div className="grid grid-cols-3 gap-2 border-t border-border pt-4">
        <SaveButton eventId={event.id} saved={isSaved} signedIn={signedIn} label className="btn btn-ghost btn-sm px-2" />
        <button type="button" onClick={handleShare} className="btn btn-ghost btn-sm px-2">
          <Share2 /> Share
        </button>
        <a href={`/api/events/${event.id}/ics`} className="btn btn-ghost btn-sm px-2">
          <CalendarDays /> Calendar
        </a>
      </div>
    </aside>
  );
};

export default TicketBox;
