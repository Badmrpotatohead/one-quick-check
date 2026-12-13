"use client";

import React, { useRef, useState } from "react";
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
import type { ColorCheckReport } from "@/lib/types";

export type ColorGridChallengeProps = {
  muted: boolean;
  onSubmitReport?: (report: ColorCheckReport) => void;
  onComplete: () => void;
};

type SwatchCell = {
  id: string;
  hex: string;
  accentHex: string;
  name: string;
  roast: string;
};

// Nine agonizingly, pedantically slightly-off-red swatches (0 pure #FF0000!)
const BASE_SWATCHES: ReadonlyArray<SwatchCell> = [
  {
    id: "vermilion",
    hex: "#E93A32",
    accentHex: "#D12E27",
    name: "Tomato-Vermilion",
    roast:
      "Wrong — that is Tomato-Vermilion (#E93A32), 14% too orange to qualify as pure red.",
  },
  {
    id: "raspberry",
    hex: "#DF2C4A",
    accentHex: "#C4223D",
    name: "Raspberry-Crimson",
    roast:
      "Wrong — that is Raspberry-Crimson (#DF2C4A), clearly leaning magenta.",
  },
  {
    id: "barn-rust",
    hex: "#C82A2A",
    accentHex: "#AF2222",
    name: "Barn-Rust",
    roast:
      "Wrong — that is Barn-Rust (#C82A2A), far too muddy to pass as pure red.",
  },
  {
    id: "coral",
    hex: "#F24333",
    accentHex: "#DA3526",
    name: "Aggressive Coral",
    roast:
      "Wrong — that is Aggressive Coral (#F24333). Did you even calibrate your monitor?",
  },
  {
    id: "scarlet",
    hex: "#E22D39",
    accentHex: "#C92430",
    name: "Bureaucratic Scarlet",
    roast:
      "So close, yet wrong — that is Bureaucratic Scarlet (#E22D39), 4 points off pure red.",
  },
  {
    id: "merlot",
    hex: "#B92434",
    accentHex: "#9F1D2B",
    name: "Oxblood-Merlot",
    roast:
      "Wrong — that is Oxblood-Merlot (#B92434). This is a CAPTCHA, not a wine tasting.",
  },
  {
    id: "watermelon",
    hex: "#EC3656",
    accentHex: "#D22947",
    name: "Electric Watermelon",
    roast:
      "Wrong — that is Electric Watermelon (#EC3656). Embarrassing.",
  },
  {
    id: "terracotta",
    hex: "#D63B27",
    accentHex: "#BC301E",
    name: "Spicy Terracotta",
    roast:
      "Wrong — that is Spicy Terracotta (#D63B27). Look closer.",
  },
  {
    id: "cranberry",
    hex: "#CC2644",
    accentHex: "#B21E39",
    name: "Cranberry-Glaze",
    roast:
      "Wrong — that is Cranberry-Glaze (#CC2644). Still 0 pure red squares selected.",
  },
];

const SQUAWK_TRANSCRIPTS = [
  'Audio Challenge: "BAWK-BAWK-BAAAAWK!" (That was just a chicken.)',
  'Audio Challenge Replay: "SQUEEEAK-BAWK!" (Bartholomew says stop guessing coral.)',
  'Audio Challenge Replay #3: "BAAAAWK!" (Seriously, that is the whole audio file.)',
] as const;

export function ColorGridChallenge({
  muted,
  onSubmitReport,
  onComplete,
}: ColorGridChallengeProps) {
  const [swatches, setSwatches] = useState<ReadonlyArray<SwatchCell>>(
    () => BASE_SWATCHES,
  );
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [verifyClicks, setVerifyClicks] = useState(0);
  const [emptyGaslightDone, setEmptyGaslightDone] = useState(false);
  const [audioCount, setAudioCount] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [audioCaption, setAudioCaption] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [solved, setSolved] = useState(false);

  const wrongPicksRef = useRef<string[]>([]);
  const wrongAttemptsRef = useRef<number>(0);

  const toggleCell = (id: string) => {
    if (solved) return;
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
    if (feedback) setFeedback(null);
  };

  const finishSuccess = (
    resolution: ColorCheckReport["resolution"],
    totalClicksOverride?: number,
  ) => {
    if (solved) return;
    setSolved(true);
    setSelected(new Set());
    setFeedback(null);
    setAudioCaption(null);
    playVerificationChime(muted);

    const report: ColorCheckReport = {
      wrongPicks: [...wrongPicksRef.current],
      wrongAttempts: wrongAttemptsRef.current,
      totalVerifyClicks: totalClicksOverride ?? verifyClicks,
      squawkCount: audioCount,
      resolution,
    };
    onSubmitReport?.(report);

    window.setTimeout(() => {
      onComplete();
    }, 950);
  };

  const handleVerify = () => {
    if (solved) return;
    const nextClicks = verifyClicks + 1;
    setVerifyClicks(nextClicks);

    // 0 squares selected: gaslight once on click 1, accept on try 2+!
    if (selected.size === 0) {
      if (!emptyGaslightDone && nextClicks === 1) {
        setEmptyGaslightDone(true);
        playStampThud(muted);
        setFeedback(
          "Please select all pure red squares. Are you sure your monitor is calibrated?",
        );
        return;
      }
      finishSuccess("verified-empty", nextClicks);
      return;
    }

    // Every single square they picked is pedantically slightly off-red!
    playStampThud(muted);
    const pickedList = swatches.filter((s) => selected.has(s.id));
    wrongAttemptsRef.current += 1;
    for (const item of pickedList) {
      const label = `${item.name} (${item.hex})`;
      if (!wrongPicksRef.current.includes(label)) {
        wrongPicksRef.current.push(label);
      }
    }
    const primary = pickedList[0];

    if (pickedList.length > 1) {
      const names = pickedList
        .slice(0, 2)
        .map((s) => `${s.name} (${s.hex})`)
        .join(" and ");
      setFeedback(
        `Wrong — you picked ${names}. Not a single pure red (#FF0000) square in sight.`,
      );
    } else if (primary) {
      setFeedback(primary.roast);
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

  const handleReloadShuffle = () => {
    if (solved) return;
    setSelected(new Set());
    setSwatches((prev) => {
      const copy = [...prev];
      const first = copy.shift();
      if (first) copy.push(first);
      return copy.reverse();
    });
    setFeedback(
      "Loaded 9 completely new squares. (They are still all slightly off-red.)",
    );
  };

  const showEscapeButton = !solved && verifyClicks >= 2;

  return (
    <section
      aria-label="Visual pure red verification"
      className="mt-4 overflow-hidden rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] shadow-[0_6px_20px_rgba(15,23,42,0.08)]"
    >
      {/* Classic reCAPTCHA blue header — zero mention of skipping! */}
      <div className="bg-[#2563EB] px-4 py-3 text-[#FFFFFF]">
        <p className="text-xs text-[#DBEAFE]">Select all squares that are</p>
        <h2 className="text-lg font-bold leading-tight tracking-[-0.01em]">
          pure red
        </h2>
        <p className="mt-0.5 text-xs text-[#DBEAFE]">
          Click verify once you have selected every true red square.
        </p>
      </div>

      {/* 3x3 Pedantically Slightly-Off-Red Swatch Grid */}
      <div className="p-2.5 bg-[#FFFFFF]">
        <div
          role="group"
          aria-label="3 by 3 color swatch grid"
          className="grid grid-cols-3 gap-1.5 bg-[#FFFFFF]"
        >
          {swatches.map((swatch, idx) => {
            const isChecked = selected.has(swatch.id);
            const row = Math.floor(idx / 3) + 1;
            const col = (idx % 3) + 1;
            return (
              <button
                key={swatch.id}
                type="button"
                role="checkbox"
                aria-checked={isChecked}
                aria-label={`Color swatch row ${row} column ${col}`}
                disabled={solved}
                onClick={() => toggleCell(swatch.id)}
                className="relative aspect-square w-full overflow-hidden rounded-sm bg-[#F1F5F9] focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#2563EB]"
              >
                <span
                  aria-hidden="true"
                  className={`block h-full w-full transition-transform duration-150 ${
                    isChecked ? "scale-[0.87] rounded-sm" : "scale-100 hover:brightness-105"
                  }`}
                  style={{
                    backgroundColor: swatch.hex,
                    boxShadow: `inset 0 -10px 22px ${swatch.accentHex}`,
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

        {/* Pedantic color-snob rejection */}
        {feedback && !solved && (
          <div
            role="alert"
            className="mt-2.5 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs leading-relaxed text-[#991B1B]"
          >
            {feedback}
          </div>
        )}

        {/* Revealed after 2 Verify attempts so the joke hits first */}
        {showEscapeButton && (
          <button
            type="button"
            onClick={() => finishSuccess("called-out-rigged-grid")}
            className="mt-2.5 w-full rounded-md border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#F1F5F9] transition-colors focus-visible:outline-2 focus-visible:outline-[#2563EB]"
          >
            Wait... None of These Are Pure Red
          </button>
        )}

        {showHint && !solved && !feedback && !audioCaption && (
          <p
            role="status"
            className="mt-2.5 rounded-md border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-2 text-xs text-[#1E3A8A]"
          >
            Hint: Pure red is strictly #FF0000. Coral, crimson, merlot, and scarlet will not be tolerated.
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
            <span>Fine. Every single square was legally off-red.</span>
          </div>
        )}
      </div>

      {/* Classic reCAPTCHA bottom toolbar: Reload · Audio (Chicken Squawk!) · Help · Verify */}
      <div className="flex items-center justify-between gap-2 border-t border-[#E2E8F0] px-3 py-2.5 bg-[#FFFFFF]">
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={solved}
            onClick={handleReloadShuffle}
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
          onClick={handleVerify}
          className="rounded-md bg-[#2563EB] px-5 py-2 text-xs font-semibold uppercase tracking-wider text-[#FFFFFF] hover:bg-[#1D4ED8] disabled:bg-[#16A34A] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
        >
          {solved ? "Verified" : "Verify"}
        </button>
      </div>
    </section>
  );
}
