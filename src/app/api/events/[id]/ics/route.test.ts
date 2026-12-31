import { beforeEach, describe, expect, it, vi } from "vitest";

const prisma = { event: { findFirst: vi.fn() } };

vi.mock("@/lib/prisma", () => ({ prisma }));

const { GET } = await import("./route");

const event = {
  title: "Rock Night, Live",
  location: "Main Hall",
  city: "Pune",
  isOnline: false,
  startDateTime: new Date("2027-03-05T18:30:00.000Z"),
  endDateTime: new Date("2027-03-05T21:00:00.000Z"),
};

const call = (id = "e1") =>
  GET(new Request(`http://localhost:3000/api/events/${id}/ics`), { params: Promise.resolve({ id }) } as any);

beforeEach(() => {
  vi.clearAllMocks();
  prisma.event.findFirst.mockResolvedValue(event);
});

describe("ics route", () => {
  it("returns 404 when the event is not published", async () => {
    prisma.event.findFirst.mockResolvedValue(null);
    const res = await call("nope");
    expect(res.status).toBe(404);
    expect(prisma.event.findFirst).toHaveBeenCalledWith({ where: { id: "nope", status: "published" } });
  });

  it("sends a calendar file with the event times", async () => {
    const res = await call();
    const body = await res.text();
    expect(res.headers.get("Content-Type")).toContain("text/calendar");
    expect(body).toContain("DTSTART:20270305T183000Z");
    expect(body).toContain("DTEND:20270305T210000Z");
    expect(body).toContain("URL:http://localhost:3000/events/e1");
  });

  it("escapes commas in the title and names the file from it", async () => {
    const res = await call();
    const body = await res.text();
    expect(body).toContain("SUMMARY:Rock Night\\, Live");
    expect(res.headers.get("Content-Disposition")).toBe('attachment; filename="rock-night-live.ics"');
  });

  it("uses Online as the location for online events", async () => {
    prisma.event.findFirst.mockResolvedValue({ ...event, isOnline: true });
    const body = await (await call()).text();
    expect(body).toContain("LOCATION:Online");
  });
});
