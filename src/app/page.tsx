"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CaptchaVerificationGate } from "@/components/CaptchaVerificationGate";
import { GeoCitiesReveal } from "@/components/GeoCitiesReveal";
import { UltraHdVault3D } from "@/components/UltraHdVault3D";
import { WorkflowInspectorDrawer } from "@/components/WorkflowInspectorDrawer";
import { createSimulatedBotTelemetry } from "@/lib/telemetry";
import {
  TERMINAL_STATUSES,
  type ClickTelemetry,
  type ColorCheckReport,
  type GlobalBureauStats,
  type RunSnapshotResponse,
  type RunStatus,
} from "@/lib/types";

function generateSessionId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `sess-${crypto.randomUUID()}`;
  }
  return `sess-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

// The runs this browser has finished, kept so the guestbook can go on showing
// the names it signed on earlier passes. A typed name is private to whoever
// holds its run id, and each pass through the gate is a new run.
const OWN_RUNS_KEY = "oqc_own_run_ids";
const OWN_RUNS_MAX = 8;

function readOwnRunIds(): string[] {
  try {
    const parsed: unknown = JSON.parse(
      window.localStorage.getItem(OWN_RUNS_KEY) ?? "[]",
    );
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string")
      : [];
  } catch {
    return [];
  }
}

function rememberOwnRunId(runId: string) {
  try {
    const next = [runId, ...readOwnRunIds().filter((id) => id !== runId)];
    window.localStorage.setItem(
      OWN_RUNS_KEY,
      JSON.stringify(next.slice(0, OWN_RUNS_MAX)),
    );
  } catch {
    // Private browsing or a full store: earlier signatures just stay hidden.
  }
}

type RevealPhase =
  | "gate"
  | "vault-fakeout"
  | "expired-gate"
  | "express-recheck"
  | "vault-unlock"
  | "geocities";

export default function HomePage() {
  const [sessionId, setSessionId] = useState<string>("");
  const [runId, setRunId] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<RunSnapshotResponse | null>(null);
  const [stats, setStats] = useState<GlobalBureauStats | null>(null);
  const [localStatus, setLocalStatus] = useState<RunStatus | "idle">("idle");
  const [localRageClicks, setLocalRageClicks] = useState<number>(0);
  const [muted, setMuted] = useState<boolean>(false);
  const [revealPhase, setRevealPhase] = useState<RevealPhase>("gate");
  const [isSubmittingRitual, setIsSubmittingRitual] = useState<boolean>(false);
  const [isCancelling, setIsCancelling] = useState<boolean>(false);
  const [isConfirmingDoubleCheck, setIsConfirmingDoubleCheck] =
    useState<boolean>(false);
  const [busyJudgeAction, setBusyJudgeAction] = useState<
    "bot" | "burst" | "reset" | null
  >(null);
  const [burstMessage, setBurstMessage] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const pollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const expressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeRunIdRef = useRef<string | null>(null);
  const fakeoutTriggeredForRunRef = useRef<string | null>(null);
  const crowdSummonedForRunRef = useRef<string | null>(null);

  useEffect(() => {
    const existing = window.sessionStorage.getItem("oqc_session_id");
    if (existing) {
      setSessionId(existing);
    } else {
      const fresh = generateSessionId();
      window.sessionStorage.setItem("oqc_session_id", fresh);
      setSessionId(fresh);
    }
  }, []);

  useEffect(() => {
    activeRunIdRef.current = runId;
  }, [runId]);

  useEffect(() => {
    return () => {
      if (expressTimerRef.current) clearTimeout(expressTimerRef.current);
    };
  }, []);

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch("/api/stats", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as GlobalBureauStats;
      setStats(data);
    } catch {
      // Non-blocking background counter poll
    }
  }, []);

  const fetchRunSnapshot = useCallback(
    async (targetRunId: string): Promise<RunSnapshotResponse | null> => {
      try {
        const earlier = readOwnRunIds().filter((id) => id !== targetRunId);
        const query = earlier.length > 0 ? `?mine=${earlier.join(",")}` : "";
        const res = await fetch(
          `/api/runs/${encodeURIComponent(targetRunId)}${query}`,
          { cache: "no-store" },
        );
        if (!res.ok) return null;
        const data = (await res.json()) as RunSnapshotResponse;
        if (activeRunIdRef.current !== targetRunId) return null;
        setSnapshot(data);
        setLocalStatus(data.run.status);
        setLocalRageClicks(data.run.telemetry.rageClickCount ?? 1);

        if (data.run.status === "unlocked" && !data.run.isSynthetic) {
          rememberOwnRunId(data.run.id);
        }

        // First time this run reaches unlocked -> trigger the "Expired at 94% — try again!" fakeout!
        if (
          data.run.status === "unlocked" &&
          fakeoutTriggeredForRunRef.current !== data.run.id
        ) {
          fakeoutTriggeredForRunRef.current = data.run.id;
          setRevealPhase("vault-fakeout");
        }
        return data;
      } catch {
        return null;
      }
    },
    [],
  );

  // Adaptive polling for active run
  useEffect(() => {
    if (!runId) return;

    let cancelled = false;

    const clearTimer = () => {
      if (pollTimerRef.current) {
        clearTimeout(pollTimerRef.current);
        pollTimerRef.current = null;
      }
    };

    const scheduleNext = (status: RunStatus | "idle") => {
      if (cancelled) return;
      if (status !== "idle" && TERMINAL_STATUSES.has(status)) {
        return;
      }
      const isSlowWait =
        status === "awaiting_ritual" ||
        status === "cooling_off" ||
        status === "awaiting_double_check";
      const delayMs = isSlowWait ? 1500 : 850;
      clearTimer();
      pollTimerRef.current = setTimeout(() => {
        void tick();
      }, delayMs);
    };

    const tick = async () => {
      if (cancelled) return;
      if (document.visibilityState === "hidden") {
        scheduleNext(snapshot?.run.status ?? localStatus);
        return;
      }
      const data = await fetchRunSnapshot(runId);
      const nextStatus = data?.run.status ?? localStatus;
      if (data && TERMINAL_STATUSES.has(data.run.status)) {
        void fetchStats();
        return;
      }
      scheduleNext(nextStatus);
    };

    void tick();

    const handleVisibility = () => {
      if (
        document.visibilityState === "visible" &&
        activeRunIdRef.current === runId
      ) {
        clearTimer();
        void tick();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      cancelled = true;
      clearTimer();
      document.removeEventListener("visibilitychange", handleVisibility);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runId]);

  // Initial & gentle background stats refresh (only populates the quiet collapsed footer)
  useEffect(() => {
    void fetchStats();
    const id = setInterval(() => {
      if (document.visibilityState === "visible") {
        void fetchStats();
      }
    }, 6000);
    return () => clearInterval(id);
  }, [fetchStats]);

  const ensureSessionId = useCallback((): string => {
    if (sessionId) return sessionId;
    const fresh = generateSessionId();
    window.sessionStorage.setItem("oqc_session_id", fresh);
    setSessionId(fresh);
    return fresh;
  }, [sessionId]);

  const handleVerifyAttempt = useCallback(
    async (telemetry: ClickTelemetry) => {
      setErrorBanner(null);
      const activeSess = ensureSessionId();
      setLocalStatus("debouncing");
      setLocalRageClicks((prev) => prev + 1);

      try {
        const res = await fetch("/api/click", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId: activeSess,
            telemetry,
            simulateBot: Boolean(telemetry.simulatedBot),
          }),
        });
        if (!res.ok) {
          const errBody = (await res.json().catch(() => null)) as {
            error?: string;
          } | null;
          setErrorBanner(
            errBody?.error ?? "Unable to reach the verification service.",
          );
          setLocalStatus("idle");
          return;
        }
        const data = (await res.json()) as {
          runId: string;
          status: RunStatus;
          rageClickCount: number;
        };
        setLocalRageClicks(data.rageClickCount);
        setLocalStatus(data.status);
        setRunId(data.runId);
        void fetchRunSnapshot(data.runId);
      } catch {
        setErrorBanner("Network error submitting verification. Please retry.");
        setLocalStatus("idle");
      }
    },
    [ensureSessionId, fetchRunSnapshot],
  );

  // Attempt 2 after the "Expired — try again!" fakeout -> 2.6s snarky express check -> 3D vault -> GeoCities!
  const handleExpressRetryClick = useCallback(() => {
    if (revealPhase !== "expired-gate") return;
    setRevealPhase("express-recheck");
    if (expressTimerRef.current) clearTimeout(expressTimerRef.current);
    expressTimerRef.current = setTimeout(() => {
      setRevealPhase("vault-unlock");
    }, 2600);
  }, [revealPhase]);

  const handleReset = useCallback(() => {
    if (expressTimerRef.current) {
      clearTimeout(expressTimerRef.current);
      expressTimerRef.current = null;
    }
    const fresh = generateSessionId();
    window.sessionStorage.setItem("oqc_session_id", fresh);
    setSessionId(fresh);
    setRunId(null);
    activeRunIdRef.current = null;
    fakeoutTriggeredForRunRef.current = null;
    setSnapshot(null);
    setLocalStatus("idle");
    setLocalRageClicks(0);
    setRevealPhase("gate");
    setIsSubmittingRitual(false);
    setIsCancelling(false);
    setIsConfirmingDoubleCheck(false);
    setBurstMessage(null);
    setErrorBanner(null);
  }, []);

  const handleSimulateBot = useCallback(async () => {
    setBusyJudgeAction("bot");
    setErrorBanner(null);
    try {
      const fresh = generateSessionId();
      window.sessionStorage.setItem("oqc_session_id", fresh);
      setSessionId(fresh);
      setSnapshot(null);
      fakeoutTriggeredForRunRef.current = null;
      setRevealPhase("gate");
      const botTelemetry = createSimulatedBotTelemetry();
      const res = await fetch("/api/click", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: fresh,
          telemetry: botTelemetry,
          simulateBot: true,
        }),
      });
      if (!res.ok) {
        setErrorBanner("Could not trigger simulated bot click.");
        return;
      }
      const data = (await res.json()) as { runId: string; status: RunStatus };
      setLocalStatus(data.status);
      setRunId(data.runId);
      void fetchRunSnapshot(data.runId);
    } finally {
      setBusyJudgeAction(null);
    }
  }, [fetchRunSnapshot]);

  const handleSummonBurst = useCallback(async () => {
    setBusyJudgeAction("burst");
    setBurstMessage(null);
    setErrorBanner(null);
    try {
      const res = await fetch("/api/judge/summon", { method: "POST" });
      if (!res.ok) {
        setBurstMessage("Failed to summon synthetic applicants.");
        return;
      }
      const data = (await res.json()) as {
        count: number;
        skipped?: boolean;
        retryInSeconds?: number;
      };
      setBurstMessage(
        data.skipped
          ? `The Bureau is still processing the last crowd. Try again in ${data.retryInSeconds ?? 8}s.`
          : `Summoned ${data.count} synthetic applicants (6 VIP clumsy, 6 economy) across Concurrency, Priority, Throttle, and Batching.`,
      );
      void fetchStats();
      if (activeRunIdRef.current) {
        void fetchRunSnapshot(activeRunIdRef.current);
      }
    } catch {
      setBurstMessage("Network error summoning synthetic applicants.");
    } finally {
      setBusyJudgeAction(null);
    }
  }, [fetchStats, fetchRunSnapshot]);

  const handleCompleteColorCheck = useCallback(
    async (report: ColorCheckReport, nudge = false) => {
      const targetRunId = activeRunIdRef.current ?? runId;
      if (!targetRunId) return;
      try {
        await fetch(
          `/api/runs/${encodeURIComponent(targetRunId)}/color-check`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...report, nudge }),
          },
        );
        void fetchRunSnapshot(targetRunId);
      } catch {
        // Non-blocking: safety net will retry if needed
      }
    },
    [runId, fetchRunSnapshot],
  );

  const handleCompleteRitual = useCallback(
    async (payload: {
      method: "keyboard" | "touch";
      tripleLoginSworn: boolean;
    }) => {
      if (!runId || isSubmittingRitual) return;
      setIsSubmittingRitual(true);
      setErrorBanner(null);
      try {
        const res = await fetch(`/api/runs/${encodeURIComponent(runId)}/ritual`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          setErrorBanner("Could not record ritual compliance. Please retry.");
          return;
        }
        await fetchRunSnapshot(runId);
        void fetchStats();
      } finally {
        setIsSubmittingRitual(false);
      }
    },
    [runId, isSubmittingRitual, fetchRunSnapshot, fetchStats],
  );

  const handleCancelRobot = useCallback(async () => {
    if (!runId || isCancelling) return;
    setIsCancelling(true);
    setErrorBanner(null);
    try {
      const res = await fetch(`/api/runs/${encodeURIComponent(runId)}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: "self-confessed-robot" }),
      });
      if (!res.ok) {
        setErrorBanner("Failed to record robot confession.");
        return;
      }
      await fetchRunSnapshot(runId);
      void fetchStats();
    } finally {
      setIsCancelling(false);
    }
  }, [runId, isCancelling, fetchRunSnapshot, fetchStats]);

  const handleConfirmDoubleCheck = useCallback(async () => {
    if (!runId || isConfirmingDoubleCheck) return;
    setIsConfirmingDoubleCheck(true);
    setErrorBanner(null);
    try {
      const res = await fetch(
        `/api/runs/${encodeURIComponent(runId)}/confirm`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ confirmed: true }),
        },
      );
      if (!res.ok) {
        setErrorBanner("Unable to confirm double-check.");
        return;
      }
      await fetchRunSnapshot(runId);
    } finally {
      setIsConfirmingDoubleCheck(false);
    }
  }, [runId, isConfirmingDoubleCheck, fetchRunSnapshot]);

  const currentStatus: RunStatus | "idle" = snapshot?.run.status ?? localStatus;

  // Once the visitor's own run is certified, summon a synthetic crowd behind it
  // so concurrency, throttling, priority and multi-row batching all run under
  // load without anyone opening the toolkit. The server allows one crowd per 45s
  // however many visitors ask. It fires after the visitor's run has finished, so
  // the crowd never slows their own check.
  useEffect(() => {
    if (!runId || currentStatus !== "unlocked") return;
    if (snapshot?.run.isSynthetic) return;
    if (crowdSummonedForRunRef.current === runId) return;
    crowdSummonedForRunRef.current = runId;
    void fetch("/api/judge/summon", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ auto: true }),
    }).catch(() => {
      // The crowd is a bonus; the visitor's own run does not depend on it.
    });
  }, [runId, currentStatus, snapshot?.run.isSynthetic]);

  // Polling stops once a run is terminal, so refresh the guestbook when the
  // reveal opens and then while the crowd's batches land. Measured on
  // production, a crowd of 12 took about 35 seconds to all certify; the
  // automatic crowd is now 5, and the later refreshes cover a manual 12.
  useEffect(() => {
    if (revealPhase !== "geocities" || !runId) return;
    void fetchRunSnapshot(runId);
    const timers = [5000, 11000, 18000, 26000, 36000].map((delayMs) =>
      setTimeout(() => {
        if (activeRunIdRef.current === runId) void fetchRunSnapshot(runId);
      }, delayMs),
    );
    return () => timers.forEach((timer) => clearTimeout(timer));
  }, [revealPhase, runId, fetchRunSnapshot]);

  // Attempt 1 Fakeout: 3D Vault climbs to 94% -> slams shut ("EXPIRED") -> returns to unchecked white box!
  if (snapshot && revealPhase === "vault-fakeout") {
    return (
      <UltraHdVault3D
        mode="fakeout-expire"
        caseNumber={snapshot.run.caseNumber}
        checkmarkSerial={snapshot.run.checkmarkSerial}
        onComplete={() => setRevealPhase("expired-gate")}
      />
    );
  }

  // Attempt 2 Real Unlock: 3D Vault climbs to 100% -> blasts open onto 1997 GeoCities!
  if (snapshot && revealPhase === "vault-unlock") {
    return (
      <UltraHdVault3D
        mode="full-unlock"
        caseNumber={snapshot.run.caseNumber}
        checkmarkSerial={snapshot.run.checkmarkSerial}
        onComplete={() => setRevealPhase("geocities")}
      />
    );
  }

  // Final Payoff: 1997 GeoCities "WELCOME TO MY WEBSITE — THERE IS NOTHING ELSE"
  if (snapshot && revealPhase === "geocities") {
    return (
      <div className="min-h-screen flex flex-col">
        <div className="flex-1">
          <GeoCitiesReveal snapshot={snapshot} onRestart={handleReset} />
        </div>
        <footer className="bg-[#0B1120] border-t border-[#263348] px-4 py-3 no-print">
          <WorkflowInspectorDrawer
            snapshot={snapshot}
            stats={stats}
            variant="dark"
            busyAction={busyJudgeAction}
            burstMessage={burstMessage}
            onSimulateBot={handleSimulateBot}
            onSummonBurst={handleSummonBurst}
            onReset={handleReset}
          />
        </footer>
      </div>
    );
  }

  // ALWAYS THE SAME SINGLE PLAIN WHITE VERIFICATION SCREEN (Attempt 1 + Expired Retry!)
  const isExpiredMode =
    revealPhase === "expired-gate" || revealPhase === "express-recheck";

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      {errorBanner && (
        <div
          role="alert"
          className="bg-[#FEF2F2] border-b border-[#FECACA] text-[#991B1B] px-4 py-2 text-sm text-center"
        >
          {errorBanner}
        </div>
      )}

      <div className="flex-1 flex items-center justify-center px-4 py-8">
        <CaptchaVerificationGate
          status={currentStatus}
          snapshot={snapshot}
          rageClickCount={localRageClicks}
          expiredNotice={isExpiredMode}
          expressRetryActive={revealPhase === "express-recheck"}
          muted={muted}
          isSubmittingRitual={isSubmittingRitual}
          isCancelling={isCancelling}
          isConfirmingDoubleCheck={isConfirmingDoubleCheck}
          onToggleMute={() => setMuted((prev) => !prev)}
          onVerifyAttempt={handleVerifyAttempt}
          onExpressRetryClick={handleExpressRetryClick}
          onCompleteColorCheck={handleCompleteColorCheck}
          onCompleteRitual={handleCompleteRitual}
          onCancelRobot={handleCancelRobot}
          onConfirmDoubleCheck={handleConfirmDoubleCheck}
          onReset={handleReset}
        />
      </div>

      <footer className="px-4 py-4 no-print">
        <WorkflowInspectorDrawer
          snapshot={snapshot}
          stats={stats}
          variant="light"
          busyAction={busyJudgeAction}
          burstMessage={burstMessage}
          onSimulateBot={handleSimulateBot}
          onSummonBurst={handleSummonBurst}
          onReset={handleReset}
        />
      </footer>
    </div>
  );
}
