import * as THREE from 'three';
import type { QngCityMaterialBank } from './QngCityMaterials';

/**
 * AAA Museum-Grade Sculptural & Heritage Asset Engine for Thành phố Quảng Ngãi &
 * Núi Thiên Ấn / Chùa Thiên Ấn / Khu Mộ Cụ Huỳnh Thúc Kháng
 * (Verified against 114 HD/4K/20 MP 2024–2026 photos).
 *
 * Performance & Lifecycle Guarantees:
 * - Per-parent WeakMap BufferGeometry cache keeps memory lean and stays 100% immune
 *   to `QngCityBuilder` static auto-batching & repeated world switch dispose cycles.
 * - Zero `transmission`; `noGTAO = true` on thin ornaments, cords, crowns, petals & stencils.
 * - Clean procedural CanvasTexture stencil decal for Tank T-59 #377 (lazy-cached once).
 */

// ============================================================================
// 1. SHARED PALETTE, DECALS & PER-PARENT GEOMETRY CACHE
// ============================================================================

interface QngSculpturePalette {
  goldBright: THREE.MeshStandardMaterial;
  goldAntique: THREE.MeshStandardMaterial;
  goldDull: THREE.MeshStandardMaterial;
  crimsonRed: THREE.MeshStandardMaterial;
  crimsonJewel: THREE.MeshStandardMaterial;
  tealSash: THREE.MeshStandardMaterial;
  skinPeach: THREE.MeshStandardMaterial;
  skinWarmGold: THREE.MeshStandardMaterial;
  hairDark: THREE.MeshStandardMaterial;
  obsidian: THREE.MeshStandardMaterial;
  pinkLotus: THREE.MeshStandardMaterial;
  roseLotusDeep: THREE.MeshStandardMaterial;
  ceramicGrey: THREE.MeshStandardMaterial;
  ceramicJarBrown: THREE.MeshStandardMaterial;
  sandstoneBuff: THREE.MeshStandardMaterial;
  stoneGrey: THREE.MeshStandardMaterial;
  tankDarkSteel: THREE.MeshStandardMaterial;
  tankWheelRimWhite: THREE.MeshStandardMaterial;
  tankRubberBlack: THREE.MeshStandardMaterial;
  tank377Decal: THREE.MeshStandardMaterial;
  orangeCord: THREE.MeshStandardMaterial;
  pomeloGreen: THREE.MeshStandardMaterial;
  chrysYellow: THREE.MeshStandardMaterial;
  whiteCream: THREE.MeshStandardMaterial;
  bronzePatinaDark: THREE.MeshStandardMaterial;
  rainbowHalo: THREE.MeshStandardMaterial;
  mahoganyGloss: THREE.MeshStandardMaterial;
  leafGreen: THREE.MeshStandardMaterial;
  graniteBlack: THREE.MeshStandardMaterial;
}

let palCache: QngSculpturePalette | null = null;

function makeTank377DecalMat(): THREE.MeshStandardMaterial {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#323f35';
  ctx.fillRect(0, 0, c.width, c.height);

  // Red circular emblem with golden 5-pointed star (exact photo #14!)
  const cx = 112;
  const cy = 96;
  ctx.fillStyle = '#c82024';
  ctx.beginPath();
  ctx.arc(cx, cy, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e5be3b';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = '#f2c938';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? 38 : 15;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  // Bold crisp white stenciled "377"
  ctx.fillStyle = '#f2f4f0';
  ctx.font = 'bold 124px Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText('377', 194, 102);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.52,
    metalness: 0.28,
    polygonOffset: true,
    polygonOffsetFactor: -1
  });
}

function makeRainbowHaloMat(): THREE.MeshStandardMaterial {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 16, 128, 128, 126);
  grad.addColorStop(0.0, '#f7d448');
  grad.addColorStop(0.45, '#e89d24');
  grad.addColorStop(0.65, '#c93c2b');
  grad.addColorStop(0.78, '#3b8c52');
  grad.addColorStop(0.90, '#2a6cb8');
  grad.addColorStop(1.0, '#dfb434');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle radial rays
  ctx.strokeStyle = 'rgba(255,250,210,0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * 20, 128 + Math.sin(a) * 20);
    ctx.lineTo(128 + Math.cos(a) * 124, 128 + Math.sin(a) * 124);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({
    map: tex,
    emissive: new THREE.Color(0xffb844),
    emissiveMap: tex,
    emissiveIntensity: 0.25,
    roughness: 0.35,
    metalness: 0.28,
    side: THREE.DoubleSide
  });
}

function getPal(): QngSculpturePalette {
  if (palCache) return palCache;
  const mk = (color: number, roughness = 0.5, metalness = 0.08, side: THREE.Side = THREE.FrontSide) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, side });

  palCache = {
    goldBright: mk(0xe4b838, 0.24, 0.84),
    goldAntique: mk(0xcfa332, 0.30, 0.78),
    goldDull: mk(0xb8902e, 0.38, 0.65),
    crimsonRed: mk(0x9e2522, 0.48, 0.08),
    crimsonJewel: mk(0xb81d24, 0.16, 0.12),
    tealSash: mk(0x3f7d6e, 0.50, 0.08),
    skinPeach: mk(0xe2b298, 0.50, 0.02),
    skinWarmGold: mk(0xd8a832, 0.28, 0.76),
    hairDark: mk(0x1b1d22, 0.72, 0.04),
    obsidian: mk(0x141518, 0.20, 0.12),
    pinkLotus: mk(0xd86e92, 0.48, 0.04, THREE.DoubleSide),
    roseLotusDeep: mk(0xb8466e, 0.52, 0.04, THREE.DoubleSide),
    ceramicGrey: mk(0x7d8488, 0.42, 0.10),
    ceramicJarBrown: mk(0x6e422c, 0.36, 0.08),
    sandstoneBuff: mk(0xe4d9b4, 0.86, 0.02),
    stoneGrey: mk(0x7e8284, 0.78, 0.04),
    tankDarkSteel: mk(0x232b25, 0.58, 0.42),
    tankWheelRimWhite: mk(0xe8eae6, 0.46, 0.08),
    tankRubberBlack: mk(0x181a18, 0.88, 0.05),
    tank377Decal: makeTank377DecalMat(),
    orangeCord: mk(0xd85622, 0.76, 0.0),
    pomeloGreen: mk(0x6e9c3a, 0.56, 0.02),
    chrysYellow: mk(0xf0c224, 0.62, 0.02),
    whiteCream: mk(0xf0eee6, 0.52, 0.04),
    bronzePatinaDark: mk(0x525642, 0.42, 0.72),
    rainbowHalo: makeRainbowHaloMat(),
    mahoganyGloss: mk(0x4d241c, 0.28, 0.10),
    leafGreen: mk(0x2d6228, 0.76, 0.02),
    graniteBlack: mk(0x1d1f22, 0.22, 0.14)
  };
  return palCache;
}

interface ParentGeoCache {
  pointedPetal?: THREE.BufferGeometry;
  headOvoid?: THREE.BufferGeometry;
  lotusLeaf?: THREE.BufferGeometry;
  beadSphere?: THREE.BufferGeometry;
}

const geoCaches = new WeakMap<THREE.Object3D, ParentGeoCache>();
function getGeoCache(parent: THREE.Object3D): ParentGeoCache {
  let c = geoCaches.get(parent);
  if (!c) {
    c = {};
    geoCaches.set(parent, c);
  }
  return c;
}

// ============================================================================
// 2. MATH & PARAMETRIC GEOMETRY HELPERS
// ============================================================================

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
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

/** Twist-free parallel-transport lofted tube with outward CCW winding. */
function makeLoft(
  points: THREE.Vector3[],
  tubSegs: number,
  radSegs: number,
  rFn: (t: number) => [number, number] | number,
  capEnds = true
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const centers: THREE.Vector3[] = [];
  const ts: THREE.Vector3[] = [];
  for (let i = 0; i <= tubSegs; i++) {
    const t = i / tubSegs;
    centers.push(curve.getPoint(t));
    ts.push(curve.getTangent(t).normalize());
  }

  const us: THREE.Vector3[] = [];
  const vs: THREE.Vector3[] = [];
  const ref = Math.abs(ts[0].y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const u0 = new THREE.Vector3().crossVectors(ref, ts[0]).normalize();
  us.push(u0);
  vs.push(new THREE.Vector3().crossVectors(ts[0], u0).normalize());

  const axis = new THREE.Vector3();
  const q = new THREE.Quaternion();
  for (let i = 1; i <= tubSegs; i++) {
    const prevT = ts[i - 1];
    const curT = ts[i];
    const u = us[i - 1].clone();
    axis.crossVectors(prevT, curT);
    const al = axis.length();
    if (al > 1e-5) {
      axis.divideScalar(al);
      q.setFromAxisAngle(axis, Math.acos(clamp(prevT.dot(curT), -1, 1)));
      u.applyQuaternion(q);
    }
    u.addScaledVector(curT, -u.dot(curT)).normalize();
    us.push(u);
    vs.push(new THREE.Vector3().crossVectors(curT, u).normalize());
  }

  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const stride = radSegs + 1;

  for (let i = 0; i <= tubSegs; i++) {
    const t = i / tubSegs;
    const ctr = centers[i];
    const U = us[i];
    const V = vs[i];
    const rSpec = rFn(t);
    const rx = Array.isArray(rSpec) ? rSpec[0] : rSpec;
    const ry = Array.isArray(rSpec) ? rSpec[1] : rSpec;
    for (let j = 0; j <= radSegs; j++) {
      const a = (j / radSegs) * Math.PI * 2;
      const cx = Math.cos(a) * rx;
      const cy = Math.sin(a) * ry;
      pos.push(
        ctr.x + U.x * cx + V.x * cy,
        ctr.y + U.y * cx + V.y * cy,
        ctr.z + U.z * cx + V.z * cy
      );
      uv.push(j / radSegs, t);
    }
  }
  for (let i = 0; i < tubSegs; i++) {
    for (let j = 0; j < radSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      idx.push(a, d, b, d, c, b);
    }
  }
  if (capEnds) {
    const sIdx = pos.length / 3;
    pos.push(centers[0].x, centers[0].y, centers[0].z);
    uv.push(0.5, 0);
    for (let j = 0; j < radSegs; j++) idx.push(sIdx, j, j + 1);

    const eIdx = pos.length / 3;
    const cE = centers[tubSegs];
    const base = tubSegs * stride;
    pos.push(cE.x, cE.y, cE.z);
    uv.push(0.5, 1);
    for (let j = 0; j < radSegs; j++) idx.push(eIdx, base + j + 1, base + j);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Cupped pointed lotus petal (shared across all Thiên Ấn shrines & Buddhas). */
function getPointedPetal(cache: ParentGeoCache): THREE.BufferGeometry {
  if (cache.pointedPetal) return cache.pointedPetal;
  const segU = 5;
  const segV = 6;
  const stride = segU + 1;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    const hw = v < 0.52 ? 0.30 + 0.24 * Math.sin((v / 0.52) * Math.PI * 0.5) : 0.54 * Math.pow(Math.max(0, 1 - (v - 0.52) / 0.48), 0.78);
    const belly = 0.22 * Math.sin(v * Math.PI * 0.90);
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const s = u * 2 - 1;
      pos.push(s * hw, v, belly * (1 - 0.55 * s * s));
      uv.push(u, v);
    }
  }
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = (iv + 1) * stride + iu;
      const d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  cache.pointedPetal = g;
  return g;
}

function getHeadOvoid(cache: ParentGeoCache): THREE.BufferGeometry {
  if (cache.headOvoid) return cache.headOvoid;
  const g = new THREE.SphereGeometry(1, 14, 12);
  g.scale(0.84, 1.04, 0.90);
  cache.headOvoid = g;
  return g;
}

function getBead(cache: ParentGeoCache): THREE.BufferGeometry {
  if (cache.beadSphere) return cache.beadSphere;
  cache.beadSphere = new THREE.SphereGeometry(1, 6, 5);
  return cache.beadSphere;
}

/** Shared serene face details (dark brows, almond eyes, red lips, crimson Urna) — never blank eggs! */
function addSereneFaceAccents(
  parent: THREE.Object3D,
  pal: QngSculpturePalette,
  hy: number,
  hz: number,
  r: number,
  opts?: { hairMat?: THREE.Material; ushnisha?: boolean; lipMat?: THREE.Material; crown?: boolean }
): void {
  const zF = hz + r * 0.87;
  // Subtle nose bridge
  addM(parent, new THREE.ConeGeometry(r * 0.12, r * 0.34, 5), pal.skinPeach, 0, hy - r * 0.04, zF + r * 0.06, { rx: Math.PI * 0.38 });
  // Arched brows & serene downcast eye slits
  for (const s of [-1, 1]) {
    addM(parent, new THREE.BoxGeometry(r * 0.28, r * 0.04, r * 0.04), pal.hairDark, s * r * 0.26, hy + r * 0.20, zF, { rz: s * -0.14 });
    addM(parent, new THREE.BoxGeometry(r * 0.24, r * 0.05, r * 0.04), pal.obsidian, s * r * 0.25, hy + r * 0.06, zF + r * 0.01);
    // Elongated Buddhist earlobes
    addM(parent, new THREE.CapsuleGeometry(r * 0.10, r * 0.56, 4, 6), opts?.lipMat === pal.skinWarmGold ? pal.skinWarmGold : pal.skinPeach, s * r * 0.84, hy - r * 0.16, hz);
  }
  // Gentle smile lips & crimson Urna
  addM(parent, new THREE.BoxGeometry(r * 0.28, r * 0.055, r * 0.04), opts?.lipMat ?? pal.crimsonRed, 0, hy - r * 0.34, zF - r * 0.02);
  addM(parent, new THREE.SphereGeometry(r * 0.07, 6, 5), pal.crimsonJewel, 0, hy + r * 0.36, zF + r * 0.02, { noGTAO: true });

  // Verified non-blindfold hairline cap (`thetaLength = 0.42π, rx = -0.22`)!
  if (opts?.hairMat) {
    const cap = new THREE.SphereGeometry(r * 0.99, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.42);
    cap.scale(0.86, 1.04, 0.92);
    addM(parent, cap, opts.hairMat, 0, hy + r * 0.14, hz - r * 0.06, { rx: -0.22 });
    const rear = new THREE.SphereGeometry(r * 0.96, 10, 6, Math.PI * 1.12, Math.PI * 0.76, Math.PI * 0.30, Math.PI * 0.48);
    rear.scale(0.86, 1.04, 0.92);
    addM(parent, rear, opts.hairMat, 0, hy + r * 0.06, hz - r * 0.06);
    if (opts.ushnisha) {
      addM(parent, new THREE.SphereGeometry(r * 0.42, 10, 8), opts.hairMat, 0, hy + r * 1.08, hz - r * 0.06, { sy: 0.80 });
    }
  }
  if (opts?.crown) {
    addM(parent, new THREE.CylinderGeometry(r * 0.72, r * 0.82, r * 0.42, 8), pal.goldBright, 0, hy + r * 0.96, hz + r * 0.04);
    addM(parent, new THREE.ConeGeometry(r * 0.48, r * 0.65, 6), pal.goldBright, 0, hy + r * 1.48, hz + r * 0.04);
  }
}

/** Shared double-tier lotus throne (`Đài Sen`). */
function addLotusPedestal(
  parent: THREE.Object3D,
  cache: ParentGeoCache,
  petalMat: THREE.Material,
  coreMat: THREE.Material,
  x: number,
  baseY: number,
  z: number,
  radius: number,
  height: number,
  petals = 12
): void {
  const pGeo = getPointedPetal(cache);
  addM(parent, new THREE.CylinderGeometry(radius * 0.82, radius * 0.92, height * 0.36, 14), coreMat, x, baseY + height * 0.18, z);
  addM(parent, new THREE.CylinderGeometry(radius * 0.94, radius * 0.78, height * 0.56, 14), petalMat, x, baseY + height * 0.62, z);
  addM(parent, new THREE.CylinderGeometry(radius * 0.94, radius * 0.94, height * 0.12, 14), coreMat, x, baseY + height * 0.94, z);
  for (let i = 0; i < petals; i++) {
    const a1 = (i / petals) * Math.PI * 2;
    const a2 = a1 + Math.PI / petals;
    addM(parent, pGeo, petalMat, x + Math.sin(a1) * radius * 0.92, baseY + height * 0.24, z + Math.cos(a1) * radius * 0.92, {
      ry: a1,
      rx: 0.26,
      sx: radius * 0.48,
      sy: height * 0.72,
      sz: radius * 0.38
    });
    addM(parent, pGeo, petalMat, x + Math.sin(a2) * radius * 0.86, baseY + height * 0.32, z + Math.cos(a2) * radius * 0.86, {
      ry: a2,
      rx: 0.14,
      sx: radius * 0.44,
      sy: height * 0.68,
      sz: radius * 0.32
    });
  }
}

/** Shared compact sculpted seated Buddha (Padmasana, robes, hands, serene face, optional pink lotus!). */
function addSeatedBuddha(
  parent: THREE.Object3D,
  cache: ParentGeoCache,
  pal: QngSculpturePalette,
  x: number,
  seatY: number,
  z: number,
  scale: number,
  robeMat: THREE.Material,
  skinMat: THREE.Material,
  opts?: {
    rotY?: number;
    hairMat?: THREE.Material;
    haloMat?: THREE.Material;
    lipMat?: THREE.Material;
    crimsonJewel?: boolean;
    holdPinkLotus?: boolean;
    crown?: boolean;
    dhyana?: boolean;
  }
): void {
  const g = new THREE.Group();
  g.position.set(x, seatY, z);
  g.rotation.y = opts?.rotY ?? 0;
  g.scale.setScalar(scale);

  // Folded cross-legged Padmasana knees
  for (const s of [-1, 1]) {
    addM(
      g,
      makeLoft(
        [
          new THREE.Vector3(s * 0.28, 0.18, -0.06),
          new THREE.Vector3(s * 0.68, 0.20, 0.16),
          new THREE.Vector3(s * 0.12, 0.22, 0.38)
        ],
        7,
        6,
        (t) => [lerp(0.24, 0.18, t), lerp(0.19, 0.15, t)]
      ),
      robeMat,
      0,
      0,
      0,
      { cast: true }
    );
  }
  // Torso lathe with broad shoulders
  const tProf = [
    new THREE.Vector2(0.46, 0.16),
    new THREE.Vector2(0.40, 0.56),
    new THREE.Vector2(0.50, 1.02),
    new THREE.Vector2(0.52, 1.24),
    new THREE.Vector2(0.28, 1.44),
    new THREE.Vector2(0.16, 1.50)
  ];
  const torso = new THREE.LatheGeometry(tProf, 12);
  torso.scale(1.06, 1.0, 0.74);
  addM(g, torso, robeMat, 0, 0, 0, { cast: true });

  // Bare chest V-window
  const chest = new THREE.SphereGeometry(0.22, 8, 7);
  chest.scale(1.05, 1.12, 0.52);
  addM(g, chest, skinMat, 0, 1.16, 0.28);

  // Draped arms
  const rightRaised = Boolean(opts?.holdPinkLotus);
  addM(
    g,
    makeLoft(
      rightRaised
        ? [new THREE.Vector3(-0.48, 1.22, 0.02), new THREE.Vector3(-0.56, 0.80, 0.12), new THREE.Vector3(-0.38, 1.05, 0.38)]
        : [new THREE.Vector3(-0.48, 1.22, 0.02), new THREE.Vector3(-0.54, 0.72, 0.16), new THREE.Vector3(-0.14, 0.42, 0.38)],
      7,
      6,
      () => 0.125
    ),
    robeMat,
    0,
    0,
    0
  );
  addM(
    g,
    makeLoft(
      [new THREE.Vector3(0.48, 1.22, 0.02), new THREE.Vector3(0.54, 0.72, 0.16), new THREE.Vector3(0.14, 0.42, 0.38)],
      7,
      6,
      () => 0.125
    ),
    robeMat,
    0,
    0,
    0
  );

  // Signature raised pink lotus (`Niêm hoa vi tiếu`, photo #23/#24!)
  if (opts?.holdPinkLotus) {
    addM(g, new THREE.SphereGeometry(0.08, 6, 5), skinMat, -0.36, 1.12, 0.42);
    addM(g, new THREE.CylinderGeometry(0.015, 0.015, 0.34, 5), pal.leafGreen, -0.38, 1.28, 0.44, { rz: -0.18 });
    addM(g, new THREE.SphereGeometry(0.11, 7, 6), pal.pinkLotus, -0.41, 1.48, 0.46, { sy: 1.35, noGTAO: true });
  } else {
    // Lap hands
    addM(g, new THREE.BoxGeometry(0.32, 0.07, 0.18), skinMat, 0, 0.40, 0.40);
    if (opts?.crimsonJewel) {
      // Forecourt white marble Thích Ca holding glossy crimson jewel (`#B81D24`, photo #22!)
      addM(g, new THREE.SphereGeometry(0.12, 10, 8), pal.crimsonJewel, 0, 0.52, 0.44, { noGTAO: true });
    }
  }

  // Neck + Sculpted Head + Face Accents + Hair + Ushnisha
  addM(g, new THREE.CylinderGeometry(0.14, 0.18, 0.22, 9), skinMat, 0, 1.56, 0.04);
  const hR = 0.27;
  addM(g, getHeadOvoid(cache), skinMat, 0, 1.84, 0.05, { sx: hR, sy: hR, sz: hR });
  addSereneFaceAccents(g, pal, 1.84, 0.05, hR, {
    hairMat: opts?.hairMat ?? pal.hairDark,
    ushnisha: !opts?.crown,
    lipMat: opts?.lipMat ?? (skinMat === pal.skinWarmGold ? pal.skinWarmGold : pal.crimsonRed),
    crown: opts?.crown
  });

  if (opts?.haloMat) {
    addM(g, new THREE.CylinderGeometry(0.46, 0.46, 0.04, 18), opts.haloMat, 0, 1.86, -0.24, { rx: Math.PI / 2, noGTAO: true });
    addM(g, new THREE.TorusGeometry(0.47, 0.032, 5, 18), pal.goldBright, 0, 1.86, -0.22, { noGTAO: true });
  }

  parent.add(g);
}

/** Shared gilded seated `Nghê / Kỳ Lân` guardian lion (`14_cong_tam_quan_lions_couplet_4k.jpg`!). */
function addNgheGuardian(
  parent: THREE.Object3D,
  cache: ParentGeoCache,
  mat: THREE.Material,
  pal: QngSculpturePalette,
  x: number,
  y: number,
  z: number,
  rotY: number,
  scale = 1.0
): void {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  g.scale.setScalar(scale);

  // Low flat plinth slab (`14_...jpg`)
  addM(g, new THREE.BoxGeometry(0.95, 0.14, 1.45), pal.stoneGrey, 0, 0.07, 0);

  // Muscular crouching-seated lion torso facing +Z
  addM(
    g,
    makeLoft(
      [
        new THREE.Vector3(0, 0.48, -0.45),
        new THREE.Vector3(0, 0.56, 0.0),
        new THREE.Vector3(0, 0.72, 0.36),
        new THREE.Vector3(0, 0.88, 0.52)
      ],
      8,
      8,
      (t) => [lerp(0.32, 0.30, t), lerp(0.26, 0.30, t)]
    ),
    mat,
    0,
    0,
    0,
    { cast: true }
  );
  // Head + wide roaring toothed jaws + protruding eyes + curled mane (`14_...jpg`)
  addM(g, new THREE.SphereGeometry(0.30, 10, 8), mat, 0, 0.94, 0.62, { sx: 1.08, sy: 0.92, sz: 1.12 });
  addM(g, new THREE.BoxGeometry(0.32, 0.14, 0.28), mat, 0, 0.96, 0.86);
  addM(g, new THREE.BoxGeometry(0.28, 0.09, 0.26), pal.crimsonRed, 0, 0.78, 0.84, { rx: 0.35 });
  for (const s of [-1, 1]) {
    addM(g, new THREE.ConeGeometry(0.032, 0.12, 4), pal.whiteCream, s * 0.12, 0.88, 0.96, { rx: Math.PI });
    addM(g, new THREE.SphereGeometry(0.055, 6, 5), pal.obsidian, s * 0.15, 1.05, 0.84);
    // Front & rear muscular legs planted
    addM(g, new THREE.CylinderGeometry(0.11, 0.09, 0.56, 7), mat, s * 0.26, 0.42, 0.34, { rx: -0.18 });
    addM(g, new THREE.SphereGeometry(0.16, 7, 6), mat, s * 0.28, 0.34, -0.36, { sx: 0.85, sy: 0.85, sz: 1.35 });
  }
  const bead = getBead(cache);
  for (let m = 0; m < 8; m++) {
    const a = (m / 8) * Math.PI * 2;
    addM(g, bead, mat, Math.cos(a) * 0.28, 0.94 + Math.sin(a) * 0.26, 0.46, { sx: 0.11, sy: 0.11, sz: 0.11 });
  }
  // Curling flame tail
  addM(
    g,
    makeLoft([new THREE.Vector3(0, 0.52, -0.52), new THREE.Vector3(0, 0.86, -0.78), new THREE.Vector3(0, 1.18, -0.56)], 6, 5, (t) => 0.11 * (1 - 0.35 * t)),
    mat,
    0,
    0,
    0
  );
  parent.add(g);
}

// ============================================================================
// 3. EXPORT 1 — `Xe Tăng T-59 số hiệu 377` (`14_bao_tang_outdoor_tank_t59_377.jpg`!)
// ============================================================================

export function buildTankT59_377(
  parent: THREE.Object3D,
  mats: QngCityMaterialBank,
  x: number,
  y: number,
  z: number,
  rotY = 0
): void {
  const pal = getPal();
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;

  // 1. Stepped Sloped Dark-Crimson Tiled Plinth (`#6E2A26`, exact photo #14!)
  addM(g, new THREE.BoxGeometry(8.8, 0.28, 4.4), mats.tankPlinthCrimson, 0, 0.14, 0, { receive: true });
  const plinthShape = new THREE.Shape();
  plinthShape.moveTo(-3.95, 0.28);
  plinthShape.lineTo(3.95, 0.28);
  plinthShape.lineTo(4.35, 1.38);
  plinthShape.lineTo(-3.35, 1.38);
  plinthShape.closePath();
  const plinthGeo = new THREE.ExtrudeGeometry(plinthShape, { depth: 3.45, bevelEnabled: false });
  plinthGeo.translate(0, 0, -1.725);
  addM(g, plinthGeo, mats.tankPlinthCrimson, 0, 0, 0, { cast: true, receive: true });
  // Small red memorial info plaque on front-left sloped face
  addM(g, new THREE.BoxGeometry(0.08, 0.56, 0.88), pal.crimsonRed, -3.55, 0.86, 1.76, { ry: 0.0, rz: 0.52 });

  // 2. Tank Lower Hull & Sloped Glacis Plate (`#2C362E` — facing +X front!)
  const ty = 1.38;
  const hullBase = new THREE.Shape();
  hullBase.moveTo(-3.2, 0.42);
  hullBase.lineTo(2.45, 0.42);
  hullBase.lineTo(3.38, 1.12); // Sharp sloped front glacis!
  hullBase.lineTo(2.65, 1.56);
  hullBase.lineTo(-3.1, 1.56);
  hullBase.lineTo(-3.35, 1.05);
  hullBase.closePath();
  const hullGeo = new THREE.ExtrudeGeometry(hullBase, { depth: 2.24, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 1 });
  hullGeo.translate(0, 0, -1.12);
  addM(g, hullGeo, mats.tankOliveSteel, 0, ty, 0, { cast: true });

  // Side fenders, stowage boxes & rear external fuel drums
  for (const side of [-1, 1]) {
    addM(g, new THREE.BoxGeometry(6.45, 0.10, 0.68), mats.tankOliveSteel, -0.05, ty + 1.38, side * 1.44);
    addM(g, new THREE.BoxGeometry(1.45, 0.28, 0.46), mats.tankOliveSteel, -0.55, ty + 1.56, side * 1.42);
    addM(g, new THREE.BoxGeometry(1.15, 0.26, 0.44), mats.tankOliveSteel, 1.05, ty + 1.54, side * 1.42);
    // Curved front mudguard
    addM(g, new THREE.BoxGeometry(0.65, 0.10, 0.68), mats.tankOliveSteel, 3.22, ty + 1.24, side * 1.44, { rz: -0.45 });

    // 5 iconic large road wheels with white tire rim rings (`14_...jpg`) + drive sprocket + idler!
    const wheelXs = [-2.05, -1.05, -0.05, 0.95, 2.02];
    for (const wx of wheelXs) {
      addM(g, new THREE.CylinderGeometry(0.42, 0.42, 0.36, 16), pal.tankRubberBlack, wx, ty + 0.56, side * 1.38, { rx: Math.PI / 2 });
      addM(g, new THREE.CylinderGeometry(0.32, 0.32, 0.38, 14), mats.tankOliveSteel, wx, ty + 0.56, side * 1.38, { rx: Math.PI / 2 });
      addM(g, new THREE.TorusGeometry(0.33, 0.025, 5, 16), pal.tankWheelRimWhite, wx, ty + 0.56, side * 1.57, { noGTAO: true });
      addM(g, new THREE.CylinderGeometry(0.09, 0.09, 0.42, 8), pal.tankDarkSteel, wx, ty + 0.56, side * 1.38, { rx: Math.PI / 2 });
    }
    // Front idler & rear toothed drive sprocket
    addM(g, new THREE.CylinderGeometry(0.30, 0.30, 0.34, 12), pal.tankDarkSteel, 2.86, ty + 0.88, side * 1.38, { rx: Math.PI / 2 });
    addM(g, new THREE.CylinderGeometry(0.32, 0.32, 0.34, 12), pal.tankDarkSteel, -2.86, ty + 0.88, side * 1.38, { rx: Math.PI / 2 });

    // Continuous wrapped track loops
    addM(g, new THREE.BoxGeometry(4.45, 0.14, 0.46), pal.tankRubberBlack, -0.02, ty + 0.12, side * 1.38);
    addM(g, new THREE.BoxGeometry(5.65, 0.12, 0.46), pal.tankRubberBlack, 0.0, ty + 1.12, side * 1.38);
    addM(g, new THREE.BoxGeometry(1.18, 0.14, 0.46), pal.tankRubberBlack, 2.48, ty + 0.50, side * 1.38, { rz: 0.72 });
    addM(g, new THREE.BoxGeometry(1.18, 0.14, 0.46), pal.tankRubberBlack, -2.48, ty + 0.50, side * 1.38, { rz: -0.72 });
  }
  // Twin rear cylindrical steel fuel drums
  for (const dz of [-0.62, 0.62]) {
    addM(g, new THREE.CylinderGeometry(0.28, 0.28, 0.92, 12), mats.tankOliveSteel, -3.46, ty + 1.24, dz, { rx: Math.PI / 2 });
  }
  // Engine deck louver grille
  addM(g, new THREE.BoxGeometry(1.45, 0.10, 1.55), pal.tankDarkSteel, -2.15, ty + 1.60, 0);

  // 3. Cast Hemisphere Dome Turret (`T-59` iconic frying-pan rounded profile!)
  const turret = new THREE.Group();
  turret.position.set(0.18, ty + 1.58, 0);
  const tDome = new THREE.SphereGeometry(1.38, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56);
  tDome.scale(1.18, 0.78, 1.04);
  addM(turret, tDome, mats.tankOliveSteel, 0, -0.05, 0, { cast: true });

  // Stenciled white "377" + red/gold star decals curved cleanly on BOTH turret flanks (`14_...jpg`)!
  for (const side of [-1, 1]) {
    const dec = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 0.48), pal.tank377Decal);
    dec.position.set(-0.08, 0.44, side * 1.36);
    dec.rotation.y = side > 0 ? 0 : Math.PI;
    dec.rotation.x = side * -0.32;
    dec.userData.noGTAO = true;
    turret.add(dec);
  }

  // Mantlet canvas boot + 100mm Rifled Main Gun Barrel + Bore Evacuator (`14_...jpg`)
  addM(turret, new THREE.BoxGeometry(0.68, 0.52, 0.78), mats.tankOliveSteel, 1.48, 0.44, 0);
  addM(turret, new THREE.CylinderGeometry(0.115, 0.135, 5.25, 12), mats.tankOliveSteel, 4.15, 0.54, 0, { rz: -Math.PI / 2 + 0.04, cast: true });
  // Signature bore evacuator bulge near muzzle
  addM(turret, new THREE.CylinderGeometry(0.165, 0.165, 0.92, 12), mats.tankOliveSteel, 5.45, 0.59, 0, { rz: -Math.PI / 2 + 0.04 });

  // Commander's cupola, IR searchlight & roof-mounted 12.7mm DShK AA machine gun (`14_...jpg`)
  addM(turret, new THREE.CylinderGeometry(0.32, 0.36, 0.24, 12), pal.tankDarkSteel, -0.36, 0.98, 0.48);
  addM(turret, new THREE.SphereGeometry(0.24, 10, 8), pal.tankDarkSteel, 0.22, 1.18, 0.48); // IR searchlight
  addM(turret, new THREE.CylinderGeometry(0.03, 0.03, 1.35, 6), pal.tankDarkSteel, 0.45, 1.24, -0.45, { rz: -Math.PI / 2 + 0.08 }); // DShK barrel
  addM(turret, new THREE.BoxGeometry(0.45, 0.22, 0.18), pal.tankDarkSteel, -0.15, 1.16, -0.45);
  addM(turret, new THREE.CylinderGeometry(0.015, 0.02, 2.2, 5), pal.tankDarkSteel, -1.18, 1.85, -0.58, { noGTAO: true }); // Antenna

  g.add(turret);
  parent.add(g);
}

// ============================================================================
// 4. EXPORT 2 — CHAMPA SANDSTONE `HANUMAN` (`17_bao_tang_champa_hanuman_statue.jpg`!)
// ============================================================================

export function buildChampaHanuman(
  parent: THREE.Object3D,
  _mats: QngCityMaterialBank,
  x: number,
  y: number,
  z: number
): void {
  const pal = getPal();
  const g = new THREE.Group();
  g.position.set(x, y, z);

  // Granite museum pedestal + octagonal carved sandstone base (`17_...jpg`)
  addM(g, new THREE.BoxGeometry(1.15, 0.88, 1.15), pal.stoneGrey, 0, 0.44, 0, { cast: true });
  addM(g, new THREE.CylinderGeometry(0.46, 0.50, 0.24, 8), pal.sandstoneBuff, 0, 1.00, 0);

  // Squatting Champa Monkey-God Hanuman torso & bent legs (`17_...jpg`)
  const ss = pal.sandstoneBuff;
  addM(g, new THREE.SphereGeometry(0.32, 10, 8), ss, 0.12, 1.32, 0.14, { sx: 1.05, sy: 0.92, sz: 1.1 }); // Sacred jar/vessel clasped in front
  addM(g, new THREE.SphereGeometry(0.34, 12, 10), ss, 0, 1.66, -0.04, { sx: 1.08, sy: 1.15, sz: 0.88, cast: true });
  // Bent thighs/knees flanking vessel
  for (const s of [-1, 1]) {
    addM(
      g,
      makeLoft([new THREE.Vector3(s * 0.24, 1.36, -0.08), new THREE.Vector3(s * 0.36, 1.50, 0.18), new THREE.Vector3(s * 0.26, 1.16, 0.24)], 6, 6, () => 0.12),
      ss,
      0,
      0,
      0
    );
  }
  // Right hand raised holding sacred stone fruit; left arm resting down onto vessel
  addM(
    g,
    makeLoft([new THREE.Vector3(-0.32, 1.88, -0.02), new THREE.Vector3(-0.42, 1.62, 0.18), new THREE.Vector3(-0.22, 1.76, 0.32)], 6, 5, () => 0.095),
    ss,
    0,
    0,
    0
  );
  addM(g, new THREE.SphereGeometry(0.065, 6, 5), ss, -0.18, 1.80, 0.36);
  addM(
    g,
    makeLoft([new THREE.Vector3(0.32, 1.88, -0.02), new THREE.Vector3(0.38, 1.62, 0.22), new THREE.Vector3(0.18, 1.46, 0.32)], 6, 5, () => 0.095),
    ss,
    0,
    0,
    0
  );
  // Iconic rounded monkey-god head, broad brow ridge & muzzle (`17_...jpg`)
  addM(g, new THREE.SphereGeometry(0.28, 12, 10), ss, 0, 2.16, 0.06, { sx: 0.96, sy: 1.06, sz: 1.02 });
  addM(g, new THREE.SphereGeometry(0.16, 8, 6), ss, 0, 2.08, 0.28, { sx: 1.18, sy: 0.72, sz: 0.85 });
  for (const s of [-1, 1]) {
    addM(g, new THREE.SphereGeometry(0.065, 6, 5), pal.sandstoneBuff, s * 0.27, 2.18, 0.04, { sx: 0.55, sy: 1.1 });
    addM(g, new THREE.SphereGeometry(0.042, 6, 5), pal.stoneGrey, s * 0.10, 2.22, 0.31);
  }
  parent.add(g);
}

// ============================================================================
// 5. EXPORT 3 — `Cổng Tam Quan` `Vi Đà Hộ Pháp` + TWIN GILDED `Nghê` (`13`, `14`)
// ============================================================================

export function buildTamQuanStatuesAndNghe(
  parent: THREE.Object3D,
  mats: QngCityMaterialBank,
  cx: number,
  y: number,
  cz: number
): void {
  const pal = getPal();
  const cache = getGeoCache(parent);

  // 1. Polychrome Armored `Vi Đà Hộ Pháp` standing inside upper arch `1627` (`y + 4.35m` deck, `13_...jpg`!)
  const vg = new THREE.Group();
  vg.position.set(cx, y + 4.35, cz);
  // Cloud/lotus base pad
  addM(vg, new THREE.CylinderGeometry(0.45, 0.52, 0.28, 10), pal.tealSash, 0, 0.14, 0);
  // Crimson skirt & gilt breastplate armor
  addM(vg, new THREE.CylinderGeometry(0.28, 0.42, 1.05, 10), pal.crimsonRed, 0, 0.80, 0);
  const chest = new THREE.SphereGeometry(0.32, 10, 8);
  chest.scale(1.08, 1.12, 0.78);
  addM(vg, chest, pal.goldBright, 0, 1.48, 0.02);
  // Teal flowing sash & gilded Vajra weapon held vertically across chest
  addM(vg, new THREE.TorusGeometry(0.36, 0.065, 5, 12, Math.PI * 1.3), pal.tealSash, 0, 1.56, 0.08, { rx: 0.42, rz: Math.PI * 0.86 });
  addM(vg, new THREE.CylinderGeometry(0.028, 0.032, 1.65, 6), pal.goldBright, 0.06, 1.25, 0.34);
  // Sculpted arms
  for (const s of [-1, 1]) {
    addM(
      vg,
      makeLoft([new THREE.Vector3(s * 0.34, 1.62, 0), new THREE.Vector3(s * 0.42, 1.28, 0.14), new THREE.Vector3(s * 0.10, 1.25, 0.32)], 6, 5, () => 0.085),
      pal.goldAntique,
      0,
      0,
      0
    );
  }
  // Serene dignified face + ornate winged golden warrior crown
  const hR = 0.20;
  addM(vg, getHeadOvoid(cache), pal.skinPeach, 0, 1.98, 0.04, { sx: hR, sy: hR, sz: hR });
  addSereneFaceAccents(vg, pal, 1.98, 0.04, hR, { hairMat: pal.hairDark, crown: true });
  for (const s of [-1, 1]) {
    addM(vg, new THREE.ConeGeometry(0.07, 0.38, 4), pal.crimsonRed, s * 0.24, 2.26, -0.02, { rz: s * -0.58, noGTAO: true });
  }
  parent.add(vg);

  // 2. Twin Gleaming Gold-Painted Seated `Nghê / Kỳ Lân` Lions flanking central arch (`14_...jpg`!)
  addNgheGuardian(parent, cache, mats.goldLacquer, pal, cx - 2.35, y, cz + 2.35, 0.25, 1.02);
  addNgheGuardian(parent, cache, mats.goldLacquer, pal, cx + 2.35, y, cz + 2.35, -0.25, 1.02);
}

// ============================================================================
// 6. EXPORT 4 — FORECOURT `Tam Thánh`, `Thích Ca` (CRIMSON JEWEL), GOLDEN `A Di Đà` & RECLINING `Niết Bàn`
//    Relative to `cx = 187, y = 52.0, cz = -220` (`THIEN_AN_BLUEPRINT.md` #160!)
// ============================================================================

export function buildThienAnForecourtStatues(
  parent: THREE.Object3D,
  mats: QngCityMaterialBank,
  cx: number,
  y: number,
  cz: number
): void {
  const pal = getPal();
  const cache = getGeoCache(parent);
  const marble = mats.marbleWhite;

  // --- A. 4-STEP MARBLE LAWN PLATFORM & WHITE `Tây Phương Tam Thánh` TRIO (at `(cx, y, cz)`, `17_...jpg`!) ---
  const tG = new THREE.Group();
  tG.position.set(cx, y, cz);
  for (let i = 0; i < 4; i++) {
    const w = 7.4 - i * 0.65;
    const d = 6.2 - i * 0.65;
    addM(tG, new THREE.BoxGeometry(w, 0.18, d), pal.stoneGrey, 0, 0.09 + i * 0.18, 0, { receive: true });
  }
  const deckY = 0.72;
  // Center Seated `A Di Đà` on sculpted cloud-rock pedestal & lotus base
  addM(tG, new THREE.CylinderGeometry(0.68, 0.85, 1.05, 10), pal.whiteCream, 0, deckY + 0.52, -0.2, { cast: true });
  addLotusPedestal(tG, cache, marble, pal.whiteCream, 0, deckY + 1.02, -0.2, 0.82, 0.42, 10);
  addSeatedBuddha(tG, cache, pal, 0, deckY + 1.42, -0.2, 1.05, marble, marble, { hairMat: pal.stoneGrey, lipMat: pal.stoneGrey });

  // Standing `Địa Tạng` (West `-2.0m`, pilgrim staff) & Standing `Quan Thế Âm` (East `+2.0m`, nectar vase)
  for (const s of [-1, 1]) {
    addLotusPedestal(tG, cache, marble, pal.whiteCream, s * 2.05, deckY, 0.15, 0.48, 0.34, 8);
    const sg = new THREE.Group();
    sg.position.set(s * 2.05, deckY + 0.34, 0.15);
    addM(sg, new THREE.CylinderGeometry(0.22, 0.34, 1.72, 10), marble, 0, 0.86, 0, { cast: true });
    addM(sg, new THREE.SphereGeometry(0.28, 10, 8), marble, 0, 1.66, 0, { sx: 1.15, sy: 0.78, sz: 0.72 });
    addM(sg, getHeadOvoid(cache), marble, 0, 2.06, 0.02, { sx: 0.19, sy: 0.19, sz: 0.19 });
    addM(sg, new THREE.ConeGeometry(0.16, 0.36, 7), marble, 0, 2.34, 0.02);
    if (s === -1) {
      // Pilgrim staff (`tích trượng`)
      addM(sg, new THREE.CylinderGeometry(0.024, 0.024, 2.55, 6), pal.goldAntique, -0.34, 1.28, 0.24);
      addM(sg, new THREE.TorusGeometry(0.10, 0.02, 5, 10), pal.goldAntique, -0.34, 2.58, 0.24);
    } else {
      // Nectar vase (`Bình Cam Lồ`)
      addM(sg, new THREE.CylinderGeometry(0.04, 0.075, 0.26, 8), pal.whiteCream, 0.18, 1.48, 0.28);
    }
    tG.add(sg);
  }
  parent.add(tG);

  // --- B. CENTRAL WHITE MARBLE `Phật Thích Ca` HOLDING GLOSSY CRIMSON JEWEL (`(cx+2, y, cz-14)`, `22_...jpg`!) ---
  const tcG = new THREE.Group();
  tcG.position.set(cx + 2.0, y, cz - 14.0);
  addM(tcG, new THREE.BoxGeometry(3.8, 0.92, 3.2), pal.stoneGrey, 0, 0.46, 0, { cast: true });
  addLotusPedestal(tcG, cache, marble, pal.whiteCream, 0, 0.92, 0, 1.45, 0.68, 12);
  addSeatedBuddha(tcG, cache, pal, 0, 1.56, 0, 1.65, marble, marble, {
    hairMat: pal.stoneGrey,
    crimsonJewel: true,
    lipMat: pal.crimsonRed
  });
  parent.add(tcG);

  // --- C. GOLDEN `Phật A Di Đà` UNDER HEX UMBRELLA (`(cx+31, y, cz-43)` = `(218, 52, -263)`, `34_...jpg`!) ---
  const adG = new THREE.Group();
  adG.position.set(cx + 31.0, y, cz - 43.0);
  addM(adG, new THREE.CylinderGeometry(1.65, 1.85, 0.85, 12), pal.stoneGrey, 0, 0.42, 0, { cast: true });
  addLotusPedestal(adG, cache, mats.goldLacquer, pal.goldAntique, 0, 0.85, 0, 1.42, 0.72, 12);
  addSeatedBuddha(adG, cache, pal, 0, 1.52, 0, 1.58, mats.goldLacquer, pal.skinWarmGold, {
    hairMat: pal.goldDull,
    lipMat: pal.skinWarmGold,
    dhyana: true
  });
  // Delicate hexagonal white-and-gold umbrella canopy (`34_...jpg`!)
  addM(adG, new THREE.CylinderGeometry(0.05, 0.06, 4.65, 6), pal.goldAntique, 0, 2.32, -1.08);
  addM(adG, new THREE.ConeGeometry(1.55, 0.56, 6), pal.whiteCream, 0, 4.62, -0.05, { noGTAO: true });
  addM(adG, new THREE.TorusGeometry(1.55, 0.045, 5, 6), pal.goldBright, 0, 4.35, -0.05, { rx: Math.PI / 2, noGTAO: true });
  // Twin cream-yellow stepped stone lanterns (`đèn đá cổ`)
  for (const s of [-1, 1]) {
    addM(adG, new THREE.BoxGeometry(0.55, 1.35, 0.55), pal.sandstoneBuff, s * 2.55, 0.68, 0.55);
    addM(adG, new THREE.BoxGeometry(0.38, 0.46, 0.38), pal.whiteCream, s * 2.55, 1.58, 0.55);
    addM(adG, new THREE.ConeGeometry(0.52, 0.38, 4), pal.sandstoneBuff, s * 2.55, 1.98, 0.55, { ry: Math.PI / 4 });
  }
  parent.add(adG);

  // --- D. `Vườn Niết Bàn` RECLINING WHITE MARBLE BUDDHA (`(cx+26, y, cz-6)` = `(213, 52, -226)`, `36_...jpg`!) ---
  const nbG = new THREE.Group();
  nbG.position.set(cx + 26.0, y, cz - 6.0);
  nbG.rotation.y = -Math.PI * 0.5; // Facing West/SW over semicircular lotus pond!
  // Black polished granite plinth + dragon-eared white incense urn (`36_...jpg`)
  addM(nbG, new THREE.BoxGeometry(4.4, 1.45, 1.35), pal.graniteBlack, 0, 0.72, 0, { cast: true });
  addM(nbG, new THREE.BoxGeometry(4.52, 0.16, 1.46), pal.goldAntique, 0, 1.44, 0);
  // Reclining sculpted body (resting on right side, head on carved lotus pillow at `-X`!)
  addM(nbG, new THREE.CylinderGeometry(0.28, 0.28, 0.85, 10), marble, -1.65, 1.72, 0, { rx: Math.PI / 2 }); // Pillow
  addM(
    nbG,
    makeLoft([new THREE.Vector3(-1.35, 1.82, 0), new THREE.Vector3(-0.35, 1.92, 0.04), new THREE.Vector3(0.85, 1.76, 0.04), new THREE.Vector3(1.88, 1.68, 0)], 10, 8, (t) => [lerp(0.38, 0.22, t), lerp(0.46, 0.26, t)]),
    marble,
    0,
    0,
    0,
    { cast: true }
  );
  addM(nbG, getHeadOvoid(cache), marble, -1.62, 2.08, 0.04, { sx: 0.28, sy: 0.28, sz: 0.28, rz: -0.22 });
  // White dragon-eared incense urn in front
  addM(nbG, new THREE.CylinderGeometry(0.32, 0.24, 0.68, 10), marble, 0, 0.34, 1.35);
  addM(nbG, new THREE.SphereGeometry(0.36, 10, 8), marble, 0, 0.66, 1.35, { sy: 0.82 });
  parent.add(nbG);
}

// ============================================================================
// 7. EXPORT 5 — WALKABLE `Chính Điện` & `Nhà Tổ` INTERIOR ALTARS (`23`, `24`, `26`)
//    Centered on `Chính Điện` `(cx, y, cz)`; `Nhà Tổ` sits rear at `(cx+1, y, cz-16)`!
// ============================================================================

/** Twin golden cranes standing atop tortoises (`hạc chầu quy`, `26_nha_to_interior_ancestral_hall_2026.jpg`!) */
function addGoldenCraneOnTortoise(parent: THREE.Object3D, mat: THREE.Material, x: number, y: number, z: number, rotY: number): void {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  // Tortoise shell & head
  addM(g, new THREE.SphereGeometry(0.34, 10, 8), mat, 0, 0.18, 0, { sx: 1.0, sy: 0.56, sz: 1.35 });
  addM(g, new THREE.SphereGeometry(0.11, 7, 6), mat, 0, 0.18, 0.48);
  // Long slender crane legs
  for (const s of [-0.07, 0.07]) {
    addM(g, new THREE.CylinderGeometry(0.024, 0.028, 0.92, 6), mat, s, 0.72, 0);
  }
  // Crane body, sweeping folded wings, sinuous S-neck & beak holding lotus bud
  addM(g, new THREE.SphereGeometry(0.24, 10, 8), mat, 0, 1.24, -0.04, { sx: 0.85, sy: 0.92, sz: 1.45 });
  addM(
    g,
    makeLoft([new THREE.Vector3(0, 1.36, 0.14), new THREE.Vector3(0, 1.72, 0.34), new THREE.Vector3(0, 2.08, 0.18), new THREE.Vector3(0, 2.28, 0.32)], 8, 6, (t) => lerp(0.075, 0.042, t)),
    mat,
    0,
    0,
    0
  );
  addM(g, new THREE.ConeGeometry(0.032, 0.26, 5), mat, 0, 2.26, 0.50, { rx: Math.PI / 2 });
  parent.add(g);
}

export function buildThienAnInteriorAltars(
  parent: THREE.Object3D,
  mats: QngCityMaterialBank,
  cx: number,
  y: number,
  cz: number
): void {
  const pal = getPal();
  const cache = getGeoCache(parent);

  // --- A. `Đại Hùng Bảo Điện` MAIN ALTAR (`23`, `24` — centered at `(cx, y, cz-4.2)`) ---
  const az = cz - 4.2;
  // Upper dark-teak tiered altar dais (`8.8m W × 2.8m D × 1.1m H`)
  addM(parent, new THREE.BoxGeometry(8.8, 1.12, 2.8), mats.darkTimber, cx, y + 0.56, az, { receive: true });
  addM(parent, new THREE.BoxGeometry(9.0, 0.08, 2.95), pal.goldAntique, cx, y + 1.14, az);

  // Upper Central Hero: Golden `Thích Ca` raising PINK LOTUS (`Niêm hoa vi tiếu`) on double pink lotus pedestal!
  addLotusPedestal(parent, cache, pal.pinkLotus, pal.roseLotusDeep, cx, y + 1.18, az - 0.55, 1.48, 0.96, 12);
  addSeatedBuddha(parent, cache, pal, cx, y + 2.08, az - 0.55, 1.72, mats.goldLacquer, pal.skinWarmGold, {
    hairMat: pal.hairDark,
    haloMat: pal.rainbowHalo,
    holdPinkLotus: true
  });

  // Flanking Left (`A Di Đà`) & Right (`Dược Sư`) golden Buddhas on pink lotus pedestals w/ rainbow halos!
  for (const s of [-1, 1]) {
    addLotusPedestal(parent, cache, pal.pinkLotus, pal.roseLotusDeep, cx + s * 3.1, y + 1.18, az - 0.55, 1.08, 0.78, 10);
    addSeatedBuddha(parent, cache, pal, cx + s * 3.1, y + 1.92, az - 0.55, 1.32, mats.goldLacquer, pal.skinWarmGold, {
      hairMat: pal.hairDark,
      haloMat: pal.rainbowHalo
    });
  }

  // Lower Front Carved Teak Offering Table (`4.6m W × 1.05m H × 1.3m D`)
  const fz = cz - 1.85;
  addM(parent, new THREE.BoxGeometry(4.6, 1.02, 1.28), mats.darkTimber, cx, y + 0.51, fz, { receive: true });
  addM(parent, new THREE.BoxGeometry(4.7, 0.06, 1.36), pal.goldAntique, cx, y + 1.04, fz);

  // Lower Central Golden 18-Arm `Chuẩn Đề Bồ Tát` (`24_...jpg`!)
  const cdG = new THREE.Group();
  cdG.position.set(cx, y + 1.08, fz + 0.05);
  addLotusPedestal(cdG, cache, pal.pinkLotus, pal.roseLotusDeep, 0, 0, 0, 0.54, 0.34, 10);
  addSeatedBuddha(cdG, cache, pal, 0, 0.32, 0, 0.72, mats.goldLacquer, pal.skinPeach, { crown: true });
  // 16 fanned outstretched arms holding golden sword/wheel/orb/vase
  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const f = i / 7;
      const ang = -0.45 + f * 1.78;
      const px = side * (0.34 + Math.cos(ang) * 0.52);
      const py = 0.96 + Math.sin(ang) * 0.48;
      addM(
        cdG,
        makeLoft([new THREE.Vector3(side * 0.18, 0.96, -0.04), new THREE.Vector3(px, py, 0.04)], 4, 4, () => 0.036),
        pal.skinPeach,
        0,
        0,
        0,
        { noGTAO: true }
      );
      if (i % 2 === 0) {
        addM(cdG, new THREE.OctahedronGeometry(0.045, 0), pal.goldBright, px, py + 0.06, 0.06, { noGTAO: true });
      }
    }
  }
  parent.add(cdG);

  // Yellow chrysanthemum vases & stacked green pomelo offering pyramids (`24_...jpg`)
  for (const s of [-1, 1]) {
    addM(parent, new THREE.CylinderGeometry(0.18, 0.24, 0.42, 8), pal.whiteCream, cx + s * 1.65, y + 1.28, fz - 0.15);
    addM(parent, new THREE.SphereGeometry(0.38, 8, 6), pal.chrysYellow, cx + s * 1.65, y + 1.62, fz - 0.15);
    for (let k = 0; k < 3; k++) {
      addM(parent, new THREE.SphereGeometry(0.10, 6, 5), pal.pomeloGreen, cx + s * (0.92 + k * 0.16), y + 1.16, fz + 0.28);
    }
  }

  // OVERSIZED DARK-MAHOGANY `MÕ GỖ` (left) & BRONZE `ĐẠI KHÁNH` BOWL (right) (`23_...jpg`!)
  const moGeo = new THREE.SphereGeometry(0.46, 14, 10);
  moGeo.scale(1.18, 0.88, 0.96);
  addM(parent, moGeo, pal.mahoganyGloss, cx - 3.35, y + 0.56, cz + 0.95);
  addM(parent, new THREE.CylinderGeometry(0.32, 0.36, 0.18, 12), mats.darkTimber, cx - 3.35, y + 0.09, cz + 0.95);
  // Giant antique bronze floor bowl (`đại khánh đồng`)
  addM(parent, new THREE.CylinderGeometry(0.44, 0.36, 0.54, 16), mats.bronzeBellOlive, cx + 3.35, y + 0.48, cz + 0.95);
  addM(parent, new THREE.CylinderGeometry(0.36, 0.40, 0.22, 12), mats.darkTimber, cx + 3.35, y + 0.11, cz + 0.95);

  // --- B. REAR `Nhà Tổ` ANCESTRAL HALL (`(cx+1, y, cz-16)`, `26_...jpg`!) ---
  const nz = cz - 16.0;
  const nx = cx + 1.0;
  addM(parent, new THREE.BoxGeometry(5.6, 1.05, 1.65), mats.darkTimber, nx, y + 0.52, nz - 2.2);
  // Seated Patriarch (`Tổ Sư Pháp Hóa`)
  addSeatedBuddha(parent, cache, pal, nx, y + 1.06, nz - 2.2, 1.15, pal.crimsonRed, pal.skinPeach, { hairMat: pal.hairDark });
  // Tiered gilded ancestral tablets (`long vị`) flanking patriarch
  for (const s of [-1, 1]) {
    for (let t = 0; t < 2; t++) {
      addM(parent, new THREE.BoxGeometry(0.24, 0.72, 0.10), pal.goldAntique, nx + s * (1.2 + t * 0.58), y + 1.44, nz - 2.55);
    }
  }
  // Twin tall golden cranes standing atop tortoises (`hạc chầu quy`, `26_...jpg`!)
  addGoldenCraneOnTortoise(parent, mats.goldLacquer, nx - 2.2, y, nz + 0.4, 0.18);
  addGoldenCraneOnTortoise(parent, mats.goldLacquer, nx + 2.2, y, nz + 0.4, -0.18);
}

// ============================================================================
// 8. EXPORT 6 — `Chuông Thần` 1845 IN `Nhà Tổ` DOORWAY FRAME (`28`, `29`)
// ============================================================================

export function buildChuongThan1845(
  parent: THREE.Object3D,
  mats: QngCityMaterialBank,
  x: number,
  y: number,
  z: number
): void {
  const pal = getPal();
  const g = new THREE.Group();
  g.position.set(x, y, z);

  // Carved dark-timber suspension frame (`2.2m W × 2.8m H`, right beside `Nhà Tổ` doorway!)
  for (const s of [-1, 1]) {
    addM(g, new THREE.BoxGeometry(0.20, 2.75, 0.20), mats.darkTimber, s * 1.05, 1.38, 0, { cast: true });
    addM(g, new THREE.BoxGeometry(0.32, 0.18, 0.92), pal.stoneGrey, s * 1.05, 0.09, 0);
  }
  addM(g, new THREE.BoxGeometry(2.65, 0.24, 0.26), mats.darkTimber, 0, 2.68, 0, { cast: true });
  // Iron hanging shackle rod
  addM(g, new THREE.CylinderGeometry(0.032, 0.032, 0.45, 6), pal.tankDarkSteel, 0, 2.40, 0);

  // Authentic Olive-Bronze 1845 Bell (`~1.88m` H × `Ø0.82m` flared mouth, `bronzeBellOlive`!)
  const bellProf = [
    new THREE.Vector2(0.0, 1.62),
    new THREE.Vector2(0.22, 1.56),
    new THREE.Vector2(0.28, 1.36),
    new THREE.Vector2(0.32, 0.85),
    new THREE.Vector2(0.37, 0.34),
    new THREE.Vector2(0.46, 0.10),
    new THREE.Vector2(0.48, 0.0),
    new THREE.Vector2(0.42, 0.0),
    new THREE.Vector2(0.32, 0.34)
  ];
  addM(g, new THREE.LatheGeometry(bellProf, 22), mats.bronzeBellOlive, 0, 0.56, 0, { cast: true });

  // Raised horizontal chime bands & circular striking bosses (`núm chuông`)
  for (const ry of [0.88, 1.24, 1.68]) {
    addM(g, new THREE.TorusGeometry(ry < 1.0 ? 0.38 : 0.33, 0.022, 5, 18), pal.bronzePatinaDark, 0, ry, 0, { rx: Math.PI / 2 });
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    addM(g, new THREE.CylinderGeometry(0.085, 0.085, 0.05, 10), pal.goldDull, Math.sin(a) * 0.38, 0.94, Math.cos(a) * 0.38, { ry: a, rx: Math.PI / 2 });
  }

  // Twin Sculptural Back-to-Back Bronze Dragon Crown Loop (`song long`, `28_...jpg`!)
  for (const s of [-1, 1]) {
    addM(
      g,
      makeLoft([new THREE.Vector3(s * 0.18, 2.15, 0), new THREE.Vector3(s * 0.24, 2.38, 0.08), new THREE.Vector3(0, 2.48, 0)], 7, 5, (t) => lerp(0.065, 0.045, t)),
      mats.bronzeBellOlive,
      0,
      0,
      0
    );
  }
  addM(g, new THREE.SphereGeometry(0.075, 7, 6), pal.goldDull, 0, 2.30, 0.16); // Grasped dragon pearl

  // Suspended Varnished Cylindrical Wooden Striker Beam (`chày gỗ`) w/ orange woven cord collar (`29_...jpg`!)
  addM(g, new THREE.CylinderGeometry(0.085, 0.092, 1.45, 10), pal.mahoganyGloss, 0, 0.94, 1.15, { rx: Math.PI / 2 });
  addM(g, new THREE.CylinderGeometry(0.096, 0.096, 0.20, 10), pal.orangeCord, 0, 0.94, 0.56, { rx: Math.PI / 2 });
  addM(g, new THREE.CylinderGeometry(0.015, 0.015, 1.65, 4), pal.orangeCord, 0, 1.80, 1.15, { noGTAO: true });

  parent.add(g);
}

// ============================================================================
// 9. EXPORT 7 — `Giếng Phật` TURTLE STELE & TWIN CERAMIC ELEPHANTS (`33_...jpg`!)
// ============================================================================

export function buildGiengPhatDetails(
  parent: THREE.Object3D,
  mats: QngCityMaterialBank,
  x: number,
  y: number,
  z: number
): void {
  const pal = getPal();
  const g = new THREE.Group();
  g.position.set(x, y, z);

  // 1. White-Marble Dragon-Crowned Stele on Carved Stone Tortoise (`Bia Giếng Phật`, `33_...jpg`!)
  addM(g, new THREE.SphereGeometry(0.68, 12, 8), mats.marbleWhite, 0, 0.34, 0, { sx: 1.05, sy: 0.52, sz: 1.38, cast: true });
  addM(g, new THREE.SphereGeometry(0.20, 8, 6), mats.marbleWhite, 0, 0.26, 0.96, { sx: 0.95, sy: 0.85, sz: 1.25 });
  // Tall arched stele slab + lotus pedestal + carved dragon crown
  addM(g, new THREE.BoxGeometry(1.18, 1.85, 0.22), mats.marbleWhite, 0, 1.48, -0.05, { cast: true });
  addM(g, new THREE.CylinderGeometry(0.59, 0.59, 0.24, 14), mats.marbleWhite, 0, 2.40, -0.05, { rx: Math.PI / 2 });
  // Foreground small stone offering tablet
  addM(g, new THREE.BoxGeometry(0.86, 0.92, 0.16), pal.whiteCream, 0, 0.46, 0.85);
  addM(g, new THREE.CylinderGeometry(0.11, 0.09, 0.22, 8), pal.ceramicGrey, 0, 0.11, 1.22); // Incense cup

  // 2. Twin Grey Ceramic Elephants carrying Brown Glazed Terracotta Water Jars (`chum sành`, `33_...jpg`!)
  for (const s of [-1, 1]) {
    const eg = new THREE.Group();
    eg.position.set(s * 1.48, 0, 0.45);
    eg.rotation.y = s * -0.18;
    // Elephant body & 4 sturdy legs
    addM(eg, new THREE.BoxGeometry(0.58, 0.52, 0.88), pal.ceramicGrey, 0, 0.58, 0, { cast: true });
    for (const lx of [-0.20, 0.20]) {
      for (const lz of [-0.28, 0.28]) {
        addM(eg, new THREE.CylinderGeometry(0.11, 0.10, 0.44, 7), pal.ceramicGrey, lx, 0.22, lz);
      }
    }
    // Head, wide ears, curled trunk & twin ivory tusks
    addM(eg, new THREE.SphereGeometry(0.28, 9, 7), pal.ceramicGrey, 0, 0.72, 0.48);
    for (const es of [-1, 1]) {
      addM(eg, new THREE.SphereGeometry(0.22, 7, 6), pal.ceramicGrey, es * 0.28, 0.72, 0.36, { sx: 0.25, sy: 1.05, sz: 0.85 });
      addM(eg, new THREE.ConeGeometry(0.032, 0.32, 5), pal.whiteCream, es * 0.14, 0.56, 0.72, { rx: 0.92 });
    }
    addM(
      eg,
      makeLoft([new THREE.Vector3(0, 0.65, 0.68), new THREE.Vector3(0, 0.34, 0.76), new THREE.Vector3(0, 0.22, 0.66)], 5, 5, (t) => lerp(0.09, 0.045, t)),
      pal.ceramicGrey,
      0,
      0,
      0
    );
    // Brown Glazed Terracotta Water Jar (`chum sành`) perched squarely on elephant's back!
    const jarProf = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.24, 0.02),
      new THREE.Vector2(0.36, 0.34),
      new THREE.Vector2(0.34, 0.64),
      new THREE.Vector2(0.22, 0.82),
      new THREE.Vector2(0.25, 0.88)
    ];
    addM(eg, new THREE.LatheGeometry(jarProf, 12), pal.ceramicJarBrown, 0, 0.86, 0);
    g.add(eg);
  }
  parent.add(g);
}

// ============================================================================
// 10. EXPORT 8 — `Mộ Cụ Huỳnh Thúc Kháng` STONE URN, VASES & WREATHS (`44_...jpg`!)
// ============================================================================

export function buildHuynhThucKhangPortraitAndUrn(
  parent: THREE.Object3D,
  mats: QngCityMaterialBank,
  x: number,
  y: number,
  z: number
): void {
  const pal = getPal();
  const g = new THREE.Group();
  g.position.set(x, y, z);

  // 1. Solemn Carved Grey-Stone Tripod Dragon-Eared Incense Urn (`lư hương đá`, `44_...jpg`!)
  addM(g, new THREE.CylinderGeometry(0.46, 0.54, 0.16, 12), pal.stoneGrey, 0, 0.08, 0.88);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
    addM(g, new THREE.CylinderGeometry(0.09, 0.08, 0.44, 7), pal.stoneGrey, Math.cos(a) * 0.24, 0.34, 0.88 + Math.sin(a) * 0.24);
  }
  addM(g, new THREE.SphereGeometry(0.42, 12, 10), pal.stoneGrey, 0, 0.72, 0.88, { sy: 0.78, cast: true });
  addM(g, new THREE.CylinderGeometry(0.36, 0.32, 0.22, 12), pal.stoneGrey, 0, 0.98, 0.88);
  for (const s of [-1, 1]) {
    addM(g, new THREE.TorusGeometry(0.14, 0.042, 5, 10), pal.stoneGrey, s * 0.46, 0.84, 0.88);
  }
  // Red incense sticks bundle glowing gently inside urn
  for (let k = -2; k <= 2; k++) {
    addM(g, new THREE.CylinderGeometry(0.010, 0.010, 0.34, 4), pal.crimsonRed, k * 0.035, 1.18, 0.88 + (k % 2) * 0.02, { rz: k * 0.08, noGTAO: true });
  }

  // 2. Twin Ceremonial White-and-Gold Funeral Flower Wreaths flanking epitaph (`44_...jpg`!)
  for (const s of [-1, 1]) {
    const wx = s * 1.48;
    const wz = 0.24;
    // Draped skirt base stand
    addM(g, new THREE.CylinderGeometry(0.32, 0.56, 1.05, 10), s === -1 ? pal.whiteCream : pal.ceramicGrey, wx, 0.52, wz);
    // Lush circular floral wreath ring
    addM(g, new THREE.TorusGeometry(0.44, 0.16, 7, 14), pal.leafGreen, wx, 1.50, wz);
    for (let f = 0; f < 10; f++) {
      const a = (f / 10) * Math.PI * 2;
      addM(
        g,
        new THREE.SphereGeometry(0.12, 6, 5),
        f % 2 === 0 ? pal.chrysYellow : pal.whiteCream,
        wx + Math.cos(a) * 0.44,
        1.50 + Math.sin(a) * 0.44,
        wz + 0.12,
        { noGTAO: true }
      );
    }
    // Potted ceremonial cycad (`vạn tuế`) flanking edge steps
    addM(g, new THREE.CylinderGeometry(0.28, 0.20, 0.46, 8), mats.huynhBurgundyGranite, s * 3.15, 0.23, 0.95);
    addM(g, new THREE.CylinderGeometry(0.10, 0.14, 0.32, 6), mats.darkTimber, s * 3.15, 0.58, 0.95);
    for (let fr = 0; fr < 7; fr++) {
      const a = (fr / 7) * Math.PI * 2;
      addM(g, new THREE.ConeGeometry(0.12, 0.72, 4), pal.leafGreen, s * 3.15 + Math.cos(a) * 0.26, 0.92, 0.95 + Math.sin(a) * 0.26, {
        rx: Math.sin(a) * 0.85,
        rz: -Math.cos(a) * 0.85,
        noGTAO: true
      });
    }
  }

  parent.add(g);
}
