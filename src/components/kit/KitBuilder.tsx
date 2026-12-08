import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import gsap from 'gsap';
import { Check, Info, Minus, PaintbrushVertical, Plus, RotateCcw, ShoppingBag } from 'lucide-react';
import { FLAVORS, byId, type FlavorId } from '../../data/flavors';
import { BOX_FORMATS, DEMO, boxPriceCents, formatById } from '../../data/demo';
import { formatBRL, plural } from '../../lib/format';
import { kitItems, store, useStore } from '../../lib/store';
import { addToCart, flyBetween } from '../../lib/flyToCart';
import { prefersReducedMotion } from '../../lib/motion';
import { asset } from '../../lib/assets';
import { Packshot } from '../catalog/Packshot';
import { Crate, type CrateHandle } from './Crate';

/**
 * Monte sua caixa — lógica de vãos da Mitto V2 (posições fixas, primeiro vão livre, cascata,
 * caixa completa, registro único antes do voo), visual e movimento novos:
 *
 *  · a garrafa recortada voa do card até o vão em arco, gira e encaixa com amortecimento;
 *  · retirar faz o caminho inverso, do vão de volta ao card;
 *  · "completar" dispara vários voos com stagger controlado;
 *  · caixa completa: uma aguada de pigmento passa pela caixa, uma vez, sem confete;
 *  · sacola: o registro é feito uma vez e as garrafas voam em sequência para o ícone.
 * Estado único no store: quantidade dos cards e vãos sempre sincronizados.
 */
export function KitBuilder({ headingLevel = 2 }: { headingLevel?: 1 | 2 }) {
  const kit = useStore((s) => s.kit);
  const format = formatById(kit.formatId)!;
  const slots = kit.slots;
  const items = kitItems(slots);
  const total = slots.filter(Boolean).length;
  const left = format.capacity - total;
  const complete = left === 0;
  const crate = useRef<CrateHandle>(null);
  const cardImgs = useRef<Record<string, HTMLImageElement | null>>({});
  const [hidden, setHidden] = useState<Set<number>>(new Set());
  const [confirm, setConfirm] = useState<null | 'cx6'>(null);
  const [mobileStep, setMobileStep] = useState(0);
  const leaving = useRef(false);
  const doneRef = useRef<HTMLDivElement>(null);
  const H = headingLevel === 1 ? 'h1' : 'h2';

  /** coloca n garrafas e voa cada uma do card ao seu vão; a garrafa real aparece no pouso */
  const add = (id: FlavorId, n: number) => {
    const used = store.kitAdd(id, n);
    if (!used.length) return;
    const src = cardImgs.current[id];
    if (!src || prefersReducedMotion()) return;
    setHidden((h) => new Set([...h, ...used]));
    requestAnimationFrame(() => {
      used.forEach((i, k) => {
        const to = crate.current?.slotRect(i);
        const reveal = () => {
          setHidden((h) => { const x = new Set(h); x.delete(i); return x; });
          requestAnimationFrame(() => {
            const el = crate.current?.bottleEl(i);
            if (el) gsap.fromTo(el, { y: -10, scaleY: 0.94, scaleX: 1.03, transformOrigin: '50% 100%' }, { y: 0, scaleY: 1, scaleX: 1, duration: 0.6, ease: 'elastic.out(1, 0.5)', clearProps: 'transform' });
          });
        };
        if (!to || !to.width) return reveal();
        flyBetween(src, to, { delay: k * 0.09 }).then(reveal);
      });
    });
  };

  /** retira: a garrafa volta voando ao card e o vão fica livre */
  const removeAt = (idx: number[]) => {
    if (!idx.length) return;
    if (!prefersReducedMotion()) {
      idx.forEach((i, k) => {
        const s = slots[i];
        const img = crate.current?.img(i);
        const dest = s ? cardImgs.current[s.id] : null;
        if (img && dest) {
          const r = dest.getBoundingClientRect();
          const [bx, by, bw, bh] = (dest.dataset.box ?? '0,0,1,1').split(',').map(Number);
          flyBetween(img, { left: r.left + bx * r.width, top: r.top + by * r.height, width: bw * r.width, height: bh * r.height }, { delay: k * 0.05, reverse: true });
        }
      });
    }
    store.kitClear(idx);
  };

  const change = (id: FlavorId, d: number) => {
    const cur = items[id] ?? 0;
    if (d > 0) { if (left > 0) add(id, 1); return; }
    if (cur === 0) return;
    let last = -1;
    slots.forEach((s, i) => { if (s?.id === id) last = i; });
    if (last >= 0) removeAt([last]);
  };
  const fillWith = (id: FlavorId) => add(id, left);
  const reset = () => removeAt(slots.map((s, i) => (s ? i : -1)).filter((i) => i >= 0));

  const pickFormat = (id: 'cx6' | 'cx12') => {
    if (id === kit.formatId) return;
    const f = formatById(id)!;
    if (total > f.capacity) { setConfirm('cx6'); return; }
    setHidden(new Set());
    store.kitFormat(id);
  };

  // caixa completa: aguada de pigmento uma vez
  useLayoutEffect(() => {
    const el = doneRef.current;
    if (!el || !complete || prefersReducedMotion()) return;
    el.classList.remove('is-flash');
    void el.offsetWidth;
    el.classList.add('is-flash');
  }, [complete, kit.formatId]);

  useEffect(() => () => setHidden(new Set()), []);

  const toCart = () => {
    if (!complete || leaving.current) return;
    const imgs = slots.map((_, i) => crate.current?.img(i) ?? null);
    const started = addToCart({
      key: `box:${kit.formatId}:${slots.map((s) => s?.id).join(',')}`, bottles: format.capacity, sources: imgs,
      commit: (hold) => store.addBox(kit.formatId, items, hold),
    });
    if (!started) return;
    leaving.current = true;
    const done = () => { leaving.current = false; store.kitSet(slots.map(() => null), 'Caixa enviada para a sacola. Pronta para montar outra.'); setMobileStep(0); };
    if (prefersReducedMotion()) return done();
    const els = [...document.querySelectorAll<HTMLElement>('.crate__bottle')];
    gsap.to(els, { opacity: 0, duration: 0.2, delay: 0.12, stagger: 0.02, onComplete: done });
  };

  const price = boxPriceCents(format);
  const summary = Object.entries(items).map(([id, q]) => ({ f: byId(id)!, q }));

  return (
    <div className={`kit step-${mobileStep}`}>
      <div className="kit-config">
        <div className="kit-head">
          <p className="eyebrow">Monte sua caixa</p>
          <H className="kit-title">Pinte a sua <em>caixa.</em></H>
          <p className="kit-lead">Escolha o formato, misture os sabores e veja cada garrafa encontrar o seu lugar.</p>
        </div>

        <fieldset className="kit-step kit-step--format" data-step="0">
          <legend><span className="kit-step__n">1</span> Formato</legend>
          <div className="formats" role="radiogroup" aria-label="Formato da caixa">
            {BOX_FORMATS.map((f) => (
              <button key={f.id} type="button" role="radio" aria-checked={f.id === kit.formatId} className={`format ${f.id === kit.formatId ? 'is-active' : ''}`} onClick={() => pickFormat(f.id)}>
                <span className="format__mini" aria-hidden="true" style={{ '--cols': f.cols } as CSSProperties}>
                  {Array.from({ length: f.capacity }, (_, k) => <i key={k} />)}
                </span>
                <span className="format__txt">
                  <strong>{f.capacity} × 300 ml</strong>
                  <span>{formatBRL(boxPriceCents(f))}</span>
                </span>
              </button>
            ))}
          </div>
          {confirm && (
            <div className="kit-confirm" role="alertdialog" aria-label="Trocar para a caixa de 6">
              <p>Sua caixa tem {total} garrafas. A de 6 guarda as <b>6 primeiras</b> e devolve as outras.</p>
              <div>
                <button type="button" className="btn btn--ink btn--sm" onClick={() => { setConfirm(null); setHidden(new Set()); store.kitFormat('cx6'); }}>Trocar e manter 6</button>
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => setConfirm(null)}>Continuar com 12</button>
              </div>
            </div>
          )}
          <button type="button" className="btn btn--ink btn--block kit-next" onClick={() => setMobileStep(1)}>Escolher sabores</button>
        </fieldset>

        <fieldset className="kit-step kit-step--flavors" data-step="1">
          <legend><span className="kit-step__n">2</span> Sabores <span className="kit-step__hint">repita à vontade</span></legend>
          <ul className="kit-options">
            {FLAVORS.map((f) => {
              const q = items[f.id] ?? 0;
              return (
                <li key={f.id} className={q ? 'is-picked' : ''} style={{ '--pig-a': f.colors.pig[0] } as CSSProperties}>
                  <span className="kit-option__img"><Packshot ref={(el) => (cardImgs.current[f.id] = el)} id={f.id} size="sm" /></span>
                  <div className="kit-option__name">
                    <span>{f.short}</span>
                    <button type="button" className="link-btn" onClick={() => fillWith(f.id)} disabled={left === 0}>
                      <PaintbrushVertical size={13} aria-hidden="true" /> Completar com {f.ingredients[f.ingredients.length - 1].toLowerCase()}
                    </button>
                  </div>
                  <div className="stepper" role="group" aria-label={`Quantidade de ${f.short}`}>
                    <button type="button" onClick={() => change(f.id, -1)} disabled={q === 0} aria-label={`Tirar uma garrafa de ${f.short}`}><Minus size={15} aria-hidden="true" /></button>
                    <output aria-live="polite">{q}</output>
                    <button type="button" onClick={() => change(f.id, 1)} disabled={left === 0} aria-label={`Colocar uma garrafa de ${f.short}`}><Plus size={15} aria-hidden="true" /></button>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="kit-mobnav">
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setMobileStep(0)}>Formato</button>
            <button type="button" className="btn btn--ink btn--sm" onClick={() => setMobileStep(2)} disabled={total === 0}>Revisar caixa</button>
          </div>
        </fieldset>
      </div>

      <aside className="kit-box" aria-label="Sua caixa" data-step="2">
        <div className="kit-box__head">
          <p className="kit-step__title"><span className="kit-step__n">3</span> Sua caixa</p>
          <p className="kit-box__count" aria-hidden="true"><strong>{total}</strong>/{format.capacity}</p>
        </div>

        <div className="kit-crate" ref={doneRef} style={{ '--wash': `url(${asset('assets/tex/pigment-5.webp')})` } as CSSProperties}>
          <Crate ref={crate} format={format} slots={slots} hidden={hidden} done={complete} onRemove={(i) => removeAt([i])} />
        </div>

        <div className="kit-meter">
          <span className="kit-meter__bar">
            {slots.map((s, i) => <i key={i} className={s ? 'is-on' : ''} style={s ? ({ '--c': byId(s.id)!.colors.pig[0] } as CSSProperties) : undefined} />)}
          </span>
          <p role="status">
            {complete
              ? <strong className="kit-meter__done"><Check size={15} aria-hidden="true" /> Caixa completa.</strong>
              : <>{plural(total, 'garrafa', 'garrafas')} de {format.capacity} · faltam {left}</>}
          </p>
        </div>

        {summary.length > 0 && (
          <ul className="kit-compo" aria-label="Composição da caixa">
            {summary.map(({ f, q }) => (
              <li key={f.id} style={{ '--pig-a': f.colors.pig[0] } as CSSProperties}><i aria-hidden="true" />{q}× {f.short}</li>
            ))}
          </ul>
        )}

        <div className="kit-total">
          <span>{format.label}<small>{format.capacity} × {formatBRL(DEMO.unitPriceCents)} · valores de exemplo</small></span>
          <strong>{formatBRL(price)}</strong>
        </div>
        <div className="kit-actions">
          <button type="button" className="btn btn--ink btn--block" onClick={toCart} disabled={!complete}>
            <ShoppingBag size={18} strokeWidth={1.7} aria-hidden="true" />
            {complete ? 'Adicionar caixa à sacola' : `Faltam ${plural(left, 'garrafa', 'garrafas')}`}
          </button>
          <button type="button" className="icon-btn" onClick={reset} disabled={total === 0} aria-label="Esvaziar a caixa e recomeçar" title="Esvaziar a caixa">
            <RotateCcw size={17} strokeWidth={1.7} aria-hidden="true" />
          </button>
        </div>
        <p className="fine"><Info size={14} aria-hidden="true" /> Caixa e formatos conceituais desta proposta, não embalagens oficiais. Preço = garrafas × preço de exemplo, sem desconto.</p>
        <div className="kit-mobnav">
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => setMobileStep(1)}>Voltar aos sabores</button>
        </div>
      </aside>

      <div className="kit-dock" aria-hidden={mobileStep === 2}>
        <span><strong>{total}/{format.capacity}</strong> · {formatBRL(price)}</span>
        {mobileStep < 2
          ? <button type="button" className="btn btn--ink btn--sm" onClick={() => setMobileStep(2)} disabled={total === 0} tabIndex={mobileStep === 2 ? -1 : 0}>Ver caixa</button>
          : null}
      </div>
    </div>
  );
}
