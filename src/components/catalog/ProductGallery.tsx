import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { byId } from '../../data/flavors';
import { asset } from '../../lib/assets';
import { Packshot } from './Packshot';

/**
 * Galeria da página de produto (porte da ProductGallery da Mitto V2): frente isolada → detalhe do
 * rótulo (recorte real da foto) → campanha 16:9, sem fotos duplicadas nem emprestadas de outro sabor.
 * Miniaturas, anterior/próxima, swipe, setas do teclado e ampliação em diálogo nativo (Esc fecha,
 * foco volta ao botão). A campanha mantém a proporção horizontal (contain), nunca esticada.
 */
type Kind = 'frente' | 'detalhe' | 'campanha';
interface Item { kind: Kind; src: string; sm: string; zoom: string; w: number; h: number; fit: 'packshot' | 'detail' | 'wide' }
const LABEL: Record<Kind, string> = { frente: 'Frente', detalhe: 'Detalhe do rótulo', campanha: 'Campanha' };

export interface GalleryHandle {
  flightSource(): HTMLImageElement | null;
}

export const ProductGallery = forwardRef<GalleryHandle, { id: string }>(function ProductGallery({ id }, ref) {
  const f = byId(id)!;
  const items: Item[] = [
    { kind: 'frente', src: f.pack.src, sm: f.pack.sm, zoom: f.pack.zoom, w: 800, h: 1000, fit: 'packshot' },
    { kind: 'detalhe', src: f.pack.label, sm: f.pack.label, zoom: f.pack.label, w: f.bottle.meta.labelCrop[0], h: f.bottle.meta.labelCrop[1], fit: 'detail' },
    { kind: 'campanha', src: f.campaign.src, sm: f.campaign.sm, zoom: f.campaign.src, w: 1672, h: 941, fit: 'wide' },
  ];
  const [i, setI] = useState(0);
  const stageImg = useRef<HTMLImageElement>(null);
  const thumbImg = useRef<HTMLImageElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const zoomBtn = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ x: number; y: number; id: number } | null>(null);

  useEffect(() => setI(0), [id]);
  useImperativeHandle(ref, () => ({ flightSource: () => (i === 0 ? stageImg.current : thumbImg.current) }), [i]);

  // vizinhos pré-carregados: trocar de foto nunca espera a rede
  useEffect(() => {
    for (const k of [i - 1, i + 1]) {
      const it = items[(k + items.length) % items.length];
      const im = new Image(); im.decoding = 'async'; im.src = asset(it.src);
    }
  }, [i, id]); // eslint-disable-line react-hooks/exhaustive-deps

  const n = items.length;
  const go = (d: number) => setI((x) => (x + d + n) % n);
  const cur = items[i];
  const alt = (it: Item) => `${f.name}: ${LABEL[it.kind].toLowerCase()}`;

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
  };
  const onDown = (e: React.PointerEvent) => { if (e.pointerType !== 'mouse') drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId }; };
  const onUp = (e: React.PointerEvent) => {
    const d = drag.current; drag.current = null;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4) go(dx < 0 ? 1 : -1);
  };
  const openZoom = () => dialog.current?.showModal();
  const closeZoom = () => { dialog.current?.close(); zoomBtn.current?.focus(); };

  return (
    <div className="gallery" aria-roledescription="galeria" aria-label={`Fotos de ${f.name}`}>
      <div className={`gallery-stage is-${cur.fit}`} tabIndex={0} onKeyDown={onKey} onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={() => (drag.current = null)}>
        <div className="gallery-frame" key={cur.src}>
          {cur.fit === 'packshot'
            ? <Packshot ref={stageImg} id={id} size="lg" eager alt={alt(cur)} />
            : <img src={asset(cur.src)} alt={alt(cur)} width={cur.w} height={cur.h} decoding="async" draggable={false} />}
        </div>
        <p className="gallery-count" aria-live="polite"><span>{LABEL[cur.kind]}</span> {i + 1}/{n}</p>
        <button type="button" className="gallery-nav gallery-nav--prev" onClick={() => go(-1)} aria-label="Foto anterior"><ChevronLeft size={20} aria-hidden="true" /></button>
        <button type="button" className="gallery-nav gallery-nav--next" onClick={() => go(1)} aria-label="Próxima foto"><ChevronRight size={20} aria-hidden="true" /></button>
        <button type="button" className="gallery-zoom" ref={zoomBtn} onClick={openZoom} aria-label={`Ampliar ${LABEL[cur.kind].toLowerCase()}`}><Expand size={17} aria-hidden="true" /></button>
      </div>

      <ul className="gallery-thumbs" aria-label="Escolher foto">
        {items.map((it, k) => (
          <li key={it.kind}>
            <button type="button" className={`gallery-thumb is-${it.fit} ${k === i ? 'is-active' : ''}`} aria-pressed={k === i} aria-label={LABEL[it.kind]} onClick={() => setI(k)}>
              {it.fit === 'packshot' ? <Packshot ref={thumbImg} id={id} size="sm" /> : <img src={asset(it.sm)} alt="" loading="lazy" decoding="async" />}
              <span className="gallery-thumb__label" aria-hidden="true">{LABEL[it.kind]}</span>
            </button>
          </li>
        ))}
      </ul>

      <dialog ref={dialog} className="gallery-dialog" aria-label={`${alt(cur)}, ampliada`} onClose={() => zoomBtn.current?.focus()} onClick={(e) => { if (e.target === dialog.current) closeZoom(); }}>
        <img src={asset(cur.zoom)} alt={alt(cur)} className={`is-${cur.fit}`} />
        <button type="button" className="gallery-dialog__close" onClick={closeZoom} aria-label="Fechar ampliação"><X size={20} aria-hidden="true" /></button>
      </dialog>
    </div>
  );
});
