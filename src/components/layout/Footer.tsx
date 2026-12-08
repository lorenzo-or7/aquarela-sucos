import type { CSSProperties } from 'react';
import { FLAVORS } from '../../data/flavors';
import { DEMO } from '../../data/demo';
import { BRAND } from '../../data/content';
import { href } from '../../lib/router';
import { asset } from '../../lib/assets';
import { NAV } from './Navbar';

/** Rodapé: marca, frase autoral, navegação, sabores, contato demonstrativo e assinatura OR7. */
export function Footer() {
  return (
    <footer className="footer">
      <div className="footer__wash" aria-hidden="true">
        {FLAVORS.map((f, i) => (
          <i key={f.id} style={{ '--tint': f.colors.pig[0], '--mask': `url(${asset(`assets/tex/pigment-${i + 1}.webp`)})`, '--i': i } as CSSProperties} />
        ))}
      </div>
      <div className="container footer__grid">
        <div className="footer__brand">
          <img src={asset('assets/brand/logo-light.webp')} alt="Aquarela" width={220} height={71} loading="lazy" />
          <p className="footer__motto">{BRAND.motto}</p>
        </div>
        <nav className="footer__col" aria-label="Navegação do rodapé">
          <p className="footer__h">Navegar</p>
          <ul>
            <li><a href={href('/')}>Início</a></li>
            {NAV.map((l) => <li key={l.to}><a href={href(l.to)}>{l.label}</a></li>)}
            <li><a href={href('/carrinho')}>Sacola</a></li>
          </ul>
        </nav>
        <nav className="footer__col" aria-label="Sabores">
          <p className="footer__h">Sabores</p>
          <ul>
            {FLAVORS.map((f) => <li key={f.id}><a href={href(`/produto/${f.slug}`)}><i style={{ background: f.colors.pig[0] }} aria-hidden="true" />{f.short}</a></li>)}
          </ul>
        </nav>
        <div className="footer__col">
          <p className="footer__h">Contato</p>
          <p className="footer__contact"><span className="demo-tag demo-tag--dark">Demonstração</span><br />{DEMO.contactEmail}</p>
          <p className="footer__fine">Endereço placeholder, sem caixa de entrada real. Fale pela página de <a href={href('/contato')}>contato</a> (formulário simulado).</p>
        </div>
      </div>
      <div className="container footer__base">
        <p>Proposta comercial navegável. Preços, sacola, conta e formulários são demonstrativos; nenhum dado é enviado.</p>
        <a className="footer__or7" href="https://lorenzo-or7.github.io/" target="_blank" rel="noopener noreferrer" aria-label="OR7 — portfólio de Lorenzo Orsetti">
          <img src={asset('assets/brand/or7.webp')} alt="" width={732} height={109} loading="lazy" decoding="async" />
        </a>
      </div>
    </footer>
  );
}
