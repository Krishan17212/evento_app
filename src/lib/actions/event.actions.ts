"use server";

import { refresh } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { handleError } from "@/lib/utils";
import type { ActionResult } from "@/types";

const signedIn = async () => {
  const user = await getCurrentUser();
  if (!user) throw new Error("Please sign in first");
  return user;
};

// Save / unsave
export const toggleSave = async (eventId: string): Promise<ActionResult<{ saved: boolean }>> => {
  try {
    const user = await signedIn();
    const key = { userId_eventId: { userId: user.id, eventId } };
    const existing = await prisma.savedEvent.findUnique({ where: key });

    if (existing) await prisma.savedEvent.delete({ where: key });
    else await prisma.savedEvent.create({ data: { userId: user.id, eventId } });

    refresh();
    return { success: true, data: { saved: !existing } };
  } catch (error: any) {
    return handleError(error);
  }
};

// Waitlist for sold out events
export const joinWaitlist = async (eventId: string): Promise<ActionResult> => {
  try {
    const user = await signedIn();
    await prisma.waitlistEntry.upsert({
      where: { userId_eventId: { userId: user.id, eventId } },
      update: {},
      create: { userId: user.id, eventId },
    });
    refresh();
    return { success: true, data: undefined };
  } catch (error: any) {
    return handleError(error);
  }
};

// Promo code preview on the checkout page
export const checkPromo = async (eventId: string, code: string): Promise<ActionResult<{ code: string; percentOff: number }>> => {
  try {
    const clean = code.trim().toUpperCase();
    const promo = await prisma.promoCode.findUnique({ where: { eventId_code: { eventId, code: clean } } });
    if (!promo) throw new Error(`"${clean}" isn't a valid code for this event`);
    return { success: true, data: { code: promo.code, percentOff: promo.percentOff } };
  } catch (error: any) {
    return handleError(error);
  }
};
