import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { FLAVORS } from '../../data/flavors';
import { ACTS } from '../../data/content';
import { useStore } from '../../lib/store';
import { journey } from '../../lib/journey';
import { pad2, smooth, useReducedMotion } from '../../lib/motion';
import { storyPose, MOBILE_BP } from '../../lib/stageGeometry';
import { asset } from '../../lib/assets';
import { buildStorm, placeStorm, sizeStorm, type StormGeo } from './fruitStorm';
import { onStageReady } from '../three/ProductScene';

gsap.registerPlugin(ScrollTrigger);

/**
 * Jornada "A cor → O encontro → O sabor → Seu momento" — pin com progresso contínuo e reversível
 * (porte do Storytelling da Mitto V2 / InsideSection do PULSE). A garrafa vem do palco persistente;
 * pigmentos sincronizados ao progresso: no "encontro" as duas cores do sabor se aproximam e se
 * sobrepõem atrás da garrafa; no "sabor" o pigmento floresce com a explosão de frutas; no "momento"
 * vira uma aguada calma. Rolagem nativa, sem sequestro. Movimento reduzido: seções normais.
 */
export function Storytelling() {
  const activeHero = useStore((s) => s.activeHero);
  const flavor = FLAVORS[activeHero];
  const reduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const spriteRefs = useRef<(HTMLElement | null)[]>([]);
  const washA = useRef<HTMLSpanElement>(null);
  const washB = useRef<HTMLSpanElement>(null);
  const burstRef = useRef<HTMLSpanElement>(null);
  const bottle2d = useRef<HTMLImageElement>(null);
  const progressRef = useRef<HTMLSpanElement>(null);
  const stRef = useRef<ScrollTrigger | null>(null);
  const [act, setAct] = useState(0);
  const [pinned, setPinned] = useState(false);
  const actRef = useRef(0);
  const [mobile, setMobile] = useState(() => window.innerWidth < MOBILE_BP);
  const pieces = useMemo(() => buildStorm(activeHero + 1, mobile), [activeHero, mobile]);
  const geo = useRef<StormGeo | null>(null);

  const layout = () => {
    const w = window.innerWidth, h = window.innerHeight, m = w < MOBILE_BP;
    const bh = storyPose(0.6, w, h).h;
    const copy = sectionRef.current?.querySelector('.story-copy')?.getBoundingClientRect() ?? null;
    const nav = (document.querySelector('.navbar') as HTMLElement | null)?.offsetHeight ?? 72;
    geo.current = { w, h, mobile: m, bh, nav, copy };
    sizeStorm(pieces, spriteRefs.current, bh);
    if (m !== mobile) setMobile(m);
  };

  const place = (p: number) => {
    if (!geo.current) layout();
    const g = geo.current!;
    const sp = storyPose(p, g.w, g.h);
    const cx = g.w / 2 + sp.x, cy = g.h / 2 + sp.y;
    placeStorm(pieces, spriteRefs.current, p, g, cx, cy);
    // pigmentos: aproximação (encontro), florescimento (sabor), aguada (momento)
    const meet = smooth(0.18, 0.4, p);
    const calm = smooth(0.76, 0.92, p);
    const span = g.mobile ? g.w * 0.5 : g.w * 0.34;
    const off = span * (1 - meet) + g.bh * 0.12;
    const wa = washA.current, wb = washB.current;
    const wop = (0.2 + 0.5 * meet) * (1 - 0.45 * calm);
    if (wa) { wa.style.opacity = wop.toFixed(3); wa.style.transform = `translate3d(${(cx - off).toFixed(1)}px, ${(cy - g.bh * 0.05).toFixed(1)}px, 0) translate(-50%, -50%) rotate(${(p * 70).toFixed(1)}deg) scale(${(0.8 + 0.3 * meet + 0.25 * calm).toFixed(3)})`; }
    if (wb) { wb.style.opacity = wop.toFixed(3); wb.style.transform = `translate3d(${(cx + off).toFixed(1)}px, ${(cy + g.bh * 0.06).toFixed(1)}px, 0) translate(-50%, -50%) rotate(${(-p * 60).toFixed(1)}deg) scale(${(0.75 + 0.3 * meet + 0.25 * calm).toFixed(3)})`; }
    const b = burstRef.current;
    if (b) {
      const k = smooth(0.45, 0.56, p) * (1 - smooth(0.62, 0.8, p));
      b.style.opacity = (k * 0.85).toFixed(3);
      b.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${(0.4 + smooth(0.45, 0.7, p) * 1.5).toFixed(3)})`;
    }
    const b2 = bottle2d.current;
    if (b2) { b2.style.height = `${sp.h.toFixed(1)}px`; b2.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${(sp.rz * 57.3).toFixed(2)}deg)`; }
    if (progressRef.current) progressRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
  };

  useLayoutEffect(() => {
    const section = sectionRef.current;
    if (!section || reduced) {
      journey.storyReady = false;
      return;
    }
    const setA = (a: number) => {
      if (a === actRef.current) return;
      actRef.current = a; journey.act = a; setAct(a);
    };
    const ctx = gsap.context(() => {
      const st = ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: () => `+=${window.innerHeight * (window.innerWidth < MOBILE_BP ? 2.4 : 3.4)}`,
        pin: true,
        pinSpacing: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onRefresh: (self) => {
          layout();
          journey.storyStart = self.start;
          journey.storyEnd = self.end;
          journey.storyReady = true;
          setA(Math.min(3, Math.floor(self.progress * 4 + 0.0001)));
          setPinned(self.isActive);
          place(self.progress);
        },
        onUpdate: (self) => {
          const p = self.progress;
          journey.story = p;
          setA(Math.min(3, Math.floor(p * 4 + 0.0001)));
          place(p);
        },
        onToggle: (self) => setPinned(self.isActive),
        onLeaveBack: () => { journey.story = 0; place(0); },
        onLeave: () => { journey.story = 1; place(1); },
      });
      stRef.current = st;
      journey.storyStart = st.start;
      journey.storyEnd = st.end;
      journey.storyReady = true;
    }, section);
    const off = onStageReady(() => ScrollTrigger.refresh());
    return () => {
      off();
      ctx.revert();
      stRef.current = null;
      journey.storyReady = false;
      journey.story = 0;
    };
  }, [reduced]);

  // troca de sabor / formato / momento: novas peças e zona limpa do texto medidas na hora
  useLayoutEffect(() => { if (!reduced) { layout(); place(journey.story); } }, [pieces, reduced, act]);
  useEffect(() => {
    if (reduced) return;
    const on = () => { layout(); place(journey.story); };
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, [pieces, reduced]);

  const gotoAct = (i: number) => {
    const st = stRef.current;
    if (!st) return;
    const y = st.start + ((i + 0.55) / 4) * (st.end - st.start);
    window.scrollTo({ top: y, behavior: 'smooth' });
  };

  const style = {
    '--f-bg': flavor.colors.bg, '--pig-a': flavor.colors.pig[0], '--pig-b': flavor.colors.pig[1], '--f-deep': flavor.colors.deep,
  } as CSSProperties;

  const sprites = (front: boolean) =>
    pieces.map((sp, i) =>
      (sp.layer === 'front') === front ? (
        <span key={`${flavor.id}-${i}`} className={`story-sprite is-${sp.layer}`} ref={(el) => (spriteRefs.current[i] = el)}>
          <img src={asset(sp.layer === 'front' ? flavor.storm[sp.k].replace('.webp', '-blur.webp') : flavor.storm[sp.k])} alt="" decoding="async" />
        </span>
      ) : null,
    );

  if (reduced) {
    return (
      <section id="jornada" className="story story--static" style={style} aria-labelledby="story-title">
        <div className="container story-static">
          <img className="story-static__bottle" src={asset(flavor.pack.md)} alt={flavor.bottle.alt} loading="lazy" />
          <div>
            <h2 id="story-title" className="display-lg">Da cor ao sabor</h2>
            <ol className="story-static__acts">
              {ACTS.map((a, i) => (
                <li key={a.label}>
                  <span className="eyebrow">{pad2(i + 1)} · {a.label}</span>
                  <p className="story-static__title">{a.title.join(' ')}</p>
                  <p>{a.text(flavor)}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>
    );
  }

  const A = ACTS[act];
  return (
    <section id="jornada" ref={sectionRef} className={`story act-${act} side-${A.side} ${pinned ? 'is-pinned' : ''}`} style={style} aria-labelledby="story-title">
      <div className="story-bg" aria-hidden="true" />
      <span className="story-wash" ref={washA} aria-hidden="true" style={{ '--tint': 'var(--pig-a)', '--mask': `url(${asset('assets/tex/pigment-2.webp')})` } as CSSProperties} />
      <span className="story-wash" ref={washB} aria-hidden="true" style={{ '--tint': 'var(--pig-b)', '--mask': `url(${asset('assets/tex/pigment-4.webp')})` } as CSSProperties} />
      <span className="story-burst" ref={burstRef} aria-hidden="true" style={{ '--mask': `url(${asset('assets/tex/bloom-2.webp')})` } as CSSProperties} />
      <div className="story-sprites" aria-hidden="true">{sprites(false)}</div>
      <img ref={bottle2d} className="story-bottle-2d" src={asset(flavor.bottle.image)} alt="" aria-hidden="true" />

      <div className="story-copy">
        <p className="story-label" key={`l-${act}`}>
          <span>{pad2(act + 1)}</span> {A.label}
        </p>
        <h2 id="story-title" className="story-title" key={`t-${act}`}>
          {A.title.map((line) => (
            <span className="line" key={line}><span>{line}</span></span>
          ))}
        </h2>
        <p className="story-text" key={`x-${act}-${flavor.id}`}>{A.text(flavor)}</p>
      </div>

      <nav className="story-steps" aria-label="Momentos da jornada">
        <ol>
          {ACTS.map((s, i) => (
            <li key={s.label}>
              <button type="button" className={i === act ? 'is-active' : ''} aria-current={i === act ? 'step' : undefined} onClick={() => gotoAct(i)}>
                <span className="story-steps__num">{pad2(i + 1)}</span>
                <span className="story-steps__label">{s.label}</span>
              </button>
            </li>
          ))}
        </ol>
        <span className="story-progress" aria-hidden="true"><span ref={progressRef} /></span>
      </nav>

      {createPortal(
        <div className={`story-front ${pinned ? 'is-on' : ''}`} aria-hidden="true">{sprites(true)}</div>,
        document.body,
      )}
    </section>
  );
}
