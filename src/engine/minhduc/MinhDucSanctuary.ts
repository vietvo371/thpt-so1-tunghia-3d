import * as THREE from 'three';
import type { ColliderBox } from '../WorldTypes';
import type { MinhDucMaterialBank } from './MinhDucMaterials';

/**
 * Museum-Grade Sculpted Buddhist Statues & Walkable Sacred Interiors for Chùa Minh Đức
 * (Núi Thiên Mã, TP. Quảng Ngãi — 100% Photo-Verified 2026 Blueprint).
 *
 * All static geometry is added directly to `parent` (`MinhDucBuilder.group`) BEFORE
 * `batchStaticGroup()` runs so thousands of ornate lotus petals, columns, reliefs,
 * and statues merge into ultra-fast batched draw calls (`castShadow = false` inside
 * sanctuaries so shadow pass stays locked at 60 FPS!).
 */

interface SharedSanctuaryMats {
  hairDark: THREE.MeshStandardMaterial;
  brocadeRug: THREE.MeshStandardMaterial;
  cushionTaupe: THREE.MeshStandardMaterial;
  goldBright: THREE.MeshStandardMaterial;
  whiteMarble: THREE.MeshStandardMaterial;
  blueCollar: THREE.MeshStandardMaterial;
  emeraldPanel: THREE.MeshStandardMaterial;
  rockDark: THREE.MeshStandardMaterial;
  warmCandleGlow: THREE.MeshStandardMaterial;
  clerestoryGlow: THREE.MeshBasicMaterial;
  guardianArmor: THREE.MeshStandardMaterial;
  elephantWhite: THREE.MeshStandardMaterial;
  lionBlueGold: THREE.MeshStandardMaterial;
  crimsonSilk: THREE.MeshStandardMaterial;
  darkBronze: THREE.MeshStandardMaterial;
  plumBronze: THREE.MeshStandardMaterial;
}

let sharedCache: SharedSanctuaryMats | null = null;
function getShared(): SharedSanctuaryMats {
  if (sharedCache) return sharedCache;
  const mk = (color: number, roughness = 0.55, metalness = 0.08) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  sharedCache = {
    hairDark: mk(0x1b2028, 0.72, 0.05),
    brocadeRug: mk(0x8e1b18, 0.9, 0.0),
    cushionTaupe: mk(0x80644e, 0.92, 0.0),
    goldBright: mk(0xe4b83b, 0.26, 0.8),
    whiteMarble: mk(0xefede8, 0.48, 0.04),
    blueCollar: mk(0x3a548d, 0.52, 0.12),
    emeraldPanel: mk(0x1d5446, 0.45, 0.1),
    rockDark: mk(0x4c4f54, 0.9, 0.02),
    warmCandleGlow: new THREE.MeshStandardMaterial({
      color: 0xffe8a3,
      emissive: 0xffb733,
      emissiveIntensity: 1.4,
      roughness: 0.25
    }),
    clerestoryGlow: new THREE.MeshBasicMaterial({ color: 0xeaf4ff }),
    guardianArmor: mk(0x2d6b56, 0.36, 0.52),
    elephantWhite: mk(0xf1efe9, 0.62, 0.04),
    lionBlueGold: mk(0x2b6e8c, 0.48, 0.25),
    crimsonSilk: mk(0xa81c1c, 0.62, 0.08),
    darkBronze: mk(0x4f3828, 0.34, 0.66),
    plumBronze: mk(0x6d404a, 0.32, 0.62)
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

/** Builds a sculpted 2-tier radiating lotus pedestal (`Đài Sen`) */
function addLotusThrone(
  parent: THREE.Object3D,
  petalMat: THREE.Material,
  trimMat: THREE.Material,
  x: number,
  baseY: number,
  z: number,
  radius: number,
  height: number,
  petals = 18,
  cast = false
): void {
  // Lower inverted lotus ring + waist + upper upturned lotus ring
  addMesh(parent, new THREE.CylinderGeometry(radius * 0.86, radius * 0.96, height * 0.34, 20), trimMat, x, baseY + height * 0.17, z, { cast });
  addMesh(parent, new THREE.CylinderGeometry(radius * 0.98, radius * 0.82, height * 0.56, 20), petalMat, x, baseY + height * 0.62, z, { cast });
  addMesh(parent, new THREE.CylinderGeometry(radius * 0.96, radius * 0.96, height * 0.14, 20), trimMat, x, baseY + height * 0.94, z, { cast });

  const petalGeo = new THREE.SphereGeometry(radius * 0.24, 8, 6);
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * Math.PI * 2;
    const px = x + Math.cos(a) * radius * 0.88;
    const pz = z + Math.sin(a) * radius * 0.88;
    addMesh(parent, petalGeo, petalMat, px, baseY + height * 0.65, pz, {
      ry: -a + Math.PI / 2,
      rx: -0.22,
      sx: 0.95,
      sy: (height * 0.58) / (radius * 0.44),
      sz: 0.48,
      cast
    });
  }
}

/** Builds a sculpted pointed flame mandorla + circular head halo (`Hào Quang Lửa`) */
function addFlameMandorla(
  parent: THREE.Object3D,
  haloMat: THREE.Material,
  accentMat: THREE.Material,
  x: number,
  baseY: number,
  z: number,
  width: number,
  height: number,
  rotY = 0
): void {
  const g = new THREE.Group();
  g.position.set(x, baseY, z);
  g.rotation.y = rotY;

  // Pointed almond-shaped flame body halo (nested layered sculpted rings)
  const bodyRing = new THREE.Mesh(new THREE.TorusGeometry(width * 0.44, width * 0.055, 8, 24), haloMat);
  bodyRing.scale.set(1.0, height / (width * 0.92), 0.38);
  bodyRing.position.set(0, height * 0.48, 0);
  bodyRing.userData.noGTAO = true;
  g.add(bodyRing);

  const innerDisc = new THREE.Mesh(new THREE.CylinderGeometry(width * 0.42, width * 0.42, 0.08, 24), accentMat);
  innerDisc.rotation.x = Math.PI / 2;
  innerDisc.scale.set(1.0, 1.0, height / (width * 0.92));
  innerDisc.position.set(0, height * 0.48, -0.06);
  innerDisc.userData.noGTAO = true;
  g.add(innerDisc);

  // Sculpted radiating flame tongues around outer arch
  const flames = 15;
  const fGeo = new THREE.ConeGeometry(width * 0.065, width * 0.22, 5);
  for (let i = 0; i < flames; i++) {
    const t = -0.78 + (i / (flames - 1)) * 1.56; // radians from top
    const fx = Math.sin(t) * width * 0.48;
    const fy = height * 0.48 + Math.cos(t) * height * 0.48;
    const fl = new THREE.Mesh(fGeo, haloMat);
    fl.position.set(fx, fy, 0.02);
    fl.rotation.z = -t;
    fl.scale.set(1, 1, 0.35);
    fl.userData.noGTAO = true;
    g.add(fl);
  }

  // Radiant circular head halo
  const headHalo = new THREE.Mesh(new THREE.TorusGeometry(width * 0.21, width * 0.026, 8, 22), haloMat);
  headHalo.position.set(0, height * 0.78, 0.06);
  headHalo.userData.noGTAO = true;
  g.add(headHalo);

  parent.add(g);
}

/**
 * Reusable Museum-Grade Seated Buddha Sculpture (`scale` = total height from lotus seat to crown top!).
 * Supports exact 2026 Chùa Minh Đức polychrome & jewel-toned robes + exact mudras:
 * - `'dhyana'`      : Both hands in meditation lap (`Phật Thích Ca`)
 * - `'right_raised'`: Right hand raised in Vitarka/Abhaya (`Phật A Di Đà`)
 * - `'left_raised'` : Left hand raised in Vitarka/Abhaya (`Phật Dược Sư`)
 */
function addSeatedBuddhaSculpture(
  parent: THREE.Object3D,
  mats: MinhDucMaterialBank,
  sh: SharedSanctuaryMats,
  x: number,
  seatY: number,
  z: number,
  bodyH: number,
  robeMat: THREE.Material,
  skinMat: THREE.Material,
  mudra: 'dhyana' | 'right_raised' | 'left_raised',
  opts?: {
    rotY?: number;
    collarMat?: THREE.Material;
    haloMat?: THREE.Material;
    hairMat?: THREE.Material;
    urna?: boolean;
    cast?: boolean;
  }
): void {
  const g = new THREE.Group();
  g.position.set(x, seatY, z);
  g.rotation.y = opts?.rotY ?? 0;

  const s = bodyH / 16.8; // Normalized to 21m hero Buddha (`bodyH = 16.8m` above `4.2m` lotus throne!)
  const cast = opts?.cast ?? false;
  const hairMat = opts?.hairMat ?? sh.hairDark;

  // 1. Cross-legged lotus posture (`Kiết Già` — broad sculpted folded thighs/knees)
  const kneeBar = new THREE.Mesh(new THREE.CapsuleGeometry(1.75 * s, 7.6 * s, 10, 16), robeMat);
  kneeBar.rotation.z = Math.PI / 2;
  kneeBar.scale.set(1.0, 1.0, 1.48);
  kneeBar.position.set(0, 1.65 * s, 0.75 * s);
  kneeBar.castShadow = cast;
  g.add(kneeBar);

  for (const side of [-1, 1]) {
    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(1.85 * s, 12, 10), robeMat);
    kneeCap.scale.set(1.15, 0.88, 1.25);
    kneeCap.position.set(side * 4.25 * s, 1.55 * s, 1.2 * s);
    kneeCap.castShadow = cast;
    g.add(kneeCap);
  }
  // Central tucked feet & draped front robe folds
  const lapDrape = new THREE.Mesh(new THREE.SphereGeometry(2.1 * s, 12, 10), robeMat);
  lapDrape.scale.set(1.3, 0.72, 0.95);
  lapDrape.position.set(0, 1.85 * s, 2.05 * s);
  g.add(lapDrape);

  // 2. Sculpted Robed Torso + Broad Rounded Shoulders + Gold Collar / Bare Chest + `卍` Emblem
  const torsoProfile = [
    new THREE.Vector2(3.3 * s, 1.8 * s),
    new THREE.Vector2(3.0 * s, 4.2 * s),
    new THREE.Vector2(2.75 * s, 6.2 * s),
    new THREE.Vector2(3.55 * s, 8.8 * s),
    new THREE.Vector2(3.7 * s, 10.1 * s),
    new THREE.Vector2(2.2 * s, 11.2 * s),
    new THREE.Vector2(1.15 * s, 11.6 * s)
  ];
  const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoProfile, 20), robeMat);
  torso.scale.set(1.12, 1.0, 0.78);
  torso.castShadow = cast;
  g.add(torso);

  // Bare porcelain-peach upper chest V-window + gold chest collar & `卍` emblem
  const chestSkin = new THREE.Mesh(new THREE.SphereGeometry(1.55 * s, 14, 10), skinMat);
  chestSkin.scale.set(1.05, 1.12, 0.58);
  chestSkin.position.set(0, 9.7 * s, 2.05 * s);
  g.add(chestSkin);

  const collarMat = opts?.collarMat ?? sh.goldBright;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(1.55 * s, 0.26 * s, 8, 18, Math.PI * 1.15), collarMat);
  collar.rotation.z = Math.PI * 0.92;
  collar.rotation.x = 0.25;
  collar.position.set(0, 9.35 * s, 2.25 * s);
  g.add(collar);

  // Golden swastika `卍` badge on center chest
  const sw1 = new THREE.Mesh(new THREE.BoxGeometry(0.65 * s, 0.14 * s, 0.08 * s), sh.goldBright);
  sw1.position.set(0, 9.85 * s, 2.9 * s);
  const sw2 = new THREE.Mesh(new THREE.BoxGeometry(0.14 * s, 0.65 * s, 0.08 * s), sh.goldBright);
  sw2.position.set(0, 9.85 * s, 2.9 * s);
  sw1.userData.noGTAO = true;
  sw2.userData.noGTAO = true;
  g.add(sw1, sw2);

  // 3. Sculpted Arms & Exact Mudras with Seamless Shoulder/Elbow/Wrist Sphere Joints (ZERO detached cylinder caps!)
  // Statue faces +Z: statue's RIGHT side is -X (viewer's LEFT), statue's LEFT side is +X (viewer's RIGHT)!
  const yUp = new THREE.Vector3(0, 1, 0);
  const addLimbSeg = (pA: THREE.Vector3, pB: THREE.Vector3, rTop: number, rBot: number, mat: THREE.Material) => {
    const dir = new THREE.Vector3().subVectors(pB, pA);
    const len = dir.length();
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(rBot, rTop, len, 12), mat);
    cyl.position.lerpVectors(pA, pB, 0.5);
    cyl.quaternion.setFromUnitVectors(yUp, dir.normalize());
    cyl.castShadow = cast;
    g.add(cyl);
  };

  const addArm = (side: -1 | 1, raised: boolean) => {
    const pShoulder = new THREE.Vector3(side * 3.65 * s, 9.65 * s, 0.15 * s);
    const pElbow = raised
      ? new THREE.Vector3(side * 4.1 * s, 5.55 * s, 0.95 * s)
      : new THREE.Vector3(side * 3.95 * s, 5.2 * s, 0.85 * s);
    const pWrist = raised
      ? new THREE.Vector3(side * 3.15 * s, 8.85 * s, 2.45 * s)
      : new THREE.Vector3(side * 1.1 * s, 3.55 * s, 2.55 * s);

    // Smooth sphere joints eliminate ALL open cylinder gaps at shoulders, elbows & wrists!
    const shBall = new THREE.Mesh(new THREE.SphereGeometry(1.18 * s, 12, 10), robeMat);
    shBall.position.copy(pShoulder);
    const elBall = new THREE.Mesh(new THREE.SphereGeometry(0.92 * s, 12, 10), robeMat);
    elBall.position.copy(pElbow);
    const wrBall = new THREE.Mesh(new THREE.SphereGeometry(0.68 * s, 10, 8), robeMat);
    wrBall.position.copy(pWrist);
    g.add(shBall, elBall, wrBall);

    addLimbSeg(pShoulder, pElbow, 1.08 * s, 0.92 * s, robeMat);
    addLimbSeg(pElbow, pWrist, 0.9 * s, 0.68 * s, robeMat);

    if (raised) {
      // Raised Vitarka/Abhaya hand palm facing +Z extending cleanly from wrist!
      const palm = new THREE.Mesh(new THREE.BoxGeometry(1.12 * s, 1.68 * s, 0.4 * s), skinMat);
      palm.position.set(pWrist.x, pWrist.y + 0.95 * s, pWrist.z + 0.18 * s);
      const fingers = new THREE.Mesh(new THREE.CapsuleGeometry(0.42 * s, 0.85 * s, 6, 8), skinMat);
      fingers.position.set(pWrist.x, pWrist.y + 1.95 * s, pWrist.z + 0.2 * s);
      fingers.scale.set(1.25, 1.0, 0.45);
      g.add(palm, fingers);
    } else {
      // Serene Dhyana hand resting palm-upward cleanly in lap!
      const hand = new THREE.Mesh(new THREE.BoxGeometry(1.45 * s, 0.34 * s, 0.88 * s), skinMat);
      hand.position.set(side * 0.55 * s, 3.45 * s, 2.75 * s);
      g.add(hand);
    }
  };
  addArm(-1, mudra === 'right_raised');
  addArm(1, mudra === 'left_raised');

  // 4. Neck, Serene Oval Head, Elongated Earlobes, Snail-Curl Hair Crown + Ushnisha + Crimson Urna!
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(1.12 * s, 1.32 * s, 1.45 * s, 14), skinMat);
  neck.position.set(0, 12.1 * s, 0.25 * s);
  g.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(1.92 * s, 18, 16), skinMat);
  head.scale.set(0.92, 1.14, 0.98);
  head.position.set(0, 14.15 * s, 0.35 * s);
  head.castShadow = cast;
  g.add(head);

  // Subtle nose bridge, dark meditative brows/eyes & warm crimson Urna jewel
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.28 * s, 0.78 * s, 6), skinMat);
  nose.rotation.x = Math.PI * 0.35;
  nose.position.set(0, 13.95 * s, 2.22 * s);
  g.add(nose);

  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.26 * s, 1.35 * s, 6, 8), skinMat);
    ear.position.set(side * 1.82 * s, 13.7 * s, 0.25 * s);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.72 * s, 0.1 * s, 0.1 * s), hairMat);
    brow.position.set(side * 0.62 * s, 14.52 * s, 2.02 * s);
    brow.rotation.z = side * -0.14;
    g.add(ear, brow);
  }
  if (opts?.urna !== false) {
    const urna = new THREE.Mesh(new THREE.SphereGeometry(0.18 * s, 10, 8), mats.urnaRed);
    urna.position.set(0, 14.68 * s, 2.15 * s);
    urna.userData.noGTAO = true;
    g.add(urna);
  }

  // Dark snail-curl hair cap + prominent Buddha Ushnisha topknot
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(2.02 * s, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
  hairCap.scale.set(0.96, 1.06, 1.02);
  hairCap.position.set(0, 14.42 * s, 0.25 * s);
  const ushnisha = new THREE.Mesh(new THREE.SphereGeometry(0.96 * s, 14, 10), hairMat);
  ushnisha.scale.set(1.0, 0.85, 1.0);
  ushnisha.position.set(0, 16.55 * s, 0.18 * s);
  g.add(hairCap, ushnisha);

  // Back halo mandorla
  if (opts?.haloMat) {
    addFlameMandorla(g, opts.haloMat, mats.goldRidge, 0, 1.0 * s, -2.15 * s, 11.4 * s, 18.8 * s);
  }

  parent.add(g);
}

/** Sculpted gilded standing Quan Âm statue (~2.4m tall) for Đại Hùng Bảo Điện side colonnades */
function addStandingGoldenQuanAm(
  parent: THREE.Object3D,
  mats: MinhDucMaterialBank,
  x: number,
  floorY: number,
  z: number,
  rotY: number
): void {
  const g = new THREE.Group();
  g.position.set(x, floorY, z);
  g.rotation.y = rotY;
  // 0.85m gilded stepped square pedestal
  addMesh(g, new THREE.BoxGeometry(0.84, 0.85, 0.72), mats.goldColumn, 0, 0.425, 0);
  addMesh(g, new THREE.CylinderGeometry(0.32, 0.24, 0.2, 10), mats.goldRidge, 0, 0.95, 0);
  // Draped slender 2.2m gilded figure + pointed flame backplate
  addMesh(g, new THREE.CylinderGeometry(0.18, 0.28, 1.48, 10), mats.jewelGold, 0, 1.78, 0);
  addMesh(g, new THREE.SphereGeometry(0.22, 10, 8), mats.jewelGold, 0, 2.52, 0, { sx: 1.25, sy: 0.9, sz: 0.78 });
  addMesh(g, new THREE.SphereGeometry(0.15, 10, 8), mats.jewelGold, 0, 2.84, 0, { sy: 1.15 });
  addMesh(g, new THREE.ConeGeometry(0.13, 0.26, 8), mats.jewelGold, 0, 3.08, 0);
  // Flame halo
  const halo = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.05, 16), mats.goldRidge);
  halo.rotation.x = Math.PI / 2;
  halo.scale.set(0.85, 1, 1.85);
  halo.position.set(0, 2.15, -0.22);
  halo.userData.noGTAO = true;
  g.add(halo);
  parent.add(g);
}

/** Sculpted ornate cast-bronze tripod incense burner (`Đỉnh Đồng Tam Túc`) */
function addBronzeTripodUrn(
  parent: THREE.Object3D,
  mats: MinhDucMaterialBank,
  x: number,
  baseY: number,
  z: number,
  scale = 1.0
): void {
  const g = new THREE.Group();
  g.position.set(x, baseY, z);
  const m = mats.bronzeIncense;
  // 3 tripod legs + round cauldron belly + twin dragon handles + pierced lid + Nghê finial
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
    addMesh(g, new THREE.CylinderGeometry(0.06 * scale, 0.05 * scale, 0.42 * scale, 8), m, Math.cos(a) * 0.28 * scale, 0.21 * scale, Math.sin(a) * 0.28 * scale);
  }
  addMesh(g, new THREE.SphereGeometry(0.42 * scale, 14, 10), m, 0, 0.62 * scale, 0, { sy: 0.82 });
  addMesh(g, new THREE.CylinderGeometry(0.36 * scale, 0.34 * scale, 0.16 * scale, 14), m, 0, 0.94 * scale, 0);
  addMesh(g, new THREE.SphereGeometry(0.34 * scale, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), m, 0, 1.02 * scale, 0);
  addMesh(g, new THREE.SphereGeometry(0.11 * scale, 8, 6), m, 0, 1.38 * scale, 0);
  for (const s of [-1, 1]) {
    addMesh(g, new THREE.TorusGeometry(0.14 * scale, 0.032 * scale, 6, 10), m, s * 0.46 * scale, 0.78 * scale, 0);
  }
  parent.add(g);
}

// =========================================================================
// 1. WALKABLE `ĐẠI HÙNG BẢO ĐIỆN` INTERIOR (HERO MAIN SANCTUARY!)
//    X ∈ [-129.0, -80.0] (49m W), Z ∈ [-92.0, -52.0] (40m D),
//    Floor Y = +4.20m, Painted Sky Ceiling Y = +30.0m (26m H!)
// =========================================================================
export function buildDaiHungBaoDienInterior(
  parent: THREE.Object3D,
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
  // Soft altar perimeter collider keeping visitors cleanly on the worship carpet in front of the 3 giant Buddhas!
  colliders.push({ minX: xMin + 0.4, maxX: xMax - 0.4, minY: floorY, maxY: floorY + 4.0, minZ: zBack, maxZ: -81.4 });

  // 2. Back Wall: Colossal Warm Golden Thousand-Buddha Cloud Mural (`muralThousandBuddha`)
  addMesh(parent, new THREE.PlaneGeometry(hallW - 0.8, ceilY - floorY - 0.4), mats.muralThousandBuddha, xMid, (floorY + ceilY) * 0.5, zBack + 0.36);

  // 3. Painted Sunlit Blue Sky-and-Cloud Upper Ceiling (`skyCeiling` at Y = 29.85m!) + Clerestory Grids
  addMesh(parent, new THREE.PlaneGeometry(hallW - 0.6, hallD - 0.6), mats.skyCeiling, xMid, ceilY - 0.15, zMid, { rx: Math.PI / 2, receive: false });

  // 4. Massive 26m-Tall 1.6m-Dia Satin Champagne-Gold Nave Columns (`mats.goldColumn`) + Swastika-Lattice Girder Aprons!
  const colXs = [xMid - 9.2, xMid + 9.2]; // Frames Center 21m Phật Thích Ca cleanly!
  const colZs = [-81.5, -72.5, -63.5, -54.5];
  const colH = ceilY - floorY;
  const colGeo = new THREE.CylinderGeometry(0.8, 0.84, colH, 16);
  const colBaseGeo = new THREE.CylinderGeometry(1.02, 1.12, 0.65, 16);
  const colRingGeo = new THREE.TorusGeometry(0.86, 0.11, 8, 18);

  for (const cx of colXs) {
    for (const cz of colZs) {
      addMesh(parent, colGeo, mats.goldColumn, cx, floorY + colH * 0.5, cz);
      addMesh(parent, colBaseGeo, mats.marbleBalustrade, cx, floorY + 0.32, cz);
      addMesh(parent, colRingGeo, mats.goldRidge, cx, floorY + 18.6, cz, { rx: Math.PI / 2 });
      colliders.push({ minX: cx - 0.92, maxX: cx + 0.92, minY: floorY, maxY: floorY + 4.0, minZ: cz - 0.92, maxZ: cz + 0.92 });
    }
    // Longitudinal swastika-lattice gilded girder aprons (`Y = 23.2..26.2m`)
    addMesh(parent, new THREE.BoxGeometry(0.42, 3.0, hallD - 2.0), mats.goldColumn, cx, floorY + 20.4, zMid);
    addMesh(parent, new THREE.BoxGeometry(0.48, 0.24, hallD - 2.0), mats.goldRidge, cx, floorY + 18.85, zMid);
    addMesh(parent, new THREE.BoxGeometry(0.48, 0.24, hallD - 2.0), mats.goldRidge, cx, floorY + 21.95, zMid);
  }
  // Transverse gilded ceiling girder aprons across nave width
  for (const cz of colZs) {
    addMesh(parent, new THREE.BoxGeometry(hallW - 1.6, 2.8, 0.42), mats.goldColumn, xMid, floorY + 20.4, cz);
    addMesh(parent, new THREE.BoxGeometry(hallW - 1.6, 0.22, 0.5), mats.goldRidge, xMid, floorY + 18.95, cz);
  }
  // Upper bright clerestory skylight bands along East & West walls (`Y = 26.2..29.4m`)
  for (const side of [-1, 1]) {
    const wx = side === -1 ? xMin + 0.36 : xMax - 0.36;
    const rotY = side === -1 ? Math.PI / 2 : -Math.PI / 2;
    addMesh(parent, new THREE.PlaneGeometry(hallD - 2.0, 2.8), sh.clerestoryGlow, wx, floorY + 23.6, zMid, { ry: rotY, noGTAO: true, receive: false });
  }

  // 5. THE 3 COLOSSAL 21m POLYCHROME SEATED BUDDHAS (`Z = -86.6`, total height `21.0m` above floor!)
  //    EXACT 2026 ORDER WHEN FACING `-Z` (ALTAR WALL):
  //    - Viewer's LEFT (`xMid - 15.2 = -119.7`): PHẬT A DI ĐÀ (Crimson robe, RIGHT hand raised!)
  //    - CENTER (`xMid = -104.5`):             PHẬT THÍCH CA MÂU NI (Burnt saffron robe, Dhyana lap hands!)
  //    - Viewer's RIGHT (`xMid + 15.2 = -89.3`): PHẬT DƯỢC SƯ (Royal plum robe, LEFT hand raised!)
  const buddhaSpecs: {
    x: number;
    robe: THREE.Material;
    collar: THREE.Material;
    mudra: 'dhyana' | 'right_raised' | 'left_raised';
  }[] = [
    { x: xMid - 15.2, robe: mats.robeCrimson, collar: sh.goldBright, mudra: 'right_raised' },
    { x: xMid, robe: mats.robeSaffron, collar: sh.goldBright, mudra: 'dhyana' },
    { x: xMid + 15.2, robe: mats.robePlum, collar: sh.blueCollar, mudra: 'left_raised' }
  ];

  const buddhaBaseY = floorY + 0.36;
  const lotusH = 3.8;
  for (const b of buddhaSpecs) {
    // Stepped gilded altar plinth + Ivory-and-Gold 2-tier sculpted Lotus Pedestal (`đài sen`)
    addMesh(parent, new THREE.CylinderGeometry(6.1, 6.45, 0.7, 24), mats.altarWood, b.x, buddhaBaseY + 0.35, -86.6);
    addLotusThrone(parent, mats.lotusIvory, mats.goldRidge, b.x, buddhaBaseY + 0.7, -86.6, 5.85, lotusH, 22);
    // 16.6m sculpted polychrome seated Buddha body -> total top = floorY + 0.36 + 0.7 + 3.8 + 16.6 ≈ 21.4m above floor!
    addSeatedBuddhaSculpture(parent, mats, sh, b.x, buddhaBaseY + 0.7 + lotusH - 0.15, -86.4, 16.6, b.robe, mats.buddhaSkin, b.mudra, {
      collarMat: b.collar,
      haloMat: sh.goldBright
    });
  }

  // 6. MAIN CEREMONIAL ALTAR ENSEMBLE (`CÚNG DƯỜNG TAM BẢO`, centered at `X = -104.5, Z = -79.2..-81.2`)
  // Mahogany & Gold Offering Table (`3.8m × 1.18m × 1.15m`)
  addBoxCol(parent, colliders, 3.8, 1.18, 1.15, mats.altarWood, xMid, floorY + 0.59, -79.0, true);
  addMesh(parent, new THREE.BoxGeometry(3.92, 0.08, 1.24), mats.goldRidge, xMid, floorY + 1.18, -79.0);
  addMesh(parent, new THREE.PlaneGeometry(3.62, 0.98), mats.signCungDuong, xMid, floorY + 0.62, -78.41);

  // Ornate Cast-Bronze Tripod Incense Burner + Standing White Marble Quan Âm + 3× 2.0m Gilded Seated Buddhas!
  addBronzeTripodUrn(parent, mats, xMid, floorY + 1.22, -79.05, 0.72);
  // Standing white marble Quan Âm (`1.85m` tall) behind incense burner
  addMesh(parent, new THREE.CylinderGeometry(0.18, 0.26, 1.35, 10), sh.whiteMarble, xMid, floorY + 1.9, -79.55);
  addMesh(parent, new THREE.SphereGeometry(0.15, 10, 8), sh.whiteMarble, xMid, floorY + 2.74, -79.55);
  addMesh(parent, new THREE.ConeGeometry(0.12, 0.24, 8), sh.whiteMarble, xMid, floorY + 2.98, -79.55);
  // 3× 2.0m gilded seated secondary Buddhas across upper offering tier (`Z = -80.9`)
  for (const ox of [-2.4, 0, 2.4]) {
    addMesh(parent, new THREE.BoxGeometry(1.75, 1.15, 1.05), mats.altarWood, xMid + ox, floorY + 0.94, -80.9);
    addLotusThrone(parent, mats.goldRidge, mats.goldColumn, xMid + ox, floorY + 1.52, -80.9, 0.72, 0.42, 12);
    addSeatedBuddhaSculpture(parent, mats, sh, xMid + ox, floorY + 1.92, -80.9, 1.95, mats.jewelGold, mats.jewelGold, 'dhyana', {
      haloMat: sh.goldBright,
      hairMat: sh.hairDark,
      urna: false
    });
  }

  // Twin 6-Tier Circular Dark Mahogany Candle Spiral Trees (`X = xMid ± 6.2m, Z = -79.6`) + Tall Bronze Vases (`Lộc Bình`)!
  for (const s of [-1, 1]) {
    const tx = xMid + s * 6.2;
    const tz = -79.6;
    addMesh(parent, new THREE.CylinderGeometry(0.1, 0.14, 3.05, 10), mats.altarWood, tx, floorY + 1.52, tz);
    addMesh(parent, new THREE.CylinderGeometry(0.55, 0.65, 0.16, 12), mats.altarWood, tx, floorY + 0.08, tz);
    for (let t = 0; t < 6; t++) {
      const rad = 0.98 - t * 0.12;
      const ty = floorY + 0.72 + t * 0.42;
      addMesh(parent, new THREE.CylinderGeometry(rad, rad, 0.05, 14), mats.altarWood, tx, ty, tz);
      // Warm glowing offering candles around rim
      for (let c = 0; c < 6; c++) {
        const a = (c / 6) * Math.PI * 2 + t * 0.5;
        addMesh(parent, new THREE.CylinderGeometry(0.032, 0.032, 0.12, 6), sh.warmCandleGlow, tx + Math.cos(a) * (rad - 0.08), ty + 0.08, tz + Math.sin(a) * (rad - 0.08), { noGTAO: true });
      }
    }
    // Tall embossed bronze floor vase (`Lộc Bình Đồng`)
    addMesh(parent, new THREE.CylinderGeometry(0.24, 0.3, 1.48, 12), mats.bronzeIncense, xMid + s * 4.5, floorY + 0.74, -79.5);
  }

  // 3 Brocade Prayer Rugs (`Thảm Lễ`) + 4 Round Woven Taupe Kneeling Cushions (`Bồ Đoàn`) + Wooden Fish (`Mõ`) & Standing Bell!
  for (const rx of [xMid - 15.2, xMid, xMid + 15.2]) {
    addMesh(parent, new THREE.PlaneGeometry(5.2, 3.2), sh.brocadeRug, rx, floorY + 0.025, -75.2, { rx: -Math.PI / 2 });
    addMesh(parent, new THREE.PlaneGeometry(5.4, 3.4), mats.goldRidge, rx, floorY + 0.018, -75.2, { rx: -Math.PI / 2 });
  }
  for (const bx of [-1.65, -0.55, 0.55, 1.65]) {
    addMesh(parent, new THREE.CylinderGeometry(0.3, 0.32, 0.15, 14), sh.cushionTaupe, xMid + bx, floorY + 0.09, -74.6);
  }
  // Ceremonial wooden fish (`Mõ`) & bronze standing bell (`Chuông Gia Trì`) flanking center rug
  addMesh(parent, new THREE.SphereGeometry(0.32, 12, 10), mats.altarWood, xMid - 3.6, floorY + 0.34, -76.2, { sx: 1.15, sy: 0.9, sz: 1.0 });
  addMesh(parent, new THREE.CylinderGeometry(0.28, 0.34, 0.55, 14), mats.bronzeIncense, xMid + 3.6, floorY + 0.52, -76.2);

  // 7. EAST (`X = -80.4`) & WEST (`X = -128.6`) SIDE WALLS:
  //    - 64 POLYCHROME BAS-RELIEF PANELS (32 East + 32 West in crisp 4-row × 8-bay grid, UV-sliced from `basReliefAtlas`!)
  //    - CONTINUOUS COLONNADE OF 24 GILDED STANDING QUAN ÂM STATUES (`~2.4m` tall, 12 per wall!)
  const makeAtlasPanelGeo = (w: number, h: number, col: number, row: number): THREE.PlaneGeometry => {
    const geo = new THREE.PlaneGeometry(w, h);
    const uv = geo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (col + uv.getX(i)) * 0.25, (row + uv.getY(i)) * 0.25);
    }
    uv.needsUpdate = true;
    return geo;
  };

  for (const side of [-1, 1]) {
    const wallX = side === -1 ? xMin + 0.36 : xMax - 0.36;
    const faceRot = side === -1 ? Math.PI / 2 : -Math.PI / 2;
    const inward = -side; // +1 for West wall (-128.6), -1 for East wall (-80.4)

    // 4-row × 8-bay grid = 32 framed polychrome bas-reliefs per wall (64 total!)
    const bays = 8;
    const bayStep = (hallD - 4.0) / bays; // 4.5m per bay
    for (let b = 0; b < bays; b++) {
      const bz = zBack + 2.0 + (b + 0.5) * bayStep;
      // Engaged wall pilaster between bays
      addMesh(parent, new THREE.BoxGeometry(0.45, colH, 0.65), mats.goldColumn, wallX + inward * 0.16, floorY + colH * 0.5, zBack + 2.0 + b * bayStep);

      for (let r = 0; r < 4; r++) {
        const py = floorY + 6.2 + r * 3.15;
        addMesh(parent, new THREE.BoxGeometry(0.14, 2.72, 3.65), mats.goldRidge, wallX + inward * 0.08, py, bz);
        const panelGeo = makeAtlasPanelGeo(3.42, 2.5, (b + r) % 4, r % 4);
        addMesh(parent, panelGeo, mats.basReliefAtlas, wallX + inward * 0.17, py, bz, { ry: faceRot });
      }
    }

    // Continuous Ground-Level Colonnade of 12 Gilded Standing Quan Âm Statues per wall (24 total!)
    for (let i = 0; i < 12; i++) {
      const qz = zBack + 3.2 + i * 2.95;
      addStandingGoldenQuanAm(parent, mats, wallX + inward * 1.15, floorY, qz, faceRot);
    }
    colliders.push({
      minX: wallX + inward * 1.15 - 0.65,
      maxX: wallX + inward * 1.15 + 0.65,
      minY: floorY,
      maxY: floorY + 3.6,
      minZ: zBack + 1.5,
      maxZ: zFront - 1.5
    });
  }

  // 8. GRAND FRONT VERANDA THRESHOLD (`Z = -52.0`, facing `+Z` into `Sân Trong`!):
  //    Bright turquoise carpet runner (`#1BCDC7`), twin golden armored `Hộ Pháp` guardians,
  //    tilted crimson-gold `ĐẠI HÙNG BẢO ĐIỆN` hoành phi, circular Swastika-Lotus wall medallions!
  addMesh(parent, new THREE.PlaneGeometry(11.5, 5.2), mats.turquoiseRunner, xMid, floorY + 0.03, zFront + 2.2, { rx: -Math.PI / 2 });
  // Tilted crimson-gold `ĐẠI HÙNG BẢO ĐIỆN` horizontal plaque cleanly BELOW crimson porch beam (`hallY + 8.6`) -> ZERO clipping!
  addMesh(parent, new THREE.BoxGeometry(7.8, 1.62, 0.22), mats.goldRidge, xMid, floorY + 7.42, zFront + 0.58, { rx: 0.14 });
  addMesh(parent, new THREE.PlaneGeometry(7.45, 1.44), mats.signDaiHungBaoDien, xMid, floorY + 7.4, zFront + 0.71, { rx: 0.14 });

  // Twin Golden Armored `Hộ Pháp` Guardian Statues (`~2.4m` tall) flanking the main entrance!
  for (const s of [-1, 1]) {
    const gx = xMid + s * 6.2;
    const gz = zFront + 1.45;
    addMesh(parent, new THREE.BoxGeometry(1.15, 0.9, 1.15), sh.whiteMarble, gx, floorY + 0.45, gz);
    addMesh(parent, new THREE.CylinderGeometry(0.32, 0.42, 1.65, 10), mats.jewelGold, gx, floorY + 1.72, gz);
    addMesh(parent, new THREE.SphereGeometry(0.24, 10, 8), mats.jewelGold, gx, floorY + 2.75, gz);
    addMesh(parent, new THREE.ConeGeometry(0.18, 0.45, 8), sh.goldBright, gx, floorY + 3.12, gz);
    // Giant Circular Polychrome Swastika-Lotus Wall Medallions (`Ø 2.8m`) flanking main portal!
    addMesh(parent, new THREE.CylinderGeometry(1.45, 1.45, 0.14, 24), mats.goldRidge, xMid + s * 9.8, floorY + 4.4, zFront + 0.35, { rx: Math.PI / 2 });
    addMesh(parent, new THREE.CylinderGeometry(1.22, 1.22, 0.18, 24), mats.crimsonBracket, xMid + s * 9.8, floorY + 4.4, zFront + 0.37, { rx: Math.PI / 2 });
    addMesh(parent, new THREE.BoxGeometry(1.3, 0.22, 0.22), sh.goldBright, xMid + s * 9.8, floorY + 4.4, zFront + 0.42);
    addMesh(parent, new THREE.BoxGeometry(0.22, 1.3, 0.22), sh.goldBright, xMid + s * 9.8, floorY + 4.4, zFront + 0.42);
  }

  // 9. Warm Monumental Sanctuary Illumination (2 high-efficiency PointLights -> golden radiance at 60 FPS!)
  const lHero = new THREE.PointLight(0xffe9b5, 420, 75, 1.35);
  lHero.position.set(xMid, floorY + 18.5, -76.5);
  const lNave = new THREE.PointLight(0xfff5e2, 260, 62, 1.4);
  lNave.position.set(xMid, floorY + 14.5, -62.5);
  parent.add(lHero, lNave);
}

// =========================================================================
// 2. WALKABLE `TIỀN SẢNH` INTERIOR — HALL OF 7 JEWEL-TONED METALLIC BUDDHAS
//    X ∈ [-145.0, -64.0] (81m W), Z ∈ [-10.0, +7.5] (17.5m D), Floor Y = +4.20m
//    Features 7 Jewel-Toned Seated Buddhas + Gilded 18 La Hán + Coffered Dragon-Lotus Ceiling!
// =========================================================================
export function buildTienSanhInterior(
  parent: THREE.Object3D,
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
  const floorY = 4.24; // +4cm above 4.20 slab -> ZERO Z-fighting!
  const ceilY = 13.4;
  const w = xMax - xMin; // 81.0m
  const d = zFront - zBack; // 17.5m

  // 1. Wall-to-Wall Plush Crimson Carpet + Dazzling Coffered Cobalt/Gold/Turquoise Dragon-Lotus Ceiling!
  addMesh(parent, new THREE.PlaneGeometry(w - 0.6, d - 0.6), mats.crimsonCarpet, xMid, floorY, zMid, { rx: -Math.PI / 2 });
  addMesh(parent, new THREE.PlaneGeometry(w - 0.6, d - 0.6), mats.tienSanhCeiling, xMid, ceilY, zMid, { rx: Math.PI / 2, receive: false });

  // Coffered golden transverse ceiling beams dividing the 81m gallery into rhythmic bays
  for (let bx = xMin + 6.5; bx <= xMax - 6.5; bx += 9.5) {
    addMesh(parent, new THREE.BoxGeometry(0.65, 0.72, d - 0.8), mats.goldColumn, bx, ceilY - 0.36, zMid);
  }
  // Upper bright clerestory strip glazing along front & rear walls (`Y = 11.2..13.0m`)
  addMesh(parent, new THREE.PlaneGeometry(w - 4.0, 1.8), sh.clerestoryGlow, xMid, ceilY - 1.2, zBack + 0.35, { noGTAO: true, receive: false });
  addMesh(parent, new THREE.PlaneGeometry(w - 4.0, 1.8), sh.clerestoryGlow, xMid, ceilY - 1.2, zFront - 0.35, { ry: Math.PI, noGTAO: true, receive: false });

  // 2. THE 7 GIANT JEWEL-TONED METALLIC SEATED BUDDHAS (`vnn2026_12.jpg`, `dantri2026_05.jpg`!)
  //    Aligned majestically along Z = -6.4 facing +Z (leaving generous wide aisle Z ∈ [-3.2, +4.2] & wide end portals into Sân Trong!)
  const jewelSpecs: { x: number; mat: THREE.Material; mudra: 'dhyana' | 'right_raised' | 'left_raised' }[] = [
    { x: xMid - 27.0, mat: mats.jewelTeal, mudra: 'right_raised' },     // Sapphire-Teal (#125368)
    { x: xMid - 18.0, mat: mats.jewelGold, mudra: 'dhyana' },           // Antique Gold (#A67C28)
    { x: xMid - 9.0, mat: mats.jewelViolet, mudra: 'left_raised' },     // Royal Violet (#575CAB)
    { x: xMid, mat: sh.plumBronze, mudra: 'dhyana' },                   // Plum-Bronze (#6D404A)
    { x: xMid + 9.0, mat: mats.jewelEmerald, mudra: 'right_raised' },   // Emerald-Green (#637540)
    { x: xMid + 18.0, mat: mats.jewelCopper, mudra: 'dhyana' },         // Copper-Red (#C8533E)
    { x: xMid + 27.0, mat: sh.darkBronze, mudra: 'left_raised' }        // Dark Bronze (#4F3828)
  ];

  for (const j of jewelSpecs) {
    const jz = -6.4;
    // Cylindrical golden drum pedestal (1.4m H) + matching 3-tier jewel metallic lotus throne (1.0m H) + 3.8m seated Buddha!
    addMesh(parent, new THREE.CylinderGeometry(1.18, 1.24, 1.38, 16), mats.goldColumn, j.x, floorY + 0.69, jz);
    addLotusThrone(parent, j.mat, mats.goldRidge, j.x, floorY + 1.38, jz, 1.72, 1.05, 16);
    addSeatedBuddhaSculpture(parent, mats, sh, j.x, floorY + 2.4, jz, 3.85, j.mat, mats.jewelGold, j.mudra, {
      collarMat: sh.goldBright,
      haloMat: j.mat,
      hairMat: sh.hairDark
    });
    // White marble + Emerald-Green Dharma-Wheel offering stand (`dantri2026_05.jpg`!) + red brocade prayer rug!
    addBoxCol(parent, colliders, 1.48, 1.08, 0.72, sh.whiteMarble, j.x, floorY + 0.54, jz + 2.15, true);
    addMesh(parent, new THREE.PlaneGeometry(1.22, 0.84), sh.emeraldPanel, j.x, floorY + 0.54, jz + 2.52);
    addMesh(parent, new THREE.TorusGeometry(0.24, 0.032, 6, 12), sh.goldBright, j.x, floorY + 0.54, jz + 2.55, { noGTAO: true });
    addMesh(parent, new THREE.PlaneGeometry(2.4, 1.55), sh.brocadeRug, j.x, floorY + 0.025, jz + 3.85, { rx: -Math.PI / 2 });
    colliders.push({ minX: j.x - 1.7, maxX: j.x + 1.7, minY: floorY, maxY: floorY + 4.0, minZ: jz - 1.7, maxZ: jz + 1.7 });
  }

  // 3. OPPOSITE WALL (`Z = +4.4`, between wide open arched carved mahogany doors!): Gilded Seated `18 La Hán` + Golden Parasols (`Lọng Vàng`)!
  const arhatXs = [-136, -129, -121, -113, -96, -88, -80, -73];
  for (let i = 0; i < arhatXs.length; i++) {
    const ax = arhatXs[i];
    const az = 4.6;
    // Sculpted dark rock plinth + gilded seated Arhat + golden ceremonial parasol (`Lọng Vàng`)
    addMesh(parent, new THREE.DodecahedronGeometry(0.68, 0), sh.rockDark, ax, floorY + 0.45, az, { sx: 1.2, sy: 0.72, sz: 0.95 });
    addSeatedBuddhaSculpture(parent, mats, sh, ax, floorY + 0.88, az, 1.55, mats.jewelGold, mats.jewelGold, i % 2 === 0 ? 'right_raised' : 'left_raised', {
      rotY: Math.PI,
      urna: false
    });
    // Golden ceremonial parasol beside every second Arhat
    if (i % 2 === 0) {
      addMesh(parent, new THREE.CylinderGeometry(0.035, 0.04, 3.1, 8), mats.altarWood, ax + 1.25, floorY + 1.55, az);
      addMesh(parent, new THREE.ConeGeometry(0.62, 0.34, 12), sh.goldBright, ax + 1.25, floorY + 3.12, az);
    }
    colliders.push({ minX: ax - 0.75, maxX: ax + 0.75, minY: floorY, maxY: floorY + 2.5, minZ: az - 0.75, maxZ: az + 0.75 });
  }

  // 4. Warm Gallery Lighting (2 efficient PointLights covering the full 81m Tiền Sảnh!)
  const lt1 = new THREE.PointLight(0xfff0cc, 210, 52, 1.4);
  lt1.position.set(xMid - 18.0, floorY + 7.2, zMid);
  const lt2 = new THREE.PointLight(0xfff0cc, 210, 52, 1.4);
  lt2.position.set(xMid + 18.0, floorY + 7.2, zMid);
  parent.add(lt1, lt2);
}

// =========================================================================
// 3. 5 COLOSSAL POLYCHROME FRONT TERRACE STATUES (`Sân Chính Điện`, Z = +26.2, Y = +3.50)
//    Exact 2026 Order (L → R, `dantri2026_04.jpg`):
//    1. Armored Guardian (`Hộ Pháp`)
//    2. `Văn Thù Bồ Tát` riding Blue-Gold Lion (`Sư Tử`)
//    3. CENTER: 18-Armed `Phật Bà Chuẩn Đề` (radiating golden arms fan + crimson-gold halo!)
//    4. `Phổ Hiền Bồ Tát` riding White 6-Tusk Elephant (`Bạch Tượng`)
//    5. Armored Guardian (`Hộ Pháp`)
// =========================================================================
export function buildFrontTerraceFiveStatues(
  parent: THREE.Object3D,
  mats: MinhDucMaterialBank,
  colliders: ColliderBox[],
  centerX: number,
  terraceY: number,
  zPos: number
): void {
  const sh = getShared();
  const offsets = [-21.0, -10.8, 0.0, 10.8, 21.0];

  offsets.forEach((ox, idx) => {
    const sx = centerX + ox;
    // Octagonal stone lotus plinth (`Y = terraceY → terraceY + 1.15m`)
    addMesh(parent, new THREE.CylinderGeometry(1.75, 2.0, 1.1, 8), mats.marbleBalustrade, sx, terraceY + 0.55, zPos, { cast: true });
    addLotusThrone(parent, mats.lotusIvory, mats.goldRidge, sx, terraceY + 1.1, zPos, 1.48, 0.58, 14);
    colliders.push({ minX: sx - 2.0, maxX: sx + 2.0, minY: terraceY, maxY: terraceY + 5.0, minZ: zPos - 2.0, maxZ: zPos + 2.0 });

    if (idx === 2) {
      // CENTER: 18-Armed `Phật Bà Chuẩn Đề` (Crimson robe + radiant 18-arm fan + tall golden crown!)
      addSeatedBuddhaSculpture(parent, mats, sh, sx, terraceY + 1.65, zPos, 3.35, mats.robeCrimson, mats.buddhaSkin, 'dhyana', {
        collarMat: sh.goldBright,
        haloMat: sh.goldBright
      });
      // Radiating fan of 16 additional sculpted golden arms (`18` total arms!)
      const armGeo = new THREE.CapsuleGeometry(0.11, 1.35, 5, 6);
      for (const side of [-1, 1]) {
        for (let a = 0; a < 8; a++) {
          const ang = -0.35 + (a / 7) * 1.95;
          addMesh(parent, armGeo, sh.goldBright, sx + side * (0.95 + Math.cos(ang) * 0.72), terraceY + 3.45 + Math.sin(ang) * 1.05, zPos - 0.15, {
            rz: side * (ang - Math.PI * 0.5),
            noGTAO: true
          });
        }
      }
      // Tall pointed golden Bodhisattva crown
      addMesh(parent, new THREE.ConeGeometry(0.32, 0.85, 8), sh.goldBright, sx, terraceY + 5.38, zPos + 0.06);
    } else if (idx === 1) {
      // MID-LEFT: `Văn Thù Bồ Tát` riding Blue-Gold Lion (`Sư Tử`)
      addMesh(parent, new THREE.CapsuleGeometry(0.75, 1.45, 8, 12), sh.lionBlueGold, sx, terraceY + 2.05, zPos + 0.1, { rx: Math.PI / 2, cast: true });
      addMesh(parent, new THREE.SphereGeometry(0.76, 10, 8), sh.lionBlueGold, sx, terraceY + 2.55, zPos + 1.05);
      addMesh(parent, new THREE.TorusGeometry(0.68, 0.24, 6, 12), sh.goldBright, sx, terraceY + 2.55, zPos + 0.82); // Golden mane
      addSeatedBuddhaSculpture(parent, mats, sh, sx, terraceY + 2.65, zPos - 0.05, 2.35, mats.jewelEmerald, mats.buddhaSkin, 'right_raised', {
        haloMat: sh.goldBright
      });
    } else if (idx === 3) {
      // MID-RIGHT: `Phổ Hiền Bồ Tát` riding White 6-Tusk Elephant (`Bạch Tượng`)
      addMesh(parent, new THREE.CapsuleGeometry(0.82, 1.55, 8, 12), sh.elephantWhite, sx, terraceY + 2.1, zPos + 0.05, { rx: Math.PI / 2, cast: true });
      addMesh(parent, new THREE.SphereGeometry(0.72, 10, 8), sh.elephantWhite, sx, terraceY + 2.45, zPos + 1.12);
      // Elephant trunk + twin white tusks + flanking ears
      addMesh(parent, new THREE.CylinderGeometry(0.24, 0.14, 1.25, 8), sh.elephantWhite, sx, terraceY + 1.85, zPos + 1.65, { rx: -0.25 });
      for (const s of [-1, 1]) {
        addMesh(parent, new THREE.ConeGeometry(0.08, 0.72, 6), sh.goldBright, sx + s * 0.34, terraceY + 2.12, zPos + 1.72, { rx: 0.95 });
      }
      addSeatedBuddhaSculpture(parent, mats, sh, sx, terraceY + 2.75, zPos - 0.05, 2.35, mats.jewelTeal, mats.buddhaSkin, 'left_raised', {
        haloMat: sh.goldBright
      });
    } else {
      // OUTER LEFT & RIGHT: Armored Dharma Guardians (`Hộ Pháp`)
      addMesh(parent, new THREE.CylinderGeometry(0.62, 0.85, 2.25, 12), sh.guardianArmor, sx, terraceY + 2.75, zPos, { cast: true });
      addMesh(parent, new THREE.SphereGeometry(0.72, 10, 8), sh.goldBright, sx, terraceY + 3.65, zPos, { sx: 1.35, sy: 0.75, sz: 0.9 });
      addMesh(parent, new THREE.SphereGeometry(0.42, 10, 8), mats.buddhaSkin, sx, terraceY + 4.35, zPos);
      addMesh(parent, new THREE.ConeGeometry(0.38, 0.75, 8), sh.goldBright, sx, terraceY + 4.95, zPos);
      // Ceremonial golden Dharma weapon/halberd
      const side = idx === 0 ? -1 : 1;
      addMesh(parent, new THREE.CylinderGeometry(0.05, 0.05, 3.8, 6), sh.goldBright, sx + side * 0.95, terraceY + 3.45, zPos + 0.35);
    }
  });
}

// =========================================================================
// 4. `LONG HOA VIÊN` (`THIÊN MÃ SƠN`) — GOLDEN `PHẬT DI LẶC` + TWIN WINGED `THIÊN MÃ`
//    Centered at `(-230, -14.0, +48.0)` facing `+Z/+X` toward mountain access road & vista!
//    Matches `vne2026_all_08.jpg`!
// =========================================================================
export function buildLongHoaVienDiLac(
  parent: THREE.Object3D,
  mats: MinhDucMaterialBank,
  colliders: ColliderBox[],
  cx: number,
  baseY: number,
  cz: number
): void {
  const sh = getShared();
  const g = new THREE.Group();
  g.position.set(cx, baseY, cz);
  g.rotation.y = 0.28; // Gently angled ESE facing visitors arriving down the scenic path & river vista!

  // 1. Walkable Circular Stone Apron (`R = 25m`) + Sloped Grey Concrete Frustum Pedestal (`R_bot = 18.5m, R_top = 12.2m, H = 4.4m`)
  addMesh(g, new THREE.CylinderGeometry(24.5, 25.5, 0.3, 32), mats.plazaGravel, 0, -0.15, 0);
  addMesh(g, new THREE.CylinderGeometry(12.2, 18.5, 4.4, 32), mats.ashlarPodium, 0, 2.2, 0, { cast: true });
  addMesh(g, new THREE.CylinderGeometry(12.35, 12.35, 0.24, 32), mats.terracePaver, 0, 4.48, 0);
  // Giant Curved White Block Letters `THIÊN MÃ SƠN` painted across front frustum slope (`vne2026_all_08.jpg`!)
  const signArc = new THREE.Mesh(new THREE.CylinderGeometry(15.65, 15.65, 2.6, 24, 1, true, -0.58, 1.16), mats.signThienMaSon);
  signArc.position.set(0, 2.25, 0.22);
  signArc.userData.noGTAO = true;
  g.add(signArc);

  // 2. Gleaming Metallic Gold Laughing Seated `Phật Di Lặc` (`~13.5m` tall atop `Y = 4.6m` pedestal -> apex `+18.1m`!)
  const dBaseY = 4.6;
  const gold = mats.jewelGold;
  // Wide sculpted golden cloud-lotus base & crossed legs + raised left knee!
  addMesh(g, new THREE.CylinderGeometry(5.6, 6.2, 1.65, 20), gold, 0, dBaseY + 0.82, -0.4, { cast: true });
  addMesh(g, new THREE.CapsuleGeometry(1.65, 5.8, 10, 14), gold, 0, dBaseY + 2.35, 1.1, { rz: Math.PI / 2, sz: 1.4, cast: true });
  // Signature joyful round golden belly + broad laughing chest + draped golden robe shoulders
  addMesh(g, new THREE.SphereGeometry(3.45, 20, 16), gold, 0, dBaseY + 5.1, 0.55, { sx: 1.15, sy: 0.96, sz: 0.95, cast: true });
  addMesh(g, new THREE.SphereGeometry(3.6, 18, 14), gold, 0, dBaseY + 7.2, -0.35, { sx: 1.24, sy: 0.86, sz: 0.84, cast: true });
  // Raised left knee (+X side) & golden prayer rosary beads (`chuỗi hạt`) draped across belly and knee!
  addMesh(g, new THREE.SphereGeometry(1.95, 14, 10), gold, 3.25, dBaseY + 4.35, 2.15, { sx: 0.95, sy: 1.22, sz: 1.15 });
  for (let b = 0; b < 14; b++) {
    const a = -1.2 + (b / 13) * 2.4;
    addMesh(g, new THREE.SphereGeometry(0.24, 8, 6), sh.goldBright, Math.sin(a) * 2.15, dBaseY + 6.95 - Math.cos(a) * 1.65, 3.65);
  }
  // Sculpted joyful arms resting on knees
  addMesh(g, new THREE.CapsuleGeometry(0.95, 3.1, 8, 10), gold, -3.6, dBaseY + 5.6, 0.8, { rz: 0.42, rx: -0.35 });
  addMesh(g, new THREE.CapsuleGeometry(0.95, 3.1, 8, 10), gold, 3.6, dBaseY + 6.1, 1.2, { rz: -0.32, rx: -0.52 });
  // Iconic bald shining smiling head + long joyful earlobes + gleaming broad smile!
  addMesh(g, new THREE.SphereGeometry(1.98, 18, 14), gold, 0, dBaseY + 10.65, 0.25, { sx: 0.96, sy: 1.08, sz: 0.98, cast: true });
  for (const s of [-1, 1]) {
    addMesh(g, new THREE.CapsuleGeometry(0.32, 1.45, 6, 8), gold, s * 1.98, dBaseY + 10.15, 0.2);
  }
  addMesh(g, new THREE.TorusGeometry(0.58, 0.12, 6, 12, Math.PI), sh.goldBright, 0, dBaseY + 10.05, 2.08, { rz: Math.PI }); // Big laughing smile!

  // 3. Front Golden Tripod Incense Urn + Red-Gold Dharma-Wheel Merit Box (`vne2026_all_08.jpg`!)
  addBronzeTripodUrn(g, mats, 0.65, dBaseY, 8.6, 1.35);
  addMesh(g, new THREE.BoxGeometry(1.1, 1.35, 0.82), sh.crimsonSilk, -1.25, dBaseY + 0.68, 8.6);
  addMesh(g, new THREE.TorusGeometry(0.32, 0.045, 6, 12), sh.goldBright, -1.25, dBaseY + 0.72, 9.04, { noGTAO: true });

  // 4. Twin Rearing Golden Winged Heavenly Horses (`Song Thiên Mã Cánh Vàng`) flanking Left & Right!
  for (const side of [-1, 1]) {
    const hx = side * 9.8;
    const hz = 5.4;
    const hg = new THREE.Group();
    hg.position.set(hx, dBaseY, hz);
    hg.rotation.y = side * -0.45;
    // Rearing horse body + muscular neck + head + raised front hooves + sweeping feathered golden wings!
    addMesh(hg, new THREE.CylinderGeometry(0.72, 0.92, 0.5, 10), mats.ashlarPodium, 0, 0.25, 0);
    addMesh(hg, new THREE.CapsuleGeometry(0.48, 1.45, 8, 10), gold, 0, 1.85, 0, { rx: -0.62, cast: true });
    addMesh(hg, new THREE.CapsuleGeometry(0.28, 1.05, 8, 8), gold, 0, 2.85, 0.65, { rx: 0.28 });
    addMesh(hg, new THREE.BoxGeometry(0.36, 0.34, 0.72), gold, 0, 3.45, 1.05, { rx: 0.32 });
    // Hind legs grounded + forelegs rearing dramatically
    for (const s of [-1, 1]) {
      addMesh(hg, new THREE.CylinderGeometry(0.12, 0.09, 1.45, 6), gold, s * 0.28, 0.95, -0.48, { rx: 0.18 });
      addMesh(hg, new THREE.CylinderGeometry(0.1, 0.08, 1.1, 6), gold, s * 0.28, 2.35, 0.92, { rx: -0.92 });
      // Sculpted swept golden angel/Pegasus wings!
      addMesh(hg, new THREE.BoxGeometry(0.12, 1.95, 1.15), sh.goldBright, s * 0.58, 2.95, -0.35, { rz: s * -0.46, rx: -0.38, noGTAO: true });
      addMesh(hg, new THREE.BoxGeometry(0.08, 1.45, 0.75), sh.goldBright, s * 1.02, 3.65, -0.68, { rz: s * -0.72, rx: -0.48, noGTAO: true });
    }
    g.add(hg);
  }

  // Pedestal collision box
  colliders.push({ minX: cx - 17.5, maxX: cx + 17.5, minY: baseY, maxY: baseY + 18.0, minZ: cz - 17.5, maxZ: cz + 17.5 });
  parent.add(g);
}
