import { randomInt } from "node:crypto";
import type { ClickTelemetry } from "@/lib/types";

const ALIAS_TITLES = [
  "Clumsy Carbon Unit",
  "Wobbly Bipedal",
  "Certified Non-Toaster",
  "Hesitant Mammal",
  "Sweaty Keyboard Operator",
  "Unverified Wrist Owner",
  "Slightly Damp Biological",
  "Overcaffeinated Primate",
  "Provisional Flesh Creature",
  "Bureau-Cleared Humanoid",
  "Trembling Pointer Pilot",
  "Organic Click Enthusiast",
  "Nervous Thumb Operator",
  "Squishy Logic Unit",
  "Analog Mouse Wrangler",
  "Licensed Rubber-Chicken Ally",
] as const;

export const THINKING_VERBS: ReadonlyArray<string> = [
  "Conjugulating wrist geometry...",
  "Flabbergasting bot heuristics...",
  "Discombobulating motive...",
  "Reticulating cursor splines...",
  "Consulting 1998 Fax Regulations...",
  "Measuring existential hesitation...",
  "Notarizing biological wobble...",
  "Polishing Bartholomew's squeaker...",
  "Calibrating paranoia matrix...",
  "Auditing municipal library standing...",
  "Quantifying panic overshoot...",
  "Cross-examining pinky tremor...",
];

export function pickThinkingVerb(seed?: number): string {
  const index =
    typeof seed === "number" && Number.isFinite(seed)
      ? Math.abs(Math.floor(seed)) % THINKING_VERBS.length
      : randomInt(0, THINKING_VERBS.length);
  return THINKING_VERBS[index] ?? THINKING_VERBS[0];
}

export function generateAlias(seed?: number): string {
  const prefixIndex =
    typeof seed === "number" && Number.isFinite(seed)
      ? Math.abs(Math.floor(seed)) % ALIAS_TITLES.length
      : randomInt(0, ALIAS_TITLES.length);
  const tagNumber = randomInt(1, 999).toString().padStart(3, "0");
  const prefix = ALIAS_TITLES[prefixIndex] ?? ALIAS_TITLES[0];
  return `${prefix} #${tagNumber}`;
}

export function generateCaseNumber(): string {
  const digits = randomInt(1000, 999999).toString().padStart(6, "0");
  return `HUM-${digits}`;
}

export function formatTaxpayerCost(telemetry?: ClickTelemetry): string {
  if (!telemetry) {
    return "14892.37";
  }
  const extra =
    Math.min(250, Math.max(0, telemetry.overshootPx) * 4.12) +
    Math.min(400, Math.max(0, telemetry.dwellMs) * 0.025) +
    Math.min(180, Math.max(0, telemetry.rageClickCount) * 37.19);
  return (14892.37 + extra).toFixed(2);
}

export function generateCheckmarkSerial(): string {
  const num = randomInt(100000, 999999);
  return `CHK-2026-${num}`;
}

export function generateNotarySealId(): string {
  const num = randomInt(10000, 99999);
  return `SEAL-1997-${num}`;
}

export function generateBatchId(): string {
  const num = randomInt(1000, 9999);
  return `BATCH-${num}`;
}
