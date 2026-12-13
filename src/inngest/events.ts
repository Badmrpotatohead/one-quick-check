import { eventType, staticSchema } from "inngest";
import type {
  ClickTelemetry,
  ColorCheckReport,
  ForensicDepartment,
  PriorityTier,
  TribunalVariant,
} from "@/lib/types";

export type ClickAttemptedData = {
  runId: string;
  sessionId: string;
  telemetry: ClickTelemetry;
};

export type BotSimulatedData = {
  runId: string;
  sessionId: string;
  telemetry: ClickTelemetry;
};

export type InvestigationRequestedData = {
  runId: string;
  sessionId: string;
  priorityTier: PriorityTier;
  isSynthetic: boolean;
};

export type ForensicRequestedData = {
  runId: string;
  department: Exclude<ForensicDepartment, "fax-exemption">;
  telemetry: ClickTelemetry;
};

export type FaxPermitRequestedData = {
  runId: string;
  caseNumber: string;
};

export type NotaryRequestedData = {
  runId: string;
  caseNumber: string;
};

export type ColorCheckCompletedData = {
  runId: string;
  report: ColorCheckReport;
};

export type RitualCompletedData = {
  runId: string;
  method: "keyboard" | "touch" | "synthetic";
  tripleLoginSworn: boolean;
};

export type InvestigationCancelledData = {
  runId: string;
  reason: string;
};

export type CheckmarkRequestedData = {
  runId: string;
  caseNumber: string;
  isSynthetic: boolean;
};

export type DoubleCheckConfirmedData = {
  runId: string;
  confirmed: boolean;
};

export type HumanCertifiedData = {
  runId: string;
  guestAlias: string;
  checkmarkSerial: string;
  tribunalVariant: TribunalVariant;
  isSynthetic: boolean;
};

export type OutcomeRecordedData = {
  runId: string;
  survived: boolean;
  reason: string;
};

export const clickAttempted = eventType("captcha/click.attempted", {
  schema: staticSchema<ClickAttemptedData>(),
});

export const botSimulated = eventType("captcha/bot.simulated", {
  schema: staticSchema<BotSimulatedData>(),
});

export const investigationRequested = eventType(
  "captcha/investigation.requested",
  {
    schema: staticSchema<InvestigationRequestedData>(),
  },
);

export const forensicRequested = eventType("captcha/forensic.requested", {
  schema: staticSchema<ForensicRequestedData>(),
});

export const faxPermitRequested = eventType("captcha/fax-permit.requested", {
  schema: staticSchema<FaxPermitRequestedData>(),
});

export const notaryRequested = eventType("captcha/notary.requested", {
  schema: staticSchema<NotaryRequestedData>(),
});

export const colorCheckCompleted = eventType("captcha/color-check.completed", {
  schema: staticSchema<ColorCheckCompletedData>(),
});

export const ritualCompleted = eventType("captcha/ritual.completed", {
  schema: staticSchema<RitualCompletedData>(),
});

export const investigationCancelled = eventType(
  "captcha/investigation.cancelled",
  {
    schema: staticSchema<InvestigationCancelledData>(),
  },
);

export const checkmarkRequested = eventType("captcha/checkmark.requested", {
  schema: staticSchema<CheckmarkRequestedData>(),
});

export const doubleCheckConfirmed = eventType(
  "captcha/double-check.confirmed",
  {
    schema: staticSchema<DoubleCheckConfirmedData>(),
  },
);

export const humanCertified = eventType("captcha/human.certified", {
  schema: staticSchema<HumanCertifiedData>(),
});

export const outcomeRecorded = eventType("captcha/outcome.recorded", {
  schema: staticSchema<OutcomeRecordedData>(),
});
