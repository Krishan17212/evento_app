import { describe, expect, it } from "vitest";
import { eventDefaultValues, eventFormSchema } from "@/lib/validator";

const valid = {
  ...eventDefaultValues,
  title: "Sunset walk",
  categoryId: "cat1",
  description: "A relaxed evening walk along the river.",
  location: "River park",
  city: "Pune",
  startDateTime: "2027-01-15T18:00",
  endDateTime: "2027-01-15T20:00",
};

const messages = (values: unknown) => {
  const result = eventFormSchema.safeParse(values);
  return result.success ? [] : result.error.issues.map((i) => i.message);
};

describe("eventFormSchema", () => {
  it("accepts a complete in person event", () => {
    expect(eventFormSchema.safeParse(valid).success).toBe(true);
  });

  it("asks for a venue and city when in person", () => {
    const out = messages({ ...valid, location: "", city: "" });
    expect(out).toContain("Add the venue name");
    expect(out).toContain("Add the area and city");
  });

  it("asks for a meeting link when online", () => {
    expect(messages({ ...valid, isOnline: true, meetingUrl: "nope" })).toContain("Add a valid meeting link");
  });

  it("rejects an end before the start", () => {
    expect(messages({ ...valid, endDateTime: "2027-01-15T17:00" })).toContain("End must be after the start");
  });

  it("allows a free ticket inside a paid event", () => {
    const tiers = [{ name: "Early", price: "0", quantity: "5" }];
    expect(eventFormSchema.safeParse({ ...valid, tiers }).success).toBe(true);
  });

  it("rejects a ticket with no quantity", () => {
    const tiers = [{ name: "Early", price: "10", quantity: "0" }];
    expect(messages({ ...valid, tiers })).toContain("At least 1");
  });

  it("checks promo code format and discount", () => {
    const promoCodes = [{ code: "no", percentOff: "150" }];
    const out = messages({ ...valid, promoCodes });
    expect(out).toContain("3–20 letters or numbers");
    expect(out).toContain("1 to 100");
  });

  it("needs a title and time on each agenda row", () => {
    const agenda = [{ time: "", title: "Keynote", host: "" }];
    expect(messages({ ...valid, agenda })).toContain("Add a time");
  });
});
