import { NextResponse, type NextRequest } from "next/server";
import { verifyWebhook } from "@clerk/nextjs/webhooks";
import { prisma } from "@/lib/prisma";

// Optional: keeps db users in sync with Clerk. The app also creates
// users on their first visit, so this is only needed for profile updates.
export async function POST(request: NextRequest) {
  try {
    const evt = await verifyWebhook(request);

    if (evt.type === "user.created" || evt.type === "user.updated") {
      const { id, email_addresses, primary_email_address_id, first_name, last_name, image_url, username } = evt.data;
      const email = email_addresses.find((e) => e.id === primary_email_address_id)?.email_address || email_addresses[0]?.email_address;
      if (!email) return NextResponse.json({ message: "No email" });

      const data = { clerkId: id, email, username, firstName: first_name || "", lastName: last_name || "", photo: image_url };
      await prisma.user.upsert({ where: { clerkId: id }, update: data, create: data });
    }

    if (evt.type === "user.deleted" && evt.data.id) {
      await prisma.user.deleteMany({ where: { clerkId: evt.data.id } });
    }

    return NextResponse.json({ message: "OK" });
  } catch (error: any) {
    return NextResponse.json({ message: error?.message || "Webhook error" }, { status: 400 });
  }
}
