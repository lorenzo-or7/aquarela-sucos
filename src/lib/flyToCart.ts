import gsap from 'gsap';
import { prefersReducedMotion } from './motion';
import { store } from './store';

/**
 * Voos de garrafa — porte de mitto-brasil/src/lib/flyToCart.ts (origem PULSE), com o mesmo contrato:
 *
 *  · O clone é só a garrafa: lê a caixa da garrafa no quadro do packshot (data-box) e recorta a
 *    janela exata, sem o vazio transparente ao redor; vive numa camada fixa sem eventos de ponteiro.
 *  · Arco: x acelera, y sobe e depois cai; escala até a altura do ícone, giro 3D moderado, fade
 *    curto no fim; o ícone recebe um bump elástico no impacto.
 *  · Commit único antes do voo. O contador fica segurado (inFlight) e só sobe no impacto.
 *  · Sem voo possível (movimento reduzido, ícone oculto, imagem ausente): commit imediato.
 *  · Troca de rota cancela todos os voos e solta o contador. Cliques repetidos < 320 ms são ignorados.
 *
 * Aquarela acrescenta `flyBetween`: o mesmo arco entre dois pontos da página (card → vão da caixa e
 * o caminho inverso), com encaixe amortecido no destino.
 */

const DURATION = 0.82;
const STAGGER = 0.07;
let layer: HTMLDivElement | null = null;
type Flight = { tl: gsap.core.Timeline; nodes: HTMLElement[]; held: number };
const active = new Set<Flight>();
const recent = new Map<string, number>();

function getLayer() {
  if (layer && layer.isConnected) return layer;
  layer = document.createElement('div');
  layer.className = 'fly-layer';
  layer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(layer);
  return layer;
}

function cartEl() {
  const els = [...document.querySelectorAll<HTMLElement>('[data-cart-target]')];
  for (const el of els) {
    const r = el.getBoundingClientRect();
    if (r.width && r.bottom > 0 && getComputedStyle(el).visibility !== 'hidden') return el;
  }
  return null;
}

/** retângulo da garrafa em tela (data-box em frações do quadro) */
export function bottleRect(img: HTMLImageElement) {
  const r = img.getBoundingClientRect();
  const [x, y, w, h] = (img.dataset.box ?? '0,0,1,1').split(',').map(Number);
  return { r, box: { left: r.left + x * r.width, top: r.top + y * r.height, width: w * r.width, height: h * r.height } };
}

export function bumpCart() {
  const el = cartEl();
  if (!el || prefersReducedMotion()) return;
  gsap.fromTo(el, { scale: 0.84 }, { scale: 1, duration: 0.7, ease: 'elastic.out(1, 0.42)', overwrite: true, clearProps: 'transform' });
}

export function visibleImg(img: HTMLImageElement | null): img is HTMLImageElement {
  if (!img || !img.complete || !img.naturalWidth) return false;
  const r = img.getBoundingClientRect();
  return r.width > 4 && r.bottom > 0 && r.top < window.innerHeight;
}

/** nó do clone: janela da garrafa com a imagem inteira posicionada por dentro */
function cloneOf(img: HTMLImageElement) {
  const { r, box } = bottleRect(img);
  const node = document.createElement('div');
  node.className = 'fly-clone';
  Object.assign(node.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
  const inner = document.createElement('img');
  inner.src = img.currentSrc || img.src;
  inner.alt = '';
  Object.assign(inner.style, { width: `${r.width}px`, height: `${r.height}px`, left: `${r.left - box.left}px`, top: `${r.top - box.top}px` });
  node.appendChild(inner);
  getLayer().appendChild(node);
  gsap.set(node, { transformPerspective: 700 });
  return { node, box };
}

/**
 * Registra na sacola e voa. `commit(hold)` grava o item uma única vez, segurando `hold` garrafas
 * no contador. `sources` pode trazer várias garrafas (caixa): voam em sequência.
 */
export function addToCart(opts: { key: string; bottles: number; sources: (HTMLImageElement | null)[]; commit: (hold: number) => void }) {
  const now = performance.now();
  const last = recent.get(opts.key) ?? 0;
  if (now - last < 320) return false;
  recent.set(opts.key, now);

  const imgs = opts.sources.filter(visibleImg).slice(0, 12);
  const cart = cartEl();
  if (!imgs.length || !cart || prefersReducedMotion()) {
    opts.commit(0);
    bumpCart();
    return true;
  }
  opts.commit(opts.bottles);

  const to = cart.getBoundingClientRect();
  const tx = to.left + to.width / 2, ty = to.top + to.height / 2;
  const nodes: HTMLElement[] = [];
  const flight: Flight = { tl: gsap.timeline(), nodes, held: opts.bottles };
  active.add(flight);

  imgs.forEach((img, n) => {
    const { node, box } = cloneOf(img);
    nodes.push(node);
    const dx = tx - (box.left + box.width / 2);
    const dy = ty - (box.top + box.height / 2);
    const end = Math.max(0.05, (to.height * 1.1) / box.height);
    const lift = Math.min(220, Math.abs(dy) * 0.28 + 90);
    const d = DURATION, at = n * STAGGER;
    const side = dx >= 0 ? 1 : -1;
    flight.tl
      .to(node, { x: dx, duration: d, ease: 'power2.in' }, at)
      .to(node, { y: -lift, duration: d * 0.4, ease: 'power2.out' }, at)
      .to(node, { y: dy, duration: d * 0.6, ease: 'power3.in' }, at + d * 0.4)
      .to(node, { scale: end, rotate: side * 12, rotateY: side * -24, duration: d, ease: 'power2.inOut' }, at)
      .to(node, { opacity: 0, duration: 0.12, ease: 'none' }, at + d - 0.1)
      .call(() => {
        node.remove();
        // primeiro impacto solta o contador; os demais (caixa) só dão o pulso do ícone
        if (n === 0) { store.release(flight.held); flight.held = 0; }
        bumpCart();
      }, undefined, at + d);
  });
  flight.tl.eventCallback('onComplete', () => active.delete(flight));
  return true;
}

/**
 * Voo entre dois pontos da página (card → vão, vão → card). `to` é o retângulo de destino da
 * garrafa. Resolve ao pousar; o chamador revela a garrafa real no destino.
 */
export function flyBetween(img: HTMLImageElement, to: DOMRect | { left: number; top: number; width: number; height: number }, opts: { delay?: number; reverse?: boolean } = {}) {
  return new Promise<void>((resolve) => {
    if (!visibleImg(img) || prefersReducedMotion()) return resolve();
    const { node, box } = cloneOf(img);
    const dx = to.left + to.width / 2 - (box.left + box.width / 2);
    const dy = to.top + to.height / 2 - (box.top + box.height / 2);
    const s = to.height / box.height;
    const side = dx >= 0 ? 1 : -1;
    const lift = Math.min(180, Math.abs(dy) * 0.22 + 70);
    const d = 0.72, at = opts.delay ?? 0;
    const tl = gsap.timeline({ onComplete: () => { node.remove(); active.delete(flight); resolve(); } });
    const flight: Flight = { tl, nodes: [node], held: 0 };
    active.add(flight);
    tl.to(node, { x: dx, duration: d, ease: 'power1.inOut' }, at)
      .to(node, { y: Math.min(0, dy) - lift, duration: d * 0.45, ease: 'power2.out' }, at)
      .to(node, { y: dy, duration: d * 0.55, ease: opts.reverse ? 'power2.in' : 'back.out(1.6)' }, at + d * 0.45)
      .to(node, { scale: s, duration: d, ease: 'power2.inOut' }, at)
      .fromTo(node, { rotate: 0, rotateY: 0 }, { rotate: side * (opts.reverse ? -10 : 8), rotateY: side * -18, duration: d * 0.5, ease: 'sine.out' }, at)
      .to(node, { rotate: 0, rotateY: 0, duration: d * 0.5, ease: 'back.out(2)' }, at + d * 0.5);
  });
}

/** troca de rota / desmontagem: remove clones e devolve o contador ao valor real */
export function cancelAllFlights() {
  for (const f of active) {
    f.tl.kill();
    f.nodes.forEach((n) => n.remove());
    if (f.held) store.release(f.held);
  }
  active.clear();
}
