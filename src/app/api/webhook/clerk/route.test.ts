import { beforeEach, describe, expect, it, vi } from "vitest";

const prisma = { user: { upsert: vi.fn(), deleteMany: vi.fn() } };
const verifyWebhook = vi.fn();

vi.mock("@/lib/prisma", () => ({ prisma }));
vi.mock("@clerk/nextjs/webhooks", () => ({ verifyWebhook }));

const { POST } = await import("./route");

const call = () => POST({} as any);

const user = {
  id: "user_1",
  email_addresses: [
    { id: "e1", email_address: "first@example.com" },
    { id: "e2", email_address: "main@example.com" },
  ],
  primary_email_address_id: "e2",
  first_name: "Ann",
  last_name: null,
  image_url: "http://img/a.png",
  username: "ann",
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("clerk webhook", () => {
  it("returns 400 when the webhook does not verify", async () => {
    verifyWebhook.mockRejectedValue(new Error("bad signature"));
    const res = await call();
    expect(res.status).toBe(400);
    expect((await res.json()).message).toBe("bad signature");
  });

  it("saves the primary email on user.created", async () => {
    verifyWebhook.mockResolvedValue({ type: "user.created", data: user });
    await call();
    const args = prisma.user.upsert.mock.calls[0][0];
    expect(args.where).toEqual({ clerkId: "user_1" });
    expect(args.create).toMatchObject({ email: "main@example.com", firstName: "Ann", lastName: "" });
  });

  it("falls back to the first email when there is no primary", async () => {
    verifyWebhook.mockResolvedValue({ type: "user.updated", data: { ...user, primary_email_address_id: null } });
    await call();
    expect(prisma.user.upsert.mock.calls[0][0].update.email).toBe("first@example.com");
  });

  it("skips users without an email", async () => {
    verifyWebhook.mockResolvedValue({ type: "user.created", data: { ...user, email_addresses: [] } });
    const res = await call();
    expect(prisma.user.upsert).not.toHaveBeenCalled();
    expect((await res.json()).message).toBe("No email");
  });

  it("deletes the user on user.deleted", async () => {
    verifyWebhook.mockResolvedValue({ type: "user.deleted", data: { id: "user_1" } });
    await call();
    expect(prisma.user.deleteMany).toHaveBeenCalledWith({ where: { clerkId: "user_1" } });
  });
});
