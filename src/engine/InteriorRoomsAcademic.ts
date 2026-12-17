import * as THREE from 'three';
import { MaterialBank } from './PbrMaterials';
import type { ColliderBox } from './CampusBuilder';

/**
 * Hyper-Accurate 2024–2026 Walkable Academic Rooms for Trường THPT Số 1 Tư Nghĩa.
 *
 * Called inside `CampusBuilder.build()` strictly BEFORE `batchStaticScene()` so EVERY
 * static mesh created here is automatically merged by `mergeGeometries` (maintaining
 * locked 60 FPS with `castShadow = false` on interior furniture & micro-props).
 *
 * Includes:
 * 1. `upgradeClass12A08MicroDetails` — Dãy C 1F Far-West (`Lớp 12A08 – K43`)
 * 2. `buildChemBioLab`              — 1F Stage Block Left (`Phòng Thí Nghiệm Hóa – Sinh`)
 * 3. `buildComputerLabViTinh1`      — 2F Stage Block Left (`Phòng Tin Học VI TÍNH 1`)
 * 4. `buildLibraryAndStacks`        — 2F Stage Block Right (`Thư Viện Trường & Kho Sách`)
 * 5. `buildTraditionalRoom50Yr`     — 3F Khu Hiệu Bộ (`Phòng Truyền Thống 50 Năm` w/ 3D Campus Sa Bàn!)
 */

interface SharedInteriorMats {
  sandWall: THREE.MeshStandardMaterial;
  crimsonAccent: THREE.MeshStandardMaterial;
  cabinetGrey: THREE.MeshStandardMaterial;
  matteBlack: THREE.MeshStandardMaterial;
  whitePlastic: THREE.MeshStandardMaterial;
  beigeVintage: THREE.MeshStandardMaterial;
  tubeGlow: THREE.MeshStandardMaterial;
  winGlow: THREE.MeshBasicMaterial;
  tealCurtain: THREE.MeshStandardMaterial;
  blueTray: THREE.MeshStandardMaterial;
  glassFluidBlue: THREE.MeshStandardMaterial;
  glassFluidAmber: THREE.MeshStandardMaterial;
  goldCup: THREE.MeshStandardMaterial;
  redVelvet: THREE.MeshStandardMaterial;
  bookColors: THREE.MeshStandardMaterial[];
  flowerYellow: THREE.MeshStandardMaterial;
  flowerPink: THREE.MeshStandardMaterial;
  leafGreen: THREE.MeshStandardMaterial;
  velvetMaroon: THREE.MeshStandardMaterial;
  miniGrass: THREE.MeshStandardMaterial;
  miniWater: THREE.MeshStandardMaterial;
}

let sharedMatsCache: SharedInteriorMats | null = null;
function getSharedMats(): SharedInteriorMats {
  if (sharedMatsCache) return sharedMatsCache;
  const mk = (color: number, roughness = 0.65, metalness = 0.04) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  sharedMatsCache = {
    sandWall: mk(0xc8bc9e, 0.88, 0.0),
    crimsonAccent: mk(0xb5121b, 0.42, 0.06),
    cabinetGrey: mk(0x9fa5a6, 0.48, 0.32),
    matteBlack: mk(0x1f242b, 0.56, 0.16),
    whitePlastic: mk(0xf2f5f7, 0.46, 0.04),
    beigeVintage: mk(0xd8d2c2, 0.68, 0.05),
    tubeGlow: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfffef2,
      emissiveIntensity: 0.95,
      roughness: 0.2
    }),
    winGlow: new THREE.MeshBasicMaterial({ color: 0xeefbff }),
    tealCurtain: mk(0x4b9aa8, 0.86, 0.0),
    blueTray: mk(0x1e78d6, 0.42, 0.05),
    glassFluidBlue: new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.72,
      roughness: 0.15
    }),
    glassFluidAmber: new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.75,
      roughness: 0.15
    }),
    goldCup: mk(0xd4a437, 0.26, 0.82),
    redVelvet: mk(0xa8131d, 0.88, 0.0),
    bookColors: [
      mk(0xdc2626, 0.72),
      mk(0x2563eb, 0.72),
      mk(0x16a34a, 0.72),
      mk(0xeab308, 0.72),
      mk(0x9333ea, 0.72),
      mk(0xf97316, 0.72)
    ],
    flowerYellow: mk(0xfacc15, 0.62),
    flowerPink: mk(0xf43f5e, 0.62),
    leafGreen: mk(0x2e7d32, 0.72),
    velvetMaroon: mk(0x631118, 0.86),
    miniGrass: mk(0x4d9c4b, 0.86),
    miniWater: mk(0x22a7e0, 0.22, 0.15)
  };
  return sharedMatsCache;
}

function box(
  scene: THREE.Scene,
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
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = false;
  m.receiveShadow = true;
  if (noGTAO) m.userData.noGTAO = true;
  scene.add(m);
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

function plane(
  scene: THREE.Scene,
  w: number,
  h: number,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  rotY = 0,
  noGTAO = false
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(x, y, z);
  m.rotation.y = rotY;
  m.castShadow = false;
  m.receiveShadow = true;
  if (noGTAO) m.userData.noGTAO = true;
  scene.add(m);
  return m;
}

/** 20L translucent blue drinking-water dispenser jug on chrome wire floor stand + cups */
function addWaterJugDispenser(
  scene: THREE.Scene,
  mats: MaterialBank,
  sh: SharedInteriorMats,
  x: number,
  floorY: number,
  z: number
): void {
  // Chrome wire 4-leg stand (y = 0..0.46)
  for (const sx of [-0.14, 0.14]) {
    for (const sz of [-0.14, 0.14]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.46, 6), mats.chromeMetal);
      leg.position.set(x + sx, floorY + 0.23, z + sz);
      leg.userData.noGTAO = true;
      scene.add(leg);
    }
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.012, 6, 16), mats.chromeMetal);
  ring.rotation.x = Math.PI / 2;
  ring.position.set(x, floorY + 0.46, z);
  ring.userData.noGTAO = true;
  scene.add(ring);

  // Translucent 20L blue polycarbonate water jug
  const jug = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.15, 0.44, 14), mats.blueWaterJug);
  jug.position.set(x, floorY + 0.68, z);
  jug.userData.noGTAO = true;
  scene.add(jug);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.07, 10), sh.blueTray);
  cap.position.set(x, floorY + 0.92, z);
  cap.userData.noGTAO = true;
  scene.add(cap);

  // Tiny spigot tap + plastic cup stack beside stand
  const tap = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.035, 0.06), sh.whitePlastic);
  tap.position.set(x, floorY + 0.52, z + 0.16);
  tap.userData.noGTAO = true;
  scene.add(tap);

  const cupStack = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.028, 0.14, 10), sh.whitePlastic);
  cupStack.position.set(x + 0.2, floorY + 0.07, z + 0.08);
  cupStack.userData.noGTAO = true;
  scene.add(cupStack);
}

/** Wall-mounted oscillating classroom fan */
function addWallOscillatingFan(
  scene: THREE.Scene,
  mats: MaterialBank,
  sh: SharedInteriorMats,
  x: number,
  y: number,
  z: number,
  rotY: number
): void {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  const mount = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.08), sh.whitePlastic);
  mount.position.set(0, -0.06, 0.04);
  const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.14, 10), sh.whitePlastic);
  motor.rotation.x = Math.PI / 2;
  motor.position.set(0, 0.02, 0.14);
  const cage = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.014, 6, 16), mats.aluminumFrame);
  cage.position.set(0, 0.02, 0.22);
  cage.userData.noGTAO = true;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 10), sh.blueTray);
  hub.rotation.x = Math.PI / 2;
  hub.position.set(0, 0.02, 0.22);
  hub.userData.noGTAO = true;
  g.add(mount, motor, cage, hub);
  scene.add(g);
}

/** Interior sunlit window frame + white song sắt security bars + gathered fabric curtains */
function addInteriorWindowWithCurtain(
  scene: THREE.Scene,
  mats: MaterialBank,
  sh: SharedInteriorMats,
  curtainMat: THREE.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  facing: 'z+' | 'z-' | 'x+' | 'x-'
): void {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  if (facing === 'z-') g.rotation.y = Math.PI;
  else if (facing === 'x+') g.rotation.y = Math.PI / 2;
  else if (facing === 'x-') g.rotation.y = -Math.PI / 2;

  const glow = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.08, h - 0.08), sh.winGlow);
  glow.position.z = 0.015;
  glow.userData.noGTAO = true;
  g.add(glow);

  // Grey-blue aluminum multi-pane frame
  const topB = new THREE.Mesh(new THREE.BoxGeometry(w, 0.065, 0.08), mats.aluminumFrame);
  topB.position.set(0, h * 0.5, 0.04);
  const botB = new THREE.Mesh(new THREE.BoxGeometry(w, 0.065, 0.08), mats.aluminumFrame);
  botB.position.set(0, -h * 0.5, 0.04);
  g.add(topB, botB);
  for (const sx of [-w * 0.5, -w * 0.17, w * 0.17, w * 0.5]) {
    const mull = new THREE.Mesh(new THREE.BoxGeometry(0.05, h, 0.07), mats.aluminumFrame);
    mull.position.set(sx, 0, 0.04);
    g.add(mull);
  }
  for (let sy = -h * 0.34; sy <= h * 0.36; sy += 0.32) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, 0.018, 0.018), mats.stageWhiteWall);
    bar.position.set(0, sy, 0.055);
    bar.userData.noGTAO = true;
    g.add(bar);
  }

  // Curtain rod + top valance + gathered side drapes
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, w + 0.36, 8), mats.chromeMetal);
  rod.rotation.z = Math.PI / 2;
  rod.position.set(0, h * 0.5 + 0.12, 0.12);
  rod.userData.noGTAO = true;
  const valance = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, 0.26, 0.09), curtainMat);
  valance.position.set(0, h * 0.5 + 0.02, 0.11);
  g.add(rod, valance);

  for (const s of [-1, 1]) {
    const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, h + 0.16, 10), curtainMat);
    drape.position.set(s * (w * 0.5 - 0.08), -0.02, 0.12);
    g.add(drape);
  }

  scene.add(g);
}

/** Round red-or-black rimmed school wall clock */
function addWallClock(
  scene: THREE.Scene,
  sh: SharedInteriorMats,
  x: number,
  y: number,
  z: number,
  rotY = 0,
  rimMat?: THREE.Material
): void {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 20), rimMat ?? sh.matteBlack);
  rim.rotation.x = Math.PI / 2;
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.145, 18), sh.whitePlastic);
  face.position.z = 0.024;
  const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.08, 0.01), sh.matteBlack);
  h1.position.set(-0.02, 0.02, 0.03);
  h1.rotation.z = 0.65;
  const h2 = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.11, 0.01), sh.matteBlack);
  h2.position.set(0.01, 0.035, 0.03);
  h2.rotation.z = -0.25;
  g.add(rim, face, h1, h2);
  scene.add(g);
}

// =========================================================================
// 1. LỚP 12A08 – K43 MICRO-DETAIL UPGRADE (`Dãy C`, 1F Far-West)
//    Clear interior: X ∈ [-65.68, -58.22], Z ∈ [-117.68, -109.52], floorY = 0.50
// =========================================================================
export function upgradeClass12A08MicroDetails(
  scene: THREE.Scene,
  mats: MaterialBank,
  colliders: ColliderBox[]
): void {
  const sh = getSharedMats();
  const floorY = 0.5;
  const xLeft = -65.68;  // Window wall
  const xRight = -58.22; // Corridor wall (open door at Z ∈ [-112.6, -110.5])
  const zFront = -117.68; // Teaching wall (facing +Z)
  const zRear = -109.52;  // Rear wall (facing -Z)
  const cx = (xLeft + xRight) * 0.5; // -61.95

  // 1. Continuous 14cm Brick-Maroon Baseboard (`maroonBaseboard`) wrapping all 4 walls (skipping open doorway!)
  const bbH = 0.14;
  const bbY = floorY + bbH * 0.5;
  box(scene, colliders, xRight - xLeft, bbH, 0.03, mats.maroonBaseboard, cx, bbY, zFront + 0.018);
  box(scene, colliders, xRight - xLeft, bbH, 0.03, mats.maroonBaseboard, cx, bbY, zRear - 0.018);
  box(scene, colliders, 0.03, bbH, zRear - zFront, mats.maroonBaseboard, xLeft + 0.018, bbY, (zFront + zRear) * 0.5);
  // Split corridor wall baseboard around doorway Z ∈ [-112.6, -110.5]
  box(scene, colliders, 0.03, bbH, -112.6 - zFront, mats.maroonBaseboard, xRight - 0.018, bbY, (zFront - 112.6) * 0.5);
  box(scene, colliders, 0.03, bbH, zRear - -110.5, mats.maroonBaseboard, xRight - 0.018, bbY, (-110.5 + zRear) * 0.5);

  // 2. Front-Left Corner: 20L Translucent Blue Water Jug on Chrome Stand (`bình nước 20L`)
  addWaterJugDispenser(scene, mats, sh, xLeft + 0.34, floorY, zFront + 0.42);

  // 3. White-Framed `NỘI QUY HỌC SINH` Board mounted cleanly on front teaching wall left of Smartboard!
  box(scene, colliders, 0.66, 0.96, 0.035, mats.aluminumFrame, -65.26, floorY + 1.84, zFront + 0.03);
  plane(scene, 0.61, 0.91, mats.noiQuyHocSinh, -65.26, floorY + 1.84, zFront + 0.052, 0);

  // Angled Twin LED Board-Illuminator Lamp directly above Green Chalkboard
  for (const bx of [-61.4, -59.5]) {
    box(scene, colliders, 0.03, 0.03, 0.36, mats.aluminumFrame, bx, floorY + 2.66, zFront + 0.18, false, true);
  }
  box(scene, colliders, 2.35, 0.06, 0.11, sh.tubeGlow, -60.45, floorY + 2.66, zFront + 0.34, false, true);

  // Gold-Trimmed Crimson `CỜ THI ĐUA` Emulation Pennant + Hanging Tassel
  const penGeo = new THREE.ConeGeometry(0.18, 0.42, 3);
  const penMesh = new THREE.Mesh(penGeo, sh.crimsonAccent);
  penMesh.rotation.z = Math.PI;
  penMesh.scale.set(1, 1, 0.12);
  penMesh.position.set(-65.24, floorY + 2.96, zFront + 0.05);
  penMesh.userData.noGTAO = true;
  scene.add(penMesh);
  box(scene, colliders, 0.4, 0.025, 0.025, sh.goldCup, -65.24, floorY + 3.17, zFront + 0.05, false, true);

  // 4. Doorway Control Cluster on Corridor Wall (`X = -58.22`, right beside open door at Z = -112.6!)
  // Navy Youth Union energy plaque (`CÔNG TRÌNH THANH NIÊN / TẮT KHI KHÔNG SỬ DỤNG`)
  plane(scene, 0.34, 0.24, mats.youthSwitchPlaque, xRight - 0.02, floorY + 1.56, -112.92, -Math.PI / 2);
  // 2×2 Grid of 4 White Rotary Ceiling-Fan Speed Dials + 2-gang light switch plate
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 2; c++) {
      box(scene, colliders, 0.035, 0.085, 0.075, sh.whitePlastic, xRight - 0.02, floorY + 1.24 + r * 0.1, -112.82 - c * 0.09, false, true);
      const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.02, 10), sh.cabinetGrey);
      knob.rotation.z = Math.PI / 2;
      knob.position.set(xRight - 0.045, floorY + 1.24 + r * 0.1, -112.82 - c * 0.09);
      knob.userData.noGTAO = true;
      scene.add(knob);
    }
  }
  box(scene, colliders, 0.03, 0.1, 0.14, sh.whitePlastic, xRight - 0.02, floorY + 1.28, -113.06, false, true);

  // White Dome CCTV Security Camera high in ceiling corner above doorway!
  const cctvBase = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.05, 12), sh.whitePlastic);
  cctvBase.position.set(xRight - 0.14, floorY + 3.55, -112.65);
  const cctvDome = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 8), sh.matteBlack);
  cctvDome.position.set(xRight - 0.14, floorY + 3.51, -112.65);
  cctvDome.userData.noGTAO = true;
  scene.add(cctvBase, cctvDome);

  // Wall-mounted oscillating fan high on front-right corner
  addWallOscillatingFan(scene, mats, sh, xRight - 0.05, floorY + 2.75, zFront + 1.25, -Math.PI / 2);

  // 5. Teacher's Desk Upgrade (`X = -64.45, Z = -115.88`, podium desk top at Y = floorY + 0.95)
  // Forest-green tablecloth draped over top, front (+Z) & side aprons
  box(scene, colliders, 1.44, 0.03, 0.78, mats.teacherGreenCloth, -64.45, floorY + 0.96, -115.88);
  box(scene, colliders, 1.44, 0.44, 0.025, mats.teacherGreenCloth, -64.45, floorY + 0.74, -115.5);
  box(scene, colliders, 0.025, 0.44, 0.78, mats.teacherGreenCloth, -63.73, floorY + 0.74, -115.88);
  box(scene, colliders, 0.025, 0.44, 0.78, mats.teacherGreenCloth, -65.17, floorY + 0.74, -115.88);
  // White porcelain flower vase with silk flowers + Sổ đầu bài + chalk box
  const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.068, 0.22, 12), sh.whitePlastic);
  vase.position.set(-64.92, floorY + 1.09, -115.96);
  vase.userData.noGTAO = true;
  scene.add(vase);
  for (const [fx, fy, fz, fm] of [
    [-64.92, 1.26, -115.96, sh.flowerPink],
    [-64.86, 1.23, -115.92, sh.flowerYellow],
    [-64.97, 1.22, -115.99, sh.flowerYellow],
    [-64.9, 1.2, -115.9, sh.leafGreen]
  ] as [number, number, number, THREE.Material][]) {
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), fm);
    fl.position.set(fx, floorY + fy, fz);
    fl.userData.noGTAO = true;
    scene.add(fl);
  }
  box(scene, colliders, 0.28, 0.024, 0.36, sh.crimsonAccent, -64.28, floorY + 0.985, -115.82, false, true); // Sổ đầu bài
  box(scene, colliders, 0.12, 0.06, 0.09, sh.whitePlastic, -63.95, floorY + 1.0, -116.05, false, true);   // Hộp phấn

  // Trash bin + broom neatly tucked in front-right classroom corner
  const trash = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.34, 12), sh.blueTray);
  trash.position.set(xRight - 0.32, floorY + 0.17, zFront + 0.34);
  scene.add(trash);

  // 6. Desk Micro-Props across the 6 Student Desks (pencil cases, backpacks, textbooks, water bottles!)
  const colXs = [-63.45, -60.45];
  const rowZs = [-115.3, -113.95, -112.6];
  rowZs.forEach((dz, r) => {
    colXs.forEach((dx, c) => {
      const idx = r * 2 + c;
      // Colorful zipper pencil case + 500ml water bottle on desktop (Y = floorY + 0.76)
      box(scene, colliders, 0.2, 0.045, 0.075, sh.bookColors[idx % sh.bookColors.length], dx - 0.04, floorY + 0.785, dz - 0.08, false, true);
      if (idx % 2 === 1) {
        const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.19, 8), mats.blueWaterJug);
        bottle.position.set(dx + 0.62, floorY + 0.855, dz - 0.06);
        bottle.userData.noGTAO = true;
        scene.add(bottle);
      }
      // Stacked textbook pair
      box(scene, colliders, 0.22, 0.024, 0.28, sh.bookColors[(idx + 2) % sh.bookColors.length], dx - 0.45, floorY + 0.775, dz - 0.02, false, true);
      // School backpack resting neatly on bench / hanging off backrest (+Z side)
      const bagX = dx + (c === 0 ? -0.45 : 0.45);
      box(scene, colliders, 0.28, 0.36, 0.14, idx % 3 === 0 ? sh.crimsonAccent : sh.matteBlack, bagX, floorY + 0.62, dz + 0.62, false, true);
    });
  });

  // 7. Rear Classroom Wall (`Z = -109.52`, facing `-Z`) — Bác Hồ Slogan Banner + Flag Garland + First-Aid Chart!
  plane(scene, 4.8, 0.46, mats.rearBacHoBanner, cx, floorY + 2.86, zRear - 0.03, Math.PI);
  // Blue-header First-Aid Chart (`CÁC BƯỚC SƠ CẤP CỨU`) + Class Notice Board
  box(scene, colliders, 0.86, 1.12, 0.03, mats.aluminumFrame, -64.15, floorY + 1.72, zRear - 0.03);
  plane(scene, 0.82, 1.08, mats.firstAidChart, -64.15, floorY + 1.72, zRear - 0.05, Math.PI);
  box(scene, colliders, 0.92, 0.68, 0.03, mats.aluminumFrame, -59.85, floorY + 1.82, zRear - 0.03);
  plane(scene, 0.88, 0.64, mats.noiQuyHocSinh, -59.85, floorY + 1.82, zRear - 0.05, Math.PI);

  // Alternating Vietnam Red & Yellow Mini-Flag Bunting Garland draped across rear wall
  const flags = 14;
  for (let i = 0; i < flags; i++) {
    const t = i / (flags - 1);
    const fx = xLeft + 0.65 + t * (xRight - xLeft - 1.3);
    const sag = Math.sin(t * Math.PI) * 0.22;
    const fMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.18, 0.14),
      i % 2 === 0 ? sh.crimsonAccent : sh.flowerYellow
    );
    fMesh.position.set(fx, floorY + 2.48 - sag, zRear - 0.05);
    fMesh.rotation.y = Math.PI;
    fMesh.userData.noGTAO = true;
    scene.add(fMesh);
  }

  // 8. Bright-Yellow Corridor Room Notice Board (`PHÒNG 311` style) outside door on corridor wall (facing +X!)
  box(scene, colliders, 0.03, 0.62, 0.52, mats.aluminumFrame, -57.92, floorY + 1.56, -109.96);
  plane(scene, 0.48, 0.58, mats.yellowDoorNotice, -57.9, floorY + 1.56, -109.96, Math.PI / 2);
}

// =========================================================================
// 2. PHÒNG THÍ NGHIỆM HÓA – SINH (`1F Stage Block`, Left Bays 1 & 2)
//    X ∈ [-10.35, -2.05], Z ∈ [-102.35, -94.85], floorY = 0.52
//    Open doorway: (-6.2, 1.74, -94.60) facing +Z
//    Spawn: (-6.2, 0.52, -96.0, yaw: 0) looking -Z down the central lab island!
// =========================================================================
export function buildChemBioLab(
  scene: THREE.Scene,
  mats: MaterialBank,
  colliders: ColliderBox[],
  addCeilingFan: (x: number, y: number, z: number) => void
): void {
  const sh = getSharedMats();
  const x0 = -10.35;
  const x1 = -2.05;
  const z0 = -102.35;
  const z1 = -94.85;
  const cx = (x0 + x1) * 0.5; // -6.20
  const cz = (z0 + z1) * 0.5; // -98.60
  const w = x1 - x0;          // 8.30m
  const d = z1 - z0;          // 7.50m
  const fy = 0.52;
  const wallH = 3.54;
  const wallMidY = fy + wallH * 0.5 - 0.02;

  // 1. Warm Tan Ceramic Floor + Mint Interior Partition Walls + 14cm Maroon Baseboard
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mats.classroomTanTile);
  fl.rotation.x = -Math.PI / 2;
  fl.position.set(cx, fy, cz);
  fl.receiveShadow = true;
  scene.add(fl);

  // Side partition walls (`X = x0` & `X = x1`) + rear interior liner (`Z = z0`) + front interior liner split around doorway `[-7.2, -5.2]`
  box(scene, colliders, 0.16, wallH, d, mats.classroomMintWall, x0, wallMidY, cz, true);
  box(scene, colliders, 0.16, wallH, d, mats.classroomMintWall, x1, wallMidY, cz, true);
  box(scene, colliders, w, wallH, 0.1, mats.classroomMintWall, cx, wallMidY, z0, false);
  box(scene, colliders, -7.2 - x0, wallH, 0.08, mats.classroomMintWall, (x0 - 7.2) * 0.5, wallMidY, z1, false);
  box(scene, colliders, x1 - -5.2, wallH, 0.08, mats.classroomMintWall, (-5.2 + x1) * 0.5, wallMidY, z1, false);
  box(scene, colliders, 2.0, wallH - 2.5, 0.08, mats.classroomMintWall, cx, fy + 2.5 + (wallH - 2.5) * 0.5, z1, false);

  // Maroon 14cm baseboard
  const bbY = fy + 0.07;
  box(scene, colliders, 0.03, 0.14, d - 0.1, mats.maroonBaseboard, x0 + 0.09, bbY, cz);
  box(scene, colliders, 0.03, 0.14, d - 0.1, mats.maroonBaseboard, x1 - 0.09, bbY, cz);
  box(scene, colliders, w - 0.1, 0.14, 0.03, mats.maroonBaseboard, cx, bbY, z0 + 0.06);

  // Interior windows with gathered teal curtains on rear (-Z) & corridor (+Z) walls
  addInteriorWindowWithCurtain(scene, mats, sh, sh.tealCurtain, -8.8, fy + 1.88, z0 + 0.05, 1.85, 1.5, 'z+');
  addInteriorWindowWithCurtain(scene, mats, sh, sh.tealCurtain, -3.6, fy + 1.88, z0 + 0.05, 1.85, 1.5, 'z+');
  addInteriorWindowWithCurtain(scene, mats, sh, sh.tealCurtain, -8.8, fy + 1.88, z1 - 0.05, 1.85, 1.5, 'z-');
  addInteriorWindowWithCurtain(scene, mats, sh, sh.tealCurtain, -3.6, fy + 1.88, z1 - 0.05, 1.85, 1.5, 'z-');

  // 2. HERO CENTERPIECE: 4.5m LONGITUDINAL CENTRAL WET-LAB ISLAND (Z = -101.2..-96.7, X = -7.0..-5.4)
  //    Clean 1.85m clear vestibule at spawn (-6.2, -96.0) looking straight down the symmetrical island!
  const islX = cx;
  const islZ = -98.95;
  const islW = 1.62;
  const islL = 4.5;
  const benchH = 0.88;

  // Lower white-tiled cabinet pedestal + left/right white-tiled worktops flanking central drainage trough
  box(scene, colliders, islW - 0.08, benchH - 0.08, islL - 0.08, mats.labWhiteTile, islX, fy + (benchH - 0.08) * 0.5, islZ, true);
  box(scene, colliders, 0.62, 0.08, islL - 0.06, mats.labWhiteTile, islX - 0.46, fy + benchH - 0.04, islZ);
  box(scene, colliders, 0.62, 0.08, islL - 0.06, mats.labWhiteTile, islX + 0.46, fy + benchH - 0.04, islZ);
  // Central recessed sink trough bottom
  box(scene, colliders, 0.34, 0.04, islL - 0.24, mats.labWhiteTile, islX, fy + benchH - 0.18, islZ);

  // Signature 5cm Salt-and-Pepper Speckled Granite Perimeter Trim Curb (`labGraniteTop`) around all 4 edges!
  const curbY = fy + benchH;
  box(scene, colliders, islW + 0.04, 0.06, 0.07, mats.labGraniteTop, islX, curbY, islZ + islL * 0.5);
  box(scene, colliders, islW + 0.04, 0.06, 0.07, mats.labGraniteTop, islX, curbY, islZ - islL * 0.5);
  box(scene, colliders, 0.07, 0.06, islL + 0.04, mats.labGraniteTop, islX - islW * 0.5, curbY, islZ);
  box(scene, colliders, 0.07, 0.06, islL + 0.04, mats.labGraniteTop, islX + islW * 0.5, curbY, islZ);

  // Elevated Stainless-Steel Frame + Clear Tempered Glass Reagent Shelf spanning the full island!
  const rackH = 0.56;
  const rackTopY = fy + benchH + rackH;
  for (const rz of [-101.0, -99.65, -98.3, -96.95]) {
    for (const sx of [-0.22, 0.22]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, rackH, 8), mats.chromeMetal);
      post.position.set(islX + sx, fy + benchH + rackH * 0.5, rz);
      post.userData.noGTAO = true;
      scene.add(post);
    }
    box(scene, colliders, 0.46, 0.025, 0.025, mats.chromeMetal, islX, rackTopY, rz, false, true);
  }
  for (const sx of [-0.22, 0.22]) {
    box(scene, colliders, 0.025, 0.025, islL - 0.35, mats.chromeMetal, islX + sx, rackTopY, islZ, false, true);
  }
  const reagentGlass = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.018, islL - 0.42), mats.glassWindow);
  reagentGlass.position.set(islX, rackTopY + 0.014, islZ);
  reagentGlass.userData.noGTAO = true;
  scene.add(reagentGlass);

  // 6 PAIRS OF CHROME GOOSENECK LAB FAUCETS + BLUE REAGENT TRAYS + FLASKS & TRIPOD STANDS!
  for (let i = 0; i < 6; i++) {
    const fz = -100.85 + i * 0.76;
    for (const s of [-1, 1]) {
      // Chrome gooseneck faucet (riser + curved arch + downward nozzle)
      const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.24, 8), mats.chromeMetal);
      riser.position.set(islX + s * 0.19, fy + benchH + 0.12, fz);
      riser.userData.noGTAO = true;
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.011, 6, 10, Math.PI), mats.chromeMetal);
      arch.position.set(islX + s * 0.125, fy + benchH + 0.24, fz);
      arch.userData.noGTAO = true;
      scene.add(riser, arch);

      // Alternating blue plastic reagent tray & Erlenmeyer flasks + retort stands on benchtop!
      const benchX = islX + s * 0.52;
      if ((i + (s > 0 ? 1 : 0)) % 2 === 0) {
        box(scene, colliders, 0.26, 0.05, 0.34, sh.blueTray, benchX, fy + benchH + 0.025, fz, false, true);
        const flask = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.13, 10), i % 3 === 0 ? sh.glassFluidBlue : sh.glassFluidAmber);
        flask.position.set(benchX, fy + benchH + 0.1, fz - 0.04);
        flask.userData.noGTAO = true;
        scene.add(flask);
      } else {
        // Black cast-iron retort tripod stand + burette rod + beaker
        box(scene, colliders, 0.16, 0.02, 0.12, sh.matteBlack, benchX, fy + benchH + 0.01, fz, false, true);
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.42, 6), mats.chromeMetal);
        rod.position.set(benchX - s * 0.04, fy + benchH + 0.22, fz);
        rod.userData.noGTAO = true;
        const beaker = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.1, 10), sh.glassFluidBlue);
        beaker.position.set(benchX + s * 0.04, fy + benchH + 0.05, fz + 0.06);
        beaker.userData.noGTAO = true;
        scene.add(rod, beaker);
      }
    }
    // Reagent bottles seated atop the glass shelf
    const btl = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.12, 8), i % 2 === 0 ? sh.glassFluidAmber : sh.glassFluidBlue);
    btl.position.set(islX + (i % 2 === 0 ? -0.09 : 0.09), rackTopY + 0.08, fz);
    btl.userData.noGTAO = true;
    scene.add(btl);
  }

  // 3. LEFT WALL (`X = x0`): 4 Tall Grey-Metal Double-Glass Chemical Cabinets filled with Reagent Bottles!
  for (let i = 0; i < 4; i++) {
    const czCab = -101.2 + i * 1.45;
    const cabX = x0 + 0.34;
    box(scene, colliders, 0.48, 1.92, 1.24, sh.cabinetGrey, cabX, fy + 0.96, czCab, true);
    // Recessed glazed upper compartment + colorful chemical bottles inside
    const glassDoor = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.92), mats.glassWindow);
    glassDoor.rotation.y = Math.PI / 2;
    glassDoor.position.set(cabX + 0.25, fy + 1.38, czCab);
    glassDoor.userData.noGTAO = true;
    scene.add(glassDoor);
    for (let b = 0; b < 4; b++) {
      const cb = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.036, 0.16, 8),
        sh.bookColors[(i + b) % sh.bookColors.length]
      );
      cb.position.set(cabX + 0.16, fy + 1.15 + (b % 2) * 0.36, czCab - 0.38 + b * 0.24);
      cb.userData.noGTAO = true;
      scene.add(cb);
    }
  }

  // 4. RIGHT WALL (`X = x1`): Side Prep Counter + Distilled Water Drum + Lab Rules Board
  box(scene, colliders, 0.56, 0.84, 3.8, mats.labWhiteTile, x1 - 0.36, fy + 0.42, cz, true);
  box(scene, colliders, 0.6, 0.05, 3.84, mats.labGraniteTop, x1 - 0.36, fy + 0.86, cz);
  addWaterJugDispenser(scene, mats, sh, x1 - 0.42, fy, -96.2);
  box(scene, colliders, 0.04, 1.02, 0.72, mats.aluminumFrame, x1 - 0.11, fy + 1.92, -98.6);
  plane(scene, 0.68, 0.98, mats.noiQuyHocSinh, x1 - 0.135, fy + 1.92, -98.6, -Math.PI / 2);

  // 5. FAR FRONT WALL (`Z = z0`, facing +Z directly at spawn!): Chemistry Chalkboard + Mendeleev & Curie Portraits!
  box(scene, colliders, 3.32, 1.34, 0.08, mats.aluminumFrame, cx, fy + 1.66, z0 + 0.09);
  plane(scene, 3.22, 1.24, mats.chemChalkboard, cx, fy + 1.66, z0 + 0.14, 0);
  box(scene, colliders, 3.26, 0.045, 0.14, mats.aluminumFrame, cx, fy + 0.99, z0 + 0.14);

  // Framed Portraits of Mendeleev (left) & Marie Curie (right) — exact match to QNgTV 2025 lab photo!
  box(scene, colliders, 0.68, 0.84, 0.04, sh.goldCup, cx - 1.35, fy + 2.86, z0 + 0.08);
  plane(scene, 0.58, 0.74, mats.chemScientistMendeleev, cx - 1.35, fy + 2.86, z0 + 0.11, 0);
  box(scene, colliders, 0.68, 0.84, 0.04, sh.goldCup, cx + 1.35, fy + 2.86, z0 + 0.08);
  plane(scene, 0.58, 0.74, mats.chemScientistCurie, cx + 1.35, fy + 2.86, z0 + 0.11, 0);
  addWallClock(scene, sh, cx, fy + 2.92, z0 + 0.08, 0, sh.crimsonAccent);

  // 6. Ceiling Fans, Double LED Tube Lights & Bright Warm 3-Point Lab Lighting!
  for (const bz of [-100.3, -96.9]) {
    addCeilingFan(cx, fy + 3.06, bz);
    for (const lx of [cx - 2.2, cx + 2.2]) {
      box(scene, colliders, 1.25, 0.06, 0.16, sh.tubeGlow, lx, fy + 3.42, bz, false, true);
    }
  }
  const l1 = new THREE.PointLight(0xfffaf0, 17.5, 18, 1.25);
  l1.position.set(cx, fy + 2.85, cz);
  scene.add(l1);
}

// =========================================================================
// 3. PHÒNG TIN HỌC `VI TÍNH 1` (`2F Stage Block`, Left Bays 1 & 2)
//    X ∈ [-10.35, -2.05], Z ∈ [-102.35, -94.85], floorY = 4.22
//    Open doorway: (-6.2, 5.44, -94.60) facing +Z
//    Spawn: (-6.2, 4.22, -96.0, yaw: 0) looking -Z down the 24-PC center aisle!
// =========================================================================
export function buildComputerLabViTinh1(
  scene: THREE.Scene,
  mats: MaterialBank,
  colliders: ColliderBox[],
  addCeilingFan: (x: number, y: number, z: number) => void
): void {
  const sh = getSharedMats();
  const x0 = -10.35;
  const x1 = -2.05;
  const z0 = -102.35;
  const z1 = -94.85;
  const cx = (x0 + x1) * 0.5; // -6.20
  const cz = (z0 + z1) * 0.5; // -98.60
  const w = x1 - x0;
  const d = z1 - z0;
  const fy = 4.22;
  const wallH = 3.54;
  const wallMidY = fy + wallH * 0.5 - 0.02;

  // 1. Cool Grey-Green Tile Floor + Mint Walls + Maroon Baseboard + White PVC Cable Trunking
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mats.libSageFloorTile);
  fl.rotation.x = -Math.PI / 2;
  fl.position.set(cx, fy, cz);
  fl.receiveShadow = true;
  scene.add(fl);

  box(scene, colliders, 0.16, wallH, d, mats.classroomMintWall, x0, wallMidY, cz, true);
  box(scene, colliders, 0.16, wallH, d, mats.classroomMintWall, x1, wallMidY, cz, true);
  box(scene, colliders, w, wallH, 0.1, mats.classroomMintWall, cx, wallMidY, z0, false);
  box(scene, colliders, -7.2 - x0, wallH, 0.08, mats.classroomMintWall, (x0 - 7.2) * 0.5, wallMidY, z1, false);
  box(scene, colliders, x1 - -5.2, wallH, 0.08, mats.classroomMintWall, (-5.2 + x1) * 0.5, wallMidY, z1, false);
  box(scene, colliders, 2.0, wallH - 2.5, 0.08, mats.classroomMintWall, cx, fy + 2.5 + (wallH - 2.5) * 0.5, z1, false);

  const bbY = fy + 0.07;
  box(scene, colliders, 0.03, 0.14, d - 0.1, mats.maroonBaseboard, x0 + 0.09, bbY, cz);
  box(scene, colliders, 0.03, 0.14, d - 0.1, mats.maroonBaseboard, x1 - 0.09, bbY, cz);
  box(scene, colliders, w - 0.1, 0.14, 0.03, mats.maroonBaseboard, cx, bbY, z0 + 0.06);
  // White PVC surface power trunking running along side walls
  box(scene, colliders, 0.04, 0.06, d - 0.4, sh.whitePlastic, x0 + 0.1, fy + 0.65, cz, false, true);
  box(scene, colliders, 0.04, 0.06, d - 0.4, sh.whitePlastic, x1 - 0.1, fy + 0.65, cz, false, true);

  // Authentic VI TÍNH 1 Curtains: Deep NAVY curtains on rear (-Z) windows & EMERALD curtains on corridor (+Z) windows!
  addInteriorWindowWithCurtain(scene, mats, sh, mats.navyCurtain, -8.8, fy + 1.88, z0 + 0.05, 1.9, 1.52, 'z+');
  addInteriorWindowWithCurtain(scene, mats, sh, mats.navyCurtain, -3.6, fy + 1.88, z0 + 0.05, 1.9, 1.52, 'z+');
  addInteriorWindowWithCurtain(scene, mats, sh, mats.emeraldCurtain, -8.8, fy + 1.88, z1 - 0.05, 1.9, 1.52, 'z-');
  addInteriorWindowWithCurtain(scene, mats, sh, mats.emeraldCurtain, -3.6, fy + 1.88, z1 - 0.05, 1.9, 1.52, 'z-');

  // 2. 4 ROWS × 2 WIDE BANKS OF CONTINUOUS `honeyOakDesk` COMPUTER TABLES = 24 DETAILED AOC PC WORKSTATIONS!
  //    Center aisle X ∈ [-6.95, -5.45] (1.50m wide!) straight from doorway (-6.2, -94.85) to front wall!
  const rowZs = [-97.1, -98.3, -99.5, -100.7];
  const banks: [number, number][] = [
    [-9.95, -6.95], // Left bank (3.0m wide)
    [-5.45, -2.45]  // Right bank (3.0m wide)
  ];

  for (const rz of rowZs) {
    for (const [bx0, bx1] of banks) {
      const bw = bx1 - bx0;
      const bxc = (bx0 + bx1) * 0.5;
      // Honey-oak laminated computer table top + under-desk CPU shelf + matte-black square-tube steel legs
      box(scene, colliders, bw, 0.045, 0.58, mats.honeyOakDesk, bxc, fy + 0.74, rz, true);
      box(scene, colliders, bw - 0.1, 0.03, 0.34, mats.honeyOakDesk, bxc, fy + 0.24, rz - 0.08);
      for (const lx of [bx0 + 0.08, bxc, bx1 - 0.08]) {
        box(scene, colliders, 0.038, 0.72, 0.52, sh.matteBlack, lx, fy + 0.36, rz);
      }

      // 3 AOC LCD Desktop PC Stations per bank!
      for (let s = 0; s < 3; s++) {
        const px = bx0 + 0.5 + s * 1.0;
        // Monitor stand base + neck + matte-black 21" bezel + glowing `pcMonitorScreen` facing +Z!
        box(scene, colliders, 0.2, 0.018, 0.14, sh.matteBlack, px, fy + 0.77, rz - 0.12, false, true);
        box(scene, colliders, 0.05, 0.12, 0.04, sh.matteBlack, px, fy + 0.83, rz - 0.14, false, true);
        box(scene, colliders, 0.48, 0.31, 0.036, sh.matteBlack, px, fy + 0.99, rz - 0.12, false, true);
        plane(scene, 0.44, 0.26, mats.pcMonitorScreen, px, fy + 0.99, rz - 0.098, 0, true);
        // Wired black keyboard + optical mouse
        box(scene, colliders, 0.36, 0.018, 0.12, sh.matteBlack, px - 0.04, fy + 0.772, rz + 0.12, false, true);
        box(scene, colliders, 0.06, 0.02, 0.09, sh.matteBlack, px + 0.22, fy + 0.772, rz + 0.12, false, true);
        // Black mini-tower CPU case on lower shelf
        box(scene, colliders, 0.17, 0.36, 0.34, sh.matteBlack, px + 0.26, fy + 0.44, rz - 0.08, false, true);
        // Student plastic/steel stool tucked cleanly on +Z side of table
        box(scene, colliders, 0.32, 0.035, 0.32, sh.blueTray, px, fy + 0.45, rz + 0.46, false, true);
        for (const sx of [-0.12, 0.12]) {
          for (const sz of [-0.12, 0.12]) {
            box(scene, colliders, 0.024, 0.44, 0.024, mats.chromeMetal, px + sx, fy + 0.22, rz + 0.46 + sz, false, true);
          }
        }
      }
    }
  }

  // 3. Front Wall (`Z = z0`): Master Teacher PC Desk + Chalkboard/Projection Board + Lab Rules!
  box(scene, colliders, 2.8, 1.24, 0.07, mats.aluminumFrame, cx, fy + 1.88, z0 + 0.09);
  plane(scene, 2.7, 1.14, mats.smartboard, cx, fy + 1.88, z0 + 0.135, 0);
  // Teacher control desk on front-left
  box(scene, colliders, 1.25, 0.74, 0.62, mats.honeyOakDesk, -8.85, fy + 0.37, -101.72, true);
  box(scene, colliders, 0.5, 0.32, 0.04, sh.matteBlack, -8.85, fy + 0.96, -101.62, false, true);
  plane(scene, 0.46, 0.27, mats.pcMonitorScreen, -8.85, fy + 0.96, -101.595, 0, true);
  // Wall-mounted oscillating fans + Youth Union switch plaque + wall clock
  addWallOscillatingFan(scene, mats, sh, x0 + 0.12, fy + 2.68, -98.6, Math.PI / 2);
  addWallOscillatingFan(scene, mats, sh, x1 - 0.12, fy + 2.68, -98.6, -Math.PI / 2);
  addWallClock(scene, sh, cx, fy + 2.95, z0 + 0.08, 0, sh.matteBlack);
  plane(scene, 0.36, 0.25, mats.youthSwitchPlaque, -7.45, fy + 1.55, z1 - 0.06, Math.PI);

  // 4. Ceiling Fans, Double LED Tube Lights & Crisp Bright Interior Lighting!
  for (const bz of [-100.3, -96.9]) {
    addCeilingFan(cx, fy + 3.06, bz);
    for (const lx of [cx - 2.2, cx + 2.2]) {
      box(scene, colliders, 1.25, 0.06, 0.16, sh.tubeGlow, lx, fy + 3.42, bz, false, true);
    }
  }
  const l1 = new THREE.PointLight(0xf6fbff, 17.5, 18, 1.25);
  l1.position.set(cx, fy + 2.85, cz);
  scene.add(l1);
}

// =========================================================================
// 4. THƯ VIỆN TRƯỜNG & KHO SÁCH (`2F Stage Block`, Right Bays 6, 7 & 8)
//    X ∈ [+9.2, +17.5], Z ∈ [-102.35, -94.85], floorY = 4.22
//    Open doorway: (+13.2, 5.44, -94.60) facing +Z
//    Spawn: (11.8, 4.22, -96.2, yaw: 0.15) looking across Reading Room -> Gorky & Diderot banners!
// =========================================================================
export function buildLibraryAndStacks(
  scene: THREE.Scene,
  mats: MaterialBank,
  colliders: ColliderBox[],
  addCeilingFan: (x: number, y: number, z: number) => void
): void {
  const sh = getSharedMats();
  const x0 = 9.2;
  const x1 = 17.5;
  const xArch = 14.8; // Partition archway separating Phòng Đọc (left) & Kho Sách (right)
  const z0 = -102.35;
  const z1 = -94.85;
  const cx = (x0 + x1) * 0.5;       // +13.35
  const readCX = (x0 + xArch) * 0.5; // +12.00
  const cz = (z0 + z1) * 0.5;       // -98.60
  const w = x1 - x0;
  const d = z1 - z0;
  const fy = 4.22;
  const wallH = 3.54;
  const wallMidY = fy + wallH * 0.5 - 0.02;

  // 1. Glossy Sage/Grey-Green Ceramic Tile Floor (`libSageFloorTile`) + Seafoam/Mint Walls + Maroon Baseboard
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mats.libSageFloorTile);
  fl.rotation.x = -Math.PI / 2;
  fl.position.set(cx, fy, cz);
  fl.receiveShadow = true;
  scene.add(fl);

  // Outer perimeter walls (front split around open doorway X ∈ [+12.2, +14.2])
  box(scene, colliders, 0.16, wallH, d, mats.classroomMintWall, x0, wallMidY, cz, true);
  box(scene, colliders, 0.16, wallH, d, mats.classroomMintWall, x1, wallMidY, cz, true);
  box(scene, colliders, w, wallH, 0.1, mats.classroomMintWall, cx, wallMidY, z0, false);
  box(scene, colliders, 12.2 - x0, wallH, 0.08, mats.classroomMintWall, (x0 + 12.2) * 0.5, wallMidY, z1, false);
  box(scene, colliders, x1 - 14.2, wallH, 0.08, mats.classroomMintWall, (14.2 + x1) * 0.5, wallMidY, z1, false);
  box(scene, colliders, 2.0, wallH - 2.5, 0.08, mats.classroomMintWall, 13.2, fy + 2.5 + (wallH - 2.5) * 0.5, z1, false);

  // Open Partition Archway Wall at `X = +14.8` (wide 2.9m tall open portal Z ∈ [-100.8, -97.9] into `Kho Sách`!)
  box(scene, colliders, 0.16, wallH, -100.8 - z0, mats.classroomMintWall, xArch, wallMidY, (z0 - 100.8) * 0.5, true);
  box(scene, colliders, 0.16, wallH, z1 - -97.9, mats.classroomMintWall, xArch, wallMidY, (-97.9 + z1) * 0.5, true);
  box(scene, colliders, 0.16, wallH - 2.75, 2.9, mats.classroomMintWall, xArch, fy + 2.75 + (wallH - 2.75) * 0.5, -99.35);

  const bbY = fy + 0.07;
  box(scene, colliders, 0.03, 0.14, d - 0.1, mats.maroonBaseboard, x0 + 0.09, bbY, cz);
  box(scene, colliders, 0.03, 0.14, d - 0.1, mats.maroonBaseboard, x1 - 0.09, bbY, cz);
  box(scene, colliders, w - 0.1, 0.14, 0.03, mats.maroonBaseboard, cx, bbY, z0 + 0.06);

  // Bright windows with gathered sky-blue curtains (`skyBlueCurtain`) on corridor (+Z) & rear (-Z)
  addInteriorWindowWithCurtain(scene, mats, sh, mats.skyBlueCurtain, 10.65, fy + 1.88, z1 - 0.05, 1.9, 1.5, 'z-');
  addInteriorWindowWithCurtain(scene, mats, sh, mats.skyBlueCurtain, 16.1, fy + 1.88, z1 - 0.05, 1.8, 1.5, 'z-');

  // 2. BACK WALL (`Z = z0`, facing +Z directly at spawn!): GORKY BANNER + `BẢNG TIN THƯ VIỆN` + RULES + 5×4 CUBBY RACK!
  plane(scene, 5.1, 0.44, mats.libGorkyBanner, readCX, fy + 3.06, z0 + 0.07, 0);
  // White split AC unit + round black-rimmed wall clock right below Gorky banner
  box(scene, colliders, 0.92, 0.26, 0.22, sh.whitePlastic, readCX + 0.35, fy + 2.56, z0 + 0.16);
  addWallClock(scene, sh, readCX - 0.55, fy + 2.54, z0 + 0.08, 0, sh.matteBlack);
  // Large white-framed `BẢNG TIN THƯ VIỆN` whiteboard
  box(scene, colliders, 2.28, 1.18, 0.05, mats.aluminumFrame, readCX - 0.15, fy + 1.66, z0 + 0.08);
  plane(scene, 2.2, 1.1, mats.libNoticeBoard, readCX - 0.15, fy + 1.66, z0 + 0.112, 0);
  // Left navy-blue `NỘI QUY THƯ VIỆN` plaque + Light-wood card-catalog drawer cabinet below
  box(scene, colliders, 0.72, 0.96, 0.04, mats.aluminumFrame, x0 + 0.72, fy + 1.78, z0 + 0.08);
  plane(scene, 0.68, 0.92, mats.libRulesPlaque, x0 + 0.72, fy + 1.78, z0 + 0.106, 0);
  box(scene, colliders, 0.85, 0.92, 0.42, mats.honeyOakDesk, x0 + 0.72, fy + 0.46, z0 + 0.28, true);
  // Right White 5×4 Face-Out Book-Display Cubby Rack (`X = +13.95, Z = -102.08`)
  box(scene, colliders, 1.38, 1.76, 0.34, sh.whitePlastic, 13.95, fy + 0.88, z0 + 0.24, true);
  plane(scene, 1.28, 1.64, mats.libBookshelfFilled, 13.95, fy + 0.88, z0 + 0.42, 0);

  // 3. LEFT WALL (`X = x0`, facing +X — visible immediately at yaw = 0.15!): DIDEROT BANNER + 65" SMART TV + GLASS BOOKCASE!
  plane(scene, 5.2, 0.42, mats.libDiderotBanner, x0 + 0.1, fy + 3.06, cz, Math.PI / 2);
  // Bác Hồ portrait centered under Diderot banner
  plane(scene, 0.5, 0.64, mats.bacHoPortrait, x0 + 0.1, fy + 2.38, cz, Math.PI / 2);
  // 65" Smart TV on black rolling floor stand
  box(scene, colliders, 0.56, 0.05, 0.96, sh.matteBlack, x0 + 0.44, fy + 0.06, cz);
  box(scene, colliders, 0.06, 1.35, 0.08, sh.matteBlack, x0 + 0.42, fy + 0.72, cz);
  box(scene, colliders, 0.07, 0.88, 1.48, sh.matteBlack, x0 + 0.42, fy + 1.42, cz, true);
  plane(scene, 1.4, 0.8, mats.smartboard, x0 + 0.465, fy + 1.42, cz, Math.PI / 2, true);
  // Tall 3-Door Dark Mahogany Glass-Front Bookcase (`X = x0 + 0.36, Z = -100.75`)
  box(scene, colliders, 0.48, 2.02, 1.65, mats.mahoganyWood, x0 + 0.36, fy + 1.01, -100.8, true);
  plane(scene, 1.52, 1.78, mats.libBookshelfFilled, x0 + 0.605, fy + 1.06, -100.8, Math.PI / 2);
  const bcGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 1.84), mats.glassWindow);
  bcGlass.rotation.y = Math.PI / 2;
  bcGlass.position.set(x0 + 0.62, fy + 1.06, -100.8);
  bcGlass.userData.noGTAO = true;
  scene.add(bcGlass);

  // 4. 3 PARALLEL ROWS OF POLISHED DARK-MAHOGANY READING TABLES + BRIGHT `crimsonStool` PLASTIC STOOLS!
  //    Leaves spawn (11.8, -96.2) 100% clear with open aisles on all sides!
  const tableZs = [-97.6, -99.1, -100.6];
  const tableX = 12.15;
  const tableW = 2.65;
  const tableD = 0.76;
  tableZs.forEach((tz, rIdx) => {
    // Tabletop + perimeter apron + 4 turned cylindrical legs
    box(scene, colliders, tableW, 0.05, tableD, mats.mahoganyWood, tableX, fy + 0.75, tz, true);
    box(scene, colliders, tableW - 0.14, 0.08, tableD - 0.14, mats.mahoganyWood, tableX, fy + 0.69, tz);
    for (const lx of [-tableW * 0.44, tableW * 0.44]) {
      for (const lz of [-tableD * 0.4, tableD * 0.4]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.026, 0.73, 10), mats.mahoganyWood);
        leg.position.set(tableX + lx, fy + 0.365, tz + lz);
        scene.add(leg);
      }
    }
    // 4 Bright Crimson-Red Stackable Plastic Stools (`crimsonStool`) on each side (8 per table = 24 stools!)
    for (let s = 0; s < 4; s++) {
      const sx = tableX - 0.96 + s * 0.64;
      for (const side of [-1, 1]) {
        const sz = tz + side * 0.5;
        box(scene, colliders, 0.28, 0.035, 0.28, mats.crimsonStool, sx, fy + 0.45, sz, false, true);
        for (const ox of [-0.11, 0.11]) {
          for (const oz of [-0.11, 0.11]) {
            box(scene, colliders, 0.028, 0.44, 0.028, mats.crimsonStool, sx + ox, fy + 0.22, sz + oz, false, true);
          }
        }
      }
      // Open reading books & notebooks on the mahogany table
      if ((rIdx + s) % 2 === 0) {
        box(scene, colliders, 0.28, 0.022, 0.2, sh.whitePlastic, sx, fy + 0.786, tz - 0.14, false, true);
        box(scene, colliders, 0.2, 0.026, 0.26, sh.bookColors[(rIdx + s) % sh.bookColors.length], sx + 0.08, fy + 0.788, tz + 0.16, false, true);
      }
    }
  });

  // 5. LIBRARIAN DESK (`Bàn Thủ Thư`) & `KHO SÁCH` (5-TIER BOOK STACKS, X = +14.8..+17.5)!
  // Librarian desk angled near archway opening with desktop PC, laser printer, ledger & 20L water jug
  box(scene, colliders, 1.35, 0.75, 0.68, mats.mahoganyWood, 15.65, fy + 0.375, -96.45, true);
  box(scene, colliders, 0.46, 0.3, 0.04, sh.matteBlack, 15.42, fy + 0.96, -96.45, false, true);
  plane(scene, 0.42, 0.25, mats.pcMonitorScreen, 15.42, fy + 0.96, -96.425, 0, true);
  box(scene, colliders, 0.36, 0.22, 0.32, sh.matteBlack, 16.0, fy + 0.86, -96.48, false, true); // Laser printer
  box(scene, colliders, 0.24, 0.03, 0.32, sh.bookColors[1], 15.68, fy + 0.77, -96.22, false, true); // Lending ledger
  addWaterJugDispenser(scene, mats, sh, 15.22, fy, -95.4);

  // 4 Tall 5-Tier Book Stacks packed with colorful spines (`libBookshelfFilled`) inside `Kho Sách`!
  // Rear wall shelf + 3 tall East wall & aisle bookcases
  box(scene, colliders, 2.3, 2.15, 0.42, mats.mahoganyWood, 16.15, fy + 1.075, z0 + 0.3, true);
  plane(scene, 2.2, 1.98, mats.libBookshelfFilled, 16.15, fy + 1.1, z0 + 0.52, 0);
  for (const sz of [-100.8, -99.1, -97.4]) {
    box(scene, colliders, 0.44, 2.15, 1.48, mats.mahoganyWood, x1 - 0.34, fy + 1.075, sz, true);
    plane(scene, 1.4, 1.98, mats.libBookshelfFilled, x1 - 0.57, fy + 1.1, sz, -Math.PI / 2);
  }

  // 6. Ceiling Fans, Slim White LED Tubes & Warm Bright Library Lighting!
  for (const bz of [-100.3, -96.9]) {
    addCeilingFan(readCX, fy + 3.06, bz);
    for (const lx of [10.4, 13.6, 16.2]) {
      box(scene, colliders, 1.18, 0.055, 0.12, sh.tubeGlow, lx, fy + 3.42, bz, false, true);
    }
  }
  const l1 = new THREE.PointLight(0xfff9ec, 18.0, 19, 1.25);
  l1.position.set(cx, fy + 2.85, cz);
  scene.add(l1);
}

// =========================================================================
// 5. PHÒNG TRUYỀN THỐNG 50 NĂM (`3F Khu Hiệu Bộ`, Front-Right Admin Block)
//    X ∈ [+24.6, +34.6], Z ∈ [-24.5, -11.5], floorY = 7.90
//    Open double glass doorway: (+24.5, 9.15, -18.0) facing -X
//    Spawn: (26.2, 7.9, -18.0, yaw: -Math.PI/2) looking +X straight into room!
// =========================================================================
export function buildTraditionalRoom50Yr(
  scene: THREE.Scene,
  mats: MaterialBank,
  colliders: ColliderBox[],
  addCeilingFan: (x: number, y: number, z: number) => void
): void {
  const sh = getSharedMats();
  const x0 = 24.6;
  const x1 = 34.6;
  const z0 = -24.5;
  const z1 = -11.5;
  const cx = (x0 + x1) * 0.5; // +29.6
  const cz = (z0 + z1) * 0.5; // -18.0
  const w = x1 - x0;          // 10.0m along X
  const d = z1 - z0;          // 13.0m along Z
  const fy = 7.9;
  const wallH = 3.55;         // ceiling at Y = 11.45
  const wallMidY = fy + wallH * 0.5;

  // 1. 60×60cm Mirror-Gloss Cream Porcelain Tile Floor (`pttCreamGlossTile`)
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mats.pttCreamGlossTile);
  fl.rotation.x = -Math.PI / 2;
  fl.position.set(cx, fy, cz);
  fl.receiveShadow = true;
  scene.add(fl);

  // 2. 2025 Renovated Shell:
  //    - East Feature Wall (`X = +34.52`, straight ahead of spawn!): Vertical Mahogany Wood-Slat Paneling (`pttWoodSlatWall`)!
  //    - North (`Z = -24.42`), South (`Z = -11.58`), West (`X = +24.66`, split around open double door `Z ∈ [-19.2, -16.8]`): Warm Sand Stucco!
  box(scene, colliders, 0.12, wallH, d, mats.pttWoodSlatWall, x1 - 0.08, wallMidY, cz, true);
  box(scene, colliders, w, wallH, 0.12, sh.sandWall, cx, wallMidY, z0 + 0.06, true);
  box(scene, colliders, w, wallH, 0.12, sh.sandWall, cx, wallMidY, z1 - 0.06, true);
  // Signature full-height crimson vertical pillar accent stripe on North wall beside Bác Hồ showcase!
  box(scene, colliders, 0.95, wallH, 0.05, sh.crimsonAccent, 30.25, wallMidY, z0 + 0.14);

  // West interior wall liner split cleanly around open 2.4m × 2.55m double doorway (Z ∈ [-19.2, -16.8])
  box(scene, colliders, 0.08, wallH, -19.2 - z0, sh.sandWall, x0 + 0.04, wallMidY, (z0 - 19.2) * 0.5);
  box(scene, colliders, 0.08, wallH, z1 - -16.8, sh.sandWall, x0 + 0.04, wallMidY, (-16.8 + z1) * 0.5);
  box(scene, colliders, 0.08, wallH - 2.55, 2.4, sh.sandWall, x0 + 0.04, fy + 2.55 + (wallH - 2.55) * 0.5, cz);

  // Continuous Glossy Crimson-Red Ceiling Valance / Cove Beam (`pttCrimsonCove`) wrapping ALL 4 walls!
  const coveH = 0.4;
  const coveY = fy + wallH - coveH * 0.5;
  box(scene, colliders, 0.24, coveH, d - 0.1, mats.pttCrimsonCove, x1 - 0.2, coveY, cz);
  box(scene, colliders, 0.24, coveH, d - 0.1, mats.pttCrimsonCove, x0 + 0.2, coveY, cz);
  box(scene, colliders, w - 0.1, coveH, 0.24, mats.pttCrimsonCove, cx, coveY, z0 + 0.2);
  box(scene, colliders, w - 0.1, coveH, 0.24, mats.pttCrimsonCove, cx, coveY, z1 - 0.2);

  // Flat white interior ceiling slab
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mats.stageWhiteWall);
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set(cx, fy + wallH, cz);
  scene.add(ceil);

  // 3. HERO CENTERPIECE (`X = +31.4, Z = -18.0`): 3.6m CRIMSON-BASE GLASS MUSEUM VITRINE + GENUINE MINIATURE 3D SA BÀN!
  const vitX = 31.45;
  const vitZ = -18.0;
  const vitW = 1.48; // along X
  const vitL = 3.6;  // along Z
  const baseH = 0.72;
  const hoodH = 0.44;
  const deckY = fy + baseH; // 8.62

  // Bright crimson-red base pedestal (`pttCrimsonCove`) + 4 black caster wheels
  box(scene, colliders, vitW, baseH - 0.06, vitL, mats.pttCrimsonCove, vitX, fy + 0.06 + (baseH - 0.06) * 0.5, vitZ, true);
  for (const wx of [-vitW * 0.42, vitW * 0.42]) {
    for (const wz of [-vitL * 0.44, vitL * 0.44]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.04, 8), sh.matteBlack);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(vitX + wx, fy + 0.032, vitZ + wz);
      scene.add(wheel);
    }
  }
  // Wraparound Stainless-Steel Tubular Guard Bumper Rail (`chromeMetal`)
  const railY = deckY - 0.05;
  box(scene, colliders, 0.028, 0.028, vitL + 0.24, mats.chromeMetal, vitX - vitW * 0.5 - 0.12, railY, vitZ, false, true);
  box(scene, colliders, 0.028, 0.028, vitL + 0.24, mats.chromeMetal, vitX + vitW * 0.5 + 0.12, railY, vitZ, false, true);
  box(scene, colliders, vitW + 0.24, 0.028, 0.028, mats.chromeMetal, vitX, railY, vitZ - vitL * 0.5 - 0.12, false, true);
  box(scene, colliders, vitW + 0.24, 0.028, 0.028, mats.chromeMetal, vitX, railY, vitZ + vitL * 0.5 + 0.12, false, true);

  // MINIATURE 3D ARCHITECTURAL SCALE MODEL (`SA BÀN`) OF TRƯỜNG THPT SỐ 1 TƯ NGHĨA INSIDE VITRINE!
  // Base ground board (1:60 miniature campus oriented with Main Gate on -Z end, Stage & Soccer/Pool on +Z end!)
  box(scene, colliders, vitW - 0.1, 0.03, vitL - 0.1, mats.courtyardGreyTile, vitX, deckY + 0.015, vitZ, false, true);
  // Miniature QL1A asphalt strip + 4-pillar taupe Main Gate
  box(scene, colliders, vitW - 0.14, 0.015, 0.22, mats.asphaltRoad, vitX, deckY + 0.034, vitZ - 1.58, false, true);
  box(scene, colliders, 0.34, 0.1, 0.05, mats.gateTaupeWall, vitX, deckY + 0.08, vitZ - 1.38, false, true);
  // Miniature Khu Hiệu Bộ (sage-green roof) + Monument Lawn Island
  box(scene, colliders, 0.22, 0.16, 0.48, mats.ivoryAdminWall, vitX + 0.42, deckY + 0.11, vitZ - 1.05, false, true);
  box(scene, colliders, 0.24, 0.04, 0.5, mats.sageGreenRoof, vitX + 0.42, deckY + 0.21, vitZ - 1.05, false, true);
  box(scene, colliders, 0.18, 0.02, 0.22, sh.miniGrass, vitX + 0.18, deckY + 0.04, vitZ - 1.06, false, true);
  // Miniature Dãy A (North, red roof), Dãy B (South-Center, red roof), Dãy C (Far-South, red roof) + Blue Căn-tin awning!
  for (const [mx, mz, mw, ml] of [
    [0.34, -0.25, 0.18, 0.92],  // Dãy A
    [-0.18, -0.25, 0.16, 0.92], // Dãy B
    [-0.54, -0.1, 0.16, 1.35]   // Dãy C
  ]) {
    box(scene, colliders, mw, 0.13, ml, mats.innerYellowWall, vitX + mx, deckY + 0.095, vitZ + mz, false, true);
    box(scene, colliders, mw + 0.03, 0.04, ml + 0.03, mats.redClayRoof, vitX + mx, deckY + 0.18, vitZ + mz, false, true);
  }
  box(scene, colliders, 0.12, 0.04, 0.42, mats.blueCorrugatedRoof, vitX - 0.32, deckY + 0.07, vitZ - 0.65, false, true);
  // Miniature 3-Story Golden Stage Block w/ Teal Roof + Tiny Central Flagpole!
  box(scene, colliders, 0.68, 0.18, 0.2, mats.goldenPilaster, vitX + 0.08, deckY + 0.12, vitZ + 0.42, false, true);
  box(scene, colliders, 0.72, 0.045, 0.24, mats.tealStageRoof, vitX + 0.08, deckY + 0.23, vitZ + 0.42, false, true);
  const miniPole = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.22, 6), mats.chromeMetal);
  miniPole.position.set(vitX + 0.06, deckY + 0.14, vitZ - 0.25);
  miniPole.userData.noGTAO = true;
  scene.add(miniPole);
  // Miniature Green Turf Soccer Field + Blue 25m NW Swimming Pool + NW Gym + SW Auditorium!
  box(scene, colliders, 0.78, 0.02, 0.56, sh.miniGrass, vitX + 0.06, deckY + 0.04, vitZ + 1.12, false, true);
  box(scene, colliders, 0.22, 0.022, 0.36, sh.miniWater, vitX + 0.54, deckY + 0.042, vitZ + 1.15, false, true);
  box(scene, colliders, 0.26, 0.14, 0.34, mats.ivoryAdminWall, vitX + 0.52, deckY + 0.1, vitZ + 0.28, false, true);
  box(scene, colliders, 0.28, 0.04, 0.36, mats.sageGreenRoof, vitX + 0.52, deckY + 0.19, vitZ + 0.28, false, true);
  box(scene, colliders, 0.28, 0.12, 0.38, mats.ivoryAdminWall, vitX - 0.48, deckY + 0.09, vitZ + 1.05, false, true);
  box(scene, colliders, 0.3, 0.04, 0.4, mats.oliveAuditoriumRoof, vitX - 0.48, deckY + 0.17, vitZ + 1.05, false, true);
  // Tiny green courtyard trees dotting the scale model!
  for (const [tx, tz] of [
    [-0.02, -0.78], [0.16, -0.58], [-0.36, 0.1], [-0.36, 0.42], [0.18, 0.1], [-0.04, -0.02], [0.46, -0.55]
  ]) {
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.045, 7, 6), sh.leafGreen);
    crown.position.set(vitX + tx, deckY + 0.09, vitZ + tz);
    crown.userData.noGTAO = true;
    scene.add(crown);
  }

  // Crystal-clear frameless glass vitrine hood + aluminum corner trim
  const hood = new THREE.Mesh(new THREE.BoxGeometry(vitW - 0.02, hoodH, vitL - 0.02), mats.glassWindow);
  hood.position.set(vitX, deckY + hoodH * 0.5, vitZ);
  hood.userData.noGTAO = true;
  scene.add(hood);

  // 4. FRONT-LEFT CEREMONIAL BÁC HỒ BUST & NATIONAL STANDARD FLAG 3-TIER GLASS SHOWCASE (`X = +29.0, Z = -23.75`)
  const scX = 29.0;
  const scZ = z0 + 0.62;
  const scW = 1.05;
  const scD = 0.62;
  const scH = 2.18;
  // White aluminum frame + crimson velvet back panel + 3 shelf tiers
  box(scene, colliders, scW, 0.38, scD, sh.whitePlastic, scX, fy + 0.19, scZ, true);
  box(scene, colliders, scW - 0.04, scH - 0.38, 0.04, sh.redVelvet, scX, fy + 0.38 + (scH - 0.38) * 0.5, scZ - scD * 0.46);
  for (const sy of [1.02, 1.56, scH]) {
    box(scene, colliders, scW, 0.035, scD, sh.whitePlastic, scX, fy + sy, scZ);
  }
  for (const sx of [-scW * 0.48, scW * 0.48]) {
    for (const sz of [-scD * 0.48, scD * 0.48]) {
      box(scene, colliders, 0.04, scH, 0.04, sh.whitePlastic, scX + sx, fy + scH * 0.5, scZ + sz);
    }
  }
  const scGlass = new THREE.Mesh(new THREE.BoxGeometry(scW - 0.02, scH - 0.4, scD - 0.02), mats.glassWindow);
  scGlass.position.set(scX, fy + 0.38 + (scH - 0.4) * 0.5, scZ);
  scGlass.userData.noGTAO = true;
  scene.add(scGlass);

  // Top Shelf: Sculpted 3D Golden/Bronze Bác Hồ Bust!
  const bustY = fy + 1.58;
  box(scene, colliders, 0.24, 0.08, 0.18, sh.goldCup, scX, bustY + 0.04, scZ, false, true);
  const bTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.22, 12), sh.goldCup);
  bTorso.scale.set(1.2, 1, 0.65);
  bTorso.position.set(scX, bustY + 0.19, scZ);
  const bHead = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 12), sh.goldCup);
  bHead.scale.set(0.88, 1.15, 0.94);
  bHead.position.set(scX, bustY + 0.38, scZ);
  scene.add(bTorso, bHead);

  // Middle Shelf: Crimson Velvet `pttNationalStandardFlag` (`ĐẠT CHUẨN QUỐC GIA`)
  plane(scene, 0.72, 0.46, mats.pttNationalStandardFlag, scX, fy + 1.3, scZ + 0.08, 0);
  // Bottom Shelf: Framed `pttLaborMedal` (`HUÂN CHƯƠNG LAO ĐỘNG HẠNG BA`)
  box(scene, colliders, 0.68, 0.48, 0.04, sh.goldCup, scX, fy + 0.68, scZ + 0.06);
  plane(scene, 0.62, 0.42, mats.pttLaborMedal, scX, fy + 0.68, scZ + 0.085, 0);

  // 5. FOREGROUND MAHOGANY SALON & ROYAL-BLUE CLOTH VINTAGE TYPEWRITER DESK (`X = +28.4, Z = -14.8`, clear of spawn!)
  // Wooden desk draped in `pttBlueCloth` + 3D sculpted vintage mechanical typewriter
  const twX = 28.4;
  const twZ = -15.3;
  box(scene, colliders, 1.28, 0.74, 0.72, mats.mahoganyWood, twX, fy + 0.37, twZ, true);
  box(scene, colliders, 1.34, 0.04, 0.78, mats.pttBlueCloth, twX, fy + 0.75, twZ);
  box(scene, colliders, 1.34, 0.42, 0.03, mats.pttBlueCloth, twX, fy + 0.54, twZ - 0.39);
  box(scene, colliders, 1.34, 0.42, 0.03, mats.pttBlueCloth, twX, fy + 0.54, twZ + 0.39);
  box(scene, colliders, 0.03, 0.42, 0.78, mats.pttBlueCloth, twX - 0.67, fy + 0.54, twZ);
  box(scene, colliders, 0.03, 0.42, 0.78, mats.pttBlueCloth, twX + 0.67, fy + 0.54, twZ);

  // 3D Sculpted Vintage Mechanical Typewriter (`máy đánh chữ cơ`) atop blue desk!
  box(scene, colliders, 0.42, 0.14, 0.36, sh.beigeVintage, twX, fy + 0.84, twZ, false, true);
  box(scene, colliders, 0.48, 0.07, 0.1, sh.matteBlack, twX, fy + 0.94, twZ + 0.08, false, true); // Platen carriage
  const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.52, 10), sh.matteBlack);
  roller.rotation.z = Math.PI / 2;
  roller.position.set(twX, fy + 0.95, twZ + 0.08);
  roller.userData.noGTAO = true;
  scene.add(roller);
  box(scene, colliders, 0.36, 0.04, 0.16, sh.whitePlastic, twX, fy + 0.82, twZ - 0.12, false, true); // Ivory keybank
  // Vintage grey padded swivel chair tucked beside typewriter desk
  box(scene, colliders, 0.46, 0.08, 0.44, sh.cabinetGrey, twX - 0.92, fy + 0.46, twZ, false, true);
  box(scene, colliders, 0.08, 0.48, 0.44, sh.cabinetGrey, twX - 1.12, fy + 0.72, twZ, false, true);
  const chairBase = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.24, 0.44, 10), sh.matteBlack);
  chairBase.position.set(twX - 0.92, fy + 0.22, twZ);
  scene.add(chairBase);

  // Carved Mahogany Vietnamese Salon Sofa (`bộ bàn ghế gỗ tiếp khách`, facing -Z beside typewriter table)
  box(scene, colliders, 1.95, 0.42, 0.68, mats.mahoganyWood, 28.5, fy + 0.21, -13.35, true);
  box(scene, colliders, 1.95, 0.64, 0.1, mats.mahoganyWood, 28.5, fy + 0.68, -13.06);
  box(scene, colliders, 0.12, 0.4, 0.68, mats.mahoganyWood, 27.58, fy + 0.52, -13.35);
  box(scene, colliders, 0.12, 0.4, 0.68, mats.mahoganyWood, 29.42, fy + 0.52, -13.35);

  // 6. PERIMETER GLASS TROPHY CABINETS, VINTAGE `VOLTRON` CRT & HERITAGE BOARDS!
  // Rear-flanking low white-aluminum glass cabinets along wood-slat East wall (`Z = -22.2` & `Z = -13.8`)
  for (const [czCab, hasCrt] of [[-22.2, true], [-13.8, false]] as [number, boolean][]) {
    const cabX = x1 - 0.52;
    box(scene, colliders, 0.68, 0.52, 2.25, sh.whitePlastic, cabX, fy + 0.26, czCab, true);
    const cg = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.88, 2.18), mats.glassWindow);
    cg.position.set(cabX, fy + 0.96, czCab);
    cg.userData.noGTAO = true;
    scene.add(cg);
    box(scene, colliders, 0.68, 0.04, 2.25, sh.whitePlastic, cabX, fy + 1.42, czCab);
    if (hasCrt) {
      // Vintage beige/grey `VOLTRON` CRT Monitor (`MÁY VI TÍNH ĐẦU TIÊN CỦA TRƯỜNG`)!
      box(scene, colliders, 0.42, 0.38, 0.42, sh.beigeVintage, cabX, fy + 0.74, czCab - 0.35, false, true);
      plane(scene, 0.32, 0.26, sh.matteBlack, cabX - 0.215, fy + 0.76, czCab - 0.35, -Math.PI / 2, true);
      box(scene, colliders, 0.18, 0.03, 0.44, sh.beigeVintage, cabX - 0.12, fy + 0.55, czCab + 0.3, false, true);
    } else {
      // 4 Golden Academic Trophy Cups inside right showcase!
      for (const tz of [-0.72, -0.24, 0.24, 0.72]) {
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.06, 0.36, 12), sh.goldCup);
        cup.position.set(cabX, fy + 0.72, czCab + tz);
        scene.add(cup);
      }
    }
  }

  // Wall-mounted Heritage Boards: `LÃNH ĐẠO NHÀ TRƯỜNG QUA CÁC THỜI KỲ` (`pttPrincipalsBoard`), 50-Yr `traditionBoard` & Bronze Đông Sơn Drum!
  box(scene, colliders, 2.95, 1.48, 0.06, sh.goldCup, 31.8, fy + 1.98, z1 - 0.16);
  plane(scene, 2.85, 1.38, mats.pttPrincipalsBoard, 31.8, fy + 1.98, z1 - 0.195, Math.PI);

  box(scene, colliders, 0.07, 1.62, 3.25, sh.goldCup, x1 - 0.16, fy + 2.22, cz);
  plane(scene, 3.15, 1.52, mats.traditionBoard, x1 - 0.205, fy + 2.22, cz, -Math.PI / 2);

  // Framed Bronze Đông Sơn Drum Relief on Maroon Velvet (North wall, right of crimson accent!)
  box(scene, colliders, 1.32, 1.32, 0.06, sh.velvetMaroon, 32.35, fy + 2.02, z0 + 0.15);
  const drumRelief = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.04, 24), sh.goldCup);
  drumRelief.rotation.x = Math.PI / 2;
  drumRelief.position.set(32.35, fy + 2.02, z0 + 0.19);
  scene.add(drumRelief);

  // White Porcelain Floor Vase overflowing with Yellow Flowers beside entrance
  const fVase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.62, 14), sh.whitePlastic);
  fVase.position.set(25.35, fy + 0.31, -21.2);
  scene.add(fVase);
  for (const [ox, oy, oz] of [[0, 0.72, 0], [0.1, 0.66, 0.08], [-0.1, 0.68, -0.06], [0.06, 0.62, -0.1]]) {
    const flw = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), sh.flowerYellow);
    flw.position.set(25.35 + ox, fy + oy, -21.2 + oz);
    flw.userData.noGTAO = true;
    scene.add(flw);
  }

  // 7. 3 Ceiling Fans + Surface-Mounted Bright White LED Linear Battens + Warm Museum Gallery Lighting!
  for (const fz of [-22.0, -18.0, -14.0]) {
    addCeilingFan(cx, fy + 3.08, fz);
    for (const lx of [26.8, 32.2]) {
      box(scene, colliders, 1.35, 0.06, 0.16, sh.tubeGlow, lx, fy + 3.44, fz, false, true);
    }
  }
  const l1 = new THREE.PointLight(0xfff5e4, 21.0, 22, 1.25);
  l1.position.set(29.8, fy + 2.85, cz);
  scene.add(l1);
}
