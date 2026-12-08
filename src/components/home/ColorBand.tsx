import type { CSSProperties } from 'react';
import { BAND } from '../../data/content';
import { FLAVORS } from '../../data/flavors';
import { useStore } from '../../lib/store';

/** Ícones próprios, traço fino com uma gota de pigmento. */
function BandIcon({ k }: { k: string }) {
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true">
      <circle cx="33" cy="33" r="10" className="band-icon__dot" />
      {k === 'vidro' && <path {...common} d="M20 6h8v5c0 3 6 5 6 10v19a3 3 0 0 1-3 3H17a3 3 0 0 1-3-3V21c0-5 6-7 6-10zM14 26h20M14 36h20" />}
      {k === 'ml' && <><path {...common} d="M12 10h24l-3 30a3 3 0 0 1-3 2.7H18a3 3 0 0 1-3-2.7z" /><path {...common} d="M14.5 20h19M16 30h16" /></>}
      {k === 'mix' && <><circle {...common} cx="19" cy="22" r="10" /><circle {...common} cx="29" cy="22" r="10" /><path {...common} d="M24 31v9M19 40h10" /></>}
      {k === 'tempero' && <><path {...common} d="M24 12c8 0 13 6 13 14s-6 14-13 14-13-6-13-14 5-14 13-14z" /><path {...common} d="M24 12c-1-3 1-5 4-6M19 13c2 2 8 2 10 0" /></>}
    </svg>
  );
}

/**
 * Faixa "Cor, sabor e personalidade": a garrafa do palco passa por trás dela. Só fatos que os
 * rótulos e as fotos sustentam (vidro, 300 ml, integrais e mistos, um condimentado).
 */
export function ColorBand() {
  const hero = useStore((s) => s.activeHero);
  const f = FLAVORS[hero];
  return (
    <section id="faixa" className="band" aria-labelledby="band-title" style={{ '--pig-a': f.colors.pig[0], '--pig-b': f.colors.pig[1] } as CSSProperties}>
      <svg className="band__edge" viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 60V22c120 14 240 22 380 12S640 2 780 10s260 30 400 24 200-20 260-18v42z" /></svg>
      <div className="container band__in">
        <h2 id="band-title" className="band__title">Cor, sabor <span>e personalidade.</span></h2>
        <ul className="band__list">
          {BAND.map((b) => (
            <li key={b.k}>
              <BandIcon k={b.k} />
              <p className="band__k">{b.title}</p>
              <p className="band__t">{b.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
