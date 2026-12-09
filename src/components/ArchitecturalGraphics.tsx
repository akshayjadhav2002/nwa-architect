import React, { useEffect, useRef, useState } from 'react';
import { motion, useInView, useScroll, useSpring } from 'motion/react';

/**
 * Top architectural scale-rule progress bar reflecting scroll position.
 */
export const ScrollProgressBeam: React.FC = () => {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 h-[2px] bg-[#a33e00] origin-left z-[60] pointer-events-none"
      style={{ scaleX }}
    />
  );
};

/**
 * Architectural drafting registration corner ticks (+) or L-brackets.
 */
export const BlueprintCorners: React.FC<{
  color?: string;
  size?: number;
  className?: string;
}> = ({ color = 'rgba(255,255,255,0.45)', size = 12, className = '' }) => {
  const s = `${size}px`;
  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-0 ${className}`}>
      <span
        className="absolute top-3 left-3 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:translate-y-0.5"
        style={{ width: s, height: s, borderTop: `1px solid ${color}`, borderLeft: `1px solid ${color}` }}
      />
      <span
        className="absolute top-3 right-3 transition-transform duration-300 group-hover:-translate-x-0.5 group-hover:translate-y-0.5"
        style={{ width: s, height: s, borderTop: `1px solid ${color}`, borderRight: `1px solid ${color}` }}
      />
      <span
        className="absolute bottom-3 left-3 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
        style={{ width: s, height: s, borderBottom: `1px solid ${color}`, borderLeft: `1px solid ${color}` }}
      />
      <span
        className="absolute bottom-3 right-3 transition-transform duration-300 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5"
        style={{ width: s, height: s, borderBottom: `1px solid ${color}`, borderRight: `1px solid ${color}` }}
      />
    </div>
  );
};

/**
 * Animated numeric metric display with tabular figures.
 */
export const AnimatedMetricValue: React.FC<{
  target: number;
  suffix?: string;
  duration?: number;
}> = ({ target, suffix = '', duration = 1200 }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.5 });
  const [displayValue, setDisplayValue] = useState<number>(target);

  useEffect(() => {
    if (!isInView) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setDisplayValue(target);
      return;
    }

    const startVal = target > 1900 ? target - 24 : 0;
    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(startVal + (target - startVal) * eased);
      setDisplayValue(current);
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [isInView, target, duration]);

  return (
    <span ref={ref} className="tabular-nums">
      {displayValue}
      {suffix}
    </span>
  );
};

/**
 * Interactive SVG Architectural Elevation & Construction Section Canvas.
 * Dynamically draws CAD-style architectural geometry & structural lines per phase.
 */
export const ArchitecturalBlueprintCanvas: React.FC<{
  phaseIndex: number;
}> = ({ phaseIndex }) => {
  const strokeEase = [0.16, 1, 0.3, 1] as const;

  return (
    <div className="relative w-full h-full bg-[#121415] arch-blueprint-grid-dark overflow-hidden flex flex-col justify-between p-5 sm:p-6 select-none">
      {/* Top Datum Axis Labels */}
      <div className="flex items-center justify-between text-[10px] font-mono text-white/50 tracking-widest border-b border-white/10 pb-2.5">
        <span>SECTION A-A · ELEVATION SCALE 1:100</span>
        <span className="text-amber-400/90 tabular-nums">
          STAGE 0{phaseIndex + 1} / 04
        </span>
      </div>

      {/* Animated CAD SVG Drawing */}
      <div className="relative flex-1 flex items-center justify-center py-4">
        <svg
          viewBox="0 0 640 340"
          className="w-full h-full max-h-[300px]"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-label="Architectural elevation and structural blueprint drawing"
        >
          {/* Vertical Structural Column Grid Axis Lines (A, B, C, D) */}
          {[110, 250, 390, 530].map((x, idx) => (
            <g key={`axis-${idx}`}>
              <motion.line
                x1={x}
                y1={28}
                x2={x}
                y2={308}
                stroke="rgba(255,255,255,0.14)"
                strokeWidth="1"
                strokeDasharray="4 4"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.7, delay: idx * 0.08, ease: strokeEase }}
              />
              <circle cx={x} cy={18} r="9" stroke="rgba(255,255,255,0.28)" strokeWidth="1" />
              <text
                x={x}
                y={21.5}
                textAnchor="middle"
                fill="rgba(255,255,255,0.55)"
                fontSize="9"
                fontFamily="JetBrains Mono, monospace"
              >
                {String.fromCharCode(65 + idx)}
              </text>
            </g>
          ))}

          {/* Horizontal Ground & Slab Datum Lines */}
          {[
            { y: 285, label: 'GL +0.00' },
            { y: 215, label: 'FFL +3.60' },
            { y: 145, label: 'LVL +7.20' },
            { y: 78, label: 'ROOF +10.80' },
          ].map((lvl, idx) => (
            <g key={`lvl-${idx}`}>
              <motion.line
                x1={48}
                y1={lvl.y}
                x2={595}
                y2={lvl.y}
                stroke={idx === 0 ? 'rgba(163,62,0,0.6)' : 'rgba(255,255,255,0.12)'}
                strokeWidth={idx === 0 ? '1.5' : '1'}
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.65, delay: 0.1 + idx * 0.06, ease: strokeEase }}
              />
              <text
                x={46}
                y={lvl.y - 5}
                fill={idx === 0 ? '#e67e45' : 'rgba(255,255,255,0.42)'}
                fontSize="8.5"
                fontFamily="JetBrains Mono, monospace"
              >
                {lvl.label}
              </text>
            </g>
          ))}

          {/* Phase 0: Architectural Massing, Cantilever & Solar Path */}
          {phaseIndex === 0 && (
            <motion.g key="phase-0">
              {/* Primary Podium Volume */}
              <motion.path
                d="M110 285 L110 215 L440 215 L440 285"
                stroke="#ffffff"
                strokeWidth="2"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.9, ease: strokeEase }}
              />
              {/* Cantilevered Upper Mass */}
              <motion.path
                d="M150 215 L150 145 L530 145 L530 215 L440 215"
                stroke="#ffffff"
                strokeWidth="2"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.0, delay: 0.15, ease: strokeEase }}
              />
              {/* Clerestory Lightwell Pavilion */}
              <motion.path
                d="M210 145 L210 78 L390 78 L390 145"
                stroke="#e67e45"
                strokeWidth="2"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.85, delay: 0.3, ease: strokeEase }}
              />
              {/* Solar Altitude & Daylight Penetration Arc */}
              <motion.path
                d="M90 120 Q 320 10 555 110"
                stroke="rgba(230,126,69,0.55)"
                strokeWidth="1.2"
                strokeDasharray="5 5"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.1, delay: 0.4, ease: strokeEase }}
              />
              <motion.circle
                cx="475"
                cy="62"
                r="7"
                stroke="#e67e45"
                strokeWidth="1.5"
                fill="rgba(163,62,0,0.25)"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.9 }}
              />
            </motion.g>
          )}

          {/* Phase 1: Working Drawings, Structural Columns & Setback Dimensions */}
          {phaseIndex === 1 && (
            <motion.g key="phase-1">
              {/* Foundation Footings */}
              {[110, 250, 390, 530].map((x, idx) => (
                <motion.path
                  key={`footing-${idx}`}
                  d={`M${x - 16} 298 L${x + 16} 298 L${x + 10} 285 L${x - 10} 285 Z`}
                  stroke="#e67e45"
                  strokeWidth="1.5"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.6, delay: idx * 0.1, ease: strokeEase }}
                />
              ))}
              {/* Structural RCC Frame Grid */}
              <motion.path
                d="M110 285 L110 145 L530 145 L530 285 M250 285 L250 78 L390 78 L390 285 M110 215 L530 215"
                stroke="#ffffff"
                strokeWidth="1.8"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.1, ease: strokeEase }}
              />
              {/* Dimension Span Callout */}
              <motion.path
                d="M110 318 L530 318 M110 313 L110 323 M250 313 L250 323 M390 313 L390 323 M530 313 L530 323"
                stroke="#e67e45"
                strokeWidth="1.2"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.9, delay: 0.35, ease: strokeEase }}
              />
              <text
                x="180"
                y="331"
                textAnchor="middle"
                fill="#e67e45"
                fontSize="8.5"
                fontFamily="JetBrains Mono, monospace"
              >
                5600 MM
              </text>
              <text
                x="320"
                y="331"
                textAnchor="middle"
                fill="#e67e45"
                fontSize="8.5"
                fontFamily="JetBrains Mono, monospace"
              >
                5600 MM
              </text>
              <text
                x="460"
                y="331"
                textAnchor="middle"
                fill="#e67e45"
                fontSize="8.5"
                fontFamily="JetBrains Mono, monospace"
              >
                5600 MM
              </text>
            </motion.g>
          )}

          {/* Phase 2: Periodic Site Supervision, Tower Crane & Rebar Checking */}
          {phaseIndex === 2 && (
            <motion.g key="phase-2">
              {/* Under-Construction Concrete Frame */}
              <motion.path
                d="M110 285 L110 145 L460 145 L460 285 M250 285 L250 145 M390 285 L390 145 M110 215 L460 215"
                stroke="#ffffff"
                strokeWidth="2"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.9, ease: strokeEase }}
              />
              {/* Slab Formwork Scaffolding Bracing */}
              <motion.path
                d="M120 285 L240 215 M240 285 L120 215 M260 215 L380 145 M380 215 L260 145"
                stroke="rgba(255,255,255,0.35)"
                strokeWidth="1"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.85, delay: 0.2, ease: strokeEase }}
              />
              {/* Tower Crane Mast & Jib */}
              <motion.path
                d="M515 285 L515 44 L535 44 L535 285 M410 56 L585 56 L535 34 L410 56 M440 56 L440 112"
                stroke="#e67e45"
                strokeWidth="1.6"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.05, delay: 0.25, ease: strokeEase }}
              />
              {/* Rebar Dowels protruding above Roof Slab */}
              {[110, 250, 390, 460].map((x, idx) => (
                <motion.path
                  key={`rebar-${idx}`}
                  d={`M${x - 4} 145 L${x - 4} 126 M${x + 4} 145 L${x + 4} 126`}
                  stroke="#e67e45"
                  strokeWidth="1.5"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.5, delay: 0.6 + idx * 0.07 }}
                />
              ))}
            </motion.g>
          )}

          {/* Phase 3: Completed Facade Louvers, Curtain Wall & Handover */}
          {phaseIndex === 3 && (
            <motion.g key="phase-3">
              {/* Complete Architectural Envelope */}
              <motion.path
                d="M110 285 L110 78 L530 78 L530 285 Z"
                stroke="#ffffff"
                strokeWidth="2"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.9, ease: strokeEase }}
              />
              {/* Curtain Wall Glazing Mullions */}
              <motion.path
                d="M110 215 L530 215 M110 145 L530 145 M250 78 L250 285 M390 78 L390 285"
                stroke="rgba(255,255,255,0.4)"
                strokeWidth="1.2"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.9, delay: 0.15, ease: strokeEase }}
              />
              {/* Timber / Brise-Soleil Facade Louvers */}
              {[270, 290, 310, 330, 350, 370].map((x, idx) => (
                <motion.line
                  key={`louver-${idx}`}
                  x1={x}
                  y1={84}
                  x2={x}
                  y2={210}
                  stroke="#e67e45"
                  strokeWidth="1.6"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.45, delay: 0.35 + idx * 0.05 }}
                />
              ))}
              {/* Entry Plinth Canopy */}
              <motion.path
                d="M110 230 L78 230 L78 285"
                stroke="#e67e45"
                strokeWidth="1.8"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.6, delay: 0.6 }}
              />
            </motion.g>
          )}
        </svg>
      </div>

      {/* Bottom Engineering Spec Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-white/45 border-t border-white/10 pt-2.5">
        <span>NWA STUDIO · CAD ELEVATION</span>
        <span className="tabular-nums">
          {phaseIndex === 0 && 'MASSING & DAYLIGHT STUDY'}
          {phaseIndex === 1 && 'RCC GRID · WORKING DRAWINGS'}
          {phaseIndex === 2 && 'SITE INSPECTION · QUALITY CHECK'}
          {phaseIndex === 3 && 'AS-BUILT ELEVATION · HANDOVER'}
        </span>
      </div>
    </div>
  );
};
