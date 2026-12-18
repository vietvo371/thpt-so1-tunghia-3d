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
// PROCEDURAL VIETNAMESE PAGODA GEOMETRY HELPERS (WORLD UVs & CURVED ROOFS!)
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
      // Subtle outward corner sweep at eave tips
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

/** Normalizes any BufferGeometry to non-indexed {position, normal, uv} for lossless mergeGeometries batching */
function normalizeGeoForMerge(src: THREE.BufferGeometry, worldMatrix: THREE.Matrix4): THREE.BufferGeometry {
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

  /** Sweeping Curved Golden Pagoda Roof + Gilded Ridge Beam + Upturned Corner Dragon Finials + Night Amber LED Eaves! */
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

    // 4 Sweeping Upturned Golden Corner Dragon Tips (`Đầu Đao`)!
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.26, 1.35, 6), this.mats.goldRidge);
        tip.position.set(cx + sx * (hw + flare * 0.28), eaveY + flare + 0.35, cz + sz * (hd + flare * 0.28));
        tip.rotation.z = sx * -0.58;
        tip.rotation.x = sz * 0.58;
        tip.userData.noGTAO = true;
        this.group.add(tip);
      }
    }

    // Optional Golden 8-Spoked Ridge Dharma Wheels (`Bánh Xe Pháp`)
    const wheels = opts?.ridgeWheels ?? 0;
    if (wheels > 0) {
      const positions = wheels === 1 ? [0] : [-ridgeHalf * 0.62, 0, ridgeHalf * 0.62];
      for (const off of positions) {
        const wx = alongX ? cx + off : cx;
        const wz = alongX ? cz : cz + off;
        const r = off === 0 ? 1.45 : 0.95;
        const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.14, 8, 16), this.mats.goldRidge);
        rim.position.set(wx, eaveY + height + r + 0.45, wz);
        if (!alongX) rim.rotation.y = Math.PI / 2;
        rim.userData.noGTAO = true;
        this.group.add(rim);
        for (let sp = 0; sp < 4; sp++) {
          const spoke = new THREE.Mesh(new THREE.BoxGeometry(r * 1.9, 0.11, 0.11), this.mats.goldRidge);
          spoke.position.set(wx, eaveY + height + r + 0.45, wz);
          if (!alongX) spoke.rotation.y = Math.PI / 2;
          spoke.rotation.z = (sp * Math.PI) / 4;
          spoke.userData.noGTAO = true;
          this.group.add(spoke);
        }
      }
    }

    // Optional Peak `明德禪寺` (Minh Đức Thiền Tự) Dragon-Crest Plaque at `Y = +51m`!
    if (opts?.hasMainCrest) {
      const crestH = 3.8;
      const crestW = 10.5;
      const cy = eaveY + height + crestH * 0.5 + 0.35;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(crestW + 0.4, crestH + 0.4, 0.48), this.mats.goldRidge);
      frame.position.set(cx, cy, cz);
      const front = new THREE.Mesh(new THREE.PlaneGeometry(crestW, crestH), this.mats.signRidgeCrest);
      front.position.set(cx, cy, cz + 0.26);
      const back = new THREE.Mesh(new THREE.PlaneGeometry(crestW, crestH), this.mats.signRidgeCrest);
      back.rotation.y = Math.PI;
      back.position.set(cx, cy, cz - 0.26);
      this.group.add(frame, front, back);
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

    // 2. Monumental `Tượng Phật Bà Quan Thế Âm 125m` (`(+71.6, 0.0, -36.3)`)
    this.buildQuanAm125m();

    // 3. Monumental `Chính Điện` (`114×106.5m` quadrangle + walkable `Tiền Sảnh` + walkable `Đại Hùng Bảo Điện` + 4 Corner Towers!)
    this.buildChinhDienQuadrangle();

    // 4. `Long Hoa Viên` (`(-230, -14.0, +48.0)`): Golden `Phật Di Lặc` + Twin Winged `Thiên Mã` + Scenic Path!
    this.buildLongHoaVienAndScenicRoad();

    // 5. Night Courtyard Warm Glow Lights
    this.buildNightPlazaLights();

    // 6. Auto-Batch ALL Architectural Static Meshes via `mergeGeometries` BEFORE attaching Landscape & Dynamic Rings!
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
  //    100% Finished Pure Snow-White 2026 Silhouette — Official CAD Ratios!
  // =========================================================================
  private buildQuanAm125m(): void {
    const qx = 71.6;
    const qz = -36.3;
    const g = new THREE.Group();
    g.position.set(qx, 0, qz);

    // --- A. OUTER APRON (`R = 34m`), BLUE FRONT WORSHIP PAD & 3 TURQUOISE INCENSE PLANTERS ---
    const apron = new THREE.Mesh(new THREE.CylinderGeometry(34.0, 34.5, 0.14, 48), this.mats.terracePaver);
    apron.position.y = 0.07;
    apron.receiveShadow = true;
    g.add(apron);

    // Front blue concrete worship pad (`#3B5886`) + 3 round turquoise ceramic incense planters at foot of stairs!
    const worshipPadMat = new THREE.MeshStandardMaterial({ color: 0x3b5886, roughness: 0.85 });
    this.localMats.push(worshipPadMat);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.08, 7.6), worshipPadMat);
    pad.position.set(0, 0.14, 30.2);
    pad.receiveShadow = true;
    g.add(pad);
    for (const px of [-3.4, 0, 3.4]) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.62, 0.92, 16), this.mats.turquoiseTrim);
      pot.position.set(px, 0.58, 28.4);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.06, 6, 16), this.mats.goldRidge);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(px, 1.04, 28.4);
      g.add(pot, rim);
    }

    // --- B. 3 CASCADING CONCENTRIC RINGS OF SCULPTED UPRIGHT LOTUS PETALS (`Y = 0 → 10.2m`) ---
    // Ring 1 terrace (`Y = 4.5m`, `R = 25.0m`), Ring 2 terrace (`Y = 7.4m`, `R = 21.8m`), Ring 3 crown (`Y = 10.2m`, `R = 19.2m`)
    const drumBase1 = new THREE.Mesh(new THREE.CylinderGeometry(25.0, 26.8, 4.5, 44), this.mats.statueLotusGrey);
    drumBase1.position.y = 2.25;
    drumBase1.castShadow = true;
    drumBase1.receiveShadow = true;
    g.add(drumBase1);

    const drumBase2 = new THREE.Mesh(new THREE.CylinderGeometry(21.4, 23.0, 3.2, 40), this.mats.statueLotusGrey);
    drumBase2.position.y = 5.9;
    drumBase2.castShadow = true;
    drumBase2.receiveShadow = true;
    g.add(drumBase2);

    const drumBase3 = new THREE.Mesh(new THREE.CylinderGeometry(18.6, 20.0, 2.8, 36), this.mats.statueLotusGrey);
    drumBase3.position.y = 8.6;
    drumBase3.receiveShadow = true;
    g.add(drumBase3);

    // Sculpted upturned pointed lotus petals around all 3 cascading rings (`36 + 32 + 28 = 96` petals!)
    const petalRingSpecs = [
      { count: 36, r: 26.4, y: 2.35, sx: 1.55, sy: 2.45, sz: 0.72, skipFrontGap: true },
      { count: 32, r: 22.8, y: 5.9, sx: 1.42, sy: 2.05, sz: 0.65, skipFrontGap: true },
      { count: 28, r: 19.6, y: 8.65, sx: 1.32, sy: 1.8, sz: 0.6, skipFrontGap: false }
    ];
    const lotusPetalGeo = new THREE.SphereGeometry(1.0, 10, 8);
    for (const ring of petalRingSpecs) {
      for (let i = 0; i < ring.count; i++) {
        const ang = (i / ring.count) * Math.PI * 2;
        // Leave clean front grand staircase gap around +Z (ang ≈ 0) on rings 1 & 2!
        const normA = ((ang + Math.PI) % (Math.PI * 2)) - Math.PI;
        if (ring.skipFrontGap && Math.abs(normA) < 0.16) continue;
        const p = new THREE.Mesh(lotusPetalGeo, this.mats.statueLotusGrey);
        p.position.set(Math.sin(ang) * ring.r, ring.y, Math.cos(ang) * ring.r);
        p.rotation.y = ang;
        p.rotation.x = 0.24;
        p.scale.set(ring.sx, ring.sy, ring.sz);
        g.add(p);
      }
    }

    // Standing Stone Guardian Ring on `Y = +4.5m` terrace (`12` sculpted perimeter guardians)
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + 0.26;
      const rx = Math.sin(ang) * 23.6;
      const rz = Math.cos(ang) * 23.6;
      const gBody = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 1.95, 8), this.mats.marbleBalustrade);
      gBody.position.set(rx, 5.48, rz);
      const gHead = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), this.mats.marbleBalustrade);
      gHead.position.set(rx, 6.65, rz);
      g.add(gBody, gHead);
    }

    // Front Grand Stone Staircase slicing cleanly through outer lotus petals (`Y = 0 → +4.5m` at `+Z`!)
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
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.0, 8.2), this.mats.marbleBalustrade);
      rail.position.set(sx, 2.75, 24.4);
      rail.rotation.x = 0.5;
      g.add(rail);
    }
    // Walkable Front Stair Ramp (`Y = 0.04 → 4.52m`) + Lower Lotus Terrace (`Y = 4.52m`)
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

    // --- C. ARCHED SWASTIKA-LATTICE CIRCULAR ROTUNDA DRUM (`Y = 9.5 → 17.6m`, `R = 17.4m`) ---
    const rotunda = new THREE.Mesh(new THREE.CylinderGeometry(17.4, 17.6, 8.2, 36), this.mats.statueWhite);
    rotunda.position.y = 13.7;
    rotunda.castShadow = true;
    rotunda.receiveShadow = true;
    g.add(rotunda);

    // 16 Dark Recessed Arched Gallery Bays around rotunda + carved lotus portal facing +Z
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      const isFront = i === 0;
      const winW = isFront ? 4.4 : 2.8;
      const winH = isFront ? 5.2 : 4.2;
      const recess = new THREE.Mesh(new THREE.BoxGeometry(winW, winH, 0.35), this.mats.statueWindowDark);
      recess.position.set(Math.sin(ang) * 17.38, 12.6, Math.cos(ang) * 17.38);
      recess.rotation.y = ang;
      g.add(recess);
    }

    // Flared Upper Lotus Cornice + Glowing White Night Halo LED Ring (`mats.nightLedWhite`!)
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

    // --- D. WALKABLE HELICAL ACCESS RAMP (`Y = 4.52 → 18.02m`) & CIRCULAR VIEWING DECK (`R = 18.0m`, `Y = 18.02m`) ---
    // Smooth architectural white spiral ramp hugging the West/Rear side of the rotunda (`ang: -0.35 → -2.65` rad)
    const rampSegs = 28;
    const rampR = 19.6;
    const startAng = -0.38;
    const endAng = -2.62;
    for (let i = 0; i < rampSegs; i++) {
      const t = (i + 0.5) / rampSegs;
      const ang = startAng + (endAng - startAng) * t;
      const ry = 4.5 + (18.0 - 4.5) * t;
      const seg = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.45, 2.2), this.mats.terracePaver);
      seg.position.set(Math.sin(ang) * rampR, ry - 0.22, Math.cos(ang) * rampR);
      seg.rotation.y = ang + Math.PI / 2;
      seg.receiveShadow = true;
      g.add(seg);
      // Outer safety post
      const rPost = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.05, 0.14), this.mats.statueWhite);
      rPost.position.set(Math.sin(ang) * (rampR + 1.15), ry + 0.52, Math.cos(ang) * (rampR + 1.15));
      g.add(rPost);
    }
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

    // Walkable Circular White Viewing Deck (`R = 18.2m`, `Y = 18.0m`) + White Ball-Post Vertical Picket Railing (`vnn2026_03.jpg`!)
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(18.3, 18.4, 0.24, 48), this.mats.statueWhite);
    deck.position.y = 17.92;
    deck.receiveShadow = true;
    g.add(deck);

    const railRingTop = new THREE.Mesh(new THREE.TorusGeometry(18.05, 0.08, 8, 52), this.mats.statueWhite);
    railRingTop.rotation.x = Math.PI / 2;
    railRingTop.position.y = 19.12;
    g.add(railRingTop);
    const railRingBot = new THREE.Mesh(new THREE.TorusGeometry(18.05, 0.06, 6, 52), this.mats.statueWhite);
    railRingBot.rotation.x = Math.PI / 2;
    railRingBot.position.y = 18.22;
    g.add(railRingBot);
    for (let i = 0; i < 48; i++) {
      const ang = (i / 48) * Math.PI * 2;
      const normA = ((ang + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (Math.abs(normA - endAng) < 0.14) continue; // Clean entry opening from spiral ramp!
      const px = Math.sin(ang) * 18.05;
      const pz = Math.cos(ang) * 18.05;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 1.12, 6), this.mats.statueWhite);
      post.position.set(px, 18.58, pz);
      g.add(post);
      if (i % 3 === 0) {
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), this.mats.statueWhite);
        ball.position.set(px, 19.22, pz);
        g.add(ball);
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
    // Central statue footprint collider on viewing deck (keeps visitor cleanly around her bare toes!)
    this.colliders.push({
      minX: qx - 11.8,
      maxX: qx + 11.8,
      minY: 17.5,
      maxY: 26.0,
      minZ: qz - 9.2,
      maxZ: qz + 9.8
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

    // --- E. PURE SNOW-WHITE 125m `TƯỢNG PHẬT BÀ QUAN THẾ ÂM` BODY (`Y = +18.0 → +125.0m`, ZERO SCAFFOLDING!) ---
    // 1. Main Columnar Draped Skirt & Torso (`LatheGeometry` matching exact `vne2023_all_07.jpg` CAD profile!)
    const bodyProfile = [
      new THREE.Vector2(13.0, 18.0), // Exact 26.0m CAD ankle base width!
      new THREE.Vector2(11.6, 23.0),
      new THREE.Vector2(10.8, 34.0),
      new THREE.Vector2(10.0, 48.0),
      new THREE.Vector2(9.2, 62.0),  // Graceful tapered waist
      new THREE.Vector2(9.4, 72.0),
      new THREE.Vector2(10.4, 80.0), // Ribcage & draped upper robe
      new THREE.Vector2(12.2, 88.0), // Broad serene shoulders
      new THREE.Vector2(11.0, 94.5),
      new THREE.Vector2(6.5, 97.6),
      new THREE.Vector2(3.6, 98.8)   // Neck collar base
    ];
    const bodyLathe = new THREE.Mesh(new THREE.LatheGeometry(bodyProfile, 30), this.mats.statueWhite);
    bodyLathe.scale.set(1.0, 1.0, 0.72);
    bodyLathe.castShadow = true;
    bodyLathe.receiveShadow = true;
    g.add(bodyLathe);

    // 5 Deep Sculpted Vertical Front Skirt Pleats (`Y = 18.2 → 66.0m`, cleanly anchored down to deck!)
    for (let p = -2; p <= 2; p++) {
      const pleat = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.15, 50.0, 8), this.mats.statueWhite);
      pleat.position.set(p * 2.25, 43.2, 7.65 - Math.abs(p) * 0.45);
      pleat.scale.set(1.0, 1.0, 0.55);
      g.add(pleat);
    }

    // 2 Giant Sculpted Bare Feet + 10 Rounded Toes protruding cleanly at center-front of `Y = 18.0m` deck! (`vnn2026_03.jpg`)
    for (const s of [-1, 1]) {
      const foot = new THREE.Mesh(new THREE.CapsuleGeometry(1.45, 3.6, 8, 12), this.mats.statueWhite);
      foot.rotation.x = Math.PI / 2;
      foot.scale.set(1.18, 1.0, 0.56);
      foot.position.set(s * 3.85, 18.85, 9.6);
      g.add(foot);
      for (let t = 0; t < 5; t++) {
        const toe = new THREE.Mesh(new THREE.SphereGeometry(0.42 - t * 0.04, 8, 6), this.mats.statueWhite);
        toe.position.set(s * (2.6 + t * 0.68), 18.52, 12.15 - t * 0.16);
        g.add(toe);
      }
    }

    // 2. Knotted Waist Sash Bow + Twin Hanging Central Sash Ribbons + 3 Concentric U-Shaped Draped Cloth Swags (`Y = 54..76m`)
    const bow = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.55, 8, 16), this.mats.statueWhite);
    bow.scale.set(1.45, 0.65, 0.55);
    bow.position.set(0, 72.5, 7.35);
    g.add(bow);
    for (const s of [-1, 1]) {
      const sash = new THREE.Mesh(new THREE.BoxGeometry(0.95, 54.0, 0.55), this.mats.statueWhite);
      sash.position.set(s * 1.1, 45.3, 8.2);
      sash.rotation.z = s * 0.015;
      g.add(sash);
    }
    for (let u = 0; u < 3; u++) {
      const swag = new THREE.Mesh(new THREE.TorusGeometry(5.6 + u * 0.6, 0.52, 8, 18, Math.PI), this.mats.statueWhite);
      swag.rotation.z = Math.PI;
      swag.scale.set(1.18, 1.35, 0.55);
      swag.position.set(0, 71.0 - u * 4.5, 7.2 + u * 0.25);
      g.add(swag);
    }

    // 3. 3-Tier Overlapping Flared Shoulder Capes (`Áo Choàng Vai 3 Tầng`, `Y = 82..97m`) + Double Pearl Necklace!
    for (let t = 0; t < 3; t++) {
      const cape = new THREE.Mesh(
        new THREE.CylinderGeometry(8.2 + t * 1.5, 11.4 + t * 1.7, 5.2, 24),
        this.mats.statueWhite
      );
      cape.scale.set(1.18, 1.0, 0.72);
      cape.position.set(0, 94.5 - t * 4.6, 0);
      cape.castShadow = true;
      g.add(cape);
    }
    // Double-row sculpted white pearl necklace (`Chuỗi Anh Lạc`) + lotus chest collar
    for (const ny of [97.4, 95.8]) {
      const neckBead = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.36, 8, 22, Math.PI), this.mats.statueWhite);
      neckBead.rotation.z = Math.PI;
      neckBead.position.set(0, ny, 6.2);
      g.add(neckBead);
    }
    // Discreet tiny dark square interior viewing windows along outer flank robe (`vnn2026_02.jpg`)
    for (const side of [-1, 1]) {
      for (const wy of [34, 48, 62, 76]) {
        const wDark = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.4, 1.4), this.mats.statueWindowDark);
        wDark.position.set(side * 10.6, wy, 1.2);
        g.add(wDark);
      }
    }

    // 4. TWIN DRAMATIC DETACHED OUTER SILK RIBBONS (`Dải Lụa`) SWEPT FROM ELBOWS TO DECK + HORIZONTAL CLOUD WIND STRUTS!
    for (const side of [-1, 1]) {
      const ribbonCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 13.8, 82.0, 2.2),
        new THREE.Vector3(side * 14.5, 62.0, 2.0),
        new THREE.Vector3(side * 15.2, 40.0, 1.8),
        new THREE.Vector3(side * 16.0, 18.2, 1.6)
      ]);
      const ribbon = new THREE.Mesh(new THREE.TubeGeometry(ribbonCurve, 16, 0.85, 8, false), this.mats.statueWhite);
      ribbon.scale.set(0.85, 1, 1.35);
      ribbon.castShadow = true;
      g.add(ribbon);

      // Secondary shorter flared sleeve tail curving gracefully outward at mid-height
      const sleeveCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 13.2, 81.0, 3.6),
        new THREE.Vector3(side * 15.6, 66.0, 4.0),
        new THREE.Vector3(side * 17.4, 57.5, 4.2)
      ]);
      const sleeveTail = new THREE.Mesh(new THREE.TubeGeometry(sleeveCurve, 10, 0.72, 7, false), this.mats.statueWhite);
      g.add(sleeveTail);

      // 2 Horizontal Sculpted Cloud-Scroll Wind Bracing Struts cleanly flush inside detached silk ribbon (`vnn2026_02.jpg`!)
      for (const sy of [34.0, 49.0]) {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.25, 0.8), this.mats.statueWhite);
        strut.position.set(side * 12.6, sy, 1.7);
        g.add(strut);
      }
    }

    // 5. EXACT VERIFIED ARMS & HANDS (`vnn2026_02.jpg`, `dantri2026_08.jpg`, `vnn2026_04.jpg`!)
    //    - STATUE'S RIGHT ARM (`-X` = Viewer's LEFT when facing +Z): Raised vertically in Vitarka mudra (NO willow branch!)
    const rUpper = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.5, 14.5, 14), this.mats.statueWhite);
    rUpper.position.set(-12.6, 85.0, 1.8);
    rUpper.rotation.z = -0.15;
    rUpper.rotation.x = -0.22;
    const rFore = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.5, 11.5, 14), this.mats.statueWhite);
    rFore.position.set(-7.6, 84.5, 7.6);
    rFore.rotation.z = -0.45;
    rFore.rotation.x = 0.28;
    // Right Hand Palm facing +Z + Thumb-Index Vitarka Circle + 3 Tall Upward Fingers!
    const rPalm = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.6, 1.1), this.mats.statueWhite);
    rPalm.position.set(-5.2, 91.5, 10.2);
    const vitarkaRing = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.36, 8, 14), this.mats.statueWhite);
    vitarkaRing.position.set(-4.35, 92.8, 10.65);
    g.add(rUpper, rFore, rPalm, vitarkaRing);
    for (let f = 0; f < 3; f++) {
      const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 3.1 - f * 0.25, 6, 8), this.mats.statueWhite);
      finger.position.set(-6.1 + f * 0.72, 95.2 - f * 0.15, 10.35);
      finger.rotation.z = 0.08 - f * 0.05;
      g.add(finger);
    }

    //    - STATUE'S LEFT ARM (`+X` = Viewer's RIGHT): Forearm horizontal across chest, flat upturned palm cradling `Bình Cam Lồ`!
    const lUpper = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.5, 15.0, 14), this.mats.statueWhite);
    lUpper.position.set(12.6, 84.5, 1.8);
    lUpper.rotation.z = 0.15;
    lUpper.rotation.x = -0.22;
    const lFore = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.5, 13.5, 14), this.mats.statueWhite);
    lFore.position.set(6.6, 78.6, 8.2);
    lFore.rotation.z = 1.48;
    lFore.rotation.x = 0.25;
    const lPalm = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.05, 2.8), this.mats.statueWhite);
    lPalm.position.set(0.6, 79.4, 10.2);
    g.add(lUpper, lFore, lPalm);

    //    - UPRIGHT BRUSHED METALLIC PEWTER `BÌNH CAM LỒ` (`~9.8m` tall on flat left palm, `mats.pewterVase`!)
    const vaseProfile = [
      new THREE.Vector2(1.4, 0.0),
      new THREE.Vector2(2.35, 1.6),
      new THREE.Vector2(2.15, 3.2),
      new THREE.Vector2(1.05, 4.9),
      new THREE.Vector2(0.62, 6.8),
      new THREE.Vector2(0.58, 9.0),
      new THREE.Vector2(1.05, 9.8),
      new THREE.Vector2(0.85, 9.8)
    ];
    const vase = new THREE.Mesh(new THREE.LatheGeometry(vaseProfile, 22), this.mats.pewterVase);
    vase.position.set(0.45, 79.9, 10.2);
    vase.castShadow = true;
    g.add(vase);

    // 6. NECK, SERENE OVAL FACE (`9.1m`), CRIMSON URNA, TRIPLE PEARL EAR TASSELS, 4-TIER CHIGNON & `BẢO QUAN` CROWN (`→ 125.0m`)!
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.9, 4.2, 18), this.mats.statueWhite);
    neck.position.set(0, 100.6, 0.6);
    const head = new THREE.Mesh(new THREE.SphereGeometry(5.2, 24, 20), this.mats.statueWhite);
    head.scale.set(0.9, 1.15, 0.98);
    head.position.set(0, 106.8, 0.9);
    head.castShadow = true;
    g.add(neck, head);

    // Sculpted Serene Facial Features + Bold Glossy Crimson-Red Urna Jewel (`mats.urnaRed`)!
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.75, 2.2, 6), this.mats.statueWhite);
    nose.rotation.x = Math.PI * 0.36;
    nose.position.set(0, 106.3, 6.1);
    const urna = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 10), this.mats.urnaRed);
    urna.position.set(0, 108.6, 5.75);
    urna.userData.noGTAO = true;
    g.add(nose, urna);

    // Elongated Buddhist Earlobes + Triple-Strand Beaded Pearl `Anh Lạc` Ear-Tassels cascading onto shoulders!
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.72, 3.6, 6, 8), this.mats.statueWhite);
      ear.position.set(side * 4.9, 105.6, 0.8);
      // Swept floral temple hairpin
      const pin = new THREE.Mesh(new THREE.SphereGeometry(1.15, 8, 6), this.mats.statueWhite);
      pin.position.set(side * 5.2, 109.2, 1.2);
      g.add(ear, pin);
      for (let b = 0; b < 6; b++) {
        const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.58 - b * 0.04, 8, 6), this.mats.statueWhite);
        pearl.position.set(side * (5.6 + b * 0.25), 104.2 - b * 1.95, 2.2 + b * 0.15);
        g.add(pearl);
      }
    }

    // 4-Tier Horizontally Stacked Rear Hair Chignon (`Búi Tóc Xếp Tầng`, visible from side/rear profiles!)
    for (let c = 0; c < 4; c++) {
      const tier = new THREE.Mesh(
        new THREE.CylinderGeometry(3.8 - c * 0.45, 4.1 - c * 0.45, 1.85, 16),
        this.mats.statueWhite
      );
      tier.position.set(0, 111.4 + c * 1.65, -2.0 - c * 0.15);
      g.add(tier);
    }

    // Tall Pointed `Bảo Quan` Lotus Tiara Crown rising to EXACT `Y = 125.0m` Apex + Seated Amitabha Buddha Niche!
    const crownProfile = [
      new THREE.Vector2(4.9, 111.5),
      new THREE.Vector2(4.6, 115.0),
      new THREE.Vector2(3.6, 119.2),
      new THREE.Vector2(2.0, 122.6),
      new THREE.Vector2(0.45, 124.6),
      new THREE.Vector2(0.05, 125.0) // EXACT 125.0m APEX!
    ];
    const crown = new THREE.Mesh(new THREE.LatheGeometry(crownProfile, 22), this.mats.statueWhite);
    crown.scale.set(1.0, 1.0, 0.86);
    crown.position.set(0, 0, 1.0);
    crown.castShadow = true;
    g.add(crown);

    // Sculpted Seated Amitabha Buddha inside front of `Bảo Quan` crown!
    const amiBase = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.3, 0.7, 12), this.mats.statueWhite);
    amiBase.position.set(0, 116.4, 4.6);
    const amiBody = new THREE.Mesh(new THREE.ConeGeometry(1.4, 2.8, 12), this.mats.statueWhite);
    amiBody.position.set(0, 118.1, 4.5);
    const amiHead = new THREE.Mesh(new THREE.SphereGeometry(0.75, 10, 8), this.mats.statueWhite);
    amiHead.position.set(0, 119.8, 4.4);
    g.add(amiBase, amiBody, amiHead);

    this.group.add(g);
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
    // Main solid podium body behind front vaults (`Z ∈ [-101.0, +25.0]`, top at `Y = 3.48m` strictly below 3.50 paver!)
    this.addBox(139.0, 3.48, 126.0, this.mats.ashlarPodium, -102.0, 1.74, -38.0, true, true, 4.5);
    // Front Vaulted Apron Deck (`Z ∈ [+25.0, +30.0]`, top slab `Y = 3.05..3.48`)
    this.addBox(139.0, 0.44, 5.2, this.mats.ashlarPodium, -102.0, 3.26, 27.5, false, true, 4.0);
    // Crisp Walkable Front Stone Promenade Surface (`Y = 3.50m`)
    const terraceSurf = new THREE.Mesh(new THREE.PlaneGeometry(138.4, 22.8), this.mats.terracePaver);
    terraceSurf.rotation.x = -Math.PI / 2;
    terraceSurf.position.set(-102.0, 3.5, 18.6);
    terraceSurf.receiveShadow = true;
    this.group.add(terraceSurf);

    // 7 DEEP OPEN CENTRAL ARCHED VAULTS ALONG FRONT RETAINING WALL (`Z = +25..+30`, `X ∈ [-129, -80]`, `dantri2026_04.jpg`!)
    // Solid flanking retaining walls outside the 7 vaults
    this.addBox(42.5, 3.1, 5.0, this.mats.ashlarPodium, -150.25, 1.55, 27.5, true, true, 4.0);
    this.addBox(47.5, 3.1, 5.0, this.mats.ashlarPodium, -56.25, 1.55, 27.5, true, true, 4.0);
    // 8 stone arch piers creating 7 dark arched vaults (`7.0m` pitch!)
    for (let i = 0; i <= 7; i++) {
      const px = -129.0 + i * 7.0;
      this.addBox(1.5, 3.1, 5.0, this.mats.ashlarPodium, px, 1.55, 27.5, true, true, 3.2);
      if (i < 7) {
        // Dark shaded vault interior backing
        const vx = px + 3.5;
        this.addBox(5.5, 2.9, 0.4, this.mats.statueWindowDark, vx, 1.45, 25.3, true, false, 0);
        // Sculpted stone arch spandrel corners
        this.addBox(5.5, 0.36, 0.6, this.mats.marbleBalustrade, vx, 2.95, 29.85, false, false, 2.4);
      }
    }

    // Turquoise Cornice Trim & Grey/White Stone Balustrade with Miniature Golden Buddha Finials around Front Terrace!
    this.addBox(139.2, 0.26, 0.35, this.mats.turquoiseTrim, -102.0, 3.52, 30.08, false, false, 3.0);
    // Front balustrade split cleanly for twin staircases (`[-140, -124]` and `[-85, -69]`)
    const frontBalSegs: [number, number][] = [
      [-171.2, -140.5],
      [-124.0, -85.0],
      [-68.5, -32.8]
    ];
    for (const [x0, x1] of frontBalSegs) {
      const w = x1 - x0;
      this.addBox(w, 0.96, 0.28, this.mats.marbleBalustrade, (x0 + x1) * 0.5, podY + 0.48, 29.85, true, false, 2.8);
      this.addBox(w + 0.1, 0.14, 0.38, this.mats.goldRidge, (x0 + x1) * 0.5, podY + 1.0, 29.85, false, false, 2.2);
      // Miniature Golden Standing Buddha Finials along balustrade posts (`dantri2026_04.jpg`!)
      for (let fx = x0 + 2.2; fx <= x1 - 2.0; fx += 4.6) {
        const stat = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 1.35, 7), this.mats.jewelGold);
        stat.position.set(fx, podY + 1.72, 29.85);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 6), this.mats.jewelGold);
        head.position.set(fx, podY + 2.52, 29.85);
        this.group.add(stat, head);
      }
    }
    // East & West side balustrades (East split at `Z ∈ [-2.0, +10.0]` for direct stairs from `Quảng Trường Đại Bi`!)
    this.addBox(0.28, 0.96, 130.0, this.mats.marbleBalustrade, -171.2, podY + 0.48, -35.5, true, false, 2.8);
    this.addBox(0.28, 0.96, 20.0, this.mats.marbleBalustrade, -32.8, podY + 0.48, 20.0, true, false, 2.8);
    this.addBox(0.28, 0.96, 98.0, this.mats.marbleBalustrade, -32.8, podY + 0.48, -51.5, true, false, 2.8);

    // TWIN SYMMETRICAL LATERAL STONE STAIRCASES (`Y = 0 → +3.5m` projecting forward at Z = 30.0..33.6 w/ Turquoise Stringers & 19 Steps!)
    const buildLateralStair = (xLow: number, xHigh: number, zStair: number) => {
      const steps = 19;
      const run = xHigh - xLow;
      const stepW = Math.abs(run) / steps;
      const dir = Math.sign(run);
      for (let s = 0; s < steps; s++) {
        const sh = (podY / steps) * (s + 1);
        const sx = xLow + dir * (s + 0.5) * stepW;
        this.addBox(stepW + 0.06, sh, 3.6, this.mats.terracePaver, sx, sh * 0.5, zStair, false, false, 2.0);
      }
      // Top stone landing bridging cleanly from stair top into the open balustrade gap on the +3.5m terrace!
      this.addBox(4.4, podY, 3.8, this.mats.terracePaver, xHigh + dir * 2.0, podY * 0.5, zStair, false, false, 2.2);
      // Turquoise outer stair stringer wall (sloped along staircase!)
      this.addBox(Math.abs(run), 0.72, 0.28, this.mats.turquoiseTrim, (xLow + xHigh) * 0.5, podY * 0.5 + 0.55, zStair + 1.85, false, false, 2.4);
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
    buildLateralStair(-144.5, -128.0, 31.8); // West Staircase ascending inward (+X) -> landing [-128..-124]
    buildLateralStair(-64.5, -81.0, 31.8);   // East Staircase ascending inward (-X) -> landing [-85..-81]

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

    // 5 COLOSSAL POLYCHROME FRONT TERRACE STATUES (`Hộ Pháp`, `Văn Thù`/Lion, `18-Arm Chuẩn Đề`, `Phổ Hiền`/Elephant, `Hộ Pháp`)!
    buildFrontTerraceFiveStatues(this.group, this.mats, this.colliders, cx, podY, 27.4);

    // --- B. MAIN QUADRANGLE BASE FLOOR (`Y = +4.20m`, `X ∈ [-161.5, -47.5], Z ∈ [-99.0, +7.5]`) ---
    this.addBox(114.0, 0.7, 106.5, this.mats.terracePaver, cx, 3.85, -45.75, false, true, 4.2);
    // Broad front steps climbing `3.52 → 4.24m` from front terrace up into `Tiền Sảnh` porch (`Z = +7.5..+9.6`)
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
    // Front Colonnade (`Z = +7.2`, 14 golden columns + crimson `chữ Triện` brackets + wide open mahogany arched doorways!)
    for (let i = 0; i <= 14; i++) {
      const colX = -144.5 + i * (80.0 / 14);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.45, 7.6, 12), this.mats.goldColumn);
      col.position.set(colX, hallY + 3.8, 7.1);
      col.castShadow = i % 2 === 0;
      this.group.add(col);
      this.colliders.push({ minX: colX - 0.48, maxX: colX + 0.48, minY: hallY, maxY: hallY + 4.0, minZ: 6.62, maxZ: 7.58 });
      if (i < 14) {
        const bx = colX + 80.0 / 28;
        this.addBox(5.2, 0.95, 0.24, this.mats.crimsonBracket, bx, hallY + 7.1, 7.1, false, false, 2.0);
      }
    }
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
    // Carved dark mahogany door jambs framing all 5 open front entrance portals of `Tiền Sảnh`!
    const tsFrontPortals: [number, number][] = [
      [-141.0, -134.8],
      [-125.0, -118.8],
      [-108.0, -101.0],
      [-90.2, -84.0],
      [-74.2, -68.0]
    ];
    for (const [p0, p1] of tsFrontPortals) {
      this.addBox(0.22, 6.4, 0.62, this.mats.mahoganyDoor, p0 + 0.11, hallY + 3.2, 5.8, false, false, 2.0);
      this.addBox(0.22, 6.4, 0.62, this.mats.mahoganyDoor, p1 - 0.11, hallY + 3.2, 5.8, false, false, 2.0);
      this.addBox(p1 - p0, 0.24, 0.62, this.mats.mahoganyDoor, (p0 + p1) * 0.5, hallY + 6.38, 5.8, false, false, 2.0);
    }
    // Upper lintel across all front openings + 2F slab strictly ABOVE `tienSanhCeiling` (`Y = 13.40 < 13.46` -> ZERO Z-fighting!)
    this.addBox(81.0, 2.8, 0.56, this.mats.goldWall, cx, hallY + 7.8, 5.8, false, false, 3.8);
    this.addBox(84.0, 0.32, 18.8, this.mats.goldWall, cx, 13.64, -1.25, false, true, 4.0);
    // 2F Front Facade Wall + Turquoise Frieze & Golden Balustrade (`dantri2026_04.jpg`!)
    this.addBox(82.0, 0.92, 0.3, this.mats.marbleBalustrade, cx, 14.22, 7.55, false, false, 2.8);
    this.addBox(82.4, 0.28, 0.36, this.mats.turquoiseTrim, cx, 13.66, 7.62, false, false, 2.8);
    this.addBox(78.0, 4.0, 14.5, this.mats.goldWall, cx, 15.78, -1.25, false, true, 4.2);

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

    // Exact Red-on-Gold `CHÙA MINH ĐỨC` Front Cornice Signboard mounted proudly at the 2F eave face (`Z = +7.38`, clear of Z = +7.00 eave & LED strip!)
    this.addBox(13.4, 2.15, 0.26, this.mats.goldRidge, cx, 16.65, 7.22, false, false, 0);
    const frontSign = new THREE.Mesh(new THREE.PlaneGeometry(13.0, 1.92), this.mats.signChuaMinhDuc);
    frontSign.position.set(cx, 16.65, 7.38);
    this.group.add(frontSign);

    // 2 Sweeping Curved Golden Pagoda Roof Tiers atop `Tiền Sảnh` + 3 Golden Ridge Dharma Wheels!
    // Tier 1 uses `hollowInner` so the interior cobalt/gold/turquoise coffered dragon-lotus ceiling (`Y = 13.4m`) stays 100% unobstructed!
    this.addPagodaRoofTier(cx, 12.1, -1.25, 92.0, 21.8, 3.2, {
      flare: 1.25,
      castShadow: true,
      hollowInner: { w: 81.2, d: 17.6 },
      isSkirtOnly: true
    });
    this.addPagodaRoofTier(cx, 17.6, -1.25, 82.0, 16.5, 4.4, { flare: 1.45, castShadow: true, ridgeWheels: 3 });

    // Furnish Walkable `Tiền Sảnh` Interior (7 Jewel-Toned Metallic Buddhas + Gilded 18 La Hán + Coffered Dragon-Lotus Ceiling!)
    buildTienSanhInterior(this.group, this.mats, this.colliders);

    // --- D. EAST (`Đông Điện`) & WEST (`Tây Điện`) 2-STORY CLOISTER WINGS + 4 CORNER PAVILION TOWERS (`Peak Y = +26.5m`) ---
    for (const [wx, inward] of [
      [-153.2, 1], // Tây Điện (West Wing)
      [-55.8, -1]  // Đông Điện (East Wing)
    ] as [number, number][]) {
      // Solid 2-story gallery body (`16.5m × 88m`, `Y = 4.2 → 16.2m`)
      this.addBox(13.6, 12.2, 84.0, this.mats.goldWall, wx - inward * 1.1, hallY + 6.1, -48.5, true, true, 4.2);
      // Shaded inner veranda columns facing `Sân Trong`
      for (let cz = -86.0; cz <= -12.0; cz += 7.4) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 7.6, 10), this.mats.goldColumn);
        col.position.set(wx + inward * 7.2, hallY + 3.8, cz);
        this.group.add(col);
      }
      // Sweeping golden tiled side-wing roofs (2 tiers!)
      this.addPagodaRoofTier(wx, 12.0, -48.5, 19.5, 88.0, 2.8, { flare: 1.0, castShadow: false });
      this.addPagodaRoofTier(wx, 16.4, -48.5, 16.2, 82.0, 3.6, { flare: 1.15, castShadow: true });
    }

    // 4 Square 2-Tier Corner Pavilion Towers (`15×15m`, Peak `Y = +26.5m`!):
    // SW `Tháp Chuông` w/ giant hanging bronze `Đại Hồng Chung`, SE `Tháp Trống` w/ giant drum, NW `Lầu Kinh Tây`, NE `Lầu Kinh Đông`!
    const towerSpecs: { x: number; z: number; kind: 'bell' | 'drum' | 'sutra' }[] = [
      { x: -154.0, z: -13.5, kind: 'bell' },  // SW Tháp Chuông
      { x: -62.5, z: -13.5, kind: 'drum' },   // SE Tháp Trống
      { x: -153.5, z: -89.5, kind: 'sutra' }, // NW Lầu Kinh Tây
      { x: -63.5, z: -89.5, kind: 'sutra' }   // NE Lầu Kinh Đông
    ];
    for (const t of towerSpecs) {
      const baseY = 16.2;
      // Balustrade deck + 4 golden corner columns + arched crimson brackets (open belfry!)
      this.addBox(14.2, 0.65, 14.2, this.mats.goldWall, t.x, baseY, t.z, false, false, 3.2);
      this.addBox(14.4, 0.24, 14.4, this.mats.turquoiseTrim, t.x, baseY + 0.36, t.z, false, false, 2.8);
      for (const sx of [-5.2, 5.2]) {
        for (const sz of [-5.2, 5.2]) {
          const tc = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 5.8, 10), this.mats.goldColumn);
          tc.position.set(t.x + sx, baseY + 3.2, t.z + sz);
          this.group.add(tc);
        }
      }
      if (t.kind === 'bell') {
        // Giant Hanging Cast-Bronze `Đại Hồng Chung` (2019 bell!) inside SW `Tháp Chuông` + open ground bell shrine!
        const bell = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.65, 2.8, 16), this.mats.bronzeIncense);
        bell.position.set(t.x, baseY + 3.0, t.z);
        this.group.add(bell);
        // Also place an approachable ceremonial bronze bell (`Đại Hồng Chung`) at walkable ground-level porch beside SW corner (`(-144.5, 4.24, -14.5)`)!
        const beamTop = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.32, 0.36), this.mats.altarWood);
        beamTop.position.set(-143.2, hallY + 3.85, -14.5);
        for (const ox of [-1.5, 1.5]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.9, 0.28), this.mats.altarWood);
          post.position.set(-143.2 + ox, hallY + 1.95, -14.5);
          this.group.add(post);
        }
        const gBell = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 1.05, 1.95, 16), this.mats.bronzeIncense);
        gBell.position.set(-143.2, hallY + 2.35, -14.5);
        const striker = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.2, 8), this.mats.altarWood);
        striker.rotation.x = Math.PI / 2;
        striker.position.set(-143.2, hallY + 1.95, -12.6);
        this.group.add(beamTop, gBell, striker);
        this.colliders.push({ minX: -145.0, maxX: -141.4, minY: hallY, maxY: hallY + 4.0, minZ: -15.8, maxZ: -13.2 });
      } else if (t.kind === 'drum') {
        // Giant Crimson-and-Gold `Trống Bát Nhã` Drum inside SE `Tháp Trống`!
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, 2.6, 16), this.mats.crimsonBracket);
        drum.rotation.z = Math.PI / 2;
        drum.position.set(t.x, baseY + 2.8, t.z);
        this.group.add(drum);
      }
      // 2-tier sweeping golden pavilion roof peaking at `Y = +26.5m`!
      this.addPagodaRoofTier(t.x, baseY + 5.8, t.z, 16.4, 16.4, 4.5, { flare: 1.35, castShadow: true, ridgeWheels: 1 });
    }

    // --- E. HERO WALKABLE MAIN SANCTUARY — `ĐẠI HÙNG BẢO ĐIỆN` (`X ∈ [-129.0, -80.0], Z ∈ [-92.0, -52.0], Peak Y = +51.0m`) ---
    const dhW = 49.0;
    const dhD = 40.0;
    const dhH = 26.0; // Interior ceiling at Y = 30.2m!
    const dhMidY = hallY + dhH * 0.5;
    const dhZC = -72.0;

    // Hollow 4 Perimeter Walls (`0.60m` thick: Back `-92.0`, West `-129.0`, East `-80.0`, Front `-52.0` split around HUGE 9.0m × 6.5m open mahogany portal!)
    this.addBox(dhW, dhH, 0.65, this.mats.goldWall, cx, dhMidY, -92.0, true, true, 4.5);
    this.addBox(0.65, dhH, dhD, this.mats.goldWall, -129.0, dhMidY, dhZC, true, true, 4.5);
    this.addBox(0.65, dhH, dhD, this.mats.goldWall, -80.0, dhMidY, dhZC, true, true, 4.5);
    // Front Wall (`Z = -52.0`, facing `+Z` into `Sân Trong`) SPLIT cleanly around 9.0m × 6.5m central portal (`X ∈ [-109.0, -100.0]`) + side portals!
    this.addBox(20.0, dhH, 0.65, this.mats.goldWall, -119.0, dhMidY, -52.0, true, true, 4.5);
    this.addBox(20.0, dhH, 0.65, this.mats.goldWall, -90.0, dhMidY, -52.0, true, true, 4.5);
    this.addBox(9.0, dhH - 6.6, 0.65, this.mats.goldWall, cx, hallY + 6.6 + (dhH - 6.6) * 0.5, -52.0, false, true, 4.2);

    // Wide-Open 6.5m Dark Mahogany Carved Swastika Entrance Doors swung cleanly flat inside (`100%` clear of 9.0m grand portal!)
    this.addBox(0.24, 6.55, 0.72, this.mats.mahoganyDoor, -108.9, hallY + 3.28, -52.0, false, false, 2.2);
    this.addBox(0.24, 6.55, 0.72, this.mats.mahoganyDoor, -100.1, hallY + 3.28, -52.0, false, false, 2.2);
    this.addBox(9.0, 0.24, 0.72, this.mats.mahoganyDoor, cx, hallY + 6.5, -52.0, false, false, 2.2);
    this.addBox(3.4, 6.4, 0.16, this.mats.mahoganyDoor, -111.0, hallY + 3.2, -52.6, false, false, 2.0);
    this.addBox(3.4, 6.4, 0.16, this.mats.mahoganyDoor, -98.0, hallY + 3.2, -52.6, false, false, 2.0);

    // Front Porch Colonnade (`Z = -48.6`, satin-gold columns + crimson `chữ Triện` brackets facing `Sân Trong`!)
    for (let i = 0; i <= 8; i++) {
      const px = -126.5 + i * (44.0 / 8);
      if (Math.abs(px - cx) < 2.0) continue; // Keep center axial sightline wide open!
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 9.2, 12), this.mats.goldColumn);
      col.position.set(px, hallY + 4.6, -48.6);
      col.castShadow = true;
      this.group.add(col);
      this.colliders.push({ minX: px - 0.62, maxX: px + 0.62, minY: hallY, maxY: hallY + 4.0, minZ: -49.22, maxZ: -47.98 });
    }
    this.addBox(46.0, 1.15, 0.28, this.mats.crimsonBracket, cx, hallY + 8.6, -48.6, false, false, 2.2);

    // 4 STACKED SWEEPING CURVED GOLDEN ROOF TIERS RISING TO `Y = +51.0m` PEAK WITH `明德禪寺` CREST (`dantri2026_04.jpg`!)
    // ALL 4 tiers pass `hollowInner: { w: 49.0, d: 40.0 }` so the 26m-tall sanctuary interior, 3× 21m Buddhas,
    // 64 polychrome bas-reliefs, and painted blue sky-and-cloud ceiling (`Y = 29.85m`) are 100% unobstructed!
    const dhHollow = { w: 49.4, d: 40.4 };
    this.addPagodaRoofTier(cx, 14.5, dhZC, 61.5, 53.5, 4.2, { flare: 1.55, castShadow: true, hollowInner: dhHollow, isSkirtOnly: true });
    this.addPagodaRoofTier(cx, 20.8, dhZC, 57.5, 48.0, 4.2, { flare: 1.55, castShadow: false, hollowInner: dhHollow, isSkirtOnly: true });
    this.addPagodaRoofTier(cx, 27.0, dhZC, 53.5, 43.0, 4.2, { flare: 1.55, castShadow: false, hollowInner: dhHollow, isSkirtOnly: true });
    // Colossal Upper Hip-and-Gable Golden Roof (`Y = 33.2 → 47.0m` ridge + `明德禪寺` dragon crest reaching `Y = 51.0m`!)
    // Upper attic collar sits strictly ABOVE `skyCeiling` (`Y = 30.15..33.65m` -> ZERO clipping into 26m hall!)
    this.addBox(47.0, 3.4, 36.0, this.mats.goldWall, cx, 31.9, dhZC, false, false, 4.2);
    this.addPagodaRoofTier(cx, 33.2, dhZC, 58.0, 45.5, 13.8, {
      flare: 2.35,
      castShadow: true,
      hasMainCrest: true,
      hollowInner: dhHollow
    });

    // Furnish Walkable `Đại Hùng Bảo Điện` Interior (3 Giant 21m Polychrome Buddhas, 26m Gold Columns, Sky Ceiling, 64 Reliefs, 24 Golden Quan Âm & Altar!)
    buildDaiHungBaoDienInterior(this.group, this.mats, this.colliders);
  }

  // =========================================================================
  // 3. `LONG HOA VIÊN` (`(-230, -14.0, +48.0)`) + WALKABLE SCENIC MOUNTAIN ROAD
  // =========================================================================
  private buildLongHoaVienAndScenicRoad(): void {
    // Walkable paved mountain footpath sloping gently from Chính Điện West terrace edge `(-165, 0, +25)` down to `Long Hoa Viên (-210, -14, +42)`!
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
      const slab = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.35, 8.2), this.mats.plazaGravel);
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

    // Sculpted `THIÊN MÃ SƠN` Frustum Pedestal, Gleaming Gold Laughing `Phật Di Lặc` & Twin Winged `Thiên Mã`!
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
        const receiveShadow = mat instanceof THREE.MeshBasicMaterial || noGTAO ? m.receiveShadow : true;
        const key = `${mat.uuid}|${m.castShadow ? 1 : 0}|${receiveShadow ? 1 : 0}|${noGTAO ? 1 : 0}|${m.renderOrder}`;
        let b = buckets.get(key);
        if (!b) {
          b = { material: mat, castShadow: m.castShadow, receiveShadow, noGTAO, renderOrder: m.renderOrder, meshes: [] };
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
        normGeos.push(normalizeGeoForMerge(m.geometry, m.matrixWorld));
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
