export type Tier = {
  id: string;
  name: string;
  price: number;
  quantity: number;
  sold: number;
  position: number;
};

export type AgendaItem = { time: string; title: string; host: string };

export type EventItem = {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  isOnline: boolean;
  location: string;
  city: string;
  meetingUrl?: string;
  startDateTime: Date;
  endDateTime: Date;
  timezone: string;
  isFree: boolean;
  refundPolicy: string;
  showRemaining: boolean;
  agenda: AgendaItem[];
  visibility: string;
  status: string;
  views: number;
  soldCount: number;
  minPrice: number;
  tiers: Tier[];
  category: { id: string; name: string } | null;
  organizer: { id: string; firstName: string; lastName: string; photo: string };
};

export type UserItem = {
  id: string;
  clerkId: string;
  email: string;
  firstName: string;
  lastName: string;
  photo: string;
};

export type OrderItem = {
  id: string;
  tierName: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  totalAmount: number;
  promoCode: string;
  ticketCode: string;
  status: string;
  checkedInAt: Date | null;
  createdAt: Date;
  eventId: string;
  buyer?: { id: string; firstName: string; lastName: string; email: string };
  event?: EventItem;
};

export type ActionResult<T = undefined> =
  | { success: true; data: T }
  | { success: false; message: string };

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;
