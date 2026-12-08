import type { CSSProperties } from 'react';
import { href, usePageMeta } from '../lib/router';
import { asset } from '../lib/assets';
import { FLAVORS } from '../data/flavors';

/** 404 autoral: uma paleta com um godê vazio, o sétimo sabor que não existe. */
export default function NotFound() {
  usePageMeta('Página não encontrada');
  return (
    <div className="page notfound">
      <div className="container notfound__in">
        <ul className="notfound__pans" aria-hidden="true">
          {FLAVORS.map((f) => <li key={f.id} style={{ '--c': f.colors.pig[0], '--mask': `url(${asset('assets/tex/pigment-2.webp')})` } as CSSProperties} />)}
          <li className="is-empty" />
        </ul>
        <p className="eyebrow">Erro 404</p>
        <h1 className="display-xl">Essa cor ainda<br />não foi pintada.</h1>
        <p className="lead">O endereço não existe ou mudou de lugar. Os seis sabores continuam onde sempre estiveram.</p>
        <div className="row-actions">
          <a className="btn btn--ink" href={href('/')}>Voltar ao início</a>
          <a className="btn btn--ghost" href={href('/sabores')}>Ver os sabores</a>
        </div>
      </div>
    </div>
  );
}
