import type { CSSProperties } from 'react';
import { ArrowRight } from 'lucide-react';
import { BRAND } from '../../data/content';
import { asset } from '../../lib/assets';
import { href } from '../../lib/router';
import { Reveal } from '../ui/Reveal';

/** Essência Aquarela: papel, pigmento, frase de marca e a fotografia coletiva dos rótulos. */
export function EssenceTeaser() {
  return (
    <section id="essencia" className="essence" aria-labelledby="essence-title">
      <div className="container essence__in">
        <Reveal className="essence__photo">
          <span className="essence__wash" aria-hidden="true" style={{ '--mask': `url(${asset('assets/tex/pigment-3.webp')})` } as CSSProperties} />
          <img src={asset('assets/campaigns/colecao.webp')} srcSet={`${asset('assets/campaigns/colecao-md.webp')} 900w, ${asset('assets/campaigns/colecao.webp')} 1600w`} sizes="(max-width: 760px) 100vw, 56vw" alt="Garrafas Aquarela lado a lado: maçã e caju, tomate condimentado, maçã e manga, maçã e goiaba e tangerina" width={1600} height={900} loading="lazy" />
          <span className="essence__tag">Fotografia de produto · coleção</span>
        </Reveal>
        <div className="essence__copy">
          <p className="eyebrow">Essência</p>
          <h2 id="essence-title" className="essence__quote">
            <span>A natureza pinta.</span>
            <span>A Aquarela <em>dá sabor.</em></span>
          </h2>
          <p className="lead">Cada rótulo traz a fruta em aquarela e cada garrafa deixa o suco à mostra. A ideia é simples: você vê a cor antes de sentir o sabor — e escolhe pelo tom do momento.</p>
          <a className="btn-link" href={href('/nossa-essencia')}>Conheça a proposta <ArrowRight size={16} aria-hidden="true" /></a>
        </div>
      </div>
      <p className="essence__marquee" aria-hidden="true">{BRAND.opening} {BRAND.opening}</p>
    </section>
  );
}
