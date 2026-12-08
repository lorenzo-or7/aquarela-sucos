import type { CSSProperties } from 'react';
import { ArrowRight } from 'lucide-react';
import { FLAVORS } from '../data/flavors';
import { BRAND } from '../data/content';
import { asset } from '../lib/assets';
import { href, usePageMeta } from '../lib/router';
import { Reveal } from '../components/ui/Reveal';
import { PageHeader } from './PageHeader';

const PALETTE = [
  { name: 'Azul-marinho', hex: '#1E214F', use: 'Texto, marca, contraste' },
  { name: 'Azul de apoio', hex: '#3A427A', use: 'Estados e detalhes' },
  { name: 'Creme', hex: '#F6F1E8', use: 'Papel de fundo' },
  { name: 'Areia', hex: '#EEE6D8', use: 'Superfícies' },
  { name: 'Pêssego', hex: '#F3D5C6', use: 'Aguada quente' },
  { name: 'Manteiga', hex: '#F4E3A3', use: 'Luz' },
  { name: 'Verde pastel', hex: '#C9D8B6', use: 'Folha' },
  { name: 'Lavanda', hex: '#DCC8E5', use: 'Sombra fria' },
  { name: 'Dourado', hex: '#C9A55A', use: 'Tampa, filete' },
];

/** Nossa essência: a proposta de marca (cor, rótulo, vidro). Nenhuma história ou origem inventada. */
export default function Essence() {
  usePageMeta('Nossa essência', 'A proposta visual da Aquarela: a cor antes do sabor, rótulos em aquarela e garrafas de vidro.');
  return (
    <div className="page essence-page">
      <PageHeader eyebrow="Nossa essência" title={<>A natureza pinta.<br />A Aquarela dá sabor.</>} lead="Uma marca construída sobre uma ideia simples: o suco é a primeira tinta da garrafa." tint="#DCC8E5" tint2="#F3D5C6" n={5} />

      <section className="container ess-block" aria-labelledby="ess-1">
        <Reveal className="ess-num">01</Reveal>
        <div>
          <h2 id="ess-1" className="display-md">A cor vem primeiro.</h2>
          <p className="lead">Antes de abrir a garrafa, você já sabe o que esperar. O vidro deixa o suco aparecer inteiro: o roxo da uva, o laranja da tangerina, o coral da goiaba. {BRAND.opening}</p>
        </div>
      </section>

      <section className="ess-labels" aria-labelledby="ess-2">
        <div className="container">
          <h2 id="ess-2" className="display-md">Cada rótulo é uma pintura.</h2>
          <p className="lead">As frutas aparecem em aquarela, com bordas que escorrem e manchas que se misturam, sobre um papel creme. Os seis rótulos formam uma só coleção.</p>
        </div>
        <ul className="ess-labels__row">
          {FLAVORS.map((f, k) => (
            <Reveal as="li" key={f.id} delay={k * 60} className="ess-label">
              <a href={href(`/produto/${f.slug}`)} style={{ '--c': f.colors.pig[0] } as CSSProperties}>
                <img src={asset(f.pack.label)} alt={`Detalhe do rótulo do ${f.name}`} loading="lazy" width={f.bottle.meta.labelCrop[0]} height={f.bottle.meta.labelCrop[1]} />
                <span>{f.short}</span>
              </a>
            </Reveal>
          ))}
        </ul>
      </section>

      <section className="container ess-block" aria-labelledby="ess-3">
        <Reveal className="ess-num">02</Reveal>
        <div>
          <h2 id="ess-3" className="display-md">Vidro, 300 ml, tampa dourada.</h2>
          <p className="lead">Todos os sabores dividem a mesma garrafa: transparente, do tamanho de um copo, fechada por uma tampa dourada que liga a coleção. Muda a cor, a forma continua.</p>
        </div>
      </section>

      <section className="container ess-palette" aria-labelledby="ess-4">
        <h2 id="ess-4" className="display-md">A paleta da marca</h2>
        <p className="lead">Um azul-marinho que vem do logotipo, papéis claros e pigmentos suaves para deixar as frutas falarem.</p>
        <ul className="palette-grid">
          {PALETTE.map((p) => (
            <li key={p.hex} style={{ '--c': p.hex } as CSSProperties}>
              <i aria-hidden="true" />
              <strong>{p.name}</strong>
              <span>{p.hex}</span>
              <small>{p.use}</small>
            </li>
          ))}
        </ul>
      </section>

      <section className="container ess-photo" aria-label="Coleção">
        <img src={asset('assets/campaigns/colecao.webp')} alt="Garrafas Aquarela lado a lado sobre fundo claro" loading="lazy" width={1600} height={900} />
        <div className="ess-photo__cta">
          <p className="display-md">Seis cores. Qual é a sua?</p>
          <a className="btn btn--ink" href={href('/sabores')}>Descubra os sabores <ArrowRight size={17} aria-hidden="true" /></a>
        </div>
      </section>
      <p className="container fine ess-note">Esta página apresenta a proposta visual da marca. Informações sobre a empresa, origem das frutas e processos serão publicadas a partir de dados oficiais.</p>
    </div>
  );
}
