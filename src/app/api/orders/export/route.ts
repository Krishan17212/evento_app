import { getCurrentUser } from "@/lib/session";
import { getOrganizerOrders } from "@/lib/queries/orders";

const cell = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;

// Orders as CSV, with the same filters as the orders page
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const params = new URL(request.url).searchParams;
  const orders = await getOrganizerOrders({
    organizerId: user.id,
    eventId: params.get("event") || undefined,
    status: params.get("status") || undefined,
    q: params.get("q") || undefined,
  });

  const rows = [
    ["Ticket", "Buyer", "Email", "Event", "Ticket type", "Qty", "Amount (USD)", "Promo", "Status", "Checked in", "Date"],
    ...orders.map((o) => [
      o.ticketCode,
      `${o.buyer?.firstName || ""} ${o.buyer?.lastName || ""}`.trim(),
      o.buyer?.email,
      o.event?.title,
      o.tierName,
      o.quantity,
      o.totalAmount.toFixed(2),
      o.promoCode,
      o.status,
      o.checkedInAt ? "yes" : "no",
      new Date(o.createdAt).toISOString(),
    ]),
  ];

  return new Response(rows.map((r) => r.map(cell).join(",")).join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="evento-orders.csv"',
    },
  });
}
