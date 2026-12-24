import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import EventForm from "@/components/create/EventForm";
import { getCategories, getEventForEdit } from "@/lib/queries/events";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Edit event" };

const EditForm = async ({ params }: { params: PageProps<"/events/[id]/edit">["params"] }) => {
  const { id } = await params;
  const user = await requireUser();
  const [data, categories] = await Promise.all([getEventForEdit(id, user.id), getCategories()]);
  if (!data) notFound();

  return <EventForm categories={categories} defaultValues={data.values} eventId={id} sold={data.sold} status={data.status} />;
};

export default function EditEventPage({ params }: PageProps<"/events/[id]/edit">) {
  return (
    <div className="wrap max-w-[860px] py-10">
      <h1 className="text-[34px] font-extrabold">Edit event</h1>
      <p className="mt-1 mb-7 text-muted-foreground">Changes go live as soon as you save.</p>
      <Suspense fallback={<div className="h-[600px] animate-pulse rounded-[18px] bg-secondary" />}>
        <EditForm params={params} />
      </Suspense>
    </div>
  );
}
