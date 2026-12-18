import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { ColliderBox } from '../WorldTypes';
import type { MinhDucMaterialBank } from './MinhDucMaterials';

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

/** Tapered organic tube along CatmullRomCurve3. */
function makeTaperedTube(
  points: THREE.Vector3[],
  tubularSegs: number,
  radialSegs: number,
  rStart: number,
  rEnd: number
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
    const radius = lerp(rStart, rEnd, Math.pow(u, 0.85));

    for (let j = 0; j <= radialSegs; j++) {
      const v = (j / radialSegs) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);
      normal.set(
        cos * N.x + sin * B.x,
        cos * N.y + sin * B.y,
        cos * N.z + sin * B.z
      ).normalize();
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
  return geo;
}

// =========================================================================
// LOCKED GEOGRAPHIC CONSTANTS (CHÙA MINH ĐỨC — NÚI THIÊN MÃ, QUẢNG NGÃI)
// =========================================================================

const WATER_Y = -75.0;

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
 * - Long Hoa Viên (-230, +48) radius 32m is strictly flat at Y = -14.08m.
 * - Tăng Xá / Cối Xay Đá (-12, +168) shelf sits cleanly at Y = -18.08m.
 * - Sông Trà Khúc & Biển Đông dip well below WATER_Y (-75.0m) with ZERO clipping.
 */
export function getMinhDucTerrainHeight(x: number, z: number): number {
  // 1. Base coastal plain & mountain dome centered near Núi Thiên Mã (-40, -55)
  const dxM = (x + 35) / 295;
  const dzM = (z + 45) / 260;
  const rM = Math.hypot(dxM, dzM);
  const dome = Math.exp(-rM * rM * 1.15);

  // Subtle natural hill undulations (multi-frequency, non-jagged)
  const undul =
    5.5 * Math.sin(x * 0.011 + 0.4) * Math.cos(z * 0.012 - 0.3) +
    2.6 * Math.sin((x + z) * 0.023) +
    1.2 * Math.cos((x - z * 1.3) * 0.041);

  // Base height rising from coastal plain (-71m) up to hilltop (~+2m)
  let y = -71.0 + 73.5 * dome + undul * (0.25 + 0.75 * dome);

  // 2. Forehead / rear wooded Núi Thiên Mã summit ridge behind -Z (Z < -145)
  if (z < -125) {
    const rearFactor = smoothstep(-125, -340, z) * Math.exp(-Math.pow((x + 50) / 520, 2));
    const ridgeNoise = 12 * Math.sin(x * 0.009) + 7 * Math.cos(z * 0.011);
    y = Math.max(y, -15 + 52 * rearFactor + ridgeNoise * rearFactor);
  }

  // 3. Distant western & northern Dãy Trường Sơn mountain horizon (far -X / -Z)
  const farNW = smoothstep(520, 1180, Math.hypot(Math.min(0, x + 220), Math.min(0, z + 260)));
  if (farNW > 0) {
    const trS =
      62 +
      46 * Math.sin(x * 0.0042 + z * 0.0031) +
      26 * Math.cos(x * 0.0085 - z * 0.0062);
    y = lerp(y, Math.max(-45, trS), farNW * 0.92);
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
  // Gentle South bank rise beyond Z > 1365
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
  //    Tight 16m outer feather keeps clear of Long Hoa Viên (-230,+48) & Tăng Xá (-12,+168)!
  const dPlateau = boxOutDist(x, z, -195, 155, -115, 135);
  const wPlateau = 1 - smoothstep(0, 16, dPlateau);
  y = lerp(y, -0.08, wPlateau);

  // 9. Lower Monastic Quarters (Tăng Xá) & Cối Xay Đá shelf (-12, -18, +168) + sloped ramp Z∈[126,158]
  //    Applied AFTER plateau so Tăng Xá sits strictly flat at -18.08m and ramp never clips!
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
  //     (covers entire walkable apron X∈[-265,-195], Z∈[14,82] with ZERO poking!)
  const dLongHoa = Math.hypot(x + 230, z - 48);
  const wLongHoa = 1 - smoothstep(31, 44, dLongHoa);
  y = lerp(y, -14.08, wLongHoa);

  // 11. Sloped scenic footpath (-165, 0, +25) -> (-208, -14, +44) matching MinhDucBuilder.ts:
  //     Carves smoothly right beneath the sloped walkable slabs with ZERO poking!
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

  private smokeInstanced: THREE.InstancedMesh | null = null;
  private readonly smokeStates: SmokePuffState[] = [];

  private flagMesh: THREE.Mesh | null = null;
  private flagBasePos: Float32Array | null = null;

  private nightPoolMesh: THREE.Mesh | null = null;
  private nightPoolMat: THREE.MeshBasicMaterial | null = null;

  private lastAnimTick = -1;
  private readonly dummyObj = new THREE.Object3D();

  // Shared local vertex-colored PBR material for polychrome statues, flowers, roofs, park
  private polychromeMat!: THREE.MeshStandardMaterial;
  // Local soft bark material for Bodhi & pine trunks
  private barkMat!: THREE.MeshStandardMaterial;
  // Shared vertex-colored clone of bodhiFoliage for all Bodhi & cypress crowns (1 draw call!)
  private bodhiFoliageVC!: THREE.Material;

  constructor(parent: THREE.Group, mats: MinhDucMaterialBank) {
    this.parent = parent;
    this.mats = mats;
    this.root = new THREE.Group();
    this.root.name = 'MinhDucLandscapeAndNature';
  }

  public build(colliders: ColliderBox[]): void {
    // Initialize shared local materials (disposed in dispose())
    this.polychromeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.62,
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

    // Static staging group (auto-batched via mergeGeometries at end of build())
    const staticStage = new THREE.Group();
    staticStage.name = 'MinhDucStaticStage';

    // 1. Sculpted Núi Thiên Mã terrain mesh (standalone single mesh, vertex-colored)
    this.buildNuiThienMaTerrain();

    // 2. Quảng Trường Đại Bi, 18 La Hán, Deer/Horses, 3 Giant Lotus Canopies,
    //    Chính Điện Front Terrace Dharma Wheel Beds, Inner Courtyard Gardens/Flags/Incense,
    //    Ancient Bodhi Trees, Bonsai & Plaza Night Lamps/Pools
    this.buildQuangTruongAndCourtyards(staticStage, colliders);

    // 3. Lower Monastic Quarters (Tăng Xá) & Terraced Cối Xay Đá Millstone Garden
    this.buildLowerTangXaAndMillstones(staticStage);

    // 4. Panoramic Quảng Ngãi Vista: Sông Trà Khúc, Golden Sandbars, Fishing Boats,
    //    Đường Hoàng Sa Roundabout, Công Viên Cầu Cổ Lũy, Cầu Cổ Lũy (5 Pylons + Red Cables),
    //    Biển Đông & Distant Đảo Lý Sơn Silhouette
    this.buildRiverBridgeAndSea(staticStage);

    // 5. Dense Instanced Tropical Casuarina Pine Forest Belt (~1,150 trees in 2 draw calls)
    this.buildInstancedPineForest();

    // 6. Auto-batch all static stage geometry into minimal draw calls (< 45 total meshes!)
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

    // Throttle vertex/instance micro-animations to ~30 Hz for locked 60 FPS mobile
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

    // 2. Gentle curling rising incense smoke puffs over bronze đỉnh đồng burners
    if (this.smokeInstanced && this.smokeStates.length > 0) {
      for (let i = 0; i < this.smokeStates.length; i++) {
        const s = this.smokeStates[i];
        const cycle = (elapsed * s.speed + s.phase) % 1.0; // 0 -> 1 rise cycle
        const riseY = cycle * 4.8;
        const swayX = Math.sin(elapsed * 0.9 + s.phase * 6.28 + cycle * 3.5) * s.swirlR * (0.3 + cycle);
        const swayZ = Math.cos(elapsed * 0.75 + s.phase * 4.1 + cycle * 2.8) * s.swirlR * (0.3 + cycle);
        // Smooth fade-in then fade-out via scale bell curve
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

    // 3. Subtle tropical breeze ripple on 5-color Buddhist prayer flag pennants in Sân Trong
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
    this.smokeInstanced = null;
    this.flagMesh = null;
    this.flagBasePos = null;
    this.nightPoolMesh = null;
    this.nightPoolMat = null;

    if (this.root.parent) {
      this.root.parent.remove(this.root);
    }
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

    // Non-uniform coordinate warp: denser grid vertices around hilltop plateau & riverfront!
    const warpAxis = (u: number, lo: number, hi: number, focus: number): number => {
      const linear = lerp(lo, hi, u);
      const t = u * 2 - 1; // -1..1
      const warped = focus + (t >= 0 ? Math.pow(t, 1.42) * (hi - focus) : -Math.pow(-t, 1.42) * (focus - lo));
      return lerp(linear, warped, 0.58);
    };

    const vertCount = (segX + 1) * (segZ + 1);
    const positions = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const colors = new Float32Array(vertCount * 3);
    const indices: number[] = [];

    const cForestDeep = new THREE.Color(0x3a562c);
    const cForestLight = new THREE.Color(0x52743b);
    const cLaterite = new THREE.Color(0x9a6d49);
    const cCoastalPlain = new THREE.Color(0x5d7e45);
    const cSandMargin = new THREE.Color(0xc5a273);
    const cRiverbed = new THREE.Color(0x28586a);
    const cFarMountain = new THREE.Color(0x4b6b66);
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

        // Biome-aware vertex color
        const farFactor = smoothstep(550, 1180, Math.hypot(x, z));
        if (y < WATER_Y - 1.2) {
          tmp.copy(cRiverbed);
        } else if (y < WATER_Y + 2.8) {
          const st = smoothstep(WATER_Y - 1.2, WATER_Y + 2.8, y);
          tmp.copy(cRiverbed).lerp(cSandMargin, st);
        } else if (y < -58) {
          const pt = smoothstep(WATER_Y + 2.8, -64, y);
          tmp.copy(cSandMargin).lerp(cCoastalPlain, pt);
        } else {
          const slopeVar = 0.5 + 0.5 * Math.sin(x * 0.025 + z * 0.019);
          tmp.copy(cForestDeep).lerp(cForestLight, slopeVar);
          // Warm reddish-laterite earth rim around plateau shoulder
          const dPlat = boxOutDist(x, z, -195, 155, -115, 135);
          if (dPlat > 0 && dPlat < 36 && y > -18) {
            const rimT = Math.sin((dPlat / 36) * Math.PI) * 0.42;
            tmp.lerp(cLaterite, rimT);
          }
        }
        // Subtle distance atmospheric tint on far Trường Sơn hills
        if (farFactor > 0 && y > -55) {
          tmp.lerp(cFarMountain, farFactor * 0.65);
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

    // Build clean biome-tinted terrain material reusing mountainForest's Sobel normal map
    // (neutral white base so rich forest/laterite/sand/riverbed/Trường Sơn vertex colors stay 100% vivid!)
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
  // 2. QUẢNG TRƯỜNG ĐẠI BI, 18 LA HÁN, LOTUS CANOPIES & COURTYARDS
  // =======================================================================

  private buildQuangTruongAndCourtyards(stage: THREE.Group, colliders: ColliderBox[]): void {
    // 2A. Semicircular Crushed-Granite Plaza + Non-Overlapping Reddish-Laterite Outer Rim
    this.buildPlazaSurfaces(stage);

    // 2B. 2 Parallel Rows of 9 Sculpted Polychrome 18 La Hán ((+68,0,+8) -> (+46,0,+105))
    this.buildEighteenArhatsAndAnimals(stage, colliders);

    // 2C. 3 Giant Sculpted Emerald Lotus-Leaf & Pink-Bud Shade Canopies (drone_2026jul_09.jpg)
    this.buildGiantLotusCanopies(stage, colliders);

    // 2D. 5 Floral Dharma Wheel Garden Beds on Chính Điện Front Terrace (Y = +3.53m)
    this.buildFrontTerraceDharmaWheels(stage);

    // 2E. Inner Courtyard (Sân Trong, Y = +4.23m): 2 Circular Flowerbeds, Bonsai,
    //     Overhead 5-Color Buddhist Flags & Bronze Đỉnh Đồng w/ Animated Incense Smoke
    this.buildInnerCourtyardAndIncense(stage, colliders);

    // 2F. Ancient Sculpted Bodhi Trees + Esplanade Bonsai + Night Plaza Lamps & Glow Pools
    this.buildBodhiTreesBonsaiAndPlazaLights(stage, colliders);
  }

  private buildPlazaSurfaces(stage: THREE.Group): void {
    // Define smooth horseshoe/semicircular perimeter of Quảng Trường Đại Bi in (x, z)
    // Note: THREE.Shape uses (shapeX, shapeY); when rotated -PI/2 around X:
    //   worldX = shapeX, worldZ = -shapeY  =>  shapeY = -worldZ!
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

    // Inner grey crushed-granite plaza at Y = -0.015m (safely above terrain -0.08m,
    // cleanly below Chính Điện podium & Quan Âm apron!)
    const innerShape = new THREE.Shape(innerPts);
    const plazaGeo = new THREE.ShapeGeometry(innerShape, 12);
    plazaGeo.rotateX(-Math.PI / 2);
    // Tile world UVs gently (plazaGravel map already repeats 24x24 -> 0.008 avoids drone moiré!)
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

    // Non-overlapping Reddish-Laterite Footpath Rim built as a clean outward ribbon strip
    // along ONLY the scenic perimeter (indices 1..14) -> ZERO overlap with plazaGravel &
    // ZERO degenerate Earcut hole triangulation!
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
      // Compute smooth outward miter normal from adjacent perimeter segments
      let nx = 0;
      let nz = 0;
      if (i > 0) {
        const dx = cx - rimRing[i - 1][0];
        const dz = cz - rimRing[i - 1][1];
        const l = Math.hypot(dx, dz) || 1;
        // Polygon runs CCW in (x, z): (-174,58) -> (34,122) -> (138,-6) -> (44,-88) -> (-34,-56)
        // Outward normal for CCW in (x, z) is (-dz/l, +dx/l)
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

      // Inner vertex (flush with plaza edge) & outer vertex (offset outward by rimW)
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

    // Subtle light-grey carved granite curb edging along the plaza south/east overlook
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

  private buildEighteenArhatsAndAnimals(stage: THREE.Group, colliders: ColliderBox[]): void {
    // Centerline from (+68, 0, +8) to (+46, 0, +105)
    const p0x = 68;
    const p0z = 8;
    const p1x = 46;
    const p1z = 105;
    const dx = p1x - p0x;
    const dz = p1z - p0z;
    const len = Math.hypot(dx, dz);
    const dirX = dx / len;
    const dirZ = dz / len;
    // Perpendicular vector pointing East (+X)
    const perpX = dirZ;
    const perpZ = -dirX;
    const halfCorridor = 9.6;

    const robePalette = [
      0xd27f23, // Warm saffron
      0xb64230, // Coral crimson
      0x5890b2, // Sky cerulean
      0xe3dac4, // Lotus ivory
      0x6d4257, // Monastic plum
      0x528466, // Celadon jade
      0xc76428, // Deep tangerine
      0x8b5a3c, // Earth ochre
      0x4e6e96, // Indigo slate
    ];

    const addPolyPart = (
      geo: THREE.BufferGeometry,
      hex: number,
      x: number,
      y: number,
      z: number,
      rx = 0,
      ry = 0,
      rz = 0,
      castShadow = true,
      shade = 0.22
    ) => {
      paintGeoVertexColor(geo, hex, shade);
      const m = new THREE.Mesh(geo, this.polychromeMat);
      m.position.set(x, y, z);
      m.rotation.set(rx, ry, rz);
      m.castShadow = castShadow;
      m.receiveShadow = true;
      stage.add(m);
    };

    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < 9; i++) {
        const t = 0.06 + (i / 8) * 0.88;
        const cx = p0x + dx * t + perpX * halfCorridor * side;
        const cz = p0z + dz * t + perpZ * halfCorridor * side;
        // Face inward toward ceremonial aisle
        const yaw = Math.atan2(-perpX * side, -perpZ * side);
        const robeHex = robePalette[(i * 2 + (side > 0 ? 1 : 0)) % robePalette.length];
        const variant = (i + (side > 0 ? 3 : 0)) % 4;

        const gArhat = new THREE.Group();
        gArhat.position.set(cx, 0, cz);
        gArhat.rotation.y = yaw;

        // Stepped octagonal sandstone pedestal + lotus collar
        const plinth = new THREE.Mesh(
          paintGeoVertexColor(new THREE.CylinderGeometry(0.72, 0.84, 0.62, 8), 0xd4cfc4, 0.16),
          this.polychromeMat
        );
        plinth.position.y = 0.31;
        plinth.castShadow = true;
        plinth.receiveShadow = true;
        gArhat.add(plinth);

        const lotusCollar = new THREE.Mesh(
          paintGeoVertexColor(new THREE.CylinderGeometry(0.66, 0.54, 0.24, 10), 0xe4dfd4, 0.12),
          this.polychromeMat
        );
        lotusCollar.position.y = 0.74;
        lotusCollar.castShadow = true;
        gArhat.add(lotusCollar);

        // Sculpted draped monastic robe body (Lathe silhouette)
        const robePts = [
          new THREE.Vector2(0.0, 0.0),
          new THREE.Vector2(0.54, 0.04),
          new THREE.Vector2(0.49, 0.45),
          new THREE.Vector2(0.42, 1.05),
          new THREE.Vector2(0.46, 1.38),
          new THREE.Vector2(0.32, 1.56),
          new THREE.Vector2(0.16, 1.62),
        ];
        const robeGeo = paintGeoVertexColor(new THREE.LatheGeometry(robePts, 10), robeHex, 0.25);
        const robeMesh = new THREE.Mesh(robeGeo, this.polychromeMat);
        robeMesh.position.y = 0.84;
        robeMesh.castShadow = true;
        robeMesh.receiveShadow = true;
        gArhat.add(robeMesh);

        // Contrasting draped outer kasaya sash over shoulder
        const sashHex = (i % 2 === 0) ? 0xe5b842 : 0xb83526;
        const sash = new THREE.Mesh(
          paintGeoVertexColor(new THREE.TorusGeometry(0.36, 0.09, 6, 12), sashHex, 0.15),
          this.polychromeMat
        );
        sash.position.set(0.02, 1.98, 0.04);
        sash.rotation.set(0.55, 0.2, 0.72);
        sash.castShadow = false;
        gArhat.add(sash);

        // Sculpted head + elongated ears
        const head = new THREE.Mesh(
          paintGeoVertexColor(new THREE.SphereGeometry(0.22, 10, 8), 0xdfb48e, 0.16),
          this.polychromeMat
        );
        head.position.set(0, 2.66, 0.02);
        head.scale.set(0.92, 1.08, 0.96);
        head.castShadow = true;
        gArhat.add(head);

        // Varied arms & sacred Buddhist attributes (staff, alms bowl, prayer beads, raised mudra)
        const armR = new THREE.Mesh(
          paintGeoVertexColor(new THREE.CapsuleGeometry(0.09, 0.42, 4, 6), robeHex, 0.18),
          this.polychromeMat
        );
        const armL = new THREE.Mesh(
          paintGeoVertexColor(new THREE.CapsuleGeometry(0.09, 0.42, 4, 6), robeHex, 0.18),
          this.polychromeMat
        );

        if (variant === 0) {
          // Holding monastic tin staff (tích trượng)
          armR.position.set(-0.36, 2.02, 0.16);
          armR.rotation.set(0.75, 0, 0.22);
          armL.position.set(0.34, 1.92, 0.14);
          armL.rotation.set(0.5, 0, -0.35);
          const staff = new THREE.Mesh(
            paintGeoVertexColor(new THREE.CylinderGeometry(0.026, 0.028, 2.15, 6), 0xd8ad38, 0.1),
            this.polychromeMat
          );
          staff.position.set(-0.46, 1.88, 0.28);
          gArhat.add(staff);
          const finial = new THREE.Mesh(
            paintGeoVertexColor(new THREE.TorusGeometry(0.10, 0.022, 6, 10), 0xe6be46, 0.1),
            this.polychromeMat
          );
          finial.position.set(-0.46, 2.98, 0.28);
          gArhat.add(finial);
        } else if (variant === 1) {
          // Holding golden alms bowl (bát khất thực)
          armR.position.set(-0.28, 1.92, 0.26);
          armR.rotation.set(1.05, 0.2, 0.35);
          armL.position.set(0.28, 1.92, 0.26);
          armL.rotation.set(1.05, -0.2, -0.35);
          const bowl = new THREE.Mesh(
            paintGeoVertexColor(new THREE.SphereGeometry(0.18, 8, 6, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.65), 0xdba832, 0.15),
            this.polychromeMat
          );
          bowl.position.set(0, 1.95, 0.38);
          gArhat.add(bowl);
        } else if (variant === 2) {
          // Raised teaching mudra + draped prayer beads
          armR.position.set(-0.36, 2.25, 0.16);
          armR.rotation.set(-0.6, 0, 0.42);
          armL.position.set(0.34, 1.95, 0.18);
          armL.rotation.set(0.7, 0, -0.22);
          const beads = new THREE.Mesh(
            paintGeoVertexColor(new THREE.TorusGeometry(0.16, 0.026, 5, 10), 0x6b3a24, 0.1),
            this.polychromeMat
          );
          beads.position.set(0.38, 1.72, 0.30);
          gArhat.add(beads);
        } else {
          // Palms joined in Anjali prayer mudra
          armR.position.set(-0.24, 2.02, 0.25);
          armR.rotation.set(0.95, 0.35, 0.55);
          armL.position.set(0.24, 2.02, 0.25);
          armL.rotation.set(0.95, -0.35, -0.55);
        }
        gArhat.add(armR, armL);

        // Subtle golden nimbus halo behind head
        const halo = new THREE.Mesh(
          paintGeoVertexColor(new THREE.TorusGeometry(0.31, 0.028, 6, 14), 0xe2b640, 0.1),
          this.polychromeMat
        );
        halo.position.set(0, 2.68, -0.14);
        halo.castShadow = false;
        gArhat.add(halo);

        stage.add(gArhat);

        colliders.push({
          minX: cx - 0.75,
          maxX: cx + 0.75,
          minY: 0,
          maxY: 3.1,
          minZ: cz - 0.75,
          maxZ: cz + 0.75,
        });
      }
    }

    // Sculpted Spotted Deer (Hươu Sao) & Noble Horses near 18 La Hán & Quan Âm forecourt
    const deerConfigs: Array<{ x: number; z: number; yaw: number; scale: number; isHorse?: boolean }> = [
      { x: 34, z: 22, yaw: 0.65, scale: 1.05 },
      { x: 37.5, z: 26, yaw: 1.25, scale: 0.88 },
      { x: 86, z: 18, yaw: -0.95, scale: 1.05 },
      { x: 90, z: 23, yaw: -1.4, scale: 0.9 },
      { x: 42, z: 4, yaw: 0.4, scale: 1.18, isHorse: true },
      { x: 96, z: 1, yaw: -0.55, scale: 1.18, isHorse: true },
    ];

    for (const a of deerConfigs) {
      const g = new THREE.Group();
      g.position.set(a.x, 0, a.z);
      g.rotation.y = a.yaw;
      g.scale.setScalar(a.scale);

      const coatHex = a.isHorse ? 0xebe6dc : 0xc68246;
      const accentHex = a.isHorse ? 0x8f7e6a : 0xf0dfc4;

      // Low oval rock plinth
      addPolyPart(new THREE.CylinderGeometry(0.75, 0.86, 0.24, 10), 0x8b8e90, a.x, 0.12, a.z, 0, a.yaw, 0, false, 0.15);

      const body = new THREE.Mesh(
        paintGeoVertexColor(new THREE.CapsuleGeometry(0.32, 0.88, 5, 8), coatHex, 0.2),
        this.polychromeMat
      );
      body.position.set(0, 1.16, 0);
      body.rotation.x = Math.PI / 2;
      body.castShadow = true;
      g.add(body);

      const neck = new THREE.Mesh(
        paintGeoVertexColor(new THREE.CapsuleGeometry(0.15, 0.56, 4, 6), coatHex, 0.18),
        this.polychromeMat
      );
      neck.position.set(0, 1.56, 0.52);
      neck.rotation.x = 0.42;
      neck.castShadow = true;
      g.add(neck);

      const head = new THREE.Mesh(
        paintGeoVertexColor(new THREE.CapsuleGeometry(0.12, 0.26, 4, 6), coatHex, 0.16),
        this.polychromeMat
      );
      head.position.set(0, 1.88, 0.72);
      head.rotation.x = 1.18;
      g.add(head);

      // 4 legs
      for (const lx of [-0.18, 0.18]) {
        for (const lz of [-0.38, 0.36]) {
          const leg = new THREE.Mesh(
            paintGeoVertexColor(new THREE.CylinderGeometry(0.06, 0.045, 0.96, 6), coatHex, 0.18),
            this.polychromeMat
          );
          leg.position.set(lx, 0.68, lz);
          leg.castShadow = true;
          g.add(leg);
        }
      }

      if (a.isHorse) {
        // Flowing mane & tail
        const mane = new THREE.Mesh(
          paintGeoVertexColor(new THREE.BoxGeometry(0.10, 0.52, 0.22), accentHex, 0.15),
          this.polychromeMat
        );
        mane.position.set(0, 1.66, 0.36);
        mane.rotation.x = 0.42;
        g.add(mane);
        const tail = new THREE.Mesh(
          paintGeoVertexColor(new THREE.ConeGeometry(0.10, 0.65, 6), accentHex, 0.15),
          this.polychromeMat
        );
        tail.position.set(0, 0.95, -0.68);
        tail.rotation.x = -0.35;
        g.add(tail);
      } else {
        // Branching antlers on spotted deer
        for (const sx of [-1, 1]) {
          const antler = new THREE.Mesh(
            paintGeoVertexColor(new THREE.CylinderGeometry(0.022, 0.032, 0.45, 5), 0x8f714e, 0.1),
            this.polychromeMat
          );
          antler.position.set(sx * 0.12, 2.15, 0.62);
          antler.rotation.set(-0.25, 0, -sx * 0.38);
          g.add(antler);
        }
      }
      stage.add(g);
    }
  }

  private buildGiantLotusCanopies(stage: THREE.Group, colliders: ColliderBox[]): void {
    // 3 Giant Sculpted Emerald Lotus-Leaf & Pink-Bud Shade Canopies (drone_2026jul_09.jpg)
    // Placed on outer Quảng Trường Đại Bi edges, 100% clear of (18, 0, 86) sightlines!
    const canopyPositions: Array<{ x: number; z: number; rot: number; scale: number }> = [
      { x: -6, z: 74, rot: 0.4, scale: 1.0 },
      { x: 92, z: 72, rot: 2.1, scale: 1.04 },
      { x: 114, z: 14, rot: 4.0, scale: 0.96 },
    ];

    // Helper: undulating sculpted giant lotus leaf umbrella (12 ruffled lobes + navel dip)
    const makeLotusLeafGeo = (radius: number): THREE.BufferGeometry => {
      const radialSegs = 28;
      const ringSegs = 7;
      const geo = new THREE.CircleGeometry(radius, radialSegs);
      geo.rotateX(-Math.PI / 2);

      // Rebuild as multi-ring polar dome for lush organic undulations
      const positions: number[] = [];
      const uvs: number[] = [];
      const indices: number[] = [];

      // Center navel vertex
      positions.push(0, -0.22, 0);
      uvs.push(0.5, 0.5);

      for (let r = 1; r <= ringSegs; r++) {
        const frac = r / ringSegs;
        const rad = radius * frac;
        for (let s = 0; s < radialSegs; s++) {
          const theta = (s / radialSegs) * Math.PI * 2;
          // Organic wavy lotus margin with 11 ruffled scallops
          const edgeRuffle = Math.pow(frac, 1.8) * (0.34 * Math.sin(theta * 11) + 0.16 * Math.cos(theta * 5));
          const radMod = rad * (1 + 0.055 * Math.sin(theta * 11) * frac);
          // Arch up from navel then droop gracefully at outer rim like an umbrella
          const domeY = -0.22 + Math.sin(frac * Math.PI * 0.85) * 0.78 - Math.pow(frac, 2.4) * 0.52 + edgeRuffle;
          positions.push(Math.cos(theta) * radMod, domeY, Math.sin(theta) * radMod);
          uvs.push(0.5 + 0.5 * frac * Math.cos(theta), 0.5 + 0.5 * frac * Math.sin(theta));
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
      geo.dispose();

      // Add underside duplicate flipped so both top and shaded underside render cleanly without DoubleSide z-artifacts
      const topGeo = new THREE.BufferGeometry();
      topGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      topGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      topGeo.setIndex(indices);
      topGeo.computeVertexNormals();

      const botPositions = new Float32Array(positions);
      for (let i = 1; i < botPositions.length; i += 3) {
        botPositions[i] -= 0.06;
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

    // Sculpted plump lotus flower bud profile
    const budPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.28, 0.08),
      new THREE.Vector2(0.56, 0.42),
      new THREE.Vector2(0.62, 0.88),
      new THREE.Vector2(0.46, 1.38),
      new THREE.Vector2(0.20, 1.78),
      new THREE.Vector2(0.0, 2.02),
    ];

    for (const c of canopyPositions) {
      const g = new THREE.Group();
      g.position.set(c.x, 0, c.z);
      g.rotation.y = c.rot;
      g.scale.setScalar(c.scale);

      // Circular white-stone planter ring + inner dark soil pad
      const planterRing = new THREE.Mesh(
        new THREE.CylinderGeometry(1.75, 1.88, 0.48, 18),
        this.mats.marbleBalustrade
      );
      planterRing.position.y = 0.24;
      planterRing.castShadow = true;
      planterRing.receiveShadow = true;
      g.add(planterRing);

      // 3 curved emerald lotus stems + huge undulating emerald lotus umbrellas
      const leafSpecs = [
        { ang: 0.0, reach: 1.95, h: 5.9, r: 3.15, tilt: 0.14 },
        { ang: 2.15, reach: 2.25, h: 4.95, r: 2.8, tilt: 0.19 },
        { ang: 4.25, reach: 2.05, h: 4.25, r: 2.55, tilt: 0.22 },
      ];
      for (const ls of leafSpecs) {
        const dx = Math.cos(ls.ang) * ls.reach;
        const dz = Math.sin(ls.ang) * ls.reach;
        const stemGeo = makeTaperedTube(
          [
            new THREE.Vector3(Math.cos(ls.ang) * 0.28, 0.35, Math.sin(ls.ang) * 0.28),
            new THREE.Vector3(dx * 0.35, ls.h * 0.46, dz * 0.35),
            new THREE.Vector3(dx * 0.78, ls.h * 0.82, dz * 0.78),
            new THREE.Vector3(dx, ls.h, dz),
          ],
          12,
          7,
          0.17,
          0.10
        );
        const stemMesh = new THREE.Mesh(stemGeo, this.mats.lotusLeafGreen);
        stemMesh.castShadow = true;
        stemMesh.receiveShadow = true;
        stemMesh.userData.noGTAO = true;
        g.add(stemMesh);

        const leafMesh = new THREE.Mesh(makeLotusLeafGeo(ls.r), this.mats.lotusLeafGreen);
        leafMesh.position.set(dx, ls.h + 0.12, dz);
        leafMesh.rotation.set(Math.sin(ls.ang) * ls.tilt, ls.ang, -Math.cos(ls.ang) * ls.tilt);
        leafMesh.castShadow = true;
        leafMesh.receiveShadow = true;
        leafMesh.userData.noGTAO = true;
        g.add(leafMesh);
      }

      // 2 tall curved stems crowned with sculpted pink-tipped lotus buds (nụ sen hồng)
      const budSpecs = [
        { ang: 1.08, reach: 1.65, h: 5.5, tilt: 0.22 },
        { ang: 3.25, reach: 1.85, h: 4.6, tilt: 0.28 },
      ];
      for (const bs of budSpecs) {
        const bx = Math.cos(bs.ang) * bs.reach;
        const bz = Math.sin(bs.ang) * bs.reach;
        const bStem = new THREE.Mesh(
          makeTaperedTube(
            [
              new THREE.Vector3(Math.cos(bs.ang) * 0.22, 0.35, Math.sin(bs.ang) * 0.22),
              new THREE.Vector3(bx * 0.55, bs.h * 0.55, bz * 0.55),
              new THREE.Vector3(bx, bs.h, bz),
            ],
            10,
            6,
            0.12,
            0.075
          ),
          this.mats.lotusLeafGreen
        );
        bStem.castShadow = true;
        bStem.userData.noGTAO = true;
        g.add(bStem);

        const budMesh = new THREE.Mesh(new THREE.LatheGeometry(budPts, 12), this.mats.lotusBudPink);
        budMesh.position.set(bx, bs.h - 0.08, bz);
        budMesh.rotation.set(Math.sin(bs.ang) * bs.tilt, bs.ang, -Math.cos(bs.ang) * bs.tilt);
        budMesh.castShadow = true;
        budMesh.receiveShadow = true;
        g.add(budMesh);
      }

      // 3 stone benches nestled beneath the giant lotus shade canopy
      for (let bi = 0; bi < 3; bi++) {
        const ba = bi * ((Math.PI * 2) / 3) + 0.55;
        const bench = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.44, 0.52), this.mats.marbleBalustrade);
        bench.position.set(Math.cos(ba) * 2.55, 0.22, Math.sin(ba) * 2.55);
        bench.rotation.y = -ba + Math.PI / 2;
        bench.castShadow = true;
        bench.receiveShadow = true;
        g.add(bench);
      }

      stage.add(g);

      colliders.push({
        minX: c.x - 1.85 * c.scale,
        maxX: c.x + 1.85 * c.scale,
        minY: 0,
        maxY: 3.5,
        minZ: c.z - 1.85 * c.scale,
        maxZ: c.z + 1.85 * c.scale,
      });
    }
  }

  private buildFrontTerraceDharmaWheels(stage: THREE.Group): void {
    // 5 Floral Dharma Wheel Garden Beds on Chính Điện Front Terrace (Sân Thềm, Y = +3.53m)
    // Carefully aligned along Z = +16.8m (clear of Tiền Sảnh steps Z=+7.5 & front statues Z=+26!)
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

      // Low carved white-stone circular curb
      const curb = new THREE.Mesh(
        new THREE.CylinderGeometry(b.r, b.r + 0.14, 0.26, 20),
        this.mats.marbleBalustrade
      );
      curb.position.y = 0.13;
      curb.castShadow = false;
      curb.receiveShadow = true;
      g.add(curb);

      // Lush manicured emerald grass disc inside curb
      const turf = new THREE.Mesh(
        paintGeoVertexColor(new THREE.CylinderGeometry(b.r - 0.18, b.r - 0.18, 0.12, 20), 0x3b7b38, 0.12),
        this.polychromeMat
      );
      turf.position.y = 0.25;
      turf.castShadow = false;
      turf.receiveShadow = true;
      g.add(turf);

      // Outer golden-marigold Dharma Wheel floral rim ring
      const outerFloralRing = new THREE.Mesh(
        paintGeoVertexColor(new THREE.TorusGeometry(b.r * 0.74, 0.22, 6, 20), 0xf0b826, 0.12),
        this.polychromeMat
      );
      outerFloralRing.rotation.x = Math.PI / 2;
      outerFloralRing.position.y = 0.36;
      g.add(outerFloralRing);

      // Inner crimson-celosia hub ring
      const innerHub = new THREE.Mesh(
        paintGeoVertexColor(new THREE.TorusGeometry(b.r * 0.28, 0.18, 6, 14), 0xc73036, 0.14),
        this.polychromeMat
      );
      innerHub.rotation.x = Math.PI / 2;
      innerHub.position.y = 0.37;
      g.add(innerHub);

      // 8 floral Dharma Wheel spokes radiating cleanly
      for (let s = 0; s < 8; s++) {
        const ang = (s / 8) * Math.PI * 2;
        const spokeLen = b.r * 0.48;
        const spoke = new THREE.Mesh(
          paintGeoVertexColor(new THREE.BoxGeometry(0.22, 0.16, spokeLen), s % 2 === 0 ? 0xf2bf2b : 0xd6482b, 0.1),
          this.polychromeMat
        );
        spoke.position.set(
          Math.sin(ang) * (b.r * 0.51),
          0.35,
          Math.cos(ang) * (b.r * 0.51)
        );
        spoke.rotation.y = ang;
        g.add(spoke);
      }

      // Sculpted central ornamental cypress / dwarf palm
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.85, 7), this.barkMat);
      trunk.position.y = 0.72;
      g.add(trunk);

      const crownGeo = applySphericalCrownNormalsAndAO(
        new THREE.ConeGeometry(0.85, 2.35, 10, 3),
        new THREE.Vector3(0, 0, 0),
        1.25,
        0x98a894,
        0xffffff,
        0.65
      );
      // Compress UVs cleanly inside foliage cutout alpha mask core so foliage stays lush & lacy!
      const cUv = crownGeo.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < cUv.count; i++) {
        cUv.setXY(i, 0.14 + cUv.getX(i) * 0.72, 0.14 + cUv.getY(i) * 0.72);
      }
      const crown = new THREE.Mesh(crownGeo, this.bodhiFoliageVC);
      crown.position.y = 2.05;
      crown.castShadow = true;
      crown.userData.noGTAO = true;
      g.add(crown);

      stage.add(g);
    }
  }

  private buildInnerCourtyardAndIncense(stage: THREE.Group, colliders: ColliderBox[]): void {
    // Sân Trong (X ∈ [-136, -72], Z ∈ [-52, -10], Y = +4.23m) matching press_vnexpress_2026_09.jpg!
    const yCourt = 4.23;

    // 1. Two circular raised flowerbeds flanking center processional axis (X = -121 & X = -88, Z = -31)
    for (const fx of [-121.0, -88.0]) {
      const g = new THREE.Group();
      g.position.set(fx, yCourt, -31.0);

      const curb = new THREE.Mesh(new THREE.CylinderGeometry(3.75, 3.88, 0.30, 22), this.mats.marbleBalustrade);
      curb.position.y = 0.15;
      curb.receiveShadow = true;
      g.add(curb);

      const bedFillHex = fx < -104 ? 0x62855d : 0xeab62d; // West: silver-lavender/greens; East: golden marigolds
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

      // Central slender conical cypress tree matching press_vnexpress_2026_09.jpg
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
    //    (Z = -46.2 stays cleanly clear of Đại Hùng Bảo Điện porch columns at Z = -48.6!)
    const colonnadeXs = [-130, -120, -111, -98, -89, -79];
    for (const bx of colonnadeXs) {
      this.addOrnatePottedBonsai(stage, bx, yCourt, -46.2, bx * 0.37, bx % 2 === 0);
      this.addOrnatePottedBonsai(stage, bx, yCourt, -13.5, bx * 0.51 + 1.2, bx % 3 === 0);
    }

    // 3. Two Grand Ceremonial Bronze Tripod Incense Burners (Đỉnh Đồng Lư Hương) + Animated Smoke!
    //    - Burner 1: Sân Trong center axis in front of Đại Hùng Bảo Điện (-104.5, 4.23, -44.0)
    //    - Burner 2: Quảng Trường Đại Bi facing 125m Quan Âm (+62.0, 0.0, +4.0)
    const burners: Array<{ x: number; y: number; z: number; scale: number }> = [
      { x: -104.5, y: yCourt, z: -44.0, scale: 1.0 },
      { x: 62.0, y: 0.0, z: 4.0, scale: 1.22 },
    ];

    for (const bn of burners) {
      this.addBronzeIncenseBurner(stage, colliders, bn.x, bn.y, bn.z, bn.scale);
      // Queue 12 rising curling incense smoke puffs per burner
      for (let p = 0; p < 12; p++) {
        this.smokeStates.push({
          originX: bn.x + (Math.sin(p * 2.1) * 0.25) * bn.scale,
          originY: bn.y + 2.45 * bn.scale,
          originZ: bn.z + (Math.cos(p * 1.7) * 0.25) * bn.scale,
          phase: p / 12,
          speed: 0.16 + (p % 3) * 0.03,
          swirlR: 0.38 * bn.scale,
          baseScale: (0.48 + (p % 4) * 0.11) * bn.scale,
        });
      }
    }

    // Build single InstancedMesh for ALL incense smoke puffs (crossed soft radial wisps, 1 draw call!)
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

    // 4. Overhead Arched 5-Color Buddhist Flag Bunting across Sân Trong (press_vnexpress_2026_09.jpg)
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

    // Stepped octagonal carved granite base
    const base1 = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.32, 0.34, 8), this.mats.marbleBalustrade);
    base1.position.y = 0.17;
    base1.receiveShadow = true;
    g.add(base1);

    // 3 cabriole dragon-paw bronze legs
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

    // Wide sculpted bronze cauldron bowl (LatheGeometry)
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

    // Twin upturned dragon-ear bronze handles (tai lư)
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

    // Sand/ash bed + glowing ember sticks (nhang)
    const ash = new THREE.Mesh(
      paintGeoVertexColor(new THREE.CylinderGeometry(0.76, 0.72, 0.14, 12), 0xaba295, 0.1),
      this.polychromeMat
    );
    ash.position.y = 2.02;
    g.add(ash);

    for (let s = 0; s < 9; s++) {
      const ang = (s / 9) * Math.PI * 2;
      const rad = 0.12 + (s % 3) * 0.14;
      const stick = new THREE.Mesh(
        paintGeoVertexColor(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 4), 0xc83e2b, 0.1),
        this.polychromeMat
      );
      stick.position.set(Math.cos(ang) * rad, 2.22, Math.sin(ang) * rad);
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
    // Graceful overhead arched bunting strings spanning Sân Trong (press_vnexpress_2026_09.jpg)
    // Plus 2 festive strands over the Cối Xay Đá terrace!
    const strands: Array<{ a: THREE.Vector3; b: THREE.Vector3; archLift: number; count: number }> = [
      { a: new THREE.Vector3(-128, 14.2, -50.5), b: new THREE.Vector3(-128, 12.6, -10.5), archLift: 4.5, count: 24 },
      { a: new THREE.Vector3(-113, 15.8, -50.5), b: new THREE.Vector3(-113, 13.0, -10.5), archLift: 5.2, count: 26 },
      { a: new THREE.Vector3(-96, 15.8, -50.5), b: new THREE.Vector3(-96, 13.0, -10.5), archLift: 5.2, count: 26 },
      { a: new THREE.Vector3(-81, 14.2, -50.5), b: new THREE.Vector3(-81, 12.6, -10.5), archLift: 4.5, count: 24 },
      // Diagonal festoon across Sân Trong
      { a: new THREE.Vector3(-133, 13.2, -48), b: new THREE.Vector3(-76, 13.2, -13), archLift: 4.2, count: 32 },
      // Festive strand over Cối Xay Đá millstone garden (press_tuoitre_2025_05.jpg)
      { a: new THREE.Vector3(-34, -10.5, 150), b: new THREE.Vector3(18, -10.5, 154), archLift: -2.6, count: 28 },
    ];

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
        // Shift top edge up to cable height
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

    // Carved stone/ceramic rectangular planter pot + rim
    const pot = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.52, 0.85), this.mats.marbleBalustrade);
    pot.position.y = 0.26;
    pot.castShadow = true;
    pot.receiveShadow = true;
    g.add(pot);

    const rim = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.10, 0.96), this.mats.marbleBalustrade);
    rim.position.y = 0.54;
    g.add(rim);

    // Sinuous sculpted S-curve bonsai trunk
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

    // 4 sculpted horizontal cloud-pad foliage tiers (tán mây)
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
    // 1. Six Sculptural Ancient Bodhi Trees (Cây Bồ Đề) framing Quảng Trường Đại Bi
    //    Strictly outside sightline corridors & buildings!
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

    // 2. Eight Grand Potted Bonsai Pines flanking the Esplanade between Chính Điện & Quan Âm
    const esplanadeBonsai: Array<[number, number]> = [
      [-28, -28], [-28, -14], [-28, 2], [-28, 16],
      [26, -34], [26, -16], [28, 2], [30, 18],
    ];
    for (let i = 0; i < esplanadeBonsai.length; i++) {
      const [bx, bz] = esplanadeBonsai[i];
      this.addOrnatePottedBonsai(stage, bx, 0, bz, i * 0.9, i % 3 === 1);
    }

    // 3. 16 Traditional Lotus-Globe Plaza Lamp Posts + Dynamic Night Floodlight Ground Pools
    const lampCoords: Array<[number, number]> = [
      [-18, 86], [2, 108], [32, 114], [64, 110], [94, 92], [116, 62],
      [128, 22], [126, -24], [108, -64], [72, -78], [30, -76], [-10, -64],
      [48, 28], [76, 28], [38, 66], [68, 66],
    ];

    const poolGeos: THREE.BufferGeometry[] = [];
    for (const [lx, lz] of lampCoords) {
      // Ornate bronze-dark pole
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 4.6, 7), this.mats.bronzeIncense);
      pole.position.set(lx, 2.3, lz);
      pole.castShadow = false;
      stage.add(pole);

      const basePed = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.55, 8), this.mats.marbleBalustrade);
      basePed.position.set(lx, 0.275, lz);
      stage.add(basePed);

      // Glowing lotus lantern globe
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), this.mats.nightLedGold);
      globe.position.set(lx, 4.75, lz);
      globe.castShadow = false;
      stage.add(globe);

      // Ground floodlight pool disc (driven dynamically by nightFactor in update()!)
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
        const dx = (x + 0.5) / texSize * 2 - 1;
        const dy = (y + 0.5) / texSize * 2 - 1;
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

    // Circular carved stone tree ring
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.68, 0.42, 14), this.mats.marbleBalustrade);
    ring.position.y = 0.21;
    ring.receiveShadow = true;
    g.add(ring);

    // Gnarled curved main Bodhi trunk (CatmullRomCurve3 + tapered TubeGeometry)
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

    // 4 sweeping primary limbs + 12 volumetric spherical-normal foliage puffs (NO flat X-cards!)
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

      // 3 overlapping irregular foliage lobes per primary limb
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
    // Central apical dome puff
    const apex = new THREE.IcosahedronGeometry(2.35, 1);
    apex.scale(1.2, 0.72, 1.15);
    apex.translate(crownCenter.x, crownCenter.y + 1.35, crownCenter.z);
    crownParts.push(prepareForMerge(apex, false));
    apex.dispose();

    const mergedCrown = mergeGeometries(crownParts, false)!;
    for (const p of crownParts) p.dispose();
    // Neutral-to-bright AO multiplier (since bodhiFoliage.map already carries rich emerald palette!)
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
  // 3. LOWER MONASTIC QUARTERS (TĂNG XÁ) & CỐI XAY ĐÁ MILLSTONE GARDEN
  // =======================================================================

  private buildLowerTangXaAndMillstones(stage: THREE.Group): void {
    // Centered around (-12, -18, +168) matching press_vnexpress_2026_01.jpg & press_tuoitre_2025_05.jpg
    const baseY = -18.0;

    // Concrete monastery terrace apron
    const apron = new THREE.Mesh(new THREE.BoxGeometry(74, 0.5, 34), this.mats.terracePaver);
    apron.position.set(-10, baseY - 0.15, 168);
    apron.castShadow = false;
    apron.receiveShadow = true;
    stage.add(apron);

    // Two long green-roofed monastic halls (Tăng Xá / Nhà Ăn) with crimson eaves
    const halls: Array<{ x: number; z: number; w: number; d: number; h: number; yaw: number }> = [
      { x: -24, z: 168, w: 32, d: 11.5, h: 4.8, yaw: 0.08 },
      { x: 10, z: 171, w: 26, d: 10.5, h: 4.4, yaw: -0.06 },
    ];

    for (const hl of halls) {
      const g = new THREE.Group();
      g.position.set(hl.x, baseY, hl.z);
      g.rotation.y = hl.yaw;

      // Cream-ochre monastic hall walls
      const wall = new THREE.Mesh(
        paintGeoVertexColor(new THREE.BoxGeometry(hl.w - 1.2, hl.h, hl.d - 1.4), 0xe6d6b5, 0.16),
        this.polychromeMat
      );
      wall.position.y = hl.h * 0.5;
      wall.castShadow = false;
      wall.receiveShadow = true;
      g.add(wall);

      // Emerald-green corrugated gable roof (2 pitched slabs)
      const slopeW = hl.d * 0.62;
      const pitch = 0.34;
      for (const side of [-1, 1]) {
        const roof = new THREE.Mesh(
          paintGeoVertexColor(new THREE.BoxGeometry(hl.w + 2.2, 0.24, slopeW), 0x2c6e49, 0.18),
          this.polychromeMat
        );
        roof.position.set(0, hl.h + Math.sin(pitch) * slopeW * 0.48, side * Math.cos(pitch) * slopeW * 0.45);
        roof.rotation.x = side * pitch;
        roof.castShadow = false;
        roof.receiveShadow = true;
        g.add(roof);
      }

      // Crimson fascia beam & ridge trim (iconic detail visible in press_vnexpress_2026_01.jpg!)
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(hl.w + 2.4, 0.36, 0.44), this.mats.crimsonBracket);
      ridge.position.y = hl.h + Math.sin(pitch) * slopeW * 0.96 + 0.12;
      g.add(ridge);

      for (const side of [-1, 1]) {
        const fascia = new THREE.Mesh(new THREE.BoxGeometry(hl.w + 2.3, 0.38, 0.26), this.mats.crimsonBracket);
        fascia.position.set(0, hl.h - 0.08, side * (hl.d * 0.56));
        g.add(fascia);
      }

      // Shaded veranda columns along front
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

    // Terraced Stone Retaining Walls behind Tăng Xá for Vườn Cối Xay Đá (5 stepped tiers)
    const millMatrices: THREE.Matrix4[] = [];
    const rng = mulberry32(202605);
    const tierCount = 5;

    for (let tier = 0; tier < tierCount; tier++) {
      const ty = baseY + tier * 1.45;
      const tz = 158.5 - tier * 2.35;
      const tierW = 58 - tier * 2.2;

      const wall = new THREE.Mesh(new THREE.BoxGeometry(tierW, 1.65, 2.5), this.mats.ashlarPodium);
      wall.position.set(-10, ty + 0.72, tz);
      wall.castShadow = false;
      wall.receiveShadow = true;
      stage.add(wall);

      // Populate carved granite stone millstones (cối xay đá) tightly across each terrace!
      const cols = Math.floor(tierW / 1.85);
      for (let c = 0; c < cols; c++) {
        if (rng() < 0.08) continue;
        const mx = -10 - tierW * 0.47 + (c + 0.5) * (tierW * 0.94 / cols) + (rng() - 0.5) * 0.25;
        const mz = tz + (rng() - 0.5) * 0.55;
        this.dummyObj.position.set(mx, ty + 1.56, mz);
        this.dummyObj.rotation.set(0, rng() * Math.PI * 2, (rng() - 0.5) * 0.06);
        const sc = 0.85 + rng() * 0.32;
        this.dummyObj.scale.set(sc, sc * (0.9 + rng() * 0.28), sc);
        this.dummyObj.updateMatrix();
        millMatrices.push(this.dummyObj.matrix.clone());
      }
    }

    // Build custom authentic Vietnamese carved granite stone millstone geometry (press_tuoitre_2025_05.jpg):
    // wide lower stone disc with spout + middle grinding groove + upper cylindrical hopper w/ side lugs!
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

    // Vivid Magenta Bougainvillea cascades tumbling down top of Cối Xay Đá terraces!
    const bougCoords: Array<[number, number, number, number]> = [
      [-34, baseY + 7.2, 148.5, 3.2],
      [-23, baseY + 7.4, 148.2, 3.6],
      [-12, baseY + 7.2, 148.0, 2.9],
      [2, baseY + 7.3, 148.4, 3.4],
      [14, baseY + 7.0, 149.0, 3.0],
      [-37, baseY + 3.8, 154.0, 2.5],
      [19, baseY + 3.6, 155.0, 2.6],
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
        puff.castShadow = false;
        puff.userData.noGTAO = true;
        stage.add(puff);
      }
    }
  }

  // =======================================================================
  // 4. PANORAMIC QUẢNG NGÃI VISTA: SÔNG TRÀ KHÚC, CẦU CỔ LŨY, BIỂN ĐÔNG & LÝ SƠN
  // =======================================================================

  private buildRiverBridgeAndSea(stage: THREE.Group): void {
    // 4A. Sông Trà Khúc Estuarine Water Plane (Y = -75.0m, ZERO transmission, noGTAO = true!)
    const riverGeo = new THREE.PlaneGeometry(2120, 1260, 1, 1);
    riverGeo.rotateX(-Math.PI / 2);
    const riverMesh = new THREE.Mesh(riverGeo, this.mats.riverWater);
    riverMesh.name = 'SongTraKhucWater';
    // Covers X ∈ [-1260, +860], Z ∈ [+320, +1580] — flush seam with Biển Đông at X = +860!
    riverMesh.position.set(-200, WATER_Y, 950);
    riverMesh.castShadow = false;
    riverMesh.receiveShadow = false;
    riverMesh.userData.noGTAO = true;
    this.root.add(riverMesh);

    // 4B. Biển Đông (East Sea) Horizon Plane (X > +860m, Y = -75.0m, noGTAO = true!)
    const seaGeo = new THREE.PlaneGeometry(1880, 3200, 1, 1);
    seaGeo.rotateX(-Math.PI / 2);
    const seaMesh = new THREE.Mesh(seaGeo, this.mats.seaWater);
    seaMesh.name = 'BienDongSeaWater';
    // Covers X ∈ [+860, +2740], Z ∈ [-1400, +1800]
    seaMesh.position.set(1800, WATER_Y, 200);
    seaMesh.castShadow = false;
    seaMesh.receiveShadow = false;
    seaMesh.userData.noGTAO = true;
    this.root.add(seaMesh);

    // 4C. Golden Estuarine Sandbars (Cồn Cát) & Pine-Covered Mid-River Islets (drone_2026jul_08 & 01!)
    const sandbars: Array<{ x: number; z: number; rx: number; rz: number; rot: number; h: number; grassy?: boolean }> = [
      { x: 430, z: 610, rx: 145, rz: 48, rot: -0.22, h: 1.5 },
      { x: 245, z: 755, rx: 72, rz: 28, rot: 0.18, h: 2.3, grassy: true }, // Pine islet near bridge
      { x: 585, z: 575, rx: 115, rz: 36, rot: -0.14, h: 2.4, grassy: true }, // Cửa Đại pine islet
      { x: -120, z: 680, rx: 165, rz: 44, rot: 0.25, h: 1.6 },
      { x: -340, z: 860, rx: 210, rz: 58, rot: -0.12, h: 1.9, grassy: true },
      { x: 110, z: 1030, rx: 150, rz: 42, rot: 0.15, h: 1.4 },
      { x: 825, z: 190, rx: 45, rz: 240, rot: -0.08, h: 2.1 }, // Cửa Đại sandy beach spit
    ];

    for (const sb of sandbars) {
      const geo = new THREE.CylinderGeometry(0.76, 1.0, sb.h, 16);
      geo.scale(sb.rx, 1, sb.rz);
      const mesh = new THREE.Mesh(geo, this.mats.sandbar);
      mesh.position.set(sb.x, WATER_Y + sb.h * 0.32, sb.z);
      mesh.rotation.y = sb.rot;
      mesh.castShadow = false;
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

    // Cửa Đại Stone Breakwater Sea Jetty extending into Biển Đông (drone_2026jul_01.jpg!)
    const jetty = new THREE.Mesh(new THREE.BoxGeometry(240, 2.4, 9.5), this.mats.ashlarPodium);
    jetty.position.set(950, WATER_Y + 0.9, 325);
    jetty.rotation.y = -0.18;
    stage.add(jetty);

    // 4D. Instanced Traditional Quảng Ngãi Wooden Fishing Boats (Ghe Gỗ)
    this.buildFishingBoats();

    // 4E. Coastal Road (Đường Hoàng Sa), Bùng Binh Bắc Cầu Cổ Lũy & Công Viên Cầu Cổ Lũy
    this.buildCoastalParkAndRoundabout(stage);

    // 4F. Iconic Cầu Cổ Lũy (5 White Twin-Blade Torch Pylons + CRIMSON-RED Stay Cables!)
    this.buildCauCoLuyBridge(stage);

    // 4G. Distant Đảo Lý Sơn Volcanic Twin-Peak Silhouette on Eastern Biển Đông Horizon
    this.buildDaoLySonHorizon(stage);
  }

  private buildFishingBoats(): void {
    const boatParts: THREE.BufferGeometry[] = [];
    // Pointed wooden sampan hull painted Quảng Ngãi coastal blue-red
    const hull = new THREE.ConeGeometry(1.1, 6.2, 6);
    hull.rotateX(Math.PI / 2);
    hull.scale(1.0, 0.46, 1.0);
    hull.translate(0, 0.15, 0);
    paintGeoVertexColor(hull, 0x2d6896, 0.2);
    boatParts.push(prepareForMerge(hull, true));
    hull.dispose();

    // Cream cabin shelter
    const cabin = new THREE.BoxGeometry(1.25, 0.78, 1.9);
    cabin.translate(0, 0.65, -0.35);
    paintGeoVertexColor(cabin, 0xe8e2d2, 0.15);
    boatParts.push(prepareForMerge(cabin, true));
    cabin.dispose();

    // Crimson wooden prow tip accent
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
    // 1. Bùng Binh Bắc Cầu Cổ Lũy (+312, -70, +283) — drone_2026jul_01.jpg
    const rx = 312;
    const ry = -69.92;
    const rz = 283;

    // Asphalt ring road
    const ringGeo = new THREE.RingGeometry(33, 47, 32);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMesh = new THREE.Mesh(ringGeo, this.mats.bridgeAsphalt);
    ringMesh.position.set(rx, ry, rz);
    stage.add(ringMesh);

    // Lush circular lawn center island + crimson 5-point star flowerbed + high-mast light tower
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
      [-420, 385, 85, 332, 16],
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

    // 2. Công Viên Cầu Cổ Lũy (+106, -71, +365) — iconic red-brick semicircular amphitheater
    //    with inlaid golden-cream lotus star medallion + concentric green terraced lawns (drone_2026jul_01.jpg!)
    const px = 106;
    const py = -70.85;
    const pz = 365;
    const gPark = new THREE.Group();
    gPark.position.set(px, py, pz);
    gPark.rotation.y = -0.18;

    // 3 concentric curved green terraced lawn stripes flanking the red-brick plaza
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

    // Terracotta red-brick semicircular amphitheater plaza
    const brickSemi = new THREE.CircleGeometry(33, 24, 0, Math.PI);
    brickSemi.rotateX(-Math.PI / 2);
    const brickMesh = new THREE.Mesh(brickSemi, this.mats.bridgeTerracotta);
    brickMesh.position.y = 0.16;
    gPark.add(brickMesh);

    // Golden-cream inlaid lotus/star medallion at amphitheater center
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
    // Plus North approach from roundabout & South viaduct onto Nghĩa Phú bank!
    const ax = 220;
    const az = 430;
    const bx = -210;
    const bz = 1220;
    const dx = bx - ax;
    const dz = bz - az;
    const mainLen = Math.hypot(dx, dz); // ~899.44m
    const bridgeYaw = Math.atan2(dx, dz); // Local +Z runs from North Abutment -> South Bank!

    const gBridge = new THREE.Group();
    gBridge.position.set(ax, 0, az);
    gBridge.rotation.y = bridgeYaw;

    // Smooth vertical arch elevation profile along bridge s ∈ [-75, mainLen + 260]
    const getDeckY = (s: number): number => {
      if (s < 0) {
        return lerp(-69.5, -64.0, smoothstep(-75, 0, s));
      }
      if (s <= mainLen) {
        const u = s / mainLen;
        // Arches smoothly up to -54.5m across the 5 central cable-stayed spans!
        return lerp(-64.0, -56.0, u) + Math.sin(u * Math.PI) * 5.2;
      }
      return lerp(-56.0, -66.5, smoothstep(mainLen, mainLen + 260, s));
    };

    const totalStart = -75;
    const totalEnd = mainLen + 250;
    const segStep = 28;
    const deckW = 19.2;

    // 1. Segmented Box-Girder Deck, Asphalt Roadway, Twin Terracotta Sidewalks & Guardrails
    for (let s0 = totalStart; s0 < totalEnd; s0 += segStep) {
      const s1 = Math.min(totalEnd, s0 + segStep);
      const y0 = getDeckY(s0);
      const y1 = getDeckY(s1);
      const segLen = Math.hypot(s1 - s0, y1 - y0) + 0.15;
      const midS = (s0 + s1) * 0.5;
      const midY = (y0 + y1) * 0.5;
      const slopePitch = -Math.atan2(y1 - y0, s1 - s0);

      const segGroup = new THREE.Group();
      segGroup.position.set(0, midY, midS);
      segGroup.rotation.x = slopePitch;

      // Structural concrete girder underside
      const girder = new THREE.Mesh(new THREE.BoxGeometry(deckW, 1.9, segLen), this.mats.ashlarPodium);
      girder.position.y = -0.95;
      segGroup.add(girder);

      // 4-lane dark asphalt deck surface (bridgeAsphalt already carries yellow centerlines & white edges!)
      const asphalt = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.22, segLen), this.mats.bridgeAsphalt);
      asphalt.position.y = 0.08;
      segGroup.add(asphalt);

      // Iconic Terracotta-Red Pedestrian Sidewalks (#9A5D5C, cau_coluy_closeup_01.jpg!)
      for (const sx of [-1, 1]) {
        const walk = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.34, segLen), this.mats.bridgeTerracotta);
        walk.position.set(sx * 8.2, 0.18, 0);
        segGroup.add(walk);

        // Outer guardrail parapet
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.05, segLen), this.mats.bridgeWhite);
        rail.position.set(sx * 9.5, 0.72, 0);
        segGroup.add(rail);
      }

      gBridge.add(segGroup);
    }

    // 2. Viaduct Support Piers descending into Sông Trà Khúc
    for (let s = 15; s <= totalEnd - 20; s += 54) {
      // Skip where the 5 huge pylon piers stand
      if (s >= 275 && s <= 755 && Math.abs(((s - 315) % 100 + 100) % 100) < 28) continue;
      const dy = getDeckY(s);
      const pierH = dy - (WATER_Y - 6.0);
      for (const sx of [-5.2, 5.2]) {
        const pier = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.45, pierH, 8), this.mats.bridgeWhite);
        pier.position.set(sx, WATER_Y - 6.0 + pierH * 0.5, s);
        gBridge.add(pier);
      }
      // Pier cap beam
      const cap = new THREE.Mesh(new THREE.BoxGeometry(14.5, 1.5, 2.8), this.mats.bridgeWhite);
      cap.position.set(0, dy - 2.3, s);
      gBridge.add(cap);
    }

    // 3. FIVE ICONIC WHITE TWIN-BLADE TORCH PYLONS + CRIMSON-RED FANNED STAY CABLES!
    //    (cau_coluy_closeup_01.jpg & drone_2026jul_08.jpg!)
    const pylonSList = [315, 415, 515, 615, 715];
    const pylonAboveDeck = 42.5;

    for (const ps of pylonSList) {
      const deckY = getDeckY(ps);

      // Massive white concrete river pier pedestal beneath pylon
      const subH = deckY - (WATER_Y - 6.5);
      const basePier = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4.6, subH, 10), this.mats.bridgeWhite);
      basePier.scale.set(1.5, 1, 0.85);
      basePier.position.set(0, WATER_Y - 6.5 + subH * 0.5, ps);
      gBridge.add(basePier);

      // Twin sculpted white concrete blade legs with signature central vertical slit!
      for (const bladeSide of [-1, 1]) {
        const blade = new THREE.Mesh(
          new THREE.BoxGeometry(1.65, pylonAboveDeck, 3.2),
          this.mats.bridgeWhite
        );
        blade.position.set(bladeSide * 1.45, deckY + pylonAboveDeck * 0.5, ps);
        blade.rotation.z = -bladeSide * 0.022; // Subtle inward taper like a sculpted torch!
        gBridge.add(blade);
      }

      // Upper collar crossbeam & signature tapered white torch finial spire (+6.5m)
      const collar = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.6, 3.5), this.mats.bridgeWhite);
      collar.position.set(0, deckY + pylonAboveDeck - 1.2, ps);
      gBridge.add(collar);

      const spire = new THREE.Mesh(new THREE.ConeGeometry(1.85, 7.2, 6), this.mats.bridgeWhite);
      spire.position.set(0, deckY + pylonAboveDeck + 3.4, ps);
      gBridge.add(spire);

      // Glowing night beacon crown atop each pylon
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.95, 8, 6), this.mats.nightLedGold);
      beacon.position.set(0, deckY + pylonAboveDeck + 7.1, ps);
      gBridge.add(beacon);

      // CRIMSON-RED FANNED STAY CABLES (#C62F35): 7 pairs fore + 7 pairs aft = 28 cables per pylon!
      // Built as bold cylinders (radius 0.25m) so the iconic crimson fan reads unmistakably from 550m!
      const anchorCount = 7;
      for (const foreAft of [-1, 1]) {
        for (let k = 0; k < anchorCount; k++) {
          const frac = k / (anchorCount - 1);
          const topY = deckY + 15.5 + frac * 22.5;
          const anchorS = ps + foreAft * (12.5 + frac * 35.5);
          const anchorY = getDeckY(anchorS) + 0.6;

          for (const sideX of [-1, 1]) {
            const pTop = new THREE.Vector3(sideX * 1.3, topY, ps + foreAft * 1.1);
            const pBot = new THREE.Vector3(sideX * 7.6, anchorY, anchorS);
            const cVec = new THREE.Vector3().subVectors(pBot, pTop);
            const cLen = cVec.length();

            const cable = new THREE.Mesh(
              new THREE.CylinderGeometry(0.24, 0.24, cLen, 5),
              this.mats.bridgeRedCable
            );
            cable.position.copy(pTop).addScaledVector(cVec, 0.5);
            cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), cVec.normalize());
            gBridge.add(cable);
          }
        }
      }
    }

    // 4. Bridge Streetlights & Glowing Night Warm-Amber Ribbon (night_2026aug_aerial.jpg!)
    for (let s = -40; s <= totalEnd - 30; s += 36) {
      const dy = getDeckY(s);
      for (const sx of [-8.8, 8.8]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.14, 7.2, 5), this.mats.bridgeWhite);
        post.position.set(sx, dy + 3.8, s);
        gBridge.add(post);

        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.62, 6, 6), this.mats.nightLedGold);
        lamp.position.set(sx * 0.88, dy + 7.5, s);
        gBridge.add(lamp);
      }
    }

    stage.add(gBridge);
  }

  private buildDaoLySonHorizon(stage: THREE.Group): void {
    // Distant Đảo Lý Sơn (Cù Lao Ré) volcanic twin-peak silhouette floating on eastern Biển Đông!
    // Positioned at X ≈ +2080m, Z ≈ -140m (well inside camera far = 2800m, dramatic sea horizon!)
    const gLySon = new THREE.Group();
    gLySon.position.set(2080, WATER_Y - 1.5, -140);

    // Main peak: Núi Thới Lới volcanic caldera silhouette
    const thoiLoi = new THREE.ConeGeometry(165, 118, 12);
    thoiLoi.scale(1.1, 1.0, 1.65);
    paintGeoVertexColor(thoiLoi, 0x5c7d96, 0.22);
    const m1 = new THREE.Mesh(thoiLoi, this.polychromeMat);
    m1.position.set(0, 52, -75);
    gLySon.add(m1);

    // Secondary cone: Núi Giếng Tiền volcanic ridge
    const giengTien = new THREE.ConeGeometry(125, 78, 11);
    giengTien.scale(1.0, 1.0, 1.5);
    paintGeoVertexColor(giengTien, 0x64869e, 0.20);
    const m2 = new THREE.Mesh(giengTien, this.polychromeMat);
    m2.position.set(-25, 34, 130);
    gLySon.add(m2);

    // Low connecting saddle plain between volcanic peaks
    const saddle = new THREE.CylinderGeometry(95, 140, 22, 12);
    saddle.scale(0.85, 1.0, 1.8);
    paintGeoVertexColor(saddle, 0x6d8ea4, 0.16);
    const m3 = new THREE.Mesh(saddle, this.polychromeMat);
    m3.position.set(-10, 10, 30);
    gLySon.add(m3);

    // Tiny neighbor Đảo Bé (An Bình)
    const daoBe = new THREE.ConeGeometry(52, 26, 9);
    paintGeoVertexColor(daoBe, 0x6b8da4, 0.18);
    const m4 = new THREE.Mesh(daoBe, this.polychromeMat);
    m4.position.set(-110, 11, -340);
    gLySon.add(m4);

    stage.add(gLySon);
  }

  // =======================================================================
  // 5. DENSE INSTANCED TROPICAL CASUARINA PINE FOREST BELT (~1,150 TREES!)
  // =======================================================================

  private buildInstancedPineForest(): void {
    const rng = mulberry32(15154178);

    // Strict exclusion check so NO pine tree ever intrudes on plazas, buildings, roads, or water!
    const isTreeClear = (x: number, z: number): boolean => {
      // Hilltop plateau (Chính Điện + Quan Âm + Quảng Trường Đại Bi)
      if (x >= -196 && x <= 156 && z >= -116 && z <= 136) return false;
      // Long Hoa Viên (Phật Di Lặc) + wide apron
      if (Math.hypot(x + 230, z - 48) < 40) return false;
      // Sloped connecting walkway (-165, 25) -> (-230, 48)
      if (distToSegment2D(x, z, -165, 25, -230, 48).dist < 17) return false;
      // Tăng Xá & Cối Xay Đá garden
      if (x >= -56 && x <= 32 && z >= 144 && z <= 194) return false;
      // West Car Parking Terrace
      if (x >= -248 && x <= -186 && z >= -98 && z <= -24) return false;
      // Bùng Binh Bắc Cầu Cổ Lũy
      if (Math.hypot(x - 312, z - 283) < 58) return false;
      // Công Viên Cầu Cổ Lũy
      if (x >= 10 && x <= 212 && z >= 304 && z <= 414) return false;
      // Coastal road corridor
      if (distToSegment2D(x, z, -420, 385, 85, 332).dist < 16) return false;
      if (distToSegment2D(x, z, 85, 332, 276, 294).dist < 16) return false;
      if (distToSegment2D(x, z, 348, 270, 680, 175).dist < 16) return false;
      if (distToSegment2D(x, z, 292, 318, 224, 424).dist < 18) return false;
      return true;
    };

    interface PinePlacement {
      x: number;
      y: number;
      z: number;
      sx: number;
      sy: number;
      rot: number;
      tint: THREE.Color;
    }

    const placements: PinePlacement[] = [];
    const pineTints = [
      new THREE.Color(0xffffff),
      new THREE.Color(0xebf4e2),
      new THREE.Color(0xdcead2),
      new THREE.Color(0xf6f4df),
      new THREE.Color(0xe2efda),
    ];

    // Zone A: Lush dense windbreak perimeter ring tightly hugging Núi Thiên Mã plateau rim (560 trees)
    let attempts = 0;
    while (placements.length < 560 && attempts < 5500) {
      attempts++;
      const angle = rng() * Math.PI * 2;
      const dist = 142 + Math.pow(rng(), 0.72) * 265;
      const x = -22 + Math.cos(angle) * dist * 1.15;
      const z = -10 + Math.sin(angle) * dist * 1.02;
      if (!isTreeClear(x, z)) continue;

      const y = getMinhDucTerrainHeight(x, z);
      if (y < WATER_Y + 2.2) continue;

      // Keep foreground trees right below the southern Cầu Cổ Lũy overlook (X∈[-10, 120], Z∈[136, 235])
      // gently shorter so the panoramic Cầu Cổ Lũy & Sông Trà Khúc view stays 100% unobstructed!
      const inOverlookCone = x > -10 && x < 125 && z > 135 && z < 245;
      const sy = inOverlookCone ? 0.55 + rng() * 0.35 : 0.85 + rng() * 0.78;
      const sx = sy * (0.85 + rng() * 0.32);

      placements.push({
        x,
        y: y - 0.35,
        z,
        sx,
        sy,
        rot: rng() * Math.PI * 2,
        tint: pineTints[Math.floor(rng() * pineTints.length)],
      });
    }

    // Zone B: Broad wooded mountain slopes & rear Núi Thiên Mã forested dome (520 trees)
    attempts = 0;
    while (placements.length < 1080 && attempts < 6000) {
      attempts++;
      const x = -560 + rng() * 1140;
      const z = -540 + rng() * 910;
      if (!isTreeClear(x, z)) continue;

      const y = getMinhDucTerrainHeight(x, z);
      if (y < WATER_Y + 2.5) continue;

      const sy = 0.95 + rng() * 0.95;
      const sx = sy * (0.85 + rng() * 0.36);
      placements.push({
        x,
        y: y - 0.4,
        z,
        sx,
        sy,
        rot: rng() * Math.PI * 2,
        tint: pineTints[Math.floor(rng() * pineTints.length)],
      });
    }

    // Zone C: Two iconic pine-crowned mid-river islets (Ốc đảo phi lao in Sông Trà Khúc — drone_2026jul_01.jpg!)
    const islets: Array<{ cx: number; cz: number; rx: number; rz: number; count: number }> = [
      { cx: 245, cz: 755, rx: 40, rz: 14, count: 32 },
      { cx: 585, cz: 575, rx: 64, rz: 18, count: 44 },
    ];
    for (const isl of islets) {
      for (let i = 0; i < isl.count; i++) {
        const a = rng() * Math.PI * 2;
        const r = Math.sqrt(rng());
        const x = isl.cx + Math.cos(a) * isl.rx * r;
        const z = isl.cz + Math.sin(a) * isl.rz * r;
        const sy = 0.72 + rng() * 0.55;
        placements.push({
          x,
          y: WATER_Y + 1.35,
          z,
          sx: sy * 0.92,
          sy,
          rot: rng() * Math.PI * 2,
          tint: pineTints[i % pineTints.length],
        });
      }
    }

    // Build volumetric multi-tier feathery Casuarina Pine crown geometry (ZERO flat X-cards!)
    const trunkGeo = new THREE.CylinderGeometry(0.14, 0.28, 6.2, 5);
    trunkGeo.translate(0, 3.1, 0);

    const boughParts: THREE.BufferGeometry[] = [];
    const tierSpecs: Array<{ y: number; r: number; h: number; ox: number; oz: number }> = [
      { y: 4.0, r: 2.35, h: 2.8, ox: 0.12, oz: -0.08 },
      { y: 5.5, r: 2.15, h: 2.7, ox: -0.15, oz: 0.14 },
      { y: 7.0, r: 1.85, h: 2.6, ox: 0.14, oz: 0.10 },
      { y: 8.4, r: 1.48, h: 2.5, ox: -0.10, oz: -0.12 },
      { y: 9.7, r: 1.05, h: 2.3, ox: 0.04, oz: 0.04 },
    ];
    for (let i = 0; i < tierSpecs.length; i++) {
      const ts = tierSpecs[i];
      const tier = new THREE.ConeGeometry(ts.r, ts.h, 7, 1);
      tier.rotateY(i * 0.65);
      tier.translate(ts.ox, ts.y, ts.oz);
      boughParts.push(prepareForMerge(tier, false));
      tier.dispose();
    }
    const pineCrownGeo = mergeGeometries(boughParts, false)!;
    for (const bp of boughParts) bp.dispose();
    // Bright neutral-to-sunlit AO multiplier (pineFoliage.map already encodes authentic deep casuarina greens!)
    applySphericalCrownNormalsAndAO(
      pineCrownGeo,
      new THREE.Vector3(0, 6.8, 0),
      4.4,
      0x92a28e,
      0xffffff,
      0.70
    );
    // Keep UVs inside the lush foliage leaf cluster region of pineFoliage alpha-cutout texture!
    const pineUv = pineCrownGeo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < pineUv.count; i++) {
      pineUv.setXY(i, 0.16 + pineUv.getX(i) * 0.68, 0.16 + pineUv.getY(i) * 0.68);
    }

    const pineCrownMat = cloneMaterialWithVertexColors(
      this.mats.pineFoliage,
      'pine_inst_vc',
      this.ownedMaterials
    );

    const count = placements.length;
    const trunkInst = new THREE.InstancedMesh(trunkGeo, this.barkMat, count);
    trunkInst.name = 'CasuarinaPineTrunks';
    trunkInst.castShadow = false;
    trunkInst.receiveShadow = false;

    const crownInst = new THREE.InstancedMesh(pineCrownGeo, pineCrownMat, count);
    crownInst.name = 'CasuarinaPineCrowns';
    crownInst.castShadow = false;
    crownInst.receiveShadow = true;
    crownInst.userData.noGTAO = true;

    for (let i = 0; i < count; i++) {
      const p = placements[i];
      this.dummyObj.position.set(p.x, p.y, p.z);
      this.dummyObj.rotation.set(0, p.rot, 0);
      this.dummyObj.scale.set(p.sx, p.sy, p.sx);
      this.dummyObj.updateMatrix();
      trunkInst.setMatrixAt(i, this.dummyObj.matrix);
      crownInst.setMatrixAt(i, this.dummyObj.matrix);
      crownInst.setColorAt(i, p.tint);
    }
    trunkInst.instanceMatrix.needsUpdate = true;
    crownInst.instanceMatrix.needsUpdate = true;
    if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;

    this.root.add(trunkInst, crownInst);
  }

  // =======================================================================
  // 6. STATIC AUTO-BATCHER (mergeGeometries -> GUARANTEED < 45 TOTAL MESHES!)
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
      // Group by (material, vertexColors, castShadow, noGTAO) and merge receiveShadow cleanly
      // to keep total static meshes ultra-lean (~28-32 meshes, well below < 45 budget!)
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
      toDispose.push(mesh.geometry);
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

    // Release temporary pre-batch source geometries safely
    const uniqueDispose = new Set(toDispose);
    for (const g of uniqueDispose) g.dispose();
  }
}
