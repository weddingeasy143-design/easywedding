// src/components/wedding/openings/lavender-vows.tsx
// Design: Lavender Vows — "Untie the Ribbon" (lavender florals, satin bow)
// Beat 0 (Reveal): a gift-wrapped invitation — lavender blooms frame a big
// satin bow tied over the couple's names. One tap loosens the knot: the
// loops sigh open, the ribbon tails slide away to the corners, petals
// drift down and the names land in gold script.
// Beat 2 (Curtain): two lilac silk panels, tied at the top by the same
// bow, part like unwrapped ribbon while the names reveal beneath.
// 100% coded CSS/SVG — no external images.
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ORDERED_COUPLE } from "@/content/wedding";
import { copyText } from "../../../../adapters/copy";
import PetalField from "../PetalField";

/* Corner blooms — deterministic lavender sprigs framing the gift. */
const SPRIGS = Array.from({ length: 14 }, (_, i) => ({
  left: (i * 37 + 6) % 96,
  top: i % 2 ? (i * 13) % 16 : 84 + ((i * 11) % 13),
  size: 26 + ((i * 17) % 30),
  rotate: (i * 47) % 70 - 35,
  delay: ((i * 7) % 10) / 4,
  hue: ["#b79ad6", "#9a7cac", "#cab4d8", "#8f6bb5"][i % 4],
}));

/* Petal burst when the knot loosens — deterministic angles. */
const PETALS = Array.from({ length: 16 }, (_, i) => {
  const a = (i / 16) * Math.PI * 2 + (i % 3) * 0.14;
  const dist = 96 + ((i * 31) % 72);
  return {
    x: Math.cos(a) * dist,
    y: Math.sin(a) * dist * 0.72 + 34,
    size: 7 + ((i * 5) % 7),
    rotate: (i * 53) % 240 - 120,
    hue: ["#cab4d8", "#b79ad6", "#e6d7f5", "#e9c979"][i % 4],
  };
});

function Sprig({
  size,
  hue,
}: {
  size: number;
  hue: string;
}) {
  return (
    <svg
      width={size}
      height={size * 1.5}
      viewBox="0 0 40 60"
      aria-hidden
      style={{ display: "block" }}
    >
      <path
        d="M20 58 C19 42 20 26 20 12"
        fill="none"
        stroke="#7d8f6a"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <ellipse
          key={i}
          cx={20 + (i % 2 ? 5.5 : -5.5) * (1 - i * 0.09)}
          cy={26 - i * 4.4}
          rx={5.6 - i * 0.55}
          ry={4.2 - i * 0.35}
          fill={hue}
          opacity={0.55 + i * 0.08}
          transform={`rotate(${i % 2 ? 32 : -32} ${20 + (i % 2 ? 5.5 : -5.5)} ${26 - i * 4.4})`}
        />
      ))}
      <circle cx="20" cy="6" r="3.4" fill={hue} opacity="0.95" />
    </svg>
  );
}

/* The satin bow — two loops, a knot and two ribbon tails, all coded SVG.
   `open` loosens the loops outward and lets the tails fall away. */
function Bow({ open, small = false }: { open: boolean; small?: boolean }) {
  const loop = {
    closed: { rotate: 0, scale: 1 },
    open: { rotate: 0, scale: 1 },
  };
  void loop;
  return (
    <div
      className="relative"
      style={{ width: small ? 168 : 248, height: small ? 128 : 188 }}
      aria-hidden
    >
      {/* left tail */}
      <motion.svg
        viewBox="0 0 90 150"
        className="absolute"
        style={{ left: small ? 6 : 8, top: small ? 44 : 64, width: small ? 58 : 86 }}
        initial={false}
        animate={
          open
            ? { x: -46, y: 34, rotate: -26, opacity: 0 }
            : { x: 0, y: 0, rotate: 0, opacity: 1 }
        }
        transition={{ duration: 1.15, ease: [0.22, 1, 0.36, 1] }}
      >
        <path
          d="M62 4 C40 34 30 76 34 128 L52 112 L66 132 C64 84 72 40 86 12 Z"
          fill="url(#lvTailL)"
        />
        <defs>
          <linearGradient id="lvTailL" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#c9a8e8" />
            <stop offset="55%" stopColor="#a87fd0" />
            <stop offset="100%" stopColor="#8f6bb5" />
          </linearGradient>
        </defs>
      </motion.svg>
      {/* right tail */}
      <motion.svg
        viewBox="0 0 90 150"
        className="absolute"
        style={{ right: small ? 6 : 8, top: small ? 44 : 64, width: small ? 58 : 86 }}
        initial={false}
        animate={
          open
            ? { x: 46, y: 34, rotate: 26, opacity: 0 }
            : { x: 0, y: 0, rotate: 0, opacity: 1 }
        }
        transition={{ duration: 1.15, ease: [0.22, 1, 0.36, 1] }}
      >
        <path
          d="M28 4 C50 34 60 76 56 128 L38 112 L24 132 C26 84 18 40 4 12 Z"
          fill="url(#lvTailR)"
        />
        <defs>
          <linearGradient id="lvTailR" x1="1" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#c9a8e8" />
            <stop offset="55%" stopColor="#a87fd0" />
            <stop offset="100%" stopColor="#8f6bb5" />
          </linearGradient>
        </defs>
      </motion.svg>
      {/* loops + knot */}
      <svg viewBox="0 0 260 130" className="absolute inset-x-0 top-0 w-full">
        <defs>
          <linearGradient id="lvLoop" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#e2ccf7" />
            <stop offset="45%" stopColor="#bb93dd" />
            <stop offset="100%" stopColor="#9668c4" />
          </linearGradient>
          <radialGradient id="lvKnot" cx="0.42" cy="0.36" r="0.85">
            <stop offset="0%" stopColor="#e9d7fb" />
            <stop offset="60%" stopColor="#b18ad9" />
            <stop offset="100%" stopColor="#8f6bb5" />
          </radialGradient>
        </defs>
        <motion.g
          style={{ transformOrigin: "128px 66px" }}
          initial={false}
          animate={open ? { rotate: -17, x: -20, opacity: 0.92 } : { rotate: 0, x: 0, opacity: 1 }}
          transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
        >
          <path
            d="M128 66 C96 18 44 4 22 26 C2 46 18 88 58 96 C88 102 116 88 128 66 Z"
            fill="url(#lvLoop)"
          />
          <path
            d="M122 62 C98 32 60 22 40 34 C58 44 92 56 122 62 Z"
            fill="#8f6bb5"
            opacity="0.45"
          />
        </motion.g>
        <motion.g
          style={{ transformOrigin: "132px 66px" }}
          initial={false}
          animate={open ? { rotate: 17, x: 20, opacity: 0.92 } : { rotate: 0, x: 0, opacity: 1 }}
          transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
        >
          <path
            d="M132 66 C164 18 216 4 238 26 C258 46 242 88 202 96 C172 102 144 88 132 66 Z"
            fill="url(#lvLoop)"
          />
          <path
            d="M138 62 C162 32 200 22 220 34 C202 44 168 56 138 62 Z"
            fill="#8f6bb5"
            opacity="0.45"
          />
        </motion.g>
        <motion.rect
          x="112"
          y="48"
          width="36"
          height="38"
          rx="13"
          fill="url(#lvKnot)"
          initial={false}
          animate={open ? { scale: 0.82, opacity: 0.9 } : { scale: 1, opacity: 1 }}
          style={{ transformOrigin: "130px 67px" }}
          transition={{ duration: 0.9, ease: "easeOut" }}
        />
      </svg>
    </div>
  );
}

function ScriptNames({ active, delay = 0 }: { active: boolean; delay?: number }) {
  return (
    <div className="flex flex-col items-center text-center">
      {[ORDERED_COUPLE[0].name, ORDERED_COUPLE[1].name].map((name, i) => (
        <div key={name} className="flex flex-col items-center">
          {i === 1 && (
            <motion.p
              className="my-1 font-display text-xl italic text-[#a97e3f] lg:text-2xl"
              initial={{ opacity: 0, scale: 1.5 }}
              animate={active ? { opacity: 1, scale: 1 } : {}}
              transition={{ type: "spring", stiffness: 280, damping: 17, delay: delay + 0.34 }}
            >
              weds
            </motion.p>
          )}
          <motion.h2
            className="font-script leading-[1.08] text-[#5b3a7d]"
            style={{
              fontSize: "clamp(3.2rem, 15vw, 5.2rem)",
              textShadow: "0 2px 22px rgba(185,148,221,0.45)",
            }}
            initial={{ opacity: 0, y: 34, scale: 0.94 }}
            animate={active ? { opacity: 1, y: 0, scale: 1 } : {}}
            transition={{ duration: 0.95, delay: delay + i * 0.42, ease: [0.22, 1, 0.36, 1] }}
          >
            {name}
          </motion.h2>
        </div>
      ))}
    </div>
  );
}

/* ── Beat 0 — Untie the Ribbon ─────────────────────────────────── */
export function Reveal({ onReveal }: { onReveal: () => void }) {
  const [open, setOpen] = useState(false);
  const finishingRef = useRef(false);
  const calledRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    []
  );

  const handleTap = useCallback(() => {
    if (finishingRef.current) return;
    finishingRef.current = true;
    setOpen(true);
    timerRef.current = setTimeout(() => {
      if (calledRef.current) return;
      calledRef.current = true;
      onReveal();
    }, 2100);
  }, [onReveal]);

  return (
    <div
      className="relative h-full w-full overflow-hidden"
      style={{
        background:
          "radial-gradient(120% 90% at 50% 8%, #fdf9ff 0%, #f3e8fb 46%, #e4d2f4 100%)",
        touchAction: "none",
        cursor: "pointer",
      }}
      onPointerDown={handleTap}
      role="button"
      aria-label="Tap the ribbon bow to untie and reveal the invitation"
    >
      {/* lavender sprigs framing the gift */}
      {SPRIGS.map((s, i) => (
        <motion.div
          key={i}
          className="pointer-events-none absolute"
          style={{ left: `${s.left}%`, top: `${s.top}%` }}
          initial={{ opacity: 0, y: 14, rotate: s.rotate }}
          animate={{ opacity: 0.9, y: [0, -6, 0], rotate: s.rotate }}
          transition={{
            opacity: { duration: 0.8, delay: s.delay * 0.4 },
            y: { duration: 4.6, repeat: Infinity, delay: s.delay, ease: "easeInOut" },
          }}
          aria-hidden
        >
          <Sprig size={s.size} hue={s.hue} />
        </motion.div>
      ))}

      {/* soft halo behind the bow */}
      <motion.div
        className="pointer-events-none absolute left-1/2 top-[34%] h-[68vmin] w-[68vmin] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(255,255,255,0.85) 0%, rgba(202,180,216,0.4) 52%, transparent 72%)",
        }}
        initial={false}
        animate={{ scale: open ? 1.22 : [1, 1.05, 1], opacity: open ? 1 : 0.85 }}
        transition={
          open
            ? { duration: 1.1, ease: "easeOut" }
            : { duration: 3.6, repeat: Infinity, ease: "easeInOut" }
        }
        aria-hidden
      />

      {/* the gift: bow over the names */}
      <div className="absolute inset-0 flex flex-col items-center justify-center px-6">
        <motion.div
          className="relative z-10"
          initial={{ opacity: 0, y: -26, scale: 0.92 }}
          animate={
            open
              ? { opacity: 1, y: -34, scale: 0.86 }
              : { opacity: 1, y: [0, -7, 0], scale: 1 }
          }
          transition={
            open
              ? { duration: 1.15, ease: [0.22, 1, 0.36, 1] }
              : {
                  opacity: { duration: 0.7 },
                  y: { duration: 3.8, repeat: Infinity, ease: "easeInOut" },
                  scale: { duration: 0.7 },
                }
          }
        >
          <Bow open={open} />
          {/* petal burst from the knot */}
          {open && (
            <div className="pointer-events-none absolute left-1/2 top-[38%]" aria-hidden>
              {PETALS.map((p, i) => (
                <motion.span
                  key={i}
                  className="absolute"
                  style={{
                    width: p.size,
                    height: p.size * 1.45,
                    background: p.hue,
                    borderRadius: "80% 0 80% 0",
                    boxShadow: "0 2px 8px rgba(143,107,181,0.35)",
                  }}
                  initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
                  animate={{ x: p.x, y: p.y, opacity: 0, rotate: p.rotate }}
                  transition={{ duration: 1.35, ease: [0.16, 1, 0.3, 1] }}
                />
              ))}
            </div>
          )}
        </motion.div>

        <div className="-mt-8">
          <ScriptNames active={open} delay={0.38} />
        </div>

        <motion.p
          className="mt-5 font-display text-sm uppercase text-[#7d6d8f]"
          style={{ letterSpacing: "0.32em" }}
          initial={{ opacity: 0 }}
          animate={{ opacity: open ? 0 : [0.55, 1, 0.55] }}
          transition={
            open
              ? { duration: 0.35 }
              : { duration: 2.4, repeat: Infinity, ease: "easeInOut", delay: 0.6 }
          }
          aria-hidden
        >
          {copyText(9201, "Tap the bow to untie")}
        </motion.p>
      </div>
    </div>
  );
}

/* ── Beat 2 — The Ribbon Panels ────────────────────────────────── */
export function Curtain({
  onDone,
  autoPlay,
}: {
  onDone: () => void;
  autoPlay?: boolean;
}) {
  const [parted, setParted] = useState(false);
  const doneRef = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const later = useCallback((fn: () => void, ms: number) => {
    timersRef.current.push(setTimeout(fn, ms));
  }, []);

  useEffect(
    () => () => {
      timersRef.current.forEach(clearTimeout);
      timersRef.current = [];
    },
    []
  );

  const fireDone = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onDoneRef.current();
  }, []);

  useEffect(() => {
    if (!autoPlay) return;
    later(() => setParted(true), 1050);
    later(fireDone, 4100);
  }, [autoPlay, later, fireDone]);

  const handleTap = () => {
    if (autoPlay || parted) return;
    setParted(true);
    later(fireDone, 2350);
  };

  const panel =
    "repeating-linear-gradient(90deg, rgba(91,58,125,0.16) 0px, rgba(255,255,255,0) 30px, rgba(255,255,255,0.35) 52px, rgba(255,255,255,0) 74px, rgba(91,58,125,0.16) 100px), linear-gradient(180deg, #d9c2f0 0%, #b18ad9 52%, #9668c4 100%)";

  return (
    <div
      className="relative h-full w-full overflow-hidden"
      style={{
        background:
          "radial-gradient(120% 90% at 50% 10%, #fdf9ff 0%, #f3e8fb 52%, #e7d6f6 100%)",
      }}
      onClick={handleTap}
    >
      {/* revealed names — under the panels */}
      <div className="absolute inset-0 flex flex-col items-center justify-center px-6">
        {parted && (
          <PetalField
            count={9}
            palette="rose"
            className="pointer-events-none absolute inset-0 opacity-45"
          />
        )}
        <ScriptNames active={parted} delay={0.5} />
        <motion.div
          className="mt-6 h-px w-44"
          style={{
            background:
              "linear-gradient(90deg, transparent, #a97e3f 30%, #d9b878 50%, #a97e3f 70%, transparent)",
          }}
          initial={{ scaleX: 0, opacity: 0 }}
          animate={parted ? { scaleX: 1, opacity: 1 } : {}}
          transition={{ duration: 0.9, delay: 1.35, ease: "easeOut" }}
          aria-hidden
        />
      </div>

      {/* left silk panel */}
      <motion.div
        className="absolute inset-y-0 left-0 w-[52%]"
        style={{ background: panel, boxShadow: "18px 0 44px rgba(91,58,125,0.28)" }}
        initial={false}
        animate={{ x: parted ? "-104%" : "0%", rotate: parted ? -2.5 : 0 }}
        transition={{ duration: 1.7, ease: [0.76, 0, 0.24, 1] }}
        aria-hidden
      >
        <div className="absolute inset-y-0 right-0 w-[3px] bg-gradient-to-b from-[#e9c979] via-[#a97e3f] to-[#e9c979] opacity-80" />
      </motion.div>
      {/* right silk panel */}
      <motion.div
        className="absolute inset-y-0 right-0 w-[52%]"
        style={{ background: panel, boxShadow: "-18px 0 44px rgba(91,58,125,0.28)" }}
        initial={false}
        animate={{ x: parted ? "104%" : "0%", rotate: parted ? 2.5 : 0 }}
        transition={{ duration: 1.7, ease: [0.76, 0, 0.24, 1] }}
        aria-hidden
      >
        <div className="absolute inset-y-0 left-0 w-[3px] bg-gradient-to-b from-[#e9c979] via-[#a97e3f] to-[#e9c979] opacity-80" />
      </motion.div>

      {/* the bow that tied them — loosens and lifts away */}
      <motion.div
        className="absolute left-1/2 top-[15%] z-10 -translate-x-1/2"
        initial={false}
        animate={
          parted
            ? { y: -90, scale: 0.78, opacity: 0 }
            : { y: [0, -6, 0], scale: 1, opacity: 1 }
        }
        transition={
          parted
            ? { duration: 1.25, ease: [0.22, 1, 0.36, 1] }
            : { y: { duration: 3.8, repeat: Infinity, ease: "easeInOut" } }
        }
        aria-hidden
      >
        <Bow open={parted} small />
      </motion.div>

      {!autoPlay && !parted && (
        <motion.p
          className="pointer-events-none absolute inset-x-0 bottom-[8%] z-10 text-center font-display text-sm uppercase text-[#5b3a7d]"
          style={{ letterSpacing: "0.3em" }}
          animate={{ opacity: [0.55, 1, 0.55] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
          aria-hidden
        >
          {copyText(9202, "Tap to untie")}
        </motion.p>
      )}
    </div>
  );
}
