import { neon } from "@neondatabase/serverless";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

function loadEnvLocal() {
  const envPath = resolve(process.cwd(), ".env.local");
  if (!existsSync(envPath)) return;
  const lines = readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

async function migrate() {
  loadEnvLocal();
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL must be set in environment or .env.local");
  }
  const sql = neon(url);

  await sql`
    CREATE TABLE IF NOT EXISTS verification_runs (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      case_number text NOT NULL,
      session_id text NOT NULL,
      is_synthetic boolean NOT NULL DEFAULT false,
      status text NOT NULL DEFAULT 'debouncing',
      priority_tier text NOT NULL DEFAULT 'vip-clumsy',
      tribunal_variant text,
      tribunal_ruling text,
      tribunal_overridden boolean NOT NULL DEFAULT false,
      notary_attempts integer NOT NULL DEFAULT 0,
      notary_status text NOT NULL DEFAULT 'pending',
      cooling_off_ends_at timestamptz,
      telemetry_json jsonb NOT NULL,
      ritual_completed_at timestamptz,
      double_check_confirmed_at timestamptz,
      rejection_reason text,
      checkmark_serial text,
      guest_alias text NOT NULL,
      taxpayer_cost_usd text NOT NULL DEFAULT '14892.37',
      primitive_trace_json jsonb NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS idx_verification_runs_session
      ON verification_runs (session_id)
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS idx_verification_runs_status
      ON verification_runs (status)
  `;

  await sql`
    CREATE UNIQUE INDEX IF NOT EXISTS idx_verification_runs_one_active_per_session
      ON verification_runs (session_id)
      WHERE is_synthetic = false
        AND status NOT IN ('unlocked', 'rejected_bot', 'cancelled_robot', 'timed_out', 'failed')
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS run_events (
      id serial PRIMARY KEY,
      run_id uuid NOT NULL REFERENCES verification_runs(id) ON DELETE CASCADE,
      day_number integer NOT NULL,
      primitive_name text NOT NULL,
      execution_state text NOT NULL DEFAULT 'executed',
      thinking_verb text NOT NULL,
      headline text NOT NULL,
      detail text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now()
    )
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS idx_run_events_run_id
      ON run_events (run_id)
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS forensic_reports (
      id serial PRIMARY KEY,
      run_id uuid NOT NULL REFERENCES verification_runs(id) ON DELETE CASCADE,
      department text NOT NULL,
      score integer NOT NULL,
      verdict_quip text NOT NULL,
      failed_fast boolean NOT NULL DEFAULT false,
      attempt_count integer NOT NULL DEFAULT 1,
      created_at timestamptz NOT NULL DEFAULT now()
    )
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS idx_forensic_reports_run_id
      ON forensic_reports (run_id)
  `;

  await sql`
    CREATE UNIQUE INDEX IF NOT EXISTS idx_forensic_reports_unique_dept
      ON forensic_reports (run_id, department)
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS tribunal_messages (
      id serial PRIMARY KEY,
      run_id uuid NOT NULL REFERENCES verification_runs(id) ON DELETE CASCADE,
      turn_number integer NOT NULL,
      speaker text NOT NULL,
      speaker_label text NOT NULL,
      content text NOT NULL,
      used_fallback boolean NOT NULL DEFAULT false,
      created_at timestamptz NOT NULL DEFAULT now()
    )
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS idx_tribunal_messages_run_id
      ON tribunal_messages (run_id)
  `;

  await sql`
    CREATE UNIQUE INDEX IF NOT EXISTS idx_tribunal_messages_unique_turn
      ON tribunal_messages (run_id, turn_number)
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS verified_humans (
      id serial PRIMARY KEY,
      run_id uuid NOT NULL UNIQUE REFERENCES verification_runs(id) ON DELETE CASCADE,
      is_synthetic boolean NOT NULL DEFAULT false,
      guest_alias text NOT NULL,
      checkmark_serial text NOT NULL,
      batch_id text NOT NULL,
      batch_size integer NOT NULL DEFAULT 1,
      tribunal_variant text NOT NULL,
      verified_at timestamptz NOT NULL DEFAULT now()
    )
  `;

  await sql`
    ALTER TABLE verified_humans ADD COLUMN IF NOT EXISTS signed_name text
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS idx_verified_humans_verified_at
      ON verified_humans (verified_at DESC)
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS bureau_counters (
      id integer PRIMARY KEY,
      total_investigations integer NOT NULL DEFAULT 0,
      confirmed_humans integer NOT NULL DEFAULT 0,
      self_confessed_robots integer NOT NULL DEFAULT 0,
      chickens_sacrificed integer NOT NULL DEFAULT 0,
      fax_rejections integer NOT NULL DEFAULT 0,
      last_batch_size integer NOT NULL DEFAULT 1,
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `;

  await sql`
    INSERT INTO bureau_counters (id, total_investigations, confirmed_humans, self_confessed_robots, chickens_sacrificed, fax_rejections, last_batch_size)
    VALUES (1, 0, 0, 0, 0, 0, 1)
    ON CONFLICT (id) DO NOTHING
  `;

  console.log("Migration complete: all 6 tables and partial unique indexes verified.");
}

migrate().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
