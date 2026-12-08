/**
 * Textos da proposta. Copy conceitual de cor, sabor e design: nada sobre fabricação, origem,
 * composição, saúde, certificação ou história da empresa (não há dados oficiais para isso).
 */
import type { Flavor } from './flavors';

export const BRAND = {
  name: 'Aquarela',
  motto: 'A natureza pinta. A Aquarela dá sabor.',
  opening: 'Toda cor tem um sabor.',
};

export interface Act {
  label: string;
  title: string[];
  text: (f: Flavor) => string;
  side: 'left' | 'right';
}

export const ACTS: Act[] = [
  {
    label: 'A cor',
    title: ['Antes do', 'primeiro gole,', 'a cor.'],
    text: (f) => `${f.short} começa pelo olho: um tom que atravessa o vidro e avisa o que vem depois.`,
    side: 'right',
  },
  {
    label: 'O encontro',
    title: ['Quando a fruta', 'encontra a tela.'],
    text: (f) => f.encounter,
    side: 'left',
  },
  {
    label: 'O sabor',
    title: ['Uma explosão', 'em câmera lenta.'],
    text: (f) => `${f.tasting} ${f.line}`,
    side: 'left',
  },
  {
    label: 'Seu momento',
    title: ['Agora, a cor', 'é sua.'],
    text: () => 'Gelado no café da manhã, numa pausa da tarde ou à mesa com quem você gosta. Escolha o tom do seu dia.',
    side: 'left',
  },
];

export const BAND = [
  { k: 'vidro', title: 'Garrafa de vidro', text: 'Transparente, para a cor aparecer inteira.' },
  { k: 'ml', title: '300 ml', text: 'O tamanho de um momento, em todos os sabores.' },
  { k: 'mix', title: 'Integrais e mistos', text: 'Uva e tangerina integrais; maçã com goiaba, manga ou caju.' },
  { k: 'tempero', title: 'Um condimentado', text: 'Tomate temperado, para quem prefere o contraste.' },
];

export const SEGMENTS = [
  { title: 'Cafeterias', text: 'Uma paleta de cores no balcão refrigerado, ao lado do café.' },
  { title: 'Empórios', text: 'Seis rótulos ilustrados que se apresentam sozinhos na prateleira.' },
  { title: 'Hotéis', text: 'Garrafas individuais para o café da manhã e o frigobar.' },
  { title: 'Restaurantes', text: 'Opções de mesa para acompanhar o cardápio, inclusive a versão condimentada.' },
  { title: 'Distribuidores', text: 'Uma linha compacta, fácil de explicar e de expor.' },
];
