import { z } from "zod";

export const eventFormSchema = z
  .object({
    title: z.string().trim().min(3, "Title must be at least 3 characters").max(120, "Keep the title under 120 characters"),
    categoryId: z.string().min(1, "Pick a category"),
    description: z
      .string()
      .trim()
      .min(20, "Tell people a bit more, at least 20 characters")
      .max(3000, "Keep it under 3000 characters"),
    imageUrl: z.string(),
    isOnline: z.boolean(),
    location: z.string().trim(),
    city: z.string().trim(),
    meetingUrl: z.string().trim(),
    startDateTime: z.string().min(1, "Pick a start date"),
    endDateTime: z.string().min(1, "Pick an end date"),
    timezone: z.string().min(1),
    agenda: z.array(z.object({ time: z.string(), title: z.string().trim(), host: z.string().trim() })),
    isFree: z.boolean(),
    tiers: z
      .array(
        z.object({
          id: z.string().optional(),
          name: z.string().trim().min(1, "Name this ticket"),
          price: z.string(),
          quantity: z.string(),
        })
      )
      .min(1, "Add at least one ticket type"),
    promoCodes: z.array(z.object({ code: z.string().trim(), percentOff: z.string() })),
    refundPolicy: z.enum(["7d", "24h", "none"]),
    showRemaining: z.boolean(),
    visibility: z.enum(["public", "unlisted"]),
  })
  .superRefine((v, ctx) => {
    const issue = (path: (string | number)[], message: string) => ctx.addIssue({ code: "custom", path, message });

    if (v.isOnline) {
      if (!/^https?:\/\/\S+\.\S+/.test(v.meetingUrl)) issue(["meetingUrl"], "Add a valid meeting link");
    } else {
      if (!v.location) issue(["location"], "Add the venue name");
      if (!v.city) issue(["city"], "Add the area and city");
    }
    if (v.startDateTime && v.endDateTime && v.endDateTime <= v.startDateTime) {
      issue(["endDateTime"], "End must be after the start");
    }
    v.tiers.forEach((t, i) => {
      // a paid event can still have a $0 ticket type, but not an empty or negative price
      if (!v.isFree && (!t.price.trim() || !(Number(t.price) >= 0))) issue(["tiers", i, "price"], "Add a price");
      if (!(Number.isInteger(Number(t.quantity)) && Number(t.quantity) >= 1)) issue(["tiers", i, "quantity"], "At least 1");
    });
    if (!v.isFree) {
      v.promoCodes.forEach((p, i) => {
        if (!/^[A-Z0-9]{3,20}$/i.test(p.code)) issue(["promoCodes", i, "code"], "3–20 letters or numbers");
        const off = Number(p.percentOff);
        if (!(off >= 1 && off <= 100)) issue(["promoCodes", i, "percentOff"], "1 to 100");
      });
    }
    v.agenda.forEach((a, i) => {
      if ((a.title || a.host) && !a.time) issue(["agenda", i, "time"], "Add a time");
      if ((a.time || a.host) && !a.title) issue(["agenda", i, "title"], "Add a title");
    });
  });

export type EventFormValues = z.infer<typeof eventFormSchema>;

export const eventDefaultValues: EventFormValues = {
  title: "",
  categoryId: "",
  description: "",
  imageUrl: "",
  isOnline: false,
  location: "",
  city: "",
  meetingUrl: "",
  startDateTime: "",
  endDateTime: "",
  timezone: "Asia/Kolkata",
  agenda: [],
  isFree: false,
  tiers: [
    { name: "General admission", price: "25", quantity: "100" },
    { name: "VIP", price: "60", quantity: "20" },
  ],
  promoCodes: [],
  refundPolicy: "7d",
  showRemaining: true,
  visibility: "public",
};
