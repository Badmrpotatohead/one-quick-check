import type { ClickTelemetry, PointerMode, PointerPoint } from "@/lib/types";

const MAX_SAMPLED_POINTS = 48;
const MIN_ARENA_HALF_SPAN_PX = 120;

type RawSample = {
  x: number;
  y: number;
  t: number;
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function distance(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function downsampleRawPoints(samples: RawSample[], maxCount: number): RawSample[] {
  if (samples.length <= maxCount) {
    return samples;
  }
  const result: RawSample[] = [];
  const step = (samples.length - 1) / (maxCount - 1);
  for (let i = 0; i < maxCount; i += 1) {
    const idx = Math.min(samples.length - 1, Math.round(i * step));
    result.push(samples[idx]);
  }
  return result;
}

function normalizeToCheckboxSpace(
  point: { x: number; y: number },
  checkboxCenterPx: { x: number; y: number },
  halfSpanPx: number,
): { x: number; y: number } {
  const normX = 50 + ((point.x - checkboxCenterPx.x) / halfSpanPx) * 44;
  const normY = 50 + ((point.y - checkboxCenterPx.y) / halfSpanPx) * 44;
  return {
    x: roundTo(clamp(normX, 4, 96), 2),
    y: roundTo(clamp(normY, 4, 96), 2),
  };
}

function computeOvershootPx(
  samples: RawSample[],
  checkboxCenterPx: { x: number; y: number },
  clickClientPx: { x: number; y: number },
): number {
  const clickOffset = distance(clickClientPx, checkboxCenterPx);
  if (samples.length < 3) {
    return roundTo(clickOffset, 1);
  }

  const start = samples[0];
  const approachDx = checkboxCenterPx.x - start.x;
  const approachDy = checkboxCenterPx.y - start.y;
  const approachLen = Math.hypot(approachDx, approachDy);

  if (approachLen < 12) {
    return roundTo(clickOffset, 1);
  }

  const ux = approachDx / approachLen;
  const uy = approachDy / approachLen;

  let maxPastCenter = 0;
  for (const sample of samples) {
    const projPast =
      (sample.x - checkboxCenterPx.x) * ux +
      (sample.y - checkboxCenterPx.y) * uy;
    if (projPast > maxPastCenter) {
      maxPastCenter = projPast;
    }
  }

  return roundTo(Math.max(maxPastCenter, clickOffset), 1);
}

function computePathMetrics(samples: RawSample[]): {
  linearity: number;
  wobbleScore: number;
  hesitationCount: number;
} {
  if (samples.length < 2) {
    return { linearity: 1, wobbleScore: 0, hesitationCount: 0 };
  }

  let totalLength = 0;
  let hesitationCount = 0;
  let angleChangeSum = 0;
  let prevDx = 0;
  let prevDy = 0;
  let hasPrevVec = false;

  for (let i = 1; i < samples.length; i += 1) {
    const prev = samples[i - 1];
    const curr = samples[i];
    const dx = curr.x - prev.x;
    const dy = curr.y - prev.y;
    const segLen = Math.hypot(dx, dy);
    const dt = curr.t - prev.t;

    totalLength += segLen;

    if (dt >= 140 && segLen <= 3) {
      hesitationCount += 1;
    }

    if (segLen >= 2) {
      if (hasPrevVec) {
        const prevLen = Math.hypot(prevDx, prevDy);
        if (prevLen >= 2) {
          const cosTheta = clamp(
            (dx * prevDx + dy * prevDy) / (segLen * prevLen),
            -1,
            1,
          );
          const angle = Math.acos(cosTheta);
          angleChangeSum += angle;
          if (cosTheta < -0.35) {
            hesitationCount += 1;
          }
        }
      }
      prevDx = dx;
      prevDy = dy;
      hasPrevVec = true;
    }
  }

  const netDistance = distance(samples[0], samples[samples.length - 1]);
  if (totalLength < 1) {
    return { linearity: 1, wobbleScore: 0, hesitationCount };
  }

  const linearity = roundTo(clamp(netDistance / totalLength, 0, 1), 3);

  // Perpendicular deviation relative to start->end chord
  let perpDevSum = 0;
  const chordDx = samples[samples.length - 1].x - samples[0].x;
  const chordDy = samples[samples.length - 1].y - samples[0].y;
  const chordLen = Math.hypot(chordDx, chordDy);

  if (chordLen >= 4) {
    for (const sample of samples) {
      const area2 = Math.abs(
        chordDx * (samples[0].y - sample.y) -
          (samples[0].x - sample.x) * chordDy,
      );
      perpDevSum += area2 / chordLen;
    }
  }

  const meanPerpPx = perpDevSum / samples.length;
  const curvatureTerm = (1 - linearity) * 140;
  const devTerm = Math.min(45, meanPerpPx * 1.4);
  const angularTerm = Math.min(35, angleChangeSum * 4.5);
  const wobbleScore = Math.round(clamp(curvatureTerm + devTerm + angularTerm, 0, 100));

  return {
    linearity,
    wobbleScore,
    hesitationCount,
  };
}

export class PointerTelemetryTracker {
  private armedAt: number;
  private firstActivityAt: number | null = null;
  private downAt: number | null = null;
  private pointerType: PointerMode = "mouse";
  private rawSamples: RawSample[] = [];
  private moveCount = 0;

  constructor() {
    this.armedAt = typeof performance !== "undefined" ? performance.now() : Date.now();
  }

  private now(): number {
    return typeof performance !== "undefined" ? performance.now() : Date.now();
  }

  public reset(): void {
    this.armedAt = this.now();
    this.firstActivityAt = null;
    this.downAt = null;
    this.pointerType = "mouse";
    this.rawSamples = [];
    this.moveCount = 0;
  }

  public recordPointerMove(
    clientX: number,
    clientY: number,
    mode: PointerMode = "mouse",
  ): void {
    const tNow = this.now();
    if (this.firstActivityAt === null) {
      this.firstActivityAt = tNow;
    }
    this.pointerType = mode;
    this.moveCount += 1;

    const last = this.rawSamples[this.rawSamples.length - 1];
    const relT = Math.round(tNow - (this.firstActivityAt ?? this.armedAt));

    if (!last || Math.hypot(clientX - last.x, clientY - last.y) >= 1.5 || relT - last.t >= 24) {
      this.rawSamples.push({ x: clientX, y: clientY, t: Math.max(0, relT) });
      if (this.rawSamples.length > 240) {
        this.rawSamples.shift();
      }
    }
  }

  public recordPointerDown(
    clientX: number,
    clientY: number,
    mode: PointerMode,
  ): void {
    const tNow = this.now();
    if (this.firstActivityAt === null) {
      this.firstActivityAt = tNow;
    }
    this.downAt = tNow;
    this.pointerType = mode;

    const relT = Math.round(tNow - this.firstActivityAt);
    this.rawSamples.push({ x: clientX, y: clientY, t: Math.max(0, relT) });
  }

  public recordKeyDown(): void {
    const tNow = this.now();
    if (this.firstActivityAt === null) {
      this.firstActivityAt = tNow;
    }
    if (this.downAt === null) {
      this.downAt = tNow;
    }
    this.pointerType = "keyboard";
  }

  public finalize(options: {
    checkboxEl: HTMLElement | null;
    clientX?: number;
    clientY?: number;
    pointerTypeOverride?: PointerMode;
    rageClickCount?: number;
  }): ClickTelemetry {
    const tNow = this.now();
    const effectiveMode = options.pointerTypeOverride ?? this.pointerType;
    const rect = options.checkboxEl?.getBoundingClientRect();

    const checkboxCenterPx = rect
      ? {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
        }
      : { x: options.clientX ?? 50, y: options.clientY ?? 50 };

    const clickClientPx =
      typeof options.clientX === "number" &&
      typeof options.clientY === "number" &&
      (options.clientX !== 0 || options.clientY !== 0)
        ? { x: options.clientX, y: options.clientY }
        : checkboxCenterPx;

    const startTime = this.firstActivityAt ?? this.armedAt;
    const dwellMs = Math.max(12, Math.round(tNow - startTime));
    const holdMs =
      this.downAt !== null
        ? Math.max(8, Math.round(tNow - this.downAt))
        : effectiveMode === "keyboard"
          ? 64
          : 48;

    const samples =
      this.rawSamples.length > 0
        ? [...this.rawSamples, { x: clickClientPx.x, y: clickClientPx.y, t: dwellMs }]
        : [
            { x: clickClientPx.x, y: clickClientPx.y, t: 0 },
            { x: clickClientPx.x, y: clickClientPx.y, t: dwellMs },
          ];

    let maxDelta = MIN_ARENA_HALF_SPAN_PX;
    for (const sample of samples) {
      maxDelta = Math.max(
        maxDelta,
        Math.abs(sample.x - checkboxCenterPx.x),
        Math.abs(sample.y - checkboxCenterPx.y),
      );
    }

    const sampled = downsampleRawPoints(samples, MAX_SAMPLED_POINTS);
    const pathPoints: PointerPoint[] = sampled.map((sample) => {
      const normalized = normalizeToCheckboxSpace(
        sample,
        checkboxCenterPx,
        maxDelta,
      );
      return {
        x: normalized.x,
        y: normalized.y,
        t: sample.t,
      };
    });

    const normalizedClick = normalizeToCheckboxSpace(
      clickClientPx,
      checkboxCenterPx,
      maxDelta,
    );

    const metrics =
      effectiveMode === "keyboard"
        ? { linearity: 1, wobbleScore: 0, hesitationCount: 0 }
        : computePathMetrics(samples);

    const overshootPx =
      effectiveMode === "keyboard"
        ? 0
        : computeOvershootPx(samples, checkboxCenterPx, clickClientPx);

    return {
      pointerType: effectiveMode,
      dwellMs,
      holdMs,
      linearity: metrics.linearity,
      wobbleScore: metrics.wobbleScore,
      overshootPx,
      hesitationCount: metrics.hesitationCount,
      moveCount: this.moveCount,
      rageClickCount: options.rageClickCount ?? 1,
      pathPoints,
      checkboxCenter: { x: 50, y: 50 },
      clickPoint: normalizedClick,
      simulatedBot: false,
    };
  }
}

export function createTelemetryTracker(): PointerTelemetryTracker {
  return new PointerTelemetryTracker();
}

export function createSimulatedBotTelemetry(): ClickTelemetry {
  return {
    pointerType: "mouse",
    dwellMs: 0,
    holdMs: 0,
    linearity: 1,
    wobbleScore: 0,
    overshootPx: 0,
    hesitationCount: 0,
    moveCount: 2,
    rageClickCount: 1,
    pathPoints: [
      { x: 8, y: 50, t: 0 },
      { x: 29, y: 50, t: 0 },
      { x: 50, y: 50, t: 0 },
    ],
    checkboxCenter: { x: 50, y: 50 },
    clickPoint: { x: 50, y: 50 },
    simulatedBot: true,
  };
}
