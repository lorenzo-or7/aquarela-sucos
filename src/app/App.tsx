import { lazy, Suspense, useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Navbar } from '../components/layout/Navbar';
import { Footer } from '../components/layout/Footer';
import { CartDrawer } from '../components/cart/CartDrawer';
import { useRoute } from '../lib/router';
import { store, useStore } from '../lib/store';
import { journey } from '../lib/journey';
import { cancelAllFlights } from '../lib/flyToCart';
import Home from '../pages/Home';
import NotFound from '../pages/NotFound';
import { ENABLE_KIT_BUILDER } from '../config/features';

gsap.registerPlugin(ScrollTrigger);

const Flavors = lazy(() => import('../pages/Flavors'));
const ProductDetail = lazy(() => import('../pages/ProductDetail'));
const Kit = ENABLE_KIT_BUILDER ? lazy(() => import('../pages/Kit')) : null;
const Essence = lazy(() => import('../pages/Essence'));
const Resellers = lazy(() => import('../pages/Resellers'));
const Account = lazy(() => import('../pages/Account'));
const Cart = lazy(() => import('../pages/Cart'));
const Contact = lazy(() => import('../pages/Contact'));

function Routes() {
  const { path, parts } = useRoute();
  if (path === '/') return <Home />;
  if (path === '/sabores') return <Flavors />;
  if (parts[0] === 'produto' && parts[1] && parts.length === 2) return <ProductDetail slug={parts[1]} />;
  if (path === '/monte-sua-caixa' && Kit) return <Kit />;
  if (path === '/nossa-essencia') return <Essence />;
  if (path === '/revendedores') return <Resellers />;
  if (path === '/minha-conta') return <Account />;
  if (path === '/carrinho') return <Cart />;
  if (path === '/contato') return <Contact />;
  return <NotFound />;
}

export default function App() {
  const route = useRoute();
  const announce = useStore((s) => s.announce);
  const overlays = useStore((s) => s.cartOpen || s.menuOpen || s.searchOpen);

  useEffect(() => {
    cancelAllFlights();
    window.scrollTo(0, 0);
    store.setMenuOpen(false);
    store.setSearchOpen(false);
    document.documentElement.dataset.route = route.path === '/' ? 'home' : route.parts[0] ?? '';
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(id);
  }, [route.path]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { journey.overlayOpen = overlays; }, [overlays]);

  const skip = (e: React.MouseEvent) => {
    e.preventDefault();
    const main = document.getElementById('main');
    main?.focus();
    main?.scrollIntoView();
  };

  return (
    <>
      <a className="skip-link" href="#main" onClick={skip}>Pular para o conteúdo</a>
      <Navbar />
      <main id="main" tabIndex={-1} key={route.path === '/' ? 'home' : route.path}>
        <Suspense fallback={<div className="page page-loading" aria-busy="true" />}>
          <Routes />
        </Suspense>
      </main>
      <Footer />
      <CartDrawer />
      <p className="sr-only" role="status" aria-live="polite">{announce}</p>
    </>
  );
}
