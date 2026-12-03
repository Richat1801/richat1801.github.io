# InvoiceKu — Invoice Generator for Freelancers & Small Businesses (UMKM)

A sample client deliverable: a single-file web app that lets a freelancer or
small business create a clean, printable invoice in under a minute — no sign-up,
no server, no dependencies.

## What it does

- **Invoice header** — sender/business name, invoice number, client name,
  invoice date, and optional due date.
- **Line items** — add/remove rows with description, quantity, and unit price;
  each row total is calculated live as you type.
- **Automatic totals** — subtotal, optional **PPN 11%** tax (toggle on/off),
  and grand total, all formatted in Indonesian Rupiah (`Rp416.250` style,
  dot thousand separators).
- **Auto-save** — everything is stored in the browser's `localStorage`, so the
  invoice is still there after a refresh or accidental tab close. A manual
  "Simpan" button and "Invoice Baru" (reset) are included.
- **Print / PDF** — the Print button renders a separate, clean invoice sheet
  (print stylesheet hides the whole editor; only the invoice prints), suitable
  for paper or "Save as PDF" from the browser print dialog. Dates print in
  Indonesian long format (e.g. *3 Desember 2026*).

## Tech

- One self-contained `index.html` — vanilla HTML/CSS/JS, **zero external
  dependencies**, works offline.
- Mobile-friendly responsive layout; tabular numbers so amounts align.
- Calculation core (`lineTotal`, `computeTotals`, `formatRp`) is pure and was
  verified with a Node test harness: 21 assertions covering line totals,
  tax on/off, PPN rounding (11% of Rp99.999 → Rp11.000), empty/invalid input,
  and Rupiah formatting up to billions — all passing.

## How to use

Open `index.html` in any modern browser. Fill in the fields, add items, then
click **Cetak / Simpan PDF**. That's it.

## Deliverable notes (for the client brief this samples)

- Scope: single-page tool, delivered as one file the client can host anywhere
  (or just open locally).
- Possible extensions on request: logo upload, multiple saved invoices /
  invoice history list, English language toggle, WhatsApp share of the PDF,
  custom tax rates, and recurring-invoice templates.
