import { Suspense } from "react";
import type { Metadata } from "next";
import EventForm from "@/components/create/EventForm";
import { getCategories } from "@/lib/queries/events";
import { requireUser } from "@/lib/session";
import { eventDefaultValues } from "@/lib/validator";

export const metadata: Metadata = { title: "Create event" };

const CreateForm = async () => {
  await requireUser();
  const categories = await getCategories();
  return <EventForm categories={categories} defaultValues={eventDefaultValues} />;
};

export default function CreateEventPage() {
  return (
    <div className="wrap max-w-[860px] py-10">
      <h1 className="text-[34px] font-extrabold">Create event</h1>
      <p className="mt-1 mb-7 text-muted-foreground">Four quick steps. You can change everything later.</p>
      <Suspense fallback={<div className="h-[600px] animate-pulse rounded-[18px] bg-secondary" />}>
        <CreateForm />
      </Suspense>
    </div>
  );
}
