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
import type { QngCityMaterialBank } from './QngCityMaterials';
import { QngCityLandscapeAndNature } from './QngCityLandscapeAndNature';
import { buildChampaHanuman, buildTankT59_377 } from './QngCitySculptures';
import { buildThienAnSummitComplex } from './QngThienAnComplex';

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

interface PolyRoadRamp {
  pts: [number, number, number][]; // [x, y, z]
  halfWidth: number;
}

function makeWorldUVBoxGeo(w: number, h: number, d: number, tileMeters = 4.0): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const scales: [number, number][] = [
    [d / tileMeters, h / tileMeters],
    [d / tileMeters, h / tileMeters],
    [w / tileMeters, d / tileMeters],
    [w / tileMeters, d / tileMeters],
    [w / tileMeters, h / tileMeters],
    [w / tileMeters, h / tileMeters]
  ];
  for (let f = 0; f < 6; f++) {
    const [su, sv] = scales[f];
    for (let v = 0; v < 4; v++) {
      const idx = f * 4 + v;
      uv.setXY(idx, uv.getX(idx) * su, uv.getY(idx) * sv);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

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

/**
 * Thành phố Quảng Ngãi & "Thiên Ấn Niêm Hà" 3D World Builder (`?map=tpquangngai`).
 * 100% synced to `QNG_CITY_CENTER_BLUEPRINT.md` & `THIEN_AN_BLUEPRINT.md` (`#156`–`#161`).
 */
export class QngCityBuilder implements WalkableWorld {
  public group = new THREE.Group();
  public colliders: ColliderBox[] = [];
  public maxBikeY = 62.0;

  private floors: FloorZone[] = [];
  private roadRamps: PolyRoadRamp[] = [];
  private spotRings = new Map<string, THREE.Mesh>();
  private nightLights: THREE.PointLight[] = [];
  private domeLedRibs: THREE.Mesh[] = [];
  private landscape: QngCityLandscapeAndNature | null = null;
  private ownedGeos: THREE.BufferGeometry[] = [];
  private localMats: THREE.Material[] = [];

  public batchStats = {
    beforeStaticMeshes: 0,
    afterBatchedMeshes: 0,
    dynamicMeshes: 0,
    shadowCasters: 0
  };

  constructor(private parent: THREE.Object3D, private mats: QngCityMaterialBank) {
    this.group.name = 'TpQuangNgaiWorld';
    this.parent.add(this.group);
  }

  public getWalkBounds(): WorldBounds {
    return { minX: -360, maxX: 300, minZ: -335, maxZ: 445 };
  }

  public getDroneConfig(): DroneOrbitConfig {
    return {
      centerX: 48,
      centerY: 18,
      centerZ: 88,
      radius: 365,
      minY: 56,
      defaultYaw: -0.34,
      defaultPitch: 0.34
    };
  }

  public getIndoorRoomProfile(pos: THREE.Vector3, onBike: boolean): IndoorRoomProfile {
    // Inside `Chùa Thiên Ấn — Chính Điện` on Núi Thiên Ấn summit (`Y ≈ 52.36m`)
    if (pos.x >= 179 && pos.x <= 205 && pos.z >= -261 && pos.z <= -243 && pos.y >= 50.5) {
      return {
        indoors: true,
        maxCamY: 57.2,
        targetDist: 3.4,
        shoulderOffset: 0.35,
        hideThreshold: 0.9,
        camLift: 0.42
      };
    }
    return {
      indoors: false,
      maxCamY: Infinity,
      targetDist: onBike ? 5.25 : 4.8,
      shoulderOffset: 0,
      hideThreshold: 0.85,
      camLift: onBike ? 0.58 : 0.52
    };
  }

  private addMesh(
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
    this.group.add(m);
    return m;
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
    const m = this.addMesh(geo, mat, x, y, z, { cast: shadow, noGTAO });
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

  public build(spots: CampusSpot[], discovered: Set<string>): void {
    // 1. Walkable City Ground, Riverbanks & Mountain Road Floors
    this.setupCityAndMountainFloors();

    // 2. All 4 Bridges Crossing Sông Trà Khúc (`Phước Lộc`, `Thạch Bích`, Hero `Trà Khúc 1`, `Trà Khúc 2`)
    this.buildFourRiverBridges();

    // 3. `Công Viên Ba Tơ` (`Bán Cầu Ánh Sáng` 2-tier Geodesic Dome + `Đài Vọng Cảnh Mũi Thuyền`)
    this.buildCongVienBaToCenterpiece();

    // 4. `Quảng Trường Phạm Văn Đồng` (2026 Striped Granite + 11 Flagpoles + `Hồ Điều Hòa` + `Đảo Tròn Ø18m`)
    this.buildQuangTruongPVDAndLake();

    // 5. `Trung Tâm Hội Nghị & Triển Lãm` (2025 White Colonnade + 3-Pointed Sa Huỳnh Skylight!)
    this.buildTrungTamHoiNghi2025();

    // 6. `Bảo Tàng Tổng Hợp` (`99 Lê Trung Đình`) + Tank T-59 #377 + `Thành Cổ` Moat + Champa Hanuman
    this.buildBaoTangAndThanhCo();

    // 7. Downtown Skyline Icons (`Vincom Plaza`, `Khách Sạn Cẩm Thành`, `Central Hotel`, `Bưu Điện`, `Ngã 5 Cũ`)
    this.buildDowntownSkylineIcons();

    // 8. `Núi Thiên Ấn` Summit Complex (`Tam Quan 1627`, `Chính Điện`, `Chuông Thần`, `Giếng Phật`, `Tháp Xá Lợi`, `Mộ Cụ Huỳnh`)
    buildThienAnSummitComplex(this.group, this.mats, this.colliders);

    // 9. Warm City & Summit Night Illumination (<= 8 PointLights total for 60 FPS mobile!)
    this.buildNightCityLights();

    // 10. Auto-Batch ALL Static Architecture & Sculptures (`mergeGeometries`) BEFORE adding dynamic/landscape layers!
    this.batchStaticGroup();

    // 11. Attach Sông Trà Khúc, Volcanic Núi Thiên Ấn Terrain, 3,000+ Trees, Phố Đêm Sông Trà, Shophouses & Traffic!
    this.landscape = new QngCityLandscapeAndNature(this.group, this.mats);
    this.landscape.build(this.colliders);

    // 12. Subtle Animated Check-In Rings for all 14 TP. Quảng Ngãi Spots!
    this.buildSpotMarkers(spots, discovered);
  }

  private setupCityAndMountainFloors(): void {
    // South Bank City Ground (`Y = +3.20m`)
    this.floors.push({
      minX: -365,
      maxX: 305,
      minZ: 51,
      maxZ: 450,
      baseY: 3.2,
      minPlayerY: -2,
      maxPlayerY: 7.5
    });
    // North Bank Embankment / QL24B Ground (`Y = +3.20..+3.50m`)
    this.floors.push({
      minX: -365,
      maxX: 305,
      minZ: -135,
      maxZ: -87,
      baseY: 3.25,
      minPlayerY: -2,
      maxPlayerY: 8.5
    });
    // `Núi Thiên Ấn` Flat-Topped Summit Plateau (`Y = +52.0m`)
    this.floors.push({
      minX: 45,
      maxX: 285,
      minZ: -320,
      maxZ: -165,
      baseY: 52.0,
      minPlayerY: 46,
      maxPlayerY: 60
    });
    // Smooth winding mountain road from foot `(+115,+3.5,-125)` → west hairpin `(+35,+28,-225)` → south viewing rim `(+135,+52,-172)`
    this.roadRamps.push({
      pts: [
        [115, 3.5, -125],
        [72, 11.0, -155],
        [38, 22.0, -195],
        [35, 28.0, -225],
        [68, 41.0, -205],
        [102, 49.0, -184],
        [135, 52.0, -172]
      ],
      halfWidth: 6.5
    });
  }

  /** Helper: registers walkable sloped bridge ramp + center deck and builds piers/deck/railings */
  private buildStraightOrSkewBridge(
    xSouth: number,
    xNorth: number,
    zSouth: number,
    zNorth: number,
    width: number,
    deckY: number,
    railMat: THREE.Material,
    style: 'tk1' | 'tk2' | 'thachbich' | 'phuocloc'
  ): void {
    const zMid = (zSouth + zNorth) * 0.5;
    const xMid = (xSouth + xNorth) * 0.5;
    const spanLen = Math.hypot(xNorth - xSouth, zNorth - zSouth);
    const skewY = Math.atan2(xNorth - xSouth, zNorth - zSouth);
    const rampLen = 24.0;
    const mainLen = spanLen - rampLen * 2;
    const slopeAng = Math.atan2(deckY - 3.2, rampLen);
    const diagRamp = Math.hypot(rampLen, deckY - 3.2);

    // Direction unit vector from South -> North
    const dx = (xNorth - xSouth) / spanLen;
    const dz = (zNorth - zSouth) / spanLen;

    // Register smooth walkable polyline ramp for player + bike crossing!
    this.roadRamps.push({
      pts: [
        [xSouth, 3.2, zSouth + 2.0],
        [xSouth + dx * rampLen, deckY, zSouth + dz * rampLen],
        [xNorth - dx * rampLen, deckY, zNorth - dz * rampLen],
        [xNorth, 3.2, zNorth - 2.0]
      ],
      halfWidth: width * 0.52
    });

    const bg = new THREE.Group();
    bg.position.set(xMid, 0, zMid);
    bg.rotation.y = Math.atan2(xNorth - xSouth, zNorth - zSouth) - Math.PI; // local -Z points toward North bank!
    void skewY;

    // Main horizontal concrete deck (`Y = deckY - 0.5`)
    const deck = new THREE.Mesh(makeWorldUVBoxGeo(width, 1.0, mainLen + 1.0, 6.0), this.mats.bridgeConcrete);
    deck.position.set(0, deckY - 0.5, 0);
    deck.castShadow = style !== 'phuocloc';
    deck.receiveShadow = true;
    bg.add(deck);
    // Asphalt roadway strip on top of deck
    const road = new THREE.Mesh(new THREE.BoxGeometry(width - 2.4, 0.08, mainLen + 1.0), this.mats.asphaltRoad);
    road.position.set(0, deckY + 0.02, 0);
    road.receiveShadow = true;
    bg.add(road);

    // Sloped South (`+Z`) & North (`-Z`) approach ramps connecting flush to `Y = +3.2m` embankments!
    for (const s of [-1, 1]) {
      const rz = s * (mainLen * 0.5 + rampLen * 0.5);
      const rDeck = new THREE.Mesh(makeWorldUVBoxGeo(width, 0.9, diagRamp + 0.4, 6.0), this.mats.bridgeConcrete);
      rDeck.position.set(0, (deckY + 3.2) * 0.5 - 0.45, rz);
      rDeck.rotation.x = s * slopeAng;
      rDeck.receiveShadow = true;
      bg.add(rDeck);
      const rRoad = new THREE.Mesh(new THREE.BoxGeometry(width - 2.4, 0.08, diagRamp + 0.4), this.mats.asphaltRoad);
      rRoad.position.set(0, (deckY + 3.2) * 0.5 + 0.02, rz);
      rRoad.rotation.x = s * slopeAng;
      bg.add(rRoad);
    }

    // Twin cylindrical concrete piers in Sông Trà Khúc
    for (let pz = -mainLen * 0.36; pz <= mainLen * 0.36 + 0.1; pz += mainLen * 0.24) {
      for (const px of [-width * 0.32, width * 0.32]) {
        const pier = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, deckY + 1.2, 10), this.mats.bridgeConcrete);
        pier.position.set(px, (deckY - 1.2) * 0.5, pz);
        bg.add(pier);
      }
    }

    // Bridge Railings (sky-blue `#5BA4C9` on Thạch Bích, dark steel on TK1, concrete/steel on TK2/Phước Lộc)
    for (const s of [-1, 1]) {
      const rx = s * (width * 0.5 - 0.22);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.08, mainLen + 1.0), railMat);
      rail.position.set(rx, deckY + 0.54, 0);
      rail.userData.noGTAO = true;
      bg.add(rail);
    }

    // --- SIGNATURE PER-BRIDGE HERO ARCHITECTURE! ---
    if (style === 'tk1') {
      // **`Cầu Trà Khúc 1`** — 3 Smooth Continuous Steel **`"Bờ Xe Nước"`** Rings + Harp Cables + Brighter Warm Coral-Amber LED (`37`–`39`!)
      const ringZs = [-30.0, 0.0, 30.0];
      const warmRingMat = this.mats.ledAmber.clone();
      warmRingMat.emissive.setHex(0xff7a38);
      warmRingMat.emissiveIntensity = 1.65;
      this.localMats.push(warmRingMat);

      for (const rz of ringZs) {
        // High-segment smooth circular steel arch ring (`64` tubular segments — zero kink at deck level!)
        const outerRing = new THREE.Mesh(new THREE.TorusGeometry(11.4, 0.88, 12, 64), this.mats.bridgeSteelDark);
        outerRing.rotation.y = Math.PI / 2;
        outerRing.position.set(0, deckY + 10.6, rz);
        outerRing.castShadow = true;
        // Glowing warm coral-amber inner LED contour ring (`#FF7A38`)
        const ledRing = new THREE.Mesh(new THREE.TorusGeometry(10.38, 0.24, 8, 64), warmRingMat);
        ledRing.rotation.y = Math.PI / 2;
        ledRing.position.set(0, deckY + 10.6, rz);
        ledRing.userData.noGTAO = true;
        // Sculpted concrete waterwheel pier cradle below ring
        const cradle = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 5.2, 4.6, 16), this.mats.bridgeConcrete);
        cradle.position.set(0, 2.3, rz);
        bg.add(outerRing, ledRing, cradle);

        // Fanning white harp suspension cables on both flanks of each ring
        for (let c = -3; c <= 3; c++) {
          if (c === 0) continue;
          const anchorZ = rz + c * 3.8;
          const topZ = rz + c * 1.4;
          const topY = deckY + 19.6 - Math.abs(c) * 1.5;
          for (const side of [-1, 1]) {
            const pA = new THREE.Vector3(side * (width * 0.44), deckY + 0.3, anchorZ);
            const pB = new THREE.Vector3(side * 0.65, topY, topZ);
            const dir = new THREE.Vector3().subVectors(pB, pA);
            const cab = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, dir.length(), 5), this.mats.tthnWhiteConcrete);
            cab.position.lerpVectors(pA, pB, 0.5);
            cab.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
            cab.userData.noGTAO = true;
            bg.add(cab);
          }
        }
      }
      // Sculpted warm streetlamps lining deck edges
      for (let lz = -mainLen * 0.45; lz <= mainLen * 0.45; lz += 18) {
        for (const s of [-1, 1]) {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 5.6, 6), this.mats.domeSteelFrame);
          pole.position.set(s * (width * 0.46), deckY + 2.8, lz);
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 5), this.mats.ledWarmWhite);
          bulb.position.set(s * (width * 0.42), deckY + 5.7, lz);
          bulb.userData.noGTAO = true;
          bg.add(pole, bulb);
        }
      }
    } else if (style === 'tk2') {
      // **`Cầu Trà Khúc 2`** (QL1A): Iconic tall twin-arm Y-shaped glowing streetlights (`41`, `42`)!
      for (let lz = -mainLen * 0.46; lz <= mainLen * 0.46; lz += 15) {
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 7.2, 6), this.mats.domeSteelFrame);
        mast.position.set(0, deckY + 3.6, lz);
        bg.add(mast);
        for (const s of [-1, 1]) {
          const arm = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.14), this.mats.domeSteelFrame);
          arm.position.set(s * 1.25, deckY + 7.1, lz);
          arm.rotation.z = s * 0.25;
          const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.26, 6, 5), this.mats.ledWarmWhite);
          lamp.position.set(s * 2.45, deckY + 7.42, lz);
          lamp.userData.noGTAO = true;
          bg.add(arm, lamp);
        }
      }
    } else if (style === 'phuocloc') {
      // **`Cầu Phước Lộc` (`Trà Khúc 3`, Aug 2025)**: 3 Blazing **Crimson `#C8282B` Steel Pipe Arches** (`47`–`50`!)
      const archSpecs: [number, number, number][] = [
        [-34.0, 26.0, 12.5],
        [0.0, 38.0, 17.5],
        [34.0, 26.0, 12.5]
      ];
      for (const [cz, len, h] of archSpecs) {
        for (const s of [-1, 1]) {
          const rx = s * (width * 0.45);
          const curve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(rx, deckY, cz - len * 0.5),
            new THREE.Vector3(rx * 0.94, deckY + h * 0.85, cz - len * 0.24),
            new THREE.Vector3(rx * 0.9, deckY + h, cz),
            new THREE.Vector3(rx * 0.94, deckY + h * 0.85, cz + len * 0.24),
            new THREE.Vector3(rx, deckY, cz + len * 0.5)
          ]);
          const arch = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.58, 7, false), this.mats.bridgeRedArch);
          bg.add(arch);
          // Vertical white cable hangers
          for (let i = 1; i <= 5; i++) {
            const t = i / 6;
            const pt = curve.getPoint(t);
            const hLen = Math.max(0.5, pt.y - deckY);
            const hanger = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, hLen, 5), this.mats.tthnWhiteConcrete);
            hanger.position.set(pt.x, deckY + hLen * 0.5, pt.z);
            hanger.userData.noGTAO = true;
            bg.add(hanger);
          }
        }
        // Overhead crimson cross-bracing bar
        const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, width * 0.82, 6), this.mats.bridgeRedArch);
        brace.rotation.z = Math.PI / 2;
        brace.position.set(0, deckY + h, cz);
        bg.add(brace);
      }
    } else if (style === 'thachbich') {
      // **`Cầu Thạch Bích`**: Modern silver curved single-arm LED streetlamps flanking sky-blue railings (`44`–`46`)
      for (let lz = -mainLen * 0.45; lz <= mainLen * 0.45; lz += 16) {
        for (const s of [-1, 1]) {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 6.2, 6), this.mats.domeSteelFrame);
          pole.position.set(s * (width * 0.46), deckY + 3.1, lz);
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 5), this.mats.ledCyan);
          bulb.position.set(s * (width * 0.42), deckY + 6.2, lz);
          bulb.userData.noGTAO = true;
          bg.add(pole, bulb);
        }
      }
    }

    this.group.add(bg);
  }

  private buildFourRiverBridges(): void {
    // 1. Western Horizon Icon: `Cầu Phước Lộc` (`Trà Khúc 3`, Aug 2025 crimson 3-arch!)
    this.buildStraightOrSkewBridge(-320, -320, 52, -88, 17, 9.4, this.mats.bridgeConcrete, 'phuocloc');
    // 2. `Cầu Thạch Bích` (sky-blue railings leading straight to `Phố Đêm Sông Trà`!)
    this.buildStraightOrSkewBridge(-195, -215, 52, -88, 14, 9.2, this.mats.bridgeRailCyan, 'thachbich');
    // 3. Hero Oct 2026 `Cầu Trà Khúc 1` (3 continuous steel `"Bờ xe nước"` rings!)
    this.buildStraightOrSkewBridge(-38, -42, 52, -88, 16, 9.8, this.mats.bridgeSteelDark, 'tk1');
    // 4. `Cầu Trà Khúc 2` (main QL1A curved girder bridge w/ twin-arm LED lamps feeding NE toward Núi Thiên Ấn!)
    this.buildStraightOrSkewBridge(62, 78, 52, -88, 15, 9.5, this.mats.bridgeConcrete, 'tk2');
  }

  // =========================================================================
  // `CÔNG VIÊN BA TƠ` (2026 **`Bán Cầu Ánh Sáng`** & **`Đài Vọng Cảnh Mũi Thuyền`** — `19`–`34`!)
  // =========================================================================
  private buildCongVienBaToCenterpiece(): void {
    const cx = 14.0;
    const baseY = 3.2;
    const domeZ = 66.0;

    // 1. Circular shallow teal reflecting collar pool (`R = 9.5m`) surrounding geodesic glass dome
    this.addMesh(new THREE.CylinderGeometry(9.6, 9.8, 0.36, 32), this.mats.lakeWater, cx, baseY + 0.14, domeZ, { noGTAO: true });
    this.addMesh(new THREE.TorusGeometry(9.6, 0.24, 6, 32), this.mats.tthnWhiteConcrete, cx, baseY + 0.34, domeZ, { rx: Math.PI / 2 });

    // 2. 2-Tier Geodesic Glass Dome **`Bán Cầu Ánh Sáng`** (`Ø16m`, `H=10.5m`, >220 triangular panes + RGB LED wireframe ribs!)
    const domeGeo = new THREE.IcosahedronGeometry(8.2, 2);
    // Slice to hemisphere (`y >= -0.4`) by clamping vertices
    const pos = domeGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      if (y < 0) pos.setY(i, 0);
    }
    domeGeo.computeVertexNormals();
    this.addMesh(domeGeo, this.mats.domeGlassBlue, cx, baseY + 0.2, domeZ, { sy: 1.24, noGTAO: true });

    // Dark graphite steel geodesic spaceframe lattice + animated RGB LED rib overlays!
    const wireGeo = new THREE.WireframeGeometry(domeGeo);
    const wireMat = new THREE.LineBasicMaterial({ color: 0x262e35 });
    this.localMats.push(wireMat);
    const steelWire = new THREE.LineSegments(wireGeo, wireMat);
    steelWire.position.set(cx, baseY + 0.2, domeZ);
    steelWire.scale.set(1.006, 1.246, 1.006);
    this.group.add(steelWire);

    // 6 Bold Glowing Meridional RGB LED Ribs cycling Cyan → Magenta → Amber!
    const ribMats = [this.mats.ledCyan, this.mats.ledMagenta, this.mats.ledAmber];
    for (let r = 0; r < 6; r++) {
      const rib = new THREE.Mesh(
        new THREE.TorusGeometry(8.26, 0.12, 6, 28, Math.PI),
        ribMats[r % 3]
      );
      rib.position.set(cx, baseY + 0.2, domeZ);
      rib.rotation.y = (r / 6) * Math.PI;
      rib.scale.set(1, 1.25, 1);
      rib.userData.noGTAO = true;
      this.group.add(rib);
      this.domeLedRibs.push(rib);
    }
    // Glowing horizontal ring halos at 2 dome tiers
    for (const [ry, rr, mat] of [
      [baseY + 4.4, 7.62, this.mats.ledCyan],
      [baseY + 8.0, 4.95, this.mats.ledMagenta]
    ] as [number, number, THREE.Material][]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.12, 6, 32), mat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(cx, ry, domeZ);
      ring.userData.noGTAO = true;
      this.group.add(ring);
      this.domeLedRibs.push(ring);
    }
    this.colliders.push({ minX: cx - 7.8, maxX: cx + 7.8, minY: baseY, maxY: baseY + 10.0, minZ: domeZ - 7.8, maxZ: domeZ + 7.8 });

    // 3. Sweeping **`Đài Vọng Cảnh Mũi Thuyền`** Ship-Bow Lookout Deck jutting over Sông Trà Khúc to `Z = +44m` (`21`, `24`!)
    const bowShape = new THREE.Shape();
    bowShape.moveTo(-11.5, -10.0);
    bowShape.quadraticCurveTo(-8.5, 4.0, 0, 12.0);
    bowShape.quadraticCurveTo(8.5, 4.0, 11.5, -10.0);
    bowShape.lineTo(7.2, -10.0);
    bowShape.quadraticCurveTo(0, -5.0, -7.2, -10.0);
    bowShape.closePath();
    const bowGeo = new THREE.ExtrudeGeometry(bowShape, { depth: 0.45, bevelEnabled: false, curveSegments: 18 });
    bowGeo.rotateX(-Math.PI / 2);
    this.addMesh(bowGeo, this.mats.tthnWhiteConcrete, cx, baseY + 3.4, 56.0, { cast: true });

    // Twin sleek support columns under bow deck + warm amber handrail LED edge strip!
    for (const sx of [-5.2, 5.2]) {
      this.addMesh(new THREE.CylinderGeometry(0.45, 0.55, 3.6, 10), this.mats.tthnWhiteConcrete, cx + sx, baseY + 1.8, 52.0);
    }
    this.addMesh(new THREE.TorusGeometry(0.95, 0.08, 6, 16), this.mats.ledAmber, cx, baseY + 3.88, 46.5, { rx: Math.PI / 2, noGTAO: true });
    // Walkable bow ramp ascending from promenade (`Z = +58`) up to bow lookout (`Y = +7.0m` at `Z = +46`)
    this.roadRamps.push({
      pts: [
        [cx - 8.5, baseY, 64.0],
        [cx - 8.5, baseY + 3.85, 53.0],
        [cx, baseY + 3.85, 46.0],
        [cx + 8.5, baseY + 3.85, 53.0],
        [cx + 8.5, baseY, 64.0]
      ],
      halfWidth: 3.4
    });

    // 4. Crescent/Oval Fountain Pond (West lawn `(-22, +3.2, +74)`) + Ground-level RGB Floor Dancing Fountain (`(+14, +3.2, +81)`)
    this.addMesh(new THREE.CylinderGeometry(11.0, 11.4, 0.28, 28), this.mats.lakeWater, -18, baseY + 0.08, 76, { sx: 1.15, sz: 0.85, noGTAO: true });
    this.addMesh(new THREE.TorusGeometry(11.1, 0.25, 6, 28), this.mats.sidewalkPaver, -18, baseY + 0.18, 76, { rx: Math.PI / 2, sx: 1.15, sy: 0.85 });
    this.addMesh(new THREE.RingGeometry(2.6, 3.8, 24), this.mats.ledCyan, cx, baseY + 0.06, 81, { rx: -Math.PI / 2, noGTAO: true });
  }

  // =========================================================================
  // `QUẢNG TRƯỜNG PHẠM VĂN ĐỒNG` (2026) + `HỒ ĐIỀU HÒA NGHĨA CHÁNH` + `ĐẢO TRÒN Ø18m` (`01`–`09`!)
  // =========================================================================
  private buildQuangTruongPVDAndLake(): void {
    const px = 115.0;
    const pz = 285.0;
    const baseY = 3.2;

    // 1. 2026 Alternating Light/Dark Striped Granite Main Plaza (`82m × 80m`, `pvdStripedGranite`)!
    this.addBox(82.0, 0.16, 80.0, this.mats.pvdStripedGranite, px, baseY + 0.02, pz, false, false, 16.0);

    // 2. Curved Semicircular Ceremonial Terrace projecting over lake + **11 Double-Sided Waving Flags** (`01`, `02`!)
    this.addMesh(new THREE.CylinderGeometry(16.0, 16.4, 0.48, 28, 1, false, 0, Math.PI), this.mats.pvdStripedGranite, px + 39.0, baseY + 0.18, pz, { ry: Math.PI / 2 });
    const makeDoubleFlagMat = (base: THREE.Material) => {
      const m = base.clone();
      m.side = THREE.DoubleSide;
      this.localMats.push(m);
      return m;
    };
    const vnFlagDS = makeDoubleFlagMat(this.mats.flagRedVN);
    const cyanFlagDS = makeDoubleFlagMat(this.mats.ledCyan);
    const amberFlagDS = makeDoubleFlagMat(this.mats.ledAmber);
    const magFlagDS = makeDoubleFlagMat(this.mats.ledMagenta);
    for (let i = -5; i <= 5; i++) {
      const isCenter = i === 0;
      const poleH = isCenter ? 16.2 : 9.8;
      const fz = pz + i * 3.8;
      const fx = px + 38.5;
      this.addMesh(new THREE.CylinderGeometry(0.08, 0.14, poleH, 8), this.mats.tthnWhiteConcrete, fx, baseY + 0.42 + poleH * 0.5, fz);
      this.addMesh(new THREE.SphereGeometry(0.18, 6, 5), this.mats.goldLacquer, fx, baseY + 0.48 + poleH, fz, { noGTAO: true });
      // `Quảng Trường PVD` flags — double-sided flags projecting cleanly perpendicular to `X` view axis!
      const flagMat = isCenter ? vnFlagDS : Math.abs(i) % 3 === 1 ? cyanFlagDS : Math.abs(i) % 3 === 2 ? amberFlagDS : magFlagDS;
      this.addMesh(
        new THREE.PlaneGeometry(isCenter ? 3.8 : 1.9, isCenter ? 2.4 : 1.25),
        flagMat,
        fx,
        baseY + 0.42 + poleH - (isCenter ? 1.25 : 0.72),
        fz + (isCenter ? 1.92 : 0.96),
        { ry: Math.PI / 2, noGTAO: true }
      );
    }

    // 3. Concentric White-Granite Circular Wave Gardens on West Side of PVD Boulevard (`03`!)
    for (const [gx, gz, r] of [
      [58, 266, 9.5],
      [58, 286, 11.5],
      [58, 306, 9.5]
    ] as [number, number, number][]) {
      this.addMesh(new THREE.RingGeometry(r - 2.0, r, 24), this.mats.sidewalkPaver, gx, baseY + 0.05, gz, { rx: -Math.PI / 2 });
      this.addMesh(new THREE.CircleGeometry(r - 2.1, 24), this.mats.cityParkLawn, gx, baseY + 0.06, gz, { rx: -Math.PI / 2 });
    }

    // 4. `Hồ Điều Hòa Nghĩa Chánh` (`(+176, +2.6, +278)`) + Causeway + **`Ø18m` Circular Island Pavilion (`Đảo Tròn`, `04`!)**
    this.addMesh(new THREE.BoxGeometry(64.0, 0.25, 88.0), this.mats.lakeWater, 179.0, 2.65, 278.0, { noGTAO: true });
    // Stone lake embankment parapet
    this.addBox(66.0, 0.85, 0.8, this.mats.stoneEmbankment, 179.0, 3.05, 234.0, true, false, 4.0);
    this.addBox(66.0, 0.85, 0.8, this.mats.stoneEmbankment, 179.0, 3.05, 322.0, true, false, 4.0);
    this.addBox(0.8, 0.85, 88.0, this.mats.stoneEmbankment, 211.5, 3.05, 278.0, true, false, 4.0);
    // Circular `Ø18m` Island Pavilion (`Đảo Tròn`) with central dark water oculus & sweeping white granite deck
    this.addMesh(new THREE.CylinderGeometry(9.0, 9.4, 0.85, 28), this.mats.pvdStripedGranite, 184.0, 2.95, 258.0);
    this.addMesh(new THREE.CylinderGeometry(2.3, 2.3, 0.9, 20), this.mats.lakeWater, 184.0, 2.96, 258.0, { noGTAO: true });
    this.addMesh(new THREE.TorusGeometry(9.0, 0.16, 6, 28), this.mats.ledWarmWhite, 184.0, 3.45, 258.0, { rx: Math.PI / 2, noGTAO: true });
    // Bridge causeway linking island to east lake promenade
    this.addBox(22.0, 0.35, 3.6, this.mats.pvdStripedGranite, 198.0, 3.2, 258.0, false, false, 4.0);
  }

  // =========================================================================
  // `TRUNG TÂM HỘI NGHỊ & TRIỂN LÃM TỈNH` (2025 Icon — **3-Pointed Sa Huỳnh Earring Skylight!** `10`–`12`)
  // =========================================================================
  private buildTrungTamHoiNghi2025(): void {
    const cx = 212.0;
    const cz = 392.0;
    const baseY = 3.2;
    const w = 60.0;
    const d = 48.0;
    const h = 15.5;

    // Stepped granite ceremonial forecourt + open modernist colonnade block
    this.addBox(w + 16, 0.32, d + 16, this.mats.pvdStripedGranite, cx, baseY + 0.16, cz, false, false, 12.0);
    // Recessed dark bronze-glass curtain core
    this.addBox(w - 8.5, h - 1.4, d - 8.5, this.mats.tthnDarkGlass, cx, baseY + (h - 1.4) * 0.5, cz, true, true, 6.0, true);
    // Cantilevered crisp white flat roof slab + louver crown
    this.addBox(w, 1.8, d, this.mats.tthnWhiteConcrete, cx, baseY + h - 0.5, cz, false, true, 6.0);

    // Continuous double-height white precast colonnade pillars around all 4 facades (`11`)!
    const colGeo = new THREE.CylinderGeometry(0.46, 0.5, h - 1.4, 10);
    for (let px = cx - w * 0.5 + 2.0; px <= cx + w * 0.5 - 1.9; px += 4.6) {
      this.addMesh(colGeo, this.mats.tthnWhiteConcrete, px, baseY + (h - 1.4) * 0.5, cz - d * 0.5 + 1.2);
      this.addMesh(colGeo, this.mats.tthnWhiteConcrete, px, baseY + (h - 1.4) * 0.5, cz + d * 0.5 - 1.2);
    }
    for (let pz = cz - d * 0.5 + 5.8; pz <= cz + d * 0.5 - 5.7; pz += 4.6) {
      this.addMesh(colGeo, this.mats.tthnWhiteConcrete, cx - w * 0.5 + 1.2, baseY + (h - 1.4) * 0.5, pz);
      this.addMesh(colGeo, this.mats.tthnWhiteConcrete, cx + w * 0.5 - 1.2, baseY + (h - 1.4) * 0.5, pz);
    }

    // **Signature 3-Pointed Sa Huỳnh Earring Glass Skylight Atrium** (`khuyên tai ba mấu Sa Huỳnh`, `12`!)
    this.addMesh(new THREE.CylinderGeometry(11.5, 12.2, 1.8, 24), this.mats.tthnWhiteConcrete, cx, baseY + h + 0.9, cz, { sx: 1.35, sz: 0.78 });
    this.addMesh(new THREE.SphereGeometry(9.6, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), this.mats.domeGlassBlue, cx, baseY + h + 1.2, cz, {
      sx: 1.32,
      sy: 0.36,
      sz: 0.74,
      noGTAO: true
    });
    // 3 iconic sculptural earring prongs projecting skyward from the glass dome rim
    for (let p = 0; p < 3; p++) {
      const a = (p / 3) * Math.PI * 2 - Math.PI * 0.5;
      this.addMesh(new THREE.ConeGeometry(1.4, 3.8, 5), this.mats.tthnWhiteConcrete, cx + Math.cos(a) * 11.2, baseY + h + 2.6, cz + Math.sin(a) * 7.8, {
        rz: Math.cos(a) * -0.45,
        rx: Math.sin(a) * 0.45
      });
    }
  }

  /** Helper: renders crisp architectural text signboard canvas material for skyline icons */
  private makeSignMat(text: string, bg: string, fg: string, border?: string, w = 512, h = 112): THREE.MeshStandardMaterial {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      if (border) {
        ctx.strokeStyle = border;
        ctx.lineWidth = 8;
        ctx.strokeRect(4, 4, w - 8, h - 8);
      }
      ctx.fillStyle = fg;
      ctx.font = `900 ${Math.round(h * 0.46)}px "Be Vietnam Pro", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, w * 0.5, h * 0.53);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, metalness: 0.1, side: THREE.DoubleSide });
    this.localMats.push(mat);
    return mat;
  }

  // =========================================================================
  // `BẢO TÀNG TỔNG HỢP` (`99 Lê Trung Đình`) + **TANK T-59 #377** + `THÀNH CỔ` (`13`–`18`)
  // =========================================================================
  private buildBaoTangAndThanhCo(): void {
    const cx = 82.0;
    const cz = 198.0;
    const baseY = 3.2;

    // Cream modernist 3-story museum building (`36m × 16m × 12.5m`) + brise-soleil ledges + recessed window grid + portico + signboard!
    this.addBox(36.0, 12.5, 16.0, this.mats.museumCreamWall, cx, baseY + 6.25, cz + 12.0, true, true, 4.5);
    this.addBox(37.4, 0.72, 17.4, this.mats.tthnWhiteConcrete, cx, baseY + 12.72, cz + 12.0, false, false, 4.0);
    for (const fy of [baseY + 4.4, baseY + 8.6]) {
      this.addBox(36.8, 0.45, 1.25, this.mats.tthnWhiteConcrete, cx, fy, cz + 3.6);
    }
    // Dark glass entrance portico + 2 rows of symmetrical dark recessed exhibition windows on north (-Z) & south (+Z) faces!
    this.addBox(10.8, 0.5, 3.8, this.mats.tthnWhiteConcrete, cx, baseY + 4.55, cz + 2.2);
    for (const sx of [-4.6, 4.6]) {
      this.addMesh(new THREE.CylinderGeometry(0.26, 0.3, 4.5, 8), this.mats.tthnWhiteConcrete, cx + sx, baseY + 2.25, cz + 1.0);
    }
    this.addBox(7.8, 3.6, 0.28, this.mats.tthnDarkGlass, cx, baseY + 1.8, cz + 3.92, false, false, 0, true);
    for (const wx of [-12.5, -6.5, 6.5, 12.5]) {
      for (const wy of [baseY + 2.4, baseY + 6.5, baseY + 10.6]) {
        this.addBox(3.6, 2.2, 0.24, this.mats.tthnDarkGlass, cx + wx, wy, cz + 3.92, false, false, 0, true);
        this.addBox(3.6, 2.2, 0.24, this.mats.tthnDarkGlass, cx + wx, wy, cz + 20.08, false, false, 0, true);
      }
    }
    // Crisp rooftop signboard **`BẢO TÀNG TỔNG HỢP`** raised cleanly above roof parapet (`+14.8m`, zero cornice clip!) facing north (`-Z`) & south (`+Z`)
    const musSign = this.makeSignMat('BẢO TÀNG TỔNG HỢP', '#6e2a26', '#facc15', '#e0b234');
    this.addMesh(new THREE.PlaneGeometry(14.5, 2.35), musSign, cx, baseY + 14.85, cz + 3.65, { ry: Math.PI, noGTAO: true });
    this.addMesh(new THREE.PlaneGeometry(14.5, 2.35), musSign, cx, baseY + 14.85, cz + 20.35, { noGTAO: true });

    // Front museum lawn & **Xe Tăng T-59 số hiệu 377** on dark-crimson plinth (`14`)!
    this.addBox(48.0, 0.1, 24.0, this.mats.cityParkLawn, cx, baseY + 0.05, cz - 8.0, false, false, 8.0);
    buildTankT59_377(this.group, this.mats, cx - 7.5, baseY, cz - 9.0, 0.25);
    this.colliders.push({ minX: cx - 12.0, maxX: cx - 3.0, minY: baseY, maxY: baseY + 4.0, minZ: cz - 12.5, maxZ: cz - 5.5 });
    // Champa Hanuman stone sculpture in museum courtyard (`17`)
    buildChampaHanuman(this.group, this.mats, cx + 11.5, baseY, cz - 8.0);
    this.colliders.push({ minX: cx + 9.8, maxX: cx + 13.2, minY: baseY, maxY: baseY + 3.5, minZ: cz - 9.8, maxZ: cz - 6.2 });

    // Adjacent `Thành Cổ Quảng Ngãi` green earthen moat rampart north-west of museum
    this.addBox(24.0, 2.2, 6.0, this.mats.cityParkLawn, cx - 34.0, baseY + 1.1, cz - 18.0, true, false, 6.0);
    this.addBox(24.0, 0.15, 5.5, this.mats.lakeWater, cx - 34.0, baseY + 0.04, cz - 24.5, false, false, 4.0, true);
  }

  // =========================================================================
  // DOWNTOWN SKYLINE ICONS (`Vincom Plaza`, `Cẩm Thành`, `Central Hotel`, `Bưu Điện`, `Ngã 5 Cũ`)
  // =========================================================================
  private buildDowntownSkylineIcons(): void {
    const baseY = 3.2;

    // 1. **`Vincom Plaza Quảng Ngãi` (`(+118, +3.2, +368)`)** — Neoclassical pilasters, arched windows, crimson sign + 3 mansard shophouse rows (`52`, `53`!)
    this.addBox(44.0, 21.0, 32.0, this.mats.vincomCream, 118, baseY + 10.5, 368, true, true, 6.0);
    this.addBox(45.6, 1.5, 33.6, this.mats.tthnWhiteConcrete, 118, baseY + 21.2, 368);
    // Double-height glazed bays + classical vertical pilasters on BOTH North (`-Z`) & South (`+Z`) facades
    for (const fz of [351.85, 384.15]) {
      for (const px of [-17.5, -9.0, 0.0, 9.0, 17.5]) {
        this.addBox(1.1, 20.6, 0.85, this.mats.tthnWhiteConcrete, 118 + px, baseY + 10.3, fz);
      }
      for (const wx of [-13.2, -4.5, 4.5, 13.2]) {
        this.addBox(6.2, 11.4, 0.28, this.mats.glassWindowLit, 118 + wx, baseY + 11.6, fz, false, false, 0, true);
        this.addBox(6.6, 3.8, 0.3, this.mats.tthnDarkGlass, 118 + wx, baseY + 2.4, fz, false, false, 0, true);
      }
    }
    for (const fx of [95.85, 140.15]) {
      for (const wz of [-9.5, 0.0, 9.5]) {
        this.addBox(0.3, 11.0, 6.0, this.mats.glassWindowLit, fx, baseY + 11.6, 368 + wz, false, false, 0, true);
      }
    }
    // Crisp rooftop crimson signage **`VINCOM PLAZA`** (`53`) — all 4 neoclassical glazed bays kept 100% unobstructed!
    const vinSign = this.makeSignMat('VINCOM PLAZA', '#c81e24', '#ffffff');
    this.addMesh(new THREE.PlaneGeometry(17.0, 3.0), vinSign, 118, baseY + 23.4, 351.9, { ry: Math.PI, noGTAO: true });
    this.addMesh(new THREE.PlaneGeometry(17.0, 3.0), vinSign, 118, baseY + 23.4, 384.1, { noGTAO: true });
    // Framed freestanding plaza digital billboard pillar placed cleanly west of Vincom (`X = 91.5`, clear of glass bays!)
    this.addBox(3.6, 5.2, 0.55, this.mats.domeSteelFrame, 91.5, baseY + 4.4, 351.8, true);
    this.addBox(3.1, 4.6, 0.62, this.mats.ledAmber, 91.5, baseY + 4.4, 351.8, false, false, 0, true);
    this.addBox(0.9, 1.9, 0.7, this.mats.domeSteelFrame, 91.5, baseY + 0.95, 351.8);

    // 3× European Neoclassical `Vincom Shophouse` rows w/ dark charcoal-slate mansard roofs (`#3E424A`) + windows
    for (const [sx, sz, sw, sd] of [
      [152, 364, 11, 30],
      [118, 396, 40, 11],
      [82, 364, 11, 28]
    ] as [number, number, number, number][]) {
      this.addBox(sw, 13.5, sd, this.mats.vincomCream, sx, baseY + 6.75, sz, true, false, 5.0);
      this.addBox(sw + 0.8, 3.2, sd + 0.8, this.mats.mansardSlate, sx, baseY + 15.1, sz, false, false, 4.0);
      this.addBox(sw - 1.2, 10.2, sd + 0.2, this.mats.glassWindowLit, sx, baseY + 7.2, sz, false, false, 0, true);
    }

    // 2. **`Khách Sạn Cẩm Thành` (7F crisp white stepped tower + ribbon windows + blue sign, `(+136, +3.2, +198)`, `54`!)**
    this.addBox(28.0, 7.2, 24.0, this.mats.tthnWhiteConcrete, 136, baseY + 3.6, 198, true, true, 5.0);
    this.addBox(24.0, 20.5, 20.0, this.mats.camThanhWhite, 136, baseY + 17.2, 198, false, true, 5.0);
    this.addBox(24.6, 0.7, 20.6, this.mats.tthnWhiteConcrete, 136, baseY + 27.6, 198);
    // Crisp 5-floor horizontal tinted blue glass window bands around ALL 4 sides of tower (`54`!)
    for (let fl = 0; fl < 5; fl++) {
      const fy = baseY + 9.8 + fl * 3.6;
      this.addBox(24.3, 1.85, 20.3, this.mats.tthnDarkGlass, 136, fy, 198, false, false, 0, true);
    }
    // Entrance canopy + glowing royal-blue rooftop sign **`CẨM THÀNH HOTEL`** on both N & S faces
    this.addBox(12.0, 0.5, 4.2, this.mats.tthnWhiteConcrete, 136, baseY + 4.4, 184.2);
    const ctSign = this.makeSignMat('CẨM THÀNH HOTEL', '#1e40af', '#ffffff', '#60a5fa');
    this.addMesh(new THREE.PlaneGeometry(14.5, 2.5), ctSign, 136, baseY + 29.1, 187.8, { ry: Math.PI, noGTAO: true });
    this.addMesh(new THREE.PlaneGeometry(14.5, 2.5), ctSign, 136, baseY + 29.1, 208.2, { noGTAO: true });

    // 3. **`Central Hotel Quảng Ngãi` (9F 4★ modern glass-curtain tower, `(-58, +3.2, +365)`)**
    this.addBox(34.0, 34.0, 24.0, this.mats.tthnWhiteConcrete, -58, baseY + 17.0, 365, true, true, 6.0);
    for (let fl = 0; fl < 8; fl++) {
      this.addBox(34.35, 2.2, 24.35, this.mats.glassWindowLit, -58, baseY + 5.8 + fl * 3.6, 365, false, false, 0, true);
    }
    const chSign = this.makeSignMat('CENTRAL HOTEL', '#0f172a', '#fbbf24', '#f59e0b');
    this.addMesh(new THREE.PlaneGeometry(15.0, 2.6), chSign, -58, baseY + 35.6, 353.0, { ry: Math.PI, noGTAO: true });

    // 4. **`Bưu Điện Tỉnh` (`(-20, +3.2, +218)`)** w/ arched cream colonnade, windows & crisp signage
    this.addBox(28.0, 14.5, 20.0, this.mats.tamQuanYellow, -20, baseY + 7.25, 218, true, false, 5.0);
    this.addBox(29.4, 1.5, 21.4, this.mats.tthnWhiteConcrete, -20, baseY + 14.8, 218);
    for (const fy of [baseY + 4.4, baseY + 9.8]) {
      this.addBox(28.3, 2.6, 20.3, this.mats.tthnDarkGlass, -20, fy, 218, false, false, 0, true);
    }
    const poSign = this.makeSignMat('BƯU ĐIỆN TỈNH', '#1d4ed8', '#facc15', '#ffffff');
    this.addMesh(new THREE.PlaneGeometry(13.5, 2.3), poSign, -20, baseY + 16.7, 208.0, { ry: Math.PI, noGTAO: true });

    // 5. **`Ngã 5 Cũ` Yellow French-Colonial Corner Shophouse (`(-42, +3.2, +318)`, `55`!)** w/ louvered shutters & balcony
    this.addBox(18.0, 9.2, 16.0, this.mats.colonialYellow, -42, baseY + 4.6, 318, true, false, 4.0);
    this.addBox(19.2, 1.8, 17.2, this.mats.tamQuanTerracotta, -42, baseY + 10.0, 318);
    this.addBox(18.3, 2.4, 16.3, this.mats.nghiMonSlate, -42, baseY + 6.4, 318, false, false, 0, true);
    this.addBox(18.5, 0.35, 16.5, this.mats.tthnWhiteConcrete, -42, baseY + 4.6, 318);
  }

  private buildNightCityLights(): void {
    // 6 strategic warm/cyan night floodlights (0 intensity daytime, dramatic glow at dusk & night!)
    const specs: [number, number, number, number][] = [
      [14, 15, 66, 0x00d4ff],     // Bán Cầu Ánh Sáng cyan glow
      [-40, 22, -18, 0xff8a3d],   // Cầu Trà Khúc 1 warm rings
      [115, 16, 285, 0xffe4b0],   // Quảng Trường Phạm Văn Đồng
      [118, 16, 344, 0xffcf88],   // Vincom Plaza facade
      [188, 62, -238, 0xffcf7a],  // Chùa Thiên Ấn summit
      [108, 60, -214, 0xffe1a8]   // Mộ Cụ Huỳnh Thúc Kháng
    ];
    for (const [lx, ly, lz, color] of specs) {
      const pt = new THREE.PointLight(color, 0, 120, 1.4);
      pt.position.set(lx, ly, lz);
      this.group.add(pt);
      this.nightLights.push(pt);
    }
  }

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
    const ledSet = new Set<THREE.Object3D>(this.domeLedRibs);
    let beforeStaticMeshes = 0;

    const collect = (obj: THREE.Object3D) => {
      const m = obj as THREE.Mesh;
      if (m.isMesh && m.geometry && m.material && !Array.isArray(m.material) && !ledSet.has(m)) {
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
      dynamicMeshes: this.domeLedRibs.length,
      shadowCasters
    };
  }

  private buildSpotMarkers(spots: CampusSpot[], discovered: Set<string>): void {
    for (const sp of spots) {
      const done = discovered.has(sp.id);
      const geo = new THREE.RingGeometry(0.55, 0.78, 32);
      const mat = new THREE.MeshBasicMaterial({
        color: done ? 0x22c55e : 0xf59e0b,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      this.ownedGeos.push(geo);
      this.localMats.push(mat);
      const ring = new THREE.Mesh(geo, mat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(sp.x, sp.y + 0.08, sp.z);
      ring.userData.noGTAO = true;
      this.group.add(ring);
      this.spotRings.set(sp.id, ring);
    }
    this.batchStats.dynamicMeshes += spots.length;
  }

  public markSpotDone(id: string): void {
    const r = this.spotRings.get(id);
    if (r) (r.material as THREE.MeshBasicMaterial).color.setHex(0x22c55e);
  }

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
    }
    return [rx, rz];
  }

  public queryGroundY(x: number, z: number, currentY: number): number {
    let bestY = 3.2;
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

    // Check smooth polyline bridge & winding mountain road ramps!
    for (const r of this.roadRamps) {
      const hwSq = r.halfWidth * r.halfWidth;
      for (let i = 0; i < r.pts.length - 1; i++) {
        const [ax, ay, az] = r.pts[i];
        const [bx, by, bz] = r.pts[i + 1];
        const vx = bx - ax;
        const vz = bz - az;
        const lenSq = vx * vx + vz * vz;
        if (lenSq < 0.001) continue;
        const t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / lenSq));
        const px = ax + vx * t;
        const pz = az + vz * t;
        const dSq = (x - px) * (x - px) + (z - pz) * (z - pz);
        if (dSq <= hwSq) {
          const fy = ay + (by - ay) * t;
          if (Math.abs(fy - currentY) < 9.0) {
            consider(fy);
          }
        }
      }
    }

    return bestY;
  }

  public update(_dt: number, elapsed: number, nightFactor: number, _playerPos?: THREE.Vector3): void {
    this.mats.update?.(elapsed);
    this.mats.setNightGlow(nightFactor);
    const intensity = nightFactor > 0.05 ? nightFactor * 240 : 0;
    for (const light of this.nightLights) {
      light.intensity = intensity;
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
    this.domeLedRibs = [];
    if (this.group.parent) {
      this.group.parent.remove(this.group);
    }
  }
}
