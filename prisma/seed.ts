import { config } from "dotenv";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../src/generated/prisma/client";

config({ path: [".env.local", ".env"], quiet: true });

const prisma = new PrismaClient({ adapter: new PrismaNeon({ connectionString: process.env.DATABASE_URL }) });

const DAY = 864e5;
const CATEGORIES = ["Tech", "Music", "Art", "Business", "Food", "Sports", "Wellness"];

const code = () => "EVT-" + Array.from({ length: 6 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 31)]).join("");

// IST date n days from today at the given hour
const at = (days: number, hour: number, min = 0) => {
  const d = new Date(Date.now() + days * DAY);
  const ist = new Date(d.getTime() + 5.5 * 36e5);
  return new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate(), hour, min) - 5.5 * 36e5);
};

const events = [
  {
    title: "Sunburn Arena: Neon Nights", cat: "Music", days: 3, hour: 19, len: 5, location: "Jawaharlal Nehru Stadium", city: "Pragati Vihar, New Delhi",
    description: "A full night of house and techno under the lights. Three headliners, a laser show and food trucks around the arena.\n\nGates open at 6 PM. 18+ only, bring an ID.",
    tiers: [["Early bird", 35, 200, 200], ["General admission", 49, 800, 512], ["VIP lounge", 120, 80, 61]], promos: [["NEON15", 15]],
    agenda: [["19:00", "Doors and warm-up set", "DJ Kavya"], ["20:30", "Live set", "Nucleya"], ["22:30", "Headline set", "Ritviz"]],
  },
  {
    title: "React India Meetup: Server Components in Production", cat: "Tech", days: 6, hour: 10, len: 6, location: "WeWork Galaxy", city: "Residency Road, Bengaluru",
    description: "Talks from teams shipping React Server Components at scale, a panel on caching and a hands-on workshop after lunch. Lunch and coffee included.",
    tiers: [["Community", 15, 150, 98], ["Workshop + talks", 39, 40, 31]], promos: [["EARLY10", 10], ["EVENTO20", 20]],
    agenda: [["10:00", "Check-in and coffee", ""], ["10:30", "Streaming at scale with RSC", "Aditi Rao"], ["12:00", "Caching panel", "Rahul Mehta"], ["14:00", "Hands-on workshop", "Neha Sharma"]],
  },
  {
    title: "Mumbai Street Food Walk", cat: "Food", days: 2, hour: 17, len: 3, location: "Mohammed Ali Road", city: "Bhendi Bazaar, Mumbai",
    description: "Eight stops, twenty bites. Kebabs, malpua and stories from the families that run these stalls for generations. Come hungry.",
    tiers: [["Walk + tastings", 22, 30, 26]], promos: [],
    agenda: [["17:00", "Meet at Minara Masjid gate", "Zoya Khan"], ["18:30", "Dessert stop", ""]],
  },
  {
    title: "Sunrise Yoga at Lodhi Garden", cat: "Wellness", days: 4, hour: 6, len: 2, location: "Lodhi Garden", city: "Lodhi Estate, New Delhi",
    description: "A gentle 90 minute flow for all levels, followed by herbal tea. Mats provided, just bring water.",
    tiers: [["Free pass", 0, 60, 41]], promos: [], free: true,
    agenda: [["06:00", "Breathwork", "Meera Iyer"], ["06:20", "Flow", "Meera Iyer"]],
  },
  {
    title: "Founders Breakfast: Raising Your Seed Round", cat: "Business", days: 9, hour: 8, len: 3, location: "The Leela Ambience", city: "Gurugram, Haryana",
    description: "Small-room breakfast with three seed investors. Bring your questions on valuation, SAFEs and how to run a tight raise.",
    tiers: [["Founder seat", 29, 40, 34]], promos: [["FOUNDER25", 25]],
    agenda: [["08:00", "Breakfast and intros", ""], ["08:45", "Fireside chat", "Kunal Shah"], ["09:45", "Open Q&A", ""]],
  },
  {
    title: "Watercolour Weekend Workshop", cat: "Art", days: 5, hour: 11, len: 4, location: "Kala Ghoda Arts Studio", city: "Fort, Mumbai",
    description: "Learn washes, layering and loose florals over one relaxed afternoon. All materials included, take home two finished pieces.",
    tiers: [["Seat + materials", 32, 18, 18]], promos: [],
    agenda: [["11:00", "Basics and colour mixing", "Ananya Desai"], ["13:00", "Florals", "Ananya Desai"]],
  },
  {
    title: "Next.js 16 Deep Dive (Online)", cat: "Tech", days: 1, hour: 19, len: 2, online: true,
    description: "A live walkthrough of Cache Components, proxy.ts and partial prefetching, with a Q&A at the end. The recording goes to everyone with a ticket.",
    tiers: [["Live + recording", 9, 500, 214], ["Free live seat", 0, 300, 300]], promos: [["LIVE50", 50]],
    agenda: [["19:00", "What changed in 16", "Krishna Iyer"], ["20:15", "Q&A", ""]],
  },
  {
    title: "Pune Half Marathon 2027", cat: "Sports", days: 21, hour: 5, len: 5, location: "Shaniwar Wada", city: "Kasba Peth, Pune",
    description: "21.1 km through the old city at sunrise. Timing chip, finisher medal and breakfast at the finish line.",
    tiers: [["5K fun run", 12, 600, 230], ["Half marathon", 28, 1200, 640]], promos: [],
    agenda: [["05:00", "Bib collection", ""], ["05:45", "Half marathon start", ""], ["06:15", "5K start", ""]],
  },
  {
    title: "Indie Nights: Acoustic Sessions", cat: "Music", days: 12, hour: 20, len: 3, location: "Hard Rock Cafe", city: "Koregaon Park, Pune",
    description: "Four indie artists, one stage, no amps louder than a guitar. Intimate seating, so grab a spot early.",
    tiers: [["Standing", 18, 120, 44], ["Table for two", 45, 20, 9]], promos: [["INDIE10", 10]],
    agenda: [["20:00", "Opening set", "Prateek Kuhad"], ["21:30", "Closing set", "When Chai Met Toast"]],
  },
  {
    title: "Hyderabad Biryani Festival", cat: "Food", days: 15, hour: 12, len: 8, location: "Hitex Exhibition Centre", city: "Madhapur, Hyderabad",
    description: "Thirty kitchens, one dish. Vote for the best biryani in the city and catch live cooking demos all day.",
    tiers: [["Entry + 3 tastings", 10, 2000, 1120]], promos: [],
    agenda: [["12:00", "Gates open", ""], ["15:00", "Live cook-off", "Chef Ranveer"]],
  },
  {
    title: "Design Systems Day", cat: "Tech", days: -6, hour: 10, len: 7, location: "Thoughtworks Office", city: "Koramangala, Bengaluru",
    description: "Talks on tokens, theming and keeping components in sync across web and mobile.",
    tiers: [["General", 20, 120, 118]], promos: [],
    agenda: [["10:00", "Tokens that scale", "Ishita Verma"]],
  },
];

const buyers = [
  ["Aarav", "Sharma"], ["Diya", "Patel"], ["Vihaan", "Reddy"], ["Ananya", "Gupta"], ["Ishaan", "Nair"], ["Saanvi", "Iyer"], ["Kabir", "Singh"], ["Myra", "Joshi"],
];

const main = async () => {
  for (const name of CATEGORIES) await prisma.category.upsert({ where: { name }, update: {}, create: { name } });
  const categories = Object.fromEntries((await prisma.category.findMany()).map((c) => [c.name, c.id]));

  // the newest real account hosts the demo events, so the dashboard has data
  const organizer =
    (await prisma.user.findFirst({ where: { NOT: { clerkId: { startsWith: "seed_" } } }, orderBy: { createdAt: "desc" } })) ||
    (await prisma.user.upsert({ where: { clerkId: "seed_host" }, update: {}, create: { clerkId: "seed_host", email: "host@evento.test", firstName: "Evento", lastName: "Host" } }));

  const people = [];
  for (const [firstName, lastName] of buyers) {
    const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}@evento.test`;
    people.push(await prisma.user.upsert({ where: { email }, update: {}, create: { clerkId: `seed_${firstName.toLowerCase()}`, email, firstName, lastName } }));
  }

  await prisma.event.deleteMany({ where: { title: { in: events.map((e) => e.title) } } });

  for (const e of events) {
    const tiers = e.tiers.map(([name, price, quantity, sold], position) => ({ name: name as string, price: price as number, quantity: quantity as number, sold: sold as number, position }));
    const event = await prisma.event.create({
      data: {
        title: e.title,
        description: e.description,
        categoryId: categories[e.cat],
        isOnline: !!e.online,
        location: e.location || "",
        city: e.city || "",
        meetingUrl: e.online ? "https://meet.google.com/evt-demo-link" : "",
        startDateTime: at(e.days, e.hour),
        endDateTime: new Date(+at(e.days, e.hour) + e.len * 36e5),
        isFree: !!e.free,
        agenda: e.agenda.map(([time, title, host]) => ({ time, title, host })),
        organizerId: organizer.id,
        views: tiers.reduce((s, t) => s + t.sold, 0) * 6 + 40,
        soldCount: tiers.reduce((s, t) => s + t.sold, 0),
        minPrice: Math.min(...tiers.map((t) => t.price)),
        tiers: { create: tiers },
        promoCodes: { create: e.promos.map(([c, p]) => ({ code: c as string, percentOff: p as number })) },
      },
      include: { tiers: true },
    });

    // a few real orders over the last two weeks, for the dashboard and check-in
    for (let i = 0; i < 6; i++) {
      const tier = event.tiers[i % event.tiers.length];
      const qty = 1 + (i % 3);
      await prisma.order.create({
        data: {
          eventId: event.id,
          buyerId: people[(i + e.days + 8) % people.length].id,
          tierId: tier.id,
          tierName: tier.name,
          quantity: qty,
          unitPrice: tier.price,
          totalAmount: tier.price * qty,
          ticketCode: code(),
          checkedInAt: e.days < 0 && i % 2 === 0 ? new Date() : null,
          createdAt: new Date(Date.now() - ((i * 2 + e.days) % 14) * DAY - i * 36e5),
        },
      });
    }
  }

  console.log(`Seeded ${events.length} events for ${organizer.firstName || organizer.email}`);
};

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
