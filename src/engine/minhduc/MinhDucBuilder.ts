import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { CampusSpot } from '../../data/campusData';
import type {
  ColliderBox,
  DroneOrbitConfig,
  IndoorRoomProfile,
  WalkableWorld,
  WorldBounds
} from '../WorldTypes';
import type { MinhDucMaterialBank } from './MinhDucMaterials';
import { MinhDucLandscapeAndNature } from './MinhDucLandscapeAndNature';
import { buildQuanAm125mSculpture } from './MinhDucSculptures';
import {
  buildDaiHungBaoDienInterior,
  buildFrontTerraceFiveStatues,
  buildLongHoaVienDiLac,
  buildTienSanhInterior
} from './MinhDucSanctuary';

interface FloorZone {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  baseY: number;
  endY?: number;
  slopeAxis?: 'x' | 'z';
  minPlayerY: number;
  maxPlayerY: number;
}

interface CircularFloorZone {
  cx: number;
  cz: number;
  minR: number;
  maxR: number;
  baseY: number;
  minPlayerY: number;
  maxPlayerY: number;
}

interface SpiralRampZone {
  cx: number;
  cz: number;
  minR: number;
  maxR: number;
  startAngle: number; // atan2(x - cx, z - cz) radians
  endAngle: number;
  startY: number;
  endY: number;
}

// =========================================================================
// PROCEDURAL VIETNAMESE PAGODA GEOMETRY HELPERS (WORLD UVs, ARCHES & ROOFS!)
// =========================================================================

function makeWorldUVBoxGeo(w: number, h: number, d: number, tileMeters = 3.2): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.attributes.uv as THREE.BufferAttribute;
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

/**
 * Frieze strip box geometry where vertical V stays strictly in [0, 1] (preserving top & bottom
 * gold cornice borders of `turquoiseCloudFriezeMat` / `crimsonBracket`!) while horizontal U tiles smoothly.
 */
function makeFriezeStripGeo(w: number, h: number, d: number, uTileMeters = 18.0): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const faceScales: [number, number][] = [
    [Math.max(0.25, d / uTileMeters), 1],
    [Math.max(0.25, d / uTileMeters), 1],
    [Math.max(0.25, w / uTileMeters), 1],
    [Math.max(0.25, w / uTileMeters), 1],
    [Math.max(0.25, w / uTileMeters), 1],
    [Math.max(0.25, w / uTileMeters), 1]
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

/**
 * Genuine Semicircular Ashlar Stone Arch Spandrel (`ExtrudeGeometry`) for the 7 front podium vaults (`D01`, `D03`).
 * Origin is at bottom-center `(0, 0, 0)`, extruded cleanly across `[-depth/2, +depth/2]`.
 */
function createSemicircularArchSpandrelGeo(
  bayW: number,
  wallH: number,
  archR: number,
  springY: number,
  depth: number,
  tileMeters = 3.8
): THREE.BufferGeometry {
  const hw = bayW * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(-archR, 0);
  shape.lineTo(-archR, springY);
  shape.absarc(0, springY, archR, Math.PI, 0, true);
  shape.lineTo(archR, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, wallH);
  shape.lineTo(-hw, wallH);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 16 });
  geo.translate(0, 0, -depth * 0.5);
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) / tileMeters, uv.getY(i) / tileMeters);
  }
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/** Raised curved semicircular stone archivolt ring (`ExtrudeGeometry`, `D01`, `D03`) */
function createArchivoltRingGeo(innerR: number, outerR: number, depth: number, tileMeters = 2.4): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, 0, Math.PI, false);
  shape.lineTo(-innerR, 0);
  shape.absarc(0, 0, innerR, Math.PI, 0, true);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 16 });
  geo.translate(0, 0, -depth * 0.5);
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) / tileMeters, uv.getY(i) / tileMeters);
  }
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/** Semicircular arched doorway/window panel (`ExtrudeGeometry`) for 2F 15-bay colonnade & rotunda bays (`D01`, `D02`, `D09`) */
function createArchedDoorPanelGeo(width: number, totalH: number, depth: number): THREE.BufferGeometry {
  const r = width * 0.5;
  const springY = Math.max(0.15, totalH - r);
  const shape = new THREE.Shape();
  shape.moveTo(-r, 0);
  shape.lineTo(r, 0);
  shape.lineTo(r, springY);
  shape.absarc(0, springY, r, 0, Math.PI, false);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 14 });
  geo.translate(0, 0, -depth * 0.5);
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (uv.getX(i) + r) / width, uv.getY(i) / totalH);
  }
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/** Right-triangular ashlar stone stair spandrel wall (`D03`, `D10`) */
function createStairSpandrelGeo(runLen: number, riseH: number, depth: number, ascendsPositiveX: boolean): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  if (ascendsPositiveX) {
    shape.moveTo(0, 0);
    shape.lineTo(runLen, 0);
    shape.lineTo(runLen, riseH);
    shape.closePath();
  } else {
    shape.moveTo(0, 0);
    shape.lineTo(runLen, 0);
    shape.lineTo(0, riseH);
    shape.closePath();
  }
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geo.translate(-runLen * 0.5, 0, -depth * 0.5);
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) / 3.6, uv.getY(i) / 3.6);
  }
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Genuine Sweeping Vietnamese Imperial Pagoda Roof (`Mái Đao Cong`) with concave
 * catenary roof slopes AND upturned flaring corner dragon tips (`Đầu Đao`)!
 * Per-slope world-scale UVs guarantee golden ceramic tile ribs always flow down-slope.
 */
function createPagodaCurvedRoofGeo(
  width: number,
  depth: number,
  height: number,
  opts?: { flare?: number; tileScale?: number; segU?: number; segV?: number; skirtInner?: { w: number; d: number } }
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const hd = depth * 0.5;
  const alongX = width >= depth;
  const ridgeHalf = Math.max(0.25, Math.abs(hw - hd));
  const flare = opts?.flare ?? Math.min(1.6, height * 0.24);
  const tileScale = opts?.tileScale ?? 0.26;
  const segU = opts?.segU ?? 10;
  const segV = opts?.segV ?? 7;

  const r1 = alongX ? new THREE.Vector3(-ridgeHalf, height, 0) : new THREE.Vector3(0, height, -ridgeHalf);
  const r2 = alongX ? new THREE.Vector3(ridgeHalf, height, 0) : new THREE.Vector3(0, height, ridgeHalf);
  const fl = new THREE.Vector3(-hw, 0, hd);
  const fr = new THREE.Vector3(hw, 0, hd);
  const br = new THREE.Vector3(hw, 0, -hd);
  const bl = new THREE.Vector3(-hw, 0, -hd);

  const verts: number[] = [];
  const uvs: number[] = [];

  const evalQuadSlope = (b0: THREE.Vector3, b1: THREE.Vector3, t0: THREE.Vector3, t1: THREE.Vector3) => {
    const eaveLen = b0.distanceTo(b1);
    const slopeLen = Math.hypot(
      b0.clone().lerp(b1, 0.5).distanceTo(t0.clone().lerp(t1, 0.5)),
      height
    );
    const pt = (u: number, v: number): THREE.Vector3 => {
      const bot = new THREE.Vector3().lerpVectors(b0, b1, u);
      const top = new THREE.Vector3().lerpVectors(t0, t1, u);
      const p = new THREE.Vector3().lerpVectors(bot, top, v);
      // Graceful concave Vietnamese pagoda curve along slope v ∈ [0, 1]
      const curveY = height * (0.28 * v + 0.72 * v * v);
      // Upturned `đầu đao` corner lift near u → 0 or u → 1 at the eaves (v → 0)
      const edgeProx = Math.pow(Math.max(0, Math.abs(u - 0.5) * 2 - 0.45) / 0.55, 2.0);
      const eaveProx = Math.pow(1 - v, 2.2);
      const lift = flare * edgeProx * eaveProx;
      p.y = curveY + lift;
      if (lift > 0.01) {
        const horiz = new THREE.Vector2(p.x, p.z);
        const len = horiz.length();
        if (len > 0.1) {
          p.x += (p.x / len) * lift * 0.45;
          p.z += (p.z / len) * lift * 0.45;
        }
      }
      return p;
    };

    for (let iv = 0; iv < segV; iv++) {
      const v0 = iv / segV;
      const v1 = (iv + 1) / segV;
      for (let iu = 0; iu < segU; iu++) {
        const u0 = iu / segU;
        const u1 = (iu + 1) / segU;
        const p00 = pt(u0, v0);
        const p10 = pt(u1, v0);
        const p11 = pt(u1, v1);
        const p01 = pt(u0, v1);
        const pushV = (p: THREE.Vector3, u: number, v: number) => {
          verts.push(p.x, p.y, p.z);
          uvs.push(u * eaveLen * tileScale, v * slopeLen * tileScale);
        };
        pushV(p00, u0, v0);
        pushV(p10, u1, v0);
        pushV(p11, u1, v1);
        pushV(p00, u0, v0);
        pushV(p11, u1, v1);
        pushV(p01, u0, v1);
      }
    }
  };

  if (opts?.skirtInner) {
    // True hollow pagoda eave skirt wrapping cleanly around the inner wall rectangle (ZERO interior polygons!)
    const ihw = opts.skirtInner.w * 0.5;
    const ihd = opts.skirtInner.d * 0.5;
    const tfl = new THREE.Vector3(-ihw, height, ihd);
    const tfr = new THREE.Vector3(ihw, height, ihd);
    const tbr = new THREE.Vector3(ihw, height, -ihd);
    const tbl = new THREE.Vector3(-ihw, height, -ihd);
    evalQuadSlope(fl, fr, tfl, tfr); // Front (+Z)
    evalQuadSlope(br, bl, tbr, tbl); // Back (-Z)
    evalQuadSlope(fr, br, tfr, tbr); // East (+X)
    evalQuadSlope(bl, fl, tbl, tfl); // West (-X)
  } else if (alongX) {
    evalQuadSlope(fl, fr, r1, r2); // Front (+Z)
    evalQuadSlope(br, bl, r2, r1); // Back (-Z)
    evalQuadSlope(fr, br, r2, r2); // East (+X)
    evalQuadSlope(bl, fl, r1, r1); // West (-X)
  } else {
    evalQuadSlope(fr, br, r2, r1); // East (+X)
    evalQuadSlope(bl, fl, r1, r2); // West (-X)
    evalQuadSlope(fl, fr, r2, r2); // Front (+Z)
    evalQuadSlope(br, bl, r1, r1); // Back (-Z)
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/** Normalizes any BufferGeometry to non-indexed {position, normal, uv[, color]} for lossless mergeGeometries batching */
function normalizeGeoForMerge(
  src: THREE.BufferGeometry,
  worldMatrix: THREE.Matrix4,
  keepColor: boolean
): THREE.BufferGeometry {
  const g = src.index ? src.toNonIndexed() : src.clone();
  g.applyMatrix4(worldMatrix);
  if (!g.attributes.normal) g.computeVertexNormals();
  const pos = g.attributes.position;
  if (!g.attributes.uv) {
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2));
  }
  const clean = new THREE.BufferGeometry();
  clean.setAttribute('position', g.attributes.position.clone());
  clean.setAttribute('normal', g.attributes.normal.clone());
  clean.setAttribute('uv', g.attributes.uv.clone());
  if (keepColor && g.attributes.color) {
    clean.setAttribute('color', g.attributes.color.clone());
  }
  g.dispose();
  return clean;
}

// =========================================================================
// MAIN WORLD BUILDER — CHÙA MINH ĐỨC (NÚI THIÊN MÃ, TP. QUẢNG NGÃI)
// =========================================================================
export class MinhDucBuilder implements WalkableWorld {
  public group = new THREE.Group();
  public colliders: ColliderBox[] = [];
  public maxBikeY = 1.2;

  private floors: FloorZone[] = [];
  private circFloors: CircularFloorZone[] = [];
  private spiralRamps: SpiralRampZone[] = [];
  private spotRings = new Map<string, THREE.Mesh>();
  private nightLights: THREE.PointLight[] = [];
  private landscape: MinhDucLandscapeAndNature | null = null;
  private ownedGeos: THREE.BufferGeometry[] = [];
  private localMats: THREE.Material[] = [];

  public batchStats = {
    beforeStaticMeshes: 0,
    afterBatchedMeshes: 0,
    dynamicMeshes: 0,
    shadowCasters: 0
  };

  constructor(private parent: THREE.Object3D, private mats: MinhDucMaterialBank) {
    this.group.name = 'ChuaMinhDucWorld';
    this.parent.add(this.group);
  }

  public getWalkBounds(): WorldBounds {
    return { minX: -275, maxX: 165, minZ: -125, maxZ: 188 };
  }

  public getDroneConfig(): DroneOrbitConfig {
    return {
      centerX: -14,
      centerY: 36,
      centerZ: -28,
      radius: 285,
      minY: 42,
      defaultYaw: 0.22,
      defaultPitch: 0.34
    };
  }

  public getIndoorRoomProfile(pos: THREE.Vector3, onBike: boolean): IndoorRoomProfile {
    // 1. Inside `Đại Hùng Bảo Điện` (26m-tall cathedral nave!)
    if (pos.x >= -129.5 && pos.x <= -79.5 && pos.z >= -92.5 && pos.z <= -51.5 && pos.y >= 3.2) {
      return {
        indoors: true,
        maxCamY: 24.5,
        targetDist: 4.8,
        shoulderOffset: 0.35,
        hideThreshold: 0.95,
        camLift: 0.52
      };
    }
    // 2. Inside `Tiền Sảnh` (9.2m-tall Hall of 7 Jewel Buddhas!)
    if (pos.x >= -145.5 && pos.x <= -63.5 && pos.z >= -10.5 && pos.z <= 8.0 && pos.y >= 3.2) {
      return {
        indoors: true,
        maxCamY: 12.2,
        targetDist: 3.65,
        shoulderOffset: 0.38,
        hideThreshold: 1.15,
        camLift: 0.45
      };
    }
    // 3. Outdoors (Plaza, Terraces, 125m Viewing Deck, Long Hoa Viên)
    return {
      indoors: false,
      maxCamY: Infinity,
      targetDist: onBike ? 5.25 : 4.75,
      shoulderOffset: 0,
      hideThreshold: 0.85,
      camLift: onBike ? 0.58 : 0.52
    };
  }

  private addBox(
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    collide = false,
    shadow = false,
    tileMeters = 4.0,
    noGTAO = false
  ): THREE.Mesh {
    const geo = tileMeters > 0 ? makeWorldUVBoxGeo(w, h, d, tileMeters) : new THREE.BoxGeometry(w, h, d);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = shadow;
    m.receiveShadow = true;
    if (noGTAO) m.userData.noGTAO = true;
    this.group.add(m);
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

  /** Sculpted 8-Spoked Golden Filigree Dharma Wheel (`Bánh Xe Pháp Luân`, `D04` & `D06`!) */
  private addDharmaWheel(
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    radius: number,
    rotY = 0
  ): void {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const mat = this.mats.goldRidge;
    const tube = Math.max(0.055, radius * 0.095);

    const outerRim = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 7, 16), mat);
    outerRim.userData.noGTAO = true;
    const hub = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.28, tube * 0.85, 6, 12), mat);
    hub.userData.noGTAO = true;
    g.add(outerRim, hub);

    const spokeGeo = new THREE.BoxGeometry(radius * 1.92, tube * 0.92, tube * 0.92);
    for (let sp = 0; sp < 4; sp++) {
      const spoke = new THREE.Mesh(spokeGeo, mat);
      spoke.rotation.z = (sp * Math.PI) / 4;
      spoke.userData.noGTAO = true;
      g.add(spoke);
    }
    // 8 small outer rim bead finials (`D04`)
    const beadGeo = new THREE.SphereGeometry(tube * 1.15, 6, 5);
    for (let b = 0; b < 8; b++) {
      const a = (b / 8) * Math.PI * 2;
      const bead = new THREE.Mesh(beadGeo, mat);
      bead.position.set(Math.cos(a) * (radius + tube * 1.25), Math.sin(a) * (radius + tube * 1.25), 0);
      bead.userData.noGTAO = true;
      g.add(bead);
    }
    parent.add(g);
  }

  /** Curling Golden Lotus-Dragon `Đầu Đao` Corner Finial crowned w/ 8-Spoked Filigree Dharma Wheel (`D04`!) */
  private addCornerDauDaoFinial(
    x: number,
    y: number,
    z: number,
    sx: number,
    sz: number,
    scale = 1.0,
    withWheel = true
  ): void {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    // Point radially outward from roof corner
    g.rotation.y = Math.atan2(sx, sz);

    const mat = this.mats.goldRidge;
    // Swept curling dragon-cloud horn curve (`D04`)
    const hornCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.25 * scale, -0.55 * scale),
      new THREE.Vector3(0, 0.1 * scale, 0.25 * scale),
      new THREE.Vector3(0, 0.72 * scale, 0.88 * scale),
      new THREE.Vector3(0, 1.38 * scale, 1.18 * scale),
      new THREE.Vector3(0, 1.65 * scale, 1.02 * scale)
    ]);
    const horn = new THREE.Mesh(new THREE.TubeGeometry(hornCurve, 10, 0.14 * scale, 6, false), mat);
    horn.userData.noGTAO = true;
    g.add(horn);

    // Sculpted lotus-cloud scroll petals hugging the inner curve of the horn
    for (let p = 0; p < 3; p++) {
      const petal = new THREE.Mesh(new THREE.ConeGeometry(0.18 * scale, 0.56 * scale, 5), mat);
      petal.position.set(0, (0.34 + p * 0.18) * scale, (-0.12 + p * 0.34) * scale);
      petal.rotation.x = 0.22 - p * 0.18;
      petal.scale.set(0.45, 1.0, 1.1);
      petal.userData.noGTAO = true;
      g.add(petal);
    }

    if (withWheel) {
      // Iconic 8-spoked filigree Dharma Wheel perched atop the lotus-cloud curl (`D04`!)
      this.addDharmaWheel(g, 0, 1.18 * scale, 0.28 * scale, 0.56 * scale, Math.PI / 2);
    }

    this.group.add(g);
  }

  /**
   * Peak `明德禪寺` Unfurled Golden Buddhist Scroll (`Cuốn Thư`) + `Lưỡng Long Chầu Pháp Luân`
   * Twin Sculpted Curving Golden Dragons flanking a central 8-spoked Dharma Wheel + Spire (`Y = 51m`, `D06`!)
   */
  private addPeakMinhDucThienTuCrest(cx: number, ridgeY: number, cz: number): void {
    const g = new THREE.Group();
    g.position.set(cx, ridgeY, cz);
    const mat = this.mats.goldRidge;

    const crestW = 10.6;
    const crestH = 3.75;
    const cy = crestH * 0.5 + 0.35;

    // 1. Unfurled Scroll Cartouche Body + Gentle Low-Arch Top Cornice + Front & Back `明德禪寺` Plaques (`D06`)
    const frame = new THREE.Mesh(new THREE.BoxGeometry(crestW + 0.35, crestH + 0.35, 0.52), mat);
    frame.position.set(0, cy, 0);
    // Low arched scroll header (`0.72m` tall — leaves twin dragons & central 8-spoked Dharma wheel 100% open to the sky!)
    const archShape = new THREE.Shape();
    const ahw = crestW * 0.5 + 0.16;
    archShape.moveTo(-ahw, 0);
    archShape.quadraticCurveTo(0, 1.35, ahw, 0);
    archShape.closePath();
    const topArchGeo = new THREE.ExtrudeGeometry(archShape, { depth: 0.52, bevelEnabled: false, curveSegments: 16 });
    topArchGeo.translate(0, 0, -0.26);
    const topArch = new THREE.Mesh(topArchGeo, mat);
    topArch.position.set(0, crestH + 0.36, 0);

    const front = new THREE.Mesh(new THREE.PlaneGeometry(crestW, crestH), this.mats.signRidgeCrest);
    front.position.set(0, cy, 0.28);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(crestW, crestH), this.mats.signRidgeCrest);
    back.rotation.y = Math.PI;
    back.position.set(0, cy, -0.28);
    g.add(frame, topArch, front, back);

    // 2. Twin Cylindrical Rolled Scroll Ends (`Cuốn Thư`) crowned with Lotus Buds (`D06`!)
    for (const s of [-1, 1]) {
      const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.62, crestH + 0.55, 12), mat);
      roll.position.set(s * (crestW * 0.5 + 0.52), cy + 0.12, 0);
      roll.rotation.z = s * -0.14;
      const bud = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.35, 7), mat);
      bud.position.set(s * (crestW * 0.5 + 0.72), cy + crestH * 0.5 + 0.95, 0);
      bud.rotation.z = s * -0.1;
      bud.userData.noGTAO = true;
      g.add(roll, bud);

      // 3. Sculpted Sinuous Golden Dragon (`Lưỡng Long Chầu Pháp Luân`) arching up to the central Dharma Wheel!
      const dragonCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 5.2, crestH + 0.55, 0),
        new THREE.Vector3(s * 4.1, crestH + 1.35, 0.12),
        new THREE.Vector3(s * 2.85, crestH + 2.35, 0.06),
        new THREE.Vector3(s * 1.95, crestH + 2.55, 0)
      ]);
      const dragonBody = new THREE.Mesh(new THREE.TubeGeometry(dragonCurve, 12, 0.34, 7, false), mat);
      dragonBody.userData.noGTAO = true;
      // Sculpted Dragon Head + Snout + Horns facing the central wheel
      const dHead = new THREE.Mesh(new THREE.SphereGeometry(0.46, 8, 7), mat);
      dHead.scale.set(1.25, 0.9, 0.85);
      dHead.position.set(s * 1.82, crestH + 2.58, 0);
      dHead.userData.noGTAO = true;
      const dMane = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.92, 5), mat);
      dMane.position.set(s * 2.25, crestH + 2.95, 0);
      dMane.rotation.z = s * -0.65;
      dMane.userData.noGTAO = true;
      g.add(dragonBody, dHead, dMane);

      // Dorsal flame fins along dragon back
      for (let f = 0; f < 4; f++) {
        const fin = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.65, 4), mat);
        fin.position.set(s * (4.7 - f * 0.78), crestH + 1.25 + f * 0.42, 0);
        fin.rotation.z = s * -0.45;
        fin.userData.noGTAO = true;
        g.add(fin);
      }
    }

    // 4. Central Crowned 8-Spoked Golden Dharma Wheel (`R = 1.55m`) + Tall Lightning Spire!
    this.addDharmaWheel(g, 0, crestH + 2.35, 0, 1.55, 0);
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.08, 3.2, 6), mat);
    spire.position.set(0, crestH + 5.5, 0);
    spire.userData.noGTAO = true;
    g.add(spire);

    this.group.add(g);
  }

  /** Sweeping Curved Golden Pagoda Roof + `Ngói Câu Đầu` Eave Caps + Filigree Dharma-Wheel `Đầu Đao` + Night Amber LEDs! */
  private addPagodaRoofTier(
    cx: number,
    eaveY: number,
    cz: number,
    width: number,
    depth: number,
    height: number,
    opts?: {
      flare?: number;
      castShadow?: boolean;
      ridgeWheels?: number;
      hasMainCrest?: boolean;
      nightLed?: boolean;
      hollowInner?: { w: number; d: number };
      isSkirtOnly?: boolean;
      eaveCaps?: boolean;
      cornerWheels?: boolean;
    }
  ): void {
    const cast = opts?.castShadow ?? true;
    const flare = opts?.flare ?? Math.min(1.65, height * 0.25);
    const roof = new THREE.Mesh(
      createPagodaCurvedRoofGeo(width, depth, height, {
        flare,
        skirtInner: opts?.isSkirtOnly ? opts.hollowInner : undefined
      }),
      this.mats.goldRoofTile
    );
    roof.position.set(cx, eaveY, cz);
    roof.castShadow = cast;
    roof.receiveShadow = true;
    this.group.add(roof);

    // Underside celadon soffit apron: HOLLOW perimeter overhang strips when `hollowInner` is set so interior
    // sanctuaries (`Đại Hùng Bảo Điện` & `Tiền Sảnh`) stay 100% open up to their painted ceilings!
    const ow = width - 0.6;
    const od = depth - 0.6;
    if (opts?.hollowInner) {
      const iw = Math.min(ow - 0.4, opts.hollowInner.w);
      const id = Math.min(od - 0.4, opts.hollowInner.d);
      const marginZ = (od - id) * 0.5;
      const marginX = (ow - iw) * 0.5;
      if (marginZ > 0.2) {
        const sFront = new THREE.Mesh(new THREE.BoxGeometry(ow, 0.22, marginZ), this.mats.celadonCeiling);
        sFront.position.set(cx, eaveY - 0.08, cz + (id + marginZ) * 0.5);
        const sBack = new THREE.Mesh(new THREE.BoxGeometry(ow, 0.22, marginZ), this.mats.celadonCeiling);
        sBack.position.set(cx, eaveY - 0.08, cz - (id + marginZ) * 0.5);
        this.group.add(sFront, sBack);
      }
      if (marginX > 0.2) {
        const sLeft = new THREE.Mesh(new THREE.BoxGeometry(marginX, 0.22, id), this.mats.celadonCeiling);
        sLeft.position.set(cx - (iw + marginX) * 0.5, eaveY - 0.08, cz);
        const sRight = new THREE.Mesh(new THREE.BoxGeometry(marginX, 0.22, id), this.mats.celadonCeiling);
        sRight.position.set(cx + (iw + marginX) * 0.5, eaveY - 0.08, cz);
        this.group.add(sLeft, sRight);
      }
    } else {
      const soffit = new THREE.Mesh(new THREE.BoxGeometry(ow, 0.22, od), this.mats.celadonCeiling);
      soffit.position.set(cx, eaveY - 0.08, cz);
      this.group.add(soffit);
    }

    const hw = width * 0.5;
    const hd = depth * 0.5;
    const alongX = width >= depth;
    const ridgeHalf = Math.max(0.25, Math.abs(hw - hd));
    const ridgeLen = ridgeHalf * 2 + 0.5;

    // Embossed Circular `Ngói Câu Đầu` Eave Tile End-Caps + Scalloped Drip Trim along front (`+Z`) eave (`D04`, `D05`)!
    if (opts?.eaveCaps) {
      const capGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.09, 6);
      const dripGeo = new THREE.ConeGeometry(0.18, 0.26, 3);
      const count = Math.floor((width - 2.4) / 0.96);
      const step = (width - 2.4) / Math.max(1, count);
      const startX = cx - hw + 1.2;
      const eaveZ = cz + hd + 0.04;
      for (let i = 0; i <= count; i++) {
        const tx = startX + i * step;
        const u = (tx - (cx - hw)) / width;
        const edgeProx = Math.pow(Math.max(0, Math.abs(u - 0.5) * 2 - 0.45) / 0.55, 2.0);
        const lift = flare * edgeProx;
        const cap = new THREE.Mesh(capGeo, this.mats.goldRidge);
        cap.rotation.x = Math.PI / 2;
        cap.position.set(tx, eaveY + lift + 0.16, eaveZ);
        cap.userData.noGTAO = true;
        this.group.add(cap);

        if (i % 2 === 0) {
          const drip = new THREE.Mesh(dripGeo, this.mats.goldRidge);
          drip.rotation.x = Math.PI;
          drip.position.set(tx + step * 0.5, eaveY + lift - 0.04, eaveZ - 0.02);
          drip.userData.noGTAO = true;
          this.group.add(drip);
        }
      }
    }

    // Ornate Gilded Main Ridge Beam (`Bờ Nóc`) & Upturned Dragon-Tail End Finials (`Đầu Kìm`) — skip on hollow mid-wall skirt tiers!
    if (!opts?.isSkirtOnly) {
      const ridge = new THREE.Mesh(
        new THREE.BoxGeometry(alongX ? ridgeLen : 0.48, 0.62, alongX ? 0.48 : ridgeLen),
        this.mats.goldRidge
      );
      ridge.position.set(cx, eaveY + height + 0.28, cz);
      this.group.add(ridge);

      for (const s of [-1, 1]) {
        const fx = alongX ? cx + s * (ridgeHalf + 0.35) : cx;
        const fz = alongX ? cz : cz + s * (ridgeHalf + 0.35);
        const finial = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.85, 6), this.mats.goldRidge);
        finial.position.set(fx, eaveY + height + 1.05, fz);
        if (alongX) finial.rotation.z = s * -0.45;
        else finial.rotation.x = s * 0.45;
        finial.userData.noGTAO = true;
        this.group.add(finial);
      }
    }

    // 4 Sweeping Upturned Golden Corner Dragon Tips (`Đầu Đao`) — upgraded with curling lotus horns + 8-spoked Dharma Wheels (`D04`)!
    const useCornerWheel = opts?.cornerWheels ?? false;
    const cornerScale = Math.max(0.85, Math.min(1.6, flare * 0.85));
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const tipX = cx + sx * (hw + flare * 0.24);
        const tipY = eaveY + flare + 0.1;
        const tipZ = cz + sz * (hd + flare * 0.24);
        if (useCornerWheel) {
          this.addCornerDauDaoFinial(tipX, tipY, tipZ, sx, sz, cornerScale, true);
        } else {
          const tip = new THREE.Mesh(new THREE.ConeGeometry(0.26, 1.35, 6), this.mats.goldRidge);
          tip.position.set(tipX, tipY + 0.25, tipZ);
          tip.rotation.z = sx * -0.58;
          tip.rotation.x = sz * 0.58;
          tip.userData.noGTAO = true;
          this.group.add(tip);
        }
      }
    }

    // Optional Golden 8-Spoked Ridge Dharma Wheels (`Bánh Xe Pháp`) w/ Sculpted Lotus-Cloud Filigree Bases (`D01`, `D02`)!
    const wheels = opts?.ridgeWheels ?? 0;
    if (wheels > 0) {
      const positions = wheels === 1 ? [0] : [-ridgeHalf * 0.56, 0, ridgeHalf * 0.56];
      for (const off of positions) {
        const wx = alongX ? cx + off : cx;
        const wz = alongX ? cz : cz + off;
        const isCenter = off === 0;
        const r = isCenter ? 1.55 : 1.02;
        // Low graceful sculpted golden lotus-cloud wave pedestal strictly BELOW the open 8-spoked Dharma Wheel (`D01`/`D02`!)
        const baseW = isCenter ? 6.4 : 4.0;
        const baseH = isCenter ? 1.15 : 0.78;
        const waveShape = new THREE.Shape();
        waveShape.moveTo(-baseW * 0.5, 0);
        waveShape.quadraticCurveTo(-baseW * 0.22, baseH * 0.45, 0, baseH);
        waveShape.quadraticCurveTo(baseW * 0.22, baseH * 0.45, baseW * 0.5, 0);
        waveShape.closePath();
        const waveGeo = new THREE.ExtrudeGeometry(waveShape, { depth: 0.3, bevelEnabled: false, curveSegments: 10 });
        waveGeo.translate(0, 0, -0.15);
        const baseArch = new THREE.Mesh(waveGeo, this.mats.goldRidge);
        if (!alongX) baseArch.rotation.y = Math.PI / 2;
        baseArch.position.set(wx, eaveY + height + 0.48, wz);
        baseArch.userData.noGTAO = true;
        this.group.add(baseArch);

        this.addDharmaWheel(this.group, wx, eaveY + height + baseH + r + 0.32, wz, r, alongX ? 0 : Math.PI / 2);
      }
    }

    // Peak `明德禪寺` Unfurled Golden Scroll + `Lưỡng Long Chầu Pháp Luân` Twin Dragons (`Y = 51m`, `D06`!)
    if (opts?.hasMainCrest) {
      this.addPeakMinhDucThienTuCrest(cx, eaveY + height, cz);
    }

    // Warm Golden Night LED Eave Contour Strips (`mats.nightLedGold`, `noGTAO = true`!)
    if (opts?.nightLed !== false) {
      const ledY = eaveY + 0.08;
      const s1 = new THREE.Mesh(new THREE.BoxGeometry(width + 0.1, 0.14, 0.14), this.mats.nightLedGold);
      s1.position.set(cx, ledY, cz + hd + 0.05);
      s1.userData.noGTAO = true;
      const s2 = new THREE.Mesh(new THREE.BoxGeometry(width + 0.1, 0.14, 0.14), this.mats.nightLedGold);
      s2.position.set(cx, ledY, cz - hd - 0.05);
      s2.userData.noGTAO = true;
      const s3 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, depth + 0.1), this.mats.nightLedGold);
      s3.position.set(cx + hw + 0.05, ledY, cz);
      s3.userData.noGTAO = true;
      const s4 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, depth + 0.1), this.mats.nightLedGold);
      s4.position.set(cx - hw - 0.05, ledY, cz);
      s4.userData.noGTAO = true;
      this.group.add(s1, s2, s3, s4);
    }
  }

  public build(spots: CampusSpot[], discovered: Set<string>): void {
    // 1. Base Walkable Hilltop Plateau & Mountain Scenic Paths
    this.setupPlateauAndPathFloors();

    // 2. Monumental `Tượng Phật Bà Quan Thế Âm 125m` (`(+71.6, 0.0, -36.3)` — delegated sculpture + walkable pedestal!)
    this.buildQuanAm125m();

    // 3. Monumental `Chính Điện` (`114×106.5m` quadrangle + 7 arched vaults + 2F 15-bay colonnade + sanctuaries!)
    this.buildChinhDienQuadrangle();

    // 4. `Long Hoa Viên` (`(-230, -14.0, +48.0)`): Delegated `Phật Di Lặc` + Twin Winged `Thiên Mã` + Scenic Path!
    this.buildLongHoaVienAndScenicRoad();

    // 5. Night Courtyard Warm Glow Lights
    this.buildNightPlazaLights();

    // 6. Auto-Batch ALL Architectural & Sculptural Static Meshes via `mergeGeometries` BEFORE attaching Landscape & Dynamic Rings!
    this.batchStaticGroup();

    // 7. Attach Mountain-to-Sea Landscape, `Quảng Trường Đại Bi`, `18 La Hán`, `Sông Trà Khúc`, `Cầu Cổ Lũy` & `Biển Đông`!
    this.landscape = new MinhDucLandscapeAndNature(this.group, this.mats);
    this.landscape.build(this.colliders);

    // 8. Subtle Animated Ground Check-In Rings for All 12 Chùa Minh Đức Spots!
    this.buildSubtleSpotMarkers(spots, discovered);
  }

  private setupPlateauAndPathFloors(): void {
    // Hilltop esplanade plateau (`Quảng Trường Đại Bi` & surround, strictly flat at Y = 0.04m)
    this.floors.push({
      minX: -195,
      maxX: 162,
      minZ: -122,
      maxZ: 142,
      baseY: 0.04,
      minPlayerY: -3.5,
      maxPlayerY: 3.2
    });
    // Sloped scenic walkway down to Lower `Cối Xay Đá` Garden & `Tăng Xá` (`(-12, -18, +168)`)
    this.floors.push(
      {
        minX: -38,
        maxX: 28,
        minZ: 120,
        maxZ: 158,
        baseY: 0.04,
        endY: -18.0,
        slopeAxis: 'z',
        minPlayerY: -22,
        maxPlayerY: 3.5
      },
      {
        minX: -52,
        maxX: 38,
        minZ: 156,
        maxZ: 190,
        baseY: -18.0,
        minPlayerY: -22,
        maxPlayerY: -12
      }
    );
  }

  // =========================================================================
  // 1. MONUMENTAL `TƯỢNG PHẬT BÀ QUAN THẾ ÂM 125m` (`(+71.6, 0.0, -36.3)`)
  //    Walkable Pedestal, Stairs, Arched Rotunda, Spiral Ramp, 360° Viewing Deck & LEDs;
  //    Statue Body (`Y=18→125m`), Bare Toes, Wind-Braced Silk Ribbons, Double-Layer
  //    Carved Pointed Lotus Petals & Ocean-Wave Frieze delegated to `MinhDucSculptures.ts`!
  // =========================================================================
  private buildQuanAm125m(): void {
    const qx = 71.6;
    const qz = -36.3;
    const g = new THREE.Group();
    g.position.set(qx, 0, qz);

    // --- A. OUTER APRON (`R = 34m`), BLUE FRONT WORSHIP PAD & 3 TURQUOISE GOLD-RIMMED INCENSE PLANTERS (`G08`) ---
    const apron = new THREE.Mesh(new THREE.CylinderGeometry(34.0, 34.5, 0.14, 48), this.mats.terracePaver);
    apron.position.y = 0.07;
    apron.receiveShadow = true;
    g.add(apron);

    const worshipPadMat = new THREE.MeshStandardMaterial({ color: 0x3b5886, roughness: 0.85 });
    this.localMats.push(worshipPadMat);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.08, 7.8), worshipPadMat);
    pad.position.set(0, 0.14, 30.2);
    pad.receiveShadow = true;
    g.add(pad);
    for (const px of [-3.6, 0, 3.6]) {
      // Ornate tiered turquoise lotus ceramic incense planters (`G08`)
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.72, 0.24, 16), this.mats.marbleBalustrade);
      foot.position.set(px, 0.26, 28.5);
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.62, 0.86, 18), this.mats.turquoiseTrim);
      pot.position.set(px, 0.76, 28.5);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.07, 6, 18), this.mats.goldRidge);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(px, 1.19, 28.5);
      const ash = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.08, 16), this.mats.plazaGravel);
      ash.position.set(px, 1.16, 28.5);
      g.add(foot, pot, rim, ash);
    }

    // --- B. STRUCTURAL LOWER TERRACE DRUM (`R = 24.4m`, `Y = 0 → 4.5m`) & 12 STONE PERIMETER GUARDIANS (`A07`) ---
    // Inset slightly inside `MinhDucSculptures`'s carved pointed double-layer lotus petals & 360° wave frieze!
    const drumBase1 = new THREE.Mesh(new THREE.CylinderGeometry(24.5, 25.0, 4.5, 44), this.mats.statueLotusGrey);
    drumBase1.position.y = 2.25;
    drumBase1.castShadow = true;
    drumBase1.receiveShadow = true;
    g.add(drumBase1);

    // Walkable paved top disc of lower lotus terrace (`Y = 4.50m`)
    const lowerTerraceTop = new THREE.Mesh(new THREE.CylinderGeometry(24.7, 24.7, 0.08, 44), this.mats.terracePaver);
    lowerTerraceTop.position.y = 4.48;
    lowerTerraceTop.receiveShadow = true;
    g.add(lowerTerraceTop);

    // 12 Standing Stone Guardians along outer `Y = +4.5m` terrace rim peeking over pointed white lotus petals (`A07`)!
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + 0.26;
      const normA = ((ang + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (Math.abs(normA) < 0.22) continue;
      const rx = Math.sin(ang) * 24.1;
      const rz = Math.cos(ang) * 24.1;
      const gPlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.45, 8), this.mats.marbleBalustrade);
      gPlinth.position.set(rx, 4.72, rz);
      const gBody = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 1.95, 8), this.mats.marbleBalustrade);
      gBody.position.set(rx, 5.9, rz);
      const gHead = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), this.mats.marbleBalustrade);
      gHead.position.set(rx, 7.08, rz);
      const gCrown = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.32, 6), this.mats.marbleBalustrade);
      gCrown.position.set(rx, 7.4, rz);
      g.add(gPlinth, gBody, gHead, gCrown);
    }

    // Front Grand Stone Staircase slicing cleanly through `±0.165 rad` front lotus gap (`Y = 0 → +4.5m` at `+Z`)!
    const stairSteps = 18;
    for (let s = 0; s < stairSteps; s++) {
      const sh = (4.5 / stairSteps) * (s + 1);
      const sz = 28.4 - s * 0.44;
      const st = new THREE.Mesh(new THREE.BoxGeometry(7.2, sh, 0.48), this.mats.terracePaver);
      st.position.set(0, sh * 0.5, sz);
      st.receiveShadow = true;
      g.add(st);
    }
    for (const sx of [-3.75, 3.75]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.0, 8.4), this.mats.marbleBalustrade);
      rail.position.set(sx, 2.75, 24.4);
      rail.rotation.x = 0.5;
      g.add(rail);
    }
    this.floors.push({
      minX: qx - 3.6,
      maxX: qx + 3.6,
      minZ: qz + 20.2,
      maxZ: qz + 29.0,
      baseY: 4.52,
      endY: 0.04,
      slopeAxis: 'z',
      minPlayerY: -0.5,
      maxPlayerY: 6.2
    });
    this.circFloors.push({
      cx: qx,
      cz: qz,
      minR: 16.5,
      maxR: 25.0,
      baseY: 4.52,
      minPlayerY: 2.5,
      maxPlayerY: 7.2
    });

    // --- C. ARCHED SWASTIKA-LATTICE CIRCULAR ROTUNDA DRUM (`Y = 4.5 → 17.6m`, `R = 17.4m`) ---
    const rotunda = new THREE.Mesh(new THREE.CylinderGeometry(17.4, 17.6, 13.1, 40), this.mats.statueWhite);
    rotunda.position.y = 11.05;
    rotunda.castShadow = true;
    rotunda.receiveShadow = true;
    g.add(rotunda);

    // 16 Upgraded Semicircular Arched Gallery Bays around rotunda + carved golden trim + front grand arched portal!
    const rotArchWinGeo = createArchedDoorPanelGeo(2.85, 4.35, 0.28);
    const rotFrontPortalGeo = createArchedDoorPanelGeo(4.45, 5.45, 0.34);
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      const isFront = i === 0;
      const bayG = new THREE.Group();
      bayG.position.set(Math.sin(ang) * 17.42, isFront ? 10.2 : 10.75, Math.cos(ang) * 17.42);
      bayG.rotation.y = ang;
      const recess = new THREE.Mesh(isFront ? rotFrontPortalGeo : rotArchWinGeo, this.mats.statueWindowDark);
      bayG.add(recess);
      const archR = isFront ? 2.24 : 1.44;
      const springY = isFront ? 3.22 : 2.92;
      const trim = new THREE.Mesh(new THREE.TorusGeometry(archR, 0.12, 6, 16, Math.PI), this.mats.marbleBalustrade);
      trim.position.set(0, springY, 0.14);
      bayG.add(trim);
      g.add(bayG);
    }

    // Flared Upper Lotus Cornice + Glowing White Night Halo LED Rings (`mats.nightLedWhite`!)
    const cornice = new THREE.Mesh(new THREE.CylinderGeometry(18.5, 17.4, 0.72, 44), this.mats.statueWhite);
    cornice.position.y = 17.75;
    g.add(cornice);

    const nightHalo = new THREE.Mesh(new THREE.TorusGeometry(18.6, 0.22, 8, 48), this.mats.nightLedWhite);
    nightHalo.rotation.x = Math.PI / 2;
    nightHalo.position.y = 17.78;
    nightHalo.userData.noGTAO = true;
    g.add(nightHalo);

    const lowerNightHalo = new THREE.Mesh(new THREE.TorusGeometry(26.6, 0.2, 8, 48), this.mats.nightLedWhite);
    lowerNightHalo.rotation.x = Math.PI / 2;
    lowerNightHalo.position.y = 4.45;
    lowerNightHalo.userData.noGTAO = true;
    g.add(lowerNightHalo);

    // --- D. WALKABLE HELICAL ACCESS RAMP (`Y = 4.52 → 18.02m`) & CIRCULAR VIEWING DECK (`R = 18.2m`, `Y = 18.04m`) ---
    const rampSegs = 28;
    const rampR = 19.6;
    const startAng = -0.38;
    const endAng = -2.62;
    const railPts: THREE.Vector3[] = [];
    for (let i = 0; i < rampSegs; i++) {
      const t = (i + 0.5) / rampSegs;
      const ang = startAng + (endAng - startAng) * t;
      const ry = 4.5 + (18.0 - 4.5) * t;
      const seg = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.45, 2.2), this.mats.terracePaver);
      seg.position.set(Math.sin(ang) * rampR, ry - 0.22, Math.cos(ang) * rampR);
      seg.rotation.y = ang + Math.PI / 2;
      seg.receiveShadow = true;
      g.add(seg);

      const postX = Math.sin(ang) * (rampR + 1.15);
      const postZ = Math.cos(ang) * (rampR + 1.15);
      const rPost = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.08, 0.14), this.mats.statueWhite);
      rPost.position.set(postX, ry + 0.54, postZ);
      g.add(rPost);
      railPts.push(new THREE.Vector3(postX, ry + 1.08, postZ));
    }
    // Continuous smooth curved white handrail along outer edge of spiral ramp
    const rampRail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 32, 0.065, 6, false), this.mats.statueWhite);
    g.add(rampRail);

    this.spiralRamps.push({
      cx: qx,
      cz: qz,
      minR: 18.0,
      maxR: 21.4,
      startAngle: startAng,
      endAngle: endAng,
      startY: 4.52,
      endY: 18.02
    });

    // Walkable Circular White Viewing Deck (`R = 18.3m`, `Y = 18.04m`) + Dense 64-Picket White Ball-Post Railing (`A08`/`A09`!)
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(18.3, 18.4, 0.24, 48), this.mats.statueWhite);
    deck.position.y = 17.92;
    deck.receiveShadow = true;
    g.add(deck);

    const railRingTop = new THREE.Mesh(new THREE.TorusGeometry(18.05, 0.085, 8, 56), this.mats.statueWhite);
    railRingTop.rotation.x = Math.PI / 2;
    railRingTop.position.y = 19.14;
    const railRingMid = new THREE.Mesh(new THREE.TorusGeometry(18.05, 0.045, 6, 56), this.mats.statueWhite);
    railRingMid.rotation.x = Math.PI / 2;
    railRingMid.position.y = 18.66;
    const railRingBot = new THREE.Mesh(new THREE.TorusGeometry(18.05, 0.065, 6, 56), this.mats.statueWhite);
    railRingBot.rotation.x = Math.PI / 2;
    railRingBot.position.y = 18.22;
    g.add(railRingTop, railRingMid, railRingBot);

    const picketGeo = new THREE.CylinderGeometry(0.052, 0.058, 1.14, 6);
    const majorPostGeo = new THREE.BoxGeometry(0.18, 1.24, 0.18);
    const ballGeo = new THREE.SphereGeometry(0.12, 8, 6);
    for (let i = 0; i < 64; i++) {
      const ang = (i / 64) * Math.PI * 2;
      const normA = ((ang + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (Math.abs(normA - endAng) < 0.14) continue; // Clean entry opening from spiral ramp!
      const px = Math.sin(ang) * 18.05;
      const pz = Math.cos(ang) * 18.05;
      if (i % 4 === 0) {
        const majorPost = new THREE.Mesh(majorPostGeo, this.mats.statueWhite);
        majorPost.position.set(px, 18.62, pz);
        majorPost.rotation.y = ang;
        const ball = new THREE.Mesh(ballGeo, this.mats.statueWhite);
        ball.position.set(px, 19.32, pz);
        g.add(majorPost, ball);
      } else {
        const post = new THREE.Mesh(picketGeo, this.mats.statueWhite);
        post.position.set(px, 18.58, pz);
        g.add(post);
      }
    }

    this.circFloors.push({
      cx: qx,
      cz: qz,
      minR: 12.2,
      maxR: 18.4,
      baseY: 18.04,
      minPlayerY: 15.8,
      maxPlayerY: 21.5
    });
    // Central statue footprint collider on viewing deck (keeps visitor cleanly around her giant bare toes!)
    this.colliders.push({
      minX: qx - 11.8,
      maxX: qx + 11.8,
      minY: 17.5,
      maxY: 26.0,
      minZ: qz - 9.2,
      maxZ: qz + 10.8
    });
    // Rotunda drum collider on lower terrace (`Y = 4.5..17.6`)
    this.colliders.push({
      minX: qx - 17.2,
      maxX: qx + 17.2,
      minY: 4.5,
      maxY: 17.5,
      minZ: qz - 17.2,
      maxZ: qz + 17.2
    });

    this.group.add(g);

    // --- E. DELEGATE 125m STATUE BODY (`Y=18→125m`), BARE TOES, WIND-BRACED SILK RIBBONS,
    //        STAGGERED CARVED POINTED LOTUS PETAL RINGS & 360° OCEAN-WAVE FRIEZE TO `MinhDucSculptures.ts`! ---
    buildQuanAm125mSculpture(this.group, this.mats, qx, qz);
  }

  // =========================================================================
  // 2. MONUMENTAL `CHÍNH ĐIỆN` (`114m W × 106.5m D` GOLDEN-ROOFED QUADRANGLE)
  //    Center `(-104.5, +4.2, -45.8)` (`X ∈ [-161.5, -47.5], Z ∈ [-99.0, +7.5]`)
  // =========================================================================
  private buildChinhDienQuadrangle(): void {
    const cx = -104.5;
    const podY = 3.5;
    const hallY = 4.2;

    // --- A. `+3.5m` ASHLAR STONE PODIUM (`139m × 131m`: X ∈ [-171.5, -32.5], Z ∈ [-101.0, +30.0]) ---
    // Main solid podium body behind front vaults (`Z ∈ [-101.0, +25.0]`, top strictly below 3.50 paver!)
    this.addBox(139.0, 3.48, 126.0, this.mats.ashlarPodium, -102.0, 1.74, -38.0, true, true, 4.5);
    // Front Vaulted Apron Top Deck (`Z ∈ [+25.0, +30.0]`, slab `Y = 3.16..3.48`)
    this.addBox(139.0, 0.34, 5.2, this.mats.ashlarPodium, -102.0, 3.31, 27.5, false, true, 4.0);
    // Crisp Walkable Front Stone Promenade Surface (`Y = 3.50m`)
    const terraceSurf = new THREE.Mesh(new THREE.PlaneGeometry(138.4, 22.8), this.mats.terracePaver);
    terraceSurf.rotation.x = -Math.PI / 2;
    terraceSurf.position.set(-102.0, 3.5, 18.6);
    terraceSurf.receiveShadow = true;
    this.group.add(terraceSurf);

    // 7 GENUINE SEMICIRCULAR DOUBLE-ARCHIVOLT ASHLAR STONE VAULTS (`Z = +25..+30`, `X ∈ [-129, -80]`, `D01`, `D03`!)
    // Solid flanking retaining walls outside the 7 vaults
    this.addBox(42.5, 3.22, 5.0, this.mats.ashlarPodium, -150.25, 1.61, 27.5, true, true, 4.0);
    this.addBox(47.5, 3.22, 5.0, this.mats.ashlarPodium, -56.25, 1.61, 27.5, true, true, 4.0);

    // Flanking blind-arched stone retaining wall pilasters & recessed blind arches (`D03`, `D10`)!
    const blindPilasterGeo = new THREE.CylinderGeometry(0.22, 0.24, 3.12, 8);
    const blindArchRingGeo = createArchivoltRingGeo(1.78, 2.02, 0.14, 2.0);
    for (const [xStart, xEnd] of [
      [-170.0, -131.5],
      [-77.5, -34.0]
    ] as [number, number][]) {
      const span = xEnd - xStart;
      const bays = Math.max(4, Math.round(span / 5.4));
      const step = span / bays;
      for (let i = 0; i <= bays; i++) {
        const bx = xStart + i * step;
        const pil = new THREE.Mesh(blindPilasterGeo, this.mats.marbleBalustrade);
        pil.position.set(bx, 1.58, 30.06);
        this.group.add(pil);
        if (i < bays) {
          const ring = new THREE.Mesh(blindArchRingGeo, this.mats.marbleBalustrade);
          ring.position.set(bx + step * 0.5, 0.92, 30.04);
          this.group.add(ring);
        }
      }
    }

    // 7 Central True Curved Semicircular Arched Vaults (`7.0m` pitch, `archR = 2.28m`, `springY = 0.62m`)!
    const spandrelGeo = createSemicircularArchSpandrelGeo(7.0, 3.22, 2.28, 0.62, 0.76, 3.8);
    const outerArchGeo = createArchivoltRingGeo(2.26, 2.58, 0.18, 2.2);
    const innerArchGeo = createArchivoltRingGeo(2.18, 2.34, 0.26, 2.2);
    const pierColGeo = new THREE.CylinderGeometry(0.24, 0.27, 3.06, 10);
    const pierCapGeo = new THREE.BoxGeometry(0.68, 0.2, 0.58);
    const keystoneGeo = new THREE.BoxGeometry(0.42, 0.44, 0.26);
    const reliefPanelGeo = new THREE.PlaneGeometry(0.92, 2.48);

    for (let i = 0; i <= 7; i++) {
      const px = -129.0 + i * 7.0;
      // Structural internal vault dividing wall (`Z = +25..+29.5`) + collider
      this.addBox(1.5, 3.16, 4.4, this.mats.ashlarPodium, px, 1.58, 27.3, true, true, 3.2);

      // Front engaged half-round grey stone pilaster + molded base & capital (`D01`, `D03`)!
      const pCol = new THREE.Mesh(pierColGeo, this.mats.marbleBalustrade);
      pCol.position.set(px, 1.56, 30.12);
      const pBase = new THREE.Mesh(pierCapGeo, this.mats.marbleBalustrade);
      pBase.position.set(px, 0.1, 30.04);
      const pCap = new THREE.Mesh(pierCapGeo, this.mats.marbleBalustrade);
      pCap.position.set(px, 3.12, 30.04);
      this.group.add(pCol, pBase, pCap);

      if (i < 7) {
        const vx = px + 3.5;
        // 1. Extruded curved semicircular ashlar arch spandrel front wall (`Z = +29.66`)
        const spandrel = new THREE.Mesh(spandrelGeo, this.mats.ashlarPodium);
        spandrel.position.set(vx, 0, 29.66);
        spandrel.castShadow = true;
        spandrel.receiveShadow = true;
        this.group.add(spandrel);

        // 2. Raised double-stepped curved granite archivolt rings + keystone!
        const outerArch = new THREE.Mesh(outerArchGeo, this.mats.marbleBalustrade);
        outerArch.position.set(vx, 0.62, 30.06);
        const innerArch = new THREE.Mesh(innerArchGeo, this.mats.ashlarPodium);
        innerArch.position.set(vx, 0.62, 30.02);
        const keystone = new THREE.Mesh(keystoneGeo, this.mats.marbleBalustrade);
        keystone.position.set(vx, 0.62 + 2.46, 30.14);
        this.group.add(outerArch, innerArch, keystone);

        // 3. Dual vertically stacked carved granite bas-relief panels (`mats.podiumBasReliefMat`) flanking BOTH sides of every arch!
        for (const s of [-1, 1]) {
          const panel = new THREE.Mesh(reliefPanelGeo, this.mats.podiumBasReliefMat);
          panel.position.set(vx + s * 2.86, 1.56, 30.07);
          this.group.add(panel);
        }

        // 4. Deep shaded arched vault tunnel interior backing (extended down to Y=-0.25) + curved dark vault barrel soffit
        this.addBox(5.5, 3.45, 0.36, this.mats.statueWindowDark, vx, 1.48, 25.25, true, false, 0);
        const barrel = new THREE.Mesh(
          new THREE.CylinderGeometry(2.26, 2.26, 4.4, 14, 1, true, 0, Math.PI),
          this.mats.statueWindowDark
        );
        barrel.rotation.z = Math.PI / 2;
        barrel.rotation.y = Math.PI / 2;
        barrel.position.set(vx, 0.62, 27.4);
        this.group.add(barrel);
      }
    }

    // Continuous dark shaded stone vault floor slab across all 7 semicircular vaults (eliminates green hillside peeking inside arches!)
    this.addBox(50.5, 0.24, 5.1, this.mats.statueWindowDark, -104.5, 0.04, 27.45, false, false, 0);

    // Continuous Vivid Turquoise Cloud-Wave Cornice Frieze (`mats.turquoiseCloudFriezeMat`, `D01`, `D03`, `D09`)!
    const podFrieze = new THREE.Mesh(makeFriezeStripGeo(139.2, 0.34, 0.28, 22.0), this.mats.turquoiseCloudFriezeMat);
    podFrieze.position.set(-102.0, 3.4, 30.12);
    this.group.add(podFrieze);

    // Continuous Gilded-Frame White Dragon-Cloud Front Terrace Balustrade (split ONLY at twin staircase top landings!)
    const frontBalSegs: [number, number][] = [
      [-171.2, -128.4],
      [-123.4, -85.6],
      [-80.6, -32.8]
    ];
    const balPostGeo = new THREE.BoxGeometry(0.24, 1.12, 0.34);
    for (const [x0, x1] of frontBalSegs) {
      const w = x1 - x0;
      const midX = (x0 + x1) * 0.5;
      this.addBox(w, 0.88, 0.24, this.mats.marbleBalustrade, midX, podY + 0.5, 29.85, true, false, 2.6);
      this.addBox(w + 0.1, 0.14, 0.36, this.mats.goldRidge, midX, podY + 0.99, 29.85, false, false, 2.2);
      this.addBox(w + 0.1, 0.1, 0.34, this.mats.goldRidge, midX, podY + 0.08, 29.85, false, false, 2.2);

      // Rhythmic gilded balustrade posts + miniature golden standing Buddha finials along outer flanks (`D03`!)
      for (let fx = x0 + 1.8; fx <= x1 - 1.6; fx += 3.4) {
        const post = new THREE.Mesh(balPostGeo, this.mats.goldRidge);
        post.position.set(fx, podY + 0.56, 29.85);
        this.group.add(post);
        if (fx < -130.0 || fx > -79.0) {
          const stat = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 1.38, 7), this.mats.jewelGold);
          stat.position.set(fx, podY + 1.74, 29.85);
          const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 6), this.mats.jewelGold);
          head.position.set(fx, podY + 2.55, 29.85);
          this.group.add(stat, head);
        }
      }
    }
    // East & West side balustrades (East split at `Z ∈ [-2.0, +10.0]` for direct stairs from `Quảng Trường Đại Bi`!)
    this.addBox(0.28, 0.96, 130.0, this.mats.marbleBalustrade, -171.2, podY + 0.48, -35.5, true, false, 2.8);
    this.addBox(0.28, 0.96, 20.0, this.mats.marbleBalustrade, -32.8, podY + 0.48, 20.0, true, false, 2.8);
    this.addBox(0.28, 0.96, 98.0, this.mats.marbleBalustrade, -32.8, podY + 0.48, -51.5, true, false, 2.8);

    // TWIN SYMMETRICAL LATERAL STONE STAIRCASES (`Y = 0 → +3.5m` at Z = +31.8 w/ `turquoiseCloudFriezeMat` Diagonal Stringers & Circular Pierced `卍` Stone Spandrel Medallions — `D03`, `D10`!)
    const buildLateralStair = (xLow: number, xHigh: number, zStair: number) => {
      const steps = 19;
      const run = xHigh - xLow;
      const runAbs = Math.abs(run);
      const stepW = runAbs / steps;
      const dir = Math.sign(run);
      const midX = (xLow + xHigh) * 0.5;
      const slopeAng = Math.atan2(podY, runAbs) * dir;
      const diagLen = Math.hypot(runAbs, podY);

      for (let s = 0; s < steps; s++) {
        const sh = (podY / steps) * (s + 1);
        const sx = xLow + dir * (s + 0.5) * stepW;
        this.addBox(stepW + 0.06, sh, 3.6, this.mats.terracePaver, sx, sh * 0.5, zStair, false, false, 2.0);
      }
      // Top stone landing bridging cleanly from stair top into the open balustrade gap on the +3.5m terrace!
      this.addBox(4.4, podY, 3.8, this.mats.terracePaver, xHigh + dir * 2.0, podY * 0.5, zStair, false, false, 2.2);
      // Turquoise frieze on front of top stair landing
      const landFrieze = new THREE.Mesh(makeFriezeStripGeo(4.6, 0.34, 0.22, 10.0), this.mats.turquoiseCloudFriezeMat);
      landFrieze.position.set(xHigh + dir * 2.0, podY - 0.14, zStair + 1.94);
      this.group.add(landFrieze);
      // Outer balustrade guarding front edge of top landing (`Z = zStair + 1.85`)
      this.addBox(4.4, 0.92, 0.24, this.mats.marbleBalustrade, xHigh + dir * 2.0, podY + 0.48, zStair + 1.82, false, false, 2.2);
      this.addBox(4.5, 0.14, 0.32, this.mats.goldRidge, xHigh + dir * 2.0, podY + 0.98, zStair + 1.82, false, false, 2.0);

      // Triangular ashlar stone stair spandrel flank wall (`Z = zStair + 1.82`)!
      const spandrel = new THREE.Mesh(createStairSpandrelGeo(runAbs, podY, 0.32, dir > 0), this.mats.ashlarPodium);
      spandrel.position.set(midX, 0, zStair + 1.82);
      spandrel.receiveShadow = true;
      this.group.add(spandrel);

      // Sloped diagonal `turquoiseCloudFriezeMat` wave stringer + gilded handrail climbing along stairs (`D03`, `D10`!)
      const stringer = new THREE.Mesh(makeFriezeStripGeo(diagLen + 0.4, 0.4, 0.34, 14.0), this.mats.turquoiseCloudFriezeMat);
      stringer.position.set(midX, podY * 0.5 + 0.16, zStair + 1.9);
      stringer.rotation.z = slopeAng;
      const stairRailPanel = new THREE.Mesh(makeWorldUVBoxGeo(diagLen, 0.78, 0.2, 2.4), this.mats.marbleBalustrade);
      stairRailPanel.position.set(midX, podY * 0.5 + 0.76, zStair + 1.86);
      stairRailPanel.rotation.z = slopeAng;
      const stairTopBar = new THREE.Mesh(new THREE.BoxGeometry(diagLen + 0.2, 0.14, 0.3), this.mats.goldRidge);
      stairTopBar.position.set(midX, podY * 0.5 + 1.18, zStair + 1.86);
      stairTopBar.rotation.z = slopeAng;
      this.group.add(stringer, stairRailPanel, stairTopBar);

      // Iconic Circular Pierced `卍` Stone Medallion recessed in the tall half of the stair spandrel (`D03`!)
      const medX = xLow + dir * (runAbs * 0.74);
      const medY = 1.25;
      const medZ = zStair + 2.0;
      const medRing = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.11, 8, 18), this.mats.marbleBalustrade);
      medRing.position.set(medX, medY, medZ);
      const medBack = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.08, 18), this.mats.statueWindowDark);
      medBack.rotation.x = Math.PI / 2;
      medBack.position.set(medX, medY, medZ - 0.02);
      // Raised stone `卍` swastika bars + 4 orthogonal end-hooks inside medallion
      const swH = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.14, 0.12), this.mats.marbleBalustrade);
      swH.position.set(medX, medY, medZ + 0.02);
      const swV = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.06, 0.12), this.mats.marbleBalustrade);
      swV.position.set(medX, medY, medZ + 0.02);
      const hookCoords: [number, number, number, number][] = [
        [0.46, 0.24, 0.14, 0.44],
        [-0.46, -0.24, 0.14, 0.44],
        [-0.24, 0.46, 0.44, 0.14],
        [0.24, -0.46, 0.44, 0.14]
      ];
      for (const [hx, hy, hw, hh] of hookCoords) {
        const hk = new THREE.Mesh(new THREE.BoxGeometry(hw, hh, 0.12), this.mats.marbleBalustrade);
        hk.position.set(medX + hx, medY + hy, medZ + 0.02);
        this.group.add(hk);
      }
      this.group.add(medRing, medBack, swH, swV);

      this.floors.push(
        {
          minX: Math.min(xLow, xHigh) - 0.3,
          maxX: Math.max(xLow, xHigh) + 0.3,
          minZ: zStair - 2.0,
          maxZ: zStair + 2.0,
          baseY: xLow < xHigh ? 0.04 : 3.52,
          endY: xLow < xHigh ? 3.52 : 0.04,
          slopeAxis: 'x',
          minPlayerY: -0.6,
          maxPlayerY: 4.8
        },
        {
          minX: Math.min(xHigh, xHigh + dir * 4.4) - 0.3,
          maxX: Math.max(xHigh, xHigh + dir * 4.4) + 0.3,
          minZ: 29.4,
          maxZ: zStair + 2.0,
          baseY: 3.52,
          minPlayerY: 2.0,
          maxPlayerY: 4.8
        }
      );
    };
    buildLateralStair(-144.5, -128.0, 31.8); // West Staircase ascending inward (+X) -> landing [-128..-123.6]
    buildLateralStair(-64.5, -81.0, 31.8);   // East Staircase ascending inward (-X) -> landing [-85.4..-81]

    // Direct East Esplanade Grand Steps (`X = -32.5 → -26.5`, `Z = -2..+10`) connecting `Quảng Trường Đại Bi` directly onto Chính Điện Terrace!
    for (let s = 0; s < 14; s++) {
      const sh = (podY / 14) * (s + 1);
      this.addBox(0.46, sh, 11.4, this.mats.terracePaver, -26.5 - s * 0.42, sh * 0.5, 4.0, false, false, 2.0);
    }
    this.floors.push(
      {
        minX: -33.0,
        maxX: -26.2,
        minZ: -2.0,
        maxZ: 10.0,
        baseY: 3.52,
        endY: 0.04,
        slopeAxis: 'x',
        minPlayerY: -0.6,
        maxPlayerY: 4.8
      },
      // Main Front Podium Terrace Walkable Floor (`Y = 3.52`)
      {
        minX: -171.2,
        maxX: -32.8,
        minZ: -100.5,
        maxZ: 29.8,
        baseY: 3.52,
        minPlayerY: 2.0,
        maxPlayerY: 4.6
      }
    );

    // 5 COLOSSAL POLYCHROME FRONT TERRACE STATUES (`Hộ Pháp`, `Văn Thù`/Lion, `18-Arm Chuẩn Đề`, `Phổ Hiền`/6-Tusk Elephant, `Hộ Pháp`)!
    // Placed cleanly at Z = +26.4 (100% clear of front balustrade Z = +29.85 & twin stair landings!)
    buildFrontTerraceFiveStatues(this.group, this.mats, this.colliders, cx, podY, 26.4);

    // --- B. MAIN QUADRANGLE BASE FLOOR (`Y = +4.20m`, `X ∈ [-161.5, -47.5], Z ∈ [-99.0, +7.5]`) ---
    this.addBox(114.0, 0.7, 106.5, this.mats.terracePaver, cx, 3.85, -45.75, false, true, 4.2);
    for (let s = 0; s < 4; s++) {
      const sh = 0.175 * (s + 1);
      this.addBox(96.0, sh, 0.52, this.mats.terracePaver, cx, podY + sh * 0.5, 9.6 - s * 0.5, false, false, 2.5);
    }
    this.floors.push(
      {
        minX: -154,
        maxX: -55,
        minZ: 7.2,
        maxZ: 9.8,
        baseY: 4.24,
        endY: 3.52,
        slopeAxis: 'z',
        minPlayerY: 2.8,
        maxPlayerY: 5.5
      },
      {
        minX: -161.2,
        maxX: -47.8,
        minZ: -98.5,
        maxZ: 7.6,
        baseY: 4.24,
        minPlayerY: 3.0,
        maxPlayerY: 6.5
      }
    );

    // --- C. WALKABLE `TIỀN SẢNH` FRONT HALL (`X ∈ [-145.0, -64.0], Z ∈ [-10.0, +7.5], Y = 4.2 → 21.5m`) ---
    // Ground-Floor Veranda Colonnade (`Z = +7.1`, 15 gold columns + carved dragon-corbel brackets + crimson `chữ Triện` aprons + turquoise frieze — `D09`!)
    const verandaBayW = 80.0 / 14;
    for (let i = 0; i <= 14; i++) {
      const colX = -144.5 + i * verandaBayW;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.45, 7.6, 12), this.mats.goldColumn);
      col.position.set(colX, hallY + 3.8, 7.1);
      col.castShadow = i % 2 === 0;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.62, 0.44, 10), this.mats.marbleBalustrade);
      base.position.set(colX, hallY + 0.22, 7.1);
      // Carved golden dragon-corbel bracket (`Đấu Củng`) jutting out under Tier 1 eave (`D04`, `D09`!)
      const corbel = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.68, 1.35), this.mats.goldRidge);
      corbel.position.set(colX, hallY + 7.45, 7.68);
      corbel.rotation.x = -0.22;
      this.group.add(col, base, corbel);
      this.colliders.push({ minX: colX - 0.48, maxX: colX + 0.48, minY: hallY, maxY: hallY + 4.0, minZ: 6.62, maxZ: 7.58 });

      if (i < 14) {
        const bx = colX + verandaBayW * 0.5;
        // Crimson & gold `chữ Triện` key-fret apron + flanking drop-legs (`D09`!)
        const apron = new THREE.Mesh(makeFriezeStripGeo(verandaBayW - 0.72, 0.96, 0.24, 5.2), this.mats.crimsonBracket);
        apron.position.set(bx, hallY + 6.95, 7.1);
        this.group.add(apron);
        for (const s of [-1, 1]) {
          const drop = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.35, 0.22), this.mats.crimsonBracket);
          drop.position.set(bx + s * (verandaBayW * 0.5 - 0.62), hallY + 6.02, 7.1);
          this.group.add(drop);
        }
      }
    }
    // Continuous upper turquoise frieze strip above veranda bays (`D09`!)
    const verandaTurq = new THREE.Mesh(makeFriezeStripGeo(82.0, 0.42, 0.28, 18.0), this.mats.turquoiseCloudFriezeMat);
    verandaTurq.position.set(cx, hallY + 7.62, 7.16);
    this.group.add(verandaTurq);

    // Front Wall (`Z = +5.8`) with 5 HUGE OPEN ARCHED ENTRANCE PORTALS (`6.2m` wide!) so visitors walk freely into `Tiền Sảnh`!
    const tsFrontSolidSegs: [number, number][] = [
      [-145.0, -141.0],
      [-134.8, -125.0],
      [-118.8, -108.0],
      [-101.0, -90.2],
      [-84.0, -74.2],
      [-68.0, -64.0]
    ];
    for (const [x0, x1] of tsFrontSolidSegs) {
      this.addBox(x1 - x0, 9.2, 0.52, this.mats.goldWall, (x0 + x1) * 0.5, hallY + 4.6, 5.8, true, false, 3.6);
    }
    const tsFrontPortals: [number, number][] = [
      [-141.0, -134.8],
      [-125.0, -118.8],
      [-108.0, -101.0],
      [-90.2, -84.0],
      [-74.2, -68.0]
    ];
    for (const [p0, p1] of tsFrontPortals) {
      this.addBox(0.24, 6.4, 0.62, this.mats.mahoganyDoor, p0 + 0.12, hallY + 3.2, 5.8, false, false, 2.0);
      this.addBox(0.24, 6.4, 0.62, this.mats.mahoganyDoor, p1 - 0.12, hallY + 3.2, 5.8, false, false, 2.0);
      this.addBox(p1 - p0, 0.26, 0.62, this.mats.mahoganyDoor, (p0 + p1) * 0.5, hallY + 6.38, 5.8, false, false, 2.0);
    }
    // Upper lintel + 2F slab strictly ABOVE `tienSanhCeiling` (`Y = 13.40 < 13.48` -> ZERO Z-fighting!)
    this.addBox(81.0, 2.8, 0.56, this.mats.goldWall, cx, hallY + 7.8, 5.8, false, false, 3.8);
    this.addBox(84.0, 0.32, 18.8, this.mats.goldWall, cx, 13.64, -1.25, false, true, 4.0);

    // --- 2F 15-BAY ARCHED MURAL COLONNADE (`Y = 13.8 → 17.55m`, `D01`, `D02`, `D09`!) ---
    // Recessed watertight 2F structural core (`Z = -8.2..+5.65`, strictly behind the 15 arched mural bays!)
    this.addBox(78.6, 3.9, 13.85, this.mats.goldWall, cx, 15.75, -1.28, false, true, 4.2);

    // 2F Balcony Turquoise Cloud Cornice (`mats.turquoiseCloudFriezeMat`) + Gilded Lotus-Relief Balustrade (`D09`)!
    const f2Turq = new THREE.Mesh(makeFriezeStripGeo(83.2, 0.36, 0.34, 20.0), this.mats.turquoiseCloudFriezeMat);
    f2Turq.position.set(cx, 13.68, 7.64);
    this.group.add(f2Turq);
    this.addBox(82.4, 0.86, 0.26, this.mats.marbleBalustrade, cx, 14.24, 7.55, false, false, 2.6);
    this.addBox(82.6, 0.14, 0.36, this.mats.goldRidge, cx, 14.72, 7.55, false, false, 2.2);
    for (let bx = -144.8; bx <= -64.2; bx += 2.6) {
      const bPost = new THREE.Mesh(balPostGeo, this.mats.goldRidge);
      bPost.scale.set(0.85, 0.9, 0.85);
      bPost.position.set(bx, 14.28, 7.55);
      this.group.add(bPost);
    }

    // 15 Rhythmic Front Bays (`4 + 7 + 4`, `5.2m` pitch across `X ∈ [-143.5, -65.5]`):
    // Semicircular Arched Dark-Rosewood `Chữ Vạn` Doors + Gold Columns + Dual-Stacked `colonnadePanel2FMat` Mural Panels!
    const bayCount2F = 15;
    const bayW2F = 5.2;
    const startX2F = cx - (bayCount2F * bayW2F) * 0.5; // -143.5
    const f2BaseY = 13.82;
    const archDoorGeo2F = createArchedDoorPanelGeo(2.42, 2.86, 0.2);
    const archTrimGeo2F = new THREE.TorusGeometry(1.24, 0.085, 6, 16, Math.PI);
    const col2FGeo = new THREE.CylinderGeometry(0.18, 0.2, 3.65, 10);
    const mural2FGeo = new THREE.PlaneGeometry(0.96, 2.48);

    for (let b = 0; b <= bayCount2F; b++) {
      const colX = startX2F + b * bayW2F;
      // Satin-gold 2F colonnade column separating each bay
      const col = new THREE.Mesh(col2FGeo, this.mats.goldColumn);
      col.position.set(colX, f2BaseY + 1.82, 6.08);
      this.group.add(col);
      if (b === bayCount2F) break;

      const midX = colX + bayW2F * 0.5;
      // Semicircular arched dark-rosewood `chữ Vạn` lattice door (`Z = +5.75`)
      const door = new THREE.Mesh(archDoorGeo2F, this.mats.mahoganyDoor);
      door.position.set(midX, f2BaseY + 0.04, 5.75);
      const archTrim = new THREE.Mesh(archTrimGeo2F, this.mats.goldRidge);
      archTrim.position.set(midX, f2BaseY + 1.68, 5.88);
      archTrim.userData.noGTAO = true;
      // Center vertical door mullion + horizontal transom bar inside arched doorway
      const mullV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.78, 0.1), this.mats.goldRidge);
      mullV.position.set(midX, f2BaseY + 1.44, 5.88);
      const mullH = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.08, 0.1), this.mats.goldRidge);
      mullH.position.set(midX, f2BaseY + 1.68, 5.88);
      this.group.add(door, archTrim, mullV, mullH);

      // Dual-stacked painted mural panels (`mats.colonnadePanel2FMat`: burnt-orange vase top / sky-blue `tranh tứ quý` bottom!)
      for (const s of [-1, 1]) {
        const px = midX + s * 1.84;
        const frame = new THREE.Mesh(new THREE.BoxGeometry(1.06, 2.58, 0.1), this.mats.goldRidge);
        frame.position.set(px, f2BaseY + 1.46, 5.74);
        const mural = new THREE.Mesh(mural2FGeo, this.mats.colonnadePanel2FMat);
        mural.position.set(px, f2BaseY + 1.46, 5.81);
        this.group.add(frame, mural);
      }
    }

    // Continuous Upper Dark Shadowed Transom Band (`Y = 16.92..17.52m`, `D01`!) above all 15 arches
    this.addBox(78.4, 0.62, 0.24, this.mats.statueWindowDark, cx, 17.22, 5.84, false, false, 0);
    for (let tx = startX2F + 1.3; tx <= -startX2F + 2 * cx - 1.0; tx += 2.6) {
      const tBar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.64, 0.28), this.mats.goldRidge);
      tBar.position.set(tx, 17.22, 5.88);
      this.group.add(tBar);
    }

    // Rear `Tiền Sảnh` Wall (`Z = -9.9`) SPLIT cleanly with wide 6.0m open portals on BOTH ends (`X = -139`, `-70`) & twin mid-arches (`X = -117`, `-92`) into `Sân Trong`!
    const tsRearSolidSegs: [number, number][] = [
      [-145.0, -142.0],
      [-136.0, -120.0],
      [-114.0, -95.0],
      [-89.0, -73.0],
      [-67.0, -64.0]
    ];
    for (const [x0, x1] of tsRearSolidSegs) {
      this.addBox(x1 - x0, 9.2, 0.52, this.mats.goldWall, (x0 + x1) * 0.5, hallY + 4.6, -9.9, true, false, 3.6);
    }
    this.addBox(81.0, 2.8, 0.56, this.mats.goldWall, cx, hallY + 7.8, -9.9, false, false, 3.8);

    // Exact Red-on-Gold `CHÙA MINH ĐỨC` Front Cornice Signboard mounted proudly at the 2F eave face (`Y = 16.65, Z = +7.38`, clear of Z = +7.00 eave!)
    this.addBox(13.4, 2.15, 0.26, this.mats.goldRidge, cx, 16.65, 7.22, false, false, 0);
    const frontSign = new THREE.Mesh(new THREE.PlaneGeometry(13.0, 1.92), this.mats.signChuaMinhDuc);
    frontSign.position.set(cx, 16.65, 7.38);
    this.group.add(frontSign);

    // 2 Sweeping Curved Golden Pagoda Roof Tiers atop `Tiền Sảnh` + `Ngói Câu Đầu` Eave Caps + Filigree Corner Dharma Wheels + 3 Ornate Ridge Wheels!
    // Tier 1 keeps `hollowInner` + `isSkirtOnly` so interior coffered dragon-lotus ceiling (`Y = 13.4m`) stays 100% unobstructed!
    this.addPagodaRoofTier(cx, 12.1, -1.25, 92.0, 21.8, 3.2, {
      flare: 1.25,
      castShadow: true,
      hollowInner: { w: 81.2, d: 17.6 },
      isSkirtOnly: true,
      eaveCaps: true,
      cornerWheels: true
    });
    this.addPagodaRoofTier(cx, 17.6, -1.25, 82.0, 16.5, 4.4, {
      flare: 1.45,
      castShadow: true,
      ridgeWheels: 3,
      eaveCaps: true,
      cornerWheels: true
    });

    // Furnish Walkable `Tiền Sảnh` Interior (7 Delegated Jewel Buddhas + Coffered Dragon-Lotus Ceiling + End-Wall Zen Poems!)
    buildTienSanhInterior(this.group, this.mats, this.colliders);

    // --- D. EAST (`Đông Điện`) & WEST (`Tây Điện`) 2-STORY CLOISTER WINGS + 4 CORNER PAVILION TOWERS (`Peak Y = +26.5m`) ---
    for (const [wx, inward] of [
      [-153.2, 1], // Tây Điện (West Wing)
      [-55.8, -1]  // Đông Điện (East Wing)
    ] as [number, number][]) {
      this.addBox(13.6, 12.2, 84.0, this.mats.goldWall, wx - inward * 1.1, hallY + 6.1, -48.5, true, true, 4.2);
      // Shaded inner veranda columns + turquoise eaves frieze facing `Sân Trong`
      for (let cz = -86.0; cz <= -12.0; cz += 7.4) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 7.6, 10), this.mats.goldColumn);
        col.position.set(wx + inward * 7.2, hallY + 3.8, cz);
        this.group.add(col);
      }
      const wingFrieze = new THREE.Mesh(makeFriezeStripGeo(0.28, 0.34, 82.0, 18.0), this.mats.turquoiseCloudFriezeMat);
      wingFrieze.position.set(wx + inward * 7.35, 13.65, -48.5);
      this.group.add(wingFrieze);
      this.addPagodaRoofTier(wx, 12.0, -48.5, 19.5, 88.0, 2.8, { flare: 1.0, castShadow: false });
      this.addPagodaRoofTier(wx, 16.4, -48.5, 16.2, 82.0, 3.6, { flare: 1.15, castShadow: true, cornerWheels: true });
    }

    // 4 Square 2-Tier Corner Pavilion Towers (`15×15m`, Peak `Y = +26.5m`, `D02`!)
    const towerSpecs: { x: number; z: number; kind: 'bell' | 'drum' | 'sutra' }[] = [
      { x: -154.0, z: -13.5, kind: 'bell' },  // SW Tháp Chuông
      { x: -62.5, z: -13.5, kind: 'drum' },   // SE Tháp Trống
      { x: -153.5, z: -89.5, kind: 'sutra' }, // NW Lầu Kinh Tây
      { x: -63.5, z: -89.5, kind: 'sutra' }   // NE Lầu Kinh Đông
    ];
    for (const t of towerSpecs) {
      const baseY = 16.2;
      this.addBox(14.2, 0.65, 14.2, this.mats.goldWall, t.x, baseY, t.z, false, false, 3.2);
      const tFrieze = new THREE.Mesh(makeFriezeStripGeo(14.5, 0.32, 14.5, 12.0), this.mats.turquoiseCloudFriezeMat);
      tFrieze.position.set(t.x, baseY + 0.36, t.z);
      this.group.add(tFrieze);
      // Gilded balustrade around belfry deck
      this.addBox(14.2, 0.78, 0.22, this.mats.marbleBalustrade, t.x, baseY + 0.9, t.z + 6.95, false, false, 2.6);
      this.addBox(14.2, 0.78, 0.22, this.mats.marbleBalustrade, t.x, baseY + 0.9, t.z - 6.95, false, false, 2.6);
      this.addBox(0.22, 0.78, 14.2, this.mats.marbleBalustrade, t.x - 6.95, baseY + 0.9, t.z, false, false, 2.6);
      this.addBox(0.22, 0.78, 14.2, this.mats.marbleBalustrade, t.x + 6.95, baseY + 0.9, t.z, false, false, 2.6);

      for (const sx of [-5.2, 5.2]) {
        for (const sz of [-5.2, 5.2]) {
          const tc = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 5.8, 10), this.mats.goldColumn);
          tc.position.set(t.x + sx, baseY + 3.2, t.z + sz);
          this.group.add(tc);
        }
      }
      // Semicircular golden belfry arch beams linking tower corner columns on all 4 sides (`D02`)
      for (const rotY of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
        const bArch = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.22, 6, 16, Math.PI), this.mats.goldRidge);
        bArch.rotation.y = rotY;
        bArch.position.set(t.x + Math.sin(rotY) * 5.2, baseY + 3.1, t.z + Math.cos(rotY) * 5.2);
        this.group.add(bArch);
      }

      if (t.kind === 'bell') {
        const bell = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.65, 2.8, 16), this.mats.bronzeIncense);
        bell.position.set(t.x, baseY + 3.0, t.z);
        this.group.add(bell);
        // Walkable ground-level ceremonial bronze bell (`Đại Hồng Chung`) beside SW corner (`(-143.2, 4.24, -14.5)`)!
        const beamTop = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.32, 0.36), this.mats.mahoganyDoor);
        beamTop.position.set(-143.2, hallY + 3.85, -14.5);
        for (const ox of [-1.5, 1.5]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.9, 0.28), this.mats.mahoganyDoor);
          post.position.set(-143.2 + ox, hallY + 1.95, -14.5);
          this.group.add(post);
        }
        const gBell = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 1.05, 1.95, 16), this.mats.bronzeIncense);
        gBell.position.set(-143.2, hallY + 2.35, -14.5);
        const striker = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.2, 8), this.mats.mahoganyDoor);
        striker.rotation.x = Math.PI / 2;
        striker.position.set(-143.2, hallY + 1.95, -12.6);
        this.group.add(beamTop, gBell, striker);
        this.colliders.push({ minX: -145.0, maxX: -141.4, minY: hallY, maxY: hallY + 4.0, minZ: -15.8, maxZ: -13.2 });
      } else if (t.kind === 'drum') {
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, 2.6, 16), this.mats.crimsonBracket);
        drum.rotation.z = Math.PI / 2;
        drum.position.set(t.x, baseY + 2.8, t.z);
        this.group.add(drum);
      }
      this.addPagodaRoofTier(t.x, baseY + 5.8, t.z, 16.4, 16.4, 4.5, {
        flare: 1.35,
        castShadow: true,
        ridgeWheels: 1,
        cornerWheels: true
      });
    }

    // --- E. HERO WALKABLE MAIN SANCTUARY — `ĐẠI HÙNG BẢO ĐIỆN` (`X ∈ [-129.0, -80.0], Z ∈ [-92.0, -52.0], Peak Y = +51.0m`) ---
    const dhW = 49.0;
    const dhD = 40.0;
    const dhH = 26.0; // Interior ceiling at Y = 30.2m!
    const dhMidY = hallY + dhH * 0.5;
    const dhZC = -72.0;

    // Hollow 4 Perimeter Walls (`0.65m` thick: Back `-92.0`, West `-129.0`, East `-80.0`, Front `-52.0` split around 9.0m × 6.5m open portal!)
    this.addBox(dhW, dhH, 0.65, this.mats.goldWall, cx, dhMidY, -92.0, true, true, 4.5);
    this.addBox(0.65, dhH, dhD, this.mats.goldWall, -129.0, dhMidY, dhZC, true, true, 4.5);
    this.addBox(0.65, dhH, dhD, this.mats.goldWall, -80.0, dhMidY, dhZC, true, true, 4.5);
    this.addBox(20.0, dhH, 0.65, this.mats.goldWall, -119.0, dhMidY, -52.0, true, true, 4.5);
    this.addBox(20.0, dhH, 0.65, this.mats.goldWall, -90.0, dhMidY, -52.0, true, true, 4.5);
    this.addBox(9.0, dhH - 6.6, 0.65, this.mats.goldWall, cx, hallY + 6.6 + (dhH - 6.6) * 0.5, -52.0, false, true, 4.2);

    // Wide-Open 6.5m Dark Mahogany Carved Swastika Entrance Doors swung cleanly flat inside (`100%` clear of 9.0m portal!)
    this.addBox(0.24, 6.55, 0.72, this.mats.mahoganyDoor, -108.9, hallY + 3.28, -52.0, false, false, 2.2);
    this.addBox(0.24, 6.55, 0.72, this.mats.mahoganyDoor, -100.1, hallY + 3.28, -52.0, false, false, 2.2);
    this.addBox(9.0, 0.24, 0.72, this.mats.mahoganyDoor, cx, hallY + 6.5, -52.0, false, false, 2.2);
    this.addBox(3.4, 6.4, 0.16, this.mats.mahoganyDoor, -111.0, hallY + 3.2, -52.6, false, false, 2.0);
    this.addBox(3.4, 6.4, 0.16, this.mats.mahoganyDoor, -98.0, hallY + 3.2, -52.6, false, false, 2.0);

    // Upper 3-Tier White-and-Gold Lotus Relief Frieze Bands on Front Wall of `Đại Hùng Bảo Điện` (`D02`!)
    for (const bandY of [19.4, 25.6, 31.6]) {
      const fz = -51.62;
      this.addBox(47.2, 1.55, 0.14, this.mats.marbleBalustrade, cx, bandY, fz, false, false, 3.2);
      this.addBox(47.6, 0.16, 0.2, this.mats.goldRidge, cx, bandY + 0.8, fz, false, false, 2.4);
      this.addBox(47.6, 0.16, 0.2, this.mats.goldRidge, cx, bandY - 0.8, fz, false, false, 2.4);
      for (let lx = -126.5; lx <= -82.5; lx += 3.15) {
        const div = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.62, 0.22), this.mats.goldRidge);
        div.position.set(lx, bandY, fz + 0.02);
        this.group.add(div);
      }
    }

    // Front Porch Colonnade (`Z = -48.6`, satin-gold columns + crimson `chữ Triện` brackets + turquoise frieze!)
    for (let i = 0; i <= 8; i++) {
      const px = -126.5 + i * (44.0 / 8);
      if (Math.abs(px - cx) < 2.0) continue; // Keep center axial sightline wide open!
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 9.2, 12), this.mats.goldColumn);
      col.position.set(px, hallY + 4.6, -48.6);
      col.castShadow = true;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, 0.48, 10), this.mats.marbleBalustrade);
      base.position.set(px, hallY + 0.24, -48.6);
      this.group.add(col, base);
      this.colliders.push({ minX: px - 0.62, maxX: px + 0.62, minY: hallY, maxY: hallY + 4.0, minZ: -49.22, maxZ: -47.98 });
    }
    const dhPorchApron = new THREE.Mesh(makeFriezeStripGeo(46.0, 1.15, 0.28, 7.6), this.mats.crimsonBracket);
    dhPorchApron.position.set(cx, hallY + 8.6, -48.6);
    const dhPorchTurq = new THREE.Mesh(makeFriezeStripGeo(46.8, 0.44, 0.3, 16.0), this.mats.turquoiseCloudFriezeMat);
    dhPorchTurq.position.set(cx, hallY + 9.4, -48.56);
    this.group.add(dhPorchApron, dhPorchTurq);

    // 4 STACKED SWEEPING CURVED GOLDEN ROOF TIERS RISING TO `Y = +51.0m` PEAK WITH `明德禪寺` SCROLL + `Lưỡng Long Chầu Pháp Luân`!
    // ALL 4 tiers pass `hollowInner: { w: 49.4, d: 40.4 }` and Tiers 1–3 use `isSkirtOnly: true` -> ZERO interior ceiling/wall clipping!
    const dhHollow = { w: 49.4, d: 40.4 };
    this.addPagodaRoofTier(cx, 14.5, dhZC, 61.5, 53.5, 4.2, {
      flare: 1.55,
      castShadow: true,
      hollowInner: dhHollow,
      isSkirtOnly: true,
      eaveCaps: true,
      cornerWheels: true
    });
    this.addPagodaRoofTier(cx, 20.8, dhZC, 57.5, 48.0, 4.2, {
      flare: 1.55,
      castShadow: false,
      hollowInner: dhHollow,
      isSkirtOnly: true,
      cornerWheels: true
    });
    this.addPagodaRoofTier(cx, 27.0, dhZC, 53.5, 43.0, 4.2, {
      flare: 1.55,
      castShadow: false,
      hollowInner: dhHollow,
      isSkirtOnly: true,
      cornerWheels: true
    });
    // Upper attic collar sits strictly ABOVE `skyCeiling` (`Y = 30.15..33.65m` -> ZERO clipping into 26m hall!)
    this.addBox(47.0, 3.4, 36.0, this.mats.goldWall, cx, 31.9, dhZC, false, false, 4.2);
    this.addPagodaRoofTier(cx, 33.2, dhZC, 58.0, 45.5, 13.8, {
      flare: 2.35,
      castShadow: true,
      hasMainCrest: true,
      hollowInner: dhHollow,
      eaveCaps: true,
      cornerWheels: true
    });

    // Furnish Walkable `Đại Hùng Bảo Điện` Interior (3 Delegated 21m Buddhas, Pierced Swastika Beams, 64 Reliefs, 24 Standing Quan Âm, Altar!)
    buildDaiHungBaoDienInterior(this.group, this.mats, this.colliders);
  }

  // =========================================================================
  // 3. `LONG HOA VIÊN` (`(-230, -14.0, +48.0)`) + WALKABLE SCENIC MOUNTAIN ROAD
  // =========================================================================
  private buildLongHoaVienAndScenicRoad(): void {
    // Walkable concrete-slab mountain footpath sloping gently from Chính Điện West terrace edge `(-165, 0, +25)` down to `Long Hoa Viên (-208, -14, +44)`!
    const roadSegs = 12;
    const x0 = -165.0;
    const z0 = 25.0;
    const x1 = -208.0;
    const z1 = 44.0;
    for (let i = 0; i < roadSegs; i++) {
      const t = (i + 0.5) / roadSegs;
      const rx = x0 + (x1 - x0) * t;
      const rz = z0 + (z1 - z0) * t;
      const ry = 0.04 + (-14.0 - 0.04) * t;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.35, 8.2), this.mats.asphaltRoadMat);
      slab.position.set(rx, ry - 0.16, rz);
      slab.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
      slab.rotation.z = 0.29;
      slab.receiveShadow = true;
      this.group.add(slab);
    }

    // Register smooth walkable sloped ramp + flat `Long Hoa Viên` apron in `this.floors`!
    this.floors.push(
      {
        minX: -209,
        maxX: -164,
        minZ: 18,
        maxZ: 54,
        baseY: -14.0,
        endY: 0.04,
        slopeAxis: 'x',
        minPlayerY: -18,
        maxPlayerY: 3.5
      },
      {
        minX: -265,
        maxX: -195,
        minZ: 14,
        maxZ: 82,
        baseY: -14.0,
        minPlayerY: -18,
        maxPlayerY: -9.5
      }
    );

    // Delegated `THIÊN MÃ SƠN` Frustum Pedestal, Mirror-Gold Laughing `Phật Di Lặc` & Twin Winged `Thiên Mã` (`F01`–`F04`)!
    buildLongHoaVienDiLac(this.group, this.mats, this.colliders, -230.0, -14.0, 48.0);
  }

  private buildNightPlazaLights(): void {
    // 4 Warm Architectural Night Floodlights (0 intensity in daytime, glowing warm golden in Sunset & Night!)
    const positions: [number, number, number][] = [
      [-104.5, 18.0, 18.0],  // Chính Điện Front Facade
      [-104.5, 16.0, -34.0], // Inner Courtyard `Sân Trong`
      [71.6, 28.0, -10.0],   // 125m Quan Âm Pedestal Uplight
      [-225.0, 2.0, 62.0]    // Long Hoa Viên Phật Di Lặc Uplight
    ];
    for (const [lx, ly, lz] of positions) {
      const pt = new THREE.PointLight(0xffcb74, 0, 125, 1.35);
      pt.position.set(lx, ly, lz);
      this.group.add(pt);
      this.nightLights.push(pt);
    }
  }

  // =========================================================================
  // 4. AUTO-BATCHER (`mergeGeometries`) FOR LOCKED 60 FPS PERFORMANCE!
  // =========================================================================
  private batchStaticGroup(): void {
    interface Bucket {
      material: THREE.Material;
      castShadow: boolean;
      receiveShadow: boolean;
      noGTAO: boolean;
      hasColor: boolean;
      renderOrder: number;
      meshes: THREE.Mesh[];
    }
    const buckets = new Map<string, Bucket>();
    let beforeStaticMeshes = 0;

    const collect = (obj: THREE.Object3D) => {
      const m = obj as THREE.Mesh;
      if (m.isMesh && m.geometry && m.material && !Array.isArray(m.material)) {
        beforeStaticMeshes++;
        const mat = m.material;
        const noGTAO = m.userData.noGTAO === true;
        const hasColor = Boolean(m.geometry.attributes.color);
        const receiveShadow = mat instanceof THREE.MeshBasicMaterial || noGTAO ? m.receiveShadow : true;
        const key = `${mat.uuid}|${m.castShadow ? 1 : 0}|${receiveShadow ? 1 : 0}|${noGTAO ? 1 : 0}|${hasColor ? 1 : 0}|${m.renderOrder}`;
        let b = buckets.get(key);
        if (!b) {
          b = { material: mat, castShadow: m.castShadow, receiveShadow, noGTAO, hasColor, renderOrder: m.renderOrder, meshes: [] };
          buckets.set(key, b);
        }
        b.meshes.push(m);
      }
      for (const ch of obj.children) collect(ch);
    };
    collect(this.group);

    const oldGeos = new Set<THREE.BufferGeometry>();
    const keptGeos = new Set<THREE.BufferGeometry>();
    let afterBatchedMeshes = 0;
    let shadowCasters = 0;

    buckets.forEach((b) => {
      if (b.meshes.length === 1) {
        afterBatchedMeshes++;
        if (b.castShadow) shadowCasters++;
        keptGeos.add(b.meshes[0].geometry);
        this.ownedGeos.push(b.meshes[0].geometry);
        return;
      }

      const normGeos: THREE.BufferGeometry[] = [];
      for (const m of b.meshes) {
        m.updateWorldMatrix(true, false);
        normGeos.push(normalizeGeoForMerge(m.geometry, m.matrixWorld, b.hasColor));
      }
      const merged = mergeGeometries(normGeos, false);
      for (const g of normGeos) g.dispose();

      if (!merged) {
        afterBatchedMeshes += b.meshes.length;
        if (b.castShadow) shadowCasters += b.meshes.length;
        for (const m of b.meshes) {
          keptGeos.add(m.geometry);
          this.ownedGeos.push(m.geometry);
        }
        return;
      }

      merged.computeBoundingBox();
      merged.computeBoundingSphere();
      const batched = new THREE.Mesh(merged, b.material);
      batched.castShadow = b.castShadow;
      batched.receiveShadow = b.receiveShadow;
      batched.renderOrder = b.renderOrder;
      if (b.noGTAO) batched.userData.noGTAO = true;
      this.group.add(batched);
      this.ownedGeos.push(merged);

      afterBatchedMeshes++;
      if (b.castShadow) shadowCasters++;

      for (const m of b.meshes) {
        oldGeos.add(m.geometry);
        if (m.parent) m.parent.remove(m);
      }
    });

    // Prune now-empty static wrapper groups
    const prune = (obj: THREE.Object3D): boolean => {
      for (let i = obj.children.length - 1; i >= 0; i--) {
        if (prune(obj.children[i])) obj.remove(obj.children[i]);
      }
      return obj !== this.group && obj.type === 'Group' && obj.children.length === 0;
    };
    prune(this.group);

    oldGeos.forEach((g) => {
      if (!keptGeos.has(g)) g.dispose();
    });

    this.batchStats = {
      beforeStaticMeshes,
      afterBatchedMeshes,
      dynamicMeshes: 0,
      shadowCasters
    };
  }

  private buildSubtleSpotMarkers(spots: CampusSpot[], discovered: Set<string>): void {
    for (const sp of spots) {
      const done = discovered.has(sp.id);
      const geo = new THREE.RingGeometry(0.52, 0.74, 32);
      const mat = new THREE.MeshBasicMaterial({
        color: done ? 0x22c55e : 0xf59e0b,
        transparent: true,
        opacity: 0.62,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      this.ownedGeos.push(geo);
      this.localMats.push(mat);
      const ring = new THREE.Mesh(geo, mat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(sp.x, sp.y + 0.06, sp.z);
      ring.userData.noGTAO = true;
      this.group.add(ring);
      this.spotRings.set(sp.id, ring);
    }
    this.batchStats.dynamicMeshes = spots.length;
  }

  public markSpotDone(id: string): void {
    const r = this.spotRings.get(id);
    if (r) {
      (r.material as THREE.MeshBasicMaterial).color.setHex(0x22c55e);
    }
  }

  // =========================================================================
  // 5. MULTI-LEVEL COLLISION RESOLUTION & ELEVATION QUERY (INCL. SPIRAL DECK!)
  // =========================================================================
  public resolveCollisions(x: number, y: number, z: number, radius: number): [number, number] {
    let rx = x;
    let rz = z;
    for (let pass = 0; pass < 2; pass++) {
      for (const b of this.colliders) {
        if (y + 1.65 < b.minY || y + 0.25 > b.maxY) continue;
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
      // Circular railing guard on 125m Viewing Deck (`Y >= 16.0`) so visitors cannot accidentally fall off!
      if (y >= 16.0) {
        const dx = rx - 71.6;
        const dz = rz + 36.3;
        const r = Math.hypot(dx, dz);
        const ang = Math.atan2(dx, dz);
        const atRampExit = Math.abs(ang - -2.62) < 0.22;
        if (!atRampExit && r > 17.5 && r < 22.0) {
          rx = 71.6 + (dx / r) * 17.5;
          rz = -36.3 + (dz / r) * 17.5;
        }
      }
    }
    return [rx, rz];
  }

  public queryGroundY(x: number, z: number, currentY: number): number {
    let bestY = 0.04;
    let bestDist = Infinity;

    const consider = (fy: number) => {
      const d = Math.abs(fy - currentY);
      if (d < bestDist) {
        bestDist = d;
        bestY = fy;
      }
    };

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
      consider(fy);
    }

    for (const cf of this.circFloors) {
      if (currentY < cf.minPlayerY || currentY > cf.maxPlayerY) continue;
      const r = Math.hypot(x - cf.cx, z - cf.cz);
      if (r >= cf.minR && r <= cf.maxR) {
        consider(cf.baseY);
      }
    }

    for (const sr of this.spiralRamps) {
      const r = Math.hypot(x - sr.cx, z - sr.cz);
      if (r < sr.minR || r > sr.maxR) continue;
      const ang = Math.atan2(x - sr.cx, z - sr.cz);
      const lo = Math.min(sr.startAngle, sr.endAngle) - 0.12;
      const hi = Math.max(sr.startAngle, sr.endAngle) + 0.12;
      if (ang < lo || ang > hi) continue;
      const t = Math.max(0, Math.min(1, (ang - sr.startAngle) / (sr.endAngle - sr.startAngle)));
      const fy = sr.startY + (sr.endY - sr.startY) * t;
      if (Math.abs(fy - currentY) < 3.2) {
        consider(fy);
      }
    }

    return bestY;
  }

  public update(_dt: number, elapsed: number, nightFactor: number, _playerPos?: THREE.Vector3): void {
    this.mats.update?.(elapsed);
    this.mats.setNightGlow(nightFactor);
    const floodIntensity = nightFactor > 0.05 ? nightFactor * 260 : 0;
    for (const light of this.nightLights) {
      light.intensity = floodIntensity;
    }

    this.landscape?.update(elapsed, nightFactor);

    let idx = 0;
    this.spotRings.forEach((r) => {
      const s = 1 + Math.sin(elapsed * 2.2 + idx++) * 0.06;
      r.scale.set(s, s, 1);
    });
  }

  public dispose(): void {
    this.landscape?.dispose();
    this.landscape = null;
    for (const g of this.ownedGeos) g.dispose();
    this.ownedGeos = [];
    for (const m of this.localMats) m.dispose();
    this.localMats = [];
    this.spotRings.clear();
    this.nightLights = [];
    if (this.group.parent) {
      this.group.parent.remove(this.group);
    }
  }
}
