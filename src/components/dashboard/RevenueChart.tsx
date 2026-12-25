"use client";

import { motion } from "motion/react";
import { formatMoney } from "@/lib/utils";

type Day = { key: string; total: number; tickets: number };

const label = (key: string) => new Date(`${key}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

const RevenueChart = ({ days }: { days: Day[] }) => {
  const max = Math.max(...days.map((d) => d.total), 1) * 1.15;

  return (
    <div role="img" aria-label={`Revenue for the last 14 days, ${formatMoney(days.reduce((s, d) => s + d.total, 0))} in total`} className="revenue_chart">
      <div className="relative flex h-[200px] items-end gap-1.5 sm:gap-2.5">
        {[0.25, 0.5, 0.75].map((r) => (
          <i key={r} className="absolute inset-x-0 border-t border-dashed border-border" style={{ bottom: `${r * 100}%` }} />
        ))}
        {days.map((day, index) => (
          <div key={day.key} className="group relative flex h-full flex-1 items-end">
            <motion.span
              initial={{ height: 0 }}
              whileInView={{ height: `${Math.max(day.total ? 3 : 1, (day.total / max) * 100)}%` }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, delay: index * 0.035, ease: [0.22, 1, 0.36, 1] }}
              className="block w-full rounded-t-md bg-gradient-to-b from-primary to-accent opacity-90 group-hover:opacity-100"
            />
            <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 rounded-lg bg-foreground px-2.5 py-1.5 text-xs whitespace-nowrap text-background opacity-0 transition-opacity group-hover:opacity-100">
              {label(day.key)}: {formatMoney(day.total)} · {day.tickets} tickets
            </span>
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-1.5 text-[11px] font-semibold text-muted-foreground sm:gap-2.5">
        {days.map((day, index) => (
          <span key={day.key} className="flex-1 text-center">{index % 2 === 1 ? label(day.key).split(" ")[1] : ""}</span>
        ))}
      </div>
    </div>
  );
};

export default RevenueChart;
