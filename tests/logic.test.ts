import { describe, expect, it } from "vitest";
import { buildOrder, npsScore, parseTicketCode, seatPosition, toEnglishDigits, validateRegistration } from "@/lib/logic";
import type { TicketTier } from "@/lib/types";

// Standard: 100 seats, only 99 and 100 are still free.
const tiers: TicketTier[] = [
  { id: "std", name: "Standard", perks: "", price: 500_000, capacity: 100, sold: 98, taken: Array.from({ length: 98 }, (_, i) => i + 1) },
  { id: "vip", name: "VIP", perks: "", price: 1_200_000, capacity: 20, sold: 0, taken: [] },
];

describe("buildOrder", () => {
  it("prices the chosen seats and adds a 5% service fee", () => {
    const order = buildOrder(tiers, { std: [99], vip: [4, 3] });
    expect(order.subtotal).toBe(2_900_000);
    expect(order.fee).toBe(145_000);
    expect(order.total).toBe(3_045_000);
    expect(order.count).toBe(3);
    expect(order.lines[1].seats).toEqual([3, 4]);
  });
  it("rejects an empty selection", () => {
    expect(() => buildOrder(tiers, { std: [] })).toThrow();
  });
  it("rejects a seat that is already sold", () => {
    expect(() => buildOrder(tiers, { std: [5] })).toThrow();
  });
  it("rejects more than 8 tickets per order", () => {
    expect(() => buildOrder(tiers, { vip: [1, 2, 3, 4, 5, 6, 7, 8, 9] })).toThrow();
  });
  it("rejects unknown tiers, seats outside the section, and duplicates", () => {
    expect(() => buildOrder(tiers, { nope: [1] })).toThrow();
    expect(() => buildOrder(tiers, { vip: [21] })).toThrow();
    expect(() => buildOrder(tiers, { vip: [0] })).toThrow();
    expect(() => buildOrder(tiers, { vip: [1.5] })).toThrow();
    expect(() => buildOrder(tiers, { vip: [2, 2] })).toThrow();
  });
});

describe("seatPosition", () => {
  it("turns a seat number into row and seat (12 seats per row)", () => {
    expect(seatPosition(1)).toEqual({ row: 1, seat: 1 });
    expect(seatPosition(12)).toEqual({ row: 1, seat: 12 });
    expect(seatPosition(13)).toEqual({ row: 2, seat: 1 });
  });
});

describe("parseTicketCode", () => {
  it("reads the code from a QR link or from typed text", () => {
    expect(parseTicketCode("https://eventora.ir/verify/EVT-74LG-SBVX")).toBe("EVT-74LG-SBVX");
    expect(parseTicketCode("  evt-74lg-sbvx ")).toBe("EVT-74LG-SBVX");
  });
  it("ignores unrelated QR codes", () => {
    expect(parseTicketCode("https://example.com/hello")).toBeNull();
  });
});

describe("validateRegistration", () => {
  const good = { fullName: "سارا محمدی", email: "sara@example.com", phone: "۰۹۱۲۳۴۵۶۷۸۹", city: "تهران", password: "Secret123" };
  it("accepts valid input, including Persian digits in the phone number", () => {
    expect(validateRegistration(good)).toEqual({});
  });
  it("reports each invalid field", () => {
    const errors = validateRegistration({ fullName: "س", email: "x", phone: "123", city: "", password: "123" });
    expect(Object.keys(errors).sort()).toEqual(["email", "fullName", "password", "phone"]);
  });
});

describe("helpers", () => {
  it("converts Persian and Arabic digits", () => {
    expect(toEnglishDigits("۰۹۱۲٣٤")).toBe("091234");
  });
  it("computes net promoter score", () => {
    expect(npsScore([10, 9, 7, 2])).toBe(25);
    expect(npsScore([])).toBe(0);
  });
});
