/**
 * FlavorTransition — troca de sabor da hero. Mantém o motor de mitto-brasil/src/components/hero/
 * FlavorTransition.ts (uma timeline GSAP por vez, intenção do usuário guardada durante a troca e
 * executada ao final, `settle` para concluir na hora, preload pelo palco, intro escalonada), com uma
 * coreografia nova, própria da Aquarela:
 *
 *   · o pigmento do próximo sabor floresce a partir da garrafa, por uma máscara orgânica
 *     pré-renderizada (só transform no quadro, sem clip-path nem filtros);
 *   · as manchas de cor do sabor anterior se desfazem; as novas se assentam em tempos diferentes;
 *   · as frutas antigas se dissipam em deriva; as novas chegam da garrafa em três profundidades;
 *   · o título sai e entra por máscara tipográfica, linha a linha;
 *   · 3D: a garrafa anterior gira, recua e some; a próxima chega girada, em perspectiva, e assenta
 *     com desaceleração; um reflexo atravessa o vidro no assentamento.
 */
import gsap from 'gsap';
import { CHOREO } from '../three/choreo';
import type { ProductStage } from '../three/ProductStage';

export const MOTION = {
  duration: 1.25,
  bloom: { from: 0.06, to: 2.9, duration: 1.05, ease: 'power2.inOut' },
  intro: { duration: 1.3 },
} as const;

const rad = (d: number) => (d * Math.PI) / 180;

export interface SlideEls {
  back: HTMLElement;
  front: HTMLElement;
  copy: HTMLElement;
}

const q = (root: HTMLElement, sel: string) => [...root.querySelectorAll<HTMLElement>(sel)];

export class FlavorTransition {
  private tl: gsap.core.Timeline | null = null;
  private busyFlag = false;
  private pending: { to: number; dir: number } | null = null;
  current: number;
  reduce: boolean;
  onStart?: (to: number) => void;
  onSettled?: (to: number) => void;

  constructor(private slides: SlideEls[], private stage: () => ProductStage | null, first: number, reduce: boolean) {
    this.current = first;
    this.reduce = reduce;
    this.show(first);
  }

  get busy() { return this.busyFlag; }

  private visible(i: number, on: boolean) {
    const s = this.slides[i];
    for (const el of [s.back, s.front, s.copy]) el.classList.toggle('is-on', on);
    s.copy.setAttribute('aria-hidden', on ? 'false' : 'true');
  }

  private show(i: number) {
    this.slides.forEach((_, k) => this.visible(k, k === i));
  }

  /** Conclui na hora qualquer timeline pendente. */
  settle() {
    if (this.tl) { const tl = this.tl; this.tl = null; tl.progress(1); tl.kill(); }
  }

  private flat() { return document.documentElement.classList.contains('stage-2d'); }

  go(to: number, dir: number): boolean {
    if (to === this.current && !this.busyFlag) return false;
    if (this.busyFlag) { this.pending = { to, dir }; return false; }
    this.settle();
    const from = this.current;
    const S = this.stage();
    this.onStart?.(to);

    if (this.reduce) {
      this.show(to);
      this.current = to;
      S?.setCurrent(to);
      this.onSettled?.(to);
      return true;
    }

    this.busyFlag = true;
    const A = this.slides[from], B = this.slides[to];
    this.visible(to, true);
    A.back.classList.add('is-leaving');
    B.back.classList.add('is-entering');

    const tl = gsap.timeline({ onComplete: () => { if (this.tl === tl) this.tl = null; } });

    // fundo: o pigmento novo floresce a partir da garrafa e cobre o papel
    const bloom = B.back.querySelector<HTMLElement>('.hero-bloom');
    const bg = B.back.querySelector<HTMLElement>('.hero-bg');
    if (bg) tl.set(bg, { opacity: 0 }, 0);
    if (bloom) tl.fromTo(bloom, { scale: MOTION.bloom.from, rotate: dir * -18, opacity: 1 }, { scale: MOTION.bloom.to, rotate: 0, duration: MOTION.bloom.duration, ease: MOTION.bloom.ease }, 0.02);

    // manchas: as antigas se desfazem, as novas se assentam em tempos diferentes
    tl.to(q(A.back, '.stain'), { opacity: 0, scale: 1.08, duration: 0.5, ease: 'power1.in', stagger: 0.05 }, 0);
    tl.fromTo(q(B.back, '.stain'), { opacity: 0, scale: 0.62 }, { opacity: (_i: number, el: HTMLElement) => +(el.dataset.op ?? 1), scale: 1, duration: 1.0, ease: 'expo.out', stagger: 0.12 }, 0.36);

    // frutas: as antigas derivam e somem; as novas chegam da garrafa, por profundidade
    const oldPieces = [...q(A.back, '.piece__mv'), ...q(A.front, '.piece__mv')];
    tl.to(oldPieces, { opacity: 0, x: -dir * 46, y: -18, scale: 0.86, duration: 0.46, ease: 'power2.in', stagger: 0.035 }, 0.02);
    const newPieces = [...q(B.back, '.piece__mv'), ...q(B.front, '.piece__mv')];
    newPieces.forEach((el, n) => {
      const dx = +(el.dataset.dx ?? 0), dy = +(el.dataset.dy ?? 0);
      const depth = el.dataset.layer === 'fg' ? 0.22 : el.dataset.layer === 'near' ? 0.12 : 0;
      tl.fromTo(el, { opacity: 0, x: -dx * 0.42, y: -dy * 0.42, scale: 0.55, rotate: dir * -16 },
        { opacity: 1, x: 0, y: 0, scale: 1, rotate: 0, duration: 0.95, ease: 'expo.out' }, 0.42 + depth + n * 0.045);
    });

    // texto: máscara tipográfica, linha a linha
    tl.to(q(A.copy, '.ln > span'), { yPercent: -108, duration: 0.42, ease: 'power3.in', stagger: 0.05 }, 0);
    tl.to(q(A.copy, '.fade-ln'), { opacity: 0, y: -8, duration: 0.3, ease: 'power1.in' }, 0);
    tl.fromTo(q(B.copy, '.ln > span'), { yPercent: 108 }, { yPercent: 0, duration: 0.8, ease: 'expo.out', stagger: 0.07 }, 0.48);
    tl.fromTo(q(B.copy, '.fade-ln'), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power2.out', stagger: 0.06 }, 0.66);

    // garrafa: 3D pelo palco; 2D (sem WebGL) pela mesma coreografia em CSS
    if (S && !this.flat()) {
      S.beginSwap(from, to, dir);
      this.choreograph(tl, S, from, to, dir);
    } else {
      const ob = A.back.querySelector('.hero-bottle-2d'), nb = B.back.querySelector('.hero-bottle-2d');
      if (ob) tl.to(ob, { xPercent: -dir * 26, rotationY: -dir * 24, opacity: 0, scale: 0.92, duration: 0.6, ease: 'power2.in' }, 0.08);
      if (nb) tl.fromTo(nb, { xPercent: dir * 30, rotationY: dir * 28, opacity: 0, scale: 1.05 }, { xPercent: 0, rotationY: 0, opacity: 1, scale: 1, duration: 1.0, ease: 'power3.out' }, 0.34);
    }

    tl.call(() => this.finish(from, to), undefined, MOTION.duration);
    this.tl = tl;
    return true;
  }

  /** world.choreograph do Monster, reescrito: saída por giro e recuo, entrada em perspectiva. */
  private choreograph(tl: gsap.core.Timeline, S: ProductStage, from: number, to: number, dir: number) {
    const A = S.rigMotion(from), B = S.rigMotion(to), C = CHOREO;
    tl.to(A, { yaw: dir * rad(3), duration: 0.14, ease: 'sine.out' }, 0);
    tl.to(A, { yaw: -dir * rad(C.exitTurn), duration: C.exitDuration, ease: 'power2.inOut' }, 0.1);
    tl.to(A, { shift: -dir * C.exitShift, lift: C.exitDrop, scale: C.exitScale, lean: -dir * rad(2.5), duration: C.exitDuration + 0.08, ease: 'power2.in' }, 0.06);
    tl.to(A, { fade: 0, duration: 0.34, ease: 'power1.in' }, 0.36);
    tl.to(B, { fade: 1, duration: 0.42, ease: 'power1.out' }, C.enterDelay);
    tl.to(B, { yaw: 0, shift: 0, lift: 0, duration: C.enterDuration, ease: 'power3.out' }, C.enterDelay);
    tl.to(B, { lean: 0, duration: C.enterDuration * 1.1, ease: 'power2.out' }, C.enterDelay + 0.1);
    tl.to(B, { scale: 1, duration: C.enterDuration * 0.9, ease: 'power2.out' }, C.enterDelay + 0.24);
    // reflexo de ateliê atravessando o vidro no assentamento, no sentido da navegação
    tl.fromTo(B, { sweep: -dir * 1.15, sweepAmt: 0 }, { sweep: dir * 1.15, duration: C.sweepDuration, ease: 'power1.inOut' }, C.sweepDelay);
    tl.to(B, { sweepAmt: 0.5, duration: C.sweepDuration * 0.35, ease: 'sine.out' }, C.sweepDelay);
    tl.to(B, { sweepAmt: 0, duration: C.sweepDuration * 0.45, ease: 'sine.in' }, C.sweepDelay + C.sweepDuration * 0.55);
  }

  private clear(i: number) {
    const s = this.slides[i];
    s.back.classList.remove('is-leaving', 'is-entering');
    gsap.set([...q(s.back, '.stain, .piece__mv, .hero-bg, .hero-bloom, .hero-bottle-2d'), ...q(s.front, '.piece__mv'), ...q(s.copy, '.ln > span, .fade-ln')], { clearProps: 'transform,opacity,translate,rotate,scale,visibility' });
  }

  private finish(from: number, to: number) {
    this.busyFlag = false;
    this.visible(from, false);
    this.clear(from);
    this.clear(to);
    this.current = to;
    this.stage()?.endSwap(to);
    this.onSettled?.(to);
    const next = this.pending;
    this.pending = null;
    if (next && next.to !== to) requestAnimationFrame(() => this.go(next.to, next.dir));
  }

  /** Abertura: o primeiro pigmento floresce, a garrafa gira até a frente, interface escalonada. */
  intro(uiNodes: (HTMLElement | null)[]) {
    if (this.reduce) return;
    const i = this.current, s = this.slides[i];
    const S = this.stage();
    const tl = gsap.timeline({ onComplete: () => { if (this.tl === tl) { this.tl = null; this.clear(i); } } });
    const bloom = s.back.querySelector<HTMLElement>('.hero-bloom');
    const bg = s.back.querySelector<HTMLElement>('.hero-bg');
    if (bg) tl.set(bg, { opacity: 0 }, 0);
    if (bloom) tl.fromTo(bloom, { scale: 0.05, opacity: 1 }, { scale: MOTION.bloom.to, duration: 1.4, ease: 'power3.inOut' }, 0);
    tl.fromTo(q(s.back, '.stain'), { opacity: 0, scale: 0.6 }, { opacity: (_i: number, el: HTMLElement) => +(el.dataset.op ?? 1), scale: 1, duration: 1.2, ease: 'expo.out', stagger: 0.14 }, 0.5);
    [...q(s.back, '.piece__mv'), ...q(s.front, '.piece__mv')].forEach((el, n) => {
      const dx = +(el.dataset.dx ?? 0), dy = +(el.dataset.dy ?? 0);
      tl.fromTo(el, { opacity: 0, x: -dx * 0.4, y: -dy * 0.4, scale: 0.6 }, { opacity: 1, x: 0, y: 0, scale: 1, duration: 1.1, ease: 'expo.out' }, 0.75 + n * 0.06);
    });
    tl.fromTo(q(s.copy, '.ln > span'), { yPercent: 108 }, { yPercent: 0, duration: 0.95, ease: 'expo.out', stagger: 0.08 }, 0.55);
    tl.fromTo(q(s.copy, '.fade-ln'), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.8, ease: 'power2.out', stagger: 0.07 }, 0.8);
    if (S && !this.flat()) {
      const m = S.rigMotion(i);
      Object.assign(m, { yaw: rad(CHOREO.enterTurn), scale: 1.06, lean: rad(3), fade: 0, lift: -16 });
      tl.to(m, { fade: 1, duration: 0.6, ease: 'power1.out' }, 0.35);
      tl.to(m, { yaw: 0, lift: 0, duration: 1.6, ease: 'power3.out' }, 0.35);
      tl.to(m, { scale: 1, lean: 0, duration: 1.4, ease: 'power2.out' }, 0.5);
      tl.fromTo(m, { sweep: -1.15, sweepAmt: 0 }, { sweep: 1.15, duration: 1.2, ease: 'power1.inOut' }, 1.0);
      tl.to(m, { sweepAmt: 0.45, duration: 0.4 }, 1.0);
      tl.to(m, { sweepAmt: 0, duration: 0.5 }, 1.65);
    } else {
      const b = s.back.querySelector('.hero-bottle-2d');
      if (b) tl.fromTo(b, { opacity: 0, rotationY: 24, scale: 1.04 }, { opacity: 1, rotationY: 0, scale: 1, duration: 1.3, ease: 'power3.out' }, 0.35);
    }
    uiNodes.forEach((node, n) => {
      if (!node) return;
      tl.fromTo(node, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', clearProps: 'opacity,transform' }, 0.7 + n * 0.08);
    });
    this.tl = tl;
  }

  dispose() {
    this.settle();
    this.pending = null;
  }
}
