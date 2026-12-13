# One Quick Check

> **Inngest × CodeTV — *12 Days of [weird] Workflows* Build-a-Thon Submission**  
> **Internal Codename:** *The Gate IS the Entry* · **Contest Rule 4 Certified:** Zero real poultry were harmed during the making of this checkbox.

**One Quick Check** uses all **12 Inngest TypeScript SDK v4 durable workflow primitives** to overengineer checking a single **`[ ] I am not a robot`** checkbox.

First-time visitors see an ordinary, clinical white security gate (`Human Verification Required`). The moment they click the box, **they never leave the verification screen**: one escalating CAPTCHA challenge popover at a time takes over the card—whimsical thinking statuses spinning inside the box, a pedantic 3×3 **"Select all squares that are pure red"** grid where every square is slightly off-red (complete with a headphones audio button that just plays a barnyard chicken squawk), a live turn-by-turn two-AI reviewer dispute debating their real mouse trajectory before being stamped `VERDICT IGNORED`, a fake triple-login wall, **Bartholomew the Senior Rubber Chicken**, a 5-second existential cooling-off countdown, and a post-success *"Did you MEAN to succeed?"* double-check. When the pompous procedural 3D vault hits 94%, it slams shut and snaps right back to an unchecked box claiming **"Verification expired while loading your submission. Please verify again."** Clicking a second time finally blasts open the 3D vault onto a **1997 GeoCities** page admitting there was never anything behind the checkbox. All 12 live Inngest primitives and judge test controls stay tucked cleanly inside the collapsed **`Inspect Workflow (12 Primitives)`** footer drawer so nothing ruins the deadpan illusion.

---

## 30-Second Judge Verification Guide

1. **Happy Path (~40–55 seconds):**
   - Click **`[ ] I am not a robot`** (try rapid rage-clicking 3–4 times to watch **Day 8 Debounce** consolidate impatient clicks live).
   - Attempt the 3×3 **"pure red"** CAPTCHA popover (every square is slightly off-red and gets pedantically rejected by name and hex; click the headphones audio icon to hear a chicken squawk; after two Verify attempts, challenge the test to advance). Meanwhile, **Day 9 Fan-Out** (3 forensic departments), **Day 2 Fail Fast** (`audit-fax-machine-permit`, 0 retries), **Day 3 Invoke** (`legacy-turing-notary` tripping `RetryAfterError("2s")` then recovering), and **Day 12 Agent Evals** (`tribunal-pairing` 50/50 experiment) run live behind the card.
   - Watch the **Two-AI Reviewer Dispute** play out turn by turn in real time before being overruled (`VERDICT IGNORED`), then complete **Day 4 Wait for Event** via the Parody Triple-Login + **Bartholomew's Ceremonial Altar** (hold Spacebar / type `SQUEAK` on desktop, or press-and-hold on touch).
   - Wait out the 5-second **Day 5 Existential Cooling-Off** sleep, confirm the post-success **"Wait—did you MEAN to succeed?"** double-check, survive the **94% Verification Expired** fakeout on Attempt 1, click the box one last time to open the procedural Three.js **"Ultra-HD Contest Entry Graphics"** vault, and land on the **1997 GeoCities Reveal**.
   - Expand **12-Primitive Proof Receipt** on the GeoCities page (or **`Inspect Workflow`** in the footer at any point) to inspect an honest breakdown of **Executed on This Run** vs. **Armed / Triggerable via Judge's Toolkit**, or open & print your **Notarized Human Certificate** signed by Bartholomew.

2. **Judge's Toolkit (Hidden Collapsible Footer on Act I / Console):**
   - **`Simulate Bot Click`**: Fires `captcha/bot.simulated` straight into `reject-simulated-bot`, proving **Day 2 Fail Fast** (`NonRetriableError` with `retries: 0`) and immediately stamping `SUSPECTED TOASTER — 0 RETRIES`.
   - **`Summon 12 Synthetic Applicants`**: Enqueues 12 mixed `vip-clumsy` and `economy-suspicious` synthetic runs so a solo judge can watch **Day 6 Concurrency Keys**, **Day 7 Throttling** (`20 / 5s`), **Day 10 Priority** (`+120s` messy humans jumping ahead of tidy bots), and **Day 11 Batching** (`batchSize > 1` in the GeoCities Guestbook) erupt in real time.

3. **Test `cancelOn` During Sleep (Day 5 + Day 12 Deferred Scorer):**
   - During the 5-second cooling-off countdown, click **`Actually, I Might Be a Robot (Cancel)`**.
   - Synchronously marks `cancelled_robot`, increments *Self-Confessed Robots* in Neon, cancels the sleeping workflow via `cancelOn`, and resolves Day 12's deferred `survival-scorer` with `survived: false`.

---

## All 12 Inngest Primitives (Days 1–12 Map)

All workflows use verified **Inngest TypeScript SDK v4 (`inngest@^4.8.0`)** patterns (`triggers: [...]` in function options, typed `eventType(..., { schema: staticSchema<T>() })` events, `step.invoke` with function references, `RetryAfterError`/`NonRetriableError`, and `scoreMiddleware()` in `src/inngest/client.ts`).

| Day | Primitive | Function ID | Location | SDK v4 Config | How to Trigger / Verify |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **01** | **Durable Steps** | `run-humanity-investigation` | `src/inngest/functions/run-humanity-investigation.ts` | `step.run("kebab-case-id", ...)` across intake, 4 tribunal turns, advisory override, and finalization | Automatic on every investigation; stages & AI turns checkpoint individually in Inngest Cloud. |
| **02** | **Fail Fast** | `audit-fax-machine-permit` + `reject-simulated-bot` | `src/inngest/functions/audit-fax-machine-permit.ts` & `src/inngest/functions/reject-simulated-bot.ts` | `retries: 0`, `throw new NonRetriableError(...)`, `onFailure` handler | **Every happy-path run** fires subordinate `audit-fax-machine-permit` (0 retries, waived cleanly); **Judge's Toolkit → `Simulate Bot Click`** fires `reject-simulated-bot` for outright toaster rejection. |
| **03** | **Invoke** | `legacy-turing-notary` | `src/inngest/functions/legacy-turing-notary.ts` | `step.invoke(..., { function: legacyTuringNotary, data })`, `retries: 4`, `throw new RetryAfterError(..., "2s")` on `attempt === 0` | Automatic on every run: visibly reports an ink outage on attempt 1, sleeps 2s, and affixes seal on attempt 2. |
| **04** | **Wait for Event** | `run-humanity-investigation` | `src/inngest/functions/run-humanity-investigation.ts` | Two `step.waitForEvent(...)` pauses (`captcha/ritual.completed` & `captcha/double-check.confirmed`) with Neon readiness timestamps | Complete Triple-Login + Bartholomew's Altar, then confirm the post-success double-check prompt. |
| **05** | **Sleep & Cancel** | `run-humanity-investigation` | `src/inngest/functions/run-humanity-investigation.ts` | `step.sleep("existential-cooling-off", "5s")` + `cancelOn: [{ event: investigationCancelled, match: "data.runId" }]` | Wait 5s to pass, or click **`Actually, I Might Be a Robot (Cancel)`** mid-countdown to trigger `cancelOn`. |
| **06** | **Concurrency Keys** | `run-humanity-investigation` | `src/inngest/functions/run-humanity-investigation.ts` & `src/db/migrate.ts` | `concurrency: [{ limit: 5 }, { key: "event.data.sessionId", limit: 1 }]` + Postgres partial unique index `idx_verification_runs_one_active_per_session` | Active on every run; visibly stressed by **Judge's Toolkit → `Summon 12 Synthetic Applicants`**. |
| **07** | **Throttling** | `mint-green-checkmark` | `src/inngest/functions/mint-green-checkmark.ts` | `throttle: { limit: 20, period: "5s" }` | Invoked at checkmark minting; queued DMV counter appears under **`Summon 12 Synthetic Applicants`**. |
| **08** | **Debounce** | `intake-click` | `src/inngest/functions/intake-click.ts` | `debounce: { key: "event.data.sessionId", period: "2s" }` | Rapidly click `[ ] I am not a robot` multiple times within 2s to collapse rage-clicks into 1 filing. |
| **09** | **Fan-Out** | `run-forensic-inspector` | `src/inngest/functions/run-forensic-inspector.ts` | `step.sendEvent(...)` dispatching 3 parallel `captcha/forensic.requested` events (`cursor-wobble`, `hesitation-psychometrics`, `tos-sincerity`), `retries: 3` | Automatic on every run; 3 independent department scorecards populate concurrently. |
| **10** | **Priority** | `run-humanity-investigation` | `src/inngest/functions/run-humanity-investigation.ts` | `priority: { run: "event.data.priorityTier == 'vip-clumsy' ? 120 : 0" }` | Messy human wobble (`vip-clumsy`) jumps +120s ahead of tidy synthetic runs during **`Summon 12 Synthetic Applicants`**. |
| **11** | **Batching** | `batch-certify-humans` | `src/inngest/functions/batch-certify-humans.ts` | `batchEvents: { maxSize: 5, timeout: "3s" }` on `captcha/human.certified` | Writes `batch_id` and `batch_size` to `verified_humans`; shows `Batch of N` (>1) under crowd load or **`Summon 12 Synthetic Applicants`**. |
| **12** | **Agent Evals** | `survival-scorer` + `run-humanity-investigation` | `src/inngest/functions/survival-scorer.ts` & `src/inngest/client.ts` | `scoreMiddleware()`, `group.experiment("tribunal-pairing", ...)`, `step.score(...)`, `defer(...)`, and `createScorer(...)` waiting on `captcha/outcome.recorded` | 50/50 split between `cynical-compliance` and `existential-philosophy` logged in Inngest Cloud; deferred scorer resolves on unlock or cancel. |

---

## Architecture & Act Breakdown

- **Single-Screen Verification Gate (`src/components/CaptchaVerificationGate.tsx` & `src/components/ColorGridChallenge.tsx`)**: Clean light-mode verification box (`Build-a-Thon Submission | Verification Required`) that silently captures real pointer telemetry (`x`, `y`, `t`, wobble variance, overshoot, dwell time, hold duration, pointer type) and keeps the visitor trapped inside escalating reCAPTCHA-style popovers: the 3×3 slightly-off-red color grid (+ chicken-squawk audio button), live turn-by-turn 2-AI reviewer dispute (Gemini Flash with a 2.2s/turn, 8s shared budget and deterministic telemetry-aware fallback), advisory red override stamp, Triple-Login wall, Bartholomew's Altar (Web Audio squeak), 5s manipulative cooling-off timer, post-success double-check, and 94% expired-session fakeout.
- **Collapsed Workflow Inspector (`src/components/WorkflowInspectorDrawer.tsx`)**: Tucked unobtrusively beneath the verification card so judges can expand live 12-primitive execution state, global Neon bureau counters, and one-click `Simulate Bot Click` / `Summon 12 Synthetic Applicants` controls without spoiling the deadpan illusion.
- **Act III — Procedural 3D Vault → 1997 GeoCities Reveal**:
  - `src/components/UltraHdVault3D.tsx`: 3-second procedural Three.js metallic octagonal vault + parting doors + bevelled chrome checkbox (zero external `.glb`/texture downloads, clean GPU resource disposal, automatic CSS 3D fallback when WebGL is unavailable or `prefers-reduced-motion` is enabled).
  - `src/components/GeoCitiesReveal.tsx`: High-contrast `#000033` CSS starfield, welcome marquee, black-and-yellow `UNDER CONSTRUCTION` divider, Bartholomew portrait (`/bartholomew.jpg`), green-on-black `#00FF41` LED hit counter, auto-aliased Guestbook showing real `batchId` and `batchSize`, and classic Win95 button **`View the ACTUAL contest submission`** looping back to Act I.
  - `src/components/HumanCertificate.tsx`: Printable & `.txt`-downloadable cream-parchment Notarized Certificate of Verified Humanity signed by Bartholomew.
  - `src/components/PrimitiveProofReceipt.tsx`: Honest collapsible 12-Primitive Proof Receipt distinguishing executed steps from armed Judge's Toolkit branches.

---

## Local Development Setup

### 1. Environment Variables

Create `.env.local` in the project root:

```bash
# Required: Neon Postgres connection string
DATABASE_URL="postgresql://user:password@ep-example.us-east-2.aws.neon.tech/neondb?sslmode=require"

# Required for Inngest Cloud (optional when using local Inngest Dev Server)
INNGEST_EVENT_KEY=""
INNGEST_SIGNING_KEY=""

# Optional: Gemini Flash API key for live AI tribunal turns
# If omitted or slow (>2.2s/turn, 8s shared budget), deterministic telemetry-aware fallback runs automatically
GEMINI_API_KEY=""
```

### 2. Install, Push Schema & Start Dev Servers

```bash
# 1. Install dependencies
npm install

# 2. Push the 6 Neon Postgres tables & partial unique index
npm run db:push

# 3. Terminal A: Start the Next.js app
npm run dev

# 4. Terminal B: Start the local Inngest Dev Server
npx inngest-cli@latest dev
```

### 3. Automated Checks & Workflow Verification

```bash
# TypeScript strict check
npm run typecheck

# ESLint check
npm run lint

# End-to-end Inngest workflow verification script
npm run verify:workflows
```

---

## Deployment Notes (Vercel + Neon + Inngest Cloud)

1. Provision a **Neon Postgres** database and run `npm run db:push` against production `DATABASE_URL` (creates `verification_runs`, `run_events`, `forensic_reports`, `tribunal_messages`, `verified_humans`, `bureau_counters`, and the partial unique index `idx_verification_runs_one_active_per_session`).
2. Deploy the Next.js App Router app to **Vercel** with `DATABASE_URL`, `INNGEST_EVENT_KEY`, `INNGEST_SIGNING_KEY`, and optional `GEMINI_API_KEY` configured.
3. Connect **Inngest Cloud** to `https://<your-deployment-domain>/api/inngest` so all **9 functions** sync cleanly (note: checkpointing remains enabled; `scoreMiddleware()` powers Day 12 evals).
4. Public traffic safety:
   - Global Bureau Stats (`GET /api/stats`) use `Cache-Control: public, s-maxage=3, stale-while-revalidate=6` backed by an `O(1)` single-row counter table (`bureau_counters`).
   - All public guestbook handles (`guest_alias`) are server-generated comedic aliases—zero free-text user input is accepted or rendered.
