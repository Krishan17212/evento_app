import { beforeEach, describe, expect, it, vi } from "vitest";

const auth = vi.fn();

// Builder stub that keeps the middleware and upload handler
const route = {
  middleware: undefined as undefined | (() => Promise<unknown>),
  onUploadComplete: undefined as undefined | ((arg: unknown) => Promise<unknown>),
};

const builder = {
  middleware: (fn: () => Promise<unknown>) => {
    route.middleware = fn;
    return builder;
  },
  onUploadComplete: (fn: (arg: unknown) => Promise<unknown>) => {
    route.onUploadComplete = fn;
    return builder;
  },
};

vi.mock("@clerk/nextjs/server", () => ({ auth }));
vi.mock("uploadthing/next", () => ({ createUploadthing: () => () => builder }));
vi.mock("uploadthing/server", () => ({
  UploadThingError: class UploadThingError extends Error {},
}));

await import("@/app/api/uploadthing/core");

beforeEach(() => {
  vi.clearAllMocks();
});

describe("eventImage upload", () => {
  it("blocks uploads when signed out", async () => {
    auth.mockResolvedValue({ userId: null });
    await expect(route.middleware?.()).rejects.toThrow("Please sign in first");
  });

  it("passes the user id on when signed in", async () => {
    auth.mockResolvedValue({ userId: "u1" });
    await expect(route.middleware?.()).resolves.toEqual({ userId: "u1" });
  });

  it("returns the file url after upload", async () => {
    const res = await route.onUploadComplete?.({
      file: { ufsUrl: "https://utfs.io/f/abc.png" },
    });
    expect(res).toEqual({ url: "https://utfs.io/f/abc.png" });
  });
});
