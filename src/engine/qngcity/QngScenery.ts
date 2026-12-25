import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Water } from 'three/examples/jsm/objects/Water.js';
import type { ColliderBox } from '../WorldTypes';

/**
 * Cảnh quan thành phố hai bờ sông: nhà phố xếp dãy theo mặt đường, cây tán lá, bờ cỏ, nước soi bóng.
 * Riêng phiên bản tương lai có thêm công viên hoa, vòng xoay đầu cầu và du thuyền như ảnh phối cảnh.
 */

const CITY_Y = 3.2;

function rngOf(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d', { willReadFrequently: true })!];
}

function colorTex(c: HTMLCanvasElement): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Gộp nhiều khối thành một, giữ màu đỉnh. */
function merge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const flat = parts.map((g) => (g.index ? g.toNonIndexed() : g));
  const out = mergeGeometries(flat, false)!;
  parts.forEach((g) => g.dispose());
  flat.forEach((g) => g.dispose());
  return out;
}

function paint(g: THREE.BufferGeometry, hex: number): THREE.BufferGeometry {
  const c = new THREE.Color(hex);
  const n = g.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}

// ===========================================================================
// CÂY TÁN LÁ: vài chục tấm lá thay cho khối cầu, vừa tơi hơn vừa nhẹ hơn
// ===========================================================================
export function makeLeafTexture(): THREE.CanvasTexture {
  const S = 256;
  const [c, g] = canvas(S, S);
  const r = rngOf(4411);
  for (let i = 0; i < 520; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * 112;
    const v = Math.round(130 + r() * 125);
    g.save();
    g.translate(S / 2 + Math.cos(a) * d, S / 2 + Math.sin(a) * d);
    g.rotate(r() * Math.PI);
    g.fillStyle = `rgb(${v},${v},${Math.round(v * 0.94)})`;
    g.beginPath();
    g.ellipse(0, 0, 5 + r() * 5, 9 + r() * 8, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  const img = g.getImageData(0, 0, S, S);
  for (let i = 0; i < img.data.length; i += 4) {
    if (img.data[i + 3] < 8) img.data.set([185, 185, 175, 0], i);
  }
  g.putImageData(img, 0, 0);
  const t = colorTex(c);
  t.premultiplyAlpha = false;
  return t;
}

/** Tán cây cao ~6 m, tâm tán ở y≈4.9. */
export function makeLeafyCrown(): THREE.BufferGeometry {
  const r = rngOf(77);
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const center = new THREE.Vector3(0, 4.6, 0);
  const lobes: [number, number, number, number][] = [
    [0, 6.0, 0, 1.9], [1.7, 4.9, 0.6, 1.75], [-1.6, 5.0, 0.8, 1.7], [0.3, 4.7, -1.8, 1.7], [-0.5, 4.6, 1.8, 1.6], [0, 4.3, 0, 1.9]
  ];
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  const push = (p: THREE.Vector3, u: number, w: number, shade: number) => {
    n.copy(p).sub(center).setY((p.y - center.y) * 0.9 + 0.8).normalize();
    pos.push(p.x, p.y, p.z);
    nor.push(n.x, n.y, n.z);
    uv.push(u, w);
    col.push(shade, shade, shade);
  };
  for (const [lx, ly, lz, lr] of lobes) {
    for (let k = 0; k < 6; k++) {
      const dir = v.set(r() * 2 - 1, r() * 1.7 - 0.6, r() * 2 - 1).normalize().clone();
      const c = new THREE.Vector3(lx, ly, lz).addScaledVector(dir, lr * 0.45);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
      q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), r() * 6.28));
      const h = lr * (0.85 + r() * 0.3);
      const P = [[-h, -h], [h, -h], [h, h], [-h, h]].map(([a, b]) => new THREE.Vector3(a, b, 0).applyQuaternion(q).add(c));
      const s = (p: THREE.Vector3) => Math.max(0.5, Math.min(1.12, 0.52 + (p.y - 3.0) * 0.17));
      const U = [[0, 0], [1, 0], [1, 1], [0, 1]];
      for (const i of [0, 1, 2, 0, 2, 3]) push(P[i], U[i][0], U[i][1], s(P[i]));
    }
  }
  // Lõi tối để tán không bị nhìn xuyên
  const core = new THREE.IcosahedronGeometry(1, 0);
  const cp = core.attributes.position;
  for (let i = 0; i < cp.count; i++) push(v.set(cp.getX(i) * 2.0, 4.9 + cp.getY(i) * 1.35, cp.getZ(i) * 2.0).clone(), 0.5, 0.5, 0.42);
  core.dispose();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

export function makeLeafMaterial(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({
    map: makeLeafTexture(), alphaTest: 0.38, vertexColors: true, side: THREE.DoubleSide, roughness: 0.9, metalness: 0
  });
  // Lá hai mặt nhưng luôn bắt sáng theo hướng tán, không lật pháp tuyến ở mặt sau
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\n normal *= faceDirection;\n#endif'
    );
  };
  m.userData.noGTAO = true;
  return m;
}

// ===========================================================================
// NHÀ PHỐ
// ===========================================================================
const FLOORS = 5;
const COLS = 5; // 4 kiểu mặt tiền + 1 dải tường hông

function makeFacadeAtlas(): { map: THREE.CanvasTexture; glow: THREE.CanvasTexture } {
  const W = 1280;
  const H = 1280;
  const [c, g] = canvas(W, H);
  const [e, ge] = canvas(W, H);
  ge.fillStyle = '#000';
  ge.fillRect(0, 0, W, H);
  const r = rngOf(9301);
  const cw = W / COLS;
  const fh = H / FLOORS;
  const box = (x: number, y: number, w: number, h: number, f: string) => {
    g.fillStyle = f;
    g.fillRect(x, y, w, h);
  };
  const glass = (x: number, y: number, w: number, h: number, lit: boolean) => {
    box(x - 5, y - 5, w + 10, h + 10, '#f4f3ef');
    const gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, '#8fb2cc');
    gr.addColorStop(0.5, '#46637c');
    gr.addColorStop(1, '#2c4152');
    g.fillStyle = gr;
    g.fillRect(x, y, w, h);
    box(x + w / 2 - 2, y, 4, h, '#eceae4');
    if (lit) {
      ge.fillStyle = r() > 0.4 ? '#ffcf86' : '#fff0cf';
      ge.fillRect(x, y, w, h);
    }
  };
  for (let k = 0; k < COLS; k++) {
    const x = k * cw;
    box(x, 0, cw, H, '#f3f1ec');
    for (let i = 0; i < 26; i++) box(x + r() * cw, r() * H, 2 + r() * 5, 30 + r() * 150, 'rgba(120,112,100,0.05)');
    if (k === COLS - 1) {
      // Tường hông: gần như trơn, lác đác ô cửa nhỏ
      for (let f = 0; f < FLOORS; f++) {
        box(x, f * fh, cw, 3, 'rgba(110,105,96,0.25)');
        glass(x + cw * 0.16, f * fh + 84, 40, 74, r() > 0.6);
        if (f % 2 === 0) glass(x + cw * 0.64, f * fh + 84, 52, 74, r() > 0.6);
      }
      continue;
    }
    for (let f = 0; f < FLOORS; f++) {
      const y = f * fh;
      const ground = f === FLOORS - 1;
      box(x, y + fh - 14, cw, 12, '#ddd9d0');
      box(x, y + fh - 3, cw, 3, 'rgba(60,56,50,0.35)');
      if (ground) {
        const sign = ['#1f6f5c', '#c23a30', '#2a5fae', '#d08a24'][k];
        box(x + 12, y + 20, cw - 24, 44, sign);
        for (let i = 0; i < 7; i++) box(x + 34 + i * 27, y + 34, 18, 15, 'rgba(255,255,255,0.85)');
        ge.fillStyle = sign;
        ge.fillRect(x + 12, y + 20, cw - 24, 44);
        if (k % 2) {
          box(x + 18, y + 72, cw - 36, fh - 84, '#aeb6bc');
          for (let i = 0; i < 13; i++) box(x + 18, y + 76 + i * 13, cw - 36, 3, 'rgba(70,76,84,0.45)');
        } else glass(x + 22, y + 78, cw - 44, fh - 96, true);
        continue;
      }
      if (k === 0) {
        glass(x + 36, y + 58, 72, 164, r() > 0.45);
        glass(x + 148, y + 58, 72, 164, r() > 0.45);
      } else if (k === 1) {
        glass(x + 28, y + 50, cw - 56, 176, r() > 0.45);
      } else if (k === 2) {
        glass(x + 40, y + 70, 60, 150, r() > 0.45);
        glass(x + 128, y + 70, 92, 104, r() > 0.45);
      } else {
        box(x + 20, y + 26, 40, fh - 40, '#cbb79c');
        glass(x + 84, y + 54, 136, 168, r() > 0.45);
      }
      // Ban công
      const by = y + 186;
      box(x + 8, by, cw - 16, 5, '#5a6168');
      for (let i = 0; i < 24; i++) box(x + 10 + i * ((cw - 22) / 23), by, 2.4, 48, '#6b737a');
      box(x + 4, by + 46, cw - 8, 12, '#e8e4da');
      if (r() > 0.5) box(x + 14 + r() * 150, by + 14, 52, 34, 'rgba(74,120,58,0.9)');
    }
  }
  return { map: colorTex(c), glow: colorTex(e) };
}

/** Thân nhà 1×1×1 (đáy ở y=0), mặt tiền +z và mặt sau dùng cột `col`, hông dùng cột tường trơn. */
function makeHouseBody(col: number, floors: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const top = floors / FLOORS;
  const face = (f: number, c: number) => {
    for (let i = 0; i < 4; i++) {
      const k = f * 4 + i;
      uv.setXY(k, (c + 0.012 + uv.getX(k) * 0.976) / COLS, uv.getY(k) * top);
    }
  };
  face(0, COLS - 1);
  face(1, COLS - 1);
  face(4, col);
  face(5, (col + 1) % (COLS - 1));
  for (const f of [2, 3]) for (let i = 0; i < 4; i++) uv.setXY(f * 4 + i, 0.81, 0.02);
  return g;
}

interface House {
  x: number; z: number; w: number; d: number; h: number; y: number; yaw: number; col: number; floors: number; roof: number; tint: THREE.Color; rtint: THREE.Color;
}

export interface TreeSpot { x: number; y: number; z: number; s: number; tint: THREE.Color; }

const GREENS = [0x3f7a2e, 0x55923a, 0x6ea548, 0x35682a, 0x86b052].map((h) => new THREE.Color(h));
const BLOSSOM = [0xf08db4, 0xe9a3c6, 0xa57de0, 0x8f6fd8, 0xf0a35c, 0xe86f8c].map((h) => new THREE.Color(h));

export class QngScenery {
  public readonly common = new THREE.Group();
  public readonly future = new THREE.Group();
  public readonly colliders: ColliderBox[] = [];
  private readonly mats: THREE.Material[] = [];
  private readonly texs: THREE.Texture[] = [];
  private readonly facade: THREE.MeshStandardMaterial;
  private readonly leaf: THREE.MeshStandardMaterial;
  private readonly crown = makeLeafyCrown();
  private readonly trunk = new THREE.CylinderGeometry(0.13, 0.26, 4.4, 5).translate(0, 2.2, 0);
  private readonly bark: THREE.MeshStandardMaterial;
  private water: Water | null = null;
  private mirrorFrame = 0;
  private lastMirror = -1;
  /** 0 = tắt soi bóng, 1 = vẽ mỗi khung hình, 2 = cách một khung hình. */
  public mirrorEvery = 2;
  private readonly houses: House[] = [];
  private readonly used = new Set<number>();
  private readonly slope: TreeSpot[] = [];
  private readonly r = rngOf(20261225);

  constructor(
    private readonly heightAt: (x: number, z: number) => number,
    private readonly isFree: (x: number, z: number) => boolean
  ) {
    const atlas = makeFacadeAtlas();
    this.texs.push(atlas.map, atlas.glow);
    this.facade = this.mat({ map: atlas.map, emissiveMap: atlas.glow, emissive: 0xffd9a0, emissiveIntensity: 0, roughness: 0.78 });
    this.leaf = makeLeafMaterial();
    this.mats.push(this.leaf);
    this.texs.push(this.leaf.map!);
    this.bark = this.mat({ color: 0x5d4a3b, roughness: 0.95 });
  }

  private mat(p: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
    const m = new THREE.MeshStandardMaterial(p);
    this.mats.push(m);
    return m;
  }

  private key(x: number, z: number): number {
    return Math.floor((x + 1200) / 3) * 4000 + Math.floor((z + 1200) / 3);
  }

  private mark(x: number, z: number, hw: number, hd: number): void {
    for (let a = x - hw; a <= x + hw + 0.01; a += 2.5) for (let b = z - hd; b <= z + hd + 0.01; b += 2.5) this.used.add(this.key(a, b));
  }

  public build(): void {
    this.buildBlocks();
    this.buildFarCity();
    this.emitHouses();
    this.buildBanks();
    this.buildRoadMarks();
    this.buildWater();
    this.buildFuture();
  }

  // ---- Các ô phố: vỉa hè + những dãy nhà quay mặt ra đường --------------------
  private buildBlocks(): void {
    const pave = this.mat({ color: 0xc3beb4, roughness: 0.92 });
    const slabs: THREE.BufferGeometry[] = [];
    const greens: TreeSpot[] = [];
    const block = (x0: number, x1: number, z0: number, z1: number, o: { density: number; low?: boolean; slab?: boolean }) => {
      if (o.slab !== false) slabs.push(new THREE.BoxGeometry(x1 - x0, 0.12, z1 - z0).translate((x0 + x1) / 2, CITY_Y - 0.045, (z0 + z1) / 2));
      // Dãy nhà theo cặp lưng tựa lưng, giữa các cặp là hẻm có cây
      let z = z0 + 3.2;
      let side = -1;
      while (z + 12 < z1 - 2) {
        const depth = 11.5 + this.r() * 1.5;
        const zc = z + depth / 2;
        let x = x0 + 3 + this.r() * 2;
        while (x < x1 - 5) {
          const w = 4.6 + this.r() * 2.6;
          const xc = x + w / 2;
          x += w + 0.06;
          if (this.r() > o.density) {
            greens.push({ x: xc, y: this.heightAt(xc, zc), z: zc + (this.r() - 0.5) * 6, s: 0.75 + this.r() * 0.5, tint: GREENS[Math.floor(this.r() * 5)] });
            continue;
          }
          this.addHouse(xc, zc, w, depth, side < 0 ? Math.PI : 0, o.low === true);
        }
        z += depth + (side < 0 ? 0.3 : 6.4);
        if (side > 0) {
          for (let tx = x0 + 6; tx < x1 - 4; tx += 9 + this.r() * 7) {
            greens.push({ x: tx, y: this.heightAt(tx, z - 3.2), z: z - 3.2, s: 0.5 + this.r() * 0.35, tint: GREENS[Math.floor(this.r() * 5)] });
          }
        }
        side = -side;
      }
    };
    // Bờ Nam: theo đúng lưới đường của map
    const xs: [number, number][] = [[-330, -203], [-187, -51], [-33, 56], [76, 228], [244, 352]];
    const zs: [number, number][] = [[70, 137.5], [154.5, 224], [240, 317], [335, 414], [430, 520]];
    for (const [zi, [z0, z1]] of zs.entries()) {
      for (const [xi, [x0, x1]] of xs.entries()) {
        if (xi === 2 && zi === 0) block(x0, x1, 105, z1, { density: 0.93 });
        else block(x0, x1, z0, z1, { density: xi === 0 || xi === 4 ? 0.84 : 0.92 });
      }
    }
    // Bờ Bắc, phía Tây núi Thiên Ấn: nhà thấp hơn, nhiều cây hơn
    for (const [x0, x1] of [[-420, -330], [-318, -222], [-206, -128], [-120, -64]] as [number, number][]) {
      for (const [z0, z1] of [[-196, -134], [-268, -204], [-344, -276], [-420, -352]] as [number, number][]) {
        block(x0, x1, z0, z1, { density: 0.7, low: true, slab: false });
      }
    }
    // Chân núi Thiên Ấn sát sông: phủ kín cây, không để lộ đồi trọc
    for (let i = 0; i < 1700; i++) {
      const x = -30 + this.r() * 372;
      const z = -64 - this.r() * 82;
      const y = this.heightAt(x, z);
      const bloom = z > -92 && this.r() < 0.3;
      if (y > 1.6 && y < 26) this.slope.push({ x, y, z, s: 0.5 + this.r() * 0.55, tint: bloom ? BLOSSOM[Math.floor(this.r() * 6)] : GREENS[Math.floor(this.r() * 5)] });
    }
    // Cây dọc các đại lộ
    for (const z of [53.6, 71, 137, 155, 223.5, 241, 316.5, 335.5]) {
      for (let x = -262; x < 250; x += 11) greens.push({ x: x + this.r() * 2, y: CITY_Y, z, s: 0.62 + this.r() * 0.2, tint: GREENS[Math.floor(this.r() * 5)] });
    }
    for (let i = 0; i < 1500; i++) {
      const x = -430 + this.r() * 375;
      const z = -430 + this.r() * 322;
      greens.push({ x, y: this.heightAt(x, z), z, s: 0.7 + this.r() * 0.7, tint: GREENS[Math.floor(this.r() * 5)] });
    }
    if (slabs.length) {
      const m = new THREE.Mesh(merge(slabs), pave);
      m.receiveShadow = true;
      this.common.add(m);
    }
    const onRoad = (t: TreeSpot) => Math.abs(t.z + 104) < 7.6 || Math.abs(t.z + 125) < 7.6 || Math.abs(t.x - 78) < 9 || Math.hypot(t.x + 42, t.z + 115) < 30;
    this.emitTrees(this.common, [...greens.filter((t) => this.canPlant(t)), ...this.slope.filter((t) => !onRoad(t))], 'PhoCay');
  }

  private canPlant(t: TreeSpot): boolean {
    if (this.used.has(this.key(t.x, t.z)) || !this.isFree(t.x, t.z)) return false;
    if (t.y > 9) return false;
    // không trồng trên lòng đường
    for (const [z, h] of [[62, 7], [146, 7.5], [232, 7], [326, 8], [422, 7], [-104, 7], [-125, 7]]) if (Math.abs(t.z - z) < h + 0.6 && t.x > -350 && t.x < 330) return false;
    for (const [x, h] of [[-195, 7], [-42, 8], [66, 9], [236, 6.5]]) if (Math.abs(t.x - x) < h + 0.6 && t.z > 52) return false;
    if (Math.hypot(t.x + 42, t.z + 115) < 30) return false;
    return true;
  }

  private addHouse(x: number, z: number, w: number, d: number, yaw: number, low: boolean): void {
    for (const [a, b] of [[0, 0], [-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]]) if (!this.isFree(x + a, z + b)) return;
    if (Math.hypot(x + 42, z + 115) < 32) return;
    const y = z > 0 ? CITY_Y : this.heightAt(x, z);
    if (z < 0 && (y > 5 || Math.abs(this.heightAt(x + 8, z) - y) > 0.8)) return;
    const u = this.r();
    const floors = low ? (u < 0.55 ? 2 : 3) : u < 0.22 ? 2 : u < 0.68 ? 3 : 4;
    const tone = this.r();
    const tint = new THREE.Color(tone < 0.62 ? 0xffffff : [0xf6ecd8, 0xe4eef4, 0xf7e2cf, 0xe6efdf, 0xfbf0c8][Math.floor(this.r() * 5)]);
    const flat = this.r() < (low ? 0.45 : 0.62);
    this.houses.push({
      x, z, w, d, y: y - 0.05, h: floors * 3.35 + 0.4, yaw, col: Math.floor(this.r() * 4), floors, tint,
      roof: flat ? 0 : 1,
      rtint: new THREE.Color(flat ? 0xdedbd3 : [0xb9553c, 0xc7694a, 0x4a74a5, 0x5d8a70, 0xa9b0b4][Math.floor(this.r() * 5)])
    });
    this.mark(x, z, w / 2, d / 2);
    if (z > 0) this.colliders.push({ minX: x - w / 2, maxX: x + w / 2, minY: 3, maxY: 20, minZ: z - d / 2, maxZ: z + d / 2 });
  }

  private emitHouses(): void {
    const o = new THREE.Object3D();
    const place = (h: House, y: number, sx: number, sy: number, sz: number) => {
      o.position.set(h.x, y, h.z);
      o.rotation.set(0, h.yaw, 0);
      o.scale.set(sx, sy, sz);
      o.updateMatrix();
      return o.matrix;
    };
    for (let col = 0; col < 4; col++) {
      for (const floors of [2, 3, 4]) {
        const set = this.houses.filter((h) => h.col === col && h.floors === floors);
        if (!set.length) continue;
        const m = new THREE.InstancedMesh(makeHouseBody(col, floors), this.facade, set.length);
        set.forEach((h, i) => {
          m.setMatrixAt(i, place(h, h.y, h.w, h.h, h.d));
          m.setColorAt(i, h.tint);
        });
        m.castShadow = m.receiveShadow = true;
        this.common.add(m);
      }
    }
    // Mái bằng: gờ lan can, tum cầu thang, bồn nước inox · Mái dốc: tôn hoặc ngói
    const flat = merge([
      paint(new THREE.BoxGeometry(1.02, 0.12, 1.02).translate(0, 0.02, 0), 0xffffff),
      paint(new THREE.BoxGeometry(1.03, 0.85, 0.02).translate(0, 0.4, 0.5), 0xffffff),
      paint(new THREE.BoxGeometry(1.03, 0.85, 0.02).translate(0, 0.4, -0.5), 0xffffff),
      paint(new THREE.BoxGeometry(0.04, 0.85, 1).translate(0.5, 0.4, 0), 0xffffff),
      paint(new THREE.BoxGeometry(0.04, 0.85, 1).translate(-0.5, 0.4, 0), 0xffffff),
      paint(new THREE.BoxGeometry(0.62, 2.3, 0.26).translate(0.12, 1.15, -0.28), 0xf4f1ea),
      paint(new THREE.CylinderGeometry(0.13, 0.13, 1.1, 8).scale(1, 1, 0.42).translate(-0.28, 0.75, -0.3), 0xaeb9c2)
    ]);
    const gs = new THREE.Shape();
    gs.moveTo(-0.55, 0);
    gs.lineTo(0, 1);
    gs.lineTo(0.55, 0);
    gs.closePath();
    const gable = paint(new THREE.ExtrudeGeometry(gs, { depth: 1.05, bevelEnabled: false }).translate(0, 0, -0.525), 0xffffff);
    const roofMat = this.mat({ vertexColors: true, roughness: 0.7, metalness: 0.08 });
    for (const [k, geo] of [[0, flat], [1, gable]] as [number, THREE.BufferGeometry][]) {
      const set = this.houses.filter((h) => h.roof === k);
      const m = new THREE.InstancedMesh(geo, roofMat, set.length);
      set.forEach((h, i) => {
        m.setMatrixAt(i, place(h, h.y + h.h, h.w, k ? h.w * 0.26 : 1, h.d));
        m.setColorAt(i, h.rtint);
      });
      m.castShadow = m.receiveShadow = true;
      this.common.add(m);
    }
  }

  // ---- Phố xa tới chân trời: khối đơn giản + cụm cây ---------------------------
  private buildFarCity(): void {
    const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    const mat = this.mat({ roughness: 0.85 });
    const spots: [number, number, number, number, number, number][] = [];
    const trees: [number, number, number, number][] = [];
    for (let i = 0; i < 9000; i++) {
      const x = -940 + this.r() * 1880;
      const z = -840 + this.r() * 1700;
      const near = z > 0 ? x > -335 && x < 356 && z < 524 : x > -434 && x < 420 && z > -432;
      if (near || (z > -100 && z < 66)) continue;
      const y = this.heightAt(x, z);
      if (y > 26) continue;
      if (i % 5 < 2 && y < 14) {
        const tall = this.r() > 0.985;
        spots.push([x, y - 0.5, z, 7 + this.r() * 12, tall ? 26 + this.r() * 26 : 5 + this.r() * 10, 9 + this.r() * 12]);
      } else trees.push([x, y, z, 3.5 + this.r() * 5]);
    }
    const o = new THREE.Object3D();
    const city = new THREE.InstancedMesh(box, mat, spots.length);
    const cols = [0xffffff, 0xf2efe8, 0xe9edf0, 0xf5e8d8, 0xd98a6c, 0xc9d3da].map((h) => new THREE.Color(h));
    spots.forEach(([x, y, z, w, h, d], i) => {
      o.position.set(x, y, z);
      o.rotation.set(0, 0.1, 0);
      o.scale.set(w, h, d);
      o.updateMatrix();
      city.setMatrixAt(i, o.matrix);
      city.setColorAt(i, cols[Math.floor(this.r() * (h > 20 ? 4 : cols.length))]);
    });
    const blob = new THREE.IcosahedronGeometry(1, 1);
    const wood = new THREE.InstancedMesh(blob, this.mat({ roughness: 1 }), trees.length);
    trees.forEach(([x, y, z, s], i) => {
      o.position.set(x, y + s * 0.25, z);
      o.rotation.set(0, this.r() * 6, 0);
      o.scale.set(s, s * 0.7, s);
      o.updateMatrix();
      wood.setMatrixAt(i, o.matrix);
      wood.setColorAt(i, GREENS[Math.floor(this.r() * 5)]);
    });
    this.common.add(city, wood);
  }

  public emitTrees(target: THREE.Group, pts: TreeSpot[], name: string, cast = true): void {
    if (!pts.length) return;
    const o = new THREE.Object3D();
    const t = new THREE.InstancedMesh(this.trunk, this.bark, pts.length);
    const c = new THREE.InstancedMesh(this.crown, this.leaf, pts.length);
    pts.forEach((p, i) => {
      const j = 0.9 + this.r() * 0.25;
      o.position.set(p.x, p.y - 0.1, p.z);
      o.rotation.set(0, this.r() * 6.28, 0);
      o.scale.set(p.s * j, p.s, p.s * j);
      o.updateMatrix();
      t.setMatrixAt(i, o.matrix);
      c.setMatrixAt(i, o.matrix);
      c.setColorAt(i, p.tint);
    });
    t.name = `${name}Than`;
    c.name = `${name}Tan`;
    c.castShadow = cast;
    c.receiveShadow = true;
    c.userData.noGTAO = true;
    target.add(t, c);
  }

  // ---- Vạch kẻ đường và lối sang đường -----------------------------------------
  private buildRoadMarks(): void {
    const g: THREE.BufferGeometry[] = [];
    const y = CITY_Y + 0.062;
    const q = (x: number, z: number, w: number, d: number) => g.push(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, y, z));
    const ew: [number, number, number, number][] = [[62, -345, 325, 14], [146, -255, 295, 15], [232, -245, 285, 14], [326, -260, 310, 16]];
    const ns: [number, number, number, number][] = [[-195, 55, 385, 14], [-42, 55, 425, 16], [66, 55, 425, 18], [236, 140, 430, 13]];
    const cross = (v: number, list: [number, number, number, number][]) => list.some(([c, , , w]) => Math.abs(v - c) < w / 2 + 3.5);
    for (const [z, x0, x1, w] of ew) {
      for (let x = x0; x < x1; x += 6) {
        if (cross(x, ns)) continue;
        q(x, z - 0.14, 6, 0.12);
        q(x, z + 0.14, 6, 0.12);
        for (const s of [-1, 1]) {
          if (Math.round((x - x0) / 6) % 2) q(x, z + (s * w) / 4, 2.6, 0.13);
          q(x, z + s * (w / 2 - 0.4), 6, 0.13);
        }
      }
    }
    for (const [x, z0, z1, w] of ns) {
      for (let z = z0; z < z1; z += 6) {
        if (cross(z, ew)) continue;
        q(x - 0.14, z, 0.12, 6);
        q(x + 0.14, z, 0.12, 6);
        for (const s of [-1, 1]) {
          if (Math.round((z - z0) / 6) % 2) q(x + (s * w) / 4, z, 0.13, 2.6);
          q(x + s * (w / 2 - 0.4), z, 0.13, 6);
        }
      }
      for (const [cz, , , cw] of ew) {
        if (cz === 62 && x !== -42 && x !== 66) continue;
        for (let k = -w / 2 + 1; k < w / 2 - 0.5; k += 1.1) for (const s of cz === 62 ? [1] : [-1, 1]) q(x + k, cz + s * (cw / 2 + 2), 0.55, 2.6);
      }
    }
    const m = new THREE.Mesh(merge(g), this.mat({ color: 0xf2f2ee, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    m.receiveShadow = true;
    this.common.add(m);
  }

  // ---- Bờ cỏ thoải xuống nước --------------------------------------------------
  private buildBanks(): void {
    const g = new THREE.BufferGeometry();
    const pos: number[] = [];
    const col: number[] = [];
    const a = new THREE.Color(0x6f9a45);
    const b = new THREE.Color(0x587d3a);
    const c = new THREE.Color();
    for (const [zTop, zLow] of [[50.5, 40.2], [-86.5, -76.2]]) {
      const n = 260;
      const P = (i: number, k: number) => {
        const x = -960 + (1920 * i) / n;
        const wob = Math.sin(x * 0.05) * 0.9 + Math.sin(x * 0.017) * 1.3;
        return [x, [3.12, 1.5, -0.7][k], zTop + (zLow - zTop + Math.sign(zLow - zTop) * (wob + 1)) * [0, 0.52, 1][k]];
      };
      for (let i = 0; i < n; i++) {
        for (let k = 0; k < 2; k++) {
          const q = [P(i, k), P(i + 1, k), P(i + 1, k + 1), P(i, k + 1)];
          const order = zTop > zLow ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
          for (const j of order) {
            pos.push(...q[j]);
            c.copy(a).lerp(b, k * 0.5 + 0.5 * Math.abs(Math.sin(q[j][0] * 0.11)));
            col.push(c.r, c.g, c.b);
          }
        }
      }
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, this.mat({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }));
    m.receiveShadow = true;
    this.common.add(m);
  }

  // ---- Mặt sông soi bóng -------------------------------------------------------
  private buildWater(): void {
    const S = 256;
    const [c, g] = canvas(S, S);
    const r = rngOf(31);
    const waves = Array.from({ length: 34 }, () => {
      const f = 2 + Math.floor(r() * 13);
      const t = r() * Math.PI * 2;
      return [Math.round(Math.cos(t) * f), Math.round(Math.sin(t) * f), r() * 6.28, 1 / (1 + f * 0.55)];
    });
    const H = new Float32Array(S * S);
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        let h = 0;
        for (const [a, b, p, k] of waves) h += k * Math.sin(((a * x + b * y) / S) * Math.PI * 2 + p);
        H[y * S + x] = h;
      }
    }
    const img = g.createImageData(S, S);
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const dx = H[y * S + ((x + 1) % S)] - H[y * S + ((x + S - 1) % S)];
        const dy = H[((y + 1) % S) * S + x] - H[((y + S - 1) % S) * S + x];
        const l = Math.hypot(dx, dy, 0.9);
        img.data.set([(-dx / l) * 127 + 128, (-dy / l) * 127 + 128, (0.9 / l) * 127 + 128, 255], (y * S + x) * 4);
      }
    }
    g.putImageData(img, 0, 0);
    const n = new THREE.CanvasTexture(c);
    n.wrapS = n.wrapT = THREE.RepeatWrapping;
    this.texs.push(n);
    const w = new Water(new THREE.PlaneGeometry(1960, 150), {
      textureWidth: 1024, textureHeight: 576, waterNormals: n, sunColor: 0xfff2dc, waterColor: 0x0f4a78, distortionScale: 1.5, fog: true
    });
    w.rotation.x = -Math.PI / 2;
    w.position.set(0, 0.02, -18);
    w.name = 'SongTraSoiBong';
    w.userData.noGTAO = true;
    const wm = w.material as THREE.ShaderMaterial;
    wm.uniforms.size.value = 3.4;
    // Nước sông trong xanh: nhìn từ trên xuống thấy màu nước, nhìn xiên mới soi bóng rõ
    wm.fragmentShader = wm.fragmentShader
      .replace('float rf0 = 0.3;', 'float rf0 = 0.13;')
      .replace('vec3( 0.1 ) + reflectionSample * 0.9', 'waterColor * 0.12 + reflectionSample * 0.95')
      .replace('vec3 scatter = max( 0.0, dot( surfaceNormal, eyeDirection ) ) * waterColor;', 'vec3 scatter = ( 0.55 + 0.45 * max( 0.0, dot( surfaceNormal, eyeDirection ) ) ) * waterColor;');
    // Pipeline vẽ cảnh vài lượt mỗi khung hình, ảnh soi bóng chỉ cần vẽ một lượt
    const draw = w.onBeforeRender;
    w.onBeforeRender = (...a) => {
      if (this.lastMirror >= 0 && (this.mirrorFrame === this.lastMirror || this.mirrorFrame - this.lastMirror < this.mirrorEvery)) return;
      this.lastMirror = this.mirrorFrame;
      draw.apply(w, a);
    };
    this.water = w;
    this.mats.push(w.material as THREE.Material);
    this.common.add(w);
  }

  public get mirrorOn(): boolean {
    return this.mirrorEvery > 0;
  }

  // ---- Chỉ có trong phiên bản tương lai -----------------------------------------
  private buildFuture(): void {
    const trees: TreeSpot[] = [];
    const add = (x: number, z: number, s: number, bloom: number) => trees.push({
      x, y: z > 0 ? CITY_Y : this.heightAt(x, z), z, s,
      tint: this.r() < bloom ? BLOSSOM[Math.floor(this.r() * BLOSSOM.length)] : GREENS[Math.floor(this.r() * 5)]
    });

    // Hàng cây hoa hai bờ
    for (let x = -330; x < 330; x += 6.2) {
      if ([-320, -215, -42, 78].every((b) => Math.abs(x - b) > 12)) add(x + this.r() * 2, -93 - this.r() * 2.5, 0.55 + this.r() * 0.25, 0.8);
    }

    // Công viên Ba Tơ: lối dạo cong, bồn hoa, hồ viền đỏ gạch
    const path = this.mat({ color: 0xe3d9cb, roughness: 0.9 });
    const brick = this.mat({ color: 0xc4644a, roughness: 0.85 });
    const paths: THREE.BufferGeometry[] = [];
    const ring = (cx: number, cz: number, rx: number, rz: number, w: number) => {
      const g = new THREE.RingGeometry(1 - w / rx, 1, 56).rotateX(-Math.PI / 2);
      paths.push(g.scale(rx, 1, rz).translate(cx, CITY_Y + 0.07, cz));
    };
    ring(-14, 84, 17.5, 14.5, 1.7);
    ring(43, 85, 11.5, 13, 1.7);
    ring(43, 85, 5.6, 6.2, 1.2);
    const pathMesh = new THREE.Mesh(merge(paths), path);
    pathMesh.receiveShadow = true;
    const rim = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 56).rotateX(-Math.PI / 2).scale(15.2, 1, 11).translate(-14, CITY_Y + 0.09, 82), brick);
    rim.receiveShadow = true;
    this.future.add(pathMesh, rim);
    for (let i = 0; i < 74; i++) {
      const a = this.r() * Math.PI * 2;
      const left = i % 2 === 0;
      const cx = left ? -14 : 43;
      const k = left ? 1.16 + this.r() * 0.22 : 0.62 + this.r() * 0.85;
      const x = cx + Math.cos(a) * (left ? 17 : 11) * k;
      const z = 85 + Math.sin(a) * (left ? 13.5 : 12.5) * k;
      if (z < 71 || z > 101 || x < -36 || x > 58 || Math.hypot((x - 14) / 1.0, z - 90) < 13 || Math.hypot(x - 14, z - 66) < 19) continue;
      add(x, z, 0.34 + this.r() * 0.26, 0.6);
    }
    // Thảm hoa thấp
    const beds: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 420; i++) {
      const left = i % 2 === 0;
      const a = this.r() * Math.PI * 2;
      const x = (left ? -14 : 43) + Math.cos(a) * (left ? 19.2 : 8.4);
      const z = 84.5 + Math.sin(a) * (left ? 16 : 9.6);
      if (z < 70.5 || z > 101 || Math.hypot(x - 14, z - 90) < 11 || Math.hypot(x - 14, z - 66) < 18) continue;
      const s = 0.35 + this.r() * 0.35;
      beds.push(paint(new THREE.IcosahedronGeometry(s, 0).scale(1, 0.6, 1).translate(x, CITY_Y + 0.2, z), [0xd8478a, 0x8a5fd0, 0xf0a640, 0xe05548, 0x4f8a38][i % 5]));
    }
    if (beds.length) this.future.add(new THREE.Mesh(merge(beds), this.mat({ vertexColors: true, roughness: 0.95 })));

    // Vòng xoay đầu cầu phía Bắc
    const cx = -42;
    const cz = -115;
    const disc = (r0: number, r1: number, y: number, hex: number) => {
      const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 64).rotateX(-Math.PI / 2).translate(cx, y, cz), this.mat({ color: hex, roughness: 0.9 }));
      m.receiveShadow = true;
      this.future.add(m);
    };
    disc(12, 24, 3.68, 0x44484e);
    disc(17.8, 18.05, 3.7, 0xf2f2ec);
    disc(11.4, 12.4, 3.76, 0xe6ddd0);
    disc(0.01, 11.5, 3.74, 0x6fa344);
    disc(0.01, 3.4, 3.8, 0x4fa9c9);
    const swirl: THREE.BufferGeometry[] = [];
    for (let k = 0; k < 8; k++) {
      const s = new THREE.Shape();
      s.moveTo(3.8, 0);
      s.quadraticCurveTo(7.6, 1.2, 10.8, 5.4);
      s.quadraticCurveTo(10.2, 1.4, 9.6, 0.4);
      s.quadraticCurveTo(6.4, -1.2, 3.8, 0);
      swirl.push(new THREE.ShapeGeometry(s, 10).rotateX(-Math.PI / 2).rotateY((k / 8) * Math.PI * 2).translate(cx, 3.79, cz));
    }
    this.future.add(new THREE.Mesh(merge(swirl), this.mat({ color: 0xf0c94f, roughness: 0.95, side: THREE.DoubleSide })));
    for (let k = 0; k < 26; k++) {
      const a = (k / 26) * Math.PI * 2;
      const x = cx + Math.cos(a) * 29;
      const z = cz + Math.sin(a) * 27;
      if (Math.abs(z + 104) < 8 || Math.abs(z + 125) < 8 || Math.abs(x - cx) < 10) continue;
      add(x, z, 0.7 + this.r() * 0.3, 0.45);
    }

    // Du thuyền và thuyền buồm
    const hull = (L: number, W: number, H: number) => {
      const s = new THREE.Shape();
      s.moveTo(-L / 2, -W / 2);
      s.quadraticCurveTo(L * 0.25, -W / 2, L / 2, 0);
      s.quadraticCurveTo(L * 0.25, W / 2, -L / 2, W / 2);
      s.closePath();
      return new THREE.ExtrudeGeometry(s, { depth: H, bevelEnabled: false }).rotateX(-Math.PI / 2);
    };
    const boatMat = this.mat({ vertexColors: true, roughness: 0.3, metalness: 0.1, side: THREE.DoubleSide });
    const yacht = merge([
      paint(hull(15, 4, 1.7), 0xffffff),
      paint(hull(9, 3.2, 1.2).translate(-1.4, 1.7, 0), 0xf7f7f5),
      paint(new THREE.BoxGeometry(6.6, 0.55, 3.24).translate(-1.9, 2.4, 0), 0x22384c),
      paint(hull(5, 2.5, 0.9).translate(-1.9, 2.9, 0), 0xffffff)
    ]);
    const sail = new THREE.Shape();
    sail.moveTo(0, 0.8);
    sail.lineTo(0, 9.5);
    sail.quadraticCurveTo(-2.6, 4.6, -3.7, 0.8);
    sail.closePath();
    const jib = new THREE.Shape();
    jib.moveTo(0.3, 1);
    jib.lineTo(0.3, 8.2);
    jib.lineTo(3.1, 1);
    jib.closePath();
    const sailer = merge([
      paint(hull(7.6, 2.1, 0.8), 0xffffff),
      paint(new THREE.CylinderGeometry(0.06, 0.08, 9.8, 6).translate(0.1, 5.2, 0), 0xdadfe3),
      paint(new THREE.ShapeGeometry(sail), 0xf8fafc),
      paint(new THREE.ShapeGeometry(jib), 0x2f7fc0)
    ]);
    for (const [g, x, z, ry] of [[yacht, 24, -34, 0.2], [yacht.clone(), -150, -4, 2.9], [sailer, -92, -52, 0.5], [sailer.clone(), -176, -48, -0.4], [sailer.clone(), 30, 14, 2.6]] as [THREE.BufferGeometry, number, number, number][]) {
      const m = new THREE.Mesh(g, boatMat);
      m.position.set(x, -0.25, z);
      m.rotation.y = ry;
      this.future.add(m);
    }

    this.emitTrees(this.future, trees, 'CayHoa');
  }

  public update(elapsed: number, night: number, sunDir: THREE.Vector3): void {
    this.mirrorFrame++;
    this.facade.emissiveIntensity = night > 0.05 ? 0.25 + night * 1.0 : 0;
    if (this.water) {
      const u = (this.water.material as THREE.ShaderMaterial).uniforms;
      u.time.value = elapsed * 0.35;
      u.sunDirection.value.copy(sunDir);
      const golden = night > 0.05 && night < 0.6;
      u.sunColor.value.set(night > 0.6 ? 0x2a3a5a : golden ? 0xffa050 : 0xfff2dc);
      u.waterColor.value.set(night > 0.6 ? 0x04101f : golden ? 0x3a4668 : 0x2272b4);
    }
  }

  public dispose(): void {
    for (const root of [this.common, this.future]) root.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    this.crown.dispose();
    this.trunk.dispose();
    for (const m of this.mats) m.dispose();
    for (const t of this.texs) t.dispose();
  }
}
