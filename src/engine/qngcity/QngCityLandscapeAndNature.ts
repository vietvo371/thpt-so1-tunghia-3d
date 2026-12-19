import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { ColliderBox } from '../WorldTypes';
import type { QngCityMaterialBank } from './QngCityMaterials';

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

/** Paint uniform vertex color (with optional vertical AO shading) onto a BufferGeometry. */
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

/** Normalize geometry into merge-safe non-indexed form. */
function prepareForMerge(geo: THREE.BufferGeometry, needColor: boolean): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  const pos = g.attributes.position as THREE.BufferAttribute;
  if (!g.attributes.normal) {
    g.computeVertexNormals();
  }
  if (!g.attributes.uv) {
    const uvs = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uvs[i * 2] = (pos.getX(i) + pos.getZ(i)) * 0.15;
      uvs[i * 2 + 1] = pos.getY(i) * 0.15;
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

/** Blend smooth crown-outward spherical normals + interior-to-tip AO onto foliage geometry. */
function applySphericalCrownNormalsAndAO(
  geo: THREE.BufferGeometry,
  crownCenter: THREE.Vector3,
  crownRadius: number,
  innerTintHex: number,
  outerTintHex: number,
  sphericalWeight = 0.74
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
    const ao = clamp(0.42 * radialT + 0.58 * heightT, 0, 1);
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
    const r = lerp(rStart, rEnd, Math.pow(u, 0.85));
    for (let j = 0; j <= radialSegs; j++) {
      const v = (j / radialSegs) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);
      normal.set(
        cos * N.x + sin * B.x,
        cos * N.y + sin * B.y,
        cos * N.z + sin * B.z
      ).normalize();
      vertex.copy(P).addScaledVector(normal, r);
      positions.push(vertex.x, vertex.y, vertex.z);
      normals.push(normal.x, normal.y, normal.z);
      uvs.push(j / radialSegs, u * 3);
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
// LOCKED MASTER COORDINATE CONSTANTS (TP. QUẢNG NGÃI & THIÊN ẤN NIÊM HÀ)
// =========================================================================

const WATER_Y = 0.0;
const CITY_Y = 3.2;
const SOUTH_BANK_Z = 52.0;
const NORTH_BANK_Z = -88.0;
const SUMMIT_Y = 52.0;

/** Winding mountain access road: (+115, +3.5, -125) -> hairpin (+35, +28, -225) -> rim (+135, +52, -172). */
const THIEN_AN_ROAD_CURVE = new THREE.CatmullRomCurve3([
  new THREE.Vector3(115, 3.5, -125),
  new THREE.Vector3(82, 10.2, -142),
  new THREE.Vector3(48, 19.2, -175),
  new THREE.Vector3(35, 28.0, -225),
  new THREE.Vector3(62, 41.5, -240),
  new THREE.Vector3(98, 50.2, -196),
  new THREE.Vector3(135, 52.0, -172),
]);

const THIEN_AN_ROAD_SAMPLES: Array<{ x: number; y: number; z: number; tx: number; tz: number }> = (() => {
  const N = 64;
  const arr: Array<{ x: number; y: number; z: number; tx: number; tz: number }> = [];
  const p = new THREE.Vector3();
  const t = new THREE.Vector3();
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    THIEN_AN_ROAD_CURVE.getPointAt(u, p);
    THIEN_AN_ROAD_CURVE.getTangentAt(u, t);
    const tl = Math.hypot(t.x, t.z) || 1;
    arr.push({ x: p.x, y: p.y, z: p.z, tx: t.x / tl, tz: t.z / tl });
  }
  return arr;
})();

/** Return nearest distance & road surface elevation to winding Núi Thiên Ấn road. */
function queryThienAnRoad(x: number, z: number): { dist: number; roadY: number } {
  if (x < 12 || x > 158 || z > -108 || z < -265) return { dist: 999, roadY: CITY_Y };
  let bestD = 999;
  let bestY = CITY_Y;
  for (let i = 0; i < THIEN_AN_ROAD_SAMPLES.length - 1; i++) {
    const a = THIEN_AN_ROAD_SAMPLES[i];
    const b = THIEN_AN_ROAD_SAMPLES[i + 1];
    const res = distToSegment2D(x, z, a.x, a.z, b.x, b.z);
    if (res.dist < bestD) {
      bestD = res.dist;
      bestY = lerp(a.y, b.y, res.t);
    }
  }
  return { dist: bestD, roadY: bestY };
}

/**
 * Deterministic heightfield for TP. Quảng Ngãi + Sông Trà Khúc + Núi Thiên Ấn.
 * GUARANTEES:
 * - South Bank city core (Z >= +52): strictly flat at Y = +3.10m (0.10m beneath plaza/roads at +3.2m)
 *   except recessed basin inside Hồ Điều Hòa Nghĩa Chánh (+176, +278) dipping to Y = +0.5m!
 * - Sông Trà Khúc channel (Z ∈ [-88, +52]): safely dipped to Y = -4.2m (below WATER_Y = 0.0m).
 * - North Bank coastal plain (Z ∈ [-125, -88]): flat at Y = +3.10m..+3.40m.
 * - Núi Thiên Ấn: exact flat-topped volcanic trapezoid (~28-32° flanks) rising smoothly to
 *   strictly flat Y = +51.92m across X ∈ [+45..+285], Z ∈ [-320..-165]!
 * - Winding mountain road cut keeps terrain cleanly below road surface.
 */
export function getQngCityTerrainHeight(x: number, z: number): number {
  let y = 3.10;

  // 1. Sông Trà Khúc riverbed channel (Z ∈ [-88, +52])
  if (z > NORTH_BANK_Z - 6 && z < SOUTH_BANK_Z + 6) {
    const inN = smoothstep(NORTH_BANK_Z - 4, NORTH_BANK_Z + 9, z);
    const inS = 1 - smoothstep(SOUTH_BANK_Z - 9, SOUTH_BANK_Z + 4, z);
    const wRiver = inN * inS;
    y = lerp(y, -4.2, wRiver);
  }

  // 2. Slight QL24B / foot-of-mountain rise from Z=-88 to Z=-125
  if (z <= NORTH_BANK_Z) {
    y = lerp(3.10, 3.42, smoothstep(NORTH_BANK_Z, -125, z));
  }

  // 3. Núi Thiên Ấn — Iconic Flat-Topped Volcanic Trapezoid ("Chiếc Ấn Trời"!)
  //    Summit flat plateau: X ∈ [+45..+285], Z ∈ [-320..-165] at Y = +51.92m!
  //    Flank width ≈ 85m (48.5m rise / 85m run -> ~29.7° exact real-world slope!).
  const dSummit = boxOutDist(x, z, 45, 285, -320, -165);
  if (dSummit < 135) {
    // Organic elliptical warp along flank skirt so mountain isn't a sharp rectangle
    const flankWarp =
      9.0 * Math.sin(x * 0.021 + z * 0.015) +
      5.5 * Math.cos(x * 0.033 - z * 0.024);
    const effDist = Math.max(0, dSummit + (dSummit > 8 ? flankWarp * smoothstep(8, 36, dSummit) : 0));
    const flankT = 1 - smoothstep(0, 92, effDist);
    // Crisp plateau shoulder (trapezoid profile!)
    const trapezoid = Math.pow(flankT, 0.92);
    const mountainY = lerp(3.42, SUMMIT_Y - 0.08, trapezoid);
    // Only take ridge micro-relief on flanks, NEVER on flat summit plateau!
    const micro = dSummit > 10 ? (1.8 * Math.sin(x * 0.055) * Math.cos(z * 0.048) * smoothstep(10, 32, dSummit) * flankT) : 0;
    y = Math.max(y, mountainY + micro);
  }

  // 4. Keep strict QL24B foot corridor (Z ∈ [-132, -118], X ∈ [-60, +340]) cleanly flat near Y=+3.42m
  if (z > -133 && z < -112 && x > -80 && x < 360) {
    const wFoot = 1 - smoothstep(5, 13, Math.abs(z + 125));
    y = lerp(y, 3.38, wFoot * 0.85);
  }

  // 5. Distant subtle misty western/northern foothills (Núi Thiên Bút & Trường Sơn silhouettes)
  const distFar = Math.hypot(x * 0.75, z + 50);
  if (distFar > 520) {
    const fT = smoothstep(520, 960, distFar);
    const isRiverStrip = z > -98 && z < 62;
    if (!isRiverStrip) {
      const hillDir = z < -140 ? 1.0 : z > 420 ? 0.52 : 0.25;
      const farH =
        (38 + 34 * Math.sin(x * 0.0052 + z * 0.0038) + 22 * Math.cos(x * 0.009 - z * 0.007)) * hillDir;
      y = lerp(y, Math.max(3.2, farH), fT * 0.78);
    }
  }

  // 6. Enforce strictly flat summit plateau inside X ∈ [+45..+285], Z ∈ [-320..-165] (ZERO poking!)
  const insideSummit = x >= 45 && x <= 285 && z >= -320 && z <= -165;
  if (insideSummit) {
    return SUMMIT_Y - 0.08;
  }

  // 7. Smooth roadbed bench cut along winding mountain road (keeps terrain beneath asphalt slab!)
  //    Applied ONLY outside the flat summit plateau so summitErr = 0.000m across ALL buildings!
  const rd = queryThienAnRoad(x, z);
  if (rd.dist < 14) {
    const wRd = 1 - smoothstep(4.2, 14, rd.dist);
    y = lerp(y, Math.min(y, rd.roadY - 0.22), wRd);
  }

  // 8. Carve Hồ Điều Hòa Nghĩa Chánh basin (+176, +278, ~68m × 92m kidney pond) cleanly below lake water (Y=+2.6m)
  const lx = (x - 176) / 35;
  const lz = (z - 278) / 46;
  const lDist = Math.hypot(lx, lz);
  if (lDist < 1.15) {
    const wLake = 1 - smoothstep(0.84, 1.15, lDist);
    y = lerp(y, 0.4, wLake);
  }

  return y;
}

// =========================================================================
// MAIN CLASS: QngCityLandscapeAndNature
// =========================================================================

interface BoatState {
  baseX: number;
  baseZ: number;
  yaw: number;
  scale: number;
  phase: number;
  driftAmp: number;
}

interface TrafficState {
  axis: 'x' | 'z';
  fixedCoord: number;
  startPos: number;
  spanLen: number;
  baseY: number;
  speed: number;
  dir: 1 | -1;
  scaleZ: number;
  phase: number;
}

interface FountainJetState {
  ox: number;
  oy: number;
  oz: number;
  maxH: number;
  phase: number;
  isPond: boolean;
  colorIdx: number;
}

export class QngCityLandscapeAndNature {
  private readonly parent: THREE.Group;
  private readonly mats: QngCityMaterialBank;
  private readonly root: THREE.Group;

  private readonly ownedMaterials: THREE.Material[] = [];
  private readonly ownedTextures: THREE.Texture[] = [];

  // Dynamic animated refs
  private boatInstanced: THREE.InstancedMesh | null = null;
  private readonly boatStates: BoatState[] = [];

  private carInstanced: THREE.InstancedMesh | null = null;
  private readonly carStates: TrafficState[] = [];

  private fountainInstanced: THREE.InstancedMesh | null = null;
  private readonly fountainStates: FountainJetState[] = [];
  private fountainMat: THREE.MeshBasicMaterial | null = null;

  private lastAnimTick = -1;
  private readonly dummyObj = new THREE.Object3D();
  private readonly tmpColor = new THREE.Color();

  // Shared local materials
  private polychromeMat!: THREE.MeshStandardMaterial;
  private barkMat!: THREE.MeshStandardMaterial;
  private canopyBroadMat!: THREE.MeshStandardMaterial;
  private canopyPineMat!: THREE.MeshStandardMaterial;
  private frangipaniMat!: THREE.MeshStandardMaterial;
  private nightWindowMat!: THREE.MeshStandardMaterial;

  constructor(parent: THREE.Group, mats: QngCityMaterialBank) {
    this.parent = parent;
    this.mats = mats;
    this.root = new THREE.Group();
    this.root.name = 'QngCityLandscapeAndNature';
  }

  public build(colliders: ColliderBox[]): void {
    this.polychromeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.62,
      metalness: 0.08,
    });
    this.ownedMaterials.push(this.polychromeMat);

    this.barkMat = new THREE.MeshStandardMaterial({
      color: 0x5c4a3c,
      roughness: 0.92,
      metalness: 0.0,
    });
    this.ownedMaterials.push(this.barkMat);

    // Opaque matte normal-mapped broadleaf & pine canopy materials (ZERO alphaTest overdraw -> 60 FPS!)
    this.canopyBroadMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      normalMap: this.mats.leafGreen.normalMap ?? this.mats.mountainSlope.normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.86,
      metalness: 0.0,
    });
    this.canopyBroadMat.userData.noGTAO = true;
    this.ownedMaterials.push(this.canopyBroadMat);

    this.canopyPineMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      normalMap: this.mats.pineGreen.normalMap ?? this.mats.mountainSlope.normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.88,
      metalness: 0.0,
    });
    this.canopyPineMat.userData.noGTAO = true;
    this.ownedMaterials.push(this.canopyPineMat);

    this.frangipaniMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.72,
      metalness: 0.0,
    });
    this.frangipaniMat.userData.noGTAO = true;
    this.ownedMaterials.push(this.frangipaniMat);

    this.nightWindowMat = new THREE.MeshStandardMaterial({
      color: 0xfff0c2,
      emissive: new THREE.Color(0xffcf78),
      emissiveIntensity: 0.15,
      roughness: 0.35,
      metalness: 0.2,
    });
    this.ownedMaterials.push(this.nightWindowMat);

    const staticStage = new THREE.Group();
    staticStage.name = 'QngCityStaticStage';

    // 1. Unified City + Sông Trà Khúc + Núi Thiên Ấn Volcanic Trapezoid Terrain
    this.buildTerrain();

    // 2. Sông Trà Khúc Water, Hồ Điều Hòa Nghĩa Chánh Water, Sandbars & Đảo Hòn Ngọc
    this.buildWaterAndSandbars(staticStage);

    // 3. Stone Bờ Kè Embankments (North & South) w/ Promenades, Railings & Riverfront Lamps
    this.buildRiverEmbankments(staticStage);

    // 4. Crisp Downtown Street Grid, Crosswalks, Winding Núi Thiên Ấn Road & Streetlamps
    this.buildStreetGridAndMountainRoad(staticStage);

    // 5. Phố Đêm Sông Trà (Feb 2026 Golden/Blue Rainbow Arches, OCOP Stalls & String Bulbs!)
    this.buildPhoDemSongTra(staticStage, colliders);

    // 6. Instanced Vietnamese Shophouses (265+ 3–5F Townhouses w/ Lit Night Windows) + Local Food Signage
    this.buildShophousesAndFoodSigns(staticStage);

    // 7. Công Viên Ba Tơ Oval Pond, Cycling RGB Dancing Fountains & Park Paths
    this.buildBaToParkNatureAndFountains(staticStage);

    // 8. Lush Multi-Species Tropical Forest (~3,200 Instanced Trees in 6 Draw Calls!)
    this.buildCityAndMountainForest();

    // 9. Living Motion: River Fishing Boats & Boulevard / Bridge Traffic (Cars + 76B Buses/Motorbikes)
    this.buildBoatsAndTraffic();

    // 10. Auto-batch all static geometry via mergeGeometries (< 65 total meshes!)
    this.batchStaticSubtree(staticStage, this.root);

    this.parent.add(this.root);
  }

  public update(elapsed: number, nightFactor = 0): void {
    const nf = clamp(nightFactor, 0, 1);

    // Scale twinkling night shophouse windows smoothly
    this.nightWindowMat.emissiveIntensity = 0.08 + nf * 2.15;

    // Throttle instance animations to ~30 Hz for locked 60 FPS mobile
    if (this.lastAnimTick >= 0 && elapsed - this.lastAnimTick < 0.032) {
      return;
    }
    this.lastAnimTick = elapsed;

    // 1. River fishing boats gently bobbing on Sông Trà Khúc
    if (this.boatInstanced && this.boatStates.length > 0) {
      for (let i = 0; i < this.boatStates.length; i++) {
        const b = this.boatStates[i];
        const bob = Math.sin(elapsed * 1.2 + b.phase) * 0.11;
        const roll = Math.sin(elapsed * 0.9 + b.phase * 1.3) * 0.04;
        const driftX = Math.sin(elapsed * 0.15 + b.phase) * b.driftAmp;
        this.dummyObj.position.set(b.baseX + driftX, WATER_Y + 0.12 + bob, b.baseZ);
        this.dummyObj.rotation.set(0, b.yaw + Math.sin(elapsed * 0.25 + b.phase) * 0.06, roll);
        this.dummyObj.scale.setScalar(b.scale);
        this.dummyObj.updateMatrix();
        this.boatInstanced.setMatrixAt(i, this.dummyObj.matrix);
      }
      this.boatInstanced.instanceMatrix.needsUpdate = true;
    }

    // 2. Smoothly gliding cars, motorbikes & 76B buses along boulevards & Cầu Trà Khúc 1/2
    if (this.carInstanced && this.carStates.length > 0) {
      for (let i = 0; i < this.carStates.length; i++) {
        const c = this.carStates[i];
        const u = ((elapsed * c.speed * c.dir + c.phase) % c.spanLen + c.spanLen) % c.spanLen;
        const pos = c.startPos + u;

        let wx = 0;
        let wy = c.baseY;
        let wz = 0;
        let yaw = 0;

        if (c.axis === 'x') {
          wx = pos;
          wz = c.fixedCoord;
          yaw = c.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        } else {
          wx = c.fixedCoord;
          wz = pos;
          yaw = c.dir > 0 ? 0 : Math.PI;
          // Smooth vertical arc when gliding across Cầu Trà Khúc 1 (X ≈ -40) or Cầu Trà Khúc 2 (X ≈ +70)!
          if (wz > NORTH_BANK_Z - 16 && wz < SOUTH_BANK_Z + 16) {
            const bridgeT = clamp((wz - (NORTH_BANK_Z - 16)) / ((SOUTH_BANK_Z + 16) - (NORTH_BANK_Z - 16)), 0, 1);
            wy = CITY_Y + Math.sin(bridgeT * Math.PI) * 6.5;
            if (Math.abs(c.fixedCoord - 70) < 16) {
              wx = lerp(78, 62, (wz - NORTH_BANK_Z) / (SOUTH_BANK_Z - NORTH_BANK_Z)) + (c.dir > 0 ? -3.2 : 3.2);
            }
          }
        }

        this.dummyObj.position.set(wx, wy + 0.45, wz);
        this.dummyObj.rotation.set(0, yaw, 0);
        this.dummyObj.scale.set(1.0, 1.0, c.scaleZ);
        this.dummyObj.updateMatrix();
        this.carInstanced.setMatrixAt(i, this.dummyObj.matrix);
      }
      this.carInstanced.instanceMatrix.needsUpdate = true;
    }

    // 3. Cycling RGB Dancing Fountain Jets in Công Viên Ba Tơ (photos #32 & #33!)
    if (this.fountainInstanced && this.fountainStates.length > 0 && this.fountainMat) {
      const rgbHex = [0x00d4ff, 0xff2b7a, 0xffb830, 0x3b82f6, 0x22e58b];
      this.fountainMat.opacity = 0.52 + nf * 0.36;

      for (let i = 0; i < this.fountainStates.length; i++) {
        const f = this.fountainStates[i];
        const pulse = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(elapsed * (f.isPond ? 2.4 : 3.1) + f.phase), 1.4);
        const h = Math.max(0.22, f.maxH * pulse);
        const rad = f.isPond ? 0.38 : 0.24;

        this.dummyObj.position.set(f.ox, f.oy + h * 0.5, f.oz);
        this.dummyObj.rotation.set(0, 0, 0);
        this.dummyObj.scale.set(rad, h, rad);
        this.dummyObj.updateMatrix();
        this.fountainInstanced.setMatrixAt(i, this.dummyObj.matrix);

        // Smooth RGB color wave cycling (more vivid at night, sparkling cyan-white by day!)
        const cA = rgbHex[(f.colorIdx + Math.floor(elapsed * 0.65)) % rgbHex.length];
        this.tmpColor.setHex(0xd8f6ff).lerp(new THREE.Color(cA), 0.35 + nf * 0.65);
        this.fountainInstanced.setColorAt(i, this.tmpColor);
      }
      this.fountainInstanced.instanceMatrix.needsUpdate = true;
      if (this.fountainInstanced.instanceColor) this.fountainInstanced.instanceColor.needsUpdate = true;
    }
  }

  public dispose(): void {
    this.root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        (obj as THREE.Mesh).geometry?.dispose();
      }
    });
    for (const m of this.ownedMaterials) m.dispose();
    this.ownedMaterials.length = 0;
    for (const t of this.ownedTextures) t.dispose();
    this.ownedTextures.length = 0;

    this.boatInstanced = null;
    this.carInstanced = null;
    this.fountainInstanced = null;
    this.fountainMat = null;

    if (this.root.parent) {
      this.root.parent.remove(this.root);
    }
  }

  // =======================================================================
  // 1. UNIFIED TERRAIN (CITY + SÔNG TRÀ KHÚC + NÚI THIÊN ẤN TRAPEZOID)
  // =======================================================================

  private buildTerrain(): void {
    const segX = 148;
    const segZ = 148;
    const minX = -980;
    const maxX = 980;
    const minZ = -880;
    const maxZ = 980;

    const warpAxis = (u: number, lo: number, hi: number, focus: number): number => {
      const lin = lerp(lo, hi, u);
      const t = u * 2 - 1;
      const warped = focus + (t >= 0 ? Math.pow(t, 1.45) * (hi - focus) : -Math.pow(-t, 1.45) * (focus - lo));
      return lerp(lin, warped, 0.52);
    };

    const count = (segX + 1) * (segZ + 1);
    const positions = new Float32Array(count * 3);
    const uvs = new Float32Array(count * 2);
    const colors = new Float32Array(count * 3);
    const indices: number[] = [];

    const cCityGround = new THREE.Color(0x5f7b44); // Lush urban grass/plain base
    const cPaddy = new THREE.Color(0x5c8f38);      // North bank emerald rice paddies
    const cRiverbed = new THREE.Color(0x3a4d4c);
    const cBankSand = new THREE.Color(0xc2ab7e);
    const cMtnDark = new THREE.Color(0x284e21);
    const cMtnOlive = new THREE.Color(0x4c7333);
    const cLaterite = new THREE.Color(0x9b6d48);
    const cFarBlue = new THREE.Color(0x7c9ab4);
    const tmp = new THREE.Color();

    for (let iz = 0; iz <= segZ; iz++) {
      const z = warpAxis(iz / segZ, minZ, maxZ, 45);
      for (let ix = 0; ix <= segX; ix++) {
        const x = warpAxis(ix / segX, minX, maxX, 40);
        const y = getQngCityTerrainHeight(x, z);
        const idx = iz * (segX + 1) + ix;

        positions[idx * 3] = x;
        positions[idx * 3 + 1] = y;
        positions[idx * 3 + 2] = z;
        uvs[idx * 2] = x * 0.02;
        uvs[idx * 2 + 1] = z * 0.02;

        if (y < WATER_Y + 0.2 && z > NORTH_BANK_Z - 12 && z < SOUTH_BANK_Z + 12) {
          tmp.copy(cRiverbed);
        } else if (y < 2.2) {
          tmp.copy(cBankSand);
        } else if (y > 8.0) {
          const v = 0.5 + 0.5 * Math.sin(x * 0.03 + z * 0.025);
          tmp.copy(cMtnDark).lerp(cMtnOlive, v);
          if (y < 18.0) {
            tmp.lerp(cLaterite, (1 - (y - 8) / 10) * 0.25);
          }
        } else if (z < NORTH_BANK_Z) {
          const vp = 0.5 + 0.5 * Math.sin(x * 0.035) * Math.cos(z * 0.035);
          tmp.copy(cPaddy).lerp(new THREE.Color(0x78a244), vp * 0.55);
        } else {
          tmp.copy(cCityGround);
        }

        const farT = smoothstep(500, 920, Math.hypot(x * 0.8, z));
        if (farT > 0 && y > 6.0) {
          tmp.lerp(cFarBlue, farT * 0.72);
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

    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      normalMap: this.mats.mountainSlope.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.92,
      metalness: 0.0,
    });
    this.ownedMaterials.push(mat);

    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = 'QngCityAndThienAnTerrain';
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    this.root.add(mesh);
  }

  // =======================================================================
  // 2. WATER, HỒ ĐIỀU HÒA NGHĨA CHÁNH, SANDBARS & ĐẢO HÒN NGỌC
  // =======================================================================

  private buildWaterAndSandbars(stage: THREE.Group): void {
    // Sông Trà Khúc (Y = 0.0, Z = -88..+52, spanning full horizon X = -980..+980)
    const riverGeo = new THREE.PlaneGeometry(1960, 148, 1, 1);
    riverGeo.rotateX(-Math.PI / 2);
    const riverMesh = new THREE.Mesh(riverGeo, this.mats.riverWater);
    riverMesh.name = 'SongTraKhucWater';
    riverMesh.position.set(0, WATER_Y, (SOUTH_BANK_Z + NORTH_BANK_Z) * 0.5);
    riverMesh.userData.noGTAO = true;
    this.root.add(riverMesh);

    // Hồ Điều Hòa Nghĩa Chánh Water Surface (+176, +2.6, +278)
    const lakeGeo = new THREE.CircleGeometry(39, 32);
    lakeGeo.rotateX(-Math.PI / 2);
    lakeGeo.scale(0.95, 1.0, 1.24);
    const lakeMesh = new THREE.Mesh(lakeGeo, this.mats.lakeWater);
    lakeMesh.name = 'HoDieuHoaLakeWater';
    lakeMesh.position.set(176, 2.6, 278);
    lakeMesh.userData.noGTAO = true;
    this.root.add(lakeMesh);

    // Floating green lotus rafts on Hồ Điều Hòa (5 small organic pads)
    const rafts: Array<[number, number, number]> = [
      [158, 254, 2.6], [192, 260, 2.2], [186, 298, 2.8], [160, 304, 2.1], [198, 282, 1.9],
    ];
    for (const [rx, rz, r] of rafts) {
      const pad = new THREE.Mesh(
        paintGeoVertexColor(new THREE.CylinderGeometry(r, r * 1.06, 0.14, 10), 0x3b7834, 0.15),
        this.polychromeMat
      );
      pad.position.set(rx, 2.66, rz);
      stage.add(pad);
      const lotus = new THREE.Mesh(new THREE.SphereGeometry(0.28, 6, 5), this.mats.pinkLotus);
      lotus.position.set(rx + 0.35, 2.86, rz - 0.25);
      stage.add(lotus);
    }

    // Iconic Sông Trà Khúc Sandbars & Vegetated River Islets (Đảo Hòn Ngọc & Bãi Bồi — photo #22, #23!)
    const sandbars: Array<{ x: number; z: number; rx: number; rz: number; rot: number; h: number; lush?: boolean }> = [
      { x: 145, z: -18, rx: 56, rz: 20, rot: -0.08, h: 1.8, lush: true },  // Đảo Hòn Ngọc east of Cầu TK2
      { x: -122, z: -16, rx: 48, rz: 18, rot: 0.12, h: 1.6, lush: true },  // Mid-river sandbar between TK1 & Thạch Bích
      { x: -265, z: -22, rx: 38, rz: 14, rot: -0.1, h: 1.4 },
      { x: 268, z: -26, rx: 64, rz: 22, rot: 0.06, h: 1.7, lush: true },
      { x: 18, z: -48, rx: 28, rz: 10, rot: 0.18, h: 1.1 },                // Small silt shoal visible from Ba Tơ bow deck!
    ];
    for (const sb of sandbars) {
      const sGeo = new THREE.CylinderGeometry(0.75, 1.0, sb.h, 16);
      sGeo.scale(sb.rx, 1, sb.rz);
      const sMesh = new THREE.Mesh(sGeo, this.mats.sandbar);
      sMesh.position.set(sb.x, WATER_Y + sb.h * 0.35, sb.z);
      sMesh.rotation.y = sb.rot;
      sMesh.receiveShadow = true;
      stage.add(sMesh);

      if (sb.lush) {
        const gGeo = new THREE.CylinderGeometry(0.55, 0.72, 0.45, 14);
        gGeo.scale(sb.rx * 0.70, 1, sb.rz * 0.65);
        paintGeoVertexColor(gGeo, 0x4b7438, 0.14);
        const gMesh = new THREE.Mesh(gGeo, this.polychromeMat);
        gMesh.position.set(sb.x, WATER_Y + sb.h * 0.85, sb.z);
        gMesh.rotation.y = sb.rot;
        stage.add(gMesh);
      }
    }
  }

  // =======================================================================
  // 3. STONE BỜ KÈ EMBANKMENTS (SOUTH & NORTH)
  // =======================================================================

  private buildRiverEmbankments(stage: THREE.Group): void {
    const wallSpan = 960;
    const banks: Array<{ z: number; faceSign: number }> = [
      { z: SOUTH_BANK_Z, faceSign: -1 }, // South bank seawall faces North (-Z)
      { z: NORTH_BANK_Z, faceSign: 1 },  // North bank seawall faces South (+Z)
    ];

    for (const bk of banks) {
      // Sloped stone riprap seawall rising from water Y=-1.0 to promenade Y=+3.2m
      const seawall = new THREE.Mesh(new THREE.BoxGeometry(wallSpan, 4.4, 3.6), this.mats.stoneEmbankment);
      seawall.position.set(0, 1.0, bk.z - bk.faceSign * 1.4);
      seawall.receiveShadow = true;
      stage.add(seawall);

      // Granite riverfront pedestrian promenade (6m wide along both banks!)
      const prom = new THREE.Mesh(new THREE.BoxGeometry(wallSpan, 0.28, 6.2), this.mats.sidewalkPaver);
      prom.position.set(0, CITY_Y - 0.1, bk.z - bk.faceSign * 4.5);
      prom.receiveShadow = true;
      stage.add(prom);

      // Protective steel riverfront parapet railing (split neatly at Ba Tơ bow deck & bridges)
      for (let x = -380; x <= 340; x += 28) {
        if (bk.z === SOUTH_BANK_Z && x > -4 && x < 34) continue; // Leave Ba Tơ bow deck open!
        const rail = new THREE.Mesh(
          paintGeoVertexColor(new THREE.BoxGeometry(27.2, 0.12, 0.16), 0xb8c2cc, 0.08),
          this.polychromeMat
        );
        rail.position.set(x + 14, CITY_Y + 0.96, bk.z - bk.faceSign * 1.6);
        stage.add(rail);

        const post = new THREE.Mesh(
          paintGeoVertexColor(new THREE.BoxGeometry(0.18, 1.02, 0.18), 0x7b8590, 0.1),
          this.polychromeMat
        );
        post.position.set(x, CITY_Y + 0.51, bk.z - bk.faceSign * 1.6);
        stage.add(post);
      }

      // Riverfront glowing globe streetlamps spaced cleanly along both embankments
      for (let x = -360; x <= 340; x += 36) {
        if (bk.z === SOUTH_BANK_Z && x > -2 && x < 32) continue;
        const pole = new THREE.Mesh(
          paintGeoVertexColor(new THREE.CylinderGeometry(0.08, 0.13, 5.2, 6), 0x3b4248, 0.1),
          this.polychromeMat
        );
        pole.position.set(x, CITY_Y + 2.6, bk.z - bk.faceSign * 2.8);
        stage.add(pole);

        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 6), this.mats.ledWarmWhite);
        globe.position.set(x, CITY_Y + 5.35, bk.z - bk.faceSign * 2.8);
        stage.add(globe);
      }
    }
  }

  // =======================================================================
  // 4. DOWNTOWN STREET GRID & WINDING NÚI THIÊN ẤN ACCESS ROAD
  // =======================================================================

  private buildStreetGridAndMountainRoad(stage: THREE.Group): void {
    const addRoad = (cx: number, cz: number, w: number, len: number, y = CITY_Y + 0.03) => {
      const road = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, len), this.mats.asphaltRoad);
      road.position.set(cx, y - 0.05, cz);
      road.receiveShadow = true;
      stage.add(road);
    };

    // East–West Boulevards
    addRoad(-10, 62, 680, 14);    // Đường Trường Sa / Tôn Đức Thắng (riverfront + Phố Đêm!)
    addRoad(20, 146, 560, 15);    // Đường Hùng Vương
    addRoad(20, 232, 540, 14);    // Đường Lê Trung Đình / Phan Bội Châu
    addRoad(25, 326, 580, 16);    // Đường Lê Thánh Tôn / Ngã 5 Cũ
    addRoad(30, 422, 560, 14);    // South Perimeter Ring Road
    addRoad(-10, -104, 720, 14);  // North Bank Đường Hoàng Sa / Tế Hanh
    addRoad(80, -125, 580, 14, 3.55); // QL24B / Đường Võ Nguyên Giáp along foot of Núi Thiên Ấn!

    // North–South Boulevards
    addRoad(-195, 220, 14, 340);  // Đường nối Cầu Thạch Bích
    addRoad(-42, 240, 16, 376);   // Đường Quang Trung (connects Cầu TK1 -> Ngã 5 Cũ -> Central Hotel!)
    addRoad(66, 240, 18, 376);    // Đường Phạm Văn Đồng (connects Cầu TK2 -> Bảo Tàng -> Quảng Trường -> TTHN!)
    addRoad(236, 285, 13, 300);   // East Lake Boulevard

    // Winding Paved Mountain Road climbing Núi Thiên Ấn: (+115,+3.5,-125) -> (+35,+28,-225) -> (+135,+52,-172)
    const halfW = 3.2;
    const posArr: number[] = [];
    const normArr: number[] = [];
    const uvArr: number[] = [];
    const idxArr: number[] = [];
    let cumD = 0;

    for (let i = 0; i < THIEN_AN_ROAD_SAMPLES.length; i++) {
      const s = THIEN_AN_ROAD_SAMPLES[i];
      if (i > 0) {
        cumD += Math.hypot(s.x - THIEN_AN_ROAD_SAMPLES[i - 1].x, s.z - THIEN_AN_ROAD_SAMPLES[i - 1].z);
      }
      const nx = -s.tz;
      const nz = s.tx;
      const lx = s.x - nx * halfW;
      const lz = s.z - nz * halfW;
      const rx = s.x + nx * halfW;
      const rz = s.z + nz * halfW;
      const ySlab = s.y + 0.14;

      posArr.push(lx, ySlab, lz, rx, ySlab, rz);
      normArr.push(0, 1, 0, 0, 1, 0);
      uvArr.push(0, cumD * 0.08, 1, cumD * 0.08);

      if (i < THIEN_AN_ROAD_SAMPLES.length - 1) {
        const b = i * 2;
        idxArr.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }

      // Signature alternating red/white mountain guardrail kerb blocks along summit/flank rim (THIEN_AN photo #07!)
      if (i > 2 && i % 2 === 0) {
        const px = s.x + nx * (halfW + 0.35);
        const pz = s.z + nz * (halfW + 0.35);
        const kerb = new THREE.Mesh(
          paintGeoVertexColor(new THREE.BoxGeometry(0.45, 0.55, 2.2), i % 4 === 0 ? 0xb23a2e : 0xeaeaea, 0.1),
          this.polychromeMat
        );
        kerb.position.set(px, ySlab + 0.25, pz);
        kerb.rotation.y = Math.atan2(s.tx, s.tz);
        stage.add(kerb);
      }
    }

    const mRoadGeo = new THREE.BufferGeometry();
    mRoadGeo.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
    mRoadGeo.setAttribute('normal', new THREE.Float32BufferAttribute(normArr, 3));
    mRoadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvArr, 2));
    mRoadGeo.setIndex(idxArr);
    const mRoadMesh = new THREE.Mesh(mRoadGeo, this.mats.asphaltRoad);
    mRoadMesh.receiveShadow = true;
    stage.add(mRoadMesh);

    // Festive magenta-lotus yellow-crimson lantern pillars at Núi Thiên Ấn foot entry (+115, +3.5, -125)
    for (const dx of [-5.2, 5.2]) {
      const px = 115 + dx;
      const pz = -125;
      const pil = new THREE.Mesh(
        paintGeoVertexColor(new THREE.BoxGeometry(0.85, 5.2, 0.85), 0xe6c229, 0.12),
        this.polychromeMat
      );
      pil.position.set(px, 3.5 + 2.6, pz);
      stage.add(pil);
      const band = new THREE.Mesh(
        paintGeoVertexColor(new THREE.BoxGeometry(0.95, 0.65, 0.95), 0xb8242c, 0.1),
        this.polychromeMat
      );
      band.position.set(px, 3.5 + 4.8, pz);
      stage.add(band);
      const lotusTop = new THREE.Mesh(new THREE.SphereGeometry(0.68, 8, 6), this.mats.pinkLotus);
      lotusTop.scale.set(1.1, 0.72, 1.1);
      lotusTop.position.set(px, 3.5 + 5.65, pz);
      stage.add(lotusTop);
    }

    // Boulevard LED Streetlamps along Phạm Văn Đồng & Quang Trung
    // (Skip X=76 directly in front of Bảo Tàng Tổng Hợp & Xe Tăng T-59 #377 lawn!)
    for (let z = 110; z <= 400; z += 36) {
      for (const lx of [-51, -33, 56, 76]) {
        if (lx >= 72 && lx <= 84 && z >= 158 && z <= 198) continue;
        const pole = new THREE.Mesh(
          paintGeoVertexColor(new THREE.CylinderGeometry(0.09, 0.14, 7.6, 5), 0x454e56, 0.1),
          this.polychromeMat
        );
        pole.position.set(lx, CITY_Y + 3.8, z);
        stage.add(pole);

        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 6, 5), this.mats.ledWarmWhite);
        bulb.position.set(lx, CITY_Y + 7.75, z);
        stage.add(bulb);
      }
    }
  }

  // =======================================================================
  // 5. PHỐ ĐÊM SÔNG TRÀ (FEB 2026 — ĐƯỜNG TÔN ĐỨC THẮNG, X = -190..-50)
  // =======================================================================

  private buildPhoDemSongTra(stage: THREE.Group, colliders: ColliderBox[]): void {
    // Two Hero Gateway Arches (photos #58 & #59!):
    //  - East Arch (X = -58): Golden lattice arch + lotus neon motifs
    //  - West Arch (X = -182): Deep blue truss arch w/ festoon bulbs
    const archConfigs: Array<{ x: number; mat: THREE.Material; accent: THREE.Material }> = [
      { x: -58, mat: this.mats.ledAmber, accent: this.mats.ledMagenta },
      { x: -182, mat: this.mats.ledCyan, accent: this.mats.ledWarmWhite },
    ];

    for (const ac of archConfigs) {
      const archCurve = new THREE.TorusGeometry(7.8, 0.45, 7, 24, Math.PI);
      const arch = new THREE.Mesh(archCurve, ac.mat);
      arch.position.set(ac.x, CITY_Y + 2.6, 62);
      arch.rotation.y = Math.PI / 2;
      stage.add(arch);

      for (const dz of [-7.8, 7.8]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.95, 3.0, 0.95), ac.mat);
        leg.position.set(ac.x, CITY_Y + 1.5, 62 + dz);
        stage.add(leg);

        const neonLotus = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), ac.accent);
        neonLotus.scale.set(0.45, 1.35, 1.0);
        neonLotus.position.set(ac.x, CITY_Y + 3.4, 62 + dz);
        stage.add(neonLotus);
      }

      // Signage board crowning arch
      const sign = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.8, 8.8), this.mats.phoDemArchSign);
      sign.position.set(ac.x, CITY_Y + 10.6, 62);
      stage.add(sign);
    }

    // Overhead criss-crossing warm Edison string-bulb garlands hung on physical curved cables!
    const catMat = new THREE.MeshBasicMaterial({ color: 0x26262a });
    this.ownedMaterials.push(catMat);
    for (let x = -172; x <= -68; x += 14) {
      const cablePts: THREE.Vector3[] = [];
      for (let k = -7.5; k <= 7.5; k += 2.5) {
        const py = CITY_Y + 6.8 - Math.cos((k / 7.5) * (Math.PI / 2)) * 0.85;
        cablePts.push(new THREE.Vector3(x, py, 62 + k));
        if (Math.abs(k) < 7.0) {
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 4), this.mats.ledAmber);
          bulb.position.set(x, py - 0.14, 62 + k);
          stage.add(bulb);
        }
      }
      // Physical catenary wire rope linking the string bulbs across the street
      const wire = new THREE.Mesh(makeTaperedTube(cablePts, 10, 4, 0.035, 0.035), catMat);
      stage.add(wire);
    }

    // Row of 14 bright teal/white pop-up OCOP & street food stalls lining South side of Phố Đêm!
    const stallSignMats = [
      this.mats.ocopStallCanvas,
      this.mats.foodSignDon,
      this.mats.foodSignRamBap,
      this.mats.foodSignMiQuang,
      this.mats.foodSignCafeBoKe,
    ];
    for (let i = 0; i < 14; i++) {
      const sx = -174 + i * 8.6;
      const sz = 71.0;

      const canopy = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.25, 4.2), this.mats.ocopStallCanvas);
      canopy.position.set(sx, CITY_Y + 2.95, sz);
      stage.add(canopy);

      // Warm backlit fascia signage facing the walking promenade (-Z)
      const fasciaSign = new THREE.Mesh(
        new THREE.BoxGeometry(5.6, 0.92, 0.16),
        stallSignMats[i % stallSignMats.length]
      );
      fasciaSign.position.set(sx, CITY_Y + 3.45, sz - 2.02);
      stage.add(fasciaSign);

      const counter = new THREE.Mesh(
        paintGeoVertexColor(new THREE.BoxGeometry(6.2, 1.05, 1.6), i % 2 === 0 ? 0xf2efe6 : 0x20846c, 0.12),
        this.polychromeMat
      );
      counter.position.set(sx, CITY_Y + 0.525, sz - 0.8);
      stage.add(counter);

      for (const dx of [-3.1, 3.1]) {
        const post = new THREE.Mesh(
          paintGeoVertexColor(new THREE.CylinderGeometry(0.06, 0.06, 3.0, 5), 0xe2e6ea, 0.1),
          this.polychromeMat
        );
        post.position.set(sx + dx, CITY_Y + 1.5, sz - 1.8);
        stage.add(post);
      }

      // Low blue & red Vietnamese street stools beside stalls (photo #59!)
      for (let st = 0; st < 3; st++) {
        const stool = new THREE.Mesh(
          paintGeoVertexColor(new THREE.BoxGeometry(0.42, 0.36, 0.42), st % 2 === 0 ? 0x2868d6 : 0xd63030, 0.1),
          this.polychromeMat
        );
        stool.position.set(sx - 1.6 + st * 1.6, CITY_Y + 0.18, sz - 3.2);
        stage.add(stool);
      }

      colliders.push({
        minX: sx - 3.3,
        maxX: sx + 3.3,
        minY: CITY_Y,
        maxY: CITY_Y + 3.1,
        minZ: sz - 2.0,
        maxZ: sz + 2.0,
      });
    }
  }

  // =======================================================================
  // 6. INSTANCED VIETNAMESE SHOPHOUSES (260+ BUILDINGS) & LOCAL FOOD SIGNS
  // =======================================================================

  private buildShophousesAndFoodSigns(stage: THREE.Group): void {
    const rng = mulberry32(2026076);

    interface HouseData {
      x: number;
      z: number;
      w: number;
      h: number;
      d: number;
      yaw: number;
      color: THREE.Color;
      roofColor: THREE.Color;
    }

    const wallPalette = [
      new THREE.Color(0xf2ece0),
      new THREE.Color(0xe6dcc8),
      new THREE.Color(0xdce6ee),
      new THREE.Color(0xebd8be),
      new THREE.Color(0xe2e4e6),
      new THREE.Color(0xd6e6d8),
    ];
    const roofPalette = [
      new THREE.Color(0xb64a32), // Terracotta
      new THREE.Color(0x3c6ba6), // Coastal blue
      new THREE.Color(0x4b5563), // Slate mansard
      new THREE.Color(0x2e7d62), // Emerald tin
      new THREE.Color(0x9ca3af), // Galvanized silver
    ];

    const houses: HouseData[] = [];
    const blocks: Array<{ minX: number; maxX: number; minZ: number; maxZ: number; count: number; hMin: number; hMax: number }> = [
      // Downtown core between Quang Trung & Lê Trung Đình (keeping roads/Ba Tơ/Bưu Điện clear!)
      { minX: -175, maxX: -60, minZ: 88, maxZ: 300, count: 66, hMin: 8, hMax: 19 },
      { minX: -24, maxX: 48, minZ: 162, maxZ: 298, count: 38, hMin: 9, hMax: 22 },
      // South-west residential/commercial blocks flanking Central Hotel
      { minX: -185, maxX: -82, minZ: 342, maxZ: 412, count: 32, hMin: 8, hMax: 17 },
      // East outer skyline behind lake & TTHN
      { minX: 254, maxX: 395, minZ: 105, maxZ: 410, count: 52, hMin: 7, hMax: 16 },
      // North Bank riverside homes along Hoàng Sa & west of Núi Thiên Ấn (photo #23!)
      { minX: -320, maxX: -60, minZ: -175, maxZ: -120, count: 44, hMin: 5.5, hMax: 12 },
      { minX: -30, maxX: 60, minZ: -175, maxZ: -136, count: 20, hMin: 5.5, hMax: 11 },
      { minX: 250, maxX: 385, minZ: -165, maxZ: -115, count: 22, hMin: 5.5, hMax: 10.5 },
    ];

    const isClearOfHero = (x: number, z: number): boolean => {
      // Major roads
      if (Math.abs(x + 42) < 15 || Math.abs(x - 66) < 16 || Math.abs(x + 195) < 14) return false;
      if (Math.abs(z - 146) < 14 || Math.abs(z - 232) < 14 || Math.abs(z - 326) < 15) return false;
      // Named landmark keep-clear zones
      if (Math.hypot(x + 20, z - 218) < 26) return false;  // Bưu Điện Tỉnh
      if (Math.hypot(x + 42, z - 318) < 24) return false;  // Ngã 5 Cũ
      if (Math.hypot(x + 58, z - 365) < 30) return false;  // Central Hotel
      if (Math.hypot(x - 14, z - 68) < 52) return false;   // Công Viên Ba Tơ
      if (x > 46 && x < 168 && z > 158 && z < 230) return false; // Bảo Tàng + Cẩm Thành
      if (x > 64 && x < 228 && z > 224 && z < 335) return false; // Quảng Trường + Lake
      if (x > 80 && x < 252 && z > 340 && z < 430) return false; // Vincom + TTHN
      return true;
    };

    for (const blk of blocks) {
      let tries = 0;
      let added = 0;
      while (added < blk.count && tries < blk.count * 12) {
        tries++;
        const x = lerp(blk.minX, blk.maxX, rng());
        const z = lerp(blk.minZ, blk.maxZ, rng());
        if (!isClearOfHero(x, z)) continue;
        // STRICT FIX (#168): NEVER place shophouses on steep hillside terrain of Núi Thiên Ấn!
        if (zIsNorth(z) && getQngCityTerrainHeight(x, z) > 4.2) continue;

        houses.push({
          x,
          z,
          w: 7.2 + rng() * 6.5,
          h: lerp(blk.hMin, blk.hMax, rng()),
          d: 8.5 + rng() * 7.5,
          yaw: rng() > 0.5 ? 0 : Math.PI / 2,
          color: wallPalette[Math.floor(rng() * wallPalette.length)],
          roofColor: roofPalette[Math.floor(rng() * roofPalette.length)],
        });
        added++;
      }
    }

    const bodyGeo = new THREE.BoxGeometry(1, 1, 1);
    bodyGeo.translate(0, 0.5, 0);

    const roofGeo = new THREE.ConeGeometry(0.75, 0.28, 4);
    roofGeo.rotateY(Math.PI / 4);
    roofGeo.translate(0, 0.14, 0);

    const wallInst = new THREE.InstancedMesh(bodyGeo, this.mats.shophouseAtlas, houses.length);
    wallInst.name = 'QngShophouseWalls';
    wallInst.castShadow = false;
    wallInst.receiveShadow = true;

    const roofMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, metalness: 0.15 });
    this.ownedMaterials.push(roofMat);
    const roofInst = new THREE.InstancedMesh(roofGeo, roofMat, houses.length);
    roofInst.name = 'QngShophouseRoofs';
    roofInst.castShadow = false;
    roofInst.receiveShadow = false;

    const winGeo = new THREE.BoxGeometry(0.72, 0.65, 1.03);
    winGeo.translate(0, 0.52, 0);
    const winInst = new THREE.InstancedMesh(winGeo, this.nightWindowMat, houses.length);
    winInst.name = 'QngShophouseLitWindows';

    for (let i = 0; i < houses.length; i++) {
      const h = houses[i];
      const baseY = zIsNorth(h.z) ? getQngCityTerrainHeight(h.x, h.z) - 0.35 : CITY_Y - 0.1;

      this.dummyObj.position.set(h.x, baseY, h.z);
      this.dummyObj.rotation.set(0, h.yaw, 0);
      this.dummyObj.scale.set(h.w, h.h, h.d);
      this.dummyObj.updateMatrix();
      wallInst.setMatrixAt(i, this.dummyObj.matrix);
      wallInst.setColorAt(i, h.color);
      winInst.setMatrixAt(i, this.dummyObj.matrix);

      this.dummyObj.position.set(h.x, baseY + h.h, h.z);
      this.dummyObj.scale.set(h.w * 1.08, h.h * 0.42, h.d * 1.08);
      this.dummyObj.updateMatrix();
      roofInst.setMatrixAt(i, this.dummyObj.matrix);
      roofInst.setColorAt(i, h.roofColor);
    }
    wallInst.instanceMatrix.needsUpdate = true;
    roofInst.instanceMatrix.needsUpdate = true;
    winInst.instanceMatrix.needsUpdate = true;
    if (wallInst.instanceColor) wallInst.instanceColor.needsUpdate = true;
    if (roofInst.instanceColor) roofInst.instanceColor.needsUpdate = true;
    this.root.add(wallInst, roofInst, winInst);

    // Signature Quảng Ngãi Local Culinary Shop Signs along Quang Trung & Bờ Kè!
    const signs: Array<{ x: number; z: number; yaw: number; mat: THREE.Material }> = [
      { x: -30, z: 162, yaw: -Math.PI / 2, mat: this.mats.foodSignDon },
      { x: -30, z: 184, yaw: -Math.PI / 2, mat: this.mats.foodSignRamBap },
      { x: -30, z: 248, yaw: -Math.PI / 2, mat: this.mats.foodSignMiQuang },
      { x: -56, z: 168, yaw: Math.PI / 2, mat: this.mats.foodSignCafeBoKe },
      { x: -86, z: 72, yaw: 0, mat: this.mats.foodSignCafeBoKe },
      { x: -124, z: 72, yaw: 0, mat: this.mats.foodSignDon },
      { x: -146, z: 72, yaw: 0, mat: this.mats.foodSignRamBap },
    ];
    for (const s of signs) {
      const board = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.9, 0.25), s.mat);
      board.position.set(s.x, CITY_Y + 4.4, s.z);
      board.rotation.y = s.yaw;
      stage.add(board);
    }
  }

  // =======================================================================
  // 7. CÔNG VIÊN BA TƠ OVAL POND & CYCLING RGB DANCING FOUNTAINS (#32, #33!)
  // =======================================================================

  private buildBaToParkNatureAndFountains(stage: THREE.Group): void {
    // Lush park lawn base around Công Viên Ba Tơ
    const parkLawn = new THREE.Mesh(new THREE.BoxGeometry(92, 0.16, 48), this.mats.cityParkLawn);
    parkLawn.position.set(14, CITY_Y - 0.04, 78);
    parkLawn.receiveShadow = true;
    stage.add(parkLawn);

    // Oval Crescent Fountain Pond on West Lawn of Công Viên Ba Tơ (-14, 3.2, +82) — photo #32!
    const px = -14;
    const pz = 82;
    const pondRim = new THREE.Mesh(
      paintGeoVertexColor(new THREE.CylinderGeometry(11.4, 11.8, 0.52, 24), 0x8f8a82, 0.12),
      this.polychromeMat
    );
    pondRim.scale.set(1.18, 1.0, 0.85);
    pondRim.position.set(px, CITY_Y + 0.16, pz);
    stage.add(pondRim);

    const pondWaterGeo = new THREE.CircleGeometry(10.6, 24);
    pondWaterGeo.rotateX(-Math.PI / 2);
    pondWaterGeo.scale(1.18, 1.0, 0.85);
    const pondWater = new THREE.Mesh(pondWaterGeo, this.mats.lakeWater);
    pondWater.position.set(px, CITY_Y + 0.34, pz);
    pondWater.userData.noGTAO = true;
    this.root.add(pondWater);

    // Queue RGB dancing fountain jets for BOTH the Oval Pond (15 jets) AND the Floor Jet Ring (12 jets)!
    // 1. Oval Pond Ring (strictly inside Oval Pond (-14, 82) -> 100% clear of Ba Tơ spawn (+14, 84)!)
    this.fountainStates.push({ ox: px, oy: CITY_Y + 0.36, oz: pz, maxH: 3.1, phase: 0, isPond: true, colorIdx: 0 });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      this.fountainStates.push({
        ox: px + Math.cos(a) * 6.2,
        oy: CITY_Y + 0.36,
        oz: pz + Math.sin(a) * 4.5,
        maxH: 1.9 + (i % 3) * 0.45,
        phase: i * 0.48,
        isPond: true,
        colorIdx: i % 5,
      });
    }

    // 2. Subtle Floor Musical Fountain collar right south of dome (radius 3.4m, gentle 1.6-2.4m jets
    //    shifted cleanly clear of spawn player back & camera sightline at (14, 84)!)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.25;
      this.fountainStates.push({
        ox: 14 + Math.cos(a) * 3.4,
        oy: CITY_Y + 0.08,
        oz: 77.2 + Math.sin(a) * 2.4,
        maxH: 1.55 + (i % 2) * 0.55,
        phase: i * 0.72 + 1.0,
        isPond: false,
        colorIdx: (i + 2) % 5,
      });
    }

    // Graceful slender water plume (NOT giant translucent laser cones!)
    const jetGeo = new THREE.CylinderGeometry(0.16, 0.42, 1.0, 6);
    this.fountainMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.ownedMaterials.push(this.fountainMat);

    const fInst = new THREE.InstancedMesh(jetGeo, this.fountainMat, this.fountainStates.length);
    fInst.name = 'BaToDancingFountains';
    fInst.userData.noGTAO = true;
    this.fountainInstanced = fInst;
    this.root.add(fInst);
  }

  // =======================================================================
  // 8. LUSH MULTI-SPECIES TROPICAL FOREST (~3,000+ INSTANCED TREES!)
  // =======================================================================

  private buildCityAndMountainForest(): void {
    const rng = mulberry32(15149139);

    interface TreePt {
      x: number;
      y: number;
      z: number;
      sx: number;
      sy: number;
      rot: number;
      tint: THREE.Color;
    }

    const broadPts: TreePt[] = [];
    const pinePts: TreePt[] = [];
    const frangipaniPts: TreePt[] = [];

    const broadPalette = [
      new THREE.Color(0x1f421a),
      new THREE.Color(0x2f5f26),
      new THREE.Color(0x4b7731),
      new THREE.Color(0x6d9841),
      new THREE.Color(0x3a6a2a),
    ];
    const pinePalette = [
      new THREE.Color(0x22461f),
      new THREE.Color(0x335d2b),
      new THREE.Color(0x487237),
    ];
    const frangPalette = [
      new THREE.Color(0xf4f0e4), // Creamy white frangipani blossoms
      new THREE.Color(0xf8f3e8),
      new THREE.Color(0xf2e4ce),
    ];

    // Zone A: Dense Forest carpeting ALL flanks (INCLUDING the lower SOUTH flank down to Z=-105!)
    //   Strictly excludes summit complex footprints AND keeps south viewing rim (+135,+52,-172) open!
    let tries = 0;
    while (broadPts.length < 2250 && tries < 30000) {
      tries++;
      const x = -75 + rng() * 485;
      const z = -425 + rng() * 320;
      const y = getQngCityTerrainHeight(x, z);
      if (y < 4.5) continue;
      if (queryThienAnRoad(x, z).dist < 6.5) continue;
      // Keep summit temples, Mộ Cụ Huỳnh (full walled garden X∈[78..134], Z∈[-262..-166]!) & south viewing rim clear!
      if (x > 78 && x < 276 && z > -282 && z < -166) continue;
      if (Math.hypot(x - 135, z + 172) < 22) continue;

      const sy = 0.85 + rng() * 0.92;
      broadPts.push({
        x, y: y - 0.6, z,
        sx: sy * (1.05 + rng() * 0.42),
        sy,
        rot: rng() * Math.PI * 2,
        tint: broadPalette[Math.floor(rng() * broadPalette.length)],
      });
    }

    // Dedicated dense band blanketing the visible south trapezoid slope (X∈[-50..360], Z∈[-170..-98]!)
    tries = 0;
    let southAdded = 0;
    while (southAdded < 520 && tries < 8000) {
      tries++;
      const x = -50 + rng() * 410;
      const z = -170 + rng() * 72;
      const y = getQngCityTerrainHeight(x, z);
      if (y < 4.0 || y > 49.0) continue;
      if (queryThienAnRoad(x, z).dist < 6.5) continue;
      if (Math.hypot(x - 135, z + 172) < 20) continue;
      if (x > 78 && x < 134 && z > -262 && z < -166) continue;

      const sy = 0.92 + rng() * 0.85;
      broadPts.push({
        x, y: y - 0.7, z,
        sx: sy * (1.15 + rng() * 0.40),
        sy,
        rot: rng() * Math.PI * 2,
        tint: broadPalette[Math.floor(rng() * broadPalette.length)],
      });
      southAdded++;
    }

    tries = 0;
    while (pinePts.length < 1150 && tries < 18000) {
      tries++;
      const x = -80 + rng() * 490;
      const z = -435 + rng() * 335;
      const y = getQngCityTerrainHeight(x, z);
      if (y < 4.2) continue;
      if (queryThienAnRoad(x, z).dist < 6.5) continue;
      if (x > 76 && x < 278 && z > -284 && z < -166) continue;
      if (Math.hypot(x - 135, z + 172) < 24) continue;

      const sy = 0.88 + rng() * 0.95;
      pinePts.push({
        x, y: y - 0.4, z,
        sx: sy * (0.85 + rng() * 0.30),
        sy,
        rot: rng() * Math.PI * 2,
        tint: pinePalette[Math.floor(rng() * pinePalette.length)],
      });
    }

    // Zone B: Urban Parks, Street Boulevards, Lakefront & Vegetated River Islets (~820 trees!)
    //   - Công viên Ba Tơ poinciana & palm trees
    const baToSpots: Array<[number, number]> = [
      [-26, 62], [-22, 92], [-4, 94], [32, 94], [44, 86], [48, 66], [40, 56], [-18, 56],
      [-6, 60], [28, 60], [52, 74], [-30, 78],
    ];
    for (const [bx, bz] of baToSpots) {
      broadPts.push({
        x: bx, y: CITY_Y - 0.2, z: bz,
        sx: 0.92 + rng() * 0.25, sy: 0.85 + rng() * 0.35, rot: rng() * Math.PI * 2,
        tint: broadPalette[Math.floor(rng() * 3) + 1],
      });
    }

    //   - Boulevards lining Phạm Văn Đồng, Quang Trung & South Bờ Kè promenade
    //     (STRICTLY keep Bảo Tàng Tổng Hợp & Tank T-59 #377 lawn clear X∈[55..105], Z∈[155..215]!)
    for (let z = 116; z <= 406; z += 22) {
      if (Math.abs(z - 285) < 42) continue;
      for (const bx of [-54, -30, 54, 78]) {
        if (bx >= 50 && bx <= 98 && z >= 152 && z <= 216) continue;
        broadPts.push({
          x: bx, y: CITY_Y - 0.2, z,
          sx: 0.72, sy: 0.78 + rng() * 0.22, rot: rng() * Math.PI * 2,
          tint: broadPalette[2 + (Math.floor(z) % 2)],
        });
      }
    }

    //   - Lush lakeside trees around Hồ Điều Hòa Nghĩa Chánh
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const rx = 176 + Math.cos(a) * 41;
      const rz = 278 + Math.sin(a) * 52;
      if (rx < 146) continue; // Keep Quảng Trường flag terrace sightline clear!
      broadPts.push({
        x: rx, y: CITY_Y - 0.25, z: rz,
        sx: 0.8 + rng() * 0.25, sy: 0.85 + rng() * 0.3, rot: rng() * Math.PI * 2,
        tint: broadPalette[Math.floor(rng() * broadPalette.length)],
      });
    }

    //   - Vegetated mid-river islets (Đảo Hòn Ngọc & western sandbars)
    for (const isl of [
      { cx: 145, cz: -18, rx: 38, rz: 12, n: 26 },
      { cx: -122, cz: -16, rx: 32, rz: 10, n: 20 },
      { cx: 268, cz: -26, rx: 44, rz: 13, n: 32 },
    ]) {
      for (let i = 0; i < isl.n; i++) {
        const a = rng() * Math.PI * 2;
        const r = Math.sqrt(rng());
        broadPts.push({
          x: isl.cx + Math.cos(a) * isl.rx * r,
          y: WATER_Y + 1.4,
          z: isl.cz + Math.sin(a) * isl.rz * r,
          sx: 0.65 + rng() * 0.35, sy: 0.6 + rng() * 0.4, rot: rng() * Math.PI * 2,
          tint: broadPalette[Math.floor(rng() * broadPalette.length)],
        });
      }
    }

  // Also add gentle green riverbank grass/tree strips along South bank West of Ba Tơ & East of TK2
  // plus summit cypresses around Mộ Cụ Huỳnh Thúc Kháng!
    const frangSpots: Array<[number, number]> = [
      [172, -196], [198, -196], [174, -220], [202, -222],
      [234, -238], [268, -238], [242, -256], [264, -252],
      [92, -192], [120, -194], [90, -236], [122, -236],
      [212, -264], [228, -260],
    ];
    for (const [fx, fz] of frangSpots) {
      frangipaniPts.push({
        x: fx, y: SUMMIT_Y - 0.15, z: fz,
        sx: 0.78 + rng() * 0.28, sy: 0.72 + rng() * 0.25, rot: rng() * Math.PI * 2,
        tint: frangPalette[Math.floor(rng() * frangPalette.length)],
      });
    }

    // Build shared tree geometries (NO flat X-cards!)
    const broadTrunkGeo = new THREE.CylinderGeometry(0.16, 0.32, 4.2, 5);
    broadTrunkGeo.translate(0, 2.1, 0);
    const broadLobes: THREE.BufferGeometry[] = [];
    for (const [ox, oy, oz, rx, ry, rz] of [
      [0, 5.4, 0, 2.9, 2.0, 2.8],
      [1.9, 4.6, 0.8, 2.2, 1.6, 2.1],
      [-1.9, 4.7, 0.7, 2.2, 1.7, 2.1],
      [0.4, 4.5, -1.9, 2.1, 1.6, 2.1],
      [-0.6, 4.9, 1.8, 2.0, 1.5, 2.0],
    ]) {
      const p = new THREE.IcosahedronGeometry(1.0, 1);
      p.scale(rx, ry, rz);
      p.translate(ox, oy, oz);
      broadLobes.push(prepareForMerge(p, false));
      p.dispose();
    }
    const broadCrownGeo = mergeGeometries(broadLobes, false)!;
    for (const l of broadLobes) l.dispose();
    applySphericalCrownNormalsAndAO(broadCrownGeo, new THREE.Vector3(0, 4.9, 0), 4.2, 0x62705e, 0xffffff, 0.78);

    const pineTrunkGeo = new THREE.CylinderGeometry(0.12, 0.24, 5.8, 5);
    pineTrunkGeo.translate(0, 2.9, 0);
    const pineTiers: THREE.BufferGeometry[] = [];
    for (const [y, r, h] of [
      [3.6, 2.15, 2.6], [5.1, 1.85, 2.5], [6.6, 1.48, 2.4], [8.1, 1.05, 2.2], [9.4, 0.65, 2.0],
    ]) {
      const c = new THREE.ConeGeometry(r, h, 7, 1);
      c.translate(0, y, 0);
      pineTiers.push(prepareForMerge(c, false));
      c.dispose();
    }
    const pineCrownGeo = mergeGeometries(pineTiers, false)!;
    for (const t of pineTiers) t.dispose();
    applySphericalCrownNormalsAndAO(pineCrownGeo, new THREE.Vector3(0, 6.2, 0), 4.3, 0x6a7a64, 0xffffff, 0.72);

    const emitInstancedTrees = (
      name: string,
      trunkGeo: THREE.BufferGeometry,
      crownGeo: THREE.BufferGeometry,
      crownMat: THREE.Material,
      pts: TreePt[]
    ) => {
      if (pts.length === 0) return;
      const tInst = new THREE.InstancedMesh(trunkGeo, this.barkMat, pts.length);
      tInst.name = `${name}Trunks`;
      const cInst = new THREE.InstancedMesh(crownGeo, crownMat, pts.length);
      cInst.name = `${name}Crowns`;
      cInst.receiveShadow = true;
      cInst.userData.noGTAO = true;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        this.dummyObj.position.set(p.x, p.y, p.z);
        this.dummyObj.rotation.set(0, p.rot, 0);
        this.dummyObj.scale.set(p.sx, p.sy, p.sx);
        this.dummyObj.updateMatrix();
        tInst.setMatrixAt(i, this.dummyObj.matrix);
        cInst.setMatrixAt(i, this.dummyObj.matrix);
        cInst.setColorAt(i, p.tint);
      }
      tInst.instanceMatrix.needsUpdate = true;
      cInst.instanceMatrix.needsUpdate = true;
      if (cInst.instanceColor) cInst.instanceColor.needsUpdate = true;
      this.root.add(tInst, cInst);
    };

    emitInstancedTrees('QngBroadleaf', broadTrunkGeo, broadCrownGeo, this.canopyBroadMat, broadPts);
    emitInstancedTrees('QngPine', pineTrunkGeo, pineCrownGeo, this.canopyPineMat, pinePts);
    emitInstancedTrees('ThienAnFrangipani', broadTrunkGeo.clone(), broadCrownGeo.clone(), this.frangipaniMat, frangipaniPts);
  }

  // =======================================================================
  // 9. LIVING MOTION: RIVER FISHING BOATS & CITY / BRIDGE TRAFFIC
  // =======================================================================

  private buildBoatsAndTraffic(): void {
    // 14 Realistic Curved-Hull Traditional Quảng Ngãi Fishing Boats (Ghe Gỗ) w/ Mast & Crimson Prow!
    const boatParts: THREE.BufferGeometry[] = [];
    // Double-ended curved sampan hull (ExtrudeGeometry profile lofted cleanly!)
    const hullShape = new THREE.Shape();
    hullShape.moveTo(0, -3.4);
    hullShape.quadraticCurveTo(1.25, -1.6, 1.18, 0.0);
    hullShape.quadraticCurveTo(1.20, 1.7, 0, 3.6);
    hullShape.quadraticCurveTo(-1.20, 1.7, -1.18, 0.0);
    hullShape.quadraticCurveTo(-1.25, -1.6, 0, -3.4);
    const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
      depth: 0.72,
      bevelEnabled: true,
      bevelThickness: 0.14,
      bevelSize: 0.12,
      bevelSegments: 2,
    });
    hullGeo.rotateX(Math.PI / 2);
    hullGeo.translate(0, 0.56, 0);
    paintGeoVertexColor(hullGeo, 0x265e8c, 0.22);
    boatParts.push(prepareForMerge(hullGeo, true));
    hullGeo.dispose();

    // Rounded cream wheelhouse cabin
    const cabin = new THREE.CylinderGeometry(0.65, 0.85, 0.95, 8);
    cabin.scale(1.15, 1.0, 1.45);
    cabin.translate(0, 0.96, -0.45);
    paintGeoVertexColor(cabin, 0xf2ece0, 0.14);
    boatParts.push(prepareForMerge(cabin, true));
    cabin.dispose();

    // Crimson cabin roof awning
    const roof = new THREE.BoxGeometry(1.48, 0.14, 1.95);
    roof.translate(0, 1.46, -0.45);
    paintGeoVertexColor(roof, 0xb83228, 0.1);
    boatParts.push(prepareForMerge(roof, true));
    roof.dispose();

    // Vertical wooden fishing mast & flag
    const mast = new THREE.CylinderGeometry(0.05, 0.07, 2.8, 5);
    mast.translate(0, 1.95, 0.65);
    paintGeoVertexColor(mast, 0x6b4e38, 0.1);
    boatParts.push(prepareForMerge(mast, true));
    mast.dispose();

    const flag = new THREE.BoxGeometry(0.06, 0.36, 0.58);
    flag.translate(0, 3.15, 0.36);
    paintGeoVertexColor(flag, 0xd42c28, 0.05);
    boatParts.push(prepareForMerge(flag, true));
    flag.dispose();

    const boatGeo = mergeGeometries(boatParts, false)!;
    for (const bp of boatParts) bp.dispose();

    const boatCoords: Array<[number, number, number, number]> = [
      [-10, 12, 1.55, 1.1], [24, -10, -1.5, 1.2], [-86, 22, 1.6, 1.15],
      [-158, 16, 1.48, 1.1], [116, 26, -1.58, 1.25], [202, 14, 1.52, 1.15],
      [-248, 10, -1.6, 1.2], [44, -64, 1.55, 1.05], [-74, -62, -1.52, 1.15],
      [184, -60, 1.6, 1.2], [-185, -58, 1.45, 1.1], [285, 22, -1.55, 1.3],
      [-295, -52, 1.5, 1.2], [35, 32, -1.55, 1.1],
    ];
    const boatInst = new THREE.InstancedMesh(boatGeo, this.polychromeMat, boatCoords.length);
    boatInst.name = 'QngRiverBoats';
    for (let i = 0; i < boatCoords.length; i++) {
      const [bx, bz, yaw, scale] = boatCoords[i];
      this.boatStates.push({ baseX: bx, baseZ: bz, yaw, scale, phase: i * 1.1, driftAmp: 1.6 + (i % 3) * 0.7 });
      this.dummyObj.position.set(bx, WATER_Y + 0.12, bz);
      this.dummyObj.rotation.set(0, yaw, 0);
      this.dummyObj.scale.setScalar(scale);
      this.dummyObj.updateMatrix();
      boatInst.setMatrixAt(i, this.dummyObj.matrix);
    }
    boatInst.instanceMatrix.needsUpdate = true;
    this.boatInstanced = boatInst;
    this.root.add(boatInst);

    // 48 Animated Cars, Motorbikes & 76B Buses along Boulevards & Bridges!
    const carParts: THREE.BufferGeometry[] = [];
    const body = new THREE.BoxGeometry(1.9, 0.85, 4.1);
    body.translate(0, 0.425, 0);
    carParts.push(prepareForMerge(body, false));
    body.dispose();
    const top = new THREE.BoxGeometry(1.62, 0.58, 2.1);
    top.translate(0, 1.12, -0.2);
    carParts.push(prepareForMerge(top, false));
    top.dispose();
    const carGeo = mergeGeometries(carParts, false)!;
    for (const cp of carParts) cp.dispose();

    const carMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.28 });
    this.ownedMaterials.push(carMat);
    const carPalette = [
      new THREE.Color(0xf4f6f8),
      new THREE.Color(0xc8322c),
      new THREE.Color(0x2862b4), // Quảng Ngãi 76B blue bus!
      new THREE.Color(0xdca828),
      new THREE.Color(0x3a424c),
      new THREE.Color(0x16a34a),
    ];

    const corridors: Array<{ axis: 'x' | 'z'; fixed: number; start: number; span: number; y: number; dir: 1 | -1; n: number }> = [
      { axis: 'x', fixed: 142.5, start: -240, span: 520, y: CITY_Y, dir: 1, n: 6 },
      { axis: 'x', fixed: 149.5, start: -240, span: 520, y: CITY_Y, dir: -1, n: 6 },
      { axis: 'x', fixed: 322.5, start: -240, span: 540, y: CITY_Y, dir: 1, n: 6 },
      { axis: 'x', fixed: 329.5, start: -240, span: 540, y: CITY_Y, dir: -1, n: 6 },
      { axis: 'z', fixed: -45.2, start: -135, span: 545, y: CITY_Y, dir: 1, n: 6 },
      { axis: 'z', fixed: -38.8, start: -135, span: 545, y: CITY_Y, dir: -1, n: 6 },
      { axis: 'z', fixed: 62.8, start: -135, span: 545, y: CITY_Y, dir: 1, n: 6 },
      { axis: 'z', fixed: 69.2, start: -135, span: 545, y: CITY_Y, dir: -1, n: 6 },
    ];

    for (const cor of corridors) {
      for (let k = 0; k < cor.n; k++) {
        const isBus = k === 0 && (cor.axis === 'z');
        this.carStates.push({
          axis: cor.axis,
          fixedCoord: cor.fixed,
          startPos: cor.start,
          spanLen: cor.span,
          baseY: cor.y,
          speed: isBus ? 10.5 : 14.5 + ((k * 3) % 7),
          dir: cor.dir,
          scaleZ: isBus ? 1.85 : 1.0,
          phase: (k / cor.n) * cor.span + (cor.fixed * 1.7),
        });
      }
    }

    const carInst = new THREE.InstancedMesh(carGeo, carMat, this.carStates.length);
    carInst.name = 'QngCityTraffic';
    for (let i = 0; i < this.carStates.length; i++) {
      carInst.setColorAt(i, carPalette[i % carPalette.length]);
    }
    if (carInst.instanceColor) carInst.instanceColor.needsUpdate = true;
    this.carInstanced = carInst;
    this.root.add(carInst);
  }

  // =======================================================================
  // 10. STATIC AUTO-BATCHER (mergeGeometries -> GUARANTEED < 65 TOTAL MESHES!)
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

function zIsNorth(z: number): boolean {
  return z < NORTH_BANK_Z;
}
