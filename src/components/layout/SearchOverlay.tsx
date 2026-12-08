import { useRef, useState, type CSSProperties } from 'react';
import { ArrowUpRight, Search, X } from 'lucide-react';
import { searchFlavors } from '../../lib/search';
import { KIND_LABEL } from '../../data/flavors';
import { href } from '../../lib/router';
import { store, useStore } from '../../lib/store';
import { asset } from '../../lib/assets';
import { useFocusTrap, useInert } from '../ui/useFocusTrap';

/** Busca dos seis sabores por nome e ingrediente, ignorando acentos e maiúsculas. */
export function SearchOverlay() {
  const open = useStore((s) => s.searchOpen);
  const [q, setQ] = useState('');
  const panel = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const close = () => { store.setSearchOpen(false); setQ(''); };
  useFocusTrap(panel, open, close);
  useInert(root, !open);
  const results = searchFlavors(q);

  return (
    <div className={`search ${open ? 'is-open' : ''}`} ref={root}>
      <div className="search-scrim" onClick={close} />
      <div className="search-panel" ref={panel} role="dialog" aria-modal="true" aria-label="Buscar sabores">
        <div className="search-field">
          <Search size={20} strokeWidth={1.7} aria-hidden="true" />
          <label className="sr-only" htmlFor="search-input">Buscar por sabor ou ingrediente</label>
          <input id="search-input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Busque por sabor ou fruta: goiaba, maca, citrico…" autoComplete="off" />
          <button type="button" className="nav-icon" onClick={close} aria-label="Fechar busca"><X size={20} strokeWidth={1.7} aria-hidden="true" /></button>
        </div>
        <p className="search-count" aria-live="polite">{results.length ? `${results.length} ${results.length === 1 ? 'sabor encontrado' : 'sabores encontrados'}` : 'Nenhum sabor com esse nome ou ingrediente.'}</p>
        <ul className="search-results">
          {results.map((f) => (
            <li key={f.id} style={{ '--pig-a': f.colors.pig[0] } as CSSProperties}>
              <a href={href(`/produto/${f.slug}`)} onClick={close}>
                <img src={asset(f.pack.sm)} alt="" width={200} height={250} />
                <span>
                  <strong>{f.name}</strong>
                  <small>{KIND_LABEL[f.kind]} · {f.ingredients.join(' + ')}</small>
                </span>
                <ArrowUpRight size={18} aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
