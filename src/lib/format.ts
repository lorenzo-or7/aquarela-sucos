const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
export const formatBRL = (cents: number) => brl.format(cents / 100);
export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
/** busca tolerante a acentos e caixa */
export const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
