"use client";

import Image from "next/image";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  AlertOctagon,
  Award,
  Bot,
  Check,
  CheckCircle2,
  Clock,
  Code2,
  Globe,
  Hand,
  Keyboard,
  Library,
  Loader2,
  RotateCcw,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Volume2,
  VolumeX,
} from "lucide-react";
import { ColorGridChallenge } from "@/components/ColorGridChallenge";
import {
  playRubberChickenSqueak,
  playStampThud,
  playVerificationChime,
} from "@/lib/sound";
import { createTelemetryTracker } from "@/lib/telemetry";
import type {
  ClickTelemetry,
  ColorCheckReport,
  PointerMode,
  RunSnapshotResponse,
  RunStatus,
} from "@/lib/types";

export type CaptchaVerificationGateProps = {
  status: RunStatus | "idle";
  snapshot: RunSnapshotResponse | null;
  rageClickCount: number;
  expiredNotice: boolean;
  expressRetryActive: boolean;
  muted: boolean;
  isSubmittingRitual: boolean;
  isCancelling: boolean;
  isConfirmingDoubleCheck: boolean;
  onToggleMute: () => void;
  onVerifyAttempt: (telemetry: ClickTelemetry) => void;
  onExpressRetryClick: () => void;
  onCompleteColorCheck: (report: ColorCheckReport, nudge?: boolean) => void;
  onCompleteRitual: (payload: {
    method: "keyboard" | "touch";
    tripleLoginSworn: boolean;
  }) => void;
  onCancelRobot: () => void;
  onConfirmDoubleCheck: () => void;
  onReset: () => void;
};

const INTAKE_VERBS = [
  "Conjugulating wrist geometry...",
  "Flabbergasting bot heuristics...",
  "Discombobulating pointer cadence...",
  "Percolating click sincerity...",
  "Sampling biological micro-tremor...",
  "Bureaucratizing microswitch intent...",
] as const;

const EXPRESS_RETRY_LINES = [
  "Oh, it's you again...",
  "Checking Bartholomew's compliance notes...",
  "Confirming you haven't turned into a toaster in the last 4 seconds...",
  "Fine. Unlocking submission for real this time...",
] as const;

const HOLD_DURATION_MS = 1200;

// Each pretend provider "verifies" in turn once the visitor swears the oath.
const TRIPLE_LOGIN_PROVIDERS = [
  {
    label: "Pretend Google",
    icon: Globe,
    result: "Signed in as a.real.human@pretend.google",
  },
  {
    label: "Pretend GitHub",
    icon: Code2,
    result: "Two-factor code sent by fax. Accepted unread.",
  },
  {
    label: "Library Card",
    icon: Library,
    result:
      "Overdue since 2009: \u201cPassing as Human, 2nd Edition\u201d. Fine waived.",
  },
] as const;
const TRIPLE_LOGIN_STEP_MS = 700;

function getCoolingCopy(secondsRemaining: number): string {
  if (secondsRemaining > 3.7) return "Are you sure you're human?";
  if (secondsRemaining > 2.4) return "A robot would also wait.";
  if (secondsRemaining > 1.1) return "Interesting.";
  return "We've notified the appropriate departments.";
}

export function CaptchaVerificationGate({
  status,
  snapshot,
  rageClickCount,
  expiredNotice,
  expressRetryActive,
  muted,
  isSubmittingRitual,
  isCancelling,
  isConfirmingDoubleCheck,
  onToggleMute,
  onVerifyAttempt,
  onExpressRetryClick,
  onCompleteColorCheck,
  onCompleteRitual,
  onCancelRobot,
  onConfirmDoubleCheck,
  onReset,
}: CaptchaVerificationGateProps) {
  const trackerRef = useRef(createTelemetryTracker());
  const checkboxRef = useRef<HTMLButtonElement | null>(null);
  const lastInputModeRef = useRef<PointerMode>("mouse");
  const stampedRejectRef = useRef(false);
  const stampedOverrideRef = useRef(false);
  const chimePlayedRef = useRef(false);
  const lastColorReportRef = useRef<ColorCheckReport | null>(null);
  const colorNudgeSentRef = useRef(false);
  const onCompleteColorCheckRef = useRef(onCompleteColorCheck);

  const [verbIdx, setVerbIdx] = useState(0);
  const [expressIdx, setExpressIdx] = useState(0);
  const [localClicks, setLocalClicks] = useState(0);
  const [hydrantCleared, setHydrantCleared] = useState(false);
  const [revealedTurns, setRevealedTurns] = useState(0);
  const [stampRevealed, setStampRevealed] = useState(false);
  const [tripleLoginChecked, setTripleLoginChecked] = useState(false);
  const [providersVerified, setProvidersVerified] = useState(0);
  const [tribunalAcknowledged, setTribunalAcknowledged] = useState(false);
  const [tripleLoginSworn, setTripleLoginSworn] = useState(false);
  const [holdOnToast, setHoldOnToast] = useState(false);

  // Bartholomew hold state (ref-backed so polling never tears down RAF!)
  const [holdProgress, setHoldProgress] = useState(0);
  const [isHolding, setIsHolding] = useState(false);
  const [holdHint, setHoldHint] = useState<string | null>(null);
  const [phraseInput, setPhraseInput] = useState("");
  const [phraseError, setPhraseError] = useState<string | null>(null);
  const [squeakDone, setSqueakDone] = useState(false);

  const rafRef = useRef<number | null>(null);
  const holdStartRef = useRef<number | null>(null);
  const holdMethodRef = useRef<"keyboard" | "touch">("touch");
  const squeakCompletedRef = useRef(false);
  const onCompleteRitualRef = useRef(onCompleteRitual);
  const mutedRef = useRef(muted);
  const submittingRitualRef = useRef(isSubmittingRitual);

  // Cooling-off live countdown
  const [remainingSeconds, setRemainingSeconds] = useState(5.0);

  useEffect(() => {
    onCompleteColorCheckRef.current = onCompleteColorCheck;
  }, [onCompleteColorCheck]);

  useEffect(() => {
    onCompleteRitualRef.current = onCompleteRitual;
  }, [onCompleteRitual]);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    submittingRitualRef.current = isSubmittingRitual;
  }, [isSubmittingRitual]);

  const run = snapshot?.run ?? null;
  const runId = run?.id ?? null;
  const tribunal = snapshot?.tribunal ?? [];
  const hasFaxFailFast = Boolean(snapshot?.forensics.some((f) => f.failedFast));
  // A mouse click with no recorded movement: the checkbox was reached without travelling to it.
  const cursorTeleported = Boolean(
    run && run.telemetry.pointerType === "mouse" && run.telemetry.moveCount <= 1,
  );

  // Reset per-run interaction state when run changes or resets
  useEffect(() => {
    setHydrantCleared(false);
    setRevealedTurns(0);
    setStampRevealed(false);
    setTripleLoginChecked(false);
    setProvidersVerified(0);
    setTribunalAcknowledged(false);
    setTripleLoginSworn(false);
    setHoldOnToast(false);
    setHoldProgress(0);
    setIsHolding(false);
    setHoldHint(null);
    setPhraseInput("");
    setPhraseError(null);
    setSqueakDone(false);
    squeakCompletedRef.current = false;
    stampedOverrideRef.current = false;
    chimePlayedRef.current = false;
    lastColorReportRef.current = null;
    colorNudgeSentRef.current = false;
    if (!runId) {
      setLocalClicks(0);
      trackerRef.current.reset();
    }
  }, [runId]);

  // Triple-login: after the oath, each pretend provider reports back in turn.
  const allProvidersVerified =
    providersVerified >= TRIPLE_LOGIN_PROVIDERS.length;
  useEffect(() => {
    if (!tripleLoginChecked) {
      setProvidersVerified(0);
      return;
    }
    if (allProvidersVerified) return;
    const timer = window.setTimeout(() => {
      setProvidersVerified((prev) => prev + 1);
    }, TRIPLE_LOGIN_STEP_MS);
    return () => window.clearTimeout(timer);
  }, [tripleLoginChecked, providersVerified, allProvidersVerified]);

  // Cycle Claude-style thinking verbs while spinning
  const isActivelySpinning =
    !expiredNotice &&
    (status === "debouncing" ||
      status === "investigating" ||
      status === "awaiting_ritual" ||
      status === "cooling_off" ||
      status === "batching");

  useEffect(() => {
    if (!isActivelySpinning) return;
    const id = window.setInterval(() => {
      setVerbIdx((prev) => (prev + 1) % INTAKE_VERBS.length);
    }, 1150);
    return () => window.clearInterval(id);
  }, [isActivelySpinning]);

  // Cycle express retry lines on Attempt 2
  useEffect(() => {
    if (!expressRetryActive) {
      setExpressIdx(0);
      return;
    }
    const id = window.setInterval(() => {
      setExpressIdx((prev) =>
        prev < EXPRESS_RETRY_LINES.length - 1 ? prev + 1 : prev,
      );
    }, 650);
    return () => window.clearInterval(id);
  }, [expressRetryActive]);

  // Sound cues
  useEffect(() => {
    if (status === "rejected_bot" && !stampedRejectRef.current) {
      stampedRejectRef.current = true;
      playStampThud(mutedRef.current);
    } else if (status !== "rejected_bot") {
      stampedRejectRef.current = false;
    }
  }, [status]);

  useEffect(() => {
    if (stampRevealed && !stampedOverrideRef.current) {
      stampedOverrideRef.current = true;
      playStampThud(mutedRef.current);
    }
  }, [stampRevealed]);

  useEffect(() => {
    if (status === "awaiting_double_check" && !chimePlayedRef.current) {
      chimePlayedRef.current = true;
      playVerificationChime(mutedRef.current);
    }
  }, [status]);

  // Cooling-off countdown ticker
  useEffect(() => {
    if (status !== "cooling_off") {
      setRemainingSeconds(5.0);
      return;
    }
    const targetMs = run?.coolingOffEndsAt
      ? new Date(run.coolingOffEndsAt).getTime()
      : Date.now() + 5000;

    const tick = () => {
      const diff = Math.max(0, (targetMs - Date.now()) / 1000);
      setRemainingSeconds(diff);
    };
    tick();
    const id = window.setInterval(tick, 100);
    return () => window.clearInterval(id);
  }, [status, run?.coolingOffEndsAt]);

  // Bartholomew hold helpers
  const stopHold = useCallback((showHint: boolean) => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    holdStartRef.current = null;
    setIsHolding(false);
    if (!squeakCompletedRef.current) {
      setHoldProgress(0);
      if (showHint) {
        setHoldHint("Hold steady for 1.2 seconds to complete the squeak.");
      }
    }
  }, []);

  const triggerSqueakComplete = useCallback((method: "keyboard" | "touch") => {
    if (squeakCompletedRef.current || submittingRitualRef.current) return;
    squeakCompletedRef.current = true;
    setHoldProgress(100);
    setIsHolding(false);
    setSqueakDone(true);
    setHoldHint(null);
    setPhraseError(null);
    playRubberChickenSqueak(mutedRef.current);
    onCompleteRitualRef.current({ method, tripleLoginSworn: true });
  }, []);

  const startHold = useCallback(
    (method: "keyboard" | "touch") => {
      if (
        squeakCompletedRef.current ||
        submittingRitualRef.current ||
        holdStartRef.current !== null
      ) {
        return;
      }
      holdMethodRef.current = method;
      holdStartRef.current = performance.now();
      setIsHolding(true);
      setHoldHint(null);

      const tick = (now: number) => {
        if (holdStartRef.current === null || squeakCompletedRef.current) return;
        const elapsed = now - holdStartRef.current;
        const pct = Math.min(100, (elapsed / HOLD_DURATION_MS) * 100);
        setHoldProgress(pct);
        if (elapsed >= HOLD_DURATION_MS) {
          rafRef.current = null;
          triggerSqueakComplete(holdMethodRef.current);
          return;
        }
        rafRef.current = window.requestAnimationFrame(tick);
      };

      rafRef.current = window.requestAnimationFrame(tick);
    },
    [triggerSqueakComplete],
  );

  // Desktop Spacebar listener ONLY while Bartholomew altar is visible
  const showingBartholomew =
    !expiredNotice &&
    hydrantCleared &&
    status === "awaiting_ritual" &&
    tribunalAcknowledged &&
    tripleLoginSworn;

  useEffect(() => {
    if (!showingBartholomew) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.repeat) return;
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea") return;
      e.preventDefault();
      startHold("keyboard");
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code !== "Space") return;
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea") return;
      if (holdStartRef.current !== null && !squeakCompletedRef.current) {
        stopHold(true);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [showingBartholomew, startHold, stopHold]);

  const handleContainerPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (status !== "idle" && status !== "debouncing") return;
    const mode: PointerMode = e.pointerType === "touch" ? "touch" : "mouse";
    lastInputModeRef.current = mode;
    trackerRef.current.recordPointerMove(e.clientX, e.clientY, mode);
  };

  const handleCheckboxPointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
  ) => {
    const mode: PointerMode = e.pointerType === "touch" ? "touch" : "mouse";
    lastInputModeRef.current = mode;
    trackerRef.current.recordPointerDown(e.clientX, e.clientY, mode);
  };

  const handleCheckboxTouchStart = (
    e: React.TouchEvent<HTMLButtonElement>,
  ) => {
    lastInputModeRef.current = "touch";
    const touch = e.touches[0];
    if (touch) {
      trackerRef.current.recordPointerDown(touch.clientX, touch.clientY, "touch");
    }
  };

  const handleCheckboxKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === " " || e.key === "Enter") {
      lastInputModeRef.current = "keyboard";
      trackerRef.current.recordKeyDown();
    }
  };

  const handleCheckboxClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    // Attempt 2 after the expiration fakeout -> Express re-check -> 3D Vault -> GeoCities!
    if (expiredNotice) {
      if (!expressRetryActive) {
        onExpressRetryClick();
      }
      return;
    }

    if (
      status !== "idle" &&
      status !== "debouncing"
    ) {
      return;
    }

    const nextBurst = localClicks + 1;
    setLocalClicks(nextBurst);

    const isKeyboard =
      e.detail === 0 || lastInputModeRef.current === "keyboard";
    const mode: PointerMode = isKeyboard ? "keyboard" : lastInputModeRef.current;

    const telemetry = trackerRef.current.finalize({
      checkboxEl: checkboxRef.current,
      clientX: e.clientX,
      clientY: e.clientY,
      pointerTypeOverride: mode,
      rageClickCount: nextBurst,
    });

    onVerifyAttempt(telemetry);
  };

  const handleSqueakPhraseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (squeakCompletedRef.current || isSubmittingRitual) return;
    if (phraseInput.trim().toUpperCase() === "SQUEAK") {
      triggerSqueakComplete("keyboard");
    } else {
      setPhraseError('Type "SQUEAK" exactly to satisfy Bartholomew.');
    }
  };

  const consolidatedClicks = Math.max(rageClickCount, localClicks);
  const checkboxIsGreen =
    !expiredNotice &&
    (status === "awaiting_double_check" || status === "batching");
  const checkboxIsSpinning =
    expressRetryActive ||
    (!expiredNotice &&
      (status === "debouncing" ||
        status === "investigating" ||
        status === "awaiting_ritual" ||
        status === "cooling_off"));
  const checkboxIsRejected =
    !expiredNotice &&
    (status === "rejected_bot" || status === "cancelled_robot");

  // Dynamic live status message right under the checkbox (stays deadpan & whimsical!)
  const liveStatusLine = useMemo(() => {
    if (expressRetryActive) {
      return EXPRESS_RETRY_LINES[expressIdx];
    }
    if (expiredNotice) return null;
    if (status === "debouncing") return INTAKE_VERBS[verbIdx];
    if (status === "investigating") {
      if (!hydrantCleared) {
        return cursorTeleported
          ? "Complete the color check below while we work out how your cursor got here without moving..."
          : "Complete the color calibration check below while we audit your cursor...";
      }
      if (run?.notaryStatus === "retrying") {
        return "Notary stamp out of digital ink — reloading cartridge (2s)...";
      }
      if (tribunal.length > 0 && !run?.tribunalOverridden) {
        return "Two automated reviewers are debating your mouse & color test...";
      }
      if (hydrantCleared) {
        return "Sending your color-test results to two automated reviewers...";
      }
      if (hasFaxFailFast) {
        return "1998 Fax Machine Exemption denied (0 retries) — waiving...";
      }
      return INTAKE_VERBS[verbIdx];
    }
    if (status === "awaiting_ritual") {
      if (!hydrantCleared) {
        return "Complete the color calibration check below to continue...";
      }
      if (!tribunalAcknowledged && tribunal.length > 0) {
        return stampRevealed
          ? "Reviewer verdict overruled — review transcript below to continue."
          : "Two automated reviewers are debating your mouse & color test...";
      }
      return tripleLoginSworn
        ? "Waiting on Bartholomew's biological squeak confirmation..."
        : "Additional account verification required below...";
    }
    if (status === "cooling_off") {
      return "Reconsidering your humanity permit...";
    }
    if (status === "awaiting_double_check") {
      return "Checkmark provisionally stamped — awaiting confirmation below.";
    }
    if (status === "batching") {
      return "Sealing your verification into the public registry...";
    }
    return null;
  }, [
    expressRetryActive,
    expressIdx,
    expiredNotice,
    status,
    verbIdx,
    run?.notaryStatus,
    run?.tribunalOverridden,
    tribunal.length,
    hasFaxFailFast,
    hydrantCleared,
    tribunalAcknowledged,
    stampRevealed,
    tripleLoginSworn,
    cursorTeleported,
  ]);

  // Mini cursor path points for the light-mode Reviewer Dispute popover
  const miniPathString = useMemo(() => {
    const pts = run?.telemetry.pathPoints ?? [];
    if (pts.length < 2) return "";
    return pts
      .map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(" ");
  }, [run?.telemetry.pathPoints]);

  const showHydrantChallenge =
    !expiredNotice &&
    !hydrantCleared &&
    (status === "investigating" || status === "awaiting_ritual");

  const showReviewerPopover =
    !expiredNotice &&
    hydrantCleared &&
    !tribunalAcknowledged &&
    (status === "investigating" ||
      (status === "awaiting_ritual" && tribunal.length > 0));

  // Zero-race safety net: if the user beat waitForEvent registration in a tiny window,
  // nudge the backend once after 4.5s so the tribunal never stalls.
  useEffect(() => {
    if (
      !showReviewerPopover ||
      tribunal.length > 0 ||
      run?.notaryStatus !== "notarized" ||
      colorNudgeSentRef.current ||
      !lastColorReportRef.current
    ) {
      return;
    }
    const timer = window.setTimeout(() => {
      if (!colorNudgeSentRef.current && lastColorReportRef.current) {
        colorNudgeSentRef.current = true;
        onCompleteColorCheckRef.current(lastColorReportRef.current, true);
      }
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [showReviewerPopover, tribunal.length, run?.notaryStatus]);

  // Progressive turn-by-turn reveal so the two-AI debate ALWAYS plays out live in real time!
  // Using boolean flags prevents polling arrivals (tribunal.length 1->2->3->4) from resetting an active timer.
  const hasNextTurn = revealedTurns < tribunal.length;
  const readyForStamp =
    !hasNextTurn &&
    revealedTurns >= 4 &&
    Boolean(run?.tribunalOverridden) &&
    !stampRevealed;

  useEffect(() => {
    if (!showReviewerPopover) return;
    if (hasNextTurn) {
      const delayMs = revealedTurns === 0 ? 750 : 1450;
      const timer = window.setTimeout(() => {
        setRevealedTurns((prev) => prev + 1);
      }, delayMs);
      return () => window.clearTimeout(timer);
    }
    if (readyForStamp) {
      const stampTimer = window.setTimeout(() => {
        setStampRevealed(true);
      }, 900);
      return () => window.clearTimeout(stampTimer);
    }
  }, [showReviewerPopover, hasNextTurn, revealedTurns, readyForStamp]);

  // Keep the newest turn, then the stamp and its Continue button, on screen:
  // the card grows past short viewports and the punchline used to land below the fold.
  const tribunalTailRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!showReviewerPopover) return;
    if (revealedTurns === 0 && !stampRevealed) return;
    const node = tribunalTailRef.current;
    if (!node) return;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const frame = window.requestAnimationFrame(() => {
      node.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "nearest",
      });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [showReviewerPopover, revealedTurns, stampRevealed, status]);

  const visibleTribunal = tribunal.slice(0, revealedTurns);
  const isTribunalStillPlaying =
    showReviewerPopover &&
    (revealedTurns < Math.max(4, tribunal.length) ||
      (Boolean(run?.tribunalOverridden) && !stampRevealed));

  return (
    <div
      onPointerMove={handleContainerPointerMove}
      className="w-full max-w-[460px] mx-auto"
    >
      {/* THE SINGLE WHITE VERIFICATION CARD — YOU NEVER LEAVE THIS SCREEN */}
      <main className="rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] p-6 sm:p-7 text-[#0F172A] shadow-[0_2px_10px_rgba(15,23,42,0.06)]">
        <div className="mb-5 flex items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-[-0.02em] text-[#0F172A]">
              Human Verification Required
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
              Please complete one quick check to view this Build-a-Thon submission.
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleMute}
              aria-pressed={muted}
              aria-label={muted ? "Unmute sound effects" : "Mute sound effects"}
              title={muted ? "Sound muted" : "Sound on"}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
            >
              {muted ? (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <ShieldCheck
              className="h-6 w-6 text-[#2563EB]"
              aria-hidden="true"
            />
          </div>
        </div>

        {/* EXPIRED SESSION FAKEOUT NOTICE (Attempt 1 -> snaps back here!) */}
        {expiredNotice && !expressRetryActive && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded-lg border border-[#F59E0B] bg-[#FFFBEB] px-3.5 py-3 text-sm text-[#92400E]"
          >
            <Clock
              className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold text-[#78350F]">
                Verification expired while accessing this submission.
              </p>
              <p className="mt-0.5 text-xs text-[#92400E]">
                For your security, please verify you are human again to continue.
              </p>
            </div>
          </div>
        )}

        {/* THE FAMILIAR "I AM NOT A ROBOT" CHECKBOX */}
        <button
          ref={checkboxRef}
          type="button"
          role="checkbox"
          aria-checked={checkboxIsGreen}
          aria-busy={checkboxIsSpinning}
          aria-label="I am not a robot"
          disabled={
            !expiredNotice &&
            status !== "idle" &&
            status !== "debouncing"
          }
          onPointerDown={handleCheckboxPointerDown}
          onTouchStart={handleCheckboxTouchStart}
          onKeyDown={handleCheckboxKeyDown}
          onClick={handleCheckboxClick}
          className={`group flex w-full items-center justify-between gap-4 rounded-lg border px-4 py-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] ${
            checkboxIsRejected
              ? "cursor-not-allowed border-[#FECACA] bg-[#FEF2F2]"
              : checkboxIsGreen
                ? "border-[#86EFAC] bg-[#F0FDF4]"
                : checkboxIsSpinning
                  ? "cursor-pointer border-[#93C5FD] bg-[#EFF6FF]"
                  : "cursor-pointer border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#94A3B8] hover:bg-[#F1F5F9]"
          }`}
        >
          <span className="flex items-center gap-3.5">
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded border-2 transition-colors ${
                checkboxIsRejected
                  ? "border-[#DC2626] bg-[#FFFFFF] text-[#DC2626]"
                  : checkboxIsGreen
                    ? "border-[#16A34A] bg-[#16A34A] text-[#FFFFFF]"
                    : checkboxIsSpinning
                      ? "border-[#2563EB] bg-[#FFFFFF] text-[#2563EB]"
                      : "border-[#94A3B8] bg-[#FFFFFF] group-hover:border-[#475569]"
              }`}
              aria-hidden="true"
            >
              {checkboxIsSpinning ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : checkboxIsGreen ? (
                <Check className="h-4 w-4 stroke-[2.75]" />
              ) : checkboxIsRejected ? (
                <AlertOctagon className="h-4 w-4" />
              ) : null}
            </span>
            <span className="text-[15px] font-medium text-[#0F172A]">
              I am not a robot
            </span>
          </span>

          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#475569]">
            v2.4
          </span>
        </button>

        {/* INLINE WHIMSICAL THINKING STATUS BAR */}
        {liveStatusLine && (
          <div
            role="status"
            aria-live="polite"
            className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-3.5 py-2.5 text-xs text-[#1E3A8A]"
          >
            <span className="font-mono font-medium">{liveStatusLine}</span>
            {!expiredNotice && consolidatedClicks > 1 && status === "debouncing" && (
              <span className="rounded-full bg-[#DBEAFE] px-2.5 py-0.5 font-mono font-semibold tabular-nums text-[#1D4ED8]">
                {consolidatedClicks} impatient clicks consolidated
              </span>
            )}
          </div>
        )}

        {/* BOT REJECTION STAMP (Day 2 Direct Fail-Fast) */}
        {!expiredNotice && status === "rejected_bot" && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-4"
          >
            <div className="mb-3 flex justify-center">
              <div className="animate-stamp-slam rounded border-2 border-[#DC2626] bg-[#FFFFFF] px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-widest text-[#DC2626]">
                SUSPECTED TOASTER — 0 RETRIES
              </div>
            </div>
            <p className="text-sm leading-relaxed text-[#7F1D1D]">
              {run?.rejectionReason ??
                "Pointer telemetry exhibited unnatural geometric precision (0ms hesitation, 100% linearity)."}
            </p>
            <button
              type="button"
              onClick={onReset}
              className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[#DC2626] px-4 py-2 text-sm font-medium text-[#FFFFFF] hover:bg-[#B91C1C] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Try Clicking Clumsier
            </button>
          </div>
        )}

        {/* CHALLENGE 1: 3x3 PEDANTIC OFF-RED VISUAL CAPTCHA (+ CHICKEN SQUAWK AUDIO!) */}
        {showHydrantChallenge && (
          <ColorGridChallenge
            muted={muted}
            onSubmitReport={(report) => {
              lastColorReportRef.current = report;
              colorNudgeSentRef.current = false;
              onCompleteColorCheck(report, false);
            }}
            onComplete={() => setHydrantCleared(true)}
          />
        )}

        {/* CHALLENGE 2: COMPACT RECAPTCHA-STYLE LIVE TWO-AI REVIEWER DISPUTE */}
        {showReviewerPopover && (
          <section
            aria-label="Automated reviewer dispute"
            className="mt-4 overflow-hidden rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] shadow-[0_6px_20px_rgba(15,23,42,0.08)]"
          >
            <div className="bg-[#2563EB] px-4 py-3 text-[#FFFFFF]">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold">
                  Additional Verification Required
                </h2>
                <span className="rounded bg-[#1D4ED8] px-2 py-0.5 font-mono text-[11px]">
                  {run?.tribunalVariant === "existential-philosophy"
                    ? "Philosophy Review"
                    : "Compliance Review"}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[#DBEAFE]">
                Two automated reviewers are debating your cursor and pure-red test results.
              </p>
            </div>

            <div className="p-4 space-y-3">
              {/* Compact forensic mouse strip */}
              {run && (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <svg
                      viewBox="0 0 100 100"
                      className="h-11 w-16 shrink-0 rounded border border-[#CBD5E1] bg-[#FFFFFF]"
                      aria-hidden="true"
                    >
                      <rect
                        x="42"
                        y="42"
                        width="16"
                        height="16"
                        rx="2"
                        fill="#EFF6FF"
                        stroke="#2563EB"
                        strokeWidth="2"
                      />
                      {miniPathString ? (
                        <path
                          d={miniPathString}
                          fill="none"
                          stroke="#2563EB"
                          strokeWidth="3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      ) : (
                        <circle cx="50" cy="50" r="6" fill="#2563EB" />
                      )}
                    </svg>
                    <div className="min-w-0 text-xs">
                      <p
                        className={`font-mono font-semibold text-[#0F172A] tabular-nums ${
                          cursorTeleported ? "leading-snug" : "truncate"
                        }`}
                      >
                        {cursorTeleported
                          ? "No cursor path on file. Teleportation suspected."
                          : run.telemetry.pointerType === "mouse"
                          ? `Wobble ${Math.round(run.telemetry.wobbleScore)}/100 · +${run.telemetry.overshootPx.toFixed(1)}px`
                          : `${run.telemetry.pointerType.toUpperCase()} · ${Math.round(run.telemetry.holdMs)}ms hold`}
                      </p>
                      <p className="text-[11px] text-[#475569]">
                        {run.notaryStatus === "notarized"
                          ? `Notary recovered (Attempt ${Math.max(2, run.notaryAttempts)})`
                          : "Notary stamp out of ink — retrying..."}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-[#475569] tabular-nums">
                    #{run.caseNumber}
                  </span>
                </div>
              )}

              {/* Live 4-turn AI debate playing out turn by turn in real time */}
              <div className="space-y-2">
                {visibleTribunal.map((msg) => {
                  const isProsecutor = msg.speaker === "prosecutor";
                  return (
                    <div
                      key={msg.turnNumber}
                      className={`rounded-lg border px-3 py-2 text-xs leading-relaxed ${
                        isProsecutor
                          ? "border-[#FECACA] bg-[#FEF2F2] text-[#7F1D1D]"
                          : "border-[#BFDBFE] bg-[#EFF6FF] text-[#1E3A8A]"
                      }`}
                    >
                      <div className="mb-0.5 flex items-center justify-between gap-2 font-mono text-[11px] font-semibold">
                        <span className="inline-flex items-center gap-1">
                          {isProsecutor ? (
                            <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <Scale className="h-3 w-3" aria-hidden="true" />
                          )}
                          {msg.speakerLabel}
                        </span>
                        <span className="opacity-75">Turn {msg.turnNumber}/4</span>
                      </div>
                      <p className="text-[#0F172A]">{msg.content}</p>
                    </div>
                  );
                })}

                {isTribunalStillPlaying && (
                  <div className="flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 font-mono text-xs text-[#475569]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#2563EB]" />
                    <span>{INTAKE_VERBS[verbIdx]}</span>
                  </div>
                )}
              </div>

              {stampRevealed && run?.tribunalOverridden && (
                <div className="space-y-4 pt-2">
                  <div className="animate-stamp-slam rounded-lg border-2 border-[#DC2626] bg-[#FEF2F2] px-3 py-2 text-center font-mono text-xs font-bold uppercase tracking-wide text-[#B91C1C]">
                    VERDICT IGNORED (STAFFING SHORTAGE) — ADDITIONAL CHALLENGE REQUIRED
                  </div>
                  {status === "awaiting_ritual" && (
                    <button
                      type="button"
                      onClick={() => setTribunalAcknowledged(true)}
                      className="w-full rounded-lg bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#1D4ED8] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
                    >
                      Continue to Additional Verification
                    </button>
                  )}
                </div>
              )}
              <div
                ref={tribunalTailRef}
                aria-hidden="true"
                className="h-px scroll-mb-6"
              />
            </div>
          </section>
        )}

        {/* CHALLENGE 3A: PARODY TRIPLE-LOGIN WALL (INSIDE SAME WHITE CAPTCHA POPOVER) */}
        {!expiredNotice &&
          hydrantCleared &&
          status === "awaiting_ritual" &&
          (tribunalAcknowledged || tribunal.length === 0) &&
          !tripleLoginSworn && (
          <section
            aria-label="Third-party account check"
            className="mt-4 overflow-hidden rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] shadow-[0_6px_20px_rgba(15,23,42,0.08)]"
          >
            <div className="bg-[#2563EB] px-4 py-3 text-[#FFFFFF]">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold">
                  Reviewer Dispute Inconclusive — Confirm Accounts
                </h2>
                <span className="shrink-0 whitespace-nowrap rounded bg-[#1D4ED8] px-2 py-0.5 font-mono text-[11px]">
                  Step 1 of 2
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[#DBEAFE]">
                Swear the oath and all three providers will be consulted. No real passwords collected.
              </p>
            </div>

            <div className="p-4 space-y-3">
              <ul className="space-y-1.5" aria-label="Pretend identity providers">
                {TRIPLE_LOGIN_PROVIDERS.map(({ label, icon: Icon, result }, idx) => {
                  const isVerified = providersVerified > idx;
                  const isChecking =
                    tripleLoginChecked && providersVerified === idx;
                  return (
                    <li
                      key={label}
                      className={`flex items-start gap-2.5 rounded-lg border px-3 py-2 text-xs transition-colors ${
                        isVerified
                          ? "border-[#86EFAC] bg-[#F0FDF4]"
                          : "border-[#E2E8F0] bg-[#F8FAFC]"
                      }`}
                    >
                      <Icon
                        className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                          isVerified ? "text-[#16A34A]" : "text-[#475569]"
                        }`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <p
                          className={`font-medium ${
                            isVerified ? "text-[#166534]" : "text-[#0F172A]"
                          }`}
                        >
                          {label}
                        </p>
                        <p
                          className={`mt-0.5 leading-snug ${
                            isVerified ? "text-[#166534]" : "text-[#475569]"
                          }`}
                        >
                          {isVerified
                            ? result
                            : isChecking
                              ? "Checking your standing..."
                              : "Not yet verified"}
                        </p>
                      </div>
                      {isVerified ? (
                        <Check
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#16A34A]"
                          aria-hidden="true"
                        />
                      ) : isChecking ? (
                        <Loader2
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 animate-spin text-[#2563EB]"
                          aria-hidden="true"
                        />
                      ) : null}
                    </li>
                  );
                })}
              </ul>
              <p className="sr-only" role="status" aria-live="polite">
                {allProvidersVerified
                  ? "All three pretend accounts verified."
                  : tripleLoginChecked
                    ? "Verifying your pretend accounts."
                    : ""}
              </p>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-3 text-xs leading-relaxed text-[#0F172A] hover:bg-[#F1F5F9]">
                <input
                  type="checkbox"
                  checked={tripleLoginChecked}
                  onChange={(e) => setTripleLoginChecked(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#94A3B8] accent-[#2563EB]"
                />
                <span>
                  I solemnly swear I own all three accounts (and remember at least one password).
                </span>
              </label>

              <button
                type="button"
                disabled={!allProvidersVerified}
                onClick={() => setTripleLoginSworn(true)}
                className="w-full rounded-lg bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:bg-[#CBD5E1] disabled:text-[#64748B] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
              >
                {tripleLoginChecked && !allProvidersVerified
                  ? "Verifying Accounts..."
                  : "Continue Verification"}
              </button>
            </div>
          </section>
        )}

        {/* CHALLENGE 2B: BARTHOLOMEW, SENIOR RUBBER CHICKEN */}
        {showingBartholomew && (
          <section
            aria-label="Bartholomew ceremonial squeak challenge"
            className="mt-4 overflow-hidden rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] shadow-[0_6px_20px_rgba(15,23,42,0.08)]"
          >
            <div className="bg-[#2563EB] px-4 py-3 text-[#FFFFFF]">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold">
                  Final Acoustic Check: Squeak Bartholomew
                </h2>
                <span className="shrink-0 whitespace-nowrap rounded bg-[#1D4ED8] px-2 py-0.5 font-mono text-[11px]">
                  Step 2 of 2
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[#DBEAFE]">
                Supervised by Bartholomew, Senior Rubber Chicken (Employee of the Month, 1997–2026).
              </p>
            </div>

            <div className="p-4 space-y-3.5">
              <div className="flex items-center gap-3.5">
                <div className="shrink-0 overflow-hidden rounded-lg border-2 border-[#D4A54A] bg-[#F8FAFC] p-0.5">
                  <Image
                    src="/bartholomew.jpg"
                    alt="Bartholomew, Senior Rubber Chicken"
                    width={84}
                    height={84}
                    className="h-[84px] w-[84px] rounded object-cover"
                    priority
                  />
                </div>
                <div className="text-xs leading-relaxed text-[#475569]">
                  <p className="inline-flex items-center gap-1 font-semibold text-[#0F172A]">
                    <Award className="h-3.5 w-3.5 text-[#B45309]" aria-hidden="true" />
                    Bartholomew · Ritual Compliance Officer
                  </p>
                  <p className="mt-1">
                    Hold the button below (or hold <kbd className="rounded border border-[#CBD5E1] bg-[#F1F5F9] px-1 font-mono text-[11px] text-[#0F172A]">Space</kbd>) for <span className="font-mono font-semibold text-[#0F172A]">1.2s</span> to prove biological squeak capability.
                  </p>
                </div>
              </div>

              <div>
                <button
                  type="button"
                  disabled={isSubmittingRitual || squeakDone}
                  onPointerDown={(e) => {
                    const mode = e.pointerType === "touch" ? "touch" : "keyboard";
                    startHold(mode);
                  }}
                  onTouchStart={() => startHold("touch")}
                  onTouchEnd={() => {
                    if (!squeakCompletedRef.current) stopHold(true);
                  }}
                  onTouchCancel={() => {
                    if (!squeakCompletedRef.current) stopHold(true);
                  }}
                  onPointerUp={() => {
                    if (!squeakCompletedRef.current) stopHold(true);
                  }}
                  onPointerLeave={() => {
                    if (isHolding && !squeakCompletedRef.current) stopHold(true);
                  }}
                  onPointerCancel={() => {
                    if (!squeakCompletedRef.current) stopHold(true);
                  }}
                  onContextMenu={(e) => e.preventDefault()}
                  className={`flex w-full select-none touch-none items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] ${
                    squeakDone || isSubmittingRitual
                      ? "border-[#16A34A] bg-[#F0FDF4] text-[#166534]"
                      : isHolding
                        ? "border-[#B45309] bg-[#F59E0B] text-[#0F172A]"
                        : "border-[#2563EB] bg-[#2563EB] text-[#FFFFFF] hover:bg-[#1D4ED8]"
                  }`}
                >
                  {isSubmittingRitual ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Notarizing Squeak...</span>
                    </>
                  ) : squeakDone ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Bartholomew Appeased</span>
                    </>
                  ) : (
                    <>
                      <Hand className="h-4 w-4" aria-hidden="true" />
                      <span>Ceremonially Squeak Bartholomew</span>
                    </>
                  )}
                </button>

                <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#475569]">
                  <span>Mobile Exemption 4B: Thumbs Permitted</span>
                  <span className="font-mono font-semibold tabular-nums text-[#0F172A]">
                    {Math.round(holdProgress)}%
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label="Bartholomew squeak progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(holdProgress)}
                  className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0]"
                >
                  <div
                    className="h-full bg-[#2563EB] transition-[width] duration-75"
                    style={{ width: `${holdProgress}%` }}
                  />
                </div>
                {holdHint && (
                  <p className="mt-1 text-xs font-medium text-[#B45309]" role="status">
                    {holdHint}
                  </p>
                )}
              </div>

              <form onSubmit={handleSqueakPhraseSubmit} className="flex gap-2 pt-1 border-t border-[#E2E8F0]">
                <label htmlFor="captcha-squeak-input" className="sr-only">
                  Or type SQUEAK and press Enter
                </label>
                <div className="relative flex-1 min-w-0">
                  <Keyboard
                    className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#64748B]"
                    aria-hidden="true"
                  />
                  <input
                    id="captcha-squeak-input"
                    type="text"
                    value={phraseInput}
                    disabled={isSubmittingRitual || squeakDone}
                    onChange={(e) => {
                      setPhraseInput(e.target.value);
                      if (phraseError) setPhraseError(null);
                    }}
                    placeholder="Or type SQUEAK"
                    autoComplete="off"
                    className="w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] pl-8 pr-3 py-1.5 font-mono text-xs uppercase text-[#0F172A] placeholder-[#64748B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSubmittingRitual || squeakDone}
                  className="shrink-0 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-[#F1F5F9] disabled:opacity-50"
                >
                  Invoke
                </button>
              </form>
              {phraseError && (
                <p className="text-xs text-[#DC2626]" role="alert">
                  {phraseError}
                </p>
              )}
              <p className="text-[11px] text-[#64748B]">
                Contest Rule 4 Notice: Zero real poultry harmed during this verification.
              </p>
            </div>
          </section>
        )}

        {/* CHALLENGE 3: 5-SECOND EXISTENTIAL COOLING-OFF (INSIDE SAME WHITE CAPTCHA) */}
        {!expiredNotice && status === "cooling_off" && (
          <section
            aria-label="Mandatory cooling-off verification"
            className="mt-4 overflow-hidden rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] shadow-[0_6px_20px_rgba(15,23,42,0.08)]"
          >
            <div className="bg-[#2563EB] px-4 py-3 text-[#FFFFFF]">
              <h2 className="text-sm font-semibold">
                Mandatory Existential Cooling-Off Period
              </h2>
              <p className="mt-0.5 text-xs text-[#DBEAFE]">
                Please wait while we reconsider allowing you to check this box.
              </p>
            </div>

            <div className="p-4 text-center space-y-3">
              <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] py-4 px-3">
                <div className="font-mono text-3xl font-bold tabular-nums text-[#0F172A]">
                  {remainingSeconds.toFixed(1)}s
                </div>
                <p
                  role="status"
                  aria-live="polite"
                  className="mt-1.5 text-sm italic text-[#1E3A8A]"
                >
                  {getCoolingCopy(remainingSeconds)}
                </p>
              </div>

              <button
                type="button"
                disabled={isCancelling}
                onClick={onCancelRobot}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-sm font-semibold text-[#B91C1C] hover:bg-[#FEE2E2] disabled:opacity-60 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
              >
                <Bot className="h-4 w-4" aria-hidden="true" />
                <span>
                  {isCancelling
                    ? "Recording Robot Confession..."
                    : "Actually, I Might Be a Robot (Cancel)"}
                </span>
              </button>
            </div>
          </section>
        )}

        {/* SELF-CONFESSED ROBOT STATE */}
        {!expiredNotice && status === "cancelled_robot" && (
          <div
            role="status"
            className="mt-4 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-4 space-y-2.5"
          >
            <p className="text-sm font-semibold text-[#991B1B]">
              Thank you for your honesty, toaster.
            </p>
            <p className="text-xs leading-relaxed text-[#7F1D1D]">
              Your cooling-off check was cancelled immediately and your confession has been recorded in the bureau ledger.
            </p>
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F172A] px-3.5 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#1E293B]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reapply as a Human
            </button>
          </div>
        )}

        {/* CHALLENGE 4: POST-SUCCESS DOUBLE-CHECK RIGHT BELOW THE GREEN CHECKBOX */}
        {!expiredNotice && status === "awaiting_double_check" && (
          <section
            aria-label="Post-success double check"
            className="mt-4 overflow-hidden rounded-lg border border-[#86EFAC] bg-[#FFFFFF] shadow-[0_6px_20px_rgba(15,23,42,0.08)]"
          >
            <div className="bg-[#16A34A] px-4 py-3 text-[#FFFFFF] flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <h2 className="text-sm font-semibold">
                Verification Succeeded — One Quick Double-Check
              </h2>
            </div>

            <div className="p-4 space-y-3">
              <p className="text-sm font-medium text-[#0F172A]">
                Wait. Just to double-check: did you <span className="font-bold">MEAN</span> to succeed?
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={isConfirmingDoubleCheck}
                  onClick={onConfirmDoubleCheck}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#DC2626] px-4 py-2.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#B91C1C] disabled:opacity-60 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
                >
                  {isConfirmingDoubleCheck ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Confirming...</span>
                    </>
                  ) : (
                    <span>Yes, I Meant to Succeed</span>
                  )}
                </button>
                <button
                  type="button"
                  disabled={isConfirmingDoubleCheck}
                  onClick={() => setHoldOnToast(true)}
                  className="rounded-lg bg-[#15803D] px-3.5 py-2.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#166534] disabled:opacity-60 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
                >
                  Wait, Hold On
                </button>
              </div>
              {holdOnToast && (
                <p
                  role="status"
                  className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-xs text-[#92400E]"
                >
                  Too late, Bartholomew already stamped your form — please confirm.
                </p>
              )}
            </div>
          </section>
        )}

        {/* TIMEOUT / ERROR RECOVERY */}
        {!expiredNotice && (status === "timed_out" || status === "failed") && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-4 space-y-2.5"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-[#92400E]">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {status === "timed_out"
                  ? "Verification examiner stepped out for lunch."
                  : "Verification check interrupted."}
              </span>
            </div>
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F172A] px-3.5 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#1E293B]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Try Again
            </button>
          </div>
        )}

        {/* DEADPAN FINE PRINT */}
        <div className="mt-5 border-t border-[#E2E8F0] pt-3.5">
          <p className="text-xs leading-relaxed text-[#475569]">
            By checking this box, you confirm you are a biological person requesting access to this submission. Pointer interaction timing may be evaluated to prevent automated scraping.
          </p>
        </div>
      </main>
    </div>
  );
}
