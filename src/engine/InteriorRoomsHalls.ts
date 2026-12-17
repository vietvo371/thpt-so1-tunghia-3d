import * as THREE from 'three';
import { MaterialBank } from './PbrMaterials';
import { ColliderBox } from './CampusBuilder';

/** Crisp alpha-cutout white square-mesh badminton net texture (matched to tn1_gym_interior_badminton_courts_full.jpg!) */
function makeBadmintonNetMat(): THREE.MeshStandardMaterial {
  const w = 512;
  const h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  // Crisp white canvas top tape + bottom border cord
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, w, 14);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, h - 6, w, 6);

  // Fine woven white/light-grey square badminton mesh
  ctx.strokeStyle = 'rgba(236, 242, 248, 0.85)';
  ctx.lineWidth = 2;
  const step = 12;
  for (let x = 0; x <= w; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 14);
    ctx.lineTo(x, h - 6);
    ctx.stroke();
  }
  for (let y = 14; y <= h - 6; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    alphaTest: 0.2,
    transparent: true,
    side: THREE.DoubleSide,
    roughness: 0.82
  });
  mat.userData.noGTAO = true;
  return mat;
}

/** Builds a flat plane sampling a horizontal slice [u0, u1] of a multi-panel atlas texture (e.g. 3 gym pictograms!) */
function makeSubUVPlane(w: number, h: number, u0: number, u1: number): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(w, h);
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    uv.setX(i, u0 + uv.getX(i) * (u1 - u0));
  }
  uv.needsUpdate = true;
  return geo;
}

/** Shared LatheGeometry for authentic 20L Vietnamese translucent blue water dispenser jug (`bình nước 20L`) */
function createWaterJugGeo(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.135, 0.0),
    new THREE.Vector2(0.138, 0.08),
    new THREE.Vector2(0.132, 0.14),
    new THREE.Vector2(0.138, 0.22),
    new THREE.Vector2(0.136, 0.34),
    new THREE.Vector2(0.095, 0.41),
    new THREE.Vector2(0.036, 0.45),
    new THREE.Vector2(0.036, 0.49),
    new THREE.Vector2(0.0, 0.49)
  ];
  return new THREE.LatheGeometry(pts, 14);
}

/** Dignified sculpted white plaster Uncle Ho bust (`Tượng Bác Hồ`) for Hội Trường stage */
function createUncleHoBustGeo(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.18, 0.0),
    new THREE.Vector2(0.17, 0.05),
    new THREE.Vector2(0.11, 0.09),
    new THREE.Vector2(0.24, 0.19), // Broad sculpted shoulders
    new THREE.Vector2(0.21, 0.31),
    new THREE.Vector2(0.085, 0.36), // Collar & neck
    new THREE.Vector2(0.078, 0.42),
    new THREE.Vector2(0.108, 0.49), // Chin & beard contour
    new THREE.Vector2(0.122, 0.58), // Cheeks & brow
    new THREE.Vector2(0.115, 0.67), // Forehead
    new THREE.Vector2(0.072, 0.72),
    new THREE.Vector2(0.0, 0.74)
  ];
  return new THREE.LatheGeometry(pts, 16);
}

/**
 * Builds the 3 hyper-accurate real 2025–2026 halls & outdoor canteen spaces:
 * 1) `Hội Trường` (SW Auditorium interior)
 * 2) `Nhà Tập Đa Năng` (NW Multi-Purpose Gymnasium interior w/ 3 badminton courts & steel roof trusses)
 * 3) Real Outdoor `Căn-tin` under the sky-blue roofed pavilion on East/South flank of Dãy B
 *
 * Called inside `CampusBuilder.ts` right before `batchStaticScene()` so all static meshes merge automatically!
 */
export function buildHallsAndCanteen(
  scene: THREE.Scene,
  mats: MaterialBank,
  colliders: ColliderBox[],
  addCeilingFan: (x: number, y: number, z: number) => void
): void {
  buildAuditoriumInterior(scene, mats, colliders, addCeilingFan);
  buildGymnasiumInterior(scene, mats, colliders);
  buildOutdoorCanteen(scene, mats, colliders);
}

// =========================================================================
// 1. HỘI TRƯỜNG INTERIOR (SW Auditorium: X ∈ [-43.6, -26.4], Z ∈ [-137.6, -114.4])
//    Exact match to 2025_qngtv_hoitruong_interior_wide_stage_2.jpg!
// =========================================================================
function buildAuditoriumInterior(
  scene: THREE.Scene,
  mats: MaterialBank,
  colliders: ColliderBox[],
  addCeilingFan: (x: number, y: number, z: number) => void
): void {
  const xMin = -43.6;
  const xMax = -26.4;
  const xMid = (xMin + xMax) * 0.5; // -35.0
  const zBack = -137.6;
  const zFront = -114.4;
  const zMid = (zBack + zFront) * 0.5; // -126.0
  const floorY = 0.72;
  const ceilY = 6.2;
  const w = xMax - xMin; // 17.2m
  const d = zFront - zBack; // 23.2m

  const addM = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    rotX = 0,
    rotY = 0,
    rotZ = 0,
    receive = true,
    noGTAO = false
  ): THREE.Mesh => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (rotX || rotY || rotZ) m.rotation.set(rotX, rotY, rotZ);
    m.castShadow = false; // Zero shadow-pass bloat on indoor furniture/props!
    m.receiveShadow = receive;
    if (noGTAO) m.userData.noGTAO = true;
    scene.add(m);
    return m;
  };

  // Glossy cream ceramic tile floor (`pttCreamGlossTile`, elevated +0.01m above outer plinth -> ZERO Z-fighting!)
  addM(new THREE.PlaneGeometry(w - 0.08, d - 0.08), mats.pttCreamGlossTile, xMid, floorY + 0.01, zMid, -Math.PI / 2);

  // 4 transverse concrete structural ceiling beams below CampusBuilder's Y=6.20 ceiling slab (zero coplanar ceiling Z-fighting!)
  for (const bz of [-132.4, -127.6, -122.8, -118.0]) {
    addM(new THREE.BoxGeometry(w - 0.1, 0.36, 0.34), mats.stageWhiteWall, xMid, ceilY - 0.2, bz);
    // Double-tube LED fluorescent batten lights along each ceiling bay
    for (const lx of [-39.0, -35.0, -30.5]) {
      addM(new THREE.BoxGeometry(1.35, 0.06, 0.14), mats.lampGlow, lx, ceilY - 0.06, bz + 2.2, 0, 0, 0, false);
    }
  }

  // 1.5m Glossy White Ceramic Wall Tile Dado (`audWhiteDadoTile`) + Pale Mint Upper Walls (`classroomMintWall`)
  const dadoH = 1.52;
  const upperH = ceilY - floorY - dadoH;
  const dadoY = floorY + dadoH * 0.5;
  const upperY = floorY + dadoH + upperH * 0.5;

  // Left (-X) & Right (+X) interior linings (inset 0.04m cleanly inside hollow shell!)
  addM(new THREE.PlaneGeometry(d - 0.08, dadoH), mats.audWhiteDadoTile, xMin + 0.04, dadoY, zMid, 0, Math.PI / 2);
  addM(new THREE.PlaneGeometry(d - 0.08, upperH), mats.classroomMintWall, xMin + 0.05, upperY, zMid, 0, Math.PI / 2);
  addM(new THREE.PlaneGeometry(d - 0.08, dadoH), mats.audWhiteDadoTile, xMax - 0.04, dadoY, zMid, 0, -Math.PI / 2);
  addM(new THREE.PlaneGeometry(d - 0.08, upperH), mats.classroomMintWall, xMax - 0.05, upperY, zMid, 0, -Math.PI / 2);
  // Back wall behind stage & front entry wall flanking the wide doorway (X ∈ [-36.6, -33.4])
  addM(new THREE.PlaneGeometry(w - 0.08, ceilY - floorY), mats.classroomMintWall, xMid, (floorY + ceilY) * 0.5, zBack + 0.04);
  addM(new THREE.PlaneGeometry(6.9, dadoH), mats.audWhiteDadoTile, -40.1, dadoY, zFront - 0.04, 0, Math.PI);
  addM(new THREE.PlaneGeometry(6.9, dadoH), mats.audWhiteDadoTile, -29.9, dadoY, zFront - 0.04, 0, Math.PI);
  addM(new THREE.PlaneGeometry(6.9, upperH), mats.classroomMintWall, -40.1, upperY, zFront - 0.05, 0, Math.PI);
  addM(new THREE.PlaneGeometry(6.9, upperH), mats.classroomMintWall, -29.9, upperY, zFront - 0.05, 0, Math.PI);

  // Signature Left Colonnade Square Structural Columns wrapped in 1.5m white tile dado (`X = -40.5`, matches photo!)
  for (const cz of [-130.6, -125.6, -120.6]) {
    addM(new THREE.BoxGeometry(0.48, dadoH, 0.48), mats.audWhiteDadoTile, -40.5, dadoY, cz);
    addM(new THREE.BoxGeometry(0.46, upperH, 0.46), mats.classroomMintWall, -40.5, upperY, cz);
    colliders.push({
      minX: -40.76,
      maxX: -40.24,
      minY: floorY,
      maxY: ceilY,
      minZ: cz - 0.26,
      maxZ: cz + 0.26
    });
  }

  // Tall 3-panel mahogany side windows w/ white security bars (`song sắt`) along BOTH long walls
  for (const wz of [-130.0, -125.2, -120.4]) {
    for (const side of [-1, 1]) {
      const wx = side === -1 ? xMin + 0.09 : xMax - 0.09;
      const rotY = side === -1 ? Math.PI / 2 : -Math.PI / 2;
      addM(new THREE.BoxGeometry(2.25, 2.25, 0.08), mats.mahoganyWood, wx, floorY + 2.55, wz, 0, rotY);
      addM(new THREE.PlaneGeometry(2.05, 2.02), mats.glassWindow, wx + (side === -1 ? 0.05 : -0.05), floorY + 2.55, wz, 0, rotY, 0, false, true);
      // White vertical & horizontal window mullions + security bars
      for (const mo of [-0.66, 0.66]) {
        addM(new THREE.BoxGeometry(0.06, 2.08, 0.09), mats.mahoganyWood, wx + (side === -1 ? 0.02 : -0.02), floorY + 2.55, wz + mo, 0, rotY);
      }
      for (const bh of [-0.62, -0.2, 0.22, 0.64]) {
        addM(new THREE.BoxGeometry(2.04, 0.024, 0.024), mats.creamTrim, wx + (side === -1 ? 0.06 : -0.06), floorY + 2.55 + bh, wz, 0, rotY);
      }
    }
  }

  // Wall-mounted white split AC units + black PA speaker boxes high along side walls
  for (const az of [-128.0, -121.5]) {
    addM(new THREE.BoxGeometry(0.24, 0.3, 1.05), mats.stageWhiteWall, xMin + 0.16, ceilY - 0.95, az);
    addM(new THREE.BoxGeometry(0.24, 0.3, 1.05), mats.stageWhiteWall, xMax - 0.16, ceilY - 0.95, az);
  }
  for (const sx of [xMin + 0.24, xMax - 0.24]) {
    addM(new THREE.BoxGeometry(0.36, 0.62, 0.42), mats.darkSteelRail, sx, ceilY - 0.82, -131.6);
    addM(new THREE.BoxGeometry(0.36, 0.62, 0.42), mats.darkSteelRail, sx, ceilY - 0.82, -123.5);
  }

  // Rear-right corner upright dark-glossy refrigerator / cold water cooler (visible in 2025_qngtv_hoitruong_windows_and_tables.jpg!)
  addM(new THREE.BoxGeometry(0.72, 1.72, 0.68), mats.darkSteelRail, xMax - 0.48, floorY + 0.86, zFront - 0.52);

  // --- RAISED REAR STAGE (`Z ∈ [-137.4, -132.4], deckY = 1.42`) ---
  const deckY = 1.42;
  const stageH = deckY - floorY; // 0.70m
  addM(new THREE.BoxGeometry(w - 0.16, stageH, 5.0), mats.teakWood, xMid, floorY + stageH * 0.5, -134.9);
  addM(new THREE.BoxGeometry(w - 0.12, 0.06, 0.18), mats.mahoganyWood, xMid, deckY - 0.02, -132.38);
  // Center & side steps climbing cleanly onto walkable stage deck (aligned with CampusBuilder's stage ramp!)
  for (const sx of [-42.2, -35.0, -27.8]) {
    const stepW = sx === -35.0 ? 2.4 : 1.5;
    for (let st = 0; st < 3; st++) {
      const sh = ((st + 1) / 3) * stageH;
      addM(new THREE.BoxGeometry(stepW, sh, 0.36), mats.stageStepTile, sx, floorY + sh * 0.5, -131.4 - st * 0.34);
    }
  }
  // Keep stage deck 100% walkable — add slim colliders only for Uncle Ho pedestal & speaker podium!
  colliders.push(
    { minX: -41.2, maxX: -39.7, minY: deckY, maxY: deckY + 2.0, minZ: -135.9, maxZ: -135.0 },
    { minX: -31.3, maxX: -30.3, minY: deckY, maxY: deckY + 1.5, minZ: -133.8, maxZ: -133.0 }
  );

  // STAGE BACKDROP CURTAINS (EXACT REAL PHOTO SPLIT: Left 1/3 Crimson Red w/ Gold Star+Hammer-Sickle, Right 2/3 Deep Forest Green!)
  const drapeZ = -137.15;
  const drapeH = 3.85;
  const drapeY = deckY + drapeH * 0.5;
  addM(new THREE.BoxGeometry(6.0, drapeH, 0.14), mats.audCrimsonVelvet, -40.2, drapeY, drapeZ);
  addM(new THREE.BoxGeometry(10.4, drapeH, 0.14), mats.audGreenVelvet, -32.0, drapeY, drapeZ);
  // Subtle vertical pleat ribs across right forest-green velvet curtain (keep crimson emblem crisp & unobstructed!)
  for (let px = -36.9; px <= -27.0; px += 0.52) {
    addM(new THREE.CylinderGeometry(0.052, 0.052, drapeH, 6), mats.audGreenVelvet, px, drapeY, drapeZ + 0.055);
  }

  // Full-width top Party slogan banner (`ĐẢNG CỘNG SẢN VIỆT NAM QUANG VINH MUÔN NĂM !`)
  addM(new THREE.BoxGeometry(16.0, 0.72, 0.12), mats.audPartyBanner, xMid, deckY + drapeH + 0.34, drapeZ + 0.16);

  // Far-left white diamond school crest board overlapping crimson panel (exact match to photo!)
  addM(new THREE.BoxGeometry(1.12, 1.12, 0.06), mats.stageWhiteWall, -42.25, deckY + 2.45, drapeZ + 0.18, 0, 0, Math.PI / 4);
  addM(new THREE.PlaneGeometry(0.92, 0.92), mats.stageCrest, -42.25, deckY + 2.45, drapeZ + 0.22, 0, 0, 0, false, true);

  // White Plaster Uncle Ho Bust (`Tượng Bác Hồ`) on Dark Mahogany Pedestal + Tall White Floral Vase!
  const plasterMat = new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.48, metalness: 0.02 });
  const pedX = -40.15;
  const pedZ = -135.45;
  addM(new THREE.BoxGeometry(0.68, 1.18, 0.56), mats.mahoganyWood, pedX, deckY + 0.59, pedZ);
  addM(new THREE.BoxGeometry(0.76, 0.08, 0.64), mats.mahoganyWood, pedX, deckY + 1.18, pedZ);
  addM(new THREE.BoxGeometry(0.76, 0.1, 0.64), mats.mahoganyWood, pedX, deckY + 0.05, pedZ);
  addM(createUncleHoBustGeo(), plasterMat, pedX, deckY + 1.22, pedZ);

  // White ceramic vase + celebratory red/yellow gladiolus bouquet beside Uncle Ho pedestal
  const vaseX = -41.05;
  const vaseZ = -135.55;
  addM(new THREE.CylinderGeometry(0.11, 0.08, 0.46, 10), plasterMat, vaseX, deckY + 0.23, vaseZ);
  const flowerRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 });
  const flowerGoldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.55 });
  const stemGreenMat = new THREE.MeshStandardMaterial({ color: 0x26632e, roughness: 0.72 });
  for (let f = 0; f < 5; f++) {
    const a = (f / 5) * Math.PI * 2;
    addM(new THREE.CylinderGeometry(0.015, 0.02, 0.55, 5), stemGreenMat, vaseX + Math.cos(a) * 0.08, deckY + 0.62, vaseZ + Math.sin(a) * 0.08, Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25);
    addM(new THREE.SphereGeometry(0.065, 7, 6), f % 2 === 0 ? flowerRedMat : flowerGoldMat, vaseX + Math.cos(a) * 0.14, deckY + 0.88 + (f % 2) * 0.08, vaseZ + Math.sin(a) * 0.14);
  }

  // Dark Mahogany Speaker Podium (`Bục phát biểu`) w/ gooseneck mic on RIGHT side of stage!
  const podX = -30.8;
  const podZ = -133.4;
  addM(new THREE.BoxGeometry(0.72, 1.16, 0.54), mats.mahoganyWood, podX, deckY + 0.58, podZ);
  addM(new THREE.BoxGeometry(0.84, 0.08, 0.62), mats.mahoganyWood, podX, deckY + 1.18, podZ, 0.16);
  addM(new THREE.CylinderGeometry(0.01, 0.01, 0.3, 6), mats.darkSteelRail, podX - 0.18, deckY + 1.34, podZ - 0.1, -0.3);

  // --- 6 ROWS × 2 WIDE BANKS OF MAHOGANY CONFERENCE TABLES & VERTICAL-SLAT MAHOGANY CHAIRS ---
  // Leaves a generous 2.2m central walking aisle (X ∈ [-36.1, -33.9]) & open front foyer (Z > -119.5)!
  const rowZs = [-130.0, -128.1, -126.2, -124.3, -122.4, -120.5];
  const tableBanks: { cx: number; w: number; chairs: number }[] = [
    { cx: -42.0, w: 1.85, chairs: 2 },
    { cx: -38.05, w: 3.35, chairs: 4 },
    { cx: -32.0, w: 3.35, chairs: 4 },
    { cx: -28.25, w: 2.85, chairs: 3 }
  ];

  const legGeo = new THREE.BoxGeometry(0.06, 0.72, 0.06);
  const cLegGeo = new THREE.BoxGeometry(0.04, 0.44, 0.04);
  const cSeatGeo = new THREE.BoxGeometry(0.42, 0.036, 0.4);
  const cBackTopGeo = new THREE.BoxGeometry(0.42, 0.06, 0.032);
  const cSlatGeo = new THREE.BoxGeometry(0.045, 0.36, 0.022);

  for (const rz of rowZs) {
    for (const bank of tableBanks) {
      // Mahogany conference table top + modesty panel + 4 legs
      addM(new THREE.BoxGeometry(bank.w, 0.045, 0.52), mats.mahoganyWood, bank.cx, floorY + 0.74, rz);
      addM(new THREE.BoxGeometry(bank.w - 0.12, 0.42, 0.028), mats.mahoganyWood, bank.cx, floorY + 0.48, rz - 0.22);
      for (const lx of [-bank.w * 0.46, bank.w * 0.46]) {
        for (const lz of [-0.21, 0.21]) {
          addM(legGeo, mats.mahoganyWood, bank.cx + lx, floorY + 0.36, rz + lz);
        }
      }

      // Vertical-slat mahogany wooden chairs (`ghế gỗ tựa nan đứng`) tucked cleanly behind each table facing -Z!
      const spacing = bank.w / bank.chairs;
      for (let c = 0; c < bank.chairs; c++) {
        const chX = bank.cx - bank.w * 0.5 + (c + 0.5) * spacing;
        const chZ = rz + 0.46;
        addM(cSeatGeo, mats.mahoganyWood, chX, floorY + 0.45, chZ);
        for (const lx of [-0.18, 0.18]) {
          for (const lz of [-0.17, 0.17]) {
            addM(cLegGeo, mats.mahoganyWood, chX + lx, floorY + 0.22, chZ + lz);
          }
          // Backrest side stiles rising up to y + 0.90
          addM(cLegGeo, mats.mahoganyWood, chX + lx, floorY + 0.67, chZ + 0.18);
        }
        addM(cBackTopGeo, mats.mahoganyWood, chX, floorY + 0.88, chZ + 0.18);
        for (const sl of [-0.1, 0, 0.1]) {
          addM(cSlatGeo, mats.mahoganyWood, chX + sl, floorY + 0.67, chZ + 0.18);
        }
      }
    }
  }

  // Colliders for the left & right seating blocks (keeps central aisle X ∈ [-36.1, -33.9] completely walkable!)
  colliders.push(
    { minX: -43.0, maxX: -36.35, minY: floorY, maxY: floorY + 1.0, minZ: -130.4, maxZ: -119.9 },
    { minX: -33.65, maxX: -26.8, minY: floorY, maxY: floorY + 1.0, minZ: -130.4, maxZ: -119.9 }
  );

  // 6 Spinning Orbital Ceiling Fans (`quạt đảo trần`) in 2 rows!
  for (const fz of [-130.2, -124.8, -119.4]) {
    addCeilingFan(-38.0, ceilY - 0.36, fz);
    addCeilingFan(-31.8, ceilY - 0.36, fz);
  }

  // Bright 3-point warm interior lighting inside Hội Trường
  const lStage = new THREE.PointLight(0xfff5e0, 22, 26, 1.55);
  lStage.position.set(xMid, ceilY - 0.85, -133.2);
  const lMid = new THREE.PointLight(0xfff8eb, 20, 28, 1.55);
  lMid.position.set(xMid, ceilY - 0.85, -125.0);
  const lFront = new THREE.PointLight(0xfff5e2, 16, 22, 1.6);
  lFront.position.set(xMid, ceilY - 0.85, -117.5);
  scene.add(lStage, lMid, lFront);
}

// =========================================================================
// 2. NHÀ TẬP ĐA NĂNG INTERIOR (NW Gymnasium: X ∈ [+50.4, +75.6], Z ∈ [-79.6, -54.4])
//    Exact match to tn1_gym_interior_*.jpg (3 badminton courts, steel roof trusses, banners!)
// =========================================================================
function buildGymnasiumInterior(
  scene: THREE.Scene,
  mats: MaterialBank,
  colliders: ColliderBox[]
): void {
  const xMin = 50.4;
  const xMax = 75.6;
  const xMid = (xMin + xMax) * 0.5; // 63.0
  const zBack = -79.6;
  const zFront = -54.4;
  const zMid = (zBack + zFront) * 0.5; // -67.0
  const floorY = 0.65;
  const wallTopY = 8.45;
  const ridgeY = 11.35;
  const w = xMax - xMin; // 25.2m
  const d = zFront - zBack; // 25.2m

  const addM = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    rotX = 0,
    rotY = 0,
    rotZ = 0,
    receive = true,
    noGTAO = false
  ): THREE.Mesh => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (rotX || rotY || rotZ) m.rotation.set(rotX, rotY, rotZ);
    m.castShadow = false;
    m.receiveShadow = receive;
    if (noGTAO) m.userData.noGTAO = true;
    scene.add(m);
    return m;
  };

  // Full 25.2×25.2m matte slate-blue concrete floor (`gymSlateCourtFloor`: 3 parallel WHITE badminton courts + YELLOW lines!)
  addM(new THREE.PlaneGeometry(w - 0.08, d - 0.08), mats.gymSlateCourtFloor, xMid, floorY + 0.012, zMid, -Math.PI / 2);

  // Butter-cream interior wall linings (inset slightly inside hollow shell) + dual white concrete horizontal louver bands
  const wallH = wallTopY - floorY;
  const wallMidY = floorY + wallH * 0.5;
  addM(new THREE.PlaneGeometry(d - 0.08, wallH), mats.butterCreamWall, xMin + 0.04, wallMidY, zMid, 0, Math.PI / 2);
  addM(new THREE.PlaneGeometry(d - 0.08, wallH), mats.butterCreamWall, xMax - 0.04, wallMidY, zMid, 0, -Math.PI / 2);
  addM(new THREE.PlaneGeometry(w - 0.08, wallH), mats.butterCreamWall, xMid, wallMidY, zBack + 0.04);
  // Front wall flanks around wide open 5.6m 4-leaf entrance (`X ∈ [60.2, 65.8]`, height `3.85m`)
  addM(new THREE.PlaneGeometry(9.75, wallH), mats.butterCreamWall, 55.3, wallMidY, zFront - 0.04, 0, Math.PI);
  addM(new THREE.PlaneGeometry(9.75, wallH), mats.butterCreamWall, 70.7, wallMidY, zFront - 0.04, 0, Math.PI);
  addM(new THREE.PlaneGeometry(5.65, wallTopY - 3.85), mats.butterCreamWall, xMid, 3.85 + (wallTopY - 3.85) * 0.5, zFront - 0.04, 0, Math.PI);

  // Dual bands of 3-slat white horizontal ventilation louvers along West & East walls (exact match to photos!)
  for (const side of [-1, 1]) {
    const lx = side === -1 ? xMin + 0.08 : xMax - 0.08;
    for (const bandY of [floorY + 2.45, floorY + 5.15]) {
      for (const lz of [-74.5, -67.0, -59.5]) {
        for (let sl = 0; sl < 3; sl++) {
          addM(new THREE.BoxGeometry(0.06, 0.09, 4.6), mats.stageWhiteWall, lx, bandY + sl * 0.16, lz);
        }
      }
    }
    // High blue-tinted clerestory windows below eaves (`Y = 6.95`)
    for (const lz of [-74.5, -67.0, -59.5]) {
      addM(new THREE.BoxGeometry(0.08, 1.15, 4.8), mats.glassWindow, lx + (side === -1 ? 0.02 : -0.02), floorY + 6.3, lz, 0, 0, 0, false, true);
    }
  }

  // 3 Tall dark olive-grey double steel doors on Rear End Wall (`Z = -79.5`, exact match to tn1_gym_interior_end_wall_bac_ho_banner_and_doors.jpg!)
  for (const dx of [55.2, 63.0, 70.8]) {
    addM(new THREE.BoxGeometry(2.35, 2.75, 0.08), mats.darkSteelRail, dx, floorY + 1.38, zBack + 0.09);
    addM(new THREE.BoxGeometry(2.25, 0.62, 0.06), mats.glassWindow, dx, floorY + 3.08, zBack + 0.09, 0, 0, 0, false, true);
  }

  // 2 Cream accordion folding scissor gates (`cửa sắt kéo xếp`) along West & East side walls
  for (const gz of [-71.2, -62.8]) {
    addM(new THREE.BoxGeometry(0.08, 2.75, 2.8), mats.creamTrim, xMin + 0.09, floorY + 1.38, gz);
    for (let s = -1.2; s <= 1.2; s += 0.34) {
      addM(new THREE.BoxGeometry(0.11, 2.68, 0.04), mats.aluminumFrame, xMin + 0.11, floorY + 1.38, gz + s);
    }
  }

  // --- EXPOSED GREY STEEL TRIANGULAR ROOF TRUSSES + LONGITUDINAL PURLINS (nestled inside CampusBuilder's silver hipped ceiling!) ---
  const trussSteelMat = new THREE.MeshStandardMaterial({ color: 0x6c757a, metalness: 0.65, roughness: 0.38 });

  // 6 Exposed triangular steel trusses spanning X = 50.6..75.4 (cleanly above Y=7.1 clerestory windows!)
  const trussZs = [-77.4, -73.2, -69.0, -64.8, -60.6, -56.4];
  const halfSpan = (w - 0.4) * 0.5; // 12.4m
  const trussH = ridgeY - wallTopY; // 2.5m
  const rafterLen = Math.hypot(halfSpan, trussH);
  const rafterAng = Math.atan2(trussH, halfSpan);

  for (const tz of trussZs) {
    // Horizontal bottom chord
    addM(new THREE.BoxGeometry(halfSpan * 2, 0.14, 0.12), trussSteelMat, xMid, wallTopY, tz, 0, 0, 0, false);
    // Left & right pitched top rafters
    addM(new THREE.BoxGeometry(rafterLen, 0.15, 0.12), trussSteelMat, xMid - halfSpan * 0.5, wallTopY + trussH * 0.5, tz, 0, 0, rafterAng, false);
    addM(new THREE.BoxGeometry(rafterLen, 0.15, 0.12), trussSteelMat, xMid + halfSpan * 0.5, wallTopY + trussH * 0.5, tz, 0, 0, -rafterAng, false);
    // Central vertical king post + 6 angled web struts
    addM(new THREE.BoxGeometry(0.1, trussH, 0.09), trussSteelMat, xMid, wallTopY + trussH * 0.5, tz, 0, 0, 0, false);
    for (const side of [-1, 1]) {
      for (const frac of [0.28, 0.56, 0.82]) {
        const px = xMid + side * halfSpan * frac;
        const topY = wallTopY + trussH * (1 - frac);
        const vLen = topY - wallTopY;
        if (vLen > 0.25) {
          addM(new THREE.BoxGeometry(0.075, vLen, 0.075), trussSteelMat, px, wallTopY + vLen * 0.5, tz, 0, 0, 0, false);
        }
      }
      // Diagonal braces
      const diagLen = Math.hypot(halfSpan * 0.28, trussH * 0.65);
      addM(new THREE.BoxGeometry(0.065, diagLen, 0.065), trussSteelMat, xMid + side * halfSpan * 0.42, wallTopY + trussH * 0.36, tz, 0, 0, side * 0.92, false);
      addM(new THREE.BoxGeometry(0.065, diagLen * 0.82, 0.065), trussSteelMat, xMid + side * halfSpan * 0.7, wallTopY + trussH * 0.22, tz, 0, 0, side * 1.08, false);
    }
  }

  // 8 Longitudinal steel C-purlins running full hall length along Z
  for (const side of [-1, 1]) {
    for (const frac of [0.22, 0.5, 0.78, 0.96]) {
      const px = xMid + side * halfSpan * frac;
      const py = wallTopY + trussH * (1 - frac) + 0.08;
      addM(new THREE.BoxGeometry(0.09, 0.12, d - 0.3), trussSteelMat, px, py, zMid, 0, 0, 0, false);
    }
  }

  // 2 Lengthwise Rows of Circular Suspended High-Bay Industrial LED Pendant Lamps (exact match to photo!)
  const shadeMat = new THREE.MeshStandardMaterial({ color: 0xbec6cc, metalness: 0.75, roughness: 0.25 });
  for (const lx of [57.2, 68.8]) {
    for (const lz of [-75.5, -71.2, -67.0, -62.8, -58.5]) {
      addM(new THREE.CylinderGeometry(0.018, 0.018, 0.68, 6), mats.darkSteelRail, lx, wallTopY - 0.34, lz, 0, 0, 0, false);
      addM(new THREE.CylinderGeometry(0.14, 0.32, 0.22, 14), shadeMat, lx, wallTopY - 0.74, lz, 0, 0, 0, false);
      addM(new THREE.CircleGeometry(0.28, 12), mats.lampGlow, lx, wallTopY - 0.855, lz, Math.PI / 2, 0, 0, false);
    }
  }

  // --- 3 PARALLEL BADMINTON NETS ON PORTABLE STEEL POSTS (sub-cm aligned to gymSlateCourtFloor white courts!) ---
  const netMat = makeBadmintonNetMat();
  // Exact court centers computed from PbrMaterials makeGymSlateCourtFloorMat (cxs=[98,394,690], cw=236 on 1024px -> 25.12m)!
  const courtCentersX = [55.74, 63.0, 70.26];
  const netW = 5.82;
  const netH = 0.76;
  const netTopY = floorY + 1.55;

  for (const cx of courtCentersX) {
    // Portable silver-pipe vertical net posts on round weighted dark steel base plates
    for (const s of [-1, 1]) {
      const px = cx + s * (netW * 0.5 + 0.04);
      addM(new THREE.CylinderGeometry(0.22, 0.24, 0.035, 12), mats.darkSteelRail, px, floorY + 0.025, zMid);
      addM(new THREE.CylinderGeometry(0.022, 0.022, 1.56, 8), mats.chromeMetal, px, floorY + 0.79, zMid);
    }
    // Woven white mesh badminton net + crisp top cord
    addM(new THREE.PlaneGeometry(netW, netH), netMat, cx, netTopY - netH * 0.5, zMid, 0, 0, 0, false, true);
  }

  // --- 4 VERBATIM RED/GOLD SPORTS BANNERS + 3 INDIVIDUAL FRAMED SPORTS PICTOGRAMS (sliced cleanly from 3:1 atlas!) ---
  // Rear End Wall (`Z = -79.5`, facing +Z — visible immediately upon entering!):
  addM(new THREE.PlaneGeometry(11.8, 1.15), mats.gymBannerSports1, xMid, floorY + 4.35, zBack + 0.11);
  // Volleyball pictogram (`u ∈ [0.677, 0.98]`) right of rear end-wall banner (matches tn1_gym_interior_end_wall_bac_ho_banner_and_doors.jpg!)
  addM(new THREE.BoxGeometry(1.48, 1.48, 0.05), mats.stageWhiteWall, 71.8, floorY + 4.45, zBack + 0.09);
  addM(makeSubUVPlane(1.36, 1.36, 0.677, 0.98), mats.gymPictograms, 71.8, floorY + 4.45, zBack + 0.125);

  // West Side Wall (`X = 50.4`, facing +X): Banners 2 & 3 + Badminton pictogram (`u ∈ [0.02, 0.323]`) above scissor gate!
  addM(new THREE.PlaneGeometry(9.6, 1.05), mats.gymBannerSports2, xMin + 0.11, floorY + 4.05, -72.0, 0, Math.PI / 2);
  addM(new THREE.PlaneGeometry(9.6, 1.05), mats.gymBannerSports3, xMin + 0.11, floorY + 4.05, -61.5, 0, Math.PI / 2);
  addM(makeSubUVPlane(1.42, 1.42, 0.02, 0.323), mats.gymPictograms, xMin + 0.11, floorY + 4.45, -66.8, 0, Math.PI / 2);

  // East Side Wall (`X = 75.6`, facing -X): Banner 3 + Cyclist pictogram (`u ∈ [0.349, 0.651]`, matches tn1_gym_interior_roof_trusses_and_lamps.jpg!)
  addM(new THREE.PlaneGeometry(10.5, 1.1), mats.gymBannerSports3, xMax - 0.11, floorY + 4.15, -72.5, 0, -Math.PI / 2);
  addM(makeSubUVPlane(1.48, 1.48, 0.349, 0.651), mats.gymPictograms, xMax - 0.11, floorY + 4.15, -64.5, 0, -Math.PI / 2);

  // --- 2-TIER WOOD-SLAT STEEL SPECTATOR BENCHES, REFEREE CHAIRS, SCORE TABLES & LANDING MAT ---
  for (const side of [-1, 1]) {
    const bx = side === -1 ? xMin + 0.72 : xMax - 0.72;
    for (const bz of [-74.5, -68.5, -60.5]) {
      // Lower & upper wooden seat slats on slim steel frames
      addM(new THREE.BoxGeometry(0.32, 0.045, 3.6), mats.deskWood, bx + (side === -1 ? 0.2 : -0.2), floorY + 0.36, bz);
      addM(new THREE.BoxGeometry(0.32, 0.045, 3.6), mats.deskWood, bx - (side === -1 ? 0.2 : -0.2), floorY + 0.66, bz);
      for (const lz of [-1.5, 0, 1.5]) {
        addM(new THREE.BoxGeometry(0.75, 0.36, 0.04), mats.darkSteelRail, bx, floorY + 0.18, bz + lz);
        addM(new THREE.BoxGeometry(0.34, 0.3, 0.04), mats.darkSteelRail, bx - (side === -1 ? 0.2 : -0.2), floorY + 0.51, bz + lz);
      }
    }
  }

  // 2 Tall Folding Metal Referee/Umpire Chairs (`~1.8m` high) beside middle & east courts
  for (const rx of [58.9, 66.9]) {
    const rz = zMid + 0.35;
    for (const sx of [-0.26, 0.26]) {
      for (const sz of [-0.28, 0.28]) {
        addM(new THREE.CylinderGeometry(0.016, 0.018, 1.52, 6), mats.darkSteelRail, rx + sx, floorY + 0.76, rz + sz, sz > 0 ? -0.1 : 0.1);
      }
    }
    addM(new THREE.BoxGeometry(0.56, 0.04, 0.46), mats.mahoganyWood, rx, floorY + 1.48, rz);
    addM(new THREE.BoxGeometry(0.56, 0.38, 0.04), mats.mahoganyWood, rx, floorY + 1.72, rz + 0.22);
    // Ladder steps
    for (const sy of [0.35, 0.72, 1.08]) {
      addM(new THREE.BoxGeometry(0.48, 0.03, 0.1), mats.chromeMetal, rx, floorY + sy, rz - 0.26);
    }
  }

  // Scorekeeper wooden table + blue shuttlecock basin near front-left entrance
  addM(new THREE.BoxGeometry(1.3, 0.045, 0.65), mats.mahoganyWood, 54.5, floorY + 0.74, -57.2);
  for (const lx of [-0.58, 0.58]) {
    for (const lz of [-0.26, 0.26]) {
      addM(new THREE.BoxGeometry(0.05, 0.74, 0.05), mats.mahoganyWood, 54.5 + lx, floorY + 0.37, -57.2 + lz);
    }
  }
  const basinMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.48 });
  addM(new THREE.CylinderGeometry(0.24, 0.18, 0.18, 12), basinMat, 59.8, floorY + 0.09, -63.4);

  // Folded dark olive-green gymnastics / high-jump landing mat leaning against rear-right wall!
  const matGreen = new THREE.MeshStandardMaterial({ color: 0x354d38, roughness: 0.85 });
  addM(new THREE.BoxGeometry(2.1, 1.65, 0.36), matGreen, 73.6, floorY + 0.84, zBack + 0.38, -0.14);

  // Keep sideline benches & referee chairs gently collated while leaving all 3 badminton courts walkable
  colliders.push(
    { minX: xMin, maxX: xMin + 1.25, minY: floorY, maxY: floorY + 1.0, minZ: zBack, maxZ: zFront },
    { minX: xMax - 1.25, maxX: xMax, minY: floorY, maxY: floorY + 1.0, minZ: zBack, maxZ: zFront }
  );

  // Bright Overhead Stadium Lighting
  for (const lx of [57.5, 68.5]) {
    for (const lz of [-73.5, -60.5]) {
      const l = new THREE.PointLight(0xfff9ee, 26, 32, 1.45);
      l.position.set(lx, wallTopY - 0.9, lz);
      scene.add(l);
    }
  }
}

// =========================================================================
// 3. REAL OUTDOOR CĂN-TIN (Under sky-blue roofed pavilion beside Dãy B!)
//    X ∈ [-27.8, -22.2], Z ∈ [-43.8, -24.5], floorY = 0.04
//    Exact match to 2025_qngtv_canteen_outdoor_stone_tables_1.jpg & _2.jpg!
// =========================================================================
function buildOutdoorCanteen(
  scene: THREE.Scene,
  mats: MaterialBank,
  colliders: ColliderBox[]
): void {
  const floorY = 0.04;
  const jugGeo = createWaterJugGeo();

  const addM = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    rotX = 0,
    rotY = 0,
    rotZ = 0,
    cast = false,
    receive = true,
    noGTAO = false
  ): THREE.Mesh => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (rotX || rotY || rotZ) m.rotation.set(rotX, rotY, rotZ);
    m.castShadow = cast;
    m.receiveShadow = receive;
    if (noGTAO) m.userData.noGTAO = true;
    scene.add(m);
    return m;
  };

  // Subtle paved canteen floor apron cleanly under the sky-blue pavilion roof
  addM(new THREE.BoxGeometry(5.6, 0.04, 19.4), mats.frontPinkGreyPaver, -24.9, 0.02, -34.2, 0, 0, 0, false, true);

  // --- PROMINENT `CĂN-TIN TRƯỜNG THPT SỐ 1 TƯ NGHĨA` SIGNBOARDS (cleanly hung below slanted blue awning!) ---
  // Front fascia sign facing +Z toward Front Plaza + side sign facing -X toward South Courtyard!
  addM(new THREE.BoxGeometry(3.8, 0.62, 0.08), mats.aluminumFrame, -24.75, 2.22, -24.18);
  addM(new THREE.PlaneGeometry(3.68, 0.54), mats.canteenSign, -24.75, 2.22, -24.13);
  addM(new THREE.PlaneGeometry(3.68, 0.54), mats.canteenSign, -24.75, 2.22, -24.23, 0, Math.PI);

  addM(new THREE.BoxGeometry(0.08, 0.56, 3.4), mats.aluminumFrame, -27.26, 2.18, -33.8);
  addM(new THREE.PlaneGeometry(3.28, 0.48), mats.canteenSign, -27.31, 2.18, -33.8, 0, -Math.PI / 2);

  // --- 5 SPECKLED GREY GRANITE PICNIC TABLES + MATCHING CURVED GRANITE BENCHES (`ĐÔNG NAM`) ---
  const tableZs = [-26.3, -29.0, -31.7, -34.4, -37.0];
  const tableX = -24.85;

  tableZs.forEach((tz, ti) => {
    // Rectangular polished speckled granite table top + U-shaped pedestal legs (exact match to photo!)
    addM(new THREE.BoxGeometry(1.18, 0.065, 0.78), mats.speckledGranite, tableX, floorY + 0.72, tz, 0, 0, 0, true, true);
    for (const lx of [-0.4, 0.4]) {
      addM(new THREE.BoxGeometry(0.09, 0.69, 0.56), mats.speckledGranite, tableX + lx, floorY + 0.35, tz);
    }
    addM(new THREE.BoxGeometry(0.86, 0.07, 0.24), mats.speckledGranite, tableX, floorY + 0.14, tz);

    // Pair of facing curved granite stone benches flanking each table along -X and +X!
    for (const side of [-1, 1]) {
      const bx = tableX + side * 0.96;
      const facingRot = side === -1 ? Math.PI / 2 : -Math.PI / 2;
      // Bench seat + 2 legs
      addM(new THREE.BoxGeometry(0.36, 0.055, 1.16), mats.speckledGranite, bx, floorY + 0.42, tz);
      for (const lz of [-0.42, 0.42]) {
        addM(new THREE.BoxGeometry(0.32, 0.4, 0.08), mats.speckledGranite, bx, floorY + 0.2, tz + lz);
      }
      // Reclined granite backrest + verbatim `ĐÔNG NAM` painted plaque facing inward toward table!
      const backX = bx + side * 0.19;
      addM(new THREE.BoxGeometry(0.05, 0.34, 1.16), mats.speckledGranite, backX, floorY + 0.68, tz, 0, 0, side * -0.18);
      addM(
        new THREE.PlaneGeometry(1.08, 0.28),
        mats.benchInscriptionDongNam,
        backX - side * 0.032,
        floorY + 0.68,
        tz,
        0,
        facingRot,
        0,
        false,
        true
      );
    }

    // Translucent 20L blue water jugs (`bình nước 20L`) on alternate tables + red plastic stools (`crimsonStool`)!
    if (ti % 2 === 1) {
      addM(jugGeo, mats.blueWaterJug, tableX + 0.25, floorY + 0.75, tz - 0.12, 0, 0, 0, false, false, true);
      addM(new THREE.CylinderGeometry(0.04, 0.04, 0.04, 10), mats.stageRedBanner, tableX + 0.25, floorY + 1.25, tz - 0.12);
    }
    // Red plastic canteen stools tucked beside table ends
    const stX = tableX + (ti % 2 === 0 ? -1.48 : 1.48);
    addM(new THREE.BoxGeometry(0.28, 0.04, 0.28), mats.crimsonStool, stX, floorY + 0.44, tz + 0.62);
    for (const sx of [-0.11, 0.11]) {
      for (const sz of [-0.11, 0.11]) {
        addM(new THREE.BoxGeometry(0.032, 0.44, 0.032), mats.crimsonStool, stX + sx, floorY + 0.22, tz + 0.62 + sz);
      }
    }

    colliders.push({
      minX: tableX - 1.1,
      maxX: tableX + 1.1,
      minY: 0,
      maxY: 0.9,
      minZ: tz - 0.55,
      maxZ: tz + 0.55
    });
  });

  // --- RAISED YELLOW SERVING COUNTER, GLASS SNACK CABINET, WATER DISPENSER & TWIN CERAMIC SINKS ---
  const cZ = -41.4;
  // Raised porch base + butter-yellow tiled serving counter wall facing +Z
  addM(new THREE.BoxGeometry(4.6, 0.18, 4.2), mats.stageStepTile, -24.75, floorY + 0.09, cZ);
  addM(new THREE.BoxGeometry(4.4, 0.96, 0.72), mats.innerYellowWall, -24.75, floorY + 0.66, -39.65, 0, 0, 0, true, true);
  addM(new THREE.BoxGeometry(4.52, 0.07, 0.84), mats.speckledGranite, -24.75, floorY + 1.16, -39.65);

  // Tall Aluminum-and-Glass Snack & Beverage Display Cabinet stocked with colorful drinks & snacks!
  const cabX = -25.8;
  const cabZ = -40.8;
  addM(new THREE.BoxGeometry(1.52, 1.85, 0.56), mats.aluminumFrame, cabX, floorY + 1.1, cabZ);
  addM(new THREE.BoxGeometry(1.44, 1.72, 0.58), mats.glassWindow, cabX, floorY + 1.12, cabZ, 0, 0, 0, false, false, true);
  const snackColors = [0xdc2626, 0x2563eb, 0xf59e0b, 0x16a34a, 0xec4899];
  const snackMats = snackColors.map((hex) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.42 }));
  for (let sh = 0; sh < 3; sh++) {
    const sy = floorY + 0.72 + sh * 0.44;
    addM(new THREE.BoxGeometry(1.4, 0.03, 0.48), mats.aluminumFrame, cabX, sy, cabZ);
    for (let k = 0; k < 5; k++) {
      addM(
        new THREE.CylinderGeometry(0.05, 0.05, 0.16, 8),
        snackMats[(sh + k) % snackMats.length],
        cabX - 0.52 + k * 0.26,
        sy + 0.1,
        cabZ + 0.05
      );
    }
  }

  // Sunhouse white & black electric hot/cold water dispenser topped with 20L blue jug
  addM(new THREE.BoxGeometry(0.38, 0.92, 0.38), mats.stageWhiteWall, -23.35, floorY + 0.64, -40.55);
  addM(new THREE.BoxGeometry(0.32, 0.3, 0.04), mats.darkSteelRail, -23.35, floorY + 0.84, -40.35);
  addM(jugGeo, mats.blueWaterJug, -23.35, floorY + 1.1, -40.55, 0, 0, 0, false, false, true);

  // Stainless insulated tea kettles & tray on serving counter
  for (const kx of [-24.4, -24.05]) {
    addM(new THREE.CylinderGeometry(0.085, 0.095, 0.28, 10), mats.chromeMetal, kx, floorY + 1.33, -39.65);
  }

  // Twin white ceramic wall-mounted handwash sinks along Dãy B's outer wall (`X = -22.25`, matching photo!)
  for (const sz of [-38.1, -37.2]) {
    addM(new THREE.BoxGeometry(0.42, 0.16, 0.48), mats.stageWhiteWall, -22.34, floorY + 0.84, sz);
    addM(new THREE.CylinderGeometry(0.018, 0.018, 0.16, 6), mats.chromeMetal, -22.18, floorY + 0.98, sz);
    addM(new THREE.CylinderGeometry(0.015, 0.015, 0.12, 6), mats.chromeMetal, -22.24, floorY + 1.04, sz, 0, 0, Math.PI / 2);
  }

  // Stack of 4 crimson plastic stools beside counter
  for (let s = 0; s < 4; s++) {
    addM(new THREE.BoxGeometry(0.28, 0.05, 0.28), mats.crimsonStool, -23.2, floorY + 0.44 + s * 0.065, -39.0);
  }
  for (const sx of [-0.11, 0.11]) {
    for (const sz of [-0.11, 0.11]) {
      addM(new THREE.BoxGeometry(0.032, 0.44, 0.032), mats.crimsonStool, -23.2 + sx, floorY + 0.22, -39.0 + sz);
    }
  }

  colliders.push({
    minX: -27.1,
    maxX: -22.3,
    minY: 0,
    maxY: 2.0,
    minZ: -43.5,
    maxZ: -39.1
  });
}
