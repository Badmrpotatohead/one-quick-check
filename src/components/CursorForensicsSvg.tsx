"use client";

import React, { useMemo } from "react";
import { Crosshair, DollarSign, MousePointer, ShieldAlert } from "lucide-react";
import type { ClickTelemetry } from "@/lib/types";

export type CursorForensicsSvgProps = {
  telemetry: ClickTelemetry;
  taxpayerCostUsd?: string;
};

function clampCoord(val: number): number {
  if (!Number.isFinite(val)) {
    return 50;
  }
  return Math.min(96, Math.max(4, val));
}

export function CursorForensicsSvg({
  telemetry,
  taxpayerCostUsd = "14,892.37",
}: CursorForensicsSvgProps) {
  const normalized = useMemo(() => {
    const rawPts = telemetry.pathPoints;
    const target = {
      x:
        telemetry.checkboxCenter.x >= 0 && telemetry.checkboxCenter.x <= 100
          ? clampCoord(telemetry.checkboxCenter.x)
          : 50,
      y:
        telemetry.checkboxCenter.y >= 0 && telemetry.checkboxCenter.y <= 100
          ? clampCoord(telemetry.checkboxCenter.y)
          : 50,
    };

    const clickPt = {
      x:
        telemetry.clickPoint.x >= 0 && telemetry.clickPoint.x <= 100
          ? clampCoord(telemetry.clickPoint.x)
          : target.x,
      y:
        telemetry.clickPoint.y >= 0 && telemetry.clickPoint.y <= 100
          ? clampCoord(telemetry.clickPoint.y)
          : target.y,
    };

    const pts =
      rawPts.length > 0
        ? rawPts.map((pt) => ({
            x: pt.x >= 0 && pt.x <= 100 ? clampCoord(pt.x) : target.x,
            y: pt.y >= 0 && pt.y <= 100 ? clampCoord(pt.y) : target.y,
            t: pt.t,
          }))
        : [
            { x: Math.max(8, target.x - 18), y: target.y, t: 0 },
            { x: clickPt.x, y: clickPt.y, t: telemetry.dwellMs },
          ];

    const polylinePoints = pts.map((p) => `${p.x},${p.y}`).join(" ");
    const startPt = pts[0];
    const hasOvershootVector =
      Math.hypot(clickPt.x - target.x, clickPt.y - target.y) > 0.8;

    return {
      pts,
      polylinePoints,
      startPt,
      target,
      clickPt,
      hasOvershootVector,
    };
  }, [telemetry]);

  const callouts = useMemo(() => {
    if (telemetry.simulatedBot) {
      return [
        `Linearity anomaly: ${(telemetry.linearity * 100).toFixed(1)}% straight`,
        "Organic wrist wobble: 0/100 (Suspected Toaster)",
      ];
    }
    if (telemetry.pointerType === "touch") {
      return [
        "Mobile Exemption 4B (Thumb Input)",
        `Touch contact hold: ${telemetry.holdMs}ms`,
      ];
    }
    if (telemetry.pointerType === "keyboard") {
      return [
        "Keyboard Precision Exemption",
        `Keystroke dwell latency: ${telemetry.dwellMs}ms`,
      ];
    }
    return [
      `Panic overshoot: +${telemetry.overshootPx.toFixed(1)}px`,
      `Organic wrist wobble: ${Math.round(telemetry.wobbleScore)}/100`,
    ];
  }, [telemetry]);

  return (
    <section
      aria-labelledby="forensics-heading"
      className="rounded-xl border border-[#263348] bg-[#111827] p-5"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2
          id="forensics-heading"
          className="font-serif text-xl font-normal tracking-[-0.01em] text-[#F1F5F9]"
        >
          Forensic Cursor Path Reconstruction
        </h2>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#263348] bg-[#1E293B] px-2.5 py-0.5 font-mono text-xs text-[#38BDF8]">
          <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
          {telemetry.pointerType.toUpperCase()}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
        <div className="sm:col-span-6">
          <div className="relative overflow-hidden rounded-lg border border-[#263348] bg-[#0B1120] p-2">
            <svg
              viewBox="0 0 100 100"
              role="img"
              aria-label={`Animated forensic reconstruction of ${telemetry.pointerType} approach trajectory with ${telemetry.pathPoints.length} sampled coordinates`}
              className="aspect-square w-full"
            >
              <defs>
                <pattern
                  id="forensic-grid-10"
                  width="10"
                  height="10"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M 10 0 L 0 0 0 10"
                    fill="none"
                    stroke="#1E293B"
                    strokeWidth="0.45"
                  />
                </pattern>
              </defs>

              <rect width="100" height="100" fill="url(#forensic-grid-10)" />

              {/* Precision axes centered on checkbox */}
              <line
                x1={normalized.target.x}
                y1="0"
                x2={normalized.target.x}
                y2="100"
                stroke="#263348"
                strokeWidth="0.6"
                strokeDasharray="2 2"
              />
              <line
                x1="0"
                y1={normalized.target.y}
                x2="100"
                y2={normalized.target.y}
                stroke="#263348"
                strokeWidth="0.6"
                strokeDasharray="2 2"
              />

              {/* Checkbox target bounding reticle */}
              <rect
                x={normalized.target.x - 6}
                y={normalized.target.y - 6}
                width="12"
                height="12"
                rx="1.5"
                fill="rgba(52, 211, 153, 0.1)"
                stroke="#34D399"
                strokeWidth="0.8"
              />
              <circle
                cx={normalized.target.x}
                cy={normalized.target.y}
                r="1.4"
                fill="#34D399"
              />

              {/* Overshoot vector */}
              {normalized.hasOvershootVector && (
                <line
                  x1={normalized.target.x}
                  y1={normalized.target.y}
                  x2={normalized.clickPt.x}
                  y2={normalized.clickPt.y}
                  stroke="#F59E0B"
                  strokeWidth="0.9"
                  strokeDasharray="1.5 1.2"
                />
              )}

              {/* Animated forensic pointer path */}
              <polyline
                points={normalized.polylinePoints}
                fill="none"
                stroke={telemetry.simulatedBot ? "#EF4444" : "#38BDF8"}
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                pathLength={1}
                className="forensic-path-stroke"
              />

              {/* Sampled breadcrumb points */}
              {normalized.pts.map((pt, idx) => (
                <circle
                  key={`${pt.x}-${pt.y}-${idx}`}
                  cx={pt.x}
                  cy={pt.y}
                  r="0.75"
                  fill={telemetry.simulatedBot ? "#FCA5A5" : "#7DD3FC"}
                  opacity={0.75}
                />
              ))}

              {/* Entry point marker */}
              <circle
                cx={normalized.startPt.x}
                cy={normalized.startPt.y}
                r="1.8"
                fill="#D4A54A"
              />

              {/* Final click impact marker */}
              <circle
                cx={normalized.clickPt.x}
                cy={normalized.clickPt.y}
                r="2.1"
                fill="none"
                stroke="#F59E0B"
                strokeWidth="1.1"
              />
            </svg>

            <style jsx>{`
              .forensic-path-stroke {
                stroke-dasharray: 1;
                stroke-dashoffset: 1;
                animation: traceCursorPath 1.35s cubic-bezier(0.16, 1, 0.3, 1)
                  forwards;
              }
              @media (prefers-reduced-motion: reduce) {
                .forensic-path-stroke {
                  stroke-dashoffset: 0;
                  animation: none;
                }
              }
              @keyframes traceCursorPath {
                from {
                  stroke-dashoffset: 1;
                }
                to {
                  stroke-dashoffset: 0;
                }
              }
            `}</style>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-3 sm:col-span-6">
          <div className="space-y-2">
            {callouts.map((line) => (
              <div
                key={line}
                className="rounded-lg bg-[#1E293B] px-3 py-2 font-mono text-xs text-[#F1F5F9]"
              >
                {line}
              </div>
            ))}
          </div>

          <dl className="divide-y divide-[#263348] rounded-lg bg-[#1E293B] text-xs">
            <div className="flex items-center justify-between px-3 py-2">
              <dt className="flex items-center gap-1.5 text-[#B6C3D6]">
                <MousePointer className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
                Mouse movements
              </dt>
              <dd className="font-mono font-semibold tabular-nums text-[#F1F5F9]">
                {telemetry.moveCount}
              </dd>
            </div>
            <div className="flex items-center justify-between px-3 py-2">
              <dt className="text-[#B6C3D6]">Suspicious hesitations</dt>
              <dd className="font-mono font-semibold tabular-nums text-[#F1F5F9]">
                {telemetry.hesitationCount}
              </dd>
            </div>
            <div className="flex items-center justify-between px-3 py-2">
              <dt className="flex items-center gap-1.5 text-[#B6C3D6]">
                <ShieldAlert className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
                Known toaster affiliations
              </dt>
              <dd
                className={`font-mono font-semibold tabular-nums ${
                  telemetry.simulatedBot ? "text-[#EF4444]" : "text-[#34D399]"
                }`}
              >
                {telemetry.simulatedBot ? "1 (PROBABLE)" : "0"}
              </dd>
            </div>
            <div className="flex items-center justify-between px-3 py-2">
              <dt className="flex items-center gap-1.5 text-[#B6C3D6]">
                <DollarSign className="h-3.5 w-3.5 text-[#D4A54A]" aria-hidden="true" />
                Est. annual taxpayer cost
              </dt>
              <dd className="font-mono font-semibold tabular-nums text-[#D4A54A]">
                ${taxpayerCostUsd}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
