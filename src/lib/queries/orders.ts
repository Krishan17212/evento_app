import "server-only";
import { prisma } from "@/lib/prisma";
import { eventInclude, toEventItem } from "@/lib/queries/events";

const buyerSelect = { select: { id: true, firstName: true, lastName: true, email: true } };

export const getNotifications = async (userId: string) => {
  const [sales, mine] = await Promise.all([
    prisma.order.findMany({
      where: { status: "paid", event: { organizerId: userId } },
      include: { buyer: buyerSelect, event: { select: { title: true } } },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.order.findMany({
      where: { buyerId: userId, status: "paid" },
      include: { event: { select: { title: true } } },
      orderBy: { createdAt: "desc" },
      take: 3,
    }),
  ]);

  return [
    ...sales.map((o) => ({
      id: `s-${o.id}`,
      kind: "sale" as const,
      text: `${o.buyer.firstName || "Someone"} bought ${o.quantity} × ${o.tierName} for ${o.event.title}`,
      href: "/dashboard/orders",
      at: o.createdAt,
    })),
    ...mine.map((o) => ({
      id: `t-${o.id}`,
      kind: "ticket" as const,
      text: `Your ticket for ${o.event.title} is confirmed`,
      href: "/tickets",
      at: o.createdAt,
    })),
  ]
    .sort((a, b) => +b.at - +a.at)
    .slice(0, 6);
};

export const getOrderForBuyer = async (orderId: string, userId: string) => {
  const order = await prisma.order.findFirst({
    where: { id: orderId, buyerId: userId },
    include: { event: { include: eventInclude } },
  });
  return order ? { ...order, event: toEventItem(order.event, true) } : null;
};

export const getMyTickets = async (userId: string) => {
  const orders = await prisma.order.findMany({
    where: { buyerId: userId, status: "paid" },
    include: { event: { include: eventInclude } },
    orderBy: { createdAt: "desc" },
  });
  // ticket holders can see the meeting link
  return orders.map((o) => ({ ...o, event: toEventItem(o.event, true) }));
};
