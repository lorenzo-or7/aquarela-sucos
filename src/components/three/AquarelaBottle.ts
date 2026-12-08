/**
 * AquarelaBottle — garrafa de vidro Aquarela modelada por revolução. Porte de
 * mitto-brasil/src/components/three/MittoBottle.ts (método do can.js do Monster, refeito para vidro),
 * com a geometria recalculada do perfil real medido pelo pipeline (scripts/prepare-assets.mjs):
 * corpo baixo e largo, ombro inclinado, gargalo curto, tampa metálica dourada, rótulo creme abaixo
 * do centro. Unidade: altura da garrafa = 1; origem no centro; frente do rótulo em +Z.
 *
 * Camadas separadas: líquido (abaixo e acima do rótulo), rótulo opaco desenrolado, gargalo de vidro
 * com face interna, menisco, tampa dourada com topo modelado e casca de vidro (fresnel, softboxes de
 * estúdio em tom quente e reflexo de varredura). O verso não existe nas fotos: a textura recebe a
 * cor de cada linha fora de ±70° e o palco limita os giros a rotações frontais parciais.
 */
import * as THREE from 'three';
import type { BottleMeta } from '../../data/flavors';

const TAU = Math.PI * 2;
const SEG = 112;
const GOLD = new THREE.Color('#C9A55A');

export interface BottleTextures {
  body: THREE.Texture;
  cap: THREE.Texture | null;
}

const GLASS_VERT = /* glsl */ `
  #include <common>
  #include <clipping_planes_pars_vertex>
  varying vec3 vN;
  varying vec3 vV;
  varying float vH;
  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vN = normalize(normalMatrix * normal);
    vV = normalize(-mvPosition.xyz);
    vH = position.y + 0.5;
    gl_Position = projectionMatrix * mvPosition;
    #include <clipping_planes_vertex>
  }
`;

const GLASS_FRAG = /* glsl */ `
  #include <common>
  #include <clipping_planes_pars_fragment>
  uniform vec3 uEdge;
  uniform vec3 uRim;
  uniform float uSweep;
  uniform float uSweepAmt;
  uniform float uOpacity;
  uniform vec2 uLabel;
  uniform float uHi;
  varying vec3 vN;
  varying vec3 vV;
  varying float vH;
  void main() {
    #include <clipping_planes_fragment>
    vec3 n = normalize(vN);
    float ndv = clamp(abs(dot(n, normalize(vV))), 0.0, 1.0);
    float fres = pow(1.0 - ndv, 2.4);
    // softboxes verticais fixas no estúdio (espaço de visão): reflexos que não giram com a garrafa
    // faixas largas e suaves (softbox difusa), sem bordas duras: o vidro das fotos comerciais
    float key = smoothstep(0.26, 0.0, abs(n.x + 0.5)) * smoothstep(0.0, 0.45, 1.0 - abs(n.y));
    key *= key;
    float fill = smoothstep(0.16, 0.0, abs(n.x - 0.68)) * 0.35;
    float top = smoothstep(0.6, 0.98, n.y) * 0.3;
    float sweep = smoothstep(0.16, 0.0, abs(n.x - uSweep)) * uSweepAmt;
    float onLabel = step(uLabel.x, vH) * step(vH, uLabel.y);
    // fora do rótulo o reflexo é modulado pela luminância do líquido (uva e tomate não ficam leitosos)
    float hl = ((key * 0.34 + fill * 0.5 + top * 0.6) * mix(uHi, 0.22, onLabel) + sweep * 0.55 * mix(1.0, 0.5, onLabel));
    // borda: vidro grosso escurece e tinge a silhueta; rim colorido pela luz do sabor
    float edge = smoothstep(0.55, 1.0, fres);
    vec3 col = mix(uEdge, uRim, smoothstep(0.72, 1.0, fres) * 0.6);
    // reflexo em tom de papel quente, nunca branco puro nem estourado
    col = mix(col, vec3(0.97, 0.94, 0.88), clamp(hl * 1.15, 0.0, 1.0));
    float a = max(edge * 0.36, clamp(hl * 0.7, 0.0, 0.4));
    gl_FragColor = vec4(col, a * uOpacity);
    #include <colorspace_fragment>
  }
`;

export class AquarelaBottle {
  readonly group = new THREE.Group();
  readonly aspect: number;
  private meta: BottleMeta;
  private geos: THREE.BufferGeometry[] = [];
  private mats: THREE.Material[] = [];
  readonly glass: THREE.ShaderMaterial;
  private liquidColor: THREE.Color;

  constructor(meta: BottleMeta, tex: BottleTextures, rim: string, anisotropy: number, segments = SEG) {
    this.meta = meta;
    this.aspect = meta.aspect;
    this.group.name = 'AquarelaBottle';
    this.liquidColor = new THREE.Color(meta.liquid);
    const lc = this.liquidColor;
    const lum = 0.2126 * lc.r + 0.7152 * lc.g + 0.0722 * lc.b;

    tex.body.colorSpace = THREE.SRGBColorSpace;
    tex.body.anisotropy = Math.min(8, anisotropy);
    tex.body.wrapS = THREE.RepeatWrapping;
    if (tex.cap) {
      tex.cap.colorSpace = THREE.SRGBColorSpace;
      tex.cap.anisotropy = Math.min(4, anisotropy);
      tex.cap.wrapS = THREE.RepeatWrapping;
    }

    const { cap, labelTop, labelBottom } = meta;
    // gargalo curto da Aquarela: o líquido chega ao ombro; reserva um anel mínimo de vidro vazio
    const fill = Math.min(meta.fill, cap - 0.022);

    // MeshStandard em todas as camadas: sem clearcoat/sheen (duas passadas extras de BRDF por pixel)
    const liquidMat = new THREE.MeshStandardMaterial({
      map: tex.body, color: 0xdcd5cb, roughness: 0.34, metalness: 0,
      envMapIntensity: 0.26, transparent: true, alphaTest: 0.02,
    });
    // rótulo de papel creme: fosco, sem verniz plástico
    const labelMat = new THREE.MeshStandardMaterial({
      map: tex.body, roughness: 0.78, metalness: 0, envMapIntensity: 0.16,
    });
    const neckMat = new THREE.MeshStandardMaterial({
      map: tex.body, roughness: 0.18, metalness: 0, transparent: true, depthWrite: false, envMapIntensity: 0.4,
    });
    const neckBackMat = neckMat.clone();
    neckBackMat.side = THREE.BackSide;
    neckBackMat.opacity = 0.5;
    // tampa: metal dourado com reflexo quente (a foto já traz o ouro; o material só acrescenta brilho)
    // ouro escovado: metal com rugosidade média, reflexo quente e largo (a foto já traz o desenho da tampa)
    const capMat = new THREE.MeshStandardMaterial({
      map: tex.cap, color: tex.cap ? new THREE.Color('#FFF1D6') : GOLD, roughness: 0.36, metalness: 0.6, envMapIntensity: 0.95,
    });
    const capTopMat = new THREE.MeshStandardMaterial({
      color: GOLD.clone().multiplyScalar(0.94), roughness: 0.32, metalness: 0.78, envMapIntensity: 1,
    });
    const meniscusMat = new THREE.MeshStandardMaterial({
      color: this.liquidColor.clone().lerp(new THREE.Color('#F6F1E8'), 0.16), roughness: 0.12, transparent: true, opacity: 0.92,
    });
    this.glass = new THREE.ShaderMaterial({
      vertexShader: GLASS_VERT,
      fragmentShader: GLASS_FRAG,
      transparent: true,
      depthWrite: false,
      clipping: true,
      uniforms: {
        uEdge: { value: this.liquidColor.clone().multiplyScalar(0.34) },
        uRim: { value: new THREE.Color(rim) },
        uSweep: { value: -2 },
        uSweepAmt: { value: 0 },
        uOpacity: { value: 1 },
        uLabel: { value: new THREE.Vector2(labelBottom, labelTop) },
        uHi: { value: 0.45 + 0.55 * Math.min(1, lum * 1.6) },
      },
    });
    this.mats.push(liquidMat, labelMat, neckMat, neckBackMat, capMat, capTopMat, meniscusMat, this.glass);

    // corpo: v da textura = f / cap (a textura vai da base até a tampa)
    const bodyV = (f: number) => f / cap;
    const lower = this.lathe(0.004, labelBottom, liquidMat, bodyV, 1, segments);
    const label = this.lathe(labelBottom, labelTop, labelMat, bodyV, 1.004, segments);
    const upper = this.lathe(labelTop, fill, liquidMat, bodyV, 1, segments);
    const neck = this.lathe(fill, cap, neckMat, bodyV, 1, segments);
    const neckBack = this.lathe(fill, cap, neckBackMat, bodyV, 0.985, segments);
    neck.renderOrder = 3;
    neckBack.renderOrder = 2;
    lower.name = 'liquid-lower'; upper.name = 'liquid-upper'; label.name = 'label';

    // fundo: disco levemente côncavo
    const bottomPts = [new THREE.Vector2(0, -0.5 + 0.014), new THREE.Vector2(this.r(0.004) * 0.8, -0.5 + 0.004), new THREE.Vector2(this.r(0.004), -0.5 + 0.004)];
    this.addLathe(bottomPts, liquidMat, null, segments);

    // menisco: disco do nível do líquido, visível pelo vidro do gargalo
    const mGeo = new THREE.CircleGeometry(this.r(fill) * 0.95, 48);
    mGeo.rotateX(-Math.PI / 2);
    const men = new THREE.Mesh(mGeo, meniscusMat);
    men.position.y = fill - 0.5;
    men.renderOrder = 1;
    this.group.add(men);
    this.geos.push(mGeo);

    // tampa: textura desenrolada da própria foto + topo levemente abaulado
    const capV = (f: number) => (f - cap) / (1 - cap);
    this.lathe(cap, 0.996, capMat, capV, 1.004, segments);
    const topR = this.r(0.996) * 1.004;
    const topPts = [new THREE.Vector2(topR, 0.496), new THREE.Vector2(topR * 0.95, 0.5), new THREE.Vector2(topR * 0.5, 0.5015), new THREE.Vector2(0, 0.502)];
    this.addLathe(topPts, capTopMat, null, segments);

    // casca de vidro (externa) sobre o corpo e o gargalo
    const shell = this.lathe(0.006, cap, this.glass, null, 1.012, segments);
    shell.renderOrder = 5;
  }

  /** raio relativo (unidade = altura) na fração f da altura */
  r(f: number) {
    const p = this.meta.profile, n = p.length - 1;
    const x = Math.min(n, Math.max(0, f * n)), i = Math.floor(x), t = x - i;
    return i >= n ? p[n] : p[i] * (1 - t) + p[i + 1] * t;
  }

  private lathe(f0: number, f1: number, mat: THREE.Material, v: ((f: number) => number) | null, scale: number, seg: number) {
    const pts: THREE.Vector2[] = [];
    const steps = Math.max(4, Math.ceil((f1 - f0) / 0.006));
    for (let k = 0; k <= steps; k++) {
      const f = f0 + ((f1 - f0) * k) / steps;
      pts.push(new THREE.Vector2(this.r(f) * scale, f - 0.5));
    }
    return this.addLathe(pts, mat, v, seg);
  }

  private addLathe(pts: THREE.Vector2[], mat: THREE.Material, v: ((f: number) => number) | null, seg: number) {
    const g = new THREE.LatheGeometry(pts, seg, -Math.PI, TAU);
    if (v) {
      const uv = g.attributes.uv, pos = g.attributes.position;
      for (let i = 0; i < uv.count; i++) uv.setY(i, v(pos.getY(i) + 0.5));
      uv.needsUpdate = true;
    }
    const m = new THREE.Mesh(g, mat);
    this.group.add(m);
    this.geos.push(g);
    return m;
  }

  setRim(color: THREE.Color) {
    (this.glass.uniforms.uRim.value as THREE.Color).copy(color);
  }

  setSweep(x: number, amt: number) {
    this.glass.uniforms.uSweep.value = x;
    this.glass.uniforms.uSweepAmt.value = amt;
  }

  setOpacity(o: number) {
    for (const m of this.mats) {
      if (m === this.glass) { this.glass.uniforms.uOpacity.value = o; continue; }
      const mm = m as THREE.MeshStandardMaterial;
      const base = (mm.userData.baseOpacity ??= mm.opacity);
      const wasT = (mm.userData.baseTransparent ??= mm.transparent);
      mm.opacity = base * o;
      const tr = wasT || o < 0.999;
      if (mm.transparent !== tr) { mm.transparent = tr; mm.needsUpdate = true; }
    }
  }

  dispose() {
    this.geos.forEach((g) => g.dispose());
    this.mats.forEach((m) => m.dispose());
  }
}

/** Sombra de contato: textura radial gerada uma vez, em azul Aquarela (nunca preto puro). */
let shadowTex: THREE.Texture | null = null;
export function getShadowTexture() {
  if (shadowTex) return shadowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(30,33,79,.62)');
  grd.addColorStop(0.45, 'rgba(30,33,79,.26)');
  grd.addColorStop(1, 'rgba(30,33,79,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  shadowTex = new THREE.CanvasTexture(c);
  return shadowTex;
}
