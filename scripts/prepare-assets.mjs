/**
 * prepare-assets.mjs — derivados de runtime da Aquarela a partir de source-assets (originais intactos).
 *
 * Uso: npm run assets   (sharp; lê source-assets, grava public/assets e src/data/assetMeta.json)
 *
 * Portado de mitto-brasil/scripts/prepare-assets.mjs (método do Monster/PULSE), recalculado para a
 * garrafa Aquarela: corpo baixo e largo, ombro inclinado, gargalo curto, tampa dourada e rótulo
 * creme abaixo do centro.
 *
 *  1. Marca: logo navy recortada, versão creme derivada por recoloração (mesma geometria),
 *     favicon a partir do "A" da própria marca, imagem Open Graph.
 *  2. Garrafas: perfil medido da silhueta, faixas (tampa / vidro vazio / líquido / rótulo / base),
 *     gargalo convertido em transparência real, rótulo frontal desenrolado em UV cilíndrico
 *     (fora de ±70° só a cor da própria linha, sem verso inventado), quadro comum 800×1000 com
 *     escala física única (todas são 300 ml) e derivados de catálogo, miniatura, voo e zoom,
 *     além do recorte de detalhe do rótulo (identificado como detalhe).
 *  3. Pranchas 3×2: seis grupos por prancha, por componentes conexos do alfa atribuídos à célula
 *     da grade em que está o centróide (agrupamento da composição preservado), ruído descartado,
 *     halo desmultiplicado; versão pré-desfocada para o primeiro plano.
 *  4. Campanhas 16:9 e foto da coleção em três tamanhos, sem ampliação artificial.
 *  5. Texturas autorais geradas: pigmentos (máscaras de aquarela com borda de acúmulo),
 *     pinceladas e grão de papel — tingidos no CSS, sem filtros em tempo real.
 */
import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.resolve(ROOT, 'source-assets');
const OUT = path.join(ROOT, 'public/assets');
const META = path.join(ROOT, 'src/data/assetMeta.json');
const FLAVORS = ['maca-goiaba', 'uva', 'tangerina', 'maca-manga', 'maca-caju', 'tomate'];
const FRUITS = ['uva', 'tomate', 'maca', 'caju', 'manga', 'goiaba', 'tangerina'];
const mk = (d) => fs.mkdirSync(path.join(OUT, d), { recursive: true });
const meta = { generated: new Date().toISOString().slice(0, 10), brand: {}, bottles: {}, fruits: {}, campaigns: {}, collection: {} };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const median = (arr) => { const a = arr.slice().sort((x, y) => x - y); return a.length ? a[a.length >> 1] : 0; };
const only = process.argv[2]; // node scripts/prepare-assets.mjs fruits  → só uma etapa

/* ------------------------------------------------------------------ marca */
async function brand() {
  mk('brand');
  const { data, info } = await sharp(path.join(SRC, 'marca/logo-aquarela.png')).ensureAlpha().trim({ threshold: 1 }).raw().toBuffer({ resolveWithObject: true });
  // navy oficial do arquivo: preserva a forma e normaliza a cor para o token #1E214F
  const navy = Buffer.from(data), cream = Buffer.from(data);
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) continue;
    navy[i] = 0x1e; navy[i + 1] = 0x21; navy[i + 2] = 0x4f;
    cream[i] = 0xf6; cream[i + 1] = 0xf1; cream[i + 2] = 0xe8;
  }
  await sharp(navy, { raw: info }).resize({ width: 900 }).webp({ quality: 92, alphaQuality: 100 }).toFile(path.join(OUT, 'brand/logo.webp'));
  await sharp(cream, { raw: info }).resize({ width: 900 }).webp({ quality: 92, alphaQuality: 100 }).toFile(path.join(OUT, 'brand/logo-light.webp'));
  meta.brand.logo = { width: info.width, height: info.height };

  // favicon: o "A" inicial da marca (primeira coluna conexa à esquerda), sobre creme
  const W = info.width, H = info.height;
  const aW = Math.round(W * 0.245);
  const glyph = await sharp(navy, { raw: info }).extract({ left: 0, top: 0, width: aW, height: H }).trim({ threshold: 1 }).png().toBuffer();
  const mkIcon = async (size, file) => {
    const inner = Math.round(size * 0.74);
    const g = await sharp(glyph).resize(inner, inner, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).toBuffer();
    const r = Math.round(size * 0.22);
    const bg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${r}" fill="#F6F1E8"/><rect x="${size * 0.06}" y="${size * 0.8}" width="${size * 0.88}" height="${size * 0.06}" rx="${size * 0.03}" fill="#C9A55A" opacity=".85"/></svg>`);
    await sharp(bg).composite([{ input: g, gravity: 'centre' }]).png().toFile(path.join(OUT, `brand/${file}`));
  };
  await mkIcon(64, 'favicon-64.png');
  await mkIcon(180, 'apple-touch-icon.png');
  // assinatura OR7: arquivo original (cores e transparência intactas), sem a margem transparente
  // do quadro, com respiro mínimo e largura de 2x para o uso em ~240 px
  const or7Buf = await sharp(path.join(SRC, 'marca/or7.webp')).trim({ threshold: 1 })
    .extend({ top: 6, bottom: 6, left: 6, right: 6, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .resize({ width: 720 }).webp({ quality: 92, alphaQuality: 100 }).toBuffer();
  fs.writeFileSync(path.join(OUT, 'brand/or7.webp'), or7Buf);
  const or7 = await sharp(or7Buf).metadata();
  meta.brand.or7 = { width: or7.width, height: or7.height };
  // Open Graph: coleção real em 1200×630
  await sharp(path.join(SRC, 'produtos-originais/colecao.webp')).resize(1200, 630, { fit: 'cover', position: 'centre' }).jpeg({ quality: 84 }).toFile(path.join(OUT, 'brand/og-aquarela.jpg'));
}

/* ------------------------------------------------- garrafas: perfil + rótulo */
const THETA_MAX = (70 * Math.PI) / 180;
const BLEND = (16 * Math.PI) / 180;
const DELIGHT = 0.5;
const FRAME = { w: 800, h: 1000, bottle: 0.88, base: 0.955 };

async function bottle(name) {
  mk('hero'); mk('bottles');
  const { data, info } = await sharp(path.join(SRC, `garrafas/${name}.webp`)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  const at = (x, y) => (y * W + x) * 4;
  // limpeza: alfa muito baixo e isolado (respingos do recorte) é zerado
  for (let i = 3; i < data.length; i += 4) if (data[i] < 10) data[i] = 0;
  const left = new Int32Array(H).fill(-1), right = new Int32Array(H).fill(-1);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (data[at(x, y) + 3] > 128) { if (left[y] < 0) left[y] = x; right[y] = x; }
  const rows = [...Array(H).keys()].filter((y) => left[y] >= 0 && right[y] - left[y] > 20);
  const yTop = rows[0], yBot = rows[rows.length - 1], HS = yBot - yTop;
  const cx = median(rows.filter((y) => y > yTop + HS * 0.3 && y < yTop + HS * 0.9).map((y) => (left[y] + right[y]) / 2));
  // meia-largura simétrica (eixo fixo): usa o lado mais estreito, imune a reflexos soltos
  const hw = (y) => { const yy = clamp(Math.round(y), yTop, yBot); return left[yy] < 0 ? 0 : Math.max(0, Math.min(cx - left[yy], right[yy] - cx) + 0.5); };

  const satAt = (i) => Math.max(data[i], data[i + 1], data[i + 2]) - Math.min(data[i], data[i + 1], data[i + 2]);
  const lumAt = (i) => (data[i] + data[i + 1] + data[i + 2]) / 3;
  // rótulo creme: claro e pouco saturado nas duas faixas laterais da linha
  const creamRow = (y) => {
    const l = cx - hw(y), w = hw(y) * 2;
    let n = 0, c = 0;
    for (const [a, b] of [[0.1, 0.3], [0.7, 0.9]]) for (let x = Math.round(l + w * a); x < l + w * b; x++) { const i = at(x, y); n++; if (lumAt(i) > 178 && satAt(i) < 72) c++; }
    return n ? c / n : 0;
  };
  // tampa: mais larga que o gargalo logo abaixo; termina quando a silhueta estreita
  const capW = Math.max(...rows.filter((y) => y < yTop + HS * 0.06).map(hw));
  let capEnd = yTop;
  while (capEnd < yTop + HS * 0.1 && hw(capEnd) < capW * 0.94) capEnd++;
  while (capEnd < yTop + HS * 0.16 && hw(capEnd) > capW * 0.9) capEnd++;
  // nível do líquido: linhas centrais saturadas ou escuras por 8 linhas seguidas
  const liquidRow = (y) => { const l = cx - hw(y), w = hw(y) * 2; let s = 0, L = 0, n = 0; for (let x = Math.round(l + w * 0.25); x < l + w * 0.75; x++) { const i = at(x, y); s += satAt(i); L += lumAt(i); n++; } s /= n; L /= n; return s > 70 || L < 90; };
  let fill = capEnd + 3;
  while (fill < yTop + HS * 0.42) { let ok = true; for (let k = 0; k < 8; k++) if (!liquidRow(fill + k)) { ok = false; break; } if (ok) break; fill++; }
  // rótulo: primeira/última linha com ≥ 70% de creme nas laterais, procurando a partir do meio
  let labTop = Math.round(yTop + HS * 0.42); while (labTop < yBot && creamRow(labTop) < 0.7) labTop++;
  // sobe a partir de 6% acima da base (o anel claro do fundo de vidro não conta como rótulo)
  let labBot = Math.round(yBot - HS * 0.06); while (labBot > labTop && creamRow(labBot) < 0.7) labBot--;
  // base de vidro: últimas linhas não líquidas
  let base = yBot - 2; while (base > yBot - 70 && !liquidRow(base)) base--;

  // gargalo e base: vidro fotografado sobre fundo claro → transparência real (desmultiplica)
  const out = Buffer.from(data);
  const glassRow = (y) => (y >= capEnd - 1 && y < fill + 2) || y > base + 1;
  for (let y = yTop; y <= yBot; y++) {
    if (!glassRow(y) || left[y] < 0) continue;
    for (let x = left[y]; x <= right[y]; x++) {
      const i = at(x, y);
      const a0 = out[i + 3] / 255;
      if (a0 < 0.02) continue;
      const L = lumAt(i), s = satAt(i);
      if (s > 95) continue; // gotas coloridas / suco no vidro permanecem
      const a = clamp((246 - L) / 150, 0, 1) * 0.86 + 0.12;
      for (let c = 0; c < 3; c++) out[i + c] = Math.round(clamp((out[i + c] - (1 - a) * 246) / a, 0, 255));
      out[i + 3] = Math.round(255 * a * a0);
    }
  }

  /* -- derivados 2D: quadro comum (mesma altura física para as seis garrafas de 300 ml) -- */
  const pad = 6;
  const halfW = Math.max(...rows.map((y) => Math.max(cx - left[y], right[y] - cx))) + pad;
  const crop = { left: Math.max(0, Math.round(cx - halfW)), top: Math.max(0, yTop - pad) };
  crop.width = Math.min(W - crop.left, Math.round(halfW * 2));
  crop.height = Math.min(H - crop.top, HS + pad * 2);
  const cut = await sharp(out, { raw: info }).extract(crop).png().toBuffer();
  const bh = Math.round(FRAME.h * FRAME.bottle);
  const k = bh / (HS + pad * 2);
  const bw = Math.round(crop.width * k);
  const resized = await sharp(cut).resize(bw, bh).toBuffer();
  const bx = Math.round(FRAME.w / 2 - (cx - crop.left) * k), by = Math.round(FRAME.h * FRAME.base - bh);
  const framed = await sharp({ create: { width: FRAME.w, height: FRAME.h, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: resized, left: Math.max(0, bx), top: by }]).png().toBuffer();
  await sharp(framed).webp({ quality: 90, alphaQuality: 95 }).toFile(path.join(OUT, `bottles/${name}.webp`));
  await sharp(framed).png({ compressionLevel: 9 }).resize(400, 500).toFile(path.join(OUT, `bottles/${name}-md.png`));
  await sharp(framed).resize(400, 500).webp({ quality: 86, alphaQuality: 90 }).toFile(path.join(OUT, `bottles/${name}-md.webp`));
  await sharp(framed).resize(200, 250).webp({ quality: 84, alphaQuality: 88 }).toFile(path.join(OUT, `bottles/${name}-sm.webp`));
  // zoom: resolução original, sem ampliar
  await sharp(cut).webp({ quality: 90, alphaQuality: 95 }).toFile(path.join(OUT, `bottles/${name}-zoom.webp`));
  // hero 2D (fallback do 3D) = o próprio recorte, alinhado pelo anchor2d
  await sharp(cut).resize({ height: Math.min(1100, crop.height) }).webp({ quality: 88, alphaQuality: 92 }).toFile(path.join(OUT, `hero/${name}-bottle.webp`));

  // detalhe do rótulo: recorte real da foto, com respiro
  const lh = labBot - labTop, lw = hw((labTop + labBot) / 2) * 2;
  const det = { left: Math.round(cx - lw * 0.5), top: Math.round(labTop - lh * 0.08), width: Math.round(lw), height: Math.round(lh * 1.16) };
  det.top = Math.max(0, det.top); det.height = Math.min(H - det.top, det.height);
  await sharp(data, { raw: info }).extract(det).flatten({ background: '#EEE6D8' }).webp({ quality: 90 }).toFile(path.join(OUT, `bottles/${name}-label.webp`));

  // perfil: raio relativo à altura (unidade = altura da garrafa), base → topo
  const N = 160;
  const profile = [];
  for (let q = 0; q <= N; q++) { const y = yBot - (q / N) * HS; profile.push(+(hw(y) / HS).toFixed(5)); }
  const f = (y) => +((yBot - y) / HS).toFixed(4);

  // textura desenrolada (corpo abaixo da tampa, e tampa)
  const unwrap = async (y0, y1, TW, TH, file) => {
    const tex = new Float32Array(TW * TH * 4), valid = new Uint8Array(TW * TH);
    const sample = (x, y) => {
      const x0 = Math.floor(x), y0i = Math.floor(y), fx = x - x0, fy = y - y0i, o = [0, 0, 0, 0];
      for (const [dx, dy, w] of [[0, 0, (1 - fx) * (1 - fy)], [1, 0, fx * (1 - fy)], [0, 1, (1 - fx) * fy], [1, 1, fx * fy]]) {
        const i = at(clamp(x0 + dx, 0, W - 1), clamp(y0i + dy, 0, H - 1));
        for (let c = 0; c < 4; c++) o[c] += out[i + c] * w;
      }
      return o;
    };
    for (let ty = 0; ty < TH; ty++) {
      const y = y0 + ((ty + 0.5) / TH) * (y1 - y0);
      const rr = Math.max(1, hw(y) - 1.5);
      for (let tx = 0; tx < TW; tx++) {
        const th = ((tx + 0.5) / TW) * 2 * Math.PI - Math.PI;
        if (Math.abs(th) > THETA_MAX) continue;
        const s = sample(cx + rr * Math.sin(th), y);
        const i = ty * TW + tx;
        for (let c = 0; c < 4; c++) tex[i * 4 + c] = s[c];
        valid[i] = 1;
      }
    }
    // luz assada da foto: L(θ) ≈ a + b·cosθ + c·cos²θ, compensada parcialmente
    const colL = [];
    for (let tx = 0; tx < TW; tx++) {
      let sum = 0, n = 0;
      for (let ty = 0; ty < TH; ty++) { const i = ty * TW + tx; if (!valid[i] || tex[i * 4 + 3] < 240) continue; sum += 0.2126 * tex[i * 4] + 0.7152 * tex[i * 4 + 1] + 0.0722 * tex[i * 4 + 2]; n++; }
      if (n > TH * 0.3) colL.push([((tx + 0.5) / TW) * 2 * Math.PI - Math.PI, sum / n]);
    }
    let gainAt = () => 1;
    if (colL.length > 40) {
      const M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], bv = [0, 0, 0];
      for (const [th, L] of colL) { const c = Math.cos(th), bs = [1, c, c * c]; for (let a = 0; a < 3; a++) { bv[a] += bs[a] * L; for (let b = 0; b < 3; b++) M[a][b] += bs[a] * bs[b]; } }
      const sol = solve3(M, bv);
      const Lf = (th) => { const c = Math.cos(th); return Math.max(1, sol[0] + sol[1] * c + sol[2] * c * c); };
      const L0 = Lf(0);
      gainAt = (th) => Math.min(1.45, Math.max(1, Math.pow(L0 / Lf(th), DELIGHT)));
    }
    // cor de preenchimento por linha (faixa lateral conhecida), suavizada na vertical
    const fills = [];
    for (let ty = 0; ty < TH; ty++) {
      const ch = [[], [], [], []];
      for (let tx = 0; tx < TW; tx++) {
        const th = Math.abs(((tx + 0.5) / TW) * 2 * Math.PI - Math.PI), i = ty * TW + tx;
        if (valid[i] && th > (46 * Math.PI) / 180 && th < (64 * Math.PI) / 180) for (let c = 0; c < 4; c++) ch[c].push(tex[i * 4 + c] * (c < 3 ? gainAt(th) : 1));
      }
      fills.push(ch.map(median));
    }
    const sm = fills.map((_, ty) => { const acc = [0, 0, 0, 0]; let n = 0; for (let q = -4; q <= 4; q++) { const r = fills[clamp(ty + q, 0, TH - 1)]; for (let c = 0; c < 4; c++) acc[c] += r[c]; n++; } return acc.map((v) => v / n); });
    const buf = Buffer.alloc(TW * TH * 4);
    for (let ty = 0; ty < TH; ty++) for (let tx = 0; tx < TW; tx++) {
      const thS = ((tx + 0.5) / TW) * 2 * Math.PI - Math.PI, th = Math.abs(thS), i = ty * TW + tx;
      let w = valid[i] ? clamp((th - (THETA_MAX - BLEND)) / BLEND) : 1;
      w = w * w * (3 - 2 * w);
      const g = gainAt(thS);
      for (let c = 0; c < 4; c++) {
        const v = valid[i] ? tex[i * 4 + c] * (c < 3 ? g : 1) : sm[ty][c];
        buf[i * 4 + c] = Math.round(clamp(v * (1 - w) + sm[ty][c] * w, 0, 255));
      }
    }
    await sharp(buf, { raw: { width: TW, height: TH, channels: 4 } }).webp({ quality: 90, alphaQuality: 100, effort: 5 }).toFile(path.join(OUT, `hero/${file}`));
    return sm;
  };
  const bodyFills = await unwrap(capEnd, yBot, 1024, 1024, `${name}-body.webp`);
  await unwrap(yTop, capEnd + 1, 512, 96, `${name}-cap.webp`);
  const rowAt = (y) => bodyFills[clamp(Math.round(((y - capEnd) / (yBot - capEnd)) * 1023), 0, 1023)];
  const hex = (c) => '#' + c.slice(0, 3).map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
  meta.bottles[name] = {
    source: `garrafas/${name}.webp`,
    aspect: +((2 * hw(yTop + HS * 0.78)) / HS).toFixed(4),
    heightPx: HS,
    // frações da altura medidas a partir da base
    cap: f(capEnd), fill: f(fill), labelTop: f(labTop), labelBottom: f(labBot), base: f(base),
    profile,
    liquid: hex(rowAt(fill + (labTop - fill) * 0.55)), label: hex(rowAt((labTop + labBot) / 2)),
    thetaMaxDeg: 70,
    // garrafa no recorte 2D (fração), para o fallback coincidir com o 3D
    anchor2d: { x: +((cx - crop.left) / crop.width).toFixed(4), yTop: +((yTop - crop.top) / crop.height).toFixed(4), yBot: +((yBot - crop.top) / crop.height).toFixed(4) },
    crop2d: [crop.width, crop.height],
    // caixa da garrafa no quadro 800×1000 (frações) — usada pelo voo ao carrinho e pela caixa
    box: [+(Math.max(0, bx) / FRAME.w).toFixed(4), +(by / FRAME.h).toFixed(4), +(bw / FRAME.w).toFixed(4), +(bh / FRAME.h).toFixed(4)].join(','),
    labelCrop: [det.width, det.height],
  };
  const m = meta.bottles[name];
  console.log(name.padEnd(12), 'tampa', m.cap, 'líquido', m.fill, 'rótulo', m.labelBottom, '→', m.labelTop, 'base', m.base, 'aspect', m.aspect, m.liquid, m.label);
}

function solve3(m, b) {
  const n = 3, a = m.map((row, i) => [...row, b[i]]);
  for (let i = 0; i < n; i++) {
    let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(a[k][i]) > Math.abs(a[p][i])) p = k;
    [a[i], a[p]] = [a[p], a[i]];
    for (let k = i + 1; k < n; k++) { const t = a[k][i] / a[i][i]; for (let j = i; j <= n; j++) a[k][j] -= t * a[i][j]; }
  }
  const x = [0, 0, 0];
  for (let i = n - 1; i >= 0; i--) { let s = a[i][n]; for (let j = i + 1; j < n; j++) s -= a[i][j] * x[j]; x[i] = s / a[i][i]; }
  return x;
}

/* ---------------------------------------------------------- frutas */
async function fruits(name) {
  mk('fruits');
  const { data, info } = await sharp(path.join(SRC, `pranchas-frutas/${name}.webp`)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, S = 4, w = Math.ceil(W / S), h = Math.ceil(H / S);
  // máscara reduzida (alfa significativo) + dilatação para unir folhas, talos e gotas à fruta
  const small = new Uint8Array(w * h);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (data[(y * W + x) * 4 + 3] > 60) small[((y / S) | 0) * w + ((x / S) | 0)] = 1;
  const R = 3, dil = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!small[y * w + x]) continue;
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < w && yy < h && dx * dx + dy * dy <= R * R) dil[yy * w + xx] = 1; }
  }
  const lab = new Int32Array(w * h).fill(-1), comps = [];
  for (let i = 0; i < w * h; i++) {
    if (!dil[i] || lab[i] >= 0) continue;
    const id = comps.length, st = [i], c = { id, n: 0, x0: w, y0: h, x1: 0, y1: 0, sx: 0, sy: 0 };
    lab[i] = id;
    while (st.length) {
      const j = st.pop(), x = j % w, y = (j / w) | 0;
      c.n++; c.sx += x; c.sy += y; c.x0 = Math.min(c.x0, x); c.y0 = Math.min(c.y0, y); c.x1 = Math.max(c.x1, x); c.y1 = Math.max(c.y1, y);
      for (const k of [j - 1, j + 1, j - w, j + w]) if (k >= 0 && k < w * h && dil[k] && lab[k] < 0 && Math.abs((k % w) - x) <= 1) { lab[k] = id; st.push(k); }
    }
    comps.push(c);
  }
  // ruído isolado: componentes minúsculos somem. Cada pixel da máscara recebe uma célula da grade
  // 3×2: o componente inteiro quando ≥ 82% dele está numa célula (folhas e talos que atravessam a
  // divisa ficam com a fruta); se ele une grupos vizinhos, divide por proximidade aos núcleos de
  // cada célula (Voronoi nos centróides parciais), seguindo o vão entre as frutas.
  const total = comps.reduce((s, c) => s + c.n, 0);
  const cellOf = (x, y) => clamp(Math.floor((y / h) * 2), 0, 1) * 3 + clamp(Math.floor((x / w) * 3), 0, 2);
  const per = comps.map(() => Array.from({ length: 6 }, () => ({ n: 0, sx: 0, sy: 0 })));
  for (let i = 0; i < w * h; i++) { const id = lab[i]; if (id < 0) continue; const x = i % w, y = (i / w) | 0, c = per[id][cellOf(x, y)]; c.n++; c.sx += x; c.sy += y; }
  const owner = new Int8Array(w * h).fill(-1);
  for (let i = 0; i < w * h; i++) {
    const id = lab[i];
    if (id < 0 || comps[id].n < total * 0.004) continue;
    const parts = per[id], n = comps[id].n;
    const best = parts.reduce((b, p, k) => (p.n > parts[b].n ? k : b), 0);
    if (parts[best].n >= n * 0.82) { owner[i] = best; continue; }
    const x = i % w, y = (i / w) | 0;
    let bk = best, bd = Infinity;
    parts.forEach((p, k) => { if (p.n < n * 0.06) return; const d = Math.hypot(x - p.sx / p.n, y - p.sy / p.n); if (d < bd) { bd = d; bk = k; } });
    owner[i] = bk;
  }
  // fragmentos: pedaços pequenos de um componente dividido que ficaram desconectados do grupo saem
  const split = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) { const id = lab[i]; if (id >= 0 && owner[i] >= 0) { const parts = per[id]; const best = parts.reduce((b, p, k) => (p.n > parts[b].n ? k : b), 0); if (parts[best].n < comps[id].n * 0.82) split[i] = 1; } }
  const seen = new Uint8Array(w * h), cellN = new Array(6).fill(0);
  for (let i = 0; i < w * h; i++) if (owner[i] >= 0) cellN[owner[i]]++;
  for (let i = 0; i < w * h; i++) {
    if (owner[i] < 0 || seen[i]) continue;
    const k = owner[i], st = [i], blob = []; let fromSplit = 0; seen[i] = 1;
    while (st.length) { const j = st.pop(); blob.push(j); fromSplit += split[j]; const x = j % w; for (const q of [j - 1, j + 1, j - w, j + w]) if (q >= 0 && q < w * h && !seen[q] && owner[q] === k && Math.abs((q % w) - x) <= 1) { seen[q] = 1; st.push(q); } }
    if ((fromSplit > blob.length * 0.5 && blob.length < cellN[k] * 0.15) || blob.length < cellN[k] * 0.06) for (const j of blob) owner[j] = -1;
  }
  const cells = Array.from({ length: 6 }, () => ({ x0: w, y0: h, x1: 0, y1: 0, n: 0 }));
  for (let i = 0; i < w * h; i++) {
    const k = owner[i]; if (k < 0) continue;
    const x = i % w, y = (i / w) | 0, c = cells[k];
    c.n++; c.x0 = Math.min(c.x0, x); c.y0 = Math.min(c.y0, y); c.x1 = Math.max(c.x1, x); c.y1 = Math.max(c.y1, y);
  }
  meta.fruits[name] = [];
  let k = 0;
  for (const g of cells) {
    k++;
    const cellIdx = k - 1;
    if (!g.n) { console.warn('  célula vazia', name, k); continue; }
    const m = 4;
    const x0 = Math.max(0, (g.x0 - m) * S), y0 = Math.max(0, (g.y0 - m) * S), x1 = Math.min(W, (g.x1 + m + 1) * S), y1 = Math.min(H, (g.y1 + m + 1) * S);
    const cw = x1 - x0, ch = y1 - y0, buf = Buffer.alloc(cw * ch * 4);
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      const X = x + x0, Y = y + y0, i = (Y * W + X) * 4, o = (y * cw + x) * 4;
      let a = data[i + 3] / 255;
      if (owner[((Y / S) | 0) * w + ((X / S) | 0)] !== cellIdx) a = 0;
      // halo claro na borda semitransparente → desmultiplica e aperta o alfa
      if (a > 0 && a < 0.985) {
        for (let c = 0; c < 3; c++) buf[o + c] = Math.round(clamp((data[i + c] - (1 - a) * 245) / Math.max(a, 0.2), 0, 255));
        const t = clamp((a - 0.16) / 0.76);
        a = t * t * (3 - 2 * t);
      } else for (let c = 0; c < 3; c++) buf[o + c] = data[i + c];
      buf[o + 3] = Math.round(a * 255);
    }
    const file = `${name}-${String(k).padStart(2, '0')}.webp`;
    const res = await sharp(buf, { raw: { width: cw, height: ch, channels: 4 } }).trim({ threshold: 1 }).toBuffer({ resolveWithObject: true });
    const maxSide = 560;
    const sc = Math.min(1, maxSide / Math.max(res.info.width, res.info.height));
    const fw = Math.round(res.info.width * sc), fh = Math.round(res.info.height * sc);
    const img = await sharp(res.data, { raw: res.info }).resize(fw, fh).png().toBuffer();
    await sharp(img).webp({ quality: 86, alphaQuality: 92 }).toFile(path.join(OUT, `fruits/${file}`));
    // primeiro plano: profundidade de campo pré-calculada (sem filter em tempo real)
    const bp = Math.round(Math.max(fw, fh) * 0.08);
    await sharp(img).extend({ top: bp, bottom: bp, left: bp, right: bp, background: { r: 0, g: 0, b: 0, alpha: 0 } }).blur(Math.max(3, Math.round(Math.max(fw, fh) * 0.018)))
      .resize(Math.round((fw + bp * 2) * 0.6)).webp({ quality: 78, alphaQuality: 80 }).toFile(path.join(OUT, `fruits/${file.replace('.webp', '-blur.webp')}`));
    meta.fruits[name].push({ file, width: fw, height: fh, sourceBox: [x0, y0, cw, ch], blurPad: +(bp / fw).toFixed(4) });
  }
  console.log(name.padEnd(10), 'grupos', meta.fruits[name].length, 'de', comps.length, 'componentes');
}

/* ------------------------------------------------------------ campanhas */
async function campaigns() {
  mk('campaigns');
  for (const n of FLAVORS) {
    const src = path.join(SRC, 'campanhas', `${n}.webp`);
    const m = await sharp(src).metadata();
    await sharp(src).webp({ quality: 84 }).toFile(path.join(OUT, `campaigns/${n}.webp`)); // 1672 original, sem ampliar
    await sharp(src).resize(960).webp({ quality: 80 }).toFile(path.join(OUT, `campaigns/${n}-md.webp`));
    await sharp(src).resize(420).webp({ quality: 76 }).toFile(path.join(OUT, `campaigns/${n}-sm.webp`));
    meta.campaigns[n] = { width: m.width, height: m.height };
  }
  const col = path.join(SRC, 'produtos-originais/colecao.webp');
  const cm = await sharp(col).metadata();
  await sharp(col).webp({ quality: 86 }).toFile(path.join(OUT, 'campaigns/colecao.webp'));
  await sharp(col).resize(900).webp({ quality: 80 }).toFile(path.join(OUT, 'campaigns/colecao-md.webp'));
  meta.collection = { width: cm.width, height: cm.height };
}

/* ------------------------------------------------- texturas de pigmento */
function washFilter(id, seed, freq, scale) {
  // uma aguada só: corpo translúcido, acúmulo de pigmento na borda, poças internas e franja difusa
  return `<filter id="${id}" x="-35%" y="-35%" width="170%" height="170%" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="5" seed="${seed}" result="n"/>
  <feDisplacementMap in="SourceGraphic" in2="n" scale="${scale}" xChannelSelector="R" yChannelSelector="G" result="b"/>
  <feGaussianBlur in="b" stdDeviation="3" result="bs"/>
  <feGaussianBlur in="b" stdDeviation="22" result="halo"/>
  <feMorphology in="bs" operator="erode" radius="16" result="e"/>
  <feGaussianBlur in="e" stdDeviation="14" result="eb"/>
  <feComposite in="bs" in2="eb" operator="out" result="ring"/>
  <feTurbulence type="fractalNoise" baseFrequency="0.006" numOctaves="3" seed="${seed + 11}" result="pool"/>
  <feColorMatrix in="pool" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 2.6 -0.95" result="pa"/>
  <feComposite in="pa" in2="eb" operator="in" result="pooled"/>
  <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="${seed + 5}" result="g"/>
  <feColorMatrix in="g" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1.4 -0.55" result="ga"/>
  <feComposite in="ga" in2="bs" operator="in" result="gran"/>
  <feComponentTransfer in="halo" result="haloA"><feFuncA type="linear" slope="0.16"/></feComponentTransfer>
  <feComponentTransfer in="bs" result="bodyA"><feFuncA type="linear" slope="0.34"/></feComponentTransfer>
  <feComponentTransfer in="ring" result="ringA"><feFuncA type="linear" slope="0.42"/></feComponentTransfer>
  <feComponentTransfer in="pooled" result="poolA"><feFuncA type="linear" slope="0.3"/></feComponentTransfer>
  <feComponentTransfer in="gran" result="granA"><feFuncA type="linear" slope="0.12"/></feComponentTransfer>
  <feMerge><feMergeNode in="haloA"/><feMergeNode in="bodyA"/><feMergeNode in="poolA"/><feMergeNode in="ringA"/><feMergeNode in="granA"/></feMerge>
</filter>`;
}

const PIGMENTS = [
  // várias aguadas sobrepostas, formas orgânicas assimétricas
  [[[512, 512, 330, 280, 0], [650, 400, 170, 150, 0], [380, 640, 160, 120, 0]], 3],
  [[[500, 520, 360, 230, -14], [330, 420, 140, 120, 0], [700, 620, 150, 110, 20]], 7],
  [[[520, 500, 300, 300, 0], [700, 650, 120, 100, 0], [300, 330, 110, 90, 0]], 12],
  [[[512, 512, 380, 210, 22], [420, 680, 160, 100, 0]], 19],
  [[[480, 540, 280, 260, 0], [660, 360, 190, 140, 30], [330, 700, 120, 90, 0]], 27],
  [[[512, 512, 300, 320, 8], [690, 520, 140, 200, 0]], 33],
];

async function textures() {
  mk('tex');
  for (let i = 0; i < PIGMENTS.length; i++) {
    const [shapes, seed] = PIGMENTS[i];
    const ell = (s, o = 1) => s.map(([x, y, rx, ry, r]) => `<ellipse cx="${x}" cy="${y}" rx="${rx * o}" ry="${ry * o}" transform="rotate(${r} ${x} ${y})"/>`).join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><defs>
      ${washFilter('a', seed, 0.007, 190)}${washFilter('d', seed + 3, 0.02, 60)}
      </defs><g fill="#fff"><g filter="url(#a)">${ell(shapes)}</g><g filter="url(#d)">${shapes.slice(1).map(([x, y, rx, ry], j) => `<circle cx="${x + (j ? -1 : 1) * rx * 1.25}" cy="${y + ry * (j ? 1.1 : -0.9)}" r="${14 + ((seed * (j + 3)) % 17)}"/>`).join('')}</g></g></svg>`;
    await sharp(Buffer.from(svg)).resize(768).webp({ quality: 82, alphaQuality: 85 }).toFile(path.join(OUT, `tex/pigment-${i + 1}.webp`));
  }
  // pinceladas horizontais (separadores e sublinhados), pincel seco
  const strokes = [[2, 'M60 150 C 400 110, 800 175, 1180 128 C 1300 120, 1420 150, 1540 140'], [8, 'M40 160 C 360 190, 760 120, 1100 150 C 1300 168, 1460 140, 1560 150'], [15, 'M80 140 C 420 150, 900 140, 1520 150']];
  for (let i = 0; i < strokes.length; i++) {
    const [seed, d] = strokes[i];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="300"><defs>
      <filter id="s" x="-10%" y="-60%" width="120%" height="220%">
        <feTurbulence type="fractalNoise" baseFrequency="0.004 0.09" numOctaves="3" seed="${seed}" result="n"/>
        <feDisplacementMap in="SourceGraphic" in2="n" scale="38" xChannelSelector="R" yChannelSelector="G" result="d"/>
        <feTurbulence type="fractalNoise" baseFrequency="0.002 0.22" numOctaves="2" seed="${seed + 1}" result="dry"/>
        <feColorMatrix in="dry" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1.5 -0.12" result="dm"/>
        <feComposite in="d" in2="dm" operator="in" result="streak"/>
        <feComponentTransfer in="streak"><feFuncA type="linear" slope="0.95"/></feComponentTransfer>
      </filter></defs>
      <path d="${d}" stroke="#fff" stroke-width="150" stroke-linecap="round" fill="none" filter="url(#s)"/></svg>`;
    await sharp(Buffer.from(svg)).resize(1200).webp({ quality: 82, alphaQuality: 85 }).toFile(path.join(OUT, `tex/stroke-${i + 1}.webp`));
  }
  // florescimento: miolo opaco com borda orgânica — máscara das transições de sabor e da galeria
  for (const [i, seed] of [[1, 41], [2, 57]]) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><defs>
      <filter id="f" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.009" numOctaves="5" seed="${seed}" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="150" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur in="d" stdDeviation="5"/></filter></defs>
      <g fill="#fff" filter="url(#f)"><circle cx="512" cy="512" r="340"/><circle cx="${560 + i * 30}" cy="${430 - i * 20}" r="200"/><circle cx="${420 - i * 20}" cy="600" r="190"/></g></svg>`;
    await sharp(Buffer.from(svg)).resize(512).webp({ quality: 80, alphaQuality: 80 }).toFile(path.join(OUT, `tex/bloom-${i}.webp`));
  }
  // grão de papel: manchas mínimas em azul quente, alfa baixíssimo, ladrilhável
  const paper = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><filter id="p" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="4" stitchTiles="stitch" result="f"/>
    <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="8" stitchTiles="stitch" result="c"/>
    <feComposite in="f" in2="c" operator="arithmetic" k1="0" k2="0.75" k3="0.45" k4="-0.3" result="m"/>
    <feColorMatrix in="m" type="matrix" values="0 0 0 0 0.16  0 0 0 0 0.15  0 0 0 0 0.3  0 0 0 0.32 -0.11"/>
  </filter><rect width="512" height="512" filter="url(#p)"/></svg>`;
  await sharp(Buffer.from(paper)).webp({ quality: 80, alphaQuality: 70 }).toFile(path.join(OUT, 'tex/paper.webp'));
}

/* ---------------- amostras da paleta (godês): manchas pequenas, corpo denso, borda de acúmulo */
const SWATCHES = [
  // [elipses [x, y, rx, ry, giro]], [respingos [x, y, r]], seed
  [[[250, 262, 150, 128, -12], [330, 190, 70, 60, 0]], [[408, 362, 16]], 5],
  [[[256, 250, 138, 146, 18], [176, 320, 66, 54, 0]], [[110, 150, 12], [392, 120, 9]], 9],
  [[[262, 256, 156, 122, 8], [180, 180, 60, 52, 0], [350, 330, 52, 44, 0]], [[420, 210, 13]], 14],
  [[[250, 262, 146, 136, -26]], [[120, 392, 15], [398, 400, 10]], 21],
  [[[258, 248, 142, 134, 30], [336, 336, 64, 50, 0]], [[118, 130, 14]], 29],
  [[[256, 258, 152, 132, -4], [172, 196, 58, 48, 0]], [[396, 140, 12], [412, 384, 8]], 37],
];
function swatchFilter(seed) {
  return `<filter id="s" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency="0.011" numOctaves="3" seed="${seed}" result="n"/>
  <feDisplacementMap in="SourceGraphic" in2="n" scale="64" xChannelSelector="R" yChannelSelector="G" result="b"/>
  <feGaussianBlur in="b" stdDeviation="2.4" result="bs"/>
  <feMorphology in="bs" operator="erode" radius="9" result="e"/>
  <feGaussianBlur in="e" stdDeviation="8" result="eb"/>
  <feComposite in="bs" in2="eb" operator="out" result="ring"/>
  <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="${seed + 3}" result="pool"/>
  <feColorMatrix in="pool" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 2.2 -0.9" result="pa"/>
  <feComposite in="pa" in2="eb" operator="in" result="pooled"/>
  <feTurbulence type="fractalNoise" baseFrequency="0.22" numOctaves="2" seed="${seed + 7}" result="g"/>
  <feColorMatrix in="g" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1.5 -0.6" result="ga"/>
  <feComposite in="ga" in2="bs" operator="in" result="gran"/>
  <feComponentTransfer in="bs" result="bodyA"><feFuncA type="linear" slope="0.8"/></feComponentTransfer>
  <feComponentTransfer in="pooled" result="poolA"><feFuncA type="linear" slope="0.22"/></feComponentTransfer>
  <feComponentTransfer in="ring" result="ringA"><feFuncA type="linear" slope="0.95"/></feComponentTransfer>
  <feComponentTransfer in="gran" result="granA"><feFuncA type="linear" slope="0.14"/></feComponentTransfer>
  <feMerge><feMergeNode in="bodyA"/><feMergeNode in="poolA"/><feMergeNode in="ringA"/><feMergeNode in="granA"/></feMerge>
</filter>`;
}
async function swatches() {
  mk('tex');
  for (let i = 0; i < SWATCHES.length; i++) {
    const [shapes, drops, seed] = SWATCHES[i];
    const ell = shapes.map(([x, y, rx, ry, r]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${r} ${x} ${y})"/>`).join('');
    const dots = drops.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><defs>${swatchFilter(seed)}</defs><g fill="#fff" filter="url(#s)">${ell}${dots}</g></svg>`;
    await sharp(Buffer.from(svg)).resize(160).webp({ quality: 86, alphaQuality: 90 }).toFile(path.join(OUT, `tex/swatch-${i + 1}.webp`));
  }
}

if (!only || only === 'brand') await brand();
if (!only || only === 'bottles') for (const n of FLAVORS) await bottle(n);
if (!only || only === 'fruits') for (const n of FRUITS) await fruits(n);
if (!only || only === 'campaigns') await campaigns();
if (!only || only === 'textures') await textures();
if (!only || only === 'textures' || only === 'swatches') await swatches();
if (!only) {
  fs.writeFileSync(META, JSON.stringify(meta, null, 1));
  console.log('ok →', path.relative(ROOT, META));
} else {
  // etapa isolada: funde no manifesto existente
  const prev = fs.existsSync(META) ? JSON.parse(fs.readFileSync(META, 'utf8')) : {};
  for (const k of Object.keys(meta)) if (k !== 'generated' && Object.keys(meta[k]).length) prev[k] = meta[k];
  prev.generated = meta.generated;
  fs.writeFileSync(META, JSON.stringify(prev, null, 1));
  console.log('ok (parcial) →', only);
}
