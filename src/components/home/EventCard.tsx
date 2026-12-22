"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { Globe, MapPin } from "lucide-react";
import EventArt from "@/components/shared/EventArt";
import SaveButton from "@/components/home/SaveButton";
import { capacity, formatDate, formatNumber, formatPrice, fromPrice, isEnded, ticketsLeft } from "@/lib/utils";
import type { EventItem } from "@/types";

type Props = { event: EventItem; saved?: boolean; signedIn?: boolean };

export const StatusTag = ({ event }: { event: EventItem }) => {
  const left = ticketsLeft(event);
  const cls = "rounded-lg px-2.5 py-1 text-xs font-bold backdrop-blur-sm";
  if (isEnded(event)) return <span className={`${cls} bg-black/55 text-white`}>Ended</span>;
  if (left <= 0) return <span className={`${cls} bg-black/55 text-white`}>Sold out</span>;
  if (left / capacity(event) < 0.2) return <span className={`${cls} bg-warning text-white`}>Selling fast</span>;
  return null;
};

const EventCard = ({ event, saved = false, signedIn = false }: Props) => {
  const date = formatDate(event.startDateTime, event.timezone);
  const price = fromPrice(event);

  return (
    <motion.article whileHover={{ y: -4 }} transition={{ type: "spring", stiffness: 400, damping: 28 }} className="group h-full">
      <Link
        href={`/events/${event.id}`}
        aria-label={`${event.title}, ${date.day}`}
        className="event_card surface relative flex h-full flex-col overflow-hidden transition-shadow group-hover:shadow-[0_0_0_1px_var(--primary),var(--glow)]"
      >
        <div className="relative aspect-[16/10]">
          <EventArt title={event.title} imageUrl={event.imageUrl} category={event.category?.name} seed={event.id} className="absolute inset-0" glyph="bottom" />
          <div className="absolute top-3.5 left-3.5 flex flex-wrap gap-1.5">
            <span className="rounded-lg bg-white/92 px-2.5 py-1 text-xs font-bold text-[#0b1530] backdrop-blur-sm">
              {event.isFree || !price ? "Free" : `From ${formatPrice(price)}`}
            </span>
            <StatusTag event={event} />
          </div>
          <SaveButton
            eventId={event.id}
            saved={saved}
            signedIn={signedIn}
            className="absolute top-3 right-3 grid size-10 place-items-center rounded-full bg-white/92 text-[#0b1530] backdrop-blur-sm transition hover:scale-105"
          />
        </div>
        <div className="flex flex-1 flex-col gap-2 px-5 pt-[18px] pb-5">
          <span className="text-[13px] font-bold tracking-wide text-primary uppercase">
            {date.day} · {date.time}
          </span>
          <h3 className="line-clamp-2 text-lg leading-snug font-bold">{event.title}</h3>
          <span className="flex items-center gap-1.5 truncate text-sm text-muted-foreground">
            {event.isOnline ? <Globe className="size-[15px] shrink-0" /> : <MapPin className="size-[15px] shrink-0" />}
            <span className="truncate">{event.isOnline ? "Online event" : event.city}</span>
          </span>
          <div className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-3 text-[13px] text-muted-foreground">
            <span>
              <b className="text-foreground">{formatNumber(event.soldCount)}</b> going
            </span>
            {event.category && <span className="cat-badge">{event.category.name}</span>}
          </div>
        </div>
      </Link>
    </motion.article>
  );
};

export default EventCard;
