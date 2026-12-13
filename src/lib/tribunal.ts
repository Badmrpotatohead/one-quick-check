import type { ClickTelemetry, TribunalVariant } from "@/lib/types";

export type TribunalTurnInput = {
  variant: TribunalVariant;
  turnNumber: 1 | 2 | 3 | 4;
  telemetry: ClickTelemetry;
  priorTurns: Array<{
    turnNumber: number;
    speaker: "prosecutor" | "defender";
    content: string;
  }>;
  remainingBudgetMs: number;
};

export type TribunalTurnOutput = {
  turnNumber: 1 | 2 | 3 | 4;
  speaker: "prosecutor" | "defender";
  speakerLabel: string;
  content: string;
  usedFallback: boolean;
  ruling: "PROBABLY_HUMAN" | "SUSPECTED_TOASTER" | null;
};

const GEMINI_ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

const MAX_TURN_LENGTH = 220;

export function getSpeakerForTurn(
  variant: TribunalVariant,
  turnNumber: 1 | 2 | 3 | 4,
): { speaker: "prosecutor" | "defender"; speakerLabel: string } {
  const speaker = turnNumber % 2 === 1 ? "prosecutor" : "defender";
  if (variant === "existential-philosophy") {
    return {
      speaker,
      speakerLabel:
        speaker === "prosecutor"
          ? "Agent A · Descartes Inquisitor"
          : "Agent B · Apathetic Stoic",
    };
  }
  return {
    speaker,
    speakerLabel:
      speaker === "prosecutor"
        ? "Agent A · Paranoid Prosecutor"
        : "Agent B · Reluctant Defender",
  };
}

function clampTurnText(text: string, maxLen = MAX_TURN_LENGTH): string {
  const normalized = text.replace(/\s+/g, " ").replace(/^["']|["']$/g, "").trim();
  if (normalized.length <= maxLen) return normalized;
  const slice = normalized.slice(0, maxLen - 3).trimEnd();
  const lastSpace = slice.lastIndexOf(" ");
  if (lastSpace > maxLen * 0.6) {
    return `${slice.slice(0, lastSpace)}...`;
  }
  return `${slice}...`;
}

function computeLikelyRuling(
  telemetry: ClickTelemetry,
): "PROBABLY_HUMAN" | "SUSPECTED_TOASTER" {
  if (telemetry.simulatedBot) return "SUSPECTED_TOASTER";
  if (
    telemetry.pointerType === "mouse" &&
    telemetry.wobbleScore < 2 &&
    telemetry.overshootPx < 1 &&
    telemetry.dwellMs < 180
  ) {
    return "SUSPECTED_TOASTER";
  }
  return "PROBABLY_HUMAN";
}

function enforceTurn4Ruling(
  text: string,
  ruling: "PROBABLY_HUMAN" | "SUSPECTED_TOASTER",
): string {
  const cleaned = text.replace(/\s+/g, " ").trim();
  const hasPro = cleaned.includes("PROBABLY_HUMAN");
  const hasToaster = cleaned.includes("SUSPECTED_TOASTER");

  if (hasPro || hasToaster) {
    if (cleaned.length <= MAX_TURN_LENGTH) {
      return cleaned;
    }
    const marker = hasToaster ? "RULING: SUSPECTED_TOASTER" : "RULING: PROBABLY_HUMAN";
    const bodyBudget = MAX_TURN_LENGTH - marker.length - 1;
    const body = clampTurnText(
      cleaned.replace(/RULING:\s*(PROBABLY_HUMAN|SUSPECTED_TOASTER)\.?/gi, "").trim(),
      bodyBudget,
    );
    return `${body} ${marker}`;
  }

  const marker = `RULING: ${ruling}`;
  const bodyBudget = MAX_TURN_LENGTH - marker.length - 1;
  const body = clampTurnText(cleaned, bodyBudget);
  return `${body} ${marker}`;
}

export function buildDeterministicTribunalTurn(
  input: Omit<TribunalTurnInput, "remainingBudgetMs" | "priorTurns">,
): TribunalTurnOutput {
  const { variant, turnNumber, telemetry } = input;
  const { speaker, speakerLabel } = getSpeakerForTurn(variant, turnNumber);
  const dwell = Math.round(telemetry.dwellMs);
  const hold = Math.round(telemetry.holdMs);
  const overshoot = telemetry.overshootPx.toFixed(1);
  const wobble = telemetry.wobbleScore.toFixed(1);
  const rage = telemetry.rageClickCount;
  const pointer = telemetry.pointerType;
  const ruling = computeLikelyRuling(telemetry);

  let raw = "";

  if (variant === "cynical-compliance") {
    switch (turnNumber) {
      case 1:
        raw = `Suspect used ${pointer} with ${dwell}ms dwell and ${overshoot}px overshoot—classic sloppy carbon-unit panic or a Clever Toaster.`;
        break;
      case 2:
        raw = `Oh please, wobble score ${wobble} and ${hold}ms hold screams mortal wrist fatigue; no self-respecting daemon fumbles that badly.`;
        break;
      case 3:
        raw = `Counterpoint: ${rage} rage-click(s) suggest either genuine impatience or an infinite while-loop having a minor thermal crisis.`;
        break;
      case 4:
        raw =
          ruling === "PROBABLY_HUMAN"
            ? `Fine. Only a mammal overshoots by ${overshoot}px over a single checkbox. RULING: PROBABLY_HUMAN`
            : `Zero wobble (${wobble}) and ${dwell}ms dwell reeks of chrome plating. RULING: SUSPECTED_TOASTER`;
        break;
    }
  } else {
    switch (turnNumber) {
      case 1:
        raw = `If a ${pointer} trembles with ${wobble} wobble for ${dwell}ms, does it prove a soul or merely flawed firmware?`;
        break;
      case 2:
        raw = `Overshooting by ${overshoot}px across ${hold}ms of button-press dread is peak biological absurdity—algorithms never doubt themselves.`;
        break;
      case 3:
        raw = `Yet ${rage} rage-click(s) mirror Sisyphus hammering a modal. Perhaps we are all state machines awaiting an event.`;
        break;
      case 4:
        raw =
          ruling === "PROBABLY_HUMAN"
            ? `Existence precedes verification, and ${dwell}ms of hesitation confirms fragile flesh. RULING: PROBABLY_HUMAN`
            : `Suspiciously tidy ${overshoot}px arc; Descartes would unplug this appliance. RULING: SUSPECTED_TOASTER`;
        break;
    }
  }

  const content =
    turnNumber === 4 ? enforceTurn4Ruling(raw, ruling) : clampTurnText(raw);

  return {
    turnNumber,
    speaker,
    speakerLabel,
    content,
    usedFallback: true,
    ruling:
      turnNumber === 4
        ? content.includes("SUSPECTED_TOASTER")
          ? "SUSPECTED_TOASTER"
          : "PROBABLY_HUMAN"
        : null,
  };
}

export async function generateTribunalTurn(
  input: TribunalTurnInput,
): Promise<TribunalTurnOutput> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const budgetMs = Math.min(2200, Math.floor(input.remainingBudgetMs));

  if (!apiKey || budgetMs < 350) {
    return buildDeterministicTribunalTurn({
      variant: input.variant,
      turnNumber: input.turnNumber,
      telemetry: input.telemetry,
    });
  }

  const { speaker, speakerLabel } = getSpeakerForTurn(
    input.variant,
    input.turnNumber,
  );
  const defaultRuling = computeLikelyRuling(input.telemetry);
  const toneGuide =
    input.variant === "cynical-compliance"
      ? "Dry, deadpan federal compliance bureaucrats obsessed with cursor paperwork."
      : "Deadpan existential philosophers debating consciousness over a tiny checkbox.";

  const roleGuide =
    speaker === "prosecutor"
      ? "You are Agent A (Prosecutor), deeply suspicious that the visitor might be a household toaster."
      : "You are Agent B (Reluctant Defender), unenthusiastically arguing the visitor's sloppy metrics look human.";

  const priorText =
    input.priorTurns.length > 0
      ? input.priorTurns
          .map((t) => `Turn ${t.turnNumber} (${t.speaker}): ${t.content}`)
          .join("\n")
      : "None yet.";

  const turnRule =
    input.turnNumber === 4
      ? `This is Turn 4 (final). End with exact text "RULING: PROBABLY_HUMAN" or "RULING: SUSPECTED_TOASTER".`
      : `This is Turn ${input.turnNumber} of 4.`;

  const prompt = [
    `Department of Cursor Affairs Tribunal. Style: ${toneGuide}`,
    roleGuide,
    `Telemetry: pointerType=${input.telemetry.pointerType}, dwellMs=${Math.round(input.telemetry.dwellMs)}, holdMs=${Math.round(input.telemetry.holdMs)}, overshootPx=${input.telemetry.overshootPx.toFixed(1)}, wobbleScore=${input.telemetry.wobbleScore.toFixed(1)}, rageClickCount=${input.telemetry.rageClickCount}.`,
    `Prior turns:\n${priorText}`,
    `${turnRule} Write ONE punchy sentence <= 185 characters referencing at least one real telemetry number. Output plain text only.`,
  ].join("\n\n");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), budgetMs);

  try {
    const response = await fetch(
      `${GEMINI_ENDPOINT}?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.8,
            maxOutputTokens: 120,
            thinkingConfig: {
              thinkingBudget: 0,
            },
          },
        }),
        signal: controller.signal,
      },
    );

    if (!response.ok) {
      return buildDeterministicTribunalTurn({
        variant: input.variant,
        turnNumber: input.turnNumber,
        telemetry: input.telemetry,
      });
    }

    const payload = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const rawText = payload.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? "")
      .join(" ")
      .trim();

    if (!rawText) {
      return buildDeterministicTribunalTurn({
        variant: input.variant,
        turnNumber: input.turnNumber,
        telemetry: input.telemetry,
      });
    }

    const content =
      input.turnNumber === 4
        ? enforceTurn4Ruling(rawText, defaultRuling)
        : clampTurnText(rawText);

    const ruling =
      input.turnNumber === 4
        ? content.includes("SUSPECTED_TOASTER")
          ? "SUSPECTED_TOASTER"
          : "PROBABLY_HUMAN"
        : null;

    return {
      turnNumber: input.turnNumber,
      speaker,
      speakerLabel,
      content,
      usedFallback: false,
      ruling,
    };
  } catch {
    return buildDeterministicTribunalTurn({
      variant: input.variant,
      turnNumber: input.turnNumber,
      telemetry: input.telemetry,
    });
  } finally {
    clearTimeout(timer);
  }
}

export function evaluateTribunalClarityScore(
  turns: Array<{ content: string; turnNumber: number }>,
): number {
  if (turns.length === 0) return 0;
  const allWithinLimit = turns.every(
    (t) => t.content.length > 0 && t.content.length <= MAX_TURN_LENGTH,
  );
  const turn4 = turns.find((t) => t.turnNumber === 4);
  const hasStructuredRuling = Boolean(
    turn4 &&
      (turn4.content.includes("PROBABLY_HUMAN") ||
        turn4.content.includes("SUSPECTED_TOASTER")),
  );
  if (allWithinLimit && hasStructuredRuling) return 1;
  if (hasStructuredRuling || allWithinLimit) return 0.5;
  return 0;
}
