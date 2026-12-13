import type {
  ClickTelemetry,
  ColorCheckReport,
  TribunalVariant,
} from "@/lib/types";

export type TribunalTurnInput = {
  variant: TribunalVariant;
  turnNumber: 1 | 2 | 3 | 4;
  telemetry: ClickTelemetry;
  colorCheck?: ColorCheckReport;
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

/**
 * Fits a turn inside the length cap without cutting it off mid-thought. Text
 * that already fits is returned as is. Longer text is trimmed back to the end
 * of a sentence, or failing that a clause, and closed with a full stop. Returns
 * null when no clean break exists, so the caller can use a scripted line instead
 * of showing a sentence that trails off into "...".
 */
function fitTurnText(text: string, maxLen = MAX_TURN_LENGTH): string | null {
  const normalized = text.replace(/\s+/g, " ").replace(/^["']|["']$/g, "").trim();
  if (normalized.length === 0) return null;
  if (normalized.length <= maxLen) return normalized;

  const window = normalized.slice(0, maxLen);

  let sentenceEnd = -1;
  for (const match of window.matchAll(/[.!?](?=\s)/g)) {
    sentenceEnd = match.index + 1;
  }
  if (sentenceEnd >= maxLen * 0.4) {
    return window.slice(0, sentenceEnd).trim();
  }

  let clauseEnd = -1;
  for (const match of window.slice(0, maxLen - 1).matchAll(/[,;:\u2014\u2013](?=\s)/g)) {
    clauseEnd = match.index;
  }
  if (clauseEnd >= maxLen * 0.6) {
    return `${window.slice(0, clauseEnd).trim()}.`;
  }

  return null;
}

/** A mouse click that arrived with no recorded pointer movement at all. */
export function isPathlessMouseClick(telemetry: ClickTelemetry): boolean {
  return telemetry.pointerType === "mouse" && telemetry.moveCount <= 1;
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
    const bodyText = cleaned
      .replace(/RULING:\s*(PROBABLY_HUMAN|SUSPECTED_TOASTER)\.?/gi, "")
      .trim();
    const body =
      fitTurnText(bodyText, bodyBudget) ?? clampTurnText(bodyText, bodyBudget);
    return `${body} ${marker}`;
  }

  const marker = `RULING: ${ruling}`;
  const bodyBudget = MAX_TURN_LENGTH - marker.length - 1;
  const body =
    fitTurnText(cleaned, bodyBudget) ?? clampTurnText(cleaned, bodyBudget);
  return `${body} ${marker}`;
}

function describeColorEvidence(colorCheck?: ColorCheckReport): string | null {
  if (!colorCheck) return null;
  const squawkNote =
    colorCheck.squawkCount > 0
      ? ` and pressed the audio button ${colorCheck.squawkCount} time(s) only to hear a chicken squawk`
      : "";

  if (colorCheck.wrongPicks.length > 0) {
    const sample = colorCheck.wrongPicks.slice(0, 3).join(", ");
    return `Pure-red color test: Subject failed ${colorCheck.wrongAttempts} Verify click(s) by misidentifying off-red swatch(es) [${sample}] as pure red (#FF0000)${squawkNote}, before finally noticing zero squares were pure red.`;
  }

  return `Pure-red color test: Subject submitted ${Math.max(1, colorCheck.totalVerifyClicks)} empty Verify click(s) refusing every off-red swatch${squawkNote}—either suspiciously accurate RGB vision or total monochrome color blindness.`;
}

/**
 * `rageClickCount` counts every click on the checkbox, including the first one,
 * so a single calm click arrives as 1. Only the clicks after it are impatience.
 */
function countExtraClicks(telemetry: ClickTelemetry): number {
  return Math.max(0, Math.round(telemetry.rageClickCount) - 1);
}

type TurnBrief = { evidence: string; task: string };

/**
 * Gives each turn its own slice of evidence. Handing all four turns the same
 * telemetry made both agents recite the same two facts, so a turn now only sees
 * what it is supposed to argue about.
 */
function buildTurnBrief(
  speaker: "prosecutor" | "defender",
  turnNumber: 1 | 2 | 3 | 4,
  telemetry: ClickTelemetry,
  colorCheck?: ColorCheckReport,
): TurnBrief {
  const colorEvidence = describeColorEvidence(colorCheck);
  const dwell = `The visitor hovered ${Math.round(telemetry.dwellMs)}ms before clicking the checkbox.`;
  const stance =
    speaker === "prosecutor"
      ? "Argue the visitor is a machine."
      : "Argue the visitor is human. You are on the visitor's side, however wearily: do not accuse them.";

  switch (turnNumber) {
    case 1:
      return {
        evidence: colorEvidence ?? dwell,
        task: `Open the case. ${stance}`,
      };
    case 2:
      if (isPathlessMouseClick(telemetry)) {
        return {
          evidence: `Cursor path: none on file. The mouse pointer reached the checkbox with ${telemetry.moveCount} recorded movement(s), as if it teleported there.`,
          task: `Rebut Agent A's opening in passing, then explain away the missing cursor path. ${stance}`,
        };
      }
      return {
        evidence: `Cursor path: pointer type ${telemetry.pointerType}, wobble score ${telemetry.wobbleScore.toFixed(1)} out of 100, overshoot ${telemetry.overshootPx.toFixed(1)}px past the checkbox.`,
        task: `Rebut Agent A's opening in passing, then make your own point from the cursor path. ${stance}`,
      };
    case 3: {
      const extra = countExtraClicks(telemetry);
      const clicks =
        extra === 0
          ? "The visitor clicked the checkbox exactly once. There were no repeat or rage clicks."
          : `The visitor clicked the checkbox ${extra} more time(s) after the first, while it was already processing.`;
      const squawks =
        colorCheck && colorCheck.squawkCount > 0
          ? ` They played the chicken-squawk audio challenge ${colorCheck.squawkCount} time(s).`
          : "";
      return {
        evidence: `${clicks} The mouse button was held down for ${Math.round(telemetry.holdMs)}ms.${squawks}`,
        task: `Answer Agent B, then raise a new suspicion from this evidence. ${stance}`,
      };
    }
    case 4:
      return {
        evidence: colorEvidence
          ? dwell
          : `The cursor moved ${telemetry.moveCount} time(s) and paused ${telemetry.hesitationCount} time(s) on the way to the checkbox.`,
        task: `Close the dispute by answering Agent A's last point. ${stance} Then give the ruling.`,
      };
  }
}

export function buildDeterministicTribunalTurn(
  input: Omit<TribunalTurnInput, "remainingBudgetMs" | "priorTurns">,
): TribunalTurnOutput {
  const { variant, turnNumber, telemetry, colorCheck } = input;
  const { speaker, speakerLabel } = getSpeakerForTurn(variant, turnNumber);
  const dwell = Math.round(telemetry.dwellMs);
  const hold = Math.round(telemetry.holdMs);
  const overshoot = telemetry.overshootPx.toFixed(1);
  const wobble = telemetry.wobbleScore.toFixed(1);
  const pointer = telemetry.pointerType;
  const ruling = computeLikelyRuling(telemetry);

  const wrongPicks = colorCheck?.wrongPicks ?? [];
  const firstPick = wrongPicks[0] ?? null;
  const wrongAttempts = colorCheck?.wrongAttempts ?? 0;
  const squawkCount = colorCheck?.squawkCount ?? 0;
  const extraClicks = countExtraClicks(telemetry);
  const steadyHand = telemetry.wobbleScore < 2 && telemetry.overshootPx < 1;
  const pathless = isPathlessMouseClick(telemetry);
  const moves = telemetry.moveCount;

  // Each turn owns one kind of evidence (see buildTurnBrief) so the scripted
  // bench never repeats a number or a colour, and never cites clicks that did not happen.
  let raw = "";

  if (variant === "cynical-compliance") {
    switch (turnNumber) {
      case 1:
        raw = firstPick
          ? `Subject called ${firstPick} pure red across ${wrongAttempts} failed check(s)—either painfully colorblind or running grayscale toaster firmware.`
          : colorCheck
            ? `Subject refused all 9 off-red squares—suspiciously hex-pedantic, or completely monochrome.`
            : `Suspect hovered ${dwell}ms before committing by ${pointer}—classic carbon-unit panic, or a toaster rehearsing one.`;
        break;
      case 2:
        raw = pathless
          ? `Objection: ${moves} recorded movement(s) is not teleportation. The cursor was already parked on the box. We call that being prepared.`
          : steadyHand
          ? `Objection: a ${wobble} wobble and ${overshoot}px overshoot only proves a steady hand; surgeons and snipers also tick checkboxes.`
          : `Objection: wobble score ${wobble} and ${overshoot}px of overshoot is mortal wrist work; no self-respecting daemon steers that badly.`;
        break;
      case 3:
        raw =
          extraClicks > 0
            ? `Counterpoint: ${extraClicks} extra click(s) on a box already clicked${squawkCount > 0 ? `, plus ${squawkCount} chicken-squawk replay(s),` : ""} is a while-loop having a thermal crisis.`
            : squawkCount > 0
              ? `Counterpoint: ${squawkCount} chicken-squawk replay(s) and a ${hold}ms button hold suggests an appliance testing its own speaker.`
              : `Counterpoint: one click, held ${hold}ms, no repeats. Humans mash. That is appliance-grade patience.`;
        break;
      case 4:
        raw =
          ruling === "PROBABLY_HUMAN"
            ? `Fine. The paperwork for unplugging a visitor is worse than the visitor. RULING: PROBABLY_HUMAN`
            : `A ${dwell}ms approach with no hesitation on file reeks of chrome plating. RULING: SUSPECTED_TOASTER`;
        break;
    }
  } else {
    switch (turnNumber) {
      case 1:
        raw = firstPick
          ? `If a mind mistakes ${firstPick} for pure red ${wrongAttempts} time(s), is it a colorblind soul or broken RGB firmware?`
          : colorCheck
            ? `To reject nine near-red illusions: enlightened skepticism, or a machine that only sees grayscale?`
            : `If a ${pointer} hovers ${dwell}ms before a checkbox, is that doubt, or merely latency?`;
        break;
      case 2:
        raw = pathless
          ? `A cursor with ${moves} recorded movement(s) did not teleport; it simply never left. Stillness is not machinery.`
          : steadyHand
          ? `A ${wobble} wobble and ${overshoot}px overshoot prove nothing; the Stoic hand is steady because it expects no reward.`
          : `Overshooting by ${overshoot}px with ${wobble} wobble is peak biological absurdity—algorithms never doubt their own aim.`;
        break;
      case 3:
        raw =
          extraClicks > 0
            ? `Yet ${extraClicks} extra click(s) mirror Sisyphus hammering a rigged grid. Perhaps we are all state machines awaiting an event.`
            : `Yet it clicked once, held ${hold}ms, and waited. What is patience, if not a process blocked on an event?`;
        break;
      case 4:
        raw =
          ruling === "PROBABLY_HUMAN"
            ? `Flesh or firmware, it chose to keep waiting, and choosing is suffering enough. RULING: PROBABLY_HUMAN`
            : `It arrived in ${dwell}ms without a flicker of doubt; Descartes would unplug this appliance. RULING: SUSPECTED_TOASTER`;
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
      colorCheck: input.colorCheck,
    });
  }

  const { speaker, speakerLabel } = getSpeakerForTurn(
    input.variant,
    input.turnNumber,
  );
  const defaultRuling = computeLikelyRuling(input.telemetry);
  const toneGuide =
    input.variant === "cynical-compliance"
      ? "Dry, deadpan federal compliance bureaucrats obsessed with cursor paperwork and pedantic RGB color accuracy."
      : "Deadpan existential philosophers debating consciousness and human color perception over a tiny checkbox.";

  const roleGuide =
    speaker === "prosecutor"
      ? `You are ${speakerLabel}, the prosecutor: suspicious that the visitor is a household toaster.`
      : `You are ${speakerLabel}, the defender: unenthusiastically arguing the visitor is human.`;

  const priorText =
    input.priorTurns.length > 0
      ? input.priorTurns
          .map((t) => `Turn ${t.turnNumber} (${t.speaker}): ${t.content}`)
          .join("\n")
      : "None yet.";

  const brief = buildTurnBrief(
    speaker,
    input.turnNumber,
    input.telemetry,
    input.colorCheck,
  );

  const rulingRule =
    input.turnNumber === 4
      ? ` End with the exact text "RULING: PROBABLY_HUMAN" or "RULING: SUSPECTED_TOASTER".`
      : "";

  const promptParts = [
    `Department of Cursor Affairs Tribunal. Style: ${toneGuide}`,
    roleGuide,
    `Evidence for this turn (the only facts you may cite):\n${brief.evidence}`,
    `Prior turns:\n${priorText}`,
    [
      `This is Turn ${input.turnNumber} of 4. ${brief.task}`,
      `Rules: cite at least one fact from the evidence for this turn, with numbers as digits.`,
      `State nothing that is not in that evidence: no invented clicks, colours, timings or events.`,
      `Do not reuse any number, colour name, joke or image from the prior turns.`,
      `Write ONE punchy sentence of at most 160 characters, a hard limit: count them. Output plain text only.${rulingRule}`,
    ].join(" "),
  ];

  const prompt = promptParts.join("\n\n");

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
        colorCheck: input.colorCheck,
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
        colorCheck: input.colorCheck,
      });
    }

    const fitted =
      input.turnNumber === 4
        ? enforceTurn4Ruling(rawText, defaultRuling)
        : fitTurnText(rawText);

    // Too long with no clean place to stop: a scripted line beats one cut off mid-word.
    if (!fitted) {
      return buildDeterministicTribunalTurn({
        variant: input.variant,
        turnNumber: input.turnNumber,
        telemetry: input.telemetry,
        colorCheck: input.colorCheck,
      });
    }
    const content = fitted;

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
      colorCheck: input.colorCheck,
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
