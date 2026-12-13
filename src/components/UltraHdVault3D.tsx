"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { ShieldCheck, SkipForward } from "lucide-react";

export type UltraHdVault3DProps = {
  onComplete: () => void;
  caseNumber: string;
  checkmarkSerial: string | null;
  mode?: "full-unlock" | "fakeout-expire";
};

const FULL_DURATION_MS = 3100;
const FAKEOUT_CLIMB_MS = 2300;
const FAKEOUT_HOLD_MS = 1150;

const TELEMETRY_MESSAGES: ReadonlyArray<{ threshold: number; label: string }> = [
  { threshold: 0, label: "Compiling 8K Legal Shaders..." },
  { threshold: 20, label: "Pre-baking Compliance Polygons..." },
  { threshold: 42, label: "Allocating Enterprise Whimsy..." },
  { threshold: 66, label: "Hydrating Netscape Compatibility Matrix..." },
  { threshold: 86, label: "Unlocking Actual Contest Entry..." },
];

function getTelemetryLabel(progress: number): string {
  let current = TELEMETRY_MESSAGES[0].label;
  for (const stage of TELEMETRY_MESSAGES) {
    if (progress >= stage.threshold) {
      current = stage.label;
    }
  }
  return current;
}

function easeOutCubic(t: number): number {
  const clamped = Math.min(1, Math.max(0, t));
  return 1 - Math.pow(1 - clamped, 3);
}

function disposeSceneResources(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
  scene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      if (Array.isArray(obj.material)) {
        for (const mat of obj.material) {
          mat.dispose();
        }
      } else {
        obj.material.dispose();
      }
    }
  });
  renderer.dispose();
}

export function UltraHdVault3D({
  onComplete,
  caseNumber,
  checkmarkSerial,
  mode = "full-unlock",
}: UltraHdVault3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  const completedRef = useRef(false);

  const [progress, setProgress] = useState(0);
  const [expiredFlash, setExpiredFlash] = useState(false);
  const [fallbackReason, setFallbackReason] = useState<
    "none" | "reduced-motion" | "no-webgl"
  >("none");

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const triggerComplete = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    if (mode === "full-unlock") {
      setProgress(100);
    }
    onCompleteRef.current();
  }, [mode]);

  useEffect(() => {
    completedRef.current = false;
    setExpiredFlash(false);
    setProgress(0);
    const startTime = performance.now();
    const isFakeout = mode === "fakeout-expire";
    const totalDuration = isFakeout
      ? FAKEOUT_CLIMB_MS + FAKEOUT_HOLD_MS
      : FULL_DURATION_MS;

    const progressTimer = window.setInterval(() => {
      const elapsed = performance.now() - startTime;
      if (isFakeout) {
        if (elapsed >= FAKEOUT_CLIMB_MS) {
          setProgress(94);
          setExpiredFlash(true);
        } else {
          const pct = Math.min(94, Math.round((elapsed / FAKEOUT_CLIMB_MS) * 94));
          setProgress(pct);
        }
      } else {
        const pct = Math.min(100, Math.round((elapsed / FULL_DURATION_MS) * 100));
        setProgress(pct);
      }
    }, 45);

    const completeTimer = window.setTimeout(() => {
      triggerComplete();
    }, totalDuration);

    return () => {
      window.clearInterval(progressTimer);
      window.clearTimeout(completeTimer);
    };
  }, [mode, triggerComplete]);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      setFallbackReason("reduced-motion");
      return;
    }

    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) {
      setFallbackReason("no-webgl");
      return;
    }

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      });
      const gl = renderer.getContext();
      if (!gl) {
        renderer.dispose();
        setFallbackReason("no-webgl");
        return;
      }
    } catch {
      if (renderer) {
        renderer.dispose();
      }
      setFallbackReason("no-webgl");
      return;
    }

    const activeRenderer = renderer;
    activeRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    activeRenderer.setClearColor(0x050810, 1);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050810);

    const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 50);
    camera.position.set(0, 0, 7.2);

    const updateSize = () => {
      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || 420;
      activeRenderer.setSize(width, height, false);
      camera.aspect = width / Math.max(1, height);
      camera.position.z = width < 520 ? 8.8 : 7.2;
      camera.updateProjectionMatrix();
    };
    updateSize();

    // Lighting: neutral key + brass (#D4A54A) & cyan (#38BDF8) rim lights
    const ambient = new THREE.AmbientLight(0x94a3b8, 0.9);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xf8fafc, 1.9);
    keyLight.position.set(2.5, 4, 6.5);
    scene.add(keyLight);

    const brassRim = new THREE.PointLight(0xd4a54a, 22, 16);
    brassRim.position.set(-3.6, 2.4, 2.8);
    scene.add(brassRim);

    const cyanRim = new THREE.PointLight(0x38bdf8, 24, 16);
    cyanRim.position.set(3.6, -2.2, 3.0);
    scene.add(cyanRim);

    // Materials (100% procedural, zero external assets)
    const darkSteelMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.86,
      roughness: 0.24,
    });
    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.94,
      roughness: 0.14,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd4a54a,
      metalness: 0.88,
      roughness: 0.2,
      emissive: 0x3b2809,
      emissiveIntensity: 0.35,
    });
    const cyanAccentMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      metalness: 0.4,
      roughness: 0.2,
      emissive: 0x0284c7,
      emissiveIntensity: 0.85,
    });
    const emeraldCheckMat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      metalness: 0.35,
      roughness: 0.18,
      emissive: 0x059669,
      emissiveIntensity: 0.9,
    });

    const vaultGroup = new THREE.Group();
    scene.add(vaultGroup);

    // Outer octagonal metallic vault ring
    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.2, 0.22, 16, 8),
      darkSteelMat,
    );
    outerRing.rotation.z = Math.PI / 8;
    vaultGroup.add(outerRing);

    const innerRim = new THREE.Mesh(
      new THREE.TorusGeometry(1.94, 0.06, 12, 8),
      brassMat,
    );
    innerRim.rotation.z = Math.PI / 8;
    innerRim.position.z = 0.14;
    vaultGroup.add(innerRim);

    // 8 brass perimeter locking lugs
    const boltGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.34, 12);
    for (let i = 0; i < 8; i += 1) {
      const angle = (i * Math.PI) / 4 + Math.PI / 8;
      const bolt = new THREE.Mesh(boltGeo, brassMat);
      bolt.rotation.x = Math.PI / 2;
      bolt.position.set(Math.cos(angle) * 2.2, Math.sin(angle) * 2.2, 0.12);
      vaultGroup.add(bolt);
    }

    // Inner chrome bevelled checkbox frame (hidden behind parting vault doors)
    const checkboxGroup = new THREE.Group();
    checkboxGroup.position.z = -0.15;
    vaultGroup.add(checkboxGroup);

    const frameBarH = new THREE.BoxGeometry(1.56, 0.14, 0.24);
    const frameBarV = new THREE.BoxGeometry(0.14, 1.56, 0.24);

    const topBar = new THREE.Mesh(frameBarH, chromeMat);
    topBar.position.set(0, 0.71, 0);
    const bottomBar = new THREE.Mesh(frameBarH, chromeMat);
    bottomBar.position.set(0, -0.71, 0);
    const leftBar = new THREE.Mesh(frameBarV, chromeMat);
    leftBar.position.set(-0.71, 0, 0);
    const rightBar = new THREE.Mesh(frameBarV, chromeMat);
    rightBar.position.set(0.71, 0, 0);

    const backingPlate = new THREE.Mesh(
      new THREE.BoxGeometry(1.28, 1.28, 0.08),
      darkSteelMat,
    );
    backingPlate.position.z = -0.06;

    // 3D Checkmark inside checkbox frame
    const checkGroup = new THREE.Group();
    checkGroup.position.set(0, -0.04, 0.08);
    const shortArm = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.14, 0.14),
      emeraldCheckMat,
    );
    shortArm.position.set(-0.22, -0.1, 0);
    shortArm.rotation.z = -Math.PI / 4;

    const longArm = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 0.14, 0.14),
      emeraldCheckMat,
    );
    longArm.position.set(0.14, 0.06, 0);
    longArm.rotation.z = Math.PI / 4;

    checkGroup.add(shortArm, longArm);
    checkboxGroup.add(
      topBar,
      bottomBar,
      leftBar,
      rightBar,
      backingPlate,
      checkGroup,
    );

    // Parting vault door halves
    const leftDoor = new THREE.Group();
    const leftSlab = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 2.7, 0.22),
      darkSteelMat,
    );
    leftSlab.position.set(-0.74, 0, 0.34);
    const leftSeam = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 2.5, 0.26),
      cyanAccentMat,
    );
    leftSeam.position.set(-0.04, 0, 0.35);
    leftDoor.add(leftSlab, leftSeam);
    vaultGroup.add(leftDoor);

    const rightDoor = new THREE.Group();
    const rightSlab = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 2.7, 0.22),
      darkSteelMat,
    );
    rightSlab.position.set(0.74, 0, 0.34);
    const rightSeam = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 2.5, 0.26),
      brassMat,
    );
    rightSeam.position.set(0.04, 0, 0.35);
    rightDoor.add(rightSlab, rightSeam);
    vaultGroup.add(rightDoor);

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      setFallbackReason("no-webgl");
    };
    canvas.addEventListener("webglcontextlost", handleContextLost);

    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(container);

    const animStart = performance.now();
    let rafId = 0;
    let isDisposed = false;

    const isFakeout = mode === "fakeout-expire";
    const totalAnimDuration = isFakeout
      ? FAKEOUT_CLIMB_MS + FAKEOUT_HOLD_MS
      : FULL_DURATION_MS;

    const animate = (now: number) => {
      if (isDisposed) return;
      const elapsed = now - animStart;
      const t = Math.min(1, elapsed / totalAnimDuration);

      // Vault slowly aligns & spins, then doors part open after 52%
      const spinPhase = easeOutCubic(Math.min(1, t / 0.65));
      vaultGroup.rotation.y = (1 - spinPhase) * Math.PI * 0.85 + Math.sin(t * 2.5) * 0.08;
      vaultGroup.rotation.x = Math.sin(t * Math.PI) * 0.14;
      outerRing.rotation.z = Math.PI / 8 + t * Math.PI * 0.5;
      innerRim.rotation.z = Math.PI / 8 - t * Math.PI * 0.5;

      let openEase = 0;
      if (isFakeout) {
        if (elapsed < FAKEOUT_CLIMB_MS) {
          const climbT = elapsed / FAKEOUT_CLIMB_MS;
          openEase = easeOutCubic(Math.max(0, (climbT - 0.55) / 0.45)) * 0.48;
        } else {
          // Slam doors shut when token expires!
          const slamT = Math.min(1, (elapsed - FAKEOUT_CLIMB_MS) / 260);
          openEase = (1 - easeOutCubic(slamT)) * 0.48;
        }
      } else {
        const openT = Math.max(0, (t - 0.52) / 0.44);
        openEase = easeOutCubic(openT);
      }

      leftDoor.position.x = -openEase * 2.35;
      rightDoor.position.x = openEase * 2.35;

      // Checkbox scales forward cleanly as doors part
      const checkScale = 0.72 + openEase * 0.38;
      checkboxGroup.scale.setScalar(checkScale);
      checkboxGroup.position.z = -0.15 + openEase * 0.48;
      checkboxGroup.rotation.y = (1 - openEase) * 0.25;

      activeRenderer.render(scene, camera);
      if (t < 1) {
        rafId = window.requestAnimationFrame(animate);
      }
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      isDisposed = true;
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      disposeSceneResources(scene, activeRenderer);
    };
  }, [mode]);

  const currentTelemetry = expiredFlash
    ? "ERROR: Verification token expired at 94% — returning to gate..."
    : getTelemetryLabel(progress);
  const usingFallback = fallbackReason !== "none";

  return (
    <section
      aria-label="Ultra-HD Contest Entry Vault Loader"
      className="min-h-screen w-full bg-[#050810] text-[#F1F5F9] flex flex-col items-center justify-center px-4 py-8"
    >
      <div className="w-full max-w-4xl border border-[#263348] bg-[#0B1120] rounded-xl overflow-hidden">
        {/* Top Federal Security Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-[#263348] bg-[#111827]">
          <div className="flex items-center gap-2.5 min-w-0">
            <ShieldCheck
              className="w-5 h-5 text-[#D4A54A] shrink-0"
              aria-hidden="true"
            />
            <span className="font-mono text-xs sm:text-sm tracking-wider uppercase text-[#D4A54A] font-semibold truncate">
              LOADING ULTRA-HD CONTEST ENTRY GRAPHICS
            </span>
          </div>
          <div className="flex items-center gap-3 font-mono text-xs text-[#B6C3D6] tabular-nums">
            <span>{caseNumber}</span>
            {checkmarkSerial ? (
              <span className="px-2 py-0.5 rounded-full bg-[#1E293B] border border-[#263348] text-[#34D399]">
                {checkmarkSerial}
              </span>
            ) : null}
          </div>
        </div>

        {/* 3D Procedural Viewport or CSS 3D Fallback */}
        <div
          ref={containerRef}
          className="relative w-full h-[300px] sm:h-[400px] bg-[#050810] flex items-center justify-center overflow-hidden"
        >
          {!usingFallback ? (
            <canvas
              ref={canvasRef}
              aria-hidden="true"
              className="block w-full h-full"
            />
          ) : (
            <div
              className="flex flex-col items-center justify-center gap-4 px-6 text-center"
              style={{ perspective: "900px" }}
            >
              <div
                className={`relative w-40 h-40 sm:w-48 sm:h-48 rounded-2xl border-4 border-[#D4A54A] bg-[#111827] flex items-center justify-center shadow-lg ${
                  fallbackReason === "reduced-motion"
                    ? ""
                    : "animate-[spin_3s_linear_infinite]"
                }`}
                style={{ transformStyle: "preserve-3d" }}
              >
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-lg border-4 border-[#E2E8F0] bg-[#0B1120] flex items-center justify-center">
                  <svg
                    viewBox="0 0 24 24"
                    className="w-14 h-14 text-[#34D399]"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </div>
              </div>
              <p className="font-mono text-xs text-[#94A3B8]">
                {fallbackReason === "reduced-motion"
                  ? "CSS 3D Emblem (Reduced Motion Mode Active)"
                  : "CSS 3D Vault Fallback Active (Headless / Software Renderer)"}
              </p>
            </div>
          )}

          {/* Corner Viewport Reticles */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-3 left-3 font-mono text-[11px] text-[#38BDF8] bg-[#050810]/80 px-2 py-1 rounded border border-[#263348]"
          >
            RENDER: {usingFallback ? "CSS-3D" : "WEBGL-PROCEDURAL"} · 60FPS TARGET
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-3 right-3 font-mono text-[11px] text-[#D4A54A] bg-[#050810]/80 px-2 py-1 rounded border border-[#263348] tabular-nums"
          >
            ASSETS: 0.00 MB
          </div>
        </div>

        {/* Telemetry Progress Bar & Skip Control */}
        <div className="px-4 sm:px-6 py-4 bg-[#111827] border-t border-[#263348] space-y-3">
          <div className="flex items-center justify-between gap-4">
            <p
              role="status"
              aria-live="polite"
              className={`font-mono text-xs sm:text-sm truncate ${
                expiredFlash ? "text-[#FCA5A5] font-semibold" : "text-[#38BDF8]"
              }`}
            >
              {currentTelemetry}
            </p>
            <span
              className={`font-mono text-sm sm:text-base font-semibold tabular-nums shrink-0 ${
                expiredFlash ? "text-[#EF4444]" : "text-[#F1F5F9]"
              }`}
            >
              {expiredFlash ? "EXPIRED" : `${progress}%`}
            </span>
          </div>

          <div
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Ultra-HD graphics compilation progress"
            className="w-full h-2.5 rounded-full bg-[#1E293B] border border-[#263348] overflow-hidden"
          >
            <div
              className={`h-full transition-[width] duration-75 ease-out ${
                expiredFlash ? "bg-[#EF4444]" : "bg-[#38BDF8]"
              }`}
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-xs text-[#B6C3D6]">
              Department of Cursor Affairs · Graphics Clearance Pipeline
            </p>
            <button
              type="button"
              onClick={triggerComplete}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-[#F1F5F9] bg-[#1E293B] hover:bg-[#263348] border border-[#334155] transition-colors focus-visible:outline-2 focus-visible:outline-[#38BDF8] focus-visible:outline-offset-2"
            >
              <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
              Skip Graphics
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
