"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import { Download, MoreHorizontal, RotateCcw, Search, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import EmptyState from "@/components/shared/EmptyState";
import { refundByOrganizer, toggleCheckIn } from "@/lib/actions/order.actions";
import { cn, formatDate, formatMoney, formUrlQuery, fullName } from "@/lib/utils";

export type OrderRow = {
  id: string;
  ticketCode: string;
  tierName: string;
  quantity: number;
  totalAmount: number;
  promoCode: string;
  status: string;
  checkedInAt: Date | null;
  createdAt: Date;
  buyer: { firstName: string; lastName: string; email: string };
  event: { id: string; title: string; timezone: string };
};

const statuses = [
  { value: "all", label: "All" },
  { value: "paid", label: "Not checked in" },
  { value: "checked_in", label: "Checked in" },
  { value: "refunded", label: "Refunded" },
];

const OrdersTable = ({ orders, events }: { orders: OrderRow[]; events: { id: string; title: string }[] }) => {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [query, setQuery] = useState(params.get("q") || "");
  const [loading, startLoading] = useTransition();
  const [pending, startTransition] = useTransition();
  const [refunding, setRefunding] = useState<OrderRow | null>(null);

  const handleChange = (key: string, value: string) => {
    startLoading(() => router.replace(`${pathname}${formUrlQuery(params.toString(), { [key]: value })}`, { scroll: false }));
  };

  useEffect(() => {
    if (query === (params.get("q") || "")) return;
    const timer = setTimeout(() => handleChange("q", query), 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  const handleCheckIn = (order: OrderRow) => {
    startTransition(async () => {
      const res = await toggleCheckIn(order.id);
      if (!res.success) return void toast.error(res.message);
      toast.success(res.data.checkedIn ? `${order.buyer.firstName || "Guest"} checked in` : "Check-in undone");
    });
  };

  const handleRefund = () => {
    if (!refunding) return;
    startTransition(async () => {
      const res = await refundByOrganizer(refunding.id);
      if (!res.success) return void toast.error(res.message);
      toast.success(res.data.amount ? `Refunded ${formatMoney(res.data.amount)}` : "Booking cancelled");
      setRefunding(null);
    });
  };

  const paid = orders.filter((o) => o.status === "paid");
  const revenue = paid.reduce((s, o) => s + o.totalAmount, 0);

  return (
    <>
      <div className="mb-5 grid grid-cols-3 gap-3">
        {[["Orders", String(orders.length)], ["Tickets", String(paid.reduce((s, o) => s + o.quantity, 0))], ["Revenue", formatMoney(revenue)]].map(([label, value]) => (
          <div key={label} className="surface p-4">
            <span className="text-xs font-semibold text-muted-foreground">{label}</span>
            <b className="block text-xl tabular-nums">{value}</b>
          </div>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2.5">
        <label className="relative min-w-[220px] flex-1">
          <span className="sr-only">Search orders</span>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, email or ticket code" aria-label="Search orders" className="field-input h-11 bg-card pl-10" />
        </label>
        <select aria-label="Event" value={params.get("event") || "all"} onChange={(e) => handleChange("event", e.target.value)} className="field-input h-11 w-auto max-w-[240px] bg-card text-sm">
          <option value="all">All events</option>
          {events.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}
        </select>
        <select aria-label="Status" value={params.get("status") || "all"} onChange={(e) => handleChange("status", e.target.value)} className="field-input h-11 w-auto bg-card text-sm">
          {statuses.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <a href={`/api/orders/export${formUrlQuery(params.toString(), {})}`} className="btn btn-ghost h-11"><Download /> CSV</a>
      </div>

      <p role="status" className="sr-only">{orders.length} {orders.length === 1 ? "order" : "orders"} found</p>

      {orders.length === 0 ? (
        <EmptyState title="No orders found" text="Orders for your events show up here. Try clearing the filters." />
      ) : (
        <div className={cn("surface overflow-x-auto transition-opacity", loading && "opacity-55")}>
          <table className="w-full min-w-[760px] text-left text-sm">
            <caption className="sr-only">Orders for your events</caption>
            <thead className="border-b border-border text-xs font-bold tracking-wide text-muted-foreground uppercase">
              <tr>
                <th scope="col" className="px-5 py-3.5">Buyer</th>
                <th scope="col" className="px-3 py-3.5">Event</th>
                <th scope="col" className="px-3 py-3.5">Ticket</th>
                <th scope="col" className="px-3 py-3.5">Date</th>
                <th scope="col" className="px-3 py-3.5 text-right">Amount</th>
                <th scope="col" className="px-3 py-3.5">Status</th>
                <th scope="col" className="px-3 py-3.5"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {orders.map((o, index) => {
                const date = formatDate(o.createdAt, o.event.timezone);
                return (
                  <motion.tr key={o.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: Math.min(index, 12) * 0.02 }}>
                    <td className="px-5 py-3.5">
                      <b className="block">{fullName(o.buyer)}</b>
                      <span className="text-xs text-muted-foreground">{o.buyer.email}</span>
                    </td>
                    <td className="max-w-[200px] truncate px-3 py-3.5">{o.event.title}</td>
                    <td className="px-3 py-3.5">
                      <span className="block">{o.tierName} × {o.quantity}</span>
                      <span className="font-mono text-xs text-muted-foreground">{o.ticketCode}</span>
                    </td>
                    <td className="px-3 py-3.5 whitespace-nowrap text-muted-foreground">{date.short}, {date.time}</td>
                    <td className="px-3 py-3.5 text-right font-bold tabular-nums">
                      {o.totalAmount ? formatMoney(o.totalAmount) : "Free"}
                      {o.promoCode && <span className="block text-xs font-semibold text-success">{o.promoCode}</span>}
                    </td>
                    <td className="px-3 py-3.5">
                      {o.status === "refunded" ? <span className="pill pill-bad">Refunded</span> : o.checkedInAt ? <span className="pill pill-ok">Checked in</span> : <span className="pill pill-info">Paid</span>}
                    </td>
                    <td className="px-3 py-3.5 text-right">
                      {o.status === "paid" && (
                        <DropdownMenu>
                          <DropdownMenuTrigger className="icon-btn icon-btn-sm" aria-label={`Actions for ${o.ticketCode}`} disabled={pending}>
                            <MoreHorizontal className="size-4" />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48 rounded-xl p-1.5">
                            <DropdownMenuItem className="gap-2.5 rounded-lg px-2.5 py-2" onClick={() => handleCheckIn(o)}>
                              <UserCheck /> {o.checkedInAt ? "Undo check-in" : "Check in"}
                            </DropdownMenuItem>
                            <DropdownMenuItem variant="destructive" className="gap-2.5 rounded-lg px-2.5 py-2" onClick={() => setRefunding(o)}>
                              <RotateCcw /> Refund
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={!!refunding} onOpenChange={(open) => !open && setRefunding(null)}>
        <DialogContent className="rounded-[22px] p-6 sm:max-w-[420px]">
          <DialogTitle className="text-lg font-bold">Refund this order?</DialogTitle>
          <DialogDescription>
            {refunding && (refunding.totalAmount ? `${formatMoney(refunding.totalAmount)} goes back to ${fullName(refunding.buyer)} through Stripe. Their ticket stops working.` : `${fullName(refunding.buyer)}'s free booking is cancelled.`)}
          </DialogDescription>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button type="button" className="btn btn-ghost" onClick={() => setRefunding(null)}>Cancel</button>
            <button type="button" className="btn btn-danger" disabled={pending} onClick={handleRefund}>{pending ? "Refunding…" : "Refund"}</button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default OrdersTable;
