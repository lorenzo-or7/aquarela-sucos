import { ArrowRight } from 'lucide-react';
import { FLAVORS } from '../../data/flavors';
import { href } from '../../lib/router';
import { ProductCard } from '../catalog/ProductCard';
import { Stroke } from '../ui/Pigment';

/**
 * Paleta de sabores na home: coleção editorial em ritmo assimétrico (colunas deslocadas, abertura
 * tipográfica), não uma grade de cards idênticos. Os cards levam data-card-slot: a garrafa do
 * palco 3D pousa no card do sabor ativo.
 */
export function Collection() {
  return (
    <section id="colecao" className="collection" aria-labelledby="collection-title">
      <div className="container collection__in">
        <header className="collection__head">
          <p className="eyebrow">A paleta</p>
          <h2 id="collection-title" className="display">Seis cores,<br />seis sabores.</h2>
          <Stroke tint="var(--gold)" n={2} className="collection__stroke" />
          <p className="lead">Dois integrais, três mistos com maçã e um condimentado. Todos em garrafa de vidro de 300 ml, com rótulo ilustrado em aquarela.</p>
          <a className="btn-link" href={href('/sabores')}>Filtrar e buscar na coleção <ArrowRight size={16} aria-hidden="true" /></a>
        </header>
        <div className="collection__grid">
          {FLAVORS.map((f, i) => (
            <div key={f.id} className={`collection__cell c-${i}`}>
              <ProductCard f={f} landing eager={i < 3} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
