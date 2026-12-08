import { FLAVORS, KIND_LABEL, type Flavor, type Kind } from '../data/flavors';
import { normalize } from './format';

/** busca por nome e ingrediente, sem diferenciar acentos e maiúsculas */
export function searchFlavors(q: string, kind: Kind | 'todos' = 'todos'): Flavor[] {
  const n = normalize(q);
  return FLAVORS.filter((f) => {
    if (kind !== 'todos' && f.kind !== kind) return false;
    if (!n) return true;
    const hay = normalize([f.name, f.short, ...f.ingredients, ...f.terms, KIND_LABEL[f.kind]].join(' '));
    return n.split(/\s+/).every((t) => hay.includes(t));
  });
}

export const FILTERS: { id: Kind | 'todos'; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'integral', label: 'Integrais' },
  { id: 'misto', label: 'Mistos' },
  { id: 'condimentado', label: 'Condimentado' },
];
