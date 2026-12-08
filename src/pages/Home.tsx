import { lazy, Suspense, useEffect } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ProductScene } from '../components/three/ProductScene';
import { Hero } from '../components/hero/Hero';
import { ColorBand } from '../components/home/ColorBand';
import { Storytelling } from '../components/storytelling/Storytelling';
import { Collection } from '../components/home/Collection';
import { EssenceTeaser } from '../components/home/EssenceTeaser';
import { Campaigns } from '../components/home/Campaigns';
import { Partner } from '../components/home/Partner';
import { usePageMeta } from '../lib/router';
import { ENABLE_KIT_BUILDER } from '../config/features';

// kit suspenso: com a flag desligada o módulo nem é empacotado
const KitBuilder = ENABLE_KIT_BUILDER ? lazy(() => import('../components/kit/KitBuilder').then((m) => ({ default: m.KitBuilder }))) : null;

/**
 * Landing: o palco 3D é contínuo da hero até a coleção (hero → faixa → jornada → coleção), por isso
 * a Essência vem logo depois do catálogo, e não entre a faixa e a jornada.
 */
export default function Home() {
  usePageMeta('', 'Aquarela: seis sucos em garrafa de vidro de 300 ml, com rótulos ilustrados em aquarela. Toda cor tem um sabor.');

  useEffect(() => {
    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener('load', refresh);
    document.fonts?.ready.then(refresh);
    const id = window.setTimeout(refresh, 900);
    return () => { window.removeEventListener('load', refresh); window.clearTimeout(id); };
  }, []);

  return (
    <>
      <ProductScene />
      <Hero />
      <ColorBand />
      <Storytelling />
      <Collection />
      <EssenceTeaser />
      {KitBuilder && (
        <section id="caixa" className="section section--sand kit-section" aria-label="Monte sua caixa">
          <div className="container"><Suspense fallback={null}><KitBuilder /></Suspense></div>
        </section>
      )}
      <Campaigns />
      <Partner />
    </>
  );
}
