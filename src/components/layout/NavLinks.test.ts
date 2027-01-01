import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({ default: () => null }));
vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
vi.mock("motion/react", () => ({ motion: { span: () => null } }));

const { navLinks } = await import("@/components/layout/NavLinks");

const activeFor = (path: string) =>
  navLinks.filter((item) => item.match(path)).map((item) => item.name);

describe("navLinks", () => {
  it("marks Explore on the home page and event pages", () => {
    expect(activeFor("/")).toEqual(["Explore"]);
    expect(activeFor("/events/abc")).toEqual(["Explore"]);
  });

  it("marks My tickets on tickets and checkout", () => {
    expect(activeFor("/tickets")).toEqual(["My tickets"]);
    expect(activeFor("/checkout/return")).toEqual(["My tickets"]);
  });

  it("marks Dashboard on dashboard, create and edit", () => {
    expect(activeFor("/dashboard/orders")).toEqual(["Dashboard"]);
    expect(activeFor("/events/create")).toEqual(["Dashboard"]);
    expect(activeFor("/events/abc/edit")).toEqual(["Dashboard"]);
  });

  it("marks nothing on other pages", () => {
    expect(activeFor("/sign-in")).toEqual([]);
  });
});
