import { forwardRef, useImperativeHandle, useMemo, useRef, type CSSProperties } from 'react';
import { X } from 'lucide-react';
import { byId } from '../../data/flavors';
import type { BoxFormat } from '../../data/demo';
import type { Slot } from '../../lib/store';
import { asset } from '../../lib/assets';

/**
 * Caixa expositora conceitual em 2.5D — desenhada por projeção própria (sem segundo WebGL):
 * degraus em perspectiva (a fileira de trás fica mais alta e um pouco menor, então todas as
 * garrafas aparecem), divisórias baixas, laterais, frente com grafismo Aquarela e sombra de contato.
 * Garrafas = os mesmos recortes alfa do catálogo, posicionados pela caixa real (data-box).
 * Não é a embalagem oficial: é uma proposta de exposição.
 */
const W = 1000;
const FRAME = { base: 0.955, bh: 0.88 }; // quadro 800×1000 dos packshots

function geometry(f: BoxFormat) {
  const C = f.cols, R = f.rows;
  const Wf = 880;
  const Hb = C === 3 ? 330 : 236; // altura da garrafa na fileira da frente (unidades)
  const step = Hb * 0.6; // subida de cada degrau
  const shrink = 0.07; // perspectiva por fileira
  const lip = Hb * 0.13; // divisória baixa à frente de cada fileira
  const floorD = Hb * 0.16; // profundidade aparente do piso de cada degrau
  const top = 24;
  const back = R - 1;
  const sB = 1 - shrink * back;
  // y da base da fileira r (base da garrafa), de trás para a frente
  const Yf = top + Hb * sB + back * step + floorD * 0.5 + 6;
  const rowY = (r: number) => Yf - r * step;
  const rowS = (r: number) => 1 - shrink * r;
  const H = Math.round(Yf + floorD * 0.6 + lip * 1.6 + 18);
  const xAt = (u: number, r: number) => W / 2 + (u - 0.5) * Wf * rowS(r);
  return { C, R, Wf, Hb, step, lip, floorD, H, rowY, rowS, xAt, Yf };
}

const poly = (pts: [number, number][]) => pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

export interface CrateHandle {
  img(i: number): HTMLImageElement | null;
  bottleEl(i: number): HTMLElement | null;
  slotRect(i: number): DOMRect | null;
}

interface Props {
  format: BoxFormat;
  slots: Slot[];
  hidden: Set<number>;
  done: boolean;
  onRemove: (i: number) => void;
}

export const Crate = forwardRef<CrateHandle, Props>(function Crate({ format, slots, hidden, done, onRemove }, ref) {
  const g = useMemo(() => geometry(format), [format]);
  const root = useRef<HTMLDivElement>(null);
  const imgs = useRef<(HTMLImageElement | null)[]>([]);
  const ghosts = useRef<(HTMLSpanElement | null)[]>([]);

  useImperativeHandle(ref, () => ({
    img: (i) => imgs.current[i] ?? null,
    bottleEl: (i) => (imgs.current[i]?.parentElement as HTMLElement) ?? null,
    // destino do voo: a caixa da garrafa no vão (mesma geometria do quadro do packshot)
    slotRect: (i) => ghosts.current[i]?.getBoundingClientRect() ?? null,
  }), []);

  /** posição de cada vão: fileira r = 0 é a da frente; índice cresce da esquerda para a direita, da frente para trás */
  const cells = useMemo(() => {
    const out: { i: number; r: number; c: number; x: number; y: number; s: number }[] = [];
    for (let r = 0; r < g.R; r++) for (let c = 0; c < g.C; c++) {
      const i = r * g.C + c;
      out.push({ i, r, c, x: g.xAt((c + 0.5) / g.C, r), y: g.rowY(r), s: g.rowS(r) });
    }
    return out;
  }, [g]);

  const pct = (v: number, of: number) => `${((v / of) * 100).toFixed(3)}%`;
  const layers: JSX.Element[] = [];
  const Hb = g.Hb;

  // fundo: laterais e fundo da caixa (atrás de tudo)
  const back = g.R - 1;
  const yBackTop = g.rowY(back) - Hb * g.rowS(back) * 0.42;
  const xl = (r: number) => g.xAt(0, r) - 14, xr = (r: number) => g.xAt(1, r) + 14;
  layers.push(
    <svg key="shell" className="crate__svg" viewBox={`0 0 ${W} ${g.H}`} preserveAspectRatio="none" style={{ zIndex: 1 }} aria-hidden="true">
      <polygon className="crate__back" points={poly([[xl(back), yBackTop], [xr(back), yBackTop], [xr(back), g.rowY(back)], [xl(back), g.rowY(back)]])} />
      <polygon className="crate__side" points={poly([[xl(back), yBackTop], [xl(back) - 6, g.rowY(back)], [xl(0) - 18, g.Yf + g.lip * 1.3], [xl(0) - 18, g.rowY(0) - Hb * 0.34]])} />
      <polygon className="crate__side crate__side--r" points={poly([[xr(back), yBackTop], [xr(back) + 6, g.rowY(back)], [xr(0) + 18, g.Yf + g.lip * 1.3], [xr(0) + 18, g.rowY(0) - Hb * 0.34]])} />
    </svg>,
  );

  for (let r = back; r >= 0; r--) {
    const y = g.rowY(r), s = g.rowS(r), d = g.floorD * s;
    const x0 = g.xAt(0, r), x1 = g.xAt(1, r);
    // degrau: piso + espelho que desce até o degrau da frente
    const yNext = r > 0 ? g.rowY(r - 1) - g.floorD * g.rowS(r - 1) * 0.5 : g.Yf + g.lip * 1.3;
    layers.push(
      <svg key={`tier-${r}`} className="crate__svg" viewBox={`0 0 ${W} ${g.H}`} preserveAspectRatio="none" style={{ zIndex: 2 + (back - r) * 3 }} aria-hidden="true">
        <polygon className="crate__floor" points={poly([[x0 - 4, y - d * 0.5], [x1 + 4, y - d * 0.5], [x1 + 8, y + d * 0.5], [x0 - 8, y + d * 0.5]])} />
        {r > 0 && <polygon className="crate__riser" points={poly([[x0 - 8, y + d * 0.5], [x1 + 8, y + d * 0.5], [g.xAt(1, r - 1) + 8, yNext], [g.xAt(0, r - 1) - 8, yNext]])} />}
        {Array.from({ length: g.C - 1 }, (_, k) => {
          const xm = g.xAt((k + 1) / g.C, r);
          return <polygon key={k} className="crate__col" points={poly([[xm - 3, y - d * 0.5 - g.lip * 0.7 * s], [xm + 3, y - d * 0.5 - g.lip * 0.7 * s], [xm + 4, y + d * 0.5], [xm - 4, y + d * 0.5]])} />;
        })}
        {Array.from({ length: g.C }, (_, c) => {
          const xc = g.xAt((c + 0.5) / g.C, r);
          return <ellipse key={c} className="crate__well" cx={xc} cy={y} rx={Hb * 0.25 * s} ry={d * 0.32} />;
        })}
      </svg>,
    );
    // garrafas da fileira
    for (const cell of cells.filter((x) => x.r === r)) {
      const slot = slots[cell.i];
      const p = slot ? byId(slot.id) : null;
      const hImg = (Hb * cell.s) / FRAME.bh;
      const wImg = hImg * 0.8;
      const left = cell.x - wImg / 2, topY = cell.y - FRAME.base * hImg;
      const style = { left: pct(left, W), top: pct(topY, g.H), width: pct(wImg, W), zIndex: 3 + (back - r) * 3 } as CSSProperties;
      layers.push(
        <span key={`g-${cell.i}`} className="crate__ghost" ref={(el) => (ghosts.current[cell.i] = el)} style={{ left: pct(cell.x - (wImg * 0.46) / 2, W), top: pct(cell.y - FRAME.bh * hImg, g.H), width: pct(wImg * 0.46, W), height: pct(Hb * cell.s, g.H), zIndex: 0 } as CSSProperties} aria-hidden="true" />,
      );
      if (slot && p) {
        layers.push(
          <span key={`b-${slot.uid}`} className={`crate__bottle ${hidden.has(cell.i) ? 'is-hidden' : ''}`} data-slot={cell.i} style={style}>
            <img ref={(el) => (imgs.current[cell.i] = el)} src={asset(p.pack.md)} width={800} height={1000} alt="" draggable={false} data-box={p.pack.box} />
            <button type="button" className="crate__remove" onClick={() => onRemove(cell.i)} aria-label={`Tirar ${p.short} da posição ${cell.i + 1}`}>
              <X size={13} strokeWidth={2.4} aria-hidden="true" />
            </button>
          </span>,
        );
      } else {
        imgs.current[cell.i] = null;
      }
    }
    // divisória baixa à frente desta fileira (cobre a base das garrafas)
    if (r > 0) {
      const yl = y + d * 0.5;
      layers.push(
        <svg key={`lip-${r}`} className="crate__svg" viewBox={`0 0 ${W} ${g.H}`} preserveAspectRatio="none" style={{ zIndex: 4 + (back - r) * 3 }} aria-hidden="true">
          <polygon className="crate__lip" points={poly([[x0 - 8, yl - g.lip * s], [x1 + 8, yl - g.lip * s], [x1 + 8, yl], [x0 - 8, yl]])} />
        </svg>,
      );
    }
  }

  // frente: painel com grafismo Aquarela (logo + pinceladas), por cima da fileira da frente
  const fy0 = g.Yf - g.lip * 0.9, fy1 = g.Yf + g.lip * 1.3;
  const fx0 = g.xAt(0, 0) - 18, fx1 = g.xAt(1, 0) + 18;
  layers.push(
    <div key="front" className="crate__front" style={{ left: pct(fx0, W), width: pct(fx1 - fx0, W), top: pct(fy0, g.H), height: pct(fy1 - fy0, g.H), zIndex: 3 + back * 3 + 4 } as CSSProperties} aria-hidden="true">
      <span className="crate__front-wash" style={{ '--mask': `url(${asset('assets/tex/stroke-1.webp')})` } as CSSProperties} />
      <img src={asset('assets/brand/logo.webp')} alt="" />
      <span className="crate__front-note">caixa conceitual · {format.capacity} × 300 ml</span>
    </div>,
  );

  return (
    <div ref={root} className={`crate crate--${format.capacity} ${done ? 'is-done' : ''}`} style={{ aspectRatio: `${W} / ${g.H}` }}>
      <span className="crate__shadow" aria-hidden="true" />
      {layers}
    </div>
  );
});
