import { describe, expect, it } from "vitest";
import { formatPrice, fullName, initials, utcToZonedInput, zonedToUtc } from "@/lib/utils";

describe("formatPrice", () => {
  it("shows free for zero", () => {
    expect(formatPrice(0)).toBe("Free");
  });

  it("drops cents on whole numbers", () => {
    expect(formatPrice(25)).toBe("$25");
  });

  it("keeps two decimals otherwise", () => {
    expect(formatPrice(12.5)).toBe("$12.50");
  });
});

describe("initials", () => {
  it("takes the first two letters", () => {
    expect(initials("ada lovelace byron")).toBe("AL");
  });

  it("falls back to a question mark", () => {
    expect(initials("")).toBe("?");
  });
});

describe("fullName", () => {
  it("joins first and last name", () => {
    expect(fullName({ firstName: "Ada", lastName: "Lovelace" })).toBe("Ada Lovelace");
  });

  it("falls back for a missing user", () => {
    expect(fullName(null)).toBe("Evento user");
  });
});

describe("time zones", () => {
  it("converts a local time to utc", () => {
    expect(zonedToUtc("2027-01-15T18:00", "Asia/Kolkata").toISOString()).toBe("2027-01-15T12:30:00.000Z");
  });

  it("round trips through a datetime input", () => {
    const utc = zonedToUtc("2027-01-15T18:00", "America/New_York");
    expect(utcToZonedInput(utc, "America/New_York")).toBe("2027-01-15T18:00");
  });
});
