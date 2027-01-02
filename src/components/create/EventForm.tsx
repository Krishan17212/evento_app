"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useFieldArray, useForm, useWatch, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "motion/react";
import { Check, Globe, MapPin, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import ImageDrop from "@/components/create/ImageDrop";
import EventArt from "@/components/shared/EventArt";
import { createCategory, createEvent, updateEvent } from "@/lib/actions/event.actions";
import { REFUND_POLICIES, TIMEZONES } from "@/lib/constants";
import { eventFormSchema, type EventFormValues } from "@/lib/validator";
import { cn, formatDate, formatPrice, zonedToUtc } from "@/lib/utils";

type Props = {
  categories: { id: string; name: string }[];
  defaultValues: EventFormValues;
  eventId?: string;
  sold?: Record<string, number>;
  status?: string;
};

const steps = ["Basics", "When and where", "Tickets", "Review"];

const stepFields: FieldPath<EventFormValues>[][] = [
  ["title", "categoryId", "description", "imageUrl"],
  ["isOnline", "location", "city", "meetingUrl", "startDateTime", "endDateTime", "timezone", "agenda"],
  ["isFree", "tiers", "promoCodes", "refundPolicy"],
  [],
];

const Field = ({ label, error, hint, children, className }: { label: string; error?: string; hint?: string; children: React.ReactNode; className?: string }) => (
  <label className={cn("flex min-w-0 flex-col gap-1.5", className)}>
    <span className="field-label">{label}</span>
    {children}
    {error ? <span role="alert" className="field-error">{error}</span> : hint ? <span className="text-[12.5px] text-muted-foreground">{hint}</span> : null}
  </label>
);

const Toggle = ({ checked, onChange, label, text }: { checked: boolean; onChange: (v: boolean) => void; label: string; text?: string }) => (
  <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex items-center justify-between gap-4 rounded-2xl bg-secondary p-4 text-left">
    <span>
      <b className="block text-[15px]">{label}</b>
      {text && <span className="text-[13px] text-muted-foreground">{text}</span>}
    </span>
    <span className={cn("flex h-7 w-12 shrink-0 rounded-full p-1 transition-colors", checked ? "justify-end bg-primary" : "justify-start bg-border")}>
      <motion.i layout transition={{ type: "spring", stiffness: 600, damping: 32 }} className="block size-5 rounded-full bg-white shadow" />
    </span>
  </button>
);

const EventForm = ({ categories: initialCategories, defaultValues, eventId, sold = {}, status }: Props) => {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [pending, startTransition] = useTransition();
  const [categories, setCategories] = useState(initialCategories);
  const [newCategory, setNewCategory] = useState("");
  const [addingCategory, setAddingCategory] = useState(false);

  const form = useForm<EventFormValues>({ resolver: zodResolver(eventFormSchema), defaultValues, mode: "onTouched" });
  const { register, setValue, trigger, handleSubmit, control, formState } = form;
  const errors = formState.errors;
  const tiers = useFieldArray({ control, name: "tiers" });
  const promos = useFieldArray({ control, name: "promoCodes" });
  const agenda = useFieldArray({ control, name: "agenda" });
  const v = useWatch({ control }) as EventFormValues;

  const goTo = async (next: number) => {
    if (next > step) {
      const ok = await trigger(stepFields[step], { shouldFocus: true });
      if (!ok) return;
      if (step === 1 && !eventId && zonedToUtc(v.startDateTime, v.timezone) < new Date()) {
        form.setError("startDateTime", { message: "The start date is in the past" }, { shouldFocus: true });
        return;
      }
    }
    setDirection(next > step ? 1 : -1);
    setStep(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleAddCategory = async () => {
    const res = await createCategory(newCategory);
    if (!res.success) return void toast.error(res.message);
    setCategories((list) => (list.some((c) => c.id === res.data.id) ? list : [...list, res.data].sort((a, b) => a.name.localeCompare(b.name))));
    setValue("categoryId", res.data.id, { shouldValidate: true });
    setNewCategory("");
    setAddingCategory(false);
  };

  const handleSave = (nextStatus: "published" | "draft") =>
    handleSubmit(
      (values) => {
        startTransition(async () => {
          const res = eventId ? await updateEvent(eventId, values, nextStatus) : await createEvent(values, nextStatus);
          if (!res.success) return void toast.error(res.message);
          toast.success(nextStatus === "draft" ? "Saved as a draft" : eventId ? "Changes saved" : "Your event is live");
          router.push(nextStatus === "draft" ? "/dashboard" : `/events/${res.data.id}`);
        });
      },
      () => toast.error("Some fields need a look. Go back and check each step")
    )();

  const category = categories.find((c) => c.id === v.categoryId)?.name;
  const startDate = v.startDateTime ? formatDate(zonedToUtc(v.startDateTime, v.timezone), v.timezone) : null;

  return (
    <>
      {/* Steps */}
      <ol className="mb-6 grid grid-cols-4 gap-2">
        {steps.map((name, index) => (
          <li key={name}>
            <button
              type="button"
              disabled={index >= step}
              onClick={() => goTo(index)}
              className={cn("flex w-full flex-col gap-2 text-left text-[13px] font-semibold disabled:cursor-default", index <= step ? "text-foreground" : "text-muted-foreground")}
            >
              <span className="h-1.5 overflow-hidden rounded-full bg-border">
                <motion.i initial={false} animate={{ width: index <= step ? "100%" : "0%" }} transition={{ duration: 0.35 }} className="bg-grad block h-full" />
              </span>
              <span className="flex items-center gap-1.5">
                <span className={cn("grid size-5 shrink-0 place-items-center rounded-full text-[11px]", index < step ? "bg-primary text-primary-foreground" : index === step ? "border-2 border-primary text-primary" : "border border-border")}>
                  {index < step ? <Check className="size-3" strokeWidth={3} /> : index + 1}
                </span>
                <span className="hidden sm:inline">{name}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>

      <form onSubmit={(e) => e.preventDefault()} noValidate className="event_form surface overflow-hidden p-5 sm:p-8">
        <AnimatePresence mode="wait" custom={direction} initial={false}>
          <motion.div
            key={step}
            custom={direction}
            variants={{ enter: (d: number) => ({ opacity: 0, x: d * 40 }), center: { opacity: 1, x: 0 }, exit: (d: number) => ({ opacity: 0, x: d * -40 }) }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col gap-5"
          >
            {step === 0 && (
              <>
                <h2 className="text-xl font-bold">The basics</h2>
                <Field label="Event title" error={errors.title?.message}>
                  <input {...register("title")} placeholder="Bangalore Startup Mixer" className="field-input" aria-invalid={!!errors.title} />
                </Field>
                <Field label="Category" error={errors.categoryId?.message}>
                  <div className="flex gap-2">
                    <select {...register("categoryId")} value={v.categoryId} className="field-input" aria-invalid={!!errors.categoryId}>
                      <option value="">Pick a category</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                    <button type="button" className="btn btn-ghost h-12 shrink-0" onClick={() => setAddingCategory(!addingCategory)}>
                      <Plus /> New
                    </button>
                  </div>
                </Field>
                <AnimatePresence>
                  {addingCategory && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="-mt-2 flex gap-2 overflow-hidden">
                      <input value={newCategory} onChange={(e) => setNewCategory(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleAddCategory())} placeholder="New category name" aria-label="New category name" className="field-input" autoFocus />
                      <button type="button" className="btn btn-primary h-12 shrink-0" onClick={handleAddCategory} disabled={!newCategory.trim()}>Add</button>
                    </motion.div>
                  )}
                </AnimatePresence>
                <Field label="Description" error={errors.description?.message} hint={`${v.description.length}/3000`}>
                  <textarea {...register("description")} placeholder="What's happening, who it's for and what to bring" className="field-input" aria-invalid={!!errors.description} />
                </Field>
                <div className="flex flex-col gap-1.5">
                  <span className="field-label">Cover image</span>
                  <ImageDrop value={v.imageUrl} onChange={(url) => setValue("imageUrl", url, { shouldDirty: true })} />
                </div>
              </>
            )}

            {step === 1 && (
              <>
                <h2 className="text-xl font-bold">When and where</h2>
                <div role="radiogroup" aria-label="Format" className="grid grid-cols-2 gap-3">
                  {[{ online: false, icon: MapPin, label: "In person", text: "At a venue" }, { online: true, icon: Globe, label: "Online", text: "Zoom, Meet or a stream" }].map((item) => (
                    <button key={item.label} type="button" role="radio" aria-checked={v.isOnline === item.online} onClick={() => setValue("isOnline", item.online)} className={cn("flex items-center gap-3 rounded-2xl border-2 p-4 text-left transition-colors", v.isOnline === item.online ? "border-primary bg-primary/8" : "border-border")}>
                      <item.icon className="size-5 shrink-0 text-primary" />
                      <span>
                        <b className="block">{item.label}</b>
                        <span className="text-[13px] text-muted-foreground">{item.text}</span>
                      </span>
                    </button>
                  ))}
                </div>
                {v.isOnline ? (
                  <Field label="Meeting link" error={errors.meetingUrl?.message} hint="Only people with a ticket can see it">
                    <input {...register("meetingUrl")} placeholder="https://meet.google.com/abc-defg-hij" className="field-input" aria-invalid={!!errors.meetingUrl} />
                  </Field>
                ) : (
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Venue" error={errors.location?.message}>
                      <input {...register("location")} placeholder="The Courtyard" className="field-input" aria-invalid={!!errors.location} />
                    </Field>
                    <Field label="Area and city" error={errors.city?.message}>
                      <input {...register("city")} placeholder="Indiranagar, Bengaluru" className="field-input" aria-invalid={!!errors.city} />
                    </Field>
                  </div>
                )}
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Starts" error={errors.startDateTime?.message}>
                    <input type="datetime-local" {...register("startDateTime")} className="field-input" aria-invalid={!!errors.startDateTime} />
                  </Field>
                  <Field label="Ends" error={errors.endDateTime?.message}>
                    <input type="datetime-local" {...register("endDateTime")} min={v.startDateTime} className="field-input" aria-invalid={!!errors.endDateTime} />
                  </Field>
                </div>
                <Field label="Time zone">
                  <select {...register("timezone")} className="field-input">
                    {TIMEZONES.map((tz) => (
                      <option key={tz.value} value={tz.value}>{tz.label}</option>
                    ))}
                  </select>
                </Field>

                <div className="flex flex-col gap-3 border-t border-border pt-5">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <b className="block">Schedule</b>
                      <span className="text-[13px] text-muted-foreground">Optional. Shows on the event page.</span>
                    </div>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => agenda.append({ time: "", title: "", host: "" })}>
                      <Plus /> Add slot
                    </button>
                  </div>
                  <AnimatePresence initial={false}>
                    {agenda.fields.map((field, index) => (
                      <motion.div key={field.id} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="grid grid-cols-[100px_minmax(0,1fr)_auto] gap-2 sm:grid-cols-[110px_minmax(0,1.3fr)_minmax(0,1fr)_auto]">
                        <input type="time" {...register(`agenda.${index}.time`)} aria-label="Time" className="field-input px-2.5" aria-invalid={!!errors.agenda?.[index]?.time} />
                        <input {...register(`agenda.${index}.title`)} placeholder="What's happening" aria-label="Slot title" className="field-input" aria-invalid={!!errors.agenda?.[index]?.title} />
                        <input {...register(`agenda.${index}.host`)} placeholder="Host (optional)" aria-label="Host" className="field-input col-span-2 row-start-2 sm:col-span-1 sm:row-start-auto" />
                        <button type="button" className="icon-btn size-12 rounded-xl" aria-label="Remove slot" onClick={() => agenda.remove(index)}>
                          <Trash2 className="size-4" />
                        </button>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <h2 className="text-xl font-bold">Tickets</h2>
                <Toggle checked={v.isFree} onChange={(on) => setValue("isFree", on)} label="Free event" text="People register without paying" />
                <div className="flex flex-col gap-3">
                  <AnimatePresence initial={false}>
                    {tiers.fields.map((field, index) => {
                      const tierSold = field.id && v.tiers[index]?.id ? sold[v.tiers[index].id!] || 0 : 0;
                      return (
                        <motion.div key={field.id} layout initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} className="grid gap-3 rounded-2xl border border-border p-4 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)_minmax(0,0.8fr)_auto] sm:items-start">
                          <Field label="Ticket name" error={errors.tiers?.[index]?.name?.message}>
                            <input {...register(`tiers.${index}.name`)} placeholder="General admission" className="field-input" aria-invalid={!!errors.tiers?.[index]?.name} />
                          </Field>
                          {!v.isFree && (
                            <Field label="Price (USD)" error={errors.tiers?.[index]?.price?.message}>
                              <input {...register(`tiers.${index}.price`)} inputMode="decimal" placeholder="25" className="field-input" aria-invalid={!!errors.tiers?.[index]?.price} />
                            </Field>
                          )}
                          <Field label="Quantity" error={errors.tiers?.[index]?.quantity?.message} hint={tierSold ? `${tierSold} sold` : undefined}>
                            <input {...register(`tiers.${index}.quantity`)} inputMode="numeric" placeholder="100" className="field-input" aria-invalid={!!errors.tiers?.[index]?.quantity} />
                          </Field>
                          <button type="button" className="icon-btn mt-[26px] size-12 rounded-xl" aria-label="Remove ticket type" disabled={tiers.fields.length <= 1 || tierSold > 0} onClick={() => tiers.remove(index)}>
                            <Trash2 className="size-4" />
                          </button>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                  {errors.tiers?.root?.message && <span className="field-error">{errors.tiers.root.message}</span>}
                  <button type="button" className="btn btn-ghost self-start" onClick={() => tiers.append({ name: "", price: v.isFree ? "0" : "", quantity: "50" })}>
                    <Plus /> Add ticket type
                  </button>
                </div>

                {!v.isFree && (
                  <div className="flex flex-col gap-3 border-t border-border pt-5">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <b className="block">Promo codes</b>
                        <span className="text-[13px] text-muted-foreground">Percent off, used at checkout</span>
                      </div>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => promos.append({ code: "", percentOff: "10" })}>
                        <Plus /> Add code
                      </button>
                    </div>
                    <AnimatePresence initial={false}>
                      {promos.fields.map((field, index) => (
                        <motion.div key={field.id} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="grid grid-cols-[minmax(0,1fr)_120px_auto] items-start gap-2">
                          <Field label="Code" error={errors.promoCodes?.[index]?.code?.message}>
                            <input {...register(`promoCodes.${index}.code`, { setValueAs: (s: string) => s.toUpperCase() })} placeholder="EARLY10" className="field-input uppercase" aria-invalid={!!errors.promoCodes?.[index]?.code} />
                          </Field>
                          <Field label="Off" error={errors.promoCodes?.[index]?.percentOff?.message}>
                            <span className="relative">
                              <input {...register(`promoCodes.${index}.percentOff`)} inputMode="numeric" className="field-input pr-8" aria-invalid={!!errors.promoCodes?.[index]?.percentOff} />
                              <span className="absolute top-1/2 right-3.5 -translate-y-1/2 font-semibold text-muted-foreground">%</span>
                            </span>
                          </Field>
                          <button type="button" className="icon-btn mt-[26px] size-12 rounded-xl" aria-label="Remove code" onClick={() => promos.remove(index)}>
                            <Trash2 className="size-4" />
                          </button>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                )}

                <div className="grid gap-5 border-t border-border pt-5 sm:grid-cols-2">
                  <Field label="Refunds">
                    <select {...register("refundPolicy")} className="field-input">
                      {Object.entries(REFUND_POLICIES).map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                      ))}
                    </select>
                  </Field>
                  <div className="flex flex-col justify-end">
                    <Toggle checked={v.showRemaining} onChange={(on) => setValue("showRemaining", on)} label="Show tickets left" />
                  </div>
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <h2 className="text-xl font-bold">Review and publish</h2>
                <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                  <div className="surface overflow-hidden">
                    <EventArt title={v.title} imageUrl={v.imageUrl} category={category} seed={v.title} glyph="bottom" className="aspect-[16/10]" sizes="400px" />
                    <div className="flex flex-col gap-1.5 p-4">
                      <span className="text-[13px] font-bold text-primary uppercase">{startDate ? `${startDate.day} · ${startDate.time}` : ""}</span>
                      <b className="text-lg leading-snug">{v.title}</b>
                      <span className="text-sm text-muted-foreground">{v.isOnline ? "Online event" : v.city}</span>
                      <span className="text-sm font-semibold">{v.isFree ? "Free" : `From ${formatPrice(Math.min(...v.tiers.map((t) => Number(t.price) || 0)))}`}</span>
                    </div>
                  </div>
                  <dl className="flex flex-col gap-3 text-sm">
                    <div><dt className="text-muted-foreground">Category</dt><dd className="font-semibold">{category}</dd></div>
                    <div><dt className="text-muted-foreground">Where</dt><dd className="font-semibold">{v.isOnline ? "Online" : `${v.location}, ${v.city}`}</dd></div>
                    <div><dt className="text-muted-foreground">Tickets</dt><dd className="font-semibold">{v.tiers.map((t) => `${t.name} (${v.isFree ? "free" : formatPrice(Number(t.price))} × ${t.quantity})`).join(", ")}</dd></div>
                    {v.promoCodes.length > 0 && <div><dt className="text-muted-foreground">Promo codes</dt><dd className="font-semibold">{v.promoCodes.map((p) => `${p.code} −${p.percentOff}%`).join(", ")}</dd></div>}
                    <div><dt className="text-muted-foreground">Refunds</dt><dd className="font-semibold">{REFUND_POLICIES[v.refundPolicy]}</dd></div>
                  </dl>
                </div>
                <div role="radiogroup" aria-label="Visibility" className="grid gap-3 sm:grid-cols-2">
                  {[{ value: "public", label: "Public", text: "Listed on Explore and in search" }, { value: "unlisted", label: "Unlisted", text: "Only people with the link" }].map((item) => (
                    <button key={item.value} type="button" role="radio" aria-checked={v.visibility === item.value} onClick={() => setValue("visibility", item.value as EventFormValues["visibility"])} className={cn("rounded-2xl border-2 p-4 text-left transition-colors", v.visibility === item.value ? "border-primary bg-primary/8" : "border-border")}>
                      <b className="block">{item.label}</b>
                      <span className="text-[13px] text-muted-foreground">{item.text}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </motion.div>
        </AnimatePresence>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6">
          {step > 0 ? (
            <button type="button" className="btn btn-ghost" onClick={() => goTo(step - 1)}>Back</button>
          ) : (
            <button type="button" className="btn btn-ghost" onClick={() => router.back()}>Cancel</button>
          )}
          {step < steps.length - 1 ? (
            <button type="button" className="btn btn-primary" onClick={() => goTo(step + 1)}>Continue</button>
          ) : (
            <div className="flex gap-2.5">
              {status !== "published" && (
                <button type="button" className="btn btn-ghost" disabled={pending} onClick={() => handleSave("draft")}>Save as draft</button>
              )}
              <button type="button" className="btn btn-primary" disabled={pending} onClick={() => handleSave("published")}>
                {pending ? "Saving…" : eventId && status === "published" ? "Save changes" : "Publish event"}
              </button>
            </div>
          )}
        </div>
      </form>
    </>
  );
};

export default EventForm;
