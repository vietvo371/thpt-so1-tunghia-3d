import * as THREE from 'three';
import type { ColliderBox } from '../WorldTypes';
import type { QngCityMaterialBank } from './QngCityMaterials';
import {
  buildChuongThan1845,
  buildGiengPhatDetails,
  buildHuynhThucKhangPortraitAndUrn,
  buildTamQuanStatuesAndNghe,
  buildThienAnForecourtStatues,
  buildThienAnInteriorAltars
} from './QngCitySculptures';

/**
 * Núi Thiên Ấn Summit Architectural Complex ("Thiên Ấn Niêm Hà", TP. Quảng Ngãi).
 * 100% Photo-Verified against 48 HD/4K/20MP photos + Zoom 20 satellite mosaics (`THIEN_AN_BLUEPRINT.md`).
 *
 * Flat volcanic trapezoid plateau at `Y = +52.0m`, `X ∈ [+45, +285], Z ∈ [-320, -165]`:
 *   1. `Khu Mộ & Nhà Tưởng Niệm Cụ Huỳnh Thúc Kháng` (`(+105, +52, -215)`)
 *   2. `Cổng Tam Quan 1627` (`(+184, +52, -200)`) + Forecourt + Twin `Cổng Nghi Môn` (`(+189, +52, -234)`)
 *   3. Walkable `Chính Điện` (`大雄寶殿`, `(+192, +52, -252)`) & `Nhà Tổ` (`祖堂天印`, `(+193, +52, -268)`) + 1845 `Chuông Thần`
 *   4. Open-Air `Giếng Phật` (`(+220, +52, -256)` — NO roof!) + `Vườn Niết Bàn` (`(+213, +52, -226)`)
 *   5. Hero 9-Tier Octagonal `Tháp Xá Lợi` (`(+245, +52, -242)` → `Y = +80.0m`!) + `Vườn Tháp Cổ`
 */

function makeWorldUVBoxGeo(w: number, h: number, d: number, tileMeters = 3.2): THREE.BoxGeometry {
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

function createCurvedRoofGeo(
  width: number,
  depth: number,
  height: number,
  flare = 0.65,
  tileScale = 0.42
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const hd = depth * 0.5;
  const alongX = width >= depth;
  const ridgeHalf = Math.max(0.18, Math.abs(hw - hd));
  const segU = 7;
  const segV = 5;

  const r1 = alongX ? new THREE.Vector3(-ridgeHalf, height, 0) : new THREE.Vector3(0, height, -ridgeHalf);
  const r2 = alongX ? new THREE.Vector3(ridgeHalf, height, 0) : new THREE.Vector3(0, height, ridgeHalf);
  const fl = new THREE.Vector3(-hw, 0, hd);
  const fr = new THREE.Vector3(hw, 0, hd);
  const br = new THREE.Vector3(hw, 0, -hd);
  const bl = new THREE.Vector3(-hw, 0, -hd);

  const verts: number[] = [];
  const uvs: number[] = [];

  const evalSlope = (b0: THREE.Vector3, b1: THREE.Vector3, t0: THREE.Vector3, t1: THREE.Vector3) => {
    const eaveLen = b0.distanceTo(b1);
    const slopeLen = Math.hypot(b0.clone().lerp(b1, 0.5).distanceTo(t0.clone().lerp(t1, 0.5)), height);
    const pt = (u: number, v: number) => {
      const bot = new THREE.Vector3().lerpVectors(b0, b1, u);
      const top = new THREE.Vector3().lerpVectors(t0, t1, u);
      const p = new THREE.Vector3().lerpVectors(bot, top, v);
      const curveY = height * (0.28 * v + 0.72 * v * v);
      const edgeProx = Math.pow(Math.max(0, Math.abs(u - 0.5) * 2 - 0.42) / 0.58, 2.0);
      const lift = flare * edgeProx * Math.pow(1 - v, 2.1);
      p.y = curveY + lift;
      if (lift > 0.01) {
        const len = Math.hypot(p.x, p.z);
        if (len > 0.1) {
          p.x += (p.x / len) * lift * 0.42;
          p.z += (p.z / len) * lift * 0.42;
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
        const push = (p: THREE.Vector3, u: number, v: number) => {
          verts.push(p.x, p.y, p.z);
          uvs.push(u * eaveLen * tileScale, v * slopeLen * tileScale);
        };
        push(p00, u0, v0);
        push(p10, u1, v0);
        push(p11, u1, v1);
        push(p00, u0, v0);
        push(p11, u1, v1);
        push(p01, u0, v1);
      }
    }
  };

  if (alongX) {
    evalSlope(fl, fr, r1, r2);
    evalSlope(br, bl, r2, r1);
    evalSlope(fr, br, r2, r2);
    evalSlope(bl, fl, r1, r1);
  } else {
    evalSlope(fr, br, r2, r1);
    evalSlope(bl, fl, r1, r2);
    evalSlope(fl, fr, r2, r2);
    evalSlope(br, bl, r1, r1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/** Octagonal curved pagoda roof tier for `Tháp Xá Lợi` (9 upturned terracotta tiers!) */
function createOctagonalRoofGeo(rBot: number, rTop: number, height: number, flare = 0.55): THREE.BufferGeometry {
  const sides = 8;
  const verts: number[] = [];
  const uvs: number[] = [];
  const segV = 4;

  for (let s = 0; s < sides; s++) {
    const a0 = ((s + 0.5) / sides) * Math.PI * 2;
    const a1 = ((s + 1.5) / sides) * Math.PI * 2;
    const pBot0 = new THREE.Vector3(Math.cos(a0) * rBot, 0, Math.sin(a0) * rBot);
    const pBot1 = new THREE.Vector3(Math.cos(a1) * rBot, 0, Math.sin(a1) * rBot);
    const pTop0 = new THREE.Vector3(Math.cos(a0) * rTop, height, Math.sin(a0) * rTop);
    const pTop1 = new THREE.Vector3(Math.cos(a1) * rTop, height, Math.sin(a1) * rTop);

    const evalPt = (u: number, v: number) => {
      const bot = new THREE.Vector3().lerpVectors(pBot0, pBot1, u);
      const top = new THREE.Vector3().lerpVectors(pTop0, pTop1, u);
      const p = new THREE.Vector3().lerpVectors(bot, top, v);
      const curveY = height * (0.25 * v + 0.75 * v * v);
      const edge = Math.pow(Math.max(0, Math.abs(u - 0.5) * 2 - 0.35) / 0.65, 2.0);
      const lift = flare * edge * Math.pow(1 - v, 2.0);
      p.y = curveY + lift;
      if (lift > 0.01) {
        const len = Math.hypot(p.x, p.z);
        if (len > 0.05) {
          p.x += (p.x / len) * lift * 0.45;
          p.z += (p.z / len) * lift * 0.45;
        }
      }
      return p;
    };

    for (let iv = 0; iv < segV; iv++) {
      const v0 = iv / segV;
      const v1 = (iv + 1) / segV;
      for (let iu = 0; iu < 3; iu++) {
        const u0 = iu / 3;
        const u1 = (iu + 1) / 3;
        const q00 = evalPt(u0, v0);
        const q10 = evalPt(u1, v0);
        const q11 = evalPt(u1, v1);
        const q01 = evalPt(u0, v1);
        const push = (p: THREE.Vector3, u: number, v: number) => {
          verts.push(p.x, p.y, p.z);
          uvs.push(u * 2.2, v * 1.4);
        };
        push(q00, u0, v0);
        push(q01, u0, v1);
        push(q11, u1, v1);
        push(q00, u0, v0);
        push(q11, u1, v1);
        push(q10, u1, v0);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

function makeDoubleSide(mat: THREE.Material): THREE.Material {
  if (mat.side !== THREE.DoubleSide) mat.side = THREE.DoubleSide;
  return mat;
}

/** Semicircular arch spandrel extruded in XY, centered bottom `(0,0,0)` */
function createArchWallGeo(
  bayW: number,
  wallH: number,
  archR: number,
  springY: number,
  depth: number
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
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 14 });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return geo;
}

function addM(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  opts?: { rx?: number; ry?: number; rz?: number; sx?: number; sy?: number; sz?: number; cast?: boolean; noGTAO?: boolean }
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
  m.receiveShadow = true;
  if (opts?.noGTAO) m.userData.noGTAO = true;
  parent.add(m);
  return m;
}

function addColBox(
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
  cast = false,
  tileMeters = 3.2
): THREE.Mesh {
  const geo = tileMeters > 0 ? makeWorldUVBoxGeo(w, h, d, tileMeters) : new THREE.BoxGeometry(w, h, d);
  const m = addM(parent, geo, mat, x, y, z, { cast });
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

/** Transforms a local AABB inside a rotated summit sub-group to world collider box */
function pushLocalCollider(
  colliders: ColliderBox[],
  originX: number,
  originY: number,
  originZ: number,
  rotY: number,
  lx: number,
  ly: number,
  lz: number,
  w: number,
  h: number,
  d: number
): void {
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  const wx = originX + lx * c + lz * s;
  const wz = originZ - lx * s + lz * c;
  const hw = (Math.abs(w * c) + Math.abs(d * s)) * 0.5;
  const hd = (Math.abs(w * s) + Math.abs(d * c)) * 0.5;
  colliders.push({
    minX: wx - hw,
    maxX: wx + hw,
    minY: originY + ly - h * 0.5,
    maxY: originY + ly + h * 0.5,
    minZ: wz - hd,
    maxZ: wz + hd
  });
}

/** Porcelain mosaic dragon-ridge pair (`Lưỡng Long Chầu Nguyệt`) seated flush onto terracotta roof peaks (`12`, `13`) */
function addDragonRidgeCrest(parent: THREE.Object3D, mats: QngCityMaterialBank, y: number, span: number): void {
  for (const s of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * span * 0.42, y - 0.12, 0),
      new THREE.Vector3(s * span * 0.25, y + 0.28, 0.03),
      new THREE.Vector3(s * span * 0.12, y + 0.46, 0)
    ]);
    addM(parent, new THREE.TubeGeometry(curve, 10, 0.13, 6, false), mats.mossyStone, 0, 0, 0, { noGTAO: true });
    addM(parent, new THREE.SphereGeometry(0.16, 7, 6), mats.tamQuanCobalt, s * span * 0.11, y + 0.46, 0, { noGTAO: true });
  }
  // Central 8-spoked Dharma Wheel / sacred pearl seated cleanly on ridge beam
  addM(parent, new THREE.BoxGeometry(span * 0.88, 0.18, 0.24), mats.mossyStone, 0, y - 0.06, 0);
  addM(parent, new THREE.TorusGeometry(0.32, 0.06, 6, 12), mats.goldLacquer, 0, y + 0.36, 0, { noGTAO: true });
  for (let i = 0; i < 4; i++) {
    addM(parent, new THREE.BoxGeometry(0.58, 0.05, 0.05), mats.goldLacquer, 0, y + 0.36, 0, {
      rz: (i * Math.PI) / 4,
      noGTAO: true
    });
  }
}

export function buildThienAnSummitComplex(
  parent: THREE.Group,
  mats: QngCityMaterialBank,
  colliders: ColliderBox[]
): void {
  const baseY = 52.0;
  makeDoubleSide(mats.tamQuanTerracotta);
  makeDoubleSide(mats.thapXaLoiTerracotta);
  makeDoubleSide(mats.nghiMonSlate);
  makeDoubleSide(mats.huynhRoofGrey);

  // Shared sandstone summit courtyard paving (`Chùa Thiên Ấn` forecourt + walkway linking to `Mộ Cụ Huỳnh`)
  addM(parent, new THREE.BoxGeometry(92, 0.14, 88), mats.sidewalkPaver, 214, baseY - 0.05, -240);
  // Connecting promenade linking `Cổng Tam Quan` `(184,-200)` ↔ viewing rim `(135,-172)` ↔ `Khu Mộ Cụ Huỳnh` `(105,-215)`
  addM(parent, new THREE.BoxGeometry(102, 0.12, 8.5), mats.sidewalkPaver, 146, baseY - 0.04, -184);
  addM(parent, new THREE.BoxGeometry(12, 0.12, 22), mats.sidewalkPaver, 135, baseY - 0.04, -178);

  // Red-and-white concrete viewing-rim kerb blocks & weathered panoramic cliff guardrail at `(+135, +52, -172)` (`07`, `10`!)
  for (let i = 0; i < 24; i++) {
    const kx = 104 + i * 3.0;
    const isRed = i % 2 === 0;
    addM(parent, new THREE.BoxGeometry(2.85, 0.34, 0.42), isRed ? mats.tamQuanCrimson : mats.marbleWhite, kx, baseY + 0.17, -166.5);
  }
  addM(parent, new THREE.BoxGeometry(72, 0.08, 0.08), mats.bridgeSteelDark, 138.5, baseY + 1.12, -166.5, { noGTAO: true });
  addM(parent, new THREE.BoxGeometry(72, 0.06, 0.06), mats.bridgeSteelDark, 138.5, baseY + 0.62, -166.5, { noGTAO: true });
  for (let px = 103; px <= 174; px += 3.5) {
    addM(parent, new THREE.BoxGeometry(0.1, 1.18, 0.1), mats.bridgeSteelDark, px, baseY + 0.59, -166.5, { noGTAO: true });
  }
  colliders.push({ minX: 102, maxX: 175, minY: baseY, maxY: baseY + 2.0, minZ: -167.0, maxZ: -166.0 });

  // =========================================================================
  // 1. `CỔNG TAM QUAN 1627` (`(+184, +52.0, -200)`, 3-arch yellow gate — `11`–`14`)
  // =========================================================================
  const tq = new THREE.Group();
  tq.position.set(184, baseY, -200);
  const tqRot = -0.15; // Faces SSW ~189° True!
  tq.rotation.y = tqRot;

  // Low yellow courtyard boundary walls flanking gate
  for (const s of [-1, 1]) {
    addM(tq, makeWorldUVBoxGeo(11.5, 2.55, 0.55, 3.0), mats.tamQuanYellow, s * 11.4, 1.275, -0.2);
    addM(tq, new THREE.BoxGeometry(11.8, 0.36, 0.85), mats.tamQuanTerracotta, s * 11.4, 2.68, -0.2);
    pushLocalCollider(colliders, 184, baseY, -200, tqRot, s * 11.4, 1.275, -0.2, 11.5, 2.8, 0.8);
  }
  // Central wide open arch bay (walkable 3.2m opening!) + twin flanking narrower open arch bays
  addM(tq, createArchWallGeo(5.1, 4.9, 1.85, 2.15, 1.65), mats.tamQuanYellow, 0, 0, 0, { cast: true });
  addM(tq, new THREE.TorusGeometry(1.86, 0.16, 7, 16, Math.PI), mats.tamQuanCrimson, 0, 2.15, 0.82);
  addM(tq, new THREE.TorusGeometry(1.86, 0.16, 7, 16, Math.PI), mats.tamQuanCrimson, 0, 2.15, -0.82);

  for (const s of [-1, 1]) {
    // Pier colliders flanking the open central portal
    pushLocalCollider(colliders, 184, baseY, -200, tqRot, s * 2.15, 2.4, 0, 0.9, 4.8, 1.8);
    // Flanking side arch wings
    addM(tq, createArchWallGeo(3.2, 3.85, 1.05, 1.55, 1.4), mats.tamQuanYellow, s * 4.15, 0, -0.1, { cast: true });
    addM(tq, new THREE.TorusGeometry(1.06, 0.12, 6, 14, Math.PI), mats.tamQuanCrimson, s * 4.15, 1.55, 0.62);
    pushLocalCollider(colliders, 184, baseY, -200, tqRot, s * 5.2, 1.9, -0.1, 1.1, 3.8, 1.6);

    // Lower side terracotta curved roofs + flanking dragon ridges
    addM(tq, createCurvedRoofGeo(4.1, 3.2, 1.05, 0.55), mats.tamQuanTerracotta, s * 4.15, 3.85, -0.1, { cast: true });
    addM(tq, new THREE.BoxGeometry(3.8, 0.24, 1.45), mats.tamQuanCobalt, s * 4.15, 3.72, -0.1);
    const drG = new THREE.Group();
    drG.position.set(s * 4.15, 4.9, -0.1);
    addDragonRidgeCrest(drG, mats, 0, 3.2);
    tq.add(drG);

    // Vertical black-and-gold parallel couplets (`câu đối`, `11`/`12`/`14`!)
    const cpMat = s === -1 ? mats.tamQuanCoupletL : mats.tamQuanCoupletR;
    addM(tq, new THREE.PlaneGeometry(0.62, 3.35), cpMat, s * 2.28, 1.95, 0.86, { noGTAO: true });
  }
  // Solid dark soffit ceilings inside curved roofs of `Tam Quan 1627` so underside reads solid from below
  for (const s of [-1, 1]) {
    addM(tq, new THREE.BoxGeometry(3.8, 0.14, 2.9), mats.darkTimber, s * 4.15, 3.82, -0.1);
  }
  // Main central roof cornice + cobalt frieze + scroll plaque `勅賜天印寺`
  addM(tq, new THREE.BoxGeometry(5.6, 0.28, 1.95), mats.tamQuanCobalt, 0, 4.78, 0);
  addM(tq, new THREE.BoxGeometry(6.0, 0.16, 3.3), mats.darkTimber, 0, 4.86, 0);
  addM(tq, createCurvedRoofGeo(6.4, 3.6, 1.25, 0.65), mats.tamQuanTerracotta, 0, 4.9, 0, { cast: true });
  addM(tq, new THREE.BoxGeometry(2.15, 1.25, 0.16), mats.marbleWhite, 0, 4.62, 1.1);
  addM(tq, new THREE.PlaneGeometry(1.92, 1.06), mats.tamQuanPlaque, 0, 4.62, 1.2, { noGTAO: true });

  // Upper single-bay `cổ lầu` arch housing polychrome `Vi Đà Hộ Pháp` + `1627` painted above arch (`12`, `13`)
  addM(tq, createArchWallGeo(3.65, 2.75, 1.02, 1.38, 1.55), mats.tamQuanYellow, 0, 5.45, 0, { cast: true });
  addM(tq, new THREE.TorusGeometry(1.04, 0.11, 6, 14, Math.PI), mats.tamQuanCrimson, 0, 6.83, 0.78);
  // Blue flanking landscape mural tile panels beside `Vi Đà` arch (`11`, `12`)
  for (const s of [-1, 1]) {
    addM(tq, new THREE.PlaneGeometry(0.62, 2.05), mats.tamQuanCobalt, s * 1.42, 6.65, 0.8, { noGTAO: true });
  }
  addM(tq, new THREE.BoxGeometry(4.5, 0.16, 3.0), mats.darkTimber, 0, 8.16, 0);
  addM(tq, createCurvedRoofGeo(4.85, 3.3, 1.1, 0.62), mats.tamQuanTerracotta, 0, 8.2, 0, { cast: true });
  addDragonRidgeCrest(tq, mats, 9.25, 4.2);

  // Polychrome `Vi Đà` guardian in upper arch + twin gilded ground `Nghê` lions (`QngCitySculptures` — placed in world space via `tq`!)
  buildTamQuanStatuesAndNghe(tq, mats, 0, 0, 0);
  parent.add(tq);

  // =========================================================================
  // 2. OUTER FORECOURT, `TÂY PHƯƠNG TAM THÁNH` LAWN & TWIN `CỔNG NGHI MÔN` (`15`–`18`, `22`)
  // =========================================================================
  const fc = new THREE.Group();
  fc.position.set(187, baseY, -222);
  fc.rotation.y = tqRot;
  // Twin symmetrical emerald lawn beds flanking axial sandstone path
  for (const s of [-1, 1]) {
    addM(fc, new THREE.BoxGeometry(8.5, 0.12, 20), mats.cityParkLawn, s * 9.0, 0.06, 2);
  }
  // 4-step white/grey granite platform for `Tây Phương Tam Thánh` (`17`)
  addM(fc, new THREE.BoxGeometry(6.8, 0.48, 6.8), mats.marbleWhite, 0, 0.24, 2.0, { cast: true });
  addM(fc, new THREE.BoxGeometry(5.8, 0.44, 5.8), mats.marbleWhite, 0, 0.64, 2.0);
  // Central low dragon-wall screen behind white `Thích Ca` holding crimson jewel (`22`)
  addM(fc, new THREE.BoxGeometry(16.0, 1.35, 0.45), mats.marbleWhite, 0, 0.68, -13.5);
  addM(fc, new THREE.BoxGeometry(16.4, 0.22, 0.6), mats.goldLacquer, 0, 1.42, -13.5);
  pushLocalCollider(colliders, 187, baseY, -222, tqRot, 0, 0.7, 2.0, 5.6, 2.0, 5.6);

  // Twin Flanking Slate-Emerald `Cổng Nghi Môn` Gates (`17`, `18`, `22`)
  for (const s of [-1, 1]) {
    const gx = s * 10.6;
    const gz = -12.5;
    addM(fc, new THREE.BoxGeometry(0.92, 4.4, 0.92), mats.thienAnWallCream, gx - 2.1, 2.2, gz, { cast: true });
    addM(fc, new THREE.BoxGeometry(0.92, 4.4, 0.92), mats.thienAnWallCream, gx + 2.1, 2.2, gz, { cast: true });
    addM(fc, new THREE.BoxGeometry(5.2, 0.95, 0.95), mats.tamQuanYellow, gx, 4.55, gz);
    addM(fc, createCurvedRoofGeo(6.4, 2.8, 0.95, 0.55), mats.nghiMonSlate, gx, 5.02, gz, { cast: true });
    addM(fc, new THREE.BoxGeometry(3.8, 0.92, 0.9), mats.thienAnWallCream, gx, 5.85, gz);
    addM(fc, createCurvedRoofGeo(4.8, 2.4, 0.85, 0.5), mats.nghiMonSlate, gx, 6.3, gz, { cast: true });
    pushLocalCollider(colliders, 187, baseY, -222, tqRot, gx - 2.1, 2.2, gz, 1.0, 4.4, 1.0);
    pushLocalCollider(colliders, 187, baseY, -222, tqRot, gx + 2.1, 2.2, gz, 1.0, 4.4, 1.0);
  }
  parent.add(fc);

  // White marble `Tam Thánh`, `Thích Ca` w/ crimson jewel, golden `A Di Đà`, reclining `Niết Bàn` Buddha (`QngCitySculptures` exact anchor `#164`!)
  buildThienAnForecourtStatues(parent, mats, 187, baseY, -220);

  // =========================================================================
  // 3. WALKABLE `CHÍNH ĐIỆN` (`大雄寶殿`) & `NHÀ TỔ` (`祖堂天印`) + `CHUÔNG THẦN 1845` (`19`–`29`)
  // =========================================================================
  const cd = new THREE.Group();
  cd.position.set(192, baseY, -252);
  cd.rotation.y = tqRot;
  const cdW = 24.0;
  const cdD = 16.0;
  const cdH = 6.4;

  // Raised terracotta sanctuary platform (`+0.36m`) + crimson tile interior floor
  addM(cd, makeWorldUVBoxGeo(cdW + 1.8, 0.36, cdD + 2.2, 3.0), mats.mossyStone, 0, 0.18, 0);
  // Hollow perimeter walls (front split around wide `5.8m` open entrance!)
  addM(cd, makeWorldUVBoxGeo(cdW, cdH, 0.45, 3.2), mats.thienAnWallCream, 0, cdH * 0.5 + 0.36, -cdD * 0.5, { cast: true });
  addM(cd, makeWorldUVBoxGeo(0.45, cdH, cdD, 3.2), mats.thienAnWallCream, -cdW * 0.5, cdH * 0.5 + 0.36, 0, { cast: true });
  addM(cd, makeWorldUVBoxGeo(0.45, cdH, cdD, 3.2), mats.thienAnWallCream, cdW * 0.5, cdH * 0.5 + 0.36, 0, { cast: true });
  addM(cd, makeWorldUVBoxGeo(8.8, cdH, 0.45, 3.2), mats.thienAnWallCream, -7.6, cdH * 0.5 + 0.36, cdD * 0.5, { cast: true });
  addM(cd, makeWorldUVBoxGeo(8.8, cdH, 0.45, 3.2), mats.thienAnWallCream, 7.6, cdH * 0.5 + 0.36, cdD * 0.5, { cast: true });
  addM(cd, makeWorldUVBoxGeo(6.4, 1.8, 0.45, 3.0), mats.thienAnWallCream, 0, cdH - 0.54, cdD * 0.5);
  pushLocalCollider(colliders, 192, baseY, -252, tqRot, 0, 3.2, -cdD * 0.5, cdW, 6.4, 0.6);
  pushLocalCollider(colliders, 192, baseY, -252, tqRot, -cdW * 0.5, 3.2, 0, 0.6, 6.4, cdD);
  pushLocalCollider(colliders, 192, baseY, -252, tqRot, cdW * 0.5, 3.2, 0, 0.6, 6.4, cdD);
  pushLocalCollider(colliders, 192, baseY, -252, tqRot, -7.6, 3.2, cdD * 0.5, 8.8, 6.4, 0.6);
  pushLocalCollider(colliders, 192, baseY, -252, tqRot, 7.6, 3.2, cdD * 0.5, 8.8, 6.4, 0.6);

  // Interior Crimson Dragon-Wrapped Columns + `大雄寶殿` Plaque + Pink Bodhi Mural (`23`)
  for (const cx of [-6.0, -2.8, 2.8, 6.0]) {
    for (const cz of [-2.4, 4.4, cdD * 0.5 + 2.0]) {
      addM(cd, new THREE.CylinderGeometry(0.28, 0.31, cdH - 0.3, 12), mats.chinhDienRedColumn, cx, cdH * 0.5 + 0.2, cz);
      // Coiled golden dragon band rings wrapping interior nave columns
      if (cz < 6.0) {
        addM(cd, new THREE.TorusGeometry(0.32, 0.055, 6, 12), mats.goldLacquer, cx, 3.1, cz, { rx: Math.PI / 2, noGTAO: true });
        addM(cd, new THREE.TorusGeometry(0.32, 0.055, 6, 12), mats.goldLacquer, cx, 4.4, cz, { rx: Math.PI / 2, noGTAO: true });
      }
    }
  }
  addM(cd, new THREE.PlaneGeometry(5.6, 1.35), mats.chinhDienHoanhPhi, 0, 5.4, cdD * 0.5 + 0.28, { noGTAO: true });
  addM(cd, new THREE.PlaneGeometry(8.5, 5.2), mats.bodhiMuralPink, 0, 3.25, -cdD * 0.5 + 0.3, { noGTAO: true });

  // Dark-timber coffered interior ceiling, transverse tie-beams, gilded `cửa võng` & overhead interior `大雄寶殿` beam (`#168` HIGH!)
  addM(cd, new THREE.BoxGeometry(cdW - 0.5, 0.24, cdD - 0.5), mats.darkTimber, 0, cdH + 0.22, 0);
  for (const bx of [-7.5, -2.8, 2.8, 7.5]) {
    addM(cd, new THREE.BoxGeometry(0.32, 0.42, cdD - 0.8), mats.darkTimber, bx, cdH - 0.1, 0);
  }
  for (const bz of [-3.5, 1.2, 5.4]) {
    addM(cd, new THREE.BoxGeometry(cdW - 0.8, 0.38, 0.34), mats.darkTimber, 0, cdH - 0.12, bz);
  }
  // Ornate gilded `cửa võng` valence & interior `大雄寶殿` plaque over central altar nave
  addM(cd, new THREE.BoxGeometry(6.0, 0.85, 0.16), mats.goldLacquer, 0, cdH - 0.9, -2.4, { noGTAO: true });
  addM(cd, new THREE.PlaneGeometry(4.6, 1.05), mats.chinhDienHoanhPhi, 0, cdH - 0.88, -2.28, { noGTAO: true });

  // Double-tier hip-and-gable terracotta `ngói âm dương` roof over `Chính Điện`
  addM(cd, createCurvedRoofGeo(cdW + 4.4, cdD + 5.8, 2.9, 0.95), mats.tamQuanTerracotta, 0, cdH + 0.25, 0.4, { cast: true });
  addDragonRidgeCrest(cd, mats, cdH + 3.12, 10.5);

  // Rear `Nhà Tổ` Ancestral Hall (`祖堂天印`) connected directly behind `Chính Điện` (`26`, `27`)
  addM(cd, makeWorldUVBoxGeo(18.5, 5.0, 10.5, 3.2), mats.thienAnWallCream, 0, 2.86, -15.5, { cast: true });
  addM(cd, new THREE.PlaneGeometry(4.4, 1.05), mats.nhaToHoanhPhi, 0, 4.5, -10.18, { noGTAO: true });
  addM(cd, createCurvedRoofGeo(21.5, 13.0, 2.55, 0.72), mats.tamQuanTerracotta, 0, 5.36, -15.5, { cast: true });
  pushLocalCollider(colliders, 192, baseY, -252, tqRot, 0, 2.5, -15.5, 18.5, 5.0, 10.5);
  // Subtle warm interior light inside walkable `Chính Điện`
  const cdLight = new THREE.PointLight(0xffdfa0, 95, 28, 1.4);
  cdLight.position.set(0, 5.0, 0);
  cd.add(cdLight);
  parent.add(cd);

  // Sacred Altars (`Thích Ca` w/ pink lotus, 18-arm `Chuẩn Đề`, `mõ gỗ`, `đại khánh`, `Nhà Tổ` Patriarch) + **1845 `Chuông Thần` beside doorway!**
  buildThienAnInteriorAltars(parent, mats, 192, baseY + 0.36, -252);
  buildChuongThan1845(parent, mats, 199.5, baseY + 0.36, -264.5);

  // =========================================================================
  // 4. OPEN-AIR `GIẾNG PHẬT` (`(+220, +52, -256)` — NO ROOF!) & `VƯỜN NIẾT BÀN` (`30`–`36`)
  // =========================================================================
  const gp = new THREE.Group();
  gp.position.set(220, baseY, -256);
  // Circular unplastered porous red-brown `đá ong` laterite enclosure wall + ceramic bottle balusters (`30`)
  const wellR = 3.85;
  addM(gp, new THREE.CylinderGeometry(wellR, wellR + 0.14, 0.62, 24, 1, true), mats.lateriteDaOng, 0, 0.31, 0);
  // 28 ceramic bottle-shaped balusters around enclosure (gap facing South for `đá ong` arch portal!)
  const balGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.11, 0),
      new THREE.Vector2(0.13, 0.14),
      new THREE.Vector2(0.075, 0.28),
      new THREE.Vector2(0.125, 0.56),
      new THREE.Vector2(0.085, 0.78),
      new THREE.Vector2(0.115, 0.88)
    ],
    8
  );
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.32) continue; // front portal gap at +Z
    addM(gp, balGeo, mats.tamQuanTerracotta, Math.sin(a) * wellR, 0.62, Math.cos(a) * wellR);
  }
  addM(gp, new THREE.TorusGeometry(wellR, 0.14, 6, 28), mats.lateriteDaOng, 0, 1.54, 0, { rx: Math.PI / 2 });
  // Iconic semicircular porous `đá ong` masonry archway (`2.4m H × 1.8m W`) facing South (`30`)
  addM(gp, new THREE.TorusGeometry(1.05, 0.28, 7, 16, Math.PI), mats.lateriteDaOng, 0, 1.65, wellR - 0.1, { cast: true });
  for (const s of [-1, 1]) {
    addM(gp, new THREE.BoxGeometry(0.56, 1.72, 0.56), mats.lateriteDaOng, s * 1.05, 0.86, wellR - 0.1, { cast: true });
  }
  // Central mossy `đá ong` well shaft drum + iron pulley frame (21m deep visual dark shaft!)
  addM(gp, new THREE.CylinderGeometry(0.84, 0.88, 0.9, 16), mats.lateriteDaOng, 0, 0.45, 0);
  addM(gp, new THREE.CylinderGeometry(0.68, 0.68, 0.94, 16), mats.lakeWater, 0, 0.48, 0, { noGTAO: true });
  for (const s of [-1, 1]) {
    addM(gp, new THREE.BoxGeometry(0.32, 1.9, 0.32), mats.lateriteDaOng, s * 0.92, 0.95, 0);
    addM(gp, new THREE.SphereGeometry(0.16, 8, 6), mats.mossyStone, s * 0.92, 2.02, 0);
  }
  addM(gp, new THREE.CylinderGeometry(0.05, 0.05, 2.0, 6), mats.bridgeSteelDark, 0, 1.65, 0, { rz: Math.PI / 2, noGTAO: true });
  addM(gp, new THREE.TorusGeometry(0.18, 0.04, 6, 12), mats.bridgeSteelDark, 0, 1.65, 0, { ry: Math.PI / 2, noGTAO: true });
  parent.add(gp);
  buildGiengPhatDetails(parent, mats, 220, baseY, -258.6);
  colliders.push({ minX: 218.8, maxX: 221.2, minY: baseY, maxY: baseY + 2.2, minZ: -257.2, maxZ: -254.8 });

  // `Vườn Niết Bàn` semicircular pink water-lily pond (`(+213, +52, -226)`, `36`)
  addM(parent, new THREE.CylinderGeometry(5.6, 5.8, 0.34, 24), mats.mossyStone, 213, baseY + 0.14, -226);
  addM(parent, new THREE.CylinderGeometry(5.1, 5.1, 0.36, 24), mats.lakeWater, 213, baseY + 0.18, -226, { noGTAO: true });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    addM(parent, new THREE.CircleGeometry(0.55, 8), mats.leafGreen, 213 + Math.cos(a) * 2.8, baseY + 0.39, -226 + Math.sin(a) * 2.8, {
      rx: -Math.PI / 2,
      noGTAO: true
    });
    if (i % 2 === 0) {
      addM(parent, new THREE.ConeGeometry(0.16, 0.24, 6), mats.pinkLotus, 213 + Math.cos(a) * 2.8, baseY + 0.5, -226 + Math.sin(a) * 2.8, {
        noGTAO: true
      });
    }
  }

  // =========================================================================
  // 5. HERO 9-TIER OCTAGONAL `THÁP XÁ LỢI` (`(+245, +52 → +80.0m, -242)`) + `VƯỜN THÁP CỔ` (`37`–`40`)
  // =========================================================================
  const tx = 245;
  const tz = -242;
  const thap = new THREE.Group();
  thap.position.set(tx, baseY, tz);

  // Red-brick stepped courtyard apron + yellow ceramic axial walkway runner (`38`, `39`)
  addM(thap, makeWorldUVBoxGeo(16.0, 0.42, 16.0, 3.0), mats.thapXaLoiTerracotta, 0, 0.21, 0);
  addM(thap, new THREE.BoxGeometry(2.6, 0.46, 10.5), mats.tamQuanYellow, 0, 0.22, 6.2);

  // 4 Towering Slate-Grey `Tứ Trụ` Obelisk Pillars flanking front red-brick steps (`39`)!
  for (const [px, pz] of [
    [-5.8, 9.8],
    [-3.0, 9.8],
    [3.0, 9.8],
    [5.8, 9.8]
  ] as [number, number][]) {
    addM(thap, new THREE.BoxGeometry(0.85, 8.8, 0.85), mats.thapXaLoiSlate, px, 4.4, pz, { cast: true });
    addM(thap, new THREE.BoxGeometry(1.18, 0.26, 1.18), mats.marbleWhite, px, 8.9, pz);
    // 3-tier miniature mosaic ceramic lantern finial crowning every `tứ trụ` pillar!
    addM(thap, new THREE.CylinderGeometry(0.32, 0.36, 0.55, 6), mats.tamQuanCobalt, px, 9.3, pz);
    addM(thap, new THREE.ConeGeometry(0.55, 0.45, 6), mats.thapXaLoiTerracotta, px, 9.75, pz);
    addM(thap, new THREE.SphereGeometry(0.18, 7, 6), mats.goldLacquer, px, 10.12, pz);
  }

  // Exact 9 Octagonal Upturned Terracotta-Red Roof Tiers peaking at `Y = +80.0m` (`local +28.0m`, `37` & `38`!)
  let curY = 0.42;
  const tierCount = 9;
  for (let t = 0; t < tierCount; t++) {
    const f = t / (tierCount - 1);
    const bodyR = 4.6 - f * 2.35;
    const h = t === 0 ? 3.8 : 2.35 - f * 0.65;
    const roofBotR = bodyR + (t === 0 ? 1.85 : 1.38 - f * 0.38);
    const roofTopR = bodyR * 0.94;
    const roofH = t === 0 ? 1.25 : 0.92 - f * 0.2;

    addM(thap, new THREE.CylinderGeometry(bodyR * 0.96, bodyR, h, 8), mats.thapXaLoiSlate, 0, curY + h * 0.5, 0, { cast: t < 3 });
    // Solid dark octagonal soffit underside disk under every roof tier
    addM(thap, new THREE.CylinderGeometry(roofBotR * 0.96, roofBotR * 0.96, 0.14, 8), mats.darkTimber, 0, curY + h - 0.12, 0);
    addM(thap, createOctagonalRoofGeo(roofBotR, roofTopR, roofH, 0.52 - f * 0.14), mats.thapXaLoiTerracotta, 0, curY + h - 0.1, 0, {
      cast: t < 4
    });

    // Alternating circular `chữ Thọ` (even tiers) & **cobalt-blue 8-spoke Dharma Wheel** (odd tiers) medallions pushed cleanly proud of octagon face (`#168`!)
    if (t >= 1 && t <= 7) {
      const medMat = t % 2 === 1 ? mats.dharmaWheelCobalt : mats.tamQuanCrimson;
      const medR = Math.max(0.28, 0.54 - f * 0.15);
      // CylinderGeometry(8) vertices sit at angles k*π/4; flat face normals are at (k+0.5)*π/4 (apothem = r * cos(π/8)!)
      const faceDist = bodyR * 0.98 * Math.cos(Math.PI / 8) + 0.14;
      for (let face = 0; face < 8; face++) {
        const a = ((face + 0.5) / 8) * Math.PI * 2;
        const g = new THREE.Group();
        g.position.set(Math.sin(a) * faceDist, curY + h * 0.5, Math.cos(a) * faceDist);
        g.rotation.y = a;
        addM(g, new THREE.CylinderGeometry(medR, medR, 0.1, 14), mats.goldLacquer, 0, 0, -0.02, {
          rx: Math.PI / 2,
          noGTAO: true
        });
        addM(g, new THREE.CylinderGeometry(medR * 0.85, medR * 0.85, 0.12, 14), medMat, 0, 0, 0.01, {
          rx: Math.PI / 2,
          noGTAO: true
        });
        thap.add(g);
      }
    }
    curY += h + roofH * 0.48;
  }
  // Smooth pure-white onion dome + slender spire finial (`bảo bình`) reaching `local +28.0m` (`Y = +80.0m`!)
  addM(thap, new THREE.SphereGeometry(1.55, 16, 12), mats.marbleWhite, 0, curY + 0.65, 0, { sy: 1.1 });
  addM(thap, new THREE.CylinderGeometry(0.18, 0.34, 2.2, 10), mats.marbleWhite, 0, curY + 2.6, 0);
  addM(thap, new THREE.SphereGeometry(0.28, 8, 6), mats.goldLacquer, 0, curY + 3.8, 0);
  colliders.push({ minX: tx - 4.8, maxX: tx + 4.8, minY: baseY, maxY: baseY + 12.0, minZ: tz - 4.8, maxZ: tz + 4.8 });
  parent.add(thap);

  // `Vườn Tháp Cổ` (`Tháp Tổ Pháp Hóa` w/ gilded twin-dragon `bình phong` + 3 white-blue + 7 antique grey stupas — `37`, `40`!)
  const addStupa = (sx: number, sz: number, tiers: number, scale: number, mat: THREE.Material, roofMat: THREE.Material) => {
    let sy = baseY;
    for (let t = 0; t < tiers; t++) {
      const w = (1.6 - t * 0.24) * scale;
      const h = (1.05 - t * 0.12) * scale;
      addM(parent, new THREE.CylinderGeometry(w * 0.46, w * 0.52, h, 6), mat, sx, sy + h * 0.5, sz);
      addM(parent, new THREE.ConeGeometry(w * 0.68, h * 0.42, 6), roofMat, sx, sy + h + h * 0.12, sz);
      sy += h + h * 0.18;
    }
    addM(parent, new THREE.SphereGeometry(0.22 * scale, 8, 6), mat, sx, sy + 0.16 * scale, sz);
  };
  // Hero mossy `Tháp Tổ Pháp Hóa` + gilded twin-dragon `bình phong` screen (`40`)
  addStupa(258, -242, 3, 1.85, mats.mossyStone, mats.mossyStone);
  addM(parent, new THREE.BoxGeometry(3.4, 1.65, 0.34), mats.mossyStone, 258, baseY + 0.82, -238.5);
  addM(parent, new THREE.BoxGeometry(2.8, 0.95, 0.4), mats.goldLacquer, 258, baseY + 0.92, -238.5, { noGTAO: true });
  // 3 crisp white-and-slate-blue ceramic stupas
  for (const [sx, sz] of [
    [253, -252],
    [258, -256],
    [252, -232]
  ] as [number, number][]) {
    addStupa(sx, sz, 5, 1.0, mats.marbleWhite, mats.dharmaWheelCobalt);
  }
  // 7 antique mossy dark-grey stone patriarch stupas along the east ridge
  for (const [sx, sz] of [
    [264, -235],
    [266, -241],
    [267, -247],
    [265, -253],
    [263, -259],
    [256, -264],
    [250, -263]
  ] as [number, number][]) {
    addStupa(sx, sz, 4, 0.82, mats.mossyStone, mats.thapXaLoiSlate);
  }
  // Small terracotta brick stupa at far north end
  addStupa(260, -269, 3, 0.78, mats.thapXaLoiTerracotta, mats.tamQuanTerracotta);

  // =========================================================================
  // 6. `KHU MỘ & NHÀ TƯỞNG NIỆM CỤ HUỲNH THÚC KHÁNG` (`(+105, +52.0, -215)`, `41`–`48`)
  // =========================================================================
  const mh = new THREE.Group();
  mh.position.set(105, baseY, -215);
  mh.rotation.y = -0.13; // 7.5° CW matching Drone photo `41`!

  // Walled memorial garden lawn (`42m × 78m` perimeter, low cream wall)
  addM(mh, new THREE.BoxGeometry(42, 0.14, 78), mats.cityParkLawn, 0, 0.05, 0);
  for (const s of [-1, 1]) {
    addM(mh, makeWorldUVBoxGeo(0.45, 1.45, 78, 3.6), mats.thienAnWallCream, s * 21, 0.72, 0);
    pushLocalCollider(colliders, 105, baseY, -215, -0.13, s * 21, 0.72, 0, 0.6, 1.6, 78);
  }
  addM(mh, makeWorldUVBoxGeo(42, 1.45, 0.45, 3.6), mats.thienAnWallCream, 0, 0.72, -39);
  pushLocalCollider(colliders, 105, baseY, -215, -0.13, 0, 0.72, -39, 42, 1.6, 0.6);

  // Iconic Northern Twin Interlocking Circular **Yin-Yang Stone Paths** (`41`!)
  for (const [cx, cz, r] of [
    [-6.2, -23.0, 7.6],
    [6.2, -13.0, 7.6]
  ] as [number, number, number][]) {
    addM(mh, new THREE.RingGeometry(r - 1.15, r + 1.15, 28), mats.sidewalkPaver, cx, 0.16, cz, { rx: -Math.PI / 2 });
  }
  // Southern horizontal plaza spine + West asymmetric X-cross diagonal paved paths (`41`!)
  addM(mh, new THREE.BoxGeometry(41.2, 0.16, 4.0), mats.sidewalkPaver, 0, 0.1, -2);
  addM(mh, new THREE.BoxGeometry(3.6, 0.16, 36.0), mats.sidewalkPaver, -18.0, 0.1, 18);
  addM(mh, new THREE.BoxGeometry(2.6, 0.16, 34.0), mats.sidewalkPaver, -9.5, 0.1, 18, { ry: 0.42 });
  addM(mh, new THREE.BoxGeometry(2.6, 0.16, 34.0), mats.sidewalkPaver, -9.5, 0.1, 18, { ry: -0.42 });

  // Solemn East Tomb Plaza (`Mộ Cụ Huỳnh`, local `(+7.2, 0, +25.0)` — `44`, `45`, `46`!)
  const tb = new THREE.Group();
  tb.position.set(7.2, 0.1, 25.0);
  // 5 Semicircular Polished Burgundy-Red Granite Steps (`#7D3D35`, `44`!)
  for (let s = 0; s < 5; s++) {
    const r = 6.2 - s * 0.46;
    addM(tb, new THREE.CylinderGeometry(r, r, 0.18, 24), mats.huynhBurgundyGranite, 0, 0.09 + s * 0.18, 0.5);
  }
  // Curved grey-olive upper platform + stone balustrade w/ square lotus-capped piers
  const platY = 0.9;
  addM(tb, new THREE.CylinderGeometry(4.0, 4.0, 0.08, 24), mats.mossyStone, 0, platY + 0.04, 0.5);
  // Towering Blue-Grey Granite Monolithic Stele Pylon (`Đài Bia`) topped w/ grey stone tiled hip roof cap (`44`, `46`)
  addM(tb, makeWorldUVBoxGeo(2.55, 3.85, 1.35, 2.4), mats.huynhRoofGrey, 0, platY + 1.92, -0.45, { cast: true });
  addM(tb, createCurvedRoofGeo(3.2, 2.0, 0.65, 0.22), mats.huynhRoofGrey, 0, platY + 3.85, -0.45, { cast: true });
  // Front Black-Marble Epitaph Tablet w/ `CỤ HUỲNH THÚC KHÁNG` & portrait (`46`!)
  addM(tb, new THREE.PlaneGeometry(1.62, 2.95), mats.huynhBlackMarble, 0, platY + 1.95, 0.25, { noGTAO: true });
  // Rectangular granite tomb sarcophagus + flared curved rear concrete canopy (`mái che cánh cung`, `44`, `45`)!
  addM(tb, makeWorldUVBoxGeo(2.4, 1.15, 4.8, 2.4), mats.huynhRoofGrey, 0, platY + 0.58, -3.55, { cast: true });
  addM(tb, new THREE.CylinderGeometry(2.8, 1.4, 0.45, 16, 1, false, 0, Math.PI), mats.marbleWhite, 0, platY + 2.85, -4.6, {
    rx: Math.PI / 2,
    rz: Math.PI,
    noGTAO: true
  });
  mh.add(tb);
  pushLocalCollider(colliders, 105, baseY, -215, -0.13, 7.2, 2.0, 23.0, 7.8, 4.0, 9.6);

  // `Nhà Tưởng Niệm` exhibition hall (West side of garden, placed west of qng_nha_tuong_niem_huynh spot `(94, 52.04, -206)` -> clear forecourt!) + burgundy Quote Stele (`47`, `48`)
  addColBox(mh, [], 8.6, 4.4, 7.2, mats.thienAnWallCream, -15.8, 2.2, 7.5, false, true, 3.0);
  addM(mh, createCurvedRoofGeo(10.6, 9.0, 1.45, 0.35), mats.huynhRoofGrey, -15.8, 4.4, 7.5, { cast: true });
  pushLocalCollider(colliders, 105, baseY, -215, -0.13, -15.8, 2.2, 7.5, 8.6, 4.4, 7.2);
  // Burgundy-red granite Quote Monument (`47`)
  addM(mh, new THREE.BoxGeometry(2.9, 2.2, 0.55), mats.huynhBurgundyGranite, -3.5, 1.25, 13.5, { cast: true });
  addM(mh, new THREE.PlaneGeometry(2.35, 1.65), mats.huynhQuoteStele, -3.5, 1.32, 13.8, { noGTAO: true });

  parent.add(mh);

  // Solemn bronze incense urn & floral wreaths atop `Mộ Cụ Huỳnh` semicircular steps (`QngCitySculptures`)
  buildHuynhThucKhangPortraitAndUrn(parent, mats, 108.9, baseY + 1.02, -191.2);
}
