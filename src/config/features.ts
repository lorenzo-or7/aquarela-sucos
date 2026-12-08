/**
 * Feature flags centrais da proposta.
 *
 * ENABLE_KIT_BUILDER — "Monte sua caixa" (caixas de 6 e 12 garrafas, caixa 2.5D, voo card → vão).
 * Suspensa até a Aquarela confirmar que vende caixas personalizadas. Com `false`:
 *   · a seção da landing, a rota /monte-sua-caixa, os links (navbar, rodapé, menu, produto, sacola
 *     vazia) e as chamadas comerciais somem;
 *   · os módulos do kit nem entram no bundle (os imports são condicionais a esta constante);
 *   · linhas de caixa já salvas na sacola continuam válidas (integração com o carrinho preservada).
 * Para reativar: `VITE_ENABLE_KIT_BUILDER=true` no .env (ou troque o padrão abaixo) e rode o build.
 */
export const ENABLE_KIT_BUILDER: boolean = import.meta.env.VITE_ENABLE_KIT_BUILDER === 'true';
