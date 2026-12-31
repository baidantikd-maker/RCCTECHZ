'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

type Pt = [number, number];

// 1 start point + 6 cubic Bezier segments = 19 points
// Wide upward-arching marquee ribbon inspired by the Two26 Studio scrolling band
const BAND_PTS: Pt[] = [
  [-260, 505],
  [-180, 462], [-90, 420], [0, 385],
  [80, 352], [170, 318], [260, 295],
  [330, 278], [400, 266], [470, 258],
  [540, 250], [610, 245], [680, 245],
  [790, 245], [900, 253], [1000, 265],
  [1100, 277], [1200, 292], [1300, 310],
];

// Single continuous folded ribbon forming lowercase "ab" (a bowl left, tall b ascender + bowl right)
const AB_PTS: Pt[] = [
  [186, 212],
  [324, 134], [444, 206], [424, 348],
  [406, 488], [192, 496], [176, 362],
  [162, 244], [390, 270], [512, 118],
  [528, 100], [538, 198], [538, 360],
  [538, 482], [816, 498], [824, 348],
  [832, 204], [602, 196], [538, 304],
];

const PHRASE_UNIT = 'CODE • INNOVATE • REPEAT • ';
const MARQUEE_TEXT = PHRASE_UNIT.repeat(14);

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smoothstep = (v: number) => {
  const c = clamp01(v);
  return c * c * (3 - 2 * c);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function buildRibbonPath(t: number): string {
  const p = BAND_PTS.map((pt, i): Pt => [
    lerp(pt[0], AB_PTS[i][0], t),
    lerp(pt[1], AB_PTS[i][1], t),
  ]);
  const f = (n: number) => n.toFixed(1);
  return [
    `M ${f(p[0][0])},${f(p[0][1])}`,
    `C ${f(p[1][0])},${f(p[1][1])} ${f(p[2][0])},${f(p[2][1])} ${f(p[3][0])},${f(p[3][1])}`,
    `C ${f(p[4][0])},${f(p[4][1])} ${f(p[5][0])},${f(p[5][1])} ${f(p[6][0])},${f(p[6][1])}`,
    `C ${f(p[7][0])},${f(p[7][1])} ${f(p[8][0])},${f(p[8][1])} ${f(p[9][0])},${f(p[9][1])}`,
    `C ${f(p[10][0])},${f(p[10][1])} ${f(p[11][0])},${f(p[11][1])} ${f(p[12][0])},${f(p[12][1])}`,
    `C ${f(p[13][0])},${f(p[13][1])} ${f(p[14][0])},${f(p[14][1])} ${f(p[15][0])},${f(p[15][1])}`,
    `C ${f(p[16][0])},${f(p[16][1])} ${f(p[17][0])},${f(p[17][1])} ${f(p[18][0])},${f(p[18][1])}`,
  ].join(' ');
}

// Secondary over/under fold accents fading in as the ribbon wraps into "ab"
const OVERLAP_A_SHADOW = 'M 192,312 C 218,250 322,232 418,274';
const OVERLAP_B_SHADOW = 'M 516,256 C 534,292 544,326 558,360';
const OVERLAP_STEM_HIGHLIGHT = 'M 526,158 C 534,208 538,262 538,334';

export default function RibbonBand() {
  const sectionRef = useRef<HTMLElement>(null);
  const defPathRef = useRef<SVGPathElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const shadowRef = useRef<SVGPathElement>(null);
  const borderRef = useRef<SVGPathElement>(null);
  const hitRef = useRef<SVGPathElement>(null);
  const textPathRef = useRef<SVGTextPathElement>(null);
  const textRef = useRef<SVGTextElement>(null);
  const measureRef = useRef<SVGTextElement>(null);
  const foldLayerRef = useRef<SVGGElement>(null);
  const captionRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const wordRef = useRef<SVGGElement>(null);
  const restRef = useRef<SVGGElement>(null);
  const restTextRef = useRef<SVGTextPathElement>(null);

  const [isCream, setIsCream] = useState(false);

  const toggleBandTheme = useCallback(() => {
    setIsCream((prev) => !prev);
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleBandTheme();
      }
    },
    [toggleBandTheme]
  );

  // Drive both seamless continuous marquee flow and scroll-linked wrap into "ab"
  useEffect(() => {
    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    let rafId = 0;
    let phase = 0;
    let currentWrap = prefersReduced ? 1 : 0;
    let targetWrap = prefersReduced ? 1 : 0;
    let lastTime = performance.now();

    const readScrollProgress = () => {
      const el = sectionRef.current;
      if (!el) return 0;
      const rect = el.getBoundingClientRect();
      const travel = Math.max(1, el.offsetHeight - window.innerHeight);
      const raw = clamp01(-rect.top / travel);
      // Hold as sweeping marquee band first (0 -> 0.22), then smoothly wrap into "ab" (0.22 -> 0.84)
      return smoothstep((raw - 0.22) / 0.62);
    };

    const applyGeometry = (w: number, normPhase: number) => {
      const d = buildRibbonPath(w);
      const strokeW = lerp(102, 62, w);
      const borderW = strokeW + lerp(4, 3, w);
      const fontSize = lerp(35, 19, w);
      const foldOpacity = smoothstep((w - 0.45) / 0.4);
      const captionOpacity = smoothstep((w - 0.78) / 0.22);

      if (defPathRef.current) {
        defPathRef.current.setAttribute('d', d);
      }
      if (pathRef.current) {
        pathRef.current.setAttribute('d', d);
        pathRef.current.setAttribute('stroke-width', strokeW.toFixed(1));
      }
      if (borderRef.current) {
        borderRef.current.setAttribute('d', d);
        borderRef.current.setAttribute('stroke-width', borderW.toFixed(1));
      }
      if (shadowRef.current) {
        shadowRef.current.setAttribute('d', d);
        shadowRef.current.setAttribute('stroke-width', (strokeW + 8).toFixed(1));
      }
      if (hitRef.current) {
        hitRef.current.setAttribute('d', d);
        hitRef.current.setAttribute('stroke-width', (strokeW + 34).toFixed(1));
      }
      if (textRef.current) {
        textRef.current.setAttribute('font-size', fontSize.toFixed(1));
      }
      if (measureRef.current) {
        measureRef.current.setAttribute('font-size', fontSize.toFixed(1));
      }
      if (textPathRef.current) {
        const measured = measureRef.current?.getComputedTextLength() || 0;
        const unitLen = measured > 10 ? measured : fontSize * 9.8;
        restTextRef.current?.setAttribute('startOffset', `${(-normPhase * unitLen).toFixed(1)}px`);
        textPathRef.current.setAttribute(
          'startOffset',
          `${(-normPhase * unitLen).toFixed(1)}px`
        );
      }
      if (foldLayerRef.current) {
        foldLayerRef.current.style.opacity = foldOpacity.toFixed(3);
      }
      // Once "ab" has formed, move it aside and bring in the About text
      const shift = smoothstep((w - 0.6) / 0.4);
      // Shrink and shift "ab" to make room for "out" and "Us"
      const k = 1 - 0.28 * shift;
      wordRef.current?.setAttribute(
        'transform',
        `translate(${(-62 * shift).toFixed(1)} ${(8 * shift).toFixed(1)}) scale(${k.toFixed(3)})`
      );
      if (restRef.current) {
        restRef.current.style.opacity = captionOpacity.toFixed(3);
      }
      if (captionRef.current) {
        captionRef.current.style.opacity = captionOpacity.toFixed(3);
        captionRef.current.style.transform = `translateY(${((1 - captionOpacity) * 16).toFixed(1)}px)`;
      }
    };

    const onScroll = () => {
      if (!prefersReduced) {
        targetWrap = readScrollProgress();
      }
    };

    targetWrap = prefersReduced ? 1 : readScrollProgress();
    currentWrap = targetWrap;
    applyGeometry(currentWrap, 0);

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!prefersReduced) {
        const unit = measureRef.current?.getComputedTextLength() || 500;
        const cyclesPerSec = 60 / unit;
        phase = (phase + dt * cyclesPerSec) % 1;
        currentWrap += (targetWrap - currentWrap) * Math.min(1, dt * 8.5);
        applyGeometry(currentWrap, phase);
        rafId = requestAnimationFrame(tick);
      }
    };

    if (!prefersReduced) {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  // Keep the ribbon band colors fixed (black band, white writing); only the background toggles black <-> cream
  const bandFill = '#0e0c0c';
  const bandBorder = '#eac49d';
  const textFill = '#ffffff';
  const foldShadow = 'rgba(0, 0, 0, 0.72)';
  const underHighlight = 'rgba(42, 34, 34, 0.95)';

  return (
    <section
      id="band-section"
      ref={sectionRef}
      aria-label="Code, innovate, repeat interactive band"
      className={`relative h-[230svh] w-full transition-colors duration-300 ${isCream ? 'bg-[#f9e5c4]' : 'bg-black'}`}
    >
      {/* Maroon RccTechZ logomark watermarked across the moving band stage — tap anywhere to toggle black/cream background */}
      <div
        role="button"
        tabIndex={0}
        aria-pressed={isCream}
        aria-label={
          isCream
            ? 'Switch band background to black'
            : 'Switch band background to cream'
        }
        onClick={toggleBandTheme}
        onKeyDown={handleKeyDown}
        className={`rcc-watermark-panel ${isCream ? 'day' : ''} sticky top-0 flex h-svh w-full cursor-pointer flex-col items-center justify-center overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#f9e5c4]`}
      >
        {/* Subtle depth vignette so the moving band reads cleanly against the maroon watermark */}
        <div
          className={`pointer-events-none absolute inset-0 transition-opacity duration-300 ${
            isCream
              ? 'bg-[radial-gradient(ellipse_70%_58%_at_50%_50%,rgba(249,229,196,0.28),rgba(249,229,196,0.06)_65%,rgba(164,65,57,0.18)_100%)]'
              : 'bg-[radial-gradient(ellipse_70%_58%_at_50%_50%,rgba(0,0,0,0.42),rgba(0,0,0,0.1)_65%,rgba(0,0,0,0.58)_100%)]'
          }`}
          aria-hidden="true"
        />

        <div ref={stageRef} className="rcc-ab-stage relative z-10 flex w-full items-center justify-center">
          <svg
            viewBox="0 0 1000 620"
            className="h-auto w-full max-w-[1360px] overflow-visible select-none"
            role="img"
            aria-label="Interactive moving ribbon reading Code, Innovate, Repeat, spelling About Us as you scroll"
          >
            <defs>
              <path
                ref={defPathRef}
                id="rcc-ab-ribbon-path"
                d={buildRibbonPath(0)}
              />
            </defs>

            {/* Hidden unit-width probe for gap-free, overlap-free seamless textPath marquee */}
            <text
              ref={measureRef}
              visibility="hidden"
              fontSize="35"
              fontWeight="800"
              letterSpacing="0.08em"
              className="pointer-events-none uppercase"
              style={{
                fontFamily: '"Montserrat", "Space Grotesk", sans-serif',
              }}
              aria-hidden="true"
            >
              {PHRASE_UNIT}
            </text>

            <g ref={wordRef}>
            {/* Soft drop shadow underneath the ribbon */}
            <path
              ref={shadowRef}
              d={buildRibbonPath(0)}
              fill="none"
              stroke="rgba(0, 0, 0, 0.65)"
              strokeWidth="110"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ transform: 'translate(0px, 14px)', filter: 'blur(12px)' }}
            />

            {/* Crisp hairline outer rim so the black band stands out cleanly over the maroon watermark */}
            <path
              ref={borderRef}
              d={buildRibbonPath(0)}
              fill="none"
              stroke={bandBorder}
              strokeWidth="106"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{
                transition: 'stroke 0.3s ease',
                opacity: isCream ? 0.9 : 0.58,
              }}
            />

            {/* Primary band ribbon surface */}
            <path
              ref={pathRef}
              d={buildRibbonPath(0)}
              fill="none"
              stroke={bandFill}
              strokeWidth="102"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ transition: 'stroke 0.3s ease' }}
            />

            {/* Folded-ribbon depth overlaps fading in when wrapped into "ab" */}
            <g
              ref={foldLayerRef}
              className="pointer-events-none"
              style={{ opacity: 0 }}
              aria-hidden="true"
            >
              <path
                d={OVERLAP_A_SHADOW}
                fill="none"
                stroke={foldShadow}
                strokeWidth="66"
                strokeLinecap="round"
                style={{ filter: 'blur(8px)', opacity: 0.45 }}
              />
              <path
                d={OVERLAP_B_SHADOW}
                fill="none"
                stroke={foldShadow}
                strokeWidth="64"
                strokeLinecap="round"
                style={{ filter: 'blur(8px)', opacity: 0.48 }}
              />
              <path
                d={OVERLAP_STEM_HIGHLIGHT}
                fill="none"
                stroke={underHighlight}
                strokeWidth="16"
                strokeLinecap="round"
                style={{ opacity: 0.2 }}
              />
            </g>

            {/* Continuous scrolling text riding along the ribbon curve */}
            <text
              ref={textRef}
              fill={textFill}
              fontSize="35"
              fontWeight="800"
              letterSpacing="0.08em"
              dominantBaseline="central"
              className="pointer-events-none uppercase"
              style={{
                fontFamily: '"Montserrat", "Space Grotesk", sans-serif',
                transition: 'fill 0.3s ease',
              }}
            >
              <textPath
                ref={textPathRef}
                href="#rcc-ab-ribbon-path"
                startOffset="0px"
                method="align"
              >
                {MARQUEE_TEXT}
              </textPath>
            </text>

            {/* "out" completes "about", with "Us" underneath, in the same ribbon */}
            <g ref={restRef} className="pointer-events-none" style={{ opacity: 0 }} fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path id="rcc-out-us-path" stroke={bandBorder} strokeWidth="65" d="M975 300C1070 300 1070 470 975 470S880 300 975 300Z M1115 310V410C1115 490 1220 490 1220 410V310 M1320 220V420C1320 475 1355 485 1395 460 M1285 310H1375 M660 575V665C660 750 775 750 775 665V575 M945 590C905 555 845 575 855 620C865 660 950 645 950 695C950 740 875 745 845 710" />
              <path stroke={bandFill} strokeWidth="62" d="M975 300C1070 300 1070 470 975 470S880 300 975 300Z M1115 310V410C1115 490 1220 490 1220 410V310 M1320 220V420C1320 475 1355 485 1395 460 M1285 310H1375 M660 575V665C660 750 775 750 775 665V575 M945 590C905 555 845 575 855 620C865 660 950 645 950 695C950 740 875 745 845 710" />
              <text fontSize="19" fontWeight="800" letterSpacing="0.08em" fill="#fff" stroke="none" dominantBaseline="central" style={{ fontFamily: '"Montserrat", "Space Grotesk", sans-serif' }}>
                <textPath ref={restTextRef} href="#rcc-out-us-path">{MARQUEE_TEXT}</textPath>
              </text>
            </g>

            {/* Pointer-events kept clean since the full band screen toggles on tap */}
            <path
              ref={hitRef}
              d={buildRibbonPath(0)}
              fill="none"
              stroke="transparent"
              strokeWidth="136"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="pointer-events-none"
              aria-hidden="true"
            />
            </g>
          </svg>
        </div>

        {/* Minimal settled caption beneath the wrapped "ab" monogram */}
        <div
          ref={captionRef}
          className="pointer-events-none absolute bottom-10 z-10 rounded-full bg-black/80 px-4 py-1.5 text-center text-xs font-bold tracking-[0.18em] text-[#eac49d] uppercase sm:bottom-12"
          style={{ fontFamily: '"Montserrat", system-ui, sans-serif', opacity: 0 }}
        >
          Tap screen to invert
        </div>
      </div>
    </section>
  );
}
