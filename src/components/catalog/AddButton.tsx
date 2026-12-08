import { useRef, type RefObject } from 'react';
import { Plus } from 'lucide-react';
import { byId } from '../../data/flavors';
import { addToCart } from '../../lib/flyToCart';
import { store } from '../../lib/store';

/** Adiciona garrafas à sacola com o voo da garrafa recortada (origem: o packshot indicado). */
export function AddButton({ id, qty = 1, source, label, className = 'btn btn--ink btn--sm' }: { id: string; qty?: number; source: RefObject<HTMLImageElement>; label?: string; className?: string }) {
  const f = byId(id);
  const btn = useRef<HTMLButtonElement>(null);
  if (!f) return null;
  const onClick = () => {
    addToCart({
      key: `unit:${id}:${qty}`,
      bottles: qty,
      sources: Array.from({ length: Math.min(qty, 4) }, () => source.current),
      commit: (hold) => store.addUnits(id, qty, hold),
    });
  };
  return (
    <button ref={btn} type="button" className={className} onClick={onClick} aria-label={`Adicionar ${qty > 1 ? `${qty} garrafas de ` : ''}${f.name} à sacola`}>
      <Plus size={16} strokeWidth={2} aria-hidden="true" /> {label ?? 'Adicionar'}
    </button>
  );
}
