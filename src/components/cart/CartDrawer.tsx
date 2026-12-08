import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowRight, Check, Copy, Minus, Plus, Trash2, X } from 'lucide-react';
import { orderText, summarize } from '../../lib/commerce';
import { formatBRL, plural } from '../../lib/format';
import { DEMO } from '../../data/demo';
import { FLAVORS, byId } from '../../data/flavors';
import { asset } from '../../lib/assets';
import { Packshot } from '../catalog/Packshot';
import { href, navigate } from '../../lib/router';
import { cartBottles, store, useStore } from '../../lib/store';
import { useFocusTrap, useInert } from '../ui/useFocusTrap';
import { DemoTag } from '../ui/Pigment';
import { ENABLE_KIT_BUILDER } from '../../config/features';

/** miniatura da linha: uma garrafa, ou um leque com os sabores da caixa */
function LineThumb({ ids }: { ids: string[] }) {
  if (ids.length === 1) return <Packshot id={ids[0]} size="sm" className="ps--thumb" />;
  return (
    <span className="fan" aria-hidden="true">
      {ids.slice(0, 3).map((id, k) => <img key={id} src={asset(byId(id)!.pack.sm)} alt="" style={{ '--k': k - (Math.min(3, ids.length) - 1) / 2 } as CSSProperties} />)}
    </span>
  );
}

/** Linhas, totais e saída honesta do protótipo; usado na sacola lateral e na rota /carrinho. */
export function CartContents({ compact = false, onNavigate }: { compact?: boolean; onNavigate?: () => void }) {
  const lines = useStore((s) => s.lines);
  const sum = summarize(lines);
  const [copied, setCopied] = useState(false);
  const [simulated, setSimulated] = useState(false);

  if (!sum.views.length) {
    return (
      <div className="cart-empty">
        <span className="cart-empty__art" aria-hidden="true">
          {FLAVORS.slice(0, 3).map((f, k) => <img key={f.id} src={asset(f.pack.sm)} alt="" style={{ '--k': k - 1 } as CSSProperties} />)}
        </span>
        <p className="cart-empty__title">Sua sacola ainda está em branco.</p>
        <p>{ENABLE_KIT_BUILDER ? 'Escolha uma cor para começar, ou monte uma caixa com vários sabores.' : 'Escolha uma cor para começar.'}</p>
        <div className="cart-empty__actions">
          <a className="btn btn--ink" href={href('/sabores')} onClick={onNavigate}>Ver os sabores</a>
          {ENABLE_KIT_BUILDER && <a className="btn btn--ghost" href={href('/monte-sua-caixa')} onClick={onNavigate}>Monte sua caixa</a>}
        </div>
      </div>
    );
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(orderText(lines));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className={`cart-contents ${compact ? 'is-compact' : ''}`}>
      <ul className="cart-lines">
        {sum.views.map((v) => (
          <li key={v.line.key} className="cart-line">
            <a className="cart-line__img" href={href(v.href)} onClick={onNavigate} tabIndex={-1} aria-hidden="true"><LineThumb ids={v.productIds} /></a>
            <div className="cart-line__info">
              <a className="cart-line__title" href={href(v.href)} onClick={onNavigate}>{v.title}</a>
              <p className="cart-line__sub">{v.subtitle}</p>
              <div className="cart-line__row">
                <div className="stepper stepper--sm" role="group" aria-label={`Quantidade de ${v.title}`}>
                  <button type="button" onClick={() => store.setQty(v.line.key, v.line.qty - 1)} aria-label="Diminuir uma unidade"><Minus size={14} aria-hidden="true" /></button>
                  <output>{v.line.qty}</output>
                  <button type="button" onClick={() => store.setQty(v.line.key, v.line.qty + 1)} disabled={v.line.qty >= DEMO.maxQty} aria-label="Aumentar uma unidade"><Plus size={14} aria-hidden="true" /></button>
                </div>
                <span className="cart-line__price">{formatBRL(v.totalCents)}</span>
              </div>
            </div>
            <button type="button" className="icon-btn icon-btn--quiet" onClick={() => store.remove(v.line.key)} aria-label={`Remover ${v.title} da sacola`}>
              <Trash2 size={16} strokeWidth={1.6} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>

      <dl className="cart-totals">
        <div><dt>Garrafas</dt><dd>{plural(sum.bottles, 'garrafa', 'garrafas')} de 300 ml</dd></div>
        <div className="is-sub"><dt>Subtotal de exemplo</dt><dd>{formatBRL(sum.subtotalCents)}</dd></div>
        <div><dt>Frete e pagamento</dt><dd className="muted">Não calculados nesta proposta</dd></div>
      </dl>

      <div className="cart-exit">
        <p className="sim-note"><DemoTag>Simulação</DemoTag> Sem cobrança, sem envio, sem pedido real. Os preços são hipóteses da proposta.</p>
        {compact ? (
          <button type="button" className="btn btn--ink btn--block" onClick={() => { onNavigate?.(); navigate('/carrinho'); }}>
            Revisar e simular pedido <ArrowRight size={17} aria-hidden="true" />
          </button>
        ) : (
          <>
            <button type="button" className="btn btn--ink btn--block" onClick={() => setSimulated(true)}>Simular pedido</button>
            {simulated && (
              <div className="sim-summary" role="region" aria-label="Resumo da simulação">
                <p className="sim-summary__title">Resumo local gerado — nada foi enviado.</p>
                <pre>{orderText(lines)}</pre>
                <button type="button" className="btn btn--ghost btn--sm" onClick={copy}>
                  {copied ? <><Check size={15} aria-hidden="true" /> Copiado</> : <><Copy size={15} aria-hidden="true" /> Copiar resumo</>}
                </button>
                <p className="sr-only" aria-live="polite">{copied ? 'Resumo copiado para a área de transferência.' : ''}</p>
              </div>
            )}
          </>
        )}
        <button type="button" className="link-btn link-btn--muted" onClick={() => store.clear()}>Esvaziar sacola</button>
      </div>
    </div>
  );
}

export function CartDrawer() {
  const open = useStore((s) => s.cartOpen);
  const bottles = useStore(cartBottles);
  const panelRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  useInert(rootRef, !open);
  const close = () => store.setCartOpen(false);
  useFocusTrap(panelRef, open, close);

  useEffect(() => {
    document.documentElement.classList.toggle('is-locked', open);
  }, [open]);

  return (
    <div className={`drawer ${open ? 'is-open' : ''}`} ref={rootRef}>
      <div className="drawer-scrim" onClick={close} />
      <div className="drawer-panel" ref={panelRef} role="dialog" aria-modal="true" aria-labelledby="cart-title">
        <header className="drawer-head">
          <h2 id="cart-title">Sacola <span>{plural(bottles, 'garrafa', 'garrafas')}</span></h2>
          <button type="button" className="icon-btn icon-btn--quiet" onClick={close} aria-label="Fechar sacola">
            <X size={20} strokeWidth={1.6} aria-hidden="true" />
          </button>
        </header>
        <div className="drawer-body">
          <CartContents compact onNavigate={close} />
        </div>
      </div>
    </div>
  );
}
