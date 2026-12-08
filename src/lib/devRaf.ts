/**
 * Somente em desenvolvimento: ?raf=timeout simula quadros com setTimeout em navegadores que
 * suspendem requestAnimationFrame (painéis ocultos de testes automatizados). Importado antes de
 * tudo para que GSAP e Three capturem a versão simulada. Não entra no build de produção.
 */
if (import.meta.env.DEV && new URLSearchParams(location.search).get('raf') === 'timeout') {
  window.requestAnimationFrame = (cb) => window.setTimeout(() => cb(performance.now()), 16);
  window.cancelAnimationFrame = (id) => window.clearTimeout(id);
}
export {};
