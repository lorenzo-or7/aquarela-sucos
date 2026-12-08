import { useEffect, useState } from 'react';

/** Tempos e curvas do projeto (ms ou s indicados). */
export const TIMING = {
  /** FlavorTransition: duração da troca de sabor (florescimento + garrafa) */
  wipe: 1250,
  autoplay: 7500,
  resumeAfterInteraction: 12000,
  fly: 0.85,
};
export const EASE_REVEAL = 'cubic-bezier(0.22, 1, 0.36, 1)';

const query = '(prefers-reduced-motion: reduce)';
export const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia(query).matches;

export function useReducedMotion() {
  const [reduced, setReduced] = useState(prefersReducedMotion);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setReduced(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduced;
}

export const canHover = () => typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
export const isMobile = () => typeof window !== 'undefined' && window.innerWidth < 760;

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const easeOutQuad = (x: number) => 1 - (1 - x) * (1 - x);
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const mod = (n: number, m: number) => ((n % m) + m) % m;
export const pad2 = (n: number) => String(n).padStart(2, '0');

/** Curva de cobertura medida (Monster): smoothstep local entre os pares t → c. */
export function makeCover(T: readonly number[], C: readonly number[]) {
  return (t: number) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let i = 1;
    while (i < T.length - 1 && t > T[i]) i++;
    const k = (t - T[i - 1]) / (T[i] - T[i - 1]);
    return C[i - 1] + (C[i] - C[i - 1]) * (k * k * (3 - 2 * k));
  };
}

/** cubic-bezier como função (para timelines GSAP sem plugin) */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sy = (t: number) => ((ay * t + by) * t + cy) * t;
  const dx = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 6; i++) { const d = dx(t); if (Math.abs(d) < 1e-6) break; t -= (sx(t) - x) / d; }
    return sy(clamp(t));
  };
}
