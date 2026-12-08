import { smooth } from './motion';

/**
 * Estado mutável da jornada (porte de mitto-brasil/src/lib/journey.ts, origem PULSE), escrito pelas
 * seções e lido a cada quadro pelo palco 3D. Objeto simples de propósito: nenhum render React por quadro.
 */
export const journey = {
  /** progresso da jornada fixada, 0..1 */
  story: 0,
  /** momento 0..3: A cor · O encontro · O sabor · Seu momento */
  act: 0,
  storyStart: 0,
  storyEnd: 0,
  storyReady: false,
  /** autoplay pausado por sacola/menu/busca abertos */
  overlayOpen: false,
};

/** Momentos derivados só do progresso (iguais ao rolar para frente e para trás). */
export function storyActs(p: number) {
  return {
    color: 1 - smooth(0.2, 0.3, p),
    meet: smooth(0.2, 0.3, p) * (1 - smooth(0.46, 0.54, p)),
    burst: smooth(0.46, 0.6, p) * (1 - smooth(0.78, 0.9, p)),
    moment: smooth(0.74, 0.86, p),
  };
}
