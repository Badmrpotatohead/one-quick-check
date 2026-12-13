"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BureauDashboard } from "@/components/BureauDashboard";
import { GeoCitiesReveal } from "@/components/GeoCitiesReveal";
import { InnocentGate } from "@/components/InnocentGate";
import { JudgeToolkit } from "@/components/JudgeToolkit";
import { UltraHdVault3D } from "@/components/UltraHdVault3D";
import { createSimulatedBotTelemetry } from "@/lib/telemetry";
import {
  TERMINAL_STATUSES,
  type ClickTelemetry,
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

export default function HomePage() {
  const [sessionId, setSessionId] = useState<string>("");
  const [runId, setRunId] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<RunSnapshotResponse | null>(null);
  const [stats, setStats] = useState<GlobalBureauStats | null>(null);
  const [localStatus, setLocalStatus] = useState<RunStatus | "idle">("idle");
  const [localRageClicks, setLocalRageClicks] = useState<number>(0);
  const [muted, setMuted] = useState<boolean>(false);
  const [vaultCompletedRunId, setVaultCompletedRunId] = useState<string | null>(null);
  const [isSubmittingRitual, setIsSubmittingRitual] = useState<boolean>(false);
  const [isCancelling, setIsCancelling] = useState<boolean>(false);
  const [isConfirmingDoubleCheck, setIsConfirmingDoubleCheck] = useState<boolean>(false);
  const [busyJudgeAction, setBusyJudgeAction] = useState<"bot" | "burst" | "reset" | null>(null);
  const [burstMessage, setBurstMessage] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const pollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeRunIdRef = useRef<string | null>(null);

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

  const fetchRunSnapshot = useCallback(async (targetRunId: string): Promise<RunSnapshotResponse | null> => {
    try {
      const res = await fetch(`/api/runs/${encodeURIComponent(targetRunId)}`, {
        cache: "no-store",
      });
      if (!res.ok) return null;
      const data = (await res.json()) as RunSnapshotResponse;
      if (activeRunIdRef.current !== targetRunId) return null;
      setSnapshot(data);
      setLocalStatus(data.run.status);
      setLocalRageClicks(data.run.telemetry.rageClickCount ?? 1);
      return data;
    } catch {
      return null;
    }
  }, []);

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
      const delayMs = isSlowWait ? 1600 : 900;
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
      if (document.visibilityState === "visible" && activeRunIdRef.current === runId) {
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

  // Global Bureau stats refresh during Act II
  useEffect(() => {
    const activeStatus = snapshot?.run.status ?? localStatus;
    const inBureau =
      activeStatus !== "idle" &&
      activeStatus !== "debouncing" &&
      activeStatus !== "rejected_bot" &&
      activeStatus !== "unlocked";

    if (!inBureau) return;

    void fetchStats();
    const id = setInterval(() => {
      if (document.visibilityState === "visible") {
        void fetchStats();
      }
    }, 4000);
    return () => clearInterval(id);
  }, [snapshot?.run.status, localStatus, fetchStats]);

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
          const errBody = (await res.json().catch(() => null)) as { error?: string } | null;
          setErrorBanner(errBody?.error ?? "Unable to reach the Department of Cursor Affairs.");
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
        setErrorBanner("Network error submitting click application. Please retry.");
        setLocalStatus("idle");
      }
    },
    [ensureSessionId, fetchRunSnapshot],
  );

  const handleReset = useCallback(() => {
    const fresh = generateSessionId();
    window.sessionStorage.setItem("oqc_session_id", fresh);
    setSessionId(fresh);
    setRunId(null);
    activeRunIdRef.current = null;
    setSnapshot(null);
    setLocalStatus("idle");
    setLocalRageClicks(0);
    setVaultCompletedRunId(null);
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
      setVaultCompletedRunId(null);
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
      const data = (await res.json()) as { count: number; vipCount?: number; economyCount?: number };
      setBurstMessage(
        `Summoned ${data.count} synthetic applicants (6 VIP clumsy, 6 economy) across Concurrency, Priority, Throttle, and Batching.`,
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

  const handleCompleteRitual = useCallback(
    async (payload: { method: "keyboard" | "touch"; tripleLoginSworn: boolean }) => {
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
          setErrorBanner("Bartholomew could not record the sacrifice. Please try again.");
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
      const res = await fetch(`/api/runs/${encodeURIComponent(runId)}/confirm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmed: true }),
      });
      if (!res.ok) {
        setErrorBanner("Unable to confirm post-success double-check.");
        return;
      }
      await fetchRunSnapshot(runId);
    } finally {
      setIsConfirmingDoubleCheck(false);
    }
  }, [runId, isConfirmingDoubleCheck, fetchRunSnapshot]);

  const currentStatus: RunStatus | "idle" = snapshot?.run.status ?? localStatus;

  // Act IIIa: Pompous 3D Ultra-HD Vault Transition
  if (
    snapshot &&
    currentStatus === "unlocked" &&
    vaultCompletedRunId !== snapshot.run.id
  ) {
    return (
      <UltraHdVault3D
        caseNumber={snapshot.run.caseNumber}
        checkmarkSerial={snapshot.run.checkmarkSerial}
        onComplete={() => setVaultCompletedRunId(snapshot.run.id)}
      />
    );
  }

  // Act IIIb: 1997 GeoCities Punchline Reveal
  if (
    snapshot &&
    currentStatus === "unlocked" &&
    vaultCompletedRunId === snapshot.run.id
  ) {
    return (
      <div className="min-h-screen flex flex-col">
        <div className="flex-1">
          <GeoCitiesReveal snapshot={snapshot} onRestart={handleReset} />
        </div>
        <div className="bg-[#0B1120] border-t border-[#263348] px-4 py-3 no-print">
          <div className="max-w-5xl mx-auto">
            <JudgeToolkit
              variant="dark"
              busyAction={busyJudgeAction}
              burstMessage={burstMessage}
              onSimulateBot={handleSimulateBot}
              onSummonBurst={handleSummonBurst}
              onReset={handleReset}
            />
          </div>
        </div>
      </div>
    );
  }

  // Act II: Department of Cursor Affairs Bureau Console
  if (
    snapshot &&
    currentStatus !== "idle" &&
    currentStatus !== "debouncing" &&
    currentStatus !== "rejected_bot"
  ) {
    return (
      <div className="min-h-screen bg-[#0B1120] text-[#F1F5F9] flex flex-col">
        {errorBanner ? (
          <div
            role="alert"
            className="bg-[#EF4444]/15 border-b border-[#EF4444]/40 text-[#FECACA] px-4 py-2 text-sm text-center"
          >
            {errorBanner}
          </div>
        ) : null}
        <div className="flex-1">
          <BureauDashboard
            snapshot={snapshot}
            stats={stats}
            muted={muted}
            isSubmittingRitual={isSubmittingRitual}
            isCancelling={isCancelling}
            isConfirmingDoubleCheck={isConfirmingDoubleCheck}
            onToggleMute={() => setMuted((prev) => !prev)}
            onCompleteRitual={handleCompleteRitual}
            onCancelRobot={handleCancelRobot}
            onConfirmDoubleCheck={handleConfirmDoubleCheck}
            onReset={handleReset}
          />
        </div>
        <footer className="border-t border-[#263348] bg-[#0B1120] px-4 py-4 no-print">
          <div className="max-w-6xl mx-auto">
            <JudgeToolkit
              variant="dark"
              busyAction={busyJudgeAction}
              burstMessage={burstMessage}
              onSimulateBot={handleSimulateBot}
              onSummonBurst={handleSummonBurst}
              onReset={handleReset}
            />
          </div>
        </footer>
      </div>
    );
  }

  // Act I: Innocent Minimalist Modern Security Gate
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      {errorBanner ? (
        <div
          role="alert"
          className="bg-[#FEF2F2] border-b border-[#FECACA] text-[#991B1B] px-4 py-2 text-sm text-center"
        >
          {errorBanner}
        </div>
      ) : null}
      <div className="flex-1 flex items-center justify-center px-4 py-6">
        <InnocentGate
          status={currentStatus}
          rageClickCount={localRageClicks}
          rejectionReason={snapshot?.run.rejectionReason ?? null}
          muted={muted}
          onVerifyAttempt={handleVerifyAttempt}
          onReset={handleReset}
        />
      </div>
      <footer className="px-4 py-4">
        <div className="max-w-md mx-auto">
          <JudgeToolkit
            variant="light"
            busyAction={busyJudgeAction}
            burstMessage={burstMessage}
            onSimulateBot={handleSimulateBot}
            onSummonBurst={handleSummonBurst}
            onReset={handleReset}
          />
        </div>
      </footer>
    </div>
  );
}
