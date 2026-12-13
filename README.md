# One Quick Check

[![The gate. It reads: Human Verification Required. I am not a robot.](docs/share-card.png)](https://one-quick-check.vercel.app)

**Try it: [one-quick-check.vercel.app](https://one-quick-check.vercel.app)**

An entry for the Inngest × CodeTV *12 Days of [weird] Workflows* Build-a-Thon.

It does one simple thing: it ticks an **`[ ] I am not a robot`** checkbox. Ticking it takes all **12 Inngest primitives**, two AI reviewers who argue about your mouse, a rubber chicken named Bartholomew, and about a minute.

Play it before you read on. Everything below is spoilers.

> Contest Rule 4 certified: zero real poultry were harmed in the making of this checkbox.

---

## What happens (spoilers)

You never leave the verification card. One click starts one workflow, and each stage is a real Inngest primitive firing against your own click:

1. **The click.** The checkbox refuses to tick. Rage-clicks are debounced into one filing.
2. **The colour test.** "Select all squares that are pure red." None are. Each wrong pick is rejected by name and hex code. The audio button plays a chicken.
3. **The reviewers.** Two AI agents argue, live and turn by turn, about your real cursor path and colour picks. Their verdict is stamped `VERDICT IGNORED (STAFFING SHORTAGE)`.
4. **The accounts.** Swear you own a Pretend Google account, a Pretend GitHub account and a library card. Each one reports back.
5. **Bartholomew.** Hold to squeak the Senior Rubber Chicken. The workflow waits on that event.
6. **The cooling-off.** A 5-second sleep with a button to confess you might be a robot, which cancels the run.
7. **The double-check.** "Did you MEAN to succeed?"
8. **The vault.** A pompous 3D loader reaches 94%, slams shut, and sends you back to an unchecked box: "Verification expired."
9. **The reveal.** The second click opens a 1997 GeoCities page admitting there was never anything behind the checkbox. Its guest book, hit counter, certificate and 12-primitive proof receipt are all fed by the real run.

The live state of all 12 primitives stays in a collapsed **`Inspect Workflow`** drawer in the footer, so nothing spoils the deadpan gate.

## One click, one workflow

Inngest attaches debounce, throttling and batching to a function, not to a step, so each of those gets its own small function. They are all links in one chain that a single click sets off:

```mermaid
flowchart LR
  click([One click]) --> intake["intake-click<br/>Day 8 debounce<br/>Day 2 fail fast"]
  intake --> main["run-humanity-investigation<br/>Day 1 durable steps<br/>Day 6 concurrency keys<br/>Day 10 priority"]
  main -->|"Day 9 fan-out"| forensics["run-forensic-inspector ×3<br/>audit-fax-machine-permit (Day 2)"]
  main -->|"Day 3 invoke"| notary["legacy-turing-notary"]
  main -->|"Day 12 experiment + scores"| reviewers["two-AI reviewer dispute"]
  main -->|"Day 4 wait for event"| ritual["colour test, Bartholomew, double-check"]
  main -->|"Day 5 sleep + cancelOn"| cooling["5s cooling-off"]
  main -->|"Day 3 invoke"| mint["mint-green-checkmark<br/>Day 7 throttle"]
  main --> batch["batch-certify-humans<br/>Day 11 batching"]
  main -.->|"Day 12 deferred score"| scorer["survival-scorer"]
  batch --> reveal([GeoCities reveal])
```

---

## 30-Second Judge Verification Guide

1. **Happy Path (~40–55 seconds):**
   - Click **`[ ] I am not a robot`** (try rapid rage-clicking 3–4 times to watch **Day 8 Debounce** consolidate impatient clicks live).
   - Attempt the 3×3 **"pure red"** CAPTCHA popover (every square is slightly off-red and gets pedantically rejected by name and hex; click the headphones audio icon to hear a chicken squawk; after two Verify attempts, challenge the test to advance). Meanwhile, **Day 9 Fan-Out** (3 forensic departments), **Day 2 Fail Fast** (`audit-fax-machine-permit`, 0 retries), **Day 3 Invoke** (`legacy-turing-notary` tripping `RetryAfterError("2s")` then recovering), and **Day 12 Agent Evals** (`tribunal-pairing` 50/50 experiment) run live behind the card.
   - Watch the **Two-AI Reviewer Dispute** play out turn by turn in real time before being overruled (`VERDICT IGNORED`), then complete **Day 4 Wait for Event** via the Parody Triple-Login + **Bartholomew's Ceremonial Altar** (hold Spacebar / type `SQUEAK` on desktop, or press-and-hold on touch).
   - Wait out the 5-second **Day 5 Existential Cooling-Off** sleep, confirm the post-success **"Wait—did you MEAN to succeed?"** double-check, survive the **94% Verification Expired** fakeout on Attempt 1, click the box one last time to open the procedural Three.js **"Ultra-HD Contest Entry Graphics"** vault, and land on the **1997 GeoCities Reveal**.
   - Expand **12-Primitive Proof Receipt** on the GeoCities page (or **`Inspect Workflow`** in the footer at any point) to inspect an honest breakdown of **Executed on This Run** vs. **Armed / Triggerable via Judge's Toolkit**, or open & print your **Notarized Human Certificate** signed by Bartholomew.
   - **Load proof is automatic.** The moment your run is certified, the Bureau summons a crowd of 5 synthetic applicants behind you, one full batch (one crowd per 45 seconds at most, however many people are visiting). By the time the vault opens, the guest book shows their rows tagged `Synthetic` in multi-row batches, so **Day 6 Concurrency Keys**, **Day 7 Throttling**, **Day 10 Priority** and **Day 11 Batching** all run under load on every visit.
   - **Sign the guest book.** Once through, you can type a name. It shows on your own row and certificate only; every other visitor sees your Bureau-issued alias.

2. **Judge's Toolkit (Hidden Collapsible Footer on Act I / Console):**
   - **`Simulate Bot Click`**: Fires `captcha/bot.simulated` straight into `reject-simulated-bot`, proving **Day 2 Fail Fast** (`NonRetriableError` with `retries: 0`) and immediately stamping `SUSPECTED TOASTER — 0 RETRIES`.
   - **`Summon 12 Synthetic Applicants`**: Summons another crowd on demand (8-second cooldown). Enqueues 12 mixed `vip-clumsy` and `economy-suspicious` synthetic runs so a solo judge can watch **Day 6 Concurrency Keys**, **Day 7 Throttling** (`20 / 5s`), **Day 10 Priority** (`+120s` messy humans jumping ahead of tidy bots), and **Day 11 Batching** (`batchSize > 1` in the GeoCities Guestbook) erupt in real time.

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
| **06** | **Concurrency Keys** | `run-humanity-investigation` | `src/inngest/functions/run-humanity-investigation.ts` & `src/db/migrate.ts` | `concurrency: [{ limit: 5 }, { key: "event.data.sessionId", limit: 1 }]` + Postgres partial unique index `idx_verification_runs_one_active_per_session` | Active on every run; stressed by the synthetic crowd summoned behind every certified visitor, or on demand via **Judge's Toolkit → `Summon 12 Synthetic Applicants`**. |
| **07** | **Throttling** | `mint-green-checkmark` | `src/inngest/functions/mint-green-checkmark.ts` | `throttle: { limit: 20, period: "5s" }` | Invoked at checkmark minting on every run; the automatic synthetic crowd sends 12 more through the same throttle. |
| **08** | **Debounce** | `intake-click` | `src/inngest/functions/intake-click.ts` | `debounce: { key: "event.data.sessionId", period: "2s" }` | Rapidly click `[ ] I am not a robot` multiple times within 2s to collapse rage-clicks into 1 filing. |
| **09** | **Fan-Out** | `run-forensic-inspector` | `src/inngest/functions/run-forensic-inspector.ts` | `step.sendEvent(...)` dispatching 3 parallel `captcha/forensic.requested` events (`cursor-wobble`, `hesitation-psychometrics`, `tos-sincerity`), `retries: 3` | Automatic on every run; 3 independent department scorecards populate concurrently. |
| **10** | **Priority** | `run-humanity-investigation` | `src/inngest/functions/run-humanity-investigation.ts` | `priority: { run: "event.data.priorityTier == 'vip-clumsy' ? 120 : 0" }` | Messy human wobble (`vip-clumsy`) jumps +120s ahead of tidy runs; the automatic synthetic crowd is half of each tier, so the queue reorders on every visit. |
| **11** | **Batching** | `batch-certify-humans` | `src/inngest/functions/batch-certify-humans.ts` | `batchEvents: { maxSize: 5, timeout: "3s" }` on `captcha/human.certified` | Writes `batch_id` and `batch_size` to `verified_humans`; shows `Batch of N` (>1) for the automatic synthetic crowd's rows in the guest book on every visit. |
| **12** | **Agent Evals** | `survival-scorer` + `run-humanity-investigation` | `src/inngest/functions/survival-scorer.ts` & `src/inngest/client.ts` | `scoreMiddleware()`, `group.experiment("tribunal-pairing", ...)`, `step.score(...)`, `defer(...)`, and `createScorer(...)` waiting on `captcha/outcome.recorded` | 50/50 split between `cynical-compliance` and `existential-philosophy` logged in Inngest Cloud; deferred scorer resolves on unlock or cancel. |

---

## Architecture & Act Breakdown

- **Single-Screen Verification Gate (`src/components/CaptchaVerificationGate.tsx` & `src/components/ColorGridChallenge.tsx`)**: Clean light-mode verification box (`Build-a-Thon Submission | Verification Required`) that silently captures real pointer telemetry (`x`, `y`, `t`, wobble variance, overshoot, dwell time, hold duration, pointer type) and keeps the visitor trapped inside escalating reCAPTCHA-style popovers: the 3×3 slightly-off-red color grid (+ chicken-squawk audio button), live turn-by-turn 2-AI reviewer dispute (Gemini Flash with a 2.2s/turn, 8s shared budget and deterministic telemetry-aware fallback), advisory red override stamp, Triple-Login wall (each pretend provider reports back in turn), Bartholomew's Altar (Web Audio squeak), 5s manipulative cooling-off timer, post-success double-check, and 94% expired-session fakeout.
- **Collapsed Workflow Inspector (`src/components/WorkflowInspectorDrawer.tsx`)**: Tucked unobtrusively beneath the verification card so judges can expand live 12-primitive execution state, global Neon bureau counters, and one-click `Simulate Bot Click` / `Summon 12 Synthetic Applicants` controls without spoiling the deadpan illusion.
- **Act III — Procedural 3D Vault → 1997 GeoCities Reveal**:
  - `src/components/UltraHdVault3D.tsx`: 3-second procedural Three.js metallic octagonal vault + parting doors + bevelled chrome checkbox (zero external `.glb`/texture downloads, clean GPU resource disposal, automatic CSS 3D fallback when WebGL is unavailable or `prefers-reduced-motion` is enabled).
  - `src/components/GeoCitiesReveal.tsx`: High-contrast `#000033` CSS starfield, welcome marquee, black-and-yellow `UNDER CONSTRUCTION` divider, Bartholomew portrait (`/bartholomew.jpg`), green-on-black `#00FF41` LED hit counter, Guestbook showing real `batchId` and `batchSize` with Bureau-issued aliases (a visitor may sign their own row; the typed name is shown only to them), and classic Win95 button **`View the ACTUAL contest submission`** looping back to Act I.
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
   - Every guestbook name shown to other visitors is a server-generated comedic alias (`guest_alias`). A visitor who got through may type a name, which is length-capped and filtered and is only ever served back to that visitor's own run, so nothing a stranger types reaches anyone else's screen.
   - The synthetic crowd is rate-limited on the server (one automatic crowd per 45 seconds, 8 seconds between manual ones), so synthetic load stays flat however large the audience is.
