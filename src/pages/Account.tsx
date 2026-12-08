import { useState, type CSSProperties } from 'react';
import { Heart, Package, User } from 'lucide-react';
import { FLAVORS } from '../data/flavors';
import { href, usePageMeta } from '../lib/router';
import { useStore, cartBottles } from '../lib/store';
import { plural } from '../lib/format';
import { DemoTag } from '../components/ui/Pigment';
import { PageHeader } from './PageHeader';

/**
 * Minha conta (demonstração): sem senha, sem autenticação simulada, sem dados pessoais.
 * Mostra a estrutura da área do cliente; a paleta favorita vive só nesta tela.
 */
export default function Account() {
  usePageMeta('Minha conta', 'Área do cliente Aquarela (demonstração).');
  const bottles = useStore(cartBottles);
  const [fav, setFav] = useState<string[]>([]);
  const toggle = (id: string) => setFav((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]));

  return (
    <div className="page account-page">
      <PageHeader eyebrow="Minha conta" title="Sua paleta." lead="Prévia da área do cliente. Nesta demonstração não há login, senha nem cadastro: nada do que você marcar aqui é salvo." tint="#F3D5C6" tint2="#DCC8E5" n={3}>
        <DemoTag>Área demonstrativa · sem autenticação</DemoTag>
      </PageHeader>
      <div className="container account-grid">
        <section className="acc-card" aria-labelledby="acc-1">
          <User size={20} aria-hidden="true" />
          <h2 id="acc-1">Acesso</h2>
          <p>O acesso à conta será conectado ao sistema da loja na implantação. Este protótipo não coleta credenciais.</p>
        </section>
        <section className="acc-card" aria-labelledby="acc-2">
          <Package size={20} aria-hidden="true" />
          <h2 id="acc-2">Pedidos</h2>
          <p>Nenhum pedido real. Sua sacola atual tem {plural(bottles, 'garrafa', 'garrafas')}.</p>
          <a className="btn-link" href={href('/carrinho')}>Abrir a sacola</a>
        </section>
        <section className="acc-card acc-card--wide" aria-labelledby="acc-3">
          <Heart size={20} aria-hidden="true" />
          <h2 id="acc-3">Sabores favoritos</h2>
          <p>Toque para montar sua paleta (só nesta tela).</p>
          <ul className="fav-pans">
            {FLAVORS.map((f) => {
              const on = fav.includes(f.id);
              return (
                <li key={f.id}>
                  <button type="button" className={`fav-pan ${on ? 'is-on' : ''}`} aria-pressed={on} onClick={() => toggle(f.id)} style={{ '--c': f.colors.pig[0], '--c2': f.colors.pig[1] } as CSSProperties}>
                    <i aria-hidden="true" /><span>{f.short}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="fine" aria-live="polite">{fav.length ? `${plural(fav.length, 'cor escolhida', 'cores escolhidas')}.` : 'Nenhuma cor escolhida ainda.'}</p>
        </section>
      </div>
    </div>
  );
}
