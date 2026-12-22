import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import Hero from "@/components/home/Hero";
import HostBand from "@/components/home/HostBand";
import Filters from "@/components/home/Filters";
import EventGrid from "@/components/home/EventGrid";
import GridSkeleton from "@/components/home/GridSkeleton";
import Pagination from "@/components/home/Pagination";
import EmptyState from "@/components/shared/EmptyState";
import { getCategories, getCities, getEvents, getSavedIds, getStats } from "@/lib/queries/events";
import { getCurrentUser } from "@/lib/session";
import type { SearchParams } from "@/types";

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || "";

const HeroSection = async () => {
  await connection();
  const stats = await getStats();
  return <Hero stats={stats} />;
};

const Results = async ({ searchParams }: { searchParams: SearchParams }) => {
  const sp = await searchParams;
  const page = Number(one(sp.page)) || 1;
  const [events, user] = await Promise.all([
    getEvents({
      q: one(sp.q),
      category: one(sp.category),
      date: one(sp.date),
      price: one(sp.price),
      mode: one(sp.mode),
      city: one(sp.city),
      sort: one(sp.sort),
      page,
    }),
    getCurrentUser(),
  ]);
  const savedIds = await getSavedIds(user?.id);

  if (!events.data.length) {
    return (
      <EmptyState title="No events found" text={sp.q ? `Nothing matches "${one(sp.q)}". Try another search or clear the filters.` : "Try another date, city or category."}>
        <Link href="/#events" scroll={false} className="btn btn-ghost">
          Clear filters
        </Link>
      </EmptyState>
    );
  }

  return (
    <>
      <p className="mb-4 text-sm font-semibold text-muted-foreground">
        {events.total} event{events.total === 1 ? "" : "s"} found
      </p>
      <EventGrid events={events.data} savedIds={savedIds} signedIn={!!user} />
      {events.totalPages > 1 && <Pagination page={page} totalPages={events.totalPages} />}
    </>
  );
};

const EventsSection = async ({ searchParams }: { searchParams: SearchParams }) => {
  await connection();
  const [categories, cities] = await Promise.all([getCategories(), getCities()]);

  return (
    <Filters categories={categories.map((c) => c.name)} cities={cities}>
      <Suspense fallback={<GridSkeleton />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </Filters>
  );
};

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <>
      <Suspense fallback={<div className="h-[520px]" />}>
        <HeroSection />
      </Suspense>
      <section id="events" className="scroll-mt-20 py-10">
        <div className="wrap">
          <Suspense fallback={<GridSkeleton />}>
            <EventsSection searchParams={searchParams} />
          </Suspense>
        </div>
      </section>
      <HostBand />
    </>
  );
}
