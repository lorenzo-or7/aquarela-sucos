import { useEffect, useRef, useState, type CSSProperties } from 'react';
import gsap from 'gsap';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { FLAVORS } from '../../data/flavors';
import { asset } from '../../lib/assets';
import { pad2, prefersReducedMotion } from '../../lib/motion';
import { href } from '../../lib/router';

/**
 * Galeria de campanhas — exposição: uma imagem dominante 16:9 inteira (contain, sem cortar tampa
 * ou rótulo), seletor de cores com nomes, posição atual e microtexto sensorial. A próxima imagem
 * é decodificada antes e revelada por uma máscara orgânica que floresce (mask-size), com leve
 * deslocamento; a anterior permanece embaixo até o fim (sem piscada).
 */
export function Campaigns() {
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(0);
  const [under, setUnder] = useState<number | null>(null);
  const topRef = useRef<HTMLImageElement>(null);
  const busy = useRef(false);
  const f = FLAVORS[shown];

  const go = async (to: number) => {
    const n = (to + FLAVORS.length) % FLAVORS.length;
    if (n === i || busy.current) return;
    setI(n);
    const img = new Image();
    img.src = asset(FLAVORS[n].campaign.src);
    try { await img.decode(); } catch { /* segue mesmo assim */ }
    if (prefersReducedMotion()) { setShown(n); return; }
    busy.current = true;
    setUnder(shown);
    setShown(n);
  };

  useEffect(() => {
    const el = topRef.current;
    if (under === null || !el) return;
    const tl = gsap.timeline({ onComplete: () => { busy.current = false; setUnder(null); gsap.set(el, { clearProps: 'transform,opacity,translate,rotate,scale,visibility' }); } });
    tl.fromTo(el, { '--m': '0%', scale: 1.04, xPercent: 1.2 } as gsap.TweenVars, { '--m': '320%', scale: 1, xPercent: 0, duration: 1.15, ease: 'power2.inOut' } as gsap.TweenVars);
    return () => { tl.kill(); };
  }, [under]);

  return (
    <section id="campanhas" className="campaigns" aria-labelledby="campaigns-title" style={{ '--pig-a': f.colors.pig[0], '--pig-b': f.colors.pig[1], '--f-bg': f.colors.bg } as CSSProperties}>
      <div className="container campaigns__in">
        <header className="campaigns__head">
          <p className="eyebrow">Exposição</p>
          <h2 id="campaigns-title" className="display">Cada sabor,<br />uma tela.</h2>
        </header>

        <figure className="campaigns__frame">
          <div className="campaigns__media">
            {under !== null && <img className="campaigns__img" src={asset(FLAVORS[under].campaign.src)} alt="" aria-hidden="true" width={1672} height={941} />}
            <img ref={topRef} key={shown} className={`campaigns__img ${under !== null ? 'is-revealing' : ''}`} src={asset(f.campaign.src)} srcSet={`${asset(f.campaign.md)} 960w, ${asset(f.campaign.src)} 1672w`} sizes="(max-width: 760px) 100vw, 70vw" alt={`Campanha do ${f.name}: garrafa entre frutas e fundo em aquarela`} width={1672} height={941} style={{ '--bloom': `url(${asset('assets/tex/bloom-1.webp')})` } as CSSProperties} />
          </div>
          <figcaption className="campaigns__cap">
            <span className="campaigns__no">{pad2(shown + 1)} <i>/ {pad2(FLAVORS.length)}</i></span>
            <span className="campaigns__name">{f.short}</span>
            <span className="campaigns__note">{f.tasting}</span>
            <a className="btn-link" href={href(`/produto/${f.slug}`)}>Ver o sabor <ArrowRight size={15} aria-hidden="true" /></a>
          </figcaption>
        </figure>

        <div className="campaigns__controls">
          <ul className="swatches" aria-label="Escolher campanha por sabor">
            {FLAVORS.map((x, k) => (
              <li key={x.id}>
                <button type="button" className={`swatch ${k === i ? 'is-active' : ''}`} aria-pressed={k === i} onClick={() => go(k)} style={{ '--c': x.colors.pig[0], '--c2': x.colors.pig[1] } as CSSProperties}>
                  <i aria-hidden="true" /><span>{x.ingredients.join(' + ')}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="campaigns__arrows">
            <button type="button" className="ctrl" onClick={() => go(i - 1)} aria-label="Campanha anterior"><ArrowLeft size={17} aria-hidden="true" /></button>
            <button type="button" className="ctrl" onClick={() => go(i + 1)} aria-label="Próxima campanha"><ArrowRight size={17} aria-hidden="true" /></button>
          </div>
        </div>
      </div>
    </section>
  );
}
