import { beforeEach, describe, expect, it, vi } from "vitest";

const getCurrentUser = vi.fn();
const getOrganizerOrders = vi.fn();

vi.mock("@/lib/session", () => ({ getCurrentUser }));
vi.mock("@/lib/queries/orders", () => ({ getOrganizerOrders }));

const { GET } = await import("./route");

const order = {
  ticketCode: "EV-ABC123",
  buyer: { firstName: "Ann", lastName: "Lee", email: "ann@example.com" },
  event: { title: 'The "Big" Show' },
  tierName: "General",
  quantity: 2,
  totalAmount: 40,
  promoCode: null,
  status: "paid",
  checkedInAt: null,
  createdAt: new Date("2027-01-02T10:00:00.000Z"),
};

const call = (query = "") => GET(new Request(`http://localhost:3000/api/orders/export${query}`));

beforeEach(() => {
  vi.clearAllMocks();
  getCurrentUser.mockResolvedValue({ id: "u1" });
  getOrganizerOrders.mockResolvedValue([order]);
});

describe("orders export route", () => {
  it("returns 401 when signed out", async () => {
    getCurrentUser.mockResolvedValue(null);
    const res = await call();
    expect(res.status).toBe(401);
    expect(getOrganizerOrders).not.toHaveBeenCalled();
  });

  it("passes the page filters to the query", async () => {
    await call("?event=e1&status=paid&q=ann");
    expect(getOrganizerOrders).toHaveBeenCalledWith({ organizerId: "u1", eventId: "e1", status: "paid", q: "ann" });
  });

  it("leaves out filters that are not in the url", async () => {
    await call();
    expect(getOrganizerOrders).toHaveBeenCalledWith({
      organizerId: "u1",
      eventId: undefined,
      status: undefined,
      q: undefined,
    });
  });

  it("writes a header row and one row per order", async () => {
    const res = await call();
    const lines = (await res.text()).split("\n");
    expect(res.headers.get("Content-Type")).toContain("text/csv");
    expect(res.headers.get("Content-Disposition")).toContain("evento-orders.csv");
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain('"Ticket","Buyer","Email"');
    expect(lines[1]).toContain('"EV-ABC123","Ann Lee","ann@example.com"');
    expect(lines[1]).toContain('"40.00"');
  });

  it("doubles quotes inside a cell and marks check in", async () => {
    getOrganizerOrders.mockResolvedValue([{ ...order, checkedInAt: new Date() }]);
    const line = (await (await call()).text()).split("\n")[1];
    expect(line).toContain('"The ""Big"" Show"');
    expect(line).toContain('"yes"');
  });
});
