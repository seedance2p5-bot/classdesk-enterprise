# DESIGN.md — Visual system

Source rules: ECC frontend-design-direction + design-system, Anthropic frontend-design, Impeccable (critique/audit, anti-slop), Taste Skill (art direction + browser check), UI-UX Pro Max (education dashboard reasoning). Extracted, applied every step. No plugins installed.

## Direction (one sentence)
A Pakistani school register come to software: deep teal cover, gold rules, cream pages, hardworking tables — quiet, symmetrical, scannable at arm's length on a phone in a classroom.

## Tokens
- `--teal-900 #07332f` (cover/sidebar), `--teal-700 #0b5750`, `--teal-600 #0e6e63`, `--teal-50 #eef6f3`
- `--gold #c9a227`, `--gold-soft #f3e9c8`
- `--paper #fbfaf6`, `--ink #14201d`, `--muted #5c6b66`, `--line #d9e2dc`
- `--ok #177245`, `--warn #9a6a00`, `--bad #b3261e`, `--info #1759a6`
- Radius: 12px cards, 8px controls. No pill-everything. Shadow: one soft shadow only on raised sheets.
- Type: one family stack — `"Noto Sans", system-ui` body; headings same family, 700, tight. Numbers tabular.
- Spacing: strict 4/8 scale (4,8,16,24,32). Symmetrical PC + mobile: same order, same alignment.

## Layout
- Desktop: left sidebar (teal), top bar with global search, content page paper.
- Mobile: bottom nav (Dashboard, Students, Attendance, Fees, More). Same content order.
- No cards-in-cards. Tables/registers are flat ruled lists, not card grids.
- One memorable element: the gold rule + teal cover header with organisation name, like a register title page. Everything else quiet.

## Anti-slop (Impeccable + Taste + Anthropic, enforced)
No purple-blue gradient. No gradient decoration at all except none. No glassmorphism. No identical icon-tile cards. No ALL-CAPS eyebrows everywhere. No centred hero over stock gradient. No motion except answering an action. Graphs only where suitable (Super Admin/Principal/HR/Accounts, hide/show toggle); teachers get simple lists.

## States (ECC evidence contract)
Every screen handles loading (skeleton), empty (explain + next action), error (specific + retry), partial, success (confirm + undo where safe).

## Accessibility
Touch targets ≥44px. `user-select:none` on tap controls only (attendance buttons), text selectable elsewhere. Focus rings gold. Contrast AA for text on paper/teal.

## Browser check (Taste)
Each milestone: open in browser, PC + phone width, click main flow, check alignment symmetry, fix biggest issue first.
