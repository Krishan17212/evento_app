import { prisma } from "@/lib/prisma";

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
const clean = (s: string) => s.replace(/[\;,]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");

// Add to calendar: a plain .ics file
export async function GET(request: Request, ctx: RouteContext<"/api/events/[id]/ics">) {
  const { id } = await ctx.params;
  const event = await prisma.event.findFirst({ where: { id, status: "published" } });
  if (!event) return new Response("Not found", { status: 404 });

  const url = `${new URL(request.url).origin}/events/${id}`;
  const body = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Evento//EN",
    "BEGIN:VEVENT",
    `UID:evento-${id}@evento.app`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(new Date(event.startDateTime))}`,
    `DTEND:${stamp(new Date(event.endDateTime))}`,
    `SUMMARY:${clean(event.title)}`,
    `LOCATION:${clean(event.isOnline ? "Online" : `${event.location}, ${event.city}`)}`,
    `DESCRIPTION:${clean(url)}`,
    `URL:${url}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const name = event.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return new Response(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}.ics"`,
    },
  });
}
