import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { auth, currentUser } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

// Gets the db user for the signed in Clerk user, creating it on first visit
// so the app works even without the Clerk webhook set up
export const getCurrentUser = cache(async () => {
  const { userId } = await auth();
  if (!userId) return null;

  const user = await prisma.user.findUnique({ where: { clerkId: userId } });
  if (user) return user;

  const clerkUser = await currentUser();
  if (!clerkUser) return null;

  const email = clerkUser.primaryEmailAddress?.emailAddress || clerkUser.emailAddresses[0]?.emailAddress || `${userId}@users.evento`;
  const data = {
    clerkId: userId,
    email,
    username: clerkUser.username,
    firstName: clerkUser.firstName || "",
    lastName: clerkUser.lastName || "",
    photo: clerkUser.imageUrl,
  };

  return prisma.user.upsert({ where: { email }, update: data, create: data });
});

export const requireUser = async () => {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  return user;
};
