import * as THREE from 'three';
import type { ColliderBox } from '../WorldTypes';
import type { QngCityMaterialBank } from './QngCityMaterials';

/** 'now' = cầu cũ 1964 (đóng từ 18/10/2026) · 'future' = cầu mới 3 vòng thép đang thi công. */
export type Tk1Era = 'now' | 'future';

const S = { x: -38, z: 52 };
const N = { x: -42, z: -88 };
const LEN = Math.hypot(N.x - S.x, N.z - S.z);
const SPANS = 19; // cầu thật có 19 nhịp
const WIDTH = 8.5; // mặt đường 7,5 m + 2 lề 0,5 m
const BANK_Y = 3.2;
const DECK_Y = 6.6;
const RAMP = 32;

/** Cao độ mặt cầu theo khoảng cách tính từ bờ Nam. */
function deckY(s: number): number {
  const t = Math.max(0, Math.min(1, Math.min(s, LEN - s) / RAMP));
  return BANK_Y + (DECK_Y - BANK_Y) * t * t * (3 - 2 * t);
}

function makeClosedSign(): THREE.MeshStandardMaterial {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#f7c325';
  g.fillRect(0, 0, 1024, 256);
  g.strokeStyle = '#1b1b1b';
  g.lineWidth = 14;
  g.strokeRect(14, 14, 996, 228);
  g.fillStyle = '#1b1b1b';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '900 82px "Be Vietnam Pro", system-ui, sans-serif';
  g.fillText('CẦU TRÀ KHÚC 1 ĐÃ ĐÓNG', 512, 92, 940);
  g.font = '700 50px "Be Vietnam Pro", system-ui, sans-serif';
  g.fillText('Từ 14h ngày 18/10/2026 để thi công cầu mới', 512, 180, 940);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 });
}

export interface OldBridgeResult {
  group: THREE.Group;
  ramp: { pts: [number, number, number][]; halfWidth: number };
  colliders: ColliderBox[];
  materials: THREE.Material[];
}

/** Cầu Trà Khúc 1 cũ (1964): 19 nhịp dầm thép liên hợp, trụ cọc xiên, lan can song đứng. */
export function buildOldTraKhuc1(mats: QngCityMaterialBank): OldBridgeResult {
  const group = new THREE.Group();
  group.name = 'CauTraKhuc1_1964';
  const colliders: ColliderBox[] = [];

  const girder = new THREE.MeshStandardMaterial({ color: 0x7d4a3a, roughness: 0.86, metalness: 0.18 });
  const oldConcrete = new THREE.MeshStandardMaterial({ color: 0x9d988b, roughness: 0.95 });
  const kerb = new THREE.MeshStandardMaterial({ color: 0xb98a80, roughness: 0.92 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x9aa3a8, roughness: 0.5, metalness: 0.45 });
  const red = new THREE.MeshStandardMaterial({ color: 0xc92a22, roughness: 0.7 });
  const white = new THREE.MeshStandardMaterial({ color: 0xf1efe8, roughness: 0.7 });
  const sign = makeClosedSign();
  const materials: THREE.Material[] = [girder, oldConcrete, kerb, railMat, red, white, sign];

  const ux = (N.x - S.x) / LEN;
  const uz = (N.z - S.z) / LEN;
  const yaw = Math.atan2(ux, uz);
  const side = { x: Math.cos(yaw), z: -Math.sin(yaw) };

  const put = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    s: number,
    off: number,
    y: number,
    pitch = 0,
    cast = false,
    roll = 0
  ): THREE.Mesh => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(S.x + ux * s + side.x * off, y, S.z + uz * s + side.z * off);
    m.rotation.set(pitch, yaw, roll, 'YXZ');
    m.castShadow = cast;
    m.receiveShadow = true;
    group.add(m);
    return m;
  };

  const spanLen = LEN / SPANS;
  for (let i = 0; i < SPANS; i++) {
    const s0 = i * spanLen;
    const s1 = s0 + spanLen;
    const sm = (s0 + s1) / 2;
    const y0 = deckY(s0);
    const y1 = deckY(s1);
    const ym = (y0 + y1) / 2;
    const L = Math.hypot(spanLen, y1 - y0) + 0.03;
    const pitch = -Math.atan2(y1 - y0, spanLen);

    put(new THREE.BoxGeometry(WIDTH, 0.3, L), oldConcrete, sm, 0, ym - 0.17, pitch, true);
    put(new THREE.BoxGeometry(WIDTH - 1.0, 0.06, L), mats.asphaltRoad, sm, 0, ym + 0.01, pitch);
    for (const off of [-3.2, -1.1, 1.1, 3.2]) {
      put(new THREE.BoxGeometry(0.26, 0.78, L), girder, sm, off, ym - 0.7, pitch, Math.abs(off) > 3);
    }
    // Ống nước và cáp đi dọc hông cầu
    put(new THREE.CylinderGeometry(0.14, 0.14, L, 7).rotateX(Math.PI / 2), railMat, sm, WIDTH / 2 + 0.2, ym - 0.45, pitch);

    for (const sd of [-1, 1]) {
      const off = sd * (WIDTH / 2 - 0.1);
      put(new THREE.BoxGeometry(0.5, 0.2, L), kerb, sm, sd * (WIDTH / 2 - 0.25), ym + 0.08, pitch);
      for (const [h, t] of [[1.12, 0.1], [0.9, 0.06], [0.34, 0.06]]) {
        put(new THREE.BoxGeometry(t, t, L), railMat, sm, off, ym + h, pitch, h > 1);
      }
      const posts = 4;
      for (let k = 0; k < posts; k++) {
        const sk = s0 + (k / posts) * spanLen;
        put(new THREE.BoxGeometry(0.13, 1.08, 0.16), railMat, sk, off, deckY(sk) + 0.6);
      }
      const bars = 20;
      for (let k = 0; k < bars; k++) {
        const t = (k + 0.5) / bars;
        put(new THREE.BoxGeometry(0.028, 0.56, 0.028), railMat, s0 + t * spanLen, off, y0 + (y1 - y0) * t + 0.62);
      }
      const cx = S.x + ux * sm + side.x * off;
      colliders.push({
        minX: cx - 0.3, maxX: cx + 0.3,
        minY: Math.min(y0, y1), maxY: Math.max(y0, y1) + 1.2,
        minZ: S.z + uz * s1, maxZ: S.z + uz * s0
      });
    }

    if (i === 0) continue;
    // Trụ: hàng cọc bê tông xiên, giằng ngang, xà mũ
    const top = y0 - 1.1;
    put(new THREE.BoxGeometry(WIDTH - 0.9, 0.55, 0.85), oldConcrete, s0, 0, top - 0.27);
    const foot = -3.6;
    const h = top - 0.5 - foot;
    for (const off of [-3.0, -1.0, 1.0, 3.0]) {
      const rake = (off / 3) * 0.075;
      put(new THREE.CylinderGeometry(0.29, 0.36, h, 8), oldConcrete, s0, off + (off / 3) * 0.3, foot + h / 2, 0, false, rake);
    }
    put(new THREE.BoxGeometry(WIDTH - 1.2, 0.34, 0.42), oldConcrete, s0, 0, 1.05);
  }

  // Cột đèn cần đơn, một bên cầu
  for (let i = 1; i < SPANS; i += 3) {
    const s = i * spanLen;
    const y = deckY(s);
    const off = WIDTH / 2 + 0.12;
    put(new THREE.CylinderGeometry(0.06, 0.1, 6.8, 6), railMat, s, off, y + 3.2);
    put(new THREE.BoxGeometry(1.7, 0.07, 0.07), railMat, s, off - 0.8, y + 6.62, 0, false, -0.12);
    put(new THREE.BoxGeometry(0.62, 0.1, 0.24), mats.ledWarmWhite, s, off - 1.75, y + 6.7).userData.noGTAO = true;
  }

  // Rào chắn đỏ trắng hai đầu cầu, chừa một khe cho người đi bộ dạo cầu trong game
  for (const end of [0, 1]) {
    const s = end === 0 ? 1.6 : LEN - 1.6;
    const y = deckY(s);
    const face = end === 0 ? 0 : Math.PI;
    const blocks = 6;
    const bw = 1.08;
    for (let k = 0; k < blocks; k++) {
      const off = -WIDTH / 2 + 0.75 + k * bw;
      put(new THREE.BoxGeometry(bw - 0.05, 0.95, 0.5), k % 2 ? white : red, s, off, y + 0.5, 0, true);
    }
    const midOff = -WIDTH / 2 + 0.75 + ((blocks - 1) / 2) * bw;
    const board = put(new THREE.PlaneGeometry(5.6, 1.4), sign, s, midOff, y + 2.2);
    board.rotation.set(0, face, 0);
    const back = put(new THREE.BoxGeometry(5.7, 1.5, 0.06), oldConcrete, s + (end === 0 ? 0.06 : -0.06), midOff, y + 2.2, 0, true);
    back.rotation.set(0, 0, 0);
    for (const p of [-2.4, 2.4]) put(new THREE.BoxGeometry(0.1, 2.9, 0.1), railMat, s + (end === 0 ? 0.12 : -0.12), midOff + p, y + 1.45);

    const cx = S.x + ux * s + side.x * midOff;
    const cz = S.z + uz * s;
    colliders.push({
      minX: cx - (blocks * bw) / 2, maxX: cx + (blocks * bw) / 2,
      minY: y, maxY: y + 3, minZ: cz - 0.4, maxZ: cz + 0.4
    });
  }

  const pts: [number, number, number][] = [[S.x, BANK_Y, S.z + 2]];
  for (let i = 1; i < SPANS; i++) {
    const s = i * spanLen;
    pts.push([S.x + ux * s, deckY(s) + 0.04, S.z + uz * s]);
  }
  pts.push([N.x, BANK_Y, N.z - 2]);
  return { group, ramp: { pts, halfWidth: WIDTH / 2 }, colliders, materials };
}
