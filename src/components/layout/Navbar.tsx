import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Menu, Search, ShoppingBag, UserRound, X } from 'lucide-react';
import { FLAVORS } from '../../data/flavors';
import { href, useRoute } from '../../lib/router';
import { shownBottles, store, useStore } from '../../lib/store';
import { asset } from '../../lib/assets';
import { useFocusTrap, useInert } from '../ui/useFocusTrap';
import { SearchOverlay } from './SearchOverlay';
import { ENABLE_KIT_BUILDER } from '../../config/features';

export const NAV = [
  { to: '/sabores', label: 'Sabores' },
  ...(ENABLE_KIT_BUILDER ? [{ to: '/monte-sua-caixa', label: 'Monte sua caixa' }] : []),
  { to: '/nossa-essencia', label: 'Nossa essência' },
  { to: '/revendedores', label: 'Revendedores' },
];

/**
 * Navegação: links à esquerda, marca manuscrita ao centro, busca/conta/sacola à direita.
 * Na hero o fundo é transparente e o sublinhado ativo assume a cor do sabor; ao rolar vira papel
 * creme translúcido (sem blur exagerado). Celular: menu compacto com foco contido.
 */
export function Navbar() {
  const { path } = useRoute();
  const count = useStore(shownBottles);
  const pulse = useStore((s) => s.cartPulse);
  const menuOpen = useStore((s) => s.menuOpen);
  const hero = useStore((s) => s.heroShown);
  const [scrolled, setScrolled] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuRoot = useRef<HTMLDivElement>(null);
  const closeMenu = () => store.setMenuOpen(false);
  useFocusTrap(menuRef, menuOpen, closeMenu);
  useInert(menuRoot, !menuOpen);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  const home = path === '/';
  const f = FLAVORS[hero];
  const isActive = (to: string) => path === to || (to === '/sabores' && path.startsWith('/produto'));

  return (
    <>
      <header className={`navbar ${scrolled || !home ? 'is-solid' : 'is-clear'}`} style={{ '--accent': home ? f.colors.pig[0] : 'var(--gold)' } as CSSProperties}>
        <div className="navbar__in">
          <button type="button" className="nav-icon navbar__menu" onClick={() => store.setMenuOpen(true)} aria-label="Abrir menu" aria-expanded={menuOpen}>
            <Menu size={21} strokeWidth={1.7} aria-hidden="true" />
          </button>
          <nav className="navbar__links" aria-label="Principal">
            {NAV.map((l) => (
              <a key={l.to} href={href(l.to)} className={isActive(l.to) ? 'is-active' : ''} aria-current={isActive(l.to) ? 'page' : undefined}>{l.label}</a>
            ))}
          </nav>
          <a className="navbar__logo" href={href('/')} aria-label="Aquarela, página inicial">
            <img src={asset('assets/brand/logo.webp')} alt="" width={180} height={58} />
          </a>
          <div className="navbar__actions">
            <button type="button" className="nav-icon" onClick={() => store.setSearchOpen(true)} aria-label="Buscar sabores">
              <Search size={20} strokeWidth={1.7} aria-hidden="true" />
            </button>
            <a className={`nav-icon navbar__account ${path === '/minha-conta' ? 'is-active' : ''}`} href={href('/minha-conta')} aria-label="Minha conta (demonstração)">
              <UserRound size={20} strokeWidth={1.7} aria-hidden="true" />
            </a>
            <button type="button" className="nav-icon nav-bag" data-cart-target onClick={() => store.setCartOpen(true)} aria-label={`Abrir sacola, ${count} ${count === 1 ? 'garrafa' : 'garrafas'}`}>
              <ShoppingBag size={20} strokeWidth={1.7} aria-hidden="true" />
              {count > 0 && <span className="nav-bag__count" key={pulse}>{count}</span>}
            </button>
          </div>
        </div>
      </header>

      <div className={`menu ${menuOpen ? 'is-open' : ''}`} ref={menuRoot}>
        <div className="menu-scrim" onClick={closeMenu} />
        <div className="menu-panel" ref={menuRef} role="dialog" aria-modal="true" aria-label="Menu">
          <div className="menu-head">
            <img src={asset('assets/brand/logo-light.webp')} alt="Aquarela" width={130} height={42} />
            <button type="button" className="nav-icon" onClick={closeMenu} aria-label="Fechar menu"><X size={22} strokeWidth={1.7} aria-hidden="true" /></button>
          </div>
          <nav aria-label="Menu principal">
            <ul className="menu-links">
              {[{ to: '/', label: 'Início' }, ...NAV, { to: '/minha-conta', label: 'Minha conta' }, { to: '/contato', label: 'Contato' }].map((l, i) => (
                <li key={l.to} style={{ '--i': i } as CSSProperties}>
                  <a href={href(l.to)} onClick={closeMenu} aria-current={path === l.to ? 'page' : undefined}>{l.label}</a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="menu-swatches" aria-hidden="true">
            {FLAVORS.map((x) => <i key={x.id} style={{ background: x.colors.pig[0] }} />)}
          </div>
        </div>
      </div>

      <SearchOverlay />
    </>
  );
}
