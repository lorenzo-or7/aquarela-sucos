import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, ArrowRight, Minus, Plus, ShoppingBag } from 'lucide-react';
import { FLAVORS, KIND_LABEL, bySlug, indexOf } from '../data/flavors';
import { DEMO } from '../data/demo';
import { formatBRL, pad2, plural } from '../lib/format2';
import { href, usePageMeta } from '../lib/router';
import { store } from '../lib/store';
import { addToCart } from '../lib/flyToCart';
import { ProductGallery, type GalleryHandle } from '../components/catalog/ProductGallery';
import { ProductCard } from '../components/catalog/ProductCard';
import { DemoTag } from '../components/ui/Pigment';
import NotFound from './NotFound';
import { ENABLE_KIT_BUILDER } from '../config/features';

export default function ProductDetail({ slug }: { slug: string }) {
  const f = bySlug(slug);
  usePageMeta(f?.name ?? 'Sabor não encontrado', f ? `${f.name}, garrafa de vidro de 300 ml. ${f.line}` : undefined);
  const [qty, setQty] = useState(1);
  const gallery = useRef<GalleryHandle>(null);
  useEffect(() => setQty(1), [slug]);
  if (!f) return <NotFound />;

  const i = indexOf(f.id);
  const prev = FLAVORS[(i + FLAVORS.length - 1) % FLAVORS.length];
  const next = FLAVORS[(i + 1) % FLAVORS.length];
  const related = [1, 2, 3].map((d) => FLAVORS[(i + d) % FLAVORS.length]);
  const add = () => addToCart({
    key: `pdp:${f.id}`, bottles: qty,
    sources: Array.from({ length: Math.min(qty, 4) }, () => gallery.current?.flightSource() ?? null),
    commit: (hold) => store.addUnits(f.id, qty, hold),
  });

  return (
    <div className="page pdp" style={{ '--f-bg': f.colors.bg, '--pig-a': f.colors.pig[0], '--pig-b': f.colors.pig[1], '--f-deep': f.colors.deep } as CSSProperties}>
      <div className="container pdp-grid">
        <nav className="crumbs" aria-label="Você está em">
          <a href={href('/sabores')}>Sabores</a> <span aria-hidden="true">/</span> <span aria-current="page">{f.short}</span>
        </nav>
        <div className="pdp-gallery"><ProductGallery ref={gallery} id={f.id} /></div>

        <div className="pdp-info">
          <p className="pdp-kind"><span className="chip-swatch" aria-hidden="true" />Nº {pad2(i + 1)} · {KIND_LABEL[f.kind]}</p>
          <h1 className="pdp-title">{f.name}</h1>
          <p className="pdp-tasting">{f.tasting}</p>
          <p className="lead">{f.line}</p>

          <dl className="pdp-facts">
            <div><dt>Frutas</dt><dd>{f.ingredients.join(' + ')}</dd></div>
            <div><dt>Tipo</dt><dd>{KIND_LABEL[f.kind]}</dd></div>
            <div><dt>Embalagem</dt><dd>Vidro 300 ml, tampa dourada</dd></div>
          </dl>

          <div className="pdp-buy">
            <p className="pdp-price"><span>{formatBRL(DEMO.unitPriceCents)}</span> <small>por garrafa</small> <DemoTag>Preço de exemplo</DemoTag></p>
            <div className="pdp-buy__row">
              <div className="stepper stepper--lg" role="group" aria-label="Quantidade de garrafas">
                <button type="button" onClick={() => setQty((n) => Math.max(1, n - 1))} disabled={qty <= 1} aria-label="Menos uma garrafa"><Minus size={17} aria-hidden="true" /></button>
                <output aria-live="polite">{plural(qty, 'garrafa', 'garrafas')}</output>
                <button type="button" onClick={() => setQty((n) => Math.min(DEMO.maxQty, n + 1))} disabled={qty >= DEMO.maxQty} aria-label="Mais uma garrafa"><Plus size={17} aria-hidden="true" /></button>
              </div>
              <button type="button" className="btn btn--ink btn--lg pdp-add" onClick={add}>
                <ShoppingBag size={18} strokeWidth={1.8} aria-hidden="true" /> Adicionar · {formatBRL(DEMO.unitPriceCents * qty)}
              </button>
            </div>
            {ENABLE_KIT_BUILDER && <a className="btn btn--ghost btn--lg btn--block" href={href('/monte-sua-caixa')}>Montar uma caixa com este sabor</a>}
            <p className="fine">Protótipo: preço e formatos são demonstrativos. Informações nutricionais e de composição: consulte o rótulo.</p>
          </div>

          <nav className="pdp-pager" aria-label="Outros sabores">
            <a href={href(`/produto/${prev.slug}`)} style={{ '--c': prev.colors.pig[0] } as CSSProperties}><ArrowLeft size={16} aria-hidden="true" /> <i aria-hidden="true" />{prev.short}</a>
            <a href={href(`/produto/${next.slug}`)} style={{ '--c': next.colors.pig[0] } as CSSProperties}>{next.short}<i aria-hidden="true" /> <ArrowRight size={16} aria-hidden="true" /></a>
          </nav>
        </div>
      </div>

      <section className="container related" aria-labelledby="related-title">
        <h2 id="related-title" className="display-md">Outras cores da coleção</h2>
        <div className="catalog-grid catalog-grid--3">
          {related.map((x) => <ProductCard key={x.id} f={x} />)}
        </div>
      </section>
    </div>
  );
}
