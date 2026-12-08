import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { flushSync } from 'react-dom';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Pause, Play } from 'lucide-react';
import { FLAVORS, FLAVOR_COUNT, KIND_LABEL, type Flavor, type Piece } from '../../data/flavors';
import { store, useStore } from '../../lib/store';
import { asset } from '../../lib/assets';
import { TIMING, mod, pad2, useReducedMotion } from '../../lib/motion';
import { journey } from '../../lib/journey';
import { href, navigate } from '../../lib/router';
import { DESIGN, heroFrame } from '../../lib/stageGeometry';
import { hasWebGL, onStageReady, stageRef } from '../three/ProductScene';
import { FlavorTransition, type SlideEls } from './FlavorTransition';

/**
 * Hero — ateliê de sabores. Engenharia da Mitto (palco 3D persistente, slides montados uma vez,
 * coreografia sem re-render, autoplay educado, swipe sem sequestrar o scroll), composição Aquarela:
 * título manuscrito fixo, nome do sabor em bloco expressivo à esquerda, garrafa deslocada à direita
 * sobre pigmentos que se difundem no papel e uma paleta de seis amostras como seletor.
 */
const TITLE_FONT = '400 100px Calistoga, Georgia, serif';

/** ajusta o nome de cada sabor à coluna de texto (largura útil e altura máxima) */
function fitTitles(nodes: (HTMLElement | null)[], hero: HTMLElement | null) {
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx || !hero) return;
  ctx.font = TITLE_FONT;
  const w = hero.clientWidth, h = hero.clientHeight, mobile = w < 760;
  const col = mobile ? w - 40 : Math.min(560, w * 0.4);
  const maxSize = mobile ? Math.min(66, h * 0.075) : Math.min(146, h * 0.15);
  FLAVORS.forEach((f, i) => {
    const el = nodes[i];
    if (!el) return;
    const widest = Math.max(...f.title.map((l) => ctx.measureText(l).width));
    const size = Math.max(30, Math.min(maxSize, (col / (widest * 1.02)) * 100));
    el.style.setProperty('--t-size', `${size.toFixed(1)}px`);
  });
}

const STAINS = [
  // [cx, cy, w, textura, pigmento, opacidade, giro, mobile cx, cy, w]
  // aguadas assimétricas e contidas: principal deslocada sob a garrafa, secundária no alto,
  // acento pequeno e veladura quase seca no canto (nunca sob o texto)
  [812, 566, 640, 1, 0, 0.66, -8, 176, 548, 400],
  [1086, 292, 420, 3, 1, 0.56, 34, 300, 330, 230],
  [1196, 706, 250, 5, 0, 0.5, -24, 318, 660, 150],
  [1388, 846, 340, 6, 1, 0.24, 60, 30, 760, 170],
] as const;

/** pigmento de cada amostra da paleta: tom claro do centro, tom de acúmulo da borda */
const SWATCH: Record<string, [string, string]> = {
  'maca-goiaba': ['#F29A8C', '#D9605A'],
  uva: ['#A774C2', '#6E3A8E'],
  tangerina: ['#F7A54E', '#E0731C'],
  'maca-manga': ['#F6CB52', '#DB9A16'],
  'maca-caju': ['#F8B489', '#E7844A'],
  tomate: ['#E86452', '#B62A20'],
};
const TILT = [-8, 12, -4, 18, -14, 6];

function pieceVars(p: Piece): CSSProperties {
  return {
    '--cx': p.cx, '--cy': p.cy, '--w': p.w,
    '--mcx': p.m?.[0] ?? 0, '--mcy': p.m?.[1] ?? 0, '--mw': p.m?.[2] ?? 0,
    '--rot': `${p.rot ?? 0}deg`,
    '--bob': `${5.4 + ((p.cx * 7 + p.cy) % 23) / 10}s`, '--bob-delay': `${-((p.cx + p.cy * 3) % 40) / 10}s`,
  } as CSSProperties;
}

const prio = (eager: boolean) => ({ fetchpriority: eager ? 'high' : 'low' }) as Record<string, string>;

function Pieces({ flavor, layer, eager, mobile }: { flavor: Flavor; layer: Piece['layer']; eager: boolean; mobile: boolean }) {
  const D = mobile ? DESIGN.mob : DESIGN.desk;
  return (
    <>
      {flavor.pieces.filter((p) => p.layer === layer).map((p) => {
        const [cx, cy] = mobile && p.m ? p.m : [p.cx, p.cy];
        return (
          <span key={p.file} className={`piece piece--${p.layer} ${p.m === null ? 'piece--desktop' : ''}`} style={pieceVars(p)}>
            <span className="piece__mv" data-layer={p.layer} data-dx={cx - D.bx} data-dy={cy - D.by}>
              <img className="piece__img" src={asset(p.layer === 'fg' ? p.file.replace('.webp', '-blur.webp') : p.file)} alt="" decoding="async" draggable={false} {...prio(eager)} />
            </span>
          </span>
        );
      })}
    </>
  );
}

function flavorVars(f: Flavor): CSSProperties {
  return {
    '--f-bg': f.colors.bg, '--pig-a': f.colors.pig[0], '--pig-b': f.colors.pig[1], '--f-deep': f.colors.deep,
    '--bottle-aspect': f.bottle.meta.crop2d[0] / f.bottle.meta.crop2d[1],
  } as CSSProperties;
}

type SlideRefs = { back: (HTMLDivElement | null)[]; front: (HTMLDivElement | null)[] };

/** Os seis slides são montados uma vez; a coreografia mexe só em classes e transforms. */
const Slides = memo(function Slides({ refs, first, mobile, mounted, need2d }: { refs: SlideRefs; first: number; mobile: boolean; mounted: boolean[]; need2d: boolean }) {
  return (
    <>
      <div className="hero-stage" aria-hidden="true">
        {FLAVORS.map((f, i) => (
          <div key={f.id} className="hero-slide" ref={(el) => (refs.back[i] = el)} style={flavorVars(f)}>
            <div className="hero-bg" />
            <div className="hero-bloom" style={{ '--bloom': `url(${asset(`assets/tex/bloom-${(i % 2) + 1}.webp`)})` } as CSSProperties} />
            {STAINS.map(([cx, cy, w, tex, pig, op, rot, mcx, mcy, mw], k) => (
              <span
                key={k}
                className="stain"
                data-op={op}
                style={{
                  '--cx': cx, '--cy': cy, '--w': w, '--mcx': mcx, '--mcy': mcy, '--mw': mw,
                  '--rot': `${rot + i * 23}deg`, '--op': op,
                  '--tint': pig === 0 ? 'var(--pig-a)' : 'var(--pig-b)',
                  '--mask': `url(${asset(`assets/tex/pigment-${((tex + i) % 6) + 1}.webp`)})`,
                } as CSSProperties}
              />
            ))}
            <div className="hero-pieces">{mounted[i] && <Pieces flavor={f} layer="back" eager={i === first} mobile={mobile} />}</div>
            <div className="hero-shadow" />
            {/* garrafa 2D só quando o 3D não existe ou caiu: no modo 3D ela nem é baixada */}
            {need2d && mounted[i] && <img className="hero-bottle-2d" src={asset(f.bottle.image)} alt="" decoding="async" draggable={false} {...prio(i === first)} />}
          </div>
        ))}
        <div className="hero-grain" />
      </div>

      <div className="hero-front" aria-hidden="true">
        {FLAVORS.map((f, i) => (
          <div key={f.id} className="hero-front-slide" ref={(el) => (refs.front[i] = el)}>
            {mounted[i] && <Pieces flavor={f} layer="near" eager={i === first} mobile={mobile} />}
            {mounted[i] && <Pieces flavor={f} layer="fg" eager={i === first} mobile={mobile} />}
          </div>
        ))}
      </div>
    </>
  );
});

const idle = (fn: () => void) => {
  const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
  if (w.requestIdleCallback) w.requestIdleCallback(fn, { timeout: 400 });
  else window.setTimeout(fn, 120);
};

export function Hero() {
  const active = useStore((s) => s.heroShown);
  const reduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const refs = useRef<SlideRefs>({ back: [], front: [] }).current;
  const copyRefs = useRef<(HTMLDivElement | null)[]>([]);
  const titleRefs = useRef<(HTMLElement | null)[]>([]);
  const first = useRef(store.get().heroShown).current;
  const uiRefs = useRef<(HTMLElement | null)[]>([]);
  const trRef = useRef<FlavorTransition | null>(null);
  const [mobile, setMobile] = useState(() => window.innerWidth < 760);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const [busy, setBusy] = useState(false);
  const [autoKey, setAutoKey] = useState(0);
  const lastInteraction = useRef(0);
  // carga progressiva: só o sabor de abertura monta frutas e imagens; os vizinhos e o restante
  // entram em momentos ociosos depois da introdução (ou na hora, se o visitante pular para eles)
  const [mounted, setMounted] = useState<boolean[]>(() => FLAVORS.map((_, i) => i === store.get().heroShown));
  const mountedRef = useRef(mounted);
  mountedRef.current = mounted;
  const [need2d, setNeed2d] = useState(() => !hasWebGL());
  useEffect(() => {
    const on = () => setNeed2d(true);
    window.addEventListener('aquarela:stage2d', on);
    return () => window.removeEventListener('aquarela:stage2d', on);
  }, []);
  const inView = useRef(true);

  const flavor = FLAVORS[active];

  // escala da composição: a mesma que o palco 3D usa (lib/stageGeometry)
  useLayoutEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const apply = () => {
      const f = heroFrame(el.clientWidth, el.clientHeight);
      el.style.setProperty('--k', f.k.toFixed(4));
      el.style.setProperty('--bx', `${f.x.toFixed(1)}px`);
      el.style.setProperty('--by', `${f.y.toFixed(1)}px`);
      el.style.setProperty('--bh', `${f.h.toFixed(1)}px`);
      if (f.mobile !== mobile) setMobile(f.mobile);
      fitTitles(titleRefs.current, el);
    };
    apply();
    document.fonts?.ready.then(apply);
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    return () => ro.disconnect();
  }, [mobile]);

  // transição única
  useLayoutEffect(() => {
    const slides: SlideEls[] = FLAVORS.map((_, i) => ({ back: refs.back[i]!, front: refs.front[i]!, copy: copyRefs.current[i]! }));
    const tr = new FlavorTransition(slides, () => stageRef.current, store.get().heroShown, reduced);
    tr.onStart = (to) => { setBusy(true); store.previewHero(to); };
    tr.onSettled = (to) => {
      setBusy(false);
      setAutoKey((k) => k + 1);
      idle(() => { if (trRef.current === tr && tr.current === to && !tr.busy) store.setHero(to); });
    };
    trRef.current = tr;
    let started = false;
    const begin = () => {
      if (started) return;
      started = true;
      if (stageRef.current) stageRef.current.setCurrent(tr.current);
      setReady(true);
      tr.intro(uiRefs.current);
      const n = FLAVOR_COUNT, f0 = tr.current;
      idle(() => setMounted((m) => m.map((v, i) => v || i === mod(f0 + 1, n) || i === mod(f0 - 1, n))));
      window.setTimeout(() => idle(() => setMounted((m) => m.map(() => true))), 1600);
    };
    const off = onStageReady(begin);
    // rede lenta: a composição 2D entra sem esperar o 3D
    const t = window.setTimeout(begin, 3200);
    return () => { off(); window.clearTimeout(t); tr.dispose(); trRef.current = null; };
  }, [reduced]);

  const go = useCallback((to: number, dir: number, auto = false) => {
    const tr = trRef.current;
    if (!tr) return;
    if (!auto) lastInteraction.current = performance.now();
    const t = mod(to, FLAVOR_COUNT);
    if (!mountedRef.current[t]) flushSync(() => setMounted((m) => m.map((v, i) => v || i === t)));
    tr.go(t, dir);
  }, []);
  const step = useCallback((dir: 1 | -1) => {
    const tr = trRef.current;
    if (tr) go(tr.current + dir, dir);
  }, [go]);
  const jump = (i: number) => {
    const cur = trRef.current?.current ?? active;
    if (i === cur) return;
    go(i, i > cur ? 1 : -1);
  };

  // teclado: setas quando a hero está em vista e o foco não está em campo de texto
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!inView.current || e.altKey || e.ctrlKey || e.metaKey) return;
      const t = e.target as HTMLElement;
      if (t && (t.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(t.tagName))) return;
      if (t?.closest?.('[role="radiogroup"]')) return;
      const s = store.get();
      if (s.cartOpen || s.menuOpen || s.searchOpen) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([en]) => { inView.current = en.intersectionRatio > 0.55; setAutoKey((k) => k + 1); }, { threshold: [0, 0.55, 1] });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // autoplay discreto: pausa visível, após interação, fora da tela, aba oculta, overlays, foco na
  // paleta, durante a rolagem e com movimento reduzido. Nunca disputa com o scroll.
  const focusInside = useRef(false);
  useEffect(() => {
    if (reduced || paused || !ready) return;
    const id = window.setTimeout(() => {
      const s = store.get();
      const calm = performance.now() - lastInteraction.current > TIMING.resumeAfterInteraction;
      const ok = inView.current && !document.hidden && !s.cartOpen && !s.menuOpen && !s.searchOpen && !journey.overlayOpen && !focusInside.current && window.scrollY < window.innerHeight * 0.2 && calm;
      if (ok && !trRef.current?.busy) go((trRef.current?.current ?? 0) + 1, 1, true);
      else setAutoKey((k) => k + 1);
    }, TIMING.autoplay);
    return () => window.clearTimeout(id);
  }, [autoKey, paused, reduced, ready, go]);

  // swipe horizontal sem sequestrar o scroll vertical (touch-action: pan-y no CSS)
  const swipe = useRef<{ x: number; y: number; id: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse') return;
    swipe.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s || s.id !== e.pointerId) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) step(dx < 0 ? 1 : -1);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    stageRef.current?.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
  };
  const onClick = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button, a')) return;
    if (stageRef.current?.pick(e.clientX, e.clientY)) navigate(`/produto/${flavor.slug}`);
  };

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY, behavior: reduced ? 'auto' : 'smooth' });
  };

  const running = !paused && !reduced && !busy && ready;

  return (
    <section
      id="hero"
      ref={sectionRef}
      className={`hero ${ready || reduced ? 'is-ready' : ''}`}
      style={flavorVars(flavor)}
      data-flavor={flavor.id}
      aria-roledescription="carrossel"
      aria-label="Sabores Aquarela em destaque"
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => (swipe.current = null)}
      onPointerMove={onPointerMove}
      onClick={onClick}
      onFocus={() => (focusInside.current = true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) focusInside.current = false; }}
    >
      <Slides refs={refs} first={first} mobile={mobile} mounted={mounted} need2d={need2d} />

      <div className="hero-ui">
        <div className="hero-copy">
          <h1 className="hero-motto" ref={(el) => (uiRefs.current[0] = el)}>
            <span className="sr-only">Aquarela — </span>Toda cor tem um sabor.
          </h1>
          <div className="hero-copy__stack">
            {FLAVORS.map((f, i) => (
              <div key={f.id} className="hero-flavor" ref={(el) => (copyRefs.current[i] = el)} aria-hidden={i !== first}>
                <p className="hero-flavor__no fade-ln"><span>Nº {pad2(i + 1)}</span> {KIND_LABEL[f.kind]} · 300 ml</p>
                <p className="hero-flavor__title" ref={(el) => (titleRefs.current[i] = el)}>
                  {f.title.map((l) => <span className="ln" key={l}><span>{l}</span></span>)}
                </p>
                <p className="hero-flavor__tasting fade-ln">{f.tasting}</p>
                <p className="hero-flavor__line fade-ln">{f.line}</p>
              </div>
            ))}
          </div>
          <div className="hero-cta" ref={(el) => (uiRefs.current[1] = el)}>
            <button type="button" className="btn btn--ink" onClick={() => scrollTo('colecao')}>
              Descubra os sabores <ArrowDown size={17} strokeWidth={1.8} aria-hidden="true" />
            </button>
            <a className="btn-link" href={href(`/produto/${flavor.slug}`)}>
              Ver {flavor.short} <ArrowUpRight size={16} strokeWidth={1.8} aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="hero-palette" ref={(el) => (uiRefs.current[2] = el)}>
          <div className="palette-head">
            <span className="palette-count" aria-hidden="true"><b>{pad2(active + 1)}</b> / {pad2(FLAVOR_COUNT)}</span>
            <div className="palette-ctrl">
              {!reduced && (
                <button type="button" className="ctrl" onClick={() => { setPaused((p) => !p); lastInteraction.current = 0; }} aria-label={paused ? 'Retomar troca automática de sabores' : 'Pausar troca automática de sabores'} aria-pressed={paused}>
                  {paused ? <Play size={15} strokeWidth={1.9} aria-hidden="true" /> : <Pause size={15} strokeWidth={1.9} aria-hidden="true" />}
                </button>
              )}
              <button type="button" className="ctrl" onClick={() => step(-1)} aria-label={`Sabor anterior: ${FLAVORS[mod(active - 1, FLAVOR_COUNT)].short}`}>
                <ArrowLeft size={17} strokeWidth={1.8} aria-hidden="true" />
              </button>
              <button type="button" className="ctrl" onClick={() => step(1)} aria-label={`Próximo sabor: ${FLAVORS[mod(active + 1, FLAVOR_COUNT)].short}`}>
                <ArrowRight size={17} strokeWidth={1.8} aria-hidden="true" />
              </button>
            </div>
          </div>
          <div className="pans" role="group" aria-label="Paleta de sabores: escolha um">
            {FLAVORS.map((f, i) => (
              <button
                key={f.id}
                type="button"
                className={`pan ${i === active ? 'is-active' : ''}`}
                aria-pressed={i === active}
                aria-label={f.name}
                onClick={() => jump(i)}
                style={{ '--sw-a': SWATCH[f.id][0], '--sw-b': SWATCH[f.id][1], '--mask': `url(${asset(`assets/tex/swatch-${i + 1}.webp`)})`, '--tilt': `${TILT[i]}deg` } as CSSProperties}
              >
                <span className="pan__paint" aria-hidden="true" />
                <span className="pan__name">{f.ingredients[f.ingredients.length - 1]}</span>
                {/* pincelada sob a amostra ativa = progresso do autoplay (só transform, no compositor) */}
                <span className="pan__stroke" aria-hidden="true">
                  {i === active && <span key={`${autoKey}-${active}`} className={`pan__prog ${running ? 'is-running' : ''}`} />}
                </span>
              </button>
            ))}
          </div>
        </div>

        <button type="button" className="hero-scroll" onClick={() => scrollTo('faixa')} ref={(el) => (uiRefs.current[3] = el)}>
          <span>Role para ver a cor virar sabor</span>
          <ArrowDown size={15} strokeWidth={1.7} aria-hidden="true" />
        </button>
      </div>
      <p className="sr-only" aria-live="polite">Sabor {active + 1} de {FLAVOR_COUNT}: {flavor.name}</p>
    </section>
  );
}
