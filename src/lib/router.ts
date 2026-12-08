import { useEffect, useSyncExternalStore } from 'react';

/**
 * Roteamento por hash (#/sabores): hospedagem estática, refresh e deep link sem configuração de
 * servidor, em qualquer subdiretório (porte de mitto-brasil/src/lib/router.ts).
 */
export interface Route {
  path: string;
  parts: string[];
  query: URLSearchParams;
}

function read(): Route {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const [p, q = ''] = raw.split('?');
  const path = ('/' + p.replace(/^\/+/, '')).replace(/\/+$/, '') || '/';
  return { path, parts: path.split('/').filter(Boolean), query: new URLSearchParams(q) };
}

let current = typeof window !== 'undefined' ? read() : { path: '/', parts: [], query: new URLSearchParams() };
const subs = new Set<() => void>();
if (typeof window !== 'undefined') {
  window.addEventListener('hashchange', () => {
    current = read();
    subs.forEach((s) => s());
  });
}

export function useRoute() {
  return useSyncExternalStore(
    (fn) => {
      subs.add(fn);
      return () => subs.delete(fn);
    },
    () => current,
    () => current,
  );
}

export const href = (to: string) => `#${to}`;
export function navigate(to: string) {
  if (window.location.hash === `#${to}`) return;
  window.location.hash = to;
}

/** Título e descrição por página. */
export function usePageMeta(title: string, description?: string) {
  useEffect(() => {
    document.title = title ? `${title} · Aquarela` : 'Aquarela · Toda cor tem um sabor';
    if (description) document.querySelector('meta[name="description"]')?.setAttribute('content', description);
  }, [title, description]);
}
