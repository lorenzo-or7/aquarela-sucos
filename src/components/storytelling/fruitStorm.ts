import { smooth } from '../../lib/motion';

/**
 * Explosão de frutas do momento "O sabor" — porte de mitto-brasil/src/components/storytelling/
 * fruitStorm.ts (V2, origem IngredientStorm do PULSE), com ritmo e trajetórias próprios:
 *
 *   O encontro → O sabor (p ≈ 0,46–0,60)  as frutas nascem da região da garrafa e se abrem em
 *                                          espirais orgânicas escalonadas (raio cresce com giro);
 *   O sabor                                parte fica em órbita lenta, parte recua, a frente passa
 *                                          pelo primeiro plano;
 *   O sabor → Seu momento (p ≈ 0,74–0,92) dissipação: a frente avança para a câmera, o fundo
 *                                          recua, tudo some antes do pouso na coleção.
 *
 * Função determinística do progresso: rolar para trás refaz o caminho ao contrário. Só transform e
 * opacity por quadro; o tamanho de cada peça é definido no layout. Nos sabores mistos as peças
 * alternam as duas frutas (arquivo k = 0..5 da lista `storm` do sabor).
 *
 * Camadas: fundo (atrás do canvas), meio (atrás, nítido) e frente (acima do canvas, arquivo
 * pré-desfocado). Zonas limpas: nada passa sobre o bloco de texto nem sob a navbar.
 */
export type Layer = 'back' | 'mid' | 'front';

export interface Piece {
  k: number;
  layer: Layer;
  angle: number;
  radius: number; // em alturas de garrafa
  size: number; // em alturas de garrafa
  rot0: number;
  rotSpeed: number;
  burstRot: number;
  spin: number;
  curl: number;
  dist: number;
  delay: number;
}

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** 16 peças no desktop (7 fundo · 5 meio · 4 frente), 9 no celular */
export function buildStorm(seed: number, mobile: boolean): Piece[] {
  const rnd = seeded(seed * 977 + 13);
  const plan: Layer[] = mobile
    ? ['back', 'mid', 'front', 'back', 'mid', 'back', 'front', 'mid', 'back']
    : ['back', 'mid', 'front', 'back', 'back', 'mid', 'front', 'back', 'mid', 'back', 'front', 'mid', 'back', 'mid', 'front', 'back'];
  const n = plan.length;
  return plan.map((layer, i) => {
    const base = (i / n) * Math.PI * 2 + (rnd() - 0.5) * 0.6;
    const R = layer === 'back' ? 0.52 + rnd() * 0.24 : layer === 'mid' ? 0.7 + rnd() * 0.24 : 0.94 + rnd() * 0.28;
    const S = layer === 'back' ? 0.14 + rnd() * 0.06 : layer === 'mid' ? 0.2 + rnd() * 0.07 : 0.29 + rnd() * 0.09;
    return {
      k: i % 6,
      layer,
      angle: base,
      radius: R,
      size: S,
      rot0: (rnd() - 0.5) * 50,
      rotSpeed: (rnd() - 0.5) * 100,
      burstRot: (rnd() - 0.5) * 300,
      spin: 0.5 + rnd() * 0.8,
      // espiral: as peças saem girando em torno da garrafa, não em linha reta
      curl: (rnd() < 0.5 ? -1 : 1) * (0.9 + rnd() * 0.9),
      dist: 0.5 + rnd() * 0.7,
      delay: rnd() * 0.045,
    };
  });
}

export interface StormGeo { w: number; h: number; mobile: boolean; bh: number; nav: number; copy: DOMRect | null }

const easeOut3 = (t: number) => 1 - (1 - t) ** 3;

/** escreve transform/opacity de cada peça; o centro (cx, cy) é a garrafa no quadro atual */
export function placeStorm(pieces: Piece[], els: (HTMLElement | null)[], p: number, g: StormGeo, cx: number, cy: number) {
  const vmax = Math.max(g.w, g.h);
  const diss = smooth(0.74, 0.92, p);
  const orbitT = Math.max(0, p - 0.52);
  for (let i = 0; i < pieces.length; i++) {
    const it = pieces[i], el = els[i];
    if (!el) continue;
    const raw = smooth(0.46 + it.delay, 0.62 + it.delay, p);
    const burst = easeOut3(raw);
    const theta = it.angle + (1 - burst) * it.curl + orbitT * 0.8 * it.spin * (it.layer === 'back' ? -1 : 1) + diss * 0.45 * it.spin;
    const r = it.radius * g.bh * (0.06 + 0.94 * burst) + diss * it.dist * vmax * (it.layer === 'back' ? 0.22 : 0.55);
    const c = Math.cos(theta), s = Math.sin(theta);
    // elipse achatada para caber na altura útil; lado do texto (esquerda) comprimido no desktop
    const xs = g.mobile ? 0.92 : c < 0 ? 0.7 : 1.15;
    const x = cx + c * r * xs;
    const y = cy + s * r * (g.mobile ? 0.68 : 0.6) + (it.layer === 'front' ? 1 : it.layer === 'mid' ? 0.5 : 0.2) * (0.6 - p) * g.h * 0.16;
    const depthScale = it.layer === 'back' ? 0.76 : 1;
    const scale = (0.28 + 0.72 * burst) * depthScale * (1 + diss * (it.layer === 'front' ? 0.95 : it.layer === 'back' ? -0.35 : 0.2));
    const rot = it.rot0 + burst * it.burstRot * 0.35 + p * it.rotSpeed + diss * it.burstRot * 0.45;
    const base = it.layer === 'back' ? 0.66 : it.layer === 'mid' ? 0.96 : 1;
    let op = base * smooth(0.46 + it.delay, 0.52 + it.delay, p) * (1 - smooth(0.8, 0.95, p));
    const half = it.size * g.bh * scale * 0.5;
    if (g.copy && x + half > g.copy.left - 24 && x - half < g.copy.right + 24 && y + half > g.copy.top - 24 && y - half < g.copy.bottom + 24) op *= 0.1;
    if (y - half < g.nav) op *= 0.25;
    el.style.opacity = op < 0.004 ? '0' : op.toFixed(3);
    el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${rot.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
  }
}

/** tamanho em px de cada peça (layout, fora do quadro) */
export function sizeStorm(pieces: Piece[], els: (HTMLElement | null)[], bh: number) {
  pieces.forEach((it, i) => { const el = els[i]; if (el) el.style.width = `${Math.round(it.size * bh)}px`; });
}
