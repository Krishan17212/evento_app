"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { formUrlQuery } from "@/lib/utils";

const HeroSearch = () => {
  const router = useRouter();
  const params = useSearchParams();
  const [query, setQuery] = useState(params.get("q") || "");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(`/${formUrlQuery(params.toString(), { q: query.trim(), page: null })}#events`);
  };

  return (
    <form role="search" onSubmit={handleSubmit} className="surface mt-7 flex w-full max-w-[580px] items-center gap-2.5 rounded-full py-2 pr-2 pl-[18px]">
      <label htmlFor="hero-q" className="sr-only">
        Search events
      </label>
      <Search className="size-[18px] shrink-0 text-muted-foreground" />
      <input id="hero-q" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by event, city or venue" className="h-[42px] min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted-foreground" />
      <button className="btn btn-primary">
        <Search />
        <span className="hidden sm:inline">Search</span>
      </button>
    </form>
  );
};

export default HeroSearch;
