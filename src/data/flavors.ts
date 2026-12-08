/**
 * Os seis sabores documentados pelas embalagens fornecidas (todos 300 ml, vidro, tampa dourada).
 * Fonte única para hero, jornada, catálogo, caixa, carrinho e busca. IDs estáveis; nada de índice
 * de catálogo como identidade. Contrato inspirado em mitto-brasil/src/data/heroFlavors.ts, com
 * paleta, composição e textos próprios da Aquarela.
 *
 * Composição da hero em "px de design" sobre o quadro 1440 × 900; m = [cx, cy, w] no quadro
 * 390 × 844 do celular (m: null oculta no celular). layer: back (atrás da garrafa), near (à frente,
 * nítida), fg (primeiro plano desfocado, pré-calculado no arquivo).
 */
import meta from './assetMeta.json';

export type FlavorId = 'maca-goiaba' | 'uva' | 'tangerina' | 'maca-manga' | 'maca-caju' | 'tomate';
export type Kind = 'integral' | 'misto' | 'condimentado';
export type PieceLayer = 'back' | 'near' | 'fg';

export interface Piece {
  file: string;
  cx: number;
  cy: number;
  w: number;
  rot?: number;
  layer: PieceLayer;
  m?: [number, number, number] | null;
}

export interface BottleMeta {
  aspect: number;
  cap: number;
  fill: number;
  labelTop: number;
  labelBottom: number;
  base: number;
  profile: number[];
  liquid: string;
  label: string;
  anchor2d: { x: number; yTop: number; yBot: number };
  box: string;
  heightPx: number;
  crop2d: [number, number];
  labelCrop: [number, number];
}

export interface Flavor {
  id: FlavorId;
  slug: string;
  /** nome completo, como no rótulo */
  name: string;
  /** nome curto de interface */
  short: string;
  /** palavra(s) da hero; cada item é uma linha */
  title: string[];
  kind: Kind;
  ingredients: string[];
  /** termos extras de busca */
  terms: string[];
  /** tom sensorial (copy criativa) */
  tasting: string;
  line: string;
  /** texto do momento "O encontro" */
  encounter: string;
  colors: {
    /** fundo pastel da cena */
    bg: string;
    /** pigmentos principais (um por fruta nos mistos) */
    pig: [string, string];
    /** tom profundo, só decorativo */
    deep: string;
    /** luz de borda do vidro */
    rim: string;
  };
  bottle: {
    body: string;
    cap: string;
    image: string;
    meta: BottleMeta;
    alt: string;
  };
  pack: { src: string; md: string; sm: string; zoom: string; label: string; box: string };
  campaign: { src: string; md: string; sm: string };
  /** seis recortes usados na explosão da jornada (k = 0..5) */
  storm: string[];
  pieces: Piece[];
}

const B = meta.bottles as unknown as Record<FlavorId, BottleMeta>;
const fr = (name: string, k: number) => `assets/fruits/${name}-${String(k).padStart(2, '0')}.webp`;

/** composição comum (quadro 1440 × 900 e 390 × 844); os arquivos mudam por sabor */
function compose(files: [string, string, string, string, string, string], rot: number[] = []): Piece[] {
  const [b1, b2, b3, n1, f1, f2] = files;
  return [
    // planos: fundo (atrás da garrafa), próximo (à frente, fora do rótulo) e primeiro plano desfocado
    // nas bordas. Zonas livres: coluna de texto, navbar e paleta (canto inferior direito).
    { file: b1, cx: 1118, cy: 268, w: 276, rot: rot[0] ?? 8, layer: 'back', m: [334, 420, 116] },
    { file: b2, cx: 694, cy: 694, w: 196, rot: rot[1] ?? -10, layer: 'back', m: [56, 568, 100] },
    { file: b3, cx: 1304, cy: 506, w: 168, rot: rot[2] ?? -14, layer: 'back', m: null },
    { file: n1, cx: 1112, cy: 588, w: 184, rot: rot[3] ?? 6, layer: 'near', m: [338, 548, 94] },
    { file: f1, cx: 1452, cy: 380, w: 270, rot: rot[4] ?? 150, layer: 'fg', m: null },
    { file: f2, cx: 600, cy: 952, w: 280, rot: rot[5] ?? 12, layer: 'fg', m: null },
  ];
}

const pack = (id: FlavorId) => ({
  src: `assets/bottles/${id}.webp`,
  md: `assets/bottles/${id}-md.webp`,
  sm: `assets/bottles/${id}-sm.webp`,
  zoom: `assets/bottles/${id}-zoom.webp`,
  label: `assets/bottles/${id}-label.webp`,
  box: B[id].box,
});
const bottle = (id: FlavorId, alt: string) => ({
  body: `assets/hero/${id}-body.webp`,
  cap: `assets/hero/${id}-cap.webp`,
  image: `assets/hero/${id}-bottle.webp`,
  meta: B[id],
  alt,
});
const campaign = (id: FlavorId) => ({ src: `assets/campaigns/${id}.webp`, md: `assets/campaigns/${id}-md.webp`, sm: `assets/campaigns/${id}-sm.webp` });

export const FLAVORS: Flavor[] = [
  {
    id: 'maca-goiaba',
    slug: 'maca-e-goiaba',
    name: 'Suco misto de Maçã e Goiaba',
    short: 'Maçã e Goiaba',
    title: ['Maçã', '& Goiaba'],
    kind: 'misto',
    ingredients: ['Maçã', 'Goiaba'],
    terms: ['goiaba rosa', 'misto', 'coral'],
    tasting: 'Frutado, delicado, vibrante.',
    line: 'Coral e verde no mesmo gole: a goiaba rosa encontra a leveza da maçã.',
    encounter: 'A goiaba chega em coral, a maçã responde em verde-claro. Misturadas, viram um tom que nenhuma das duas tinha sozinha.',
    colors: { bg: '#F7E4DB', pig: ['#EE8A79', '#B9D08F'], deep: '#B4473A', rim: '#FFC2B4' },
    bottle: bottle('maca-goiaba', 'Garrafa de vidro do Suco misto de Maçã e Goiaba Aquarela, líquido coral e rótulo creme com goiaba e maçã em aquarela'),
    pack: pack('maca-goiaba'),
    campaign: campaign('maca-goiaba'),
    storm: [fr('goiaba', 1), fr('maca', 2), fr('goiaba', 3), fr('maca', 5), fr('goiaba', 4), fr('maca', 3)],
    pieces: compose([fr('goiaba', 5), fr('maca', 1), fr('goiaba', 3), fr('goiaba', 2), fr('goiaba', 4), fr('maca', 3)]),
  },
  {
    id: 'uva',
    slug: 'uva-tinto-integral',
    name: 'Suco de Uva Tinto Integral',
    short: 'Uva Tinto',
    title: ['Uva', 'Tinto'],
    kind: 'integral',
    ingredients: ['Uva'],
    terms: ['uva roxa', 'tinto', 'integral'],
    tasting: 'Intenso, frutado, marcante.',
    line: 'Um tinto profundo, de cor densa e sabor que fica.',
    encounter: 'Uva com uva: nenhuma mistura, só a cor mais funda que a fruta consegue dar.',
    colors: { bg: '#ECE1F0', pig: ['#9F6DB6', '#7A3557'], deep: '#5A2A6C', rim: '#D7B8F2' },
    bottle: bottle('uva', 'Garrafa de vidro do Suco de Uva Tinto Integral Aquarela, líquido vinho e rótulo creme com cacho de uva em aquarela'),
    pack: pack('uva'),
    campaign: campaign('uva'),
    storm: [fr('uva', 1), fr('uva', 3), fr('uva', 5), fr('uva', 4), fr('uva', 2), fr('uva', 6)],
    pieces: compose([fr('uva', 5), fr('uva', 6), fr('uva', 3), fr('uva', 4), fr('uva', 1), fr('uva', 2)]),
  },
  {
    id: 'tangerina',
    slug: 'tangerina-integral',
    name: 'Suco de Tangerina Integral',
    short: 'Tangerina',
    title: ['Tangerina'],
    kind: 'integral',
    ingredients: ['Tangerina'],
    terms: ['mexerica', 'bergamota', 'citrico', 'integral'],
    tasting: 'Cítrico, fresco, luminoso.',
    line: 'Gomos de luz em uma garrafa de vidro.',
    encounter: 'Só tangerina, gomo a gomo: um laranja aceso que dispensa companhia.',
    colors: { bg: '#FBE7D1', pig: ['#F49A45', '#F6C566'], deep: '#B85A0C', rim: '#FFD39A' },
    bottle: bottle('tangerina', 'Garrafa de vidro do Suco de Tangerina Integral Aquarela, líquido laranja e rótulo creme com tangerina em aquarela'),
    pack: pack('tangerina'),
    campaign: campaign('tangerina'),
    storm: [fr('tangerina', 1), fr('tangerina', 3), fr('tangerina', 5), fr('tangerina', 2), fr('tangerina', 4), fr('tangerina', 6)],
    pieces: compose([fr('tangerina', 5), fr('tangerina', 1), fr('tangerina', 3), fr('tangerina', 6), fr('tangerina', 2), fr('tangerina', 4)]),
  },
  {
    id: 'maca-manga',
    slug: 'maca-e-manga',
    name: 'Suco misto de Maçã e Manga',
    short: 'Maçã e Manga',
    title: ['Maçã', '& Manga'],
    kind: 'misto',
    ingredients: ['Maçã', 'Manga'],
    terms: ['misto', 'tropical', 'ambar'],
    tasting: 'Macio, tropical, solar.',
    line: 'A manga madura e a maçã fazem uma pincelada âmbar.',
    encounter: 'Manga em amarelo quente, maçã em vermelho vivo: juntas, um âmbar macio e solar.',
    colors: { bg: '#FBEFC8', pig: ['#F4B23A', '#E5735B'], deep: '#A8670A', rim: '#FFDA8A' },
    bottle: bottle('maca-manga', 'Garrafa de vidro do Suco misto de Maçã e Manga Aquarela, líquido âmbar e rótulo creme com manga e maçã em aquarela'),
    pack: pack('maca-manga'),
    campaign: campaign('maca-manga'),
    storm: [fr('manga', 1), fr('maca', 1), fr('manga', 4), fr('maca', 4), fr('manga', 3), fr('maca', 2)],
    pieces: compose([fr('manga', 5), fr('maca', 5), fr('manga', 3), fr('manga', 4), fr('maca', 3), fr('manga', 2)]),
  },
  {
    id: 'maca-caju',
    slug: 'maca-e-caju',
    name: 'Suco misto de Maçã e Caju',
    short: 'Maçã e Caju',
    title: ['Maçã', '& Caju'],
    kind: 'misto',
    ingredients: ['Maçã', 'Caju'],
    terms: ['misto', 'tropical', 'cajú'],
    tasting: 'Um encontro de sabores tropicais.',
    line: 'O caju marcante e a maçã suave dividem a mesma tela.',
    encounter: 'Caju em laranja e dourado, maçã em vermelho: dois temperamentos tropicais na mesma pincelada.',
    colors: { bg: '#F9E5D4', pig: ['#EF9C62', '#E2B550'], deep: '#A94E25', rim: '#FFC79A' },
    bottle: bottle('maca-caju', 'Garrafa de vidro do Suco misto de Maçã e Caju Aquarela, líquido dourado e rótulo creme com caju e maçã em aquarela'),
    pack: pack('maca-caju'),
    campaign: campaign('maca-caju'),
    storm: [fr('caju', 1), fr('maca', 1), fr('caju', 3), fr('maca', 4), fr('caju', 2), fr('maca', 5)],
    pieces: compose([fr('caju', 5), fr('maca', 6), fr('caju', 3), fr('caju', 1), fr('maca', 2), fr('caju', 4)]),
  },
  {
    id: 'tomate',
    slug: 'tomate-condimentado',
    name: 'Suco de Tomate Condimentado',
    short: 'Tomate Condimentado',
    title: ['Tomate'],
    kind: 'condimentado',
    ingredients: ['Tomate'],
    terms: ['condimentado', 'salgado', 'temperado'],
    tasting: 'Uma pausa de sabor salgado e personalidade.',
    line: 'Tomate temperado para quem gosta de contraste no copo.',
    encounter: 'O vermelho do tomate pede outro registro: menos doce, mais tempero, mais personalidade.',
    colors: { bg: '#F6DED4', pig: ['#E0604A', '#A4B77F'], deep: '#9E3424', rim: '#FFB2A0' },
    bottle: bottle('tomate', 'Garrafa de vidro do Suco de Tomate Condimentado Aquarela, líquido vermelho e rótulo creme com tomate em aquarela'),
    pack: pack('tomate'),
    campaign: campaign('tomate'),
    storm: [fr('tomate', 1), fr('tomate', 3), fr('tomate', 5), fr('tomate', 2), fr('tomate', 4), fr('tomate', 6)],
    pieces: compose([fr('tomate', 5), fr('tomate', 6), fr('tomate', 3), fr('tomate', 2), fr('tomate', 4), fr('tomate', 1)]),
  },
];

export const FLAVOR_COUNT = FLAVORS.length;
export const KIND_LABEL: Record<Kind, string> = { integral: 'Integral', misto: 'Misto', condimentado: 'Condimentado' };

const byIdMap = new Map(FLAVORS.map((f) => [f.id as string, f]));
const bySlugMap = new Map(FLAVORS.map((f) => [f.slug, f]));
export const byId = (id: string) => byIdMap.get(id);
export const bySlug = (slug: string) => bySlugMap.get(slug) ?? byIdMap.get(slug);
export const indexOf = (id: string) => FLAVORS.findIndex((f) => f.id === id);
