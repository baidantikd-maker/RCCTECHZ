'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';

interface LaptopSequenceProps {
  onEnter: () => void;
  initialReady?: boolean;
}

const TOTAL_SECONDS = 10;
const DIVE_MS = 950;

const seg = (t: number, a: number, b: number) => {
  const v = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return v * v * (3 - 2 * v);
};

export default function LaptopSequence({
  onEnter,
  initialReady = false,
}: LaptopSequenceProps) {
  const [prefersReduced] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  const [elapsed, setElapsed] = useState(() =>
    prefersReduced || initialReady ? TOTAL_SECONDS : 0
  );
  const [diving, setDiving] = useState(false);
  const [diveProgress, setDiveProgress] = useState(0);
  const [runId, setRunId] = useState(0);
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 720,
  }));

  const zoomRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);

  useEffect(() => {
    const onResize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Main 10-second timeline driver
  useEffect(() => {
    if (prefersReduced || initialReady) {
      setElapsed(TOTAL_SECONDS);
      return;
    }

    startRef.current = performance.now();
    setElapsed(0);

    const tick = (now: number) => {
      const sec = Math.min(TOTAL_SECONDS, (now - startRef.current) / 1000);
      setElapsed(sec);
      if (sec < TOTAL_SECONDS) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [runId, prefersReduced, initialReady]);

  const handleSkip = useCallback(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    setElapsed(TOTAL_SECONDS);
  }, []);

  const handleReplay = useCallback(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    setDiving(false);
    setDiveProgress(0);
    setElapsed(0);
    setRunId((n) => n + 1);
  }, []);

  const ready = elapsed >= 9.0;

  const triggerEnter = useCallback(() => {
    if (!ready || diving) return;
    if (prefersReduced) {
      onEnter();
      return;
    }
    setDiving(true);
    const t0 = performance.now();
    const step = (now: number) => {
      const raw = Math.min(1, (now - t0) / DIVE_MS);
      const eased = raw * raw * (3 - 2 * raw);
      setDiveProgress(eased);
      if (raw < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        onEnter();
      }
    };
    rafRef.current = requestAnimationFrame(step);
  }, [ready, diving, prefersReduced, onEnter]);

  // Compute exact 10-second choreographed stages
  const t = elapsed;

  // Stage 1 (1.0s - 2.9s): Side profile enters & holds; fades out 2.8s - 3.6s
  const sideIn = seg(t, 1.0, 2.0);
  const sideOut = seg(t, 2.8, 3.6);
  const sideOpacity = sideIn * (1 - sideOut);
  const sideTranslateY = (1 - sideIn) * 18 - sideOut * 14;
  const sideScale = 0.94 + sideIn * 0.06 + sideOut * 0.06;

  // Stage 2 (2.9s - 3.8s): Closed 3D laptop rig appears exactly as in index(2).html
  const rigOpacity = seg(t, 2.95, 3.65);

  // Stage 3 (3.7s - 5.9s): Lid opens smoothly via exact index(2).html curve
  const open = seg(t, 3.7, 5.9);

  // Stage 4 (5.9s - 7.8s): Boot screen INITIALIZING 0% -> 100%
  const bootVisible = t >= 5.85 && t < 7.85;
  const bootFadeIn = seg(t, 5.85, 6.15);
  const bootFadeOut = 1 - seg(t, 7.6, 7.85);
  const bootOpacity = bootVisible ? bootFadeIn * bootFadeOut : 0;
  const bootK = Math.max(0, Math.min(1, (t - 5.95) / 1.65));
  const bootPercent = Math.round(bootK * 100);

  // Stage 5 (7.65s - 9.0s): Exact diagonal RccTechZ SVG watermark illuminates screen & ambient field
  const watermarkOpacity = seg(t, 7.65, 8.7);

  // Stage 6 (8.9s - 10.0s): "Click here to enter" CTA inside the laptop screen
  const ctaOpacity = seg(t, 8.85, 9.55);

  // Exact index(2).html zoom / rig / lid transforms
  const fallbackW = Math.min(viewport.w * 0.82, 620, viewport.h * 0.9);
  const zoomW = zoomRef.current?.offsetWidth || fallbackW;
  const zoomH = zoomRef.current?.offsetHeight || fallbackW * 0.63;
  const fullScale = Math.max(viewport.w / zoomW, viewport.h / zoomH) * 1.12;
  const baseScaleBoost = viewport.w < 860 ? 0.22 : 0.32;
  const dive = diveProgress;

  const lidRotateX = -90 * (1 - open);
  const rigRotateX = -20 * (1 - dive);
  const zoomY = -zoomH * 0.45 * (1 - open) * (1 - dive);
  const zoomScale =
    (1 + baseScaleBoost * (1 - open)) * (1 + (fullScale - 1) * dive);

  const stageGlowOpacity = seg(t, 2.8, 4.4) * (1 - dive * 0.4);
  const ambientWatermarkOpacity = seg(t, 7.8, 9.5) * 0.35 + dive * 0.65;
  const fadeOutToPortal = seg(dive, 0.72, 1);

  const padLabel =
    t < 5.9
      ? 'OPENING'
      : t < 7.8
        ? 'PLEASE WAIT'
        : t < 8.9
          ? 'RCCTECHZ'
          : 'ENTER →';

  return (
    <section
      className="relative flex h-svh w-full items-center justify-center overflow-hidden bg-black"
      aria-label="RccTechZ introduction sequence"
    >
      {/* Ambient deep watermark backdrop that builds as the laptop finishes booting */}
      <div
        className="rcc-watermark-ambient pointer-events-none fixed inset-0"
        style={{
          opacity: ambientWatermarkOpacity,
          transition: diving ? 'none' : 'opacity 0.2s linear',
        }}
        aria-hidden="true"
      />

      {/* Radial crimson glow behind the laptop rig matching index(2).html */}
      <div
        className="rcc-stage-glow pointer-events-none fixed inset-0"
        style={{ opacity: stageGlowOpacity }}
        aria-hidden="true"
      />

      {/* Subtle hairline stage glow underneath the initial side profile */}
      <div
        className="pointer-events-none fixed left-1/2 top-1/2 h-[2px] w-[min(78vw,680px)] -translate-x-1/2 translate-y-[clamp(24px,4.8vw,46px)] bg-gradient-to-r from-transparent via-[#a44139] to-transparent"
        style={{ opacity: sideOpacity * 0.85 }}
        aria-hidden="true"
      />

      {/* Initial closed laptop side profile from user's attached image */}
      <div
        className="pointer-events-none fixed inset-0 flex items-center justify-center px-6"
        style={{
          opacity: sideOpacity,
          transform: `translate3d(0, ${sideTranslateY}px, 0) scale(${sideScale})`,
          visibility: sideOpacity > 0.005 ? 'visible' : 'hidden',
        }}
        aria-hidden="true"
      >
        <div className="relative w-[min(86vw,740px)] overflow-hidden" style={{ aspectRatio: '100 / 15' }}>
          <img
            src="/assets/aistudio/image_030fc78b.png"
            alt=""
            className="rcc-side-sketch block h-auto w-full max-w-none select-none"
            style={{ transform: 'translateY(-27%)' }}
            draggable={false}
          />
        </div>
      </div>

      {/* Exact 3D laptop rig opening sequence from index(2).html */}
      <div
        ref={zoomRef}
        className="rcc-zoom relative z-10"
        style={{
          opacity: rigOpacity,
          visibility: rigOpacity > 0.005 ? 'visible' : 'hidden',
          transform: `translateY(${zoomY}px) scale(${zoomScale})`,
        }}
      >
        <div className="rcc-laptop">
          <div
            className="rcc-rig"
            style={{ transform: `rotateX(${rigRotateX}deg)` }}
          >
            {/* Keyboard base + interactive trackpad */}
            <div className="rcc-base">
              <span className="rcc-keys" aria-hidden="true" />
              <button
                type="button"
                onClick={triggerEnter}
                disabled={!ready || diving}
                aria-label="Enter RccTechZ"
                className={`rcc-pad ${ready && !diving ? 'rcc-pad-pulse cursor-pointer hover:border-[#fff4dc] hover:bg-[#1a0506]' : 'cursor-default'}`}
              >
                {padLabel}
              </button>
            </div>

            {/* Hinged screen lid */}
            <div
              className="rcc-lid"
              style={{ transform: `rotateX(${lidRotateX}deg)` }}
            >
              <div className="rcc-face rcc-screen relative">
                {/* Pure obsidian backing layer before watermark reveals */}
                <div className="absolute inset-0 bg-[#0e0c0c]" aria-hidden="true" />

                {/* Exact diagonal serif RccTechZ SVG watermark pattern from index(2).html */}
                <div
                  className="rcc-watermark-screen absolute inset-0"
                  style={{ opacity: watermarkOpacity }}
                  aria-hidden="true"
                />

                {/* Soft vignette over watermark so center CTA stays high-contrast */}
                <div
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_62%_58%_at_50%_50%,rgba(0,0,0,0.82),rgba(0,0,0,0.28)_62%,rgba(0,0,0,0.58)_100%)]"
                  style={{ opacity: watermarkOpacity }}
                  aria-hidden="true"
                />

                {/* Boot overlay matching index(2).html */}
                <div
                  className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2.5 text-center"
                  style={{
                    opacity: bootOpacity,
                    visibility: bootOpacity > 0.005 ? 'visible' : 'hidden',
                    fontFamily: 'var(--mono)',
                  }}
                >
                  <span className="text-[11px] font-bold tracking-[0.18em] text-[#eac49d] sm:text-xs">
                    INITIALIZING
                  </span>
                  <strong className="text-3xl font-bold tracking-tight text-white tabular-nums sm:text-4xl">
                    {bootPercent}%
                  </strong>
                  <div className="h-[6px] w-[62%] overflow-hidden rounded-full border border-[#a44139]">
                    <div
                      className="h-full w-full origin-left bg-[#a21217]"
                      style={{ transform: `scaleX(${bootK})` }}
                    />
                  </div>
                </div>

                {/* Final watermarked RccTechZ screen + Click here to enter */}
                <div
                  className="relative z-20 flex h-full w-full flex-col items-center justify-center gap-4 px-5 text-center sm:gap-5"
                  style={{
                    opacity: ctaOpacity * (1 - fadeOutToPortal),
                    visibility: ctaOpacity > 0.01 ? 'visible' : 'hidden',
                    transform: `translateY(${(1 - ctaOpacity) * 14}px)`,
                  }}
                >
                  <img
                    src="/assets/rcctechz-wordmark-dark.png"
                    alt="RccTechZ"
                    className="h-auto w-[min(62%,270px)] select-none drop-shadow-[0_4px_18px_rgba(0,0,0,0.95)]"
                    draggable={false}
                  />

                  <button
                    type="button"
                    onClick={triggerEnter}
                    disabled={!ready || diving}
                    className="group inline-flex cursor-pointer items-center justify-center gap-2.5 rounded-full border border-[#eac49d] bg-[#a21217] px-5 py-2.5 text-xs font-bold tracking-[0.08em] text-[#fff4dc] uppercase shadow-[0_10px_30px_rgba(0,0,0,0.8)] transition-colors duration-200 hover:bg-[#d61217] sm:px-7 sm:py-3 sm:text-sm"
                    style={{ fontFamily: 'var(--mono)' }}
                  >
                    <span className="whitespace-nowrap">Click here to enter</span>
                    <ArrowRight
                      className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </div>

              {/* Back face of the lid (shown when tilted/closed) carrying the exact club emblem */}
              <div className="rcc-face rcc-back">
                <img
                  src="/assets/rcctechz-logo.png"
                  alt=""
                  className="w-[22%] select-none opacity-95"
                  draggable={false}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Seamless crimson-to-black crossfade during the final dive frames */}
      <div
        className="pointer-events-none fixed inset-0 z-30 bg-[#0e0c0c]"
        style={{ opacity: fadeOutToPortal }}
        aria-hidden="true"
      />

      {/* Quiet playback controls in the bottom corner */}
      <div
        className="fixed bottom-6 right-6 z-40 flex items-center gap-3"
        style={{ opacity: diving ? 0 : 1, transition: 'opacity 0.25s ease' }}
      >
        {t < TOTAL_SECONDS ? (
          <button
            type="button"
            onClick={handleSkip}
            className="inline-flex cursor-pointer items-center whitespace-nowrap rounded-full border border-[#a44139]/70 bg-black/70 px-4 py-1.5 text-xs font-medium tracking-[0.08em] text-[#eac49d] uppercase backdrop-blur-sm transition-colors hover:border-[#f9e5c4] hover:text-[#fff4dc]"
            style={{ fontFamily: 'var(--mono)' }}
          >
            Skip intro
          </button>
        ) : (
          <button
            type="button"
            onClick={handleReplay}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-[#a44139]/70 bg-black/70 px-4 py-1.5 text-xs font-medium tracking-[0.08em] text-[#eac49d] uppercase backdrop-blur-sm transition-colors hover:border-[#f9e5c4] hover:text-[#fff4dc]"
            style={{ fontFamily: 'var(--mono)' }}
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Replay intro</span>
          </button>
        )}
      </div>
    </section>
  );
}
