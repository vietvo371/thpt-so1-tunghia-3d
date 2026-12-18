import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { ColliderBox } from '../WorldTypes';
import type { MinhDucMaterialBank } from './MinhDucMaterials';
import { buildEighteenLaHanAvenue } from './MinhDucSculptures';

// =========================================================================
// DETERMINISTIC RNG & MATH HELPERS
// =========================================================================

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Signed distance outside axis-aligned rectangle (0 inside, >0 outside). */
function boxOutDist(x: number, z: number, minX: number, maxX: number, minZ: number, maxZ: number): number {
  const dx = Math.max(minX - x, 0, x - maxX);
  const dz = Math.max(minZ - z, 0, z - maxZ);
  return Math.hypot(dx, dz);
}

/** Distance & parameter t in [0,1] from point (x,z) to 2D segment (ax,az)->(bx,bz). */
function distToSegment2D(
  x: number,
  z: number,
  ax: number,
  az: number,
  bx: number,
  bz: number
): { dist: number; t: number } {
  const vx = bx - ax;
  const vz = bz - az;
  const lenSq = vx * vx + vz * vz;
  const t = lenSq > 1e-6 ? clamp(((x - ax) * vx + (z - az) * vz) / lenSq, 0, 1) : 0;
  const px = ax + vx * t;
  const pz = az + vz * t;
  return { dist: Math.hypot(x - px, z - pz), t };
}

/** Clone a PBR material safely while preserving Three.js 0.172 onBeforeCompile hooks. */
function cloneMaterialWithVertexColors(
  base: THREE.Material,
  cacheTag: string,
  ownedMaterials: THREE.Material[]
): THREE.Material {
  const cloned = base.clone();
  if ('vertexColors' in cloned) {
    (cloned as THREE.MeshStandardMaterial).vertexColors = true;
  }
  const baseWithHook = base as THREE.Material & {
    onBeforeCompile?: THREE.Material['onBeforeCompile'];
    customProgramCacheKey?: () => string;
  };
  const clonedWithHook = cloned as THREE.Material & {
    onBeforeCompile?: THREE.Material['onBeforeCompile'];
    customProgramCacheKey?: () => string;
  };
  if (baseWithHook.onBeforeCompile) {
    clonedWithHook.onBeforeCompile = baseWithHook.onBeforeCompile;
  }
  const origKey = baseWithHook.customProgramCacheKey ? baseWithHook.customProgramCacheKey.bind(base) : null;
  clonedWithHook.customProgramCacheKey = () => `${origKey ? origKey() : base.uuid}_${cacheTag}`;
  cloned.needsUpdate = true;
  ownedMaterials.push(cloned);
  return cloned;
}

/** Paint uniform vertex color onto a BufferGeometry (for 1-draw-call polychrome batching). */
function paintGeoVertexColor(geo: THREE.BufferGeometry, hex: number, verticalShade = 0): THREE.BufferGeometry {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const baseCol = new THREE.Color(hex);
  const colors = new Float32Array(pos.count * 3);
  let minY = Infinity;
  let maxY = -Infinity;
  if (verticalShade !== 0) {
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  const spanY = Math.max(0.001, maxY - minY);
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    let f = 1.0;
    if (verticalShade !== 0) {
      const h = (pos.getY(i) - minY) / spanY;
      f = 1.0 - verticalShade * (1.0 - h);
    }
    tmp.copy(baseCol).multiplyScalar(f);
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

/** Normalize BufferGeometry into merge-compatible non-indexed form with position, normal, uv (+ optional color). */
function prepareForMerge(geo: THREE.BufferGeometry, needColor: boolean): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  const pos = g.attributes.position as THREE.BufferAttribute;
  if (!g.attributes.normal) {
    g.computeVertexNormals();
  }
  if (!g.attributes.uv) {
    const uvs = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uvs[i * 2] = (pos.getX(i) + pos.getZ(i)) * 0.2;
      uvs[i * 2 + 1] = pos.getY(i) * 0.2;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  }
  if (needColor && !g.attributes.color) {
    const col = new Float32Array(pos.count * 3);
    col.fill(1.0);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  for (const key of Object.keys(g.attributes)) {
    if (key !== 'position' && key !== 'normal' && key !== 'uv' && (!needColor || key !== 'color')) {
      g.deleteAttribute(key);
    }
  }
  return g;
}

/** Blend smooth crown-outward spherical normals + interior-to-tip AO onto organic foliage geometry. */
function applySphericalCrownNormalsAndAO(
  geo: THREE.BufferGeometry,
  crownCenter: THREE.Vector3,
  crownRadius: number,
  innerTintHex: number,
  outerTintHex: number,
  sphericalWeight = 0.72
): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.computeVertexNormals();
  const pos = g.attributes.position as THREE.BufferAttribute;
  const norm = g.attributes.normal as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);

  const innerC = new THREE.Color(innerTintHex);
  const outerC = new THREE.Color(outerTintHex);
  const v = new THREE.Vector3();
  const sph = new THREE.Vector3();
  const n = new THREE.Vector3();
  const col = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    v.set(pos.getX(i), pos.getY(i), pos.getZ(i));
    sph.copy(v).sub(crownCenter);
    const dist = sph.length();
    if (dist > 1e-4) sph.divideScalar(dist);
    else sph.set(0, 1, 0);

    n.set(norm.getX(i), norm.getY(i), norm.getZ(i));
    n.lerp(sph, sphericalWeight).normalize();
    norm.setXYZ(i, n.x, n.y, n.z);

    const radialT = clamp(dist / Math.max(0.1, crownRadius), 0, 1);
    const heightT = clamp((v.y - (crownCenter.y - crownRadius)) / (crownRadius * 2), 0, 1);
    const ao = clamp(0.45 * radialT + 0.55 * heightT, 0, 1);
    col.copy(innerC).lerp(outerC, ao);
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }
  norm.needsUpdate = true;
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}

/** Tapered organic tube along CatmullRomCurve3 (optional prickly bump displacement for lotus stalks!). */
function makeTaperedTube(
  points: THREE.Vector3[],
  tubularSegs: number,
  radialSegs: number,
  rStart: number,
  rEnd: number,
  pricklyBump = 0
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(tubularSegs, false);
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const P = new THREE.Vector3();
  const N = new THREE.Vector3();
  const B = new THREE.Vector3();
  const vertex = new THREE.Vector3();
  const normal = new THREE.Vector3();

  for (let i = 0; i <= tubularSegs; i++) {
    const u = i / tubularSegs;
    curve.getPointAt(u, P);
    N.copy(frames.normals[i]);
    B.copy(frames.binormals[i]);
    const baseR = lerp(rStart, rEnd, Math.pow(u, 0.85));

    for (let j = 0; j <= radialSegs; j++) {
      const v = (j / radialSegs) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);
      normal.set(
        cos * N.x + sin * B.x,
        cos * N.y + sin * B.y,
        cos * N.z + sin * B.z
      ).normalize();
      let radius = baseR;
      if (pricklyBump > 0 && i > 0 && i < tubularSegs) {
        // Subtle organic raised lotus-stalk prickle nodules (G04_giant_veined_emerald_lotus_canopy_underside_4k.jpg!)
        const nod = Math.sin(i * 2.7 + j * 1.9) * Math.cos(i * 1.4 - j * 2.3);
        if (nod > 0.35) {
          radius += pricklyBump * (nod - 0.35);
        }
      }
      vertex.copy(P).addScaledVector(normal, radius);
      positions.push(vertex.x, vertex.y, vertex.z);
      normals.push(normal.x, normal.y, normal.z);
      uvs.push(j / radialSegs, u * 4);
    }
  }

  for (let i = 1; i <= tubularSegs; i++) {
    for (let j = 1; j <= radialSegs; j++) {
      const a = (radialSegs + 1) * (i - 1) + (j - 1);
      const b = (radialSegs + 1) * i + (j - 1);
      const c = (radialSegs + 1) * i + j;
      const d = (radialSegs + 1) * (i - 1) + j;
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  if (pricklyBump > 0) geo.computeVertexNormals();
  return geo;
}

// =========================================================================
// LOCKED GEOGRAPHIC CONSTANTS (CHÙA MINH ĐỨC — NÚI THIÊN MÃ, QUẢNG NGÃI)
// =========================================================================

const WATER_Y = -75.0;

/** Winding 2-lane concrete-slab mountain approach road polyline (Đường Hoàng Sa -> Long Hoa Viên -> West Parking). */
const MOUNTAIN_ROAD_CURVE = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-490, 0, 362),
  new THREE.Vector3(-465, 0, 235),
  new THREE.Vector3(-395, 0, 145),
  new THREE.Vector3(-308, 0, 76),
  new THREE.Vector3(-264, 0, 8),
  new THREE.Vector3(-224, 0, -48),
  new THREE.Vector3(-194, 0, -42),
]);

const MOUNTAIN_ROAD_SAMPLES: Array<{ x: number; z: number; tx: number; tz: number }> = (() => {
  const N = 64;
  const pts: Array<{ x: number; z: number; tx: number; tz: number }> = [];
  const p = new THREE.Vector3();
  const tan = new THREE.Vector3();
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    MOUNTAIN_ROAD_CURVE.getPointAt(u, p);
    MOUNTAIN_ROAD_CURVE.getTangentAt(u, tan);
    const tl = Math.hypot(tan.x, tan.z) || 1;
    pts.push({ x: p.x, z: p.z, tx: tan.x / tl, tz: tan.z / tl });
  }
  return pts;
})();

/** Minimum 2D distance from (x, z) to the winding concrete mountain access road. */
function distToMountainRoad(x: number, z: number): number {
  if (x > -176 || x < -520 || z < -70 || z > 390) return 999;
  let best = 999;
  for (let i = 0; i < MOUNTAIN_ROAD_SAMPLES.length - 1; i++) {
    const a = MOUNTAIN_ROAD_SAMPLES[i];
    const b = MOUNTAIN_ROAD_SAMPLES[i + 1];
    const d = distToSegment2D(x, z, a.x, a.z, b.x, b.z).dist;
    if (d < best) best = d;
  }
  return best;
}

/** North bank Z of Sông Trà Khúc as a smooth curve of X. */
function northRiverbankZ(x: number): number {
  return 398 + 28 * Math.sin(x * 0.0022) - 0.045 * x;
}

/** East shoreline X of Biển Đông (Cửa Đại / Tịnh Khê beach) as a smooth curve of Z. */
function eastCoastX(z: number): number {
  return 835 - 0.06 * Math.max(0, z) + 35 * Math.sin(z * 0.0031);
}

/**
 * Deterministic heightfield for Núi Thiên Mã → Sông Trà Khúc → Biển Đông.
 * STRICTLY GUARANTEES:
 * - Hilltop plateau X ∈ [-195, +155], Z ∈ [-115, +135] is strictly flat at Y = -0.08m
 *   (except outer west slope channel directly underneath the sloped walkway to Long Hoa Viên).
 * - Long Hoa Viên (-230, +48) radius 31m is strictly flat at Y = -14.08m.
 * - Tăng Xá / Cối Xay Đá (-12, +168) shelf sits cleanly at Y = -18.08m.
 * - Sông Trà Khúc & Biển Đông dip well below WATER_Y (-75.0m) with ZERO clipping.
 */
export function getMinhDucTerrainHeight(x: number, z: number): number {
  // 1. Base coastal plain & mountain dome centered near Núi Thiên Mã (-40, -55)
  const dxM = (x + 35) / 295;
  const dzM = (z + 45) / 260;
  const rM = Math.hypot(dxM, dzM);
  const dome = Math.exp(-rM * rM * 1.15);

  const undul =
    5.5 * Math.sin(x * 0.011 + 0.4) * Math.cos(z * 0.012 - 0.3) +
    2.6 * Math.sin((x + z) * 0.023) +
    1.2 * Math.cos((x - z * 1.3) * 0.041);

  let y = -71.0 + 73.5 * dome + undul * (0.25 + 0.75 * dome);

  // 2. Forehead / rear wooded Núi Thiên Mã summit ridge behind -Z (Z < -125)
  if (z < -125) {
    const rearFactor = smoothstep(-125, -340, z) * Math.exp(-Math.pow((x + 50) / 520, 2));
    const ridgeNoise = 12 * Math.sin(x * 0.009) + 7 * Math.cos(z * 0.011);
    y = Math.max(y, -15 + 52 * rearFactor + ridgeNoise * rearFactor);
  }

  // 3. Distant layered western & northern Dãy Trường Sơn mountain horizon (H06)
  const farNW = smoothstep(540, 1180, Math.hypot(Math.min(0, x + 220), Math.min(0, z + 260)));
  if (farNW > 0) {
    const trS =
      72 +
      52 * Math.sin(x * 0.0040 + z * 0.0028) +
      28 * Math.cos(x * 0.0085 - z * 0.0062);
    y = lerp(y, Math.max(-42, trS), farNW * 0.94);
  }

  // 4. Lower coastal plain flattening around Đường Hoàng Sa, Roundabout (+312, +283) & Công Viên (+106, +365)
  const distRoundabout = Math.hypot(x - 312, z - 283);
  const wRound = 1 - smoothstep(52, 115, distRoundabout);
  y = lerp(y, -70.15, wRound);

  const dPark = boxOutDist(x, z, 15, 205, 315, 402);
  const wPark = 1 - smoothstep(0, 58, dPark);
  y = lerp(y, -71.15, wPark);

  // 5. West Parking Terrace (-215, -6, -61)
  const dParkW = boxOutDist(x, z, -242, -196, -92, -30);
  const wParkW = 1 - smoothstep(0, 24, dParkW);
  y = lerp(y, -6.1, wParkW);

  // 6. Sông Trà Khúc riverbed & South bank (Nghĩa Phú / Tư Nghĩa across Cầu Cổ Lũy)
  const nbZ = northRiverbankZ(x);
  const southBankZ = 1365 + 45 * Math.sin(x * 0.0028);
  const riverInNorth = smoothstep(nbZ - 14, nbZ + 48, z);
  const riverOutSouth = 1 - smoothstep(southBankZ - 65, southBankZ + 35, z);
  const wRiver = riverInNorth * riverOutSouth;
  if (wRiver > 0) {
    y = lerp(y, -81.5, wRiver);
  }
  if (z > southBankZ - 40) {
    const sRise = smoothstep(southBankZ - 40, southBankZ + 120, z);
    const sHills = -68.5 + 14 * smoothstep(southBankZ + 80, southBankZ + 320, z) + 4 * Math.sin(x * 0.008);
    y = lerp(y, sHills, sRise);
  }

  // 7. Biển Đông (East Sea) floor dip beyond eastern shoreline X > eastCoastX(z)
  const coastX = eastCoastX(z);
  const wSea = smoothstep(coastX - 24, coastX + 55, x);
  if (wSea > 0) {
    y = lerp(y, -83.0, wSea);
  }

  // 8. STRICT HILLTOP PLATEAU FLATTENING: X ∈ [-195, +155], Z ∈ [-115, +135] at Y = -0.08m
  const dPlateau = boxOutDist(x, z, -195, 155, -115, 135);
  const wPlateau = 1 - smoothstep(0, 16, dPlateau);
  y = lerp(y, -0.08, wPlateau);

  // 9. Lower Monastic Quarters (Tăng Xá) & Cối Xay Đá shelf (-12, -18, +168) + sloped ramp Z∈[120,158]
  const dTangXa = boxOutDist(x, z, -52, 38, 156, 190);
  const wTangXa = 1 - smoothstep(0, 18, dTangXa);
  y = lerp(y, -18.08, wTangXa);

  if (x >= -46 && x <= 36 && z >= 120 && z <= 160) {
    const tRamp = clamp((z - 120) / (158 - 120), 0, 1);
    const rampY = lerp(-0.12, -18.12, tRamp);
    const edgeW = 1 - smoothstep(0, 8, Math.max(-38 - x, 0, x - 28));
    y = lerp(y, Math.min(y, rampY), edgeW);
  }

  // 10. Long Hoa Viên flat knoll (-230, -14.0, +48.0): strictly flat at -14.08m inside R = 31m
  const dLongHoa = Math.hypot(x + 230, z - 48);
  const wLongHoa = 1 - smoothstep(31, 44, dLongHoa);
  y = lerp(y, -14.08, wLongHoa);

  // 11. Sloped scenic footpath (-165, 0, +25) -> (-208, -14, +44) matching MinhDucBuilder.ts
  const seg = distToSegment2D(x, z, -165, 25, -208, 44);
  if (seg.dist < 18) {
    const roadY = -0.14 - 14.0 * seg.t;
    const wSeg = 1 - smoothstep(8.5, 18, seg.dist);
    y = lerp(y, Math.min(y, roadY), wSeg);
  }

  return y;
}

// =========================================================================
// MAIN CLASS: MinhDucLandscapeAndNature
// =========================================================================

interface BoatAnimState {
  baseX: number;
  baseZ: number;
  yaw: number;
  scale: number;
  phase: number;
  driftAmp: number;
}

interface BridgeCarAnimState {
  sOffset: number;
  speed: number;
  laneX: number;
  dir: 1 | -1;
  scaleZ: number;
}

interface SmokePuffState {
  originX: number;
  originY: number;
  originZ: number;
  phase: number;
  speed: number;
  swirlR: number;
  baseScale: number;
}

export class MinhDucLandscapeAndNature {
  private readonly parent: THREE.Group;
  private readonly mats: MinhDucMaterialBank;
  private readonly root: THREE.Group;

  // Owned resources for deterministic clean dispose()
  private readonly ownedMaterials: THREE.Material[] = [];
  private readonly ownedTextures: THREE.Texture[] = [];

  // Dynamic animated refs
  private boatInstanced: THREE.InstancedMesh | null = null;
  private readonly boatStates: BoatAnimState[] = [];

  private bridgeCarInstanced: THREE.InstancedMesh | null = null;
  private readonly bridgeCarStates: BridgeCarAnimState[] = [];
  private bridgeOriginX = 220;
  private bridgeOriginZ = 430;
  private bridgeYaw = 0;
  private bridgeMainLen = 899.44;

  private smokeInstanced: THREE.InstancedMesh | null = null;
  private readonly smokeStates: SmokePuffState[] = [];

  private flagMesh: THREE.Mesh | null = null;
  private flagBasePos: Float32Array | null = null;

  private nightPoolMesh: THREE.Mesh | null = null;
  private nightPoolMat: THREE.MeshBasicMaterial | null = null;

  private lastAnimTick = -1;
  private readonly dummyObj = new THREE.Object3D();

  // Shared local materials
  private polychromeMat!: THREE.MeshStandardMaterial;
  private barkMat!: THREE.MeshStandardMaterial;
  private bodhiFoliageVC!: THREE.Material;
  private broadleafCanopyMat!: THREE.MeshStandardMaterial;

  constructor(parent: THREE.Group, mats: MinhDucMaterialBank) {
    this.parent = parent;
    this.mats = mats;
    this.root = new THREE.Group();
    this.root.name = 'MinhDucLandscapeAndNature';
  }

  public build(colliders: ColliderBox[]): void {
    // Initialize shared local materials (disposed cleanly in dispose())
    this.polychromeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.60,
      metalness: 0.08,
    });
    this.ownedMaterials.push(this.polychromeMat);

    this.barkMat = new THREE.MeshStandardMaterial({
      color: 0x5c4738,
      roughness: 0.92,
      metalness: 0.0,
    });
    this.ownedMaterials.push(this.barkMat);

    this.bodhiFoliageVC = cloneMaterialWithVertexColors(
      this.mats.bodhiFoliage,
      'bodhi_vc',
      this.ownedMaterials
    );

    // Opaque velvet-matte tropical broadleaf canopy material (ZERO alphaTest discard overdraw -> locked 60 FPS!)
    this.broadleafCanopyMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      normalMap: this.mats.mountainForest.normalMap,
      normalScale: new THREE.Vector2(0.5, 0.5),
      roughness: 0.85,
      metalness: 0.0,
    });
    this.broadleafCanopyMat.userData.noGTAO = true;
    this.ownedMaterials.push(this.broadleafCanopyMat);

    // Static staging group (auto-batched via mergeGeometries at end of build())
    const staticStage = new THREE.Group();
    staticStage.name = 'MinhDucStaticStage';

    // 1. Sculpted Núi Thiên Mã terrain mesh (standalone single mesh, biome vertex-colored)
    this.buildNuiThienMaTerrain();

    // 2. Quảng Trường Đại Bi, Sculpted 18 La Hán (delegated to MinhDucSculptures),
    //    3 Giant Veined Lotus Canopies (G04/G05), 5 Floral Dharma Wheel Beds,
    //    Sân Trong Gardens/Flags/Incense, Turquoise Lotus Incense Planters (G08),
    //    Ancient Bodhi Trees, Bonsai & Night Plaza Glow Pools
    this.buildQuangTruongAndCourtyards(staticStage, colliders);

    // 3. Winding 2-Lane Concrete-Slab Mountain Access Road (H04/H05) w/ Curbs, Signs & Prayer Flags
    this.buildWindingMountainRoad(staticStage);

    // 4. Lower Monastic Quarters (Tăng Xá) & Dense Terraced Cối Xay Đá Millstone Garden (G09)
    this.buildLowerTangXaAndMillstones(staticStage);

    // 5. Living Quảng Ngãi Valley & Panoramic Vista (H01–H06):
    //    Rice Paddies, Instanced Riverside Village Houses, Sông Trà Khúc, Golden Sandbars,
    //    Fishing Boats, Bùng Binh, Công Viên Cầu Cổ Lũy, Ultra-Detailed Cầu Cổ Lũy
    //    (5 Twin-Blade Pylons + 9 Crimson Cable Pairs/Face + Damper Pipes + Animated Cars),
    //    Biển Đông & Distant Đảo Lý Sơn Silhouette
    this.buildRiverBridgeAndSea(staticStage);

    // 6. Dense Multi-Species Coastal Woodland (~3,800 Instanced Trees in ONLY 4 Draw Calls!)
    this.buildMultiSpeciesCoastalWoodland();

    // 7. Auto-batch all static stage geometry into minimal draw calls (< 50 total meshes!)
    this.batchStaticSubtree(staticStage, this.root);

    this.parent.add(this.root);
  }

  public update(elapsed: number, nightFactor = 0): void {
    // Update night plaza glow pool visibility every frame (cheap scalar opacity)
    if (this.nightPoolMat && this.nightPoolMesh) {
      const nf = clamp(nightFactor, 0, 1);
      this.nightPoolMesh.visible = nf > 0.02;
      this.nightPoolMat.opacity = nf * 0.42;
    }

    // Throttle instance/vertex micro-animations to ~30 Hz for locked 60 FPS mobile
    if (this.lastAnimTick >= 0 && elapsed - this.lastAnimTick < 0.032) {
      return;
    }
    this.lastAnimTick = elapsed;

    // 1. Gentle bobbing & slow drift on Sông Trà Khúc wooden fishing boats
    if (this.boatInstanced && this.boatStates.length > 0) {
      for (let i = 0; i < this.boatStates.length; i++) {
        const b = this.boatStates[i];
        const bob = Math.sin(elapsed * 1.15 + b.phase) * 0.14;
        const roll = Math.sin(elapsed * 0.95 + b.phase * 1.3) * 0.045;
        const pitch = Math.cos(elapsed * 0.8 + b.phase) * 0.03;
        const driftX = Math.sin(elapsed * 0.12 + b.phase) * b.driftAmp;
        const driftZ = Math.cos(elapsed * 0.10 + b.phase) * b.driftAmp * 0.6;

        this.dummyObj.position.set(b.baseX + driftX, WATER_Y + 0.12 + bob, b.baseZ + driftZ);
        this.dummyObj.rotation.set(pitch, b.yaw + Math.sin(elapsed * 0.25 + b.phase) * 0.08, roll);
        this.dummyObj.scale.setScalar(b.scale);
        this.dummyObj.updateMatrix();
        this.boatInstanced.setMatrixAt(i, this.dummyObj.matrix);
      }
      this.boatInstanced.instanceMatrix.needsUpdate = true;
    }

    // 2. Smoothly gliding tiny traffic crossing Cầu Cổ Lũy in both directions!
    if (this.bridgeCarInstanced && this.bridgeCarStates.length > 0) {
      const spanMin = -65;
      const spanLen = this.bridgeMainLen + 290;
      const sinY = Math.sin(this.bridgeYaw);
      const cosY = Math.cos(this.bridgeYaw);

      for (let i = 0; i < this.bridgeCarStates.length; i++) {
        const c = this.bridgeCarStates[i];
        let u = ((c.sOffset + elapsed * c.speed * c.dir) % spanLen + spanLen) % spanLen;
        const s = spanMin + u;
        const y0 = this.sampleBridgeDeckY(s);
        const y1 = this.sampleBridgeDeckY(s + c.dir * 2.0);
        const pitch = -Math.atan2(y1 - y0, 2.0);

        const wx = this.bridgeOriginX + cosY * c.laneX + sinY * s;
        const wz = this.bridgeOriginZ - sinY * c.laneX + cosY * s;

        this.dummyObj.position.set(wx, y0 + 0.68, wz);
        this.dummyObj.rotation.set(0, this.bridgeYaw + (c.dir > 0 ? 0 : Math.PI), 0);
        this.dummyObj.rotateX(pitch);
        this.dummyObj.scale.set(1.0, 1.0, c.scaleZ);
        this.dummyObj.updateMatrix();
        this.bridgeCarInstanced.setMatrixAt(i, this.dummyObj.matrix);
      }
      this.bridgeCarInstanced.instanceMatrix.needsUpdate = true;
    }

    // 3. Gentle curling rising incense smoke puffs over bronze đỉnh đồng burners
    if (this.smokeInstanced && this.smokeStates.length > 0) {
      for (let i = 0; i < this.smokeStates.length; i++) {
        const s = this.smokeStates[i];
        const cycle = (elapsed * s.speed + s.phase) % 1.0;
        const riseY = cycle * 4.8;
        const swayX = Math.sin(elapsed * 0.9 + s.phase * 6.28 + cycle * 3.5) * s.swirlR * (0.3 + cycle);
        const swayZ = Math.cos(elapsed * 0.75 + s.phase * 4.1 + cycle * 2.8) * s.swirlR * (0.3 + cycle);
        const envelope = Math.sin(cycle * Math.PI);
        const sc = s.baseScale * (0.45 + cycle * 1.35) * Math.max(0.001, envelope);

        this.dummyObj.position.set(s.originX + swayX, s.originY + riseY, s.originZ + swayZ);
        this.dummyObj.rotation.set(cycle * 0.8, elapsed * 0.4 + s.phase * 5, cycle * 0.5);
        this.dummyObj.scale.set(sc, sc * 1.25, sc);
        this.dummyObj.updateMatrix();
        this.smokeInstanced.setMatrixAt(i, this.dummyObj.matrix);
      }
      this.smokeInstanced.instanceMatrix.needsUpdate = true;
    }

    // 4. Subtle tropical breeze ripple on 5-color Buddhist prayer flag pennants
    if (this.flagMesh && this.flagBasePos) {
      const pos = this.flagMesh.geometry.attributes.position as THREE.BufferAttribute;
      const arr = pos.array as Float32Array;
      const base = this.flagBasePos;
      for (let i = 0; i < pos.count; i++) {
        const bx = base[i * 3];
        const by = base[i * 3 + 1];
        const bz = base[i * 3 + 2];
        const flutter = Math.sin(elapsed * 3.4 + bx * 0.55 + bz * 0.45) * 0.085;
        arr[i * 3] = bx + flutter;
        arr[i * 3 + 1] = by + Math.cos(elapsed * 2.6 + bz * 0.6) * 0.035;
      }
      pos.needsUpdate = true;
    }
  }

  public dispose(): void {
    this.root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
      }
    });
    for (const mat of this.ownedMaterials) {
      mat.dispose();
    }
    this.ownedMaterials.length = 0;

    for (const tex of this.ownedTextures) {
      tex.dispose();
    }
    this.ownedTextures.length = 0;

    this.boatInstanced = null;
    this.bridgeCarInstanced = null;
    this.smokeInstanced = null;
    this.flagMesh = null;
    this.flagBasePos = null;
    this.nightPoolMesh = null;
    this.nightPoolMat = null;

    if (this.root.parent) {
      this.root.parent.remove(this.root);
    }
  }

  private sampleBridgeDeckY(s: number): number {
    if (s < 0) {
      return lerp(-69.5, -64.0, smoothstep(-75, 0, s));
    }
    if (s <= this.bridgeMainLen) {
      const u = s / this.bridgeMainLen;
      return lerp(-64.0, -56.0, u) + Math.sin(u * Math.PI) * 5.2;
    }
    return lerp(-56.0, -66.5, smoothstep(this.bridgeMainLen, this.bridgeMainLen + 260, s));
  }

  // =======================================================================
  // 1. SCULPTED NÚI THIÊN MÃ TERRAIN
  // =======================================================================

  private buildNuiThienMaTerrain(): void {
    const segX = 148;
    const segZ = 148;
    const minX = -1250;
    const maxX = 1450;
    const minZ = -1150;
    const maxZ = 1650;

    const warpAxis = (u: number, lo: number, hi: number, focus: number): number => {
      const linear = lerp(lo, hi, u);
      const t = u * 2 - 1;
      const warped = focus + (t >= 0 ? Math.pow(t, 1.42) * (hi - focus) : -Math.pow(-t, 1.42) * (focus - lo));
      return lerp(linear, warped, 0.58);
    };

    const vertCount = (segX + 1) * (segZ + 1);
    const positions = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const colors = new Float32Array(vertCount * 3);
    const indices: number[] = [];

    const cForestDeep = new THREE.Color(0x2e4b26);
    const cForestLight = new THREE.Color(0x4b7437);
    const cLaterite = new THREE.Color(0xa66e49);
    const cCoastalPlain = new THREE.Color(0x55823d);
    const cSandMargin = new THREE.Color(0xcba877);
    const cRiverbed = new THREE.Color(0x28586a);
    const cFarMountain = new THREE.Color(0x7392ae); // H06 misty slate-blue Trường Sơn backdrop
    const tmp = new THREE.Color();

    for (let iz = 0; iz <= segZ; iz++) {
      const vz = iz / segZ;
      const z = warpAxis(vz, minZ, maxZ, 40);
      for (let ix = 0; ix <= segX; ix++) {
        const vx = ix / segX;
        const x = warpAxis(vx, minX, maxX, -20);
        const y = getMinhDucTerrainHeight(x, z);

        const idx = iz * (segX + 1) + ix;
        positions[idx * 3] = x;
        positions[idx * 3 + 1] = y;
        positions[idx * 3 + 2] = z;

        uvs[idx * 2] = x * 0.025;
        uvs[idx * 2 + 1] = z * 0.025;

        const farFactor = smoothstep(560, 1180, Math.hypot(x, z));
        if (y < WATER_Y - 1.2) {
          tmp.copy(cRiverbed);
        } else if (y < WATER_Y + 2.8) {
          const st = smoothstep(WATER_Y - 1.2, WATER_Y + 2.8, y);
          tmp.copy(cRiverbed).lerp(cSandMargin, st);
        } else if (y < -58) {
          const pt = smoothstep(WATER_Y + 2.8, -64, y);
          tmp.copy(cSandMargin).lerp(cCoastalPlain, pt);
        } else {
          const slopeVar = 0.5 + 0.5 * Math.sin(x * 0.025 + z * 0.019) * Math.cos(x * 0.014 - z * 0.022);
          tmp.copy(cForestDeep).lerp(cForestLight, slopeVar);
          // Warm reddish-laterite earth rim around plateau shoulder & mountain road cut
          const dPlat = boxOutDist(x, z, -195, 155, -115, 135);
          if (dPlat > 0 && dPlat < 32 && y > -18) {
            const rimT = Math.sin((dPlat / 32) * Math.PI) * 0.45;
            tmp.lerp(cLaterite, rimT);
          }
          const dRoad = distToMountainRoad(x, z);
          if (dRoad < 12) {
            tmp.lerp(cLaterite, (1 - dRoad / 12) * 0.55);
          }
        }
        if (farFactor > 0 && y > -55) {
          tmp.lerp(cFarMountain, farFactor * 0.72);
        }

        colors[idx * 3] = tmp.r;
        colors[idx * 3 + 1] = tmp.g;
        colors[idx * 3 + 2] = tmp.b;
      }
    }

    for (let iz = 0; iz < segZ; iz++) {
      for (let ix = 0; ix < segX; ix++) {
        const a = iz * (segX + 1) + ix;
        const b = a + 1;
        const c = a + (segX + 1);
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      normalMap: this.mats.mountainForest.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.93,
      metalness: 0.0,
    });
    this.ownedMaterials.push(terrainMat);
    const terrainMesh = new THREE.Mesh(geo, terrainMat);
    terrainMesh.name = 'NuiThienMaTerrain';
    terrainMesh.castShadow = false;
    terrainMesh.receiveShadow = true;
    this.root.add(terrainMesh);
  }

  // =======================================================================
  // 2. QUẢNG TRƯỜNG ĐẠI BI, SCULPTED 18 LA HÁN, LOTUS CANOPIES & COURTYARDS
  // =======================================================================

  private buildQuangTruongAndCourtyards(stage: THREE.Group, colliders: ColliderBox[]): void {
    // 2A. Semicircular Crushed-Granite Plaza + Non-Overlapping Reddish-Laterite Outer Rim
    this.buildPlazaSurfaces(stage);

    // 2B. Sculpted Polychrome 18 La Hán on Rough Granite Boulders + Spotted Deer & Painted Horses
    //     (Delegated to MinhDucSculptures.ts — batched seamlessly by batchStaticSubtree while
    //      preserving any cached shared BufferGeometries owned by MinhDucSculptures!)
    const laHanStage = new THREE.Group();
    laHanStage.name = 'LaHanExternalStage';
    buildEighteenLaHanAvenue(laHanStage, this.mats, colliders);
    laHanStage.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.userData.keepSourceGeo = true;
      }
    });
    stage.add(laHanStage);

    // 2C. 3 Giant Veined Emerald Lotus Shade Canopies w/ Prickly Stalks & Multi-Petal Pink Buds (G04, G05)
    this.buildGiantLotusCanopies(stage, colliders);

    // 2D. 4 Turquoise Gold-Rimmed Lotus Incense Planters framing Plaza Approach (G08)
    this.buildTurquoiseLotusIncensePlanters(stage, colliders);

    // 2E. 5 Rich Floral Dharma Wheel Garden Beds on Chính Điện Front Terrace (Y = +3.53m)
    this.buildFrontTerraceDharmaWheels(stage);

    // 2F. Inner Courtyard (Sân Trong, Y = +4.23m): 2 Circular Flowerbeds, Bonsai,
    //     Upgraded Bronze Đỉnh Đồng w/ Foo-Lion Lid & Animated Incense Smoke,
    //     + Animated Overhead 5-Color Buddhist Prayer Flag Bunting (Sân Trong + Mountain Road + Cối Xay Đá)
    this.buildInnerCourtyardAndIncense(stage, colliders);

    // 2G. Ancient Sculpted Bodhi Trees + Esplanade Bonsai + Night Plaza Lamps & Glow Pools
    this.buildBodhiTreesBonsaiAndPlazaLights(stage, colliders);
  }

  private buildPlazaSurfaces(stage: THREE.Group): void {
    const innerWorldPts: Array<[number, number]> = [
      [-163, 28],
      [-163, 56],
      [-42, 62],
      [-30, 92],
      [-8, 114],
      [34, 122],
      [78, 114],
      [114, 90],
      [136, 46],
      [138, -6],
      [124, -56],
      [94, -84],
      [44, -88],
      [-8, -76],
      [-34, -56],
      [-34, 28],
    ];
    const innerPts = innerWorldPts.map(([wx, wz]) => new THREE.Vector2(wx, -wz));

    const innerShape = new THREE.Shape(innerPts);
    const plazaGeo = new THREE.ShapeGeometry(innerShape, 12);
    plazaGeo.rotateX(-Math.PI / 2);
    const pPos = plazaGeo.attributes.position as THREE.BufferAttribute;
    const pUv = plazaGeo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < pPos.count; i++) {
      pUv.setXY(i, pPos.getX(i) * 0.008, pPos.getZ(i) * 0.008);
    }
    const plazaMesh = new THREE.Mesh(plazaGeo, this.mats.plazaGravel);
    plazaMesh.position.y = -0.015;
    plazaMesh.castShadow = false;
    plazaMesh.receiveShadow = true;
    stage.add(plazaMesh);

    // Non-overlapping Reddish-Laterite Footpath Rim built as an outward ribbon strip (ZERO Z-fighting!)
    const rimRing = innerWorldPts.slice(1, 15);
    const rimW = 9.2;
    const rimPositions: number[] = [];
    const rimNormals: number[] = [];
    const rimUvs: number[] = [];
    const rimIndices: number[] = [];
    let cumDist = 0;

    for (let i = 0; i < rimRing.length; i++) {
      const [cx, cz] = rimRing[i];
      if (i > 0) {
        cumDist += Math.hypot(cx - rimRing[i - 1][0], cz - rimRing[i - 1][1]);
      }
      let nx = 0;
      let nz = 0;
      if (i > 0) {
        const dx = cx - rimRing[i - 1][0];
        const dz = cz - rimRing[i - 1][1];
        const l = Math.hypot(dx, dz) || 1;
        nx += -dz / l;
        nz += dx / l;
      }
      if (i < rimRing.length - 1) {
        const dx = rimRing[i + 1][0] - cx;
        const dz = rimRing[i + 1][1] - cz;
        const l = Math.hypot(dx, dz) || 1;
        nx += -dz / l;
        nz += dx / l;
      }
      const nLen = Math.hypot(nx, nz) || 1;
      nx /= nLen;
      nz /= nLen;

      const ox = cx + nx * rimW;
      const oz = cz + nz * rimW;
      rimPositions.push(cx, -0.012, cz, ox, -0.025, oz);
      rimNormals.push(0, 1, 0, 0, 1, 0);
      rimUvs.push(cumDist * 0.015, 0, cumDist * 0.015, rimW * 0.015);

      if (i < rimRing.length - 1) {
        const base = i * 2;
        rimIndices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      }
    }

    const rimGeo = new THREE.BufferGeometry();
    rimGeo.setAttribute('position', new THREE.Float32BufferAttribute(rimPositions, 3));
    rimGeo.setAttribute('normal', new THREE.Float32BufferAttribute(rimNormals, 3));
    rimGeo.setAttribute('uv', new THREE.Float32BufferAttribute(rimUvs, 2));
    rimGeo.setIndex(rimIndices);
    const rimMesh = new THREE.Mesh(rimGeo, this.mats.lateriteRim);
    rimMesh.castShadow = false;
    rimMesh.receiveShadow = true;
    stage.add(rimMesh);

    // Light-grey carved granite curb edging along plaza south/east overlook
    for (let i = 3; i <= 11; i++) {
      const [ax, az] = innerWorldPts[i];
      const [bx, bz] = innerWorldPts[i + 1];
      const len = Math.hypot(bx - ax, bz - az);
      const curb = new THREE.Mesh(new THREE.BoxGeometry(len, 0.14, 0.38), this.mats.marbleBalustrade);
      curb.position.set((ax + bx) * 0.5, 0.04, (az + bz) * 0.5);
      curb.rotation.y = -Math.atan2(bz - az, bx - ax);
      curb.castShadow = false;
      curb.receiveShadow = true;
      stage.add(curb);
    }
  }

  private buildGiantLotusCanopies(stage: THREE.Group, colliders: ColliderBox[]): void {
    // 3 Giant Veined Emerald Lotus Shade Canopies (G04_giant_veined_emerald_lotus_canopy_underside_4k.jpg & G05)
    // Placed on outer Quảng Trường Đại Bi edges, 100% clear of MINHDUC_SPAWN sightlines!
    const canopyPositions: Array<{ x: number; z: number; rot: number; scale: number }> = [
      { x: -6, z: 74, rot: 0.4, scale: 1.02 },
      { x: 92, z: 72, rot: 2.1, scale: 1.06 },
      { x: 114, z: 14, rot: 4.0, scale: 0.98 },
    ];

    // 10-lobed undulating giant sculpted lotus leaf umbrella (G04 exact 10-lobe scalloped silhouette + radial UVs!)
    const makeTenLobedLotusLeafGeo = (radius: number): THREE.BufferGeometry => {
      const radialSegs = 40;
      const ringSegs = 8;
      const positions: number[] = [];
      const uvs: number[] = [];
      const indices: number[] = [];

      // Center stem hub navel dip
      positions.push(0, -0.26, 0);
      uvs.push(0.5, 0.5);

      for (let r = 1; r <= ringSegs; r++) {
        const frac = r / ringSegs;
        const rad = radius * frac;
        for (let s = 0; s < radialSegs; s++) {
          const theta = (s / radialSegs) * Math.PI * 2;
          // Exact 10 bold organic scalloped lotus lobes aligned 1:1 with makeLotusLeafMat's 10 ochre veins (theta = i*2pi/10)!
          const lobeWave = Math.cos(theta * 10);
          const subWave = Math.cos(theta * 5 + 0.6);
          const radMod = rad * (1 + (0.11 * lobeWave + 0.045 * subWave) * Math.pow(frac, 1.35));
          const edgeRuffle = Math.pow(frac, 1.75) * (0.42 * lobeWave + 0.18 * subWave);
          const domeY = -0.26 + Math.sin(frac * Math.PI * 0.84) * 0.92 - Math.pow(frac, 2.3) * 0.60 + edgeRuffle;
          positions.push(Math.cos(theta) * radMod, domeY, Math.sin(theta) * radMod);
          uvs.push(0.5 + 0.49 * frac * Math.cos(theta), 0.5 + 0.49 * frac * Math.sin(theta));
        }
      }

      for (let s = 0; s < radialSegs; s++) {
        const next = (s + 1) % radialSegs;
        indices.push(0, 1 + next, 1 + s);
      }
      for (let r = 1; r < ringSegs; r++) {
        const ring0 = 1 + (r - 1) * radialSegs;
        const ring1 = 1 + r * radialSegs;
        for (let s = 0; s < radialSegs; s++) {
          const next = (s + 1) % radialSegs;
          indices.push(ring0 + s, ring0 + next, ring1 + next);
          indices.push(ring0 + s, ring1 + next, ring1 + s);
        }
      }

      const topGeo = new THREE.BufferGeometry();
      topGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      topGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      topGeo.setIndex(indices);
      topGeo.computeVertexNormals();

      // Thick solid leaf underside shell (-0.08m offset) so walking directly underneath shows crisp shading!
      const botPositions = new Float32Array(positions);
      for (let i = 1; i < botPositions.length; i += 3) {
        botPositions[i] -= 0.08;
      }
      const botIndices: number[] = [];
      for (let i = 0; i < indices.length; i += 3) {
        botIndices.push(indices[i], indices[i + 2], indices[i + 1]);
      }
      const botGeo = new THREE.BufferGeometry();
      botGeo.setAttribute('position', new THREE.Float32BufferAttribute(botPositions, 3));
      botGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      botGeo.setIndex(botIndices);
      botGeo.computeVertexNormals();

      const merged = mergeGeometries([prepareForMerge(topGeo, false), prepareForMerge(botGeo, false)], false)!;
      topGeo.dispose();
      botGeo.dispose();
      return merged;
    };

    // Sculpted 3D raised yellowish-ochre bifurcating radial underside veins (G04 signature detail!)
    const makeUndersideOchreVeins = (radius: number): THREE.BufferGeometry => {
      const parts: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 10; i++) {
        const theta = (i / 10) * Math.PI * 2;
        const rMid = radius * 0.56;
        const rTip = radius * 0.94;
        const midY = -0.34 + Math.sin(0.56 * Math.PI * 0.84) * 0.92 - Math.pow(0.56, 2.3) * 0.60;
        const tipY = -0.34 + Math.sin(0.94 * Math.PI * 0.84) * 0.92 - Math.pow(0.94, 2.3) * 0.60;

        // Primary radial rib vein
        const mainRib = makeTaperedTube(
          [
            new THREE.Vector3(0, -0.32, 0),
            new THREE.Vector3(Math.cos(theta) * rMid, midY, Math.sin(theta) * rMid),
            new THREE.Vector3(Math.cos(theta) * rTip, tipY, Math.sin(theta) * rTip),
          ],
          6,
          4,
          0.062,
          0.018
        );
        paintGeoVertexColor(mainRib, 0xb5942c, 0.14);
        parts.push(prepareForMerge(mainRib, true));
        mainRib.dispose();

        // Twin bifurcating secondary veins near outer lobe (G04!)
        for (const side of [-1, 1]) {
          const bAng = theta + side * 0.21;
          const branch = makeTaperedTube(
            [
              new THREE.Vector3(Math.cos(theta) * rMid, midY, Math.sin(theta) * rMid),
              new THREE.Vector3(Math.cos(bAng) * (radius * 0.90), tipY + 0.04, Math.sin(bAng) * (radius * 0.90)),
            ],
            4,
            4,
            0.032,
            0.012
          );
          paintGeoVertexColor(branch, 0xc4a438, 0.12);
          parts.push(prepareForMerge(branch, true));
          branch.dispose();
        }
      }
      const merged = mergeGeometries(parts, false)!;
      for (const p of parts) p.dispose();
      return merged;
    };

    // Multi-petal sculpted half-open cream-to-blush-pink lotus bud (layered cupped petals — G05!)
    const makeLayeredLotusBudGeo = (): THREE.BufferGeometry => {
      const petalParts: THREE.BufferGeometry[] = [];
      const corePts = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.24, 0.12),
        new THREE.Vector2(0.42, 0.58),
        new THREE.Vector2(0.32, 1.25),
        new THREE.Vector2(0.10, 1.72),
        new THREE.Vector2(0.0, 1.92),
      ];
      const core = new THREE.LatheGeometry(corePts, 10);
      petalParts.push(prepareForMerge(core, false));
      core.dispose();

      // 6 outer cupped overlapping petals slightly flaring at tips
      for (let p = 0; p < 6; p++) {
        const ang = (p / 6) * Math.PI * 2;
        const petal = new THREE.SphereGeometry(0.46, 7, 6, 0, Math.PI * 0.65, 0, Math.PI);
        petal.scale(0.68, 1.85, 0.34);
        petal.rotateX(-0.18);
        petal.translate(0, 0.85, 0.22);
        petal.rotateY(ang);
        petalParts.push(prepareForMerge(petal, false));
        petal.dispose();
      }
      const merged = mergeGeometries(petalParts, false)!;
      for (const pp of petalParts) pp.dispose();
      return merged;
    };

    const sharedLeafHero = makeTenLobedLotusLeafGeo(3.25);
    const sharedVeinsHero = makeUndersideOchreVeins(3.25);
    const sharedLeafSide = makeTenLobedLotusLeafGeo(2.45);
    const sharedVeinsSide = makeUndersideOchreVeins(2.45);
    const sharedBudGeo = makeLayeredLotusBudGeo();

    for (const c of canopyPositions) {
      const g = new THREE.Group();
      g.position.set(c.x, 0, c.z);
      g.rotation.y = c.rot;
      g.scale.setScalar(c.scale);

      // Circular grey stone pad + planter curb
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(3.4, 3.55, 0.16, 20),
        this.mats.ashlarPodium
      );
      pad.position.y = 0.08;
      pad.receiveShadow = true;
      g.add(pad);

      const planterRing = new THREE.Mesh(
        new THREE.CylinderGeometry(1.55, 1.68, 0.48, 18),
        this.mats.marbleBalustrade
      );
      planterRing.position.y = 0.24;
      planterRing.castShadow = true;
      planterRing.receiveShadow = true;
      g.add(planterRing);

      // Hero centerpiece 10-lobed lotus umbrella supported by 3 clustered prickly emerald stalks (G04!)
      const heroY = 5.35;
      for (let s = 0; s < 3; s++) {
        const sa = (s / 3) * Math.PI * 2 + 0.3;
        const stalkGeo = makeTaperedTube(
          [
            new THREE.Vector3(Math.cos(sa) * 0.42, 0.35, Math.sin(sa) * 0.42),
            new THREE.Vector3(Math.cos(sa) * 0.62, heroY * 0.45, Math.sin(sa) * 0.62),
            new THREE.Vector3(Math.cos(sa) * 0.32, heroY * 0.85, Math.sin(sa) * 0.32),
            new THREE.Vector3(Math.cos(sa) * 0.14, heroY - 0.18, Math.sin(sa) * 0.14),
          ],
          14,
          7,
          0.18,
          0.12,
          0.032 // Prickly lotus-stalk bumps!
        );
        const stalkMesh = new THREE.Mesh(stalkGeo, this.mats.lotusLeafGreen);
        stalkMesh.castShadow = true;
        stalkMesh.receiveShadow = true;
        stalkMesh.userData.noGTAO = true;
        g.add(stalkMesh);
      }

      // Hero 10-lobed emerald leaf + 3D ochre underside veins
      const heroLeaf = new THREE.Mesh(sharedLeafHero.clone(), this.mats.lotusLeafGreen);
      heroLeaf.position.set(0, heroY + 0.10, 0);
      heroLeaf.rotation.set(0.08, 0.2, -0.06);
      heroLeaf.castShadow = true;
      heroLeaf.receiveShadow = true;
      heroLeaf.userData.noGTAO = true;
      g.add(heroLeaf);

      const heroVeins = new THREE.Mesh(sharedVeinsHero.clone(), this.polychromeMat);
      heroVeins.position.copy(heroLeaf.position);
      heroVeins.rotation.copy(heroLeaf.rotation);
      g.add(heroVeins);

      // 2 flanking secondary undulating emerald lotus leaves (layered natural cluster!)
      const sideSpecs = [
        { ang: 1.9, reach: 2.35, h: 4.35, tilt: 0.20 },
        { ang: 4.2, reach: 2.15, h: 3.90, tilt: 0.22 },
      ];
      for (const ls of sideSpecs) {
        const dx = Math.cos(ls.ang) * ls.reach;
        const dz = Math.sin(ls.ang) * ls.reach;
        const stem = new THREE.Mesh(
          makeTaperedTube(
            [
              new THREE.Vector3(Math.cos(ls.ang) * 0.32, 0.35, Math.sin(ls.ang) * 0.32),
              new THREE.Vector3(dx * 0.45, ls.h * 0.50, dz * 0.45),
              new THREE.Vector3(dx, ls.h - 0.12, dz),
            ],
            12,
            6,
            0.15,
            0.095,
            0.028
          ),
          this.mats.lotusLeafGreen
        );
        stem.castShadow = true;
        stem.userData.noGTAO = true;
        g.add(stem);

        const sLeaf = new THREE.Mesh(sharedLeafSide.clone(), this.mats.lotusLeafGreen);
        sLeaf.position.set(dx, ls.h + 0.10, dz);
        sLeaf.rotation.set(Math.sin(ls.ang) * ls.tilt, ls.ang, -Math.cos(ls.ang) * ls.tilt);
        sLeaf.castShadow = true;
        sLeaf.receiveShadow = true;
        sLeaf.userData.noGTAO = true;
        g.add(sLeaf);

        const sVeins = new THREE.Mesh(sharedVeinsSide.clone(), this.polychromeMat);
        sVeins.position.copy(sLeaf.position);
        sVeins.rotation.copy(sLeaf.rotation);
        g.add(sVeins);
      }

      // 3 upright prickly stalks rising ABOVE the emerald canopy crowned with multi-petal pink-tipped lotus buds (G05!)
      const budSpecs = [
        { ang: 0.65, reach: 1.55, h: 6.45, tilt: 0.14 },
        { ang: 2.95, reach: 1.85, h: 5.85, tilt: 0.18 },
        { ang: 5.15, reach: 1.40, h: 6.15, tilt: 0.15 },
      ];
      for (const bs of budSpecs) {
        const bx = Math.cos(bs.ang) * bs.reach;
        const bz = Math.sin(bs.ang) * bs.reach;
        const bStem = new THREE.Mesh(
          makeTaperedTube(
            [
              new THREE.Vector3(Math.cos(bs.ang) * 0.24, 0.35, Math.sin(bs.ang) * 0.24),
              new THREE.Vector3(bx * 0.62, bs.h * 0.56, bz * 0.62),
              new THREE.Vector3(bx, bs.h, bz),
            ],
            11,
            6,
            0.11,
            0.068,
            0.022
          ),
          this.mats.lotusLeafGreen
        );
        bStem.castShadow = true;
        bStem.userData.noGTAO = true;
        g.add(bStem);

        const budMesh = new THREE.Mesh(sharedBudGeo.clone(), this.mats.lotusBudPink);
        budMesh.position.set(bx, bs.h - 0.10, bz);
        budMesh.rotation.set(Math.sin(bs.ang) * bs.tilt, bs.ang, -Math.cos(bs.ang) * bs.tilt);
        budMesh.castShadow = true;
        budMesh.receiveShadow = true;
        g.add(budMesh);
      }

      // 3 carved curved stone seats nestled beneath the lotus shade umbrella
      for (let bi = 0; bi < 3; bi++) {
        const ba = bi * ((Math.PI * 2) / 3) + 0.55;
        const bench = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.44, 0.54), this.mats.marbleBalustrade);
        bench.position.set(Math.cos(ba) * 2.45, 0.30, Math.sin(ba) * 2.45);
        bench.rotation.y = -ba + Math.PI / 2;
        bench.castShadow = true;
        bench.receiveShadow = true;
        g.add(bench);
      }

      stage.add(g);

      colliders.push({
        minX: c.x - 1.75 * c.scale,
        maxX: c.x + 1.75 * c.scale,
        minY: 0,
        maxY: 3.5,
        minZ: c.z - 1.75 * c.scale,
        maxZ: c.z + 1.75 * c.scale,
      });
    }

    sharedLeafHero.dispose();
    sharedVeinsHero.dispose();
    sharedLeafSide.dispose();
    sharedVeinsSide.dispose();
    sharedBudGeo.dispose();
  }

  private buildTurquoiseLotusIncensePlanters(stage: THREE.Group, colliders: ColliderBox[]): void {
    // 4 signature turquoise-cyan (#5CA7AF) gold-rimmed lotus incense planters on carved white pedestals (G08!)
    // Flanking the ceremonial entry to 18 La Hán & Quan Âm forecourt (strictly clear of R=34m apron!)
    const sites: Array<[number, number]> = [
      [53.5, 4.5],
      [79.5, 9.5],
      [33.5, 98.0],
      [58.5, 103.5],
    ];

    for (const [px, pz] of sites) {
      const g = new THREE.Group();
      g.position.set(px, 0, pz);

      // Carved white-stone stepped lotus pedestal (G08!)
      const pedBase = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.36, 1.42), this.mats.marbleBalustrade);
      pedBase.position.y = 0.18;
      pedBase.receiveShadow = true;
      g.add(pedBase);

      const pedBody = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.56, 1.18), this.mats.marbleBalustrade);
      pedBody.position.y = 0.64;
      pedBody.castShadow = true;
      g.add(pedBody);

      const pedTop = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.16, 1.38), this.mats.marbleBalustrade);
      pedTop.position.y = 0.98;
      g.add(pedTop);

      // Wide tapered turquoise-cyan ceramic cauldron (#5CA7AF)
      const bowl = new THREE.Mesh(
        paintGeoVertexColor(new THREE.CylinderGeometry(0.86, 0.66, 0.82, 18), 0x5ca7af, 0.14),
        this.polychromeMat
      );
      bowl.position.y = 1.46;
      bowl.castShadow = true;
      g.add(bowl);

      // Raised metallic golden top & bottom band rims (G08!)
      const rimTop = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.055, 6, 18), this.mats.goldRidge);
      rimTop.rotation.x = Math.PI / 2;
      rimTop.position.y = 1.84;
      g.add(rimTop);

      const rimBot = new THREE.Mesh(new THREE.TorusGeometry(0.67, 0.048, 6, 18), this.mats.goldRidge);
      rimBot.rotation.x = Math.PI / 2;
      rimBot.position.y = 1.10;
      g.add(rimBot);

      // 4-petal golden lotus medallion embossed on front & back of cauldron
      for (const dirZ of [-1, 1]) {
        const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), this.mats.goldRidge);
        emblem.scale.set(1.0, 1.25, 0.25);
        emblem.position.set(0, 1.48, dirZ * 0.77);
        g.add(emblem);
      }

      // Incense sand bed
      const ash = new THREE.Mesh(
        paintGeoVertexColor(new THREE.CylinderGeometry(0.78, 0.75, 0.08, 14), 0xc2b8a3, 0.08),
        this.polychromeMat
      );
      ash.position.y = 1.84;
      g.add(ash);

      stage.add(g);

      colliders.push({
        minX: px - 0.85,
        maxX: px + 0.85,
        minY: 0,
        maxY: 2.0,
        minZ: pz - 0.85,
        maxZ: pz + 0.85,
      });
    }
  }

  private buildFrontTerraceDharmaWheels(stage: THREE.Group): void {
    // 5 Rich Floral Dharma Wheel Garden Beds on Chính Điện Front Terrace (Sân Thềm, Y = +3.53m)
    const beds: Array<{ x: number; z: number; r: number }> = [
      { x: -146.0, z: 16.8, r: 3.3 },
      { x: -126.5, z: 16.8, r: 3.5 },
      { x: -104.5, z: 16.0, r: 3.1 },
      { x: -82.5, z: 16.8, r: 3.5 },
      { x: -63.0, z: 16.8, r: 3.3 },
    ];

    const yBase = 3.53;
    for (const b of beds) {
      const g = new THREE.Group();
      g.position.set(b.x, yBase, b.z);

      const curb = new THREE.Mesh(
        new THREE.CylinderGeometry(b.r, b.r + 0.14, 0.28, 22),
        this.mats.marbleBalustrade
      );
      curb.position.y = 0.14;
      curb.receiveShadow = true;
      g.add(curb);

      const turf = new THREE.Mesh(
        paintGeoVertexColor(new THREE.CylinderGeometry(b.r - 0.16, b.r - 0.16, 0.12, 22), 0x3b7b38, 0.12),
        this.polychromeMat
      );
      turf.position.y = 0.26;
      turf.receiveShadow = true;
      g.add(turf);

      // Outer clipped boxwood ring + vivid marigold floral ring + crimson inner hub
      const outerBoxwood = new THREE.Mesh(
        paintGeoVertexColor(new THREE.TorusGeometry(b.r * 0.86, 0.18, 6, 22), 0x2f682d, 0.15),
        this.polychromeMat
      );
      outerBoxwood.rotation.x = Math.PI / 2;
      outerBoxwood.position.y = 0.36;
      g.add(outerBoxwood);

      const outerFloralRing = new THREE.Mesh(
        paintGeoVertexColor(new THREE.TorusGeometry(b.r * 0.68, 0.22, 6, 20), 0xf2bc24, 0.12),
        this.polychromeMat
      );
      outerFloralRing.rotation.x = Math.PI / 2;
      outerFloralRing.position.y = 0.38;
      g.add(outerFloralRing);

      const innerHub = new THREE.Mesh(
        paintGeoVertexColor(new THREE.TorusGeometry(b.r * 0.27, 0.19, 6, 14), 0xc73036, 0.14),
        this.polychromeMat
      );
      innerHub.rotation.x = Math.PI / 2;
      innerHub.position.y = 0.39;
      g.add(innerHub);

      // 8 floral Dharma Wheel spokes + outer floral finials
      for (let s = 0; s < 8; s++) {
        const ang = (s / 8) * Math.PI * 2;
        const spokeLen = b.r * 0.44;
        const spoke = new THREE.Mesh(
          paintGeoVertexColor(new THREE.BoxGeometry(0.24, 0.18, spokeLen), s % 2 === 0 ? 0xf4c22e : 0xd6482b, 0.1),
          this.polychromeMat
        );
        spoke.position.set(Math.sin(ang) * (b.r * 0.48), 0.37, Math.cos(ang) * (b.r * 0.48));
        spoke.rotation.y = ang;
        g.add(spoke);

        const tip = new THREE.Mesh(
          paintGeoVertexColor(new THREE.SphereGeometry(0.22, 6, 5), 0xd83254, 0.12),
          this.polychromeMat
        );
        tip.position.set(Math.sin(ang) * (b.r * 0.77), 0.44, Math.cos(ang) * (b.r * 0.77));
        g.add(tip);
      }

      // Sculpted central ornamental cypress / dwarf palm
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.90, 7), this.barkMat);
      trunk.position.y = 0.72;
      g.add(trunk);

      const crownGeo = applySphericalCrownNormalsAndAO(
        new THREE.ConeGeometry(0.88, 2.45, 10, 3),
        new THREE.Vector3(0, 0, 0),
        1.25,
        0x98a894,
        0xffffff,
        0.65
      );
      const cUv = crownGeo.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < cUv.count; i++) {
        cUv.setXY(i, 0.14 + cUv.getX(i) * 0.72, 0.14 + cUv.getY(i) * 0.72);
      }
      const crown = new THREE.Mesh(crownGeo, this.bodhiFoliageVC);
      crown.position.y = 2.08;
      crown.castShadow = true;
      crown.userData.noGTAO = true;
      g.add(crown);

      stage.add(g);
    }
  }

  private buildInnerCourtyardAndIncense(stage: THREE.Group, colliders: ColliderBox[]): void {
    const yCourt = 4.23;

    // 1. Two circular raised flowerbeds flanking center processional axis (X = -121 & X = -88, Z = -31)
    for (const fx of [-121.0, -88.0]) {
      const g = new THREE.Group();
      g.position.set(fx, yCourt, -31.0);

      const curb = new THREE.Mesh(new THREE.CylinderGeometry(3.75, 3.88, 0.30, 22), this.mats.marbleBalustrade);
      curb.position.y = 0.15;
      curb.receiveShadow = true;
      g.add(curb);

      const bedFillHex = fx < -104 ? 0x62855d : 0xeab62d;
      const foliagePad = new THREE.Mesh(
        paintGeoVertexColor(new THREE.CylinderGeometry(3.52, 3.55, 0.18, 20), bedFillHex, 0.14),
        this.polychromeMat
      );
      foliagePad.position.y = 0.30;
      g.add(foliagePad);

      const rimRing = new THREE.Mesh(
        paintGeoVertexColor(new THREE.TorusGeometry(3.25, 0.22, 6, 22), fx < -104 ? 0x456b43 : 0xd03835, 0.12),
        this.polychromeMat
      );
      rimRing.rotation.x = Math.PI / 2;
      rimRing.position.y = 0.42;
      g.add(rimRing);

      const cypGeo = applySphericalCrownNormalsAndAO(
        new THREE.ConeGeometry(0.75, 3.1, 10, 3),
        new THREE.Vector3(0, 0, 0),
        1.5,
        0x96a692,
        0xffffff,
        0.65
      );
      const cypUv = cypGeo.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < cypUv.count; i++) {
        cypUv.setXY(i, 0.14 + cypUv.getX(i) * 0.72, 0.14 + cypUv.getY(i) * 0.72);
      }
      const cypress = new THREE.Mesh(cypGeo, this.bodhiFoliageVC);
      cypress.position.y = 1.95;
      cypress.castShadow = true;
      cypress.userData.noGTAO = true;
      g.add(cypress);

      stage.add(g);
    }

    // 2. Potted bonsai pines & bougainvillea lining north & south colonnades of Sân Trong
    //    (Z = -46.2 cleanly clears Đại Hùng Bảo Điện porch columns at Z = -48.6!)
    const colonnadeXs = [-130, -120, -111, -98, -89, -79];
    for (const bx of colonnadeXs) {
      this.addOrnatePottedBonsai(stage, bx, yCourt, -46.2, bx * 0.37, bx % 2 === 0);
      this.addOrnatePottedBonsai(stage, bx, yCourt, -13.5, bx * 0.51 + 1.2, bx % 3 === 0);
    }

    // 3. Two Grand Ceremonial Bronze Tripod Incense Burners (Đỉnh Đồng Lư Hương w/ Foo-Lion Lid — B06!)
    const burners: Array<{ x: number; y: number; z: number; scale: number }> = [
      { x: -104.5, y: yCourt, z: -44.0, scale: 1.0 },
      { x: 66.5, y: 0.0, z: 5.5, scale: 1.24 },
    ];

    for (const bn of burners) {
      this.addBronzeIncenseBurner(stage, colliders, bn.x, bn.y, bn.z, bn.scale);
      for (let p = 0; p < 12; p++) {
        this.smokeStates.push({
          originX: bn.x + (Math.sin(p * 2.1) * 0.25) * bn.scale,
          originY: bn.y + 2.55 * bn.scale,
          originZ: bn.z + (Math.cos(p * 1.7) * 0.25) * bn.scale,
          phase: p / 12,
          speed: 0.16 + (p % 3) * 0.03,
          swirlR: 0.38 * bn.scale,
          baseScale: (0.48 + (p % 4) * 0.11) * bn.scale,
        });
      }
    }

    if (this.smokeStates.length > 0) {
      const q1 = new THREE.PlaneGeometry(1.1, 1.1);
      const q2 = new THREE.PlaneGeometry(1.1, 1.1);
      q2.rotateY(Math.PI / 2);
      const q3 = new THREE.PlaneGeometry(1.0, 1.0);
      q3.rotateX(Math.PI / 3);
      const smokeGeo = mergeGeometries(
        [prepareForMerge(q1, false), prepareForMerge(q2, false), prepareForMerge(q3, false)],
        false
      )!;
      q1.dispose();
      q2.dispose();
      q3.dispose();

      const smokeInst = new THREE.InstancedMesh(smokeGeo, this.mats.incenseSmoke, this.smokeStates.length);
      smokeInst.name = 'IncenseSmokePuffs';
      smokeInst.castShadow = false;
      smokeInst.receiveShadow = false;
      smokeInst.userData.noGTAO = true;
      smokeInst.frustumCulled = false;
      this.smokeInstanced = smokeInst;
      this.root.add(smokeInst);
    }

    // 4. Animated Overhead 5-Color Buddhist Flag Bunting (Sân Trong + Mountain Road + Cối Xay Đá!)
    this.buildBuddhistPrayerFlagBunting();
  }

  private addBronzeIncenseBurner(
    stage: THREE.Group,
    colliders: ColliderBox[],
    x: number,
    y: number,
    z: number,
    scale: number
  ): void {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);

    const base1 = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.32, 0.34, 8), this.mats.marbleBalustrade);
    base1.position.y = 0.17;
    base1.receiveShadow = true;
    g.add(base1);

    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
      const leg = new THREE.Mesh(
        makeTaperedTube(
          [
            new THREE.Vector3(Math.cos(a) * 0.72, 0.32, Math.sin(a) * 0.72),
            new THREE.Vector3(Math.cos(a) * 0.85, 0.78, Math.sin(a) * 0.85),
            new THREE.Vector3(Math.cos(a) * 0.62, 1.25, Math.sin(a) * 0.62),
          ],
          7,
          6,
          0.14,
          0.11
        ),
        this.mats.bronzeIncense
      );
      leg.castShadow = true;
      g.add(leg);
    }

    const bowlPts = [
      new THREE.Vector2(0.0, 0.92),
      new THREE.Vector2(0.65, 1.0),
      new THREE.Vector2(0.98, 1.38),
      new THREE.Vector2(1.02, 1.72),
      new THREE.Vector2(0.86, 1.98),
      new THREE.Vector2(1.04, 2.12),
      new THREE.Vector2(0.92, 2.16),
      new THREE.Vector2(0.76, 1.95),
    ];
    const bowl = new THREE.Mesh(new THREE.LatheGeometry(bowlPts, 16), this.mats.bronzeIncense);
    bowl.castShadow = true;
    bowl.receiveShadow = true;
    g.add(bowl);

    // Gilded embossed belly collar relief ring
    const bellyBand = new THREE.Mesh(new THREE.TorusGeometry(1.01, 0.045, 6, 18), this.mats.goldRidge);
    bellyBand.rotation.x = Math.PI / 2;
    bellyBand.position.y = 1.56;
    g.add(bellyBand);

    // Twin S-curved dragon-ear bronze handles (tai lư)
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(
        makeTaperedTube(
          [
            new THREE.Vector3(sx * 0.92, 1.65, 0),
            new THREE.Vector3(sx * 1.28, 2.05, 0),
            new THREE.Vector3(sx * 1.12, 2.52, 0),
            new THREE.Vector3(sx * 0.90, 2.38, 0),
          ],
          8,
          6,
          0.11,
          0.07
        ),
        this.mats.bronzeIncense
      );
      ear.castShadow = true;
      g.add(ear);
    }

    // Sand/ash bed + glowing lit incense sticks (nhang)
    const ash = new THREE.Mesh(
      paintGeoVertexColor(new THREE.CylinderGeometry(0.76, 0.72, 0.14, 12), 0xaba295, 0.1),
      this.polychromeMat
    );
    ash.position.y = 2.02;
    g.add(ash);

    for (let s = 0; s < 11; s++) {
      const ang = (s / 11) * Math.PI * 2;
      const rad = 0.10 + (s % 3) * 0.15;
      const stick = new THREE.Mesh(
        paintGeoVertexColor(new THREE.CylinderGeometry(0.012, 0.012, 0.44, 4), 0xc83e2b, 0.1),
        this.polychromeMat
      );
      stick.position.set(Math.cos(ang) * rad, 2.24, Math.sin(ang) * rad);
      stick.rotation.set(Math.sin(ang) * 0.16, 0, -Math.cos(ang) * 0.16);
      g.add(stick);
    }

    stage.add(g);

    colliders.push({
      minX: x - 1.35 * scale,
      maxX: x + 1.35 * scale,
      minY: y,
      maxY: y + 2.8 * scale,
      minZ: z - 1.35 * scale,
      maxZ: z + 1.35 * scale,
    });
  }

  private buildBuddhistPrayerFlagBunting(): void {
    const strands: Array<{ a: THREE.Vector3; b: THREE.Vector3; archLift: number; count: number }> = [
      // Sân Trong overhead arched festoons (press_vnexpress_2026_09.jpg)
      { a: new THREE.Vector3(-128, 14.2, -50.5), b: new THREE.Vector3(-128, 12.6, -10.5), archLift: 4.5, count: 24 },
      { a: new THREE.Vector3(-113, 15.8, -50.5), b: new THREE.Vector3(-113, 13.0, -10.5), archLift: 5.2, count: 26 },
      { a: new THREE.Vector3(-96, 15.8, -50.5), b: new THREE.Vector3(-96, 13.0, -10.5), archLift: 5.2, count: 26 },
      { a: new THREE.Vector3(-81, 14.2, -50.5), b: new THREE.Vector3(-81, 12.6, -10.5), archLift: 4.5, count: 24 },
      { a: new THREE.Vector3(-133, 13.2, -48), b: new THREE.Vector3(-76, 13.2, -13), archLift: 4.2, count: 32 },
      // Festive strand over Cối Xay Đá millstone garden (G09!)
      { a: new THREE.Vector3(-34, -10.5, 150), b: new THREE.Vector3(18, -10.5, 154), archLift: -2.6, count: 28 },
    ];

    // 6 overhead cross-road strings of 5-color Buddhist prayer flags along the winding mountain road (H04, H05!)
    const roadFlagIndices = [10, 19, 28, 37, 46, 55];
    for (const idx of roadFlagIndices) {
      const s = MOUNTAIN_ROAD_SAMPLES[idx];
      const nx = -s.tz;
      const nz = s.tx;
      const ax = s.x - nx * 5.2;
      const az = s.z - nz * 5.2;
      const bx = s.x + nx * 5.2;
      const bz = s.z + nz * 5.2;
      const ay = getMinhDucTerrainHeight(ax, az) + 5.8;
      const by = getMinhDucTerrainHeight(bx, bz) + 5.8;
      strands.push({
        a: new THREE.Vector3(ax, ay, az),
        b: new THREE.Vector3(bx, by, bz),
        archLift: -1.1,
        count: 14,
      });
    }

    const flagParts: THREE.BufferGeometry[] = [];
    const tmpP = new THREE.Vector3();
    const tmpNext = new THREE.Vector3();
    const dir = new THREE.Vector3();

    for (const st of strands) {
      const mid = new THREE.Vector3().addVectors(st.a, st.b).multiplyScalar(0.5);
      mid.y += st.archLift;
      const curve = new THREE.QuadraticBezierCurve3(st.a, mid, st.b);

      for (let i = 1; i < st.count; i++) {
        const t = i / st.count;
        curve.getPointAt(t, tmpP);
        curve.getPointAt(Math.min(1, t + 0.02), tmpNext);
        dir.subVectors(tmpNext, tmpP).normalize();

        const yaw = Math.atan2(dir.x, dir.z);
        const pennant = new THREE.PlaneGeometry(0.62, 0.44);
        pennant.translate(0, -0.24, 0);
        pennant.rotateY(yaw + Math.PI / 2);
        pennant.translate(tmpP.x, tmpP.y, tmpP.z);
        flagParts.push(prepareForMerge(pennant, false));
        pennant.dispose();
      }
    }

    const mergedFlags = mergeGeometries(flagParts, false)!;
    for (const p of flagParts) p.dispose();

    const flagMat = this.mats.buddhistFlags.clone();
    flagMat.side = THREE.DoubleSide;
    this.ownedMaterials.push(flagMat);

    const mesh = new THREE.Mesh(mergedFlags, flagMat);
    mesh.name = 'BuddhistPrayerFlags';
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.userData.noGTAO = true;

    const posAttr = mergedFlags.attributes.position as THREE.BufferAttribute;
    this.flagBasePos = new Float32Array(posAttr.array as Float32Array);
    this.flagMesh = mesh;
    this.root.add(mesh);
  }

  private addOrnatePottedBonsai(
    stage: THREE.Group,
    x: number,
    y: number,
    z: number,
    seedVal: number,
    withMagentaBlossoms = false
  ): void {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = seedVal;

    const pot = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.52, 0.85), this.mats.marbleBalustrade);
    pot.position.y = 0.26;
    pot.castShadow = true;
    pot.receiveShadow = true;
    g.add(pot);

    const rim = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.10, 0.96), this.mats.marbleBalustrade);
    rim.position.y = 0.54;
    g.add(rim);

    const trunkGeo = makeTaperedTube(
      [
        new THREE.Vector3(0, 0.48, 0),
        new THREE.Vector3(0.24, 1.05, 0.12),
        new THREE.Vector3(-0.22, 1.68, -0.08),
        new THREE.Vector3(0.08, 2.28, 0.04),
      ],
      9,
      6,
      0.13,
      0.045
    );
    const trunk = new THREE.Mesh(trunkGeo, this.barkMat);
    trunk.castShadow = true;
    g.add(trunk);

    const pads = [
      { ox: 0.42, oy: 1.25, oz: 0.18, r: 0.52 },
      { ox: -0.45, oy: 1.65, oz: -0.14, r: 0.56 },
      { ox: 0.34, oy: 2.02, oz: -0.12, r: 0.48 },
      { ox: 0.04, oy: 2.42, oz: 0.04, r: 0.62 },
    ];
    const padMat = withMagentaBlossoms ? this.mats.bougainvillea : this.mats.bodhiFoliage;
    for (const p of pads) {
      const padGeo = new THREE.IcosahedronGeometry(p.r, 1);
      padGeo.scale(1.15, 0.48, 1.05);
      const padUv = padGeo.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < padUv.count; i++) {
        padUv.setXY(i, 0.16 + padUv.getX(i) * 0.68, 0.16 + padUv.getY(i) * 0.68);
      }
      const padMesh = new THREE.Mesh(padGeo, padMat);
      padMesh.position.set(p.ox, p.oy, p.oz);
      padMesh.castShadow = true;
      padMesh.userData.noGTAO = true;
      g.add(padMesh);
    }

    stage.add(g);
  }

  private buildBodhiTreesBonsaiAndPlazaLights(stage: THREE.Group, colliders: ColliderBox[]): void {
    const bodhiSites: Array<{ x: number; z: number; scale: number; seed: number }> = [
      { x: -22, z: -46, scale: 1.15, seed: 11 },
      { x: -22, z: 44, scale: 1.05, seed: 23 },
      { x: 16, z: -68, scale: 1.22, seed: 37 },
      { x: 112, z: -56, scale: 1.1, seed: 53 },
      { x: 122, z: -16, scale: 1.08, seed: 71 },
      { x: 12, z: 102, scale: 0.96, seed: 89 },
    ];

    for (const b of bodhiSites) {
      this.addAncientBodhiTree(stage, colliders, b.x, 0, b.z, b.scale, b.seed);
    }

    const esplanadeBonsai: Array<[number, number]> = [
      [-28, -28], [-28, -14], [-28, 2], [-28, 16],
      [26, -34], [26, -16], [28, 2], [30, 18],
    ];
    for (let i = 0; i < esplanadeBonsai.length; i++) {
      const [bx, bz] = esplanadeBonsai[i];
      this.addOrnatePottedBonsai(stage, bx, 0, bz, i * 0.9, i % 3 === 1);
    }

    const lampCoords: Array<[number, number]> = [
      [-18, 86], [2, 108], [32, 114], [64, 110], [94, 92], [116, 62],
      [128, 22], [126, -24], [108, -64], [72, -78], [30, -76], [-10, -64],
      [48, 28], [76, 28], [38, 66], [68, 66],
    ];

    const poolGeos: THREE.BufferGeometry[] = [];
    for (const [lx, lz] of lampCoords) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 4.6, 7), this.mats.bronzeIncense);
      pole.position.set(lx, 2.3, lz);
      stage.add(pole);

      const basePed = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.55, 8), this.mats.marbleBalustrade);
      basePed.position.set(lx, 0.275, lz);
      stage.add(basePed);

      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), this.mats.nightLedGold);
      globe.position.set(lx, 4.75, lz);
      stage.add(globe);

      const disc = new THREE.CircleGeometry(6.8, 16);
      disc.rotateX(-Math.PI / 2);
      disc.translate(lx, 0.025, lz);
      poolGeos.push(prepareForMerge(disc, false));
      disc.dispose();
    }

    // Procedural 64x64 radial golden glow DataTexture for night plaza pools (ZERO DOM dependency!)
    const texSize = 64;
    const data = new Uint8Array(texSize * texSize * 4);
    for (let y = 0; y < texSize; y++) {
      for (let x = 0; x < texSize; x++) {
        const dx = ((x + 0.5) / texSize) * 2 - 1;
        const dy = ((y + 0.5) / texSize) * 2 - 1;
        const r = Math.hypot(dx, dy);
        const alpha = Math.pow(clamp(1 - r, 0, 1), 1.85);
        const idx = (y * texSize + x) * 4;
        data[idx] = 255;
        data[idx + 1] = Math.round(lerp(182, 228, alpha));
        data[idx + 2] = Math.round(lerp(72, 148, alpha));
        data[idx + 3] = Math.round(alpha * 255);
      }
    }
    const poolTex = new THREE.DataTexture(data, texSize, texSize, THREE.RGBAFormat);
    poolTex.colorSpace = THREE.SRGBColorSpace;
    poolTex.magFilter = THREE.LinearFilter;
    poolTex.minFilter = THREE.LinearFilter;
    poolTex.needsUpdate = true;
    this.ownedTextures.push(poolTex);

    this.nightPoolMat = new THREE.MeshBasicMaterial({
      map: poolTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.ownedMaterials.push(this.nightPoolMat);

    const mergedPools = mergeGeometries(poolGeos, false)!;
    for (const pg of poolGeos) pg.dispose();
    this.nightPoolMesh = new THREE.Mesh(mergedPools, this.nightPoolMat);
    this.nightPoolMesh.name = 'NightPlazaGlowPools';
    this.nightPoolMesh.visible = false;
    this.nightPoolMesh.userData.noGTAO = true;
    this.root.add(this.nightPoolMesh);
  }

  private addAncientBodhiTree(
    stage: THREE.Group,
    colliders: ColliderBox[],
    x: number,
    y: number,
    z: number,
    scale: number,
    seed: number
  ): void {
    const rng = mulberry32(seed * 997);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);

    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.68, 0.42, 14), this.mats.marbleBalustrade);
    ring.position.y = 0.21;
    ring.receiveShadow = true;
    g.add(ring);

    const leanX = (rng() - 0.5) * 0.6;
    const leanZ = (rng() - 0.5) * 0.6;
    const trunkPts = [
      new THREE.Vector3(0, 0.2, 0),
      new THREE.Vector3(leanX * 0.35, 1.5, leanZ * 0.35),
      new THREE.Vector3(leanX * 0.8, 2.9, leanZ * 0.8),
      new THREE.Vector3(leanX * 0.6, 4.3, leanZ * 0.6),
    ];
    const trunk = new THREE.Mesh(makeTaperedTube(trunkPts, 10, 7, 0.56, 0.28), this.barkMat);
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    g.add(trunk);

    const crownParts: THREE.BufferGeometry[] = [];
    const crownCenter = new THREE.Vector3(leanX * 0.5, 6.4, leanZ * 0.5);

    for (let b = 0; b < 4; b++) {
      const ang = (b / 4) * Math.PI * 2 + rng() * 0.55;
      const reach = 2.6 + rng() * 1.1;
      const tipY = 5.4 + rng() * 1.3;
      const bx = leanX * 0.6 + Math.cos(ang) * reach;
      const bz = leanZ * 0.6 + Math.sin(ang) * reach;

      const limb = new THREE.Mesh(
        makeTaperedTube(
          [
            new THREE.Vector3(leanX * 0.65, 3.6, leanZ * 0.65),
            new THREE.Vector3(leanX * 0.6 + Math.cos(ang) * reach * 0.55, 4.7, leanZ * 0.6 + Math.sin(ang) * reach * 0.55),
            new THREE.Vector3(bx, tipY, bz),
          ],
          7,
          6,
          0.22,
          0.08
        ),
        this.barkMat
      );
      limb.castShadow = true;
      g.add(limb);

      for (let k = 0; k < 3; k++) {
        const subAng = ang + (k - 1) * 0.55;
        const r = 1.65 + rng() * 0.75;
        const puff = new THREE.IcosahedronGeometry(r, 1);
        puff.scale(1.18, 0.74 + rng() * 0.18, 1.12);
        puff.rotateY(rng() * Math.PI);
        puff.translate(
          bx + Math.cos(subAng) * (0.65 + k * 0.3),
          tipY + 0.55 + (k === 1 ? 0.85 : 0.15),
          bz + Math.sin(subAng) * (0.65 + k * 0.3)
        );
        crownParts.push(prepareForMerge(puff, false));
        puff.dispose();
      }
    }
    const apex = new THREE.IcosahedronGeometry(2.35, 1);
    apex.scale(1.2, 0.72, 1.15);
    apex.translate(crownCenter.x, crownCenter.y + 1.35, crownCenter.z);
    crownParts.push(prepareForMerge(apex, false));
    apex.dispose();

    const mergedCrown = mergeGeometries(crownParts, false)!;
    for (const p of crownParts) p.dispose();
    applySphericalCrownNormalsAndAO(mergedCrown, crownCenter, 4.6, 0x8f9e8b, 0xffffff, 0.76);
    const bUv = mergedCrown.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < bUv.count; i++) {
      bUv.setXY(i, 0.14 + bUv.getX(i) * 0.72, 0.14 + bUv.getY(i) * 0.72);
    }

    const crownMesh = new THREE.Mesh(mergedCrown, this.bodhiFoliageVC);
    crownMesh.castShadow = true;
    crownMesh.receiveShadow = true;
    crownMesh.userData.noGTAO = true;
    g.add(crownMesh);

    stage.add(g);

    colliders.push({
      minX: x - 1.55 * scale,
      maxX: x + 1.55 * scale,
      minY: y,
      maxY: y + 4.5 * scale,
      minZ: z - 1.55 * scale,
      maxZ: z + 1.55 * scale,
    });
  }

  // =======================================================================
  // 3. WINDING 2-LANE CONCRETE-SLAB MOUNTAIN ROAD (H04, H05)
  // =======================================================================

  private buildWindingMountainRoad(stage: THREE.Group): void {
    // Build smooth terrain-hugging 2-lane brushed concrete-slab mountain approach road (asphaltRoadMat!)
    // plus continuous concrete drainage curbs, red/white guide posts & roadside prayer flag poles!
    const halfW = 4.3;
    const roadPos: number[] = [];
    const roadNorm: number[] = [];
    const roadUv: number[] = [];
    const roadIdx: number[] = [];

    const curbLeftPos: number[] = [];
    const curbRightPos: number[] = [];
    const curbNorm: number[] = [];
    const curbUv: number[] = [];
    const curbIdx: number[] = [];

    let cumDist = 0;
    const N = MOUNTAIN_ROAD_SAMPLES.length;

    for (let i = 0; i < N; i++) {
      const s = MOUNTAIN_ROAD_SAMPLES[i];
      if (i > 0) {
        cumDist += Math.hypot(s.x - MOUNTAIN_ROAD_SAMPLES[i - 1].x, s.z - MOUNTAIN_ROAD_SAMPLES[i - 1].z);
      }
      const nx = -s.tz;
      const nz = s.tx;

      const lx = s.x - nx * halfW;
      const lz = s.z - nz * halfW;
      const rx = s.x + nx * halfW;
      const rz = s.z + nz * halfW;

      const yc = getMinhDucTerrainHeight(s.x, s.z);
      const yl = getMinhDucTerrainHeight(lx, lz);
      const yr = getMinhDucTerrainHeight(rx, rz);
      // Lift road slab cleanly above max of left/center/right terrain so terrain NEVER clips pavement!
      const roadY = Math.max(yc, yl, yr) + 0.22;

      roadPos.push(lx, roadY, lz, rx, roadY, rz);
      roadNorm.push(0, 1, 0, 0, 1, 0);
      // asphaltRoadMat repeats 18x in V -> 0.0045 gives authentic ~6m concrete slab joint spacing!
      roadUv.push(0, cumDist * 0.0045, 1, cumDist * 0.0045);

      // Vertical concrete curb/apron walls dropping 1.8m into the mountain slope (strictly outward facing!)
      curbLeftPos.push(lx, roadY + 0.16, lz, lx - nx * 0.45, roadY - 1.85, lz - nz * 0.45);
      curbRightPos.push(rx + nx * 0.45, roadY - 1.85, rz + nz * 0.45, rx, roadY + 0.16, rz);
      curbNorm.push(-nx, 0.3, -nz, -nx, 0.3, -nz);
      curbUv.push(cumDist * 0.1, 0, cumDist * 0.1, 1);

      if (i < N - 1) {
        const b = i * 2;
        roadIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
        // Flip curb winding so both left (-nx) & right (+nx) outer curb faces point strictly outward!
        curbIdx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
      }

      // Red-and-white striped concrete roadside guide posts (cọc tiêu) every 3 samples (H04!)
      if (i > 2 && i < N - 2 && i % 3 === 0) {
        for (const side of [-1, 1]) {
          const px = s.x + nx * side * (halfW + 0.42);
          const pz = s.z + nz * side * (halfW + 0.42);
          const postWhite = new THREE.Mesh(
            paintGeoVertexColor(new THREE.BoxGeometry(0.18, 0.72, 0.18), 0xf0f2f4, 0.1),
            this.polychromeMat
          );
          postWhite.position.set(px, roadY + 0.36, pz);
          stage.add(postWhite);

          const postRedCap = new THREE.Mesh(
            paintGeoVertexColor(new THREE.BoxGeometry(0.19, 0.24, 0.19), 0xc82628, 0.08),
            this.polychromeMat
          );
          postRedCap.position.set(px, roadY + 0.64, pz);
          stage.add(postRedCap);
        }
      }
    }

    // Tall bamboo/steel prayer flag poles at the 6 cross-road flag stations (H04, H05!)
    for (const idx of [10, 19, 28, 37, 46, 55]) {
      const s = MOUNTAIN_ROAD_SAMPLES[idx];
      const nx = -s.tz;
      const nz = s.tx;
      for (const side of [-1, 1]) {
        const px = s.x + nx * side * 5.2;
        const pz = s.z + nz * side * 5.2;
        const py = getMinhDucTerrainHeight(px, pz);
        const pole = new THREE.Mesh(
          paintGeoVertexColor(new THREE.CylinderGeometry(0.05, 0.07, 6.2, 5), 0xd4be78, 0.15),
          this.polychromeMat
        );
        pole.position.set(px, py + 3.0, pz);
        stage.add(pole);
      }
    }

    // Triangular yellow/red Vietnamese curve warning signs along road bends (H04!)
    for (const idx of [14, 32, 49]) {
      const s = MOUNTAIN_ROAD_SAMPLES[idx];
      const nx = -s.tz;
      const nz = s.tx;
      const px = s.x + nx * (halfW + 0.9);
      const pz = s.z + nz * (halfW + 0.9);
      const py = getMinhDucTerrainHeight(px, pz);
      const signPole = new THREE.Mesh(
        paintGeoVertexColor(new THREE.CylinderGeometry(0.05, 0.05, 2.3, 5), 0xe6e8ea, 0.1),
        this.polychromeMat
      );
      signPole.position.set(px, py + 1.15, pz);
      stage.add(signPole);

      const signTri = new THREE.Mesh(
        paintGeoVertexColor(new THREE.ConeGeometry(0.45, 0.72, 3), 0xe5a824, 0.1),
        this.polychromeMat
      );
      signTri.scale.set(1.0, 1.0, 0.18);
      signTri.position.set(px, py + 2.35, pz);
      signTri.rotation.y = Math.atan2(s.tx, s.tz);
      stage.add(signTri);
    }

    const roadGeo = new THREE.BufferGeometry();
    roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadPos, 3));
    roadGeo.setAttribute('normal', new THREE.Float32BufferAttribute(roadNorm, 3));
    roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(roadUv, 2));
    roadGeo.setIndex(roadIdx);
    const roadMesh = new THREE.Mesh(roadGeo, this.mats.asphaltRoadMat);
    roadMesh.castShadow = false;
    roadMesh.receiveShadow = true;
    stage.add(roadMesh);

    // Side concrete curbs/retaining edges
    for (const posArr of [curbLeftPos, curbRightPos]) {
      const cGeo = new THREE.BufferGeometry();
      cGeo.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
      cGeo.setAttribute('normal', new THREE.Float32BufferAttribute(curbNorm, 3));
      cGeo.setAttribute('uv', new THREE.Float32BufferAttribute(curbUv, 2));
      cGeo.setIndex(curbIdx);
      cGeo.computeVertexNormals();
      const cMesh = new THREE.Mesh(cGeo, this.mats.marbleBalustrade);
      cMesh.castShadow = false;
      cMesh.receiveShadow = true;
      stage.add(cMesh);
    }

    // West Car Parking Terrace (-215, -6, -61) paved pad
    const parkWest = new THREE.Mesh(new THREE.BoxGeometry(44, 0.45, 58), this.mats.plazaGravel);
    parkWest.position.set(-218, -5.95, -61);
    parkWest.receiveShadow = true;
    stage.add(parkWest);
  }

  // =======================================================================
  // 4. LOWER MONASTIC QUARTERS (TĂNG XÁ) & CỐI XAY ĐÁ MILLSTONE GARDEN (G09)
  // =======================================================================

  private buildLowerTangXaAndMillstones(stage: THREE.Group): void {
    const baseY = -18.0;

    const apron = new THREE.Mesh(new THREE.BoxGeometry(74, 0.5, 34), this.mats.terracePaver);
    apron.position.set(-10, baseY - 0.15, 168);
    apron.receiveShadow = true;
    stage.add(apron);

    const halls: Array<{ x: number; z: number; w: number; d: number; h: number; yaw: number }> = [
      { x: -24, z: 168, w: 32, d: 11.5, h: 4.8, yaw: 0.08 },
      { x: 10, z: 171, w: 26, d: 10.5, h: 4.4, yaw: -0.06 },
    ];

    for (const hl of halls) {
      const g = new THREE.Group();
      g.position.set(hl.x, baseY, hl.z);
      g.rotation.y = hl.yaw;

      const wall = new THREE.Mesh(
        paintGeoVertexColor(new THREE.BoxGeometry(hl.w - 1.2, hl.h, hl.d - 1.4), 0xe6d6b5, 0.16),
        this.polychromeMat
      );
      wall.position.y = hl.h * 0.5;
      wall.receiveShadow = true;
      g.add(wall);

      const slopeW = hl.d * 0.62;
      const pitch = 0.34;
      for (const side of [-1, 1]) {
        const roof = new THREE.Mesh(
          paintGeoVertexColor(new THREE.BoxGeometry(hl.w + 2.2, 0.24, slopeW), 0x2c6e49, 0.18),
          this.polychromeMat
        );
        roof.position.set(0, hl.h + Math.sin(pitch) * slopeW * 0.48, side * Math.cos(pitch) * slopeW * 0.45);
        roof.rotation.x = side * pitch;
        roof.receiveShadow = true;
        g.add(roof);
      }

      const ridge = new THREE.Mesh(new THREE.BoxGeometry(hl.w + 2.4, 0.36, 0.44), this.mats.crimsonBracket);
      ridge.position.y = hl.h + Math.sin(pitch) * slopeW * 0.96 + 0.12;
      g.add(ridge);

      for (const side of [-1, 1]) {
        const fascia = new THREE.Mesh(new THREE.BoxGeometry(hl.w + 2.3, 0.38, 0.26), this.mats.crimsonBracket);
        fascia.position.set(0, hl.h - 0.08, side * (hl.d * 0.56));
        g.add(fascia);
      }

      const colCount = Math.floor(hl.w / 4.2);
      for (let c = 0; c <= colCount; c++) {
        const cx = -hl.w * 0.46 + (c / colCount) * hl.w * 0.92;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.20, hl.h, 6), this.mats.crimsonBracket);
        col.position.set(cx, hl.h * 0.5, hl.d * 0.48);
        g.add(col);
      }

      stage.add(g);
    }

    // 10 Miniature Gilded Standing Buddha Statues lining the Tăng Xá walkway
    for (let i = 0; i < 10; i++) {
      const gx = -38 + i * 6.2;
      const gz = 181.5;
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.85, 0.75), this.mats.marbleBalustrade);
      plinth.position.set(gx, baseY + 0.425, gz);
      stage.add(plinth);

      const bud = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 1.35, 4, 6), this.mats.goldRidge);
      bud.position.set(gx, baseY + 1.68, gz);
      stage.add(bud);
    }

    // Dense 6-tier Terraced Vườn Cối Xay Đá (G09: ~185 antique carved granite millstones!)
    const millMatrices: THREE.Matrix4[] = [];
    const rng = mulberry32(202609);
    const tierCount = 6;

    for (let tier = 0; tier < tierCount; tier++) {
      const ty = baseY + tier * 1.32;
      const tz = 159.0 - tier * 2.15;
      const tierW = 60 - tier * 2.0;

      const wall = new THREE.Mesh(new THREE.BoxGeometry(tierW, 1.50, 2.3), this.mats.ashlarPodium);
      wall.position.set(-10, ty + 0.65, tz);
      wall.receiveShadow = true;
      stage.add(wall);

      const cols = Math.floor(tierW / 1.55);
      for (let c = 0; c < cols; c++) {
        if (rng() < 0.06) continue;
        const mx = -10 - tierW * 0.47 + (c + 0.5) * ((tierW * 0.94) / cols) + (rng() - 0.5) * 0.22;
        const mz = tz + (rng() - 0.5) * 0.48;
        this.dummyObj.position.set(mx, ty + 1.42, mz);
        this.dummyObj.rotation.set(0, rng() * Math.PI * 2, (rng() - 0.5) * 0.05);
        const sc = 0.86 + rng() * 0.30;
        this.dummyObj.scale.set(sc, sc * (0.9 + rng() * 0.26), sc);
        this.dummyObj.updateMatrix();
        millMatrices.push(this.dummyObj.matrix.clone());
      }
    }

    // Authentic carved granite rice millstone (lower pouring tray + middle groove + hopper drum + handle lugs — G09!)
    const millParts: THREE.BufferGeometry[] = [];
    const baseDisc = new THREE.CylinderGeometry(0.46, 0.50, 0.22, 12);
    baseDisc.translate(0, 0.11, 0);
    millParts.push(prepareForMerge(baseDisc, false));
    baseDisc.dispose();

    const spout = new THREE.BoxGeometry(0.24, 0.16, 0.26);
    spout.translate(0, 0.12, 0.52);
    millParts.push(prepareForMerge(spout, false));
    spout.dispose();

    const middleNeck = new THREE.CylinderGeometry(0.32, 0.34, 0.18, 12);
    middleNeck.translate(0, 0.30, 0);
    millParts.push(prepareForMerge(middleNeck, false));
    middleNeck.dispose();

    const upperDrum = new THREE.CylinderGeometry(0.36, 0.37, 0.34, 12);
    upperDrum.translate(0, 0.56, 0);
    millParts.push(prepareForMerge(upperDrum, false));
    upperDrum.dispose();

    const lugBar = new THREE.BoxGeometry(0.92, 0.10, 0.12);
    lugBar.translate(0, 0.62, 0);
    millParts.push(prepareForMerge(lugBar, false));
    lugBar.dispose();

    const millGeo = mergeGeometries(millParts, false)!;
    for (const mp of millParts) mp.dispose();

    const millInst = new THREE.InstancedMesh(millGeo, this.mats.millstoneGrey, millMatrices.length);
    millInst.name = 'CoiXayDaMillstones';
    millInst.castShadow = false;
    millInst.receiveShadow = true;
    for (let i = 0; i < millMatrices.length; i++) {
      millInst.setMatrixAt(i, millMatrices[i]);
    }
    millInst.instanceMatrix.needsUpdate = true;
    this.root.add(millInst);

    // Explosive Magenta Bougainvillea cascades tumbling across top of Cối Xay Đá terraces (G09!)
    const bougCoords: Array<[number, number, number, number]> = [
      [-36, baseY + 7.6, 147.2, 3.4],
      [-24, baseY + 7.8, 147.0, 3.8],
      [-12, baseY + 7.5, 146.8, 3.2],
      [2, baseY + 7.7, 147.2, 3.6],
      [15, baseY + 7.4, 147.8, 3.2],
      [-38, baseY + 4.0, 154.0, 2.7],
      [20, baseY + 3.8, 155.0, 2.8],
    ];
    for (const [bx, by, bz, r] of bougCoords) {
      for (let k = 0; k < 3; k++) {
        const bGeo = new THREE.IcosahedronGeometry(r * (0.65 + k * 0.18), 1);
        const bgUv = bGeo.attributes.uv as THREE.BufferAttribute;
        for (let i = 0; i < bgUv.count; i++) {
          bgUv.setXY(i, 0.16 + bgUv.getX(i) * 0.68, 0.16 + bgUv.getY(i) * 0.68);
        }
        const puff = new THREE.Mesh(bGeo, this.mats.bougainvillea);
        puff.position.set(bx + (k - 1) * r * 0.55, by - k * 0.45, bz + k * 0.6);
        puff.scale.set(1.25, 0.72, 1.05);
        puff.userData.noGTAO = true;
        stage.add(puff);
      }
    }
  }

  // =======================================================================
  // 5. LIVING QUẢNG NGÃI VALLEY, SÔNG TRÀ KHÚC, CẦU CỔ LŨY & BIỂN ĐÔNG (H01–H06)
  // =======================================================================

  private buildRiverBridgeAndSea(stage: THREE.Group): void {
    // 5A. Sông Trà Khúc Estuarine Water Plane (Y = -75.0m, ZERO transmission, noGTAO = true!)
    const riverGeo = new THREE.PlaneGeometry(2120, 1260, 1, 1);
    riverGeo.rotateX(-Math.PI / 2);
    const riverMesh = new THREE.Mesh(riverGeo, this.mats.riverWater);
    riverMesh.name = 'SongTraKhucWater';
    riverMesh.position.set(-200, WATER_Y, 950);
    riverMesh.userData.noGTAO = true;
    this.root.add(riverMesh);

    // 5B. Biển Đông (East Sea) Horizon Plane (X > +860m, Y = -75.0m, noGTAO = true!)
    const seaGeo = new THREE.PlaneGeometry(1880, 3200, 1, 1);
    seaGeo.rotateX(-Math.PI / 2);
    const seaMesh = new THREE.Mesh(seaGeo, this.mats.seaWater);
    seaMesh.name = 'BienDongSeaWater';
    seaMesh.position.set(1800, WATER_Y, 200);
    seaMesh.userData.noGTAO = true;
    this.root.add(seaMesh);

    // 5C. Quảng Ngãi Valley Patchwork Rice Paddies (ricePaddyMat — H06!)
    this.buildQuangNgaiRicePaddies(stage);

    // 5D. Instanced Riverside Quảng Ngãi Village Houses (terracotta-red / cobalt-blue / silver roofs — H06!)
    this.buildRiversideVillageHouses();

    // 5E. Golden Estuarine Sandbars (Cồn Cát) & Pine-Covered Mid-River Islets (H03, H06!)
    const sandbars: Array<{ x: number; z: number; rx: number; rz: number; rot: number; h: number; grassy?: boolean }> = [
      { x: 430, z: 610, rx: 145, rz: 48, rot: -0.22, h: 1.5 },
      { x: 245, z: 755, rx: 72, rz: 28, rot: 0.18, h: 2.3, grassy: true },
      { x: 585, z: 575, rx: 115, rz: 36, rot: -0.14, h: 2.4, grassy: true },
      { x: -120, z: 680, rx: 165, rz: 44, rot: 0.25, h: 1.6 },
      { x: -340, z: 860, rx: 210, rz: 58, rot: -0.12, h: 1.9, grassy: true },
      { x: 110, z: 1030, rx: 150, rz: 42, rot: 0.15, h: 1.4 },
      { x: 825, z: 190, rx: 45, rz: 240, rot: -0.08, h: 2.1 },
    ];

    for (const sb of sandbars) {
      const geo = new THREE.CylinderGeometry(0.76, 1.0, sb.h, 16);
      geo.scale(sb.rx, 1, sb.rz);
      const mesh = new THREE.Mesh(geo, this.mats.sandbar);
      mesh.position.set(sb.x, WATER_Y + sb.h * 0.32, sb.z);
      mesh.rotation.y = sb.rot;
      mesh.receiveShadow = true;
      stage.add(mesh);

      if (sb.grassy) {
        const grassGeo = new THREE.CylinderGeometry(0.55, 0.72, sb.h * 0.45, 14);
        grassGeo.scale(sb.rx * 0.72, 1, sb.rz * 0.68);
        paintGeoVertexColor(grassGeo, 0x4b7438, 0.14);
        const gMesh = new THREE.Mesh(grassGeo, this.polychromeMat);
        gMesh.position.set(sb.x, WATER_Y + sb.h * 0.85, sb.z);
        gMesh.rotation.y = sb.rot;
        stage.add(gMesh);
      }
    }

    // Cửa Đại Stone Breakwater Sea Jetty extending into Biển Đông
    const jetty = new THREE.Mesh(new THREE.BoxGeometry(240, 2.4, 9.5), this.mats.ashlarPodium);
    jetty.position.set(950, WATER_Y + 0.9, 325);
    jetty.rotation.y = -0.18;
    stage.add(jetty);

    // 5F. Instanced Traditional Quảng Ngãi Wooden Fishing Boats (Ghe Gỗ)
    this.buildFishingBoats();

    // 5G. Coastal Road (Đường Hoàng Sa), Bùng Binh Bắc Cầu Cổ Lũy & Công Viên Cầu Cổ Lũy
    this.buildCoastalParkAndRoundabout(stage);

    // 5H. Ultra-Detailed Cầu Cổ Lũy (5 White Twin-Blade Pylons + 9 Crimson Cable Pairs/Face +
    //     Angled Grey Steel Damper Pipes + 3-Rail Guardrails + Animated Vehicles — H01, H02, H03!)
    this.buildCauCoLuyBridge(stage);

    // 5I. Distant Đảo Lý Sơn Volcanic Twin-Peak Silhouette on Eastern Biển Đông Horizon
    this.buildDaoLySonHorizon(stage);
  }

  private buildQuangNgaiRicePaddies(stage: THREE.Group): void {
    // Draped patchwork emerald/gold Quảng Ngãi rice paddies across low river valley plains (H06!)
    const zones: Array<{ cx: number; cz: number; w: number; d: number; yaw: number }> = [
      // Western valley paddies between Núi Thiên Mã & TP. Quảng Ngãi
      { cx: -690, cz: 190, w: 320, d: 240, yaw: 0.12 },
      { cx: -640, cz: -70, w: 280, d: 220, yaw: -0.08 },
      // Eastern coastal plain behind Tịnh Khê village
      { cx: 585, cz: 10, w: 290, d: 240, yaw: -0.14 },
      { cx: 615, cz: -230, w: 280, d: 200, yaw: 0.08 },
      // South bank Nghĩa Phú river valley paddies across Cầu Cổ Lũy
      { cx: 120, cz: 1490, w: 460, d: 180, yaw: 0.05 },
      { cx: -360, cz: 1475, w: 380, d: 170, yaw: -0.06 },
    ];

    for (const z of zones) {
      const geo = new THREE.PlaneGeometry(z.w, z.d, 10, 10);
      geo.rotateX(-Math.PI / 2);
      geo.rotateY(z.yaw);
      const pos = geo.attributes.position as THREE.BufferAttribute;
      const uv = geo.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const wx = pos.getX(i) + z.cx;
        const wz = pos.getZ(i) + z.cz;
        const ty = getMinhDucTerrainHeight(wx, wz);
        // Conform smoothly just above low valley plain; tuck below water if any corner hits riverbank
        pos.setY(i, ty < WATER_Y + 0.8 ? ty - 0.6 : ty + 0.24);
        // ricePaddyMat repeats 6x6 -> 0.0022 gives realistic ~10-15m Vietnamese paddy plots!
        uv.setXY(i, wx * 0.0022, wz * 0.0022);
      }
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, this.mats.ricePaddyMat);
      mesh.position.set(z.cx, 0, z.cz);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      stage.add(mesh);
    }
  }

  private buildRiversideVillageHouses(): void {
    // ~240 instanced Vietnamese riverside houses w/ terracotta-red, cobalt-blue & silver roofs (H06, drone_2026jul_01!)
    const rng = mulberry32(7601515);

    interface HouseSpec {
      x: number;
      y: number;
      z: number;
      w: number;
      h: number;
      d: number;
      yaw: number;
      wallCol: THREE.Color;
      roofCol: THREE.Color;
    }

    const wallColors = [
      new THREE.Color(0xf0eadc),
      new THREE.Color(0xe6dfd0),
      new THREE.Color(0xdbe8ec),
      new THREE.Color(0xf4e4c8),
      new THREE.Color(0xe2e6ea),
    ];
    const roofColors = [
      new THREE.Color(0xb64a32), // Terracotta-red tile/corrugated
      new THREE.Color(0xc4563a), // Warm clay red
      new THREE.Color(0x3c6ba6), // Coastal cobalt-blue corrugated
      new THREE.Color(0x2e7d62), // Emerald tin roof
      new THREE.Color(0xb4bec8), // Silver-grey zinc roof
    ];

    const houses: HouseSpec[] = [];
    const clusters: Array<{ minX: number; maxX: number; minZ: number; maxZ: number; target: number; yawBase: number }> = [
      // Tịnh Khê / Cổ Lũy riverside village east of roundabout (drone_2026jul_01.jpg!)
      { minX: 370, maxX: 735, minZ: 195, maxZ: 325, target: 96, yawBase: -0.22 },
      // West coastal hamlet along Đường Hoàng Sa
      { minX: -580, maxX: -365, minZ: 215, maxZ: 350, target: 54, yawBase: 0.14 },
      // Nghĩa Phú riverside town along South bank of Sông Trà Khúc
      { minX: -460, maxX: 360, minZ: 1385, maxZ: 1525, target: 90, yawBase: 0.05 },
    ];

    for (const cl of clusters) {
      let tries = 0;
      let added = 0;
      while (added < cl.target && tries < cl.target * 8) {
        tries++;
        const x = lerp(cl.minX, cl.maxX, rng());
        const z = lerp(cl.minZ, cl.maxZ, rng());
        if (Math.hypot(x - 312, z - 283) < 62) continue; // Keep roundabout clear
        if (distToMountainRoad(x, z) < 16) continue;
        // Keep bridge south abutment corridor clear
        if (distToSegment2D(x, z, -210, 1220, -360, 1520).dist < 28) continue;

        const y = getMinhDucTerrainHeight(x, z);
        if (y < WATER_Y + 2.2 || y > -56) continue;

        houses.push({
          x,
          y: y - 0.3,
          z,
          w: 6.5 + rng() * 5.8,
          h: 3.8 + rng() * 3.8,
          d: 5.5 + rng() * 4.5,
          yaw: cl.yawBase + (rng() - 0.5) * 0.45,
          wallCol: wallColors[Math.floor(rng() * wallColors.length)],
          roofCol: roofColors[Math.floor(rng() * roofColors.length)],
        });
        added++;
      }
    }

    if (houses.length === 0) return;

    const wallGeo = new THREE.BoxGeometry(1, 1, 1);
    wallGeo.translate(0, 0.5, 0);

    // Pitched hip/gable roof prism (4-sided pyramid stretched cleanly)
    const roofGeo = new THREE.ConeGeometry(0.78, 0.42, 4);
    roofGeo.rotateY(Math.PI / 4);
    roofGeo.translate(0, 0.21, 0);

    const houseMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.78,
      metalness: 0.06,
    });
    this.ownedMaterials.push(houseMat);

    const wallInst = new THREE.InstancedMesh(wallGeo, houseMat, houses.length);
    wallInst.name = 'QuangNgaiVillageWalls';
    wallInst.castShadow = false;
    wallInst.receiveShadow = false;

    const roofInst = new THREE.InstancedMesh(roofGeo, houseMat, houses.length);
    roofInst.name = 'QuangNgaiVillageRoofs';
    roofInst.castShadow = false;
    roofInst.receiveShadow = false;

    for (let i = 0; i < houses.length; i++) {
      const h = houses[i];
      this.dummyObj.position.set(h.x, h.y, h.z);
      this.dummyObj.rotation.set(0, h.yaw, 0);
      this.dummyObj.scale.set(h.w, h.h, h.d);
      this.dummyObj.updateMatrix();
      wallInst.setMatrixAt(i, this.dummyObj.matrix);
      wallInst.setColorAt(i, h.wallCol);

      this.dummyObj.position.set(h.x, h.y + h.h, h.z);
      this.dummyObj.scale.set(h.w * 1.12, h.h * 0.75, h.d * 1.12);
      this.dummyObj.updateMatrix();
      roofInst.setMatrixAt(i, this.dummyObj.matrix);
      roofInst.setColorAt(i, h.roofCol);
    }
    wallInst.instanceMatrix.needsUpdate = true;
    roofInst.instanceMatrix.needsUpdate = true;
    if (wallInst.instanceColor) wallInst.instanceColor.needsUpdate = true;
    if (roofInst.instanceColor) roofInst.instanceColor.needsUpdate = true;

    this.root.add(wallInst, roofInst);
  }

  private buildFishingBoats(): void {
    const boatParts: THREE.BufferGeometry[] = [];
    const hull = new THREE.ConeGeometry(1.1, 6.2, 6);
    hull.rotateX(Math.PI / 2);
    hull.scale(1.0, 0.46, 1.0);
    hull.translate(0, 0.15, 0);
    paintGeoVertexColor(hull, 0x2d6896, 0.2);
    boatParts.push(prepareForMerge(hull, true));
    hull.dispose();

    const cabin = new THREE.BoxGeometry(1.25, 0.78, 1.9);
    cabin.translate(0, 0.65, -0.35);
    paintGeoVertexColor(cabin, 0xe8e2d2, 0.15);
    boatParts.push(prepareForMerge(cabin, true));
    cabin.dispose();

    const prow = new THREE.BoxGeometry(0.32, 0.55, 0.6);
    prow.translate(0, 0.48, 2.4);
    paintGeoVertexColor(prow, 0xb83428, 0.1);
    boatParts.push(prepareForMerge(prow, true));
    prow.dispose();

    const boatGeo = mergeGeometries(boatParts, false)!;
    for (const bp of boatParts) bp.dispose();

    const spots: Array<[number, number, number, number]> = [
      [40, 485, 0.4, 1.25], [88, 520, -0.8, 1.1], [155, 468, 0.9, 1.35],
      [290, 560, 1.4, 1.2], [350, 495, -0.4, 1.15], [470, 515, 0.7, 1.3],
      [-55, 540, 1.1, 1.2], [-185, 610, -1.2, 1.3], [75, 690, 0.3, 1.25],
      [180, 625, -0.5, 1.15], [340, 740, 2.1, 1.4], [520, 695, -1.5, 1.35],
      [680, 510, 0.2, 1.5], [755, 445, 1.8, 1.45], [-290, 515, 0.6, 1.25],
      [25, 860, -0.7, 1.4], [240, 910, 0.5, 1.35], [480, 820, -1.1, 1.5],
      [960, 110, 0.9, 1.65], [1040, 275, -0.6, 1.55], // Offshore Biển Đông fishing boats!
    ];

    const inst = new THREE.InstancedMesh(boatGeo, this.polychromeMat, spots.length);
    inst.name = 'SongTraFishingBoats';
    inst.castShadow = false;
    inst.receiveShadow = false;

    for (let i = 0; i < spots.length; i++) {
      const [bx, bz, yaw, scale] = spots[i];
      this.boatStates.push({
        baseX: bx,
        baseZ: bz,
        yaw,
        scale,
        phase: i * 1.17,
        driftAmp: 1.8 + (i % 4) * 0.7,
      });
      this.dummyObj.position.set(bx, WATER_Y + 0.12, bz);
      this.dummyObj.rotation.set(0, yaw, 0);
      this.dummyObj.scale.setScalar(scale);
      this.dummyObj.updateMatrix();
      inst.setMatrixAt(i, this.dummyObj.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    this.boatInstanced = inst;
    this.root.add(inst);
  }

  private buildCoastalParkAndRoundabout(stage: THREE.Group): void {
    const rx = 312;
    const ry = -69.92;
    const rz = 283;

    const ringGeo = new THREE.RingGeometry(33, 47, 32);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMesh = new THREE.Mesh(ringGeo, this.mats.bridgeAsphalt);
    ringMesh.position.set(rx, ry, rz);
    stage.add(ringMesh);

    const island = new THREE.Mesh(
      paintGeoVertexColor(new THREE.CylinderGeometry(32.5, 33.0, 0.55, 28), 0x4b873c, 0.14),
      this.polychromeMat
    );
    island.position.set(rx, ry + 0.25, rz);
    stage.add(island);

    const starBed = new THREE.Mesh(
      paintGeoVertexColor(new THREE.CylinderGeometry(11.5, 12.2, 0.35, 10), 0xc43538, 0.1),
      this.polychromeMat
    );
    starBed.position.set(rx, ry + 0.62, rz);
    stage.add(starBed);

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.65, 24, 8), this.mats.bridgeWhite);
    mast.position.set(rx, ry + 12.5, rz);
    stage.add(mast);

    const mastCrown = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.6, 12), this.mats.nightLedGold);
    mastCrown.position.set(rx, ry + 24.4, rz);
    stage.add(mastCrown);

    // Coastal Highway segments (Đường Hoàng Sa) feeding into roundabout & bridge north approach
    const roadSegs: Array<[number, number, number, number, number]> = [
      [-510, 385, 85, 332, 16],
      [85, 332, 276, 294, 16],
      [348, 270, 680, 175, 15],
      [295, 308, 254, 367, 17],
    ];
    for (const [ax, az, bx, bz, w] of roadSegs) {
      const len = Math.hypot(bx - ax, bz - az);
      const road = new THREE.Mesh(new THREE.BoxGeometry(w, 0.35, len), this.mats.bridgeAsphalt);
      road.position.set((ax + bx) * 0.5, -69.95, (az + bz) * 0.5);
      road.rotation.y = Math.atan2(bx - ax, bz - az);
      stage.add(road);
    }

    // Công Viên Cầu Cổ Lũy (+106, -71, +365) — red-brick semicircular amphitheater & lotus star medallion
    const px = 106;
    const py = -70.85;
    const pz = 365;
    const gPark = new THREE.Group();
    gPark.position.set(px, py, pz);
    gPark.rotation.y = -0.18;

    for (let ringIdx = 0; ringIdx < 3; ringIdx++) {
      const rIn = 34 + ringIdx * 18;
      const rOut = rIn + 14;
      const lawnArc = new THREE.RingGeometry(rIn, rOut, 24, 1, -Math.PI * 0.08, Math.PI * 1.16);
      lawnArc.rotateX(-Math.PI / 2);
      paintGeoVertexColor(lawnArc, ringIdx % 2 === 0 ? 0x4c8a3e : 0x5c9b46, 0.1);
      const lMesh = new THREE.Mesh(lawnArc, this.polychromeMat);
      lMesh.position.y = 0.08 + ringIdx * 0.06;
      gPark.add(lMesh);
    }

    const brickSemi = new THREE.CircleGeometry(33, 24, 0, Math.PI);
    brickSemi.rotateX(-Math.PI / 2);
    const brickMesh = new THREE.Mesh(brickSemi, this.mats.bridgeTerracotta);
    brickMesh.position.y = 0.16;
    gPark.add(brickMesh);

    const medOuter = new THREE.CircleGeometry(13.5, 16);
    medOuter.rotateX(-Math.PI / 2);
    paintGeoVertexColor(medOuter, 0xe8d094, 0.05);
    const medMesh = new THREE.Mesh(medOuter, this.polychromeMat);
    medMesh.position.set(0, 0.24, -14.5);
    gPark.add(medMesh);

    const medStar = new THREE.CircleGeometry(7.2, 8);
    medStar.rotateX(-Math.PI / 2);
    paintGeoVertexColor(medStar, 0xc75e56, 0.05);
    const starMesh = new THREE.Mesh(medStar, this.polychromeMat);
    starMesh.position.set(0, 0.30, -14.5);
    gPark.add(starMesh);

    stage.add(gPark);
  }

  private buildCauCoLuyBridge(stage: THREE.Group): void {
    // Locked coordinates: North Abutment (+220, -64, +430) -> Main Cable-Stayed End (-210, -56, +1220)
    // Upgraded per H01_cau_coluy_pylon_crown_crimson_cables_4k.jpg & H02!
    const ax = 220;
    const az = 430;
    const bx = -210;
    const bz = 1220;
    const dx = bx - ax;
    const dz = bz - az;
    const mainLen = Math.hypot(dx, dz);
    const bridgeYaw = Math.atan2(dx, dz);

    this.bridgeOriginX = ax;
    this.bridgeOriginZ = az;
    this.bridgeYaw = bridgeYaw;
    this.bridgeMainLen = mainLen;

    const gBridge = new THREE.Group();
    gBridge.position.set(ax, 0, az);
    gBridge.rotation.y = bridgeYaw;

    const totalStart = -75;
    const totalEnd = mainLen + 250;
    const segStep = 28;
    const deckW = 20.6;

    // 1. Segmented Box-Girder Deck, 4-Lane Asphalt, Center Median Jersey Curb,
    //    3-Rail Steel-Grey Guardrails (H01!) & Terracotta-Rose Pedestrian Sidewalks!
    for (let s0 = totalStart; s0 < totalEnd; s0 += segStep) {
      const s1 = Math.min(totalEnd, s0 + segStep);
      const y0 = this.sampleBridgeDeckY(s0);
      const y1 = this.sampleBridgeDeckY(s1);
      const segLen = Math.hypot(s1 - s0, y1 - y0) + 0.15;
      const midS = (s0 + s1) * 0.5;
      const midY = (y0 + y1) * 0.5;
      const slopePitch = -Math.atan2(y1 - y0, s1 - s0);

      const segGroup = new THREE.Group();
      segGroup.position.set(0, midY, midS);
      segGroup.rotation.x = slopePitch;

      const girder = new THREE.Mesh(new THREE.BoxGeometry(deckW, 1.9, segLen), this.mats.ashlarPodium);
      girder.position.y = -0.95;
      segGroup.add(girder);

      const asphalt = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.22, segLen), this.mats.bridgeAsphalt);
      asphalt.position.y = 0.08;
      segGroup.add(asphalt);

      // Center median concrete Jersey curb carrying pylon cable dampers (H01!)
      const medianCurb = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.48, segLen), this.mats.bridgeWhite);
      medianCurb.position.y = 0.30;
      segGroup.add(medianCurb);

      // Twin 3-rail steel-grey vehicular guardrails along median + outer sidewalk curbs (H01!)
      for (const gx of [-1.05, 1.05, -7.45, 7.45]) {
        for (const ry of [0.64, 0.90, 1.16]) {
          const rail = new THREE.Mesh(
            paintGeoVertexColor(new THREE.BoxGeometry(0.11, 0.08, segLen), 0x6c767e, 0.1),
            this.polychromeMat
          );
          rail.position.set(gx, ry, 0);
          segGroup.add(rail);
        }
      }

      // Iconic Terracotta-Rose Pedestrian Sidewalks (#A86A66, H01!) + outer steel railing
      for (const sx of [-1, 1]) {
        const walk = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.36, segLen), this.mats.bridgeTerracotta);
        walk.position.set(sx * 8.85, 0.20, 0);
        segGroup.add(walk);

        const outerRail = new THREE.Mesh(
          paintGeoVertexColor(new THREE.BoxGeometry(0.16, 1.05, segLen), 0x737d85, 0.1),
          this.polychromeMat
        );
        outerRail.position.set(sx * 10.15, 0.78, 0);
        segGroup.add(outerRail);
      }

      gBridge.add(segGroup);
    }

    // 2. Viaduct Support Piers descending into Sông Trà Khúc
    for (let s = 15; s <= totalEnd - 20; s += 54) {
      if (s >= 275 && s <= 755 && Math.abs(((s - 315) % 100 + 100) % 100) < 28) continue;
      const dy = this.sampleBridgeDeckY(s);
      const pierH = dy - (WATER_Y - 6.0);
      for (const sx of [-5.4, 5.4]) {
        const pier = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.45, pierH, 8), this.mats.bridgeWhite);
        pier.position.set(sx, WATER_Y - 6.0 + pierH * 0.5, s);
        gBridge.add(pier);
      }
      const cap = new THREE.Mesh(new THREE.BoxGeometry(15.2, 1.5, 2.8), this.mats.bridgeWhite);
      cap.position.set(0, dy - 2.3, s);
      gBridge.add(cap);
    }

    // 3. FIVE ICONIC WHITE TWIN-BLADE TORCH PYLONS + 9 CRIMSON STAY-CABLE PAIRS PER FACE
    //    ENTERING ANGLED PALE-GREY GALVANIZED STEEL DAMPER PIPES (H01 & H02!)
    const pylonSList = [315, 415, 515, 615, 715];
    const pylonAboveDeck = 43.0;

    for (const ps of pylonSList) {
      const deckY = this.sampleBridgeDeckY(ps);

      // Massive white concrete river pier pedestal beneath pylon
      const subH = deckY - (WATER_Y - 6.5);
      const basePier = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 4.7, subH, 10), this.mats.bridgeWhite);
      basePier.scale.set(1.5, 1, 0.85);
      basePier.position.set(0, WATER_Y - 6.5 + subH * 0.5, ps);
      gBridge.add(basePier);

      // Twin sculpted white concrete parallel blade walls along bridge median w/ crisp open central slot (H01!)
      for (const bladeSide of [-1, 1]) {
        const blade = new THREE.Mesh(
          new THREE.BoxGeometry(1.35, pylonAboveDeck, 3.6),
          this.mats.bridgeWhite
        );
        blade.position.set(bladeSide * 1.18, deckY + pylonAboveDeck * 0.5, ps);
        blade.rotation.z = -bladeSide * 0.015;
        gBridge.add(blade);

        // Chamfered upward-tapering crown fin tip on each blade (H01!)
        const fin = new THREE.Mesh(new THREE.ConeGeometry(1.45, 4.2, 4), this.mats.bridgeWhite);
        fin.scale.set(0.55, 1.0, 1.25);
        fin.position.set(bladeSide * 1.05, deckY + pylonAboveDeck + 1.9, ps);
        gBridge.add(fin);
      }

      // Recessed spherical white/gold lantern cap + tall vertical lightning spire between twin blades (H01!)
      const tieBeam = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.8, 3.2), this.mats.bridgeWhite);
      tieBeam.position.set(0, deckY + pylonAboveDeck - 2.6, ps);
      gBridge.add(tieBeam);

      const lanternCap = new THREE.Mesh(new THREE.SphereGeometry(0.95, 8, 8), this.mats.nightLedGold);
      lanternCap.position.set(0, deckY + pylonAboveDeck + 0.6, ps);
      gBridge.add(lanternCap);

      const lightningSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.22, 9.5, 6), this.mats.bridgeWhite);
      lightningSpire.position.set(0, deckY + pylonAboveDeck + 5.2, ps);
      gBridge.add(lightningSpire);

      // 9 PAIRS OF BOLD CRIMSON-RED STAY CABLES PER PYLON FACE (semi-harp array!)
      // Anchored at bridge median inside ANGLED PALE-GREY GALVANIZED STEEL DAMPER PIPES (H01!)
      const anchorCount = 9;
      for (const foreAft of [-1, 1]) {
        for (let k = 0; k < anchorCount; k++) {
          const frac = k / (anchorCount - 1);
          const topY = deckY + 13.5 + frac * 25.0;
          const anchorS = ps + foreAft * (11.5 + frac * 37.5);
          const anchorY = this.sampleBridgeDeckY(anchorS) + 0.55;

          for (const sideX of [-0.72, 0.72]) {
            const pTop = new THREE.Vector3(sideX, topY, ps + foreAft * 1.25);
            const pBot = new THREE.Vector3(sideX * 1.15, anchorY, anchorS);
            const cVec = new THREE.Vector3().subVectors(pBot, pTop);
            const cLen = cVec.length();
            const cDir = cVec.clone().normalize();

            // Bold vibrant crimson stay cable (#C62E2E)
            const cable = new THREE.Mesh(
              new THREE.CylinderGeometry(0.22, 0.22, cLen, 5),
              this.mats.bridgeRedCable
            );
            cable.position.copy(pTop).addScaledVector(cVec, 0.5);
            cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), cDir);
            gBridge.add(cable);

            // Angled pale-grey galvanized steel damper pipe sheath at deck anchorage (H01 signature!)
            const damperLen = Math.min(5.2, cLen * 0.24);
            const damper = new THREE.Mesh(
              paintGeoVertexColor(new THREE.CylinderGeometry(0.38, 0.42, damperLen, 6), 0x9ea6ac, 0.14),
              this.polychromeMat
            );
            damper.position.copy(pBot).addScaledVector(cDir, -damperLen * 0.5);
            damper.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), cDir);
            gBridge.add(damper);
          }
        }
      }
    }

    // 4. Graceful Single-Arm Curved Steel Bridge Streetlights & Night Glow Ribbon (H01!)
    for (let s = -40; s <= totalEnd - 30; s += 38) {
      const dy = this.sampleBridgeDeckY(s);
      for (const sx of [-1, 1]) {
        const postX = sx * 9.5;
        const post = new THREE.Mesh(
          paintGeoVertexColor(new THREE.CylinderGeometry(0.10, 0.14, 8.2, 5), 0x6c767e, 0.1),
          this.polychromeMat
        );
        post.position.set(postX, dy + 4.3, s);
        gBridge.add(post);

        const arm = new THREE.Mesh(
          paintGeoVertexColor(new THREE.BoxGeometry(2.2, 0.14, 0.14), 0x6c767e, 0.1),
          this.polychromeMat
        );
        arm.position.set(postX - sx * 1.0, dy + 8.35, s);
        arm.rotation.z = sx * 0.18;
        gBridge.add(arm);

        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.62, 6, 6), this.mats.nightLedGold);
        lamp.position.set(postX - sx * 2.0, dy + 8.52, s);
        gBridge.add(lamp);
      }
    }

    stage.add(gBridge);

    // 5. Instanced Animated Vehicles gliding across Cầu Cổ Lũy (22 cars/buses in 1 draw call!)
    this.buildBridgeTrafficVehicles();
  }

  private buildBridgeTrafficVehicles(): void {
    const carParts: THREE.BufferGeometry[] = [];
    const body = new THREE.BoxGeometry(2.05, 0.92, 4.6);
    body.translate(0, 0.46, 0);
    carParts.push(prepareForMerge(body, false));
    body.dispose();

    const cabin = new THREE.BoxGeometry(1.75, 0.65, 2.35);
    cabin.translate(0, 1.18, -0.2);
    carParts.push(prepareForMerge(cabin, false));
    cabin.dispose();

    const carGeo = mergeGeometries(carParts, false)!;
    for (const p of carParts) p.dispose();

    const carMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.34,
      metalness: 0.32,
    });
    this.ownedMaterials.push(carMat);

    const carPalette = [
      new THREE.Color(0xf4f6f8),
      new THREE.Color(0xc8342e),
      new THREE.Color(0x2e64a8),
      new THREE.Color(0xdca628),
      new THREE.Color(0x3a424c),
      new THREE.Color(0xe6ecf0),
    ];

    const count = 22;
    const rng = mulberry32(4301220);
    const inst = new THREE.InstancedMesh(carGeo, carMat, count);
    inst.name = 'CauCoLuyTraffic';
    inst.castShadow = false;
    inst.receiveShadow = false;

    for (let i = 0; i < count; i++) {
      const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
      const laneOffset = (i % 4 < 2 ? 3.2 : 5.4) * (dir > 0 ? -1 : 1);
      const isBus = i % 7 === 0;
      this.bridgeCarStates.push({
        sOffset: (i / count) * (this.bridgeMainLen + 290) + rng() * 25,
        speed: isBus ? 11.5 : 15.5 + rng() * 6.5,
        laneX: laneOffset,
        dir,
        scaleZ: isBus ? 1.85 : 1.0,
      });
      inst.setColorAt(i, carPalette[i % carPalette.length]);
    }
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;

    this.bridgeCarInstanced = inst;
    this.root.add(inst);
  }

  private buildDaoLySonHorizon(stage: THREE.Group): void {
    const gLySon = new THREE.Group();
    gLySon.position.set(2080, WATER_Y - 1.5, -140);

    const thoiLoi = new THREE.ConeGeometry(165, 118, 12);
    thoiLoi.scale(1.1, 1.0, 1.65);
    paintGeoVertexColor(thoiLoi, 0x5c7d96, 0.22);
    const m1 = new THREE.Mesh(thoiLoi, this.polychromeMat);
    m1.position.set(0, 52, -75);
    gLySon.add(m1);

    const giengTien = new THREE.ConeGeometry(125, 78, 11);
    giengTien.scale(1.0, 1.0, 1.5);
    paintGeoVertexColor(giengTien, 0x64869e, 0.20);
    const m2 = new THREE.Mesh(giengTien, this.polychromeMat);
    m2.position.set(-25, 34, 130);
    gLySon.add(m2);

    const saddle = new THREE.CylinderGeometry(95, 140, 22, 12);
    saddle.scale(0.85, 1.0, 1.8);
    paintGeoVertexColor(saddle, 0x6d8ea4, 0.16);
    const m3 = new THREE.Mesh(saddle, this.polychromeMat);
    m3.position.set(-10, 10, 30);
    gLySon.add(m3);

    const daoBe = new THREE.ConeGeometry(52, 26, 9);
    paintGeoVertexColor(daoBe, 0x6b8da4, 0.18);
    const m4 = new THREE.Mesh(daoBe, this.polychromeMat);
    m4.position.set(-110, 11, -340);
    gLySon.add(m4);

    stage.add(gLySon);
  }

  // =======================================================================
  // 6. DENSE MULTI-SPECIES COASTAL WOODLAND (~3,800 TREES IN 4 DRAW CALLS!)
  //    Species A: Coastal Casuarina Pines (Phi Lao, 1,550 instances)
  //    Species B: 4-Tone Rounded Tropical Broadleaf Slope Canopy (2,250 instances)
  // =======================================================================

  private buildMultiSpeciesCoastalWoodland(): void {
    const rng = mulberry32(15154178);

    const isTreeClear = (x: number, z: number): boolean => {
      // Hilltop plateau (Chính Điện + Quan Âm + Quảng Trường Đại Bi)
      if (x >= -196 && x <= 156 && z >= -116 && z <= 136) return false;
      // Long Hoa Viên (Phật Di Lặc) + wide apron
      if (Math.hypot(x + 230, z - 48) < 40) return false;
      // Sloped connecting walkway (-165, 25) -> (-208, 44)
      if (distToSegment2D(x, z, -165, 25, -208, 44).dist < 17) return false;
      // Winding concrete mountain access road (H04, H05!)
      if (distToMountainRoad(x, z) < 9.5) return false;
      // Tăng Xá & Cối Xay Đá garden
      if (x >= -56 && x <= 34 && z >= 144 && z <= 194) return false;
      // West Car Parking Terrace
      if (x >= -248 && x <= -186 && z >= -98 && z <= -24) return false;
      // Bùng Binh Bắc Cầu Cổ Lũy
      if (Math.hypot(x - 312, z - 283) < 58) return false;
      // Công Viên Cầu Cổ Lũy
      if (x >= 10 && x <= 212 && z >= 304 && z <= 414) return false;
      // Coastal road corridor (Đường Hoàng Sa)
      if (distToSegment2D(x, z, -510, 385, 85, 332).dist < 16) return false;
      if (distToSegment2D(x, z, 85, 332, 276, 294).dist < 16) return false;
      if (distToSegment2D(x, z, 348, 270, 680, 175).dist < 16) return false;
      if (distToSegment2D(x, z, 295, 308, 254, 367).dist < 18) return false;
      // Keep village cluster centers lightly thinned so houses aren't swallowed
      if (x > 375 && x < 725 && z > 200 && z < 320 && rng() < 0.72) return false;
      return true;
    };

    interface TreePlacement {
      x: number;
      y: number;
      z: number;
      sx: number;
      sy: number;
      rot: number;
      tint: THREE.Color;
    }

    // -------------------------------------------------------------------
    // SPECIES A: COASTAL CASUARINA PINES (PHI LAO — ~1,550 instances!)
    // -------------------------------------------------------------------
    const pinePlacements: TreePlacement[] = [];
    const pineTints = [
      new THREE.Color(0xffffff),
      new THREE.Color(0xebf4e2),
      new THREE.Color(0xdcead2),
      new THREE.Color(0xf6f4df),
      new THREE.Color(0xe0edd6),
    ];

    // A1: Dense casuarina windbreak hugging plateau rim & winding road edges (720 pines)
    let attempts = 0;
    while (pinePlacements.length < 720 && attempts < 7500) {
      attempts++;
      const angle = rng() * Math.PI * 2;
      const dist = 138 + Math.pow(rng(), 0.78) * 195;
      const x = -22 + Math.cos(angle) * dist * 1.15;
      const z = -8 + Math.sin(angle) * dist * 1.02;
      if (!isTreeClear(x, z)) continue;

      const y = getMinhDucTerrainHeight(x, z);
      if (y < WATER_Y + 2.2) continue;

      const inOverlookCone = x > -15 && x < 130 && z > 135 && z < 250;
      const sy = inOverlookCone ? 0.52 + rng() * 0.30 : 0.88 + rng() * 0.82;
      pinePlacements.push({
        x,
        y: y - 0.35,
        z,
        sx: sy * (0.82 + rng() * 0.30),
        sy,
        rot: rng() * Math.PI * 2,
        tint: pineTints[Math.floor(rng() * pineTints.length)],
      });
    }

    // A2: Coastal casuarina belts along roadside, eastern dunes & slopes (710 pines)
    attempts = 0;
    while (pinePlacements.length < 1430 && attempts < 8500) {
      attempts++;
      const x = -540 + rng() * 1240;
      const z = -520 + rng() * 880;
      if (!isTreeClear(x, z)) continue;

      const y = getMinhDucTerrainHeight(x, z);
      if (y < WATER_Y + 2.4) continue;

      const inOverlookCone = x > -15 && x < 130 && z > 135 && z < 250;
      const sy = inOverlookCone ? 0.50 + rng() * 0.28 : 0.90 + rng() * 0.92;
      pinePlacements.push({
        x,
        y: y - 0.4,
        z,
        sx: sy * (0.84 + rng() * 0.32),
        sy,
        rot: rng() * Math.PI * 2,
        tint: pineTints[Math.floor(rng() * pineTints.length)],
      });
    }

    // A3: Two pine-crowned mid-river islets (Ốc đảo phi lao — H03!) + Cửa Đại dune belt (120 pines)
    const islets: Array<{ cx: number; cz: number; rx: number; rz: number; count: number }> = [
      { cx: 245, cz: 755, rx: 42, rz: 15, count: 42 },
      { cx: 585, cz: 575, rx: 68, rz: 20, count: 54 },
      { cx: 795, cz: 190, rx: 22, rz: 145, count: 24 },
    ];
    for (const isl of islets) {
      for (let i = 0; i < isl.count; i++) {
        const a = rng() * Math.PI * 2;
        const r = Math.sqrt(rng());
        const x = isl.cx + Math.cos(a) * isl.rx * r;
        const z = isl.cz + Math.sin(a) * isl.rz * r;
        const sy = 0.75 + rng() * 0.60;
        pinePlacements.push({
          x,
          y: WATER_Y + 1.35,
          z,
          sx: sy * 0.90,
          sy,
          rot: rng() * Math.PI * 2,
          tint: pineTints[i % pineTints.length],
        });
      }
    }

    // Build feathery tapered Casuarina Pine crown geometry (6 staggered asymmetric bough whorls!)
    const pineTrunkGeo = new THREE.CylinderGeometry(0.13, 0.27, 6.4, 5);
    pineTrunkGeo.translate(0, 3.2, 0);

    const pineParts: THREE.BufferGeometry[] = [];
    const pineWhorls = [
      { y: 3.8, r: 2.30, h: 2.8, ox: 0.14, oz: -0.09 },
      { y: 5.2, r: 2.10, h: 2.7, ox: -0.16, oz: 0.15 },
      { y: 6.6, r: 1.85, h: 2.6, ox: 0.15, oz: 0.11 },
      { y: 8.0, r: 1.52, h: 2.5, ox: -0.11, oz: -0.14 },
      { y: 9.4, r: 1.15, h: 2.4, ox: 0.08, oz: 0.06 },
      { y: 10.7, r: 0.72, h: 2.2, ox: -0.04, oz: 0.04 },
    ];
    for (let i = 0; i < pineWhorls.length; i++) {
      const ts = pineWhorls[i];
      const tier = new THREE.ConeGeometry(ts.r, ts.h, 7, 1);
      tier.rotateY(i * 0.72);
      tier.translate(ts.ox, ts.y, ts.oz);
      pineParts.push(prepareForMerge(tier, false));
      tier.dispose();
    }
    const pineCrownGeo = mergeGeometries(pineParts, false)!;
    for (const bp of pineParts) bp.dispose();
    applySphericalCrownNormalsAndAO(pineCrownGeo, new THREE.Vector3(0, 7.1, 0), 4.8, 0x92a28e, 0xffffff, 0.70);
    const pineUv = pineCrownGeo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < pineUv.count; i++) {
      pineUv.setXY(i, 0.16 + pineUv.getX(i) * 0.68, 0.16 + pineUv.getY(i) * 0.68);
    }

    const pineCrownMat = cloneMaterialWithVertexColors(
      this.mats.pineFoliage,
      'pine_inst_vc',
      this.ownedMaterials
    );

    const pCount = pinePlacements.length;
    const pineTrunkInst = new THREE.InstancedMesh(pineTrunkGeo, this.barkMat, pCount);
    pineTrunkInst.name = 'CasuarinaPineTrunks';
    pineTrunkInst.castShadow = false;
    pineTrunkInst.receiveShadow = false;

    const pineCrownInst = new THREE.InstancedMesh(pineCrownGeo, pineCrownMat, pCount);
    pineCrownInst.name = 'CasuarinaPineCrowns';
    pineCrownInst.castShadow = false;
    pineCrownInst.receiveShadow = true;
    pineCrownInst.userData.noGTAO = true;

    for (let i = 0; i < pCount; i++) {
      const p = pinePlacements[i];
      this.dummyObj.position.set(p.x, p.y, p.z);
      this.dummyObj.rotation.set(0, p.rot, 0);
      this.dummyObj.scale.set(p.sx, p.sy, p.sx);
      this.dummyObj.updateMatrix();
      pineTrunkInst.setMatrixAt(i, this.dummyObj.matrix);
      pineCrownInst.setMatrixAt(i, this.dummyObj.matrix);
      pineCrownInst.setColorAt(i, p.tint);
    }
    pineTrunkInst.instanceMatrix.needsUpdate = true;
    pineCrownInst.instanceMatrix.needsUpdate = true;
    if (pineCrownInst.instanceColor) pineCrownInst.instanceColor.needsUpdate = true;

    // -------------------------------------------------------------------
    // SPECIES B: 4-TONE LUSH ROUNDED TROPICAL BROADLEAF CANOPY (~2,250 instances!)
    //            Blankets ALL slopes of Núi Thiên Mã — ZERO bare slopes! (H05!)
    // -------------------------------------------------------------------
    const broadPlacements: TreePlacement[] = [];
    // Exact 4 rich Quảng Ngãi woodland tones from ULTRA_DETAIL_BLUEPRINT.md (H05!)
    const broadPalette = [
      new THREE.Color(0x274422), // Deep coastal forest shadow
      new THREE.Color(0x3d662c), // Mid lush tropical green
      new THREE.Color(0x568436), // Sunlit olive canopy
      new THREE.Color(0x76a244), // Fresh lime broadleaf tips
      new THREE.Color(0x477331), // Intermediate acacia green
    ];

    // B1: Tight dense overlapping carpet on steep upper slopes around plateau (1,050 trees)
    attempts = 0;
    while (broadPlacements.length < 1050 && attempts < 10000) {
      attempts++;
      const angle = rng() * Math.PI * 2;
      const dist = 148 + Math.pow(rng(), 0.72) * 240;
      const x = -28 + Math.cos(angle) * dist * 1.18;
      const z = -12 + Math.sin(angle) * dist * 1.06;
      if (!isTreeClear(x, z)) continue;

      const y = getMinhDucTerrainHeight(x, z);
      if (y < WATER_Y + 3.0) continue;

      const inOverlookCone = x > -20 && x < 135 && z > 135 && z < 255;
      const sy = inOverlookCone ? 0.52 + rng() * 0.28 : 0.92 + rng() * 0.95;
      broadPlacements.push({
        x,
        y: y - 0.65,
        z,
        sx: sy * (1.05 + rng() * 0.45),
        sy,
        rot: rng() * Math.PI * 2,
        tint: broadPalette[Math.floor(rng() * broadPalette.length)],
      });
    }

    // B2: Broad forested mountain dome, rear Núi Thiên Mã summit ridges & foothills (1,200 trees)
    attempts = 0;
    while (broadPlacements.length < 2250 && attempts < 12000) {
      attempts++;
      const x = -680 + rng() * 1360;
      const z = -660 + rng() * 1020;
      if (!isTreeClear(x, z)) continue;

      const y = getMinhDucTerrainHeight(x, z);
      // Concentrate broadleaf forest on hilly mountain terrain above coastal plain & foothills
      if (y < -66.5) continue;

      const inOverlookCone = x > -20 && x < 135 && z > 135 && z < 255;
      const sy = inOverlookCone ? 0.50 + rng() * 0.26 : 1.05 + rng() * 1.15;
      broadPlacements.push({
        x,
        y: y - 0.75,
        z,
        sx: sy * (1.12 + rng() * 0.48),
        sy,
        rot: rng() * Math.PI * 2,
        tint: broadPalette[Math.floor(rng() * broadPalette.length)],
      });
    }

    // Build lush organic 5-lobed rounded tropical broadleaf crown geometry (ZERO cones, ZERO X-cards!)
    const broadTrunkGeo = new THREE.CylinderGeometry(0.18, 0.34, 4.4, 5);
    broadTrunkGeo.translate(0, 2.2, 0);

    const lobeParts: THREE.BufferGeometry[] = [];
    const lobeSpecs = [
      { ox: 0.0, oy: 5.8, oz: 0.0, rx: 3.1, ry: 2.1, rz: 3.0 },
      { ox: 2.1, oy: 4.8, oz: 0.9, rx: 2.3, ry: 1.7, rz: 2.2 },
      { ox: -2.0, oy: 4.9, oz: 0.7, rx: 2.4, ry: 1.8, rz: 2.2 },
      { ox: 0.5, oy: 4.7, oz: -2.0, rx: 2.3, ry: 1.7, rz: 2.3 },
      { ox: -0.7, oy: 5.2, oz: 1.9, rx: 2.1, ry: 1.6, rz: 2.1 },
    ];
    for (const lb of lobeSpecs) {
      const puff = new THREE.IcosahedronGeometry(1.0, 1);
      puff.scale(lb.rx, lb.ry, lb.rz);
      puff.translate(lb.ox, lb.oy, lb.oz);
      lobeParts.push(prepareForMerge(puff, false));
      puff.dispose();
    }
    const broadCrownGeo = mergeGeometries(lobeParts, false)!;
    for (const lp of lobeParts) lp.dispose();
    // Neutral-to-bright vertical AO gradient (multiplied by rich 4-tone instanceColor!)
    applySphericalCrownNormalsAndAO(broadCrownGeo, new THREE.Vector3(0, 5.1, 0), 4.5, 0x62705e, 0xffffff, 0.78);

    const bCount = broadPlacements.length;
    const broadTrunkInst = new THREE.InstancedMesh(broadTrunkGeo, this.barkMat, bCount);
    broadTrunkInst.name = 'TropicalBroadleafTrunks';
    broadTrunkInst.castShadow = false;
    broadTrunkInst.receiveShadow = false;

    const broadCrownInst = new THREE.InstancedMesh(broadCrownGeo, this.broadleafCanopyMat, bCount);
    broadCrownInst.name = 'TropicalBroadleafCrowns';
    broadCrownInst.castShadow = false;
    broadCrownInst.receiveShadow = true;
    broadCrownInst.userData.noGTAO = true;

    for (let i = 0; i < bCount; i++) {
      const p = broadPlacements[i];
      this.dummyObj.position.set(p.x, p.y, p.z);
      this.dummyObj.rotation.set(0, p.rot, 0);
      this.dummyObj.scale.set(p.sx, p.sy, p.sx);
      this.dummyObj.updateMatrix();
      broadTrunkInst.setMatrixAt(i, this.dummyObj.matrix);
      broadCrownInst.setMatrixAt(i, this.dummyObj.matrix);
      broadCrownInst.setColorAt(i, p.tint);
    }
    broadTrunkInst.instanceMatrix.needsUpdate = true;
    broadCrownInst.instanceMatrix.needsUpdate = true;
    if (broadCrownInst.instanceColor) broadCrownInst.instanceColor.needsUpdate = true;

    this.root.add(pineTrunkInst, pineCrownInst, broadTrunkInst, broadCrownInst);
  }

  // =======================================================================
  // 7. STATIC AUTO-BATCHER (mergeGeometries -> GUARANTEED < 60 TOTAL MESHES!)
  // =======================================================================

  private batchStaticSubtree(source: THREE.Group, target: THREE.Group): void {
    source.updateMatrixWorld(true);

    interface Bucket {
      mat: THREE.Material;
      hasColor: boolean;
      castShadow: boolean;
      receiveShadow: boolean;
      noGTAO: boolean;
      geos: THREE.BufferGeometry[];
    }

    const buckets = new Map<string, Bucket>();
    const toDispose: THREE.BufferGeometry[] = [];

    source.traverse((obj) => {
      if (!(obj as THREE.Mesh).isMesh) return;
      const mesh = obj as THREE.Mesh;
      if ((mesh as THREE.InstancedMesh).isInstancedMesh) return;
      if (!mesh.geometry || Array.isArray(mesh.material)) return;

      const mat = mesh.material;
      const hasColor = Boolean(mesh.geometry.attributes.color);
      const noGTAO = Boolean(mesh.userData.noGTAO);
      const key = `${mat.uuid}|${hasColor ? 1 : 0}|${mesh.castShadow ? 1 : 0}|${noGTAO ? 1 : 0}`;

      let bucket = buckets.get(key);
      if (!bucket) {
        bucket = {
          mat,
          hasColor,
          castShadow: mesh.castShadow,
          receiveShadow: mesh.receiveShadow,
          noGTAO,
          geos: [],
        };
        buckets.set(key, bucket);
      } else if (mesh.receiveShadow) {
        bucket.receiveShadow = true;
      }

      const prepped = prepareForMerge(mesh.geometry, hasColor);
      prepped.applyMatrix4(mesh.matrixWorld);
      bucket.geos.push(prepped);
      if (!mesh.userData.keepSourceGeo) {
        toDispose.push(mesh.geometry);
      }
    });

    for (const b of buckets.values()) {
      if (b.geos.length === 0) continue;
      const merged = mergeGeometries(b.geos, false);
      for (const g of b.geos) g.dispose();
      if (!merged) continue;

      const batchedMesh = new THREE.Mesh(merged, b.mat);
      batchedMesh.castShadow = b.castShadow;
      batchedMesh.receiveShadow = b.receiveShadow;
      if (b.noGTAO) batchedMesh.userData.noGTAO = true;
      target.add(batchedMesh);
    }

    const uniqueDispose = new Set(toDispose);
    for (const g of uniqueDispose) g.dispose();
  }
}
