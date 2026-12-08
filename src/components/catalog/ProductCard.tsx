import { useRef, type CSSProperties } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { KIND_LABEL, type Flavor, indexOf } from '../../data/flavors';
import { DEMO } from '../../data/demo';
import { formatBRL, pad2 } from '../../lib/format2';
import { href } from '../../lib/router';
import { asset } from '../../lib/assets';
import { Packshot } from './Packshot';
import { AddButton } from './AddButton';

/**
 * Card editorial da coleção: fundo de packshot uniforme (areia) em toda a grade; a cor do sabor
 * aparece só na amostra de pigmento, na moldura e no hover. Ações sempre visíveis (toque = hover).
 */
export function ProductCard({ f, landing = false, eager = false, headingLevel = 3 }: { f: Flavor; landing?: boolean; eager?: boolean; headingLevel?: 2 | 3 }) {
  const img = useRef<HTMLImageElement>(null);
  const H = headingLevel === 2 ? 'h2' : 'h3';
  const n = indexOf(f.id) + 1;
  return (
    <article className="pcard" style={{ '--pig-a': f.colors.pig[0], '--pig-b': f.colors.pig[1], '--f-bg': f.colors.bg, '--mask': `url(${asset(`assets/tex/pigment-${(n % 6) + 1}.webp`)})` } as CSSProperties}>
      <a className="pcard__media" href={href(`/produto/${f.slug}`)} tabIndex={-1} aria-hidden="true" {...(landing ? { 'data-card-slot': f.id } : {})}>
        <span className="pcard__stain" />
        <Packshot ref={img} id={f.id} eager={eager} sizes="(max-width: 760px) 46vw, 300px" />
      </a>
      <div className="pcard__body">
        <p className="pcard__kind"><span className="chip-swatch" aria-hidden="true" />Nº {pad2(n)} · {KIND_LABEL[f.kind]}</p>
        <H className="pcard__name"><a href={href(`/produto/${f.slug}`)}>{f.name}</a></H>
        <p className="pcard__ing">{f.ingredients.join(' + ')} · vidro 300 ml</p>
        <div className="pcard__foot">
          <p className="price"><span>{formatBRL(DEMO.unitPriceCents)}</span><small>preço de exemplo</small></p>
          <div className="pcard__actions">
            <a className="icon-link" href={href(`/produto/${f.slug}`)} aria-label={`Detalhes de ${f.name}`}><ArrowUpRight size={18} strokeWidth={1.8} aria-hidden="true" /></a>
            <AddButton id={f.id} source={img} />
          </div>
        </div>
      </div>
    </article>
  );
}
