/**
 * ProductStage — a única cena WebGL da landing. Porte de mitto-brasil/src/components/three/ProductStage.ts
 * (arquitetura do PULSE + núcleo do Monster), adaptado para seis sabores e para a coreografia Aquarela.
 *
 *  · Um canvas fixo, um renderer, um relógio (gsap.ticker) sincronizado com as timelines.
 *  · Seis rigs de garrafa montados sob demanda (primeiro sabor e vizinhos antes); texturas em cache.
 *  · Hero: pose derivada da mesma geometria do CSS (lib/stageGeometry), deriva e assentamento da
 *    FlavorTransition. Na troca, a garrafa anterior sai girando e recuando enquanto a próxima chega
 *    em perspectiva — sem a cortina de recorte da Mitto: o pigmento faz a passagem no DOM.
 *  · Scroll: a garrafa ativa sai da hero, passa atrás da faixa, atravessa os quatro momentos da
 *    jornada (poses derivadas do progresso: reversível) e pousa no card do sabor na coleção.
 *  · Render sob demanda, DPR adaptativo, pausa em aba oculta, perda de contexto tratada.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import gsap from 'gsap';
import { FLAVORS, type Flavor } from '../../data/flavors';
import { journey } from '../../lib/journey';
import { clamp, easeInOut, smooth, lerp } from '../../lib/motion';
import { asset } from '../../lib/assets';
import { heroFrame, storyPose, MOBILE_BP, type StoryPose } from '../../lib/stageGeometry';
import { AquarelaBottle, getShadowTexture } from './AquarelaBottle';

const FOV = 20;
const CAM_Z = 14;
const rad = THREE.MathUtils.degToRad;

import { CHOREO } from './choreo';
export { CHOREO };

interface Pose { x: number; y: number; h: number; rx: number; ry: number; rz: number; opacity: number }
const blank = (): Pose => ({ x: 0, y: 0, h: 0, rx: 0, ry: 0, rz: 0, opacity: 1 });
function mixPose(a: Pose, b: Pose, t: number, out: Pose) {
  out.x = lerp(a.x, b.x, t); out.y = lerp(a.y, b.y, t); out.h = lerp(a.h, b.h, t);
  out.rx = lerp(a.rx, b.rx, t); out.ry = lerp(a.ry, b.ry, t); out.rz = lerp(a.rz, b.rz, t);
  out.opacity = lerp(a.opacity, b.opacity, t);
  return out;
}

/** Estado da coreografia por rig, animado pela FlavorTransition. Unidades: px de design / rad. */
export interface RigMotion { yaw: number; shift: number; lift: number; scale: number; lean: number; fade: number; sweep: number; sweepAmt: number }
const restMotion = (): RigMotion => ({ yaw: 0, shift: 0, lift: 0, scale: 1, lean: 0, fade: 1, sweep: -2, sweepAmt: 0 });

interface Rig {
  flavor: Flavor;
  index: number;
  root: THREE.Group;
  pivot: THREE.Group;
  bottle: AquarelaBottle | null;
  shadow: THREE.Mesh;
  shadowMat: THREE.MeshBasicMaterial;
  cm: RigMotion;
  pose: Pose;
  ready: Promise<void> | null;
  loaded: boolean;
}

export interface StageOptions {
  reduced: boolean;
  onReady?: () => void;
  onLost?: () => void;
}

const texCache = new Map<string, Promise<THREE.Texture | null>>();
function loadTex(url: string) {
  const hit = texCache.get(url);
  if (hit) return hit;
  // decodificação fora da thread principal (ImageBitmap): a carga progressiva dos sabores não trava a hero
  const p = (async () => {
    try {
      if (typeof createImageBitmap !== 'function') return await new THREE.TextureLoader().loadAsync(asset(url));
      const res = await fetch(asset(url));
      const bmp = await createImageBitmap(await res.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none' });
      const t = new THREE.Texture(bmp as unknown as HTMLImageElement);
      t.flipY = false;
      t.needsUpdate = true;
      return t;
    } catch { return null; }
  })();
  texCache.set(url, p);
  return p;
}

export class ProductStage {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(FOV, 1, 1, 60);
  private rigs: Rig[] = [];
  private key: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private rimColor = new THREE.Color();
  private opts: StageOptions;
  private vp = { w: 1, h: 1, mobile: false };
  private upp = 0.01;
  private disposed = false;
  private running = false;
  private lost = false;
  private pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  private tmpA = blank();
  private tmpB = blank();
  private tmpC = blank();
  private sp: StoryPose = { x: 0, y: 0, h: 0, rx: 0, ry: 0, rz: 0 };
  private lastSig = '';
  private force = 2;
  private heroEl: HTMLElement | null = null;
  private heroTopDoc = 0;
  private heroH = 1;
  private heroW = 1;
  private cardImgs = new Map<string, HTMLImageElement>();
  private lastCardImg: HTMLElement | null = null;
  private dprCap = 2;
  private dpr = 1.5;
  private frameAvg = 16;
  private slow = 0;
  private fast = 0;
  private raycaster = new THREE.Raycaster();
  private ndc = new THREE.Vector2();

  /** sabor exibido pela hero (fora de transições) */
  current = 0;
  /** troca em curso: dois rigs visíveis */
  swap: { from: number; to: number } | null = null;
  heroExit = 0;

  constructor(canvas: HTMLCanvasElement, opts: StageOptions) {
    this.opts = opts;
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: (window.devicePixelRatio || 1) < 1.6, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // luz de ateliê: ambiente quente + key frontal + rim tingido pelo sabor (discreto, não contamina o rótulo)
    this.scene.add(new THREE.AmbientLight(0xfff6ea, 1.74));
    this.key = new THREE.DirectionalLight(0xfff4e4, 1.18);
    this.key.position.set(-2.8, 3.2, 9);
    this.rimLight = new THREE.DirectionalLight(0xffffff, 0.72);
    this.rimLight.position.set(6, 2, -4);
    const fill = new THREE.DirectionalLight(0xfff1e0, 0.34);
    fill.position.set(5, -1, 6);
    this.scene.add(this.key, this.rimLight, fill);

    canvas.addEventListener('webglcontextlost', this.onLost);
    canvas.addEventListener('webglcontextrestored', this.onRestored);

    FLAVORS.forEach((flavor, index) => {
      const root = new THREE.Group();
      const pivot = new THREE.Group();
      root.add(pivot);
      root.visible = false;
      const shadowMat = new THREE.MeshBasicMaterial({ map: getShadowTexture(), transparent: true, depthWrite: false, opacity: 0 });
      const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shadowMat);
      shadow.renderOrder = -1;
      shadow.visible = false;
      this.scene.add(shadow, root);
      this.rigs.push({ flavor, index, root, pivot, bottle: null, shadow, shadowMat, cm: restMotion(), pose: blank(), ready: null, loaded: false });
    });
    this.resize();
  }

  /* ---------------------------------------------------------------- carga */

  ensure(i: number) {
    const rig = this.rigs[i];
    if (rig.ready) return rig.ready;
    rig.ready = (async () => {
      const b = rig.flavor.bottle;
      const [body, cap] = await Promise.all([loadTex(b.body), loadTex(b.cap)]);
      if (this.disposed || !body) return;
      const seg = this.vp.mobile ? 80 : 112;
      const bottle = new AquarelaBottle(b.meta, { body, cap }, rig.flavor.colors.rim, this.renderer.capabilities.getMaxAnisotropy(), seg);
      rig.pivot.add(bottle.group);
      rig.bottle = bottle;
      // envia texturas e compila agora, não no primeiro quadro em que o sabor aparece
      this.renderer.initTexture(body);
      if (cap) this.renderer.initTexture(cap);
      const was = rig.root.visible;
      rig.root.visible = true;
      // compila as duas variantes (opaca e translúcida da troca) agora, não no meio da primeira transição
      const compile = async () => { try { await this.renderer.compileAsync(this.scene, this.camera); } catch { this.renderer.compile(this.scene, this.camera); } };
      bottle.setOpacity(0.5);
      await compile();
      bottle.setOpacity(1);
      await compile();
      rig.root.visible = was;
      rig.loaded = true;
      this.force = 3;
    })();
    return rig.ready;
  }

  isLoaded(i: number) { return this.rigs[i]?.loaded ?? false; }

  async load(first: number) {
    await this.ensure(first);
    if (this.disposed) return;
    this.setRim(first, true);
    this.measure();
    this.opts.onReady?.();
    // vizinhos primeiro, depois o restante, sem disputar a abertura
    const n = FLAVORS.length;
    const order = [1, -1, 2, -2, 3].map((d) => (first + d + n) % n);
    const idle = (fn: () => void) => ('requestIdleCallback' in window ? (window as unknown as { requestIdleCallback: (f: () => void, o: object) => void }).requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 400));
    idle(async () => { for (const i of order) { if (this.disposed) return; await this.ensure(i); } });
  }

  /* --------------------------------------------------------------- layout */

  measure() {
    this.heroEl = document.getElementById('hero');
    if (this.heroEl) {
      const r = this.heroEl.getBoundingClientRect();
      this.heroTopDoc = r.top + window.scrollY;
      this.heroH = r.height || this.vp.h;
      this.heroW = r.width || this.vp.w;
    }
    this.cardImgs.clear();
    document.querySelectorAll<HTMLElement>('[data-card-slot]').forEach((slot) => {
      const img = slot.querySelector<HTMLImageElement>('img[data-box]');
      if (img) this.cardImgs.set(slot.dataset.cardSlot!, img);
    });
    this.force = 2;
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    const mobile = w < MOBILE_BP;
    this.vp = { w, h, mobile };
    // começa conservador (1,5) e só sobe se o aparelho sustentar 60 fps; telas 1x ficam em 1
    this.dprCap = Math.min(window.devicePixelRatio || 1, mobile ? 1.75 : 2);
    this.dpr = Math.max(Math.min(1, this.dprCap), Math.min(this.dpr, this.dprCap, mobile ? 1.5 : 1.5));
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.position.set(0, 0, CAM_Z);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
    this.upp = (2 * CAM_Z * Math.tan(rad(FOV / 2))) / h;
    this.measure();
  }

  /** escala da composição da hero (px de design → px de tela) */
  heroK() { return heroFrame(this.heroW, this.heroH).k; }

  /* ------------------------------------------------------------ hero state */

  rigMotion(i: number) { return this.rigs[i].cm; }

  setCurrent(i: number) {
    this.current = i;
    this.swap = null;
    this.rigs.forEach((r) => Object.assign(r.cm, restMotion()));
    this.setRim(i, true);
    this.force = 2;
  }

  /** início da troca: a próxima garrafa fica pronta fora de cena, girada pelo lado de entrada */
  beginSwap(from: number, to: number, dir: number) {
    this.swap = { from, to };
    Object.assign(this.rigs[from].cm, restMotion());
    Object.assign(this.rigs[to].cm, { yaw: dir * rad(CHOREO.enterTurn), shift: dir * CHOREO.enterShift, lift: -18, scale: CHOREO.settleScale, lean: dir * rad(3), fade: 0, sweep: -2, sweepAmt: 0 });
    this.setRim(to, false);
    this.force = 2;
  }

  endSwap(to: number) {
    const s = this.swap;
    if (s) Object.assign(this.rigs[s.from].cm, restMotion());
    Object.assign(this.rigs[to].cm, { shift: 0, lift: 0, fade: 1, yaw: 0, lean: 0, scale: 1 });
    this.current = to;
    this.swap = null;
    this.force = 2;
  }

  private rimTween: gsap.core.Tween | null = null;
  private setRim(i: number, instant: boolean) {
    const target = new THREE.Color(FLAVORS[i].colors.rim);
    this.rimTween?.kill();
    if (instant) { this.rimColor.copy(target); return; }
    const c = { r: this.rimColor.r, g: this.rimColor.g, b: this.rimColor.b };
    this.rimTween = gsap.to(c, { r: target.r, g: target.g, b: target.b, duration: 0.7, ease: 'power2.out', delay: 0.25, onUpdate: () => { this.rimColor.setRGB(c.r, c.g, c.b); this.force = 1; } });
  }

  setPointer(nx: number, ny: number) { this.pointer.x = nx; this.pointer.y = ny; }

  /** Clique na hero acertou a garrafa? */
  pick(clientX: number, clientY: number) {
    const rig = this.rigs[this.current];
    if (!rig.bottle || !rig.root.visible) return false;
    this.ndc.set((clientX / this.vp.w) * 2 - 1, -(clientY / this.vp.h) * 2 + 1);
    this.raycaster.setFromCamera(this.ndc, this.camera);
    return this.raycaster.intersectObject(rig.root, true).length > 0;
  }

  /* ----------------------------------------------------------------- loop */

  start() {
    if (this.running || this.disposed) return;
    this.running = true;
    this.force = 2;
    gsap.ticker.add(this.tick);
  }
  stop() {
    this.running = false;
    gsap.ticker.remove(this.tick);
  }

  private onLost = (e: Event) => { e.preventDefault(); this.lost = true; this.opts.onLost?.(); };
  private onRestored = () => { this.lost = false; this.force = 3; };

  /** destino da aterrissagem: a garrafa do card, medida pela caixa real (data-box) */
  private cardTarget(rig: Rig, out: Pose): HTMLImageElement | null {
    const id = rig.flavor.id;
    let img = this.cardImgs.get(id) ?? null;
    if (!img || !img.isConnected) {
      this.measure();
      img = this.cardImgs.get(id) ?? null;
      if (!img) return null;
    }
    const r = img.getBoundingClientRect();
    if (!r.width) return null;
    const [bx, by, bw, bh] = (img.dataset.box ?? '0.27,0.075,0.46,0.88').split(',').map(Number);
    const meta = rig.flavor.bottle.meta;
    const unit = meta.heightPx / (meta.heightPx + 12); // recorte 2D tem 6 px de respiro em cima e embaixo
    out.x = r.left + (bx + bw / 2) * r.width - this.vp.w / 2;
    out.y = r.top + (by + bh / 2) * r.height - this.vp.h / 2;
    out.h = bh * r.height * unit;
    out.rx = 0; out.ry = 0; out.rz = 0; out.opacity = 1;
    return img;
  }

  private tick = (time: number, deltaMs: number) => {
    if (this.lost || this.disposed) return;
    this.frame(time, deltaMs);
  };

  private frame(t: number, deltaMs: number) {
    const vp = this.vp;
    const reduced = this.opts.reduced;
    const sy = window.scrollY;
    const heroTop = this.heroTopDoc - sy;
    const e = clamp(-heroTop / this.heroH);
    this.heroExit = e;

    const p = journey.story;
    const storyStart = journey.storyReady ? Math.max(1, journey.storyStart) : this.heroH * 1.4;
    const m = reduced ? 0 : easeInOut(clamp(sy / storyStart));

    const active = this.rigs[this.current];
    let c = 0;
    let fadeOut = 0;
    let cardImg: HTMLElement | null = null;
    const nearCatalog = journey.storyReady && sy > journey.storyEnd - vp.h * 0.2;
    if (!reduced && nearCatalog) {
      cardImg = this.cardTarget(active, this.tmpC);
      if (cardImg) {
        const land = this.tmpC.y + sy;
        const start = journey.storyEnd;
        c = land > start ? clamp((sy - start) / (land - start)) : sy >= start ? 1 : 0;
      } else {
        // o card do sabor ativo não está na página (filtro): saída elegante em vez de saltar
        fadeOut = smooth(0, vp.h * 0.45, sy - journey.storyEnd);
      }
    }
    if (this.lastCardImg && this.lastCardImg !== cardImg) { this.lastCardImg.style.opacity = ''; this.lastCardImg = null; }
    if (cardImg) {
      const op = smooth(0.9, 0.995, c);
      const val = op >= 0.999 ? '' : op.toFixed(3);
      if (cardImg.style.opacity !== val) cardImg.style.opacity = val;
      this.lastCardImg = cardImg;
    }

    const canvas = this.renderer.domElement;
    const reducedGone = reduced && e >= 0.98;
    const gone = reducedGone || c >= 0.999 || fadeOut >= 0.999;
    if (gone) {
      if (canvas.style.visibility !== 'hidden') canvas.style.visibility = 'hidden';
      return;
    }
    if (canvas.style.visibility === 'hidden') { canvas.style.visibility = ''; this.force = 2; }

    const dt = Math.min(0.05, deltaMs / 1000);
    const pk = 1 - Math.pow(0.003, dt);
    this.pointer.sx += (this.pointer.x - this.pointer.sx) * pk;
    this.pointer.sy += (this.pointer.y - this.pointer.sy) * pk;

    const heroVisible = e < 1;
    const idle = !reduced && heroVisible && m < 0.02;
    const sig = `${sy}|${p.toFixed(4)}|${this.pointer.sx.toFixed(3)}|${this.pointer.sy.toFixed(3)}|${this.current}|${vp.w}x${vp.h}|${this.rimColor.getHexString()}`;
    if (!idle && !this.swap && this.force <= 0 && sig === this.lastSig) return;
    this.lastSig = sig;
    if (this.force > 0) this.force--;

    const F = heroFrame(this.heroW, this.heroH);
    const k = F.k;
    const cy = this.heroH / 2 - vp.h / 2 + F.y;
    const sp = storyPose(p, vp.w, vp.h, this.sp);
    const story = this.tmpB;
    story.x = sp.x; story.y = sp.y; story.h = sp.h; story.rx = sp.rx; story.ry = sp.ry; story.rz = sp.rz; story.opacity = 1;
    // passagem atrás da faixa: arco discreto e meia-volta frontal limitada
    const arc = Math.sin(Math.PI * m);

    for (const rig of this.rigs) {
      const isActive = rig.index === this.current;
      const inSwap = !!this.swap && (rig.index === this.swap.from || rig.index === this.swap.to);
      const show = rig.loaded && ((isActive && !this.swap) || (inSwap && e < 1));
      if (!show) {
        if (rig.root.visible) { rig.root.visible = false; rig.shadow.visible = false; }
        continue;
      }
      const cm = rig.cm;
      const hero = this.tmpA;
      hero.x = F.x + cm.shift * k;
      hero.y = cy + cm.lift * k;
      hero.h = F.h * cm.scale;
      hero.rx = 0.04;
      hero.ry = cm.yaw;
      hero.rz = cm.lean;
      hero.opacity = cm.fade;
      if (!reduced) {
        const kk = 1 - m;
        hero.ry += (rad(CHOREO.idleSway) * Math.sin(t * 0.85) + rad(CHOREO.pointerYaw) * this.pointer.sx) * kk;
        hero.rx += rad(CHOREO.pointerPitch) * -this.pointer.sy * kk;
        hero.y += Math.sin(t * 1.05) * hero.h * 0.006 * kk;
      }

      let out: Pose;
      if (isActive && !this.swap) {
        if (c > 0) {
          mixPose(story, this.tmpC, easeInOut(c), rig.pose);
        } else if (m > 0) {
          if (p > 0) Object.assign(rig.pose, story);
          else {
            mixPose(hero, story, m, rig.pose);
            rig.pose.ry += arc * 0.3;
            rig.pose.h *= 1 - arc * 0.1;
          }
        } else Object.assign(rig.pose, hero);
        if (reduced) rig.pose.opacity = 1 - smooth(0, 0.6, e);
        rig.pose.opacity *= 1 - fadeOut;
        out = rig.pose;
      } else {
        out = Object.assign(rig.pose, hero);
      }
      // limite frontal: nunca mostrar a área sem fotografia
      out.ry = clamp(out.ry, -rad(32), rad(32));
      this.applyPose(rig, out);
    }

    this.rimLight.color.copy(this.rimColor);
    const t0 = performance.now();
    this.renderer.render(this.scene, this.camera);
    this.adapt(deltaMs > 0 && deltaMs < 200 ? deltaMs : performance.now() - t0);
  }

  private applyPose(rig: Rig, p: Pose) {
    const u = this.upp;
    const visible = p.opacity > 0.01 && p.h > 2;
    rig.root.visible = visible;
    rig.shadow.visible = visible;
    if (!visible || !rig.bottle) return;
    const s = p.h * u;
    rig.root.position.set(p.x * u, -p.y * u, 0);
    rig.root.scale.setScalar(s);
    rig.pivot.rotation.set(p.rx, p.ry, p.rz, 'YXZ');
    rig.bottle.setOpacity(p.opacity);
    rig.bottle.setRim(this.rimColor);
    rig.bottle.setSweep(rig.cm.sweep, rig.cm.sweepAmt);
    const w = s * rig.bottle.aspect;
    rig.shadow.position.set(p.x * u + w * 0.1, -p.y * u - s * 0.5, -s * 0.4);
    rig.shadow.scale.set(w * 2.1, s * 0.1, 1);
    rig.shadowMat.opacity = 0.4 * p.opacity;
  }

  private adapt(ms: number) {
    this.frameAvg = this.frameAvg * 0.92 + ms * 0.08;
    // intervalo entre quadros: acima de ~21 ms (abaixo de 48 fps) por meio segundo reduz a resolução;
    // 60 fps estáveis por ~4 s devolvem um degrau (até o teto do aparelho)
    if (this.frameAvg > 21) { this.slow++; this.fast = 0; } else if (this.frameAvg < 17.6) { this.fast++; this.slow = 0; } else { this.slow = 0; this.fast = 0; }
    const floor = this.vp.mobile ? 0.85 : 1;
    if (this.slow > 30 && this.dpr > floor) {
      this.dpr = Math.max(floor, this.dpr - 0.25);
      this.renderer.setPixelRatio(this.dpr);
      this.renderer.setSize(this.vp.w, this.vp.h, false);
      this.slow = 0;
    } else if (this.fast > 240 && this.dpr < this.dprCap) {
      this.dpr = Math.min(this.dprCap, this.dpr + 0.25);
      this.renderer.setPixelRatio(this.dpr);
      this.renderer.setSize(this.vp.w, this.vp.h, false);
      this.fast = 0;
    }
  }

  dispose() {
    this.disposed = true;
    this.stop();
    this.rimTween?.kill();
    if (this.lastCardImg) this.lastCardImg.style.opacity = '';
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('webglcontextlost', this.onLost);
    canvas.removeEventListener('webglcontextrestored', this.onRestored);
    for (const r of this.rigs) {
      r.bottle?.dispose();
      r.shadow.geometry.dispose();
      r.shadowMat.dispose();
    }
    texCache.forEach((p) => p.then((t) => t?.dispose()));
    texCache.clear();
    this.scene.environment?.dispose();
    this.renderer.dispose();
  }
}
