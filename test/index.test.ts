import { describe, expect, it } from "vitest";
import { formatEuro, fromGross, invoiceTotals, roundCents, vatOf } from "../src/index.js";

describe("vatOf", () => {
  it("calculates 21% and 9% in cents with commercial rounding", () => {
    expect(vatOf(10000, 21)).toBe(2100);
    expect(vatOf(1999, 21)).toBe(420); // 419.79
    expect(vatOf(250, 9)).toBe(23); // 22.5 rounds up
    expect(vatOf(-250, 9)).toBe(-23); // credit mirrors the invoice
    expect(vatOf(5000, "reverse-charge")).toBe(0);
  });
  it("refuses fractions of a cent", () => {
    expect(() => vatOf(10.5, 21)).toThrow(/whole cents/);
  });
});

describe("invoiceTotals", () => {
  it("rounds once per rate, not per line", () => {
    // Ten lines of 3 cents at 21%: per line 0.63 -> 1 cent each (10), on the total 30 * 21% = 6.3 -> 6.
    const t = invoiceTotals(Array.from({ length: 10 }, () => ({ net: 3, vat: 21 as const })));
    expect(t).toMatchObject({ net: 30, vatAmount: 6, gross: 36 });
  });
  it("groups mixed rates, quantities, credits and notes", () => {
    const t = invoiceTotals([
      { net: 12500, vat: 21, quantity: 2 },
      { net: 450, vat: 9, quantity: 3 },
      { net: -2500, vat: 21 },
      { net: 80000, vat: "reverse-charge" },
    ]);
    expect(t.perRate).toEqual([
      { vat: 21, net: 22500, vatAmount: 4725 },
      { vat: 9, net: 1350, vatAmount: 122 },
      { vat: "reverse-charge", net: 80000, vatAmount: 0 },
    ]);
    expect(t).toMatchObject({ net: 103850, vatAmount: 4847, gross: 108697 });
    expect(t.notes).toEqual(["VAT reverse-charged (btw verlegd)"]);
  });
  it("an empty invoice is zero", () => {
    expect(invoiceTotals([])).toEqual({ net: 0, vatAmount: 0, gross: 0, perRate: [], notes: [] });
  });
});

describe("fromGross", () => {
  it("splits gross so that net + VAT is exactly the gross amount", () => {
    expect(fromGross(12100, 21)).toEqual({ net: 10000, vatAmount: 2100 });
    for (const g of [1, 99, 1234, 99999]) {
      const s = fromGross(g, 9);
      expect(s.net + s.vatAmount).toBe(g);
    }
  });
});

describe("formatting", () => {
  it("roundCents is symmetric and formatEuro uses Dutch notation", () => {
    expect(roundCents(2.5)).toBe(3);
    expect(roundCents(-2.5)).toBe(-3);
    expect(formatEuro(123456)).toBe("€ 1.234,56");
    expect(formatEuro(-5)).toBe("-€ 0,05");
    expect(formatEuro(0)).toBe("€ 0,00");
  });
});
