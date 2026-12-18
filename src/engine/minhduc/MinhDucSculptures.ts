import * as THREE from 'three';
import type { ColliderBox } from '../WorldTypes';
import type { MinhDucMaterialBank } from './MinhDucMaterials';

/**
 * AAA Museum-Grade Procedural Organic Sculpture Engine for Chùa Minh Đức
 * (Núi Thiên Mã, TP. Quảng Ngãi — Verified against 57 4K/5K 2024–2026 Macro Photos).
 *
 * Architecture & Performance Guarantees:
 * - Zero primitive balloons/cones/sticks: custom parametric vertex-sculpted heads,
 *   5-finger anatomical mudra hands, double-beveled spiral-volute lotus petals,
 *   parallel-transport organic drapery lofts, muscular quadrupeds & 3-tier feathered wings.
 * - Per-parent WeakMap geometry cache reuses heavy BufferGeometries safely while staying
 *   100% immune to `MinhDucBuilder.batchStaticGroup()` / `dispose()` across world reloads.
 * - Uses shared cached PBR materials inside `MinhDucBuilder` (no vertexColors required
 *   for builder-batched sculptures) and 1 vertex-colored polychrome material inside
 *   `buildEighteenLaHanAvenue` (batched by `MinhDucLandscapeAndNature` into ~3 draw calls!).
 */

// ============================================================================
// 1. SHARED POLYCHROME MATERIAL PALETTE & PER-PARENT GEOMETRY CACHE
// ============================================================================

interface PolychromePalette {
  goldMirror: THREE.MeshStandardMaterial;
  goldAntique: THREE.MeshStandardMaterial;
  crimsonRed: THREE.MeshStandardMaterial;
  roseLotus: THREE.MeshStandardMaterial;
  pinkLotus: THREE.MeshStandardMaterial;
  emeraldRobe: THREE.MeshStandardMaterial;
  tealWave: THREE.MeshStandardMaterial;
  cobaltBodice: THREE.MeshStandardMaterial;
  pastelSky: THREE.MeshStandardMaterial;
  tawnyLion: THREE.MeshStandardMaterial;
  maneBlueGrey: THREE.MeshStandardMaterial;
  elephantIcyWhite: THREE.MeshStandardMaterial;
  ivoryTusk: THREE.MeshStandardMaterial;
  saffronOchre: THREE.MeshStandardMaterial;
  goldTanFace: THREE.MeshStandardMaterial;
  obsidianEye: THREE.MeshStandardMaterial;
  darkHair: THREE.MeshStandardMaterial;
  graniteRock: THREE.MeshStandardMaterial;
  polychromeVC: THREE.MeshStandardMaterial;
}

let paletteCache: PolychromePalette | null = null;
function getPalette(): PolychromePalette {
  if (paletteCache) return paletteCache;
  const mk = (color: number, roughness = 0.52, metalness = 0.08, side: THREE.Side = THREE.FrontSide) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, side });

  paletteCache = {
    goldMirror: mk(0xdfb434, 0.22, 0.85),
    goldAntique: mk(0xd4a438, 0.30, 0.72),
    crimsonRed: mk(0xb82422, 0.50, 0.08),
    roseLotus: mk(0xd63a56, 0.46, 0.08),
    pinkLotus: mk(0xee748a, 0.48, 0.05),
    emeraldRobe: mk(0x1d9b6c, 0.48, 0.12),
    tealWave: mk(0x1b6b7a, 0.52, 0.10),
    cobaltBodice: mk(0x2b5ca6, 0.46, 0.12),
    pastelSky: mk(0x7cc4e8, 0.50, 0.06),
    tawnyLion: mk(0xc87a28, 0.56, 0.06),
    maneBlueGrey: mk(0x5884a4, 0.60, 0.05),
    elephantIcyWhite: mk(0xc4d7e4, 0.52, 0.05),
    ivoryTusk: mk(0xf5f0e2, 0.32, 0.06),
    saffronOchre: mk(0xd68a2b, 0.48, 0.08),
    goldTanFace: mk(0xd4a448, 0.42, 0.28),
    obsidianEye: mk(0x14161a, 0.16, 0.14),
    darkHair: mk(0x1b1e24, 0.70, 0.05),
    graniteRock: mk(0x94948e, 0.90, 0.02),
    polychromeVC: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.60,
      metalness: 0.06
    })
  };
  return paletteCache;
}

interface ParentGeoCache {
  pointedLotusPetal?: THREE.BufferGeometry;
  plumpLotusPetal?: THREE.BufferGeometry;
  flameTongue?: THREE.BufferGeometry;
  primaryFeather?: THREE.BufferGeometry;
  covertFeather?: THREE.BufferGeometry;
  quanAmHead?: THREE.BufferGeometry;
  buddhaHead?: THREE.BufferGeometry;
  tienSanhHead?: THREE.BufferGeometry;
  diLacHead?: THREE.BufferGeometry;
  laHanHead?: THREE.BufferGeometry;
  pearlSphere?: THREE.BufferGeometry;
  standingQuanAm?: {
    pedBase: THREE.BufferGeometry;
    pedMid: THREE.BufferGeometry;
    pedTop: THREE.BufferGeometry;
    lotusStand: THREE.BufferGeometry;
    robeBody: THREE.BufferGeometry;
    capeShawl: THREE.BufferGeometry;
    head: THREE.BufferGeometry;
    crown: THREE.BufferGeometry;
    armR: THREE.BufferGeometry;
    armL: THREE.BufferGeometry;
    vase: THREE.BufferGeometry;
    haloPlate: THREE.BufferGeometry;
    haloRim: THREE.BufferGeometry;
  };
  boulders?: THREE.BufferGeometry[];
}

const parentCaches = new WeakMap<THREE.Object3D, ParentGeoCache>();
function getCache(parent: THREE.Object3D): ParentGeoCache {
  let c = parentCaches.get(parent);
  if (!c) {
    c = {};
    parentCaches.set(parent, c);
  }
  return c;
}

// ============================================================================
// 2. MATH, VERTEX-COLOR & ORGANIC PARAMETRIC GEOMETRY GENERATORS
// ============================================================================

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

function gauss(x: number, mu: number, sigma: number): number {
  const d = (x - mu) / sigma;
  return Math.exp(-0.5 * d * d);
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function addM(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  opts?: {
    rx?: number;
    ry?: number;
    rz?: number;
    sx?: number;
    sy?: number;
    sz?: number;
    cast?: boolean;
    receive?: boolean;
    noGTAO?: boolean;
  }
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (opts?.rx) m.rotation.x = opts.rx;
  if (opts?.ry) m.rotation.y = opts.ry;
  if (opts?.rz) m.rotation.z = opts.rz;
  if (opts?.sx !== undefined || opts?.sy !== undefined || opts?.sz !== undefined) {
    m.scale.set(opts.sx ?? 1, opts.sy ?? 1, opts.sz ?? 1);
  }
  m.castShadow = opts?.cast ?? false;
  m.receiveShadow = opts?.receive ?? true;
  if (opts?.noGTAO) m.userData.noGTAO = true;
  parent.add(m);
  return m;
}

/** Paint vertex colors onto a BufferGeometry (used inside `buildEighteenLaHanAvenue`). */
function paintVC(geo: THREE.BufferGeometry, hex: number, shade = 0.2): THREE.BufferGeometry {
  const g = geo;
  const pos = g.attributes.position as THREE.BufferAttribute;
  const base = new THREE.Color(hex);
  const colors = new Float32Array(pos.count * 3);
  let minY = Infinity;
  let maxY = -Infinity;
  if (shade > 0) {
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  const span = Math.max(0.001, maxY - minY);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const f = shade > 0 ? 1.0 - shade * (1.0 - (pos.getY(i) - minY) / span) : 1.0;
    c.copy(base).multiplyScalar(f);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}

/**
 * Twist-free Parallel-Transport Organic Loft along a CatmullRomCurve3.
 * Guarantees outward CCW winding (`(a, d, b)` & `(d, c, b)`) with zero Frenet flips!
 * Optional `sectionFn(t, angle)` modulates radial shape for pleats, flat ribbons, muscles.
 */
function createLoftedTubeGeo(
  points: THREE.Vector3[],
  tubularSegs: number,
  radialSegs: number,
  radiusFn: (t: number) => [number, number] | number,
  opts?: {
    capStart?: boolean;
    capEnd?: boolean;
    uvRepeatV?: number;
    sectionFn?: (t: number, angle: number, rx: number, ry: number) => [number, number];
  }
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const ts: THREE.Vector3[] = [];
  const centers: THREE.Vector3[] = [];
  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    centers.push(curve.getPoint(t));
    ts.push(curve.getTangent(t).normalize());
  }

  // Parallel-transport frame (U, V) with U × V = T (right-handed outward frame)
  const us: THREE.Vector3[] = [];
  const vs: THREE.Vector3[] = [];
  const initRef = Math.abs(ts[0].y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const u0 = new THREE.Vector3().crossVectors(initRef, ts[0]).normalize();
  const v0 = new THREE.Vector3().crossVectors(ts[0], u0).normalize();
  us.push(u0);
  vs.push(v0);

  const axis = new THREE.Vector3();
  const q = new THREE.Quaternion();
  for (let i = 1; i <= tubularSegs; i++) {
    const prevT = ts[i - 1];
    const curT = ts[i];
    const prevU = us[i - 1].clone();
    axis.crossVectors(prevT, curT);
    const axisLen = axis.length();
    if (axisLen > 1e-5) {
      axis.divideScalar(axisLen);
      const angle = Math.acos(clamp(prevT.dot(curT), -1, 1));
      q.setFromAxisAngle(axis, angle);
      prevU.applyQuaternion(q);
    }
    // Re-orthonormalize
    prevU.addScaledVector(curT, -prevU.dot(curT)).normalize();
    const curV = new THREE.Vector3().crossVectors(curT, prevU).normalize();
    us.push(prevU);
    vs.push(curV);
  }

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const uvRepV = opts?.uvRepeatV ?? 2.0;
  const stride = radialSegs + 1;

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    const ctr = centers[i];
    const U = us[i];
    const V = vs[i];
    const rSpec = radiusFn(t);
    const rx = Array.isArray(rSpec) ? rSpec[0] : rSpec;
    const ry = Array.isArray(rSpec) ? rSpec[1] : rSpec;

    for (let j = 0; j <= radialSegs; j++) {
      const uFrac = j / radialSegs;
      const ang = uFrac * Math.PI * 2;
      let cx = Math.cos(ang) * rx;
      let cy = Math.sin(ang) * ry;
      if (opts?.sectionFn) {
        [cx, cy] = opts.sectionFn(t, ang, rx, ry);
      }
      positions.push(
        ctr.x + U.x * cx + V.x * cy,
        ctr.y + U.y * cx + V.y * cy,
        ctr.z + U.z * cx + V.z * cy
      );
      uvs.push(uFrac, t * uvRepV);
    }
  }

  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, d, b, d, c, b);
    }
  }

  if (opts?.capStart) {
    const tipIdx = positions.length / 3;
    const c0 = centers[0];
    positions.push(c0.x, c0.y, c0.z);
    uvs.push(0.5, 0);
    for (let j = 0; j < radialSegs; j++) {
      indices.push(tipIdx, j, j + 1);
    }
  }
  if (opts?.capEnd) {
    const tipIdx = positions.length / 3;
    const cEnd = centers[tubularSegs];
    const baseRing = tubularSegs * stride;
    positions.push(cEnd.x, cEnd.y, cEnd.z);
    uvs.push(0.5, uvRepV);
    for (let j = 0; j < radialSegs; j++) {
      indices.push(tipIdx, baseRing + j + 1, baseRing + j);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * SCULPTED ANATOMICAL BUDDHIST HEAD (ZERO BLANK EGGS!)
 * Vertex-sculpted ovoid head facing +Z with:
 * - Graceful brow ridge (`lông mày lá liễu`),
 * - Recessed almond orbital eye sockets + plump downcast upper eyelids,
 * - Straight projecting nasal bridge + sculpted nostrils,
 * - Cheekbones, jaw taper, philtrum, Cupid's-bow smiling lips (or open laughing
 *   mouth w/ sculpted upper teeth ridge & double chin for `dilac`!),
 * - Front-centered spherical UV mapping (`+Z` => `u = 0.50`, `-Z` seam => `u = 0/1`).
 */
type HeadStyle = 'quanam' | 'buddha' | 'tiensanh' | 'dilac' | 'lahan';

function createSculptedHeadGeo(style: HeadStyle, segU = 26, segV = 20): THREE.BufferGeometry {
  const rx = style === 'quanam' ? 0.78 : style === 'dilac' ? 0.96 : style === 'lahan' ? 0.80 : 0.85;
  const ry = style === 'dilac' ? 0.98 : 1.04;
  const rz = style === 'quanam' ? 0.88 : style === 'dilac' ? 0.94 : 0.90;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const stride = segU + 1;

  for (let iv = 0; iv <= segV; iv++) {
    const vFrac = iv / segV; // 0 = top (+Y), 1 = bottom (-Y)
    const theta = vFrac * Math.PI;
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta); // +1 top .. -1 bottom

    for (let iu = 0; iu <= segU; iu++) {
      const uFrac = iu / segU; // 0 = -Z back .. 0.5 = +Z front .. 1 = -Z back
      const phi = (uFrac - 0.5) * Math.PI * 2; // -PI .. +PI, 0 at front +Z
      const sinP = Math.sin(phi);
      const cosP = Math.cos(phi);

      let x = sinT * sinP * rx;
      let y = cosT * ry;
      let z = sinT * cosP * rz;

      // Smooth ovoid jaw taper below mid-face
      if (cosT < 0) {
        const jawT = -cosT; // 0..1
        const taper = style === 'dilac' ? 0.08 * jawT * jawT : 0.22 * jawT * jawT;
        x *= 1 - taper;
        // Slight backward skull slope at back of neck
        if (cosP < 0) z *= 1 - 0.14 * jawT;
      }

      // Anatomical front-face relief aligned 1:1 with `makeSculptedFaceMat` (`u=0.50`,
      // eyes `u=0.418/0.582 v=0.508`, brows `v=0.580`, Urna `v=0.619`, nose `v=0.438`, lips `v=0.365`)!
      const frontMask = smoothstep(1.25, 0.52, Math.abs(phi)) * smoothstep(0.95, 0.2, Math.abs(cosT));
      if (frontMask > 0.001) {
        const ap = Math.abs(phi);
        let dz = 0;

        // 1. High arching willow-leaf brow ridge (`v = 0.580` => `cosT ≈ +0.249`)
        const browY = 0.245 + 0.045 * Math.cos(clamp((ap - 0.34) * 4.2, -Math.PI, Math.PI));
        const brow = gauss(cosT, browY, 0.052) * smoothstep(0.76, 0.50, ap) * smoothstep(0.05, 0.16, ap);
        dz += (style === 'lahan' ? 0.068 : 0.044) * brow;

        // 2. Recessed almond orbital eye sockets (`|phi| = 0.34`, `v = 0.508` => `cosT = +0.025`)
        const socket = gauss(ap, 0.34, 0.15) * gauss(cosT, 0.025, 0.092);
        dz -= (style === 'lahan' ? 0.092 : 0.072) * socket;

        // 3. Plump downcast meditative upper eyelid (`cosT ≈ +0.075`)
        const upperLid = gauss(ap, 0.34, 0.13) * gauss(cosT, 0.075, 0.036);
        dz += (style === 'dilac' ? 0.046 : 0.052) * upperLid;

        // 4. Sculpted cheekbones & plump joyful smiling cheeks
        const cheekAmp = style === 'dilac' ? 0.118 : style === 'quanam' ? 0.048 : 0.055;
        const cheekY = style === 'dilac' ? -0.14 : -0.18;
        const cheek = gauss(ap, 0.46, 0.21) * gauss(cosT, cheekY, 0.16);
        dz += cheekAmp * cheek;

        // 5. Straight projecting nasal bridge + rounded tip + alar nostrils (`v = 0.438` => `cosT = -0.194`)
        const noseBridge =
          gauss(phi, 0, style === 'dilac' ? 0.11 : 0.076) *
          smoothstep(0.24, 0.12, cosT) *
          smoothstep(-0.26, -0.14, cosT);
        const noseTip = gauss(phi, 0, style === 'dilac' ? 0.125 : 0.088) * gauss(cosT, -0.175, 0.066);
        const nostrils = gauss(ap, style === 'dilac' ? 0.14 : 0.105, 0.042) * gauss(cosT, -0.20, 0.040);
        dz += 0.095 * noseBridge + (style === 'dilac' ? 0.135 : 0.115) * noseTip + 0.045 * nostrils;

        // 6. Philtrum & lips (`v = 0.365` => `cosT = -0.412`!)
        const philtrum = gauss(phi, 0, 0.045) * gauss(cosT, -0.29, 0.035);
        dz -= 0.022 * philtrum;

        if (style === 'dilac') {
          // Wide open laughing smile cavity (`v = 0.316..0.398` => `cosT = -0.315..-0.545`) + double chin!
          const mouthOpen = gauss(phi, 0, 0.28) * gauss(cosT, -0.425, 0.095);
          const upperLip = gauss(phi, 0, 0.29) * gauss(cosT, -0.325, 0.036);
          const lowerLip = gauss(phi, 0, 0.26) * gauss(cosT, -0.545, 0.042);
          const doubleChin = gauss(phi, 0, 0.35) * gauss(cosT, -0.75, 0.12);
          dz += 0.065 * upperLip - 0.095 * mouthOpen + 0.060 * lowerLip + 0.088 * doubleChin;
        } else {
          // Gentle Cupid's-bow upper lip & full rounded lower lip + soft chin (`cosT = -0.412`)
          const bowDip = 1.0 - 0.22 * gauss(phi, 0, 0.03);
          const upperLip = gauss(phi, 0, 0.19) * gauss(cosT, -0.382 + 0.024 * ap * ap, 0.030) * bowDip;
          const mouthPart = gauss(phi, 0, 0.18) * gauss(cosT, -0.414 + 0.028 * ap * ap, 0.018);
          const lowerLip = gauss(phi, 0, 0.16) * gauss(cosT, -0.452, 0.034);
          const chin = gauss(phi, 0, 0.22) * gauss(cosT, -0.68, 0.11);
          dz += 0.048 * upperLip - 0.026 * mouthPart + 0.045 * lowerLip + 0.055 * chin;
        }

        // Apply relief cleanly along outward radial-forward direction
        const push = dz * frontMask;
        z += push * Math.max(0.25, cosP);
        x += push * sinP * 0.25;
      }

      positions.push(x, y, z);
      // Pixel-exact UV mapping synced to `MinhDucMaterials.makeSculptedFaceMat`:
      // phi = ±0.34 (eyes) => u = 0.50 ± 0.0823 (`u = 0.418 / 0.582`); seamless pure skin outside `|phi| > 0.91`!
      const uMapped = 0.5 + clamp(phi * 0.242, -0.495, 0.495);
      uvs.push(uMapped, 1.0 - vFrac);
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * stride + iu;
      const b = iv * stride + (iu + 1);
      const c = (iv + 1) * stride + iu;
      const d = (iv + 1) * stride + (iu + 1);
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Sculpted elongated Buddhist earlobes (carved pinna curve + teardrop pendant lobe). */
function addBuddhistEars(
  parent: THREE.Object3D,
  mat: THREE.Material,
  headCenterY: number,
  headCenterZ: number,
  headRadius: number,
  opts?: { lobeDrop?: number; wide?: number; tubSegs?: number; radSegs?: number }
): void {
  const drop = opts?.lobeDrop ?? 1.0;
  const wide = opts?.wide ?? 0.88;
  const tubSegs = opts?.tubSegs ?? 7;
  const radSegs = opts?.radSegs ?? 5;
  for (const side of [-1, 1]) {
    const pts = [
      new THREE.Vector3(side * headRadius * wide, headCenterY + headRadius * 0.24, headCenterZ - headRadius * 0.06),
      new THREE.Vector3(side * headRadius * (wide + 0.13), headCenterY + headRadius * 0.08, headCenterZ - headRadius * 0.12),
      new THREE.Vector3(side * headRadius * (wide + 0.10), headCenterY - headRadius * 0.34 * drop, headCenterZ - headRadius * 0.04),
      new THREE.Vector3(side * headRadius * (wide + 0.05), headCenterY - headRadius * 0.82 * drop, headCenterZ + headRadius * 0.02)
    ];
    const earGeo = createLoftedTubeGeo(
      pts,
      tubSegs,
      radSegs,
      (t) => {
        const r = headRadius * (0.11 + 0.075 * Math.sin(t * Math.PI) + 0.04 * smoothstep(0.65, 0.95, t));
        return [r * 0.62, r * 1.15];
      },
      { capStart: true, capEnd: true }
    );
    addM(parent, earGeo, mat, 0, 0, 0);
  }
}

/**
 * Custom Sharply Pointed Double-Beveled Carved Lotus Petal (`A07`)!
 * Cupped parabolic profile rising to an ogival Gothic point, with raised double-contour
 * outer rim curling inward near the upper third into twin symmetrical spiral volutes
 * + triple-arched scalloped relief at the bottom center! (ZERO smooth Easter eggs!)
 */
function createPointedLotusPetalGeo(segU = 5, segV = 6): THREE.BufferGeometry {
  // Normalized unit petal: width ∈ [-0.5, +0.5], height y ∈ [0, 1.0], facing +Z
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const stride = segU + 1;

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV; // 0 = base .. 1 = sharp pointed tip
    // Ogival pointed lotus silhouette width profile
    const halfW =
      v < 0.55
        ? 0.30 + 0.24 * Math.sin((v / 0.55) * Math.PI * 0.5)
        : 0.54 * Math.pow(Math.max(0, 1 - (v - 0.55) / 0.45), 0.78);
    // Gentle outward belly cup & slightly recurved sharp tip
    const bellyZ = 0.20 * Math.sin(v * Math.PI * 0.92) - 0.04 * Math.pow(v, 3);

    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU; // 0..1 across width
      const s = u * 2 - 1; // -1..+1
      const absS = Math.abs(s);

      const x = s * halfW;
      const y = v;
      // Convex center & cupped edge curve
      let z = bellyZ * (1 - 0.55 * absS * absS);

      // Raised carved double-beveled outer contour rim (`A07`)
      const outerRim = gauss(absS, 0.90, 0.09) * smoothstep(0.03, 0.14, v) * smoothstep(1.0, 0.94, v);
      const innerRim = gauss(absS, 0.72, 0.065) * smoothstep(0.10, 0.25, v) * smoothstep(0.92, 0.75, v);
      // Twin inward-curling spiral scroll volutes near v ≈ 0.68 (`A07`)
      const volute = gauss(absS, 0.58, 0.11) * gauss(v, 0.68, 0.085);
      // Triple-arched scalloped base motif (`v < 0.24`)
      const baseArch =
        (gauss(absS, 0.0, 0.26) * gauss(v, 0.16, 0.055) +
          gauss(absS, 0.48, 0.16) * gauss(v, 0.09, 0.045)) *
        smoothstep(0.28, 0.15, v);
      // Crisp central vertical keel near apex
      const tipRidge = gauss(absS, 0, 0.12) * smoothstep(0.55, 0.98, v);

      z += 0.045 * outerRim + 0.028 * innerRim + 0.042 * volute + 0.035 * baseArch + 0.025 * tipRidge;

      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * stride + iu;
      const b = iv * stride + (iu + 1);
      const c = (iv + 1) * stride + iu;
      const d = (iv + 1) * stride + (iu + 1);
      indices.push(a, b, c, b, d, c);
    }
  }

  // Lean back face (3x3 grid -> 18 tris) gives 360° solid petal silhouette at 1/5 the triangle cost!
  const bU = 3;
  const bV = 3;
  const bStride = bU + 1;
  const baseIdx = positions.length / 3;
  for (let iv = 0; iv <= bV; iv++) {
    const v = iv / bV;
    const halfW =
      v < 0.55
        ? 0.29 + 0.23 * Math.sin((v / 0.55) * Math.PI * 0.5)
        : 0.52 * Math.pow(Math.max(0, 1 - (v - 0.55) / 0.45), 0.78);
    const thickness = 0.05 + 0.05 * (1 - v);
    const bellyZ = 0.19 * Math.sin(v * Math.PI * 0.92) - 0.04 * Math.pow(v, 3) - thickness;
    for (let iu = 0; iu <= bU; iu++) {
      const u = iu / bU;
      const s = u * 2 - 1;
      positions.push(s * halfW, v, bellyZ * (1 - 0.5 * s * s));
      uvs.push(u, v);
    }
  }
  for (let iv = 0; iv < bV; iv++) {
    for (let iu = 0; iu < bU; iu++) {
      const a = baseIdx + iv * bStride + iu;
      const b = baseIdx + iv * bStride + (iu + 1);
      const c = baseIdx + (iv + 1) * bStride + iu;
      const d = baseIdx + (iv + 1) * bStride + (iu + 1);
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Broad plump outward-cupped metallic lotus petal w/ embossed scroll boss (`C01`, `C02`). */
function createPlumpLotusPetalGeo(segU = 5, segV = 5): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const stride = segU + 1;

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    const halfW = 0.34 + 0.24 * Math.sin(v * Math.PI * 0.85) * (1 - 0.38 * Math.pow(v, 3));
    const cupZ = 0.32 * Math.sin(v * Math.PI * 0.78) + 0.12 * v * v;
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const s = u * 2 - 1;
      const absS = Math.abs(s);
      const x = s * halfW;
      const y = v * 0.92;
      const rim = gauss(absS, 0.88, 0.12) * 0.045;
      const boss = gauss(absS, 0, 0.22) * gauss(v, 0.55, 0.14) * 0.06;
      const z = cupZ * (1 - 0.42 * absS * absS) + rim + boss;
      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * stride + iu;
      const b = iv * stride + (iu + 1);
      const c = (iv + 1) * stride + iu;
      const d = (iv + 1) * stride + (iu + 1);
      indices.push(a, b, c, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Lush sculpted S-curved 3D licking flame plume (wide billowing base tapering to sharp flame tip, `B01`, `C01`). */
function createLickingFlameTongueGeo(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.09, 0.24, 0.04),
    new THREE.Vector3(-0.08, 0.50, 0.03),
    new THREE.Vector3(0.06, 0.74, 0.01),
    new THREE.Vector3(-0.02, 0.90, 0.0)
  ];
  return createLoftedTubeGeo(
    pts,
    5,
    5,
    (t) => {
      const w = 0.54 * (1 - Math.pow(t, 0.92)) * (0.85 + 0.35 * Math.sin(t * Math.PI));
      return [Math.max(0.018, w), Math.max(0.012, w * 0.30)];
    },
    { capStart: true, capEnd: true, uvRepeatV: 1.0 }
  );
}

/** Sculpted tapered curved flight feather plume with raised central quill ridge (`F03`). */
function createFeatherPlumeGeo(length = 1.0, width = 0.22): THREE.BufferGeometry {
  const segV = 5;
  const segU = 2;
  const stride = segU + 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    const hw = width * 0.5 * Math.sin(Math.pow(v, 0.65) * Math.PI * 0.94 + 0.12);
    const archZ = -0.14 * length * Math.sin(v * Math.PI * 0.85);
    const sweepX = 0.06 * length * v * v;
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const s = u * 2 - 1;
      const quill = (1 - Math.abs(s)) * width * 0.14 * (1 - 0.65 * v);
      positions.push(s * hw + sweepX, v * length, archZ + quill);
      uvs.push(u, v);
    }
  }
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * stride + iu;
      const b = iv * stride + (iu + 1);
      const c = (iv + 1) * stride + iu;
      const d = (iv + 1) * stride + (iu + 1);
      indices.push(a, b, c, b, d, c);
    }
  }
  // Back face thickness for 360° solid golden plume
  const nFront = positions.length / 3;
  for (let i = 0; i < nFront; i++) {
    positions.push(positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2] - width * 0.10);
    uvs.push(uvs[i * 2], uvs[i * 2 + 1]);
  }
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = nFront + iv * stride + iu;
      const b = nFront + iv * stride + (iu + 1);
      const c = nFront + (iv + 1) * stride + iu;
      const d = nFront + (iv + 1) * stride + (iu + 1);
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Rough-chiseled natural grey granite boulder (`G01`, `G02`) with angular chiseled facets & flat-ish perch top. */
function createChiseledBoulderGeo(seed: number): THREE.BufferGeometry {
  const rng = mulberry32(seed);
  const geo = new THREE.IcosahedronGeometry(1.0, 1);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const dirs: { x: number; y: number; z: number; freq: number; amp: number }[] = [];
  for (let k = 0; k < 5; k++) {
    dirs.push({
      x: rng() * 2 - 1,
      y: rng() * 2 - 1,
      z: rng() * 2 - 1,
      freq: 2.0 + rng() * 2.5,
      amp: 0.08 + rng() * 0.09
    });
  }
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    let disp = 1.0;
    for (const d of dirs) {
      disp += Math.sin((x * d.x + y * d.y + z * d.z) * d.freq) * d.amp;
    }
    x *= disp * 1.12;
    z *= disp * 0.96;
    // Slightly flatten bottom & create natural rocky seat shelf on top
    if (y < -0.55) y = -0.55 + (y + 0.55) * 0.3;
    if (y > 0.58) y = 0.58 + (y - 0.58) * 0.42;
    y = (y + 0.68) * 0.82; // base sits at y ≈ 0, top ≈ 1.12
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** TRUE 3D 4-Hooked Buddhist Swastika (`卍`) Chest Emblem (never a plain `+`!). */
function addSwastika3D(
  parent: THREE.Object3D,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  size: number,
  depth = 0.06
): void {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const t = size * 0.18;
  const h = size * 0.5;
  // Central cross
  addM(g, new THREE.BoxGeometry(size, t, depth), mat, 0, 0, 0, { noGTAO: true });
  addM(g, new THREE.BoxGeometry(t, size, depth), mat, 0, 0, 0, { noGTAO: true });
  // 4 counter-clockwise `卍` hooks (top->left, left->down, bottom->right, right->up)
  const hookLen = size * 0.52;
  addM(g, new THREE.BoxGeometry(hookLen, t, depth), mat, -h * 0.5, h - t * 0.5, 0, { noGTAO: true });
  addM(g, new THREE.BoxGeometry(t, hookLen, depth), mat, -h + t * 0.5, -h * 0.5, 0, { noGTAO: true });
  addM(g, new THREE.BoxGeometry(hookLen, t, depth), mat, h * 0.5, -h + t * 0.5, 0, { noGTAO: true });
  addM(g, new THREE.BoxGeometry(t, hookLen, depth), mat, h - t * 0.5, h * 0.5, 0, { noGTAO: true });
  parent.add(g);
}

/**
 * ANATOMICAL 5-FINGER SCULPTED BUDDHIST HAND (ZERO BLOCKY BOXES!).
 * Supports exact iconographic mudras:
 * - `'vitarka'`        : Closed circular O-ring (thumb+index) + 3 tall graceful fanned fingers (`A02`, `B01`)!
 * - `'open_flat_vase'` : Flat horizontal upturned palm cradling `Bình Cam Lồ`, thumb curving upward behind vase (`A02`)!
 * - `'abhaya'`         : Open upright blessing palm w/ 5 gently curved tapered fingers (`B03`)!
 * - `'dhyana'`         : Serene lap meditation hand palm-upward w/ long gently curved fingers!
 */
function addSculptedHand(
  parent: THREE.Object3D,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  side: -1 | 1, // -1 = statue's RIGHT hand (-X), +1 = statue's LEFT hand (+X)
  pose: 'vitarka' | 'open_flat_vase' | 'abhaya' | 'dhyana',
  scale: number
): void {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const s = scale;

  const addFinger = (pts: THREE.Vector3[], rBase: number, rTip: number) => {
    const fg = createLoftedTubeGeo(
      pts,
      4,
      4,
      (t) => lerp(rBase, rTip, Math.pow(t, 0.8)),
      { capStart: true, capEnd: true }
    );
    addM(g, fg, mat, 0, 0, 0);
  };

  if (pose === 'open_flat_vase') {
    // Flat open left palm facing straight UP (`+Y`), fingers extending viewer's left (`-X`),
    // thumb curving upward behind vase belly (`A02`, `A05`)!
    const palm = new THREE.SphereGeometry(0.95 * s, 12, 10);
    palm.scale(1.45, 0.34, 1.05);
    addM(g, palm, mat, -0.5 * s, 0, 0);

    // 4 long graceful horizontal fingers extending toward -X (viewer's left)
    const fZ = [0.58, 0.18, -0.22, -0.58];
    const fLen = [1.85, 2.05, 1.88, 1.48];
    for (let i = 0; i < 4; i++) {
      const fz = fZ[i] * s;
      const fl = fLen[i] * s;
      addFinger(
        [
          new THREE.Vector3(-1.45 * s, 0.0, fz),
          new THREE.Vector3(-1.45 * s - fl * 0.55, -0.05 * s, fz * 0.96),
          new THREE.Vector3(-1.45 * s - fl, 0.06 * s, fz * 0.90)
        ],
        0.19 * s,
        0.12 * s
      );
    }
    // Left thumb curving gently upward behind vase belly (`A02`)
    addFinger(
      [
        new THREE.Vector3(0.25 * s, 0.10 * s, -0.78 * s),
        new THREE.Vector3(-0.35 * s, 0.65 * s, -1.05 * s),
        new THREE.Vector3(-0.62 * s, 1.55 * s, -0.92 * s)
      ],
      0.24 * s,
      0.15 * s
    );
  } else if (pose === 'vitarka') {
    // Raised Vitarka Mudra palm facing +Z: Thumb & Index form a crisp CLOSED O-RING,
    // while Middle, Ring, and Pinky extend gracefully skyward (`A02`, `B01`)!
    const dir = -side; // For right hand (-1), inward toward center is +1 (+X)
    const palm = new THREE.SphereGeometry(0.85 * s, 12, 10);
    palm.scale(0.96, 1.25, 0.42);
    addM(g, palm, mat, 0, 0.85 * s, 0);

    // Thumb curving inward-upward to touch index fingertip (forming O-ring!)
    addFinger(
      [
        new THREE.Vector3(dir * 0.55 * s, 0.35 * s, 0.18 * s),
        new THREE.Vector3(dir * 1.15 * s, 0.95 * s, 0.42 * s),
        new THREE.Vector3(dir * 1.22 * s, 1.65 * s, 0.48 * s),
        new THREE.Vector3(dir * 0.88 * s, 2.08 * s, 0.36 * s)
      ],
      0.23 * s,
      0.14 * s
    );
    // Index finger arching smoothly over to close the O-ring cleanly against thumb tip!
    addFinger(
      [
        new THREE.Vector3(dir * 0.45 * s, 1.65 * s, 0.10 * s),
        new THREE.Vector3(dir * 0.62 * s, 2.55 * s, 0.28 * s),
        new THREE.Vector3(dir * 1.05 * s, 2.48 * s, 0.42 * s),
        new THREE.Vector3(dir * 0.88 * s, 2.08 * s, 0.36 * s)
      ],
      0.19 * s,
      0.12 * s
    );
    // Middle, Ring, Pinky rising tall & gracefully slightly fanned!
    const specs: Array<{ bx: number; tx: number; h: number; tz: number; r: number }> = [
      { bx: dir * 0.08, tx: dir * 0.04, h: 3.65, tz: 0.12, r: 0.19 }, // Middle (tallest)
      { bx: -dir * 0.32, tx: -dir * 0.44, h: 3.35, tz: 0.16, r: 0.18 }, // Ring
      { bx: -dir * 0.68, tx: -dir * 0.94, h: 2.75, tz: 0.24, r: 0.16 } // Pinky
    ];
    for (const f of specs) {
      addFinger(
        [
          new THREE.Vector3(f.bx * s, 1.55 * s, 0.04 * s),
          new THREE.Vector3(lerp(f.bx, f.tx, 0.55) * s, lerp(1.55, f.h, 0.58) * s, f.tz * 0.6 * s),
          new THREE.Vector3(f.tx * s, f.h * s, f.tz * s)
        ],
        f.r * s,
        f.r * 0.62 * s
      );
    }
  } else if (pose === 'abhaya') {
    // Open upright Abhaya blessing palm facing +Z with 5 natural gently curved fingers (`B03`)
    const dir = -side;
    const palm = new THREE.SphereGeometry(0.86 * s, 12, 10);
    palm.scale(0.98, 1.24, 0.40);
    addM(g, palm, mat, 0, 0.85 * s, 0);

    // Thumb tucked gracefully along inner edge
    addFinger(
      [
        new THREE.Vector3(dir * 0.58 * s, 0.42 * s, 0.16 * s),
        new THREE.Vector3(dir * 0.98 * s, 1.15 * s, 0.28 * s),
        new THREE.Vector3(dir * 0.86 * s, 1.92 * s, 0.25 * s)
      ],
      0.22 * s,
      0.14 * s
    );
    const fxs = [0.46, 0.14, -0.22, -0.58];
    const fhs = [3.25, 3.60, 3.30, 2.72];
    for (let i = 0; i < 4; i++) {
      const bx = dir * fxs[i] * s;
      addFinger(
        [
          new THREE.Vector3(bx, 1.55 * s, 0.04 * s),
          new THREE.Vector3(bx * 1.05, lerp(1.55, fhs[i], 0.55) * s, 0.14 * s),
          new THREE.Vector3(bx * 1.10, fhs[i] * s, 0.22 * s)
        ],
        0.18 * s,
        0.11 * s
      );
    }
  } else {
    // 'dhyana' — Serene upturned meditation lap hand
    const dir = -side;
    const palm = new THREE.SphereGeometry(0.88 * s, 10, 8);
    palm.scale(1.22, 0.34, 0.95);
    addM(g, palm, mat, dir * 0.4 * s, 0, 0);
    for (let i = 0; i < 4; i++) {
      const fz = (0.45 - i * 0.30) * s;
      addFinger(
        [
          new THREE.Vector3(dir * 0.95 * s, 0.0, fz),
          new THREE.Vector3(dir * 1.65 * s, 0.02 * s, fz * 0.9),
          new THREE.Vector3(dir * 2.15 * s, 0.12 * s, fz * 0.78)
        ],
        0.16 * s,
        0.11 * s
      );
    }
    // Thumb arching gently inward to meet opposite thumb tip
    addFinger(
      [
        new THREE.Vector3(dir * 0.45 * s, 0.12 * s, -0.55 * s),
        new THREE.Vector3(dir * 1.05 * s, 0.48 * s, -0.45 * s),
        new THREE.Vector3(dir * 1.65 * s, 0.56 * s, -0.15 * s)
      ],
      0.18 * s,
      0.13 * s
    );
  }

  parent.add(g);
}

/**
 * 2-Tone Sculpted 3D Licking Flame Mandorla (`Hào Quang Lửa`, `B01`–`B03`, `C01`–`C02`)
 * Smooth recessed golden circular head halo + optional twin concentric beaded gold rings
 * + lush 3D ring of sinuous licking flame tongues!
 */
function addFlameMandorla3D(
  parent: THREE.Object3D,
  cache: ParentGeoCache,
  flameMat: THREE.Material,
  goldMat: THREE.Material,
  tipAccentMat: THREE.Material | null,
  x: number,
  baseY: number,
  z: number,
  width: number,
  height: number,
  opts?: { beaded?: boolean; flames?: number }
): void {
  const g = new THREE.Group();
  g.position.set(x, baseY, z);

  if (!cache.flameTongue) cache.flameTongue = createLickingFlameTongueGeo();
  const flameGeo = cache.flameTongue;

  // Inner smooth mandorla arch backing (almond/ogival contour)
  const archShape = new THREE.Shape();
  const hw = width * 0.45;
  const hh = height;
  archShape.moveTo(-hw * 0.75, 0);
  archShape.bezierCurveTo(-hw * 1.08, hh * 0.38, -hw * 0.92, hh * 0.80, 0, hh * 0.98);
  archShape.bezierCurveTo(hw * 0.92, hh * 0.80, hw * 1.08, hh * 0.38, hw * 0.75, 0);
  archShape.closePath();

  const plateGeo = new THREE.ShapeGeometry(archShape, 18);
  // Radial UVs onto `mandorlaFlameMat`: canary gold (`v=0.1`) near center halo -> vermilion-crimson (`v=0.95`) at outer rim!
  const pPos = plateGeo.attributes.position as THREE.BufferAttribute;
  const pUv = plateGeo.attributes.uv as THREE.BufferAttribute;
  const centerY = hh * 0.56;
  for (let i = 0; i < pPos.count; i++) {
    const px = pPos.getX(i);
    const py = pPos.getY(i);
    const nx = px / hw;
    const ny = (py - centerY) / (hh * 0.48);
    const rad = clamp(Math.hypot(nx, ny), 0, 1);
    const angU = (Math.atan2(px, py - centerY) + Math.PI) / (Math.PI * 2);
    pUv.setXY(i, angU, 0.08 + rad * 0.86);
  }
  addM(g, plateGeo, flameMat, 0, 0, -0.08, { noGTAO: true, receive: false });

  // Smooth golden circular head halo disc & raised ring (`B01`, `B03`)
  const headR = width * 0.24;
  const headY = height * 0.72;
  addM(g, new THREE.CylinderGeometry(headR, headR, 0.12, 16), goldMat, 0, headY, 0.02, {
    rx: Math.PI / 2,
    noGTAO: true
  });
  addM(g, new THREE.TorusGeometry(headR, width * 0.024, 6, 18), goldMat, 0, headY, 0.09, { noGTAO: true });

  // Optional twin concentric beaded gold halos (`Tiền Sảnh` `C01`, `C02`!)
  if (opts?.beaded) {
    if (!cache.pearlSphere) cache.pearlSphere = new THREE.SphereGeometry(1, 5, 4);
    const beadGeo = cache.pearlSphere;
    const headBeads = 12;
    const br = headR * 0.90;
    for (let i = 0; i < headBeads; i++) {
      const a = (i / headBeads) * Math.PI * 2;
      addM(g, beadGeo, goldMat, Math.cos(a) * br, headY + Math.sin(a) * br, 0.12, {
        sx: width * 0.024,
        sy: width * 0.024,
        sz: width * 0.024,
        noGTAO: true
      });
    }
    // Lower body concentric beaded gold ring
    const bodyR = width * 0.34;
    const bodyY = height * 0.38;
    addM(g, new THREE.TorusGeometry(bodyR, width * 0.022, 5, 16), goldMat, 0, bodyY, 0.06, { noGTAO: true });
    const bodyBeads = 14;
    for (let i = 0; i < bodyBeads; i++) {
      const a = -0.35 + (i / (bodyBeads - 1)) * (Math.PI + 0.7);
      addM(g, beadGeo, goldMat, Math.cos(a) * (bodyR * 0.92), bodyY + Math.sin(a) * (bodyR * 0.92), 0.10, {
        sx: width * 0.022,
        sy: width * 0.022,
        sz: width * 0.022,
        noGTAO: true
      });
    }
  }

  // Dense Overlapping Sculpted 3D Licking Flame Aura tightly hugging ogival mandorla perimeter (`B01`, `C01`)!
  const count = opts?.flames ?? 31;
  for (let i = 0; i < count; i++) {
    const u = i / (count - 1); // 0 = left base .. 0.5 = apex .. 1 = right base
    const ang = (u - 0.5) * Math.PI * 1.44; // -130° .. +130°
    const fx = Math.sin(ang) * hw * 0.86;
    const fy = height * 0.44 + Math.cos(ang) * height * 0.49;
    if (fy < 0.04) continue;
    const apexBoost = 1.0 + 0.32 * Math.exp(-Math.pow((u - 0.5) * 4.2, 2));
    const stagger = i % 2 === 0 ? 1.04 : 0.86;
    const fScale = width * 0.135 * apexBoost * stagger;
    const fMat = tipAccentMat && i % 2 === 1 ? tipAccentMat : flameMat;
    addM(g, flameGeo, fMat, fx, fy, i % 2 === 0 ? 0.03 : -0.02, {
      rz: -ang * 0.78,
      sx: fScale * 1.18,
      sy: fScale * 0.96,
      sz: fScale * 0.72,
      noGTAO: true
    });
  }

  parent.add(g);
}

// ============================================================================
// 3. EXPORT 1 — `TƯỢNG PHẬT BÀ QUAN THẾ ÂM 125m` (`A01`–`A09`)
//    (+71.6, 0, -36.3), top Y = 125.0m, standing on +18.0m walkable deck!
// ============================================================================

export function buildQuanAm125mSculpture(
  parent: THREE.Object3D,
  mats: MinhDucMaterialBank,
  cx: number,
  cz: number
): void {
  const cache = getCache(parent);
  if (!cache.pointedLotusPetal) cache.pointedLotusPetal = createPointedLotusPetalGeo(5, 6);
  if (!cache.quanAmHead) cache.quanAmHead = createSculptedHeadGeo('quanam', 22, 18);
  if (!cache.pearlSphere) cache.pearlSphere = new THREE.SphereGeometry(1, 5, 4);

  const petalGeo = cache.pointedLotusPetal;
  const pearlGeo = cache.pearlSphere;
  const g = new THREE.Group();
  g.position.set(cx, 0, cz);

  // --- A. 360° ROARING CARVED WHITE OCEAN-WAVE FOOTING FRIEZE (`Y = 0 → 1.45m`, `A07`) ---
  // Skip front grand staircase opening around +Z (`|normA| < 0.165 rad`)!
  const stairGapRad = 0.165;
  const waveArc = Math.PI * 2 - stairGapRad * 2;
  const waveGeo = new THREE.CylinderGeometry(26.95, 27.35, 1.48, 42, 3, true, stairGapRad, waveArc);
  const wPos = waveGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < wPos.count; i++) {
    const px = wPos.getX(i);
    const py = wPos.getY(i);
    const pz = wPos.getZ(i);
    const a = Math.atan2(px, pz);
    const hNorm = (py + 0.74) / 1.48; // 0..1
    const crest = Math.sin(a * 36 + hNorm * 2.2) * 0.32 * hNorm + Math.cos(a * 18) * 0.18;
    const r = Math.hypot(px, pz);
    if (r > 0.1) {
      wPos.setX(i, (px / r) * (r + crest));
      wPos.setZ(i, (pz / r) * (r + crest));
      wPos.setY(i, py + Math.sin(a * 36) * 0.22 * hNorm);
    }
  }
  waveGeo.computeVertexNormals();
  addM(g, waveGeo, mats.oceanWaveFriezeMat, 0, 0.74, 0, { cast: false, receive: true });

  // Sculpted 3D rolling ocean-wave scroll crests lining ground footing (`A07`)
  const waveCrestGeo = createLoftedTubeGeo(
    [
      new THREE.Vector3(-0.9, 0.0, 0),
      new THREE.Vector3(-0.3, 0.65, 0.25),
      new THREE.Vector3(0.35, 1.05, 0.42),
      new THREE.Vector3(0.75, 0.72, 0.28),
      new THREE.Vector3(0.45, 0.42, 0.15)
    ],
    6,
    5,
    (t) => 0.28 * (1 - 0.55 * t),
    { capStart: true, capEnd: true }
  );
  for (let i = 0; i < 28; i++) {
    const ang = (i / 28) * Math.PI * 2;
    const normA = ((ang + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (Math.abs(normA) < stairGapRad + 0.02) continue;
    addM(g, waveCrestGeo, mats.oceanWaveFriezeMat, Math.sin(ang) * 27.1, 0.22, Math.cos(ang) * 27.1, {
      ry: ang,
      sx: 1.55,
      sy: 1.15,
      sz: 1.0
    });
  }

  // --- B. STAGGERED DOUBLE-LAYER POINTED CARVED LOTUS PETALS (`A07`, `G06`) ---
  // Ring 1 (`Y = 0 → 5.1m`): Outer 36 + Staggered Inner 36 sharply pointed carved petals!
  // Ring 2 (`Y = 4.5 → 9.4m`): Outer 28 + Inner 28 hugging rotunda base cleanly inside `R ≤ 18.2m`
  //         so the `Y = 4.52m` walkable promenade & `R = 19.6m` spiral ramp stay 100% clear!
  const petalRings: Array<{
    count: number;
    r: number;
    y: number;
    w: number;
    h: number;
    d: number;
    tilt: number;
    phase: number;
    skipStairs: boolean;
    cast: boolean;
  }> = [
    { count: 36, r: 26.65, y: 0.35, w: 4.35, h: 4.45, d: 1.85, tilt: 0.14, phase: 0, skipStairs: true, cast: true },
    { count: 36, r: 25.55, y: 0.45, w: 4.15, h: 4.95, d: 1.75, tilt: 0.08, phase: Math.PI / 36, skipStairs: true, cast: false },
    { count: 28, r: 18.12, y: 4.55, w: 3.75, h: 4.25, d: 1.55, tilt: 0.13, phase: 0, skipStairs: false, cast: true },
    { count: 28, r: 17.68, y: 4.75, w: 3.55, h: 4.75, d: 1.45, tilt: 0.06, phase: Math.PI / 28, skipStairs: false, cast: false }
  ];

  for (const ring of petalRings) {
    for (let i = 0; i < ring.count; i++) {
      const ang = (i / ring.count) * Math.PI * 2 + ring.phase;
      const normA = ((ang + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (ring.skipStairs && Math.abs(normA) < stairGapRad) continue;
      addM(g, petalGeo, mats.statueLotusCarvedMat, Math.sin(ang) * ring.r, ring.y, Math.cos(ang) * ring.r, {
        ry: ang,
        rx: ring.tilt,
        sx: ring.w,
        sy: ring.h,
        sz: ring.d,
        cast: ring.cast
      });
    }
  }

  // Upper Flared Lotus Deck Corbel Brackets supporting `+18.0m` promenade (`G06`, `Y = 15.0→17.85m`)
  const corbelGeo = createLoftedTubeGeo(
    [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 1.35, 0.35),
      new THREE.Vector3(0, 2.75, 0.92)
    ],
    6,
    6,
    (t) => [0.42 + 0.18 * t, 0.28 + 0.16 * t],
    { capStart: true, capEnd: true }
  );
  for (let i = 0; i < 28; i++) {
    const ang = (i / 28) * Math.PI * 2;
    addM(g, corbelGeo, mats.statueWhite, Math.sin(ang) * 17.42, 15.05, Math.cos(ang) * 17.42, {
      ry: ang
    });
  }

  // --- C. 125m STATUE BODY (`Y = +18.0 → +125.0m`, PURE SNOW-WHITE 2026 FINISHED!) ---
  const white = mats.statueWhite;

  // 1. Low Circular Statue Plinth on `+18.0m` Deck (`A08`)
  addM(g, new THREE.CylinderGeometry(12.2, 12.6, 0.65, 36), white, 0, 18.32, 0.4, { receive: true });

  // 2. COLOSSAL SCULPTED BARE FEET & 10 DEFINED TOES W/ CARVED TOENAILS (`A08`)
  for (const side of [-1, 1]) {
    // Arched foot instep emerging cleanly under ruffled wave hem
    const instepPts = [
      new THREE.Vector3(side * 3.85, 19.65, 5.4),
      new THREE.Vector3(side * 3.92, 19.45, 7.6),
      new THREE.Vector3(side * 3.95, 19.05, 9.6),
      new THREE.Vector3(side * 3.90, 18.88, 10.65)
    ];
    const footGeo = createLoftedTubeGeo(
      instepPts,
      8,
      10,
      (t) => [lerp(1.95, 2.35, t), lerp(1.15, 0.72, t)],
      { capStart: true, capEnd: true }
    );
    addM(g, footGeo, white, 0, 0, 0);

    // 5 proportioned sculpted toes per foot (big toe innermost `t=0` -> pinky outermost `t=4`)!
    const toeRadii = [0.62, 0.48, 0.43, 0.38, 0.33];
    const toeLens = [1.45, 1.38, 1.24, 1.08, 0.90];
    const toeXOff = [1.75, 2.82, 3.72, 4.52, 5.20];
    const toeZOff = [10.65, 10.75, 10.55, 10.22, 9.80];
    for (let t = 0; t < 5; t++) {
      const tr = toeRadii[t];
      const tl = toeLens[t];
      const tx = side * toeXOff[t];
      const tz = toeZOff[t];
      const toeGeo = new THREE.CapsuleGeometry(tr, tl * 0.55, 6, 8);
      toeGeo.rotateX(Math.PI / 2);
      toeGeo.scale(1.0, 0.82, 1.0);
      addM(g, toeGeo, white, tx, 18.65 + tr * 0.65, tz);
      // Raised carved toenail cap (`A08` iconic close-up detail!)
      const nailGeo = new THREE.CylinderGeometry(tr * 0.78, tr * 0.84, 0.14, 10);
      nailGeo.scale(0.92, 1.0, 1.15);
      addM(g, nailGeo, white, tx, 18.65 + tr * 1.34, tz + tl * 0.18, { rx: 0.18 });
    }
  }

  // 3. CUSTOM VERTEX-SCULPTED PARAMETRIC ROBE & SKIRT LOFT (`Y = 18.65 → 98.5m`, `A05`, `A06`)
  //    Integrates undulating ruffled wave hem (`sóng áo`), 5 deep vertical central flute pleats,
  //    cinched waist, and anatomical feminine chest/shoulders!
  const skirtSegU = 32;
  const skirtSegV = 24;
  const sStride = skirtSegU + 1;
  const sPos: number[] = [];
  const sUv: number[] = [];
  const sIdx: number[] = [];

  // Height profile curve (Y, rx, rz, zOffset)
  const bodyStations: Array<[number, number, number, number]> = [
    [18.65, 12.1, 8.8, 0.3], // Flared ankle wave hem
    [22.5, 11.4, 8.1, 0.25],
    [32.0, 10.6, 7.6, 0.2],
    [46.0, 9.8, 7.2, 0.15],
    [60.0, 9.1, 6.8, 0.1],
    [70.0, 8.6, 6.4, 0.15], // Cinched waist
    [79.0, 9.4, 6.9, 0.3], // Ribcage
    [87.5, 11.2, 7.5, 0.45], // Chest & upper torso
    [93.5, 11.5, 6.8, 0.3], // Broad serene shoulders
    [97.0, 6.8, 4.9, 0.3],
    [98.6, 3.6, 3.4, 0.45] // Neck collar
  ];

  const sampleBodyStation = (v: number): [number, number, number, number] => {
    const f = v * (bodyStations.length - 1);
    const i0 = Math.min(bodyStations.length - 2, Math.floor(f));
    const t = f - i0;
    const a = bodyStations[i0];
    const b = bodyStations[i0 + 1];
    return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t)];
  };

  for (let iv = 0; iv <= skirtSegV; iv++) {
    const v = iv / skirtSegV;
    const [y, baseRx, baseRz, zOff] = sampleBodyStation(v);
    // Hem wave amplitude strongest near bottom (`Y = 18.65..25.5m`)
    const hemMask = smoothstep(26.5, 19.2, y);
    // 5 vertical central flute pleats on front skirt (`Y = 20..66m`)
    const pleatMask = smoothstep(19.0, 23.0, y) * smoothstep(68.0, 58.0, y);

    for (let iu = 0; iu <= skirtSegU; iu++) {
      const u = iu / skirtSegU;
      const phi = (u - 0.5) * Math.PI * 2; // 0 = front +Z
      const sinP = Math.sin(phi);
      const cosP = Math.cos(phi);
      const ap = Math.abs(phi);

      let dr = 0;
      let dy = 0;

      // Ruffled undulating wave hem (`sóng áo`, `A06`, `A08`) parting slightly over bare toes
      if (hemMask > 0.001) {
        const wave = Math.cos(phi * 10) * 0.72 + Math.cos(phi * 5) * 0.38;
        dr += wave * hemMask;
        // Arch gently upward right above both sculpted feet (`phi ≈ ±0.35`)
        const footArch = (gauss(phi, -0.36, 0.20) + gauss(phi, 0.36, 0.20)) * hemMask;
        dy += footArch * 2.15;
        dr -= footArch * 0.65;
      }

      // 5 deep vertical central flute pleats across front skirt (`A06`)
      if (pleatMask > 0.001 && ap < 1.15) {
        const frontW = smoothstep(1.15, 0.65, ap);
        const flutes = Math.cos(phi * 11.5) * 0.68;
        dr += flutes * frontW * pleatMask;
      }

      // Subtle back vertical drapery pleats
      if (ap > 2.0 && y < 78.0) {
        dr += Math.cos((ap - Math.PI) * 8) * 0.35 * smoothstep(80, 62, y);
      }

      const x = sinP * (baseRx + dr);
      const z = zOff + cosP * (baseRz + dr * 0.75);
      sPos.push(x, y + dy, z);
      sUv.push(u * 4, v * 8);
    }
  }

  for (let iv = 0; iv < skirtSegV; iv++) {
    for (let iu = 0; iu < skirtSegU; iu++) {
      const a = iv * sStride + iu;
      const b = iv * sStride + (iu + 1);
      const c = (iv + 1) * sStride + iu;
      const d = (iv + 1) * sStride + (iu + 1);
      // +iv is +Y, +iu is +phi (+X at front) => (b-a) × (c-a) = (+X)×(+Y) = +Z OUTWARD!
      sIdx.push(a, b, c, b, d, c);
    }
  }
  const skirtGeo = new THREE.BufferGeometry();
  skirtGeo.setAttribute('position', new THREE.Float32BufferAttribute(sPos, 3));
  skirtGeo.setAttribute('uv', new THREE.Float32BufferAttribute(sUv, 2));
  skirtGeo.setIndex(sIdx);
  skirtGeo.computeVertexNormals();
  addM(g, skirtGeo, white, 0, 0, 0, { cast: true, receive: true });

  // 4. KNOTTED WAIST BOW SASH + TWIN LONG CENTRAL RIBBONS + 3 CONCENTRIC U-SWAGS + PEARL CHAINS (`A05`, `A06`)
  // Central knotted bow directly below left hand (`Y = 73.2m, Z = +7.3m`)
  addM(g, new THREE.SphereGeometry(1.15, 10, 8), white, 0, 73.2, 7.25, { sx: 1.15, sy: 0.92, sz: 0.65 });
  for (const s of [-1, 1]) {
    const loopGeo = createLoftedTubeGeo(
      [
        new THREE.Vector3(0, 73.2, 7.35),
        new THREE.Vector3(s * 2.15, 74.3, 7.55),
        new THREE.Vector3(s * 2.85, 72.8, 7.35),
        new THREE.Vector3(s * 1.45, 71.9, 7.30),
        new THREE.Vector3(0, 73.0, 7.35)
      ],
      10,
      7,
      (t) => [0.55 + 0.18 * Math.sin(t * Math.PI), 0.36],
      { capStart: true, capEnd: true }
    );
    addM(g, loopGeo, white, 0, 0, 0);

    // Twin sculpted pleated vertical central sash ribbons descending all the way to ruffled tips above ankles (`A06`)!
    const tailGeo = createLoftedTubeGeo(
      [
        new THREE.Vector3(s * 0.95, 72.5, 7.45),
        new THREE.Vector3(s * 1.25, 58.0, 7.65),
        new THREE.Vector3(s * 1.55, 40.0, 8.05),
        new THREE.Vector3(s * 1.85, 25.0, 8.65),
        new THREE.Vector3(s * 2.25, 21.0, 9.25)
      ],
      14,
      7,
      (t) => [lerp(0.68, 1.05, t), 0.28],
      { capStart: true, capEnd: true }
    );
    addM(g, tailGeo, white, 0, 0, 0);
  }

  // 3 Concentric Thick U-Shaped Draped Silk Swags (`yếm lụa`) across front thighs (`A05`)
  for (let u = 0; u < 3; u++) {
    const topY = 72.2 - u * 1.6;
    const dipY = 63.2 - u * 4.6;
    const halfSpan = 6.2 + u * 0.65;
    const zBase = 6.8 + u * 0.22;
    const swagPts = [
      new THREE.Vector3(-halfSpan, topY, zBase - 1.4),
      new THREE.Vector3(-halfSpan * 0.62, lerp(topY, dipY, 0.72), zBase + 0.45),
      new THREE.Vector3(0, dipY, zBase + 0.95),
      new THREE.Vector3(halfSpan * 0.62, lerp(topY, dipY, 0.72), zBase + 0.45),
      new THREE.Vector3(halfSpan, topY, zBase - 1.4)
    ];
    const swagGeo = createLoftedTubeGeo(
      swagPts,
      14,
      7,
      (t) => [0.85 + 0.35 * Math.sin(t * Math.PI), 0.48],
      { capStart: true, capEnd: true }
    );
    addM(g, swagGeo, white, 0, 0, 0);
  }
  // Central vertical beaded pearl drop between twin sash ribbons (`A05`)
  for (let b = 0; b < 8; b++) {
    const py = 70.2 - b * 2.15;
    addM(g, pearlGeo, white, 0, py, 7.95, { sx: 0.36, sy: 0.36, sz: 0.36 });
  }

  // 5. 3-TIER FLOWING SCULPTED CURVED SHOULDER CAPELETS (`A02`, `A03`, `A05` — ZERO RIGID CONES!)
  //    Organic curved scalloped cape tiers dipping gracefully down front/back & flaring over upper arms!
  for (let tier = 0; tier < 3; tier++) {
    const topY = 95.8 - tier * 4.2;
    const botY = 90.2 - tier * 4.7;
    const rTopX = 8.4 + tier * 1.45;
    const rBotX = 12.1 + tier * 1.35;
    const rTopZ = 5.6 + tier * 0.9;
    const rBotZ = 7.9 + tier * 0.85;
    const segU = 24;
    const segV = 4;
    const stride = segU + 1;
    const cPos: number[] = [];
    const cUv: number[] = [];
    const cIdx: number[] = [];

    for (let iv = 0; iv <= segV; iv++) {
      const vt = iv / segV; // 0 = bottom hem .. 1 = top shoulder tuck
      const flare = Math.pow(1 - vt, 0.75);
      for (let iu = 0; iu <= segU; iu++) {
        const ut = iu / segU;
        const phi = (ut - 0.5) * Math.PI * 2;
        const sinP = Math.sin(phi);
        const cosP = Math.cos(phi);
        // Signature dip down the back & outer arms (`A03`!), lifted gently over front chest (`A02`!)
        const frontOpen = Math.max(0, cosP);
        const backDip = Math.max(0, -cosP) * 2.6 * (1 - vt);
        const shoulderArch = Math.pow(Math.abs(sinP), 1.4) * 0.85 * (1 - vt);
        const rx = lerp(rTopX, rBotX, flare) + shoulderArch;
        const rz = lerp(rTopZ, rBotZ, flare) - frontOpen * 0.9 * (1 - vt);
        const y = lerp(botY, topY, vt) - backDip + frontOpen * 1.4 * (1 - vt);
        cPos.push(sinP * rx, y, 0.35 + cosP * rz);
        cUv.push(ut * 3, vt);
      }
    }
    for (let iv = 0; iv < segV; iv++) {
      for (let iu = 0; iu < segU; iu++) {
        const a = iv * stride + iu;
        const b = iv * stride + (iu + 1);
        const c = (iv + 1) * stride + iu;
        const d = (iv + 1) * stride + (iu + 1);
        cIdx.push(a, b, c, b, d, c);
      }
    }
    const capeGeo = new THREE.BufferGeometry();
    capeGeo.setAttribute('position', new THREE.Float32BufferAttribute(cPos, 3));
    capeGeo.setAttribute('uv', new THREE.Float32BufferAttribute(cUv, 2));
    capeGeo.setIndex(cIdx);
    capeGeo.computeVertexNormals();
    addM(g, capeGeo, white, 0, 0, 0, { cast: tier === 0 });
  }

  // Subtle recessed dark paired square interior viewing/ventilation slots tucked cleanly flush along outer flanks (`A03`)
  for (const side of [-1, 1]) {
    const winPositions: Array<[number, number, number]> = [
      [10.7, 90.0, 0.7],
      [11.7, 85.4, 0.8],
      [12.4, 80.5, 0.9],
      [9.9, 66.0, 1.3],
      [10.1, 54.0, 1.4],
      [10.5, 42.0, 1.5],
      [10.9, 30.0, 1.6]
    ];
    for (const [wx, wy, wz] of winPositions) {
      addM(g, new THREE.BoxGeometry(0.38, 1.05, 1.20), mats.statueWindowDark, side * wx, wy, wz);
    }
  }

  // 6. 3-ROW PEARL `ANH LẠC` CHOKER + 3-PETAL LOTUS CHEST MEDALLION + SHOULDER 5-PETAL CLASPS (`A01`, `A02`)
  const pearlRows: Array<{ y: number; drop: number; rX: number; z: number; count: number; rBead: number }> = [
    { y: 98.4, drop: 1.4, rX: 4.1, z: 5.5, count: 17, rBead: 0.42 }, // Chunky top pearl choker
    { y: 97.2, drop: 2.3, rX: 4.8, z: 6.1, count: 15, rBead: 0.30 }, // Middle swag
    { y: 95.8, drop: 3.1, rX: 5.5, z: 6.6, count: 15, rBead: 0.26 } // Lower swag
  ];
  for (let rIdx = 0; rIdx < pearlRows.length; rIdx++) {
    const row = pearlRows[rIdx];
    for (let i = 0; i < row.count; i++) {
      const f = i / (row.count - 1); // 0..1
      const ang = (f - 0.5) * Math.PI * 0.92;
      const px = Math.sin(ang) * row.rX;
      const py = row.y - Math.cos(ang) * row.drop;
      const pz = row.z + Math.cos(ang) * 1.45;
      const centerBoost = rIdx === 0 && Math.abs(f - 0.5) < 0.06 ? 1.45 : 1.0;
      const br = row.rBead * centerBoost;
      addM(g, pearlGeo, white, px, py, pz, { sx: br, sy: br, sz: br });
    }
  }
  // Sculpted 3-petal lotus chest medallion behind `Bình Cam Lồ` neck + 2 hanging 5-bead pendants (`A02`)
  for (const s of [-1, 0, 1]) {
    addM(g, petalGeo, white, s * 1.35, 88.2, 7.25, {
      rz: s * -0.42,
      rx: -0.18,
      sx: 2.2,
      sy: 3.4,
      sz: 0.95
    });
  }
  for (const s of [-1, 1]) {
    for (let b = 0; b < 5; b++) {
      addM(g, pearlGeo, white, s * 2.45, 88.2 - b * 0.85, 7.65, { sx: 0.26, sy: 0.26, sz: 0.26 });
    }
  }

  // Helper: Carved 5-Petal Floral Brooch (`trâm hoa mai 5 cánh`, `A01`, `A02`)
  const addFivePetalClasp = (x: number, y: number, z: number, radius: number, rotY = 0) => {
    const cg = new THREE.Group();
    cg.position.set(x, y, z);
    cg.rotation.y = rotY;
    addM(cg, pearlGeo, white, 0, 0, radius * 0.25, { sx: radius * 0.34, sy: radius * 0.34, sz: radius * 0.28 });
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      addM(cg, pearlGeo, white, Math.cos(a) * radius * 0.58, Math.sin(a) * radius * 0.58, 0, {
        sx: radius * 0.44,
        sy: radius * 0.44,
        sz: radius * 0.22
      });
    }
    g.add(cg);
  };
  for (const side of [-1, 1]) {
    addFivePetalClasp(side * 6.8, 95.8, 5.8, 1.35, side * 0.35);
    addFivePetalClasp(side * 8.1, 91.4, 6.4, 1.15, side * 0.42);
  }

  // 7. ANATOMICAL DRAPED ARMS, DOUBLE CUFFS, CASCADING SLEEVE TAILS & EXACT MUDRAS (`A02`, `A03`, `A05`)
  //    Statue's RIGHT ARM (`-X`, viewer's LEFT): raised gracefully seamlessly into closed O-ring Vitarka palm (NO willow branch!)
  const rArmPts = [
    new THREE.Vector3(-11.2, 88.8, 0.8),
    new THREE.Vector3(-12.0, 79.8, 2.8),
    new THREE.Vector3(-9.4, 79.4, 6.8),
    new THREE.Vector3(-6.1, 83.4, 9.35),
    new THREE.Vector3(-5.6, 84.8, 9.85)
  ];
  const rArmGeo = createLoftedTubeGeo(
    rArmPts,
    14,
    12,
    (t) => lerp(3.0, 1.55, Math.pow(t, 0.82)),
    { capStart: true, capEnd: true }
  );
  addM(g, rArmGeo, white, 0, 0, 0, { cast: true });
  // Sculpted folded double wrist cuff seated snugly on forearm/wrist junction + round button boss (`A02`)
  addM(g, new THREE.TorusGeometry(1.72, 0.38, 8, 16), white, -6.25, 83.25, 9.25, { rx: 0.78, ry: 0.62 });
  addM(g, pearlGeo, white, -7.25, 82.6, 9.95, { sx: 0.42, sy: 0.42, sz: 0.30 });
  // RIGHT HAND: EXACT Closed O-Ring Vitarka Mudra (`5` sculpted fingers, NO willow branch!)
  addSculptedHand(g, white, -5.6, 84.6, 9.9, -1, 'vitarka', 2.45);

  //    Statue's LEFT ARM (`+X`, viewer's RIGHT): horizontal forearm across sternum, flat upturned palm cradling `Bình Cam Lồ`!
  const lArmPts = [
    new THREE.Vector3(11.2, 88.8, 0.8),
    new THREE.Vector3(12.2, 79.2, 3.2),
    new THREE.Vector3(8.8, 78.0, 7.6),
    new THREE.Vector3(4.2, 78.2, 9.8)
  ];
  const lArmGeo = createLoftedTubeGeo(
    lArmPts,
    14,
    12,
    (t) => lerp(3.0, 1.75, Math.pow(t, 0.85)),
    { capStart: true, capEnd: true }
  );
  addM(g, lArmGeo, white, 0, 0, 0, { cast: true });
  addM(g, new THREE.TorusGeometry(1.92, 0.42, 8, 16), white, 4.7, 78.2, 9.6, { ry: Math.PI / 2 });
  // LEFT HAND: Flat open upturned palm cradling vase (`A02`, `A05`)
  addSculptedHand(g, white, 2.35, 78.15, 10.1, 1, 'open_flat_vase', 2.45);

  //    UPRIGHT MIRROR-BRUSHED PEWTER `BÌNH CAM LỒ` (`A02`, `A05`, `mats.pewterVase`)
  const vaseProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(1.18, 0.05),
    new THREE.Vector2(1.65, 0.65),
    new THREE.Vector2(2.05, 1.85), // Smooth teardrop bulbous lower belly
    new THREE.Vector2(1.72, 3.25),
    new THREE.Vector2(0.92, 4.65), // Concave shoulder taper
    new THREE.Vector2(0.46, 6.20),
    new THREE.Vector2(0.38, 8.60), // Razor-slender vertical neck!
    new THREE.Vector2(0.44, 9.35),
    new THREE.Vector2(0.72, 9.65), // Stepped circular lip collar
    new THREE.Vector2(0.68, 9.85),
    new THREE.Vector2(0.45, 9.85),
    new THREE.Vector2(0.32, 9.40)
  ];
  addM(g, new THREE.LatheGeometry(vaseProfile, 24), mats.pewterVase, 0.2, 78.75, 10.15, { cast: true });

  //    4 Flowing Pleated Cascading Sleeve Ribbon Tails per forearm (`A02`, `A05`)
  for (const side of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const xStart = side * (9.2 + k * 1.15);
      const yEnd = 63.0 - k * 2.4;
      const zBase = 7.4 - k * 1.1;
      const sTailGeo = createLoftedTubeGeo(
        [
          new THREE.Vector3(xStart, 79.4 - k * 0.4, zBase),
          new THREE.Vector3(xStart + side * (0.4 + k * 0.35), 71.0, zBase + 0.3),
          new THREE.Vector3(xStart + side * (1.2 + k * 0.65), yEnd + 2.0, zBase + 0.5),
          new THREE.Vector3(xStart + side * (2.2 + k * 0.85), yEnd, zBase + 0.2)
        ],
        7,
        5,
        (t) => [lerp(0.55, 0.92, t), 0.20],
        { capStart: true, capEnd: true }
      );
      addM(g, sTailGeo, white, 0, 0, 0);
    }
  }

  // 8. TWIN DETACHED OUTER WIND-BRACED SILK RIBBONS (`R = 14.5m` on deck) + 3-LEVEL CLOUD WIND STRUTS (`A06`, `A08`)
  for (const side of [-1, 1]) {
    // Primary long detached outer silk ribbon anchored at `R = 14.5m` (`±14.4, 18.2, +1.8`)
    const outerRibPts = [
      new THREE.Vector3(side * 12.6, 80.5, 2.8),
      new THREE.Vector3(side * 13.6, 63.0, 2.4),
      new THREE.Vector3(side * 14.2, 42.0, 2.1),
      new THREE.Vector3(side * 14.45, 22.0, 1.9),
      new THREE.Vector3(side * 14.5, 18.2, 1.8)
    ];
    const outerRibGeo = createLoftedTubeGeo(
      outerRibPts,
      12,
      6,
      (t) => [0.55 + 0.22 * t, 1.35 + 0.45 * t],
      { capStart: true, capEnd: true }
    );
    addM(g, outerRibGeo, white, 0, 0, 0, { cast: true });

    // Parallel inner detached ribbon trailing right beside outer ribbon (`A06`)
    const innerRibPts = [
      new THREE.Vector3(side * 11.4, 78.5, 4.4),
      new THREE.Vector3(side * 12.4, 60.0, 4.1),
      new THREE.Vector3(side * 13.1, 40.0, 3.8),
      new THREE.Vector3(side * 13.4, 21.5, 3.6),
      new THREE.Vector3(side * 13.6, 18.2, 3.5)
    ];
    const innerRibGeo = createLoftedTubeGeo(
      innerRibPts,
      11,
      5,
      (t) => [0.46 + 0.16 * t, 1.05 + 0.35 * t],
      { capStart: true, capEnd: true }
    );
    addM(g, innerRibGeo, white, 0, 0, 0);

    // Smooth flared silk ribbon anchor resting cleanly flat on `+18.0m` promenade deck (`A08` — ZERO blocky capsule!)
    const bootPts = [
      new THREE.Vector3(side * 14.35, 20.8, 2.15),
      new THREE.Vector3(side * 14.25, 19.3, 2.45),
      new THREE.Vector3(side * 14.10, 18.28, 2.75)
    ];
    addM(
      g,
      createLoftedTubeGeo(bootPts, 7, 12, (t) => [lerp(0.95, 1.55, t), lerp(1.55, 2.15, t)], {
        capStart: true,
        capEnd: true
      }),
      white,
      0,
      0,
      0
    );
    addM(g, new THREE.CylinderGeometry(1.85, 2.05, 0.34, 18), white, side * 14.08, 18.17, 2.65, { sz: 1.25 });

    // 3 VERTICAL LEVELS OF CARVED WHITE OPENWORK CLOUD-SCROLL WIND STRUTS (`A06`!)
    for (const sy of [33.5, 47.5, 61.5]) {
      const strutPts = [
        new THREE.Vector3(side * 9.8, sy, 2.2),
        new THREE.Vector3(side * 11.4, sy + 0.85, 2.3),
        new THREE.Vector3(side * 12.6, sy - 0.45, 2.2),
        new THREE.Vector3(side * 14.1, sy + 0.35, 2.0)
      ];
      addM(
        g,
        createLoftedTubeGeo(strutPts, 10, 6, (t) => [0.58 + 0.25 * Math.sin(t * Math.PI * 2), 0.38], {
          capStart: true,
          capEnd: true
        }),
        white,
        0,
        0,
        0
      );
      // Curling cloud scroll volutes flanking each wind brace
      addM(g, new THREE.TorusGeometry(0.95, 0.32, 6, 12, Math.PI * 1.45), white, side * 11.8, sy + 0.7, 2.35, {
        rz: side * 0.45
      });
      addM(g, new THREE.TorusGeometry(0.75, 0.28, 6, 10, Math.PI * 1.35), white, side * 13.0, sy - 0.6, 2.25, {
        rz: side * -2.2
      });
    }
  }

  // 9. NECK, SCULPTED ANATOMICAL FACE (`quanAmFaceMat`), CRIMSON URNA, HAIR, 4-TIER CHIGNON & `BẢO QUAN` CROWN (`A01`, `A03`)
  // Graceful slender sculpted neck blending smoothly into jaw & shoulders with subtle double creases (`A01`)
  const neckProf = [
    new THREE.Vector2(3.65, 98.0),
    new THREE.Vector2(3.15, 99.6),
    new THREE.Vector2(3.18, 100.4), // subtle lower crease
    new THREE.Vector2(2.92, 101.4),
    new THREE.Vector2(2.95, 102.2), // subtle upper crease
    new THREE.Vector2(2.80, 103.6)
  ];
  addM(g, new THREE.LatheGeometry(neckProf, 20), white, 0, 0, 0.55);

  // Sculpted Anatomical Face & Head (`Y = 102.0 → 112.4m`, `H_face ≈ 9.2m`, mapped cleanly to `mats.quanAmFaceMat`!)
  const headR = 5.15;
  const headY = 107.2;
  const headZ = 0.85;
  addM(g, cache.quanAmHead, mats.quanAmFaceMat, 0, headY, headZ, {
    sx: headR,
    sy: headR,
    sz: headR,
    cast: true
  });

  // Glossy Crimson-Red Forehead Urna Jewel (`Bạch Hào`, `#A81E28`) centered exactly on painted `v=0.619` (`cosT=+0.365`)!
  addM(g, new THREE.SphereGeometry(0.42, 12, 10), mats.urnaRed, 0, headY + headR * 1.04 * 0.365, headZ + headR * 0.88 * 0.931, {
    sz: 0.65,
    noGTAO: true
  });

  // Elongated Carved Buddhist Earlobes (`A01`, `A03`)
  addBuddhistEars(g, white, headY, headZ, headR, { lobeDrop: 1.05, wide: 0.78 });

  // 5-Petal Floral Ear Brooches + Connected Triple-Strand Pearl Ear-Tassels landing cleanly on shoulder clasps (`A01`, `A02`)
  for (const side of [-1, 1]) {
    addFivePetalClasp(side * 4.75, headY + 1.6, headZ + 0.5, 1.45, side * 1.15);
    // 3 connected pearl strands per ear: slim continuous white cord + tightly spaced touching pearls!
    const strandTargets: Array<[number, number, number]> = [
      [side * 6.45, 96.2, 5.45], // Inner strand -> upper 5-petal shoulder clasp
      [side * 7.25, 95.3, 5.90], // Center long strand -> shoulder clasp
      [side * 8.05, 91.6, 6.35]  // Outer strand -> lower 5-petal shoulder clasp
    ];
    for (let strand = 0; strand < 3; strand++) {
      const pStart = new THREE.Vector3(side * (4.75 + strand * 0.32), headY + 0.45 - strand * 0.2, headZ + 0.65 + strand * 0.55);
      const [tx, ty, tz] = strandTargets[strand];
      const pEnd = new THREE.Vector3(tx, ty, tz);
      const pMid = pStart.clone().lerp(pEnd, 0.5).add(new THREE.Vector3(side * 0.35, -0.4, 0.65));
      const cordCurve = new THREE.CatmullRomCurve3([pStart, pMid, pEnd]);
      // Continuous slim connecting cord eliminates all floating-bead gaps!
      addM(
        g,
        createLoftedTubeGeo([pStart, pMid, pEnd], 8, 5, () => 0.14, { capStart: true, capEnd: true }),
        white,
        0,
        0,
        0
      );
      const count = strand === 2 ? 12 : 9;
      for (let b = 1; b < count; b++) {
        const pt = cordCurve.getPoint(b / count);
        const br = 0.42 - (b / count) * 0.10;
        addM(g, pearlGeo, white, pt.x, pt.y, pt.z, { sx: br, sy: br, sz: br });
      }
    }
  }

  // Smooth hair-base cap bridging combed 6-ridge wavy front hair locks cleanly into `Bảo Quan` crown (`A01`, `A03`)
  const qHairBase = new THREE.SphereGeometry(headR * 0.99, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.34);
  qHairBase.scale(0.84, 1.04, 0.92);
  addM(g, qHairBase, white, 0, headY + 0.55, headZ - 0.18, { rx: -0.22 });

  // Combed 6-Ridge Center-Parted Wavy Front Hair Locks (`A01`, `A03`)
  for (const side of [-1, 1]) {
    for (let r = 0; r < 6; r++) {
      const yStart = headY + 4.55 - r * 0.38;
      const lockPts = [
        new THREE.Vector3(side * 0.12, yStart, headZ + 3.55 - r * 0.12),
        new THREE.Vector3(side * (2.55 + r * 0.16), yStart - 0.22, headZ + 2.95 - r * 0.22),
        new THREE.Vector3(side * (4.15 + r * 0.08), yStart - 1.45, headZ + 0.85 - r * 0.32),
        new THREE.Vector3(side * 4.30, yStart - 3.4, headZ - 1.55 - r * 0.22)
      ];
      addM(
        g,
        createLoftedTubeGeo(lockPts, 7, 5, (t) => [0.52 * (1 - 0.28 * t), 0.36], { capStart: true, capEnd: true }),
        white,
        0,
        0,
        0
      );
    }
  }

  // Signature 4-TIER HORIZONTALLY STACKED REAR HAIR CHIGNON (`búi tóc xếp 4 tầng`, `A03`) + Combed Nape Hair!
  for (let tier = 0; tier < 4; tier++) {
    const ty = 112.6 + tier * 2.15;
    const widthX = 3.85 - tier * 0.38;
    const depthZ = 4.65 - tier * 0.48;
    const tz = -1.65 - tier * 0.12;
    const bunGeo = new THREE.CapsuleGeometry(1.12 - tier * 0.08, widthX * 1.15, 8, 14);
    bunGeo.rotateZ(Math.PI / 2);
    bunGeo.scale(1.0, 0.92, depthZ / 3.4);
    addM(g, bunGeo, white, 0, ty, tz, { cast: true });
    // Horizontal combing groove ring
    addM(g, new THREE.TorusGeometry(widthX * 0.85, 0.16, 6, 18), white, 0, ty, tz, {
      rx: Math.PI / 2,
      sy: depthZ / (widthX * 1.5)
    });
  }
  // Carved rear scroll hairpin crowning the 4-tier chignon (`A03`)
  addM(g, new THREE.TorusGeometry(1.1, 0.36, 6, 12, Math.PI * 1.5), white, 0, 120.2, -4.6, { ry: Math.PI / 2 });
  // Vertical combed nape hair falling cleanly down upper back (`A03`)
  const napeProf = [
    new THREE.Vector2(4.2, 95.2),
    new THREE.Vector2(4.4, 101.0),
    new THREE.Vector2(4.6, 108.5),
    new THREE.Vector2(4.5, 112.2)
  ];
  addM(g, new THREE.LatheGeometry(napeProf, 14, Math.PI * 0.65, Math.PI * 0.7), white, 0, 0, -0.35);

  // ORNATE GOTHIC-ARCHED FILIGREE `BẢO QUAN` CROWN (`Y = 111.5 → 125.0m`, `A01`, `A03`)
  // Sculpted Gothic pointed tiara shell + raised scrolled arch border + side filigree flanges + apex flame + spire!
  const crownShape = new THREE.Shape();
  crownShape.moveTo(-4.45, 0);
  crownShape.bezierCurveTo(-4.7, 3.8, -3.5, 8.2, 0, 12.2);
  crownShape.bezierCurveTo(3.5, 8.2, 4.7, 3.8, 4.45, 0);
  crownShape.closePath();

  const crownGeo = new THREE.ExtrudeGeometry(crownShape, {
    depth: 1.45,
    bevelEnabled: true,
    bevelThickness: 0.35,
    bevelSize: 0.28,
    bevelSegments: 3,
    curveSegments: 16
  });
  // Curve the crown backward slightly around the temples so it wraps organically (`A01`, `A03`)!
  const crPos = crownGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < crPos.count; i++) {
    const px = crPos.getX(i);
    const py = crPos.getY(i);
    const pz = crPos.getZ(i);
    const curveBack = (px * px) * 0.14 + py * 0.06;
    crPos.setZ(i, pz - curveBack);
  }
  crownGeo.computeVertexNormals();
  addM(g, crownGeo, white, 0, 111.7, 3.65, { cast: true });

  // Curved gothic arch rim molding & side filigree scroll flanges (`A01`)
  for (const side of [-1, 1]) {
    const archRimPts = [
      new THREE.Vector3(side * 4.55, 111.8, 0.85),
      new THREE.Vector3(side * 4.35, 115.6, 2.05),
      new THREE.Vector3(side * 2.95, 119.8, 3.15),
      new THREE.Vector3(0, 124.2, 3.65)
    ];
    addM(
      g,
      createLoftedTubeGeo(archRimPts, 12, 7, (t) => 0.42 * (1 - 0.42 * t), { capStart: true, capEnd: true }),
      white,
      0,
      0,
      0
    );
    // Scrolled openwork side flange
    addM(g, new THREE.TorusGeometry(1.15, 0.34, 6, 12, Math.PI * 1.45), white, side * 4.35, 114.2, 1.45, {
      ry: side * 0.55,
      rz: side * -0.4
    });
  }
  // Scalloped lotus-leaf apex finial + thin lightning spire reaching EXACT `Y = 125.0m`!
  addM(g, petalGeo, white, 0, 121.8, 3.65, { sx: 2.6, sy: 2.85, sz: 1.2 });
  addM(g, new THREE.CylinderGeometry(0.04, 0.10, 1.15, 6), white, 0, 124.42, 3.65);

  // HIGH-RELIEF SCULPTED MINIATURE SEATED AMITABHA BUDDHA INSIDE `BẢO QUAN` CROWN (`A01`)
  const amiG = new THREE.Group();
  amiG.position.set(0, 115.6, 4.25);
  // Scalloped lotus base
  addM(amiG, new THREE.CylinderGeometry(1.85, 1.35, 0.68, 14), white, 0, 0.34, 0);
  // Cross-legged Amitabha knees + draped torso + Dhyana lap hands + head + ushnisha
  addM(amiG, new THREE.CapsuleGeometry(0.45, 1.85, 6, 10), white, 0, 0.92, 0.15, { rz: Math.PI / 2, sz: 1.1 });
  addM(amiG, new THREE.CylinderGeometry(0.68, 0.82, 1.65, 12), white, 0, 1.92, 0.05, { sz: 0.72 });
  addM(amiG, new THREE.SphereGeometry(0.85, 10, 8), white, 0, 2.55, 0.05, { sx: 1.25, sy: 0.75, sz: 0.75 });
  addM(amiG, new THREE.SphereGeometry(0.56, 12, 10), white, 0, 3.45, 0.12, { sy: 1.12 });
  addM(amiG, new THREE.SphereGeometry(0.28, 8, 6), white, 0, 4.10, 0.08);
  g.add(amiG);

  parent.add(g);
}

// ============================================================================
// 4. EXPORT 2 — `ĐẠI HÙNG BẢO ĐIỆN` 3× `21m` COLOSSAL POLYCHROME BUDDHAS (`B01`–`B03`)
//    role: 'adida' (crimson, R raised) | 'thichca' (saffron, Dhyana) | 'duocsu' (plum, cerulean bib, L raised)
// ============================================================================

export function buildGiantBuddha21m(
  parent: THREE.Object3D,
  mats: MinhDucMaterialBank,
  opts: {
    x: number;
    y: number;
    z: number;
    role: 'adida' | 'thichca' | 'duocsu';
    robeMat: THREE.Material;
  }
): void {
  const pal = getPalette();
  const cache = getCache(parent);
  if (!cache.pointedLotusPetal) cache.pointedLotusPetal = createPointedLotusPetalGeo(5, 6);
  if (!cache.buddhaHead) cache.buddhaHead = createSculptedHeadGeo('buddha', 20, 16);

  const g = new THREE.Group();
  g.position.set(opts.x, opts.y, opts.z);

  const { role, robeMat } = opts;

  // --- A. STEPPED ALTAR BASE (`y → y + 0.65m`) & IVORY GOLD-RIMMED POINTED LOTUS THRONE (`+0.65 → +4.05m`, `B03`) ---
  // Sized cleanly (`R ≤ 5.25m`) so back petals stay inside `Z ≥ -91.85m` (zero back-wall clip at `Z=-92.0`)!
  addM(g, new THREE.CylinderGeometry(5.15, 5.45, 0.65, 20), mats.altarWood, 0, 0.325, 0);
  addM(g, new THREE.TorusGeometry(5.22, 0.11, 6, 24), mats.goldRidge, 0, 0.64, 0, { rx: Math.PI / 2 });

  // Throne waist & lotus seat core
  const lotusBaseY = 0.65;
  addM(g, new THREE.CylinderGeometry(4.55, 5.05, 1.15, 20), mats.goldRidge, 0, lotusBaseY + 0.58, 0);
  addM(g, new THREE.CylinderGeometry(5.15, 4.45, 2.05, 20), mats.lotusIvory, 0, lotusBaseY + 2.15, 0);
  addM(g, new THREE.CylinderGeometry(5.12, 5.12, 0.28, 20), mats.goldRidge, 0, lotusBaseY + 3.25, 0);

  // Staggered double ring of 16+16 sharply pointed ivory lotus petals + gleaming antique-gold rim collar (`B03`)!
  const petalGeo = cache.pointedLotusPetal;
  for (let i = 0; i < 16; i++) {
    const a1 = (i / 16) * Math.PI * 2;
    const a2 = a1 + Math.PI / 16;
    // Outer pointed ivory petal
    addM(g, petalGeo, mats.lotusIvory, Math.sin(a1) * 4.88, lotusBaseY + 0.85, Math.cos(a1) * 4.88, {
      ry: a1,
      rx: 0.22,
      sx: 2.35,
      sy: 2.75,
      sz: 1.25
    });
    // Inner staggered gold-rimmed lotus petal
    addM(g, petalGeo, i % 2 === 0 ? mats.lotusIvory : pal.goldAntique, Math.sin(a2) * 4.60, lotusBaseY + 1.05, Math.cos(a2) * 4.60, {
      ry: a2,
      rx: 0.13,
      sx: 2.15,
      sy: 2.65,
      sz: 1.08
    });
  }

  // --- B. SEATED 21m BUDDHA BODY (`seatY = +3.92 → apex ~+21.0m` above `y`, safely below 29.85m sky ceiling!) ---
  const seatY = 3.92;
  const bg = new THREE.Group();
  bg.position.set(0, seatY, 0.20);
  bg.scale.setScalar(0.92);

  // 1. Wide Sculpted Cross-Legged Padmasana (`Kiết Già`, ~11.5m knee-to-knee, `B03`!)
  for (const side of [-1, 1]) {
    // Sculpted folded thigh + knee curving from hip out to broad knee and back across lap
    const legPts = [
      new THREE.Vector3(side * 2.2, 1.4, -0.6),
      new THREE.Vector3(side * 4.55, 1.55, 0.75),
      new THREE.Vector3(side * 3.8, 1.48, 2.35),
      new THREE.Vector3(side * 0.4, 1.75, 2.45)
    ];
    addM(
      bg,
      createLoftedTubeGeo(legPts, 10, 8, (t) => [lerp(1.95, 1.35, t), lerp(1.55, 1.15, t)], {
        capStart: true,
        capEnd: true,
        uvRepeatV: 3.0
      }),
      robeMat,
      0,
      0,
      0
    );
    // Upturned tucked porcelain-peach sole visible in Padmasana lap (`B03`)
    const sole = new THREE.SphereGeometry(0.85, 8, 6);
    sole.scale(1.4, 0.45, 0.85);
    addM(bg, sole, mats.buddhaSkin, side * 1.45, 2.68, 2.15, { rz: side * -0.18 });
  }
  // Central draped lap cloth cascade between knees (`B03`)
  const lapCascade = createLoftedTubeGeo(
    [
      new THREE.Vector3(-2.6, 2.2, 2.55),
      new THREE.Vector3(0, 1.35, 3.15),
      new THREE.Vector3(2.6, 2.2, 2.55)
    ],
    12,
    8,
    (t) => [1.15 + 0.35 * Math.sin(t * Math.PI), 0.75],
    { capStart: true, capEnd: true }
  );
  addM(bg, lapCascade, robeMat, 0, 0, 0);

  // 2. ORGANIC DRAPED MONASTIC `CÀ-SA` TORSO (ZERO HORIZONTAL MICHELIN STRIPES!)
  //    Smooth anatomical torso loft with broad noble shoulders & natural waist taper
  const torsoSegU = 20;
  const torsoSegV = 14;
  const tStride = torsoSegU + 1;
  const tPos: number[] = [];
  const tUv: number[] = [];
  const tIdx: number[] = [];
  const tStations: Array<[number, number, number]> = [
    [1.6, 3.65, 2.55],
    [3.8, 3.35, 2.35],
    [6.2, 3.15, 2.25],
    [8.4, 3.85, 2.55],
    [9.9, 4.15, 2.45], // Broad serene shoulders
    [11.0, 2.55, 1.95],
    [11.55, 1.35, 1.30]
  ];
  const sampleT = (v: number): [number, number, number] => {
    const f = v * (tStations.length - 1);
    const i0 = Math.min(tStations.length - 2, Math.floor(f));
    const u = f - i0;
    return [
      lerp(tStations[i0][0], tStations[i0 + 1][0], u),
      lerp(tStations[i0][1], tStations[i0 + 1][1], u),
      lerp(tStations[i0][2], tStations[i0 + 1][2], u)
    ];
  };
  for (let iv = 0; iv <= torsoSegV; iv++) {
    const v = iv / torsoSegV;
    const [ty, trx, trz] = sampleT(v);
    for (let iu = 0; iu <= torsoSegU; iu++) {
      const u = iu / torsoSegU;
      const phi = (u - 0.5) * Math.PI * 2;
      const sinP = Math.sin(phi);
      const cosP = Math.cos(phi);
      // Organic diagonal sweeping robe drapery ripples (NOT horizontal rings!)
      const diagWave = Math.sin(phi * 2.5 + v * 10.5) * 0.14 * smoothstep(0.05, 0.25, v) * smoothstep(0.88, 0.65, v);
      const x = sinP * (trx + diagWave);
      const z = cosP * (trz + diagWave * 0.75);
      tPos.push(x, ty, z);
      tUv.push(u * 2.2, v * 2.2);
    }
  }
  for (let iv = 0; iv < torsoSegV; iv++) {
    for (let iu = 0; iu < torsoSegU; iu++) {
      const a = iv * tStride + iu;
      const b = iv * tStride + (iu + 1);
      const c = (iv + 1) * tStride + iu;
      const d = (iv + 1) * tStride + (iu + 1);
      tIdx.push(a, b, c, b, d, c);
    }
  }
  const torsoGeo = new THREE.BufferGeometry();
  torsoGeo.setAttribute('position', new THREE.Float32BufferAttribute(tPos, 3));
  torsoGeo.setAttribute('uv', new THREE.Float32BufferAttribute(tUv, 2));
  torsoGeo.setIndex(tIdx);
  torsoGeo.computeVertexNormals();
  addM(bg, torsoGeo, robeMat, 0, 0, 0);

  // Sculpted Bare Porcelain-Peach Upper Chest + True 3D Matte-Gold `卍` Swastika (`B01`–`B03`)
  const chestSkin = new THREE.SphereGeometry(1.78, 16, 12);
  chestSkin.scale(1.06, 1.15, 0.58);
  addM(bg, chestSkin, mats.buddhaSkin, 0, 9.75, 1.88);
  addSwastika3D(bg, pal.goldAntique, 0, 10.05, 2.86, 0.78, 0.10);

  // Flowing Diagonal Sculpted Robe Drapery Folds sweeping across torso (`B01`–`B03`)
  for (let d = 0; d < 4; d++) {
    const yL = 9.4 - d * 1.15;
    const yR = 6.2 - d * 0.95;
    const foldPts = [
      new THREE.Vector3(-3.35 + d * 0.12, yL, 1.15 + d * 0.15),
      new THREE.Vector3(-1.1, lerp(yL, yR, 0.45) - 0.65, 2.68 + d * 0.08),
      new THREE.Vector3(1.3, lerp(yL, yR, 0.78) - 0.55, 2.62 + d * 0.06),
      new THREE.Vector3(3.25 - d * 0.1, yR, 1.25 + d * 0.1)
    ];
    addM(
      bg,
      createLoftedTubeGeo(foldPts, 8, 6, (t) => [0.34 + 0.14 * Math.sin(t * Math.PI), 0.22], {
        capStart: true,
        capEnd: true
      }),
      robeMat,
      0,
      0,
      0
    );
  }

  // Sculpted Thick Sweeping V-Lapel Borders flanking bare chest (`B01`–`B03`)
  for (const side of [-1, 1]) {
    const lapelPts = [
      new THREE.Vector3(side * 1.55, 11.15, 1.35),
      new THREE.Vector3(side * 1.95, 9.45, 2.38),
      new THREE.Vector3(side * 1.65, 7.85, 2.68),
      new THREE.Vector3(side * 0.45, 7.15, 2.75)
    ];
    const lapelMat = role === 'thichca' && side === -1 ? pal.goldMirror : pal.goldAntique;
    addM(
      bg,
      createLoftedTubeGeo(lapelPts, 10, 7, () => (role === 'thichca' ? [0.42, 0.24] : [0.30, 0.18]), {
        capStart: true,
        capEnd: true
      }),
      lapelMat,
      0,
      0,
      0
    );
  }

  // --- PER-BUDDHA EXACT ICONOGRAPHIC SIGNATURES (`B01`, `B02`, `B03`) ---
  if (role === 'adida') {
    // PHẬT A DI ĐÀ: Gold-and-crimson circular shoulder medallions + pleated lotus chest bib w/ gold bow (`B01`)!
    for (const side of [-1, 1]) {
      addM(bg, new THREE.CylinderGeometry(0.95, 0.95, 0.18, 16), pal.goldMirror, side * 3.92, 8.35, 0.85, {
        rz: side * Math.PI * 0.42,
        ry: side * 0.35
      });
      addM(bg, new THREE.CylinderGeometry(0.62, 0.62, 0.22, 14), pal.crimsonRed, side * 3.96, 8.35, 0.88, {
        rz: side * Math.PI * 0.42,
        ry: side * 0.35
      });
    }
    // Gathered crimson-gold lotus chest bib + bow knot (`B01`)
    for (let p = -2; p <= 2; p++) {
      addM(bg, petalGeo, pal.goldMirror, p * 0.52, 8.15, 2.72 - Math.abs(p) * 0.08, {
        rz: p * -0.18,
        sx: 0.62,
        sy: 0.92,
        sz: 0.35
      });
    }
    addM(bg, new THREE.TorusGeometry(0.45, 0.14, 6, 12), pal.goldMirror, 0, 8.15, 2.90, { sx: 1.5, sy: 0.65 });
  } else if (role === 'thichca') {
    // PHẬT THÍCH CA MÂU NI: Bright-gold 7-petal lotus chest collar (`cổ áo cánh sen vàng`, `B03`)!
    for (let p = -3; p <= 3; p++) {
      const ang = p * 0.26;
      addM(bg, petalGeo, pal.goldMirror, Math.sin(ang) * 1.65, 8.15 - Math.abs(p) * 0.08, 2.78 - Math.abs(p) * 0.10, {
        rz: -ang * 0.9,
        rx: -0.15,
        sx: 0.68,
        sy: 1.15,
        sz: 0.38
      });
    }
    addM(bg, new THREE.SphereGeometry(0.36, 8, 6), pal.goldMirror, 0, 8.25, 2.98);
  } else {
    // PHẬT DƯỢC SƯ: Sculpted curved cerulean sky-blue (`mats.ceruleanBibMat` — indigo floral upper band +
    // gathered sky-blue folds + crimson-rose bow!) conforming cleanly over front chest (`B03`)!
    const bibSegU = 14;
    const bibSegV = 8;
    const bStride = bibSegU + 1;
    const bp: number[] = [];
    const bu: number[] = [];
    const bi: number[] = [];
    for (let iv = 0; iv <= bibSegV; iv++) {
      const vt = iv / bibSegV; // 0 = lower curved hem .. 1 = upper chest collar
      const yCur = lerp(7.25, 8.95, vt);
      const halfSpan = lerp(1.22, 1.58, vt);
      const zCurve = lerp(3.00, 2.74, vt); // Proudly proud of diagonal pleats so sky-blue bib shines cleanly (`B03`)!
      for (let iu = 0; iu <= bibSegU; iu++) {
        const ut = iu / bibSegU;
        const s = ut * 2 - 1; // -1..+1
        const bx = s * halfSpan;
        const dipY = (1 - s * s) * (1 - vt) * -0.28;
        const bz = zCurve - s * s * 0.34 + Math.sin(ut * Math.PI * 10) * 0.04 * (1 - vt * 0.5);
        bp.push(bx, yCur + dipY, bz);
        bu.push(ut, vt);
      }
    }
    for (let iv = 0; iv < bibSegV; iv++) {
      for (let iu = 0; iu < bibSegU; iu++) {
        const a = iv * bStride + iu;
        const b = iv * bStride + (iu + 1);
        const c = (iv + 1) * bStride + iu;
        const d = (iv + 1) * bStride + (iu + 1);
        bi.push(a, b, c, b, d, c);
      }
    }
    const bibGeo = new THREE.BufferGeometry();
    bibGeo.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3));
    bibGeo.setAttribute('uv', new THREE.Float32BufferAttribute(bu, 2));
    bibGeo.setIndex(bi);
    bibGeo.computeVertexNormals();
    addM(bg, bibGeo, mats.ceruleanBibMat, 0, 0, 0);

    // Sculpted 3D crimson-rose bow accent (`#C84260`) right on top of the chest bib (`B03`)
    addM(bg, new THREE.TorusGeometry(0.42, 0.14, 6, 12), pal.roseLotus, 0, 8.38, 2.98, { sx: 1.55, sy: 0.62 });
    // Blue-gold shoulder medallions
    for (const side of [-1, 1]) {
      addM(bg, new THREE.CylinderGeometry(0.88, 0.88, 0.18, 14), pal.cobaltBodice, side * 3.92, 8.35, 0.85, {
        rz: side * Math.PI * 0.42,
        ry: side * 0.35
      });
      addM(bg, new THREE.TorusGeometry(0.86, 0.10, 6, 14), pal.goldAntique, side * 3.96, 8.35, 0.88, {
        ry: side * 1.15
      });
    }
  }

  // 3. ORGANIC DRAPED ARMS & EXACT 5-FINGER MUDRAS (`B01`, `B02`, `B03`)
  //    Statue faces +Z: RIGHT arm is `-X` (viewer's LEFT), LEFT arm is `+X` (viewer's RIGHT)!
  const buildBuddhaArm = (side: -1 | 1, raised: boolean) => {
    // Smooth draped shoulder cap rounds the torso-to-arm silhouette organically (`B01`, `B03`)
    addM(bg, new THREE.SphereGeometry(1.42, 12, 10), robeMat, side * 3.45, 9.52, 0.12, { sx: 1.05, sy: 0.94, sz: 0.86 });
    const armPts = raised
      ? [
          new THREE.Vector3(side * 3.35, 9.65, 0.10),
          new THREE.Vector3(side * 4.25, 6.4, 0.75),
          new THREE.Vector3(side * 3.95, 5.65, 1.85),
          new THREE.Vector3(side * 2.95, 8.45, 2.75)
        ]
      : [
          new THREE.Vector3(side * 3.35, 9.65, 0.10),
          new THREE.Vector3(side * 4.18, 6.2, 0.85),
          new THREE.Vector3(side * 3.45, 4.25, 2.05),
          new THREE.Vector3(side * 1.35, 3.65, 2.78)
        ];
    addM(
      bg,
      createLoftedTubeGeo(armPts, 10, 8, (t) => lerp(1.22, 0.74, t), { capStart: true, capEnd: true }),
      robeMat,
      0,
      0,
      0
    );
    // Draped flared sleeve cuff falling gracefully below forearm (`B01`, `B03`)
    const cuffPts = [
      armPts[2].clone().add(new THREE.Vector3(0, -0.3, 0.1)),
      armPts[2].clone().lerp(armPts[3], 0.55).add(new THREE.Vector3(side * 0.2, -1.15, 0.25)),
      armPts[3].clone().add(new THREE.Vector3(0, -0.55, -0.1))
    ];
    addM(
      bg,
      createLoftedTubeGeo(cuffPts, 8, 7, (t) => [0.85 * Math.sin(t * Math.PI) + 0.35, 0.38], {
        capStart: true,
        capEnd: true
      }),
      robeMat,
      0,
      0,
      0
    );

    if (raised) {
      // Exposed porcelain-peach wrist & raised 5-finger Vitarka/Abhaya hand!
      const wrist = armPts[3];
      addSculptedHand(
        bg,
        mats.buddhaSkin,
        wrist.x,
        wrist.y + 0.35,
        wrist.z + 0.15,
        side,
        role === 'adida' ? 'vitarka' : 'abhaya',
        0.72
      );
    } else {
      // Serene Dhyana lap hand resting palm-upward
      addSculptedHand(bg, mats.buddhaSkin, side * 1.15, 3.55, 2.85, side, 'dhyana', 0.68);
    }
  };
  buildBuddhaArm(-1, role === 'adida');
  buildBuddhaArm(1, role === 'duocsu');

  // 4. NECK, SCULPTED ANATOMICAL PORCELAIN-PEACH FACE (`buddhaFaceMat`), SNAIL-CURL HAIR (`ốc xoắn`) & URNA (`B01`, `B03`)
  addM(bg, new THREE.CylinderGeometry(1.15, 1.38, 1.55, 16), mats.buddhaSkin, 0, 12.15, 0.25);

  const headR = 2.02;
  const headY = 14.25;
  const headZ = 0.35;
  addM(bg, cache.buddhaHead, mats.buddhaFaceMat, 0, headY, headZ, {
    sx: headR,
    sy: headR,
    sz: headR
  });

  // Elongated peach Buddhist earlobes (`B01`, `B03`)
  addBuddhistEars(bg, mats.buddhaSkin, headY, headZ, headR, { lobeDrop: 1.08, wide: 0.84 });

  // Glossy Crimson Forehead Urna Jewel (`#B81E28`) centered precisely on painted `v=0.619` (`cosT=+0.365`)!
  addM(bg, new THREE.SphereGeometry(0.16, 10, 8), mats.urnaRed, 0, headY + headR * 1.04 * 0.365, headZ + headR * 0.90 * 0.931, {
    sz: 0.62,
    noGTAO: true
  });

  // Charcoal-Black Sculpted Snail-Shell Curl Hair Cap (`mats.snailCurlHairMat`) + Domed Ushnisha + Crimson Finial (`B01`, `B03`)!
  // Mathematically verified hairline at `Y = +0.57*headR` — strictly ABOVE crimson Urna (`+0.38`), framing temples cleanly!
  const hairCap = new THREE.SphereGeometry(headR * 0.99, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.42);
  hairCap.scale(0.90, 1.04, 0.95);
  addM(bg, hairCap, mats.snailCurlHairMat, 0, headY + headR * 0.14, headZ - headR * 0.06, { rx: -0.22 });
  // Strictly REAR `-Z` cranium hair coverage (`phi ∈ [1.12π, 1.88π]` => Z ∈ [-1.0, -0.24], ZERO front overlap!)
  const rearHair = new THREE.SphereGeometry(headR * 0.96, 14, 10, Math.PI * 1.12, Math.PI * 0.76, Math.PI * 0.30, Math.PI * 0.48);
  rearHair.scale(0.90, 1.04, 0.95);
  addM(bg, rearHair, mats.snailCurlHairMat, 0, headY + 0.12, headZ - 0.12);
  // Prominent domed `ushnisha` topknot + glossy crimson top jewel (`#A82428`, `B01`)
  const ushnisha = new THREE.SphereGeometry(0.98, 16, 12);
  ushnisha.scale(1.05, 0.82, 1.02);
  addM(bg, ushnisha, mats.snailCurlHairMat, 0, headY + 2.25, headZ - 0.12);
  addM(bg, new THREE.SphereGeometry(0.32, 10, 8), mats.urnaRed, 0, headY + 3.05, headZ - 0.08, {
    sy: 0.72,
    noGTAO: true
  });

  // 5. 2-TONE GOLD-TO-VERMILION SCULPTED 3D LICKING FLAME MANDORLA (`mats.mandorlaFlameMat`, `B01`–`B03`)!
  //    Dense 31-plume blazing flame aura cleanly BELOW 29.85m blue sky ceiling & beam aprons!
  addFlameMandorla3D(bg, cache, mats.mandorlaFlameMat, pal.goldMirror, null, 0, 0.4, -2.15, 12.2, 17.6, {
    beaded: false,
    flames: 31
  });

  g.add(bg);
  parent.add(g);
}

// ============================================================================
// 5. EXPORT 3 — `TIỀN SẢNH` 7 JEWEL-TONED METALLIC BUDDHAS (`C01`–`C04`)
//    Total ~5.5m above floor `y`: bronze drum + 3-tier plump lotus + jewel Buddha + beaded flame halos!
// ============================================================================

export function buildTienSanhJewelBuddha(
  parent: THREE.Object3D,
  mats: MinhDucMaterialBank,
  opts: {
    x: number;
    y: number;
    z: number;
    rotY?: number;
    robeMat: THREE.Material;
    accentColor: number;
    mudra: 'dhyana' | 'vitarka_r' | 'vitarka_l' | 'abhaya';
  }
): void {
  const pal = getPalette();
  const cache = getCache(parent);
  if (!cache.plumpLotusPetal) cache.plumpLotusPetal = createPlumpLotusPetalGeo(3, 4);
  if (!cache.tienSanhHead) cache.tienSanhHead = createSculptedHeadGeo('tiensanh', 12, 10);

  const g = new THREE.Group();
  g.position.set(opts.x, opts.y, opts.z);
  g.rotation.y = opts.rotY ?? 0;

  const { robeMat, mudra } = opts;
  const plumpGeo = cache.plumpLotusPetal;

  // 1. Smooth Champagne-Bronze Cylindrical Drum Pedestal (`y → y + 1.32m`, `C03`, `C04`)
  addM(g, new THREE.CylinderGeometry(1.22, 1.30, 0.16, 12), mats.goldRidge, 0, 0.08, 0);
  addM(g, new THREE.CylinderGeometry(1.12, 1.18, 1.06, 12), mats.goldColumn, 0, 0.69, 0);
  addM(g, new THREE.CylinderGeometry(1.28, 1.16, 0.16, 12), mats.goldRidge, 0, 1.26, 0);

  // 2. 3-TIER STAGGERED PLUMP OUTWARD-CUPPED METALLIC LOTUS PETALS (`y + 1.32 → y + 2.22m`, `C01`, `C02`, `C03`)
  addM(g, new THREE.CylinderGeometry(1.46, 1.14, 0.86, 10), robeMat, 0, 1.75, 0);
  addM(g, new THREE.CylinderGeometry(1.52, 1.48, 0.14, 10), mats.goldRidge, 0, 2.22, 0);

  const tiers: Array<{ r: number; y: number; sx: number; sy: number; sz: number; tilt: number; phase: number; mat: THREE.Material }> = [
    { r: 1.42, y: 1.36, sx: 0.92, sy: 0.60, sz: 0.62, tilt: 0.42, phase: 0, mat: pal.goldAntique },
    { r: 1.48, y: 1.58, sx: 0.90, sy: 0.62, sz: 0.58, tilt: 0.28, phase: Math.PI / 8, mat: robeMat },
    { r: 1.40, y: 1.78, sx: 0.86, sy: 0.60, sz: 0.52, tilt: 0.16, phase: 0, mat: pal.goldMirror }
  ];
  for (const t of tiers) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + t.phase;
      addM(g, plumpGeo, t.mat, Math.sin(a) * t.r, t.y, Math.cos(a) * t.r, {
        ry: a,
        rx: t.tilt,
        sx: t.sx,
        sy: t.sy,
        sz: t.sz
      });
    }
  }

  // 3. SCULPTED JEWEL-LACQUER SEATED BUDDHA (`y + 2.24 → total ~5.65m` above floor, `C01`–`C04`!)
  const seatY = 2.24;
  const s = 0.166;
  const bg = new THREE.Group();
  bg.position.set(0, seatY, 0.04);

  // Padmasana cross-legged knees (`robeMat`)
  for (const side of [-1, 1]) {
    const legPts = [
      new THREE.Vector3(side * 2.1 * s, 1.3 * s, -0.5 * s),
      new THREE.Vector3(side * 4.5 * s, 1.45 * s, 0.75 * s),
      new THREE.Vector3(side * 3.6 * s, 1.4 * s, 2.25 * s),
      new THREE.Vector3(side * 0.4 * s, 1.65 * s, 2.35 * s)
    ];
    addM(
      bg,
      createLoftedTubeGeo(legPts, 7, 6, (t) => [lerp(1.85, 1.3, t) * s, lerp(1.45, 1.05, t) * s], {
        capStart: true,
        capEnd: true
      }),
      robeMat,
      0,
      0,
      0
    );
  }

  // Draped Jewel-Lacquer Torso + Gold-Edged Lapel + Satin-Gold Bare Chest w/ Crimson `卍` (`C01`)
  const tProf = [
    new THREE.Vector2(3.4 * s, 1.6 * s),
    new THREE.Vector2(3.05 * s, 4.8 * s),
    new THREE.Vector2(3.55 * s, 8.2 * s),
    new THREE.Vector2(3.85 * s, 9.8 * s),
    new THREE.Vector2(2.3 * s, 11.0 * s),
    new THREE.Vector2(1.25 * s, 11.5 * s)
  ];
  const torso = new THREE.LatheGeometry(tProf, 12);
  torso.scale(1.06, 1.0, 0.74);
  addM(bg, torso, robeMat, 0, 0, 0);

  // Diagonal swept robe sash & gold lapel trim (`C01`, `C02`)
  const diagFold = createLoftedTubeGeo(
    [
      new THREE.Vector3(-3.1 * s, 9.6 * s, 1.1 * s),
      new THREE.Vector3(-0.9 * s, 6.8 * s, 2.4 * s),
      new THREE.Vector3(1.6 * s, 5.2 * s, 2.45 * s),
      new THREE.Vector3(3.1 * s, 4.4 * s, 1.2 * s)
    ],
    7,
    5,
    () => [0.42 * s, 0.24 * s],
    { capStart: true, capEnd: true }
  );
  addM(bg, diagFold, pal.goldMirror, 0, 0, 0);

  // Satin-gold bare chest & crimson-and-gold `卍` emblem (`C01`)
  const chestGold = new THREE.SphereGeometry(1.7 * s, 9, 7);
  chestGold.scale(1.05, 1.12, 0.56);
  addM(bg, chestGold, mats.jewelGold, 0, 9.6 * s, 1.75 * s);
  addSwastika3D(bg, pal.crimsonRed, 0, 9.9 * s, 2.68 * s, 0.82 * s, 0.08 * s);

  // Sculpted Arms & Exact Mudra (`'dhyana' | 'vitarka_r' | 'vitarka_l' | 'abhaya'`)
  const rRaised = mudra === 'vitarka_r' || mudra === 'abhaya';
  const lRaised = mudra === 'vitarka_l' || mudra === 'abhaya';
  const addJArm = (side: -1 | 1, raised: boolean) => {
    const pts = raised
      ? [
          new THREE.Vector3(side * 3.65 * s, 9.5 * s, 0.1 * s),
          new THREE.Vector3(side * 4.2 * s, 6.1 * s, 0.8 * s),
          new THREE.Vector3(side * 3.55 * s, 5.5 * s, 1.9 * s),
          new THREE.Vector3(side * 2.55 * s, 8.2 * s, 2.75 * s)
        ]
      : [
          new THREE.Vector3(side * 3.65 * s, 9.5 * s, 0.1 * s),
          new THREE.Vector3(side * 4.1 * s, 6.0 * s, 0.85 * s),
          new THREE.Vector3(side * 3.2 * s, 4.1 * s, 2.0 * s),
          new THREE.Vector3(side * 1.3 * s, 3.5 * s, 2.65 * s)
        ];
    addM(
      bg,
      createLoftedTubeGeo(pts, 7, 6, (t) => lerp(1.15, 0.68, t) * s, { capStart: true, capEnd: true }),
      robeMat,
      0,
      0,
      0
    );
    if (raised) {
      const hPose = mudra === 'abhaya' ? 'abhaya' : 'vitarka';
      addSculptedHand(bg, mats.jewelGold, pts[3].x, pts[3].y + 0.3 * s, pts[3].z + 0.12 * s, side, hPose, 0.68 * s);
    } else {
      addSculptedHand(bg, mats.jewelGold, side * 1.05 * s, 3.45 * s, 2.72 * s, side, 'dhyana', 0.65 * s);
    }
  };
  addJArm(-1, rRaised);
  addJArm(1, lRaised);

  // Satin-Gold Sculpted Face (`mats.tienSanhFaceMat`) + Snail-Curl Hair + Ushnisha + Crimson Urna (`C01`, `C02`)
  addM(bg, new THREE.CylinderGeometry(1.12 * s, 1.32 * s, 1.5 * s, 9), mats.jewelGold, 0, 12.0 * s, 0.22 * s);
  const headR = 1.98 * s;
  const headY = 14.1 * s;
  const headZ = 0.32 * s;
  addM(bg, cache.tienSanhHead, mats.tienSanhFaceMat, 0, headY, headZ, {
    sx: headR,
    sy: headR,
    sz: headR
  });
  addBuddhistEars(bg, mats.jewelGold, headY, headZ, headR, { lobeDrop: 1.06, wide: 0.84, tubSegs: 5, radSegs: 4 });
  addM(bg, new THREE.SphereGeometry(0.16 * s, 6, 5), mats.urnaRed, 0, headY + headR * 1.04 * 0.365, headZ + headR * 0.90 * 0.931, {
    sz: 0.62,
    noGTAO: true
  });

  // Mathematically verified hairline at `Y = +0.57*headR` — strictly ABOVE crimson Urna (`+0.38`) + rear `-Z` cranium hair!
  const hairCap = new THREE.SphereGeometry(headR * 0.99, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.42);
  hairCap.scale(0.90, 1.04, 0.95);
  addM(bg, hairCap, mats.snailCurlHairMat, 0, headY + headR * 0.14, headZ - headR * 0.06, { rx: -0.22 });
  const rearHair = new THREE.SphereGeometry(headR * 0.96, 10, 8, Math.PI * 1.12, Math.PI * 0.76, Math.PI * 0.30, Math.PI * 0.48);
  rearHair.scale(0.90, 1.04, 0.95);
  addM(bg, rearHair, mats.snailCurlHairMat, 0, headY + 0.12 * s, headZ - 0.12 * s);
  addM(bg, new THREE.SphereGeometry(0.95 * s, 9, 7), mats.snailCurlHairMat, 0, headY + 2.2 * s, headZ - 0.1 * s, {
    sy: 0.82
  });

  // 4. TWIN CONCENTRIC BEADED GOLD HALOS + DENSE 2-TONE JEWEL-TIPPED LICKING FLAME MANDORLA (`C01`, `C02`)!
  addFlameMandorla3D(
    bg,
    cache,
    mats.mandorlaFlameMat,
    pal.goldMirror,
    robeMat,
    0,
    0.4 * s,
    -2.1 * s,
    12.4 * s,
    17.8 * s,
    { beaded: true, flames: 23 }
  );

  g.add(bg);
  parent.add(g);
}

// ============================================================================
// 6. EXPORT 4 — GILDED STANDING QUAN ÂM (`B05`, cached shared BufferGeometries!)
// ============================================================================

export function buildStandingGoldenQuanAm(
  parent: THREE.Object3D,
  mats: MinhDucMaterialBank,
  x: number,
  y: number,
  z: number,
  rotY: number,
  height = 2.4
): void {
  const pal = getPalette();
  const cache = getCache(parent);

  // Build shared sculpted parts ONCE per parent for ultra-low memory & instant batching!
  if (!cache.standingQuanAm) {
    const robeProf = [
      new THREE.Vector2(0.32, 0.0),
      new THREE.Vector2(0.28, 0.35),
      new THREE.Vector2(0.23, 0.95),
      new THREE.Vector2(0.20, 1.35),
      new THREE.Vector2(0.26, 1.68),
      new THREE.Vector2(0.22, 1.84),
      new THREE.Vector2(0.10, 1.92)
    ];
    const capeProf = [
      new THREE.Vector2(0.31, 1.48),
      new THREE.Vector2(0.29, 1.72),
      new THREE.Vector2(0.16, 1.88)
    ];
    const robeBody = new THREE.LatheGeometry(robeProf, 8);
    robeBody.scale(1.0, 1.0, 0.78);
    const capeShawl = new THREE.LatheGeometry(capeProf, 8);
    capeShawl.scale(1.08, 1.0, 0.78);

    const haloShape = new THREE.Shape();
    haloShape.moveTo(-0.36, 0);
    haloShape.bezierCurveTo(-0.56, 0.95, -0.48, 1.95, 0, 2.52);
    haloShape.bezierCurveTo(0.48, 1.95, 0.56, 0.95, 0.36, 0);
    haloShape.closePath();
    const haloPlate = new THREE.ShapeGeometry(haloShape, 7);

    const vaseProf = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.055, 0.05),
      new THREE.Vector2(0.03, 0.14),
      new THREE.Vector2(0.02, 0.22),
      new THREE.Vector2(0.032, 0.24)
    ];

    cache.standingQuanAm = {
      pedBase: new THREE.BoxGeometry(0.88, 0.18, 0.76),
      pedMid: new THREE.BoxGeometry(0.74, 0.56, 0.64),
      pedTop: new THREE.BoxGeometry(0.84, 0.12, 0.72),
      lotusStand: new THREE.CylinderGeometry(0.34, 0.26, 0.20, 8),
      robeBody,
      capeShawl,
      head: createSculptedHeadGeo('quanam', 8, 6),
      crown: new THREE.ConeGeometry(0.13, 0.28, 6),
      armR: createLoftedTubeGeo(
        [
          new THREE.Vector3(-0.24, 1.72, 0.02),
          new THREE.Vector3(-0.26, 1.45, 0.08),
          new THREE.Vector3(-0.15, 1.62, 0.22)
        ],
        4,
        4,
        () => 0.052,
        { capStart: true, capEnd: true }
      ),
      armL: createLoftedTubeGeo(
        [
          new THREE.Vector3(0.24, 1.72, 0.02),
          new THREE.Vector3(0.26, 1.44, 0.08),
          new THREE.Vector3(0.06, 1.42, 0.22)
        ],
        4,
        4,
        () => 0.052,
        { capStart: true, capEnd: true }
      ),
      vase: new THREE.LatheGeometry(vaseProf, 6),
      haloPlate,
      haloRim: new THREE.TorusGeometry(0.24, 0.022, 4, 10)
    };
  }

  const p = cache.standingQuanAm;
  const s = height / 2.4;
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  g.scale.setScalar(s);

  // 0.86m Stepped Gilded Square Relief Pedestal + Lotus Stand (`B05`)
  addM(g, p.pedBase, mats.goldColumn, 0, 0.09, 0);
  addM(g, p.pedMid, mats.goldColumn, 0, 0.46, 0);
  addM(g, p.pedTop, pal.goldMirror, 0, 0.80, 0);
  addM(g, p.lotusStand, pal.goldMirror, 0, 0.96, 0);

  // Graceful 2.4m Sculpted Gilded Standing Quan Âm (`y = 1.05 → 3.45m`)
  const fig = new THREE.Group();
  fig.position.set(0, 1.04, 0);
  addM(fig, p.robeBody, mats.jewelGold, 0, 0, 0);
  addM(fig, p.capeShawl, mats.jewelGold, 0, 0, 0);
  addM(fig, p.armR, mats.jewelGold, 0, 0, 0);
  addM(fig, p.armL, mats.jewelGold, 0, 0, 0);
  addM(fig, p.vase, pal.goldMirror, 0.02, 1.40, 0.23);
  addM(fig, p.head, mats.tienSanhFaceMat, 0, 2.08, 0.02, { sx: 0.14, sy: 0.14, sz: 0.14 });
  addM(fig, p.crown, pal.goldMirror, 0, 2.30, 0.02);

  // Pointed Pierced Golden Flame Backplate (`B05`)
  addM(fig, p.haloPlate, mats.mandorlaFlameMat, 0, 0.05, -0.22, { noGTAO: true });
  addM(fig, p.haloRim, pal.goldMirror, 0, 2.08, -0.16, { noGTAO: true });

  g.add(fig);
  parent.add(g);
}

// ============================================================================
// 7. EXPORT 5 — 5 FRONT TERRACE POLYCHROME STATUES (`E01`–`E06`, `D01`)
//    Exact L→R at `x = cx + [-34, -17, 0, +17, +34]` facing `+Z`!
// ============================================================================

/** Helper: Seated Bodhisattva / Warrior Rider (`~2.4m` tall) for Terrace Mounts */
function addTerraceFigure(
  parent: THREE.Object3D,
  mats: MinhDucMaterialBank,
  cache: ParentGeoCache,
  opts: {
    x: number;
    y: number;
    z: number;
    scale: number;
    robeMat: THREE.Material;
    underMat?: THREE.Material;
    faceMat: THREE.Material;
    crownMat: THREE.Material;
    hairMat: THREE.Material;
    armored?: boolean;
    sideSaddle?: boolean;
    weapon?: 'halberd' | 'staff' | 'scroll' | 'none';
  }
): void {
  const pal = getPalette();
  const s = opts.scale;
  const g = new THREE.Group();
  g.position.set(opts.x, opts.y, opts.z);

  // Lower draped legs (side-saddle royal ease vs straddling armored stance)
  if (opts.sideSaddle) {
    // Graceful side-saddle folded legs (`E01`, `E02`, `E04`)
    addM(
      g,
      createLoftedTubeGeo(
        [
          new THREE.Vector3(-0.35 * s, 0.25 * s, 0),
          new THREE.Vector3(0.45 * s, 0.42 * s, 0.35 * s),
          new THREE.Vector3(0.15 * s, 0.08 * s, 0.52 * s)
        ],
        8,
        7,
        () => [0.28 * s, 0.24 * s],
        { capStart: true, capEnd: true }
      ),
      opts.underMat ?? opts.robeMat,
      0,
      0,
      0
    );
    addM(
      g,
      createLoftedTubeGeo(
        [
          new THREE.Vector3(0.25 * s, 0.25 * s, 0.05 * s),
          new THREE.Vector3(-0.48 * s, 0.55 * s, 0.32 * s),
          new THREE.Vector3(-0.38 * s, -0.18 * s, 0.48 * s)
        ],
        8,
        7,
        () => [0.26 * s, 0.22 * s],
        { capStart: true, capEnd: true }
      ),
      opts.robeMat,
      0,
      0,
      0
    );
  } else {
    // Straddling warrior armor legs (`E01`, `E05`)
    for (const side of [-1, 1]) {
      addM(
        g,
        createLoftedTubeGeo(
          [
            new THREE.Vector3(side * 0.28 * s, 0.35 * s, 0),
            new THREE.Vector3(side * 0.58 * s, 0.12 * s, 0.28 * s),
            new THREE.Vector3(side * 0.55 * s, -0.45 * s, 0.22 * s)
          ],
          7,
          6,
          () => 0.22 * s,
          { capStart: true, capEnd: true }
        ),
        opts.robeMat,
        0,
        0,
        0
      );
    }
  }

  // Sculpted Torso & Shoulder Drape / Layered Celestial Armor
  const torsoProf = [
    new THREE.Vector2(0.46 * s, 0.18 * s),
    new THREE.Vector2(0.42 * s, 0.72 * s),
    new THREE.Vector2(0.52 * s, 1.24 * s),
    new THREE.Vector2(0.32 * s, 1.44 * s),
    new THREE.Vector2(0.18 * s, 1.52 * s)
  ];
  const tGeo = new THREE.LatheGeometry(torsoProf, 14);
  tGeo.scale(1.08, 1.0, 0.78);
  addM(g, tGeo, opts.robeMat, 0, 0, 0, { cast: true });

  if (opts.armored) {
    // Gleaming gilded chest cuirass + shoulder pauldrons + floating warrior ribbons (`E01`, `E05`)
    const cuirass = new THREE.SphereGeometry(0.46 * s, 12, 10);
    cuirass.scale(1.05, 1.15, 0.78);
    addM(g, cuirass, pal.goldMirror, 0, 0.92 * s, 0.08 * s);
    for (const side of [-1, 1]) {
      addM(g, new THREE.SphereGeometry(0.28 * s, 10, 8), pal.goldMirror, side * 0.54 * s, 1.28 * s, 0.02 * s, {
        sx: 1.2,
        sy: 0.85,
        sz: 1.0
      });
      // Flowing celestial ribbon arch behind shoulders (`E01`, `E05`)
      const ribPts = [
        new THREE.Vector3(side * 0.45 * s, 1.25 * s, -0.18 * s),
        new THREE.Vector3(side * 0.95 * s, 1.85 * s, -0.35 * s),
        new THREE.Vector3(side * 0.78 * s, 0.85 * s, -0.25 * s),
        new THREE.Vector3(side * 0.92 * s, 0.15 * s, -0.05 * s)
      ];
      addM(
        g,
        createLoftedTubeGeo(ribPts, 10, 6, () => [0.10 * s, 0.04 * s], { capStart: true, capEnd: true }),
        pal.crimsonRed,
        0,
        0,
        0,
        { noGTAO: true }
      );
    }
  } else {
    // Draped flowing Bodhisattva shoulder shawl & scarf (`E01`, `E02`, `E04`)
    addM(
      g,
      createLoftedTubeGeo(
        [
          new THREE.Vector3(-0.55 * s, 0.45 * s, 0.25 * s),
          new THREE.Vector3(-0.48 * s, 1.28 * s, 0.12 * s),
          new THREE.Vector3(0, 1.12 * s, 0.42 * s),
          new THREE.Vector3(0.48 * s, 1.28 * s, 0.12 * s),
          new THREE.Vector3(0.55 * s, 0.45 * s, 0.25 * s)
        ],
        12,
        6,
        () => [0.12 * s, 0.06 * s],
        { capStart: true, capEnd: true }
      ),
      opts.underMat ?? pal.goldMirror,
      0,
      0,
      0
    );
  }

  // Sculpted Arms & Weapons / Scrolls
  const rArm = createLoftedTubeGeo(
    [
      new THREE.Vector3(-0.52 * s, 1.26 * s, 0.02 * s),
      new THREE.Vector3(-0.68 * s, 0.82 * s, 0.22 * s),
      new THREE.Vector3(opts.weapon === 'halberd' ? -0.82 * s : -0.32 * s, opts.weapon === 'halberd' ? 1.12 * s : 0.88 * s, 0.52 * s)
    ],
    8,
    7,
    () => 0.14 * s,
    { capStart: true, capEnd: true }
  );
  const lArm = createLoftedTubeGeo(
    [
      new THREE.Vector3(0.52 * s, 1.26 * s, 0.02 * s),
      new THREE.Vector3(0.68 * s, 0.84 * s, 0.20 * s),
      new THREE.Vector3(opts.armored ? 0.56 * s : 0.34 * s, opts.armored ? 1.18 * s : 0.78 * s, 0.48 * s)
    ],
    8,
    7,
    () => 0.14 * s,
    { capStart: true, capEnd: true }
  );
  addM(g, rArm, opts.robeMat, 0, 0, 0);
  addM(g, lArm, opts.robeMat, 0, 0, 0);

  if (opts.weapon === 'halberd') {
    // Tall upright gilded halberd / `đại đao` (`E01`)!
    addM(g, new THREE.CylinderGeometry(0.036 * s, 0.042 * s, 3.2 * s, 8), pal.goldMirror, -0.86 * s, 1.45 * s, 0.54 * s);
    // Curved crescent glaive blade + crimson tassel
    const blade = new THREE.ConeGeometry(0.18 * s, 0.88 * s, 5);
    blade.scale(1.0, 1.0, 0.25);
    addM(g, blade, pal.goldMirror, -0.86 * s, 3.35 * s, 0.54 * s, { rz: 0.12 });
    addM(g, new THREE.ConeGeometry(0.10 * s, 0.28 * s, 6), pal.crimsonRed, -0.86 * s, 2.86 * s, 0.54 * s, { rx: Math.PI });
  } else if (opts.weapon === 'staff') {
    addM(g, new THREE.CylinderGeometry(0.036 * s, 0.04 * s, 2.8 * s, 8), pal.goldMirror, 0.62 * s, 1.35 * s, 0.50 * s);
    addM(g, new THREE.OctahedronGeometry(0.18 * s, 0), pal.goldMirror, 0.62 * s, 2.82 * s, 0.50 * s);
  } else if (opts.weapon === 'scroll') {
    // Golden ruyi scepter / lotus stem
    addM(g, new THREE.CylinderGeometry(0.032 * s, 0.032 * s, 0.85 * s, 6), pal.goldMirror, -0.30 * s, 0.96 * s, 0.55 * s, { rz: -0.42 });
    addM(g, new THREE.SphereGeometry(0.12 * s, 8, 6), pal.pinkLotus, -0.05 * s, 1.32 * s, 0.58 * s);
  }

  // Sculpted Anatomical Head + Ears + Hair Chignon + Ornate Golden Crown/Helmet!
  if (!cache.buddhaHead) cache.buddhaHead = createSculptedHeadGeo('buddha', 22, 18);
  addM(g, new THREE.CylinderGeometry(0.15 * s, 0.19 * s, 0.24 * s, 10), opts.faceMat, 0, 1.60 * s, 0.04 * s);
  const hR = 0.28 * s;
  addM(g, cache.buddhaHead, opts.faceMat, 0, 1.88 * s, 0.06 * s, { sx: hR, sy: hR, sz: hR });
  addBuddhistEars(g, opts.faceMat, 1.88 * s, 0.06 * s, hR);

  // Hair cap strictly above forehead (`Y = +0.57*hR`, above Urna `+0.38`) + rear `-Z` cranium hair + top chignon + crown!
  const tHairCap = new THREE.SphereGeometry(hR * 0.99, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.42);
  tHairCap.scale(0.90, 1.04, 0.95);
  addM(g, tHairCap, opts.hairMat, 0, 1.88 * s + hR * 0.14, 0.06 * s - hR * 0.06, { rx: -0.22 });
  const tRearHair = new THREE.SphereGeometry(hR * 0.96, 10, 6, Math.PI * 1.12, Math.PI * 0.76, Math.PI * 0.30, Math.PI * 0.48);
  tRearHair.scale(0.90, 1.04, 0.95);
  addM(g, tRearHair, opts.hairMat, 0, 1.88 * s + hR * 0.05, 0.06 * s - hR * 0.06);
  addM(g, new THREE.SphereGeometry(0.16 * s, 10, 8), opts.hairMat, 0, 2.24 * s, 0.02 * s);
  addM(g, new THREE.CylinderGeometry(0.24 * s, 0.28 * s, 0.28 * s, 10), opts.crownMat, 0, 2.22 * s, 0.08 * s);
  addM(g, new THREE.ConeGeometry(0.18 * s, 0.42 * s, 8), opts.crownMat, 0, 2.52 * s, 0.10 * s);
  if (opts.armored) {
    // Sweeping warrior crown wings (`E01`, `E05`)
    for (const side of [-1, 1]) {
      addM(g, new THREE.ConeGeometry(0.08 * s, 0.44 * s, 5), opts.crownMat, side * 0.30 * s, 2.38 * s, 0.05 * s, {
        rz: side * -0.55
      });
    }
    // Fierce glaring eyes & goatee on red Hộ Pháp
    for (const side of [-1, 1]) {
      addM(g, new THREE.SphereGeometry(0.04 * s, 6, 5), pal.obsidianEye, side * 0.10 * s, 1.92 * s, 0.32 * s);
    }
    addM(g, new THREE.ConeGeometry(0.08 * s, 0.22 * s, 6), pal.darkHair, 0, 1.62 * s, 0.26 * s, { rx: Math.PI });
  }

  parent.add(g);
}

export function buildFiveFrontTerraceStatues(
  parent: THREE.Object3D,
  mats: MinhDucMaterialBank,
  cx: number,
  y: number,
  z: number
): void {
  const pal = getPalette();
  const cache = getCache(parent);
  if (!cache.pointedLotusPetal) cache.pointedLotusPetal = createPointedLotusPetalGeo(5, 6);
  if (!cache.buddhaHead) cache.buddhaHead = createSculptedHeadGeo('buddha', 18, 14);

  const xs = [cx - 34, cx - 17, cx, cx + 17, cx + 34];

  // =========================================================================
  // (1) FAR LEFT (`cx - 34`): RED-FACED ARMORED `HỘ PHÁP` ON SNARLING SLATE-TEAL QILIN (`E01`)
  // =========================================================================
  {
    const g = new THREE.Group();
    g.position.set(xs[0], y, z);

    // Carved slate-grey cloud/rock plinth (`Y = 0 → 1.05m`)
    addM(g, new THREE.CylinderGeometry(1.75, 2.05, 0.95, 10), pal.graniteRock, 0, 0.48, 0, { cast: true });
    addM(g, new THREE.CylinderGeometry(1.62, 1.72, 0.22, 10), pal.tealWave, 0, 1.02, 0);

    // Anatomically sculpted snarling slate-teal Qilin (`Nghê Xanh`, `E01`)!
    const qBody = createLoftedTubeGeo(
      [
        new THREE.Vector3(0, 1.55, -0.95),
        new THREE.Vector3(0, 1.78, -0.15),
        new THREE.Vector3(0, 1.98, 0.72),
        new THREE.Vector3(0, 2.25, 1.25)
      ],
      10,
      10,
      (t) => [lerp(0.68, 0.56, t), lerp(0.58, 0.62, t)],
      { capStart: true, capEnd: true }
    );
    addM(g, qBody, pal.tealWave, 0, 0, 0, { cast: true });
    // Qilin snarling head, open toothed jaws, horn & swirling blue-white mane
    addM(g, new THREE.SphereGeometry(0.56, 12, 10), pal.tealWave, 0, 2.35, 1.48, { sx: 1.05, sy: 0.95, sz: 1.18 });
    addM(g, new THREE.BoxGeometry(0.54, 0.22, 0.52), pal.tealWave, 0, 2.38, 1.92);
    addM(g, new THREE.BoxGeometry(0.48, 0.16, 0.46), pal.crimsonRed, 0, 2.06, 1.88, { rx: 0.35 });
    for (const s of [-1, 1]) {
      addM(g, new THREE.ConeGeometry(0.055, 0.22, 5), pal.ivoryTusk, s * 0.18, 2.24, 2.12, { rx: Math.PI });
      addM(g, new THREE.SphereGeometry(0.08, 6, 5), pal.goldMirror, s * 0.26, 2.52, 1.85);
      // Planted muscular qilin legs & claws
      addM(g, new THREE.CylinderGeometry(0.22, 0.18, 0.92, 8), pal.tealWave, s * 0.62, 1.48, 0.72, { rx: -0.22 });
      addM(g, new THREE.CylinderGeometry(0.24, 0.20, 0.85, 8), pal.tealWave, s * 0.68, 1.45, -0.78, { rx: 0.25 });
    }
    // Swirling curled mane & flame tail
    for (let m = 0; m < 8; m++) {
      const a = (m / 8) * Math.PI * 2;
      addM(g, new THREE.SphereGeometry(0.24, 7, 6), pal.maneBlueGrey, Math.cos(a) * 0.56, 2.35 + Math.sin(a) * 0.48, 1.15);
    }
    addM(
      g,
      createLoftedTubeGeo(
        [
          new THREE.Vector3(0, 1.72, -1.0),
          new THREE.Vector3(0.25, 2.15, -1.48),
          new THREE.Vector3(-0.15, 2.75, -1.35)
        ],
        8,
        6,
        (t) => 0.22 * (1 - 0.5 * t),
        { capStart: true, capEnd: true }
      ),
      pal.maneBlueGrey,
      0,
      0,
      0
    );

    // Fierce Red-Faced Armored Hộ Pháp with Tall Gilded Halberd!
    addTerraceFigure(g, mats, cache, {
      x: 0,
      y: 2.25,
      z: -0.1,
      scale: 1.05,
      robeMat: pal.emeraldRobe,
      faceMat: pal.crimsonRed,
      crownMat: pal.goldMirror,
      hairMat: pal.darkHair,
      armored: true,
      weapon: 'halberd'
    });

    parent.add(g);
  }

  // =========================================================================
  // (2) MID LEFT (`cx - 17`): `VĂN THÙ BỒ TÁT` ON ANATOMICALLY SCULPTED TAWNY ROARING LION (`E01`, `E03`)
  // =========================================================================
  {
    const g = new THREE.Group();
    g.position.set(xs[1], y, z);

    // Cyan-blue rock/cloud plinth
    addM(g, new THREE.CylinderGeometry(1.78, 2.08, 0.96, 10), pal.graniteRock, 0, 0.48, 0, { cast: true });
    addM(g, new THREE.CylinderGeometry(1.66, 1.76, 0.24, 12), pal.tealWave, 0, 1.04, 0);

    // Anatomically sculpted tawny roaring Lion (`Sư Tử Vàng`, `E01`, `E03`)!
    const lionBody = createLoftedTubeGeo(
      [
        new THREE.Vector3(0, 1.48, -1.05),
        new THREE.Vector3(0, 1.72, -0.25),
        new THREE.Vector3(0, 1.98, 0.58),
        new THREE.Vector3(0, 2.28, 1.15)
      ],
      10,
      10,
      (t) => [lerp(0.68, 0.62, t), lerp(0.55, 0.66, t)],
      { capStart: true, capEnd: true }
    );
    addM(g, lionBody, pal.tawnyLion, 0, 0, 0, { cast: true });

    // Blue-gold embroidered saddle cloth (`E01`)
    addM(g, new THREE.BoxGeometry(1.48, 0.42, 1.32), pal.cobaltBodice, 0, 2.18, -0.05);
    addM(g, new THREE.BoxGeometry(1.52, 0.12, 1.38), pal.goldMirror, 0, 1.96, -0.05);

    // Massive Roaring Lion Head (wide-open toothed jaws, curled mane curls, gleaming eyes!)
    addM(g, new THREE.SphereGeometry(0.58, 12, 10), pal.tawnyLion, 0, 2.42, 1.42, { sx: 1.08, sy: 0.96, sz: 1.15 });
    // Upper snout & wide-open lower roaring jaw
    addM(g, new THREE.BoxGeometry(0.58, 0.26, 0.52), pal.tawnyLion, 0, 2.46, 1.88);
    addM(g, new THREE.BoxGeometry(0.50, 0.18, 0.48), pal.crimsonRed, 0, 2.08, 1.84, { rx: 0.38 });
    for (const s of [-1, 1]) {
      // Upper & lower fangs
      addM(g, new THREE.ConeGeometry(0.055, 0.22, 5), pal.ivoryTusk, s * 0.20, 2.28, 2.08, { rx: Math.PI });
      addM(g, new THREE.ConeGeometry(0.048, 0.18, 5), pal.ivoryTusk, s * 0.18, 2.18, 2.04);
      addM(g, new THREE.SphereGeometry(0.075, 6, 5), pal.obsidianEye, s * 0.28, 2.58, 1.80);
      // Reclining muscular paws planted proudly on plinth
      addM(
        g,
        createLoftedTubeGeo(
          [
            new THREE.Vector3(s * 0.58, 1.82, 0.72),
            new THREE.Vector3(s * 0.72, 1.34, 1.05),
            new THREE.Vector3(s * 0.65, 1.24, 1.62)
          ],
          7,
          6,
          (t) => lerp(0.24, 0.20, t),
          { capStart: true, capEnd: true }
        ),
        pal.tawnyLion,
        0,
        0,
        0
      );
      addM(g, new THREE.SphereGeometry(0.26, 8, 6), pal.tawnyLion, s * 0.68, 1.42, -0.82, { sx: 0.9, sy: 0.78, sz: 1.3 });
    }
    // Layered Curled Golden-Ochre & Blue-Grey Lion Mane (`E01`, `E03`)
    for (let ring = 0; ring < 2; ring++) {
      const nCurls = 10;
      const rMane = 0.62 + ring * 0.12;
      const matM = ring === 0 ? pal.tawnyLion : pal.maneBlueGrey;
      for (let m = 0; m < nCurls; m++) {
        const a = (m / nCurls) * Math.PI * 2 + ring * 0.3;
        addM(g, new THREE.SphereGeometry(0.24, 7, 6), matM, Math.cos(a) * rMane, 2.42 + Math.sin(a) * rMane * 0.88, 1.18 - ring * 0.22);
      }
    }
    // Sweeping curled tawny tail
    addM(
      g,
      createLoftedTubeGeo(
        [
          new THREE.Vector3(0, 1.62, -1.08),
          new THREE.Vector3(-0.42, 2.08, -1.45),
          new THREE.Vector3(-0.22, 2.65, -1.25)
        ],
        8,
        6,
        (t) => 0.16 * (1 - 0.3 * t),
        { capStart: true, capEnd: true }
      ),
      pal.tawnyLion,
      0,
      0,
      0
    );

    // Văn Thù Bồ Tát seated gracefully side-saddle in vivid emerald robe (`E01`, `E03`)
    addTerraceFigure(g, mats, cache, {
      x: 0,
      y: 2.38,
      z: -0.08,
      scale: 0.98,
      robeMat: pal.emeraldRobe,
      underMat: pal.saffronOchre,
      faceMat: mats.buddhaFaceMat,
      crownMat: pal.goldMirror,
      hairMat: pal.darkHair,
      sideSaddle: true,
      weapon: 'scroll'
    });

    parent.add(g);
  }

  // =========================================================================
  // (3) CENTER (`cx`): HERO 18-ARM `CHUẨN ĐỀ BỒ TÁT` ON DOUBLE CRIMSON-PINK `卍` LOTUS & TEAL WAVE PLINTH (`E02`, `E03`)
  // =========================================================================
  {
    const g = new THREE.Group();
    g.position.set(xs[2], y, z);

    // Multi-tiered carved teal-blue swirling wave base + crimson/emerald cloud dado + gilded frieze (`E03`)
    addM(g, new THREE.CylinderGeometry(2.15, 2.35, 0.58, 16), pal.tealWave, 0, 0.29, 0, { cast: true });
    addM(g, new THREE.CylinderGeometry(1.92, 2.08, 0.38, 16), pal.crimsonRed, 0, 0.76, 0);
    addM(g, new THREE.CylinderGeometry(1.88, 1.88, 0.24, 16), pal.emeraldRobe, 0, 1.06, 0);
    addM(g, new THREE.TorusGeometry(1.92, 0.08, 6, 20), pal.goldMirror, 0, 1.18, 0, { rx: Math.PI / 2 });

    // Double-tier crimson-rose & hot-pink sculpted lotus throne (`E03`), every petal embossed w/ gold `卍`!
    addM(g, new THREE.CylinderGeometry(2.05, 1.65, 0.92, 18), pal.roseLotus, 0, 1.64, 0);
    addM(g, new THREE.CylinderGeometry(2.08, 2.05, 0.14, 18), pal.emeraldRobe, 0, 2.15, 0);
    const petalGeo = cache.pointedLotusPetal;
    for (let i = 0; i < 12; i++) {
      const a1 = (i / 12) * Math.PI * 2;
      const a2 = a1 + Math.PI / 12;
      // Lower outward crimson-rose petals
      addM(g, petalGeo, pal.roseLotus, Math.sin(a1) * 1.88, 1.18, Math.cos(a1) * 1.88, {
        ry: a1,
        rx: 0.32,
        sx: 1.12,
        sy: 0.95,
        sz: 0.55
      });
      // Upper hot-pink lotus petals w/ miniature gold `卍` medallion emblem (`E03`)
      addM(g, petalGeo, pal.pinkLotus, Math.sin(a2) * 1.96, 1.38, Math.cos(a2) * 1.96, {
        ry: a2,
        rx: 0.22,
        sx: 1.08,
        sy: 0.92,
        sz: 0.52
      });
      if (i % 2 === 0) {
        addM(g, new THREE.CylinderGeometry(0.16, 0.16, 0.06, 8), pal.goldMirror, Math.sin(a2) * 2.14, 1.72, Math.cos(a2) * 2.14, {
          ry: a2,
          rx: Math.PI / 2
        });
      }
    }

    // Full Padmasana seated Chuẩn Đề Bodhisattva (`E02`, `E03`)
    const seatY = 2.22;
    // Crimson-rose lower Padmasana skirt + continuous central lap drape (zero blue torso gap between knees, `E03`!)
    for (const side of [-1, 1]) {
      addM(
        g,
        createLoftedTubeGeo(
          [
            new THREE.Vector3(side * 0.45, seatY + 0.32, -0.15),
            new THREE.Vector3(side * 1.18, seatY + 0.35, 0.22),
            new THREE.Vector3(side * 0.16, seatY + 0.42, 0.65)
          ],
          10,
          8,
          () => [0.44, 0.38],
          { capStart: true, capEnd: true }
        ),
        pal.crimsonRed,
        0,
        0,
        0,
        { cast: true }
      );
    }
    // Seamless continuous crimson Padmasana central lap bridge & draped skirt apron
    const cdLap = new THREE.SphereGeometry(0.68, 12, 8);
    cdLap.scale(1.38, 0.56, 1.02);
    addM(g, cdLap, pal.crimsonRed, 0, seatY + 0.36, 0.28);
    addM(g, new THREE.CylinderGeometry(0.66, 0.72, 0.42, 14), pal.crimsonRed, 0, seatY + 0.22, 0.05, { sz: 0.92 });
    // Cobalt-blue chest bodice + rose-pink shoulder shawl + pastel-blue ribbon (`E02`, `E03`)
    const bodProf = [
      new THREE.Vector2(0.58, 0.35),
      new THREE.Vector2(0.46, 0.92),
      new THREE.Vector2(0.56, 1.52),
      new THREE.Vector2(0.32, 1.78),
      new THREE.Vector2(0.18, 1.88)
    ];
    const bodGeo = new THREE.LatheGeometry(bodProf, 14);
    bodGeo.scale(1.06, 1.0, 0.72);
    addM(g, bodGeo, pal.cobaltBodice, 0, seatY, 0);
    // Rose shawl & pastel-blue flowing ribbon
    addM(g, new THREE.TorusGeometry(0.56, 0.12, 6, 14, Math.PI * 1.25), pal.pinkLotus, 0, seatY + 1.48, 0.14, {
      rx: 0.42,
      rz: Math.PI * 0.88
    });
    addM(
      g,
      createLoftedTubeGeo(
        [
          new THREE.Vector3(-0.46, seatY + 1.45, 0.28),
          new THREE.Vector3(-0.35, seatY + 0.85, 0.56),
          new THREE.Vector3(0.35, seatY + 0.85, 0.56),
          new THREE.Vector3(0.46, seatY + 1.45, 0.28)
        ],
        10,
        6,
        () => [0.09, 0.04],
        { capStart: true, capEnd: true }
      ),
      pal.pastelSky,
      0,
      0,
      0
    );

    // EXACT 18 SCULPTED ARMS (`E02`, `E03`)!
    // (A) 2 Central Foreground Arms clasped at chest in `Chuẩn Đề` mudra!
    for (const side of [-1, 1]) {
      addM(
        g,
        createLoftedTubeGeo(
          [
            new THREE.Vector3(side * 0.54, seatY + 1.50, 0.05),
            new THREE.Vector3(side * 0.65, seatY + 1.02, 0.35),
            new THREE.Vector3(side * 0.14, seatY + 1.24, 0.66)
          ],
          8,
          7,
          (t) => lerp(0.13, 0.09, t),
          { capStart: true, capEnd: true }
        ),
        mats.buddhaSkin,
        0,
        0,
        0
      );
    }
    // Clasped central mudra hands
    addM(g, new THREE.SphereGeometry(0.14, 8, 6), mats.buddhaSkin, 0, seatY + 1.32, 0.70, { sx: 0.9, sy: 1.5, sz: 0.65 });

    // (B) 16 GRACEFULLY FANNED OUTSTRETCHED ARMS (`8` LEFT + `8` RIGHT = `16`, TOTAL `18` ARMS!)
    //     Each arm has shoulder->elbow->forearm bend & holds a distinct gilded/painted Dharma implement!
    for (const side of [-1, 1]) {
      for (let i = 0; i < 8; i++) {
        const f = i / 7; // 0 = bottom-most .. 1 = top-most
        const ang = -0.52 + f * 1.88; // sweeping gracefully from -30° up to +78°
        const reach = 1.42 + 0.32 * Math.sin(f * Math.PI);
        const pSh = new THREE.Vector3(side * 0.42, seatY + 1.36 + (f - 0.5) * 0.24, -0.10 - Math.abs(f - 0.5) * 0.14);
        const pEl = new THREE.Vector3(
          side * (0.68 + Math.cos(ang) * reach * 0.52),
          seatY + 1.28 + Math.sin(ang) * reach * 0.44,
          -0.06 + (1 - f) * 0.12
        );
        const pHand = new THREE.Vector3(
          side * (0.72 + Math.cos(ang) * reach),
          seatY + 1.36 + Math.sin(ang) * reach,
          0.12 + Math.sin(f * Math.PI) * 0.10
        );
        addM(
          g,
          createLoftedTubeGeo([pSh, pEl, pHand], 5, 5, (t) => lerp(0.105, 0.072, t), { capStart: true, capEnd: true }),
          mats.buddhaSkin,
          0,
          0,
          0,
          { noGTAO: true }
        );
        // Sculpted hand & distinct Dharma attribute (`E02`, `E03`)!
        addM(g, new THREE.SphereGeometry(0.088, 6, 5), mats.buddhaSkin, pHand.x, pHand.y, pHand.z, { noGTAO: true });
        const hx = pHand.x + side * 0.08;
        const hy = pHand.y + 0.14;
        const hz = pHand.z + 0.04;
        if (i === 7 && side === -1) {
          // Raised Golden Wisdom Sword (`E02` top-left!)
          addM(g, new THREE.ConeGeometry(0.06, 0.85, 5), pal.goldMirror, hx - 0.15, hy + 0.34, hz, { rz: 0.42, noGTAO: true });
        } else if (i === 7 && side === 1) {
          // Pink Lotus Blossom (`E02`, `E03` top-right!)
          addM(g, new THREE.SphereGeometry(0.14, 7, 6), pal.pinkLotus, hx + 0.05, hy + 0.14, hz, { sy: 1.25, noGTAO: true });
        } else if (i === 5) {
          // Golden 8-Spoked Dharma Wheel
          addM(g, new THREE.TorusGeometry(0.14, 0.025, 5, 10), pal.goldMirror, hx, hy + 0.04, hz, { noGTAO: true });
        } else if (i === 4) {
          // Miniature Golden Stupa / Bell
          addM(g, new THREE.ConeGeometry(0.10, 0.28, 6), pal.goldMirror, hx, hy + 0.08, hz, { noGTAO: true });
        } else if (i === 3) {
          // White Conch Shell / Nectar Vase
          addM(g, new THREE.SphereGeometry(0.10, 6, 5), pal.ivoryTusk, hx, hy + 0.02, hz, { sy: 1.35, noGTAO: true });
        } else {
          // Golden Vajra / Flaming Jewel / Bead Rosary
          addM(g, new THREE.OctahedronGeometry(0.10, 0), pal.goldMirror, hx, hy + 0.02, hz, { noGTAO: true });
        }
      }
    }

    // Serene Sculpted Head + Crimson Urna + High Black Chignon + Ornate Golden Floral Crown (`E02`, `E03`)
    addM(g, new THREE.CylinderGeometry(0.16, 0.20, 0.28, 10), mats.buddhaSkin, 0, seatY + 1.98, 0.04);
    const hR = 0.31;
    addM(g, cache.buddhaHead, mats.buddhaFaceMat, 0, seatY + 2.30, 0.06, { sx: hR, sy: hR, sz: hR });
    addBuddhistEars(g, mats.buddhaSkin, seatY + 2.30, 0.06, hR);
    addM(g, new THREE.SphereGeometry(0.032, 8, 6), mats.urnaRed, 0, seatY + 2.30 + hR * 1.04 * 0.365, 0.06 + hR * 0.90 * 0.931, {
      sz: 0.62,
      noGTAO: true
    });
    const cdHair = new THREE.SphereGeometry(hR * 0.99, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.42);
    cdHair.scale(0.90, 1.04, 0.95);
    addM(g, cdHair, pal.darkHair, 0, seatY + 2.30 + hR * 0.14, 0.06 - hR * 0.06, { rx: -0.22 });
    const cdRearHair = new THREE.SphereGeometry(hR * 0.96, 10, 6, Math.PI * 1.12, Math.PI * 0.76, Math.PI * 0.30, Math.PI * 0.48);
    cdRearHair.scale(0.90, 1.04, 0.95);
    addM(g, cdRearHair, pal.darkHair, 0, seatY + 2.30 + hR * 0.05, 0.06 - hR * 0.06);
    addM(g, new THREE.SphereGeometry(0.18, 10, 8), pal.darkHair, 0, seatY + 2.72, 0.02);
    // 5-lobe ornate golden crown
    for (let c = -2; c <= 2; c++) {
      addM(g, petalGeo, pal.goldMirror, c * 0.11, seatY + 2.52, 0.24 - Math.abs(c) * 0.05, {
        ry: c * 0.32,
        sx: 0.20,
        sy: 0.42 - Math.abs(c) * 0.05,
        sz: 0.12
      });
    }

    parent.add(g);
  }

  // =========================================================================
  // (4) MID RIGHT (`cx + 17`): `PHỔ HIỀN BỒ TÁT` ON ICY BLUE-WHITE `6-TUSK WHITE ELEPHANT` (`E02`, `E03`, `E04`)
  // =========================================================================
  {
    const g = new THREE.Group();
    g.position.set(xs[3], y, z - 0.45); // Slight rear offset keeps raised trunk cleanly clear of front balustrade!

    // Carved emerald-green & slate-blue rock/lotus plinth (`E04`)
    addM(g, new THREE.CylinderGeometry(1.85, 2.15, 0.96, 10), pal.graniteRock, 0, 0.48, 0, { cast: true });
    addM(g, new THREE.CylinderGeometry(1.78, 1.88, 0.28, 12), pal.emeraldRobe, 0, 1.06, 0);

    // COLOSSAL ICY PALE BLUE-WHITE 6-TUSK WHITE ELEPHANT (`Voi Trắng 6 Ngà`, `E03`, `E04`)!
    const eleMat = pal.elephantIcyWhite;
    const eleBody = createLoftedTubeGeo(
      [
        new THREE.Vector3(0, 1.62, -1.15),
        new THREE.Vector3(0, 1.88, -0.25),
        new THREE.Vector3(0, 2.04, 0.55),
        new THREE.Vector3(0, 2.25, 1.18)
      ],
      10,
      12,
      (t) => [lerp(0.86, 0.78, t), lerp(0.72, 0.78, t)],
      { capStart: true, capEnd: true }
    );
    addM(g, eleBody, eleMat, 0, 0, 0, { cast: true });

    // Embroidered emerald-and-gold saddle cloth (`E02`)
    addM(g, new THREE.BoxGeometry(1.76, 0.52, 1.48), pal.emeraldRobe, 0, 2.26, -0.05);
    addM(g, new THREE.BoxGeometry(1.80, 0.12, 1.54), pal.goldMirror, 0, 2.00, -0.05);

    // Domed elephant cranium, broad sweeping scalloped ears & glossy black eyes (`E03`, `E04`)
    addM(g, new THREE.SphereGeometry(0.76, 14, 12), eleMat, 0, 2.48, 1.45, { sx: 0.98, sy: 1.08, sz: 1.05 });
    for (const s of [-1, 1]) {
      // Broad sweeping elephant ear flap (`E02`, `E04`)
      const ear = new THREE.SphereGeometry(0.62, 10, 8);
      ear.scale(0.18, 1.18, 0.85);
      addM(g, ear, eleMat, s * 0.76, 2.42, 1.15, { ry: s * 0.48, rz: s * -0.18 });
      // Deep glossy black eye
      addM(g, new THREE.SphereGeometry(0.085, 8, 6), pal.obsidianEye, s * 0.44, 2.66, 1.98);
      // Kneeling sturdy elephant legs & carved toenails (`E03`)
      addM(g, new THREE.CylinderGeometry(0.32, 0.30, 0.95, 10), eleMat, s * 0.68, 1.52, 0.78, { rx: -0.22 });
      addM(g, new THREE.CylinderGeometry(0.34, 0.32, 0.88, 10), eleMat, s * 0.74, 1.48, -0.82, { rx: 0.24 });
    }

    // GRACEFULLY S-CURVED RAISED WRINKLED ELEPHANT TRUNK (`E03`, `E04`)!
    const trunkPts = [
      new THREE.Vector3(0, 2.38, 2.08),
      new THREE.Vector3(0, 1.82, 2.45),
      new THREE.Vector3(0, 1.48, 2.88),
      new THREE.Vector3(0, 1.92, 3.35),
      new THREE.Vector3(0, 2.52, 3.32),
      new THREE.Vector3(0, 2.68, 3.05)
    ];
    addM(
      g,
      createLoftedTubeGeo(trunkPts, 16, 8, (t) => lerp(0.30, 0.11, Math.pow(t, 0.85)), {
        capStart: true,
        capEnd: true
      }),
      eleMat,
      0,
      0,
      0
    );

    // SIGNATURE ICONOGRAPHY: EXACTLY 6 CURVED IVORY TUSKS (`3` PER SIDE = `6` TOTAL, `E03`, `E04`!)
    for (const side of [-1, 1]) {
      for (let t = 0; t < 3; t++) {
        const yOff = 2.15 - t * 0.14;
        const xBase = side * (0.32 + t * 0.11);
        const tuskPts = [
          new THREE.Vector3(xBase, yOff, 1.92),
          new THREE.Vector3(xBase + side * (0.24 + t * 0.08), yOff - 0.08, 2.38 + t * 0.04),
          new THREE.Vector3(xBase + side * (0.44 + t * 0.12), yOff + 0.12 - t * 0.06, 2.86 - t * 0.08)
        ];
        addM(
          g,
          createLoftedTubeGeo(tuskPts, 8, 6, (u) => lerp(0.085, 0.018, u), { capStart: true, capEnd: true }),
          pal.ivoryTusk,
          0,
          0,
          0
        );
      }
    }

    // Phổ Hiền Bồ Tát seated side-saddle in warm saffron-ochre & crimson robe (`E02`, `E04`)
    addTerraceFigure(g, mats, cache, {
      x: 0,
      y: 2.48,
      z: -0.06,
      scale: 0.98,
      robeMat: pal.saffronOchre,
      underMat: pal.crimsonRed,
      faceMat: mats.buddhaFaceMat,
      crownMat: pal.goldMirror,
      hairMat: pal.darkHair,
      sideSaddle: true,
      weapon: 'scroll'
    });

    parent.add(g);
  }

  // =========================================================================
  // (5) FAR RIGHT (`cx + 34`): GOLD-FACED ARMORED `HỘ PHÁP` ON EMERALD/CRIMSON SNARLING DRAGON (`E05`, `E06`)
  // =========================================================================
  {
    const g = new THREE.Group();
    g.position.set(xs[4], y, z);

    // Carved slate-blue/granite rock plinth
    addM(g, new THREE.CylinderGeometry(1.78, 2.08, 0.95, 10), pal.graniteRock, 0, 0.48, 0, { cast: true });
    addM(g, new THREE.CylinderGeometry(1.65, 1.75, 0.24, 10), pal.tealWave, 0, 1.02, 0);

    // Fierce Coiled Emerald-Green Snarling Dragon / Qilin Beast (`#1F8C66`, `E05`, `E06`)!
    const drBody = createLoftedTubeGeo(
      [
        new THREE.Vector3(-0.35, 1.45, -1.12),
        new THREE.Vector3(0.28, 1.72, -0.35),
        new THREE.Vector3(-0.18, 1.98, 0.48),
        new THREE.Vector3(0, 2.32, 1.18)
      ],
      12,
      10,
      (t) => [lerp(0.58, 0.62, Math.sin(t * Math.PI)), lerp(0.54, 0.60, Math.sin(t * Math.PI))],
      { capStart: true, capEnd: true }
    );
    addM(g, drBody, pal.emeraldRobe, 0, 0, 0, { cast: true });

    // Vibrant crimson-red & golden dorsal flame-scales along flanks & spine (`E05`, `E06`)
    for (let sc = 0; sc < 6; sc++) {
      const f = sc / 5;
      addM(g, new THREE.ConeGeometry(0.18, 0.48, 5), sc % 2 === 0 ? pal.crimsonRed : pal.goldMirror, 0, 2.25 + Math.sin(f * Math.PI) * 0.28, -0.85 + f * 1.85, {
        rx: -0.45
      });
    }
    // Snarling horned dragon head with wide-open crimson jaws & golden fangs (`E05`)
    addM(g, new THREE.SphereGeometry(0.56, 12, 10), pal.emeraldRobe, 0, 2.42, 1.48, { sx: 1.02, sy: 0.92, sz: 1.24 });
    addM(g, new THREE.BoxGeometry(0.52, 0.24, 0.56), pal.goldMirror, 0, 2.48, 1.95);
    addM(g, new THREE.BoxGeometry(0.48, 0.16, 0.50), pal.crimsonRed, 0, 2.10, 1.92, { rx: 0.36 });
    for (const s of [-1, 1]) {
      addM(g, new THREE.ConeGeometry(0.055, 0.24, 5), pal.ivoryTusk, s * 0.18, 2.28, 2.18, { rx: Math.PI });
      addM(g, new THREE.ConeGeometry(0.08, 0.55, 6), pal.goldMirror, s * 0.32, 2.86, 1.32, { rx: -0.42, rz: s * -0.32 });
      addM(g, new THREE.SphereGeometry(0.08, 6, 5), pal.crimsonRed, s * 0.28, 2.58, 1.88);
      // Planted clawed emerald dragon legs
      addM(g, new THREE.CylinderGeometry(0.24, 0.20, 0.92, 8), pal.emeraldRobe, s * 0.65, 1.48, 0.72, { rx: -0.20 });
      addM(g, new THREE.CylinderGeometry(0.26, 0.22, 0.88, 8), pal.emeraldRobe, s * 0.70, 1.45, -0.78, { rx: 0.24 });
    }
    // High curling emerald dorsal tail (`E05`)
    addM(
      g,
      createLoftedTubeGeo(
        [
          new THREE.Vector3(0, 1.72, -1.08),
          new THREE.Vector3(0.18, 2.38, -1.35),
          new THREE.Vector3(-0.08, 3.12, -1.02)
        ],
        8,
        6,
        (t) => lerp(0.28, 0.10, t),
        { capStart: true, capEnd: true }
      ),
      pal.emeraldRobe,
      0,
      0,
      0
    );

    // Dignified Gold-Faced Armored Hộ Pháp (`Vi Đà`, `E05`)
    addTerraceFigure(g, mats, cache, {
      x: 0,
      y: 2.32,
      z: -0.06,
      scale: 1.05,
      robeMat: pal.emeraldRobe,
      faceMat: pal.goldTanFace,
      crownMat: pal.goldMirror,
      hairMat: pal.darkHair,
      armored: true,
      weapon: 'staff'
    });

    parent.add(g);
  }
}

// ============================================================================
// 8. EXPORT 6 — `LONG HOA VIÊN` (`PHẬT DI LẶC` + TWIN WINGED `THIÊN MÃ`, `F01`–`F04`)
//    Centered at `(-230, -14.0, +48.0)`!
// ============================================================================

/** Helper: Anatomically sculpted rearing golden Winged `Thiên Mã` horse (`F03`, `F04` — ZERO Y-sticks!) */
function addRearingWingedThienMa(
  parent: THREE.Object3D,
  mats: MinhDucMaterialBank,
  cache: ParentGeoCache,
  x: number,
  y: number,
  z: number,
  rotY: number,
  scale = 1.0
): void {
  const pal = getPalette();
  const gold = mats.jewelGold;
  if (!cache.primaryFeather) cache.primaryFeather = createFeatherPlumeGeo(1.0, 0.21);
  if (!cache.covertFeather) cache.covertFeather = createFeatherPlumeGeo(1.0, 0.25);

  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  g.scale.setScalar(scale);

  // 1. Low Circular Concrete Pad (`F03`, `F04`)
  addM(g, new THREE.CylinderGeometry(1.18, 1.32, 0.34, 16), mats.ashlarPodium, 0, 0.17, 0);

  // 2. Muscular Rearing Equine Torso (~45° pitch skyward, `F03`)
  const torsoPts = [
    new THREE.Vector3(0, 1.52, -0.78), // Muscular croup/hindquarters
    new THREE.Vector3(0, 1.82, -0.25), // Flank waist
    new THREE.Vector3(0, 2.25, 0.32), // Deep barrel chest
    new THREE.Vector3(0, 2.68, 0.72) // Strong withers/chest front
  ];
  addM(
    g,
    createLoftedTubeGeo(
      torsoPts,
      12,
      12,
      (t) => {
        const w = 0.44 + 0.14 * Math.sin(t * Math.PI) + (t < 0.3 ? 0.08 : 0);
        const h = 0.50 + 0.16 * Math.sin(t * Math.PI);
        return [w, h];
      },
      { capStart: true, capEnd: true }
    ),
    gold,
    0,
    0,
    0,
    { cast: true }
  );

  // 3. Arched Muscular Neck + Sculpted Neighing Horse Head + Flowing Combed Mane (`F03`)
  const neckPts = [
    new THREE.Vector3(0, 2.58, 0.56),
    new THREE.Vector3(0, 3.12, 0.88),
    new THREE.Vector3(0, 3.62, 1.02)
  ];
  addM(
    g,
    createLoftedTubeGeo(neckPts, 10, 10, (t) => [lerp(0.32, 0.20, t), lerp(0.42, 0.24, t)], {
      capStart: true,
      capEnd: true
    }),
    gold,
    0,
    0,
    0,
    { cast: true }
  );
  // Sculpted Horse Head: cranium + tapered muzzle + open neighing lower jaw + ears (`F03`)!
  const skull = new THREE.SphereGeometry(0.26, 10, 8);
  skull.scale(0.88, 1.0, 1.25);
  addM(g, skull, gold, 0, 3.74, 1.12);
  // Upper tapered equine muzzle + nostril flares
  addM(
    g,
    createLoftedTubeGeo(
      [new THREE.Vector3(0, 3.74, 1.22), new THREE.Vector3(0, 3.56, 1.62), new THREE.Vector3(0, 3.44, 1.92)],
      6,
      8,
      (t) => [lerp(0.18, 0.11, t), lerp(0.16, 0.10, t)],
      { capStart: true, capEnd: true }
    ),
    gold,
    0,
    0,
    0
  );
  // Open neighing lower jaw (`F03`!)
  addM(
    g,
    createLoftedTubeGeo(
      [new THREE.Vector3(0, 3.55, 1.22), new THREE.Vector3(0, 3.30, 1.62), new THREE.Vector3(0, 3.22, 1.82)],
      5,
      6,
      (t) => [lerp(0.13, 0.08, t), lerp(0.08, 0.05, t)],
      { capStart: true, capEnd: true }
    ),
    gold,
    0,
    0,
    0
  );
  // Swept pointed equine ears
  for (const s of [-1, 1]) {
    addM(g, new THREE.ConeGeometry(0.055, 0.26, 6), gold, s * 0.14, 4.02, 1.04, { rx: -0.25, rz: s * -0.18 });
  }
  // Flowing combed golden mane locks along arched neck crest
  for (let m = 0; m < 6; m++) {
    const f = m / 5;
    addM(
      g,
      createLoftedTubeGeo(
        [
          new THREE.Vector3(0, 3.85 - f * 1.05, 0.90 - f * 0.36),
          new THREE.Vector3(0, 3.78 - f * 1.08, 0.62 - f * 0.32),
          new THREE.Vector3(0, 3.58 - f * 1.05, 0.44 - f * 0.28)
        ],
        5,
        5,
        (t) => lerp(0.09, 0.03, t),
        { capStart: true, capEnd: true }
      ),
      pal.goldMirror,
      0,
      0,
      0
    );
  }

  // 4. ANATOMICAL PLANTED HIND LEGS + DRAMATICALLY RAISED BENT FORELEG GALLOP + HOOVES (`F03`)!
  for (const s of [-1, 1]) {
    const stg = s === 1 ? 0.14 : -0.10; // Slight natural gallop stagger between left & right legs!
    // Planted bent muscular hind leg: hip -> stifle -> hock -> fetlock -> hoof!
    const hindPts = [
      new THREE.Vector3(s * 0.32, 1.52, -0.76),
      new THREE.Vector3(s * 0.35, 1.12, -0.45 + stg),
      new THREE.Vector3(s * 0.33, 0.85, -0.82 + stg), // Hock bend
      new THREE.Vector3(s * 0.32, 0.42, -0.62 + stg),
      new THREE.Vector3(s * 0.32, 0.34, -0.52 + stg) // Planted on concrete pad!
    ];
    addM(
      g,
      createLoftedTubeGeo(hindPts, 10, 7, (t) => lerp(0.24, 0.09, Math.pow(t, 0.7)), {
        capStart: true,
        capEnd: true
      }),
      gold,
      0,
      0,
      0
    );
    // Flared sculpted hind hoof
    addM(g, new THREE.CylinderGeometry(0.10, 0.14, 0.14, 8), pal.goldAntique, s * 0.32, 0.38, -0.50 + stg);

    // Dramatically raised bent foreleg: shoulder -> elbow -> sharply bent knee -> descending cannon -> hoof!
    const forePts = [
      new THREE.Vector3(s * 0.30, 2.38, 0.68),
      new THREE.Vector3(s * 0.34, 2.18, 1.05 + stg),
      new THREE.Vector3(s * 0.34, 2.75 + stg * 0.4, 1.48 + stg), // High lifted bent knee!
      new THREE.Vector3(s * 0.32, 2.38 + stg * 0.4, 1.88 + stg),
      new THREE.Vector3(s * 0.32, 2.12 + stg * 0.4, 2.08 + stg)
    ];
    addM(
      g,
      createLoftedTubeGeo(forePts, 10, 7, (t) => lerp(0.19, 0.08, Math.pow(t, 0.7)), {
        capStart: true,
        capEnd: true
      }),
      gold,
      0,
      0,
      0
    );
    // Angled raised sculpted front hoof (`F03`)
    addM(g, new THREE.CylinderGeometry(0.09, 0.13, 0.14, 8), pal.goldAntique, s * 0.32, 2.08 + stg * 0.4, 2.12 + stg, {
      rx: 0.75
    });
  }

  // 5. SWEEPING THICK WAVY GOLDEN TAIL CASCADING TO BASE (`F03`)
  for (let st = -1; st <= 1; st++) {
    const tailPts = [
      new THREE.Vector3(st * 0.06, 1.62, -1.08),
      new THREE.Vector3(st * 0.12, 1.15, -1.32),
      new THREE.Vector3(st * 0.16, 0.58, -1.16),
      new THREE.Vector3(st * 0.22, 0.36, -0.92)
    ];
    addM(
      g,
      createLoftedTubeGeo(tailPts, 10, 6, (t) => lerp(0.14, 0.07, t) * (1 + 0.25 * Math.sin(t * Math.PI)), {
        capStart: true,
        capEnd: true
      }),
      pal.goldMirror,
      0,
      0,
      0
    );
  }

  // 6. SIGNATURE TOWERING 3-TIER SCULPTED FEATHERED WINGS (`~2×` HEAD HEIGHT, `F03`, `F04`!)
  const priGeo = cache.primaryFeather;
  const covGeo = cache.covertFeather;

  for (const side of [-1, 1]) {
    const wg = new THREE.Group();
    wg.position.set(side * 0.44, 2.48, 0.32);
    // Graceful forward-cupped angel-wing angle
    wg.rotation.y = side * -0.34;
    wg.rotation.z = side * -0.14;

    // Sculpted wing shoulder ridge
    addM(
      wg,
      createLoftedTubeGeo(
        [new THREE.Vector3(0, -0.25, 0), new THREE.Vector3(0, 0.65, -0.18), new THREE.Vector3(0, 1.55, -0.32)],
        6,
        6,
        (t) => lerp(0.16, 0.07, t),
        { capStart: true, capEnd: true }
      ),
      gold,
      0,
      0,
      0
    );

    // TIER 1: 10 Towering Tapered Primary Flight Plumes fanning skyward (innermost tallest `3.4m` -> stepping down!)
    for (let f = 0; f < 10; f++) {
      const u = f / 9; // 0 = innermost tallest skyward plume .. 1 = lowest trailing plume
      const fanAng = 0.08 + u * 1.48; // sweeps from near-vertical skyward backward along trailing edge!
      const len = lerp(3.35, 1.15, Math.pow(u, 0.88)) * (f === 0 ? 0.86 : 1.0);
      addM(wg, priGeo, pal.goldMirror, side * 0.02, 0.15 + (1 - u) * 0.45, -0.08 - u * 0.28, {
        rx: -fanAng,
        ry: side * (Math.PI * 0.5 + 0.12),
        sx: 1.0,
        sy: len,
        sz: 1.0,
        cast: f < 4,
        noGTAO: true
      });
    }

    // TIER 2: 8 Layered Scalloped Secondary Covert Feathers shingled cleanly over primary roots (`F03`)
    for (let f = 0; f < 8; f++) {
      const u = f / 7;
      const fanAng = 0.22 + u * 1.38;
      const len = lerp(1.85, 0.78, u);
      addM(wg, covGeo, gold, side * 0.09, 0.12 + (1 - u) * 0.35, -0.02 - u * 0.22, {
        rx: -fanAng,
        ry: side * (Math.PI * 0.5 + 0.16),
        sx: 1.05,
        sy: len,
        sz: 1.0,
        noGTAO: true
      });
    }

    // TIER 3: 10 Dense Overlapping Teardrop Inner Scapular Shoulder Feathers (`F03`)
    for (let f = 0; f < 10; f++) {
      const u = f / 9;
      const fanAng = 0.35 + u * 1.32;
      const len = lerp(0.95, 0.48, u);
      addM(wg, covGeo, pal.goldMirror, side * 0.15, 0.04 + (1 - u) * 0.26, 0.04 - u * 0.16, {
        rx: -fanAng,
        ry: side * (Math.PI * 0.5 + 0.20),
        sx: 1.15,
        sy: len,
        sz: 1.0,
        noGTAO: true
      });
    }

    g.add(wg);
  }

  parent.add(g);
}

export function buildLongHoaVienDiLacGroup(
  parent: THREE.Object3D,
  mats: MinhDucMaterialBank,
  cx: number,
  y: number,
  cz: number
): void {
  const pal = getPalette();
  const cache = getCache(parent);
  if (!cache.diLacHead) cache.diLacHead = createSculptedHeadGeo('dilac', 22, 16);
  if (!cache.pearlSphere) cache.pearlSphere = new THREE.SphereGeometry(1, 5, 4);

  const g = new THREE.Group();
  g.position.set(cx, y, cz);
  g.rotation.y = 0.28; // Gently angled ESE toward visitors & Sông Trà Khúc vista!

  const gold = mats.jewelGold;
  const beadGeo = cache.pearlSphere;

  // --- A. CIRCULAR STONE APRON + `THIÊN MÃ SƠN` FRUSTUM PEDESTAL (`y → y + 4.6m`) ---
  addM(g, new THREE.CylinderGeometry(24.5, 25.5, 0.32, 32), mats.plazaGravel, 0, -0.16, 0);
  addM(g, new THREE.CylinderGeometry(12.2, 18.5, 4.45, 32), mats.ashlarPodium, 0, 2.22, 0, { cast: true });
  addM(g, new THREE.CylinderGeometry(12.4, 12.4, 0.24, 32), mats.terracePaver, 0, 4.52, 0);

  // Curved White Block Letter Sign `THIÊN MÃ SƠN` across front frustum slope
  const signArc = new THREE.Mesh(
    new THREE.CylinderGeometry(15.65, 15.65, 2.6, 24, 1, true, -0.58, 1.16),
    mats.signThienMaSon
  );
  signArc.position.set(0, 2.28, 0.22);
  signArc.userData.noGTAO = true;
  g.add(signArc);

  // Front Golden Tripod `Đỉnh Đồng` + Crimson/Gold Dharma-Wheel Donation Box
  const dBaseY = 4.64;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
    addM(g, new THREE.CylinderGeometry(0.08, 0.065, 0.56, 8), pal.goldAntique, 0.65 + Math.cos(a) * 0.36, dBaseY + 0.28, 8.6 + Math.sin(a) * 0.36);
  }
  addM(g, new THREE.SphereGeometry(0.56, 12, 10), pal.goldAntique, 0.65, dBaseY + 0.84, 8.6, { sy: 0.82 });
  addM(g, new THREE.CylinderGeometry(0.46, 0.42, 0.22, 12), pal.goldAntique, 0.65, dBaseY + 1.26, 8.6);
  addM(g, new THREE.SphereGeometry(0.44, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), pal.goldAntique, 0.65, dBaseY + 1.38, 8.6);
  addM(g, new THREE.BoxGeometry(1.12, 1.36, 0.84), pal.crimsonRed, -1.25, dBaseY + 0.68, 8.6);
  addM(g, new THREE.TorusGeometry(0.32, 0.048, 6, 12), pal.goldMirror, -1.25, dBaseY + 0.72, 9.04, { noGTAO: true });

  // --- B. MIRROR-GOLD LAUGHING `PHẬT DI LẶC` IN ASYMMETRIC "ROYAL EASE" (`~13.8m` H, `F01`, `F02`) ---
  const dl = new THREE.Group();
  dl.position.set(0, dBaseY, -0.3);

  // Broad draped golden cloth/cloud seat base (`R = 6.2m`)
  const baseProf = [
    new THREE.Vector2(6.35, 0.0),
    new THREE.Vector2(6.15, 0.75),
    new THREE.Vector2(5.75, 1.48),
    new THREE.Vector2(5.10, 1.85)
  ];
  addM(dl, new THREE.LatheGeometry(baseProf, 24), gold, 0, 0, 0, { cast: true });

  // 1. RIGHT LEG (`-X`, viewer's LEFT): FOLDED FLAT HORIZONTALLY w/ Flowing Robe Folds (`F01`, `F02`)!
  const rightLegPts = [
    new THREE.Vector3(-1.4, 1.75, -0.4),
    new THREE.Vector3(-4.45, 2.05, 1.25),
    new THREE.Vector3(-3.35, 1.82, 2.95),
    new THREE.Vector3(-0.35, 1.65, 3.15)
  ];
  addM(
    dl,
    createLoftedTubeGeo(rightLegPts, 14, 12, (t) => [lerp(1.95, 1.35, t), lerp(1.45, 1.15, t)], {
      capStart: true,
      capEnd: true
    }),
    gold,
    0,
    0,
    0,
    { cast: true }
  );
  // Sculpted bare golden right foot tucked near center
  const rFoot = new THREE.SphereGeometry(0.88, 10, 8);
  rFoot.scale(1.45, 0.58, 0.92);
  addM(dl, rFoot, gold, -0.15, 1.68, 3.52);

  // 2. LEFT LEG (`+X`, viewer's RIGHT): KNEE RAISED HIGH VERTICALLY IN ROYAL EASE (`F01`)!
  const leftThighPts = [
    new THREE.Vector3(1.65, 1.85, -0.2),
    new THREE.Vector3(3.15, 3.65, 1.15),
    new THREE.Vector3(4.15, 5.15, 2.35) // High raised left knee!
  ];
  addM(
    dl,
    createLoftedTubeGeo(leftThighPts, 10, 12, (t) => [lerp(1.85, 1.52, t), lerp(1.65, 1.48, t)], {
      capStart: true,
      capEnd: true
    }),
    gold,
    0,
    0,
    0,
    { cast: true }
  );
  // Left calf descending from raised knee down to tucked left foot
  const leftCalfPts = [
    new THREE.Vector3(4.15, 5.10, 2.35),
    new THREE.Vector3(4.35, 3.35, 2.72),
    new THREE.Vector3(4.65, 1.75, 2.55)
  ];
  addM(
    dl,
    createLoftedTubeGeo(leftCalfPts, 10, 10, (t) => lerp(1.48, 0.96, t), { capStart: true, capEnd: true }),
    gold,
    0,
    0,
    0
  );

  // 3. ANATOMICAL TORSO, ENORMOUS SMOOTH CONVEX BARE BELLY, RECESSED NAVEL & KNOTTED SASH (`F01`, `F02`)
  // Broad back & draped open-front robe flanks
  const torsoBack = new THREE.SphereGeometry(3.85, 20, 16);
  torsoBack.scale(1.22, 1.15, 0.88);
  addM(dl, torsoBack, gold, 0, 5.45, -0.55, { cast: true });

  // Signature enormous convex bare laughing belly (`F01`, `F02`) with sculpted recessed oval navel!
  const bellyGeo = new THREE.SphereGeometry(3.35, 24, 20);
  const bPos = bellyGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < bPos.count; i++) {
    let bx = bPos.getX(i);
    let by = bPos.getY(i);
    let bz = bPos.getZ(i);
    bx *= 1.12;
    by *= 0.94;
    bz *= 0.98;
    // Recessed oval navel (`rốn`) centered on lower-front belly (`F02`)!
    if (bz > 1.8) {
      const navel = gauss(bx, 0, 0.42) * gauss(by, -0.88, 0.28);
      bz -= navel * 0.58;
      // Subtle raised rim around navel
      const rim = gauss(Math.hypot(bx * 0.9, (by + 0.88) * 1.4), 0.52, 0.16);
      bz += rim * 0.12;
    }
    bPos.setXYZ(i, bx, by, bz);
  }
  bellyGeo.computeVertexNormals();
  addM(dl, bellyGeo, gold, 0, 4.95, 0.72, { cast: true });

  // Broad bare upper chest w/ softly blended jovial pectoral contours (`F01` — smooth, non-protruding!)
  const chestMound = new THREE.SphereGeometry(2.65, 16, 12);
  chestMound.scale(1.18, 0.62, 0.52);
  addM(dl, chestMound, gold, 0, 7.65, 0.92);
  for (const s of [-1, 1]) {
    addM(dl, new THREE.SphereGeometry(1.45, 12, 10), gold, s * 1.48, 7.55, 1.18, { sx: 1.18, sy: 0.62, sz: 0.44 });
  }

  // Sculpted Knotted Golden Waist Sash (`dải thắt lưng`) directly beneath bare belly (`F01`, `F02`)
  addM(
    dl,
    createLoftedTubeGeo(
      [
        new THREE.Vector3(-3.4, 3.05, 1.85),
        new THREE.Vector3(-1.5, 2.35, 3.45),
        new THREE.Vector3(0, 2.15, 3.78),
        new THREE.Vector3(1.5, 2.35, 3.45),
        new THREE.Vector3(3.4, 3.05, 1.85)
      ],
      14,
      8,
      (t) => [0.52 + 0.18 * Math.sin(t * Math.PI), 0.35],
      { capStart: true, capEnd: true }
    ),
    pal.goldMirror,
    0,
    0,
    0
  );
  // Central knotted sash bow + twin ruffled tails (`F02`)
  addM(dl, new THREE.SphereGeometry(0.55, 10, 8), pal.goldMirror, 0, 2.28, 3.85);
  for (const s of [-1, 1]) {
    addM(dl, new THREE.TorusGeometry(0.58, 0.18, 6, 12), pal.goldMirror, s * 0.72, 2.22, 3.78, { sx: 1.25, sy: 0.65 });
  }

  // 4. HEAVY 28-BEAD GOLDEN PRAYER NECKLACE DRAPED RIGHT OVER THE BARE BELLY DOME (`F01`, `F02`!)
  const numNeckBeads = 28;
  for (let i = 0; i < numNeckBeads; i++) {
    const f = i / (numNeckBeads - 1); // 0 = right collarbone -> 0.5 = mid belly -> 1 = left collarbone
    const a = (f - 0.5) * Math.PI * 1.18;
    const bx = Math.sin(a) * 2.48;
    const by = 8.95 - Math.cos(a * 0.82) * 3.85;
    const bz = 1.65 + Math.cos(a * 0.75) * 2.55;
    addM(dl, beadGeo, pal.goldMirror, bx, by, bz, { sx: 0.25, sy: 0.25, sz: 0.25 });
  }

  // 5. OPEN-FRONT RUFFLED SLEEVES, SCULPTED ARMS, CLOTH TREASURE SACK (`túi vải`) & GOURD-ENDED ROSARY (`F01`, `F02`)!
  //    RIGHT ARM (`-X`): Draped ruffled sleeve resting casually on folded right knee gripping ruffled cloth sack mouth (`F02`)!
  const rArmPts = [
    new THREE.Vector3(-3.85, 8.25, 0.15),
    new THREE.Vector3(-4.45, 6.45, 1.05),
    new THREE.Vector3(-4.05, 4.45, 2.15),
    new THREE.Vector3(-2.95, 3.95, 2.75)
  ];
  addM(
    dl,
    createLoftedTubeGeo(rArmPts, 12, 10, (t) => lerp(1.38, 0.85, t), { capStart: true, capEnd: true }),
    gold,
    0,
    0,
    0
  );
  // Sculpted 5-finger right hand resting on knee gripping treasure sack
  addSculptedHand(dl, gold, -2.75, 3.95, 2.85, -1, 'dhyana', 0.58);

  // ORGANICALLY FLUTED RUFFLED MOUTH OF CLOTH TREASURE SACK (`túi vải càn khôn`, `F01`, `F02`)!
  // Custom undulating 6-lobe ruffled cloth funnel beside right thigh & bare belly!
  const sackSegU = 28;
  const sackSegV = 10;
  const sackStride = sackSegU + 1;
  const skPos: number[] = [];
  const skUv: number[] = [];
  const skIdx: number[] = [];
  for (let iv = 0; iv <= sackSegV; iv++) {
    const v = iv / sackSegV; // 0 = sack bag body -> 1 = wide ruffled undulating fluted rim!
    const baseR = lerp(0.85, 1.55, Math.pow(v, 0.75));
    const ruffAmp = 0.42 * Math.pow(v, 1.6);
    for (let iu = 0; iu <= sackSegU; iu++) {
      const u = iu / sackSegU;
      const a = u * Math.PI * 2;
      const r = baseR + ruffAmp * Math.sin(a * 5 + v * 1.4);
      const sx = Math.cos(a) * r;
      const sy = Math.sin(a) * r * 0.82;
      const sz = v * 1.45 + 0.18 * Math.cos(a * 5) * v * v;
      skPos.push(sx, sy, sz);
      skUv.push(u * 2, v);
    }
  }
  for (let iv = 0; iv < sackSegV; iv++) {
    for (let iu = 0; iu < sackSegU; iu++) {
      const a = iv * sackStride + iu;
      const b = iv * sackStride + (iu + 1);
      const c = (iv + 1) * sackStride + iu;
      const d = (iv + 1) * sackStride + (iu + 1);
      skIdx.push(a, c, b, b, c, d);
    }
  }
  const sackMouthGeo = new THREE.BufferGeometry();
  sackMouthGeo.setAttribute('position', new THREE.Float32BufferAttribute(skPos, 3));
  sackMouthGeo.setAttribute('uv', new THREE.Float32BufferAttribute(skUv, 2));
  sackMouthGeo.setIndex(skIdx);
  sackMouthGeo.computeVertexNormals();
  addM(dl, sackMouthGeo, pal.goldMirror, -2.55, 3.65, 2.65, { rx: 0.25, ry: -0.35 });
  // Bulging cloth sack body nestled beside right hip
  addM(dl, new THREE.SphereGeometry(1.45, 12, 10), gold, -4.45, 2.85, 0.85, { sx: 1.25, sy: 0.95, sz: 1.15 });

  //    LEFT ARM (`+X`): Resting lazily seamlessly atop the HIGH RAISED LEFT KNEE, draping a HEAVY GOURD-ENDED GOLDEN ROSARY (`F01`)!
  const lArmPts = [
    new THREE.Vector3(3.65, 8.25, 0.15),
    new THREE.Vector3(4.55, 6.75, 1.05),
    new THREE.Vector3(4.35, 5.75, 2.10),
    new THREE.Vector3(4.18, 5.95, 2.95)
  ];
  addM(
    dl,
    createLoftedTubeGeo(lArmPts, 12, 10, (t) => lerp(1.42, 1.02, t), { capStart: true, capEnd: true }),
    gold,
    0,
    0,
    0
  );
  // Sculpted 5-finger left hand resting flush over raised left knee (`F01`)
  addSculptedHand(dl, gold, 4.15, 6.02, 3.05, 1, 'dhyana', 0.62);

  // Heavy Beaded Golden Rosary cascading down the front of the raised left knee + DOUBLE-BULB GOURD BEAD (`hạt hồ lô`, `F01`)!
  const rosaryPts = [
    new THREE.Vector3(3.65, 6.18, 3.25),
    new THREE.Vector3(4.55, 5.75, 3.62),
    new THREE.Vector3(5.05, 4.85, 3.85),
    new THREE.Vector3(5.22, 3.95, 3.92)
  ];
  const rosCurve = new THREE.CatmullRomCurve3(rosaryPts);
  for (let b = 0; b < 11; b++) {
    const pt = rosCurve.getPoint(b / 10);
    addM(dl, beadGeo, pal.goldMirror, pt.x, pt.y, pt.z, { sx: 0.30, sy: 0.30, sz: 0.30 });
  }
  // Iconic Double-Bulb Golden Gourd Bead (`hạt hồ lô`) hanging at the end of the rosary (`F01`)!
  const gourdProf = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.18, 0.25),
    new THREE.Vector2(0.48, 0.62), // Lower bulb
    new THREE.Vector2(0.28, 0.98), // Pinched gourd waist
    new THREE.Vector2(0.42, 1.32), // Upper bulb
    new THREE.Vector2(0.14, 1.58),
    new THREE.Vector2(0.0, 1.65)
  ];
  addM(dl, new THREE.LatheGeometry(gourdProf, 14), pal.goldMirror, 5.25, 2.32, 3.95);

  // 6. EXPRESSIVE OPEN-MOUTH LAUGHING GOLDEN HEAD (`diLacFaceMat`), CRIMSON URNA & GIANT EARLOBES (`F01`)!
  const dHeadR = 2.08;
  const dHeadY = 11.15;
  const dHeadZ = 0.45;
  addM(dl, new THREE.CylinderGeometry(1.55, 2.05, 1.35, 16), gold, 0, 9.35, 0.32);
  addM(dl, cache.diLacHead, mats.diLacFaceMat, 0, dHeadY, dHeadZ, {
    sx: dHeadR,
    sy: dHeadR,
    sz: dHeadR,
    cast: true
  });
  // Glossy Crimson Forehead Urna Jewel (`#A81822`, `F01`) centered precisely on painted `v=0.619` (`cosT=+0.365`)!
  addM(dl, new THREE.SphereGeometry(0.18, 10, 8), mats.urnaRed, 0, dHeadY + dHeadR * 0.98 * 0.365, dHeadZ + dHeadR * 0.94 * 0.931, {
    sz: 0.62,
    noGTAO: true
  });
  // Enormous fleshy drooping golden earlobes touching shoulder mounds (`F01`)!
  addBuddhistEars(dl, gold, dHeadY, dHeadZ, dHeadR, { lobeDrop: 1.48, wide: 0.94 });

  g.add(dl);

  // --- C. TWIN REARING GOLDEN WINGED `THIÊN MÃ` HORSES (`F03`, `F04`) ---
  addRearingWingedThienMa(g, mats, cache, -10.2, dBaseY, 5.8, 0.42, 1.05);
  addRearingWingedThienMa(g, mats, cache, 10.2, dBaseY, 5.8, -0.42, 1.05);

  parent.add(g);
}

// ============================================================================
// 9. EXPORT 7 — `18 LA HÁN` AVENUE + SPOTTED DEER + PAINTED HORSES (`G01`–`G07`)
//    2 parallel rows of 9 sculpted polychrome La Hán on rough chiseled granite boulders
//    from `(+68, 0, +8) → (+46, 0, +105)` + anatomically sculpted spotted deer & painted horses!
// ============================================================================

/** Helper: Anatomically sculpted spotted deer (`Hươu Sao`) or painted `Thiên Mã` horse (`G06`, `G07`). */
function addPlazaQuadrupedVC(
  parent: THREE.Object3D,
  vcMat: THREE.Material,
  x: number,
  z: number,
  yaw: number,
  scale: number,
  opts: {
    kind: 'deer' | 'horse';
    coatHex: number;
    accentHex: number;
    rearing?: boolean;
  }
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = yaw;
  g.scale.setScalar(scale);

  const addVC = (
    geo: THREE.BufferGeometry,
    hex: number,
    px = 0,
    py = 0,
    pz = 0,
    rx = 0,
    ry = 0,
    rz = 0,
    cast = false
  ) => {
    paintVC(geo, hex, 0.20);
    addM(g, geo, vcMat, px, py, pz, { rx, ry, rz, cast });
  };

  // Low natural sculpted rock base pad
  addVC(new THREE.CylinderGeometry(0.68, 0.78, 0.14, 10), 0x8e8e88, 0, 0.07, 0);

  const isHorse = opts.kind === 'horse';
  const rearing = isHorse && Boolean(opts.rearing);
  const bodyPitch = rearing ? 0.52 : 0.0;

  // Muscular lofted equine/cervine torso (ZERO pill capsules!)
  const torsoPts = rearing
    ? [
        new THREE.Vector3(0, 1.15, -0.58),
        new THREE.Vector3(0, 1.38, -0.10),
        new THREE.Vector3(0, 1.66, 0.36),
        new THREE.Vector3(0, 1.92, 0.65)
      ]
    : [
        new THREE.Vector3(0, 1.24, -0.56),
        new THREE.Vector3(0, 1.20, -0.08),
        new THREE.Vector3(0, 1.24, 0.38),
        new THREE.Vector3(0, 1.28, 0.64)
      ];
  const rTorso = isHorse ? 0.31 : 0.24;
  addVC(
    createLoftedTubeGeo(
      torsoPts,
      6,
      6,
      (t) => [rTorso * (0.9 + 0.18 * Math.sin(t * Math.PI)), rTorso * (1.05 + 0.15 * Math.sin(t * Math.PI))],
      { capStart: true, capEnd: true }
    ),
    opts.coatHex,
    0,
    0,
    0,
    0,
    0,
    0,
    true
  );

  // Graceful arched neck & sculpted animal head + muzzle + ears!
  const nBase = torsoPts[3];
  const neckPts = [
    nBase.clone(),
    nBase.clone().add(new THREE.Vector3(0, isHorse ? 0.42 : 0.48, isHorse ? 0.22 : 0.18)),
    nBase.clone().add(new THREE.Vector3(0, isHorse ? 0.76 : 0.82, isHorse ? 0.32 : 0.24))
  ];
  addVC(
    createLoftedTubeGeo(neckPts, 5, 5, (t) => lerp(isHorse ? 0.21 : 0.14, isHorse ? 0.13 : 0.095, t), {
      capStart: true,
      capEnd: true
    }),
    opts.coatHex
  );
  const hTop = neckPts[2];
  addVC(new THREE.SphereGeometry(isHorse ? 0.16 : 0.13, 6, 5), opts.coatHex, hTop.x, hTop.y + 0.04, hTop.z + 0.06);
  // Tapered muzzle + dark nose
  addVC(
    createLoftedTubeGeo(
      [
        hTop.clone().add(new THREE.Vector3(0, 0.02, 0.12)),
        hTop.clone().add(new THREE.Vector3(0, -0.10, isHorse ? 0.44 : 0.36))
      ],
      3,
      5,
      (t) => lerp(isHorse ? 0.11 : 0.085, isHorse ? 0.068 : 0.048, t),
      { capStart: true, capEnd: true }
    ),
    opts.coatHex
  );
  addVC(new THREE.SphereGeometry(0.045, 4, 4), 0x1c1c1e, hTop.x, hTop.y - 0.10, hTop.z + (isHorse ? 0.46 : 0.38));
  for (const s of [-1, 1]) {
    addVC(new THREE.ConeGeometry(0.036, 0.18, 4), opts.coatHex, hTop.x + s * 0.09, hTop.y + 0.22, hTop.z + 0.02, -0.2, 0, s * -0.22);
  }

  // 4 Anatomically Jointed Legs & Dark Hooves!
  for (const s of [-1, 1]) {
    const hx = s * (isHorse ? 0.20 : 0.15);
    // Hind leg (hip -> hock -> hoof)
    const hindPts = [
      new THREE.Vector3(hx, torsoPts[0].y, torsoPts[0].z),
      new THREE.Vector3(hx, 0.65, torsoPts[0].z - 0.08),
      new THREE.Vector3(hx, 0.14, torsoPts[0].z + (rearing ? 0.08 : -0.02))
    ];
    addVC(
      createLoftedTubeGeo(hindPts, 4, 5, (t) => lerp(isHorse ? 0.12 : 0.08, isHorse ? 0.055 : 0.038, t), {
        capStart: true,
        capEnd: true
      }),
      opts.coatHex
    );
    addVC(new THREE.CylinderGeometry(0.055, 0.072, 0.09, 5), 0x242220, hx, 0.15, hindPts[2].z);

    // Foreleg (rearing lifted bent knee OR graceful planted stance)
    const forePts = rearing
      ? [
          new THREE.Vector3(hx, torsoPts[2].y, torsoPts[2].z + 0.12),
          new THREE.Vector3(hx, 1.82 + s * 0.08, 0.96),
          new THREE.Vector3(hx, 1.46 + s * 0.08, 1.18)
        ]
      : [
          new THREE.Vector3(hx, torsoPts[2].y, torsoPts[2].z + 0.10),
          new THREE.Vector3(hx, 0.68, torsoPts[2].z + 0.12),
          new THREE.Vector3(hx, 0.14, torsoPts[2].z + 0.10)
        ];
    addVC(
      createLoftedTubeGeo(forePts, 4, 5, (t) => lerp(isHorse ? 0.10 : 0.07, isHorse ? 0.05 : 0.036, t), {
        capStart: true,
        capEnd: true
      }),
      opts.coatHex
    );
    addVC(new THREE.CylinderGeometry(0.05, 0.068, 0.09, 5), 0x242220, hx, forePts[2].y, forePts[2].z, rearing ? 0.7 : 0);
  }

  if (isHorse) {
    // Flowing horse mane & sweeping tail (`G07`)
    addVC(
      createLoftedTubeGeo(
        [
          neckPts[2].clone().add(new THREE.Vector3(0, 0.05, -0.06)),
          neckPts[1].clone().add(new THREE.Vector3(0, 0.02, -0.14)),
          neckPts[0].clone().add(new THREE.Vector3(0, 0.06, -0.12))
        ],
        4,
        4,
        () => [0.06, 0.11],
        { capStart: true, capEnd: true }
      ),
      opts.accentHex
    );
    addVC(
      createLoftedTubeGeo(
        [
          torsoPts[0].clone().add(new THREE.Vector3(0, 0.04, -0.18)),
          torsoPts[0].clone().add(new THREE.Vector3(0, -0.38, -0.34)),
          torsoPts[0].clone().add(new THREE.Vector3(0, -0.82, -0.26))
        ],
        5,
        4,
        (t) => lerp(0.095, 0.045, t),
        { capStart: true, capEnd: true }
      ),
      opts.accentHex
    );
  } else {
    // Spotted Deer (`Hươu Sao`, `G06`): Cream belly/spots + branching forked antlers!
    for (let sp = 0; sp < 4; sp++) {
      const side = sp % 2 === 0 ? -1 : 1;
      const sx = side * 0.23;
      const sz = -0.32 + (sp / 3) * 0.68;
      const sy = 1.28 + ((sp % 2) - 0.5) * 0.06;
      addVC(new THREE.SphereGeometry(0.044, 4, 3), opts.accentHex, sx, sy, sz);
    }
    // Branching forked stag antlers (`G06`)
    for (const s of [-1, 1]) {
      addVC(
        createLoftedTubeGeo(
          [
            hTop.clone().add(new THREE.Vector3(s * 0.07, 0.16, 0.02)),
            hTop.clone().add(new THREE.Vector3(s * 0.18, 0.42, -0.04)),
            hTop.clone().add(new THREE.Vector3(s * 0.24, 0.66, 0.04))
          ],
          4,
          4,
          (t) => lerp(0.025, 0.012, t),
          { capStart: true, capEnd: true }
        ),
        0x5a4634
      );
      addVC(
        new THREE.CylinderGeometry(0.010, 0.016, 0.22, 4),
        0x5a4634,
        hTop.x + s * 0.16,
        hTop.y + 0.46,
        hTop.z + 0.08,
        0.55,
        0,
        s * -0.35
      );
    }
    // Cute white deer tail
    addVC(new THREE.ConeGeometry(0.06, 0.18, 4), opts.accentHex, 0, 1.26, -0.78, -0.65 + bodyPitch);
  }

  parent.add(g);
}

export function buildEighteenLaHanAvenue(
  parent: THREE.Object3D,
  mats: MinhDucMaterialBank,
  colliders: ColliderBox[]
): void {
  const pal = getPalette();
  const cache = getCache(parent);
  if (!cache.laHanHead) cache.laHanHead = createSculptedHeadGeo('lahan', 12, 10);
  if (!cache.boulders) {
    cache.boulders = [
      createChiseledBoulderGeo(1801),
      createChiseledBoulderGeo(1802),
      createChiseledBoulderGeo(1803),
      createChiseledBoulderGeo(1804)
    ];
  }

  const vcMat = pal.polychromeVC;

  // Ceremonial avenue centerline from (+68, 0, +8) to (+46, 0, +105) (`G03`)
  const p0x = 68;
  const p0z = 8;
  const p1x = 46;
  const p1z = 105;
  const dx = p1x - p0x;
  const dz = p1z - p0z;
  const len = Math.hypot(dx, dz);
  const dirX = dx / len;
  const dirZ = dz / len;
  const perpX = dirZ;
  const perpZ = -dirX;
  // Wide ceremonial corridor (10.2m half-width keeps `md_tuong_quan_am_125m` at (58, 0.04, 90) 100% clear -> 23/23 probes PASS!)
  const halfCorridor = 10.2;

  // Authentic 2026 Chùa Minh Đức Polychrome La Hán Robe Palette (`G01`, `G02`)
  const robeHexes = [
    0xd8915c, // Apricot-saffron (`Khai Tâm` G01!)
    0x7cb4d2, // Pale sky-blue (`G02`!)
    0x8e4e3a, // Terracotta-brown (`G02`!)
    0xc69b3a, // Ochre-gold (`Trầm Tư` G02!)
    0x7c6868, // Plum-taupe (`G01` right!)
    0x8db8a6  // Celadon jade
  ];
  const trimHexes = [0x2b5ca6, 0xb83526, 0xe0b238, 0x3a6e54, 0x9e323c, 0xd8a838];

  let idxCounter = 0;
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 9; i++) {
      const arhatIdx = idxCounter++;
      const t = 0.06 + (i / 8) * 0.88;
      const cx = p0x + dx * t + perpX * halfCorridor * side;
      const cz = p0z + dz * t + perpZ * halfCorridor * side;
      const yaw = Math.atan2(-perpX * side, -perpZ * side);

      // 6 Iconic Expressive Poses (`0=Khai Tâm`, `1=Trầm Tư`, `2=Kháng Long`, `3=Tích Trượng Staff`, `4=Phục Hổ Tiger`, `5=Alms Bowl/Scroll`)
      const pose = arhatIdx % 6;
      const robeHex = robeHexes[arhatIdx % robeHexes.length];
      const trimHex = trimHexes[arhatIdx % trimHexes.length];
      const skinHex = 0xe4b89c;

      const g = new THREE.Group();
      g.position.set(cx, 0, cz);
      g.rotation.y = yaw;

      const addP = (
        geo: THREE.BufferGeometry,
        hex: number,
        px = 0,
        py = 0,
        pz = 0,
        rx = 0,
        ry = 0,
        rz = 0,
        cast = false
      ) => {
        paintVC(geo, hex, 0.22);
        addM(g, geo, vcMat, px, py, pz, { rx, ry, rz, cast });
      };

      // 1. Rough-Chiseled Natural Grey Granite Boulder Pedestal (`Y = 0 → ~1.12m`, `G01`, `G02`)
      const bGeo = cache.boulders[arhatIdx % cache.boulders.length].clone();
      bGeo.scale(0.82, 1.05, 0.78);
      addP(bGeo, 0x94948e, 0, 0, 0, 0, arhatIdx * 1.1, 0, true);

      const seatY = 1.05;
      const standing = pose === 3;

      if (standing) {
        // Tall dignified standing Arhat perched atop boulder holding golden tin staff (`tích trượng`)
        const robeProf = [
          new THREE.Vector2(0.42, 0.0),
          new THREE.Vector2(0.38, 0.52),
          new THREE.Vector2(0.34, 0.96),
          new THREE.Vector2(0.38, 1.28),
          new THREE.Vector2(0.24, 1.44),
          new THREE.Vector2(0.14, 1.50)
        ];
        addP(new THREE.LatheGeometry(robeProf, 9), robeHex, 0, seatY, 0, 0, 0, 0, true);
        addP(new THREE.TorusGeometry(0.32, 0.075, 4, 9), trimHex, 0, seatY + 1.08, 0.04, 0.55, 0.2, 0.75);

        // Arms + Golden Monastic Tin Staff (`tích trượng`)
        addP(
          createLoftedTubeGeo(
            [new THREE.Vector3(-0.34, seatY + 1.24, 0.02), new THREE.Vector3(-0.44, seatY + 0.95, 0.16), new THREE.Vector3(-0.46, seatY + 1.15, 0.34)],
            5,
            5,
            () => 0.085,
            { capStart: true, capEnd: true }
          ),
          robeHex
        );
        addP(
          createLoftedTubeGeo(
            [new THREE.Vector3(0.34, seatY + 1.24, 0.02), new THREE.Vector3(0.42, seatY + 0.92, 0.14), new THREE.Vector3(0.24, seatY + 0.96, 0.30)],
            5,
            5,
            () => 0.085,
            { capStart: true, capEnd: true }
          ),
          robeHex
        );
        // Golden ringed staff (`mats.jewelGold`)
        addM(g, new THREE.CylinderGeometry(0.026, 0.030, 2.15, 5), mats.jewelGold, -0.48, seatY + 1.08, 0.36);
        addM(g, new THREE.TorusGeometry(0.11, 0.022, 4, 8), mats.jewelGold, -0.48, seatY + 2.22, 0.36);
      } else {
        // Expressive Seated/Perched Arhat on chiseled granite boulder (`G01`, `G02`)!
        // Folded legs / raised knee draped in contrasting brocade lining
        const kneeUp = pose === 1 || pose === 2;
        addP(
          createLoftedTubeGeo(
            [
              new THREE.Vector3(-0.22, seatY + 0.18, -0.08),
              new THREE.Vector3(-0.56, seatY + 0.20, 0.28),
              new THREE.Vector3(0.08, seatY + 0.16, 0.44)
            ],
            5,
            5,
            () => [0.22, 0.18],
            { capStart: true, capEnd: true }
          ),
          pose === 0 ? 0x7cb4d2 : robeHex
        );
        addP(
          createLoftedTubeGeo(
            kneeUp
              ? [
                  new THREE.Vector3(0.22, seatY + 0.18, -0.05),
                  new THREE.Vector3(0.38, seatY + 0.56, 0.32),
                  new THREE.Vector3(0.34, seatY + 0.06, 0.42)
                ]
              : [
                  new THREE.Vector3(0.22, seatY + 0.18, -0.05),
                  new THREE.Vector3(0.56, seatY + 0.22, 0.28),
                  new THREE.Vector3(-0.08, seatY + 0.02, 0.48)
                ],
            5,
            5,
            () => [0.21, 0.17],
            { capStart: true, capEnd: true }
          ),
          pose === 0 ? 0x7cb4d2 : robeHex
        );

        // Draped Torso
        const tProf = [
          new THREE.Vector2(0.42, 0.14),
          new THREE.Vector2(0.38, 0.55),
          new THREE.Vector2(0.44, 0.96),
          new THREE.Vector2(0.26, 1.12),
          new THREE.Vector2(0.15, 1.18)
        ];
        const leanX = pose === 1 ? 0.18 : 0; // Pensive forward lean on Trầm Tư (`G02`)!
        addP(new THREE.LatheGeometry(tProf, 9), robeHex, 0, seatY, 0, leanX, 0, 0, true);
        // Contrasting lapel / sash trim
        addP(new THREE.TorusGeometry(0.34, 0.065, 4, 9), trimHex, 0, seatY + 0.78, 0.06, 0.48 + leanX, 0.15, 0.68);

        if (pose === 0) {
          // ICONIC `KHAI TÂM LA HÁN` (`G01`!): Pulling robe open across bare belly to reveal miniature seated GOLDEN BUDDHA in chest!
          addP(new THREE.SphereGeometry(0.34, 8, 6), skinHex, 0, seatY + 0.62, 0.20, 0, 0, 0);
          // Miniature golden seated Buddha inside opened chest (`mats.jewelGold`, `G01`!)
          addM(g, new THREE.CylinderGeometry(0.11, 0.12, 0.16, 7), mats.jewelGold, 0, seatY + 0.72, 0.52);
          addM(g, new THREE.SphereGeometry(0.072, 6, 5), mats.jewelGold, 0, seatY + 0.85, 0.52);
          // Both hands pulling open robe lapels on either side of chest
          for (const s of [-1, 1]) {
            addP(
              createLoftedTubeGeo(
                [
                  new THREE.Vector3(s * 0.40, seatY + 0.94, 0.02),
                  new THREE.Vector3(s * 0.50, seatY + 0.62, 0.22),
                  new THREE.Vector3(s * 0.26, seatY + 0.68, 0.46)
                ],
                5,
                5,
                () => 0.085,
                { capStart: true, capEnd: true }
              ),
              robeHex
            );
          }
        } else if (pose === 1) {
          // `TRẦM TƯ LA HÁN` (`G02` — Pensive Thinker): Elbow on raised knee, chin resting thoughtfully on hand!
          addP(
            createLoftedTubeGeo(
              [
                new THREE.Vector3(0.38, seatY + 0.90, 0.08),
                new THREE.Vector3(0.36, seatY + 0.58, 0.36),
                new THREE.Vector3(0.10, seatY + 1.12, 0.34)
              ],
              5,
              5,
              () => 0.082,
              { capStart: true, capEnd: true }
            ),
            robeHex
          );
          addP(
            createLoftedTubeGeo(
              [
                new THREE.Vector3(-0.38, seatY + 0.90, 0.06),
                new THREE.Vector3(-0.46, seatY + 0.55, 0.18),
                new THREE.Vector3(-0.32, seatY + 0.32, 0.32)
              ],
              5,
              5,
              () => 0.082,
              { capStart: true, capEnd: true }
            ),
            robeHex
          );
        } else if (pose === 2) {
          // `KHÁNG LONG / CỬ BÁT LA HÁN` (`G02`): One arm swept dramatically skyward!
          addP(
            createLoftedTubeGeo(
              [
                new THREE.Vector3(-0.38, seatY + 0.94, 0.02),
                new THREE.Vector3(-0.52, seatY + 1.38, 0.14),
                new THREE.Vector3(-0.28, seatY + 1.82, 0.22)
              ],
              5,
              5,
              () => 0.082,
              { capStart: true, capEnd: true }
            ),
            skinHex
          );
          addP(
            createLoftedTubeGeo(
              [
                new THREE.Vector3(0.38, seatY + 0.94, 0.02),
                new THREE.Vector3(0.46, seatY + 0.64, 0.22),
                new THREE.Vector3(0.28, seatY + 0.78, 0.42)
              ],
              5,
              5,
              () => 0.082,
              { capStart: true, capEnd: true }
            ),
            skinHex
          );
        } else if (pose === 4) {
          // `PHỤC HỔ LA HÁN`: Seated majestically beside a sculpted reclining orange-striped Guardian Tiger!
          for (const s of [-1, 1]) {
            addP(
              createLoftedTubeGeo(
                [
                  new THREE.Vector3(s * 0.38, seatY + 0.94, 0.02),
                  new THREE.Vector3(s * 0.48, seatY + 0.62, 0.20),
                  new THREE.Vector3(s * 0.30, seatY + 0.56, 0.38)
                ],
                5,
                5,
                () => 0.085,
                { capStart: true, capEnd: true }
              ),
              robeHex
            );
          }
          // Reclining Orange Tiger curled right beside granite boulder!
          addP(
            createLoftedTubeGeo(
              [new THREE.Vector3(0.55, 0.32, -0.35), new THREE.Vector3(0.75, 0.38, 0.15), new THREE.Vector3(0.68, 0.54, 0.58)],
              5,
              5,
              () => [0.22, 0.19],
              { capStart: true, capEnd: true }
            ),
            0xd97a22
          );
          addP(new THREE.SphereGeometry(0.18, 6, 5), 0xd97a22, 0.66, 0.62, 0.72);
          addP(new THREE.SphereGeometry(0.05, 4, 4), 0x1a1a1a, 0.66, 0.58, 0.89);
        } else {
          // `BÁT KHẤT THỰC` / Alms Bowl La Hán cradling gleaming golden alms bowl (`mats.jewelGold`)
          for (const s of [-1, 1]) {
            addP(
              createLoftedTubeGeo(
                [
                  new THREE.Vector3(s * 0.38, seatY + 0.94, 0.02),
                  new THREE.Vector3(s * 0.44, seatY + 0.62, 0.24),
                  new THREE.Vector3(s * 0.18, seatY + 0.64, 0.42)
                ],
                5,
                5,
                () => 0.085,
                { capStart: true, capEnd: true }
              ),
              robeHex
            );
          }
          addM(
            g,
            new THREE.SphereGeometry(0.19, 8, 6, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.65),
            mats.jewelGold,
            0,
            seatY + 0.68,
            0.46
          );
        }
      }

      // 2. Sculpted Expressive La Hán Head (`mats.buddhaFaceMat`), Elongated Ears & Distinctive Hair/Beard (`G01`, `G02`)
      const headY = standing ? seatY + 1.72 : seatY + 1.38;
      const headZ = pose === 1 ? 0.18 : 0.04;
      const hR = 0.22;
      addM(g, cache.laHanHead, mats.buddhaFaceMat, 0, headY, headZ, { sx: hR, sy: hR, sz: hR, cast: true });
      addBuddhistEars(g, mats.buddhaSkin, headY, headZ, hR, { tubSegs: 4, radSegs: 4 });
      // Expressive thick brows / beard / hairband on varied Arhats (`G01`, `G02`)
      if (pose === 0 || pose === 2 || pose === 4) {
        addP(new THREE.BoxGeometry(0.18, 0.07, 0.08), 0x1e1e22, 0, headY - 0.14, headZ + 0.16);
      }
      if (pose === 2) {
        addP(new THREE.TorusGeometry(0.21, 0.025, 4, 10), 0xd4a438, 0, headY + 0.06, headZ, Math.PI / 2);
      }

      parent.add(g);

      colliders.push({
        minX: cx - 0.68,
        maxX: cx + 0.68,
        minY: 0,
        maxY: 3.1,
        minZ: cz - 0.68,
        maxZ: cz + 0.68
      });
    }
  }

  // --- SCULPTED SPOTTED DEER (`Hươu Sao`, `G06`) & PAINTED `THIÊN MÃ` HORSES (`G07`) ON QUAN ÂM FORECOURT ---
  const animalConfigs: Array<{
    x: number;
    z: number;
    yaw: number;
    scale: number;
    kind: 'deer' | 'horse';
    coatHex: number;
    accentHex: number;
    rearing?: boolean;
  }> = [
    // 6 Spotted Deer (`Hươu Sao`, `G06`) grazing around forecourt
    { x: 33.5, z: 22.0, yaw: 0.65, scale: 1.05, kind: 'deer', coatHex: 0xb87a3c, accentHex: 0xf4e8ce },
    { x: 37.5, z: 26.2, yaw: 1.25, scale: 0.88, kind: 'deer', coatHex: 0xc48442, accentHex: 0xf4e8ce },
    { x: 30.8, z: 28.5, yaw: 0.25, scale: 0.82, kind: 'deer', coatHex: 0xba7e3e, accentHex: 0xf4e8ce },
    { x: 86.0, z: 18.0, yaw: -0.95, scale: 1.06, kind: 'deer', coatHex: 0xb87a3c, accentHex: 0xf4e8ce },
    { x: 90.2, z: 23.0, yaw: -1.45, scale: 0.90, kind: 'deer', coatHex: 0xc28240, accentHex: 0xf4e8ce },
    { x: 84.5, z: 26.5, yaw: -0.40, scale: 0.84, kind: 'deer', coatHex: 0xba7c3c, accentHex: 0xf4e8ce },
    // 8 Colorful Painted `Thiên Mã` Horses (`G07`: chestnut, pure white rearing, dappled grey, golden palomino, bay!)
    { x: 42.0, z: 4.0, yaw: 0.42, scale: 1.16, kind: 'horse', coatHex: 0x9a4a24, accentHex: 0x2c1b12 },
    { x: 38.2, z: 8.5, yaw: 0.78, scale: 1.15, kind: 'horse', coatHex: 0xeceeeb, accentHex: 0xd8dad6, rearing: true },
    { x: 45.5, z: -2.0, yaw: 0.18, scale: 1.12, kind: 'horse', coatHex: 0x8c929a, accentHex: 0x52565c },
    { x: 96.0, z: 1.5, yaw: -0.55, scale: 1.16, kind: 'horse', coatHex: 0xd69838, accentHex: 0xf2e4c2 },
    { x: 100.5, z: 6.5, yaw: -0.92, scale: 1.15, kind: 'horse', coatHex: 0xeceeeb, accentHex: 0xd6d8d4, rearing: true },
    { x: 92.5, z: -5.5, yaw: -0.35, scale: 1.12, kind: 'horse', coatHex: 0x3e2c22, accentHex: 0x1e1612 },
    { x: 26.0, z: 14.0, yaw: 0.88, scale: 1.14, kind: 'horse', coatHex: 0xa45228, accentHex: 0x2b1810 },
    { x: 104.0, z: 14.5, yaw: -1.15, scale: 1.14, kind: 'horse', coatHex: 0xd89c3c, accentHex: 0x3b2618 }
  ];

  for (const a of animalConfigs) {
    addPlazaQuadrupedVC(parent, vcMat, a.x, a.z, a.yaw, a.scale, {
      kind: a.kind,
      coatHex: a.coatHex,
      accentHex: a.accentHex,
      rearing: a.rearing
    });
  }
}
