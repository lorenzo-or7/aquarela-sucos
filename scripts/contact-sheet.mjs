/** Folha de conferência: node scripts/contact-sheet.mjs <dir> <saida.jpg> <bg> <tile> arquivos... */
import sharp from 'sharp';
import path from 'path';
const [,, srcDir, out, bg = '#3A427A', tileArg = '300', ...files] = process.argv;
const T = +tileArg;
const tiles = [];
for (const f of files) tiles.push(await sharp(path.join(srcDir, f)).resize(T - 8, T - 8, { fit: 'contain', background: bg }).flatten({ background: bg }).extend({ top: 4, bottom: 4, left: 4, right: 4, background: bg }).png().toBuffer());
const cols = Math.min(6, tiles.length), rows = Math.ceil(tiles.length / cols);
await sharp({ create: { width: cols * T, height: rows * T, channels: 3, background: bg } })
  .composite(tiles.map((input, i) => ({ input, left: (i % cols) * T, top: Math.floor(i / cols) * T }))).jpeg({ quality: 82 }).toFile(out);
