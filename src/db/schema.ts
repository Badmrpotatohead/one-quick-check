import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import type { ClickTelemetry, PrimitiveProofItem } from "@/lib/types";

export const verificationRuns = pgTable(
  "verification_runs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    caseNumber: text("case_number").notNull(),
    sessionId: text("session_id").notNull(),
    isSynthetic: boolean("is_synthetic").notNull().default(false),
    status: text("status").notNull().default("debouncing"),
    priorityTier: text("priority_tier").notNull().default("vip-clumsy"),
    tribunalVariant: text("tribunal_variant"),
    tribunalRuling: text("tribunal_ruling"),
    tribunalOverridden: boolean("tribunal_overridden").notNull().default(false),
    notaryAttempts: integer("notary_attempts").notNull().default(0),
    notaryStatus: text("notary_status").notNull().default("pending"),
    coolingOffEndsAt: timestamp("cooling_off_ends_at", { withTimezone: true }),
    telemetryJson: jsonb("telemetry_json").$type<ClickTelemetry>().notNull(),
    ritualCompletedAt: timestamp("ritual_completed_at", { withTimezone: true }),
    doubleCheckConfirmedAt: timestamp("double_check_confirmed_at", {
      withTimezone: true,
    }),
    rejectionReason: text("rejection_reason"),
    checkmarkSerial: text("checkmark_serial"),
    guestAlias: text("guest_alias").notNull(),
    taxpayerCostUsd: text("taxpayer_cost_usd").notNull().default("14892.37"),
    primitiveTraceJson: jsonb("primitive_trace_json")
      .$type<PrimitiveProofItem[]>()
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("idx_verification_runs_session").on(table.sessionId),
    index("idx_verification_runs_status").on(table.status),
  ],
);

export const runEvents = pgTable(
  "run_events",
  {
    id: serial("id").primaryKey(),
    runId: uuid("run_id")
      .notNull()
      .references(() => verificationRuns.id, { onDelete: "cascade" }),
    dayNumber: integer("day_number").notNull(),
    primitiveName: text("primitive_name").notNull(),
    executionState: text("execution_state").notNull().default("executed"),
    thinkingVerb: text("thinking_verb").notNull(),
    headline: text("headline").notNull(),
    detail: text("detail").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("idx_run_events_run_id").on(table.runId)],
);

export const forensicReports = pgTable(
  "forensic_reports",
  {
    id: serial("id").primaryKey(),
    runId: uuid("run_id")
      .notNull()
      .references(() => verificationRuns.id, { onDelete: "cascade" }),
    department: text("department").notNull(),
    score: integer("score").notNull(),
    verdictQuip: text("verdict_quip").notNull(),
    failedFast: boolean("failed_fast").notNull().default(false),
    attemptCount: integer("attempt_count").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("idx_forensic_reports_run_id").on(table.runId)],
);

export const tribunalMessages = pgTable(
  "tribunal_messages",
  {
    id: serial("id").primaryKey(),
    runId: uuid("run_id")
      .notNull()
      .references(() => verificationRuns.id, { onDelete: "cascade" }),
    turnNumber: integer("turn_number").notNull(),
    speaker: text("speaker").notNull(),
    speakerLabel: text("speaker_label").notNull(),
    content: text("content").notNull(),
    usedFallback: boolean("used_fallback").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("idx_tribunal_messages_run_id").on(table.runId)],
);

export const verifiedHumans = pgTable(
  "verified_humans",
  {
    id: serial("id").primaryKey(),
    runId: uuid("run_id")
      .notNull()
      .unique()
      .references(() => verificationRuns.id, { onDelete: "cascade" }),
    isSynthetic: boolean("is_synthetic").notNull().default(false),
    guestAlias: text("guest_alias").notNull(),
    signedName: text("signed_name"),
    checkmarkSerial: text("checkmark_serial").notNull(),
    batchId: text("batch_id").notNull(),
    batchSize: integer("batch_size").notNull().default(1),
    tribunalVariant: text("tribunal_variant").notNull(),
    verifiedAt: timestamp("verified_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("idx_verified_humans_verified_at").on(table.verifiedAt)],
);

export const bureauCounters = pgTable("bureau_counters", {
  id: integer("id").primaryKey(),
  totalInvestigations: integer("total_investigations").notNull().default(0),
  confirmedHumans: integer("confirmed_humans").notNull().default(0),
  selfConfessedRobots: integer("self_confessed_robots").notNull().default(0),
  chickensSacrificed: integer("chickens_sacrificed").notNull().default(0),
  faxRejections: integer("fax_rejections").notNull().default(0),
  lastBatchSize: integer("last_batch_size").notNull().default(1),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
