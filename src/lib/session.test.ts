import { beforeEach, describe, expect, it, vi } from "vitest";

const prisma = { user: { findUnique: vi.fn(), upsert: vi.fn() } };
const auth = vi.fn();
const currentUser = vi.fn();
const redirect = vi.fn(() => {
  throw new Error("NEXT_REDIRECT");
});

vi.mock("server-only", () => ({}));
vi.mock("react", () => ({ cache: (fn: unknown) => fn }));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("@clerk/nextjs/server", () => ({ auth, currentUser }));
vi.mock("@/lib/prisma", () => ({ prisma }));

const { getCurrentUser, requireUser } = await import("@/lib/session");

beforeEach(() => {
  vi.clearAllMocks();
  auth.mockResolvedValue({ userId: "user_1" });
});

describe("getCurrentUser", () => {
  it("returns null when signed out", async () => {
    auth.mockResolvedValue({ userId: null });
    expect(await getCurrentUser()).toBeNull();
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
  });

  it("returns the db user when it exists", async () => {
    prisma.user.findUnique.mockResolvedValue({ id: "u1" });
    expect(await getCurrentUser()).toEqual({ id: "u1" });
    expect(currentUser).not.toHaveBeenCalled();
  });

  it("creates the user from Clerk on the first visit", async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    currentUser.mockResolvedValue({
      primaryEmailAddress: { emailAddress: "ann@example.com" },
      emailAddresses: [],
      username: "ann",
      firstName: "Ann",
      lastName: null,
      imageUrl: "http://img/a.png",
    });
    prisma.user.upsert.mockResolvedValue({ id: "u2" });
    expect(await getCurrentUser()).toEqual({ id: "u2" });
    const args = prisma.user.upsert.mock.calls[0][0];
    expect(args.where).toEqual({ email: "ann@example.com" });
    expect(args.create).toMatchObject({ clerkId: "user_1", firstName: "Ann", lastName: "" });
  });

  it("makes up an email when Clerk has none", async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    currentUser.mockResolvedValue({ primaryEmailAddress: null, emailAddresses: [], firstName: "", lastName: "" });
    await getCurrentUser();
    expect(prisma.user.upsert.mock.calls[0][0].where).toEqual({ email: "user_1@users.evento" });
  });
});

describe("requireUser", () => {
  it("sends signed out visitors to sign in", async () => {
    auth.mockResolvedValue({ userId: null });
    await expect(requireUser()).rejects.toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith("/sign-in");
  });

  it("returns the user when signed in", async () => {
    prisma.user.findUnique.mockResolvedValue({ id: "u1" });
    expect(await requireUser()).toEqual({ id: "u1" });
  });
});
