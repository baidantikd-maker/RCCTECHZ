'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown } from 'lucide-react';
import RibbonBand from './RibbonBand';

const COLORS = {
  cream: '#f9e5c4',
  sand: '#eac49d',
  tan: '#d9a780',
  red: '#a21217',
  crimson: '#680d0f',
  maroon: '#2b0a0b',
  black: '#0e0c0c',
};

export default function EnteredPortal() {
  const [portalEntered, setPortalEntered] = useState(false);
  // Static scroll-lock until the user splits </RT/>
  const [rtSplitting, setRtSplitting] = useState(false);
  const [rtUnlocked, setRtUnlocked] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const splitTimerRef = useRef<number | null>(null);
  const hasReachedBandRef = useRef(false);
  const returningRef = useRef(false);

  const [cream, setCream] = useState(false);

  // Entry fade-in
  useEffect(() => {
    const id = requestAnimationFrame(() => setPortalEntered(true));
    return () => cancelAnimationFrame(id);
  }, []);

  // Keep page completely static at the hero until the user splits </RT/>
  useEffect(() => {
    if (!rtUnlocked) {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      const prevOverflow = document.body.style.overflow;
      const prevHtmlOverflow = document.documentElement.style.overflow;
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prevOverflow;
        document.documentElement.style.overflow = prevHtmlOverflow;
      };
    }
    document.body.style.overflow = '';
    document.documentElement.style.overflow = '';
    return undefined;
  }, [rtUnlocked]);

  useEffect(() => {
    return () => {
      if (splitTimerRef.current !== null) {
        window.clearTimeout(splitTimerRef.current);
      }
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    };
  }, []);

  const rejoinRT = useCallback(() => {
    if (splitTimerRef.current !== null) {
      window.clearTimeout(splitTimerRef.current);
      splitTimerRef.current = null;
    }
    hasReachedBandRef.current = false;
    returningRef.current = true;
    setRtSplitting(false);
    setRtUnlocked(false);
    window.setTimeout(() => {
      returningRef.current = false;
    }, 300);
  }, []);

  const handleReturnHome = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>) => {
      if (!rtUnlocked && !rtSplitting) return;
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      window.setTimeout(() => {
        rejoinRT();
      }, 120);
    },
    [rtUnlocked, rtSplitting, rejoinRT]
  );

  // When scrolled back up to the hero after visiting the band, glide </R and T/> together again
  useEffect(() => {
    if (!rtUnlocked) return;

    const onScroll = () => {
      if (returningRef.current) return;
      const heroH = heroRef.current?.offsetHeight ?? window.innerHeight;
      if (window.scrollY > heroH * 0.45) {
        hasReachedBandRef.current = true;
      } else if (hasReachedBandRef.current && window.scrollY <= 80) {
        rejoinRT();
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [rtUnlocked, rejoinRT]);

  const handleSplitRT = useCallback(() => {
    if (rtSplitting || rtUnlocked) return;
    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    hasReachedBandRef.current = false;
    setRtSplitting(true);

    const revealBand = () => {
      setRtUnlocked(true);
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
      requestAnimationFrame(() => {
        const bandEl = document.getElementById('band-section');
        if (bandEl) {
          bandEl.scrollIntoView({
            behavior: prefersReduced ? 'auto' : 'smooth',
            block: 'start',
          });
        }
      });
    };

    if (prefersReduced) {
      revealBand();
    } else {
      splitTimerRef.current = window.setTimeout(revealBand, 620);
    }
  }, [rtSplitting, rtUnlocked]);

  // Effortlessly trigger the </RT/> split as soon as the user scrolls down with wheel, touch, or keys
  useEffect(() => {
    if (rtUnlocked || rtSplitting) return;

    let touchStartY = 0;

    const onWheel = (e: WheelEvent) => {
      if (e.deltaY > 4) {
        e.preventDefault();
        handleSplitRT();
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      touchStartY = e.touches[0]?.clientY ?? 0;
    };

    const onTouchMove = (e: TouchEvent) => {
      const currentY = e.touches[0]?.clientY ?? touchStartY;
      if (touchStartY - currentY > 18) {
        e.preventDefault();
        handleSplitRT();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        e.preventDefault();
        handleSplitRT();
      } else if (
        e.key === ' ' &&
        !target?.closest('button, a, input, textarea, select')
      ) {
        e.preventDefault();
        handleSplitRT();
      }
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [rtUnlocked, rtSplitting, handleSplitRT]);

  // Flowing layered wave canvas matching index(2).html verbatim
  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const drawWaves = (t: number) => {
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      if (cv.width !== Math.round(w * dpr)) {
        cv.width = Math.round(w * dpr);
        cv.height = Math.round(h * dpr);
      }
      const ctx = cv.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = COLORS.cream;
      ctx.fillRect(0, 0, w, h);

      const narrow = w < 860;
      const layers: [string, number, number, number][] = [
        [COLORS.sand, -0.4, 0.12, 0],
        [COLORS.cream, -0.34, 0.2, 1.1],
        [COLORS.tan, -0.28, 0.28, 4.2],
        [COLORS.red, -0.2, 0.36, 3.1],
        [COLORS.sand, -0.14, 0.46, 5],
        [COLORS.red, -0.08, 0.52, 0.6],
        [COLORS.crimson, 0, 0.66, 2.4],
        [COLORS.maroon, 0.1, 0.78, 4],
        [COLORS.black, 0.22, 0.92, 1.7],
      ];

      layers.forEach(([col, a0, b0, p], i) => {
        const a = narrow ? 0.03 + i * 0.036 : a0;
        const b = narrow ? a - 0.04 : b0;
        const yAt = (u: number) => {
          const s = narrow ? u : Math.max(0, (u - 0.34) / 0.66);
          return (
            h * (a + (b - a) * s * s * (3 - 2 * s)) +
            Math.sin(u * 7 + p + t) * h * 0.035 +
            Math.sin(u * 15 + p * 2 - t * 0.6) * h * 0.012
          );
        };
        const line = (off: number, wob: number) => {
          for (let k = 0; k <= 80; k++) {
            const u = k / 80;
            const v = yAt(u) + off + Math.sin(u * 11 + wob + t) * off * 0.12;
            if (k === 0) ctx.moveTo(0, v);
            else ctx.lineTo(u * w, v);
          }
        };

        ctx.beginPath();
        line(0, 0);
        ctx.lineTo(w, h + 200);
        ctx.lineTo(0, h + 200);
        ctx.fillStyle = col;
        ctx.fill();

        ctx.lineWidth = 1;
        ctx.strokeStyle =
          col === COLORS.cream || col === COLORS.sand || col === COLORS.tan
            ? 'rgba(164,65,57,.18)'
            : 'rgba(249,229,196,.09)';
        for (let n = 1; n < 12; n++) {
          ctx.beginPath();
          line(n * 7, i + n * 0.12);
          ctx.stroke();
        }
      });
    };

    let rafId = 0;
    let last = 0;
    let seen = true;
    const io = new IntersectionObserver((entries) => {
      seen = entries[0]?.isIntersecting ?? true;
    });
    io.observe(cv);

    const onResize = () => drawWaves(last / 2600);
    window.addEventListener('resize', onResize);
    drawWaves(0);

    if (!prefersReduced) {
      const loop = (ms: number) => {
        if (seen && ms - last > 33) {
          last = ms;
          drawWaves(ms / 2600);
        }
        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <div
      className="min-h-screen w-full bg-[#0e0c0c] text-[#fff4dc] transition-opacity duration-500"
      style={{ opacity: portalEntered ? 1 : 0 }}
    >
      {/* Quiet floating Home pill only after leaving the framed hero box */}
      {rtUnlocked && (
        <a
          href="#home"
          onClick={handleReturnHome}
          className="fixed left-5 top-5 z-40 inline-flex items-center gap-2 border border-[#f9e5c4]/25 bg-[#0e0c0c]/82 px-3.5 py-2 text-[11px] font-bold tracking-[0.14em] text-[#fff4dc] uppercase backdrop-blur-md transition-colors hover:border-[#f9e5c4]/60 hover:bg-[#0e0c0c]"
          style={{ fontFamily: '"Montserrat", system-ui, sans-serif' }}
        >
          <img
            src="/assets/rcctechz-logo.png"
            alt=""
            className="h-4 w-auto"
            draggable={false}
          />
          <span className="whitespace-nowrap">Home</span>
        </a>
      )}

      {/* Hero section: prescribed flowing wave canvas behind a separate framed hero box */}
      <header ref={heroRef} id="home" className="rcc-hero-header"
        data-cream={cream}
        onClick={(e) => {
          if (!(e.target as HTMLElement).closest('a, button')) setCream((c) => !c);
        }}
      >
        <canvas ref={canvasRef} className="rcc-hero-scene" aria-hidden="true" />

        <div className="rcc-hero-box">
          {/* Clipped interior backdrop so rounded corners stay crisp without clipping the </RT/> split */}
          <div className="rcc-hero-box-bg" aria-hidden="true">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <span key={n} className={`rcc-bubble rcc-bubble-${n}`} />
            ))}
          </div>
          <button type="button" className="rcc-tone" aria-pressed={cream} onClick={() => setCream((c) => !c)}>
            {cream ? 'Dark' : 'Light'}
          </button>

          {/* Top navigation bar inside the hero box (exact 3-zone layout) */}
          <nav
            aria-label="Main navigation"
            className="relative z-10 flex items-center justify-between gap-6 px-5 py-4 sm:px-8 sm:py-5"
          >
            <a
              href="#home"
              onClick={handleReturnHome}
              className="flex shrink-0 items-center gap-2.5 text-lg font-bold tracking-tight text-[#fff4dc]"
              style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
            >
              <img
                src={cream ? '/assets/rcctechz-logo-cream.png' : '/assets/rcctechz-logo.png'}
                alt=""
                className="h-6 w-auto"
                draggable={false}
              />
              <span className="whitespace-nowrap">RccTechZ</span>
            </a>

            <div className="hidden items-center gap-7 sm:flex">
              <a
                href="#home"
                onClick={handleReturnHome}
                className="whitespace-nowrap shrink-0 text-xs font-semibold tracking-[0.12em] text-[#eac49d] uppercase transition-colors hover:text-[#fff4dc]"
                style={{ fontFamily: '"Montserrat", system-ui, sans-serif' }}
              >
                Home
              </a>
              <a
                href="#band-section"
                onClick={(e) => {
                  if (!rtUnlocked) {
                    e.preventDefault();
                    handleSplitRT();
                  }
                }}
                className="whitespace-nowrap shrink-0 text-xs font-semibold tracking-[0.12em] text-[#eac49d] uppercase transition-colors hover:text-[#fff4dc]"
                style={{ fontFamily: '"Montserrat", system-ui, sans-serif' }}
              >
                Explore
              </a>
            </div>

            <a
              href="#band-section"
              onClick={(e) => {
                if (!rtUnlocked) {
                  e.preventDefault();
                  handleSplitRT();
                }
              }}
              className="rcc-hero-btn solid shrink-0"
            >
              JOIN US
            </a>
          </nav>

          {/* Main hero stage inside the seamless frame */}
          <div className="relative z-10 flex flex-1 flex-col items-center justify-between px-5 pb-6 pt-5 text-center sm:px-10 sm:pb-8 sm:pt-7">
            {/* Top metadata row */}
            <div className="rcc-hero-meta-row w-full">
              <div className="text-left">
                <span>RCCTECHZ</span>
                <span aria-hidden="true" className="mx-1.5 opacity-55">
                  /
                </span>
                <span>RCCIIT</span>
              </div>
              <div className="text-right">
                <div>STUDENT TECH COMMUNITY</div>
                <div className="text-[#eac49d]/80">
                  LEARN &middot; BUILD &middot; SHARE
                </div>
              </div>
            </div>

            {/* Center focal anchor: RT emblem + 3D extruded RccTechZ wordmark */}
            <div className="my-auto flex flex-col items-center justify-center py-6 sm:py-8">
              <img
                src={cream ? '/assets/rcctechz-logo-cream.png' : '/assets/rcctechz-logo.png'}
                alt="RccTechZ"
                className="rcc-hero-logo select-none"
                draggable={false}
              />
              <h1 className="rcc-hero-h1">
                <div className="rcc-type3d">
                  <img
                    src={cream ? '/assets/rcctechz-wordmark-light.png' : '/assets/rcctechz-wordmark-dark.png'}
                    alt="RccTechZ"
                    className="relative"
                    style={{ opacity: 0.92 }}
                    draggable={false}
                  />
                  {Array.from({ length: 7 }, (_, idx) => {
                    const depth = idx + 1;
                    return (
                      <img
                        key={depth}
                        src={cream ? '/assets/rcctechz-wordmark-light.png' : '/assets/rcctechz-wordmark-dark.png'}
                        alt=""
                        aria-hidden="true"
                        draggable={false}
                        style={{
                          transform: `translateZ(${-depth * 2}px)`,
                          opacity: Number((0.3 * (1 - depth / 10)).toFixed(2)),
                        }}
                      />
                    );
                  })}
                </div>
              </h1>
            </div>

            {/* Center-aligned editorial headline, lead copy, and </RT/> split gate */}
            <div className="flex flex-col items-center justify-center gap-5 pb-6 text-center">
              <div className="flex max-w-2xl flex-col items-center text-center">
                <h3 className="rcc-hero-h3">
                  {'Exploring tech and its fields'.split(' ').map((w, i) => (
                    <span key={i}>
                      <span className="rcc-rise" style={{ animationDelay: `${0.3 + i * 0.12}s` }}>{w}</span>{' '}
                    </span>
                  ))}
                </h3>
                <p className="rcc-hero-lead">
                  A student community where curious people learn, build and share. Pick a field, find your team and ship something real.
                </p>
              </div>

              <div className="rcc-rt-gate">
                <button
                  type="button"
                  onClick={handleSplitRT}
                  aria-label="Split RT to unlock and scroll down to the band"
                  className="rcc-rt-split"
                >
                  <span
                    className={`rcc-rt-half rcc-rt-half-left ${rtSplitting || rtUnlocked ? 'is-split' : ''}`}
                  >
                    <span className="rcc-rt-black">&lt;/</span>
                    <span className="text-[#fff4dc]">R</span>
                  </span>
                  <span
                    className={`rcc-rt-half rcc-rt-half-right ${rtSplitting || rtUnlocked ? 'is-split' : ''}`}
                  >
                    <span className="text-[#d61217]">T</span>
                    <span className="rcc-rt-black">/&gt;</span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleSplitRT}
                  className="rcc-split-cue"
                  style={{
                    opacity: rtSplitting || rtUnlocked ? 0 : 1,
                    pointerEvents: rtSplitting || rtUnlocked ? 'none' : 'auto',
                  }}
                >
                  <span>{cream ? 'Tap the screen, split & scroll here' : 'Split & scroll here'}</span>
                  <ArrowDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Bottom hairline divider + centered CTA / descriptor strip */}
            <div className="rcc-hero-foot">
              <div className="rcc-hero-btns">
                <a
                  className="rcc-hero-btn solid"
                  href="#band-section"
                  onClick={(e) => {
                    if (!rtUnlocked) {
                      e.preventDefault();
                      handleSplitRT();
                    }
                  }}
                >
                  ABOUT US
                </a>
                <a
                  className="rcc-hero-btn ghost"
                  href="#band-section"
                  onClick={(e) => {
                    if (!rtUnlocked) {
                      e.preventDefault();
                      handleSplitRT();
                    }
                  }}
                >
                  JOIN US
                </a>
              </div>

              <div className="rcc-hero-foot-meta">
                <div>CODE / INNOVATE / REPEAT</div>
                <div className="text-[#eac49d]/85">
                  Split the mark or scroll down to explore the band.
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Scroll-driven interactive marquee band that toggles Black/White <-> Cream/Black and wraps into "ab" */}
      <RibbonBand />
    </div>
  );
}
