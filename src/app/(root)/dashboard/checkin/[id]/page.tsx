import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import CheckIn from "@/components/checkin/CheckIn";
import { getAttendees } from "@/lib/queries/orders";
import { requireUser } from "@/lib/session";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Check-in" };

const CheckInContent = async ({ params }: { params: PageProps<"/dashboard/checkin/[id]">["params"] }) => {
  const { id } = await params;
  const user = await requireUser();
  const data = await getAttendees(id, user.id);
  if (!data) notFound();
  const date = formatDate(data.event.startDateTime, data.event.timezone);

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/dashboard" className="hover:text-primary">Dashboard</Link>/
        <span className="truncate font-semibold text-foreground">Check-in</span>
      </nav>
      <h1 className="text-[30px] leading-tight font-extrabold">{data.event.title}</h1>
      <p className="mt-1 mb-7 text-muted-foreground">{date.long} · {date.time} · {data.event.isOnline ? "Online" : `${data.event.location}, ${data.event.city}`}</p>
      <CheckIn eventId={id} attendees={data.attendees} />
    </>
  );
};

export default function CheckInPage({ params }: PageProps<"/dashboard/checkin/[id]">) {
  return (
    <div className="wrap py-10">
      <Suspense fallback={<div className="h-[560px] animate-pulse rounded-[18px] bg-secondary" />}>
        <CheckInContent params={params} />
      </Suspense>
    </div>
  );
}
