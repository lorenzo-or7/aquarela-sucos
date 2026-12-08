import type { CSSProperties } from 'react';
import { ArrowRight } from 'lucide-react';
import { FLAVORS } from '../../data/flavors';
import { asset } from '../../lib/assets';
import { href } from '../../lib/router';

/** Seja um parceiro: entrada comercial, sem prometer margem, estoque ou frete. */
export function Partner() {
  return (
    <section id="parceiros" className="partner" aria-labelledby="partner-title">
      <div className="container partner__in">
        <div className="partner__copy">
          <p className="eyebrow eyebrow--light">Seja um parceiro</p>
          <h2 id="partner-title" className="display display--light">Leve mais cor<br />ao seu negócio.</h2>
          <p className="partner__lead">Cafeterias, empórios, hotéis, restaurantes e distribuidores: uma linha de seis rótulos que se explica sozinha na prateleira.</p>
          <a className="btn btn--cream" href={href('/revendedores')}>Quero ser parceiro <ArrowRight size={17} aria-hidden="true" /></a>
        </div>
        <div className="partner__shelf" aria-hidden="true">
          {FLAVORS.map((f, k) => (
            <span key={f.id} className="partner__bottle" style={{ '--k': k, '--c': f.colors.pig[0] } as CSSProperties}>
              <img src={asset(f.pack.md)} alt="" width={400} height={500} loading="lazy" />
            </span>
          ))}
          <span className="partner__plank" />
        </div>
      </div>
    </section>
  );
}
