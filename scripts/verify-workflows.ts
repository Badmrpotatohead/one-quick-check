import { randomUUID } from "node:crypto";
import type {
  ClickTelemetry,
  GlobalBureauStats,
  RunSnapshotResponse,
} from "../src/lib/types";

const BASE_URL = (process.env.BASE_URL ?? "http://localhost:3000").replace(
  /\/$/,
  "",
);

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) {
    throw new Error(`ASSERTION FAILED: ${message}`);
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function makeHumanTelemetry(wobbleScore = 24.6): ClickTelemetry {
  return {
    pointerType: "mouse",
    dwellMs: 1380,
    holdMs: 142,
    linearity: 0.79,
    wobbleScore,
    overshootPx: 8.4,
    hesitationCount: 3,
    moveCount: 34,
    rageClickCount: 1,
    pathPoints: [
      { x: 95, y: 210, t: 0 },
      { x: 145, y: 185, t: 260 },
      { x: 210, y: 152, t: 690 },
      { x: 248, y: 174, t: 1080 },
      { x: 240, y: 165, t: 1380 },
    ],
    checkboxCenter: { x: 240, y: 165 },
    clickPoint: { x: 242, y: 167 },
  };
}

async function apiJson<T>(
  path: string,
  init?: RequestInit,
): Promise<{ status: number; data: T }> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const text = await res.text();
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error(
      `Expected JSON from ${path} (HTTP ${res.status}), got: ${text.slice(0, 200)}`,
    );
  }
  return { status: res.status, data: parsed as T };
}

async function pollRunUntil(
  runId: string,
  predicate: (snapshot: RunSnapshotResponse) => boolean,
  description: string,
  timeoutMs = 45_000,
): Promise<RunSnapshotResponse> {
  const deadline = Date.now() + timeoutMs;
  let lastStatus = "unknown";
  while (Date.now() < deadline) {
    const { status, data } = await apiJson<RunSnapshotResponse>(
      `/api/runs/${runId}`,
    );
    if (status === 200) {
      lastStatus = data.run.status;
      if (predicate(data)) {
        return data;
      }
      if (
        data.run.status === "failed" ||
        data.run.status === "timed_out"
      ) {
        throw new Error(
          `Run ${runId} entered ${data.run.status} while waiting for ${description}`,
        );
      }
    }
    await sleep(600);
  }
  throw new Error(
    `Timed out after ${timeoutMs}ms waiting for ${description} on run ${runId} (last status=${lastStatus})`,
  );
}

async function runScenarioA(): Promise<void> {
  console.log("\n=== Scenario A: Happy Path + 3 Rapid Rage-Clicks ===");
  const sessionId = `verify-happy-${randomUUID()}`;
  const telemetry = makeHumanTelemetry(27.5);

  const click1 = await apiJson<{
    runId: string;
    rageClickCount: number;
    reused: boolean;
  }>("/api/click", {
    method: "POST",
    body: JSON.stringify({ sessionId, telemetry }),
  });
  assert(
    click1.status === 201 && Boolean(click1.data.runId),
    `Expected 201 on first click, got ${click1.status}`,
  );
  const runId = click1.data.runId;

  await sleep(180);
  const click2 = await apiJson<{
    runId: string;
    rageClickCount: number;
    reused: boolean;
  }>("/api/click", {
    method: "POST",
    body: JSON.stringify({ sessionId, telemetry }),
  });
  assert(
    click2.data.runId === runId && click2.data.rageClickCount >= 2,
    `Expected click2 to reuse debouncing run ${runId}`,
  );

  await sleep(180);
  const click3 = await apiJson<{
    runId: string;
    rageClickCount: number;
    reused: boolean;
  }>("/api/click", {
    method: "POST",
    body: JSON.stringify({ sessionId, telemetry }),
  });
  assert(
    click3.data.runId === runId && click3.data.rageClickCount === 3,
    `Expected click3 rageClickCount=3 on run ${runId}, got ${click3.data.rageClickCount}`,
  );

  console.log(`Waiting for run ${runId} to enter investigating, then filing color check...`);
  await pollRunUntil(
    runId,
    (s) => s.run.status === "investigating" || s.run.status === "awaiting_ritual",
    "investigating before color check",
    25_000,
  );

  const colorRes = await apiJson<{ ok: boolean }>(
    `/api/runs/${runId}/color-check`,
    {
      method: "POST",
      body: JSON.stringify({
        wrongPicks: [
          "Bureaucratic Scarlet (#E22D39)",
          "Aggressive Coral (#F24333)",
        ],
        wrongAttempts: 2,
        totalVerifyClicks: 2,
        squawkCount: 1,
        resolution: "called-out-rigged-grid",
      }),
    },
  );
  assert(colorRes.status === 200 && colorRes.data.ok, "Color check POST failed");

  console.log(`Waiting for run ${runId} to reach awaiting_ritual...`);
  const atRitual = await pollRunUntil(
    runId,
    (s) =>
      s.run.status === "awaiting_ritual" &&
      s.forensics.length >= 4 &&
      s.run.notaryStatus === "notarized" &&
      s.tribunal.length === 4,
    "awaiting_ritual with forensics + notary + 4-turn tribunal",
    55_000,
  );

  const combinedTribunal = atRitual.tribunal.map((t) => t.content).join(" ");
  assert(
    /red|scarlet|coral|color|colour|blind|rgb|ff0000|eyesight|vision|shade|chicken/i.test(
      combinedTribunal,
    ),
    `Expected tribunal to roast the color test, got: ${combinedTribunal}`,
  );

  // Active-session guard test while parked in waitForEvent
  const duplicateClick = await apiJson<{ runId: string; reused: boolean }>(
    "/api/click",
    {
      method: "POST",
      body: JSON.stringify({ sessionId, telemetry }),
    },
  );
  assert(
    duplicateClick.data.runId === runId && duplicateClick.data.reused === true,
    "Expected active-session guard to return existing runId without creating duplicate",
  );

  const faxReport = atRitual.forensics.find(
    (f) => f.department === "fax-exemption",
  );
  assert(
    Boolean(faxReport && faxReport.failedFast === true),
    "Expected subordinate fax-exemption report with failedFast=true (Day 2)",
  );
  assert(
    atRitual.forensics.filter((f) => !f.failedFast).length === 3,
    "Expected 3 parallel fan-out forensic reports (Day 9)",
  );
  assert(
    atRitual.run.notaryAttempts >= 2 && atRitual.run.notaryStatus === "notarized",
    `Expected notaryAttempts >= 2 and notarized (Day 3), got attempts=${atRitual.run.notaryAttempts}, status=${atRitual.run.notaryStatus}`,
  );
  assert(
    atRitual.run.tribunalOverridden === true,
    "Expected tribunalOverridden=true (Day 12)",
  );
  const turn4 = atRitual.tribunal.find((t) => t.turnNumber === 4);
  assert(
    Boolean(
      turn4 &&
        (turn4.content.includes("PROBABLY_HUMAN") ||
          turn4.content.includes("SUSPECTED_TOASTER")),
    ),
    "Expected tribunal Turn 4 to end with structured ruling",
  );

  const ritualRes = await apiJson<{ ok: boolean }>(
    `/api/runs/${runId}/ritual`,
    {
      method: "POST",
      body: JSON.stringify({ method: "keyboard", tripleLoginSworn: true }),
    },
  );
  assert(ritualRes.status === 200 && ritualRes.data.ok, "Ritual POST failed");

  console.log("Ritual submitted; waiting for 5s sleep + throttled checkmark + double-check...");
  const atDoubleCheck = await pollRunUntil(
    runId,
    (s) => s.run.status === "awaiting_double_check",
    "awaiting_double_check",
    35_000,
  );
  assert(
    Boolean(atDoubleCheck.run.checkmarkSerial?.startsWith("CHK-2026-")),
    "Expected minted checkmarkSerial after cooling-off",
  );

  const confirmRes = await apiJson<{ ok: boolean }>(
    `/api/runs/${runId}/confirm`,
    {
      method: "POST",
      body: JSON.stringify({ confirmed: true }),
    },
  );
  assert(
    confirmRes.status === 200 && confirmRes.data.ok,
    "Confirm POST failed",
  );

  console.log("Double-check confirmed; waiting for batch flush -> unlocked...");
  const unlocked = await pollRunUntil(
    runId,
    (s) => s.run.status === "unlocked" && s.verifiedHuman !== null,
    "unlocked with verifiedHuman",
    25_000,
  );

  for (const item of unlocked.run.primitiveTrace) {
    assert(
      item.state === "executed",
      `Expected Day ${item.day} (${item.slug}) to be executed on happy path, got ${item.state}`,
    );
  }
  assert(
    Boolean(unlocked.verifiedHuman?.batchId.startsWith("BATCH-")),
    "Expected verifiedHuman batchId",
  );
  console.log(
    `Scenario A PASSED: Case ${unlocked.run.caseNumber} unlocked in ${unlocked.verifiedHuman?.batchId} (serial=${unlocked.run.checkmarkSerial})`,
  );
}

async function runScenarioB(): Promise<void> {
  console.log("\n=== Scenario B: Simulated Bot Click (Day 2 Direct Fail-Fast) ===");
  const sessionId = `verify-bot-${randomUUID()}`;
  const botTelemetry: ClickTelemetry = {
    pointerType: "mouse",
    dwellMs: 12,
    holdMs: 4,
    linearity: 1,
    wobbleScore: 0,
    overshootPx: 0,
    hesitationCount: 0,
    moveCount: 8,
    rageClickCount: 1,
    pathPoints: [
      { x: 100, y: 100, t: 0 },
      { x: 240, y: 165, t: 12 },
    ],
    checkboxCenter: { x: 240, y: 165 },
    clickPoint: { x: 240, y: 165 },
    simulatedBot: true,
  };

  const res = await apiJson<{ runId: string }>("/api/click", {
    method: "POST",
    body: JSON.stringify({
      sessionId,
      telemetry: botTelemetry,
      simulateBot: true,
    }),
  });
  assert(res.status === 201, `Expected 201 for simulated bot, got ${res.status}`);

  const rejected = await pollRunUntil(
    res.data.runId,
    (s) => s.run.status === "rejected_bot",
    "rejected_bot",
    20_000,
  );

  assert(
    Boolean(rejected.run.rejectionReason?.includes("SUSPECTED TOASTER")),
    `Expected SUSPECTED TOASTER rejectionReason, got ${rejected.run.rejectionReason}`,
  );
  const day2 = rejected.run.primitiveTrace.find((p) => p.day === 2);
  assert(day2?.state === "executed", "Expected Day 2 executed on bot trap");
  console.log(`Scenario B PASSED: Bot rejected immediately (${rejected.run.rejectionReason})`);
}

async function runScenarioC(): Promise<void> {
  console.log("\n=== Scenario C: Sleep & Cancel Robot Confession ===");
  const beforeStats = await apiJson<GlobalBureauStats>("/api/stats");
  const initialRobots = beforeStats.data.selfConfessedRobots;

  const sessionId = `verify-cancel-${randomUUID()}`;
  const clickRes = await apiJson<{ runId: string }>("/api/click", {
    method: "POST",
    body: JSON.stringify({
      sessionId,
      telemetry: makeHumanTelemetry(21.2),
    }),
  });
  const runId = clickRes.data.runId;

  await pollRunUntil(
    runId,
    (s) => s.run.status === "investigating" || s.run.status === "awaiting_ritual",
    "investigating before cancel test color check",
    25_000,
  );

  await apiJson(`/api/runs/${runId}/color-check`, {
    method: "POST",
    body: JSON.stringify({
      wrongPicks: ["Electric Watermelon (#EC3656)"],
      wrongAttempts: 1,
      totalVerifyClicks: 2,
      squawkCount: 0,
      resolution: "called-out-rigged-grid",
    }),
  });

  await pollRunUntil(
    runId,
    (s) => s.run.status === "awaiting_ritual",
    "awaiting_ritual before cancel test",
    55_000,
  );

  await apiJson(`/api/runs/${runId}/ritual`, {
    method: "POST",
    body: JSON.stringify({ method: "touch", tripleLoginSworn: true }),
  });

  await pollRunUntil(
    runId,
    (s) => s.run.status === "cooling_off",
    "cooling_off",
    20_000,
  );

  const cancelRes = await apiJson<{ ok: boolean; status: string }>(
    `/api/runs/${runId}/cancel`,
    {
      method: "POST",
      body: JSON.stringify({ reason: "Confessed during automated Day 5 test." }),
    },
  );
  assert(
    cancelRes.status === 200 && cancelRes.data.status === "cancelled_robot",
    `Expected cancelled_robot from cancel endpoint, got ${cancelRes.status}`,
  );

  await sleep(6000);
  const afterSnapshot = await apiJson<RunSnapshotResponse>(
    `/api/runs/${runId}`,
  );
  assert(
    afterSnapshot.data.run.status === "cancelled_robot",
    `Expected run to stay cancelled_robot after sleep window, got ${afterSnapshot.data.run.status}`,
  );

  // Verify stats incremented (bypass edge cache by waiting or checking DB-backed counter)
  const afterStats = await apiJson<GlobalBureauStats>("/api/stats", {
    headers: { "Cache-Control": "no-cache" },
  });
  assert(
    afterStats.data.selfConfessedRobots >= initialRobots + 1,
    `Expected selfConfessedRobots >= ${initialRobots + 1}, got ${afterStats.data.selfConfessedRobots}`,
  );
  console.log(
    `Scenario C PASSED: Run ${runId} cancelled during 5s sleep; selfConfessedRobots=${afterStats.data.selfConfessedRobots}`,
  );
}

async function runScenarioD(): Promise<void> {
  console.log("\n=== Scenario D: Summon 12 Synthetic Applicants ===");
  const summon = await apiJson<{ runIds: string[]; count: number }>(
    "/api/judge/summon",
    { method: "POST" },
  );
  assert(
    summon.status === 201 &&
      summon.data.count === 12 &&
      summon.data.runIds.length === 12,
    `Expected 12 summoned runs, got status=${summon.status}, count=${summon.data.count}`,
  );

  console.log("Polling 12 synthetic runs until all reach unlocked...");
  const snapshots = await Promise.all(
    summon.data.runIds.map((id) =>
      pollRunUntil(
        id,
        (s) => s.run.status === "unlocked" && s.verifiedHuman !== null,
        "synthetic unlocked",
        60_000,
      ),
    ),
  );

  const maxBatchSize = Math.max(
    ...snapshots.map((s) => s.verifiedHuman?.batchSize ?? 1),
  );
  assert(
    maxBatchSize > 1,
    `Expected multi-row batching (batchSize > 1) under 12-applicant burst, got maxBatchSize=${maxBatchSize}`,
  );

  const vipCount = snapshots.filter(
    (s) => s.run.priorityTier === "vip-clumsy",
  ).length;
  const economyCount = snapshots.filter(
    (s) => s.run.priorityTier === "economy-suspicious",
  ).length;
  assert(
    vipCount === 6 && economyCount === 6,
    `Expected 6 vip-clumsy & 6 economy-suspicious, got vip=${vipCount}, economy=${economyCount}`,
  );

  console.log(
    `Scenario D PASSED: All 12 synthetic applicants unlocked (maxBatchSize=${maxBatchSize})`,
  );
}

async function main() {
  console.log(`Verifying workflows against ${BASE_URL}...`);
  await runScenarioA();
  await runScenarioB();
  await runScenarioC();
  await runScenarioD();
  console.log("\nALL 4 VERIFICATION SCENARIOS PASSED.");
}

main().catch((err) => {
  console.error("\nVERIFICATION FAILED:", err);
  process.exit(1);
});
