# nl-vat

Dutch VAT totals for invoices, in TypeScript, without dependencies.

- All amounts in **whole cents**, so totals never drift by floating point.
- VAT is rounded **once per rate** on the total of that rate, not per line.
- Commercial rounding, half away from zero, so a credit note mirrors its invoice exactly.
- Reverse charge (*btw verlegd*) and exempt (*vrijgesteld*) lines, with the note the invoice must show.

```ts
import { invoiceTotals, fromGross, formatEuro } from "nl-vat";

const t = invoiceTotals([
  { net: 12500, vat: 21, quantity: 2 },  // 2 x € 125,00
  { net: 450, vat: 9, quantity: 3 },     // 3 x € 4,50
  { net: 80000, vat: "reverse-charge" },
]);
// t.perRate  -> [{ vat: 21, net: 25000, vatAmount: 5250 }, { vat: 9, net: 1350, vatAmount: 122 }, { vat: "reverse-charge", ... }]
// t.notes    -> ["VAT reverse-charged (btw verlegd)"]
formatEuro(t.gross);                     // "€ 1.117,22"

fromGross(12100, 21);                    // { net: 10000, vatAmount: 2100 }
```

| Function | |
|---|---|
| `invoiceTotals(lines)` | Totals grouped per VAT code, with `net`, `vatAmount`, `gross`, `perRate` and `notes` |
| `vatOf(net, vat)` | VAT on one amount |
| `fromGross(gross, rate)` | Split an amount including VAT; net + VAT always equals the gross amount |
| `roundCents(x)` / `formatEuro(cents)` | Rounding and Dutch notation |

## Install

```sh
npm install github:SandeDesign/nl-vat
```

## Develop

```sh
npm install
npm test
```

This library calculates; it does not decide which rate or exemption applies to your situation.

MIT licensed. Made by [SandeDesign](https://github.com/SandeDesign), builders of a free invoicing app.
