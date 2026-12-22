import { Suspense } from "react";
import { connection } from "next/server";
import Hero from "@/components/home/Hero";
import HostBand from "@/components/home/HostBand";
import EventGrid from "@/components/home/EventGrid";
import GridSkeleton from "@/components/home/GridSkeleton";
import EmptyState from "@/components/shared/EmptyState";
import { getEvents, getSavedIds, getStats } from "@/lib/queries/events";
import { getCurrentUser } from "@/lib/session";
import type { SearchParams } from "@/types";

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || "";

const HeroSection = async () => {
  await connection();
  const stats = await getStats();
  return <Hero stats={stats} />;
};

const Results = async ({ searchParams }: { searchParams: SearchParams }) => {
  await connection();
  const sp = await searchParams;
  const [events, user] = await Promise.all([
    getEvents({ q: one(sp.q) }),
    getCurrentUser(),
  ]);
  const savedIds = await getSavedIds(user?.id);

  if (!events.data.length) {
    return <EmptyState title="No events found" text="Try another search." />;
  }

  return <EventGrid events={events.data} savedIds={savedIds} signedIn={!!user} />;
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
            <Results searchParams={searchParams} />
          </Suspense>
        </div>
      </section>
      <HostBand />
    </>
  );
}
