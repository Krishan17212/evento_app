"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { Bell, DollarSign, Ticket } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

type Item = { id: string; kind: "sale" | "ticket"; text: string; href: string; at: Date };

const KEY = "evento-notifs-read";

const subscribe = (callback: () => void) => {
  window.addEventListener("evento-notifs", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("evento-notifs", callback);
    window.removeEventListener("storage", callback);
  };
};

const Notifications = ({ items }: { items: Item[] }) => {
  // last "mark all read" time lives in localStorage, null on the server
  const readAt = useSyncExternalStore(subscribe, () => Number(localStorage.getItem(KEY) || 0), () => null);

  const unread = readAt !== null && items.some((n) => +new Date(n.at) > readAt);

  const handleReadAll = () => {
    localStorage.setItem(KEY, String(Date.now()));
    window.dispatchEvent(new Event("evento-notifs"));
  };

  return (
    <Popover>
      <PopoverTrigger className="icon-btn" aria-label={unread ? "Notifications, new" : "Notifications"}>
        <Bell className="size-[18px]" />
        {unread && <i className="absolute top-2 right-2.5 size-2 rounded-full bg-destructive ring-2 ring-card" />}
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={10} className="w-[340px] gap-0 rounded-2xl p-0">
        <header className="flex items-center justify-between border-b border-border px-4 py-3">
          <b className="text-[15px]">Notifications</b>
          {items.length > 0 && (
            <button type="button" onClick={handleReadAll} className="text-[13px] font-semibold text-primary">
              Mark all read
            </button>
          )}
        </header>
        {items.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">Nothing yet. Ticket sales and bookings show up here.</p>
        ) : (
          <div className="max-h-[360px] overflow-y-auto p-1.5">
            {items.map((item) => (
              <Link key={item.id} href={item.href} className="flex gap-3 rounded-xl p-2.5 hover:bg-secondary">
                <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-primary/12 text-primary">
                  {item.kind === "sale" ? <DollarSign className="size-4" /> : <Ticket className="size-4" />}
                </span>
                <span className="min-w-0">
                  <span className="block text-[13.5px] leading-snug">{item.text}</span>
                  <small className="text-xs text-muted-foreground">{formatDistanceToNow(new Date(item.at), { addSuffix: true })}</small>
                </span>
              </Link>
            ))}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
};

export default Notifications;
