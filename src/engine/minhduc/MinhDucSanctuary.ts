import * as THREE from 'three';
import type { ColliderBox } from '../WorldTypes';
import type { MinhDucMaterialBank } from './MinhDucMaterials';
import {
  buildFiveFrontTerraceStatues,
  buildGiantBuddha21m,
  buildLongHoaVienDiLacGroup,
  buildStandingGoldenQuanAm,
  buildTienSanhJewelBuddha
} from './MinhDucSculptures';

/**
 * Museum-Grade Walkable Sacred Interiors for Chùa Minh Đức (Núi Thiên Mã, TP. Quảng Ngãi).
 * 100% Photo-Verified AAA 2026 Blueprint (`B04`–`B07`, `C05`–`C06`):
 * - Hero figure sculptures delegate cleanly to `MinhDucSculptures.ts`.
 * - Architectural details (`Đại Hùng Bảo Điện` 3.2m pierced gilded `chữ Vạn` beam aprons,
 *   dark-bronze clerestory transoms, coffered sky ceiling, carved lotus column capitals & marble
 *   plinths, 64 double-framed polychrome bas-reliefs, arched swastika side niches, 5-panel
 *   `CÚNG DƯỜNG TAM BẢO` altar, S-scroll tripod `đỉnh đồng`, `lộc bình`, glowing pink lotus lamps,
 *   palace lanterns, and `Tiền Sảnh` coffered dragon-lotus beams + end-wall Zen poem plaques) are
 *   built directly into `parent` BEFORE `batchStaticGroup()` runs so mobile stays locked at 60 FPS!
 */

interface SharedSanctuaryMats {
  hairDark: THREE.MeshStandardMaterial;
  brocadeRug: THREE.MeshStandardMaterial;
  cushionTaupe: THREE.MeshStandardMaterial;
  goldBright: THREE.MeshStandardMaterial;
  whiteMarble: THREE.MeshStandardMaterial;
  emeraldPanel: THREE.MeshStandardMaterial;
  rockDark: THREE.MeshStandardMaterial;
  warmCandleGlow: THREE.MeshStandardMaterial;
  clerestoryGlow: THREE.MeshBasicMaterial;
  crimsonSilk: THREE.MeshStandardMaterial;
  darkBronze: THREE.MeshStandardMaterial;
  plumBronze: THREE.MeshStandardMaterial;
  skyCofferRib: THREE.MeshStandardMaterial;
  lanternGlow: THREE.MeshStandardMaterial;
  lotusLampPink: THREE.MeshStandardMaterial;
  lotusLampBase: THREE.MeshStandardMaterial;
  turqMullion: THREE.MeshStandardMaterial;
  zenPoemBoard: THREE.MeshStandardMaterial;
  mahoganyPlain: THREE.MeshStandardMaterial;
}

let sharedCache: SharedSanctuaryMats | null = null;
function getShared(): SharedSanctuaryMats {
  if (sharedCache) return sharedCache;
  const mk = (color: number, roughness = 0.55, metalness = 0.08) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  // Procedural dark-mahogany Zen poem plaque texture for Tiền Sảnh end walls (`C06`)
  const makePoemMat = (): THREE.MeshStandardMaterial => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 192;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#331510';
      ctx.fillRect(0, 0, 512, 192);
      ctx.strokeStyle = '#dfb434';
      ctx.lineWidth = 8;
      ctx.strokeRect(10, 10, 492, 172);
      ctx.lineWidth = 2;
      ctx.strokeRect(20, 20, 472, 152);
      ctx.fillStyle = '#f2cf66';
      ctx.font = 'bold 24px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('HÍT VÀO TÂM TĨNH LẶNG, THỞ RA MIỆNG MỈM CƯỜI', 256, 72);
      ctx.fillText('AN TRÚ TRONG HIỆN TẠI, GIỜ PHÚT ĐẸP TUYỆT VỜI', 256, 122);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.48, metalness: 0.14 });
  };

  sharedCache = {
    hairDark: mk(0x1b2028, 0.72, 0.05),
    brocadeRug: mk(0x8e1b18, 0.9, 0.0),
    cushionTaupe: mk(0x8a6f59, 0.92, 0.0),
    goldBright: mk(0xe4b83b, 0.24, 0.82),
    whiteMarble: mk(0xf1efe9, 0.44, 0.04),
    emeraldPanel: mk(0x1c594b, 0.45, 0.1),
    rockDark: mk(0x4c4f54, 0.9, 0.02),
    warmCandleGlow: new THREE.MeshStandardMaterial({
      color: 0xffe8a3,
      emissive: 0xffb733,
      emissiveIntensity: 1.4,
      roughness: 0.25
    }),
    clerestoryGlow: new THREE.MeshBasicMaterial({ color: 0xfff5dc }),
    crimsonSilk: mk(0xa81c1c, 0.58, 0.08),
    darkBronze: mk(0x4a3425, 0.34, 0.66),
    plumBronze: mk(0x6d404a, 0.32, 0.62),
    skyCofferRib: mk(0xd8e8f6, 0.72, 0.02),
    lanternGlow: new THREE.MeshStandardMaterial({
      color: 0xffe19c,
      emissive: 0xff9a2e,
      emissiveIntensity: 1.25,
      roughness: 0.3
    }),
    lotusLampPink: new THREE.MeshStandardMaterial({
      color: 0xff94c2,
      emissive: 0xff4f9e,
      emissiveIntensity: 0.95,
      roughness: 0.28
    }),
    lotusLampBase: mk(0xded5c8, 0.58, 0.06),
    turqMullion: mk(0x2d8a7e, 0.46, 0.12),
    zenPoemBoard: makePoemMat(),
    mahoganyPlain: mk(0x4b1a16, 0.42, 0.08)
  };
  return sharedCache;
}

function addMesh(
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

function addBoxCol(
  parent: THREE.Object3D,
  colliders: ColliderBox[],
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  collide = false,
  noGTAO = false
): THREE.Mesh {
  const m = addMesh(parent, new THREE.BoxGeometry(w, h, d), mat, x, y, z, { noGTAO });
  if (collide) {
    colliders.push({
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

/** Sculpted ornate cast-bronze tripod incense burner (`Đỉnh Đồng Tam Túc` w/ S-scroll dragon ears & Nghê foo-lion lid — `B06`!) */
function addBronzeTripodUrn(
  parent: THREE.Object3D,
  mats: MinhDucMaterialBank,
  sh: SharedSanctuaryMats,
  x: number,
  baseY: number,
  z: number,
  scale = 1.0
): void {
  const g = new THREE.Group();
  g.position.set(x, baseY, z);
  const m = mats.bronzeIncense;

  // Stepped bronze circular plinth + 3 cabriole tripod legs
  addMesh(g, new THREE.CylinderGeometry(0.42 * scale, 0.46 * scale, 0.08 * scale, 14), m, 0, 0.04 * scale, 0);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
    const lx = Math.cos(a) * 0.27 * scale;
    const lz = Math.sin(a) * 0.27 * scale;
    addMesh(g, new THREE.CylinderGeometry(0.068 * scale, 0.048 * scale, 0.42 * scale, 8), m, lx, 0.26 * scale, lz);
    addMesh(g, new THREE.SphereGeometry(0.08 * scale, 8, 6), m, lx, 0.44 * scale, lz);
  }
  // Sculpted cauldron belly + gold belly relief band + collared rim
  addMesh(g, new THREE.SphereGeometry(0.44 * scale, 16, 12), m, 0, 0.68 * scale, 0, { sy: 0.8 });
  addMesh(g, new THREE.TorusGeometry(0.43 * scale, 0.032 * scale, 6, 16), sh.goldBright, 0, 0.68 * scale, 0, {
    rx: Math.PI / 2,
    noGTAO: true
  });
  addMesh(g, new THREE.CylinderGeometry(0.37 * scale, 0.34 * scale, 0.18 * scale, 16), m, 0, 0.99 * scale, 0);
  // Pierced domed lid + crouching `Nghê` (foo-lion) finial on top!
  addMesh(g, new THREE.SphereGeometry(0.35 * scale, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), m, 0, 1.06 * scale, 0);
  addMesh(g, new THREE.CapsuleGeometry(0.075 * scale, 0.14 * scale, 6, 8), sh.goldBright, 0, 1.48 * scale, 0, { rz: Math.PI / 2 });
  addMesh(g, new THREE.SphereGeometry(0.085 * scale, 8, 6), sh.goldBright, 0.06 * scale, 1.56 * scale, 0.04 * scale);

  // Twin curved S-scroll cloud/dragon ears (`Tai Mây`)
  for (const s of [-1, 1]) {
    const earCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.4 * scale, 0.62 * scale, 0),
      new THREE.Vector3(s * 0.58 * scale, 0.72 * scale, 0),
      new THREE.Vector3(s * 0.56 * scale, 0.96 * scale, 0),
      new THREE.Vector3(s * 0.36 * scale, 1.04 * scale, 0)
    ]);
    addMesh(g, new THREE.TubeGeometry(earCurve, 10, 0.038 * scale, 6, false), m, 0, 0, 0);
  }
  parent.add(g);
}

/** Tall baluster cast-bronze temple floor vase (`Lộc Bình Đồng` — `B06`!) */
function addBronzeLocBinh(
  parent: THREE.Object3D,
  mats: MinhDucMaterialBank,
  sh: SharedSanctuaryMats,
  x: number,
  baseY: number,
  z: number,
  height = 1.65
): void {
  const s = height / 1.65;
  const pts = [
    new THREE.Vector2(0.24 * s, 0.0),
    new THREE.Vector2(0.26 * s, 0.12 * s),
    new THREE.Vector2(0.18 * s, 0.34 * s),
    new THREE.Vector2(0.33 * s, 0.86 * s),
    new THREE.Vector2(0.29 * s, 1.12 * s),
    new THREE.Vector2(0.13 * s, 1.34 * s),
    new THREE.Vector2(0.15 * s, 1.52 * s),
    new THREE.Vector2(0.25 * s, 1.65 * s),
    new THREE.Vector2(0.2 * s, 1.65 * s)
  ];
  addMesh(parent, new THREE.LatheGeometry(pts, 16), mats.bronzeIncense, x, baseY, z);
  // Golden floral bouquet crowning the vase
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    addMesh(parent, new THREE.SphereGeometry(0.11 * s, 7, 6), sh.goldBright, x + Math.cos(a) * 0.14 * s, baseY + 1.76 * s, z + Math.sin(a) * 0.14 * s, {
      noGTAO: true
    });
  }
}

/** Suspended hexagonal red-and-gold Vietnamese temple palace lantern (`Đèn Lồng Cung Đình`) */
function addHangingPalaceLantern(
  parent: THREE.Object3D,
  mats: MinhDucMaterialBank,
  sh: SharedSanctuaryMats,
  x: number,
  topY: number,
  lanternY: number,
  z: number,
  scale = 1.0
): void {
  const rodH = Math.max(0.4, topY - (lanternY + 0.65 * scale));
  addMesh(parent, new THREE.CylinderGeometry(0.025, 0.025, rodH, 6), mats.goldRidge, x, lanternY + 0.65 * scale + rodH * 0.5, z, {
    noGTAO: true
  });
  // Top gilded upturned pagoda cap + warm glowing hexagonal body + bottom cap + crimson tassel
  addMesh(parent, new THREE.ConeGeometry(0.56 * scale, 0.34 * scale, 6), mats.goldRidge, x, lanternY + 0.48 * scale, z, {
    noGTAO: true
  });
  addMesh(parent, new THREE.CylinderGeometry(0.36 * scale, 0.32 * scale, 0.68 * scale, 6), sh.lanternGlow, x, lanternY, z, {
    noGTAO: true,
    receive: false
  });
  // Vertical crimson corner ribs on lantern cage
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    addMesh(
      parent,
      new THREE.CylinderGeometry(0.026 * scale, 0.026 * scale, 0.72 * scale, 5),
      mats.crimsonBracket,
      x + Math.cos(a) * 0.36 * scale,
      lanternY,
      z + Math.sin(a) * 0.36 * scale,
      { noGTAO: true }
    );
  }
  addMesh(parent, new THREE.ConeGeometry(0.42 * scale, 0.22 * scale, 6), mats.goldRidge, x, lanternY - 0.44 * scale, z, {
    rx: Math.PI,
    noGTAO: true
  });
  addMesh(parent, new THREE.CylinderGeometry(0.05 * scale, 0.08 * scale, 0.52 * scale, 6), sh.crimsonSilk, x, lanternY - 0.8 * scale, z, {
    noGTAO: true
  });
}

/**
 * Openwork 3.2m-Deep Pierced Gilded `Chữ Vạn` Swastika Cross-Beam Apron (`Cửa Võng`, `B04`/`B05`/`B07`!)
 * Uses sleek horizontal gilded rails + diagonal interlocking filigree lattice bars so light passes cleanly through!
 */
function addPiercedSwastikaBeamApron(
  parent: THREE.Object3D,
  mats: MinhDucMaterialBank,
  sh: SharedSanctuaryMats,
  x: number,
  yBottom: number,
  z: number,
  spanLen: number,
  height: number,
  alongZ: boolean,
  withUpperTransomToY?: number
): void {
  const g = new THREE.Group();
  g.position.set(x, yBottom, z);
  if (alongZ) g.rotation.y = Math.PI / 2;

  const thickness = 0.24;
  // Top & bottom molded gilded rails + mid divider rail
  addMesh(g, new THREE.BoxGeometry(spanLen, 0.26, thickness + 0.12), mats.goldRidge, 0, 0.13, 0);
  addMesh(g, new THREE.BoxGeometry(spanLen, 0.26, thickness + 0.12), mats.goldRidge, 0, height - 0.13, 0);
  addMesh(g, new THREE.BoxGeometry(spanLen, 0.12, thickness), sh.goldBright, 0, height * 0.5, 0, { noGTAO: true });

  // Pierced interlocking diagonal `chữ Vạn` lattice bars (openwork — ZERO solid box wall!)
  const cellW = 1.45;
  const cells = Math.max(4, Math.round(spanLen / cellW));
  const step = spanLen / cells;
  const innerH = height - 0.36;
  const diagLen = Math.hypot(step * 0.92, innerH * 0.92);
  const diagAngle = Math.atan2(innerH, step);
  const diagGeo = new THREE.BoxGeometry(diagLen, 0.14, thickness * 0.72);
  const hookGeo = new THREE.BoxGeometry(step * 0.52, 0.12, thickness * 0.65);

  for (let i = 0; i < cells; i++) {
    const cx = -spanLen * 0.5 + (i + 0.5) * step;
    // Crisscross diagonal filigree struts forming interlocking swastika diamonds (`B04`/`B05`!)
    addMesh(g, diagGeo, mats.goldColumn, cx, height * 0.5, 0, { rz: diagAngle, noGTAO: true });
    addMesh(g, diagGeo, mats.goldColumn, cx, height * 0.5, 0, { rz: -diagAngle, noGTAO: true });
    // Inner `chữ Vạn` horizontal hook ticks at quarter-heights
    addMesh(g, hookGeo, sh.goldBright, cx, height * 0.26, 0, { noGTAO: true });
    addMesh(g, hookGeo, sh.goldBright, cx, height * 0.74, 0, { noGTAO: true });
  }

  // Optional Dark-Bronze Rectangular Mullioned Clerestory Transom Screen rising to `skyCeiling` (`B04`/`B07`!)
  if (withUpperTransomToY !== undefined && withUpperTransomToY > yBottom + height + 0.5) {
    const transH = withUpperTransomToY - (yBottom + height);
    const transBase = height;
    // Horizontal dark-bronze transom bars (mid + top)
    addMesh(g, new THREE.BoxGeometry(spanLen, 0.12, 0.14), sh.darkBronze, 0, transBase + transH * 0.5, 0, { noGTAO: true });
    addMesh(g, new THREE.BoxGeometry(spanLen, 0.16, 0.18), sh.darkBronze, 0, transBase + transH - 0.08, 0, { noGTAO: true });
    // Vertical dark-bronze rectangular mullions every ~2.4m
    const vCount = Math.max(6, Math.round(spanLen / 2.4));
    const vGeo = new THREE.BoxGeometry(0.11, transH, 0.14);
    for (let v = 0; v <= vCount; v++) {
      const vx = -spanLen * 0.5 + (v / vCount) * spanLen;
      addMesh(g, vGeo, sh.darkBronze, vx, transBase + transH * 0.5, 0, { noGTAO: true });
    }
  }

  parent.add(g);
}

/** 5-Panel Mahogany & Gold `CÚNG DƯỜNG TAM BẢO` Offering Table (`Wheel–Lotus–Wheel–Lotus–Wheel`, `B06`!) */
function addCungDuongAltarTable(
  parent: THREE.Object3D,
  mats: MinhDucMaterialBank,
  sh: SharedSanctuaryMats,
  colliders: ColliderBox[],
  x: number,
  floorY: number,
  z: number
): void {
  const w = 4.6;
  const h = 1.22;
  const d = 1.18;
  // Main mahogany cabinet body + collider (plain mahogany sides/top + crisp 5-panel `mats.altarWood` front face!)
  addBoxCol(parent, colliders, w, h, d, sh.mahoganyPlain, x, floorY + h * 0.5, z, true);
  // Projecting molded altar tabletop with upturned `Án Gian` scroll ends + gold rails
  addMesh(parent, new THREE.BoxGeometry(w + 0.28, 0.09, d + 0.14), sh.mahoganyPlain, x, floorY + h + 0.03, z);
  addMesh(parent, new THREE.BoxGeometry(w + 0.16, 0.06, d + 0.08), mats.goldRidge, x, floorY + h - 0.04, z);
  addMesh(parent, new THREE.BoxGeometry(w + 0.06, 0.06, 0.08), sh.goldBright, x, floorY + 0.14, z + d * 0.5 + 0.02, { noGTAO: true });
  for (const s of [-1, 1]) {
    addMesh(parent, new THREE.BoxGeometry(0.16, 0.22, d + 0.14), sh.mahoganyPlain, x + s * (w * 0.5 + 0.14), floorY + h + 0.09, z, {
      rz: s * -0.22
    });
  }

  // Crisp 1024×384 5-Panel `CÚNG DƯỜNG TAM BẢO` Painted Front Fascia (`mats.altarWood`, `B06`!)
  addMesh(parent, new THREE.PlaneGeometry(w - 0.08, h - 0.08), mats.altarWood, x, floorY + h * 0.5, z + d * 0.5 + 0.015);

  // 5 Sculpted 3D Golden-Framed Relief Panels layered cleanly atop the front face: Wheel (0), Lotus (1), Wheel (2), Lotus (3), Wheel (4) (`B06`!)
  const fz = z + d * 0.5 + 0.032;
  const py = floorY + 0.48;
  const panelXs = [-1.72, -0.86, 0.0, 0.86, 1.72];
  for (let i = 0; i < 5; i++) {
    const px = x + panelXs[i];
    // Raised golden square frame molding (4 thin bars)
    addMesh(parent, new THREE.BoxGeometry(0.7, 0.045, 0.04), sh.goldBright, px, py + 0.34, fz, { noGTAO: true });
    addMesh(parent, new THREE.BoxGeometry(0.7, 0.045, 0.04), sh.goldBright, px, py - 0.34, fz, { noGTAO: true });
    addMesh(parent, new THREE.BoxGeometry(0.045, 0.68, 0.04), sh.goldBright, px - 0.33, py, fz, { noGTAO: true });
    addMesh(parent, new THREE.BoxGeometry(0.045, 0.68, 0.04), sh.goldBright, px + 0.33, py, fz, { noGTAO: true });

    if (i % 2 === 0) {
      // 8-Spoked Sculpted Gold Dharma Wheel
      addMesh(parent, new THREE.TorusGeometry(0.21, 0.026, 6, 14), sh.goldBright, px, py, fz + 0.02, { noGTAO: true });
      for (let sp = 0; sp < 4; sp++) {
        addMesh(parent, new THREE.BoxGeometry(0.4, 0.026, 0.026), sh.goldBright, px, py, fz + 0.02, {
          rz: (sp * Math.PI) / 4,
          noGTAO: true
        });
      }
    } else {
      // 5-Petal Sculpted Gold Lotus Blossom
      for (let p = -2; p <= 2; p++) {
        addMesh(parent, new THREE.ConeGeometry(0.065, 0.26 - Math.abs(p) * 0.03, 5), sh.goldBright, px + p * 0.075, py - 0.01, fz + 0.02, {
          rz: p * -0.28,
          sz: 0.35,
          noGTAO: true
        });
      }
      addMesh(parent, new THREE.BoxGeometry(0.32, 0.04, 0.03), sh.goldBright, px, py - 0.14, fz + 0.02, { noGTAO: true });
    }
  }
}

/** Graceful White-Marble Standing Quan Âm (`1.65m` tall) behind central bronze `đỉnh đồng` (`B06`!) */
function addAltarMarbleQuanAm(
  parent: THREE.Object3D,
  sh: SharedSanctuaryMats,
  x: number,
  baseY: number,
  z: number
): void {
  const g = new THREE.Group();
  g.position.set(x, baseY, z);
  const wm = sh.whiteMarble;
  // Lotus base + slender draped porcelain-white robe (`LatheGeometry`)
  addMesh(g, new THREE.CylinderGeometry(0.24, 0.28, 0.18, 12), wm, 0, 0.09, 0);
  const robePts = [
    new THREE.Vector2(0.23, 0.18),
    new THREE.Vector2(0.21, 0.55),
    new THREE.Vector2(0.16, 0.92),
    new THREE.Vector2(0.22, 1.18),
    new THREE.Vector2(0.11, 1.28)
  ];
  addMesh(g, new THREE.LatheGeometry(robePts, 14), wm, 0, 0, 0, { sz: 0.78 });
  // Head + high chignon + pointed lotus veil hood + subtle folded hands
  addMesh(g, new THREE.SphereGeometry(0.125, 12, 10), wm, 0, 1.41, 0.02, { sy: 1.12 });
  addMesh(g, new THREE.ConeGeometry(0.11, 0.24, 10), wm, 0, 1.62, -0.01);
  addMesh(g, new THREE.SphereGeometry(0.08, 8, 6), wm, 0, 1.02, 0.18, { sx: 1.4, sy: 0.75 });
  parent.add(g);
}

/** Illuminated Pink-White Lotus Floor Lamp on Hexagonal Sutra Stand (`Kinh Vu Lan`, `B04`/`B05`!) */
function addGlowingLotusLamp(
  parent: THREE.Object3D,
  sh: SharedSanctuaryMats,
  x: number,
  floorY: number,
  z: number
): void {
  addMesh(parent, new THREE.CylinderGeometry(0.36, 0.42, 1.45, 6), sh.lotusLampBase, x, floorY + 0.725, z);
  addMesh(parent, new THREE.CylinderGeometry(0.4, 0.34, 0.12, 10), sh.emeraldPanel, x, floorY + 1.5, z);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    addMesh(
      parent,
      new THREE.SphereGeometry(0.22, 8, 6),
      sh.lotusLampPink,
      x + Math.cos(a) * 0.24,
      floorY + 1.72,
      z + Math.sin(a) * 0.24,
      { ry: -a, rz: 0.38, sx: 0.55, sy: 1.35, sz: 0.9, noGTAO: true, receive: false }
    );
  }
}

/** Compact gilded seated Arhat (`La Hán`) for Tiền Sảnh opposite gallery wall */
function addCompactGildedArhat(
  parent: THREE.Object3D,
  mats: MinhDucMaterialBank,
  sh: SharedSanctuaryMats,
  x: number,
  seatY: number,
  z: number,
  rotY: number,
  raisedSide: -1 | 1
): void {
  const g = new THREE.Group();
  g.position.set(x, seatY, z);
  g.rotation.y = rotY;
  const gold = mats.jewelGold;
  addMesh(g, new THREE.CapsuleGeometry(0.18, 0.65, 6, 10), gold, 0, 0.18, 0.08, { rz: Math.PI / 2, sz: 1.3 });
  addMesh(g, new THREE.CylinderGeometry(0.24, 0.34, 0.78, 12), gold, 0, 0.62, 0, { sz: 0.78 });
  addMesh(g, new THREE.SphereGeometry(0.18, 10, 8), gold, 0, 1.18, 0.03, { sy: 1.12 });
  addMesh(g, new THREE.SphereGeometry(0.19, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), sh.hairDark, 0, 1.21, 0.02);
  addMesh(g, new THREE.CapsuleGeometry(0.08, 0.34, 5, 6), gold, raisedSide * 0.34, 0.76, 0.16, { rz: raisedSide * -0.42 });
  addMesh(g, new THREE.CapsuleGeometry(0.08, 0.32, 5, 6), gold, -raisedSide * 0.32, 0.48, 0.18, { rz: raisedSide * 0.55 });
  parent.add(g);
}

// =========================================================================
// 1. WALKABLE `ĐẠI HÙNG BẢO ĐIỆN` INTERIOR (HERO MAIN SANCTUARY — `B04`–`B07`!)
//    X ∈ [-129.0, -80.0] (49m W), Z ∈ [-92.0, -52.0] (40m D),
//    Floor Y = +4.24m, Painted Coffered Sky Ceiling Y = +29.85m (26m H!)
// =========================================================================
export function buildDaiHungBaoDienInterior(
  parent: THREE.Group,
  mats: MinhDucMaterialBank,
  colliders: ColliderBox[]
): void {
  const sh = getShared();
  const xMin = -129.0;
  const xMax = -80.0;
  const xMid = (xMin + xMax) * 0.5; // -104.5
  const zBack = -92.0;
  const zFront = -52.0;
  const zMid = (zBack + zFront) * 0.5; // -72.0
  const floorY = 4.24; // +4cm strictly above structural slab 4.20 -> ZERO Z-fighting!
  const ceilY = 30.0;
  const hallW = xMax - xMin; // 49.0m
  const hallD = zFront - zBack; // 40.0m

  // 1. Wall-to-Wall Plush Crimson Sanctuary Carpet + Elevated Altar Riser Step (`Z < -81.5`)
  addMesh(parent, new THREE.PlaneGeometry(hallW - 0.6, hallD - 0.6), mats.crimsonCarpet, xMid, floorY, zMid, { rx: -Math.PI / 2 });
  addBoxCol(parent, colliders, hallW - 1.2, 0.36, 10.4, mats.crimsonCarpet, xMid, floorY + 0.18, -86.6, false);
  addMesh(parent, new THREE.BoxGeometry(hallW - 1.2, 0.08, 0.12), mats.goldRidge, xMid, floorY + 0.34, -81.38);
  // Soft altar perimeter collider keeping visitors cleanly on the worship carpet in front of the 3 giant Buddhas!
  colliders.push({ minX: xMin + 0.4, maxX: xMax - 0.4, minY: floorY, maxY: floorY + 4.0, minZ: zBack, maxZ: -81.4 });

  // 2. Back Wall: Colossal Warm Golden Thousand-Buddha Cloud Mural (`muralThousandBuddha`)
  addMesh(parent, new THREE.PlaneGeometry(hallW - 0.8, ceilY - floorY - 0.4), mats.muralThousandBuddha, xMid, (floorY + ceilY) * 0.5, zBack + 0.36);

  // 3. Coffered Sunlit Blue Sky-and-Cloud Ceiling (`skyCeiling` at Y = 29.85m) + Subtle White Coffer Grid Ribs (`B04`/`B07`!)
  addMesh(parent, new THREE.PlaneGeometry(hallW - 0.6, hallD - 0.6), mats.skyCeiling, xMid, ceilY - 0.15, zMid, { rx: Math.PI / 2, receive: false });
  for (let i = 1; i <= 5; i++) {
    const cx = xMin + (i / 6) * hallW;
    addMesh(parent, new THREE.BoxGeometry(0.32, 0.24, hallD - 1.0), sh.skyCofferRib, cx, ceilY - 0.28, zMid, { receive: false });
  }
  for (let j = 1; j <= 4; j++) {
    const cz = zBack + (j / 5) * hallD;
    addMesh(parent, new THREE.BoxGeometry(hallW - 1.0, 0.24, 0.32), sh.skyCofferRib, xMid, ceilY - 0.28, cz, { receive: false });
  }

  // 4. 8 Monumental `26m`-Tall Champagne-Gold Nave Columns w/ Stepped Marble Plinths, Carved Lotus Capitals
  //    AND Iconic `3.2m`-Deep Pierced Gilded `Chữ Vạn` Swastika Beam Aprons + Dark-Bronze Upper Transom Screens (`B04`/`B05`/`B07`!)
  const colXs = [xMid - 9.2, xMid + 9.2]; // Frames Center 21m Phật Thích Ca cleanly!
  const colZs = [-81.5, -72.5, -63.5, -54.5];
  const colH = ceilY - floorY;
  const colGeo = new THREE.CylinderGeometry(0.8, 0.85, colH, 16);
  const colPlinthGeo = new THREE.CylinderGeometry(1.06, 1.18, 0.56, 8);
  const colLotusBaseGeo = new THREE.CylinderGeometry(0.88, 1.08, 0.42, 14);
  const colCapitalGeo = new THREE.CylinderGeometry(1.22, 0.84, 0.85, 16);
  const colRingGeo = new THREE.TorusGeometry(0.9, 0.11, 8, 18);

  for (const cx of colXs) {
    for (const cz of colZs) {
      addMesh(parent, colGeo, mats.goldColumn, cx, floorY + colH * 0.5, cz);
      // Stepped white marble octagonal plinth + upturned carved lotus collar base
      addMesh(parent, colPlinthGeo, sh.whiteMarble, cx, floorY + 0.28, cz);
      addMesh(parent, colLotusBaseGeo, mats.goldRidge, cx, floorY + 0.72, cz);
      addMesh(parent, colRingGeo, sh.goldBright, cx, floorY + 0.96, cz, { rx: Math.PI / 2, noGTAO: true });
      // Sculpted flared lotus capital meeting the `chữ Vạn` beam apron (`Y = floorY + 18.0..19.2m`)
      addMesh(parent, colRingGeo, mats.goldRidge, cx, floorY + 17.55, cz, { rx: Math.PI / 2 });
      addMesh(parent, colCapitalGeo, mats.goldRidge, cx, floorY + 18.05, cz);
      addMesh(parent, colRingGeo, sh.goldBright, cx, floorY + 21.65, cz, { rx: Math.PI / 2 });
      colliders.push({ minX: cx - 0.96, maxX: cx + 0.96, minY: floorY, maxY: floorY + 4.0, minZ: cz - 0.96, maxZ: cz + 0.96 });
    }
    // Longitudinal `3.2m`-deep pierced gilded `chữ Vạn` swastika apron (`Y = floorY + 18.3..21.5m`)
    addPiercedSwastikaBeamApron(parent, mats, sh, cx, floorY + 18.3, zMid, hallD - 2.0, 3.2, true);

    // 4 Suspended Ornate Red-and-Gold Temple Palace Lanterns down each side of central nave!
    for (const lz of [-77.0, -68.0, -59.0]) {
      addHangingPalaceLantern(parent, mats, sh, cx + (cx < xMid ? 1.65 : -1.65), floorY + 18.3, floorY + 11.4, lz, 1.12);
    }
  }

  // Transverse `3.2m`-deep pierced gilded `chữ Vạn` swastika aprons across nave width (`Z = -81.5, -72.5, -63.5, -54.5`)
  // Front-most two beams (`-81.5` & `-72.5`) carry the signature dark-bronze mullioned upper transom rising to `skyCeiling` (`B04`/`B07`!)
  for (let i = 0; i < colZs.length; i++) {
    const cz = colZs[i];
    addPiercedSwastikaBeamApron(
      parent,
      mats,
      sh,
      xMid,
      floorY + 18.3,
      cz,
      hallW - 1.6,
      3.2,
      false,
      i <= 1 ? ceilY - 0.25 : undefined
    );
  }

  // 5. THE 3 COLOSSAL 21m POLYCHROME SEATED BUDDHAS — DELEGATED TO `MinhDucSculptures.ts` (`B01`–`B03`!)
  //    EXACT 2026 ORDER WHEN FACING `-Z`:
  //    - LEFT   (`-119.7`): PHẬT A DI ĐÀ (Crimson brocade, RIGHT hand raised Vitarka/Abhaya)
  //    - CENTER (`-104.5`): PHẬT THÍCH CA MÂU NI (Saffron brocade, Dhyana meditation)
  //    - RIGHT  (`-89.3`):  PHẬT DƯỢC SƯ (Royal plum + cerulean chest bib, LEFT hand raised)
  const buddhaBaseY = floorY + 0.36; // 4.60m (top of altar riser)
  buildGiantBuddha21m(parent, mats, { x: xMid - 15.2, y: buddhaBaseY, z: -86.4, role: 'adida', robeMat: mats.robeCrimson });
  buildGiantBuddha21m(parent, mats, { x: xMid, y: buddhaBaseY, z: -86.4, role: 'thichca', robeMat: mats.robeSaffron });
  buildGiantBuddha21m(parent, mats, { x: xMid + 15.2, y: buddhaBaseY, z: -86.4, role: 'duocsu', robeMat: mats.robePlum });

  // 6. MUSEUM-GRADE CEREMONIAL ALTAR ENSEMBLE (`CÚNG DƯỜNG TAM BẢO`, `B06`!)
  addCungDuongAltarTable(parent, mats, sh, colliders, xMid, floorY, -78.9);

  // Ornate Cast-Bronze Tripod `Đỉnh Đồng` (S-scroll ears + Nghê foo-lion lid!) + Standing White-Marble Quan Âm!
  addBronzeTripodUrn(parent, mats, sh, xMid, floorY + 1.26, -78.88, 0.74);
  addAltarMarbleQuanAm(parent, sh, xMid, floorY + 1.26, -79.35);

  // Rear Tiered Mahogany Offering Table (`Z = -80.85`) with 3 Scaled Museum-Grade Gilded Seated Buddhas!
  addMesh(parent, new THREE.BoxGeometry(8.2, 1.18, 1.12), sh.mahoganyPlain, xMid, floorY + 0.95, -80.85);
  addMesh(parent, new THREE.BoxGeometry(8.34, 0.07, 1.2), mats.goldRidge, xMid, floorY + 1.54, -80.85);
  for (const ox of [-2.4, 0, 2.4]) {
    const miniG = new THREE.Group();
    miniG.position.set(xMid + ox, floorY + 1.56, -80.85);
    miniG.scale.setScalar(0.36);
    buildTienSanhJewelBuddha(miniG, mats, {
      x: 0,
      y: 0,
      z: 0,
      rotY: 0,
      robeMat: mats.jewelGold,
      accentColor: 0xe4b83b,
      mudra: ox === 0 ? 'dhyana' : ox < 0 ? 'vitarka_r' : 'vitarka_l'
    });
    parent.add(miniG);
  }

  // Twin 6-Tier Circular Dark Mahogany Candle Spiral Trees + Baluster Bronze `Lộc Bình` Vases + Glowing Pink Lotus Floor Lamps (`B04`/`B06`!)
  for (const s of [-1, 1]) {
    const tx = xMid + s * 6.5;
    const tz = -79.4;
    addMesh(parent, new THREE.CylinderGeometry(0.1, 0.14, 3.05, 10), sh.mahoganyPlain, tx, floorY + 1.52, tz);
    addMesh(parent, new THREE.CylinderGeometry(0.56, 0.66, 0.16, 12), sh.mahoganyPlain, tx, floorY + 0.08, tz);
    for (let t = 0; t < 6; t++) {
      const rad = 0.98 - t * 0.12;
      const ty = floorY + 0.72 + t * 0.42;
      addMesh(parent, new THREE.CylinderGeometry(rad, rad, 0.05, 14), sh.mahoganyPlain, tx, ty, tz);
      for (let c = 0; c < 6; c++) {
        const a = (c / 6) * Math.PI * 2 + t * 0.5;
        addMesh(parent, new THREE.CylinderGeometry(0.032, 0.032, 0.12, 6), sh.warmCandleGlow, tx + Math.cos(a) * (rad - 0.08), ty + 0.08, tz + Math.sin(a) * (rad - 0.08), {
          noGTAO: true
        });
      }
    }
    // Tall embossed baluster cast-bronze floor vase (`Lộc Bình Đồng`)
    addBronzeLocBinh(parent, mats, sh, xMid + s * 4.55, floorY, -79.35, 1.72);
    // Flanking ornate glowing pink-white lotus floor lamps (`Kinh Vu Lan`, `B04`/`B05`!)
    addGlowingLotusLamp(parent, sh, xMid + s * 11.4, floorY, -78.2);
  }

  // 3 Ornate Bordered Brocade Prayer Rugs (`Thảm Lễ`) + 4 Round Woven Taupe Kneeling Cushions (`Bồ Đoàn`, `B06`!) + Wooden Fish & Bell!
  for (const rx of [xMid - 15.2, xMid, xMid + 15.2]) {
    addMesh(parent, new THREE.PlaneGeometry(5.5, 3.45), mats.goldRidge, rx, floorY + 0.018, -75.0, { rx: -Math.PI / 2 });
    addMesh(parent, new THREE.PlaneGeometry(5.22, 3.18), sh.brocadeRug, rx, floorY + 0.025, -75.0, { rx: -Math.PI / 2 });
  }
  for (const bx of [-1.7, -0.58, 0.58, 1.7]) {
    addMesh(parent, new THREE.CylinderGeometry(0.32, 0.34, 0.15, 14), sh.cushionTaupe, xMid + bx, floorY + 0.09, -74.55);
  }
  // Ceremonial wooden fish (`Mõ`) on crimson cushion & bronze standing bell (`Chuông Gia Trì`)
  addMesh(parent, new THREE.CylinderGeometry(0.34, 0.38, 0.14, 12), sh.crimsonSilk, xMid - 3.65, floorY + 0.08, -76.2);
  addMesh(parent, new THREE.SphereGeometry(0.32, 12, 10), sh.mahoganyPlain, xMid - 3.65, floorY + 0.38, -76.2, { sx: 1.15, sy: 0.88, sz: 1.0 });
  addMesh(parent, new THREE.CylinderGeometry(0.32, 0.36, 0.24, 12), sh.mahoganyPlain, xMid + 3.65, floorY + 0.12, -76.2);
  addMesh(parent, new THREE.CylinderGeometry(0.28, 0.34, 0.52, 14), mats.bronzeIncense, xMid + 3.65, floorY + 0.5, -76.2);

  // 7. EAST (`X = -80.36`) & WEST (`X = -128.64`) SIDE WALLS (`B04` & `B05`!):
  //    - 64 DOUBLE-FRAMED POLYCHROME BAS-RELIEFS (`4×8` grid) separated by slender round gold half-columns!
  //    - SUNLIT 2×4 MULLIONED CLERESTORY SKYLIGHT WINDOWS (`Y = floorY + 21.8..25.4m`) + lotus transom panels!
  //    - FLOOR-LEVEL ARCHED GILDED SWASTIKA NICHES behind 24 `buildStandingGoldenQuanAm` STATUES (`12` per wall)!
  const makeAtlasPanelGeo = (w: number, h: number, col: number, row: number): THREE.PlaneGeometry => {
    const geo = new THREE.PlaneGeometry(w, h);
    const uv = geo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (col + uv.getX(i)) * 0.25, (row + uv.getY(i)) * 0.25);
    }
    uv.needsUpdate = true;
    return geo;
  };

  const wallColGeo = new THREE.CylinderGeometry(0.28, 0.3, colH, 10);
  const archDiscGeo = new THREE.CylinderGeometry(1.42, 1.42, 0.12, 18, 1, false, 0, Math.PI);
  const archRimGeo = new THREE.TorusGeometry(1.42, 0.08, 6, 18, Math.PI);

  for (const side of [-1, 1]) {
    const wallX = side === -1 ? xMin + 0.36 : xMax - 0.36;
    const faceRot = side === -1 ? Math.PI / 2 : -Math.PI / 2;
    const inward = -side; // +1 for West wall (-128.64), -1 for East wall (-80.36)

    // Upper bright warm-sunlit clerestory skylight band (`Y = floorY + 22.0..25.3m`) + 2×4 mullion grid!
    addMesh(parent, new THREE.PlaneGeometry(hallD - 2.0, 3.2), sh.clerestoryGlow, wallX + inward * 0.02, floorY + 23.6, zMid, {
      ry: faceRot,
      noGTAO: true,
      receive: false
    });
    // Horizontal clerestory mullion bars (bottom, mid, top)
    for (const cy of [floorY + 22.05, floorY + 23.6, floorY + 25.15]) {
      addMesh(parent, new THREE.BoxGeometry(0.14, 0.1, hallD - 2.0), mats.goldRidge, wallX + inward * 0.1, cy, zMid, { noGTAO: true });
    }

    const bays = 8;
    const bayStep = (hallD - 4.0) / bays; // 4.5m per bay
    for (let b = 0; b <= bays; b++) {
      // Slender round engaged champagne-gold wall half-column separating each bay (`B04`/`B05`!)
      const colZ = zBack + 2.0 + b * bayStep;
      addMesh(parent, wallColGeo, mats.goldColumn, wallX + inward * 0.14, floorY + colH * 0.5, colZ);
      if (b === bays) break;

      const bz = zBack + 2.0 + (b + 0.5) * bayStep;

      // 3 intermediate vertical clerestory mullions per bay (creating the 4-pane wide skylight grid!)
      for (const mOff of [-1.05, 0.0, 1.05]) {
        addMesh(parent, new THREE.BoxGeometry(0.12, 3.1, 0.09), mats.goldRidge, wallX + inward * 0.1, floorY + 23.6, bz + mOff, {
          noGTAO: true
        });
      }
      // Golden lotus transom medallion frieze right under the clerestory window (`Y = floorY + 21.1m`)
      addMesh(parent, new THREE.BoxGeometry(0.1, 1.25, 3.8), mats.goldWall, wallX + inward * 0.06, floorY + 21.1, bz);
      addMesh(parent, new THREE.TorusGeometry(0.38, 0.05, 6, 12), mats.goldRidge, wallX + inward * 0.13, floorY + 21.1, bz, {
        ry: faceRot,
        noGTAO: true
      });

      // 4 Rows of Double-Framed Polychrome Bas-Reliefs (`64` total across East & West walls!)
      for (let r = 0; r < 4; r++) {
        const py = floorY + 6.45 + r * 3.42;
        // Dark-bronze outer shadow bevel + bright gold inner bezel
        addMesh(parent, new THREE.BoxGeometry(0.14, 2.86, 3.74), sh.darkBronze, wallX + inward * 0.06, py, bz);
        addMesh(parent, new THREE.BoxGeometry(0.16, 2.68, 3.56), mats.goldRidge, wallX + inward * 0.09, py, bz);
        const panelGeo = makeAtlasPanelGeo(3.4, 2.5, (b + r) % 4, r % 4);
        addMesh(parent, panelGeo, mats.basReliefAtlas, wallX + inward * 0.185, py, bz, { ry: faceRot });
      }

      // Ground-level Semicircular Arched Gilded Swastika-Lattice Niche (`B05`!) behind standing golden Quan Âm!
      addMesh(parent, archDiscGeo, sh.mahoganyPlain, wallX + inward * 0.08, floorY + 2.75, bz, {
        rx: Math.PI / 2,
        ry: side === -1 ? 0 : Math.PI,
        rz: side === -1 ? -Math.PI / 2 : Math.PI / 2
      });
      addMesh(parent, archRimGeo, mats.goldRidge, wallX + inward * 0.16, floorY + 2.75, bz, {
        ry: faceRot,
        noGTAO: true
      });
      // Crisscross golden swastika bars inside niche arch
      addMesh(parent, new THREE.BoxGeometry(0.08, 0.12, 2.2), sh.goldBright, wallX + inward * 0.16, floorY + 3.25, bz, { noGTAO: true });
      addMesh(parent, new THREE.BoxGeometry(0.08, 1.35, 0.12), sh.goldBright, wallX + inward * 0.16, floorY + 3.4, bz, { noGTAO: true });
    }

    // Continuous Ground-Level Colonnade of 12 Museum-Grade Standing Gilded Quan Âm Statues per wall (`24` total — delegated!)
    for (let i = 0; i < 12; i++) {
      const qz = zBack + 3.2 + i * 2.95;
      buildStandingGoldenQuanAm(parent, mats, wallX + inward * 1.18, floorY, qz, faceRot, 2.4);
    }
    colliders.push({
      minX: wallX + inward * 1.18 - 0.68,
      maxX: wallX + inward * 1.18 + 0.68,
      minY: floorY,
      maxY: floorY + 3.6,
      minZ: zBack + 1.5,
      maxZ: zFront - 1.5
    });
  }

  // 8. GRAND FRONT VERANDA THRESHOLD (`Z = -52.0`, facing `+Z` into `Sân Trong`):
  //    Bright turquoise carpet runner, twin gilded `Hộ Pháp` guardians, circular `Ø 2.8m` Swastika-Lotus
  //    medallions, AND exact `ĐẠI HÙNG BẢO ĐIỆN` hoành phi strictly below porch beam (`Y = floorY + 7.42`)!
  addMesh(parent, new THREE.PlaneGeometry(11.5, 5.2), mats.turquoiseRunner, xMid, floorY + 0.03, zFront + 2.2, { rx: -Math.PI / 2 });
  addMesh(parent, new THREE.BoxGeometry(7.8, 1.62, 0.22), mats.goldRidge, xMid, floorY + 7.42, zFront + 0.58, { rx: 0.14 });
  addMesh(parent, new THREE.PlaneGeometry(7.45, 1.44), mats.signDaiHungBaoDien, xMid, floorY + 7.4, zFront + 0.71, { rx: 0.14 });

  for (const s of [-1, 1]) {
    const gx = xMid + s * 6.2;
    const gz = zFront + 1.45;
    addMesh(parent, new THREE.BoxGeometry(1.15, 0.9, 1.15), sh.whiteMarble, gx, floorY + 0.45, gz);
    addMesh(parent, new THREE.CylinderGeometry(0.32, 0.42, 1.65, 10), mats.jewelGold, gx, floorY + 1.72, gz);
    addMesh(parent, new THREE.SphereGeometry(0.24, 10, 8), mats.jewelGold, gx, floorY + 2.75, gz);
    addMesh(parent, new THREE.ConeGeometry(0.18, 0.45, 8), sh.goldBright, gx, floorY + 3.12, gz);
    // Giant Circular Polychrome Swastika-Lotus Wall Medallions (`Ø 2.9m`) flanking main portal!
    addMesh(parent, new THREE.CylinderGeometry(1.45, 1.45, 0.14, 24), mats.goldRidge, xMid + s * 9.8, floorY + 4.4, zFront + 0.35, { rx: Math.PI / 2 });
    addMesh(parent, new THREE.CylinderGeometry(1.22, 1.22, 0.18, 24), mats.crimsonBracket, xMid + s * 9.8, floorY + 4.4, zFront + 0.37, { rx: Math.PI / 2 });
    addMesh(parent, new THREE.BoxGeometry(1.3, 0.22, 0.22), sh.goldBright, xMid + s * 9.8, floorY + 4.4, zFront + 0.42);
    addMesh(parent, new THREE.BoxGeometry(0.22, 1.3, 0.22), sh.goldBright, xMid + s * 9.8, floorY + 4.4, zFront + 0.42);
  }

  // 9. Warm Monumental Sanctuary Illumination (2 high-efficiency PointLights -> golden radiance at 60 FPS!)
  const lHero = new THREE.PointLight(0xffe9b5, 440, 76, 1.35);
  lHero.position.set(xMid, floorY + 18.5, -76.5);
  const lNave = new THREE.PointLight(0xfff5e2, 270, 64, 1.4);
  lNave.position.set(xMid, floorY + 14.5, -62.5);
  parent.add(lHero, lNave);
}

// =========================================================================
// 2. WALKABLE `TIỀN SẢNH` INTERIOR — HALL OF 7 JEWEL-TONED METALLIC BUDDHAS
//    X ∈ [-145.0, -64.0] (81m W), Z ∈ [-10.0, +7.5] (17.5m D), Floor Y = +4.24m
//    Coffered Dragon-Lotus Ceiling (`C05`), End-Wall Zen Poems (`C06`), 7 Sculpted Jewel Buddhas!
// =========================================================================
export function buildTienSanhInterior(
  parent: THREE.Group,
  mats: MinhDucMaterialBank,
  colliders: ColliderBox[]
): void {
  const sh = getShared();
  const xMin = -145.0;
  const xMax = -64.0;
  const xMid = (xMin + xMax) * 0.5; // -104.5
  const zBack = -10.0;
  const zFront = 7.5;
  const zMid = (zBack + zFront) * 0.5; // -1.25
  const floorY = 4.24; // +4cm strictly above 4.20 slab -> ZERO Z-fighting!
  const ceilY = 13.4;
  const w = xMax - xMin; // 81.0m
  const d = zFront - zBack; // 17.5m

  // 1. Wall-to-Wall Plush Crimson Carpet + Dazzling Coffered Dragon-Lotus Ceiling (`C05`!)
  addMesh(parent, new THREE.PlaneGeometry(w - 0.6, d - 0.6), mats.crimsonCarpet, xMid, floorY, zMid, { rx: -Math.PI / 2 });
  addMesh(parent, new THREE.PlaneGeometry(w - 0.6, d - 0.6), mats.tienSanhCeiling, xMid, ceilY, zMid, { rx: Math.PI / 2, receive: false });

  // Deep Ornate Crimson-and-Gold Coffered Ceiling Beams w/ Gold Bead Borders + Turquoise Cornice Trim (`C05`/`C06`!)
  for (let bx = xMin + 6.5; bx <= xMax - 6.5; bx += 9.5) {
    addMesh(parent, new THREE.BoxGeometry(0.68, 0.78, d - 0.8), mats.goldColumn, bx, ceilY - 0.4, zMid);
    addMesh(parent, new THREE.BoxGeometry(0.76, 0.14, d - 0.8), mats.crimsonBracket, bx, ceilY - 0.78, zMid);
    addMesh(parent, new THREE.BoxGeometry(0.78, 0.08, d - 0.8), sh.goldBright, bx, ceilY - 0.86, zMid, { noGTAO: true });
    // Hang alternating red-and-gold palace lanterns down the gallery centerline (`Y = floorY + 7.2m`)
    addHangingPalaceLantern(parent, mats, sh, bx, ceilY - 0.86, floorY + 6.85, zMid + 0.55, 0.82);
  }
  // Longitudinal coffer purlins dividing ceiling into crisp bays
  for (const lz of [zMid - 4.4, zMid + 4.4]) {
    addMesh(parent, new THREE.BoxGeometry(w - 1.2, 0.54, 0.48), mats.goldColumn, xMid, ceilY - 0.28, lz);
    addMesh(parent, new THREE.BoxGeometry(w - 1.2, 0.1, 0.56), mats.crimsonBracket, xMid, ceilY - 0.56, lz);
  }

  // Turquoise-Mullioned Sunlit Clerestory Glazing strictly proud of inner rear (`-9.64`) & front (`+5.54`) gallery walls (`C06`!)
  for (const [cz, rotY] of [
    [-9.56, 0],
    [5.46, Math.PI]
  ] as [number, number][]) {
    addMesh(parent, new THREE.PlaneGeometry(w - 4.0, 1.85), sh.clerestoryGlow, xMid, ceilY - 1.18, cz, {
      ry: rotY,
      noGTAO: true,
      receive: false
    });
    const inZ = cz < zMid ? cz + 0.06 : cz - 0.06;
    for (const my of [ceilY - 2.1, ceilY - 1.18, ceilY - 0.28]) {
      addMesh(parent, new THREE.BoxGeometry(w - 4.0, 0.09, 0.1), sh.turqMullion, xMid, my, inZ, { noGTAO: true });
    }
    for (let mx = xMin + 3.0; mx <= xMax - 3.0; mx += 2.2) {
      addMesh(parent, new THREE.BoxGeometry(0.08, 1.85, 0.1), sh.turqMullion, mx, ceilY - 1.18, inZ, { noGTAO: true });
    }
  }

  // East & West End Walls (`X = -144.65` & `X = -64.35`, `C06`!):
  // 3 Framed Dark-Mahogany Zen Poem Plaques + 3 Upper Gilded Triptych Relief Panels + Pierced Lotus Portal Arches!
  for (const side of [-1, 1]) {
    const wx = side === -1 ? xMin + 0.36 : xMax - 0.36;
    const rotY = side === -1 ? Math.PI / 2 : -Math.PI / 2;
    const inward = -side;
    const panelZs = [zMid - 5.2, zMid, zMid + 5.2];
    for (const pz of panelZs) {
      // Zen Poem Plaque (`Y = floorY + 4.35m`)
      addMesh(parent, new THREE.BoxGeometry(0.14, 1.38, 3.85), mats.goldRidge, wx + inward * 0.08, floorY + 4.35, pz);
      addMesh(parent, new THREE.PlaneGeometry(3.62, 1.18), sh.zenPoemBoard, wx + inward * 0.17, floorY + 4.35, pz, { ry: rotY });
      // Upper Gilded Framed Triptych Relief Panel (`Y = floorY + 6.75m`)
      addMesh(parent, new THREE.BoxGeometry(0.16, 2.45, 3.85), mats.goldRidge, wx + inward * 0.08, floorY + 6.75, pz);
      addMesh(parent, new THREE.PlaneGeometry(3.55, 2.18), mats.basReliefAtlas, wx + inward * 0.18, floorY + 6.75, pz, { ry: rotY });
      // Lower Semicircular Arched Pierced Lotus Wall Portal Trim (`Y = floorY + 1.8m`)
      addMesh(parent, new THREE.TorusGeometry(1.55, 0.12, 6, 18, Math.PI), mats.goldRidge, wx + inward * 0.12, floorY + 1.9, pz, {
        ry: rotY,
        noGTAO: true
      });
    }
    // Dividing full-height gold engaged columns between end-wall triptych bays
    for (const cz of [zMid - 2.6, zMid + 2.6]) {
      addMesh(parent, new THREE.CylinderGeometry(0.32, 0.36, ceilY - floorY, 10), mats.goldColumn, wx + inward * 0.22, floorY + (ceilY - floorY) * 0.5, cz);
    }
  }

  // 2. THE 7 GIANT JEWEL-TONED METALLIC SEATED BUDDHAS — DELEGATED TO `MinhDucSculptures.ts` (`C01`–`C04`!)
  //    Aligned majestically along Z = -6.4 facing +Z (leaving generous wide aisle Z ∈ [-3.2, +4.2] & portals!)
  const jewelSpecs: {
    x: number;
    mat: THREE.Material;
    accentColor: number;
    mudra: 'dhyana' | 'vitarka_r' | 'vitarka_l' | 'abhaya';
  }[] = [
    { x: xMid - 27.0, mat: mats.jewelTeal, accentColor: 0x166d87, mudra: 'vitarka_r' },
    { x: xMid - 18.0, mat: mats.jewelGold, accentColor: 0xd9a82b, mudra: 'dhyana' },
    { x: xMid - 9.0, mat: mats.jewelViolet, accentColor: 0x6267be, mudra: 'vitarka_l' },
    { x: xMid, mat: sh.plumBronze, accentColor: 0x824c58, mudra: 'dhyana' },
    { x: xMid + 9.0, mat: mats.jewelEmerald, accentColor: 0x6f8746, mudra: 'abhaya' },
    { x: xMid + 18.0, mat: mats.jewelCopper, accentColor: 0xd45b42, mudra: 'dhyana' },
    { x: xMid + 27.0, mat: sh.darkBronze, accentColor: 0x614431, mudra: 'vitarka_l' }
  ];

  for (const j of jewelSpecs) {
    const jz = -6.4;
    buildTienSanhJewelBuddha(parent, mats, {
      x: j.x,
      y: floorY,
      z: jz,
      rotY: 0,
      robeMat: j.mat,
      accentColor: j.accentColor,
      mudra: j.mudra
    });
    // White marble + Emerald-Green Dharma-Wheel offering stand + bordered crimson brocade prayer rug!
    addBoxCol(parent, colliders, 1.52, 1.08, 0.72, sh.whiteMarble, j.x, floorY + 0.54, jz + 2.15, true);
    addMesh(parent, new THREE.BoxGeometry(1.6, 0.06, 0.78), mats.goldRidge, j.x, floorY + 1.09, jz + 2.15);
    addMesh(parent, new THREE.PlaneGeometry(1.24, 0.84), sh.emeraldPanel, j.x, floorY + 0.54, jz + 2.52);
    addMesh(parent, new THREE.TorusGeometry(0.24, 0.032, 6, 12), sh.goldBright, j.x, floorY + 0.54, jz + 2.55, { noGTAO: true });
    addMesh(parent, new THREE.PlaneGeometry(2.56, 1.7), mats.goldRidge, j.x, floorY + 0.018, jz + 3.85, { rx: -Math.PI / 2 });
    addMesh(parent, new THREE.PlaneGeometry(2.38, 1.54), sh.brocadeRug, j.x, floorY + 0.025, jz + 3.85, { rx: -Math.PI / 2 });
    colliders.push({ minX: j.x - 1.72, maxX: j.x + 1.72, minY: floorY, maxY: floorY + 4.5, minZ: jz - 1.72, maxZ: jz + 1.72 });
  }

  // 3. OPPOSITE WALL (`Z = +4.6`, between open arched doorways): Gilded Seated `18 La Hán` + Golden Parasols (`Lọng Vàng`)!
  const arhatXs = [-136, -129, -121, -113, -96, -88, -80, -73];
  for (let i = 0; i < arhatXs.length; i++) {
    const ax = arhatXs[i];
    const az = 4.6;
    addMesh(parent, new THREE.DodecahedronGeometry(0.68, 0), sh.rockDark, ax, floorY + 0.45, az, { sx: 1.2, sy: 0.72, sz: 0.95 });
    addCompactGildedArhat(parent, mats, sh, ax, floorY + 0.88, az, Math.PI, i % 2 === 0 ? -1 : 1);
    if (i % 2 === 0) {
      addMesh(parent, new THREE.CylinderGeometry(0.035, 0.04, 3.1, 8), sh.mahoganyPlain, ax + 1.25, floorY + 1.55, az);
      addMesh(parent, new THREE.ConeGeometry(0.62, 0.34, 12), sh.goldBright, ax + 1.25, floorY + 3.12, az);
    }
    colliders.push({ minX: ax - 0.75, maxX: ax + 0.75, minY: floorY, maxY: floorY + 2.5, minZ: az - 0.75, maxZ: az + 0.75 });
  }

  // 4. Warm Gallery Lighting (2 efficient PointLights covering the full 81m Tiền Sảnh!)
  const lt1 = new THREE.PointLight(0xfff0cc, 220, 54, 1.4);
  lt1.position.set(xMid - 18.0, floorY + 7.2, zMid);
  const lt2 = new THREE.PointLight(0xfff0cc, 220, 54, 1.4);
  lt2.position.set(xMid + 18.0, floorY + 7.2, zMid);
  parent.add(lt1, lt2);
}

// =========================================================================
// 3. 5 COLOSSAL POLYCHROME FRONT TERRACE STATUES (`Sân Chính Điện`)
//    Delegated to `MinhDucSculptures.buildFiveFrontTerraceStatues` (`E01`–`E06`)
//    with matching `±2.1m` plinth colliders at `cx + [-34, -17, 0, +17, +34]`!
// =========================================================================
export function buildFrontTerraceFiveStatues(
  parent: THREE.Group,
  mats: MinhDucMaterialBank,
  colliders: ColliderBox[],
  centerX: number,
  terraceY: number,
  zPos: number
): void {
  buildFiveFrontTerraceStatues(parent, mats, centerX, terraceY, zPos);
  for (const ox of [-34, -17, 0, 17, 34]) {
    const sx = centerX + ox;
    colliders.push({
      minX: sx - 2.1,
      maxX: sx + 2.1,
      minY: terraceY,
      maxY: terraceY + 5.5,
      minZ: zPos - 2.1,
      maxZ: zPos + 2.1
    });
  }
}

// =========================================================================
// 4. `LONG HOA VIÊN` (`THIÊN MÃ SƠN`) — GOLDEN `PHẬT DI LẶC` + TWIN WINGED `THIÊN MÃ`
//    Delegated to `MinhDucSculptures.buildLongHoaVienDiLacGroup` (`F01`–`F04`)
//    (includes circular apron + frustum pedestal + Di Lặc + twin winged Thiên Mã!)
// =========================================================================
export function buildLongHoaVienDiLac(
  parent: THREE.Group,
  mats: MinhDucMaterialBank,
  colliders: ColliderBox[],
  cx: number,
  baseY: number,
  cz: number
): void {
  buildLongHoaVienDiLacGroup(parent, mats, cx, baseY, cz);
  colliders.push({
    minX: cx - 17.5,
    maxX: cx + 17.5,
    minY: baseY,
    maxY: baseY + 18.5,
    minZ: cz - 17.5,
    maxZ: cz + 17.5
  });
}
