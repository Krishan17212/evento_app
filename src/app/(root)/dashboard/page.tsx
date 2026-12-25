import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, Plus } from "lucide-react";
import CountUp from "@/components/dashboard/CountUp";
import RevenueChart from "@/components/dashboard/RevenueChart";
import MyEvents from "@/components/dashboard/MyEvents";
import EmptyState from "@/components/shared/EmptyState";
import { FadeUp } from "@/components/shared/Motion";
import { getDashboard } from "@/lib/queries/orders";
import { getMyEvents } from "@/lib/queries/events";
import { requireUser } from "@/lib/session";
import { cn, formatMoney, fullName } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";

export const metadata: Metadata = { title: "Dashboard" };

const Dashboard = async () => {
  const user = await requireUser();
  const [stats, events] = await Promise.all([getDashboard(user.id), getMyEvents(user.id)]);

  if (!events.length) {
    return (
      <EmptyState title="Host your first event" text="Create an event, sell tickets with Stripe and watch your sales show up here.">
        <Link href="/events/create" className="btn btn-primary"><Plus /> Create event</Link>
      </EmptyState>
    );
  }

  const kpis = [
    { label: "Revenue", value: stats.revenue, format: "money" as const },
    { label: "Tickets sold", value: stats.tickets, format: "number" as const },
    { label: "Page views", value: stats.views, format: "number" as const },
    { label: "Conversion", value: stats.conversion, format: "percent" as const },
  ];
  const tierTotal = stats.byTier.reduce((s, t) => s + t.tickets, 0) || 1;

  return (
    <div className="flex flex-col gap-6">
      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map((item, index) => (
          <FadeUp key={item.label} delay={index * 0.05} className="surface p-5">
            <span className="text-[13px] font-semibold text-muted-foreground">{item.label}</span>
            <b className="mt-1.5 block text-[26px] font-extrabold tabular-nums"><CountUp value={item.value} format={item.format} /></b>
          </FadeUp>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        {/* Chart */}
        <FadeUp delay={0.1} className="surface p-6">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold">Revenue, last 14 days</h2>
              <b className="text-2xl tabular-nums">{formatMoney(stats.last14)}</b>
            </div>
            {stats.change !== null && (
              <span className={cn("pill", stats.change >= 0 ? "pill-ok" : "pill-bad", "before:hidden")}>
                {stats.change >= 0 ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
                {Math.abs(stats.change).toFixed(0)}% vs previous 14 days
              </span>
            )}
          </div>
          <RevenueChart days={stats.days} />
        </FadeUp>

        <div className="flex flex-col gap-6">
          {/* Payout */}
          <FadeUp delay={0.15} className="bg-grad relative overflow-hidden rounded-[18px] p-6 text-white">
            <span className="text-sm font-semibold opacity-90">Stripe balance (test mode)</span>
            {stats.payout ? (
              <>
                <b className="mt-1 block text-[30px] font-extrabold tabular-nums">{formatMoney(stats.payout.available)}</b>
                <span className="text-sm opacity-90">{formatMoney(stats.payout.pending)} pending</span>
              </>
            ) : (
              <p className="mt-2 text-sm opacity-90">Add your Stripe test keys to see your balance here.</p>
            )}
          </FadeUp>
          {/* Tiers */}
          <FadeUp delay={0.2} className="surface flex-1 p-6">
            <h2 className="mb-4 text-lg font-bold">Sales by ticket type</h2>
            {stats.byTier.length ? (
              <div className="flex flex-col gap-3.5">
                {stats.byTier.slice(0, 5).map((t) => (
                  <div key={t.name}>
                    <div className="mb-1.5 flex justify-between text-sm"><span className="font-semibold">{t.name}</span><span className="text-muted-foreground">{t.tickets}</span></div>
                    <div className="h-2 overflow-hidden rounded-full bg-secondary"><i className="bg-grad block h-full rounded-full" style={{ width: `${(t.tickets / tierTotal) * 100}%` }} /></div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No sales yet.</p>
            )}
          </FadeUp>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <FadeUp delay={0.2} className="surface p-6">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-lg font-bold">Your events</h2>
            <span className="text-sm text-muted-foreground">{events.length}</span>
          </div>
          <MyEvents events={events} />
        </FadeUp>

        <FadeUp delay={0.25} className="surface p-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold">Recent orders</h2>
            <Link href="/dashboard/orders" className="text-sm font-semibold text-primary">See all</Link>
          </div>
          {stats.recent.length ? (
            <ul className="flex flex-col divide-y divide-border">
              {stats.recent.map((o) => (
                <li key={o.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <b className="block truncate text-sm">{fullName(o.buyer)}</b>
                    <span className="block truncate text-xs text-muted-foreground">{o.tierName} × {o.quantity} · {formatDistanceToNow(o.createdAt, { addSuffix: true })}</span>
                  </div>
                  <span className={cn("text-sm font-bold tabular-nums", o.status === "refunded" && "text-muted-foreground line-through")}>{o.totalAmount ? formatMoney(o.totalAmount) : "Free"}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Orders show up here as they come in.</p>
          )}
        </FadeUp>
      </div>
    </div>
  );
};

export default function DashboardPage() {
  return (
    <div className="wrap py-10">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[34px] font-extrabold">Dashboard</h1>
          <p className="mt-1 text-muted-foreground">Sales, views and your events at a glance.</p>
        </div>
        <div className="flex gap-2.5">
          <Link href="/dashboard/orders" className="btn btn-ghost">Orders</Link>
          <Link href="/events/create" className="btn btn-primary"><Plus /> Create event</Link>
        </div>
      </div>
      <Suspense fallback={<div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <div key={i} className="h-24 animate-pulse rounded-[18px] bg-secondary" />)}</div>}>
        <Dashboard />
      </Suspense>
    </div>
  );
}
