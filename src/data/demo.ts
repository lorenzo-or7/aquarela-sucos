/**
 * Dados comerciais DEMONSTRATIVOS, centralizados e substituíveis.
 * Nada aqui é preço, estoque, contato ou regra oficial da Aquarela: são hipóteses autorizadas para
 * a apresentação da proposta. Valores em centavos.
 */
export const DEMO = {
  demo: true as const,
  /** preço de exemplo por garrafa de 300 ml */
  unitPriceCents: 1290,
  /** contato placeholder, sem link externo real */
  contactEmail: 'contato@aquarela.example',
  /** limite por linha do carrinho (protótipo) */
  maxQty: 48,
};

/** Formatos de caixa DEMONSTRATIVOS (não são embalagens oficiais). Preço = unidades × preço unitário. */
export interface BoxFormat {
  id: 'cx6' | 'cx12';
  capacity: 6 | 12;
  label: string;
  cols: number;
  rows: number;
}
export const BOX_FORMATS: BoxFormat[] = [
  { id: 'cx6', capacity: 6, label: 'Caixa 6 × 300 ml', cols: 3, rows: 2 },
  { id: 'cx12', capacity: 12, label: 'Caixa 12 × 300 ml', cols: 4, rows: 3 },
];
export const formatById = (id: string) => BOX_FORMATS.find((f) => f.id === id);
export const boxPriceCents = (f: BoxFormat) => f.capacity * DEMO.unitPriceCents;
