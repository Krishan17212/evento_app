import { describe, expect, it } from "vitest";
import {
  capacity,
  formatDate,
  formatMoney,
  formatNumber,
  formatPrice,
  formUrlQuery,
  fromPrice,
  fullName,
  genTicketCode,
  initials,
  ticketsLeft,
  totalSold,
  utcToZonedInput,
  zonedToUtc,
} from "@/lib/utils";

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

describe("formUrlQuery", () => {
  it("sets and removes params", () => {
    expect(formUrlQuery("page=2&q=jazz", { q: null, city: "Pune" })).toBe("?page=2&city=Pune");
  });

  it("treats all and empty as removed", () => {
    expect(formUrlQuery("category=music", { category: "all" })).toBe("");
  });
});

describe("ticket counts", () => {
  const event = {
    tiers: [
      { price: 25, quantity: 10, sold: 4 },
      { price: 60, quantity: 5, sold: 5 },
    ],
  } as Parameters<typeof ticketsLeft>[0];

  it("adds up what is left, sold and capacity", () => {
    expect(ticketsLeft(event)).toBe(6);
    expect(totalSold(event)).toBe(9);
    expect(capacity(event)).toBe(15);
  });

  it("starts from the cheapest tier that still has tickets", () => {
    expect(fromPrice(event)).toBe(25);
  });
});

describe("genTicketCode", () => {
  it("builds an EVT code", () => {
    expect(genTicketCode()).toMatch(/^EVT-[A-Z2-9]{6}$/);
  });
});

describe("formatDate", () => {
  it("uses the event time zone", () => {
    const date = formatDate("2027-01-15T18:30:00Z", "Asia/Kolkata");
    expect(date.time).toBe("12:00 AM");
    expect(date.short).toBe("Jan 16");
  });

  it("changes with the time zone", () => {
    const date = formatDate("2027-01-15T18:30:00Z", "America/New_York");
    expect(date.short).toBe("Jan 15");
    expect(date.long).toContain("2027");
  });
});

describe("formatMoney and formatNumber", () => {
  it("always shows two decimals", () => {
    expect(formatMoney(5)).toBe("$5.00");
    expect(formatMoney(1234.5)).toBe("$1,234.50");
  });

  it("adds thousands separators", () => {
    expect(formatNumber(1200000)).toBe("1,200,000");
  });
});
