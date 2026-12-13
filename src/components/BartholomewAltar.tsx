"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Award, Hand, Keyboard, Loader2, Volume2 } from "lucide-react";
import { playRubberChickenSqueak } from "@/lib/sound";

export type BartholomewAltarProps = {
  submitting: boolean;
  muted: boolean;
  onComplete: (method: "keyboard" | "touch") => void;
};

const HOLD_DURATION_MS = 1200;

export function BartholomewAltar({
  submitting,
  muted,
  onComplete,
}: BartholomewAltarProps) {
  const [holdProgress, setHoldProgress] = useState(0);
  const [isHolding, setIsHolding] = useState(false);
  const [holdHint, setHoldHint] = useState<string | null>(null);
  const [phraseInput, setPhraseInput] = useState("");
  const [phraseError, setPhraseError] = useState<string | null>(null);
  const [squeakDone, setSqueakDone] = useState(false);

  const rafRef = useRef<number | null>(null);
  const holdStartRef = useRef<number | null>(null);
  const holdMethodRef = useRef<"keyboard" | "touch">("touch");
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  const mutedRef = useRef(muted);
  const submittingRef = useRef(submitting);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    submittingRef.current = submitting;
  }, [submitting]);

  const stopHold = useCallback((resetHint: boolean) => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    holdStartRef.current = null;
    setIsHolding(false);
    if (!completedRef.current) {
      setHoldProgress(0);
      if (resetHint) {
        setHoldHint("Hold steady for 1.2s to complete the sacred squeak.");
      }
    }
  }, []);

  const triggerSuccess = useCallback((method: "keyboard" | "touch") => {
    if (completedRef.current || submittingRef.current) {
      return;
    }
    completedRef.current = true;
    setHoldProgress(100);
    setIsHolding(false);
    setSqueakDone(true);
    setHoldHint(null);
    setPhraseError(null);
    playRubberChickenSqueak(mutedRef.current);
    onCompleteRef.current(method);
  }, []);

  const startHold = useCallback(
    (method: "keyboard" | "touch") => {
      if (
        completedRef.current ||
        submittingRef.current ||
        holdStartRef.current !== null
      ) {
        return;
      }
      holdMethodRef.current = method;
      holdStartRef.current = performance.now();
      setIsHolding(true);
      setHoldHint(null);

      const tick = (now: number) => {
        if (holdStartRef.current === null || completedRef.current) {
          return;
        }
        const elapsed = now - holdStartRef.current;
        const pct = Math.min(100, (elapsed / HOLD_DURATION_MS) * 100);
        setHoldProgress(pct);

        if (elapsed >= HOLD_DURATION_MS) {
          rafRef.current = null;
          triggerSuccess(holdMethodRef.current);
          return;
        }
        rafRef.current = window.requestAnimationFrame(tick);
      };

      rafRef.current = window.requestAnimationFrame(tick);
    },
    [triggerSuccess],
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.repeat) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea") {
        return;
      }
      e.preventDefault();
      startHold("keyboard");
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code !== "Space") {
        return;
      }
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea") {
        return;
      }
      if (holdStartRef.current !== null && !completedRef.current) {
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
      }
    };
  }, [startHold, stopHold]);

  const handlePhraseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (completedRef.current || submitting) {
      return;
    }
    if (phraseInput.trim().toUpperCase() === "SQUEAK") {
      triggerSuccess("keyboard");
    } else {
      setPhraseError('Type exact ritual invocation "SQUEAK" to proceed.');
    }
  };

  return (
    <section
      aria-labelledby="bartholomew-heading"
      className="rounded-xl border border-[#263348] bg-[#111827] p-5"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2
          id="bartholomew-heading"
          className="font-serif text-xl font-normal tracking-[-0.01em] text-[#F1F5F9]"
        >
          Ceremonial Ritual Compliance
        </h2>
        <span className="rounded-full border border-[#263348] bg-[#1E293B] px-2.5 py-0.5 font-mono text-xs text-[#D4A54A]">
          Ritual 2 of 2
        </span>
      </div>

      <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
        <figure className="flex shrink-0 flex-col items-center text-center">
          <div className="overflow-hidden rounded-xl border-2 border-[#D4A54A] bg-[#0B1120] p-1">
            <Image
              src="/bartholomew.jpg"
              alt="Bartholomew, Senior Rubber Chicken and Ritual Compliance Officer"
              width={136}
              height={136}
              className="h-[136px] w-[136px] rounded-lg object-cover"
              priority
            />
          </div>
          <figcaption className="mt-2 max-w-[170px] text-xs leading-snug text-[#D4A54A]">
            <span className="inline-flex items-center gap-1 font-semibold">
              <Award className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Bartholomew
            </span>
            <span className="block text-[#B6C3D6]">
              Senior Rubber Chicken · Ritual Compliance Officer
            </span>
            <span className="block font-mono text-[11px] text-[#94A3B8]">
              Employee of the Month, 1997–2026
            </span>
          </figcaption>
        </figure>

        <div className="w-full flex-1 space-y-4">
          <p className="text-sm leading-relaxed text-[#B6C3D6]">
            To unlock your existence permit, ceremonially squeak Bartholomew
            for <span className="font-mono text-[#F1F5F9]">1.2s</span> using any
            approved compliance input below.
          </p>

          <div>
            <button
              type="button"
              disabled={submitting || squeakDone}
              onPointerDown={(e) => {
                const mode = e.pointerType === "touch" ? "touch" : "keyboard";
                startHold(mode);
              }}
              onTouchStart={() => {
                startHold("touch");
              }}
              onTouchEnd={() => {
                if (!completedRef.current) {
                  stopHold(true);
                }
              }}
              onTouchCancel={() => {
                if (!completedRef.current) {
                  stopHold(true);
                }
              }}
              onPointerUp={() => {
                if (!completedRef.current) {
                  stopHold(true);
                }
              }}
              onPointerLeave={() => {
                if (isHolding && !completedRef.current) {
                  stopHold(true);
                }
              }}
              onPointerCancel={() => {
                if (!completedRef.current) {
                  stopHold(true);
                }
              }}
              onContextMenu={(e) => e.preventDefault()}
              className={`flex w-full select-none touch-none items-center justify-center gap-2 rounded-lg border px-4 py-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8] ${
                squeakDone || submitting
                  ? "border-[#34D399] bg-[#064E3B] text-[#A7F3D0]"
                  : isHolding
                    ? "border-[#D4A54A] bg-[#D4A54A] text-[#0B1120]"
                    : "border-[#D4A54A] bg-[#1E293B] text-[#F1F5F9] hover:bg-[#263348]"
              }`}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Recording Ritual Compliance...</span>
                </>
              ) : squeakDone ? (
                <>
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  <span>Bartholomew Appeased</span>
                </>
              ) : (
                <>
                  <Hand className="h-4 w-4 text-[#D4A54A]" aria-hidden="true" />
                  <span>Ceremonially Squeak Bartholomew</span>
                </>
              )}
            </button>

            <div className="mt-2 flex items-center justify-between text-xs text-[#B6C3D6]">
              <span>Mobile Exemption 4B: Thumbs Permitted</span>
              <span className="font-mono tabular-nums text-[#D4A54A]">
                {Math.round(holdProgress)}%
              </span>
            </div>

            <div
              role="progressbar"
              aria-label="Ceremonial squeak hold progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(holdProgress)}
              className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#0B1120]"
            >
              <div
                className="h-full bg-[#D4A54A] transition-[width] duration-75"
                style={{ width: `${holdProgress}%` }}
              />
            </div>

            {holdHint && (
              <p className="mt-1.5 text-xs text-[#F59E0B]" role="status">
                {holdHint}
              </p>
            )}
          </div>

          <div className="space-y-2 border-t border-[#263348] pt-3">
            <p className="flex items-center gap-1.5 text-xs text-[#B6C3D6]">
              <Keyboard className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
              <span>
                Desktop shortcut: Hold{" "}
                <kbd className="rounded border border-[#263348] bg-[#1E293B] px-1.5 py-0.5 font-mono text-[11px] text-[#F1F5F9]">
                  Space
                </kbd>{" "}
                for 1.2s, or type{" "}
                <span className="font-mono text-[#F1F5F9]">SQUEAK</span> below:
              </span>
            </p>

            <form onSubmit={handlePhraseSubmit} className="flex gap-2">
              <label htmlFor="squeak-phrase-input" className="sr-only">
                Type SQUEAK to appease Bartholomew
              </label>
              <input
                id="squeak-phrase-input"
                type="text"
                value={phraseInput}
                disabled={submitting || squeakDone}
                onChange={(e) => {
                  setPhraseInput(e.target.value);
                  if (phraseError) {
                    setPhraseError(null);
                  }
                }}
                placeholder="Type SQUEAK"
                autoComplete="off"
                className="min-w-0 flex-1 rounded-lg border border-[#263348] bg-[#0B1120] px-3 py-2 font-mono text-sm uppercase text-[#F1F5F9] placeholder-[#94A3B8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]"
              />
              <button
                type="submit"
                disabled={submitting || squeakDone}
                className="shrink-0 rounded-lg border border-[#263348] bg-[#1E293B] px-3.5 py-2 text-xs font-semibold text-[#F1F5F9] transition-colors hover:bg-[#263348] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]"
              >
                Invoke
              </button>
            </form>

            {phraseError && (
              <p className="text-xs text-[#FCA5A5]" role="alert">
                {phraseError}
              </p>
            )}
          </div>
        </div>
      </div>

      <p className="mt-4 border-t border-[#263348] pt-3 text-xs text-[#94A3B8]">
        Contest Rule 4 Notice: Zero real poultry harmed during this humanity
        verification.
      </p>
    </section>
  );
}
