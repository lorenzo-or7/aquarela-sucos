import { useSyncExternalStore } from 'react';
import { FLAVOR_COUNT, byId, type FlavorId } from '../data/flavors';
import { BOX_FORMATS, DEMO, formatById } from '../data/demo';
import { type CartLine } from './commerce';
import { plural } from './format';
import { mod } from './motion';

/**
 * Estado central (padrão PULSE/Mitto, sem dependência extra):
 *  · heroShown — sabor exibido na hero (muda no início da troca; só hero e navbar escutam);
 *  · activeHero — sabor assentado (muda depois da troca, fora do caminho da animação);
 *  · kit — a caixa em montagem: estado único, cards e posições sempre sincronizados;
 *  · carrinho persistido em `aquarela.cart` com versão. Nenhum dado pessoal é guardado.
 */
export type Slot = { uid: number; id: FlavorId } | null;
export interface KitState { formatId: 'cx6' | 'cx12'; slots: Slot[] }

export interface State {
  heroShown: number;
  activeHero: number;
  lines: CartLine[];
  kit: KitState;
  cartOpen: boolean;
  menuOpen: boolean;
  searchOpen: boolean;
  announce: string;
  cartPulse: number;
  /** garrafas já registradas cujo voo ainda não pousou: o contador só sobe no impacto */
  inFlight: number;
}

const KEY = 'aquarela.cart';
const VERSION = 1;

function valid(l: CartLine) {
  if (!l || !(l.qty > 0)) return false;
  if (l.kind === 'unit') return !!byId(l.productId);
  if (l.kind === 'box') {
    const f = formatById(l.formatId);
    const n = Object.entries(l.items ?? {}).reduce((s, [id, q]) => s + (byId(id) ? q : 0), 0);
    return !!f && n === f.capacity;
  }
  return false;
}
function loadLines(): CartLine[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const data = JSON.parse(raw);
    if (data?.v !== VERSION || !Array.isArray(data.lines)) return [];
    return data.lines.filter(valid);
  } catch {
    return [];
  }
}
function saveLines(lines: CartLine[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ v: VERSION, lines }));
  } catch {
    /* armazenamento indisponível: a sacola vive só nesta sessão */
  }
}

let UID = 1;
const emptySlots = (n: number): Slot[] => Array.from({ length: n }, () => null);

let state: State = {
  heroShown: 0,
  activeHero: 0,
  lines: typeof window !== 'undefined' ? loadLines() : [],
  kit: { formatId: 'cx6', slots: emptySlots(6) },
  cartOpen: false,
  menuOpen: false,
  searchOpen: false,
  announce: '',
  cartPulse: 0,
  inFlight: 0,
};

const listeners = new Set<() => void>();
function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  if (patch.lines) saveLines(state.lines);
  listeners.forEach((l) => l());
}

const boxKey = (formatId: string, items: Record<string, number>) =>
  `box:${formatId}:${Object.entries(items).filter(([, q]) => q > 0).sort().map(([k, q]) => `${k}=${q}`).join(',')}`;
/** com voo: segura o contador até o impacto; sem voo: pulso imediato */
const held = (hold: number): Partial<State> => (hold > 0 ? { inFlight: state.inFlight + hold } : { cartPulse: state.cartPulse + 1 });

export const kitItems = (slots: Slot[]) => {
  const o: Record<string, number> = {};
  for (const s of slots) if (s) o[s.id] = (o[s.id] ?? 0) + 1;
  return o;
};

export const store = {
  get: () => state,
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  setHero(index: number) {
    const i = mod(index, FLAVOR_COUNT);
    if (i !== state.activeHero || i !== state.heroShown) set({ activeHero: i, heroShown: i });
  },
  previewHero(index: number) {
    const i = mod(index, FLAVOR_COUNT);
    if (i !== state.heroShown) set({ heroShown: i });
  },
  release(n: number) { if (n > 0) set({ inFlight: Math.max(0, state.inFlight - n), cartPulse: state.cartPulse + 1 }); },

  /* ---------------------------------------------------------------- sacola */
  addUnits(productId: string, qty: number, hold = 0) {
    const key = `unit:${productId}`;
    const lines = [...state.lines];
    const hit = lines.findIndex((l) => l.key === key);
    if (hit >= 0) lines[hit] = { ...lines[hit], qty: Math.min(DEMO.maxQty, lines[hit].qty + qty) };
    else lines.push({ key, kind: 'unit', productId, qty: Math.min(DEMO.maxQty, qty) });
    const name = byId(productId)?.short ?? 'Sabor';
    set({ lines, announce: `${name}: ${plural(qty, 'garrafa adicionada', 'garrafas adicionadas')} à sacola.`, ...held(hold) });
  },
  addBox(formatId: string, items: Record<string, number>, hold = 0) {
    const clean = Object.fromEntries(Object.entries(items).filter(([, q]) => q > 0));
    const key = boxKey(formatId, clean);
    const lines = [...state.lines];
    const hit = lines.findIndex((l) => l.key === key);
    if (hit >= 0) lines[hit] = { ...lines[hit], qty: Math.min(DEMO.maxQty, lines[hit].qty + 1) };
    else lines.push({ key, kind: 'box', formatId, items: clean, qty: 1 });
    set({ lines, announce: 'Caixa montada adicionada à sacola.', ...held(hold) });
  },
  setQty(key: string, qty: number) {
    const n = Math.max(0, Math.min(DEMO.maxQty, Math.round(qty)));
    const lines = n === 0 ? state.lines.filter((l) => l.key !== key) : state.lines.map((l) => (l.key === key ? { ...l, qty: n } : l));
    set({ lines, announce: n === 0 ? 'Item removido da sacola.' : `Quantidade atualizada: ${n}.` });
  },
  remove(key: string) {
    set({ lines: state.lines.filter((l) => l.key !== key), announce: 'Item removido da sacola.' });
  },
  clear() {
    set({ lines: [], announce: 'Sacola esvaziada.' });
  },

  /* ------------------------------------------------------------------ caixa */
  kitSet(slots: Slot[], announce?: string) {
    set({ kit: { ...state.kit, slots }, ...(announce ? { announce } : {}) });
  },
  /** ocupa os primeiros vãos livres; devolve os índices ocupados */
  kitAdd(id: FlavorId, n: number) {
    const slots = [...state.kit.slots];
    const used: number[] = [];
    for (let i = 0; i < slots.length && used.length < n; i++) if (!slots[i]) { slots[i] = { uid: UID++, id }; used.push(i); }
    if (used.length) store.kitSet(slots, `${byId(id)?.short}: ${plural(used.length, 'garrafa colocada', 'garrafas colocadas')} na caixa.`);
    return used;
  },
  kitClear(idx: number[]) {
    const slots = [...state.kit.slots];
    idx.forEach((i) => (slots[i] = null));
    store.kitSet(slots, idx.length > 1 ? 'Caixa esvaziada.' : 'Garrafa retirada da caixa.');
  },
  /** troca de formato: preserva as escolhas que couberem (regra explícita: mantém a ordem dos vãos) */
  kitFormat(formatId: 'cx6' | 'cx12') {
    const f = BOX_FORMATS.find((x) => x.id === formatId)!;
    const kept = state.kit.slots.filter(Boolean).slice(0, f.capacity);
    const slots = emptySlots(f.capacity);
    kept.forEach((s, i) => (slots[i] = s));
    set({ kit: { formatId, slots }, announce: `${f.label} selecionada.` });
  },
  setCartOpen(open: boolean) { set({ cartOpen: open, menuOpen: false, searchOpen: false }); },
  setMenuOpen(open: boolean) { set({ menuOpen: open }); },
  setSearchOpen(open: boolean) { set({ searchOpen: open, menuOpen: false }); },
};

export function useStore<T>(selector: (s: State) => T): T {
  return useSyncExternalStore(store.subscribe, () => selector(state), () => selector(state));
}

export const cartBottles = (s: State) => s.lines.reduce((a, l) => a + (l.kind === 'unit' ? l.qty : (formatById(l.formatId)?.capacity ?? 0) * l.qty), 0);
/** contador visível: garrafas registradas menos as que ainda estão voando */
export const shownBottles = (s: State) => Math.max(0, cartBottles(s) - s.inFlight);
