import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronDown, Globe } from "lucide-react";
import EventArt from "@/components/shared/EventArt";
import { FadeUp, InView } from "@/components/shared/Motion";
import { StatusTag } from "@/components/home/EventCard";
import EventGrid from "@/components/home/EventGrid";
import BuyBar from "@/components/event/BuyBar";
import { getEventById, getRelatedEvents, getSavedIds } from "@/lib/queries/events";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { FAQ } from "@/lib/constants";
import { formatPrice, fromPrice, fullName, initials, isEnded, ticketsLeft } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/events/[id]">): Promise<Metadata> {
  const { id } = await params;
  const event = await prisma.event.findUnique({ where: { id }, select: { title: true, description: true, imageUrl: true, status: true } });
  if (!event || event.status !== "published") return { title: "Event not found" };
  return {
    title: event.title,
    description: event.description.slice(0, 160),
    openGraph: event.imageUrl ? { images: [event.imageUrl] } : undefined,
  };
}

const EventDetails = async ({ params }: { params: PageProps<"/events/[id]">["params"] }) => {
  const { id } = await params;
  const user = await getCurrentUser();
  const data = await getEventById(id, user?.id, true);
  if (!data) notFound();

  const { event, isOrganizer } = data;
  const [related, savedIds, hosted] = await Promise.all([
    getRelatedEvents(event),
    getSavedIds(user?.id),
    prisma.event.count({ where: { organizerId: event.organizer.id, status: "published" } }),
  ]);
  const hosts = [...new Set(event.agenda.map((a) => a.host).filter(Boolean))];
  const organizer = fullName(event.organizer);
  const left = ticketsLeft(event);
  const mapQuery = encodeURIComponent(`${event.location}, ${event.city}`);

  return (
    <div className="event_details wrap pt-6 pb-24 lg:pb-10">
      <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-primary">Explore</Link>/
        {event.category && <><Link href={`/?category=${event.category.name}#events`} className="hover:text-primary">{event.category.name}</Link>/</>}
        <span className="truncate font-semibold text-foreground">{event.title}</span>
      </nav>

      {event.status === "draft" && (
        <div className="mb-5 rounded-xl bg-warning/12 p-3.5 text-sm font-semibold text-warning">
          This is a draft. Only you can see it. <Link href={`/events/${event.id}/edit`} className="underline">Publish it</Link> when it&apos;s ready.
        </div>
      )}

      {/* Ticket box sits under the poster on phones, in the right column on desktop */}
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:grid-rows-[auto_1fr]">
        <FadeUp className="relative aspect-video min-w-0 overflow-hidden rounded-[18px]">
          <EventArt title={event.title} imageUrl={event.imageUrl} category={event.category?.name} seed={event.id} className="absolute inset-0" priority sizes="(max-width: 1024px) 100vw, 800px" />
          <div className="absolute top-4 left-4"><StatusTag event={event} /></div>
        </FadeUp>

        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          {/* Simple price box, ticket tiers come next */}
          <div id="ticket-box" className="surface p-6">
            <small className="text-xs font-bold tracking-wider text-muted-foreground uppercase">Tickets</small>
            <b className="mt-1 block text-2xl">{left > 0 ? formatPrice(fromPrice(event)) : "Sold out"}</b>
            <span className="text-sm text-muted-foreground">{left} left</span>
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-10 lg:pt-2">

          <InView>
            <h2 className="mb-3.5 text-[22px] font-bold">About this event</h2>
            <p className="text-[16.5px] leading-[1.75] whitespace-pre-line text-muted-foreground">{event.description}</p>
          </InView>

          {hosts.length > 0 && (
            <InView>
              <h2 className="mb-3.5 text-[22px] font-bold">{event.category?.name === "Music" ? "Lineup" : "Hosts and speakers"}</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {hosts.map((name) => (
                  <div key={name} className="surface flex items-center gap-3 p-3.5">
                    <span className="bg-grad grid size-11 shrink-0 place-items-center rounded-full text-sm font-bold text-white">{initials(name)}</span>
                    <b className="truncate">{name}</b>
                  </div>
                ))}
              </div>
            </InView>
          )}

          {event.agenda.length > 0 && (
            <InView>
              <h2 className="mb-3.5 text-[22px] font-bold">Schedule</h2>
              <ol className="flex flex-col">
                {event.agenda.map((item, index) => (
                  <li key={`${item.time}-${index}`} className="grid grid-cols-[70px_20px_1fr] gap-3">
                    <time className="pt-0.5 text-sm font-bold text-primary tabular-nums">{item.time}</time>
                    <span className="relative flex justify-center">
                      <i className="relative z-10 mt-1.5 size-3 rounded-full border-[3px] border-primary bg-card" />
                      {index < event.agenda.length - 1 && <i className="absolute top-4 bottom-0 w-0.5 bg-border" />}
                    </span>
                    <div className="pb-6">
                      <b className="block">{item.title}</b>
                      {item.host && <span className="text-sm text-muted-foreground">{item.host}</span>}
                    </div>
                  </li>
                ))}
              </ol>
            </InView>
          )}

          <InView>
            <h2 className="mb-3.5 text-[22px] font-bold">Location</h2>
            {event.isOnline ? (
              <div className="surface flex items-center gap-3 p-5">
                <Globe className="size-5 shrink-0 text-primary" />
                <div>
                  <b className="block">Online event</b>
                  <span className="text-sm text-muted-foreground">
                    {event.meetingUrl ? "Your join link is in the ticket box and in My tickets." : "The join link shows up in My tickets after you book."}
                  </span>
                </div>
              </div>
            ) : (
              <div className="surface overflow-hidden">
                <iframe title={`Map of ${event.location}`} src={`https://www.google.com/maps?q=${mapQuery}&output=embed`} className="h-[240px] w-full border-0 dark:opacity-85 dark:invert-[.9] dark:hue-rotate-180" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
                <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <b className="block">{event.location}</b>
                    <span className="text-sm text-muted-foreground">{event.city}</span>
                  </div>
                  <a href={`https://www.google.com/maps/dir/?api=1&destination=${mapQuery}`} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
                    Get directions
                  </a>
                </div>
              </div>
            )}
          </InView>

          <InView>
            <h2 className="mb-3.5 text-[22px] font-bold">Good to know</h2>
            <div className="flex flex-col gap-2.5">
              {FAQ.map((item) => (
                <details key={item.q} className="surface group px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold">
                    {item.q}
                    <ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">{item.a}</p>
                </details>
              ))}
            </div>
          </InView>

          <InView className="surface flex items-center gap-4 p-5">
            <span className="bg-grad grid size-14 shrink-0 place-items-center overflow-hidden rounded-full text-lg font-bold text-white">
              {event.organizer.photo ? <Image src={event.organizer.photo} alt="" width={56} height={56} className="size-full object-cover" /> : initials(organizer)}
            </span>
            <div className="min-w-0">
              <small className="text-xs font-bold tracking-wider text-muted-foreground uppercase">Organizer</small>
              <b className="block truncate text-lg">{organizer}</b>
              <span className="text-sm text-muted-foreground">{hosted} event{hosted === 1 ? "" : "s"} hosted on Evento</span>
            </div>
          </InView>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-6 text-[28px] font-extrabold">You might also like</h2>
          <EventGrid events={related} savedIds={savedIds} signedIn={!!user} />
        </section>
      )}

      {!isEnded(event) && !isOrganizer && <BuyBar label={left > 0 ? "From" : "Sold out"} price={left > 0 ? formatPrice(fromPrice(event)) : "Waitlist"} />}
    </div>
  );
};

const DetailsSkeleton = () => (
  <div className="wrap grid gap-8 pt-14 lg:grid-cols-[minmax(0,1fr)_400px]">
    <div className="aspect-video animate-pulse rounded-[18px] bg-secondary" />
    <div className="h-[520px] animate-pulse rounded-[18px] bg-secondary" />
  </div>
);

export default function EventPage({ params }: PageProps<"/events/[id]">) {
  return (
    <Suspense fallback={<DetailsSkeleton />}>
      <EventDetails params={params} />
    </Suspense>
  );
}
