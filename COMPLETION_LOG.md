# Completion Log — One Quick Check
Append entries here after every prompt ships. See CLAUDE.md for format.
---

## PROMPT #1 — Keep verdict stamp on screen; distinct reviewer turns
**Status:** ✅ Shipped
**Date:** 2026-12-12
**Commit:** 8a86f11 (merged as 5437df9, PR #1)
**Files changed:** src/components/CaptchaVerificationGate.tsx, src/lib/tribunal.ts
**Notes:** Interactive session, no queue number; logged as #1 because this file did not exist. Verified on production: the stamp and Continue button scroll into view and the four reviewer turns no longer repeat facts. `verify:workflows` was not run (needs the Inngest dev server). One live turn ran past the length cap and was cut with "..."; not fixed.

## PROMPT #2 — Swap double-check button colours
**Status:** ✅ Shipped
**Date:** 2026-12-13
**Commit:** merged as 4a7a4fd (PR #2)
**Files changed:** src/components/CaptchaVerificationGate.tsx
**Notes:** "Yes, I Meant to Succeed" is red and "Wait, Hold On" is green. Confirmed on production.

## PROMPT #3 — Sign the guestbook with your own name
**Status:** ✅ Shipped
**Date:** 2026-12-13
**Commit:** merged as 359eb45 (PR #3)
**Files changed:** src/app/api/runs/[runId]/guestbook/route.ts, src/lib/guestbook.ts, src/components/GeoCitiesReveal.tsx, src/components/HumanCertificate.tsx, src/db/schema.ts, src/db/migrate.ts, src/lib/bureau.ts, src/lib/types.ts
**Notes:** Added nullable `verified_humans.signed_name` to the live database by hand (also in migrate.ts). On production the form renders and a refused name shows its error; a successful signature was not submitted, because entries are permanent and public. The profanity filter is strict and refuses some innocent names (e.g. "Scunthorpe"). `verify:workflows` not run.

## PROMPT #4 — Contest polish (private guestbook names, automatic load crowd, share card, README)
**Status:** ✅ Shipped
**Date:** 2026-12-13
**Commit:** c5368f6
**Files changed:** src/lib/bureau.ts, src/lib/tribunal.ts, src/components/CaptchaVerificationGate.tsx, src/components/GeoCitiesReveal.tsx, src/components/PrimitiveProofReceipt.tsx, src/app/page.tsx, src/app/layout.tsx, src/app/opengraph-image.tsx, src/app/api/judge/summon/route.ts, README.md, docs/share-card.png
**Notes:** Typed guestbook names are now private to the signer. The synthetic crowd is summoned after the visitor's run is certified (not during it) so it cannot slow the visitor's own check; the visitor's own row therefore still reads "Batch of 1" while the crowd's rows show multi-row batches. No README recording was made. `npm run verify:workflows` still not run (needs the local Inngest dev server).

---

## PROMPT #5 — Expired notice wording
**Status:** ✅ Shipped
**Date:** 2026-12-13
**Commit:** see merge of fix/expired-notice-wording
**Files changed:** src/components/CaptchaVerificationGate.tsx, COMPLETION_LOG.md
**Notes:** The expired notice said "loading your submission"; the visitor is viewing someone else's entry, so it now reads "accessing this submission", matching the header and fine print. Type check and lint only.

---

## PROMPT #6 — Guest book names persist across runs
**Status:** ✅ Shipped
**Date:** 2026-12-13
**Commit:** see merge of fix/guestbook-names-persist
**Files changed:** src/lib/bureau.ts, src/app/api/runs/[runId]/route.ts, src/app/page.tsx, COMPLETION_LOG.md
**Notes:** A typed name was only shown to the run that typed it, and every pass through the gate is a new run, so a visitor's name vanished on their second pass. The browser now remembers the runs it finished (localStorage, last 8) and sends them with the snapshot request; the server shows and pins the names signed on those runs. Names stay private to everyone else. Signatures made before this change are still stored but the browser that made them has no record of the run, so they will not reappear for that visitor. No schema change.

---

## PROMPT #7 — Smaller automatic crowd
**Status:** ✅ Shipped
**Date:** 2026-12-13
**Commit:** see merge of fix/smaller-auto-crowd
**Files changed:** src/app/api/judge/summon/route.ts, src/app/page.tsx, src/components/GeoCitiesReveal.tsx, src/components/PrimitiveProofReceipt.tsx, README.md, COMPLETION_LOG.md
**Notes:** The Inngest account allows 5 concurrent steps across all apps. The automatic crowd of 12 behind every visitor filled them for about 35 seconds and triggered the "concurrency limit reached" banner. The automatic crowd is now 5 (one full batch); the manual Judge's Toolkit button still summons 12.

---
