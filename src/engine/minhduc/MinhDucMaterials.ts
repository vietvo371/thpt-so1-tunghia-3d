import * as THREE from 'three';

export interface MinhDucMaterialBank {
  // Golden Pagoda Exterior & Monastic Quadrangle (Chính Điện)
  goldRoofTile: THREE.MeshStandardMaterial;
  goldRidge: THREE.MeshStandardMaterial;
  goldWall: THREE.MeshStandardMaterial;
  goldColumn: THREE.MeshStandardMaterial;
  crimsonBracket: THREE.MeshStandardMaterial;
  celadonCeiling: THREE.MeshStandardMaterial;
  mahoganyDoor: THREE.MeshStandardMaterial;
  ashlarPodium: THREE.MeshStandardMaterial;
  terracePaver: THREE.MeshStandardMaterial;
  plazaGravel: THREE.MeshStandardMaterial;
  lateriteRim: THREE.MeshStandardMaterial;
  turquoiseTrim: THREE.MeshStandardMaterial;
  turquoiseRunner: THREE.MeshStandardMaterial;
  marbleBalustrade: THREE.MeshStandardMaterial;
  nightLedGold: THREE.MeshStandardMaterial;
  nightLedWhite: THREE.MeshStandardMaterial;

  // 125m Tượng Phật Bà Quan Thế Âm (2026 Finished Pure Snow-White)
  statueWhite: THREE.MeshStandardMaterial;
  statueLotusGrey: THREE.MeshStandardMaterial;
  pewterVase: THREE.MeshStandardMaterial;
  urnaRed: THREE.MeshStandardMaterial;
  statueWindowDark: THREE.MeshStandardMaterial;

  // Đại Hùng Bảo Điện & Tiền Sảnh Walkable Interiors
  buddhaSkin: THREE.MeshStandardMaterial;
  robeCrimson: THREE.MeshStandardMaterial;
  robeSaffron: THREE.MeshStandardMaterial;
  robePlum: THREE.MeshStandardMaterial;
  lotusIvory: THREE.MeshStandardMaterial;
  muralThousandBuddha: THREE.MeshStandardMaterial;
  skyCeiling: THREE.MeshStandardMaterial;
  tienSanhCeiling: THREE.MeshStandardMaterial;
  basReliefAtlas: THREE.MeshStandardMaterial;
  crimsonCarpet: THREE.MeshStandardMaterial;
  altarWood: THREE.MeshStandardMaterial;
  jewelTeal: THREE.MeshStandardMaterial;
  jewelViolet: THREE.MeshStandardMaterial;
  jewelEmerald: THREE.MeshStandardMaterial;
  jewelCopper: THREE.MeshStandardMaterial;
  jewelGold: THREE.MeshStandardMaterial;

  // Exact Temple Plaques, Banners & Flags
  signChuaMinhDuc: THREE.MeshStandardMaterial;
  signDaiHungBaoDien: THREE.MeshStandardMaterial;
  signRidgeCrest: THREE.MeshStandardMaterial;
  signThienMaSon: THREE.MeshStandardMaterial;
  signCungDuong: THREE.MeshStandardMaterial;
  buddhistFlags: THREE.MeshStandardMaterial;

  // Núi Thiên Mã, Sông Trà Khúc, Cầu Cổ Lũy, Biển Đông & Gardens
  mountainForest: THREE.MeshStandardMaterial;
  riverWater: THREE.MeshPhysicalMaterial;
  seaWater: THREE.MeshPhysicalMaterial;
  sandbar: THREE.MeshStandardMaterial;
  bridgeWhite: THREE.MeshStandardMaterial;
  bridgeRedCable: THREE.MeshStandardMaterial;
  bridgeAsphalt: THREE.MeshStandardMaterial;
  bridgeTerracotta: THREE.MeshStandardMaterial;
  pineFoliage: THREE.MeshStandardMaterial;
  bodhiFoliage: THREE.MeshStandardMaterial;
  lotusLeafGreen: THREE.MeshStandardMaterial;
  lotusBudPink: THREE.MeshStandardMaterial;
  bronzeIncense: THREE.MeshStandardMaterial;
  bougainvillea: THREE.MeshStandardMaterial;
  millstoneGrey: THREE.MeshStandardMaterial;
  incenseSmoke: THREE.MeshBasicMaterial;

  // Dynamic Night Illumination & Water Ripple Driver
  setNightGlow: (factor: number) => void;
  update?: (elapsed: number) => void;
}

// =========================================================================
// DETERMINISTIC RNG, CANVAS & SOBEL NORMAL MAP HELPERS
// =========================================================================
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function finalizeColorTex(c: HTMLCanvasElement, rx = 1, ry = 1, clamp = false): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function finalizeDataTex(c: HTMLCanvasElement, rx = 1, ry = 1, clamp = false): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function heightToNormalMap(
  heightCanvas: HTMLCanvasElement,
  strength: number,
  rx = 1,
  ry = 1,
  clamp = false
): THREE.CanvasTexture {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const src = heightCanvas.getContext('2d')!.getImageData(0, 0, w, h).data;
  const [outC, outCtx] = makeCanvas(w, h);
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x: number, y: number): number => {
    const wx = clamp ? Math.max(0, Math.min(w - 1, x)) : ((x % w) + w) % w;
    const wy = clamp ? Math.max(0, Math.min(h - 1, y)) : ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.hypot(dx, dy, dz);

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  outCtx.putImageData(outImg, 0, 0);
  return finalizeDataTex(outC, rx, ry, clamp);
}

// =========================================================================
// PROCEDURAL PBR MATERIAL GENERATORS (CHÙA MINH ĐỨC 2026 PHOTO PALETTE)
// =========================================================================

function makeGoldRoofTileMat(): THREE.MeshStandardMaterial {
  const S = 512;
  const rng = mulberry32(202601);
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);

  ctx.fillStyle = '#b48212';
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#242424';
  hctx.fillRect(0, 0, S, S);

  const cols = 12;
  const rows = 10;
  const tw = S / cols;
  const th = S / rows;

  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const x = col * tw;
      const y = r * th;
      const v = Math.round((rng() - 0.5) * 20);
      const cr = Math.min(252, Math.max(200, 232 + v));
      const cg = Math.min(208, Math.max(150, 184 + Math.round(v * 0.85)));
      const cb = Math.min(82, Math.max(24, 42 + Math.round(v * 0.4)));

      const tg = ctx.createLinearGradient(x, y, x + tw, y);
      tg.addColorStop(0, `rgb(${cr - 42},${cg - 36},${cb - 12})`);
      tg.addColorStop(0.36, `rgb(${Math.min(255, cr + 18)},${Math.min(235, cg + 16)},${cb + 22})`);
      tg.addColorStop(0.72, `rgb(${cr},${cg},${cb})`);
      tg.addColorStop(1, `rgb(${cr - 48},${cg - 42},${cb - 14})`);
      ctx.fillStyle = tg;
      ctx.fillRect(x + 1, y + 1, tw - 2, th - 2);

      // Glazed barrel tile lip shadow
      ctx.fillStyle = 'rgba(72,44,6,0.48)';
      ctx.fillRect(x, y + th - 5, tw, 5);
      // Warm glazed highlight
      ctx.fillStyle = 'rgba(255,248,210,0.22)';
      ctx.fillRect(x + tw * 0.28, y + 3, tw * 0.24, th - 10);

      const hg = hctx.createLinearGradient(x, y, x + tw, y);
      hg.addColorStop(0, '#2a2a2a');
      hg.addColorStop(0.5, '#f0f0f0');
      hg.addColorStop(1, '#2a2a2a');
      hctx.fillStyle = hg;
      hctx.fillRect(x + 1, y + 1, tw - 2, th - 5);
    }
  }

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 5, 3),
    normalMap: heightToNormalMap(hc, 2.4, 5, 3),
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.34,
    metalness: 0.18
  });
}

function makeStuccoMat(
  hex: string,
  seed: number,
  roughness: number,
  rx = 2,
  ry = 2,
  metalness = 0.02
): THREE.MeshStandardMaterial {
  const S = 256;
  const rng = mulberry32(seed);
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);

  ctx.fillStyle = hex;
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, S, S);

  for (let i = 0; i < 45; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const rad = 18 + rng() * 52;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, rng() > 0.5 ? 'rgba(255,250,235,0.06)' : 'rgba(42,32,20,0.06)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let i = 0; i < 4500; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const v = rng();
    ctx.fillStyle = v > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(30,24,18,0.045)';
    ctx.fillRect(x, y, 2, 2);
    const hv = Math.round(112 + v * 32);
    hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hctx.fillRect(x, y, 2, 2);
  }

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, rx, ry),
    normalMap: heightToNormalMap(hc, 1.3, rx, ry),
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughness,
    metalness
  });
}

function makeAshlarPodiumMat(): THREE.MeshStandardMaterial {
  const S = 512;
  const rng = mulberry32(301);
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);

  ctx.fillStyle = '#5c6064';
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#282828';
  hctx.fillRect(0, 0, S, S);

  const rows = 8;
  const cols = 4;
  const bh = S / rows;
  const bw = S / cols;

  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (bw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * bw + off;
      const y = r * bh;
      const shade = Math.round((rng() - 0.5) * 26);
      const base = Math.min(176, Math.max(118, 144 + shade));
      ctx.fillStyle = `rgb(${base},${base + 2},${base + 4})`;
      ctx.fillRect(x + 3, y + 3, bw - 6, bh - 6);
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 4, y + 4, bw - 8, bh - 8);

      hctx.fillStyle = '#d4d4d4';
      hctx.fillRect(x + 3, y + 3, bw - 6, bh - 6);
    }
  }
  for (let i = 0; i < 6000; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(28,30,32,0.07)';
    ctx.fillRect(rng() * S, rng() * S, 2, 2);
  }

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 8, 2),
    normalMap: heightToNormalMap(hc, 2.0, 8, 2),
    normalScale: new THREE.Vector2(0.72, 0.72),
    roughness: 0.84,
    metalness: 0.03
  });
}

/** Seamless natural pale blue-grey crushed-granite plaza (`Quảng Trường Đại Bi`) with zero grid seams! */
function makeSeamlessCrushedGraniteMat(baseHex: string, seed: number, rx: number, ry: number): THREE.MeshStandardMaterial {
  const S = 512;
  const rng = mulberry32(seed);
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, S, S);

  // Tileable wrapped soft tonal mineral clouds (periodic across all 4 edges -> 0 seams!)
  for (let i = 0; i < 64; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const rad = 28 + rng() * 78;
    const bright = rng() > 0.48;
    for (const wx of [-S, 0, S]) {
      for (const wy of [-S, 0, S]) {
        const px = x + wx;
        const py = y + wy;
        if (px + rad < 0 || px - rad > S || py + rad < 0 || py - rad > S) continue;
        const g = ctx.createRadialGradient(px, py, 2, px, py, rad);
        g.addColorStop(0, bright ? 'rgba(240,244,248,0.055)' : 'rgba(62,70,78,0.055)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(px - rad, py - rad, rad * 2, rad * 2);
      }
    }
  }

  // Fine crushed-granite aggregate micro-grain & subtle height variation
  for (let i = 0; i < 14000; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const sz = 1 + rng() * 2.1;
    const t = rng();
    ctx.fillStyle =
      t < 0.34
        ? 'rgba(54,60,68,0.11)'
        : t < 0.7
          ? 'rgba(246,249,252,0.10)'
          : 'rgba(138,146,154,0.09)';
    ctx.fillRect(x, y, sz, sz);
    const hv = Math.round(112 + t * 34);
    hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hctx.fillRect(x, y, sz, sz);
  }

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, rx, ry),
    normalMap: heightToNormalMap(hc, 1.15, rx, ry),
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughness: 0.88,
    metalness: 0.02
  });
}

function makeGraniteSlabMat(baseHex: string, grid: number, seed: number, rx: number, ry: number, roughness: number): THREE.MeshStandardMaterial {
  const S = 512;
  const rng = mulberry32(seed);
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);
  ctx.fillStyle = '#75787a';
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#404040';
  hctx.fillRect(0, 0, S, S);

  const col = new THREE.Color(baseHex);
  const br = Math.round(col.r * 255);
  const bg = Math.round(col.g * 255);
  const bb = Math.round(col.b * 255);
  const step = S / grid;

  for (let gx = 0; gx < grid; gx++) {
    for (let gy = 0; gy < grid; gy++) {
      const x = gx * step;
      const y = gy * step;
      const v = Math.round((rng() - 0.5) * 16);
      ctx.fillStyle = `rgb(${Math.min(255, Math.max(0, br + v))},${Math.min(255, Math.max(0, bg + v))},${Math.min(255, Math.max(0, bb + v))})`;
      ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
      hctx.fillStyle = '#d4d4d4';
      hctx.fillRect(x + 2, y + 2, step - 4, step - 4);
    }
  }
  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle = rng() > 0.48 ? 'rgba(255,255,255,0.08)' : 'rgba(34,36,40,0.09)';
    ctx.fillRect(rng() * S, rng() * S, 2, 2);
  }
  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, rx, ry),
    normalMap: heightToNormalMap(hc, 1.5, rx, ry),
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness,
    metalness: 0.04
  });
}

function makeMahoganyDoorMat(): THREE.MeshStandardMaterial {
  const S = 512;
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);

  ctx.fillStyle = '#4a251c';
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#606060';
  hctx.fillRect(0, 0, S, S);

  // Outer carved door frame
  ctx.strokeStyle = '#6d3929';
  ctx.lineWidth = 22;
  ctx.strokeRect(14, 14, S - 28, S - 28);
  hctx.strokeStyle = '#e0e0e0';
  hctx.lineWidth = 22;
  hctx.strokeRect(14, 14, S - 28, S - 28);

  // Upper traditional chữ Vạn (swastika-fret) lattice
  ctx.strokeStyle = '#d9a72a';
  ctx.lineWidth = 6;
  hctx.strokeStyle = '#ececec';
  hctx.lineWidth = 7;
  const cell = 64;
  for (let x = 44; x < S - 64; x += cell) {
    for (let y = 44; y < 320; y += cell) {
      for (const target of [ctx, hctx]) {
        target.strokeRect(x, y, cell - 8, cell - 8);
        target.beginPath();
        target.moveTo(x + (cell - 8) * 0.5, y + 6);
        target.lineTo(x + (cell - 8) * 0.5, y + cell - 14);
        target.moveTo(x + 6, y + (cell - 8) * 0.5);
        target.lineTo(x + cell - 14, y + (cell - 8) * 0.5);
        target.stroke();
      }
    }
  }

  // Lower carved gilded lotus panel
  ctx.fillStyle = '#3b1c15';
  ctx.fillRect(42, 344, S - 84, 126);
  ctx.strokeStyle = '#e5b526';
  ctx.lineWidth = 5;
  ctx.strokeRect(42, 344, S - 84, 126);
  ctx.fillStyle = '#d9a72a';
  ctx.beginPath();
  ctx.arc(S * 0.5, 407, 34, 0, Math.PI * 2);
  ctx.fill();

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    normalMap: heightToNormalMap(hc, 2.1, 1, 1, true),
    normalScale: new THREE.Vector2(0.78, 0.78),
    roughness: 0.42,
    metalness: 0.14
  });
}

function makeCrimsonBracketMat(): THREE.MeshStandardMaterial {
  const S = 256;
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);
  ctx.fillStyle = '#b82026';
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, S, S);

  // Gold key-fret (chữ Triện) temple beam filigree
  ctx.strokeStyle = '#e8be3a';
  ctx.lineWidth = 6;
  hctx.strokeStyle = '#e8e8e8';
  hctx.lineWidth = 6;
  for (let x = 0; x < S; x += 64) {
    for (const target of [ctx, hctx]) {
      target.strokeRect(x + 8, 18, 48, 48);
      target.strokeRect(x + 18, 28, 28, 28);
      target.strokeRect(x + 8, S - 66, 48, 48);
    }
  }
  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 4, 1),
    normalMap: heightToNormalMap(hc, 1.8, 4, 1),
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughness: 0.46,
    metalness: 0.12
  });
}

function makeRobeBrocadeMat(baseHex: string, seed: number): THREE.MeshStandardMaterial {
  const S = 256;
  const rng = mulberry32(seed);
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, S, S);

  // Soft diagonal drapery folds
  for (let y = 0; y < S; y++) {
    const f = Math.sin((y / S) * Math.PI * 12);
    ctx.fillStyle = f >= 0 ? `rgba(255,235,190,${f * 0.08})` : `rgba(20,5,5,${-f * 0.16})`;
    ctx.fillRect(0, y, S, 1);
    const hv = Math.round(128 + f * 52);
    hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hctx.fillRect(0, y, S, 1);
  }
  // Delicate gold lotus/cloud embroidery motifs
  ctx.strokeStyle = 'rgba(245,205,72,0.34)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 28; i++) {
    const x = rng() * S;
    const y = rng() * S;
    ctx.beginPath();
    ctx.arc(x, y, 10 + rng() * 8, 0, Math.PI * 2);
    ctx.stroke();
  }
  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 3, 3),
    normalMap: heightToNormalMap(hc, 1.4, 3, 3),
    normalScale: new THREE.Vector2(0.5, 0.5),
    roughness: 0.62,
    metalness: 0.1
  });
}

function makeMuralThousandBuddhaMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(1024, 512);
  // Warm radiant amber-gold sanctuary sky gradient matching vnn2026_13.jpg!
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#f7e58c');
  g.addColorStop(0.35, '#ebc854');
  g.addColorStop(1, '#d69e24');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 512);

  // Soft sunlit halo clouds
  const rng = mulberry32(2100);
  for (let i = 0; i < 38; i++) {
    const x = rng() * 1024;
    const y = rng() * 440;
    const r = 40 + rng() * 90;
    const cg = ctx.createRadialGradient(x, y, 4, x, y, r);
    cg.addColorStop(0, 'rgba(255,252,226,0.38)');
    cg.addColorStop(1, 'rgba(255,252,226,0)');
    ctx.fillStyle = cg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Rows of miniature glowing Thousand Buddhas floating in clouds
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 18; col++) {
      const x = 28 + col * 56 + (row % 2) * 24;
      const y = 44 + row * 78;
      // Halo disc
      ctx.fillStyle = 'rgba(255,248,195,0.45)';
      ctx.beginPath();
      ctx.arc(x, y, 16, 0, Math.PI * 2);
      ctx.fill();
      // Seated miniature golden Buddha silhouette
      ctx.fillStyle = 'rgba(182,118,22,0.58)';
      ctx.beginPath();
      ctx.arc(x, y - 5, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(x, y + 8, 12, 8, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(x - 12, y + 8, 24, 5);
    }
  }

  const tex = finalizeColorTex(c, 1, 1, true);
  return new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: new THREE.Color(0xffe194),
    emissiveIntensity: 0.18,
    roughness: 0.54
  });
}

function makeSkyCeilingMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(512, 512);
  const g = ctx.createLinearGradient(0, 0, 512, 512);
  g.addColorStop(0, '#4e8cf9');
  g.addColorStop(0.5, '#72aafb');
  g.addColorStop(1, '#5894f6');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  const rng = mulberry32(4840);
  for (let i = 0; i < 48; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const rx = 28 + rng() * 68;
    const ry = 18 + rng() * 44;
    const cg = ctx.createRadialGradient(x, y, 4, x, y, rx);
    cg.addColorStop(0, 'rgba(244,249,255,0.72)');
    cg.addColorStop(0.55, 'rgba(220,234,250,0.36)');
    cg.addColorStop(1, 'rgba(220,234,250,0)');
    ctx.fillStyle = cg;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = finalizeColorTex(c, 2, 2);
  return new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: new THREE.Color(0xdce8fa),
    emissiveIntensity: 0.22,
    roughness: 0.8
  });
}

/** Iconic Tiền Sảnh cobalt-blue, burnt-gold & turquoise coffered dragon-and-lotus ceiling (yt2026_tiensanh_ceiling_dragon_lotus.jpg) */
function makeTienSanhCeilingMat(): THREE.MeshStandardMaterial {
  const S = 512;
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);

  // Burnt-gold coffer base
  ctx.fillStyle = '#c87e1c';
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#707070';
  hctx.fillRect(0, 0, S, S);

  // Outer crimson/gold/turquoise coffered beam borders
  ctx.strokeStyle = '#9e1c1c';
  ctx.lineWidth = 34;
  ctx.strokeRect(17, 17, S - 34, S - 34);
  ctx.strokeStyle = '#288e8c';
  ctx.lineWidth = 14;
  ctx.strokeRect(42, 42, S - 84, S - 84);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 6;
  ctx.strokeRect(52, 52, S - 104, S - 104);

  hctx.strokeStyle = '#f0f0f0';
  hctx.lineWidth = 36;
  hctx.strokeRect(18, 18, S - 36, S - 36);

  // Inner cobalt-blue sky ring & golden lotus medallion
  ctx.fillStyle = '#274eab';
  ctx.fillRect(62, 62, S - 124, S - 124);
  ctx.fillStyle = '#c87e1c';
  ctx.fillRect(88, 88, S - 176, S - 176);

  // Central golden-turquoise lotus rosette
  const cx = S * 0.5;
  const cy = S * 0.5;
  ctx.fillStyle = '#288e8c';
  ctx.beginPath();
  ctx.arc(cx, cy, 86, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 6;
  ctx.stroke();

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * 48, cy + Math.sin(a) * 48);
    ctx.rotate(a);
    ctx.fillStyle = i % 2 === 0 ? '#f6d248' : '#38b2ac';
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    hctx.fillStyle = '#ececec';
    hctx.beginPath();
    hctx.arc(cx + Math.cos(a) * 48, cy + Math.sin(a) * 48, 16, 0, Math.PI * 2);
    hctx.fill();
  }
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(cx, cy, 22, 0, Math.PI * 2);
  ctx.fill();

  // 4 corner blue-backed Dharma Wheels
  for (const [wx, wy] of [
    [122, 122],
    [390, 122],
    [122, 390],
    [390, 390]
  ] as const) {
    ctx.fillStyle = '#1e40af';
    ctx.beginPath();
    ctx.arc(wx, wy, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 4;
    ctx.stroke();
    for (let s = 0; s < 8; s++) {
      const sa = (s / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.lineTo(wx + Math.cos(sa) * 28, wy + Math.sin(sa) * 28);
      ctx.stroke();
    }
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(wx, wy, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 5, 2),
    normalMap: heightToNormalMap(hc, 2.0, 5, 2),
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.36,
    metalness: 0.34
  });
}

function makeBasReliefAtlasMat(): THREE.MeshStandardMaterial {
  const S = 512;
  const rng = mulberry32(6464);
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);

  ctx.fillStyle = '#c89b3c';
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#e0e0e0';
  hctx.fillRect(0, 0, S, S);

  // 2×2 polychrome Jataka narrative relief panels per tile
  const palettes = [
    ['#68a7d6', '#3d7c47', '#d99a26', '#b83227'],
    ['#d4a84f', '#2f6f58', '#8c3a2b', '#e2d2b4'],
    ['#5494b8', '#4d823b', '#c67d2a', '#d8a690'],
    ['#75a89c', '#3b6a4e', '#c85038', '#e8c456']
  ];
  for (let gy = 0; gy < 2; gy++) {
    for (let gx = 0; gx < 2; gx++) {
      const x = gx * 256 + 14;
      const y = gy * 256 + 14;
      const w = 228;
      const h = 228;
      const pal = palettes[gy * 2 + gx];

      // Sky & hills background
      ctx.fillStyle = pal[0];
      ctx.fillRect(x, y, w, h * 0.56);
      ctx.fillStyle = pal[1];
      ctx.fillRect(x, y + h * 0.54, w, h * 0.46);
      hctx.fillStyle = '#606060';
      hctx.fillRect(x, y, w, h);

      // Molded narrative pagoda, Bodhi tree & serene Buddha figures
      ctx.fillStyle = pal[2];
      ctx.beginPath();
      ctx.arc(x + w * 0.5, y + h * 0.46, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal[3];
      ctx.beginPath();
      ctx.ellipse(x + w * 0.5, y + h * 0.68, 42, 34, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#e6b89c';
      ctx.beginPath();
      ctx.arc(x + w * 0.5, y + h * 0.44, 15, 0, Math.PI * 2);
      ctx.fill();

      // Side disciples & carved foliage clouds
      for (let k = 0; k < 5; k++) {
        const sx = x + 26 + k * 44;
        const sy = y + h * 0.72 + (rng() - 0.5) * 14;
        ctx.fillStyle = k % 2 === 0 ? '#d97706' : '#991b1b';
        ctx.beginPath();
        ctx.arc(sx, sy, 12, 0, Math.PI * 2);
        ctx.fill();
        hctx.fillStyle = '#d4d4d4';
        hctx.beginPath();
        hctx.arc(sx, sy, 14, 0, Math.PI * 2);
        hctx.fill();
      }
      ctx.strokeStyle = '#8b5e1a';
      ctx.lineWidth = 6;
      ctx.strokeRect(x, y, w, h);
    }
  }

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    normalMap: heightToNormalMap(hc, 2.0, 1, 1, true),
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.58,
    metalness: 0.1
  });
}

function makeCrimsonCarpetMat(): THREE.MeshStandardMaterial {
  const S = 512;
  const rng = mulberry32(9911);
  const [c, ctx] = makeCanvas(S, S);
  ctx.fillStyle = '#a32818';
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 8000; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,205,175,0.045)' : 'rgba(56,8,6,0.08)';
    ctx.fillRect(rng() * S, rng() * S, 2, 2);
  }
  ctx.strokeStyle = 'rgba(235,190,72,0.34)';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, S - 36, S - 36);
  ctx.beginPath();
  ctx.arc(256, 256, 62, 0, Math.PI * 2);
  ctx.stroke();

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 8, 7),
    roughness: 0.88,
    metalness: 0.02
  });
}

function makeAltarWoodMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(512, 256);
  const [hc, hctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#501b16';
  ctx.fillRect(0, 0, 512, 256);
  hctx.fillStyle = '#606060';
  hctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = '#dfb23b';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 492, 236);
  hctx.strokeStyle = '#ececec';
  hctx.lineWidth = 8;
  hctx.strokeRect(10, 10, 492, 236);

  // 4 carved gilded Dharma-wheel & lotus panels matching vnn2026_13.jpg!
  for (let i = 0; i < 4; i++) {
    const x = 28 + i * 116;
    ctx.strokeStyle = '#dfb23b';
    ctx.lineWidth = 4;
    ctx.strokeRect(x, 34, 100, 188);
    hctx.strokeRect(x, 34, 100, 188);
    const cx = x + 50;
    const cy = 128;
    ctx.beginPath();
    ctx.arc(cx, cy, 30, 0, Math.PI * 2);
    ctx.stroke();
    for (let s = 0; s < 8; s++) {
      const a = (s / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * 30, cy + Math.sin(a) * 30);
      ctx.stroke();
    }
  }
  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    normalMap: heightToNormalMap(hc, 1.8, 1, 1, true),
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughness: 0.34,
    metalness: 0.22
  });
}

function makePlaqueMat(
  text: string,
  bgHex: string,
  fgHex: string,
  borderHex: string,
  w = 768,
  h = 192,
  fontSize = 64
): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(w, h);
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.lineWidth = 3;
  ctx.strokeRect(22, 22, w - 44, h - 44);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = fgHex;
  ctx.shadowColor = 'rgba(0,0,0,0.4)';
  ctx.shadowBlur = 4;
  ctx.font = `900 ${fontSize}px "Be Vietnam Pro", system-ui, serif`;
  ctx.fillText(text, w * 0.5, h * 0.52, w - 76);

  const tex = finalizeColorTex(c, 1, 1, true);
  return new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: new THREE.Color(0xffe8a3),
    emissiveIntensity: 0.08,
    roughness: 0.36,
    metalness: 0.16
  });
}

function makeBuddhistFlagsMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(512, 256);
  const stripes = ['#1d4ed8', '#facc15', '#dc2626', '#f8fafc', '#f97316'];
  const sw = 512 / 6;
  stripes.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(i * sw, 0, sw + 1, 256);
  });
  // 6th vertical stripe divided into all 5 colors
  const sh = 256 / 5;
  stripes.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(5 * sw, i * sh, sw + 1, sh + 1);
  });
  const mat = new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    roughness: 0.68,
    side: THREE.DoubleSide
  });
  mat.userData.noGTAO = true;
  return mat;
}

function makeWaterNormalTex(rx: number, ry: number): THREE.CanvasTexture {
  const S = 256;
  const [hc, hctx] = makeCanvas(S, S);
  const img = hctx.createImageData(S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = (x / S) * Math.PI * 2;
      const v = (y / S) * Math.PI * 2;
      const w =
        Math.sin(u * 3 + v * 2) * 0.35 +
        Math.cos(u * 5 - v * 4) * 0.25 +
        Math.sin((u + v) * 7) * 0.2 +
        Math.cos((u - v) * 9) * 0.15;
      const val = Math.round((w * 0.5 + 0.5) * 255);
      const idx = (y * S + x) * 4;
      img.data[idx] = val;
      img.data[idx + 1] = val;
      img.data[idx + 2] = val;
      img.data[idx + 3] = 255;
    }
  }
  hctx.putImageData(img, 0, 0);
  return heightToNormalMap(hc, 2.2, rx, ry);
}

function makeFoliageCutoutMat(
  darkHex: string,
  midHex: string,
  sunHex: string,
  seed: number,
  bloomHex?: string
): THREE.MeshStandardMaterial {
  const S = 256;
  const rng = mulberry32(seed);
  const [c, ctx] = makeCanvas(S, S);
  ctx.clearRect(0, 0, S, S);

  for (let i = 0; i < 190; i++) {
    const a = rng() * Math.PI * 2;
    const rad = Math.sqrt(rng()) * 104;
    const x = 128 + Math.cos(a) * rad;
    const y = 128 + Math.sin(a) * rad;
    const r = 10 + rng() * 16;
    const t = rng();
    ctx.fillStyle = bloomHex && t > 0.74 ? bloomHex : t > 0.55 ? sunHex : t > 0.22 ? midHex : darkHex;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.62, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = finalizeColorTex(c, 1, 1, true);
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    alphaTest: 0.45,
    roughness: 0.78,
    side: THREE.DoubleSide
  });
  mat.userData.noGTAO = true;
  return mat;
}

function makeLotusLeafMat(): THREE.MeshStandardMaterial {
  const S = 256;
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);
  ctx.fillStyle = '#2d8a4e';
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, S, S);

  const g = ctx.createRadialGradient(128, 128, 6, 128, 128, 128);
  g.addColorStop(0, '#5cc976');
  g.addColorStop(0.55, '#2d8a4e');
  g.addColorStop(1, '#1d5c34');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);

  ctx.strokeStyle = 'rgba(167,243,208,0.45)';
  ctx.lineWidth = 2.5;
  hctx.strokeStyle = '#d4d4d4';
  hctx.lineWidth = 3;
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    for (const target of [ctx, hctx]) {
      target.beginPath();
      target.moveTo(128, 128);
      target.lineTo(128 + Math.cos(a) * 126, 128 + Math.sin(a) * 126);
      target.stroke();
    }
  }
  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    normalMap: heightToNormalMap(hc, 1.4, 1, 1, true),
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.56,
    side: THREE.DoubleSide
  });
}

function makeLotusBudPinkMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(256, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#db2777');
  g.addColorStop(0.45, '#f472b6');
  g.addColorStop(1, '#fdf2f8');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    roughness: 0.42,
    side: THREE.DoubleSide
  });
}

function makeBridgeAsphaltMat(): THREE.MeshStandardMaterial {
  const S = 256;
  const rng = mulberry32(7701);
  const [c, ctx] = makeCanvas(S, S);
  ctx.fillStyle = '#43484e';
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 4000; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(10,12,14,0.08)';
    ctx.fillRect(rng() * S, rng() * S, 2, 2);
  }
  ctx.fillStyle = '#facc15';
  ctx.fillRect(122, 0, 4, S);
  ctx.fillRect(130, 0, 4, S);
  ctx.fillStyle = 'rgba(248,250,252,0.75)';
  ctx.fillRect(16, 0, 5, S);
  ctx.fillRect(S - 21, 0, 5, S);

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 24),
    roughness: 0.84
  });
}

function makeIncenseSmokeMat(): THREE.MeshBasicMaterial {
  const [c, ctx] = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  g.addColorStop(0, 'rgba(245,248,252,0.52)');
  g.addColorStop(0.55, 'rgba(226,232,240,0.2)');
  g.addColorStop(1, 'rgba(226,232,240,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const mat = new THREE.MeshBasicMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  mat.userData.noGTAO = true;
  return mat;
}

// =========================================================================
// MAIN FACTORY & CLEAN DISPOSE
// =========================================================================
export function createMinhDucMaterials(): MinhDucMaterialBank {
  const nightLedGold = new THREE.MeshStandardMaterial({
    color: 0xffd166,
    emissive: new THREE.Color(0xffbe42),
    emissiveIntensity: 0.25,
    roughness: 0.24
  });

  const nightLedWhite = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: new THREE.Color(0xe6f2ff),
    emissiveIntensity: 0.22,
    roughness: 0.2
  });

  const riverNormal = makeWaterNormalTex(24, 18);
  const riverWater = new THREE.MeshPhysicalMaterial({
    color: 0x4b8499,
    roughness: 0.14,
    metalness: 0.08,
    ior: 1.333,
    clearcoat: 0.9,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.9,
    normalMap: riverNormal,
    normalScale: new THREE.Vector2(0.35, 0.35),
    envMapIntensity: 1.75
  });
  riverWater.userData.noGTAO = true;

  const seaNormal = makeWaterNormalTex(36, 36);
  const seaWater = new THREE.MeshPhysicalMaterial({
    color: 0x1e6f8c,
    roughness: 0.16,
    metalness: 0.1,
    ior: 1.333,
    clearcoat: 0.85,
    clearcoatRoughness: 0.1,
    normalMap: seaNormal,
    normalScale: new THREE.Vector2(0.32, 0.32),
    envMapIntensity: 1.85
  });
  seaWater.userData.noGTAO = true;

  const muralThousandBuddha = makeMuralThousandBuddhaMat();
  const signChuaMinhDuc = makePlaqueMat('CHÙA MINH ĐỨC', '#e8c632', '#b81d24', '#a16207', 768, 192, 74);
  const signDaiHungBaoDien = makePlaqueMat('ĐẠI HÙNG BẢO ĐIỆN', '#991b1b', '#facc15', '#f59e0b', 768, 192, 62);
  const signRidgeCrest = makePlaqueMat('明德禪寺', '#e8c632', '#b81d24', '#92400e', 512, 160, 78);
  const signThienMaSon = makePlaqueMat('THIÊN MÃ SƠN', '#767a7e', '#f8fafc', '#94a3b8', 768, 160, 68);
  const signCungDuong = makePlaqueMat('CÚNG DƯỜNG TAM BẢO', '#501b16', '#facc15', '#dfb23b', 512, 112, 34);

  const bank: MinhDucMaterialBank = {
    // Exterior Pagoda & Quadrangle
    goldRoofTile: makeGoldRoofTileMat(),
    goldRidge: new THREE.MeshStandardMaterial({ color: 0xd9a72a, roughness: 0.28, metalness: 0.65 }),
    goldWall: makeStuccoMat('#e29c1e', 101, 0.78, 3, 2),
    goldColumn: new THREE.MeshStandardMaterial({ color: 0xbb9d4c, roughness: 0.28, metalness: 0.58 }),
    crimsonBracket: makeCrimsonBracketMat(),
    celadonCeiling: makeStuccoMat('#7dc1a8', 105, 0.74, 2, 2),
    mahoganyDoor: makeMahoganyDoorMat(),
    ashlarPodium: makeAshlarPodiumMat(),
    terracePaver: makeGraniteSlabMat('#cfcbc2', 4, 201, 14, 14, 0.66),
    plazaGravel: makeSeamlessCrushedGraniteMat('#aeb6bc', 202, 16, 16),
    lateriteRim: makeStuccoMat('#c98a5b', 203, 0.92, 8, 8),
    turquoiseTrim: new THREE.MeshStandardMaterial({ color: 0x3ea892, roughness: 0.44, metalness: 0.08 }),
    turquoiseRunner: makeStuccoMat('#1bcdc7', 204, 0.78, 1, 6),
    marbleBalustrade: makeStuccoMat('#ecece8', 205, 0.46, 2, 2),
    nightLedGold,
    nightLedWhite,

    // 125m Tượng Phật Bà Quan Thế Âm
    statueWhite: makeStuccoMat('#f0f3f6', 301, 0.66, 3, 6, 0.02),
    statueLotusGrey: makeStuccoMat('#d2d6da', 302, 0.72, 4, 2, 0.03),
    pewterVase: new THREE.MeshStandardMaterial({ color: 0x9da4aa, roughness: 0.24, metalness: 0.78 }),
    urnaRed: new THREE.MeshStandardMaterial({ color: 0xbc1e28, roughness: 0.22, metalness: 0.12 }),
    statueWindowDark: new THREE.MeshStandardMaterial({ color: 0x1a2129, roughness: 0.45, metalness: 0.15 }),

    // Đại Hùng Bảo Điện & Tiền Sảnh Interiors
    buddhaSkin: new THREE.MeshStandardMaterial({ color: 0xdda88e, roughness: 0.48, metalness: 0.03 }),
    robeCrimson: makeRobeBrocadeMat('#b1432c', 401),
    robeSaffron: makeRobeBrocadeMat('#b73f1b', 402),
    robePlum: makeRobeBrocadeMat('#62364b', 403),
    lotusIvory: makeStuccoMat('#f0ebe1', 404, 0.42, 2, 2, 0.05),
    muralThousandBuddha,
    skyCeiling: makeSkyCeilingMat(),
    tienSanhCeiling: makeTienSanhCeilingMat(),
    basReliefAtlas: makeBasReliefAtlasMat(),
    crimsonCarpet: makeCrimsonCarpetMat(),
    altarWood: makeAltarWoodMat(),
    jewelTeal: new THREE.MeshStandardMaterial({ color: 0x125368, roughness: 0.28, metalness: 0.56 }),
    jewelViolet: new THREE.MeshStandardMaterial({ color: 0x575cab, roughness: 0.28, metalness: 0.54 }),
    jewelEmerald: new THREE.MeshStandardMaterial({ color: 0x2b7a58, roughness: 0.28, metalness: 0.54 }),
    jewelCopper: new THREE.MeshStandardMaterial({ color: 0xc8533e, roughness: 0.28, metalness: 0.58 }),
    jewelGold: new THREE.MeshStandardMaterial({ color: 0xddb358, roughness: 0.22, metalness: 0.78 }),

    // Exact Temple Signage & Flags
    signChuaMinhDuc,
    signDaiHungBaoDien,
    signRidgeCrest,
    signThienMaSon,
    signCungDuong,
    buddhistFlags: makeBuddhistFlagsMat(),

    // Núi Thiên Mã, Sông Trà Khúc, Cầu Cổ Lũy, Biển Đông & Gardens
    mountainForest: makeStuccoMat('#3c6831', 501, 0.94, 18, 18),
    riverWater,
    seaWater,
    sandbar: makeStuccoMat('#d4a476', 502, 0.88, 10, 10),
    bridgeWhite: makeStuccoMat('#e4e7ea', 503, 0.54, 2, 2, 0.06),
    bridgeRedCable: new THREE.MeshStandardMaterial({ color: 0xc62f35, roughness: 0.42, metalness: 0.35 }),
    bridgeAsphalt: makeBridgeAsphaltMat(),
    bridgeTerracotta: makeStuccoMat('#9a5d5c', 504, 0.78, 1, 20),
    pineFoliage: makeFoliageCutoutMat('#21451e', '#2f5f2b', '#4b823c', 601),
    bodhiFoliage: makeFoliageCutoutMat('#245220', '#39762e', '#65a842', 602),
    lotusLeafGreen: makeLotusLeafMat(),
    lotusBudPink: makeLotusBudPinkMat(),
    bronzeIncense: new THREE.MeshStandardMaterial({ color: 0x4a3e2d, roughness: 0.36, metalness: 0.74 }),
    bougainvillea: makeFoliageCutoutMat('#1f441c', '#2d5c26', '#4a7f34', 603, '#db2777'),
    millstoneGrey: makeGraniteSlabMat('#7d8285', 2, 604, 2, 2, 0.88),
    incenseSmoke: makeIncenseSmokeMat(),

    setNightGlow: (factor: number) => {
      const f = Math.max(0, Math.min(1, factor));
      nightLedGold.emissiveIntensity = 0.22 + f * 2.4;
      nightLedWhite.emissiveIntensity = 0.2 + f * 2.2;
      muralThousandBuddha.emissiveIntensity = 0.16 + f * 0.34;
      const signGlow = 0.06 + f * 0.55;
      signChuaMinhDuc.emissiveIntensity = signGlow;
      signDaiHungBaoDien.emissiveIntensity = signGlow + 0.08;
      signRidgeCrest.emissiveIntensity = signGlow + 0.12;
    },
    update: (elapsed: number) => {
      riverNormal.offset.set(elapsed * 0.018, -elapsed * 0.012);
      seaNormal.offset.set(elapsed * 0.012, elapsed * 0.008);
    }
  };

  return bank;
}

export function disposeMinhDucMaterials(bank: MinhDucMaterialBank): void {
  const seenTex = new Set<THREE.Texture>();
  for (const val of Object.values(bank)) {
    if (val instanceof THREE.Material) {
      const m = val as THREE.MeshStandardMaterial;
      for (const tex of [m.map, m.normalMap, m.roughnessMap, m.emissiveMap, m.alphaMap]) {
        if (tex && !seenTex.has(tex)) {
          seenTex.add(tex);
          tex.dispose();
        }
      }
      val.dispose();
    }
  }
}
