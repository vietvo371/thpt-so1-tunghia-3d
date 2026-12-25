import * as THREE from 'three';
import type { ColliderBox } from '../WorldTypes';
import type { QngCityMaterialBank } from './QngCityMaterials';

/**
 * Cầu Trà Khúc 1 mới theo phối cảnh đã công bố: dây võng tự neo một mặt phẳng dây ở giữa,
 * 3 vòng thép dạng "bờ xe nước" ĐỨNG NGANG cầu để xe chui qua, ban công ngắm cảnh hình bầu dục.
 */
const S = { x: -38, z: 52 };
const N = { x: -42, z: -88 };
const LEN = Math.hypot(N.x - S.x, N.z - S.z);
const WIDTH = 16;
const BANK_Y = 3.2;
const DECK_Y = 9.4;
const RAMP = 30;
const RINGS = [0.24, 0.5, 0.76].map((f) => f * LEN);
const R_OUT = 13;
const R_IN = 11.7;
const RING_UP = 7.6; // tâm vòng cao hơn mặt cầu
const DEPTH = 1.7; // nửa bề dày vòng theo chiều dọc cầu

/** Cao độ mặt cầu theo khoảng cách tới bờ gần nhất (dùng chung cho xe chạy trên cầu). */
export function newTk1DeckY(toBank: number): number {
  const t = Math.max(0, Math.min(1, toBank / RAMP));
  return BANK_Y + (DECK_Y - BANK_Y) * t * t * (3 - 2 * t);
}

export interface NewBridgeResult {
  group: THREE.Group;
  ramps: { pts: [number, number, number][]; halfWidth: number }[];
  colliders: ColliderBox[];
  materials: THREE.Material[];
  setNight: (night: number) => void;
}

export function buildNewTraKhuc1(mats: QngCityMaterialBank): NewBridgeResult {
  const group = new THREE.Group();
  group.name = 'CauTraKhuc1_Moi';
  const colliders: ColliderBox[] = [];

  const steel = new THREE.MeshStandardMaterial({ color: 0xb4564a, roughness: 0.42, metalness: 0.35, emissive: 0xff5a36, emissiveIntensity: 0 });
  const cable = new THREE.MeshStandardMaterial({ color: 0xd98d80, roughness: 0.5, metalness: 0.25, emissive: 0xff8a60, emissiveIntensity: 0 });
  const cream = new THREE.MeshStandardMaterial({ color: 0xe9dfcd, roughness: 0.75 });
  const pinkEdge = new THREE.MeshStandardMaterial({ color: 0xcf8f84, roughness: 0.7 });
  const road = new THREE.MeshStandardMaterial({ color: 0x3b3f45, roughness: 0.88 });
  const walk = new THREE.MeshStandardMaterial({ color: 0xc9a79c, roughness: 0.85 });
  const line = new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.7 });
  const rail = new THREE.MeshStandardMaterial({ color: 0xe3e6e8, roughness: 0.4, metalness: 0.4 });
  const led = new THREE.MeshStandardMaterial({ color: 0xffe2cf, emissive: 0xff7a48, emissiveIntensity: 0.1 });
  const lamp = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff0d0, emissiveIntensity: 0.1 });
  const materials: THREE.Material[] = [steel, cable, cream, pinkEdge, road, walk, line, rail, led, lamp];

  const ux = (N.x - S.x) / LEN;
  const uz = (N.z - S.z) / LEN;
  // Khung toạ độ cầu: X = ngang cầu, Y = cao, Z = dọc cầu (0 ở bờ Nam)
  const frame = new THREE.Group();
  frame.position.set(S.x, 0, S.z);
  frame.rotation.y = Math.atan2(ux, uz);
  group.add(frame);

  const put = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, cast = false, noAO = false) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    if (noAO) m.userData.noGTAO = true;
    frame.add(m);
    return m;
  };
  const UP = new THREE.Vector3(0, 1, 0);
  const bar = (a: THREE.Vector3, b: THREE.Vector3, r: number, mat: THREE.Material, sides = 6, cast = false) => {
    const d = new THREE.Vector3().subVectors(b, a);
    const m = put(new THREE.CylinderGeometry(r, r, d.length(), sides, 1, true), mat, 0, 0, 0, cast, r < 0.1);
    m.position.lerpVectors(a, b, 0.5);
    m.quaternion.setFromUnitVectors(UP, d.normalize());
    return m;
  };
  const dy = (z: number) => newTk1DeckY(Math.min(z, LEN - z));
  const world = (x: number, z: number): [number, number] => {
    const v = new THREE.Vector3(x, 0, z).applyEuler(frame.rotation);
    return [S.x + v.x, S.z + v.z];
  };

  // ---- Mặt cầu -------------------------------------------------------------
  const segs = 56;
  const segL = LEN / segs;
  for (let i = 0; i < segs; i++) {
    const z0 = i * segL;
    const y0 = dy(z0);
    const y1 = dy(z0 + segL);
    const zm = z0 + segL / 2;
    const ym = (y0 + y1) / 2;
    const L = Math.hypot(segL, y1 - y0) + 0.04;
    const pitch = -Math.atan2(y1 - y0, segL);
    const piece = (w: number, h: number, mat: THREE.Material, x: number, y: number, cast = false) => {
      put(new THREE.BoxGeometry(w, h, L), mat, x, ym + y, zm, cast).rotation.x = pitch;
    };
    piece(WIDTH, 0.5, cream, 0, -0.27, true);
    piece(10.5, 1.0, cream, 0, -0.95);
    for (const s of [-1, 1]) {
      piece(5.5, 0.05, road, s * 3.35, 0.01);
      piece(1.7, 0.2, walk, s * 7.05, 0.08);
      piece(0.34, 0.8, pinkEdge, s * (WIDTH / 2 + 0.08), -0.2, true);
      piece(0.14, 0.03, line, s * 0.85, 0.045);
      piece(0.14, 0.03, line, s * 5.95, 0.045);
      if (i % 2) piece(0.13, 0.03, line, s * 3.4, 0.045);
      const nearRing = RINGS.some((r) => Math.abs(zm - r) < 7.4);
      if (!nearRing) {
        piece(0.09, 0.09, rail, s * 7.85, 1.18);
        piece(0.05, 0.05, rail, s * 7.85, 0.8);
        piece(0.05, 0.05, rail, s * 7.85, 0.45);
        for (const f of [0, 0.5]) put(new THREE.BoxGeometry(0.08, 1.05, 0.08), rail, s * 7.85, dy(z0 + f * segL) + 0.65, z0 + f * segL);
        const [cx, cz] = world(s * 7.9, zm);
        colliders.push({ minX: cx - 0.3, maxX: cx + 0.3, minY: ym - 0.6, maxY: ym + 1.4, minZ: cz - segL / 2, maxZ: cz + segL / 2 });
      }
    }
    // Dải phân cách giữa, nơi neo dây võng
    piece(1.2, 0.34, pinkEdge, 0, 0.15);
  }

  // ---- Ba vòng "bờ xe nước" -------------------------------------------------
  const lowY = DECK_Y + 1.5;
  for (const rz of RINGS) {
    const cy = DECK_Y + RING_UP;
    const at = (r: number, a: number, z: number) => new THREE.Vector3(Math.cos(a) * r, cy + Math.sin(a) * r, rz + z);
    for (const z of [-DEPTH, DEPTH]) {
      put(new THREE.TorusGeometry(R_OUT, 0.34, 8, 96), steel, 0, cy, rz + z, true);
      put(new THREE.TorusGeometry(R_IN, 0.24, 8, 96), steel, 0, cy, rz + z, true);
    }
    put(new THREE.TorusGeometry(R_IN - 0.22, 0.07, 6, 96), led, 0, cy, rz, false, true);
    const n = 44;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      const b = ((k + 1) / n) * Math.PI * 2;
      bar(at(R_OUT, a, -DEPTH), at(R_OUT, a, DEPTH), 0.17, steel, 6, true);
      bar(at(R_IN, a, -DEPTH), at(R_IN, a, DEPTH), 0.12, steel, 5);
      for (const z of [-DEPTH, DEPTH]) bar(at(R_IN, a, z), at(R_OUT, a, z), 0.12, steel, 5);
      bar(at(R_OUT, a, k % 2 ? -DEPTH : DEPTH), at(R_OUT, b, k % 2 ? DEPTH : -DEPTH), 0.1, steel, 5);
    }

    // Bệ đỡ bê tông kem ôm phần dưới của vòng, chân đế bầu dục trên mặt nước
    for (const z of [-DEPTH - 0.75, DEPTH + 0.75]) {
      const arc = put(new THREE.TorusGeometry(R_OUT - 0.4, 0.62, 10, 40, Math.PI * 0.62), cream, 0, cy, rz + z, true);
      arc.rotation.z = Math.PI * 1.19;
    }
    const foot = put(new THREE.CylinderGeometry(6.6, 7.6, 2.6, 40), cream, 0, 0.6, rz, true);
    foot.scale.z = 0.62;
    const cap = put(new THREE.CylinderGeometry(5.4, 6.6, 0.9, 40), cream, 0, 2.3, rz, true);
    cap.scale.z = 0.62;
    put(new THREE.BoxGeometry(5.2, 5.4, 3.2), cream, 0, DECK_Y - 4.1, rz);

    // Ban công ngắm cảnh bầu dục hai bên
    const ax = 14.6;
    const az = 7.6;
    const slab = put(new THREE.CylinderGeometry(1, 0.93, 0.5, 56), cream, 0, DECK_Y - 0.28, rz, true);
    slab.scale.set(ax, 1, az);
    const top = put(new THREE.CylinderGeometry(1, 1, 0.06, 56), walk, 0, DECK_Y - 0.02, rz);
    top.scale.set(ax - 0.25, 1, az - 0.2);
    const m = 56;
    const pt = (k: number, y: number) => {
      const a = (k / m) * Math.PI * 2;
      return new THREE.Vector3(Math.cos(a) * (ax - 0.1), y, rz + Math.sin(a) * (az - 0.1));
    };
    for (let k = 0; k < m; k++) {
      const p = pt(k, DECK_Y);
      const q = pt(k + 1, DECK_Y);
      if (Math.abs(p.x + q.x) / 2 < 7.9) continue;
      for (const [h, r, mat] of [[1.2, 0.05, rail], [0.8, 0.03, rail], [0.45, 0.03, rail], [-0.1, 0.24, pinkEdge]] as [number, number, THREE.Material][]) {
        bar(new THREE.Vector3(p.x, DECK_Y + h, p.z), new THREE.Vector3(q.x, DECK_Y + h, q.z), r, mat);
      }
      bar(p, new THREE.Vector3(p.x, DECK_Y + 1.2, p.z), 0.045, rail);
      const [cx, cz] = world((p.x + q.x) / 2, (p.z + q.z) / 2);
      colliders.push({ minX: cx - 0.45, maxX: cx + 0.45, minY: DECK_Y - 0.6, maxY: DECK_Y + 1.4, minZ: cz - 0.5, maxZ: cz + 0.5 });
    }
    for (const s of [-1, 1]) {
      const [cx, cz] = world(s * 10, rz);
      colliders.push({ minX: cx - 1.2, maxX: cx + 1.2, minY: DECK_Y - 1, maxY: DECK_Y + 4, minZ: cz - 2, maxZ: cz + 2 });
    }
  }

  // ---- Dây võng chính và dây treo, một mặt phẳng ở tim cầu -------------------
  const topY = DECK_Y + RING_UP + R_IN - 0.1;
  const anchors: [number, number][] = [[5, dy(5) + 0.4], ...RINGS.map((r) => [r, topY] as [number, number]), [LEN - 5, dy(LEN - 5) + 0.4]];
  for (let i = 0; i < anchors.length - 1; i++) {
    const [za, ya] = anchors[i];
    const [zb, yb] = anchors[i + 1];
    const main = i > 0 && i < anchors.length - 2;
    const cableY = (z: number) => {
      const t = (z - za) / (zb - za);
      if (main) return lowY + (topY - lowY) * Math.pow(Math.abs(2 * t - 1), 2);
      const up = i === 0 ? t : 1 - t; // nhịp biên: từ mặt cầu vồng dần lên đỉnh vòng
      return Math.min(ya, yb) + (topY - Math.min(ya, yb)) * Math.pow(up, 1.55);
    };
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 28; k++) {
      const z = za + ((zb - za) * k) / 28;
      pts.push(new THREE.Vector3(0, cableY(z), z));
    }
    put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 56, 0.2, 7), cable, 0, 0, 0, true);
    for (let z = za + 1.8; z < zb - 0.9; z += 1.8) {
      const y = cableY(z);
      if (y - dy(z) > 0.7) bar(new THREE.Vector3(0, dy(z) + 0.3, z), new THREE.Vector3(0, y, z), 0.045, cable, 5);
    }
  }

  // ---- Đèn cầu dáng cong mảnh ------------------------------------------------
  for (let z = 8; z < LEN - 6; z += 8.4) {
    if (RINGS.some((r) => Math.abs(z - r) < 4)) continue;
    for (const s of [-1, 1]) {
      const y = dy(z);
      const c = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 7.5, y, z), new THREE.Vector3(s * 7.7, y + 2.6, z),
        new THREE.Vector3(s * 7.2, y + 4.9, z), new THREE.Vector3(s * 5.7, y + 6.2, z)
      ]);
      put(new THREE.TubeGeometry(c, 12, 0.07, 5), rail, 0, 0, 0, false, true);
      put(new THREE.BoxGeometry(0.9, 0.08, 0.2), lamp, s * 5.5, y + 6.2, z, false, true);
    }
  }

  const line2 = (n: number): [number, number, number][] => {
    const pts: [number, number, number][] = [[S.x, BANK_Y, S.z + 2]];
    for (let i = 1; i < n; i++) {
      const s = (i / n) * LEN;
      pts.push([S.x + ux * s, dy(s) + 0.04, S.z + uz * s]);
    }
    pts.push([N.x, BANK_Y, N.z - 2]);
    return pts;
  };
  const ramps = [{ pts: line2(24), halfWidth: WIDTH / 2 }];
  for (const rz of RINGS) {
    const [ax, az] = world(-13.6, rz);
    const [bx, bz] = world(13.6, rz);
    ramps.push({ pts: [[ax, DECK_Y + 0.04, az], [bx, DECK_Y + 0.04, bz]], halfWidth: 5.4 });
  }

  const setNight = (f: number) => {
    steel.emissiveIntensity = 0.55 * f;
    cable.emissiveIntensity = 0.5 * f;
    led.emissiveIntensity = 0.1 + 3.4 * f;
    lamp.emissiveIntensity = 0.1 + 3.2 * f;
  };
  return { group, ramps, colliders, materials, setNight };
}
