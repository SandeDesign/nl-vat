/**
 * Dutch VAT for invoices, in whole cents. Amounts are integers (cents) so totals never drift by floating point.
 * Rounding is commercial (half away from zero) and happens once per rate on the total of that rate, which is how
 * Dutch invoices are normally calculated.
 */

export type Rate = 21 | 9 | 0;
/** A normal rate, or a line without VAT: reverse charge ("btw verlegd") or exempt ("vrijgesteld"). */
export type VatCode = Rate | "reverse-charge" | "exempt";

export interface Line { net: number; vat: VatCode; quantity?: number }
export interface RateTotal { vat: VatCode; net: number; vatAmount: number }
export interface Totals { net: number; vatAmount: number; gross: number; perRate: RateTotal[]; notes: string[] }

const NOTES: Record<"reverse-charge" | "exempt", string> = {
  "reverse-charge": "VAT reverse-charged (btw verlegd)",
  exempt: "Exempt from VAT (vrijgesteld van btw)",
};

/** Half away from zero, so a credit note mirrors its invoice exactly. */
export function roundCents(x: number): number {
  return Math.sign(x) * Math.round(Math.abs(x));
}

function assertCents(n: number, what: string): void {
  if (!Number.isInteger(n)) throw new Error(`${what} must be whole cents, got ${n}`);
}

/** VAT on a net amount in cents. */
export function vatOf(net: number, vat: VatCode): number {
  assertCents(net, "net");
  return typeof vat === "number" ? roundCents((net * vat) / 100) : 0;
}

/** Splits a gross amount (incl. VAT) into net and VAT. Net + VAT always equals the gross amount. */
export function fromGross(gross: number, rate: Rate): { net: number; vatAmount: number } {
  assertCents(gross, "gross");
  const net = roundCents((gross * 100) / (100 + rate));
  return { net, vatAmount: gross - net };
}

/** Invoice totals: lines grouped per VAT code, VAT rounded once per group. Credit lines (negative) are allowed. */
export function invoiceTotals(lines: Line[]): Totals {
  const groups = new Map<VatCode, number>();
  for (const l of lines) {
    const q = l.quantity ?? 1;
    assertCents(l.net, "net");
    if (!Number.isFinite(q)) throw new Error(`quantity must be a number, got ${q}`);
    groups.set(l.vat, (groups.get(l.vat) ?? 0) + roundCents(l.net * q));
  }
  const order: VatCode[] = [21, 9, 0, "reverse-charge", "exempt"];
  const perRate = order.filter((v) => groups.has(v)).map((v) => ({ vat: v, net: groups.get(v)!, vatAmount: vatOf(groups.get(v)!, v) }));
  const net = perRate.reduce((s, r) => s + r.net, 0);
  const vatAmount = perRate.reduce((s, r) => s + r.vatAmount, 0);
  const notes = perRate.flatMap((r) => (typeof r.vat === "string" ? [NOTES[r.vat]] : []));
  return { net, vatAmount, gross: net + vatAmount, perRate, notes };
}

/** Euro notation for display: 123456 -> "€ 1.234,56". */
export function formatEuro(cents: number): string {
  assertCents(cents, "amount");
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  const euros = Math.floor(abs / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${sign}€ ${euros},${String(abs % 100).padStart(2, "0")}`;
}
