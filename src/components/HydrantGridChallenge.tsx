"use client";

import React, { useState } from "react";
import {
  Check,
  CheckCircle2,
  Headphones,
  HelpCircle,
  RefreshCw,
} from "lucide-react";
import {
  playChickenSquawk,
  playStampThud,
  playVerificationChime,
} from "@/lib/sound";

export type HydrantGridChallengeProps = {
  muted: boolean;
  onComplete: () => void;
};

// Coordinates and exact decoy roasts matching public/hydrant-grid.jpg (0 fire hydrants!)
const GRID_CELLS: ReadonlyArray<{
  index: number;
  row: number;
  col: number;
  bgPos: string;
  decoyRoast: string;
}> = [
  {
    index: 0,
    row: 1,
    col: 1,
    bgPos: "0% 0%",
    decoyRoast:
      "That is a brick apartment building and a tree, not a fire hydrant.",
  },
  {
    index: 1,
    row: 1,
    col: 2,
    bgPos: "50% 0%",
    decoyRoast:
      "That is blue sky, brick windows, and a street sign pole. Zero fire hydrants.",
  },
  {
    index: 2,
    row: 1,
    col: 3,
    bgPos: "100% 0%",
    decoyRoast:
      "That is a green street sign and a grey lamppost. Still no fire hydrants.",
  },
  {
    index: 3,
    row: 2,
    col: 1,
    bgPos: "0% 50%",
    decoyRoast:
      "Nice try — that is a bright red newspaper box, not a fire hydrant.",
  },
  {
    index: 4,
    row: 2,
    col: 2,
    bgPos: "50% 50%",
    decoyRoast:
      "That is a blue hatchback and an orange plastic traffic cone wearing red to fool robots.",
  },
  {
    index: 5,
    row: 2,
    col: 3,
    bgPos: "100% 50%",
    decoyRoast:
      "Fooled you — that dome-topped red cylinder is a trash can next to a bicycle, not a fire hydrant.",
  },
  {
    index: 6,
    row: 3,
    col: 1,
    bgPos: "0% 100%",
    decoyRoast:
      "That is concrete sidewalk and crosswalk stripes. Definitely not a fire hydrant.",
  },
  {
    index: 7,
    row: 3,
    col: 2,
    bgPos: "50% 100%",
    decoyRoast:
      "That is a sidewalk curb ramp. Still 0 fire hydrants selected.",
  },
  {
    index: 8,
    row: 3,
    col: 3,
    bgPos: "100% 100%",
    decoyRoast:
      "That is plain concrete and granite curb. Look closer — or reconsider what is in this photo.",
  },
];

const SQUAWK_TRANSCRIPTS = [
  'Audio Challenge: "BAWK-BAWK-BAAAAWK!" (That was just a chicken. There are still no fire hydrants.)',
  'Audio Challenge Replay: "SQUEEEAK-BAWK!" (Bartholomew says stop clicking the red trash can.)',
  'Audio Challenge Replay #3: "BAAAAWK!" (Seriously, click Skip with nothing selected.)',
] as const;

export function HydrantGridChallenge({
  muted,
  onComplete,
}: HydrantGridChallengeProps) {
  const [selected, setSelected] = useState<Set<number>>(() => new Set());
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [audioCount, setAudioCount] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [audioCaption, setAudioCaption] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [solved, setSolved] = useState(false);

  const toggleCell = (idx: number) => {
    if (solved) return;
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) {
        next.delete(idx);
      } else {
        next.add(idx);
      }
      return next;
    });
    if (feedback) setFeedback(null);
  };

  const finishSuccess = () => {
    if (solved) return;
    setSolved(true);
    setSelected(new Set());
    setFeedback(null);
    setAudioCaption(null);
    playVerificationChime(muted);
    window.setTimeout(() => {
      onComplete();
    }, 950);
  };

  const handlePrimaryAction = () => {
    if (solved) return;

    if (selected.size === 0) {
      finishSuccess();
      return;
    }

    const nextAttempts = wrongAttempts + 1;
    setWrongAttempts(nextAttempts);
    playStampThud(muted);

    // Prefer calling out one of the 3 funny red decoy squares if they clicked one!
    const picked = Array.from(selected);
    const preferredIdx =
      picked.find((i) => i === 5 || i === 3 || i === 4) ?? picked[0];
    const pickedCell = GRID_CELLS[preferredIdx];

    if (nextAttempts >= 2) {
      setFeedback(
        "Okay, stop clicking the red decoys — there are literally zero fire hydrants anywhere in this photo. Deselect everything and click Skip.",
      );
    } else {
      setFeedback(
        pickedCell?.decoyRoast ??
          "Please try again — none of those squares contain a fire hydrant.",
      );
    }
  };

  const handleAudioSquawk = () => {
    if (solved) return;
    playChickenSquawk(muted);
    const idx = Math.min(audioCount, SQUAWK_TRANSCRIPTS.length - 1);
    setAudioCount((c) => c + 1);
    setAudioCaption(
      muted
        ? `${SQUAWK_TRANSCRIPTS[idx]} (Unmute audio at top-right to hear it.)`
        : SQUAWK_TRANSCRIPTS[idx],
    );
  };

  const handleReloadFake = () => {
    if (solved) return;
    setSelected(new Set());
    setFeedback("Loaded a brand-new photo. (It is the exact same photo.)");
  };

  return (
    <section
      aria-label="Visual fire hydrant verification"
      className="mt-4 overflow-hidden rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] shadow-[0_6px_20px_rgba(15,23,42,0.08)]"
    >
      {/* Classic reCAPTCHA blue header */}
      <div className="bg-[#2563EB] px-4 py-3 text-[#FFFFFF]">
        <p className="text-xs text-[#DBEAFE]">Select all squares with</p>
        <h2 className="text-lg font-bold leading-tight tracking-[-0.01em]">
          fire hydrants
        </h2>
        <p className="mt-0.5 text-xs text-[#DBEAFE]">
          If there are none, click skip.
        </p>
      </div>

      {/* 3x3 Sliced Street Scene Grid */}
      <div className="p-2.5 bg-[#FFFFFF]">
        <div
          role="group"
          aria-label="3 by 3 street photo grid"
          className="grid grid-cols-3 gap-1 bg-[#FFFFFF]"
        >
          {GRID_CELLS.map((cell) => {
            const isChecked = selected.has(cell.index);
            return (
              <button
                key={cell.index}
                type="button"
                role="checkbox"
                aria-checked={isChecked}
                aria-label={`Photo square row ${cell.row} column ${cell.col}`}
                disabled={solved}
                onClick={() => toggleCell(cell.index)}
                className="relative aspect-square w-full overflow-hidden bg-[#E2E8F0] focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#2563EB]"
              >
                <span
                  aria-hidden="true"
                  className={`block h-full w-full transition-transform duration-150 ${
                    isChecked ? "scale-[0.88]" : "scale-100 hover:brightness-105"
                  }`}
                  style={{
                    backgroundImage: 'url("/hydrant-grid.jpg")',
                    backgroundSize: "300% 300%",
                    backgroundPosition: cell.bgPos,
                    backgroundRepeat: "no-repeat",
                  }}
                />
                {isChecked && (
                  <span
                    aria-hidden="true"
                    className="absolute left-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#2563EB] text-[#FFFFFF] shadow-sm"
                  >
                    <Check className="h-3.5 w-3.5 stroke-[3]" />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Audio chicken squawk transcript */}
        {audioCaption && !solved && (
          <div
            role="status"
            aria-live="polite"
            className="mt-2.5 rounded-md border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-xs font-medium text-[#92400E]"
          >
            {audioCaption}
          </div>
        )}

        {/* Wrong-tile decoy roast */}
        {feedback && !solved && (
          <div
            role="alert"
            className="mt-2.5 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs leading-relaxed text-[#991B1B]"
          >
            {feedback}
            {wrongAttempts >= 2 && selected.size > 0 && (
              <button
                type="button"
                onClick={finishSuccess}
                className="mt-1.5 block font-semibold underline text-[#B91C1C] hover:text-[#7F1D1D]"
              >
                Clear selection &amp; confirm there are no fire hydrants
              </button>
            )}
          </div>
        )}

        {showHint && !solved && !feedback && !audioCaption && (
          <p
            role="status"
            className="mt-2.5 rounded-md border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-2 text-xs text-[#1E3A8A]"
          >
            Hint: Red objects (trash cans, newspaper boxes, cones) are not fire hydrants. Look carefully before clicking Verify.
          </p>
        )}

        {solved && (
          <div
            role="status"
            className="mt-2.5 flex items-center gap-2 rounded-md border border-[#86EFAC] bg-[#F0FDF4] px-3 py-2 text-xs font-semibold text-[#166534]"
          >
            <CheckCircle2
              className="h-4 w-4 shrink-0 text-[#16A34A]"
              aria-hidden="true"
            />
            <span>Correct. There were never any fire hydrants.</span>
          </div>
        )}
      </div>

      {/* Classic reCAPTCHA bottom toolbar: Reload · Audio (Chicken Squawk!) · Help · Skip/Verify */}
      <div className="flex items-center justify-between gap-2 border-t border-[#E2E8F0] px-3 py-2.5 bg-[#FFFFFF]">
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={solved}
            onClick={handleReloadFake}
            aria-label="Get a new challenge"
            title="Get a new challenge"
            className="flex h-8 w-8 items-center justify-center rounded-md text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-[#2563EB]"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            disabled={solved}
            onClick={handleAudioSquawk}
            aria-label="Get an audio challenge"
            title="Get an audio challenge"
            className="flex h-8 w-8 items-center justify-center rounded-md text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-[#2563EB]"
          >
            <Headphones className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            disabled={solved}
            onClick={() => setShowHint((prev) => !prev)}
            aria-label="Help"
            title="Help"
            className="flex h-8 w-8 items-center justify-center rounded-md text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-[#2563EB]"
          >
            <HelpCircle className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          disabled={solved}
          onClick={handlePrimaryAction}
          className="rounded-md bg-[#2563EB] px-5 py-2 text-xs font-semibold uppercase tracking-wider text-[#FFFFFF] hover:bg-[#1D4ED8] disabled:bg-[#16A34A] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
        >
          {solved ? "Verified" : selected.size === 0 ? "Skip" : "Verify"}
        </button>
      </div>
    </section>
  );
}
