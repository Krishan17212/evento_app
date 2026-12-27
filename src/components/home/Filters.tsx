"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import { Search } from "lucide-react";
import { DATE_FILTERS, MODE_FILTERS, PRICE_FILTERS, SORTS } from "@/lib/constants";
import { cn, formUrlQuery } from "@/lib/utils";

type Props = { categories: string[]; cities: string[]; children: React.ReactNode };

const Segment = ({ name, label, options, value, onChange }: { name: string; label: string; options: { value: string; label: string }[]; value: string; onChange: (key: string, value: string) => void }) => (
  <div role="group" aria-label={label} className="flex shrink-0 rounded-full border border-border bg-card p-1">
    {options.map((item) => {
      const on = value === item.value;
      return (
        <button
          key={item.value}
          type="button"
          aria-pressed={on}
          onClick={() => onChange(name, item.value)}
          className={cn("relative rounded-full px-3.5 py-1.5 text-[13px] font-semibold whitespace-nowrap transition-colors", on ? "text-primary" : "text-muted-foreground hover:text-foreground")}
        >
          {on && <motion.span layoutId={`seg-${name}`} className="absolute inset-0 -z-0 rounded-full bg-primary/12" transition={{ type: "spring", stiffness: 450, damping: 35 }} />}
          <span className="relative">{item.label}</span>
        </button>
      );
    })}
  </div>
);

const Filters = ({ categories, cities, children }: Props) => {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [query, setQuery] = useState(params.get("q") || "");

  const get = (key: string, fallback = "all") => params.get(key) || fallback;

  const handleChange = (key: string, value: string) => {
    startTransition(() => {
      router.push(`${pathname}${formUrlQuery(params.toString(), { [key]: value, page: null })}`, { scroll: false });
    });
  };

  // search as you type, after a short pause
  useEffect(() => {
    if (query === (params.get("q") || "")) return;
    const timer = setTimeout(() => handleChange("q", query), 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  // keep the box in sync when the hero search changes the url
  const urlQuery = params.get("q") || "";
  const [lastUrlQuery, setLastUrlQuery] = useState(urlQuery);
  if (urlQuery !== lastUrlQuery) {
    setLastUrlQuery(urlQuery);
    setQuery(urlQuery);
  }

  const category = get("category");

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-[28px] font-extrabold">Upcoming events</h2>
        <label className="relative w-full sm:w-72">
          <span className="sr-only">Filter events</span>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search events" aria-label="Search events" className="field-input h-11 rounded-full bg-card pl-10" />
        </label>
      </div>

      <div className="filters_main mt-5 flex flex-col gap-3.5">
        <div role="tablist" aria-label="Categories" className="no-scrollbar -mx-[18px] flex gap-2 overflow-x-auto px-[18px] sm:mx-0 sm:px-0">
          {["all", ...categories].map((name) => (
            <button key={name} type="button" role="tab" aria-selected={category === name} onClick={() => handleChange("category", name)} className={cn("chip", category === name && "chip-on")}>
              {name === "all" ? "All" : name}
            </button>
          ))}
        </div>
        <div className="no-scrollbar -mx-[18px] flex items-center gap-2.5 overflow-x-auto px-[18px] pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          <Segment name="date" label="Date" options={DATE_FILTERS} value={get("date")} onChange={handleChange} />
          <Segment name="price" label="Price" options={PRICE_FILTERS} value={get("price")} onChange={handleChange} />
          <Segment name="mode" label="Format" options={MODE_FILTERS} value={get("mode")} onChange={handleChange} />
          <select aria-label="City" value={get("city")} onChange={(e) => handleChange("city", e.target.value)} className="field-input h-10 w-auto shrink-0 rounded-full bg-card pr-8 text-[13px] font-semibold">
            <option value="all">All cities</option>
            {cities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
          <select aria-label="Sort" value={get("sort", "date")} onChange={(e) => handleChange("sort", e.target.value === "date" ? "" : e.target.value)} className="field-input h-10 w-auto shrink-0 rounded-full bg-card pr-8 text-[13px] font-semibold">
            {SORTS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className={cn("mt-6 transition-opacity", pending && "pointer-events-none opacity-55")} aria-busy={pending}>
        {children}
      </div>
    </>
  );
};

export default Filters;
