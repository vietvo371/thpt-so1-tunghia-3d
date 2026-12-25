import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const R = 8.2;
const CUT = -0.1 * R; // mái vòm thật nhỉnh hơn nửa cầu một chút

/** Bán Cầu Ánh Sáng: >220 ô kính tam giác xanh đậm, khung thép đen mảnh, đèn LED ở nút khung. */
export class QngLightDome {
  public readonly group = new THREE.Group();
  /** Chỉ hiện khi trời tối. */
  public readonly nightOnly: THREE.Mesh[] = [];
  public readonly paneCount: number;
  public readonly glowColor = new THREE.Color(0xff2440);

  private readonly glass: THREE.MeshPhysicalMaterial;
  private readonly frame: THREE.MeshStandardMaterial;
  private readonly led: THREE.MeshStandardMaterial;
  private readonly tile: THREE.MeshStandardMaterial;
  private readonly inner: THREE.MeshStandardMaterial;
  private readonly palette = [0xff2440, 0xff2bb0, 0x3f6bff, 0x18d8f0, 0xffb02e].map((h) => new THREE.Color(h));

  constructor(cx: number, baseY: number, cz: number) {
    this.group.position.set(cx, baseY, cz);
    this.glass = new THREE.MeshPhysicalMaterial({
      vertexColors: true, roughness: 0.07, metalness: 0.35, transparent: true, opacity: 0.86,
      clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.5, emissive: 0xff2440, emissiveIntensity: 0
    });
    this.frame = new THREE.MeshStandardMaterial({ color: 0x14181c, roughness: 0.42, metalness: 0.55, emissive: 0xff2440, emissiveIntensity: 0 });
    this.led = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xff2440, emissiveIntensity: 3 });
    this.tile = new THREE.MeshStandardMaterial({ color: 0x3f8f8d, roughness: 0.35, metalness: 0.05 });
    this.inner = new THREE.MeshStandardMaterial({ color: 0x2b333a, roughness: 0.7, metalness: 0.3 });

    const lift = 0.62 - CUT;

    // Lưới tam giác: khối 20 mặt chia nhỏ, cắt ở đáy và ép mép đáy cho phẳng
    const ico = new THREE.IcosahedronGeometry(R, 4);
    const p = ico.attributes.position as THREE.BufferAttribute;
    const rBase = Math.sqrt(R * R - CUT * CUT);
    const pos: number[] = [];
    const col: number[] = [];
    const edges = new Map<string, [THREE.Vector3, THREE.Vector3]>();
    const nodes = new Map<string, THREE.Vector3>();
    const key = (v: THREE.Vector3) => `${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)}`;
    const tints = [0x1b4f9c, 0x16407f, 0x23538f, 0x2f4a68, 0x1d3550, 0x1c6a8c, 0x3a5f94].map((h) => new THREE.Color(h));
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    let panes = 0;
    for (let i = 0; i < p.count; i += 3) {
      const v = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(p, i + k));
      if (Math.max(v[0].y, v[1].y, v[2].y) < CUT + 0.35) continue;
      for (const q of v) {
        if (q.y < CUT + 0.3) {
          const f = rBase / Math.hypot(q.x, q.z);
          q.set(q.x * f, CUT, q.z * f);
        }
      }
      panes++;
      const c = tints[Math.floor(rnd() * tints.length)];
      const k = 0.85 + rnd() * 0.4;
      for (const q of v) {
        pos.push(q.x, q.y + lift, q.z);
        col.push(c.r * k, c.g * k, c.b * k);
      }
      for (let e = 0; e < 3; e++) {
        const a = v[e];
        const b = v[(e + 1) % 3];
        const ka = key(a);
        const kb = key(b);
        nodes.set(ka, a);
        if (ka !== kb) edges.set(ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`, [a, b]);
      }
    }
    ico.dispose();
    this.paneCount = panes;

    const gGeo = new THREE.BufferGeometry();
    gGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    gGeo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    gGeo.computeVertexNormals();
    this.add(gGeo, this.glass, true);

    const up = new THREE.Vector3(0, 1, 0);
    const struts: THREE.BufferGeometry[] = [];
    edges.forEach(([a, b]) => {
      const d = new THREE.Vector3().subVectors(b, a);
      const g = new THREE.CylinderGeometry(0.042, 0.042, d.length(), 5, 1, true);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d.clone().normalize()));
      g.translate((a.x + b.x) / 2, (a.y + b.y) / 2 + lift, (a.z + b.z) / 2);
      struts.push(g);
    });
    this.add(mergeGeometries(struts, false)!, this.frame, true).castShadow = true;
    struts.forEach((g) => g.dispose());

    const dots: THREE.BufferGeometry[] = [];
    nodes.forEach((n) => dots.push(new THREE.SphereGeometry(0.12, 6, 5).translate(n.x * 1.01, n.y + lift, n.z * 1.01)));
    const led = this.add(mergeGeometries(dots, false)!, this.led, true);
    dots.forEach((g) => g.dispose());
    this.nightOnly.push(led);

    // Chân ốp gạch xanh ngọc, sàn và lõi thép bên trong
    this.add(new THREE.CylinderGeometry(rBase + 0.12, rBase + 0.2, 0.62, 48).translate(0, 0.31, 0), this.tile);
    this.add(new THREE.CylinderGeometry(5.4, 5.4, 0.16, 28).translate(0, 4.4, 0), this.inner, true);
    this.add(new THREE.CylinderGeometry(0.35, 0.35, 8.4, 10).translate(0, 4.6, 0), this.inner, true);

    this.update(0, 0);
  }

  private add(geo: THREE.BufferGeometry, mat: THREE.Material, noGTAO = false): THREE.Mesh {
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = !noGTAO;
    if (noGTAO) m.userData.noGTAO = true;
    this.group.add(m);
    return m;
  }

  public update(elapsed: number, night: number): void {
    const dark = night > 0.05;
    for (const m of this.nightOnly) m.visible = dark;
    if (!dark) {
      this.glass.emissiveIntensity = 0;
      this.frame.emissiveIntensity = 0;
      return;
    }
    const t = elapsed / 7;
    const i = Math.floor(t) % this.palette.length;
    const f = Math.max(0, Math.min(1, ((t % 1) - 0.7) / 0.3));
    this.glowColor.copy(this.palette[i]).lerp(this.palette[(i + 1) % this.palette.length], f);
    this.led.emissive.copy(this.glowColor);
    this.frame.emissive.copy(this.glowColor);
    this.glass.emissive.copy(this.glowColor);
    this.led.emissiveIntensity = 3.2 * night;
    this.frame.emissiveIntensity = 0.55 * night;
    this.glass.emissiveIntensity = 0.1 * night;
  }

  public dispose(): void {
    this.group.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    for (const m of [this.glass, this.frame, this.led, this.tile, this.inner]) m.dispose();
  }
}
