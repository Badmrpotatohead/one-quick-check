export type PointerMode = "mouse" | "touch" | "keyboard";

export type PointerPoint = {
  x: number;
  y: number;
  t: number;
};

export type ColorCheckReport = {
  wrongPicks: string[];
  wrongAttempts: number;
  totalVerifyClicks: number;
  squawkCount: number;
  resolution: "called-out-rigged-grid" | "verified-empty";
};

export type ClickTelemetry = {
  pointerType: PointerMode;
  dwellMs: number;
  holdMs: number;
  linearity: number;
  wobbleScore: number;
  overshootPx: number;
  hesitationCount: number;
  moveCount: number;
  rageClickCount: number;
  pathPoints: PointerPoint[];
  checkboxCenter: { x: number; y: number };
  clickPoint: { x: number; y: number };
  simulatedBot?: boolean;
  colorCheck?: ColorCheckReport;
};

export type RunStatus =
  | "debouncing"
  | "rejected_bot"
  | "investigating"
  | "awaiting_ritual"
  | "cooling_off"
  | "cancelled_robot"
  | "awaiting_double_check"
  | "batching"
  | "unlocked"
  | "timed_out"
  | "failed";

export type PriorityTier = "vip-clumsy" | "economy-suspicious";

export type TribunalVariant = "cynical-compliance" | "existential-philosophy";

export type ForensicDepartment =
  | "cursor-wobble"
  | "hesitation-psychometrics"
  | "tos-sincerity"
  | "fax-exemption";

export type PrimitiveExecutionState = "pending" | "running" | "executed" | "armed";

export type PrimitiveProofItem = {
  day: number;
  slug: string;
  label: string;
  functionId: string;
  state: PrimitiveExecutionState;
  note: string;
  observedAt?: string;
  meta?: Record<string, string | number | boolean>;
};

export type RunEventRecord = {
  id: number;
  runId: string;
  dayNumber: number;
  primitiveName: string;
  executionState: "executed" | "armed";
  thinkingVerb: string;
  headline: string;
  detail: string;
  createdAt: string;
};

export type ForensicReportRecord = {
  id: number;
  runId: string;
  department: ForensicDepartment;
  score: number;
  verdictQuip: string;
  failedFast: boolean;
  attemptCount: number;
  createdAt: string;
};

export type TribunalMessageRecord = {
  id: number;
  runId: string;
  turnNumber: number;
  speaker: "prosecutor" | "defender";
  speakerLabel: string;
  content: string;
  usedFallback: boolean;
  createdAt: string;
};

export type VerifiedHumanRecord = {
  id: number;
  runId: string;
  isSynthetic: boolean;
  guestAlias: string;
  /** Name the visitor typed into the guestbook; null until they sign. */
  signedName: string | null;
  checkmarkSerial: string;
  batchId: string;
  batchSize: number;
  tribunalVariant: string;
  verifiedAt: string;
};

export type GlobalBureauStats = {
  activeInvestigations: number;
  confirmedHumans: number;
  selfConfessedRobots: number;
  chickensSacrificed: number;
  faxRejections: number;
  applicationsQueued: number;
  bureauEfficiency: string;
  recentBatchSize: number;
};

export type VerificationRunRecord = {
  id: string;
  caseNumber: string;
  sessionId: string;
  isSynthetic: boolean;
  status: RunStatus;
  priorityTier: PriorityTier;
  tribunalVariant: TribunalVariant | null;
  tribunalRuling: "PROBABLY_HUMAN" | "SUSPECTED_TOASTER" | null;
  tribunalOverridden: boolean;
  notaryAttempts: number;
  notaryStatus: "pending" | "retrying" | "notarized";
  coolingOffEndsAt: string | null;
  telemetry: ClickTelemetry;
  rejectionReason: string | null;
  checkmarkSerial: string | null;
  guestAlias: string;
  taxpayerCostUsd: string;
  primitiveTrace: PrimitiveProofItem[];
  createdAt: string;
  updatedAt: string;
};

export type RunSnapshotResponse = {
  run: VerificationRunRecord;
  events: RunEventRecord[];
  forensics: ForensicReportRecord[];
  tribunal: TribunalMessageRecord[];
  queuePosition: number | null;
  nowServing: number | null;
  verifiedHuman: VerifiedHumanRecord | null;
  recentHumans: VerifiedHumanRecord[];
  totalVerifiedHumans: number;
};

export const TERMINAL_STATUSES: ReadonlySet<RunStatus> = new Set([
  "unlocked",
  "rejected_bot",
  "cancelled_robot",
  "timed_out",
  "failed",
]);

export const PRIMITIVE_CATALOG: ReadonlyArray<{
  day: number;
  slug: string;
  label: string;
  functionId: string;
  defaultNote: string;
}> = [
  {
    day: 1,
    slug: "durable-steps",
    label: "Durable Steps",
    functionId: "run-humanity-investigation",
    defaultNote: "Checkpoints intake, tribunal turns, override, and finalization.",
  },
  {
    day: 2,
    slug: "fail-fast",
    label: "Fail Fast",
    functionId: "audit-fax-machine-permit",
    defaultNote: "NonRetriableError with 0 retries on fax exemption & simulated bot trap.",
  },
  {
    day: 3,
    slug: "invoke",
    label: "Invoke",
    functionId: "legacy-turing-notary",
    defaultNote: "Isolated child function throwing RetryAfterError (2s) on attempt 1.",
  },
  {
    day: 4,
    slug: "wait-for-event",
    label: "Wait for Event",
    functionId: "run-humanity-investigation",
    defaultNote: "Durably pauses for Bartholomew's ritual and post-success double-check.",
  },
  {
    day: 5,
    slug: "sleep-and-cancel",
    label: "Sleep & Cancel",
    functionId: "run-humanity-investigation",
    defaultNote: "5s existential cooling-off sleep guarded by cancelOn robot confession.",
  },
  {
    day: 6,
    slug: "concurrency-keys",
    label: "Concurrency Keys",
    functionId: "run-humanity-investigation",
    defaultNote: "Per-session step execution lane (limit 1) + global lane cap (limit 5).",
  },
  {
    day: 7,
    slug: "throttling",
    label: "Throttling",
    functionId: "mint-green-checkmark",
    defaultNote: "Global checkmark minting paced at 20 starts per 5 seconds.",
  },
  {
    day: 8,
    slug: "debounce",
    label: "Debounce",
    functionId: "intake-click",
    defaultNote: "2s per-session debounce collapsing frantic rage-clicks into one filing.",
  },
  {
    day: 9,
    slug: "fan-out",
    label: "Fan-Out",
    functionId: "run-forensic-inspector",
    defaultNote: "Parallel fan-out across 3 independent forensic review departments.",
  },
  {
    day: 10,
    slug: "priority",
    label: "Priority",
    functionId: "run-humanity-investigation",
    defaultNote: "Wobbly human clicks jump +120s ahead of tidy synthetic traffic.",
  },
  {
    day: 11,
    slug: "batching",
    label: "Batching",
    functionId: "batch-certify-humans",
    defaultNote: "Batches up to 5 certifications (3s timeout) into Neon ledger.",
  },
  {
    day: 12,
    slug: "agent-evals",
    label: "Agent Evals",
    functionId: "survival-scorer",
    defaultNote: "50/50 AI tribunal experiment with immediate + deferred survival scoring.",
  },
];

export function createInitialPrimitiveTrace(): PrimitiveProofItem[] {
  return PRIMITIVE_CATALOG.map((item) => ({
    day: item.day,
    slug: item.slug,
    label: item.label,
    functionId: item.functionId,
    state: "pending",
    note: item.defaultNote,
  }));
}
