import { useEffect, useRef } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ProductStage } from './ProductStage';
import { store } from '../../lib/store';
import { prefersReducedMotion } from '../../lib/motion';

/** Handle de módulo: hero, jornada e coleção conduzem o único palco (porte de mitto-brasil ProductScene.tsx). */
export const stageRef: { current: ProductStage | null; ready: boolean; listeners: Set<() => void> } = {
  current: null,
  ready: false,
  listeners: new Set(),
};

export function onStageReady(fn: () => void) {
  if (stageRef.ready) fn();
  else stageRef.listeners.add(fn);
  return () => { stageRef.listeners.delete(fn); };
}

let webgl: boolean | null = null;
export function hasWebGL() {
  if (webgl !== null) return webgl;
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') as WebGL2RenderingContext | null;
    webgl = !!gl;
    // aparelhos muito modestos: fallback 2D (mesma composição, sem 3D)
    const cores = navigator.hardwareConcurrency || 4;
    if (gl && cores <= 2) webgl = false;
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    webgl = false;
  }
  return webgl;
}

function markReady(mode: '3d' | '2d') {
  const root = document.documentElement;
  root.classList.toggle('stage-3d', mode === '3d');
  root.classList.toggle('stage-2d', mode === '2d');
  stageRef.ready = true;
  stageRef.listeners.forEach((l) => l());
  stageRef.listeners.clear();
}

/** Canvas fixo de viewport inteira, montado só na landing. */
export function ProductScene() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!hasWebGL()) {
      markReady('2d');
      return () => { stageRef.ready = false; document.documentElement.classList.remove('stage-2d'); };
    }
    const reduced = prefersReducedMotion();
    let disposed = false;
    let cleanup = () => {};
    // Three.js num pedaço próprio do bundle: baixado só pela landing, em paralelo com o resto
    import('./ProductStage').then(({ ProductStage }) => {
      if (disposed) return;
      const stage = new ProductStage(canvas, {
        reduced,
        onReady: () => markReady('3d'),
        // contexto perdido: a composição 2D assume até a restauração
        onLost: () => { document.documentElement.classList.replace('stage-3d', 'stage-2d'); window.dispatchEvent(new Event('aquarela:stage2d')); },
      });
      stageRef.current = stage;
      stage.setCurrent(store.get().activeHero);
      stage.load(store.get().activeHero);
      stage.start();
      if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).__aquarelaStage = stage;

      const onRefresh = () => stage.measure();
      ScrollTrigger.addEventListener('refresh', onRefresh);
      let raf = 0;
      const onResize = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => stage.resize()); };
      const onVis = () => (document.hidden ? stage.stop() : stage.start());
      window.addEventListener('resize', onResize);
      document.addEventListener('visibilitychange', onVis);
      cleanup = () => {
        ScrollTrigger.removeEventListener('refresh', onRefresh);
        window.removeEventListener('resize', onResize);
        document.removeEventListener('visibilitychange', onVis);
        cancelAnimationFrame(raf);
        stage.dispose();
      };
    }).catch(() => { if (!disposed) { window.dispatchEvent(new Event('aquarela:stage2d')); markReady('2d'); } });
    return () => {
      disposed = true;
      cleanup();
      stageRef.current = null;
      stageRef.ready = false;
      document.documentElement.classList.remove('stage-3d', 'stage-2d');
    };
  }, []);

  return <canvas ref={canvasRef} className="stage-canvas" aria-hidden="true" />;
}
