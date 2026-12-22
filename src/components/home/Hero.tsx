import { Suspense } from "react";
import Link from "next/link";
import { FadeUp } from "@/components/shared/Motion";
import EventArt from "@/components/shared/EventArt";
import HeroSearch from "@/components/home/HeroSearch";
import { formatDate, formatNumber, formatPrice, fromPrice, placeName } from "@/lib/utils";
import type { EventItem } from "@/types";

type Props = { stats: { events: number; tickets: number; cities: number; featured: EventItem | null } };

const Hero = ({ stats }: Props) => {
  const event = stats.featured;
  const date = event ? formatDate(event.startDateTime, event.timezone) : null;

  return (
    <section className="hero_main relative overflow-hidden pt-16 pb-10 text-center">
      <div aria-hidden="true" className="pointer-events-none absolute top-[-400px] left-1/2 size-[760px] -translate-x-1/2 bg-[radial-gradient(circle,color-mix(in_srgb,var(--primary)_30%,transparent),transparent_65%)]" />
      <div className="wrap relative flex flex-col items-center">
        <FadeUp>
          <span className="pill pill-info px-3.5 py-1.5 text-[13px]">{formatNumber(stats.events)} events live on Evento</span>
        </FadeUp>
        <FadeUp delay={0.06}>
          <h1 className="mt-5 text-[clamp(38px,5.4vw,66px)] leading-[1.05] font-extrabold tracking-tight">
            Tonight&apos;s the night.
            <br />
            <span className="text-grad">Get your ticket.</span>
          </h1>
        </FadeUp>
        <FadeUp delay={0.12}>
          <p className="mx-auto mt-4 max-w-[50ch] text-[17px] leading-relaxed text-muted-foreground">
            Concerts, meetups, workshops and walks. Book in seconds, get a QR ticket, walk right in.
          </p>
        </FadeUp>
        <FadeUp delay={0.18} className="flex w-full justify-center">
          <Suspense>
            <HeroSearch />
          </Suspense>
        </FadeUp>
        <FadeUp delay={0.24} className="mt-6 flex flex-wrap justify-center gap-x-8 gap-y-2 text-sm text-muted-foreground">
          <span>
            <b className="mr-1.5 text-lg text-foreground">{formatNumber(stats.events)}</b>events
          </span>
          <span>
            <b className="mr-1.5 text-lg text-foreground">{formatNumber(stats.cities)}</b>cities
          </span>
          <span>
            <b className="mr-1.5 text-lg text-foreground">{formatNumber(stats.tickets)}</b>tickets sold
          </span>
        </FadeUp>

        {/* Featured ticket */}
        {event && date && (
          <FadeUp delay={0.32} className="mt-10 w-full max-w-[660px]">
            <Link href={`/events/${event.id}`} className="hero_ticket surface flex flex-col overflow-hidden text-left transition-transform hover:-translate-y-1 sm:flex-row">
              <EventArt title={event.title} imageUrl={event.imageUrl} category={event.category?.name} seed={event.id} className="min-h-[170px] sm:min-h-[190px] sm:w-[42%] sm:shrink-0" priority sizes="280px" />
              <div className="relative min-w-0 flex-1 border-t-2 border-dashed border-border p-[22px] sm:border-t-0 sm:border-l-2 sm:before:absolute sm:before:top-[-12px] sm:before:left-[-13px] sm:before:size-6 sm:before:rounded-full sm:before:bg-background sm:after:absolute sm:after:bottom-[-12px] sm:after:left-[-13px] sm:after:size-6 sm:after:rounded-full sm:after:bg-background">
                <span className="text-xs font-bold tracking-wider text-primary uppercase">{event.category?.name || "Featured"} · Admit one</span>
                <h3 className="mt-2 mb-1.5 text-[22px] leading-tight font-bold">{event.title}</h3>
                <p className="text-sm text-muted-foreground">
                  {date.day} · {date.time} · {placeName(event)}
                </p>
                <div className="mt-4 flex items-center justify-between gap-2.5">
                  <div>
                    <small className="text-muted-foreground">From</small>
                    <b className="block text-[26px]">{formatPrice(fromPrice(event))}</b>
                  </div>
                  <span className="btn btn-primary h-[42px]">Get tickets</span>
                </div>
              </div>
            </Link>
          </FadeUp>
        )}
      </div>
    </section>
  );
};

export default Hero;
