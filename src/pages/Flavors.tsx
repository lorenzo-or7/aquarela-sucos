import { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import { FILTERS, searchFlavors } from '../lib/search';
import type { Kind } from '../data/flavors';
import { ProductCard } from '../components/catalog/ProductCard';
import { DemoTag } from '../components/ui/Pigment';
import { navigate, useRoute, usePageMeta } from '../lib/router';
import { plural } from '../lib/format';
import { PageHeader } from './PageHeader';

export default function Flavors() {
  usePageMeta('Sabores', 'Os seis sabores Aquarela: integrais, mistos e condimentado, em garrafa de vidro de 300 ml.');
  const { query } = useRoute();
  const [q, setQ] = useState(query.get('q') ?? '');
  const [kind, setKind] = useState<Kind | 'todos'>((query.get('tipo') as Kind) || 'todos');
  const list = searchFlavors(q, kind);

  // mantém busca e filtro no endereço (compartilhável), sem empilhar histórico a cada tecla
  useEffect(() => {
    const p = new URLSearchParams();
    if (q.trim()) p.set('q', q.trim());
    if (kind !== 'todos') p.set('tipo', kind);
    const s = p.toString();
    const next = `#/sabores${s ? `?${s}` : ''}`;
    if (window.location.hash !== next) history.replaceState(null, '', next);
  }, [q, kind]);

  return (
    <div className="page flavors-page">
      <PageHeader eyebrow="Coleção · 6 sabores" title={<>Escolha<br />pela cor.</>} lead="Dois integrais, três mistos com maçã e um condimentado. Todos em garrafa de vidro de 300 ml com tampa dourada." tint="#F3D5C6" tint2="#C9D8B6" n={2} />
      <div className="container">
        <div className="catalog-tools">
          <div className="chips" role="group" aria-label="Filtrar por tipo">
            {FILTERS.map((x) => (
              <button key={x.id} type="button" className={`chip ${kind === x.id ? 'is-active' : ''}`} aria-pressed={kind === x.id} onClick={() => setKind(x.id)}>{x.label}</button>
            ))}
          </div>
          <label className="field-search">
            <Search size={17} aria-hidden="true" />
            <span className="sr-only">Buscar por nome ou fruta</span>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar: manga, uva, tomate…" autoComplete="off" />
            {q && <button type="button" className="field-search__clear" onClick={() => setQ('')} aria-label="Limpar busca"><X size={15} aria-hidden="true" /></button>}
          </label>
        </div>
        <p className="catalog-count" role="status">{plural(list.length, 'sabor', 'sabores')} {q || kind !== 'todos' ? 'encontrados' : 'na coleção'} <DemoTag>Preços de exemplo</DemoTag></p>
        {list.length ? (
          <div className="catalog-grid">
            {list.map((f, k) => <ProductCard key={f.id} f={f} eager={k < 3} headingLevel={2} />)}
          </div>
        ) : (
          <div className="empty">
            <p className="display-md">Nenhuma cor com esse nome.</p>
            <p>Tente o nome de uma fruta (goiaba, manga, caju, maçã, uva, tangerina ou tomate) ou limpe os filtros.</p>
            <button type="button" className="btn btn--ink" onClick={() => { setQ(''); setKind('todos'); navigate('/sabores'); }}>Ver todos os sabores</button>
          </div>
        )}
      </div>
    </div>
  );
}
