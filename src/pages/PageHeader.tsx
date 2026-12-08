import type { CSSProperties, ReactNode } from 'react';
import { asset } from '../lib/assets';

/** Cabeçalho das páginas internas: título em Calistoga sobre uma mancha de pigmento única por página. */
export function PageHeader({ eyebrow, title, lead, children, tint = '#DCC8E5', tint2 = '#F4E3A3', n = 1 }: { eyebrow: string; title: ReactNode; lead?: ReactNode; children?: ReactNode; tint?: string; tint2?: string; n?: number }) {
  return (
    <header className="page-head" style={{ '--tint': tint, '--tint2': tint2, '--mask': `url(${asset(`assets/tex/pigment-${n}.webp`)})`, '--mask2': `url(${asset(`assets/tex/stroke-${(n % 3) + 1}.webp`)})` } as CSSProperties}>
      <span className="page-head__wash" aria-hidden="true" />
      <span className="page-head__stroke" aria-hidden="true" />
      <div className="container page-head__in">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="display-xl">{title}</h1>
        {lead && <p className="lead page-head__lead">{lead}</p>}
        {children}
      </div>
    </header>
  );
}
