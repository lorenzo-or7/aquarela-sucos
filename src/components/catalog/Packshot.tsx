import { forwardRef } from 'react';
import { byId } from '../../data/flavors';
import { asset } from '../../lib/assets';

/**
 * Packshot único (porte do Packshot da Mitto V2): garrafa com alfa real no quadro comum 800×1000,
 * base sempre na mesma linha (95,5%), mesma escala física para os seis sabores, sombra de contato
 * em CSS. O quadro tem a proporção exata do arquivo, então a caixa da garrafa (data-box) vale em
 * pixels de tela: o voo à sacola, a caixa montada e o pouso do 3D recortam só a garrafa.
 */
interface Props {
  id: string;
  size?: 'sm' | 'md' | 'lg';
  eager?: boolean;
  sizes?: string;
  className?: string;
  alt?: string;
}

export const Packshot = forwardRef<HTMLImageElement, Props>(function Packshot({ id, size = 'md', eager = false, sizes, className = '', alt = '' }, ref) {
  const f = byId(id);
  if (!f) return null;
  const src = size === 'lg' ? f.pack.src : size === 'sm' ? f.pack.sm : f.pack.md;
  return (
    <span className={`ps ${className}`}>
      <img
        ref={ref}
        src={asset(src)}
        srcSet={sizes ? `${asset(f.pack.sm)} 200w, ${asset(f.pack.md)} 400w, ${asset(f.pack.src)} 800w` : undefined}
        sizes={sizes}
        width={800}
        height={1000}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        draggable={false}
        data-box={f.pack.box}
      />
    </span>
  );
});
