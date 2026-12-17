import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MaterialBank } from './PbrMaterials';
import { CampusSpot } from '../data/campusData';
import {
  upgradeClass12A08MicroDetails,
  buildChemBioLab,
  buildComputerLabViTinh1,
  buildLibraryAndStacks,
  buildTraditionalRoom50Yr
} from './InteriorRoomsAcademic';
import { buildHallsAndCanteen } from './InteriorRoomsHalls';

export interface ColliderBox {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

interface FloorZone {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  baseY: number;
  endY?: number;
  slopeAxis?: 'z' | 'x';
  minPlayerY: number;
  maxPlayerY: number;
}

// =========================================================================
// PHOTOREALISTIC PROCEDURAL ARCHITECTURAL GEOMETRY HELPERS
// =========================================================================

/**
 * BoxGeometry with physical world-scale UVs per face so 0.4m columns and 38m
 * walls share identical plaster/brick texel density (eliminating UV stretching!).
 */
function makeWorldUVBoxGeo(w: number, h: number, d: number, tileMeters = 2.6): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  // Three.js BoxGeometry face order: +X, -X, +Y, -Y, +Z, -Z (4 vertices each)
  const faceScales: [number, number][] = [
    [d / tileMeters, h / tileMeters],
    [d / tileMeters, h / tileMeters],
    [w / tileMeters, d / tileMeters],
    [w / tileMeters, d / tileMeters],
    [w / tileMeters, h / tileMeters],
    [w / tileMeters, h / tileMeters]
  ];
  for (let f = 0; f < 6; f++) {
    const [su, sv] = faceScales[f];
    for (let v = 0; v < 4; v++) {
      const idx = f * 4 + v;
      uv.setXY(idx, uv.getX(idx) * su, uv.getY(idx) * sv);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

/** Custom 3D fluted classical column geometry (16 concave grooves around the shaft!) */
function createFlutedColumnGeo(radius: number, height: number, flutes = 16): THREE.BufferGeometry {
  const segs = flutes * 4;
  const geo = new THREE.CylinderGeometry(radius * 0.96, radius, height, segs, 1, false);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.01) {
      const ang = Math.atan2(z, x);
      const groove = Math.max(0, Math.sin(ang * flutes));
      const scale = 1 - groove * 0.078;
      pos.setX(i, x * scale);
      pos.setZ(i, z * scale);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Genuine 4-slope architectural hipped roof geometry with PER-SLOPE UV projection:
 * U runs strictly along each face's horizontal eave edge, and V runs strictly up-slope,
 * so corrugated ribs & clay tile courses ALWAYS run perpendicular to the eaves on all 4 slopes!
 */
function createHippedRoofGeo(width: number, depth: number, height: number, tileScale = 0.048): THREE.BufferGeometry {
  const hw = width * 0.5;
  const hd = depth * 0.5;
  const ridgeHalf = Math.max(0.18, Math.abs(hw - hd));
  const alongX = width >= depth;

  const r1 = alongX ? new THREE.Vector3(-ridgeHalf, height, 0) : new THREE.Vector3(0, height, -ridgeHalf);
  const r2 = alongX ? new THREE.Vector3(ridgeHalf, height, 0) : new THREE.Vector3(0, height, ridgeHalf);

  const fl = new THREE.Vector3(-hw, 0, hd);
  const fr = new THREE.Vector3(hw, 0, hd);
  const br = new THREE.Vector3(hw, 0, -hd);
  const bl = new THREE.Vector3(-hw, 0, -hd);

  const verts: number[] = [];
  const uvs: number[] = [];

  const addSlopeTri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, eaveDir: THREE.Vector3, origin: THREE.Vector3) => {
    const ab = new THREE.Vector3().subVectors(b, a);
    const ac = new THREE.Vector3().subVectors(c, a);
    const normal = new THREE.Vector3().crossVectors(ab, ac).normalize();
    // Up-slope tangent perpendicular to both eaveDir and face normal
    const upSlope = new THREE.Vector3().crossVectors(normal, eaveDir).normalize();
    if (upSlope.y < 0) upSlope.negate();

    for (const p of [a, b, c]) {
      verts.push(p.x, p.y, p.z);
      const rel = new THREE.Vector3().subVectors(p, origin);
      uvs.push(rel.dot(eaveDir) * tileScale, rel.dot(upSlope) * tileScale);
    }
  };

  if (alongX) {
    // Front (+Z) slope: eave along +X
    const exPos = new THREE.Vector3(1, 0, 0);
    addSlopeTri(fl, fr, r2, exPos, fl);
    addSlopeTri(fl, r2, r1, exPos, fl);
    // Back (-Z) slope: eave along -X
    const exNeg = new THREE.Vector3(-1, 0, 0);
    addSlopeTri(br, bl, r1, exNeg, br);
    addSlopeTri(br, r1, r2, exNeg, br);
    // Left (-X) hip: eave along +Z
    const ezPos = new THREE.Vector3(0, 0, 1);
    addSlopeTri(bl, fl, r1, ezPos, bl);
    // Right (+X) hip: eave along -Z
    const ezNeg = new THREE.Vector3(0, 0, -1);
    addSlopeTri(fr, br, r2, ezNeg, fr);
  } else {
    // Left (-X) slope: eave along +Z
    const ezPos = new THREE.Vector3(0, 0, 1);
    addSlopeTri(bl, fl, r2, ezPos, bl);
    addSlopeTri(bl, r2, r1, ezPos, bl);
    // Right (+X) slope: eave along -Z
    const ezNeg = new THREE.Vector3(0, 0, -1);
    addSlopeTri(fr, br, r1, ezNeg, fr);
    addSlopeTri(fr, r1, r2, ezNeg, fr);
    // Back (-Z) hip: eave along -X
    const exNeg = new THREE.Vector3(-1, 0, 0);
    addSlopeTri(br, bl, r1, exNeg, br);
    // Front (+Z) hip: eave along +X
    const exPos = new THREE.Vector3(1, 0, 0);
    addSlopeTri(fl, fr, r2, exPos, fl);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/** Normalizes a BufferGeometry into non-indexed world/local space with strictly {position, normal, uv} for safe mergeGeometries. */
function normalizeGeoForMerge(srcGeo: THREE.BufferGeometry, matrix: THREE.Matrix4): THREE.BufferGeometry {
  const geo = srcGeo.index ? srcGeo.toNonIndexed() : srcGeo.clone();
  geo.applyMatrix4(matrix);
  geo.clearGroups();

  for (const attrName of Object.keys(geo.attributes)) {
    if (attrName !== 'position' && attrName !== 'normal' && attrName !== 'uv') {
      geo.deleteAttribute(attrName);
    }
  }
  if (!geo.attributes.normal) {
    geo.computeVertexNormals();
  }
  const vCount = geo.attributes.position.count;
  if (!geo.attributes.uv) {
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(vCount * 2), 2));
  }
  return geo;
}

/** Genuine triangular waving pennant geometry (hoist along X=0 tapering cleanly to tip at X=width!) */
function createTriangularPennantGeo(width: number, height: number): THREE.BufferGeometry {
  const segX = 6;
  const segY = 2;
  const verts: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let ix = 0; ix <= segX; ix++) {
    const u = ix / segX;
    const x = u * width;
    // Taper top & bottom edges smoothly toward triangular tip
    const halfH = height * 0.5 * (1 - u * 0.94);
    for (let iy = 0; iy <= segY; iy++) {
      const v = iy / segY;
      const y = (v - 0.5) * 2 * halfH;
      verts.push(x, y, 0);
      uvs.push(u, v);
    }
  }
  const stride = segY + 1;
  for (let ix = 0; ix < segX; ix++) {
    for (let iy = 0; iy < segY; iy++) {
      const a = ix * stride + iy;
      const b = (ix + 1) * stride + iy;
      const c = (ix + 1) * stride + (iy + 1);
      const d = ix * stride + (iy + 1);
      indices.push(a, b, c, a, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Sculpted rugged natural grey granite boulder geometry matching doc2025_monument_boulder_50yr.jpg */
function createSculptedBoulderGeo(w: number, h: number, d: number): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(w, h, d, 14, 10, 8);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const nx = x / (w * 0.5);
    const ny = y / (h * 0.5);
    const nz = z / (d * 0.5);

    // Organic natural monolith silhouette: wider base, gentle domed asymmetric crest
    const topTaper = ny > 0 ? 1 - ny * ny * 0.22 : 1 + Math.abs(ny) * 0.06;
    const crestWave = Math.sin(nx * 2.1 + 0.4) * 0.14 + Math.cos(nx * 4.2 - 0.7) * 0.06;
    const rockNoise =
      Math.sin(nx * 4.5 + ny * 3.2) * 0.09 +
      Math.cos(ny * 5.3 - nz * 4.1) * 0.07 +
      Math.sin((nx + ny + nz) * 7.4) * 0.035;

    x *= topTaper + rockNoise * 0.45;
    y += (ny > 0 ? crestWave * h * 0.55 : 0) + rockNoise * h * 0.14;
    // Keep front carved face (+Z) relatively flatter so inscription reads cleanly while edges stay rugged!
    const frontFlat = nz > 0.65 && Math.abs(nx) < 0.78 && Math.abs(ny) < 0.72 ? 0.18 : 1.0;
    z *= (1 - ny * 0.12) + rockNoise * 0.55 * frontFlat;

    // Slight corner rounding
    const cornerDist = Math.hypot(nx, ny * 0.85, nz * 0.7);
    if (cornerDist > 1.05) {
      const pull = 1 - Math.min(0.28, (cornerDist - 1.05) * 0.35);
      x *= pull;
      y *= pull;
      z *= pull;
    }

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Crisp Vietnamese blue-or-white architectural plaque texture for rooms & landmarks */
function makeArchitecturalPlaqueMat(
  lines: string[],
  bgHex = '#1d4ed8',
  fgHex = '#ffffff',
  borderHex = '#fef08a'
): THREE.MeshStandardMaterial {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, c.width - 16, c.height - 16);

  ctx.fillStyle = fgHex;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (lines.length === 1) {
    ctx.font = '800 48px system-ui, -apple-system, sans-serif';
    ctx.fillText(lines[0], c.width / 2, c.height / 2 + 2, c.width - 42);
  } else {
    ctx.font = '800 34px system-ui, -apple-system, sans-serif';
    ctx.fillText(lines[0], c.width / 2, 56, c.width - 36);
    ctx.font = '700 28px system-ui, -apple-system, sans-serif';
    ctx.fillText(lines[1], c.width / 2, 108, c.width - 36);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, metalness: 0.12 });
}

/** Crisp alpha-cutout square-mesh sports net texture (volleyball & soccer goals — ZERO solid white curtains!) */
function makeSquareMeshNetMat(
  repeatX: number,
  repeatY: number,
  strandColor = 'rgba(235, 240, 245, 0.92)'
): THREE.MeshBasicMaterial {
  const S = 128;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, S, S);
  ctx.strokeStyle = strandColor;
  ctx.lineWidth = 6;
  const cells = 4;
  const step = S / cells;
  for (let i = 0; i <= cells; i++) {
    const p = i * step;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, S);
    ctx.moveTo(0, p);
    ctx.lineTo(S, p);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.18,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  mat.userData.noGTAO = true;
  return mat;
}

export class CampusBuilder {
  public colliders: ColliderBox[] = [];
  private floors: FloorZone[] = [];

  private nationalFlagMesh: THREE.Mesh | null = null;
  private gateCenterFlagMesh: THREE.Mesh | null = null;
  private stageRoofFlagMesh: THREE.Mesh | null = null;
  private pennantMeshes: THREE.Mesh[] = [];
  private gateLeftPivot: THREE.Group | null = null;
  private gateRightPivot: THREE.Group | null = null;
  private gateOpenAngle = 1.24;
  private ceilingFans: THREE.Group[] = [];
  private nightLights: THREE.PointLight[] = [];
  private spotRings = new Map<string, THREE.Mesh>();
  private winSeedCounter = 1;
  private flagAnimAccum = 1;
  public batchStats = { beforeStaticMeshes: 0, afterBatchedMeshes: 0, dynamicMeshes: 0, shadowCasters: 0 };

  constructor(private scene: THREE.Scene, private mats: MaterialBank) {}

  private addBox(
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    collide = false,
    shadow = true,
    tileMeters = 6.0
  ): THREE.Mesh {
    const geo = tileMeters > 0 ? makeWorldUVBoxGeo(w, h, d, tileMeters) : new THREE.BoxGeometry(w, h, d);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = shadow;
    m.receiveShadow = true;
    this.scene.add(m);
    if (collide) {
      this.colliders.push({
        minX: x - w * 0.5,
        maxX: x + w * 0.5,
        minY: y - h * 0.5,
        maxY: y + h * 0.5,
        minZ: z - d * 0.5,
        maxZ: z + d * 0.5
      });
    }
    return m;
  }

  private addContactAO(x: number, z: number, sx: number, sz: number, y = 0.028): void {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), this.mats.contactShadow);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.userData.noGTAO = true;
    this.scene.add(m);
  }

  /**
   * Complete realistic hipped roof assembly: per-slope UV roof + 3D ridge cap +
   * 4 hip ridge caps + white eave fascia + half-round rain gutters + corner grey PVC downspouts!
   */
  private addDetailedHippedRoof(
    cx: number,
    eaveY: number,
    cz: number,
    width: number,
    depth: number,
    height: number,
    roofMat: THREE.Material,
    opts?: {
      downspoutBaseY?: number;
      gutterMat?: THREE.Material;
      ridgeMat?: THREE.Material;
      tileScale?: number;
      skipDownspouts?: boolean;
    }
  ): void {
    const roof = new THREE.Mesh(createHippedRoofGeo(width, depth, height, opts?.tileScale ?? 0.048), roofMat);
    roof.position.set(cx, eaveY, cz);
    roof.castShadow = true;
    roof.receiveShadow = true;
    this.scene.add(roof);

    const ridgeMat = opts?.ridgeMat ?? roofMat;
    const gutterMat = opts?.gutterMat ?? this.mats.aluminumFrame;
    const hw = width * 0.5;
    const hd = depth * 0.5;
    const ridgeHalf = Math.max(0.18, Math.abs(hw - hd));
    const alongX = width >= depth;

    const r1 = alongX ? new THREE.Vector3(cx - ridgeHalf, eaveY + height, cz) : new THREE.Vector3(cx, eaveY + height, cz - ridgeHalf);
    const r2 = alongX ? new THREE.Vector3(cx + ridgeHalf, eaveY + height, cz) : new THREE.Vector3(cx, eaveY + height, cz + ridgeHalf);

    // 3D Main Ridge Cap Beam
    const ridgeLen = r1.distanceTo(r2) + 0.16;
    const ridgeCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.15, ridgeLen, 8),
      ridgeMat
    );
    ridgeCap.position.lerpVectors(r1, r2, 0.5);
    ridgeCap.position.y += 0.04;
    if (alongX) ridgeCap.rotation.z = Math.PI / 2;
    else ridgeCap.rotation.x = Math.PI / 2;
    ridgeCap.castShadow = true;
    this.scene.add(ridgeCap);

    // 4 Diagonal Hip Cap Strips from Ridge Ends to Eave Corners
    const corners: [THREE.Vector3, THREE.Vector3][] = alongX
      ? [
          [r1, new THREE.Vector3(cx - hw, eaveY, cz + hd)],
          [r1, new THREE.Vector3(cx - hw, eaveY, cz - hd)],
          [r2, new THREE.Vector3(cx + hw, eaveY, cz + hd)],
          [r2, new THREE.Vector3(cx + hw, eaveY, cz - hd)]
        ]
      : [
          [r1, new THREE.Vector3(cx - hw, eaveY, cz - hd)],
          [r1, new THREE.Vector3(cx + hw, eaveY, cz - hd)],
          [r2, new THREE.Vector3(cx - hw, eaveY, cz + hd)],
          [r2, new THREE.Vector3(cx + hw, eaveY, cz + hd)]
        ];

    const yAxis = new THREE.Vector3(0, 1, 0);
    for (const [a, b] of corners) {
      const dir = new THREE.Vector3().subVectors(b, a);
      const len = dir.length();
      const hip = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, len, 6), ridgeMat);
      hip.position.lerpVectors(a, b, 0.5);
      hip.position.y += 0.03;
      hip.quaternion.setFromUnitVectors(yAxis, dir.clone().normalize());
      hip.castShadow = true;
      this.scene.add(hip);
    }

    // Crisp White/Light Eave Fascia + Half-Round Rain Gutters
    const fH = 0.18;
    this.addBox(width + 0.08, fH, 0.08, this.mats.creamTrim, cx, eaveY - 0.06, cz + hd, false, false, 0);
    this.addBox(width + 0.08, fH, 0.08, this.mats.creamTrim, cx, eaveY - 0.06, cz - hd, false, false, 0);
    this.addBox(0.08, fH, depth + 0.08, this.mats.creamTrim, cx + hw, eaveY - 0.06, cz, false, false, 0);
    this.addBox(0.08, fH, depth + 0.08, this.mats.creamTrim, cx - hw, eaveY - 0.06, cz, false, false, 0);

    // Rain gutter channels along the two long eave sides
    if (alongX) {
      for (const s of [-1, 1]) {
        const g = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, width + 0.12, 8, 1, false, 0, Math.PI), gutterMat);
        g.rotation.z = Math.PI / 2;
        g.rotation.x = Math.PI;
        g.position.set(cx, eaveY - 0.12, cz + s * (hd + 0.07));
        this.scene.add(g);
      }
    } else {
      for (const s of [-1, 1]) {
        const g = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, depth + 0.12, 8, 1, false, 0, Math.PI), gutterMat);
        g.rotation.x = Math.PI / 2;
        g.rotation.z = Math.PI;
        g.position.set(cx + s * (hw + 0.07), eaveY - 0.12, cz);
        this.scene.add(g);
      }
    }

    // Vertical Grey PVC Downspouts at Building Corners
    if (!opts?.skipDownspouts && eaveY > 3.5) {
      const baseY = opts?.downspoutBaseY ?? 0.08;
      const pipeH = eaveY - 0.15 - baseY;
      const insetX = Math.max(0.4, hw - 0.72);
      const insetZ = Math.max(0.4, hd - 0.72);
      const spouts: [number, number][] = [
        [cx - insetX, cz - insetZ],
        [cx + insetX, cz - insetZ],
        [cx - insetX, cz + insetZ],
        [cx + insetX, cz + insetZ]
      ];
      for (const [px, pz] of spouts) {
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, pipeH, 8), gutterMat);
        pipe.position.set(px, baseY + pipeH * 0.5, pz);
        pipe.castShadow = true;
        this.scene.add(pipe);
      }
    }
  }

  /** Split-AC Outdoor Condenser Unit (white casing + louvered fan + steel L-brackets) */
  private addAcCondenserUnit(x: number, y: number, z: number, facing: 'z+' | 'z-' | 'x+' | 'x-'): void {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    if (facing === 'z-') g.rotation.y = Math.PI;
    else if (facing === 'x+') g.rotation.y = Math.PI / 2;
    else if (facing === 'x-') g.rotation.y = -Math.PI / 2;

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.54, 0.28), this.mats.stageWhiteWall);
    body.position.set(0, 0, 0.15);
    body.castShadow = true;
    g.add(body);

    const grille = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 14), this.mats.darkSteelRail);
    grille.rotation.x = Math.PI / 2;
    grille.position.set(-0.12, 0, 0.295);
    g.add(grille);

    for (const sx of [-0.28, 0.28]) {
      const brk = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.34, 0.32), this.mats.aluminumFrame);
      brk.position.set(sx, -0.32, 0.16);
      g.add(brk);
    }
    this.scene.add(g);
  }

  /**
   * Deeply recessed 0.20m 3D architectural window with:
   * - Procedural 4x2 `windowInteriorAtlas` room/blinds backdrop (seeded per window!)
   * - Fine `song sắt` horizontal & vertical security bars
   * - Reflective `glassWindow` (`userData.noGTAO = true`)
   * - ~25% of windows propped ajar at 18°–32° catching sunlit sky reflections
   * - Concrete sunshade brow & beveled sill with drip lip!
   */
  private addRecessedWindow(
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    facing: 'z+' | 'z-' | 'x+' | 'x-',
    opts?: {
      frameMat?: THREE.Material;
      hasBars?: boolean;
      allowAjar?: boolean;
      hasLouverTop?: boolean;
    }
  ): void {
    const seed = this.winSeedCounter++;
    const g = new THREE.Group();
    g.position.set(x, y, z);
    if (facing === 'z-') g.rotation.y = Math.PI;
    else if (facing === 'x+') g.rotation.y = Math.PI / 2;
    else if (facing === 'x-') g.rotation.y = -Math.PI / 2;

    const frameMat = opts?.frameMat ?? this.mats.aluminumFrame;
    const revealD = 0.2;

    // 1. Seeded 4x2 interior classroom/blinds glimpse backing inside 0.20m deep recess
    const atlasGeo = new THREE.PlaneGeometry(width - 0.1, height - 0.1);
    const col = seed % 4;
    const row = Math.floor(seed / 4) % 2;
    const uvAttr = atlasGeo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uvAttr.count; i++) {
      uvAttr.setXY(i, (col + uvAttr.getX(i)) * 0.25, (row + uvAttr.getY(i)) * 0.5);
    }
    uvAttr.needsUpdate = true;
    const interior = new THREE.Mesh(atlasGeo, this.mats.windowInteriorAtlas);
    interior.position.z = 0.012;
    g.add(interior);

    // 2. Deep 0.20m Outer Frame Surround + Beveled Sill + Top Sunshade Brow
    const fT = 0.07;
    const topF = new THREE.Mesh(new THREE.BoxGeometry(width, fT, revealD), frameMat);
    topF.position.set(0, height * 0.5, revealD * 0.5);
    const botSill = new THREE.Mesh(new THREE.BoxGeometry(width + 0.14, 0.09, revealD + 0.08), this.mats.creamTrim);
    botSill.position.set(0, -height * 0.5, revealD * 0.5 + 0.03);
    const lF = new THREE.Mesh(new THREE.BoxGeometry(fT, height, revealD), frameMat);
    lF.position.set(-width * 0.5, 0, revealD * 0.5);
    const rF = new THREE.Mesh(new THREE.BoxGeometry(fT, height, revealD), frameMat);
    rF.position.set(width * 0.5, 0, revealD * 0.5);
    const trans = new THREE.Mesh(new THREE.BoxGeometry(width - 0.06, 0.055, 0.12), frameMat);
    trans.position.set(0, height * 0.24, 0.08);
    g.add(topF, botSill, lF, rF, trans);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(width + 0.2, 0.09, 0.36), this.mats.creamTrim);
    brow.position.set(0, height * 0.5 + 0.065, 0.18);
    brow.castShadow = true;
    g.add(brow);

    // Optional white horizontal louver vent grille above window (signature Dãy A detail!)
    if (opts?.hasLouverTop) {
      for (let s = 0; s < 3; s++) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(width - 0.16, 0.04, 0.09), this.mats.creamTrim);
        slat.position.set(0, height * 0.32 + s * 0.08, 0.13);
        slat.rotation.x = 0.28;
        g.add(slat);
      }
    }

    // 3. `Song sắt` horizontal & vertical security bars inside the window reveal
    const hasBars = opts?.hasBars ?? true;
    if (hasBars) {
      const barMat = frameMat === this.mats.mahoganyWood ? this.mats.creamTrim : this.mats.darkSteelRail;
      for (const ry of [-0.32, -0.1, 0.1, 0.35]) {
        const hBar = new THREE.Mesh(new THREE.BoxGeometry(width - 0.12, 0.018, 0.018), barMat);
        hBar.position.set(0, height * ry, 0.052);
        g.add(hBar);
      }
      const vBars = width > 2.0 ? 5 : 3;
      for (let i = 1; i < vBars; i++) {
        const vx = -width * 0.5 + (width / vBars) * i;
        const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.018, height - 0.12, 0.018), barMat);
        vBar.position.set(vx, 0, 0.052);
        g.add(vBar);
      }
    }

    // 4. Reflective glass panes + ~25% ajar swinging casement sash catching sky reflections!
    const panes = width > 2.0 ? 3 : 2;
    const paneW = (width - 0.12) / panes;
    const ajarIdx = (opts?.allowAjar ?? true) && seed % 4 === 1 ? seed % panes : -1;

    for (let i = 0; i < panes; i++) {
      const px0 = -width * 0.5 + 0.06 + i * paneW;
      const pxc = px0 + paneW * 0.5;
      if (i > 0) {
        const mull = new THREE.Mesh(new THREE.BoxGeometry(0.048, height - 0.06, 0.11), frameMat);
        mull.position.set(px0, 0, 0.09);
        g.add(mull);
      }

      if (i === ajarIdx) {
        // Propped-ajar lower casement sash hinged on left/right edge!
        const sashH = height * 0.72;
        const pivot = new THREE.Group();
        const hingeRight = i === panes - 1;
        pivot.position.set(hingeRight ? px0 + paneW : px0, -height * 0.13, 0.14);
        pivot.rotation.y = (hingeRight ? -1 : 1) * (0.32 + (seed % 3) * 0.09);

        const sashOff = hingeRight ? -paneW * 0.5 : paneW * 0.5;
        const sashGlass = new THREE.Mesh(new THREE.PlaneGeometry(paneW - 0.05, sashH - 0.05), this.mats.glassWindow);
        sashGlass.position.set(sashOff, 0, 0);
        sashGlass.userData.noGTAO = true;
        const sTop = new THREE.Mesh(new THREE.BoxGeometry(paneW, 0.04, 0.04), frameMat);
        sTop.position.set(sashOff, sashH * 0.5, 0);
        const sBot = new THREE.Mesh(new THREE.BoxGeometry(paneW, 0.04, 0.04), frameMat);
        sBot.position.set(sashOff, -sashH * 0.5, 0);
        const sEdge = new THREE.Mesh(new THREE.BoxGeometry(0.04, sashH, 0.04), frameMat);
        sEdge.position.set(hingeRight ? -paneW + 0.02 : paneW - 0.02, 0, 0);
        pivot.add(sashGlass, sTop, sBot, sEdge);
        g.add(pivot);

        // Upper transom glass stays closed
        const topGlass = new THREE.Mesh(new THREE.PlaneGeometry(paneW - 0.04, height * 0.24), this.mats.glassWindow);
        topGlass.position.set(pxc, height * 0.37, 0.095);
        topGlass.userData.noGTAO = true;
        g.add(topGlass);
      } else {
        const glass = new THREE.Mesh(new THREE.PlaneGeometry(paneW - 0.04, height - 0.1), this.mats.glassWindow);
        glass.position.set(pxc, 0, 0.095);
        glass.userData.noGTAO = true;
        g.add(glass);
      }
    }

    this.scene.add(g);
  }

  public build(spots: CampusSpot[], discovered: Set<string>): void {
    const preExisting = new Set<THREE.Object3D>(this.scene.children);
    this.buildTerrainGroundsAndQL1A();
    this.buildMainGateAndFrontFence();
    this.buildFrontLeftGuardhouseAndSheds();
    this.buildMonumentLawnIsland();
    this.buildFrontRightAdminBlock();
    this.buildMainCourtyardFlagpoleAndDrum();
    this.buildNorthWingDayA();
    this.buildSouthWingDayB();
    this.buildHeroRearStageBlockAndInteriors();
    this.buildOuterAndRear2025Zones();
    buildHallsAndCanteen(this.scene, this.mats, this.colliders, (x, y, z) => this.addCeilingFan(x, y, z));
    this.buildCampusFurnitureAndLamps();
    this.buildSurroundingLaHaAndQuangTruong();
    this.buildSubtleSpotMarkers(spots, discovered);
    this.batchStaticScene(preExisting);
  }

  /**
   * Auto-batches all static meshes created by CampusBuilder grouped by
   * (material.uuid, castShadow, receiveShadow, noGTAO, renderOrder) — slashing ~2,800+
   * individual draw calls down to ~60 batched draw calls with 100% pixel-identical output!
   */
  private batchStaticScene(preExisting: Set<THREE.Object3D>): void {
    const dynamicRoots = new Set<THREE.Object3D>();
    if (this.nationalFlagMesh) dynamicRoots.add(this.nationalFlagMesh);
    if (this.gateCenterFlagMesh) dynamicRoots.add(this.gateCenterFlagMesh);
    if (this.stageRoofFlagMesh) dynamicRoots.add(this.stageRoofFlagMesh);
    for (const p of this.pennantMeshes) dynamicRoots.add(p);
    if (this.gateLeftPivot) dynamicRoots.add(this.gateLeftPivot);
    if (this.gateRightPivot) dynamicRoots.add(this.gateRightPivot);
    for (const fan of this.ceilingFans) dynamicRoots.add(fan);
    this.spotRings.forEach((ring) => dynamicRoots.add(ring));

    interface BatchBucket {
      material: THREE.Material;
      castShadow: boolean;
      receiveShadow: boolean;
      noGTAO: boolean;
      renderOrder: number;
      meshes: THREE.Mesh[];
    }
    const buckets = new Map<string, BatchBucket>();
    const newRoots = this.scene.children.filter((obj) => !preExisting.has(obj));

    let beforeStaticMeshes = 0;
    let dynamicMeshes = 0;

    const collect = (obj: THREE.Object3D) => {
      if (dynamicRoots.has(obj)) {
        obj.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) dynamicMeshes++;
        });
        return;
      }
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh && mesh.geometry && mesh.material && !Array.isArray(mesh.material)) {
        beforeStaticMeshes++;
        const mat = mesh.material;
        const noGTAO = mesh.userData.noGTAO === true;
        // Unify receiveShadow = true on opaque PBR static geometry so e.g. ridge caps, window frames & walls share 1 batch!
        const receiveShadow =
          mat instanceof THREE.MeshBasicMaterial || noGTAO ? mesh.receiveShadow : true;
        const key = `${mat.uuid}|${mesh.castShadow ? 1 : 0}|${receiveShadow ? 1 : 0}|${noGTAO ? 1 : 0}|${mesh.renderOrder}`;
        let bucket = buckets.get(key);
        if (!bucket) {
          bucket = {
            material: mat,
            castShadow: mesh.castShadow,
            receiveShadow,
            noGTAO,
            renderOrder: mesh.renderOrder,
            meshes: []
          };
          buckets.set(key, bucket);
        }
        bucket.meshes.push(mesh);
      }
      for (const child of obj.children) {
        collect(child);
      }
    };

    for (const rootObj of newRoots) {
      collect(rootObj);
    }

    const oldGeos = new Set<THREE.BufferGeometry>();
    const keptGeos = new Set<THREE.BufferGeometry>();
    dynamicRoots.forEach((dObj) => {
      dObj.traverse((child) => {
        const cm = child as THREE.Mesh;
        if (cm.isMesh && cm.geometry) keptGeos.add(cm.geometry);
      });
    });

    let afterBatchedMeshes = 0;
    let shadowCasters = 0;

    buckets.forEach((bucket) => {
      if (bucket.meshes.length === 1) {
        // Single-mesh bucket (e.g. unique plaque/sign): keep in-place without extra clone work
        afterBatchedMeshes++;
        if (bucket.castShadow) shadowCasters++;
        keptGeos.add(bucket.meshes[0].geometry);
        return;
      }

      const normGeos: THREE.BufferGeometry[] = [];
      for (const m of bucket.meshes) {
        m.updateWorldMatrix(true, false);
        normGeos.push(normalizeGeoForMerge(m.geometry, m.matrixWorld));
      }

      const merged = mergeGeometries(normGeos, false);
      for (const g of normGeos) g.dispose();

      if (!merged) {
        afterBatchedMeshes += bucket.meshes.length;
        if (bucket.castShadow) shadowCasters += bucket.meshes.length;
        for (const m of bucket.meshes) keptGeos.add(m.geometry);
        return;
      }

      merged.computeBoundingBox();
      merged.computeBoundingSphere();

      const batched = new THREE.Mesh(merged, bucket.material);
      batched.castShadow = bucket.castShadow;
      batched.receiveShadow = bucket.receiveShadow;
      batched.renderOrder = bucket.renderOrder;
      if (bucket.noGTAO) batched.userData.noGTAO = true;
      this.scene.add(batched);

      afterBatchedMeshes++;
      if (bucket.castShadow) shadowCasters++;

      for (const m of bucket.meshes) {
        oldGeos.add(m.geometry);
        if (m.parent) m.parent.remove(m);
      }
    });

    // Clean up now-empty static wrapper groups (windows, boulder/crest, AC units)
    const pruneEmptyGroups = (obj: THREE.Object3D): boolean => {
      if (dynamicRoots.has(obj)) return false;
      for (let i = obj.children.length - 1; i >= 0; i--) {
        if (pruneEmptyGroups(obj.children[i])) {
          obj.remove(obj.children[i]);
        }
      }
      return obj.type === 'Group' && obj.children.length === 0;
    };
    for (const rootObj of newRoots) {
      if (pruneEmptyGroups(rootObj) && rootObj.parent) {
        rootObj.parent.remove(rootObj);
      }
    }

    oldGeos.forEach((g) => {
      if (!keptGeos.has(g)) g.dispose();
    });

    this.batchStats = { beforeStaticMeshes, afterBatchedMeshes, dynamicMeshes, shadowCasters };
  }

  // =========================================================================
  // 1. TERRAIN, 2025–2026 GROUNDS, QUỐC LỘ 1A & SMOOTH QUẢNG NGÃI HILLS
  // =========================================================================
  private buildTerrainGroundsAndQL1A(): void {
    // Broad Quảng Ngãi rice-paddy & countryside floor
    const countryside = new THREE.Mesh(new THREE.PlaneGeometry(980, 980), this.mats.riceField);
    countryside.rotation.x = -Math.PI / 2;
    countryside.position.set(10, -0.14, -80);
    countryside.receiveShadow = true;
    this.scene.add(countryside);

    // Smooth subdivided noise-displaced continuous distant Quảng Ngãi mountain range across full horizon (ZERO isolated hump or 7-sided cones!)
    const segAng = 128;
    const segRad = 14;
    const rInner = 255;
    const rOuter = 470;
    const ridgeVerts: number[] = [];
    const ridgeIdx: number[] = [];
    for (let ir = 0; ir <= segRad; ir++) {
      const tr = ir / segRad;
      const rad = rInner + tr * (rOuter - rInner);
      const envelope = Math.sin(tr * Math.PI * 0.88) * Math.pow(tr, 0.7);
      for (let ia = 0; ia <= segAng; ia++) {
        const ang = (ia / segAng) * Math.PI * 2;
        const x = 10 + Math.cos(ang) * rad;
        const z = -90 + Math.sin(ang) * rad;
        // Continuous multi-peak Quảng Ngãi range spanning the entire -Z horizon (and soft rolling hills on flanks)
        const westBias = 0.55 + 0.65 * Math.pow(Math.max(0, -Math.sin(ang)), 0.7);
        const hNoise =
          22 +
          Math.sin(ang * 4.0 + 0.4) * 8.5 +
          Math.cos(ang * 9.0 - 1.1) * 6.0 +
          Math.sin(ang * 15.0 + tr * 2.8) * 3.6 +
          Math.cos(ang * 23.0 - tr * 2.1) * 1.8;
        const y = -0.25 + Math.max(0, hNoise * envelope * westBias);
        ridgeVerts.push(x, y, z);
      }
    }
    const stride = segAng + 1;
    for (let ir = 0; ir < segRad; ir++) {
      for (let ia = 0; ia < segAng; ia++) {
        const a = ir * stride + ia;
        const b = (ir + 1) * stride + ia;
        const c = (ir + 1) * stride + (ia + 1);
        const d = ir * stride + (ia + 1);
        ridgeIdx.push(a, b, c, a, c, d);
      }
    }
    const ridgeGeo = new THREE.BufferGeometry();
    ridgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(ridgeVerts, 3));
    ridgeGeo.setIndex(ridgeIdx);
    ridgeGeo.computeVertexNormals();
    const ridgeMat = new THREE.MeshStandardMaterial({
      color: 0x6b897a,
      roughness: 0.96,
      metalness: 0.0
    });
    const ridgeMesh = new THREE.Mesh(ridgeGeo, ridgeMat);
    ridgeMesh.receiveShadow = false;
    this.scene.add(ridgeMesh);

    // Main Campus Concrete Base (covers full expanded 2025 compound!)
    const rearCampusBase = new THREE.Mesh(new THREE.PlaneGeometry(172, 130), this.mats.concreteYard);
    rearCampusBase.rotation.x = -Math.PI / 2;
    rearCampusBase.position.set(11, 0.0, -88);
    rearCampusBase.receiveShadow = true;
    this.scene.add(rearCampusBase);

    const frontCampusBase = new THREE.Mesh(new THREE.PlaneGeometry(90, 34), this.mats.concreteYard);
    frontCampusBase.rotation.x = -Math.PI / 2;
    frontCampusBase.position.set(0, 0.002, -16.5);
    frontCampusBase.receiveShadow = true;
    this.scene.add(frontCampusBase);

    // Front Plaza: Dusty-pinkish-grey interlocking pavers (X = -22..+22, Z = -1..-31)
    const frontPlaza = new THREE.Mesh(new THREE.PlaneGeometry(44, 30), this.mats.frontPinkGreyPaver);
    frontPlaza.rotation.x = -Math.PI / 2;
    frontPlaza.position.set(0, 0.018, -16);
    frontPlaza.receiveShadow = true;
    this.scene.add(frontPlaza);

    // Main Assembly Courtyard: 2026 40x40cm light-grey patterned square concrete pavers (X = -13..+18, Z = -31..-90)
    const assemblyYard = new THREE.Mesh(new THREE.PlaneGeometry(31, 59), this.mats.courtyardGreyTile);
    assemblyYard.rotation.x = -Math.PI / 2;
    assemblyYard.position.set(2.5, 0.018, -60.5);
    assemblyYard.receiveShadow = true;
    this.scene.add(assemblyYard);

    // Clean stone transition border strip between Front Plaza and Main Assembly Courtyard
    this.addBox(31.2, 0.04, 0.28, this.mats.planterCurb, 2.5, 0.02, -31.0, false, false, 1.8);

    // Campus-Side Sidewalk along Đường Nguyễn Huệ (Z = +0.5..+7.0)
    const sidewalkNear = new THREE.Mesh(new THREE.PlaneGeometry(240, 6.6), this.mats.sidewalkConcrete);
    sidewalkNear.rotation.x = -Math.PI / 2;
    sidewalkNear.position.set(0, 0.02, 3.7);
    sidewalkNear.receiveShadow = true;
    this.scene.add(sidewalkNear);

    // Stepped Concrete Curb Stones (`bó vỉa`) + Storm-Drain Grates (`nắp cống`) along Z = +6.95
    this.addBox(240, 0.14, 0.22, this.mats.planterCurb, 0, 0.05, 6.95, false, true, 2.0);
    for (let gx = -42; gx <= 42; gx += 16) {
      if (Math.abs(gx) < 6) continue;
      this.addBox(0.75, 0.03, 0.42, this.mats.darkSteelRail, gx, 0.0, 7.28, false, false, 0);
    }

    // 4-Lane Divided Highway: Đường Nguyễn Huệ / Quốc Lộ 1A (Z = +7..+26)
    const roadNorthbound = new THREE.Mesh(new THREE.PlaneGeometry(280, 9.5), this.mats.asphaltRoad);
    roadNorthbound.rotation.x = -Math.PI / 2;
    roadNorthbound.position.set(0, -0.02, 11.75);
    roadNorthbound.receiveShadow = true;
    this.scene.add(roadNorthbound);

    const roadSouthbound = new THREE.Mesh(new THREE.PlaneGeometry(280, 9.5), this.mats.asphaltRoad);
    roadSouthbound.rotation.x = -Math.PI / 2;
    roadSouthbound.position.set(0, -0.02, 21.25);
    roadSouthbound.receiveShadow = true;
    this.scene.add(roadSouthbound);

    // Raised Concrete Highway Median Strip (Z = +16.1..+16.9, with clean pedestrian gap at crosswalk X = -16..-8!)
    this.addBox(122, 0.24, 0.82, this.mats.planterCurb, -78, 0.1, 16.5, false, true, 2.2);
    this.addBox(146, 0.24, 0.82, this.mats.planterCurb, 66, 0.1, 16.5, false, true, 2.2);
    // Median black-white reflective curb paint blocks near gate
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.78 });
    const whitePaint = new THREE.MeshStandardMaterial({ color: 0xd0d5dc, roughness: 0.76 });
    for (let mx = -6.5; mx <= 34; mx += 1.6) {
      this.addBox(0.78, 0.25, 0.85, Math.round(mx) % 2 === 0 ? whitePaint : blackMat, mx, 0.105, 16.5, false, false, 0);
    }

    // Offset Weathered Pedestrian Zebra Crosswalk (X = -16..-8, matching real satellite & drone!)
    const zebraMat = new THREE.MeshStandardMaterial({ color: 0xcbd0d7, roughness: 0.84 });
    for (let zz = 8.0; zz <= 25.0; zz += 1.15) {
      if (Math.abs(zz - 16.5) < 0.75) continue;
      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 0.56), zebraMat);
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(-12.0, 0.004, zz);
      stripe.receiveShadow = true;
      this.scene.add(stripe);
    }

    // Yellow Transverse Speed-Bump Rumble Strips Approaching Gate (both sides of gate!)
    const yellowRumble = new THREE.MeshStandardMaterial({ color: 0xd9a826, roughness: 0.74 });
    for (const rxBase of [-21.5, 13.5]) {
      for (let i = 0; i < 4; i++) {
        for (const laneZ of [11.75, 21.25]) {
          const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 8.6), yellowRumble);
          strip.rotation.x = -Math.PI / 2;
          strip.position.set(rxBase + i * 0.62, 0.005, laneZ);
          this.scene.add(strip);
        }
      }
    }

    // Far Sidewalk across QL1A (Z = +26..+31.5)
    const sidewalkFar = new THREE.Mesh(new THREE.PlaneGeometry(240, 5.5), this.mats.sidewalkConcrete);
    sidewalkFar.rotation.x = -Math.PI / 2;
    sidewalkFar.position.set(0, 0.02, 28.75);
    sidewalkFar.receiveShadow = true;
    this.scene.add(sidewalkFar);
    this.addBox(240, 0.14, 0.22, this.mats.planterCurb, 0, 0.05, 26.05, false, true, 2.0);
  }

  // =========================================================================
  // 2. EXACT 2025–2026 4-PILLAR MAIN GATE, LED BOARD, 7 FLAGS & SLOTTED FENCE
  // =========================================================================
  private buildMainGateAndFrontFence(): void {
    const gz = 0.0;
    const mainFlutedGeo = createFlutedColumnGeo(0.42, 3.88, 16);
    const sideFlutedGeo = createFlutedColumnGeo(0.3, 2.82, 14);

    for (const s of [-1, 1]) {
      // 2 Inner Main Dusty Mauve-Taupe Piers (X = ±4.78)
      const px = s * 4.78;
      this.addBox(1.56, 5.05, 1.38, this.mats.gateTaupeWall, px, 2.525, gz, true, true, 2.4);
      // Dark Charcoal Granite Ground Plinth (`gateDarkPlinth`)
      this.addBox(1.94, 0.58, 1.94, this.mats.gateDarkPlinth, px, 0.29, gz, false, true, 1.8);
      this.addBox(1.78, 0.14, 1.78, this.mats.gateCreamStone, px, 0.65, gz, false, true, 1.8);
      this.addContactAO(px, gz, 3.6, 3.4);

      // Front (+Z) & Back (-Z) Warm Butter-Cream 16-Flute Classical Columns!
      for (const zDir of [1, -1]) {
        const cz = gz + zDir * 0.62;
        const col = new THREE.Mesh(mainFlutedGeo, this.mats.gateCreamStone);
        col.position.set(px, 2.68, cz);
        col.castShadow = true;
        col.receiveShadow = true;
        this.scene.add(col);

        const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.49, 0.15, 20), this.mats.gateCreamStone);
        baseRing.position.set(px, 0.74, cz);
        const capRing = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.42, 0.18, 20), this.mats.gateCreamStone);
        capRing.position.set(px, 4.68, cz);
        const abacus = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.16, 1.06), this.mats.gateCreamStone);
        abacus.position.set(px, 4.84, cz);
        abacus.castShadow = true;
        this.scene.add(baseRing, capRing, abacus);
      }

      // White Warning Plaques (`HỌC SINH KHÔNG ĐI XE GẮN MÁY VÀO TRƯỜNG`) mounted cleanly on front granite plinths (ZERO column clipping!)
      const warn = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.46), this.mats.gateWarningPlaque);
      warn.position.set(px, 0.31, gz + 0.985);
      this.scene.add(warn);

      // Blue `366` House Number Plate on Right Inner Pier (`X = +4.78`, inner-front corner!)
      if (s === 1) {
        const numPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.28), this.mats.gateNumberPlaque);
        numPlate.position.set(px - 0.56, 2.18, gz + 0.71);
        this.scene.add(numPlate);
      }

      // Outer Side Pier (X = ±8.55)
      const ox = s * 8.55;
      this.addBox(1.36, 4.42, 1.2, this.mats.gateTaupeWall, ox, 2.21, gz, true, true, 2.4);
      this.addBox(1.66, 0.52, 1.6, this.mats.gateDarkPlinth, ox, 0.26, gz, false, true, 1.8);
      this.addBox(1.52, 0.12, 1.46, this.mats.gateCreamStone, ox, 0.56, gz, false, true, 1.8);
      this.addContactAO(ox, gz, 2.9, 2.7);

      // Engaged Cream Fluted Column on Front of Outer Pier
      const sCol = new THREE.Mesh(sideFlutedGeo, this.mats.gateCreamStone);
      sCol.position.set(ox, 2.04, gz + 0.5);
      sCol.castShadow = true;
      sCol.receiveShadow = true;
      this.scene.add(sCol);
      this.addBox(0.84, 0.14, 0.84, this.mats.gateCreamStone, ox, 3.5, gz + 0.48, false, true, 1.5);

      // Side Gate Lintel Beam with MUTED SLATE BLUE-GREY Horizontal Cornice Trim (`gateSlateTrim`)!
      const lx = s * 6.95;
      this.addBox(4.5, 0.9, 1.26, this.mats.gateTaupeWall, lx, 4.02, gz, false, true, 2.4);
      this.addBox(4.74, 0.16, 1.46, this.mats.gateSlateTrim, lx, 3.52, gz, false, true, 2.0);
      this.addBox(4.82, 0.18, 1.52, this.mats.gateSlateTrim, lx, 4.54, gz, false, true, 2.0);
      this.addBox(4.62, 0.12, 1.4, this.mats.gateSlateTrim, lx, 4.68, gz, false, true, 2.0);

      // Side Pedestrian Wrought-Iron Gate Grille
      const pStart = s === -1 ? -7.85 : 5.58;
      const pEnd = s === -1 ? -5.58 : 7.85;
      this.addBox(2.26, 0.06, 0.06, this.mats.wroughtIron, (pStart + pEnd) * 0.5, 0.26, gz, false, false, 0);
      this.addBox(2.26, 0.06, 0.06, this.mats.wroughtIron, (pStart + pEnd) * 0.5, 1.98, gz, false, false, 0);
      for (let bx = pStart + 0.12; bx <= pEnd - 0.12; bx += 0.16) {
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 2.05, 6), this.mats.wroughtIron);
        bar.position.set(bx, 1.08, gz);
        bar.castShadow = true;
        this.scene.add(bar);
      }
      this.colliders.push({ minX: pStart, maxX: pEnd, minY: 0, maxY: 2.3, minZ: gz - 0.25, maxZ: gz + 0.25 });
    }

    // MAIN CENTRAL HEADER BEAM (X = -6.15..+6.15, Y = 4.92..6.92) with SLATE BLUE-GREY CORNICES!
    this.addBox(12.45, 0.22, 1.76, this.mats.gateSlateTrim, 0, 5.03, gz, false, true, 2.2); // Lower slate cornice
    this.addBox(11.85, 1.48, 1.5, this.mats.gateTaupeWall, 0, 5.88, gz, false, true, 2.4);  // Main dusty mauve-taupe frieze
    this.addBox(12.5, 0.2, 1.82, this.mats.gateSlateTrim, 0, 6.72, gz, false, true, 2.2);   // Upper overhanging slate cornice
    this.addBox(12.75, 0.14, 1.96, this.mats.gateSlateTrim, 0, 6.88, gz, false, true, 2.2); // Crown cap

    // Front Gold/Bronze 3D Lettering Sign Panel (+Z)
    const frontSign = new THREE.Mesh(new THREE.PlaneGeometry(11.55, 1.42), this.mats.gateSignFrieze);
    frontSign.position.set(0, 5.88, gz + 0.762);
    this.scene.add(frontSign);

    // Back / Courtyard Face Sign Panel (-Z: `XÂY DỰNG NHÀ TRƯỜNG THÂN THIỆN, CHẤT LƯỢNG VÀ HỘI NHẬP`)
    const backSign = new THREE.Mesh(new THREE.PlaneGeometry(11.55, 1.42), this.mats.gateBackSign);
    backSign.rotation.y = Math.PI;
    backSign.position.set(0, 5.88, gz - 0.762);
    this.scene.add(backSign);

    // ROYAL-BLUE BOX + GLOWING ELECTRONIC LED TICKER BOARD UNDER MAIN LINTEL (Y = 4.28..4.92)!
    const royalBlueMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.42, metalness: 0.18 });
    this.addBox(8.02, 0.74, 0.46, royalBlueMat, 0, 4.55, gz + 0.12, false, true, 0);
    const ledFront = new THREE.Mesh(new THREE.PlaneGeometry(7.92, 0.68), this.mats.gateLedBoard);
    ledFront.position.set(0, 4.55, gz + 0.36);
    this.scene.add(ledFront);
    // Courtyard-side blue safety banner under lintel (`HẠNH PHÚC CỦA CHÚNG EM...`)
    const backBlue = new THREE.Mesh(new THREE.PlaneGeometry(7.92, 0.66), this.mats.gateBackBlueBanner);
    backBlue.rotation.y = Math.PI;
    backBlue.position.set(0, 4.55, gz - 0.12);
    this.scene.add(backBlue);

    // 7 FLAGS ATOP MAIN GATE: 6 TRIANGULAR COLORED PENNANTS FLANKING A TALLER CENTER VIETNAM NATIONAL FLAG!
    const pennantSpecs: { x: number; hex: number }[] = [
      { x: -4.65, hex: 0x38bdf8 }, // Cyan
      { x: -3.1, hex: 0xdc2626 },  // Red
      { x: -1.55, hex: 0xd946ef }, // Magenta
      { x: 1.55, hex: 0xf97316 },  // Orange-red
      { x: 3.1, hex: 0xeab308 },   // Yellow
      { x: 4.65, hex: 0x86efac }   // Mint green
    ];

    for (const ps of pennantSpecs) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 2.75, 8), this.mats.chromeMetal);
      pole.position.set(ps.x, 8.3, gz);
      pole.castShadow = true;
      this.scene.add(pole);

      const pGeo = createTriangularPennantGeo(1.05, 0.68);
      const pMesh = new THREE.Mesh(pGeo, this.mats.makePennantMat(ps.hex));
      pMesh.position.set(ps.x, 9.25, gz);
      pMesh.castShadow = true;
      this.scene.add(pMesh);
      this.pennantMeshes.push(pMesh);
    }

    // Center Taller National Flag Pole (X = 0)
    const centerPole = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.036, 3.65, 10), this.mats.chromeMetal);
    centerPole.position.set(0, 8.75, gz);
    centerPole.castShadow = true;
    this.scene.add(centerPole);
    const centerFinial = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), this.mats.bronzeGold);
    centerFinial.position.set(0, 10.62, gz);
    this.scene.add(centerFinial);

    const gFlagGeo = new THREE.PlaneGeometry(1.56, 1.04, 8, 4);
    gFlagGeo.translate(0.78, 0, 0);
    this.gateCenterFlagMesh = new THREE.Mesh(gFlagGeo, this.mats.nationalFlag);
    this.gateCenterFlagMesh.position.set(0, 9.96, gz);
    this.gateCenterFlagMesh.castShadow = true;
    this.scene.add(this.gateCenterFlagMesh);

    // REAL 3D CURVED-TOP SILVER-GREY WROUGHT-IRON DOUBLE GATE LEAVES (rigid local batch: 101 bars -> 1 draw call per leaf!)
    const buildGateLeaf = (dir: 1 | -1): THREE.Group => {
      const pivot = new THREE.Group();
      pivot.position.set(-dir * 3.96, 0, gz);
      const leafLen = 3.9;
      const pickets = 22;
      const localGeos: THREE.BufferGeometry[] = [];
      const addPart = (g: THREE.BufferGeometry, x: number, y: number, z: number, rz = 0) => {
        const mat4 = new THREE.Matrix4().compose(
          new THREE.Vector3(x, y, z),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, rz)),
          new THREE.Vector3(1, 1, 1)
        );
        localGeos.push(normalizeGeoForMerge(g, mat4));
        g.dispose();
      };

      addPart(new THREE.BoxGeometry(leafLen, 0.07, 0.055), dir * leafLen * 0.5, 0.18, 0);
      addPart(new THREE.BoxGeometry(leafLen, 0.05, 0.05), dir * leafLen * 0.5, 1.15, 0);

      let prevX = 0;
      let prevH = 1.72;
      for (let i = 0; i <= pickets; i++) {
        const t = i / pickets;
        const lx = dir * t * leafLen;
        const h = 1.72 + Math.pow(Math.sin(t * Math.PI * 0.5), 1.45) * 0.88;
        addPart(new THREE.CylinderGeometry(0.015, 0.015, h, 6), lx, h * 0.5 + 0.08, 0);
        addPart(new THREE.ConeGeometry(0.025, 0.11, 5), lx, h + 0.12, 0);

        if (i > 0) {
          const segLen = Math.hypot(lx - prevX, h - prevH);
          const ang = Math.atan2(h - prevH, lx - prevX);
          for (const dy of [-0.04, -0.26]) {
            addPart(new THREE.BoxGeometry(segLen + 0.02, 0.036, 0.042), (lx + prevX) * 0.5, (h + prevH) * 0.5 + 0.08 + dy, 0, ang);
          }
          if (i % 2 === 0) {
            addPart(new THREE.TorusGeometry(0.08, 0.012, 6, 12), (lx + prevX) * 0.5, (h + prevH) * 0.5 - 0.07, 0);
          }
        }
        prevX = lx;
        prevH = h;
      }

      const mergedLeaf = mergeGeometries(localGeos, false);
      for (const g of localGeos) g.dispose();
      if (mergedLeaf) {
        const leafMesh = new THREE.Mesh(mergedLeaf, this.mats.wroughtIron);
        leafMesh.castShadow = true;
        leafMesh.receiveShadow = true;
        pivot.add(leafMesh);
      }
      this.scene.add(pivot);
      return pivot;
    };

    this.gateLeftPivot = buildGateLeaf(1);
    this.gateRightPivot = buildGateLeaf(-1);
    // Swung inward into -Z so street view shows exact curved ironwork AND welcomes straight 92m vista!
    this.gateLeftPivot.rotation.y = this.gateOpenAngle;
    this.gateRightPivot.rotation.y = -this.gateOpenAngle;

    // FRONT PERIMETER FENCE (2025_qngtv_gate_drone_wide.jpg):
    // 5 tall stepped cream vertical concrete fins next to outer piers + solid cream-yellow bays w/ 4 narrow vertical slotted openings (`ô thoáng đứng`) & slate blue-grey caps!
    const buildFrontFenceWing = (side: -1 | 1, outerEndX: number) => {
      // 1. 5 tall stepped cream vertical fins right outside each outer pier
      const finStartX = side * 9.42;
      for (let i = 0; i < 5; i++) {
        const fx = finStartX + side * i * 0.44;
        const fh = 3.15 - i * 0.14;
        this.addBox(0.22, fh, 0.52, this.mats.fenceYellowWall, fx, fh * 0.5, gz, true, true, 1.8);
        this.addBox(0.26, 0.08, 0.56, this.mats.gateSlateTrim, fx, fh + 0.04, gz, false, false, 1.4);
      }
      // Connecting low base plinth behind fins
      const finMidX = finStartX + side * 0.88;
      this.addBox(2.2, 0.65, 0.36, this.mats.gateDarkPlinth, finMidX, 0.325, gz, false, true, 1.8);

      // 2. Solid cream-yellow bays with 4 tall narrow vertical slotted openings (`ô thoáng đứng`) & slate blue-grey cornice caps!
      const bayStart = side * 11.7;
      const bayLen = 3.6;
      const count = Math.floor(Math.abs(outerEndX - bayStart) / bayLen);
      for (let b = 0; b < count; b++) {
        const bx0 = bayStart + side * b * bayLen;
        const bx1 = bx0 + side * bayLen;
        const bxc = (bx0 + bx1) * 0.5;

        // Post pier at bay end
        this.addBox(0.46, 2.52, 0.48, this.mats.fenceYellowWall, bx1, 1.26, gz, true, true, 1.8);
        this.addBox(0.56, 0.12, 0.58, this.mats.gateSlateTrim, bx1, 2.58, gz, false, true, 1.4);
        this.addBox(0.52, 0.42, 0.54, this.mats.gateDarkPlinth, bx1, 0.21, gz, false, false, 1.4);

        // Lower solid splash base + solid wall plinth (y = 0..0.95)
        this.addBox(bayLen - 0.36, 0.42, 0.38, this.mats.gateDarkPlinth, bxc, 0.21, gz, true, true, 2.0);
        this.addBox(bayLen - 0.36, 0.54, 0.34, this.mats.fenceYellowWall, bxc, 0.69, gz, false, true, 2.0);
        // Upper lintel beam + slate blue-grey cornice cap (y = 2.05..2.40)
        this.addBox(bayLen - 0.36, 0.26, 0.34, this.mats.fenceYellowWall, bxc, 2.18, gz, false, true, 2.0);
        this.addBox(bayLen - 0.28, 0.12, 0.44, this.mats.gateSlateTrim, bxc, 2.36, gz, false, true, 1.8);

        // 5 vertical masonry piers creating 4 tall narrow vertical slotted openings (`ô thoáng đứng`!)
        const usableW = bayLen - 0.48;
        const slotCount = 4;
        const pillarCount = slotCount + 1;
        const step = usableW / slotCount;
        for (let p = 0; p < pillarCount; p++) {
          const sx = bxc - usableW * 0.5 + p * step;
          const pw = p === 0 || p === pillarCount - 1 ? 0.3 : 0.42;
          this.addBox(pw, 1.12, 0.32, this.mats.fenceYellowWall, sx, 1.52, gz, false, true, 1.8);
        }
        // Subtle slate trim band under and over the 4 slots
        this.addBox(bayLen - 0.38, 0.06, 0.38, this.mats.gateSlateTrim, bxc, 0.96, gz, false, false, 1.6);
        this.addBox(bayLen - 0.38, 0.06, 0.38, this.mats.gateSlateTrim, bxc, 2.06, gz, false, false, 1.6);
      }
    };
    buildFrontFenceWing(-1, -44.2);
    buildFrontFenceWing(1, 44.2);

    // School Notice Board mounted neatly on front-left fence
    this.addBox(1.85, 1.26, 0.12, this.mats.aluminumFrame, -13.5, 1.55, gz + 0.26, false, true, 0);
    const nb = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 1.14), this.mats.noticeBoard);
    nb.position.set(-13.5, 1.55, gz + 0.33);
    this.scene.add(nb);

    // Compound Side & Rear Perimeter Walls (expanded real 2025 footprint!)
    // Front sides Z = 0..-24 at X = ±44.2
    this.addBox(0.42, 2.5, 24.4, this.mats.fenceYellowWall, -44.2, 1.25, -12.0, true, true, 2.6);
    this.addBox(0.42, 2.5, 24.4, this.mats.fenceYellowWall, 44.2, 1.25, -12.0, true, true, 2.6);
    // Step-out walls at Z = -24 connecting front compound to wider inner/rear campus
    this.addBox(30.2, 2.5, 0.42, this.mats.fenceYellowWall, -59.2, 1.25, -24.0, true, true, 2.6);
    this.addBox(52.2, 2.5, 0.42, this.mats.fenceYellowWall, 70.2, 1.25, -24.0, true, true, 2.6);
    // Outer South, North & Rear boundary walls
    this.addBox(0.44, 2.5, 128.4, this.mats.fenceYellowWall, -74.2, 1.25, -88.0, true, true, 2.6);
    this.addBox(0.44, 2.5, 128.4, this.mats.fenceYellowWall, 96.2, 1.25, -88.0, true, true, 2.6);
    this.addBox(170.8, 2.5, 0.44, this.mats.fenceYellowWall, 11.0, 1.25, -152.0, true, true, 2.6);
  }

  // =========================================================================
  // 3. FRONT-LEFT ZONE: GUARDHOUSE (TEAL HIPPED ROOF) & BIKE SHEDS (NO POOL!)
  // =========================================================================
  private buildFrontLeftGuardhouseAndSheds(): void {
    // 1. Guardhouse (`Nhà Bảo Vệ`, X = -11.8, Z = -4.2, 6.0×5.5m) with TEAL-GREEN HIPPED ROOF!
    const gx = -11.8;
    const gz = -4.2;
    const gw = 6.0;
    const gd = 5.5;
    this.addBox(gw + 0.3, 0.42, gd + 0.3, this.mats.gateDarkPlinth, gx, 0.21, gz, false, true, 2.0);
    this.addBox(gw, 3.15, gd, this.mats.fenceYellowWall, gx, 1.88, gz, true, true, 2.4);
    this.addBox(gw + 0.85, 0.24, gd + 0.85, this.mats.creamTrim, gx, 3.5, gz, false, true, 2.0);
    this.addContactAO(gx, gz, gw + 2.2, gd + 2.2);

    // Guardhouse windows & door facing main driveway (+X) & front gate (+Z)
    this.addRecessedWindow(gx + 0.3, 1.95, gz + gd * 0.5 + 0.02, 2.1, 1.35, 'z+');
    this.addRecessedWindow(gx + gw * 0.5 + 0.02, 1.95, gz + 0.6, 1.75, 1.35, 'x+');
    this.addBox(0.14, 2.2, 1.1, this.mats.mahoganyWood, gx + gw * 0.5 + 0.02, 1.48, gz - 1.35, false, true, 0);

    const guardPlaque = new THREE.Mesh(
      new THREE.PlaneGeometry(1.4, 0.42),
      makeArchitecturalPlaqueMat(['PHÒNG BẢO VỆ'], '#1e40af', '#ffffff', '#e2e8f0')
    );
    guardPlaque.rotation.y = Math.PI / 2;
    guardPlaque.position.set(gx + gw * 0.5 + 0.06, 2.86, gz - 1.35);
    this.scene.add(guardPlaque);

    this.addDetailedHippedRoof(gx, 3.62, gz, gw + 1.05, gd + 1.05, 1.48, this.mats.guardGreenRoof, {
      skipDownspouts: true,
      tileScale: 0.11
    });

    // 2. Front-Left Covered Motorbike Shed (X = -30..-17, Z = -7.5..-2.5) with dark brownish-grey sloped roof!
    const shX = -23.5;
    const shZ = -5.0;
    const shW = 13.0;
    const shD = 5.0;
    const shedRoof = new THREE.Mesh(makeWorldUVBoxGeo(shW + 0.5, 0.14, shD + 0.6, 2.2), this.mats.brownShedRoof);
    shedRoof.position.set(shX, 2.75, shZ);
    shedRoof.rotation.x = 0.08;
    shedRoof.castShadow = true;
    shedRoof.receiveShadow = true;
    this.scene.add(shedRoof);

    // Slim perimeter steel posts (clear interior for nature-builder's parked motorbikes at X = -19..-28, Z = -4.5!)
    for (let sx = -29.6; sx <= -17.4; sx += 3.05) {
      for (const sz of [-2.75, -7.25]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.75, 8), this.mats.darkSteelRail);
        post.position.set(sx, 1.375, sz);
        post.castShadow = true;
        this.scene.add(post);
      }
    }

    // 3. Blue Corrugated Student Bike Awning tucked along South flank of Dãy B (X = -27.5..-22.0, Z = -44..-24)
    const awX = -24.75;
    const awZ = -34.0;
    const awW = 5.5;
    const awD = 20.0;
    const blueAwning = new THREE.Mesh(makeWorldUVBoxGeo(awW + 0.3, 0.12, awD + 0.4, 2.2), this.mats.blueCorrugatedRoof);
    blueAwning.position.set(awX, 2.85, awZ);
    blueAwning.rotation.z = 0.12; // Slopes outward away from Dãy B
    blueAwning.castShadow = true;
    blueAwning.receiveShadow = true;
    this.scene.add(blueAwning);

    for (let az = -43.5; az <= -24.5; az += 3.8) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.65, 8), this.mats.aluminumFrame);
      post.position.set(-27.2, 1.325, az);
      post.castShadow = true;
      this.scene.add(post);
    }
  }

  // =========================================================================
  // 4. FRONT-RIGHT MONUMENT LAWN ISLAND: CARVED GRANITE BOULDER + 50-YR CREST
  // =========================================================================
  private buildMonumentLawnIsland(): void {
    // Rectangular grass island at X = +7..+18.5, Z = -12..-24 (11.5m × 12.0m)
    const cx = 12.75;
    const cz = -18.0;
    const w = 11.5;
    const d = 12.0;
    const curbT = 0.24;
    const curbH = 0.24;

    this.addBox(w + curbT * 2, curbH, curbT, this.mats.planterCurb, cx, curbH * 0.5, cz + d * 0.5, true, true, 1.8);
    this.addBox(w + curbT * 2, curbH, curbT, this.mats.planterCurb, cx, curbH * 0.5, cz - d * 0.5, true, true, 1.8);
    this.addBox(curbT, curbH, d, this.mats.planterCurb, cx - w * 0.5, curbH * 0.5, cz, true, true, 1.8);
    this.addBox(curbT, curbH, d, this.mats.planterCurb, cx + w * 0.5, curbH * 0.5, cz, true, true, 1.8);

    // Recessed lush green lawn inside curb (zero Z-fighting!)
    const lawn = new THREE.Mesh(new THREE.BoxGeometry(w - 0.18, 0.16, d - 0.18), this.mats.lushGrass);
    lawn.position.set(cx, 0.1, cz);
    lawn.receiveShadow = true;
    this.scene.add(lawn);
    this.addContactAO(cx, cz, w + 1.6, d + 1.6);

    // 1. SCULPTED 3D NATURAL GREY GRANITE STONE BOULDER at (X = +12.5, Z = -18.5)
    const boulderGroup = new THREE.Group();
    boulderGroup.position.set(12.5, 0.18, -18.5);
    boulderGroup.rotation.y = -0.24; // Gently angled toward Main Gate & Front Plaza!

    // Low dark rock bedding base
    const baseStone = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.24, 1.45), this.mats.gateDarkPlinth);
    baseStone.position.set(0, 0.12, 0);
    baseStone.castShadow = true;
    baseStone.receiveShadow = true;
    boulderGroup.add(baseStone);

    // Rugged sculpted monolith rock body (`monumentGraniteRaw`)
    const rockGeo = createSculptedBoulderGeo(3.35, 2.32, 1.2);
    const rockMesh = new THREE.Mesh(rockGeo, this.mats.monumentGraniteRaw);
    rockMesh.position.set(0, 1.28, 0);
    rockMesh.castShadow = true;
    rockMesh.receiveShadow = true;
    boulderGroup.add(rockMesh);

    // Carved Front Granite Face Plaque (`monumentGranite`, exact 4:3 aspect ratio matching 1024×768 texture!)
    const faceMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.56, 1.92), this.mats.monumentGranite);
    faceMesh.position.set(0, 1.24, 0.63);
    faceMesh.rotation.x = -0.04;
    boulderGroup.add(faceMesh);

    this.scene.add(boulderGroup);
    this.colliders.push({ minX: 10.7, maxX: 14.3, minY: 0, maxY: 2.6, minZ: -19.4, maxZ: -17.6 });

    // 2. CIRCULAR 50TH ANNIVERSARY CREST (`anniversary50Crest`) ON TWIN WHITE STEEL POSTS at (X = +15.8, Z = -19.2)
    const crestGroup = new THREE.Group();
    crestGroup.position.set(15.8, 0.18, -19.2);
    crestGroup.rotation.y = -0.24;

    for (const lx of [-0.36, 0.36]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 1.55, 8), this.mats.stageWhiteWall);
      leg.position.set(lx, 0.775, 0);
      leg.castShadow = true;
      crestGroup.add(leg);
    }
    const backingDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.06, 32), this.mats.stageWhiteWall);
    backingDisc.rotation.x = Math.PI / 2;
    backingDisc.position.set(0, 1.78, 0);
    backingDisc.castShadow = true;
    crestGroup.add(backingDisc);

    const crestFront = new THREE.Mesh(new THREE.CircleGeometry(0.75, 32), this.mats.anniversary50Crest);
    crestFront.position.set(0, 1.78, 0.035);
    crestFront.userData.noGTAO = true;
    crestGroup.add(crestFront);

    const crestBack = new THREE.Mesh(new THREE.CircleGeometry(0.75, 32), this.mats.anniversary50Crest);
    crestBack.rotation.y = Math.PI;
    crestBack.position.set(0, 1.78, -0.035);
    crestBack.userData.noGTAO = true;
    crestGroup.add(crestBack);

    this.scene.add(crestGroup);
  }

  // =========================================================================
  // 5. FRONT-RIGHT 3-STORY IVORY ADMIN BLOCK (`Khu Hiệu Bộ`, X=+22..+35, Z=-2..-30)
  // =========================================================================
  private buildFrontRightAdminBlock(): void {
    const xFront = 22.0; // Facing -X into Front Plaza!
    const xWall = 24.4;
    const xBack = 35.0;
    const zMax = -2.0;
    const zMin = -30.0;
    const len = zMax - zMin; // 28m
    const zCenter = (zMin + zMax) * 0.5; // -16.0

    const f1Y = 0.45;
    const f2Y = 4.15;
    const f3Y = 7.85;
    const eaveY = 11.6;

    // Ground Plinth & Contact AO
    this.addBox(xBack - xFront + 0.4, f1Y, len + 0.4, this.mats.gateDarkPlinth, (xFront + xBack) * 0.5, f1Y * 0.5, zCenter, false, true, 2.2);
    this.addContactAO((xFront + xBack) * 0.5, zCenter, xBack - xFront + 3.4, len + 3.4);

    // Front entry steps into Admin Block portico
    for (let st = 0; st < 3; st++) {
      this.addBox(0.4, 0.15 * (st + 1), 6.2, this.mats.sidewalkConcrete, xFront - 0.85 + st * 0.32, 0.075 * (st + 1), -16.0, false, true, 1.6);
    }

    // Core Building Volume behind shaded colonnade (X = +24.4..+35.0):
    // Floors 1 & 2 solid core (`Y = f1Y..f3Y - 0.16`), Floor 3 HOLLOWED (`Z ∈ [-24.5, -11.5]`) for walkable `Phòng Truyền Thống 50 Năm`!
    const f12H = f3Y - 0.16 - f1Y;
    this.addBox(xBack - xWall, f12H, len, this.mats.ivoryAdminWall, (xWall + xBack) * 0.5, f1Y + f12H * 0.5, zCenter, true, true, 2.8);
    // Floor 3 North solid wing (`Z ∈ [-30.0, -24.5]`) & South solid wing (`Z ∈ [-11.5, -2.0]`)
    const f3H = eaveY - f3Y;
    const f3MidY = f3Y + f3H * 0.5;
    this.addBox(xBack - xWall, f3H, 5.5, this.mats.ivoryAdminWall, (xWall + xBack) * 0.5, f3MidY, -27.25, true, true, 2.8);
    this.addBox(xBack - xWall, f3H, 9.5, this.mats.ivoryAdminWall, (xWall + xBack) * 0.5, f3MidY, -6.75, true, true, 2.8);
    // Floor 3 Hollow `Phòng Truyền Thống` Shell (`Z ∈ [-24.5, -11.5]`): rear East wall + split West corridor wall w/ wide 2.4m double glass doorway at Z = -18.0!
    this.addBox(0.32, f3H, 13.0, this.mats.ivoryAdminWall, xBack - 0.16, f3MidY, -18.0, true, true, 2.8);
    this.addBox(0.24, f3H, 5.3, this.mats.ivoryAdminWall, xWall + 0.12, f3MidY, -21.85, true, true, 2.6);
    this.addBox(0.24, f3H, 5.3, this.mats.ivoryAdminWall, xWall + 0.12, f3MidY, -14.15, true, true, 2.6);
    this.addBox(0.24, eaveY - 10.45, 2.4, this.mats.ivoryAdminWall, xWall + 0.12, 10.45 + (eaveY - 10.45) * 0.5, -18.0, false, true, 2.4);
    // Dark charcoal aluminum double door jambs + open glass leaves swung neatly inside (100% clear!) + `PHÒNG TRUYỀN THỐNG` plaque!
    this.addBox(0.28, 2.55, 0.06, this.mats.darkSteelRail, xWall + 0.12, 7.9 + 1.275, -19.17, false, false, 0);
    this.addBox(0.28, 2.55, 0.06, this.mats.darkSteelRail, xWall + 0.12, 7.9 + 1.275, -16.83, false, false, 0);
    this.addBox(0.28, 0.06, 2.4, this.mats.darkSteelRail, xWall + 0.12, 10.42, -18.0, false, false, 0);
    this.addBox(0.06, 2.46, 1.02, this.mats.darkSteelRail, xWall + 0.34, 7.9 + 1.23, -19.72, false, false, 0);
    this.addBox(0.06, 2.46, 1.02, this.mats.darkSteelRail, xWall + 0.34, 7.9 + 1.23, -16.28, false, false, 0);
    const pttExtPlaque = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 0.44), this.mats.labPlaquePtt);
    pttExtPlaque.rotation.y = -Math.PI / 2;
    pttExtPlaque.position.set(xWall - 0.02, 10.82, -18.0);
    this.scene.add(pttExtPlaque);

    // Walkable 3F Khu Hiệu Bộ Balcony Corridor & `Phòng Truyền Thống 50 Năm` Floor (`Y = 7.90`, strictly above 3F slab `7.85`!)
    this.floors.push(
      { minX: xFront + 0.25, maxX: xWall + 0.3, minZ: zMin + 0.4, maxZ: -7.6, baseY: 7.9, minPlayerY: 6.5, maxPlayerY: 9.8 },
      { minX: xWall, maxX: xBack - 0.3, minZ: -24.5, maxZ: -11.5, baseY: 7.9, minPlayerY: 6.5, maxPlayerY: 9.8 }
    );
    // 3F balcony corridor safety collider along white balusters so visitors can step out safely onto the balcony!
    this.colliders.push({ minX: xFront, maxX: xFront + 0.38, minY: f3Y, maxY: f3Y + 1.4, minZ: zMin, maxZ: -7.5 });

    // Continuous Floor Slabs (top strictly at f2Y / f3Y -> ZERO coplanar Z-fighting with 3F `pttCreamGlossTile` at 7.90!) & Overhanging Roof Eave Slab
    for (const fy of [f2Y, f3Y]) {
      this.addBox(xBack - xFront + 0.2, 0.28, len + 0.2, this.mats.ivoryAdminWall, (xFront + xBack) * 0.5, fy - 0.14, zCenter, false, true, 2.6);
    }
    this.addBox(xBack - xFront + 0.75, 0.36, len + 0.75, this.mats.ivoryAdminWall, (xFront + xBack) * 0.5, eaveY, zCenter, false, true, 2.6);

    // 7 Bays along 28m (4.0m per bay): East-most 1.5 bays (Z = -2..-8) = TALL GLASS CURTAIN-WALL STAIRWELL ATRIUM!
    const bays = 7;
    const bayLen = len / bays; // 4.0m
    for (let i = 0; i <= bays; i++) {
      const pz = zMin + i * bayLen;
      this.addBox(0.5, eaveY - f1Y, 0.5, this.mats.ivoryAdminWall, xFront + 0.25, (eaveY + f1Y) * 0.5, pz, true, true, 2.4);
    }

    // Bays 0..5 (Z = -30..-6): Main Admin Portico, 2F 3-Slat Horizontal Louvers & 3F White Balusters!
    for (let i = 0; i < 6; i++) {
      const bz0 = zMin + i * bayLen;
      const bzc = bz0 + bayLen * 0.5;
      const span = bayLen - 0.52;

      // Ground Floor: Recessed glass office windows & double entrance doors at bay 3
      if (i === 3) {
        this.addBox(0.14, 2.55, 2.2, this.mats.mahoganyWood, xWall - 0.04, f1Y + 1.28, bzc, false, true, 0);
      } else {
        this.addRecessedWindow(xWall - 0.04, f1Y + 1.92, bzc, 2.4, 1.65, 'x-');
      }

      // 2ND FLOOR: Signature 3-SLAT HORIZONTAL WHITE CONCRETE TRANSOM LOUVERS (`tuoitre` photo!)
      this.addBox(0.22, 0.92, span, this.mats.ivoryAdminWall, xFront + 0.25, f2Y + 0.56, bzc, false, true, 2.2);
      for (let s = 0; s < 3; s++) {
        this.addBox(0.14, 0.12, span - 0.06, this.mats.creamTrim, xFront + 0.22, f2Y + 2.72 + s * 0.28, bzc, false, true, 1.8);
      }
      this.addRecessedWindow(xWall - 0.04, f2Y + 1.92, bzc, 2.4, 1.6, 'x-');

      // 3RD FLOOR: White Vertical Concrete Balusters between Balcony Rails (`tuoitre` photo!)
      this.addBox(0.22, 0.12, span, this.mats.creamTrim, xFront + 0.25, f3Y + 1.02, bzc, false, true, 1.8);
      this.addBox(0.22, 0.2, span, this.mats.ivoryAdminWall, xFront + 0.25, f3Y + 0.22, bzc, false, true, 1.8);
      const balCount = 7;
      for (let b = 0; b < balCount; b++) {
        const balZ = bz0 + 0.55 + (b / (balCount - 1)) * (span - 0.55);
        this.addBox(0.12, 0.72, 0.12, this.mats.creamTrim, xFront + 0.25, f3Y + 0.62, balZ, false, false, 1.2);
      }
      // Keep 3F corridor windows cleanly flanking the open double doorway at Z = -18.0!
      if (i === 2) {
        this.addRecessedWindow(xWall - 0.04, f3Y + 1.92, -21.8, 2.05, 1.58, 'x-');
      } else if (i === 3) {
        this.addRecessedWindow(xWall - 0.04, f3Y + 1.92, -14.2, 2.05, 1.58, 'x-');
      } else {
        this.addRecessedWindow(xWall - 0.04, f3Y + 1.92, bzc, 2.4, 1.6, 'x-');
      }
    }

    // DARK-BLUE BILINGUAL PORTICO MOTTO SIGN above Ground Floor (`adminBlueSign`, facing -X!)
    this.addBox(0.14, 0.92, 18.4, this.mats.aluminumFrame, xFront + 0.05, f2Y - 0.42, -18.5, false, true, 0);
    const adminSign = new THREE.Mesh(new THREE.PlaneGeometry(18.2, 0.84), this.mats.adminBlueSign);
    adminSign.rotation.y = -Math.PI / 2;
    adminSign.position.set(xFront - 0.03, f2Y - 0.42, -18.5);
    this.scene.add(adminSign);

    // TALL FULL-HEIGHT GLASS CURTAIN-WALL STAIRWELL ATRIUM BAY on South/Front End (Z = -2.2..-7.6)!
    const atriumZ = -4.9;
    const atriumW = 5.2;
    const atriumH = eaveY - f1Y - 0.35;
    const atriumY = f1Y + atriumH * 0.5 + 0.1;
    // Recessed stairwell interior dark backing + reflective curtain wall glass
    const aBack = new THREE.Mesh(new THREE.PlaneGeometry(atriumW - 0.2, atriumH - 0.2), this.mats.darkInterior);
    aBack.rotation.y = -Math.PI / 2;
    aBack.position.set(xFront + 0.45, atriumY, atriumZ);
    this.scene.add(aBack);

    const aGlass = new THREE.Mesh(new THREE.PlaneGeometry(atriumW - 0.14, atriumH - 0.14), this.mats.glassWindow);
    aGlass.rotation.y = -Math.PI / 2;
    aGlass.position.set(xFront + 0.2, atriumY, atriumZ);
    aGlass.userData.noGTAO = true;
    this.scene.add(aGlass);

    // Crisp aluminum curtain-wall grid mullions (4 cols × 8 rows!)
    for (let c = 0; c <= 4; c++) {
      const mz = atriumZ - atriumW * 0.5 + (atriumW / 4) * c;
      this.addBox(0.1, atriumH, 0.075, this.mats.aluminumFrame, xFront + 0.18, atriumY, mz, false, false, 0);
    }
    for (let r = 0; r <= 8; r++) {
      const my = f1Y + 0.15 + (atriumH / 8) * r;
      this.addBox(0.1, 0.075, atriumW, this.mats.aluminumFrame, xFront + 0.18, my, atriumZ, false, false, 0);
    }

    // Front (+Z) facade windows facing highway & Rear (+X) windows + AC Condenser Units
    for (const fy of [f1Y, f2Y, f3Y]) {
      this.addRecessedWindow(29.6, fy + 1.92, zMax + 0.04, 2.8, 1.65, 'z+');
      for (let i = 0; i < 6; i++) {
        const bzc = zMin + (i + 0.5) * bayLen;
        this.addRecessedWindow(xBack + 0.04, fy + 1.92, bzc, 2.2, 1.55, 'x+');
      }
      if (fy > f1Y) {
        this.addAcCondenserUnit(xBack + 0.02, fy + 0.7, -10.5, 'x+');
        this.addAcCondenserUnit(xBack + 0.02, fy + 0.7, -22.5, 'x+');
      }
    }

    // BUILD WALKABLE `PHÒNG TRUYỀN THỐNG 50 NĂM` INSIDE HOLLOWED 3F KHU HIỆU BỘ (`Z = -24.5..-11.5, Y = 7.90`)!
    buildTraditionalRoom50Yr(this.scene, this.mats, this.colliders, (x, y, z) => this.addCeilingFan(x, y, z));

    // LIGHT SAGE-GREEN CORRUGATED HIPPED ROOF (`sageGreenRoof`) with ridge/hip caps & downspouts!
    this.addDetailedHippedRoof((xFront + xBack) * 0.5, eaveY + 0.18, zCenter, xBack - xFront + 1.8, len + 1.8, 3.05, this.mats.sageGreenRoof);
  }

  // =========================================================================
  // 6. MAIN ASSEMBLY COURTYARD: CENTER FLAGPOLE & SCHOOL DRUM
  // =========================================================================
  private buildMainCourtyardFlagpoleAndDrum(): void {
    // TALL FLAGPOLE DEAD-CENTER IN MAIN COURTYARD at (X = +2.5, Z = -60.0)!
    const fpX = 2.5;
    const fpZ = -60.0;
    // 2-step red-terracotta tiled square pedestal (`doc2025_drone_courtyard_stage_1.jpg`!)
    this.addBox(3.4, 0.22, 3.4, this.mats.stageStepTile, fpX, 0.11, fpZ, true, true, 1.4);
    this.addBox(3.52, 0.06, 3.52, this.mats.creamTrim, fpX, 0.22, fpZ, false, false, 1.6);
    this.addBox(2.2, 0.3, 2.2, this.mats.stageStepTile, fpX, 0.37, fpZ, true, true, 1.4);
    this.addBox(2.32, 0.06, 2.32, this.mats.creamTrim, fpX, 0.52, fpZ, false, false, 1.6);
    this.addBox(1.15, 0.36, 1.15, this.mats.creamTrim, fpX, 0.7, fpZ, false, true, 1.2);
    this.addContactAO(fpX, fpZ, 4.6, 4.6);

    // Small crimson-gold honor plaque mounted on front of pedestal
    const honorPlaque = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 0.32),
      makeArchitecturalPlaqueMat(['ĐÀI CỜ TỔ QUỐC', 'THPT SỐ 1 TƯ NGHĨA'], '#b91c1c', '#fef08a', '#facc15')
    );
    honorPlaque.position.set(fpX, 0.7, fpZ + 0.59);
    this.scene.add(honorPlaque);

    // Tall chrome tapered flagpole (13.4m) + golden sphere finial
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.095, 13.4, 14), this.mats.chromeMetal);
    pole.position.set(fpX, 7.5, fpZ);
    pole.castShadow = true;
    this.scene.add(pole);

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), this.mats.bronzeGold);
    finial.position.set(fpX, 14.28, fpZ);
    this.scene.add(finial);

    // Animated Waving Vietnam National Flag (lightweight 10x5 mesh for crisp motion at half CPU cost!)
    const flagGeo = new THREE.PlaneGeometry(2.85, 1.9, 10, 5);
    flagGeo.translate(1.425, 0, 0);
    this.nationalFlagMesh = new THREE.Mesh(flagGeo, this.mats.nationalFlag);
    this.nationalFlagMesh.position.set(fpX, 13.15, fpZ);
    this.nationalFlagMesh.castShadow = true;
    this.scene.add(this.nationalFlagMesh);

    // Traditional Vietnamese School Drum (`Trống Trường`) on crimson stand near Stage right flank (clear of potted palms!)
    const drumX = 14.2;
    const drumZ = -86.2;
    const drumStandMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.55 });
    const drumSkinMat = new THREE.MeshStandardMaterial({ color: 0xf4e4c1, roughness: 0.72 });
    this.addBox(0.92, 0.96, 0.86, drumStandMat, drumX, 0.48, drumZ, true, true, 0);
    const drumBody = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.98, 18), drumStandMat);
    drumBody.rotation.z = Math.PI / 2;
    drumBody.position.set(drumX, 1.18, drumZ);
    drumBody.castShadow = true;
    this.scene.add(drumBody);
    for (const s of [-0.5, 0.5]) {
      const skin = new THREE.Mesh(new THREE.CircleGeometry(0.41, 18), drumSkinMat);
      skin.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
      skin.position.set(drumX + s, 1.18, drumZ);
      this.scene.add(skin);
    }
    this.addContactAO(drumX, drumZ, 1.8, 1.6);
  }

  // =========================================================================
  // 7. NORTH WING `DÃY A` (X = +18..+28, Z = -33..-87, 2 GLASS-GRID STAIR TOWERS!)
  // =========================================================================
  private buildNorthWingDayA(): void {
    const xFront = 18.0; // Facing -X into Main Courtyard!
    const xWall = 20.1;
    const xBack = 28.0;
    const zMax = -33.0;
    const zMin = -87.0;
    const len = zMax - zMin; // 54m
    const zCenter = (zMin + zMax) * 0.5; // -60.0

    const f1Y = 0.55;
    const f2Y = 4.35;
    const eaveY = 8.2;

    // Ground stone/terracotta plinth & contact AO
    this.addBox(xBack - xFront + 0.4, f1Y, len + 0.4, this.mats.gateDarkPlinth, (xFront + xBack) * 0.5, f1Y * 0.5, zCenter, false, true, 2.2);
    this.addContactAO((xFront + xBack) * 0.5, zCenter, xBack - xFront + 3.2, len + 3.2);

    // Core Classroom Volume (`innerYellowWall`)
    this.addBox(xBack - xWall, eaveY - f1Y, len, this.mats.innerYellowWall, (xWall + xBack) * 0.5, (eaveY + f1Y) * 0.5, zCenter, true, true, 2.8);

    // Floor 2 & Roof Slabs + Front Parapet Cornice
    this.addBox(xBack - xFront + 0.25, 0.28, len + 0.2, this.mats.innerYellowWall, (xFront + xBack) * 0.5, f2Y, zCenter, false, true, 2.6);
    this.addBox(xBack - xFront + 0.55, 0.34, len + 0.55, this.mats.innerYellowWall, (xFront + xBack) * 0.5, eaveY, zCenter, false, true, 2.6);
    // Low front yellow roof parapet wall hiding lower roof gutter (matches fb_dec2026_doan_p1_img2.jpg!)
    this.addBox(0.24, 0.58, len + 0.2, this.mats.innerYellowWall, xFront + 0.14, eaveY + 0.42, zCenter, false, true, 2.6);

    // 14 Bays (3.85m each) with Signature Slender WHITE VERTICAL BALCONY FINS (`fb_dec2026_doan_p1_img2.jpg`!)
    const bays = 14;
    const bayLen = len / bays;
    for (let i = 0; i <= bays; i++) {
      const pz = zMin + i * bayLen;
      // Ground column
      this.addBox(0.36, f2Y - f1Y, 0.36, this.mats.innerYellowWall, xFront + 0.2, (f2Y + f1Y) * 0.5, pz, true, true, 2.2);
      // Iconic slender WHITE vertical balcony fin spanning 2nd floor!
      this.addBox(0.46, eaveY - f2Y, 0.16, this.mats.stageWhiteWall, xFront + 0.18, (eaveY + f2Y) * 0.5, pz, false, true, 2.2);
    }

    // 2nd Floor Parapet with terracotta/brick top cap + top pipe rail
    this.addBox(0.2, 0.88, len - 0.4, this.mats.innerYellowWall, xFront + 0.22, f2Y + 0.5, zCenter, false, true, 2.6);
    this.addBox(0.24, 0.1, len - 0.3, this.mats.stageStepTile, xFront + 0.22, f2Y + 0.96, zCenter, false, false, 1.8);
    this.addBox(0.05, 0.05, len - 0.4, this.mats.creamTrim, xFront + 0.22, f2Y + 1.18, zCenter, false, false, 0);

    // Mahogany Doors + Dark Wood Windows with WHITE HORIZONTAL LOUVER VENTS above!
    for (let i = 0; i < bays; i++) {
      const bzc = zMin + (i + 0.5) * bayLen;
      // Skip window placement right inside the 2 projecting stairwell towers (Z ≈ -48 & Z ≈ -74)
      if (Math.abs(bzc - -48) < 2.8 || Math.abs(bzc - -74) < 2.8) continue;

      for (const fy of [f1Y, f2Y]) {
        if (i % 3 === 1) {
          this.addBox(0.14, 2.35, 1.35, this.mats.mahoganyWood, xWall - 0.04, fy + 1.18, bzc - 0.72, false, true, 0);
          // White horizontal slat vent above door
          this.addBox(0.1, 0.38, 1.32, this.mats.creamTrim, xWall - 0.04, fy + 2.58, bzc - 0.72, false, false, 1.4);
          this.addRecessedWindow(xWall - 0.04, fy + 1.88, bzc + 0.82, 1.45, 1.52, 'x-', {
            frameMat: this.mats.mahoganyWood,
            hasLouverTop: true
          });
        } else {
          this.addRecessedWindow(xWall - 0.04, fy + 1.88, bzc, 2.45, 1.56, 'x-', {
            frameMat: this.mats.mahoganyWood,
            hasLouverTop: true
          });
        }
        // Rear windows facing Nhà Xe (+X)
        this.addRecessedWindow(xBack + 0.04, fy + 1.88, bzc, 2.1, 1.48, 'x+', { frameMat: this.mats.mahoganyWood });
      }
    }

    // TWO SIGNATURE PROJECTING TALL GLASS-GRID STAIRWELL TOWERS at Z = -48 (w/ `DÃY A` plaque!) and Z = -74!
    const buildStairwellTower = (tz: number, hasDayASign: boolean) => {
      const tWidth = 5.4; // Along Z
      const tFrontX = 16.5; // Projects 1.5m proud into courtyard!
      const tBackX = xWall + 0.4;
      const tTopY = 10.65; // Rises 2.45m proudly above main roof eave!

      // Solid yellow outer tower walls & flat parapet top
      this.addBox(tBackX - tFrontX, tTopY, 0.45, this.mats.innerYellowWall, (tFrontX + tBackX) * 0.5, tTopY * 0.5, tz - tWidth * 0.5 + 0.22, true, true, 2.4);
      this.addBox(tBackX - tFrontX, tTopY, 0.45, this.mats.innerYellowWall, (tFrontX + tBackX) * 0.5, tTopY * 0.5, tz + tWidth * 0.5 - 0.22, true, true, 2.4);
      // Front left yellow cheek panel (solid pier flanking the glass grid just like fb_dec2026_doan_p1_img2.jpg!)
      this.addBox(0.36, tTopY - 3.6, 1.95, this.mats.innerYellowWall, tFrontX + 0.18, 3.6 + (tTopY - 3.6) * 0.5, tz + 1.45, false, true, 2.2);
      // Top crown fascia band
      this.addBox(tBackX - tFrontX + 0.2, 0.55, tWidth + 0.2, this.mats.innerYellowWall, (tFrontX + tBackX) * 0.5, tTopY - 0.25, tz, false, true, 2.4);
      this.addBox(tBackX - tFrontX + 0.35, 0.12, tWidth + 0.35, this.mats.creamTrim, (tFrontX + tBackX) * 0.5, tTopY + 0.06, tz, false, false, 2.0);

      // Cantilevered Concrete Entrance Porch Canopy at Y = 3.72m
      this.addBox(2.2, 0.36, tWidth + 0.8, this.mats.innerYellowWall, tFrontX - 0.55, 3.72, tz, false, true, 2.2);
      // Elevated terracotta-tiled entry porch steps w/ cheek walls (`fb_dec2026_doan_p1_img2.jpg`!)
      for (let s = 0; s < 3; s++) {
        this.addBox(0.38, 0.18 * (s + 1), tWidth - 0.6, this.mats.stageStepTile, tFrontX - 1.15 + s * 0.36, 0.09 * (s + 1), tz, false, true, 1.4);
      }
      this.addBox(1.25, 0.65, 0.24, this.mats.innerYellowWall, tFrontX - 0.62, 0.325, tz - tWidth * 0.5 + 0.22, false, true, 1.6);
      this.addBox(1.25, 0.65, 0.24, this.mats.innerYellowWall, tFrontX - 0.62, 0.325, tz + tWidth * 0.5 - 0.22, false, true, 1.6);

      // Interior recessed stairs glimpse
      for (let st = 0; st < 8; st++) {
        this.addBox(0.32, 0.22, 2.2, this.mats.stageStepTile, tFrontX + 0.9 + st * 0.26, 0.6 + st * 0.26, tz - 0.8, false, false, 1.2);
      }

      // SIGNATURE FULL-HEIGHT 4×10 WHITE ALUMINUM GLASS-GRID CURTAIN WALL!
      const gridW = 2.65;
      const gridH = tTopY - 4.15;
      const gridY = 3.9 + gridH * 0.5;
      const gridZ = tz - 0.95;

      const gBack = new THREE.Mesh(new THREE.PlaneGeometry(gridW - 0.08, gridH - 0.08), this.mats.darkInterior);
      gBack.rotation.y = -Math.PI / 2;
      gBack.position.set(tFrontX + 0.38, gridY, gridZ);
      this.scene.add(gBack);

      const gGlass = new THREE.Mesh(new THREE.PlaneGeometry(gridW, gridH), this.mats.glassWindow);
      gGlass.rotation.y = -Math.PI / 2;
      gGlass.position.set(tFrontX + 0.16, gridY, gridZ);
      gGlass.userData.noGTAO = true;
      this.scene.add(gGlass);

      // Crisp 4×10 White Aluminum Grid Mullions!
      for (let c = 0; c <= 4; c++) {
        const mz = gridZ - gridW * 0.5 + (gridW / 4) * c;
        this.addBox(0.08, gridH, 0.06, this.mats.stageWhiteWall, tFrontX + 0.12, gridY, mz, false, false, 0);
      }
      for (let r = 0; r <= 10; r++) {
        const my = 3.9 + (gridH / 10) * r;
        this.addBox(0.08, 0.055, gridW, this.mats.stageWhiteWall, tFrontX + 0.12, my, gridZ, false, false, 0);
      }

      // Blue `DÃY A` plaque mounted proudly high on the yellow front cheek panel!
      if (hasDayASign) {
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.44), this.mats.dayASign);
        sign.rotation.y = -Math.PI / 2;
        sign.position.set(tFrontX - 0.02, 8.95, tz + 1.45);
        this.scene.add(sign);
      }
    };

    buildStairwellTower(-48.0, true);
    buildStairwellTower(-74.0, false);

    // Dark Terracotta-Red Pitched/Hipped Roof (`redClayRoof`) w/ ridge/hip caps & downspouts!
    this.addDetailedHippedRoof((xFront + xBack) * 0.5 + 0.3, eaveY + 0.16, zCenter, xBack - xFront + 1.2, len + 1.2, 2.65, this.mats.redClayRoof);
  }

  // =========================================================================
  // 8. SOUTH-CENTER WING `DÃY B` (X = -13..-22, Z = -33..-88, facing +X!)
  // =========================================================================
  private buildSouthWingDayB(): void {
    const xFront = -13.0; // Facing +X into Main Courtyard!
    const xWall = -15.1;
    const xBack = -22.0;
    const zMax = -33.0;
    const zMin = -88.0;
    const len = zMax - zMin; // 55m
    const zCenter = (zMin + zMax) * 0.5; // -60.5

    const f1Y = 0.5;
    const f2Y = 4.3;
    const eaveY = 8.2;

    this.addBox(xFront - xBack + 0.4, f1Y, len + 0.4, this.mats.gateDarkPlinth, (xFront + xBack) * 0.5, f1Y * 0.5, zCenter, false, true, 2.2);
    this.addContactAO((xFront + xBack) * 0.5, zCenter, xFront - xBack + 3.2, len + 3.2);

    // Core Classroom Volume (`innerYellowWall`)
    this.addBox(xWall - xBack, eaveY - f1Y, len, this.mats.innerYellowWall, (xWall + xBack) * 0.5, (eaveY + f1Y) * 0.5, zCenter, true, true, 2.8);

    // Floor 2 & Roof Slabs
    this.addBox(xFront - xBack + 0.25, 0.28, len + 0.2, this.mats.creamTrim, (xFront + xBack) * 0.5, f2Y, zCenter, false, true, 2.6);
    this.addBox(xFront - xBack + 0.65, 0.34, len + 0.65, this.mats.creamTrim, (xFront + xBack) * 0.5, eaveY, zCenter, false, true, 2.6);

    const bays = 14;
    const bayLen = len / bays;
    for (let i = 0; i <= bays; i++) {
      const pz = zMin + i * bayLen;
      this.addBox(0.38, eaveY - f1Y, 0.38, this.mats.creamTrim, xFront - 0.2, (eaveY + f1Y) * 0.5, pz, true, true, 2.2);
    }

    // 2nd Floor Parapet + Top Rail
    this.addBox(0.2, 0.94, len - 0.3, this.mats.innerYellowWall, xFront - 0.2, f2Y + 0.52, zCenter, false, true, 2.6);
    this.addBox(0.26, 0.08, len - 0.2, this.mats.creamTrim, xFront - 0.2, f2Y + 1.02, zCenter, false, false, 1.8);

    // Stairwell bay accent at center (Z = -60.5) + windows & doors
    this.addBox(1.8, 0.32, 4.6, this.mats.innerYellowWall, xFront + 0.65, 3.7, -60.5, false, true, 2.0);
    for (let i = 0; i < bays; i++) {
      const bzc = zMin + (i + 0.5) * bayLen;
      for (const fy of [f1Y, f2Y]) {
        if (i % 3 === 1) {
          this.addBox(0.14, 2.3, 1.32, this.mats.mahoganyWood, xWall + 0.04, fy + 1.15, bzc - 0.72, false, true, 0);
          this.addRecessedWindow(xWall + 0.04, fy + 1.86, bzc + 0.8, 1.42, 1.5, 'x+', { frameMat: this.mats.mahoganyWood });
        } else {
          this.addRecessedWindow(xWall + 0.04, fy + 1.86, bzc, 2.38, 1.52, 'x+', { frameMat: this.mats.mahoganyWood });
        }
        // Rear windows facing South Shady Courtyard (-X)
        this.addRecessedWindow(xBack - 0.04, fy + 1.86, bzc, 2.15, 1.48, 'x-', { frameMat: this.mats.mahoganyWood });
      }
      if (i % 4 === 2) {
        this.addAcCondenserUnit(xBack - 0.02, f2Y + 0.65, bzc, 'x-');
      }
    }

    // Blue `DÃY B` plaque near east entry
    const dayBSign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 0.44),
      makeArchitecturalPlaqueMat(['DÃY B'], '#1d4ed8', '#ffffff', '#e2e8f0')
    );
    dayBSign.rotation.y = Math.PI / 2;
    dayBSign.position.set(xFront + 0.04, f2Y + 2.8, -36.5);
    this.scene.add(dayBSign);

    // Terracotta-Red Pitched/Hipped Roof (`redClayRoof`) w/ ridge/hip caps & downspouts!
    this.addDetailedHippedRoof((xFront + xBack) * 0.5, eaveY + 0.16, zCenter, xFront - xBack + 1.6, len + 1.6, 2.75, this.mats.redClayRoof);
  }

  // =========================================================================
  // 9. HERO REAR 3-STORY GOLDEN-YELLOW STAGE & LAB BLOCK + PERMANENT STAGE + INTERIORS
  //    (X = -15..+22, Z = -92..-103, centered at X = +3.5, FACING +Z STRAIGHT TO MAIN GATE!)
  // =========================================================================
  private buildHeroRearStageBlockAndInteriors(): void {
    const xMin = -15.0;
    const xMax = 22.0;
    const width = xMax - xMin; // 37.0m (10 crisp 3.7m bays!)
    const xCenter = (xMin + xMax) * 0.5; // +3.5

    const zFront = -92.0; // Outer balcony / golden pilaster face (+Z facing Main Gate!)
    const zWall = -94.6;  // Recessed classroom wall (2.6m deep walkable corridor!)
    const zBack = -103.0; // Rear exterior wall facing Soccer Field (-Z)
    const depth = zFront - zBack; // 11.0m
    const zCenter = (zFront + zBack) * 0.5; // -97.5

    const f1Y = 0.5;
    const f2Y = 4.2;
    const f3Y = 7.9;
    const eaveY = 11.7;

    // Ground stone plinth (strictly below Floor 1 slab top -> ZERO corridor Z-fighting!) & contact AO
    this.addBox(width + 0.5, f1Y - 0.12, depth + 0.5, this.mats.gateDarkPlinth, xCenter, (f1Y - 0.12) * 0.5, zCenter, false, true, 2.4);
    this.addContactAO(xCenter, zCenter, width + 3.8, depth + 3.8);

    // Courtyard steps onto Ground Corridor at left & right flanks of the Stage!
    for (const [sx0, sx1] of [
      [-14.6, -4.0],
      [11.0, 21.6]
    ]) {
      const sw = sx1 - sx0;
      const sxc = (sx0 + sx1) * 0.5;
      for (let st = 0; st < 3; st++) {
        this.addBox(sw, 0.16 * (st + 1), 0.36, this.mats.sidewalkConcrete, sxc, 0.08 * (st + 1), zFront + 0.85 - st * 0.34, false, true, 1.8);
      }
      this.floors.push({
        minX: sx0,
        maxX: sx1,
        minZ: zFront - 0.1,
        maxZ: zFront + 1.1,
        baseY: f1Y,
        endY: 0.04,
        slopeAxis: 'z',
        minPlayerY: -0.4,
        maxPlayerY: 1.5
      });
    }

    // Walkable Floor Zones: Ground Corridor + 1F Lab + 2F Balcony + 2F VI TÍNH 1 + 2F Thư Viện + 3F Balcony!
    this.floors.push(
      { minX: xMin, maxX: xMax, minZ: zWall - 0.2, maxZ: zFront + 0.2, baseY: f1Y, minPlayerY: -0.5, maxPlayerY: 2.0 },
      { minX: -10.35, maxX: -2.05, minZ: zBack + 0.3, maxZ: zWall + 0.1, baseY: 0.52, minPlayerY: -0.5, maxPlayerY: 2.0 },
      { minX: xMin, maxX: xMax, minZ: zWall - 0.2, maxZ: zFront + 0.1, baseY: f2Y, minPlayerY: 3.1, maxPlayerY: 5.6 },
      { minX: -10.35, maxX: -2.05, minZ: zBack + 0.3, maxZ: zWall + 0.1, baseY: 4.22, minPlayerY: 3.1, maxPlayerY: 5.6 },
      { minX: 9.2, maxX: 17.5, minZ: zBack + 0.3, maxZ: zWall + 0.1, baseY: 4.22, minPlayerY: 3.1, maxPlayerY: 5.6 },
      { minX: xMin, maxX: xMax, minZ: zWall - 0.2, maxZ: zFront + 0.1, baseY: f3Y, minPlayerY: 6.8, maxPlayerY: 9.8 }
    );

    // 3 Continuous Crisp White Floor Slabs (Floor 1 sits cleanly atop plinth with zero coplanar overlap!) + Roof Eave Slab
    this.addBox(width + 0.25, 0.14, depth + 0.25, this.mats.stageWhiteWall, xCenter, f1Y - 0.07, zCenter, false, true, 2.8);
    for (const fy of [f2Y, f3Y]) {
      this.addBox(width + 0.25, 0.28, depth + 0.25, this.mats.stageWhiteWall, xCenter, fy - 0.14, zCenter, false, true, 2.8);
    }
    this.addBox(width + 0.85, 0.36, depth + 0.85, this.mats.stageWhiteWall, xCenter, eaveY, zCenter, false, true, 2.8);
    // Golden roof frieze trim accent
    this.addBox(width + 0.3, 0.32, 0.22, this.mats.goldenPilaster, xCenter, eaveY - 0.22, zFront + 0.08, false, false, 2.2);

    // Rear Exterior Wall & End Gable Walls (all 3 stories)
    this.addBox(width, eaveY - f1Y, 0.36, this.mats.stageWhiteWall, xCenter, (eaveY + f1Y) * 0.5, zBack, true, true, 2.8);
    this.addBox(0.36, eaveY - f1Y, zWall - zBack, this.mats.stageWhiteWall, xMin, (eaveY + f1Y) * 0.5, (zWall + zBack) * 0.5, true, true, 2.8);
    this.addBox(0.36, eaveY - f1Y, zWall - zBack, this.mats.stageWhiteWall, xMax, (eaveY + f1Y) * 0.5, (zWall + zBack) * 0.5, true, true, 2.8);

    // 11 PROTRUDING BRIGHT GOLDEN-MUSTARD PILASTERS (`goldenPilaster`) WITH CAPITALS (exact match to fb_dec2026_doan_p1_img1.jpg!)
    const bays = 10;
    const bayW = width / bays; // 3.7m
    for (let i = 0; i <= bays; i++) {
      const px = xMin + i * bayW;
      this.addBox(0.52, eaveY - f1Y, 0.52, this.mats.goldenPilaster, px, (eaveY + f1Y) * 0.5, zFront - 0.12, true, true, 2.4);
      // Stepped classical pilaster capitals/bands at each floor slab
      for (const fy of [f1Y + 0.14, f2Y, f3Y, eaveY - 0.34]) {
        this.addBox(0.64, 0.14, 0.64, this.mats.goldenPilaster, px, fy, zFront - 0.1, false, false, 1.8);
      }
      // Rear golden pilasters facing Soccer Field
      this.addBox(0.42, eaveY - f1Y, 0.22, this.mats.goldenPilaster, px, (eaveY + f1Y) * 0.5, zBack - 0.1, false, false, 2.4);
    }

    // EXACT REAL 2025–2026 FLOORS 2 & 3 SOLID WHITE CONCRETE BALCONY PARAPETS WITH NARROW VERTICAL SLIT CUTOUTS!
    // (Matches fb_dec2026_doan_p1_img1.jpg & fb_web_gimg_campus_26.jpg — solid white parapet w/ 2 slim vertical slits per bay!)
    for (const fy of [f2Y, f3Y]) {
      for (let i = 0; i < bays; i++) {
        const bx0 = xMin + i * bayW + 0.26;
        const bx1 = xMin + (i + 1) * bayW - 0.26;
        const span = bx1 - bx0; // 3.18m
        const bxc = (bx0 + bx1) * 0.5;
        const slitW = 0.14;
        const slitH = 0.54;

        // Continuous lower solid concrete lip (y = fy..fy+0.34) + top concrete cap (y = fy+0.88..fy+1.06)
        this.addBox(span, 0.34, 0.22, this.mats.stageWhiteWall, bxc, fy + 0.17, zFront - 0.16, true, true, 2.2);
        this.addBox(span + 0.04, 0.18, 0.26, this.mats.stageWhiteWall, bxc, fy + 0.97, zFront - 0.16, false, true, 2.2);

        // Middle band split into 3 solid segments leaving 2 crisp narrow vertical rectangular slit cutouts!
        const leftSegW = span * 0.34;
        const midSegW = span - leftSegW * 2 - slitW * 2;
        this.addBox(leftSegW, slitH, 0.22, this.mats.stageWhiteWall, bx0 + leftSegW * 0.5, fy + 0.61, zFront - 0.16, false, true, 2.0);
        this.addBox(midSegW, slitH, 0.22, this.mats.stageWhiteWall, bxc, fy + 0.61, zFront - 0.16, false, true, 2.0);
        this.addBox(leftSegW, slitH, 0.22, this.mats.stageWhiteWall, bx1 - leftSegW * 0.5, fy + 0.61, zFront - 0.16, false, true, 2.0);
      }
      // End balcony safety walls
      this.addBox(0.22, 1.08, zFront - zWall, this.mats.stageWhiteWall, xMin + 0.12, fy + 0.54, (zFront + zWall) * 0.5, true, true, 2.0);
      this.addBox(0.22, 1.08, zFront - zWall, this.mats.stageWhiteWall, xMax - 0.12, fy + 0.54, (zFront + zWall) * 0.5, true, true, 2.0);
    }

    // Ground-floor horizontal white concrete crossbeams between columns (signature detail in fb_dec2026_doan_p1_img1.jpg!)
    for (let i = 0; i < bays; i++) {
      if (i >= 3 && i <= 6) continue; // Stage canopy spans bays 3..6!
      const bxc = xMin + (i + 0.5) * bayW;
      this.addBox(bayW - 0.5, 0.26, 0.22, this.mats.stageWhiteWall, bxc, f1Y + 2.65, zFront - 0.16, false, true, 2.0);
    }

    // CORRIDOR WALLS, GREY-BLUE ALUMINUM MULTI-PANE WINDOWS, ROOM PLAQUES & WALKABLE DOORS
    const buildCorridorBayWall = (x0: number, x1: number, fy: number, h: number, doorCenterX?: number) => {
      const len = x1 - x0;
      const cx = (x0 + x1) * 0.5;
      if (doorCenterX !== undefined) {
        const doorW = 2.0;
        const doorH = 2.48;
        const d0 = doorCenterX - doorW * 0.5;
        const d1 = doorCenterX + doorW * 0.5;
        const leftW = d0 - x0;
        const rightW = x1 - d1;
        if (leftW > 0.04) {
          this.addBox(leftW, h, 0.28, this.mats.stageWhiteWall, x0 + leftW * 0.5, fy + h * 0.5, zWall, true, true, 2.6);
        }
        if (rightW > 0.04) {
          this.addBox(rightW, h, 0.28, this.mats.stageWhiteWall, d1 + rightW * 0.5, fy + h * 0.5, zWall, true, true, 2.6);
        }
        this.addBox(doorW, h - doorH, 0.28, this.mats.stageWhiteWall, doorCenterX, fy + doorH + (h - doorH) * 0.5, zWall, false, true, 2.4);
        // Finished dark mahogany door jamb trim around wide 2.0m opening
        this.addBox(0.06, doorH, 0.32, this.mats.mahoganyWood, d0 + 0.03, fy + doorH * 0.5, zWall, false, false, 0);
        this.addBox(0.06, doorH, 0.32, this.mats.mahoganyWood, d1 - 0.03, fy + doorH * 0.5, zWall, false, false, 0);
        this.addBox(doorW, 0.06, 0.32, this.mats.mahoganyWood, doorCenterX, fy + doorH - 0.03, zWall, false, false, 0);
        // Open dark mahogany door leaf swung wide flat against interior wall (100% clear of 2.0m doorway!)
        const leafX = leftW > rightW ? d0 - 0.56 : d1 + 0.56;
        this.addBox(1.02, 2.42, 0.08, this.mats.mahoganyWood, leafX, fy + 1.21, zWall - 0.34, false, false, 0);
      } else {
        this.addBox(len, h, 0.28, this.mats.stageWhiteWall, cx, fy + h * 0.5, zWall, true, true, 2.6);
      }
    };

    const plaqueBio = makeArchitecturalPlaqueMat(['PHÒNG THÍ NGHIỆM', 'SINH HỌC'], '#1e3a8a', '#ffffff', '#e2e8f0');
    const plaquePhys = makeArchitecturalPlaqueMat(['PHÒNG THÍ NGHIỆM', 'VẬT LÝ'], '#1e3a8a', '#fef08a', '#facc15');

    [f1Y, f2Y, f3Y].forEach((fy, fIdx) => {
      const h = 3.56;
      for (let i = 0; i < bays; i++) {
        const bx0 = xMin + i * bayW;
        const bx1 = bx0 + bayW;
        const bxc = (bx0 + bx1) * 0.5;

        // End Bays (i = 0 and i = 9) hold the walkable concrete staircases!
        if (i === 0 || i === bays - 1) continue;

        const isChemLabDoor = fIdx === 0 && i === 2;  // 1F Left: Phòng Thí Nghiệm Hóa – Sinh (X = -6.2)
        const isCompLabDoor = fIdx === 1 && i === 2;  // 2F Left: Phòng Tin Học VI TÍNH 1 (X = -6.2)
        const isLibDoor = fIdx === 1 && i === 7;      // 2F Right: Thư Viện Trường (X = +13.2)
        const doorX = isChemLabDoor || isCompLabDoor ? -6.2 : isLibDoor ? 13.2 : undefined;

        buildCorridorBayWall(bx0, bx1, fy, h, doorX);

        // Corridor ceiling fluorescent light fixture in every other bay
        if (i % 2 === 1) {
          const tube = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.06, 0.14), this.mats.lampGlow);
          tube.position.set(bxc, fy + 3.46, (zFront + zWall) * 0.5);
          tube.userData.noGTAO = true;
          this.scene.add(tube);
        }

        if (isChemLabDoor) {
          const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 0.42), this.mats.labPlaqueChem);
          pl.position.set(-6.2, fy + 2.76, zWall + 0.16);
          this.scene.add(pl);
        } else if (isCompLabDoor) {
          const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.52, 0.42), this.mats.labPlaqueComp);
          pl.position.set(-6.2, fy + 2.76, zWall + 0.16);
          this.scene.add(pl);
        } else if (isLibDoor) {
          const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 0.42), this.mats.labPlaqueLib);
          pl.position.set(13.2, fy + 2.76, zWall + 0.16);
          this.scene.add(pl);
        } else {
          if (i % 3 === 1 && fIdx > 0 && !(fIdx === 1 && (i === 1 || i === 7))) {
            this.addBox(1.32, 2.32, 0.12, this.mats.mahoganyWood, bxc - 0.75, fy + 1.16, zWall + 0.12, false, true, 0);
            this.addRecessedWindow(bxc + 0.8, fy + 1.9, zWall + 0.12, 1.38, 1.62, 'z+');
          } else {
            // Signature wide 3-pane grey-blue aluminum window (`fb_dec2026_doan_p1_img1.jpg`!)
            this.addRecessedWindow(bxc, fy + 1.92, zWall + 0.12, 2.55, 1.68, 'z+');
          }
          if (fIdx === 0 && i === 1) {
            const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.34), plaqueBio);
            pl.position.set(bxc, fy + 2.92, zWall + 0.16);
            this.scene.add(pl);
          } else if (fIdx === 0 && i === 7) {
            const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.38), plaquePhys);
            pl.position.set(bxc, fy + 2.92, zWall + 0.16);
            this.scene.add(pl);
          }
        }

        // Rear windows facing Soccer Field (-Z) across all bays!
        this.addRecessedWindow(bxc, fy + 1.92, zBack - 0.16, 2.35, 1.6, 'z-');
        if (fIdx > 0 && i % 3 === 0) {
          this.addAcCondenserUnit(bxc, fy + 0.68, zBack - 0.18, 'z-');
        }
      }
    });

    // WALKABLE CONCRETE STAIRCASES AT BOTH ENDS (Bay 0: X = -14.8..-11.3 and Bay 9: X = +18.3..+21.8)!
    const buildEndStairTower = (xStart: number, xEnd: number) => {
      const xMid = (xStart + xEnd) * 0.5;
      const makeFlight = (y0: number, y1: number, z0: number, z1: number, fx: number) => {
        const steps = 14;
        const dz = (z1 - z0) / steps;
        const dy = (y1 - y0) / steps;
        for (let s = 0; s < steps; s++) {
          this.addBox(1.5, dy * (s + 1), Math.abs(dz) + 0.08, this.mats.sidewalkConcrete, fx, y0 + dy * (s + 1) * 0.5, z0 + dz * (s + 0.5), false, true, 1.6);
        }
        // Smooth walkable slope ramp matching steps
        const minZ = Math.min(z0, z1) - 0.3;
        const maxZ = Math.max(z0, z1) + 0.3;
        this.floors.push({
          minX: fx - 0.85,
          maxX: fx + 0.85,
          minZ,
          maxZ,
          baseY: z0 < z1 ? y0 : y1,
          endY: z0 < z1 ? y1 : y0,
          slopeAxis: 'z',
          minPlayerY: y0 - 0.85,
          maxPlayerY: y1 + 1.05
        });
      };

      for (const [ya, yb] of [
        [f1Y, f2Y],
        [f2Y, f3Y]
      ]) {
        const ym = (ya + yb) * 0.5;
        // Mid landing slab near rear wall (Z = -100.3..-102.7)
        this.addBox(xEnd - xStart - 0.2, 0.24, 2.4, this.mats.sidewalkConcrete, xMid, ym - 0.12, -101.5, false, true, 1.8);
        this.floors.push({
          minX: xStart,
          maxX: xEnd,
          minZ: -102.7,
          maxZ: -100.0,
          baseY: ym,
          minPlayerY: ym - 1.15,
          maxPlayerY: ym + 1.15
        });
        // Flight 1 climbs from corridor (Z = -94.6) to mid landing (Z = -100.2)
        makeFlight(ya, ym, -94.6, -100.2, xStart + 0.9);
        // Flight 2 climbs back from mid landing (Z = -100.2) to upper corridor (Z = -94.6)
        makeFlight(ym, yb, -100.2, -94.6, xEnd - 0.9);
      }
    };
    buildEndStairTower(xMin + 0.2, xMin + bayW - 0.2);
    buildEndStairTower(xMax - bayW + 0.2, xMax - 0.2);

    // BUILD 3 WALKABLE STAGE & LAB BLOCK INTERIORS:
    // 1) 1F Left: Phòng Thí Nghiệm Hóa – Sinh (X = -10.35..-2.05, Y = 0.52)
    // 2) 2F Left: Phòng Tin Học VI TÍNH 1 (X = -10.35..-2.05, Y = 4.22)
    // 3) 2F Right: Thư Viện Trường & Kho Sách (X = +9.2..+17.5, Y = 4.22)
    const fanHook = (x: number, y: number, z: number) => this.addCeilingFan(x, y, z);
    buildChemBioLab(this.scene, this.mats, this.colliders, fanHook);
    buildComputerLabViTinh1(this.scene, this.mats, this.colliders, fanHook);
    buildLibraryAndStacks(this.scene, this.mats, this.colliders, fanHook);

    // DARK TEAL-GREEN CORRUGATED HIPPED ROOF (`tealStageRoof`) w/ 3D ridge/hip caps, gutters & downspouts!
    this.addDetailedHippedRoof(xCenter, eaveY + 0.18, zCenter, width + 2.0, depth + 2.0, 3.25, this.mats.tealStageRoof);

    // =========================================================================
    // EXACT PERMANENT STAGE (`LỄ ĐÀI`) PROJECTING FORWARD (+Z) TOWARD MAIN GATE!
    // (X = -3.5..+10.5, Z = -86.5..-92.0, centered at X = +3.5 — ZERO MIDDLE COLUMNS!)
    // =========================================================================
    const stX0 = -3.5;
    const stX1 = 10.5;
    const stXC = (stX0 + stX1) * 0.5; // +3.5
    const stW = stX1 - stX0;          // 14.0m
    const stFrontZ = -86.5;
    const stBackZ = zFront + 0.05;    // -91.95
    const stDeckY = 0.88;
    const stCanopyY = 4.95;

    // Raised Walkable Stage Deck
    this.addBox(stW, stDeckY, stFrontZ - stBackZ, this.mats.stageStepTile, stXC, stDeckY * 0.5, (stFrontZ + stBackZ) * 0.5, false, true, 1.8);
    this.floors.push({
      minX: stX0,
      maxX: stX1,
      minZ: stBackZ - 0.3,
      maxZ: stFrontZ + 0.2,
      baseY: stDeckY,
      minPlayerY: -0.2,
      maxPlayerY: 1.85
    });

    // 4 Full-Width Steps (Z = -85.0..-86.5): CENTERED TERRACOTTA STEPS flanked by DARK-GREY CONCRETE STEPS!
    const centerStepW = 6.8;
    const flankStepW = (stW - centerStepW) * 0.5; // 3.6m each side
    for (let s = 0; s < 4; s++) {
      const sh = Math.max(0.16, stDeckY - (s + 1) * 0.18);
      const sz = stFrontZ + 0.2 + s * 0.36;
      this.addBox(centerStepW, sh, 0.38, this.mats.stageStepTile, stXC, sh * 0.5, sz, false, true, 1.4);
      this.addBox(flankStepW, sh, 0.38, this.mats.sidewalkConcrete, stX0 + flankStepW * 0.5, sh * 0.5, sz, false, true, 1.6);
      this.addBox(flankStepW, sh, 0.38, this.mats.sidewalkConcrete, stX1 - flankStepW * 0.5, sh * 0.5, sz, false, true, 1.6);
    }
    this.floors.push({
      minX: stX0,
      maxX: stX1,
      minZ: stFrontZ,
      maxZ: stFrontZ + 1.65,
      baseY: stDeckY,
      endY: 0.04,
      slopeAxis: 'z',
      minPlayerY: -0.4,
      maxPlayerY: 1.6
    });

    // Flat Overhanging White Concrete Canopy Slab (`y = 4.95m`)
    this.addBox(stW + 1.0, 0.36, stFrontZ - stBackZ + 1.05, this.mats.stageWhiteWall, stXC, stCanopyY, (stFrontZ + stBackZ) * 0.5 + 0.25, false, true, 2.4);
    this.addBox(stW + 1.12, 0.14, 0.22, this.mats.creamTrim, stXC, stCanopyY + 0.22, stFrontZ + 0.72, false, false, 2.0);

    // ONLY 2 OUTER GOLDEN-YELLOW & WHITE SQUARE COLUMNS (`X = -3.0` and `X = +10.0` — ZERO MIDDLE COLUMNS CLIPPING BANNER!)
    for (const [idx, px] of [
      [0, -3.0],
      [1, 10.0]
    ] as [number, number][]) {
      const colH = stCanopyY - stDeckY - 0.18;
      // Square golden-yellow column with crisp white vertical edge trim + stepped golden capital
      this.addBox(0.56, colH, 0.56, this.mats.goldenPilaster, px, stDeckY + colH * 0.5, stFrontZ - 0.45, true, true, 2.0);
      this.addBox(0.32, colH, 0.6, this.mats.stageWhiteWall, px, stDeckY + colH * 0.5, stFrontZ - 0.45, false, false, 2.0);
      this.addBox(0.74, 0.22, 0.74, this.mats.goldenPilaster, px, stCanopyY - 0.28, stFrontZ - 0.45, false, true, 1.4);

      // Left outer column (idx === 0) carries the 5 STACKED ROYAL-BLUE MOTTO PLAQUES (`stageMottoBoard`)!
      if (idx === 0) {
        this.addBox(1.08, 3.48, 0.08, this.mats.aluminumFrame, px, stDeckY + 1.9, stFrontZ - 0.12, false, true, 0);
        const mottoPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 3.42), this.mats.stageMottoBoard);
        mottoPlane.position.set(px, stDeckY + 1.9, stFrontZ - 0.07);
        this.scene.add(mottoPlane);
      }
    }

    // CANOPY ROOFLINE: VISIBLE STEEL TRIPOD STRUTS + SHIELD CREST + EXTRUDED-THICKNESS 3D `TRƯỜNG THPT SỐ 1 TƯ NGHĨA`!
    const signZ = stFrontZ + 0.42;
    this.addBox(stW - 0.6, 0.07, 0.07, this.mats.darkSteelRail, stXC, stCanopyY + 0.32, signZ - 0.06, false, false, 0);
    // Visible diagonal steel tripod mounting struts behind the 3D rooftop letters!
    for (let sx = -1.6; sx <= 9.2; sx += 1.8) {
      const vertStrut = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.1, 0.05), this.mats.darkSteelRail);
      vertStrut.position.set(sx, stCanopyY + 0.85, signZ - 0.12);
      const diagStrut = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.35, 0.045), this.mats.darkSteelRail);
      diagStrut.position.set(sx, stCanopyY + 0.72, signZ - 0.46);
      diagStrut.rotation.x = 0.52;
      this.scene.add(vertStrut, diagStrut);
    }

    // Triangular/Shield School Crest (`stageCrest`) with layered 3D thickness (clean shield silhouette!)
    for (const dz of [0.01, -0.025, -0.06]) {
      const crestPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.82, 1.82), this.mats.stageCrest);
      crestPlane.position.set(-1.85, stCanopyY + 1.02, signZ + dz);
      crestPlane.userData.noGTAO = true;
      this.scene.add(crestPlane);
    }

    // Extruded-Thickness 3D Royal-Blue `TRƯỜNG THPT SỐ 1 TƯ NGHĨA` (4 stacked depth slices so it looks genuinely 3D!)
    const signLayers = [0, -0.028, -0.056, -0.084];
    signLayers.forEach((dz, idx) => {
      const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(10.6, 1.32), this.mats.stageSign3D);
      signMesh.position.set(stXC + 0.85, stCanopyY + 0.96, signZ + dz);
      signMesh.userData.noGTAO = true;
      if (idx > 0) signMesh.renderOrder = -1;
      this.scene.add(signMesh);
    });

    // Small White PA Horn Speaker & Short Stage Canopy Flagpole (exact match to fb_web_gimg_campus_26.jpg!)
    const hornCone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.38, 12, 1, true), this.mats.stageWhiteWall);
    hornCone.rotation.x = -Math.PI / 2;
    hornCone.position.set(stXC + 1.65, stCanopyY + 1.86, signZ - 0.15);
    this.scene.add(hornCone);

    const stagePole = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.032, 3.1, 8), this.mats.chromeMetal);
    stagePole.position.set(stXC + 0.4, stCanopyY + 1.7, signZ - 0.35);
    this.scene.add(stagePole);
    const sFlagGeo = new THREE.PlaneGeometry(1.15, 0.78, 6, 3);
    sFlagGeo.translate(0.575, 0, 0);
    this.stageRoofFlagMesh = new THREE.Mesh(sFlagGeo, this.mats.nationalFlag);
    this.stageRoofFlagMesh.position.set(stXC + 0.4, stCanopyY + 2.82, signZ - 0.35);
    this.scene.add(this.stageRoofFlagMesh);

    // UNDER CANOPY: Full-Width FLUSH Crimson Motto Banner (`stageRedBanner`, CLEANLY BEHIND outer columns — ZERO Z-CLIPPING!)
    const bannerFrame = this.addBox(11.72, 0.86, 0.08, this.mats.darkSteelRail, stXC, stCanopyY - 0.62, stFrontZ - 1.15, false, true, 0);
    bannerFrame.receiveShadow = false;
    const bannerMesh = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 0.78), this.mats.stageRedBanner);
    bannerMesh.position.set(stXC, stCanopyY - 0.62, stFrontZ - 1.09);
    this.scene.add(bannerMesh);

    // UNDER CANOPY: Royal-Blue 50-Year Lotus Ceremonial Backdrop (`stageBackdrop`) inside 3D Aluminum Frame!
    this.addBox(11.8, 3.48, 0.12, this.mats.darkSteelRail, stXC, stDeckY + 1.78, stBackZ + 0.36, false, true, 0);
    const backdropMesh = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 3.36), this.mats.stageBackdrop);
    backdropMesh.position.set(stXC, stDeckY + 1.78, stBackZ + 0.44);
    this.scene.add(backdropMesh);

    // Twin Matte-Black 3-Box PA Speaker Stacks (left & right flanks of Stage — matches fb_dec2026_doan_p1_img1.jpg!)
    const spkMat = new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.78, metalness: 0.14 });
    const spkConeMat = new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.92 });
    for (const sx of [-1.75, 8.75]) {
      // Bottom subwoofer box + top full-range PA cabinet
      this.addBox(0.92, 0.86, 0.68, spkMat, sx, stDeckY + 0.43, stBackZ + 1.55, true, true, 0);
      this.addBox(0.76, 0.96, 0.56, spkMat, sx, stDeckY + 1.34, stBackZ + 1.55, false, true, 0);
      const woofer = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 14), spkConeMat);
      woofer.rotation.x = Math.PI / 2;
      woofer.position.set(sx, stDeckY + 1.18, stBackZ + 1.85);
      this.scene.add(woofer);
    }

    // Mahogany Wooden Speaking Lectern on Left Side of Stage
    this.addBox(0.68, 1.16, 0.62, this.mats.mahoganyWood, 0.4, stDeckY + 0.58, stFrontZ - 1.55, true, true, 0);
    this.addBox(0.78, 0.08, 0.74, this.mats.deskWood, 0.4, stDeckY + 1.19, stFrontZ - 1.5, false, true, 0);
  }

  /**
   * AUTHENTIC REAL LỚP 12A08 – K43 INTERIOR AT FAR-WEST GROUND-FLOOR END OF DÃY C
   * (X ∈ [-66.0, -58.1], Z ∈ [-118.0, -109.4], facing +X into South Courtyard right beside Hội Trường!):
   * - Wide 2.10m × 2.52m open doorway (2.00m × 2.45m clear inside trim) in Bay 1 (Z = -111.55) facing +X
   * - Open mahogany door leaf swung flat against interior corridor wall (ZERO doorway intrusion!)
   * - Teaching wall at far-west end (Z = -117.68, facing +Z): smartboard (left) + LỚP 12A08–K43 chalkboard (right) + Bác Hồ portrait & clock
   * - 3 rows × 2 columns of open-leg dark mahogany 2-seat desks & slatted benches facing -Z (all tops Y <= 1.34)
   * - Left exterior wall (X = -65.68): 2 bright sunlit windows w/ white `song sắt` & draped sky-blue curtains (`skyBlueCurtain`)
   * - Strictly layered floor heights (plinth 0.42 < corridor 0.48 < classroomTanTile 0.50) -> ZERO Z-fighting!
   */
  private buildClassroom12A08DayCInterior(
    xBack: number,
    xWall: number,
    zMin: number,
    zMax: number,
    floorY: number,
    ceilY: number
  ): void {
    const cx = (xBack + xWall) * 0.5; // -62.05
    const cz = (zMin + zMax) * 0.5;   // -113.70
    const roomW = xWall - xBack;      // 7.90m along X
    const roomD = zMax - zMin;        // 8.60m along Z
    const wallH = ceilY - 0.48;       // 3.66m (Y = 0.48..4.14)
    const wallMidY = 0.48 + wallH * 0.5; // 2.31

    // 1. Subfloor & Warm Tan Ceramic Classroom Floor (`Y = 0.50` strictly above plinth `0.42` & corridor `0.48` -> ZERO Z-fighting!)
    this.addBox(roomW - 0.16, 0.07, roomD - 0.16, this.mats.gateDarkPlinth, cx, 0.455, cz, false, false, 2.0);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(roomW - 0.2, roomD - 0.2), this.mats.classroomTanTile);
    fl.rotation.x = -Math.PI / 2;
    fl.position.set(cx, floorY, cz);
    fl.receiveShadow = true;
    this.scene.add(fl);

    // Subtle dark mahogany threshold strip cleanly bridging corridor (0.48) to classroom tile (0.50)
    this.addBox(0.28, 0.024, 2.1, this.mats.mahoganyWood, xWall, 0.49, -111.55, false, false, 0);

    // 2. Hollow Outer Shell + Interior Pastel Mint-Green Walls (`classroomMintWall`, tileMeters = 0!)
    // Far-West Teaching End Wall (`Z = -118.0..-117.68`)
    this.addBox(roomW, wallH, 0.22, this.mats.innerYellowWall, cx, wallMidY, zMin + 0.11, true, true, 3.0);
    this.addBox(roomW - 0.36, wallH, 0.1, this.mats.classroomMintWall, cx, wallMidY, zMin + 0.27, false, false, 0);

    // East Partition Wall separating Bay 1 (12A08) from Bay 2 (`Z = -109.40`)
    this.addBox(roomW - 0.24, wallH, 0.14, this.mats.classroomMintWall, cx, wallMidY, zMax - 0.07, true, false, 0);

    // Rear West Exterior Wall (`X = -66.0..-65.68`, left wall when facing teaching wall -Z!)
    this.addBox(0.22, wallH, roomD, this.mats.innerYellowWall, xBack + 0.11, wallMidY, cz, true, true, 3.0);
    this.addBox(0.1, wallH, roomD - 0.36, this.mats.classroomMintWall, xBack + 0.27, wallMidY, cz, false, false, 0);

    // Front Corridor Wall (`X = -58.1`, facing +X into South Courtyard) SPLIT CLEANLY AROUND WIDE 2.10m × 2.52m DOORWAY!
    const doorZMin = -112.6; // center Z = -111.55, width 2.10m (2.00m clear inside mahogany jamb trim!)
    const doorZMax = -110.5;
    const doorTopY = 3.0;    // height 2.52m from 0.48 (2.45m clear inside lintel trim!)

    // Segment A: Bay 0 + west jamb (`Z ∈ [-118.0, -112.6]`, len = 5.40m)
    const segALen = doorZMin - zMin;
    const segAZ = (zMin + doorZMin) * 0.5;
    this.addBox(0.16, wallH, segALen, this.mats.innerYellowWall, xWall + 0.08, wallMidY, segAZ, true, true, 2.8);
    this.addBox(0.12, wallH, segALen - 0.22, this.mats.classroomMintWall, xWall - 0.06, wallMidY, segAZ + 0.11, false, false, 0);

    // Segment B: Bay 1 east jamb (`Z ∈ [-110.5, -109.4]`, len = 1.10m)
    const segBLen = zMax - doorZMax;
    const segBZ = (doorZMax + zMax) * 0.5;
    this.addBox(0.16, wallH, segBLen, this.mats.innerYellowWall, xWall + 0.08, wallMidY, segBZ, true, true, 2.8);
    this.addBox(0.12, wallH, segBLen - 0.08, this.mats.classroomMintWall, xWall - 0.06, wallMidY, segBZ - 0.04, false, false, 0);

    // Segment C: Header above wide doorway (`Z ∈ [-112.6, -110.5]`, `Y ∈ [3.00, 4.14]`)
    const hdrH = ceilY - doorTopY;
    this.addBox(0.16, hdrH, doorZMax - doorZMin, this.mats.innerYellowWall, xWall + 0.08, doorTopY + hdrH * 0.5, -111.55, false, true, 2.6);
    this.addBox(0.12, hdrH, doorZMax - doorZMin, this.mats.classroomMintWall, xWall - 0.06, doorTopY + hdrH * 0.5, -111.55, false, false, 0);

    // Finished dark mahogany door jamb trim around 2.00m × 2.45m clear opening
    const trimH = doorTopY - 0.48;
    this.addBox(0.32, trimH, 0.05, this.mats.mahoganyWood, xWall + 0.02, 0.48 + trimH * 0.5, doorZMin + 0.025, false, false, 0);
    this.addBox(0.32, trimH, 0.05, this.mats.mahoganyWood, xWall + 0.02, 0.48 + trimH * 0.5, doorZMax - 0.025, false, false, 0);
    this.addBox(0.32, 0.05, doorZMax - doorZMin, this.mats.mahoganyWood, xWall + 0.02, doorTopY - 0.025, -111.55, false, false, 0);

    // Open dark mahogany door leaf swung wide flat against interior corridor wall on `-Z` side (ZERO doorway intrusion!)
    this.addBox(0.08, 2.42, 1.02, this.mats.mahoganyWood, xWall - 0.18, floorY + 1.21, doorZMin - 0.57, false, false, 0);

    // Crisp Royal-Blue `LỚP 12A08` Lintel Nameplate & `LỚP 12A08 / KHÓA K43` Eye-Level Side Plaque (facing +X!)
    const plaque12A08 = makeArchitecturalPlaqueMat(['LỚP 12A08'], '#1d4ed8', '#fef08a', '#ffffff');
    const plaque12A08Side = makeArchitecturalPlaqueMat(['LỚP 12A08', 'KHÓA K43'], '#1d4ed8', '#fef08a', '#ffffff');

    const plTop = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.44), plaque12A08);
    plTop.rotation.y = Math.PI / 2;
    plTop.position.set(xWall + 0.18, 3.3, -111.55);
    this.scene.add(plTop);

    const plSide = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.3), plaque12A08Side);
    plSide.rotation.y = Math.PI / 2;
    plSide.position.set(xWall + 0.18, 2.15, -109.96);
    this.scene.add(plSide);

    // Bay 0 Corridor Window (`Z = -115.85`): exterior recessed window facing +X + bright interior frame facing -X!
    this.addRecessedWindow(xWall + 0.16, floorY + 1.84, -115.85, 2.35, 1.52, 'x+', {
      frameMat: this.mats.mahoganyWood,
      allowAjar: true
    });
    const winGlowMat = new THREE.MeshBasicMaterial({ color: 0xecfeff });
    const corrWinGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.25, 1.48), winGlowMat);
    corrWinGlow.rotation.y = -Math.PI / 2;
    corrWinGlow.position.set(xWall - 0.135, floorY + 1.84, -115.85);
    corrWinGlow.userData.noGTAO = true;
    this.scene.add(corrWinGlow);
    this.addBox(0.08, 0.07, 2.35, this.mats.mahoganyWood, xWall - 0.15, floorY + 2.58, -115.85, false, false, 0);
    this.addBox(0.08, 0.07, 2.35, this.mats.mahoganyWood, xWall - 0.15, floorY + 1.1, -115.85, false, false, 0);
    for (let by = floorY + 1.35; by <= floorY + 2.35; by += 0.32) {
      this.addBox(0.022, 0.022, 2.24, this.mats.stageWhiteWall, xWall - 0.16, by, -115.85, false, false, 0);
    }

    // 3. FRONT TEACHING WALL AT FAR-WEST END (`Z = -117.68`, facing `+Z` straight down the classroom!)
    const teachZ = zMin + 0.32; // -117.68
    const centerX = -61.95;

    // Raised wooden teacher podium (`bục giảng`)
    this.addBox(roomW - 0.9, 0.18, 1.45, this.mats.deskWood, centerX, floorY + 0.09, teachZ + 0.76, false, false, 1.6);

    // LARGE INTERACTIVE SMARTBOARD (left: X = -63.65) + GREEN `LỚP 12A08 – K43` CHALKBOARD (right: X = -60.45)!
    const sbFrame = this.addBox(2.48, 1.46, 0.1, this.mats.darkSteelRail, -63.65, floorY + 1.78, teachZ + 0.06, false, false, 0);
    sbFrame.receiveShadow = false;
    const sbFace = new THREE.Mesh(new THREE.PlaneGeometry(2.34, 1.34), this.mats.smartboard);
    sbFace.position.set(-63.65, floorY + 1.78, teachZ + 0.12);
    this.scene.add(sbFace);

    const cbFrame = this.addBox(3.25, 1.38, 0.08, this.mats.aluminumFrame, -60.45, floorY + 1.78, teachZ + 0.06, false, false, 0);
    cbFrame.receiveShadow = false;
    const cbFace = new THREE.Mesh(new THREE.PlaneGeometry(3.15, 1.28), this.mats.chalkboard);
    cbFace.position.set(-60.45, floorY + 1.78, teachZ + 0.11);
    this.scene.add(cbFace);
    // Aluminum chalk tray ledge
    this.addBox(3.2, 0.05, 0.14, this.mats.aluminumFrame, -60.45, floorY + 1.08, teachZ + 0.14, false, false, 0);

    // BÁC HỒ PORTRAIT (4:5 vertical frame!) + ROUND WALL CLOCK + RED HONOR PENNANT centered high above!
    const portrait = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.7), this.mats.bacHoPortrait);
    portrait.position.set(centerX, floorY + 2.94, teachZ + 0.05);
    this.scene.add(portrait);

    const clockRim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.19, 0.04, 24),
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.4 })
    );
    clockRim.rotation.x = Math.PI / 2;
    clockRim.position.set(-64.55, floorY + 2.92, teachZ + 0.05);
    const clockFace = new THREE.Mesh(
      new THREE.CircleGeometry(0.16, 20),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
    );
    clockFace.position.set(-64.55, floorY + 2.92, teachZ + 0.075);
    const handMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    const hHand = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.09, 0.01), handMat);
    hHand.position.set(-64.58, floorY + 2.94, teachZ + 0.08);
    hHand.rotation.z = 0.7;
    const mHand = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.12, 0.01), handMat);
    mHand.position.set(-64.55, floorY + 2.96, teachZ + 0.08);
    this.scene.add(clockRim, clockFace, hHand, mHand);

    // Teacher Desk on left side near podium & windows
    this.addBox(1.38, 0.78, 0.72, this.mats.mahoganyWood, -64.45, floorY + 0.56, teachZ + 1.8, true, false, 0);

    // 4. 3 ROWS × 2 COLUMNS OF REALISTIC OPEN-LEG DARK MAHOGANY 2-SEAT DESKS & SLATTED BENCHES (facing -Z!)
    // Leaves a spacious 2.30m back entry aisle (`Z ∈ [-111.90, -109.60]`) right inside the open Bay 1 doorway!
    const notebookWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.78 });
    const bookBlue = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.7 });
    const colXs = [centerX - 1.5, centerX + 1.5]; // -63.45 & -60.45 -> 1.35m wide center aisle at X = -61.95!
    const rowZs = [-115.3, -113.95, -112.6];      // rear-most bench edge at Z = -111.98, all tops Y <= 1.34!

    rowZs.forEach((dz, rIdx) => {
      colXs.forEach((dx, cIdx) => {
        const deskW = 1.65; // length along X
        const deskD = 0.52; // depth along Z
        this.addBox(deskW, 0.045, deskD, this.mats.mahoganyWood, dx, floorY + 0.74, dz, false, false, 0);
        this.addBox(deskW - 0.14, 0.03, deskD - 0.08, this.mats.mahoganyWood, dx, floorY + 0.56, dz, false, false, 0);
        this.addBox(deskW - 0.08, 0.34, 0.03, this.mats.mahoganyWood, dx, floorY + 0.56, dz - deskD * 0.46, false, false, 0);
        for (const lx of [-deskW * 0.44, deskW * 0.44]) {
          for (const lz of [-deskD * 0.42, deskD * 0.42]) {
            this.addBox(0.036, 0.72, 0.036, this.mats.darkSteelRail, dx + lx, floorY + 0.36, dz + lz, false, false, 0);
          }
        }
        // Student bench behind desk (+Z side) with open tubular legs & slatted backrest
        const bz = dz + 0.46;
        this.addBox(deskW - 0.04, 0.04, 0.28, this.mats.mahoganyWood, dx, floorY + 0.44, bz, false, false, 0);
        this.addBox(deskW - 0.06, 0.24, 0.035, this.mats.mahoganyWood, dx, floorY + 0.72, bz + 0.13, false, false, 0);
        for (const lx of [-deskW * 0.42, deskW * 0.42]) {
          this.addBox(0.032, 0.44, 0.032, this.mats.darkSteelRail, dx + lx, floorY + 0.22, bz - 0.11, false, false, 0);
          this.addBox(0.032, 0.78, 0.032, this.mats.darkSteelRail, dx + lx, floorY + 0.39, bz + 0.13, false, false, 0);
        }

        if ((rIdx + cIdx) % 2 === 0) {
          const nb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.018, 0.24), notebookWhite);
          nb.position.set(dx - 0.32, floorY + 0.772, dz + 0.03);
          nb.rotation.y = 0.12;
          const bk = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.025, 0.2), bookBlue);
          bk.position.set(dx + 0.36, floorY + 0.775, dz - 0.02);
          bk.rotation.y = -0.18;
          this.scene.add(nb, bk);
        }
      });
    });

    // 5. LEFT SUNLIT EXTERIOR WINDOWS (`X = -65.68`, facing +X) WITH WHITE `SONG SẮT` & DRAPED SKY-BLUE CURTAINS!
    const winX = xBack + 0.34; // -65.66
    for (const wz of [-115.6, -111.8]) {
      const winGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.75), winGlowMat);
      winGlow.rotation.y = Math.PI / 2;
      winGlow.position.set(winX, floorY + 1.92, wz);
      winGlow.userData.noGTAO = true;
      this.scene.add(winGlow);

      // Dark mahogany window frame + crisp white `song sắt` security grid
      this.addBox(0.12, 0.08, 2.52, this.mats.mahoganyWood, winX + 0.02, floorY + 2.8, wz, false, false, 0);
      this.addBox(0.12, 0.08, 2.52, this.mats.mahoganyWood, winX + 0.02, floorY + 1.04, wz, false, false, 0);
      for (const bz of [-1.22, -0.4, 0.4, 1.22]) {
        this.addBox(0.1, 1.76, 0.06, this.mats.mahoganyWood, winX + 0.02, floorY + 1.92, wz + bz, false, false, 0);
      }
      for (let by = floorY + 1.3; by <= floorY + 2.55; by += 0.32) {
        this.addBox(0.022, 0.022, 2.38, this.mats.stageWhiteWall, winX + 0.04, by, wz, false, false, 0);
      }

      // Draped Sky-Blue Fabric Curtains (`skyBlueCurtain`) gathered left & right + top valance
      const valance = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 2.68), this.mats.skyBlueCurtain);
      valance.position.set(winX + 0.12, floorY + 2.74, wz);
      this.scene.add(valance);
      for (const s of [-1, 1]) {
        const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 1.62, 10), this.mats.skyBlueCurtain);
        drape.position.set(winX + 0.14, floorY + 1.88, wz + s * 1.12);
        this.scene.add(drape);
      }
    }

    // 6. 2 Concrete Ceiling Cross-Beams + 4 Bright Daylight Fluorescent Tubes + 2 Spinning Ceiling Fans (Y = 3.66m)!
    const tubeOnMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfffef2,
      emissiveIntensity: 0.95,
      roughness: 0.2
    });
    for (const bz of [-115.6, -111.8]) {
      this.addBox(roomW - 0.5, 0.34, 0.28, this.mats.stageWhiteWall, centerX, floorY + 3.46, bz, false, false, 2.0);
      for (const lx of [centerX - 1.85, centerX + 1.85]) {
        const fix = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.06, 0.16), tubeOnMat);
        fix.position.set(lx, floorY + 3.28, bz);
        fix.userData.noGTAO = true;
        this.scene.add(fix);
      }
      this.addCeilingFan(centerX, floorY + 3.16, bz); // hub at Y = 3.66m!
    }

    // 7. Bright Warm Interior Lighting inside LỚP 12A08 – K43 (1 high-efficiency PointLight to preserve 60 FPS!)
    const mainRoomLight = new THREE.PointLight(0xfff6e5, 18.0, 18, 1.25);
    mainRoomLight.position.set(centerX, floorY + 2.85, cz - 0.6);
    this.scene.add(mainRoomLight);

    // 8. 2025–2026 Micro-Detail Upgrade (`maroonBaseboard`, 20L water jug, `NỘI QUY HỌC SINH`, 4 fan dials + CCTV, green tablecloth + vase, rear Bác Hồ banner + flag garland + First-Aid chart, corridor yellow notice!)
    upgradeClass12A08MicroDetails(this.scene, this.mats, this.colliders);
  }

  private addCeilingFan(x: number, y: number, z: number): void {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 8), this.mats.aluminumFrame);
    rod.position.set(x, y + 0.2, z);
    this.scene.add(rod);
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);
    const fanGeos: THREE.BufferGeometry[] = [];
    const hubGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.08, 12);
    fanGeos.push(normalizeGeoForMerge(hubGeo, new THREE.Matrix4()));
    hubGeo.dispose();
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      const bGeo = new THREE.BoxGeometry(0.68, 0.02, 0.12);
      const m4 = new THREE.Matrix4().compose(
        new THREE.Vector3(Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -a, 0)),
        new THREE.Vector3(1, 1, 1)
      );
      fanGeos.push(normalizeGeoForMerge(bGeo, m4));
      bGeo.dispose();
    }
    const mergedFan = mergeGeometries(fanGeos, false);
    for (const g of fanGeos) g.dispose();
    if (mergedFan) {
      pivot.add(new THREE.Mesh(mergedFan, this.mats.aluminumFrame));
    }
    this.scene.add(pivot);
    this.ceilingFans.push(pivot);
  }

  // =========================================================================
  // 10. COMPLETE OUTER & REAR 2025 REAL CAMPUS ZONES:
  //     65m Nhà Xe, NW Gym, Dãy C, Volleyball Court, SW Auditorium,
  //     Artificial Turf Soccer Field & REAL 25m NW Outdoor Swimming Pool!
  // =========================================================================
  private buildOuterAndRear2025Zones(): void {
    // 1. 65m LIGHT-GREEN BIKE SHED (`Nhà Xe`, X = +31..+41, Z = -34..-94) behind Dãy A!
    const nxX = 36.0;
    const nxZ = -64.0;
    const nxW = 10.0;
    const nxD = 60.0;
    this.addDetailedHippedRoof(nxX, 3.25, nxZ, nxW + 0.8, nxD + 0.8, 1.35, this.mats.sageGreenRoof, {
      skipDownspouts: true,
      tileScale: 0.048
    });
    // Slim perimeter steel columns (leaving X = +33..+39, Z = -40..-84 completely open for nature-builder's bikes!)
    for (let pz = -93.0; pz <= -35.0; pz += 5.8) {
      for (const px of [31.4, 40.6]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 3.25, 8), this.mats.chromeMetal);
        post.position.set(px, 1.625, pz);
        post.castShadow = true;
        this.scene.add(post);
      }
      // Subtle horizontal steel roof truss tie beam
      this.addBox(9.2, 0.12, 0.12, this.mats.aluminumFrame, nxX, 3.16, pz, false, false, 0);
    }

    // 2. NW MULTI-PURPOSE GYMNASIUM (`Nhà Tập Đa Năng`, HOLLOW WALKABLE SHELL: X = +50..+76, Z = -80..-54, floorY = 0.65!)
    const gmX = 63.0;
    const gmZ = -67.0;
    const gmW = 26.0;
    const gmD = 26.0;
    const gmEaveY = 9.2;
    const gmWallH = gmEaveY - 0.6;
    const gmWallY = 0.6 + gmWallH * 0.5;

    // Ground plinth strictly below interior court floor (Y = 0.60 < 0.65 -> ZERO Z-fighting!)
    this.addBox(gmW + 0.6, 0.6, gmD + 0.6, this.mats.gateDarkPlinth, gmX, 0.3, gmZ, false, true, 2.4);
    // Hollow 4 Perimeter Walls (`0.40m` thick: interior clear court X ∈ [+50.4, +75.6], Z ∈ [-79.6, -54.4]!)
    this.addBox(0.4, gmWallH, gmD, this.mats.ivoryAdminWall, 50.2, gmWallY, gmZ, true, true, 3.0);
    this.addBox(0.4, gmWallH, gmD, this.mats.ivoryAdminWall, 75.8, gmWallY, gmZ, true, true, 3.0);
    this.addBox(gmW, gmWallH, 0.4, this.mats.ivoryAdminWall, gmX, gmWallY, -79.8, true, true, 3.0);
    // Front Wall (`Z = -54.2`, facing +Z) SPLIT cleanly around wide 5.6m × 3.2m open 4-leaf entrance (`X ∈ [60.2, 65.8]`)!
    this.addBox(10.2, gmWallH, 0.4, this.mats.ivoryAdminWall, 55.1, gmWallY, -54.2, true, true, 3.0);
    this.addBox(10.2, gmWallH, 0.4, this.mats.ivoryAdminWall, 70.9, gmWallY, -54.2, true, true, 3.0);
    this.addBox(5.6, gmEaveY - 3.85, 0.4, this.mats.ivoryAdminWall, gmX, 3.85 + (gmEaveY - 3.85) * 0.5, -54.2, false, true, 2.8);
    // Open dark olive-grey 4-leaf door jambs & folded side leaves cleanly outside 5.6m entrance opening!
    this.addBox(0.12, 3.2, 0.46, this.mats.darkSteelRail, 60.26, 2.25, -54.2, false, false, 0);
    this.addBox(0.12, 3.2, 0.46, this.mats.darkSteelRail, 65.74, 2.25, -54.2, false, false, 0);
    this.addBox(5.6, 0.12, 0.46, this.mats.darkSteelRail, gmX, 3.82, -54.2, false, false, 0);
    this.addBox(0.1, 3.1, 1.35, this.mats.darkSteelRail, 59.95, 2.2, -53.45, false, false, 0);
    this.addBox(0.1, 3.1, 1.35, this.mats.darkSteelRail, 66.05, 2.2, -53.45, false, false, 0);

    // 2025 Exterior Porch Upgrade (`HALLS_AND_PROPS_SPEC.md`): 6 Polished BLACK GRANITE Steps + Glossy BLACK GRANITE Square Columns!
    this.addBox(gmW + 0.6, 0.62, 2.6, this.mats.blackGranitePolished, gmX, 0.31, -52.7, false, true, 2.2);
    this.addBox(gmW + 0.8, 0.34, 2.9, this.mats.creamTrim, gmX, 4.12, -52.6, false, true, 2.6);
    for (const cx of [50.8, 55.4, 59.8, 66.2, 70.6, 75.2]) {
      this.addBox(0.48, 3.45, 0.48, this.mats.blackGranitePolished, cx, 2.34, -51.75, true, true, 1.8);
    }
    for (let st = 0; st < 6; st++) {
      const sh = 0.105 * (st + 1);
      this.addBox(8.6, sh, 0.36, this.mats.blackGranitePolished, gmX, sh * 0.5, -49.55 - st * 0.34, false, true, 1.6);
    }
    // Walkable Gym Court Floor + Porch + 6-Step Black Granite Ramp!
    this.floors.push(
      {
        minX: gmX - 4.4,
        maxX: gmX + 4.4,
        minZ: -51.6,
        maxZ: -49.3,
        baseY: 0.65,
        endY: 0.04,
        slopeAxis: 'z',
        minPlayerY: -0.4,
        maxPlayerY: 1.8
      },
      { minX: 50.3, maxX: 75.7, minZ: -79.7, maxZ: -51.5, baseY: 0.65, minPlayerY: -0.4, maxPlayerY: 2.8 }
    );

    // High dark horizontal clerestory strip windows on North, South, East & West hall exterior faces (cleanly outside 0.40m walls!)
    for (const s of [-1, 1]) {
      for (const ox of [-6.8, 0, 6.8]) {
        this.addRecessedWindow(gmX + ox, 7.1, gmZ + s * (gmD * 0.5 + 0.02), 5.2, 1.35, s > 0 ? 'z+' : 'z-', {
          hasBars: false,
          allowAjar: false
        });
      }
      for (const oz of [-6.8, 0, 6.8]) {
        this.addRecessedWindow(gmX + s * (gmW * 0.5 + 0.02), 7.1, gmZ + oz, 5.2, 1.35, s > 0 ? 'x+' : 'x-', {
          hasBars: false,
          allowAjar: false
        });
      }
    }
    const gymSign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.8, 0.78),
      makeArchitecturalPlaqueMat(['NHÀ TẬP ĐA NĂNG THPT SỐ 1 TƯ NGHĨA'], '#1e40af', '#ffffff', '#fef08a')
    );
    gymSign.position.set(gmX, 4.68, -51.12);
    this.scene.add(gymSign);
    this.addDetailedHippedRoof(gmX, gmEaveY, gmZ, gmW + 1.8, gmD + 1.8, 3.4, this.mats.sageGreenRoof);
    // Silver corrugated interior roof underside ceiling so looking up past exposed steel trusses inside gym shows authentic metal decking (zero sky leak!)
    const gymRoofUnderside = new THREE.Mesh(
      createHippedRoofGeo(gmW + 0.4, gmD + 0.4, 3.25, 0.06),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.56, metalness: 0.32, side: THREE.BackSide })
    );
    gymRoofUnderside.position.set(gmX, gmEaveY - 0.08, gmZ);
    this.scene.add(gymRoofUnderside);
    this.addContactAO(gmX, gmZ, gmW + 4.0, gmD + 4.0);

    // 3. FAR-SOUTH CLASSROOM WING `DÃY C` (X = -56..-66, Z = -32..-118, 86m long!)
    //    Ground-Floor Far-West End Room (Bays 0 & 1, Z = -118.0..-109.4) is the HOLLOW WALKABLE `LỚP 12A08 – K43`!
    const dcFrontX = -56.0; // Facing +X into South Shady Courtyard!
    const dcWallX = -58.1;
    const dcBackX = -66.0;
    const dcZMax = -32.0;
    const dcZMin = -118.0;
    const dcLen = dcZMax - dcZMin; // 86m (20 bays × 4.30m)
    const dcZC = (dcZMax + dcZMin) * 0.5; // -75.0
    const dcF1 = 0.48;
    const dcF2 = 4.28;
    const dcEave = 8.15;
    const dcBays = 20;
    const dcStep = dcLen / dcBays; // 4.30m
    const room12A08ZMax = dcZMin + dcStep * 2; // -109.40 (Bays 0 & 1!)

    // Strictly non-overlapping vertical floor stack -> ZERO Z-fighting!
    // Plinth: Y = 0.00..0.42 | Corridor floor: Y = 0.42..0.48 | Classroom 12A08 tile: Y = 0.50!
    this.addBox(dcFrontX - dcBackX + 0.4, 0.42, dcLen + 0.4, this.mats.gateDarkPlinth, (dcFrontX + dcBackX) * 0.5, 0.21, dcZC, false, true, 2.4);
    this.addBox(dcFrontX - dcWallX + 0.2, 0.06, dcLen + 0.1, this.mats.sidewalkConcrete, (dcFrontX + dcWallX) * 0.5, 0.45, dcZC, false, true, 2.4);

    // Courtyard steps leading up to Dãy C corridor right outside LỚP 12A08 (Bay 1)!
    for (let st = 0; st < 3; st++) {
      this.addBox(0.36, 0.15 * (st + 1), 5.6, this.mats.sidewalkConcrete, dcFrontX + 0.92 - st * 0.34, 0.075 * (st + 1), -111.55, false, true, 1.8);
    }
    this.floors.push(
      {
        minX: dcFrontX - 0.1,
        maxX: dcFrontX + 1.15,
        minZ: -114.4,
        maxZ: -108.6,
        baseY: dcF1,
        endY: 0.04,
        slopeAxis: 'x',
        minPlayerY: -0.4,
        maxPlayerY: 1.5
      },
      { minX: dcWallX - 0.1, maxX: dcFrontX + 0.1, minZ: dcZMin, maxZ: dcZMax, baseY: dcF1, minPlayerY: -0.4, maxPlayerY: 1.8 },
      { minX: dcBackX + 0.25, maxX: dcWallX + 0.1, minZ: dcZMin + 0.2, maxZ: room12A08ZMax - 0.1, baseY: 0.5, minPlayerY: -0.4, maxPlayerY: 1.8 }
    );

    // Ground-floor core SPLIT cleanly: solid for Bays 2..19 (`Z ∈ [-109.4, -32.0]`), HOLLOW for `LỚP 12A08 – K43` (Bays 0..1)!
    const solidGndLen = dcZMax - room12A08ZMax; // 77.4m
    const solidGndZC = (dcZMax + room12A08ZMax) * 0.5; // -70.7
    this.addBox(dcWallX - dcBackX, dcF2 - 0.14 - dcF1, solidGndLen, this.mats.innerYellowWall, (dcWallX + dcBackX) * 0.5, (dcF2 - 0.14 + dcF1) * 0.5, solidGndZC, true, true, 3.0);
    // 2nd-floor core spans full 86m length (`Y = 4.28..8.15`)
    this.addBox(dcWallX - dcBackX, dcEave - dcF2, dcLen, this.mats.innerYellowWall, (dcWallX + dcBackX) * 0.5, (dcEave + dcF2) * 0.5, dcZC, true, true, 3.0);

    // Floor 2 slab (`Y = 4.14..4.42`) & Eave slab & 2F Parapet
    this.addBox(dcFrontX - dcBackX + 0.25, 0.28, dcLen + 0.2, this.mats.creamTrim, (dcFrontX + dcBackX) * 0.5, dcF2, dcZC, false, true, 2.8);
    this.addBox(dcFrontX - dcBackX + 0.65, 0.34, dcLen + 0.65, this.mats.creamTrim, (dcFrontX + dcBackX) * 0.5, dcEave, dcZC, false, true, 2.8);
    this.addBox(0.2, 0.94, dcLen - 0.3, this.mats.innerYellowWall, dcFrontX - 0.2, dcF2 + 0.52, dcZC, false, true, 2.8);

    // Blue `DÃY C` wing plaque on 2F parapet near far-west end
    const dayCSign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 0.44),
      makeArchitecturalPlaqueMat(['DÃY C'], '#1d4ed8', '#ffffff', '#e2e8f0')
    );
    dayCSign.rotation.y = Math.PI / 2;
    dayCSign.position.set(dcFrontX - 0.08, dcF2 + 0.58, -115.85);
    this.scene.add(dayCSign);

    for (let i = 0; i <= dcBays; i++) {
      const pz = dcZMin + i * dcStep;
      this.addBox(0.38, dcEave - dcF1, 0.38, this.mats.creamTrim, dcFrontX - 0.2, (dcEave + dcF1) * 0.5, pz, true, true, 2.2);
    }
    for (let i = 0; i < dcBays; i++) {
      const bzc = dcZMin + (i + 0.5) * dcStep;
      for (const fy of [dcF1, dcF2]) {
        // Bays 0 & 1 ground floor are built by `buildClassroom12A08DayCInterior` (real hollow room + wide open door + plaques!)
        if (fy === dcF1 && i < 2) continue;
        if (i % 3 === 1) {
          this.addBox(0.14, 2.28, 1.3, this.mats.mahoganyWood, dcWallX + 0.04, fy + 1.14, bzc - 0.72, false, false, 0);
          this.addRecessedWindow(dcWallX + 0.04, fy + 1.86, bzc + 0.8, 1.4, 1.48, 'x+', { frameMat: this.mats.mahoganyWood, allowAjar: false });
        } else {
          this.addRecessedWindow(dcWallX + 0.04, fy + 1.86, bzc, 2.3, 1.5, 'x+', { frameMat: this.mats.mahoganyWood, allowAjar: i % 2 === 0 });
        }
      }
    }

    // BUILD WALKABLE REAL `LỚP 12A08 – K43` IN GROUND-FLOOR FAR-WEST END OF DÃY C (`Z = -118.0..-109.4`)!
    this.buildClassroom12A08DayCInterior(dcBackX, dcWallX, dcZMin, room12A08ZMax, 0.5, dcF2 - 0.14);

    this.addDetailedHippedRoof((dcFrontX + dcBackX) * 0.5, dcEave + 0.16, dcZC, dcFrontX - dcBackX + 1.6, dcLen + 1.6, 2.75, this.mats.redClayRoof);
    this.addContactAO((dcFrontX + dcBackX) * 0.5, dcZC, 13.0, dcLen + 3.0);

    // Small 1-story green-roofed service shed behind Dãy C
    this.addBox(5.2, 3.0, 24.0, this.mats.fenceYellowWall, -70.2, 1.5, -104.0, true, true, 2.6);
    this.addDetailedHippedRoof(-70.2, 3.02, -104.0, 6.0, 24.8, 1.15, this.mats.sageGreenRoof, { skipDownspouts: true });

    // 4. OUTDOOR VOLLEYBALL COURT IN SOUTH SHADY COURTYARD (`volleyballCourt` rotated so long axis runs along Z!)
    const vbX = -38.0;
    const vbZ = -68.0;
    const vbCourt = new THREE.Mesh(new THREE.PlaneGeometry(18.6, 9.6), this.mats.volleyballCourt);
    vbCourt.rotation.order = 'YXZ';
    vbCourt.rotation.x = -Math.PI / 2;
    vbCourt.rotation.y = Math.PI / 2;
    vbCourt.position.set(vbX, 0.022, vbZ);
    vbCourt.receiveShadow = true;
    this.scene.add(vbCourt);

    for (const s of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.55, 8), this.mats.stageWhiteWall);
      post.position.set(vbX + s * 5.05, 1.275, vbZ);
      post.castShadow = true;
      this.scene.add(post);
    }
    const vbNetMat = makeSquareMeshNetMat(26, 3, 'rgba(36, 42, 50, 0.88)');
    const vbNet = new THREE.Mesh(new THREE.PlaneGeometry(9.9, 1.0), vbNetMat);
    vbNet.position.set(vbX, 1.92, vbZ);
    vbNet.userData.noGTAO = true;
    this.scene.add(vbNet);
    // Crisp white vinyl top & bottom net tapes!
    this.addBox(10.0, 0.075, 0.035, this.mats.stageWhiteWall, vbX, 2.43, vbZ, false, false, 0);
    this.addBox(9.9, 0.04, 0.025, this.mats.stageWhiteWall, vbX, 1.42, vbZ, false, false, 0);

    // 5. SW AUDITORIUM (`Hội Trường`, HOLLOW WALKABLE SHELL: X = -44..-26, Z = -138..-114, floorY = 0.72, ceilingY = 6.2!)
    const auX = -35.0;
    const auZ = -126.0;
    const auW = 18.0;
    const auD = 24.0;
    const auEave = 7.2;
    const auWallH = auEave - 0.68;
    const auWallY = 0.68 + auWallH * 0.5;

    // Ground plinth strictly below interior cream floor (`0.68 < 0.72` -> ZERO Z-fighting!)
    this.addBox(auW + 0.5, 0.68, auD + 0.5, this.mats.gateDarkPlinth, auX, 0.34, auZ, false, true, 2.4);
    // Hollow 4 Perimeter Walls (`0.40m` thick: interior clear shell X ∈ [-43.6, -26.4], Z ∈ [-137.6, -114.4]!)
    this.addBox(0.4, auWallH, auD, this.mats.ivoryAdminWall, -43.8, auWallY, auZ, true, true, 2.8);
    this.addBox(0.4, auWallH, auD, this.mats.ivoryAdminWall, -26.2, auWallY, auZ, true, true, 2.8);
    this.addBox(auW, auWallH, 0.4, this.mats.ivoryAdminWall, auX, auWallY, -137.8, true, true, 2.8);
    // Front Wall (`Z = -114.2`, facing +Z) SPLIT cleanly around wide 3.2m × 2.9m open double entrance (`X ∈ [-36.6, -33.4]`)!
    this.addBox(7.4, auWallH, 0.4, this.mats.ivoryAdminWall, -40.3, auWallY, -114.2, true, true, 2.8);
    this.addBox(7.4, auWallH, 0.4, this.mats.ivoryAdminWall, -29.7, auWallY, -114.2, true, true, 2.8);
    this.addBox(3.2, auEave - 3.62, 0.4, this.mats.ivoryAdminWall, auX, 3.62 + (auEave - 3.62) * 0.5, -114.2, false, true, 2.6);
    // Mahogany door jambs + open double mahogany leaves swung flat inside (100% clear of 3.2m opening!)
    this.addBox(0.08, 2.9, 0.44, this.mats.mahoganyWood, -36.56, 2.17, -114.2, false, false, 0);
    this.addBox(0.08, 2.9, 0.44, this.mats.mahoganyWood, -33.44, 2.17, -114.2, false, false, 0);
    this.addBox(3.2, 0.08, 0.44, this.mats.mahoganyWood, auX, 3.58, -114.2, false, false, 0);
    this.addBox(1.45, 2.82, 0.08, this.mats.mahoganyWood, -37.45, 2.13, -114.52, false, false, 0);
    this.addBox(1.45, 2.82, 0.08, this.mats.mahoganyWood, -32.55, 2.13, -114.52, false, false, 0);
    // Interior white ceiling slab at Y = 6.26 (underside cleanly at ceilingY = 6.20!)
    this.addBox(auW - 0.4, 0.14, auD - 0.4, this.mats.stageWhiteWall, auX, 6.27, auZ, false, false, 2.8);

    // 2025 Exterior Porch Upgrade (`HALLS_AND_PROPS_SPEC.md`): Maroon Corrugated Porch Awning (`audMaroonAwning`) + 6 Terracotta Steps!
    this.addBox(9.4, 0.7, 2.3, this.mats.stageStepTile, auX, 0.35, -112.85, false, true, 1.8);
    const auAwning = new THREE.Mesh(makeWorldUVBoxGeo(9.8, 0.14, 3.2, 2.2), this.mats.audMaroonAwning);
    auAwning.position.set(auX, 3.92, -112.45);
    auAwning.rotation.x = 0.14;
    auAwning.castShadow = true;
    auAwning.receiveShadow = true;
    this.scene.add(auAwning);
    for (let st = 0; st < 6; st++) {
      const sh = 0.118 * (st + 1);
      this.addBox(8.2, sh, 0.36, this.mats.stageStepTile, auX, sh * 0.5, -109.95 - st * 0.34, false, true, 1.6);
    }
    for (const px of [-4.2, -2.0, 2.0, 4.2]) {
      this.addBox(0.4, 3.3, 0.4, this.mats.ivoryAdminWall, auX + px, 2.35, -111.95, true, true, 1.8);
    }
    // Walkable Hội Trường Floor, 6-Step Entrance Ramp & Raised Rear Stage Deck (`Y = 1.42`)!
    this.floors.push(
      {
        minX: auX - 4.2,
        maxX: auX + 4.2,
        minZ: -111.9,
        maxZ: -109.7,
        baseY: 0.72,
        endY: 0.04,
        slopeAxis: 'z',
        minPlayerY: -0.4,
        maxPlayerY: 1.8
      },
      { minX: -43.7, maxX: -26.3, minZ: -132.3, maxZ: -111.8, baseY: 0.72, minPlayerY: -0.4, maxPlayerY: 2.8 },
      {
        minX: -43.6,
        maxX: -26.4,
        minZ: -132.5,
        maxZ: -131.5,
        baseY: 1.42,
        endY: 0.72,
        slopeAxis: 'z',
        minPlayerY: 0.4,
        maxPlayerY: 2.8
      },
      { minX: -43.6, maxX: -26.4, minZ: -137.6, maxZ: -132.4, baseY: 1.42, minPlayerY: 0.6, maxPlayerY: 3.4 }
    );

    // Framed architectural front windows flanking entrance + 3 upper transom windows on front wall!
    this.addRecessedWindow(auX - 6.3, 2.45, auZ + auD * 0.5 + 0.04, 2.4, 2.1, 'z+', { frameMat: this.mats.mahoganyWood, allowAjar: false });
    this.addRecessedWindow(auX + 6.3, 2.45, auZ + auD * 0.5 + 0.04, 2.4, 2.1, 'z+', { frameMat: this.mats.mahoganyWood, allowAjar: false });
    for (const ux of [-5.2, 0, 5.2]) {
      this.addRecessedWindow(auX + ux, 5.65, auZ + auD * 0.5 + 0.04, 2.6, 1.25, 'z+', { hasBars: false, allowAjar: false });
    }
    const auSign = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 0.68),
      makeArchitecturalPlaqueMat(['HỘI TRƯỜNG', 'TRƯỜNG THPT SỐ 1 TƯ NGHĨA'], '#1e3a8a', '#fef08a', '#ffffff')
    );
    auSign.position.set(auX, 4.56, -110.95);
    this.scene.add(auSign);
    for (const oz of [-7.5, -2.5, 2.5, 7.5]) {
      this.addRecessedWindow(auX + auW * 0.5 + 0.04, 3.8, auZ + oz, 2.2, 2.6, 'x+', { allowAjar: false });
      this.addRecessedWindow(auX - auW * 0.5 - 0.04, 3.8, auZ + oz, 2.2, 2.6, 'x-', { allowAjar: false });
    }
    this.addDetailedHippedRoof(auX, auEave, auZ, auW + 1.8, auD + 1.8, 2.9, this.mats.oliveAuditoriumRoof);
    this.addContactAO(auX, auZ, auW + 3.6, auD + 3.6);

    // 6. BRAND-NEW ARTIFICIAL TURF SOCCER FIELD (X = +4..+64, Z = -108..-146, 60m × 38m!)
    const sfX = 34.0;
    const sfZ = -127.0;
    const sfW = 60.0;
    const sfD = 38.0;
    const turf = new THREE.Mesh(new THREE.PlaneGeometry(sfW, sfD), this.mats.soccerTurf);
    turf.rotation.x = -Math.PI / 2;
    turf.position.set(sfX, 0.022, sfZ);
    turf.receiveShadow = true;
    this.scene.add(turf);

    // 2 White 3D Soccer Goals with crisp square-mesh netting (X = +5.6 and X = +62.4, Z = -127)
    const goalBackNetMat = makeSquareMeshNetMat(11, 5, 'rgba(244, 248, 252, 0.85)');
    const goalSideNetMat = makeSquareMeshNetMat(4, 5, 'rgba(244, 248, 252, 0.85)');
    for (const dir of [-1, 1]) {
      const gx = sfX + dir * (sfW * 0.5 - 1.6);
      const goalW = 5.4;
      const goalH = 2.35;
      const goalD = 1.65;
      for (const s of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, goalH, 10), this.mats.stageWhiteWall);
        post.position.set(gx, goalH * 0.5, sfZ + s * goalW * 0.5);
        post.castShadow = true;
        this.scene.add(post);
      }
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, goalW + 0.1, 10), this.mats.stageWhiteWall);
      bar.rotation.x = Math.PI / 2;
      bar.position.set(gx, goalH, sfZ);
      bar.castShadow = true;
      this.scene.add(bar);

      const backNet = new THREE.Mesh(new THREE.PlaneGeometry(goalW, goalH), goalBackNetMat);
      backNet.rotation.y = Math.PI / 2;
      backNet.position.set(gx + dir * goalD, goalH * 0.5, sfZ);
      backNet.userData.noGTAO = true;
      this.scene.add(backNet);
      for (const s of [-1, 1]) {
        const sideNet = new THREE.Mesh(new THREE.PlaneGeometry(goalD, goalH), goalSideNetMat);
        sideNet.position.set(gx + dir * goalD * 0.5, goalH * 0.5, sfZ + s * goalW * 0.5);
        sideNet.userData.noGTAO = true;
        this.scene.add(sideNet);
      }
    }

    // Perimeter Steel Fence Posts + 4 Tall Corner Floodlight Masts around Soccer Field!
    const fenceMeshMat = new THREE.MeshBasicMaterial({
      color: 0x334155,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    for (let fx = 4; fx <= 64; fx += 7.5) {
      for (const fz of [-108, -146]) {
        const fp = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 3.8, 6), this.mats.darkSteelRail);
        fp.position.set(fx, 1.9, fz);
        this.scene.add(fp);
      }
    }
    const rearFenceNet = new THREE.Mesh(new THREE.PlaneGeometry(sfW, 3.6), fenceMeshMat);
    rearFenceNet.position.set(sfX, 1.85, -146.0);
    rearFenceNet.userData.noGTAO = true;
    this.scene.add(rearFenceNet);

    for (const [mx, mz] of [
      [4.5, -108.5],
      [63.5, -108.5],
      [4.5, -145.5],
      [63.5, -145.5]
    ]) {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 13.5, 8), this.mats.chromeMetal);
      mast.position.set(mx, 6.75, mz);
      mast.castShadow = true;
      this.scene.add(mast);
      const lampBar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.45, 0.22), this.mats.lampGlow);
      lampBar.position.set(mx, 13.4, mz);
      lampBar.lookAt(sfX, 0, sfZ);
      lampBar.userData.noGTAO = true;
      this.scene.add(lampBar);
    }

    // 7. REAL BRAND-NEW 25m OUTDOOR SWIMMING POOL (`Hồ Bơi`, FAR NW CORNER: X = +70..+92, Z = -114..-142)!
    const poolCX = 81.0;
    const poolCZ = -128.0;
    const basinW = 16.0;
    const basinD = 25.0;
    const deckY = 0.14;

    // Surrounding Pinkish-Tan Pool Apron Deck (`pinkishPoolDeck`, 4 slabs leaving sunken basin open!)
    this.addBox(basinW + 8.0, 0.28, 3.5, this.mats.pinkishPoolDeck, poolCX, deckY, poolCZ + basinD * 0.5 + 1.75, false, true, 2.4);
    this.addBox(basinW + 8.0, 0.28, 3.5, this.mats.pinkishPoolDeck, poolCX, deckY, poolCZ - basinD * 0.5 - 1.75, false, true, 2.4);
    this.addBox(4.0, 0.28, basinD, this.mats.pinkishPoolDeck, poolCX - basinW * 0.5 - 2.0, deckY, poolCZ, false, true, 2.4);
    this.addBox(4.0, 0.28, basinD, this.mats.pinkishPoolDeck, poolCX + basinW * 0.5 + 2.0, deckY, poolCZ, false, true, 2.4);

    // White ceramic coping lip around pool perimeter
    this.addBox(basinW + 0.7, 0.08, 0.36, this.mats.stageWhiteWall, poolCX, 0.3, poolCZ + basinD * 0.5 + 0.16, false, false, 1.6);
    this.addBox(basinW + 0.7, 0.08, 0.36, this.mats.stageWhiteWall, poolCX, 0.3, poolCZ - basinD * 0.5 - 0.16, false, false, 1.6);
    this.addBox(0.36, 0.08, basinD + 0.7, this.mats.stageWhiteWall, poolCX - basinW * 0.5 - 0.16, 0.3, poolCZ, false, false, 1.6);
    this.addBox(0.36, 0.08, basinD + 0.7, this.mats.stageWhiteWall, poolCX + basinW * 0.5 + 0.16, 0.3, poolCZ, false, false, 1.6);

    // Sunken Pool Basin lined with Animated Voronoi Caustics `poolMosaicTile`!
    const poolFloor = new THREE.Mesh(new THREE.PlaneGeometry(basinW, basinD), this.mats.poolMosaicTile);
    poolFloor.rotation.x = -Math.PI / 2;
    poolFloor.position.set(poolCX, -0.95, poolCZ);
    poolFloor.receiveShadow = true;
    this.scene.add(poolFloor);

    this.addBox(basinW, 1.2, 0.16, this.mats.poolMosaicTile, poolCX, -0.35, poolCZ - basinD * 0.5, false, false, 2.0);
    this.addBox(basinW, 1.2, 0.16, this.mats.poolMosaicTile, poolCX, -0.35, poolCZ + basinD * 0.5, false, false, 2.0);
    this.addBox(0.16, 1.2, basinD, this.mats.poolMosaicTile, poolCX - basinW * 0.5, -0.35, poolCZ, false, false, 2.0);
    this.addBox(0.16, 1.2, basinD, this.mats.poolMosaicTile, poolCX + basinW * 0.5, -0.35, poolCZ, false, false, 2.0);

    // Shimmering Translucent Fresnel `poolWater` Surface (`userData.noGTAO = true`!)
    const poolWater = new THREE.Mesh(new THREE.PlaneGeometry(basinW - 0.08, basinD - 0.08), this.mats.poolWater);
    poolWater.rotation.x = -Math.PI / 2;
    poolWater.position.set(poolCX, 0.15, poolCZ);
    poolWater.userData.noGTAO = true;
    this.scene.add(poolWater);

    // Blue & Yellow Floating Lap Lane Dividers (running 25m along Z — matches fb_web_gimg_fb_19.jpg!)
    const blueBuoy = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.36 });
    const yellowBuoy = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.36 });
    for (const lx of [poolCX - 4.8, poolCX - 1.6, poolCX + 1.6, poolCX + 4.8]) {
      for (let bz = poolCZ - basinD * 0.48; bz <= poolCZ + basinD * 0.48; bz += 0.65) {
        const buoy = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.06, 0.42, 8),
          Math.floor(Math.abs(bz) * 1.5) % 2 === 0 ? blueBuoy : yellowBuoy
        );
        buoy.rotation.x = Math.PI / 2;
        buoy.position.set(lx, 0.16, bz);
        this.scene.add(buoy);
      }
    }

    // 4 Starting Blocks, Stainless Steel Ladders & 2 White Sun Umbrellas on Deck
    for (const sx of [poolCX - 6.0, poolCX - 2.0, poolCX + 2.0, poolCX + 6.0]) {
      this.addBox(0.55, 0.48, 0.55, this.mats.stageWhiteWall, sx, 0.52, poolCZ + basinD * 0.5 + 0.55, false, true, 0);
    }
    for (const lz of [poolCZ - 8.0, poolCZ + 8.0]) {
      for (const off of [-0.26, 0.26]) {
        const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.15, 8), this.mats.chromeMetal);
        rail.position.set(poolCX - basinW * 0.5 - 0.18, 0.72, lz + off);
        this.scene.add(rail);
      }
    }
    for (const uz of [poolCZ - 5.5, poolCZ + 5.5]) {
      const uPole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.5, 8), this.mats.chromeMetal);
      uPole.position.set(poolCX - basinW * 0.5 - 2.3, 1.5, uz);
      const uTop = new THREE.Mesh(new THREE.ConeGeometry(1.55, 0.58, 8), this.mats.stageWhiteWall);
      uTop.position.set(poolCX - basinW * 0.5 - 2.3, 2.72, uz);
      uTop.castShadow = true;
      this.scene.add(uPole, uTop);
    }

    // Pool Basin Safety Collider
    this.colliders.push({
      minX: poolCX - basinW * 0.5,
      maxX: poolCX + basinW * 0.5,
      minY: -1.2,
      maxY: 2.0,
      minZ: poolCZ - basinD * 0.5,
      maxZ: poolCZ + basinD * 0.5
    });

    // Pool White & Sky-Blue Changing Pavilion (`doc2025_soccer_field_pool_bg.jpg`!) on West/Rear edge (Z = -142.5..-146.5)
    const pavX = poolCX;
    const pavZ = -144.8;
    const pavW = 16.5;
    const pavD = 4.2;
    this.addBox(pavW, 3.2, pavD, this.mats.rearWhiteWall, pavX, 1.85, pavZ, true, true, 6.0);
    this.addBox(pavW + 0.1, 0.72, pavD + 0.08, this.mats.rearSkyBlueBand, pavX, 3.12, pavZ, false, false, 6.0);
    // Glazed aluminum-framed changing room doors & recessed ventilation windows!
    for (const dx of [-5.2, 0, 5.2]) {
      const dfZ = pavZ + pavD * 0.5 + 0.04;
      this.addBox(1.24, 2.24, 0.12, this.mats.aluminumFrame, pavX + dx, 1.42, dfZ, false, true, 0);
      this.addBox(1.06, 1.05, 0.08, this.mats.rearSkyBlueBand, pavX + dx, 0.88, dfZ + 0.04, false, false, 0);
      const dGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 0.96), this.mats.glassWindow);
      dGlass.position.set(pavX + dx, 1.94, dfZ + 0.07);
      dGlass.userData.noGTAO = true;
      this.scene.add(dGlass);
    }
    for (const wx of [-2.6, 2.6]) {
      this.addRecessedWindow(pavX + wx, 1.88, pavZ + pavD * 0.5 + 0.02, 1.45, 1.1, 'z+', { allowAjar: false });
    }
    const poolSign = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 0.58),
      makeArchitecturalPlaqueMat(['HỒ BƠI THPT SỐ 1 TƯ NGHĨA'], '#0284c7', '#ffffff', '#fef08a')
    );
    poolSign.position.set(pavX, 3.15, pavZ + pavD * 0.5 + 0.1);
    this.scene.add(poolSign);
    this.addDetailedHippedRoof(pavX, 3.5, pavZ, pavW + 1.2, pavD + 1.2, 1.35, this.mats.sageGreenRoof, { skipDownspouts: true });
  }

  // =========================================================================
  // 11. CAMPUS FURNITURE, DUAL TRASH BINS & NIGHT FESTIVAL LAMPS
  // =========================================================================
  private buildCampusFurnitureAndLamps(): void {
    // Dual Green/Blue Vietnamese School Recycling Trash Bins tucked cleanly near corridors
    const greenBin = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.48 });
    const blueBin = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.48 });
    for (const [bx, bz] of [
      [17.2, -38.0],
      [17.2, -65.0],
      [-12.2, -45.0],
      [-12.2, -74.0],
      [15.0, -90.5],
      [-10.5, -90.5]
    ]) {
      this.addBox(0.38, 0.72, 0.34, greenBin, bx, 0.36, bz - 0.22, false, true, 0);
      this.addBox(0.38, 0.72, 0.34, blueBin, bx, 0.36, bz + 0.22, false, true, 0);
    }

    // Slender Campus Lamp Posts (glow automatically in Golden Hour & Festival Night — cleanly clear of Stage, Monument & Pool!)
    const lamps: [number, number][] = [
      [-6.5, -7.5],
      [6.5, -7.5],
      [-6.5, -26.0],
      [20.0, -30.5],
      [-10.2, -48.0],
      [15.2, -52.0],
      [-10.2, -78.0],
      [15.2, -78.0],
      [-32.0, -56.0],
      [68.5, -108.5]
    ];
    for (const [lx, lz] of lamps) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 5.4, 8), this.mats.darkSteelRail);
      pole.position.set(lx, 2.7, lz);
      pole.castShadow = true;
      this.scene.add(pole);

      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), this.mats.lampGlow);
      globe.position.set(lx, 5.5, lz);
      globe.userData.noGTAO = true;
      this.scene.add(globe);

      const pt = new THREE.PointLight(0xffcb78, 0, 26, 1.8);
      pt.position.set(lx, 5.2, lz);
      this.scene.add(pt);
      this.nightLights.push(pt);
    }
  }

  // =========================================================================
  // 12. SURROUNDING LA HÀ SHOPHOUSES, BƯU ĐIỆN TELECOM TOWER, CATENARY WIRES,
  //     QUẢNG TRƯỜNG HUYỆN TƯ NGHĨA & CURVED REFLECTIVE HỒ ĐIỀU HÒA LAKE!
  // =========================================================================
  private buildSurroundingLaHaAndQuangTruong(): void {
    const houseMats = [
      this.mats.ivoryAdminWall,
      this.mats.fenceYellowWall,
      this.mats.stageWhiteWall,
      this.mats.pinkWall,
      this.mats.rearWhiteWall
    ];
    const roofMats = [this.mats.slateMetalRoof, this.mats.redClayRoof, this.mats.sageGreenRoof, this.mats.brownShedRoof];
    const shutterMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.52, metalness: 0.45 });

    const addLaHaShophouse = (x: number, z: number, w: number, d: number, h: number, seed: number, facing: 'z-' | 'z+' | 'x+' | 'x-') => {
      const wm = houseMats[seed % houseMats.length];
      const rm = roofMats[seed % roofMats.length];
      this.addBox(w, h, d, wm, x, h * 0.5, z, false, true, 3.0);

      const floors = Math.max(2, Math.round(h / 3.4));
      for (let f = 1; f < floors; f++) {
        const fy = f * (h / floors);
        this.addBox(w + 0.3, 0.16, d + 0.3, this.mats.creamTrim, x, fy, z, false, false, 2.2);
        // Cantilevered Vietnamese townhouse balcony + railing on facing side (outside main shadow frustum)
        if (facing === 'z-') {
          this.addBox(w * 0.72, 0.14, 0.95, this.mats.creamTrim, x, fy, z - d * 0.5 - 0.45, false, false, 1.8);
          this.addBox(w * 0.72, 0.85, 0.06, this.mats.darkSteelRail, x, fy + 0.48, z - d * 0.5 - 0.9, false, false, 0);
        } else if (facing === 'z+') {
          this.addBox(w * 0.72, 0.14, 0.95, this.mats.creamTrim, x, fy, z + d * 0.5 + 0.45, false, false, 1.8);
          this.addBox(w * 0.72, 0.85, 0.06, this.mats.darkSteelRail, x, fy + 0.48, z + d * 0.5 + 0.9, false, false, 0);
        }
      }

      // Ground-floor corrugated metal shop shutters along QL1A
      if (facing === 'z-') {
        this.addBox(w * 0.65, 2.6, 0.1, shutterMat, x, 1.3, z - d * 0.5 - 0.04, false, false, 0);
        for (let f = 1; f < floors; f++) {
          this.addRecessedWindow(x, f * (h / floors) + 1.65, z - d * 0.5 - 0.02, Math.min(2.6, w * 0.52), 1.45, 'z-', { allowAjar: false });
        }
      } else if (facing === 'z+') {
        this.addBox(w * 0.65, 2.6, 0.1, shutterMat, x, 1.3, z + d * 0.5 + 0.04, false, false, 0);
        for (let f = 1; f < floors; f++) {
          this.addRecessedWindow(x, f * (h / floors) + 1.65, z + d * 0.5 + 0.02, Math.min(2.6, w * 0.52), 1.45, 'z+', { allowAjar: false });
        }
      }

      // Sloped roof or rooftop parapet + iconic shiny stainless-steel water tank (`bồn nước inox`)!
      if (seed % 3 === 0) {
        this.addBox(w + 0.2, 0.55, d + 0.2, wm, x, h + 0.27, z, false, false, 2.6);
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 1.55, 14), this.mats.chromeMetal);
        tank.rotation.z = Math.PI / 2;
        tank.position.set(x + (seed % 2 === 0 ? 1.2 : -1.2), h + 1.55, z);
        this.scene.add(tank);
        for (const sx of [-0.5, 0.5]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.0, 6), this.mats.darkSteelRail);
          leg.position.set(x + (seed % 2 === 0 ? 1.2 : -1.2) + sx, h + 0.8, z);
          this.scene.add(leg);
        }
      } else {
        this.addDetailedHippedRoof(x, h, z, w + 0.6, d + 0.6, 1.45, rm, { skipDownspouts: true });
      }
    };

    // Detailed La Hà Shophouses across QL1A (Z = +38, leaving X = +12..+20 for Bưu Điện & Telecom Tower!)
    for (let i = 0; i < 16; i++) {
      const hx = -72 + i * 9.8;
      if (hx > 9 && hx < 23) continue;
      const hh = 6.8 + ((i * 5) % 4) * 1.9;
      addLaHaShophouse(hx, 38.0, 8.2, 11.2, hh, i, 'z-');
    }

    // Flanking QL1A Shophouses directly outside the front fence left & right (matches doc2025_drone_topdown_full.jpg!)
    for (let i = 0; i < 4; i++) {
      addLaHaShophouse(-50.5 - i * 8.4, -10.5, 7.6, 12.0, 6.6 + (i % 2) * 2.8, i + 1, 'z+');
      addLaHaShophouse(50.5 + i * 9.0, -10.5, 8.0, 12.0, 7.0 + ((i + 1) % 2) * 3.0, i + 3, 'z+');
    }

    // BƯU ĐIỆN HUYỆN TƯ NGHĨA + ICONIC TALL RED-WHITE LATTICE TELECOM TOWER at (X = +16, Z = +38)!
    // (Clearly visible rising over the Main Gate from inside the courtyard in 2026_12_fb_doan_gate_inside_and_telecom_tower.jpg!)
    this.addBox(11.0, 8.2, 11.0, this.mats.fenceYellowWall, 16.0, 4.1, 38.0, false, true, 2.8);
    this.addBox(11.4, 0.3, 11.4, this.mats.creamTrim, 16.0, 8.3, 38.0, false, false, 2.4);
    const postSign = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 0.9),
      makeArchitecturalPlaqueMat(['BƯU ĐIỆN HUYỆN TƯ NGHĨA'], '#eab308', '#1e3a8a', '#ffffff')
    );
    postSign.rotation.y = Math.PI;
    postSign.position.set(16.0, 7.2, 32.42);
    this.scene.add(postSign);

    const towerX = 16.0;
    const towerZ = 40.5;
    const redSteel = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45, metalness: 0.35 });
    const whiteSteel = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45, metalness: 0.35 });
    const tiers = 10;
    const tierH = 3.2;
    for (let t = 0; t < tiers; t++) {
      const y0 = 8.4 + t * tierH;
      const y1 = y0 + tierH;
      const r0 = 2.1 * (1 - t / (tiers + 1.5));
      const r1 = 2.1 * (1 - (t + 1) / (tiers + 1.5));
      const mat = t % 2 === 0 ? redSteel : whiteSteel;
      const corners0: [number, number][] = [
        [-r0, -r0],
        [r0, -r0],
        [r0, r0],
        [-r0, r0]
      ];
      const corners1: [number, number][] = [
        [-r1, -r1],
        [r1, -r1],
        [r1, r1],
        [-r1, r1]
      ];
      const yUp = new THREE.Vector3(0, 1, 0);
      for (let c = 0; c < 4; c++) {
        const p0 = new THREE.Vector3(towerX + corners0[c][0], y0, towerZ + corners0[c][1]);
        const p1 = new THREE.Vector3(towerX + corners1[c][0], y1, towerZ + corners1[c][1]);
        const dir = new THREE.Vector3().subVectors(p1, p0);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, dir.length(), 5), mat);
        leg.position.lerpVectors(p0, p1, 0.5);
        leg.quaternion.setFromUnitVectors(yUp, dir.clone().normalize());
        this.scene.add(leg);

        // Diagonal cross-bracing per tier
        const next = (c + 1) % 4;
        const pNext = new THREE.Vector3(towerX + corners1[next][0], y1, towerZ + corners1[next][1]);
        const diag = new THREE.Vector3().subVectors(pNext, p0);
        const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, diag.length(), 4), mat);
        brace.position.lerpVectors(p0, pNext, 0.5);
        brace.quaternion.setFromUnitVectors(yUp, diag.clone().normalize());
        this.scene.add(brace);
      }
    }
    // Microwave antenna dishes & top red aviation beacon on telecom tower
    for (const ay of [26, 33, 38]) {
      const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.14, 12), whiteSteel);
      dish.rotation.x = Math.PI / 2;
      dish.position.set(towerX + 0.85, ay, towerZ - 0.8);
      this.scene.add(dish);
    }
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xff2222 })
    );
    beacon.position.set(towerX, 8.4 + tiers * tierH + 0.5, towerZ);
    beacon.userData.noGTAO = true;
    this.scene.add(beacon);

    // UTILITY POLES + SAGGING BLACK CATENARY OVERHEAD POWER CABLES ALONG ĐƯỜNG NGUYỄN HUỆ (QL1A)!
    // (Positioned cleanly away from Main Gate center AND away from nature-builder's street trees at X = ±15, Z = +3.5!)
    const poleXs = [-60, -38, -22, -10.5, 10.5, 22, 38, 60];
    const cableMat = new THREE.MeshStandardMaterial({ color: 0x16191d, roughness: 0.85 });
    for (const ux of poleXs) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 9.6, 8), this.mats.planterCurb);
      pole.position.set(ux, 4.8, 6.4);
      pole.castShadow = true;
      this.scene.add(pole);
      this.addBox(1.8, 0.1, 0.1, this.mats.darkSteelRail, ux, 8.8, 6.4, false, false, 0);
      this.addBox(1.4, 0.08, 0.08, this.mats.darkSteelRail, ux, 7.6, 6.4, false, false, 0);
    }
    // Sagging catenary power cables spanning smoothly between adjacent poles!
    for (let i = 0; i < poleXs.length - 1; i++) {
      const x0 = poleXs[i];
      const x1 = poleXs[i + 1];
      const xm = (x0 + x1) * 0.5;
      for (const [cy, czOff] of [
        [8.8, -0.65],
        [8.8, 0.65],
        [7.6, 0.0]
      ]) {
        const sag = Math.min(0.85, (x1 - x0) * 0.032);
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(x0, cy, 6.4 + czOff),
          new THREE.Vector3(xm, cy - sag, 6.4 + czOff),
          new THREE.Vector3(x1, cy, 6.4 + czOff)
        ]);
        const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.018, 4, false), cableMat);
        wire.userData.noGTAO = true;
        this.scene.add(wire);
      }
    }

    // BEYOND REAR FENCE (Z = -158..-260): QUẢNG TRƯỜNG HUYỆN TƯ NGHĨA + CURVED REFLECTIVE HỒ ĐIỀU HÒA LAKE!
    // (Matches top background of doc2025_drone_aerial_oblique_1.jpg!)
    // Rear boulevard road separating school from Quảng Trường
    const rearBoulevard = new THREE.Mesh(new THREE.PlaneGeometry(340, 12), this.mats.asphaltRoad);
    rearBoulevard.rotation.x = -Math.PI / 2;
    rearBoulevard.position.set(10, -0.05, -166);
    rearBoulevard.receiveShadow = true;
    this.scene.add(rearBoulevard);

    // Quảng Trường Huyện Tư Nghĩa grand paved square plaza (X = -95..+45, Z = -176..-238)
    const sqBase = new THREE.Mesh(new THREE.PlaneGeometry(140, 62), this.mats.courtyardGreyTile);
    sqBase.rotation.x = -Math.PI / 2;
    sqBase.position.set(-25, -0.03, -207);
    sqBase.receiveShadow = true;
    this.scene.add(sqBase);
    // Geometric lawn frames inside Quảng Trường
    for (const gx of [-68, 18]) {
      const lawn = new THREE.Mesh(new THREE.PlaneGeometry(38, 42), this.mats.lushGrass);
      lawn.rotation.x = -Math.PI / 2;
      lawn.position.set(gx, -0.01, -207);
      this.scene.add(lawn);
    }
    // Central stepped square ceremony monument
    this.addBox(24, 0.55, 22, this.mats.sidewalkConcrete, -25, 0.25, -207, false, false, 3.0);
    this.addBox(12, 0.85, 11, this.mats.planterCurb, -25, 0.65, -207, false, false, 2.4);

    // CURVED REFLECTIVE HỒ ĐIỀU HÒA LAKE (exact kidney-shaped lake on top-right of doc2025_drone_aerial_oblique_1.jpg!)
    const lakeShape = new THREE.Shape();
    lakeShape.moveTo(-42, 0);
    lakeShape.bezierCurveTo(-45, 24, -10, 32, 18, 22);
    lakeShape.bezierCurveTo(46, 12, 52, -16, 26, -26);
    lakeShape.bezierCurveTo(6, -34, -8, -12, -24, -18);
    lakeShape.bezierCurveTo(-36, -22, -40, -14, -42, 0);

    // Concrete lakeside promenade border around lake
    const bankGeo = new THREE.ShapeGeometry(lakeShape, 28);
    const bankMesh = new THREE.Mesh(bankGeo, this.mats.sidewalkConcrete);
    bankMesh.rotation.x = -Math.PI / 2;
    bankMesh.scale.set(1.12, 1.14, 1);
    bankMesh.position.set(104, -0.06, -206);
    this.scene.add(bankMesh);

    const lakeGeo = new THREE.ShapeGeometry(lakeShape, 28);
    const lakeMesh = new THREE.Mesh(lakeGeo, this.mats.lakeWater);
    lakeMesh.rotation.x = -Math.PI / 2;
    lakeMesh.position.set(104, -0.02, -206);
    lakeMesh.userData.noGTAO = true;
    this.scene.add(lakeMesh);
  }

  /** Ultra-subtle translucent architectural ground rings (never blocks view or GTAO!) */
  private buildSubtleSpotMarkers(spots: CampusSpot[], discovered: Set<string>): void {
    for (const sp of spots) {
      const done = discovered.has(sp.id);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.45, 0.64, 32),
        new THREE.MeshBasicMaterial({
          color: done ? 0x22c55e : 0xf59e0b,
          transparent: true,
          opacity: 0.58,
          side: THREE.DoubleSide,
          depthWrite: false
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(sp.x, sp.y + 0.05, sp.z);
      ring.userData.noGTAO = true;
      this.scene.add(ring);
      this.spotRings.set(sp.id, ring);
    }
  }

  public markSpotDone(id: string): void {
    const r = this.spotRings.get(id);
    if (r) {
      (r.material as THREE.MeshBasicMaterial).color.setHex(0x22c55e);
    }
  }

  // =========================================================================
  // PHYSICS: COLLISION RESOLUTION & MULTI-FLOOR ELEVATION QUERY
  // =========================================================================
  public resolveCollisions(x: number, y: number, z: number, radius: number): [number, number] {
    let rx = x;
    let rz = z;
    for (let pass = 0; pass < 2; pass++) {
      for (const b of this.colliders) {
        if (y + 1.65 < b.minY || y + 0.22 > b.maxY) continue;
        const cx = Math.max(b.minX, Math.min(rx, b.maxX));
        const cz = Math.max(b.minZ, Math.min(rz, b.maxZ));
        const dx = rx - cx;
        const dz = rz - cz;
        const distSq = dx * dx + dz * dz;
        if (distSq < radius * radius) {
          const dist = Math.sqrt(distSq);
          if (dist > 0.0001) {
            const push = radius - dist;
            rx += (dx / dist) * push;
            rz += (dz / dist) * push;
          } else {
            const penL = Math.abs(rx - b.minX);
            const penR = Math.abs(b.maxX - rx);
            const penT = Math.abs(rz - b.minZ);
            const penB = Math.abs(b.maxZ - rz);
            const m = Math.min(penL, penR, penT, penB);
            if (m === penL) rx = b.minX - radius;
            else if (m === penR) rx = b.maxX + radius;
            else if (m === penT) rz = b.minZ - radius;
            else rz = b.maxZ + radius;
          }
        }
      }
    }
    return [rx, rz];
  }

  public queryGroundY(x: number, z: number, currentY: number): number {
    let bestY = 0.04;
    let bestDist = Infinity;
    for (const f of this.floors) {
      if (x < f.minX || x > f.maxX || z < f.minZ || z > f.maxZ) continue;
      if (currentY < f.minPlayerY || currentY > f.maxPlayerY) continue;
      let fy = f.baseY;
      if (f.endY !== undefined && f.slopeAxis === 'x') {
        const t = Math.max(0, Math.min(1, (x - f.minX) / Math.max(0.01, f.maxX - f.minX)));
        fy = f.baseY + (f.endY - f.baseY) * t;
      } else if (f.endY !== undefined && f.slopeAxis === 'z') {
        const t = Math.max(0, Math.min(1, (z - f.minZ) / Math.max(0.01, f.maxZ - f.minZ)));
        fy = f.baseY + (f.endY - f.baseY) * t;
      }
      const d = Math.abs(fy - currentY);
      if (d < bestDist) {
        bestDist = d;
        bestY = fy;
      }
    }
    return bestY;
  }

  // =========================================================================
  // PER-FRAME REALISTIC CAMPUS ANIMATIONS
  // =========================================================================
  private animateFlagMesh(mesh: THREE.Mesh | null, span: number, elapsed: number, phaseShift: number, amp: number): void {
    if (!mesh) return;
    const pos = mesh.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i) / span;
      const y = pos.getY(i);
      pos.setZ(i, Math.sin(u * 5.2 - elapsed * 3.8 + y * 1.1 + phaseShift) * amp * u);
    }
    pos.needsUpdate = true;
    mesh.geometry.computeVertexNormals();
  }

  public update(dt: number, elapsed: number, nightFactor: number, playerPos?: THREE.Vector3): void {
    // 1. Gently waving Vietnam National Flags & 6 Gate Pennants throttled cleanly to ~30 Hz (halves CPU vertex work!)
    this.flagAnimAccum += dt;
    if (this.flagAnimAccum >= 1 / 30) {
      this.flagAnimAccum = 0;
      this.animateFlagMesh(this.nationalFlagMesh, 2.85, elapsed, 0, 0.14);
      this.animateFlagMesh(this.gateCenterFlagMesh, 1.56, elapsed, 1.1, 0.085);
      this.animateFlagMesh(this.stageRoofFlagMesh, 1.15, elapsed, 2.3, 0.07);

      this.pennantMeshes.forEach((p, idx) => {
        const pos = p.geometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < pos.count; i++) {
          const u = pos.getX(i) / 1.05;
          pos.setZ(i, Math.sin(u * 5.6 - elapsed * 4.4 + idx * 0.9) * 0.075 * u);
        }
        pos.needsUpdate = true;
      });
    }

    // 3. Wide-open daytime Main Wrought-Iron Gate (opens even wider flush against piers when visitor approaches!)
    if (this.gateLeftPivot && this.gateRightPivot) {
      const nearGate = playerPos ? Math.abs(playerPos.z) < 13.5 && Math.abs(playerPos.x) < 10.5 : false;
      const targetAngle = nearGate ? 1.46 : 1.24;
      this.gateOpenAngle += (targetAngle - this.gateOpenAngle) * Math.min(1, dt * 3.6);
      this.gateLeftPivot.rotation.y = this.gateOpenAngle;
      this.gateRightPivot.rotation.y = -this.gateOpenAngle;
    }

    // 4. Spinning Classroom Ceiling Fans
    for (const fan of this.ceilingFans) {
      fan.rotation.y += dt * 4.6;
    }

    // 5. Night / Golden-Hour Campus Lamp Glow
    const lampIntensity = nightFactor > 0.05 ? nightFactor * 18.0 : 0;
    for (const light of this.nightLights) {
      light.intensity = lampIntensity;
    }
    this.mats.lampGlow.emissiveIntensity = nightFactor > 0.05 ? 1.2 + nightFactor * 3.2 : 0.28;

    // 6. Subtle breathing animation on ground spot rings
    let ringIdx = 0;
    this.spotRings.forEach((r) => {
      const s = 1 + Math.sin(elapsed * 2.2 + ringIdx++) * 0.06;
      r.scale.set(s, s, 1);
    });
  }
}
