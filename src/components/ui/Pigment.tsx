import type { CSSProperties } from 'react';
import { asset } from '../../lib/assets';

/** Mancha de aquarela: máscara pré-renderizada tingida no CSS (sem filtros em tempo real). */
export function Pigment({ tint, n = 1, className = '', style }: { tint: string; n?: number; className?: string; style?: CSSProperties }) {
  return (
    <span
      className={`pigment ${className}`}
      aria-hidden="true"
      style={{ '--tint': tint, '--mask': `url(${asset(`assets/tex/pigment-${((n - 1) % 6) + 1}.webp`)})`, ...style } as CSSProperties}
    />
  );
}

/** Pincelada horizontal (separadores e sublinhados). */
export function Stroke({ tint, n = 1, className = '' }: { tint: string; n?: number; className?: string }) {
  return (
    <span
      className={`stroke ${className}`}
      aria-hidden="true"
      style={{ '--tint': tint, '--mask': `url(${asset(`assets/tex/stroke-${((n - 1) % 3) + 1}.webp`)})` } as CSSProperties}
    />
  );
}

/** Etiqueta discreta de demonstração, localizada onde importa. */
export function DemoTag({ children = 'Demonstração' }: { children?: string }) {
  return <span className="demo-tag">{children}</span>;
}
