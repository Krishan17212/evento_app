export const DEFAULT_CATEGORIES = ["Tech", "Music", "Art", "Business", "Food", "Sports", "Wellness"];

export const CATEGORY_COLORS: Record<string, [string, string]> = {
  Tech: ["#1d4ed8", "#0891b2"],
  Music: ["#be185d", "#6d28d9"],
  Art: ["#d97706", "#dc2626"],
  Business: ["#0f766e", "#2563eb"],
  Food: ["#c2410c", "#ca8a04"],
  Sports: ["#1e40af", "#059669"],
  Wellness: ["#0f766e", "#65a30d"],
};

export const DATE_FILTERS = [
  { value: "all", label: "Any date" },
  { value: "today", label: "Today" },
  { value: "weekend", label: "This weekend" },
  { value: "month", label: "This month" },
];

export const PRICE_FILTERS = [
  { value: "all", label: "Any price" },
  { value: "free", label: "Free" },
  { value: "paid", label: "Paid" },
];

export const MODE_FILTERS = [
  { value: "all", label: "Any format" },
  { value: "venue", label: "In person" },
  { value: "online", label: "Online" },
];

export const SORTS = [
  { value: "date", label: "Soonest first" },
  { value: "popular", label: "Most popular" },
  { value: "low", label: "Price: low to high" },
  { value: "high", label: "Price: high to low" },
];

export const REFUND_POLICIES = {
  "7d": "Up to 7 days before the event",
  "24h": "Up to 24 hours before the event",
  none: "No refunds",
} as const;

export const TIMEZONES = [
  { value: "Asia/Kolkata", label: "India (IST)" },
  { value: "Asia/Dubai", label: "Dubai (GST)" },
  { value: "Asia/Singapore", label: "Singapore (SGT)" },
  { value: "Europe/London", label: "London (GMT)" },
  { value: "America/New_York", label: "New York (ET)" },
  { value: "America/Los_Angeles", label: "Los Angeles (PT)" },
];

export const FAQ = [
  {
    q: "Can I get a refund?",
    a: "It depends on the organizer's policy shown on this page. If refunds are open, request one from My tickets and the money goes back to your card in 5–10 days.",
  },
  {
    q: "How do I get in?",
    a: "Show the QR code from My tickets at the door. The organizer scans it and you're in. No printing needed.",
  },
  {
    q: "Can I give my ticket to a friend?",
    a: "Yes. Open the ticket and use Transfer to send it to their Evento account. Your QR code stops working and they get a new one.",
  },
  {
    q: "Is there an age limit?",
    a: "Check the event description. Events are open to everyone unless it says otherwise.",
  },
];

export const PAGE_SIZE = 6;
