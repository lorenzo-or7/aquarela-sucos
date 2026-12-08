import { lerp, smooth } from './motion';

/**
 * Geometria compartilhada entre o palco 3D, a hero (CSS) e a explosão de frutas: as três camadas
 * calculam a garrafa no mesmo lugar, então o fallback 2D, as frutas e o modelo nunca divergem.
 *
 * Hero: composição em "px de design" (1440 × 900 no desktop, 390 × 844 no celular) escalada por k.
 */
export const DESIGN = { desk: { w: 1440, h: 900, bx: 868, by: 478, bh: 640 }, mob: { w: 390, h: 844, bx: 195, by: 486, bh: 352 } };
export const MOBILE_BP = 760;

export function heroFrame(w: number, h: number) {
  const mobile = w < MOBILE_BP;
  const D = mobile ? DESIGN.mob : DESIGN.desk;
  const k = Math.min(w / D.w, h / D.h);
  return {
    mobile, k,
    /** centro da garrafa em px a partir do centro do quadro */
    x: (D.bx - D.w / 2) * k,
    y: (D.by - D.h / 2) * k,
    h: D.bh * k,
  };
}

/** Poses da jornada em função do progresso (chaves interpoladas por smoothstep). Reversível. */
interface Look { p: number; xo: number; yo: number; s: number; ry: number; rx: number; rz: number }
const LOOKS: Look[] = [
  // A cor — garrafa à esquerda, voltada para o texto à direita
  { p: 0.0, xo: -0.2, yo: 0.02, s: 0.98, ry: 0.16, rx: 0.04, rz: 0.025 },
  { p: 0.18, xo: -0.19, yo: 0.0, s: 1.0, ry: 0.1, rx: 0.04, rz: 0.02 },
  // O encontro — centro, aproximada, giro lento de um lado ao outro do rótulo
  { p: 0.3, xo: 0.03, yo: 0.05, s: 1.3, ry: -0.3, rx: 0.02, rz: 0 },
  { p: 0.45, xo: 0.04, yo: 0.05, s: 1.24, ry: 0.28, rx: 0.03, rz: -0.01 },
  // O sabor — centro, recolhida, a explosão orbita em volta
  { p: 0.56, xo: 0.06, yo: 0.0, s: 0.9, ry: 0.06, rx: 0.05, rz: 0.02 },
  { p: 0.72, xo: 0.06, yo: 0.0, s: 0.94, ry: -0.12, rx: 0.04, rz: -0.02 },
  // Seu momento — à direita, de frente, pronta para pousar na coleção
  { p: 0.86, xo: 0.21, yo: 0.0, s: 0.98, ry: 0.0, rx: 0.02, rz: 0 },
  { p: 1.0, xo: 0.21, yo: 0.0, s: 1.0, ry: 0, rx: 0.02, rz: 0 },
];

export interface StoryPose { x: number; y: number; h: number; rx: number; ry: number; rz: number }

export function storyPose(p: number, w: number, h: number, out: StoryPose = { x: 0, y: 0, h: 0, rx: 0, ry: 0, rz: 0 }) {
  const mobile = w < MOBILE_BP;
  let i = 1;
  while (i < LOOKS.length - 1 && p > LOOKS[i].p) i++;
  const a = LOOKS[i - 1], b = LOOKS[i];
  const t = smooth(a.p, b.p, p);
  const s = lerp(a.s, b.s, t);
  const base = mobile ? Math.min(h * 0.42, w * 1.02) : Math.min(h * 0.68, 800);
  out.x = mobile ? 0 : w * lerp(a.xo, b.xo, t);
  out.y = mobile ? -h * 0.1 : h * lerp(a.yo, b.yo, t);
  out.h = base * (mobile ? Math.min(s, 1.12) : s);
  out.rx = lerp(a.rx, b.rx, t);
  out.ry = lerp(a.ry, b.ry, t);
  out.rz = lerp(a.rz, b.rz, t);
  return out;
}
