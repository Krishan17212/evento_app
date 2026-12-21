import { CATEGORY_COLORS } from "@/lib/constants";
import type { EventItem } from "@/types";

export { cn } from "cn";

export const handleError = (error: any) => {
  console.error(error);
  return { success: false as const, message: error?.message || "Something went wrong" };
};

// Dates always use the event's own time zone, so server and browser agree
export const formatDate = (date: string | Date, timeZone = "Asia/Kolkata") => {
  const d = new Date(date);
  const f = (options: Intl.DateTimeFormatOptions) =>
    d.toLocaleString("en-US", { timeZone, ...options });

  return {
    day: f({ weekday: "short", month: "short", day: "numeric" }),
    short: f({ month: "short", day: "numeric" }),
    long: f({ weekday: "long", month: "long", day: "numeric", year: "numeric" }),
    time: f({ hour: "numeric", minute: "2-digit" }),
  };
};

const tzOffset = (date: Date, timeZone: string) => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(date);
  const m = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const asUtc = Date.UTC(+m.year, +m.month - 1, +m.day, +m.hour, +m.minute, +m.second);
  return (asUtc - date.getTime()) / 60000;
};

// "2027-01-15T18:00" in the event's time zone -> real Date
export const zonedToUtc = (local: string, timeZone: string) => {
  const guess = new Date(`${local}:00Z`);
  return new Date(guess.getTime() - tzOffset(guess, timeZone) * 60000);
};

// Date -> "2027-01-15T18:00" in the event's time zone, for datetime-local inputs
export const utcToZonedInput = (date: string | Date, timeZone: string) => {
  const d = new Date(date);
  return new Date(d.getTime() + tzOffset(d, timeZone) * 60000).toISOString().slice(0, 16);
};

export const formatPrice = (n: number) => (n ? `$${Number.isInteger(n) ? n : n.toFixed(2)}` : "Free");
export const formatMoney = (n: number) =>
  `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const formatNumber = (n: number) => n.toLocaleString("en-US");

export const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "?";

export const fullName = (u?: { firstName?: string; lastName?: string } | null) =>
  [u?.firstName, u?.lastName].filter(Boolean).join(" ") || "Evento user";

export const ticketsLeft = (e: Pick<EventItem, "tiers">) =>
  e.tiers.reduce((sum, t) => sum + Math.max(0, t.quantity - t.sold), 0);
export const totalSold = (e: Pick<EventItem, "tiers">) => e.tiers.reduce((sum, t) => sum + t.sold, 0);
export const capacity = (e: Pick<EventItem, "tiers">) => e.tiers.reduce((sum, t) => sum + t.quantity, 0);
export const fromPrice = (e: Pick<EventItem, "tiers">) => {
  const open = e.tiers.filter((t) => t.quantity - t.sold > 0);
  return Math.min(...(open.length ? open : e.tiers).map((t) => t.price));
};
export const isEnded = (e: Pick<EventItem, "endDateTime">) => new Date(e.endDateTime) < new Date();

export const placeName = (e: Pick<EventItem, "isOnline" | "city">) =>
  e.isOnline ? "Online" : e.city.split(",").pop()?.trim() || e.city;

export const genTicketCode = () =>
  "EVT-" +
  Array.from({ length: 6 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 31)]).join("");

export const categoryColors = (name?: string) => CATEGORY_COLORS[name || ""] || ["#1d4ed8", "#7e22ce"];

export const formUrlQuery = (current: string, updates: Record<string, string | null>) => {
  const params = new URLSearchParams(current);
  Object.entries(updates).forEach(([key, value]) => {
    if (value === null || value === "" || value === "all") params.delete(key);
    else params.set(key, value);
  });
  const query = params.toString();
  return query ? `?${query}` : "";
};
