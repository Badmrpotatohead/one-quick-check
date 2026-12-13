import {
  and,
  asc,
  desc,
  eq,
  inArray,
  isNotNull,
  sql as drizzleSql,
} from "drizzle-orm";
import { getDb, getSql } from "@/db";
import {
  bureauCounters,
  forensicReports,
  runEvents,
  tribunalMessages,
  verificationRuns,
  verifiedHumans,
} from "@/db/schema";
import type {
  ForensicDepartment,
  ForensicReportRecord,
  GlobalBureauStats,
  PrimitiveProofItem,
  PriorityTier,
  RunEventRecord,
  RunSnapshotResponse,
  RunStatus,
  TribunalMessageRecord,
  TribunalVariant,
  VerificationRunRecord,
  VerifiedHumanRecord,
} from "@/lib/types";

export type RecordRunEventInput = {
  dayNumber: number;
  primitiveName: string;
  executionState: "executed" | "armed";
  thinkingVerb: string;
  headline: string;
  detail: string;
};

export type PrimitiveTracePatch = Partial<
  Pick<PrimitiveProofItem, "state" | "note" | "observedAt" | "meta">
>;

export type BureauCounterField =
  | "total_investigations"
  | "confirmed_humans"
  | "self_confessed_robots"
  | "chickens_sacrificed"
  | "fax_rejections";

export async function recordRunEvent(
  runId: string,
  input: RecordRunEventInput,
): Promise<void> {
  const db = getDb();
  await db.insert(runEvents).values({
    runId,
    dayNumber: input.dayNumber,
    primitiveName: input.primitiveName,
    executionState: input.executionState,
    thinkingVerb: input.thinkingVerb,
    headline: input.headline,
    detail: input.detail,
  });
}

export async function updatePrimitiveTrace(
  runId: string,
  day: number,
  patch: PrimitiveTracePatch,
): Promise<void> {
  const sql = getSql();
  const cleanPatch: Record<string, unknown> = {};
  if (patch.state !== undefined) cleanPatch.state = patch.state;
  if (patch.note !== undefined) cleanPatch.note = patch.note;
  if (patch.observedAt !== undefined) {
    cleanPatch.observedAt = patch.observedAt;
  } else if (patch.state === "executed") {
    cleanPatch.observedAt = new Date().toISOString();
  }
  if (patch.meta !== undefined) cleanPatch.meta = patch.meta;

  const patchJson = JSON.stringify(cleanPatch);

  await sql`
    UPDATE verification_runs
    SET
      primitive_trace_json = (
        SELECT COALESCE(
          jsonb_agg(
            CASE
              WHEN (elem->>'day')::int = ${day}
              THEN elem || ${patchJson}::jsonb
              ELSE elem
            END
            ORDER BY (elem->>'day')::int ASC
          ),
          primitive_trace_json
        )
        FROM jsonb_array_elements(primitive_trace_json) AS elem
      ),
      updated_at = now()
    WHERE id = ${runId}::uuid
  `;
}

export async function incrementCounter(
  field: BureauCounterField,
  delta = 1,
): Promise<void> {
  const sql = getSql();
  const safeDelta = Math.trunc(delta);

  switch (field) {
    case "total_investigations":
      await sql`
        INSERT INTO bureau_counters (id, total_investigations, updated_at)
        VALUES (1, ${safeDelta}, now())
        ON CONFLICT (id) DO UPDATE
        SET total_investigations = bureau_counters.total_investigations + ${safeDelta},
            updated_at = now()
      `;
      break;
    case "confirmed_humans":
      await sql`
        INSERT INTO bureau_counters (id, confirmed_humans, updated_at)
        VALUES (1, ${safeDelta}, now())
        ON CONFLICT (id) DO UPDATE
        SET confirmed_humans = bureau_counters.confirmed_humans + ${safeDelta},
            updated_at = now()
      `;
      break;
    case "self_confessed_robots":
      await sql`
        INSERT INTO bureau_counters (id, self_confessed_robots, updated_at)
        VALUES (1, ${safeDelta}, now())
        ON CONFLICT (id) DO UPDATE
        SET self_confessed_robots = bureau_counters.self_confessed_robots + ${safeDelta},
            updated_at = now()
      `;
      break;
    case "chickens_sacrificed":
      await sql`
        INSERT INTO bureau_counters (id, chickens_sacrificed, updated_at)
        VALUES (1, ${safeDelta}, now())
        ON CONFLICT (id) DO UPDATE
        SET chickens_sacrificed = bureau_counters.chickens_sacrificed + ${safeDelta},
            updated_at = now()
      `;
      break;
    case "fax_rejections":
      await sql`
        INSERT INTO bureau_counters (id, fax_rejections, updated_at)
        VALUES (1, ${safeDelta}, now())
        ON CONFLICT (id) DO UPDATE
        SET fax_rejections = bureau_counters.fax_rejections + ${safeDelta},
            updated_at = now()
      `;
      break;
  }
}

export async function recordBatchCounters(
  confirmedDelta: number,
  lastBatchSize: number,
): Promise<void> {
  const sql = getSql();
  const safeDelta = Math.max(0, Math.trunc(confirmedDelta));
  const safeBatchSize = Math.max(1, Math.trunc(lastBatchSize));

  await sql`
    INSERT INTO bureau_counters (id, confirmed_humans, last_batch_size, updated_at)
    VALUES (1, ${safeDelta}, ${safeBatchSize}, now())
    ON CONFLICT (id) DO UPDATE
    SET confirmed_humans = bureau_counters.confirmed_humans + ${safeDelta},
        last_batch_size = ${safeBatchSize},
        updated_at = now()
  `;
}

export async function getGlobalBureauStats(): Promise<GlobalBureauStats> {
  const db = getDb();

  const [counterRows, activeRows, queuedRows] = await Promise.all([
    db.select().from(bureauCounters).where(eq(bureauCounters.id, 1)).limit(1),
    db
      .select({ count: drizzleSql<number>`count(*)::int` })
      .from(verificationRuns)
      .where(
        inArray(verificationRuns.status, [
          "investigating",
          "awaiting_ritual",
          "cooling_off",
          "awaiting_double_check",
          "batching",
        ]),
      ),
    db
      .select({ count: drizzleSql<number>`count(*)::int` })
      .from(verificationRuns)
      .where(
        inArray(verificationRuns.status, [
          "debouncing",
          "investigating",
          "batching",
        ]),
      ),
  ]);

  const counters = counterRows[0];
  const activeInvestigations = activeRows[0]?.count ?? 0;
  const applicationsQueued = queuedRows[0]?.count ?? 0;

  return {
    activeInvestigations,
    confirmedHumans: counters?.confirmedHumans ?? 0,
    selfConfessedRobots: counters?.selfConfessedRobots ?? 0,
    chickensSacrificed: counters?.chickensSacrificed ?? 0,
    faxRejections: counters?.faxRejections ?? 0,
    applicationsQueued,
    bureauEfficiency: "0.003%",
    recentBatchSize: counters?.lastBatchSize ?? 1,
  };
}

function mapRunRow(
  row: typeof verificationRuns.$inferSelect,
): VerificationRunRecord {
  const ruling =
    row.tribunalRuling === "PROBABLY_HUMAN" ||
    row.tribunalRuling === "SUSPECTED_TOASTER"
      ? row.tribunalRuling
      : null;

  const notaryStatus =
    row.notaryStatus === "retrying" || row.notaryStatus === "notarized"
      ? row.notaryStatus
      : "pending";

  const tribunalVariant: TribunalVariant | null =
    row.tribunalVariant === "cynical-compliance" ||
    row.tribunalVariant === "existential-philosophy"
      ? row.tribunalVariant
      : null;

  return {
    id: row.id,
    caseNumber: row.caseNumber,
    sessionId: row.sessionId,
    isSynthetic: row.isSynthetic,
    status: row.status as RunStatus,
    priorityTier: row.priorityTier as PriorityTier,
    tribunalVariant,
    tribunalRuling: ruling,
    tribunalOverridden: row.tribunalOverridden,
    notaryAttempts: row.notaryAttempts,
    notaryStatus,
    coolingOffEndsAt: row.coolingOffEndsAt
      ? row.coolingOffEndsAt.toISOString()
      : null,
    telemetry: row.telemetryJson,
    rejectionReason: row.rejectionReason,
    checkmarkSerial: row.checkmarkSerial,
    guestAlias: row.guestAlias,
    taxpayerCostUsd: row.taxpayerCostUsd,
    primitiveTrace: row.primitiveTraceJson,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function mapVerifiedHumanRow(
  row: typeof verifiedHumans.$inferSelect,
): VerifiedHumanRecord {
  return {
    id: row.id,
    runId: row.runId,
    isSynthetic: row.isSynthetic,
    guestAlias: row.guestAlias,
    signedName: row.signedName,
    checkmarkSerial: row.checkmarkSerial,
    batchId: row.batchId,
    batchSize: row.batchSize,
    tribunalVariant: row.tribunalVariant,
    verifiedAt: row.verifiedAt.toISOString(),
  };
}

export async function getRunSnapshot(
  runId: string,
  ownedRunIds: string[] = [],
): Promise<RunSnapshotResponse | null> {
  const db = getDb();
  const sql = getSql();

  const runRows = await db
    .select()
    .from(verificationRuns)
    .where(eq(verificationRuns.id, runId))
    .limit(1);

  const runRow = runRows[0];
  if (!runRow) {
    return null;
  }

  const [eventRows, forensicRows, tribunalRows, verifiedRow] = await Promise.all([
    db
      .select()
      .from(runEvents)
      .where(eq(runEvents.runId, runId))
      .orderBy(asc(runEvents.id)),
    db
      .select()
      .from(forensicReports)
      .where(eq(forensicReports.runId, runId))
      .orderBy(asc(forensicReports.id)),
    db
      .select()
      .from(tribunalMessages)
      .where(eq(tribunalMessages.runId, runId))
      .orderBy(asc(tribunalMessages.turnNumber)),
    db
      .select()
      .from(verifiedHumans)
      .where(eq(verifiedHumans.runId, runId))
      .limit(1),
  ]);

  let queuePosition: number | null = null;
  let nowServing: number | null = null;

  if (
    !runRow.checkmarkSerial &&
    (runRow.status === "cooling_off" ||
      runRow.status === "batching" ||
      runRow.status === "investigating")
  ) {
    const queueCounts = await sql`
      SELECT
        (SELECT COUNT(*)::int FROM verification_runs WHERE checkmark_serial IS NOT NULL) AS minted_count,
        (SELECT COUNT(*)::int FROM verification_runs
          WHERE checkmark_serial IS NULL
            AND status IN ('investigating', 'awaiting_ritual', 'cooling_off', 'awaiting_double_check', 'batching')
            AND created_at <= ${runRow.createdAt.toISOString()}::timestamptz
        ) AS ahead_count
    `;
    const minted = Number(queueCounts[0]?.minted_count ?? 0);
    const ahead = Number(queueCounts[0]?.ahead_count ?? 1);
    nowServing = minted + 1;
    queuePosition = minted + Math.max(1, ahead);
  }

  let recentHumans: VerifiedHumanRecord[] = [];
  let totalVerifiedHumans = 0;

  if (runRow.status === "unlocked") {
    // Earlier runs this same browser finished. Run ids are unguessable and
    // are only ever handed to the browser that made the run, so holding one
    // is what proves a signature is the visitor's own.
    const earlierRunIds = ownedRunIds.filter((id) => id !== runId).slice(0, 8);
    const [recentRows, countRows, earlierSignedRows] = await Promise.all([
      db
        .select()
        .from(verifiedHumans)
        .orderBy(desc(verifiedHumans.id))
        .limit(14),
      db
        .select({ count: drizzleSql<number>`count(*)::int` })
        .from(verifiedHumans),
      earlierRunIds.length > 0
        ? db
            .select()
            .from(verifiedHumans)
            .where(
              and(
                inArray(verifiedHumans.runId, earlierRunIds),
                isNotNull(verifiedHumans.signedName),
              ),
            )
            .orderBy(desc(verifiedHumans.id))
            .limit(8)
        : Promise.resolve([]),
    ]);
    const earlierSigned = earlierSignedRows.map(mapVerifiedHumanRow);
    const pinnedRunIds = new Set([
      runId,
      ...earlierSigned.map((entry) => entry.runId),
    ]);
    // A typed guestbook name is private to the visitor who typed it. Everyone
    // else is served the generated alias, so nothing a stranger types can show
    // up on another visitor's screen.
    const others = recentRows
      .filter((row) => !pinnedRunIds.has(row.runId))
      .map((row) => ({ ...mapVerifiedHumanRow(row), signedName: null }));
    // The visitor's own rows are pinned first, this run and then the earlier
    // ones they signed: a crowd certified after them would otherwise push them
    // off the end of the list.
    const pinned = verifiedRow[0]
      ? [mapVerifiedHumanRow(verifiedRow[0]), ...earlierSigned]
      : earlierSigned;
    recentHumans = [...pinned, ...others].slice(0, 14 + earlierSigned.length);
    totalVerifiedHumans = countRows[0]?.count ?? recentHumans.length;
  }

  const events: RunEventRecord[] = eventRows.map((row) => ({
    id: row.id,
    runId: row.runId,
    dayNumber: row.dayNumber,
    primitiveName: row.primitiveName,
    executionState: row.executionState === "armed" ? "armed" : "executed",
    thinkingVerb: row.thinkingVerb,
    headline: row.headline,
    detail: row.detail,
    createdAt: row.createdAt.toISOString(),
  }));

  const forensics: ForensicReportRecord[] = forensicRows.map((row) => ({
    id: row.id,
    runId: row.runId,
    department: row.department as ForensicDepartment,
    score: row.score,
    verdictQuip: row.verdictQuip,
    failedFast: row.failedFast,
    attemptCount: row.attemptCount,
    createdAt: row.createdAt.toISOString(),
  }));

  const tribunal: TribunalMessageRecord[] = tribunalRows.map((row) => ({
    id: row.id,
    runId: row.runId,
    turnNumber: row.turnNumber,
    speaker: row.speaker === "defender" ? "defender" : "prosecutor",
    speakerLabel: row.speakerLabel,
    content: row.content,
    usedFallback: row.usedFallback,
    createdAt: row.createdAt.toISOString(),
  }));

  return {
    run: mapRunRow(runRow),
    events,
    forensics,
    tribunal,
    queuePosition,
    nowServing,
    verifiedHuman: verifiedRow[0] ? mapVerifiedHumanRow(verifiedRow[0]) : null,
    recentHumans,
    totalVerifiedHumans,
  };
}
