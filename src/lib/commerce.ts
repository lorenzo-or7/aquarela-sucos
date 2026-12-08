/**
 * Regras do protótipo (funções puras): preço de exemplo por garrafa × unidades. Caixas demonstrativas
 * custam exatamente a soma das garrafas (sem desconto inventado). Frete, impostos e pagamento NÃO
 * são calculados: não há integração comercial.
 */
import { DEMO, formatById } from '../data/demo';
import { byId } from '../data/flavors';
import { ENABLE_KIT_BUILDER } from '../config/features';

export type CartLine =
  | { key: string; kind: 'unit'; productId: string; qty: number }
  | { key: string; kind: 'box'; formatId: string; items: Record<string, number>; qty: number };

export interface LineView {
  line: CartLine;
  title: string;
  subtitle: string;
  /** sabores que representam a linha (caixa: todos, na ordem) */
  productIds: string[];
  /** garrafas por unidade da linha */
  bottlesEach: number;
  bottles: number;
  eachCents: number;
  totalCents: number;
  href: string;
}

export function viewLine(line: CartLine): LineView | null {
  if (line.kind === 'unit') {
    const p = byId(line.productId);
    if (!p) return null;
    return {
      line, title: p.name, subtitle: 'Garrafa de vidro · 300 ml', productIds: [p.id], bottlesEach: 1, bottles: line.qty,
      eachCents: DEMO.unitPriceCents, totalCents: DEMO.unitPriceCents * line.qty, href: `/produto/${p.slug}`,
    };
  }
  const f = formatById(line.formatId);
  if (!f) return null;
  const entries = Object.entries(line.items).filter(([id, q]) => q > 0 && byId(id));
  const units = entries.reduce((s, [, q]) => s + q, 0);
  if (units !== f.capacity) return null;
  return {
    line,
    title: `${f.label} montada`,
    subtitle: entries.map(([id, q]) => `${q}× ${byId(id)!.short}`).join(' · '),
    productIds: entries.map(([id]) => id),
    bottlesEach: f.capacity,
    bottles: f.capacity * line.qty,
    eachCents: f.capacity * DEMO.unitPriceCents,
    totalCents: f.capacity * DEMO.unitPriceCents * line.qty,
    href: ENABLE_KIT_BUILDER ? '/monte-sua-caixa' : '/sabores',
  };
}

export function summarize(lines: CartLine[]) {
  const views = lines.map(viewLine).filter(Boolean) as LineView[];
  return {
    views,
    bottles: views.reduce((s, v) => s + v.bottles, 0),
    subtotalCents: views.reduce((s, v) => s + v.totalCents, 0),
  };
}

/** resumo em texto simples para copiar (simulação: nada é enviado) */
export function orderText(lines: CartLine[]) {
  const { views, bottles, subtotalCents } = summarize(lines);
  const brl = (c: number) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  return [
    'Aquarela · resumo de pedido (SIMULAÇÃO — sem cobrança e sem envio)',
    '',
    ...views.map((v) => `${v.line.qty}× ${v.title}${v.line.kind === 'box' ? ` (${v.subtitle})` : ''} — ${brl(v.totalCents)}`),
    '',
    `${bottles} garrafas de 300 ml · subtotal de exemplo ${brl(subtotalCents)}`,
    'Preços ilustrativos da proposta; frete e pagamento não calculados.',
  ].join('\n');
}
