import * as THREE from 'three';

export interface QngCityMaterialBank {
  // River, Lake, Terrain & Civic Ground Surfaces
  riverWater: THREE.MeshPhysicalMaterial;
  lakeWater: THREE.MeshPhysicalMaterial;
  sandbar: THREE.MeshStandardMaterial;
  pvdStripedGranite: THREE.MeshStandardMaterial;
  asphaltRoad: THREE.MeshStandardMaterial;
  sidewalkPaver: THREE.MeshStandardMaterial;
  stoneEmbankment: THREE.MeshStandardMaterial;
  cityParkLawn: THREE.MeshStandardMaterial;
  mountainSlope: THREE.MeshStandardMaterial;

  // Công Viên Ba Tơ (Bán Cầu Ánh Sáng) & Night LEDs
  domeGlassBlue: THREE.MeshPhysicalMaterial;
  domeSteelFrame: THREE.MeshStandardMaterial;
  ledCyan: THREE.MeshStandardMaterial;
  ledMagenta: THREE.MeshStandardMaterial;
  ledAmber: THREE.MeshStandardMaterial;
  ledWarmWhite: THREE.MeshStandardMaterial;

  // 4 Bridges Crossing Sông Trà Khúc
  bridgeConcrete: THREE.MeshStandardMaterial;
  bridgeSteelDark: THREE.MeshStandardMaterial;
  bridgeRedArch: THREE.MeshStandardMaterial;
  bridgeRailCyan: THREE.MeshStandardMaterial;

  // Modern Civic, Museum, Tank T-59 #377, Commercial & Colonial Skyline
  tthnWhiteConcrete: THREE.MeshStandardMaterial;
  tthnDarkGlass: THREE.MeshPhysicalMaterial;
  museumCreamWall: THREE.MeshStandardMaterial;
  tankOliveSteel: THREE.MeshStandardMaterial;
  tankPlinthCrimson: THREE.MeshStandardMaterial;
  vincomCream: THREE.MeshStandardMaterial;
  vincomRedSign: THREE.MeshStandardMaterial;
  mansardSlate: THREE.MeshStandardMaterial;
  camThanhWhite: THREE.MeshStandardMaterial;
  camThanhBlueSign: THREE.MeshStandardMaterial;
  colonialYellow: THREE.MeshStandardMaterial;
  shophouseAtlas: THREE.MeshStandardMaterial;
  glassWindowLit: THREE.MeshStandardMaterial;

  // Phố Đêm Sông Trà & Authentic Quảng Ngãi Culinary Signage
  foodSignDon: THREE.MeshStandardMaterial;
  foodSignRamBap: THREE.MeshStandardMaterial;
  foodSignMiQuang: THREE.MeshStandardMaterial;
  foodSignCafeBoKe: THREE.MeshStandardMaterial;
  phoDemArchSign: THREE.MeshStandardMaterial;
  ocopStallCanvas: THREE.MeshStandardMaterial;

  // Chùa Thiên Ấn (Tổ đình >300 năm — Tam Quan, Chính Điện, Nhà Tổ, Chuông Thần, Giếng Phật, Tháp Xá Lợi)
  tamQuanYellow: THREE.MeshStandardMaterial;
  tamQuanTerracotta: THREE.MeshStandardMaterial;
  tamQuanCrimson: THREE.MeshStandardMaterial;
  tamQuanCobalt: THREE.MeshStandardMaterial;
  tamQuanPlaque: THREE.MeshStandardMaterial;
  tamQuanCoupletL: THREE.MeshStandardMaterial;
  tamQuanCoupletR: THREE.MeshStandardMaterial;
  nghiMonSlate: THREE.MeshStandardMaterial;
  thienAnWallCream: THREE.MeshStandardMaterial;
  chinhDienRedColumn: THREE.MeshStandardMaterial;
  chinhDienHoanhPhi: THREE.MeshStandardMaterial;
  nhaToHoanhPhi: THREE.MeshStandardMaterial;
  bodhiMuralPink: THREE.MeshStandardMaterial;
  bronzeBellOlive: THREE.MeshStandardMaterial;
  lateriteDaOng: THREE.MeshStandardMaterial;
  mossyStone: THREE.MeshStandardMaterial;
  thapXaLoiTerracotta: THREE.MeshStandardMaterial;
  thapXaLoiSlate: THREE.MeshStandardMaterial;
  dharmaWheelCobalt: THREE.MeshStandardMaterial;
  marbleWhite: THREE.MeshStandardMaterial;

  // Khu Mộ & Nhà Tưởng Niệm Cụ Huỳnh Thúc Kháng
  huynhBurgundyGranite: THREE.MeshStandardMaterial;
  huynhBlackMarble: THREE.MeshStandardMaterial;
  huynhQuoteStele: THREE.MeshStandardMaterial;
  huynhRoofGrey: THREE.MeshStandardMaterial;

  // Shared Flags, Gold, Timber & Tropical Vegetation
  flagRedVN: THREE.MeshStandardMaterial;
  goldLacquer: THREE.MeshStandardMaterial;
  darkTimber: THREE.MeshStandardMaterial;
  leafGreen: THREE.MeshStandardMaterial;
  pineGreen: THREE.MeshStandardMaterial;
  frangipaniBlossom: THREE.MeshStandardMaterial;
  pinkLotus: THREE.MeshStandardMaterial;

  // Dynamic Night Glow & Water/LED Animation Driver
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

function finalizeColorTex(
  c: HTMLCanvasElement,
  rx = 1,
  ry = 1,
  clamp = false
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function finalizeDataTex(
  c: HTMLCanvasElement,
  rx = 1,
  ry = 1,
  clamp = false
): THREE.CanvasTexture {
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

/** Draw periodic edge-wrapped soft clouds so tiled textures never show checkerboard seams. */
function drawWrappedBlobs(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  count: number,
  minR: number,
  maxR: number,
  rng: () => number,
  colorFn: () => string
): void {
  for (let i = 0; i < count; i++) {
    const cx = rng() * w;
    const cy = rng() * h;
    const r = minR + rng() * (maxR - minR);
    const col = colorFn();
    for (let ox = -1; ox <= 1; ox++) {
      for (let oy = -1; oy <= 1; oy++) {
        const px = cx + ox * w;
        const py = cy + oy * h;
        if (px + r < 0 || px - r > w || py + r < 0 || py - r > h) continue;
        const g = ctx.createRadialGradient(px, py, 0, px, py, r);
        g.addColorStop(0, col);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function makePlasterSet(
  baseHex: string,
  darkRgba: string,
  lightRgba: string,
  seed: number,
  rx = 2,
  ry = 2,
  roughness = 0.78,
  metalness = 0.0,
  normalStrength = 0.9
): THREE.MeshStandardMaterial {
  const S = 512;
  const rng = mulberry32(seed);
  const [cC, ctxC] = makeCanvas(S, S);
  const [cH, ctxH] = makeCanvas(S, S);

  ctxC.fillStyle = baseHex;
  ctxC.fillRect(0, 0, S, S);
  ctxH.fillStyle = '#808080';
  ctxH.fillRect(0, 0, S, S);

  drawWrappedBlobs(ctxC, S, S, 85, 22, 80, rng, () =>
    rng() > 0.5 ? darkRgba : lightRgba
  );
  drawWrappedBlobs(ctxH, S, S, 70, 18, 60, rng, () =>
    rng() > 0.5 ? 'rgba(205,205,205,0.22)' : 'rgba(65,65,65,0.22)'
  );

  // Subtle mineral speckles
  for (let i = 0; i < 4200; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const a = 0.03 + rng() * 0.06;
    ctxC.fillStyle = rng() > 0.5 ? `rgba(255,252,240,${a})` : `rgba(20,18,14,${a})`;
    ctxC.fillRect(x, y, 2, 2);
    const hv = rng() > 0.5 ? 168 : 96;
    ctxH.fillStyle = `rgba(${hv},${hv},${hv},0.22)`;
    ctxH.fillRect(x, y, 2, 2);
  }

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(cC, rx, ry),
    normalMap: heightToNormalMap(cH, normalStrength, rx, ry),
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness,
    metalness,
  });
}

function makeWaterNormalCanvas(seed: number, freq: number): HTMLCanvasElement {
  const S = 512;
  const rng = mulberry32(seed);
  const [cH, ctxH] = makeCanvas(S, S);
  ctxH.fillStyle = '#808080';
  ctxH.fillRect(0, 0, S, S);

  // Layered periodic sine wave ripples
  const img = ctxH.getImageData(0, 0, S, S);
  const d = img.data;
  const waves = [
    { kx: freq, ky: 2, ph: rng() * 6.28, amp: 24 },
    { kx: -freq * 2, ky: freq, ph: rng() * 6.28, amp: 16 },
    { kx: freq * 3, ky: -freq * 2, ph: rng() * 6.28, amp: 10 },
    { kx: 3, ky: freq * 4, ph: rng() * 6.28, amp: 12 },
    { kx: -5, ky: -freq * 3, ph: rng() * 6.28, amp: 9 },
  ];
  const tau = Math.PI * 2;
  for (let y = 0; y < S; y++) {
    const ny = y / S;
    for (let x = 0; x < S; x++) {
      const nx = x / S;
      let v = 128;
      for (const wv of waves) {
        v += Math.sin(tau * (wv.kx * nx + wv.ky * ny) + wv.ph) * wv.amp;
      }
      v = Math.max(0, Math.min(255, v));
      const idx = (y * S + x) * 4;
      d[idx] = v;
      d[idx + 1] = v;
      d[idx + 2] = v;
      d[idx + 3] = 255;
    }
  }
  ctxH.putImageData(img, 0, 0);
  return cH;
}

function makeRiverWaterMat(): { mat: THREE.MeshPhysicalMaterial; nTex: THREE.CanvasTexture } {
  const S = 512;
  const rng = mulberry32(7101);
  const [cC, ctxC] = makeCanvas(S, S);
  ctxC.fillStyle = '#5e766b';
  ctxC.fillRect(0, 0, S, S);
  drawWrappedBlobs(ctxC, S, S, 90, 28, 95, rng, () =>
    rng() > 0.45 ? 'rgba(139,145,116,0.28)' : 'rgba(62,92,94,0.32)'
  );
  // Silty river current streaks
  for (let i = 0; i < 160; i++) {
    const y = rng() * S;
    ctxC.strokeStyle =
      rng() > 0.5 ? 'rgba(171,161,142,0.14)' : 'rgba(42,68,72,0.16)';
    ctxC.lineWidth = 2 + rng() * 5;
    ctxC.beginPath();
    ctxC.moveTo(0, y);
    ctxC.bezierCurveTo(
      S * 0.33,
      y + (rng() - 0.5) * 14,
      S * 0.66,
      y + (rng() - 0.5) * 14,
      S,
      y
    );
    ctxC.stroke();
  }
  const nTex = heightToNormalMap(makeWaterNormalCanvas(7102, 6), 1.35, 10, 4);
  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#8b9785'),
    map: finalizeColorTex(cC, 8, 3),
    normalMap: nTex,
    normalScale: new THREE.Vector2(0.32, 0.28),
    roughness: 0.14,
    metalness: 0.22,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.55,
  });
  mat.userData.noGTAO = true;
  return { mat, nTex };
}

function makeLakeWaterMat(): { mat: THREE.MeshPhysicalMaterial; nTex: THREE.CanvasTexture } {
  const S = 256;
  const rng = mulberry32(7109);
  const [cC, ctxC] = makeCanvas(S, S);
  ctxC.fillStyle = '#2e575a';
  ctxC.fillRect(0, 0, S, S);
  drawWrappedBlobs(ctxC, S, S, 45, 16, 52, rng, () =>
    rng() > 0.5 ? 'rgba(84,132,146,0.22)' : 'rgba(26,52,58,0.25)'
  );
  const nTex = heightToNormalMap(makeWaterNormalCanvas(7110, 5), 1.1, 4, 4);
  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#3b6e74'),
    map: finalizeColorTex(cC, 3, 3),
    normalMap: nTex,
    normalScale: new THREE.Vector2(0.24, 0.24),
    roughness: 0.10,
    metalness: 0.24,
    clearcoat: 0.92,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.6,
  });
  mat.userData.noGTAO = true;
  return { mat, nTex };
}

function makePvdStripedGraniteMat(): THREE.MeshStandardMaterial {
  const S = 512;
  const rng = mulberry32(7201);
  const [cC, ctxC] = makeCanvas(S, S);
  const [cH, ctxH] = makeCanvas(S, S);
  const bands = 4;
  const bw = S / bands;

  for (let i = 0; i < bands; i++) {
    const isLight = i % 2 === 0;
    ctxC.fillStyle = isLight ? '#e1e5e8' : '#cfd3d6';
    ctxC.fillRect(0, i * bw, S, bw);
    ctxH.fillStyle = isLight ? '#868686' : '#7e7e7e';
    ctxH.fillRect(0, i * bw, S, bw);

    // Subtle honed granite slab joints across each band (low contrast -> zero moiré!)
    const slabs = 4;
    const sw = S / slabs;
    for (let j = 0; j < slabs; j++) {
      const shade = Math.round((rng() - 0.5) * 6);
      ctxC.fillStyle =
        shade > 0 ? `rgba(255,255,255,${shade / 240})` : `rgba(55,62,70,${-shade / 260})`;
      ctxC.fillRect(j * sw, i * bw, sw, bw);
      ctxC.strokeStyle = 'rgba(165,172,180,0.28)';
      ctxC.lineWidth = 1.5;
      ctxC.strokeRect(j * sw + 1, i * bw + 1, sw - 2, bw - 2);
      ctxH.strokeStyle = '#626262';
      ctxH.lineWidth = 2;
      ctxH.strokeRect(j * sw + 1, i * bw + 1, sw - 2, bw - 2);
    }
    // Delicate bevel seam between alternating granite bands
    ctxC.fillStyle = 'rgba(148,154,162,0.45)';
    ctxC.fillRect(0, i * bw, S, 2);
  }
  for (let i = 0; i < 2400; i++) {
    const x = rng() * S;
    const y = rng() * S;
    ctxC.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(90,96,104,0.05)';
    ctxC.fillRect(x, y, 2, 2);
  }
  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(cC, 4, 4),
    normalMap: heightToNormalMap(cH, 0.55, 4, 4),
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughness: 0.48,
    metalness: 0.05,
  });
}

function makeAsphaltRoadMat(): THREE.MeshStandardMaterial {
  const S = 512;
  const rng = mulberry32(7205);
  const [cC, ctxC] = makeCanvas(S, S);
  const [cH, ctxH] = makeCanvas(S, S);
  ctxC.fillStyle = '#585e66';
  ctxC.fillRect(0, 0, S, S);
  ctxH.fillStyle = '#808080';
  ctxH.fillRect(0, 0, S, S);
  drawWrappedBlobs(ctxC, S, S, 70, 24, 72, rng, () =>
    rng() > 0.5 ? 'rgba(116,122,130,0.16)' : 'rgba(48,52,58,0.20)'
  );
  for (let i = 0; i < 7500; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const l = rng() > 0.5 ? 210 : 38;
    ctxC.fillStyle = `rgba(${l},${l},${l},0.16)`;
    ctxC.fillRect(x, y, 2, 2);
    ctxH.fillStyle = rng() > 0.5 ? 'rgba(170,170,170,0.35)' : 'rgba(80,80,80,0.35)';
    ctxH.fillRect(x, y, 2, 2);
  }
  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(cC, 6, 6),
    normalMap: heightToNormalMap(cH, 1.4, 6, 6),
    normalScale: new THREE.Vector2(0.6, 0.6),
    roughness: 0.80,
    metalness: 0.02,
  });
}

function makeSidewalkPaverMat(): THREE.MeshStandardMaterial {
  const S = 512;
  const rng = mulberry32(7211);
  const [cC, ctxC] = makeCanvas(S, S);
  const [cH, ctxH] = makeCanvas(S, S);
  const n = 8;
  const step = S / n;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const alt = (x + y) % 2 === 0;
      const v = (rng() - 0.5) * 14;
      const base = alt ? 196 : 168;
      ctxC.fillStyle = `rgb(${base + v},${base - 6 + v},${base - 14 + v})`;
      ctxC.fillRect(x * step, y * step, step, step);
      ctxH.fillStyle = '#a0a0a0';
      ctxH.fillRect(x * step + 2, y * step + 2, step - 4, step - 4);
      ctxC.strokeStyle = 'rgba(72,68,62,0.55)';
      ctxC.lineWidth = 2;
      ctxC.strokeRect(x * step + 1, y * step + 1, step - 2, step - 2);
      ctxH.strokeStyle = '#303030';
      ctxH.lineWidth = 3;
      ctxH.strokeRect(x * step + 1, y * step + 1, step - 2, step - 2);
    }
  }
  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(cC, 8, 8),
    normalMap: heightToNormalMap(cH, 1.35, 8, 8),
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughness: 0.72,
    metalness: 0.02,
  });
}

function makeStoneCourseMat(
  baseHex: string,
  mortarHex: string,
  rows: number,
  cols: number,
  rx: number,
  ry: number,
  seed: number,
  roughness: number,
  mossTint = false
): THREE.MeshStandardMaterial {
  const S = 512;
  const rng = mulberry32(seed);
  const [cC, ctxC] = makeCanvas(S, S);
  const [cH, ctxH] = makeCanvas(S, S);
  ctxC.fillStyle = mortarHex;
  ctxC.fillRect(0, 0, S, S);
  ctxH.fillStyle = '#383838';
  ctxH.fillRect(0, 0, S, S);

  const rh = S / rows;
  const cw = S / cols;
  const baseCol = new THREE.Color(baseHex);
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const shade = 0.88 + rng() * 0.24;
      const col = baseCol.clone().multiplyScalar(shade);
      const px = c * cw + off + 3;
      const py = r * rh + 3;
      ctxC.fillStyle = `#${col.getHexString()}`;
      ctxC.fillRect(px, py, cw - 6, rh - 6);
      const hv = Math.round(135 + rng() * 65);
      ctxH.fillStyle = `rgb(${hv},${hv},${hv})`;
      ctxH.fillRect(px, py, cw - 6, rh - 6);
    }
  }
  if (mossTint) {
    drawWrappedBlobs(ctxC, S, S, 45, 16, 48, rng, () => 'rgba(72,92,42,0.28)');
  }
  for (let i = 0; i < 3200; i++) {
    const x = rng() * S;
    const y = rng() * S;
    ctxC.fillStyle = rng() > 0.5 ? 'rgba(255,250,240,0.08)' : 'rgba(20,16,12,0.12)';
    ctxC.fillRect(x, y, 3, 3);
  }
  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(cC, rx, ry),
    normalMap: heightToNormalMap(cH, 1.8, rx, ry),
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness,
    metalness: 0.02,
  });
}

function makeLateriteDaOngMat(): THREE.MeshStandardMaterial {
  const S = 512;
  const rng = mulberry32(7331);
  const [cC, ctxC] = makeCanvas(S, S);
  const [cH, ctxH] = makeCanvas(S, S);
  ctxC.fillStyle = '#6e3826';
  ctxC.fillRect(0, 0, S, S);
  ctxH.fillStyle = '#909090';
  ctxH.fillRect(0, 0, S, S);
  // Courses of wedge-cut laterite blocks
  const rows = 8;
  const cols = 5;
  const rh = S / rows;
  const cw = S / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const rr = 104 + Math.round((rng() - 0.5) * 32);
      const gg = 52 + Math.round((rng() - 0.5) * 18);
      const bb = 36 + Math.round((rng() - 0.5) * 14);
      ctxC.fillStyle = `rgb(${rr},${gg},${bb})`;
      ctxC.fillRect(c * cw + off + 3, r * rh + 3, cw - 6, rh - 6);
      ctxC.strokeStyle = '#3d2218';
      ctxC.lineWidth = 3;
      ctxC.strokeRect(c * cw + off + 2, r * rh + 2, cw - 4, rh - 4);
      ctxH.fillStyle = '#404040';
      ctxH.fillRect(c * cw + off, r * rh, cw, 4);
    }
  }
  // Signature porous vesicular pits of Vietnamese đá ong!
  for (let i = 0; i < 1900; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const pr = 1.5 + rng() * 4.5;
    ctxC.fillStyle = 'rgba(34,15,10,0.62)';
    ctxC.beginPath();
    ctxC.ellipse(x, y, pr * 1.2, pr * 0.8, rng() * Math.PI, 0, Math.PI * 2);
    ctxC.fill();
    ctxH.fillStyle = 'rgba(24,24,24,0.85)';
    ctxH.beginPath();
    ctxH.ellipse(x, y, pr * 1.2, pr * 0.8, rng() * Math.PI, 0, Math.PI * 2);
    ctxH.fill();
  }
  // Olive moss clinging to damp crevices
  drawWrappedBlobs(ctxC, S, S, 42, 18, 52, rng, () => 'rgba(82,92,48,0.34)');
  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(cC, 2.5, 2.5),
    normalMap: heightToNormalMap(cH, 2.4, 2.5, 2.5),
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughness: 0.94,
    metalness: 0.0,
  });
}

function makeTerracottaTileMat(
  litHex: string,
  darkHex: string,
  mossy: boolean,
  seed: number,
  rx = 4,
  ry = 3
): THREE.MeshStandardMaterial {
  const S = 512;
  const rng = mulberry32(seed);
  const [cC, ctxC] = makeCanvas(S, S);
  const [cH, ctxH] = makeCanvas(S, S);
  ctxC.fillStyle = darkHex;
  ctxC.fillRect(0, 0, S, S);
  ctxH.fillStyle = '#505050';
  ctxH.fillRect(0, 0, S, S);

  const cols = 12;
  const rows = 10;
  const cw = S / cols;
  const rh = S / rows;
  const base = new THREE.Color(litHex);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const shade = 0.86 + rng() * 0.28;
      const col = base.clone().multiplyScalar(shade);
      const x = c * cw;
      const y = r * rh;
      const grad = ctxC.createLinearGradient(x, 0, x + cw, 0);
      grad.addColorStop(0, darkHex);
      grad.addColorStop(0.5, `#${col.getHexString()}`);
      grad.addColorStop(1, darkHex);
      ctxC.fillStyle = grad;
      ctxC.fillRect(x, y, cw, rh - 2);

      // Curved bottom lip of ngói âm dương barrel tile
      ctxC.fillStyle = 'rgba(28,10,8,0.55)';
      ctxC.beginPath();
      ctxC.arc(x + cw * 0.5, y + rh - 2, cw * 0.48, 0, Math.PI, false);
      ctxC.fill();

      const hGrad = ctxH.createLinearGradient(x, 0, x + cw, 0);
      hGrad.addColorStop(0, '#303030');
      hGrad.addColorStop(0.5, '#eaeaea');
      hGrad.addColorStop(1, '#303030');
      ctxH.fillStyle = hGrad;
      ctxH.fillRect(x, y, cw, rh - 3);
    }
  }
  if (mossy) {
    drawWrappedBlobs(ctxC, S, S, 36, 16, 46, rng, () => 'rgba(93,110,60,0.28)');
  }
  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(cC, rx, ry),
    normalMap: heightToNormalMap(cH, 2.2, rx, ry),
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughness: 0.74,
    metalness: 0.02,
  });
}

function makeMansardSlateMat(): THREE.MeshStandardMaterial {
  const S = 256;
  const rng = mulberry32(7412);
  const [cC, ctxC] = makeCanvas(S, S);
  const [cH, ctxH] = makeCanvas(S, S);
  ctxC.fillStyle = '#363a42';
  ctxC.fillRect(0, 0, S, S);
  ctxH.fillStyle = '#505050';
  ctxH.fillRect(0, 0, S, S);
  const rows = 12;
  const cols = 8;
  const rh = S / rows;
  const cw = S / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const v = 54 + Math.round(rng() * 20);
      ctxC.fillStyle = `rgb(${v},${v + 4},${v + 12})`;
      ctxC.fillRect(c * cw + off + 1, r * rh + 1, cw - 2, rh - 2);
      ctxH.fillStyle = `rgb(${120 + Math.round(rng() * 45)},${120},${120})`;
      ctxH.fillRect(c * cw + off + 1, r * rh + 1, cw - 2, rh - 2);
    }
  }
  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(cC, 4, 3),
    normalMap: heightToNormalMap(cH, 1.4, 4, 3),
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughness: 0.52,
    metalness: 0.14,
  });
}

function makeShophouseAtlasMat(): THREE.MeshStandardMaterial {
  const W = 512;
  const H = 512;
  const rng = mulberry32(7501);
  const [cC, ctxC] = makeCanvas(W, H);
  const [cE, ctxE] = makeCanvas(W, H);
  ctxC.fillStyle = '#e4dfd2';
  ctxC.fillRect(0, 0, W, H);
  ctxE.fillStyle = '#000000';
  ctxE.fillRect(0, 0, W, H);

  // 4 townhouse bays side-by-side x 4 floors high
  const bays = ['#e8e0cf', '#d7e3e4', '#ece4d0', '#dde0d4'];
  const bw = W / 4;
  const floors = 4;
  const fh = H / floors;
  for (let b = 0; b < 4; b++) {
    ctxC.fillStyle = bays[b];
    ctxC.fillRect(b * bw, 0, bw, H);
    ctxC.fillStyle = 'rgba(40,42,46,0.18)';
    ctxC.fillRect(b * bw, 0, 3, H);
    for (let f = 0; f < floors; f++) {
      const y = f * fh;
      // Floor ledge
      ctxC.fillStyle = '#c8c3b8';
      ctxC.fillRect(b * bw, y + fh - 10, bw, 6);
      // Ground shopfront shutter / lit café
      if (f === floors - 1) {
        const shopCol = ['#2c5a4c', '#b4352d', '#2856a8', '#c4892a'][b];
        ctxC.fillStyle = shopCol;
        ctxC.fillRect(b * bw + 8, y + 6, bw - 16, 20);
        ctxC.fillStyle = '#ffe5ad';
        ctxC.fillRect(b * bw + 12, y + 28, bw - 24, fh - 40);
        ctxE.fillStyle = '#ffd285';
        ctxE.fillRect(b * bw + 14, y + 30, bw - 28, fh - 44);
      } else {
        // Upper balcony window + wrought railing
        for (let wx = 0; wx < 2; wx++) {
          const px = b * bw + 18 + wx * 48;
          const py = y + 22;
          const lit = rng() > 0.38;
          ctxC.fillStyle = lit ? '#d8c9a2' : '#2f4052';
          ctxC.fillRect(px, py, 34, 58);
          ctxC.strokeStyle = '#ece8de';
          ctxC.lineWidth = 3;
          ctxC.strokeRect(px, py, 34, 58);
          if (lit) {
            ctxE.fillStyle = rng() > 0.5 ? '#ffcf80' : '#ffe8b8';
            ctxE.fillRect(px + 2, py + 2, 30, 54);
          }
        }
        // Balcony rail bar
        ctxC.strokeStyle = '#2d3238';
        ctxC.lineWidth = 3;
        ctxC.strokeRect(b * bw + 10, y + 68, bw - 20, 42);
        for (let rx = b * bw + 18; rx < (b + 1) * bw - 12; rx += 10) {
          ctxC.beginPath();
          ctxC.moveTo(rx, y + 68);
          ctxC.lineTo(rx, y + 110);
          ctxC.stroke();
        }
      }
    }
  }
  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(cC, 1, 1),
    emissive: new THREE.Color('#ffca7a'),
    emissiveMap: finalizeColorTex(cE, 1, 1),
    emissiveIntensity: 0.08,
    roughness: 0.68,
    metalness: 0.04,
  });
}

function makeGlassWindowLitMat(): THREE.MeshStandardMaterial {
  const S = 512;
  const rng = mulberry32(7555);
  const [cC, ctxC] = makeCanvas(S, S);
  const [cE, ctxE] = makeCanvas(S, S);
  ctxC.fillStyle = '#243548';
  ctxC.fillRect(0, 0, S, S);
  ctxE.fillStyle = '#000000';
  ctxE.fillRect(0, 0, S, S);
  const cols = 8;
  const rows = 8;
  const cw = S / cols;
  const rh = S / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const lit = rng() > 0.34;
      const gx = c * cw + 6;
      const gy = r * rh + 6;
      const gw = cw - 12;
      const gh = rh - 12;
      const grad = ctxC.createLinearGradient(gx, gy, gx, gy + gh);
      if (lit) {
        grad.addColorStop(0, '#ffd894');
        grad.addColorStop(1, '#c89e5a');
      } else {
        grad.addColorStop(0, '#4e6f8f');
        grad.addColorStop(1, '#1e3044');
      }
      ctxC.fillStyle = grad;
      ctxC.fillRect(gx, gy, gw, gh);
      ctxC.strokeStyle = '#9aa8b6';
      ctxC.lineWidth = 3;
      ctxC.strokeRect(gx, gy, gw, gh);
      if (lit) {
        ctxE.fillStyle = rng() > 0.3 ? '#ffca74' : '#c8e4ff';
        ctxE.fillRect(gx + 2, gy + 2, gw - 4, gh - 4);
      }
    }
  }
  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(cC, 2, 2),
    emissive: new THREE.Color('#ffd388'),
    emissiveMap: finalizeColorTex(cE, 2, 2),
    emissiveIntensity: 0.14,
    roughness: 0.16,
    metalness: 0.55,
  });
}

function makeSignMat(
  bgHex: string,
  borderHex: string,
  textHex: string,
  lines: string[],
  emissiveHex: string,
  w = 512,
  h = 160,
  subtitleHex?: string,
  subText?: string
): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(w, h);
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, w - 16, h - 16);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = textHex;
  if (lines.length === 1 && !subText) {
    ctx.font = `900 ${Math.round(h * 0.38)}px "Arial", "Helvetica Neue", sans-serif`;
    ctx.fillText(lines[0], w / 2, h / 2 + 2, w - 44);
  } else {
    const startY = subText ? h * 0.36 : h * 0.35;
    const step = h * 0.30;
    lines.forEach((ln, idx) => {
      ctx.font = `900 ${Math.round(h * 0.28)}px "Arial", "Helvetica Neue", sans-serif`;
      ctx.fillText(ln, w / 2, startY + idx * step, w - 44);
    });
    if (subText) {
      ctx.fillStyle = subtitleHex ?? textHex;
      ctx.font = `700 ${Math.round(h * 0.16)}px "Arial", sans-serif`;
      ctx.fillText(subText, w / 2, h * 0.72, w - 48);
    }
  }
  const tex = finalizeColorTex(c, 1, 1, true);
  return new THREE.MeshStandardMaterial({
    map: tex,
    emissive: new THREE.Color(emissiveHex),
    emissiveMap: tex,
    emissiveIntensity: 0.25,
    roughness: 0.35,
    metalness: 0.1,
  });
}

function makeTamQuanPlaqueMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(512, 320);
  // Warm yellow plaster surround so UV margins blend naturally
  ctx.fillStyle = '#e8dda2';
  ctx.fillRect(0, 0, 512, 320);
  // Silver-white dragon scroll border
  ctx.fillStyle = '#d4d8dc';
  ctx.beginPath();
  ctx.roundRect(18, 18, 476, 284, 34);
  ctx.fill();
  ctx.strokeStyle = '#3f5256';
  ctx.lineWidth = 10;
  ctx.stroke();
  // Dark lacquered scroll interior
  ctx.fillStyle = '#181a1c';
  ctx.beginPath();
  ctx.roundRect(52, 46, 408, 228, 22);
  ctx.fill();
  ctx.strokeStyle = '#d6b044';
  ctx.lineWidth = 5;
  ctx.stroke();

  // Blue date "1627" badge at top border
  ctx.fillStyle = '#e8dda2';
  ctx.fillRect(196, 2, 120, 38);
  ctx.fillStyle = '#1b4b8b';
  ctx.font = '800 32px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('1627', 256, 22);

  // Authentic gilded Hán-Nôm inscription (reading R->L)
  ctx.fillStyle = '#e4bc48';
  ctx.font = 'bold 74px "PingFang SC", "Hiragino Mincho ProN", "Noto Serif CJK SC", serif';
  ctx.fillText('賜 勅', 256, 118);
  ctx.font = 'bold 82px "PingFang SC", "Hiragino Mincho ProN", "Noto Serif CJK SC", serif';
  ctx.fillText('寺 印 天', 256, 212);

  const tex = finalizeColorTex(c, 1, 1, true);
  return new THREE.MeshStandardMaterial({
    map: tex,
    emissive: new THREE.Color('#c8a238'),
    emissiveMap: tex,
    emissiveIntensity: 0.08,
    roughness: 0.36,
    metalness: 0.32,
  });
}

function makeVerticalCoupletMat(chars: string): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(160, 1024);
  ctx.fillStyle = '#171614';
  ctx.fillRect(0, 0, 160, 1024);
  ctx.strokeStyle = '#d6b044';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 140, 1004);
  ctx.strokeStyle = '#8b6e24';
  ctx.lineWidth = 3;
  ctx.strokeRect(22, 22, 116, 980);

  ctx.fillStyle = '#e5be4a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const arr = Array.from(chars);
  const topPad = 76;
  const botPad = 76;
  const step = (1024 - topPad - botPad) / Math.max(1, arr.length - 1);
  ctx.font = 'bold 58px "PingFang SC", "Hiragino Mincho ProN", serif';
  arr.forEach((ch, idx) => {
    ctx.fillText(ch, 80, topPad + idx * step);
  });
  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    roughness: 0.34,
    metalness: 0.25,
  });
}

function makeHoanhPhiMat(hanChars: string, crimsonBg = '#5c1414'): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(1024, 300);
  ctx.fillStyle = crimsonBg;
  ctx.fillRect(0, 0, 1024, 300);
  ctx.strokeStyle = '#d6b044';
  ctx.lineWidth = 18;
  ctx.strokeRect(14, 14, 996, 272);
  ctx.strokeStyle = '#e8c962';
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 36, 952, 228);

  // Corner floral scroll accents
  ctx.fillStyle = '#d6b044';
  for (const [cx, cy] of [
    [62, 62],
    [962, 62],
    [62, 238],
    [962, 238],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 12, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#f0cc58';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 148px "PingFang SC", "Hiragino Mincho ProN", serif';
  ctx.fillText(hanChars, 512, 158);
  const tex = finalizeColorTex(c, 1, 1, true);
  return new THREE.MeshStandardMaterial({
    map: tex,
    emissive: new THREE.Color('#c89c2e'),
    emissiveMap: tex,
    emissiveIntensity: 0.14,
    roughness: 0.32,
    metalness: 0.45,
  });
}

function makeBodhiMuralPinkMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(512, 512);
  const bg = ctx.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, '#c6e2f2');
  bg.addColorStop(0.55, '#eaf2dc');
  bg.addColorStop(1, '#c8d6a8');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);
  // Distant misty hills
  ctx.fillStyle = '#8fa9b8';
  ctx.beginPath();
  ctx.moveTo(0, 390);
  ctx.quadraticCurveTo(140, 290, 270, 360);
  ctx.quadraticCurveTo(400, 280, 512, 375);
  ctx.lineTo(512, 512);
  ctx.lineTo(0, 512);
  ctx.closePath();
  ctx.fill();
  // Sacred Bodhi tree trunk & aerial roots
  ctx.fillStyle = '#5c412c';
  ctx.beginPath();
  ctx.moveTo(212, 512);
  ctx.quadraticCurveTo(222, 320, 198, 170);
  ctx.lineTo(314, 170);
  ctx.quadraticCurveTo(292, 320, 304, 512);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#6c4d34';
  ctx.lineWidth = 4;
  for (let i = 0; i < 12; i++) {
    const rx = 95 + i * 29;
    ctx.beginPath();
    ctx.moveTo(rx, 155);
    ctx.quadraticCurveTo(rx + (i % 2 === 0 ? 12 : -12), 290, rx, 440);
    ctx.stroke();
  }
  // Lush canopy leaves with pink lotus glow center
  const halo = ctx.createRadialGradient(256, 260, 20, 256, 260, 145);
  halo.addColorStop(0, 'rgba(216,110,146,0.62)');
  halo.addColorStop(0.55, 'rgba(244,186,196,0.28)');
  halo.addColorStop(1, 'rgba(244,186,196,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(256, 260, 145, 0, Math.PI * 2);
  ctx.fill();

  const rng = mulberry32(7611);
  for (let i = 0; i < 180; i++) {
    const lx = 30 + rng() * 452;
    const ly = 15 + rng() * 195;
    ctx.fillStyle = rng() > 0.35 ? '#3e7a36' : '#65a24a';
    ctx.beginPath();
    ctx.ellipse(lx, ly, 16, 10, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    emissive: new THREE.Color('#c88296'),
    emissiveIntensity: 0.08,
    roughness: 0.72,
    metalness: 0.0,
  });
}

function makeDharmaWheelCobaltMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#e5e7e9';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#264c96';
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.arc(128, 128, 92, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(128, 128, 28, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * 26, 128 + Math.sin(a) * 26);
    ctx.lineTo(128 + Math.cos(a) * 90, 128 + Math.sin(a) * 90);
    ctx.stroke();
    // Outer finial node
    ctx.fillStyle = '#264c96';
    ctx.beginPath();
    ctx.arc(128 + Math.cos(a) * 112, 128 + Math.sin(a) * 112, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    roughness: 0.34,
    metalness: 0.06,
  });
}

function makeDragonColumnMat(): THREE.MeshStandardMaterial {
  const [cC, ctxC] = makeCanvas(512, 512);
  const [cH, ctxH] = makeCanvas(512, 512);
  ctxC.fillStyle = '#7b1e1d';
  ctxC.fillRect(0, 0, 512, 512);
  ctxH.fillStyle = '#606060';
  ctxH.fillRect(0, 0, 512, 512);

  // Coiled golden sculpted relief dragon ribbons wrapping the crimson lacquer column
  ctxC.lineCap = 'round';
  ctxH.lineCap = 'round';
  for (let yOff = -64; yOff < 600; yOff += 160) {
    ctxC.strokeStyle = '#d6b044';
    ctxC.lineWidth = 30;
    ctxC.beginPath();
    ctxC.moveTo(0, yOff);
    ctxC.bezierCurveTo(170, yOff + 85, 340, yOff - 55, 512, yOff + 48);
    ctxC.stroke();

    ctxC.strokeStyle = '#f2d46e';
    ctxC.lineWidth = 10;
    ctxC.setLineDash([18, 12]);
    ctxC.stroke();
    ctxC.setLineDash([]);

    ctxH.strokeStyle = '#ececec';
    ctxH.lineWidth = 30;
    ctxH.beginPath();
    ctxH.moveTo(0, yOff);
    ctxH.bezierCurveTo(170, yOff + 85, 340, yOff - 55, 512, yOff + 48);
    ctxH.stroke();

    // Stylized auspicious cloud swirls
    ctxC.strokeStyle = '#cfa030';
    ctxC.lineWidth = 8;
    ctxC.beginPath();
    ctxC.arc(140, yOff + 82, 22, 0.2, Math.PI * 1.65);
    ctxC.stroke();
    ctxC.beginPath();
    ctxC.arc(380, yOff + 18, 22, 0.5, Math.PI * 1.85);
    ctxC.stroke();
  }
  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(cC, 1, 2),
    normalMap: heightToNormalMap(cH, 2.2, 1, 2),
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughness: 0.28,
    metalness: 0.26,
  });
}

function makeHuynhBlackMarbleMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(512, 1024);
  ctx.fillStyle = '#18191b';
  ctx.fillRect(0, 0, 512, 1024);
  ctx.strokeStyle = '#c9a93b';
  ctx.lineWidth = 8;
  ctx.strokeRect(20, 20, 472, 984);

  // Small red flag with gold star at apex
  ctx.fillStyle = '#c81e24';
  ctx.fillRect(216, 40, 80, 50);
  ctx.fillStyle = '#ffd838';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★', 256, 67);

  ctx.fillStyle = '#d4b344';
  ctx.font = 'bold 42px "Arial", sans-serif';
  ctx.fillText('MỘ', 256, 134);
  ctx.font = '900 44px "Arial", sans-serif';
  ctx.fillText('Cụ HUỲNH THÚC KHÁNG', 256, 198, 444);

  const lines = [
    'CHÍ SĨ YÊU NƯỚC,',
    'QUYỀN CHỦ TỊCH NƯỚC VIỆT NAM',
    'DÂN CHỦ CỘNG HÒA,',
    'BỘ TRƯỞNG BỘ NỘI VỤ,',
    'CHỦ TỊCH HỘI LIÊN VIỆT;',
    'SINH NĂM BÍNH TÝ - 1876',
    'TẠI TIÊN CẢNH, TIÊN PHƯỚC, QUẢNG NAM',
    'TẠ THẾ NGÀY 21 - 4 - 1947',
    'TẠI CHỢ CHÙA, NGHĨA HÀNH, QUẢNG NGÃI.',
  ];
  ctx.font = '700 21px "Arial", sans-serif';
  lines.forEach((ln, i) => ctx.fillText(ln, 256, 268 + i * 38, 438));

  // Framed monochrome ceramic portrait bust (khăn đóng & spectacles!)
  ctx.fillStyle = '#3a3d40';
  ctx.fillRect(156, 650, 200, 250);
  ctx.strokeStyle = '#9aa0a4';
  ctx.lineWidth = 6;
  ctx.strokeRect(156, 650, 200, 250);
  // Subtle portrait vignette
  ctx.fillStyle = '#1b1d1e';
  ctx.beginPath();
  ctx.ellipse(256, 860, 82, 56, 0, Math.PI, 0, false);
  ctx.fill();
  ctx.fillStyle = '#9a9e9f';
  ctx.beginPath();
  ctx.ellipse(256, 772, 46, 56, 0, 0, Math.PI * 2);
  ctx.fill();
  // Khăn đóng turban
  ctx.fillStyle = '#181a1c';
  ctx.beginPath();
  ctx.ellipse(256, 728, 49, 24, 0, Math.PI, 0, false);
  ctx.fill();
  ctx.fillRect(207, 718, 98, 16);
  // Round spectacles
  ctx.strokeStyle = '#1d1f21';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(238, 766, 12, 0, Math.PI * 2);
  ctx.arc(274, 766, 12, 0, Math.PI * 2);
  ctx.moveTo(250, 766);
  ctx.lineTo(262, 766);
  ctx.stroke();

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    roughness: 0.20,
    metalness: 0.12,
  });
}

function makeHuynhQuoteSteleMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(768, 512);
  ctx.fillStyle = '#6e3835';
  ctx.fillRect(0, 0, 768, 512);
  ctx.fillStyle = '#1c1d1f';
  ctx.fillRect(46, 42, 676, 428);
  ctx.strokeStyle = '#c9a93b';
  ctx.lineWidth = 8;
  ctx.strokeRect(58, 54, 652, 404);
  ctx.fillStyle = '#e0bd48';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lines = [
    '"Sĩ phu cùng dân Quảng Ngãi',
    'khẳng khái và kiên quyết,',
    'phần đông hy sinh vì nước,',
    'một mực thẳng tới',
    'không thối lui trước một trở lực nào."',
  ];
  ctx.font = 'italic 700 32px Georgia, serif';
  lines.forEach((ln, i) => ctx.fillText(ln, 384, 128 + i * 52, 608));
  ctx.font = '900 36px "Arial", sans-serif';
  ctx.fillText('— HUỲNH THÚC KHÁNG —', 384, 412);
  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    roughness: 0.24,
    metalness: 0.10,
  });
}

function makeVietnamFlagMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(512, 340);
  ctx.fillStyle = '#da251d';
  ctx.fillRect(0, 0, 512, 340);
  ctx.fillStyle = '#ffff00';
  const cx = 256;
  const cy = 170;
  const outer = 92;
  const inner = 35;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  const mat = new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    roughness: 0.72,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  mat.userData.noGTAO = true;
  return mat;
}

function makeMountainSlopeMat(): THREE.MeshStandardMaterial {
  const S = 512;
  const rng = mulberry32(7777);
  const [cC, ctxC] = makeCanvas(S, S);
  const [cH, ctxH] = makeCanvas(S, S);
  ctxC.fillStyle = '#2d571e';
  ctxC.fillRect(0, 0, S, S);
  ctxH.fillStyle = '#808080';
  ctxH.fillRect(0, 0, S, S);
  drawWrappedBlobs(ctxC, S, S, 130, 18, 64, rng, () => {
    const pick = rng();
    if (pick < 0.34) return 'rgba(11,32,10,0.42)';
    if (pick < 0.68) return 'rgba(81,107,46,0.38)';
    return 'rgba(124,153,73,0.30)';
  });
  drawWrappedBlobs(ctxH, S, S, 90, 14, 42, rng, () =>
    rng() > 0.5 ? 'rgba(200,200,200,0.35)' : 'rgba(55,55,55,0.35)'
  );
  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(cC, 12, 12),
    normalMap: heightToNormalMap(cH, 1.4, 12, 12),
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughness: 0.90,
    metalness: 0.0,
  });
}

function makeOcopStallCanvasMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#1f7a68';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#1b7a68' : '#f4f4ee';
    ctx.fillRect(i * 32, 0, 32, 256);
  }
  ctx.fillStyle = '#ffcc22';
  ctx.fillRect(0, 96, 256, 60);
  ctx.fillStyle = '#12463b';
  ctx.font = '900 38px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('OCOP', 128, 128);
  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    roughness: 0.78,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
}

function makeBronzeBellPatinaMat(): THREE.MeshStandardMaterial {
  const S = 512;
  const rng = mulberry32(7801);
  const [cC, ctxC] = makeCanvas(S, S);
  const [cH, ctxH] = makeCanvas(S, S);
  ctxC.fillStyle = '#848966';
  ctxC.fillRect(0, 0, S, S);
  ctxH.fillStyle = '#808080';
  ctxH.fillRect(0, 0, S, S);
  // Verdigris patina clouds + rubbed golden-brown boss bands
  drawWrappedBlobs(ctxC, S, S, 70, 22, 65, rng, () =>
    rng() > 0.45 ? 'rgba(92,102,72,0.34)' : 'rgba(158,127,75,0.28)'
  );
  // Upper inscription frieze band (紹治五年歲次乙巳四月初日 = April 1845)
  ctxC.fillStyle = '#62684c';
  ctxC.fillRect(0, 96, S, 64);
  ctxC.strokeStyle = '#9e884e';
  ctxC.lineWidth = 4;
  ctxC.strokeRect(0, 96, S, 64);
  ctxC.fillStyle = '#c8be8c';
  ctxC.font = 'bold 28px "PingFang SC", "Hiragino Mincho ProN", serif';
  ctxC.textAlign = 'center';
  ctxC.textBaseline = 'middle';
  ctxC.fillText('紹治五年歲次乙巳四月初日', S / 2, 128);
  // Greek-key lower border
  ctxC.strokeStyle = '#565c44';
  ctxC.lineWidth = 5;
  for (let x = 0; x < S; x += 32) {
    ctxC.strokeRect(x + 4, 420, 24, 24);
    ctxH.strokeStyle = '#d0d0d0';
    ctxH.lineWidth = 4;
    ctxH.strokeRect(x + 4, 420, 24, 24);
  }
  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(cC, 2, 1),
    normalMap: heightToNormalMap(cH, 1.35, 2, 1),
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughness: 0.40,
    metalness: 0.78,
  });
}

// =========================================================================
// FACTORY & CLEAN DISPOSE
// =========================================================================
export function createQngCityMaterials(): QngCityMaterialBank {
  const river = makeRiverWaterMat();
  const lake = makeLakeWaterMat();

  const domeGlassBlue = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#679ccb'),
    emissive: new THREE.Color('#1c60a8'),
    emissiveIntensity: 0.08,
    roughness: 0.08,
    metalness: 0.28,
    transparent: true,
    opacity: 0.68,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    side: THREE.DoubleSide,
  });
  domeGlassBlue.userData.noGTAO = true;

  const tthnDarkGlass = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#3a4a56'),
    emissive: new THREE.Color('#283c52'),
    emissiveIntensity: 0.06,
    roughness: 0.08,
    metalness: 0.55,
    clearcoat: 0.9,
    clearcoatRoughness: 0.06,
  });
  tthnDarkGlass.userData.noGTAO = true;

  const ledCyan = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#5ef0ff'),
    emissive: new THREE.Color('#00d4ff'),
    emissiveIntensity: 1.25,
    roughness: 0.2,
    metalness: 0.1,
  });
  ledCyan.userData.noGTAO = true;

  const ledMagenta = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ff7ab0'),
    emissive: new THREE.Color('#ff2b7a'),
    emissiveIntensity: 1.25,
    roughness: 0.2,
    metalness: 0.1,
  });
  ledMagenta.userData.noGTAO = true;

  const ledAmber = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffd374'),
    emissive: new THREE.Color('#ffb830'),
    emissiveIntensity: 1.2,
    roughness: 0.2,
    metalness: 0.1,
  });
  ledAmber.userData.noGTAO = true;

  const ledWarmWhite = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#fff4d8'),
    emissive: new THREE.Color('#ffda96'),
    emissiveIntensity: 1.15,
    roughness: 0.2,
    metalness: 0.05,
  });
  ledWarmWhite.userData.noGTAO = true;

  const shophouseAtlas = makeShophouseAtlasMat();
  const glassWindowLit = makeGlassWindowLitMat();

  const vincomRedSign = makeSignMat(
    '#c81e24',
    '#f2c84c',
    '#ffffff',
    ['VINCOM PLAZA'],
    '#ff3338',
    512,
    128
  );
  const camThanhBlueSign = makeSignMat(
    '#1f489f',
    '#cfe2ff',
    '#ffffff',
    ['CẨM THÀNH HOTEL'],
    '#4c86ff',
    512,
    128
  );
  const foodSignDon = makeSignMat(
    '#8f261e',
    '#f5cb5c',
    '#fff4d2',
    ['DON QUẢNG NGÃI'],
    '#ffaa40',
    512,
    140
  );
  const foodSignRamBap = makeSignMat(
    '#b55318',
    '#ffe082',
    '#ffffff',
    ['RAM BẮP XỨ QUẢNG'],
    '#ffb848',
    512,
    140
  );
  const foodSignMiQuang = makeSignMat(
    '#1e6844',
    '#f4d03f',
    '#fff8dc',
    ['MÌ QUẢNG • BÚN CHẢ CÁ'],
    '#88e07c',
    512,
    140
  );
  const foodSignCafeBoKe = makeSignMat(
    '#2a1d17',
    '#d89b42',
    '#ffdf9e',
    ['CÀ PHÊ BỜ KÈ'],
    '#ffb858',
    512,
    140,
    '#d89b42',
    'SÔNG TRÀ KHÚC • 76'
  );
  const phoDemArchSign = makeSignMat(
    '#9a1e28',
    '#ffcc22',
    '#ffe86c',
    ['PHỐ ĐÊM SÔNG TRÀ'],
    '#ffcc22',
    768,
    160,
    '#ffffff',
    'PHƯỜNG NGHĨA LỘ • TP. QUẢNG NGÃI'
  );
  const tamQuanPlaque = makeTamQuanPlaqueMat();
  const chinhDienHoanhPhi = makeHoanhPhiMat('殿 寶 雄 大', '#5c1414');
  const nhaToHoanhPhi = makeHoanhPhiMat('印 天 堂 祖', '#4c1212');
  const bridgeRedArch = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#c8282b'),
    emissive: new THREE.Color('#7a1014'),
    emissiveIntensity: 0.04,
    roughness: 0.34,
    metalness: 0.46,
  });

  const leafGreen = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#3b7228'),
    roughness: 0.84,
    metalness: 0.0,
  });
  leafGreen.userData.noGTAO = true;

  const pineGreen = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#234c22'),
    roughness: 0.88,
    metalness: 0.0,
  });
  pineGreen.userData.noGTAO = true;

  const frangipaniBlossom = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#faf4e4'),
    emissive: new THREE.Color('#ffe08c'),
    emissiveIntensity: 0.05,
    roughness: 0.72,
    metalness: 0.0,
  });
  frangipaniBlossom.userData.noGTAO = true;

  const pinkLotus = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d86e92'),
    emissive: new THREE.Color('#c85078'),
    emissiveIntensity: 0.06,
    roughness: 0.48,
    metalness: 0.0,
  });
  pinkLotus.userData.noGTAO = true;

  const asphaltRoad = makeAsphaltRoadMat();
  const pvdStripedGranite = makePvdStripedGraniteMat();

  let currentNight = 0;

  const bank: QngCityMaterialBank = {
    riverWater: river.mat,
    lakeWater: lake.mat,
    sandbar: makePlasterSet(
      '#bfa97e',
      'rgba(148,124,84,0.28)',
      'rgba(218,200,162,0.25)',
      7120,
      5,
      5,
      0.9,
      0,
      1.1
    ),
    pvdStripedGranite,
    asphaltRoad,
    sidewalkPaver: makeSidewalkPaverMat(),
    stoneEmbankment: makeStoneCourseMat('#8e8c84', '#504e48', 6, 4, 12, 2, 7220, 0.84, true),
    cityParkLawn: makePlasterSet(
      '#467834',
      'rgba(38,72,26,0.28)',
      'rgba(116,158,72,0.24)',
      7225,
      8,
      8,
      0.88,
      0,
      0.7
    ),
    mountainSlope: makeMountainSlopeMat(),

    domeGlassBlue,
    domeSteelFrame: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#262e35'),
      roughness: 0.34,
      metalness: 0.78,
    }),
    ledCyan,
    ledMagenta,
    ledAmber,
    ledWarmWhite,

    bridgeConcrete: makePlasterSet(
      '#d2d6da',
      'rgba(120,126,132,0.20)',
      'rgba(244,246,248,0.18)',
      7260,
      6,
      2,
      0.66,
      0.04,
      0.75
    ),
    bridgeSteelDark: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#3d464e'),
      emissive: new THREE.Color('#ff6a3d'),
      emissiveIntensity: 0.04,
      roughness: 0.36,
      metalness: 0.62,
    }),
    bridgeRedArch,
    bridgeRailCyan: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#5ba4c9'),
      roughness: 0.36,
      metalness: 0.38,
    }),

    tthnWhiteConcrete: makePlasterSet(
      '#dee1e3',
      'rgba(164,170,176,0.18)',
      'rgba(250,252,254,0.20)',
      7300,
      4,
      2,
      0.56,
      0.03,
      0.55
    ),
    tthnDarkGlass,
    museumCreamWall: makePlasterSet(
      '#f0eee8',
      'rgba(196,192,182,0.08)',
      'rgba(255,254,250,0.10)',
      7310,
      2,
      1,
      0.60,
      0.0,
      0.28
    ),
    tankOliveSteel: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#2c362e'),
      roughness: 0.50,
      metalness: 0.42,
    }),
    tankPlinthCrimson: makeStoneCourseMat('#6e2a26', '#461a18', 4, 4, 3, 2, 7315, 0.58),
    vincomCream: makePlasterSet(
      '#f2ede2',
      'rgba(206,198,184,0.08)',
      'rgba(255,253,248,0.10)',
      7320,
      2,
      1,
      0.48,
      0.02,
      0.25
    ),
    vincomRedSign,
    mansardSlate: makeMansardSlateMat(),
    camThanhWhite: makePlasterSet(
      '#d5d9dc',
      'rgba(150,156,162,0.18)',
      'rgba(245,248,250,0.20)',
      7335,
      3,
      2,
      0.48,
      0.05,
      0.5
    ),
    camThanhBlueSign,
    colonialYellow: makePlasterSet(
      '#d6be6b',
      'rgba(158,130,52,0.24)',
      'rgba(242,226,158,0.20)',
      7340,
      2,
      2,
      0.74,
      0.0,
      0.8
    ),
    shophouseAtlas,
    glassWindowLit,

    foodSignDon,
    foodSignRamBap,
    foodSignMiQuang,
    foodSignCafeBoKe,
    phoDemArchSign,
    ocopStallCanvas: makeOcopStallCanvasMat(),

    tamQuanYellow: makePlasterSet(
      '#e8dda2',
      'rgba(176,162,102,0.26)',
      'rgba(250,244,200,0.20)',
      7400,
      2,
      2,
      0.80,
      0.0,
      0.85
    ),
    tamQuanTerracotta: makeTerracottaTileMat('#a64b37', '#6c2d20', true, 7405, 4, 3),
    tamQuanCrimson: makePlasterSet(
      '#7e231e',
      'rgba(78,16,14,0.24)',
      'rgba(164,54,44,0.16)',
      7410,
      1,
      1,
      0.66,
      0.02,
      0.6
    ),
    tamQuanCobalt: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#1b4b8b'),
      roughness: 0.36,
      metalness: 0.08,
    }),
    tamQuanPlaque,
    tamQuanCoupletL: makeVerticalCoupletMat('祖庭之外看山河大地全露法身'),
    tamQuanCoupletR: makeVerticalCoupletMat('天印其間聽花鳥樹林咸宣妙法'),
    nghiMonSlate: makeTerracottaTileMat('#364b44', '#1f2e29', false, 7420, 3, 2),
    thienAnWallCream: makePlasterSet(
      '#efe4c8',
      'rgba(186,168,130,0.22)',
      'rgba(255,250,235,0.18)',
      7425,
      3,
      2,
      0.78,
      0.0,
      0.7
    ),
    chinhDienRedColumn: makeDragonColumnMat(),
    chinhDienHoanhPhi,
    nhaToHoanhPhi,
    bodhiMuralPink: makeBodhiMuralPinkMat(),
    bronzeBellOlive: makeBronzeBellPatinaMat(),
    lateriteDaOng: makeLateriteDaOngMat(),
    mossyStone: makeStoneCourseMat('#767872', '#4a4c44', 5, 4, 2, 2, 7460, 0.88, true),
    thapXaLoiTerracotta: makeTerracottaTileMat('#b35a43', '#7a3426', false, 7470, 3, 2),
    thapXaLoiSlate: makePlasterSet(
      '#6a6d6e',
      'rgba(62,64,66,0.24)',
      'rgba(138,142,146,0.18)',
      7475,
      2,
      2,
      0.74,
      0.02,
      0.85
    ),
    dharmaWheelCobalt: makeDharmaWheelCobaltMat(),
    marbleWhite: makePlasterSet(
      '#eaeae6',
      'rgba(192,194,188,0.18)',
      'rgba(255,255,255,0.22)',
      7485,
      2,
      2,
      0.32,
      0.02,
      0.35
    ),

    huynhBurgundyGranite: makePlasterSet(
      '#7d3d35',
      'rgba(78,32,28,0.26)',
      'rgba(156,88,78,0.20)',
      7520,
      2,
      2,
      0.28,
      0.08,
      0.45
    ),
    huynhBlackMarble: makeHuynhBlackMarbleMat(),
    huynhQuoteStele: makeHuynhQuoteSteleMat(),
    huynhRoofGrey: makeStoneCourseMat('#6b7075', '#464a4f', 5, 4, 2, 2, 7530, 0.54),

    flagRedVN: makeVietnamFlagMat(),
    goldLacquer: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#d8a832'),
      roughness: 0.24,
      metalness: 0.86,
    }),
    darkTimber: makePlasterSet(
      '#3b261c',
      'rgba(24,14,10,0.32)',
      'rgba(96,62,44,0.22)',
      7550,
      2,
      2,
      0.56,
      0.02,
      0.8
    ),
    leafGreen,
    pineGreen,
    frangipaniBlossom,
    pinkLotus,

    setNightGlow: (factor: number) => {
      const f = Math.max(0, Math.min(1, factor));
      currentNight = f;

      // Water shifts from silty daytime olive-jade to dark mirror indigo at night
      river.mat.color.set('#8b9785').lerp(new THREE.Color('#1a2436'), f * 0.85);
      lake.mat.color.set('#3b6e74').lerp(new THREE.Color('#122234'), f * 0.85);

      // Asphalt wet-sheen reflections at night
      asphaltRoad.roughness = 0.80 - f * 0.44;
      pvdStripedGranite.roughness = 0.46 - f * 0.16;

      // Glowing 2026 Bán Cầu Ánh Sáng LEDs & Phố Đêm arches
      ledCyan.emissiveIntensity = 0.7 + f * 2.4;
      ledMagenta.emissiveIntensity = 0.7 + f * 2.4;
      ledAmber.emissiveIntensity = 0.7 + f * 2.1;
      ledWarmWhite.emissiveIntensity = 0.5 + f * 2.0;
      domeGlassBlue.emissiveIntensity = 0.08 + f * 0.55;
      tthnDarkGlass.emissiveIntensity = 0.06 + f * 0.45;
      bank.bridgeSteelDark.emissiveIntensity = 0.04 + f * 0.52;
      bridgeRedArch.emissiveIntensity = 0.04 + f * 0.48;

      // Warm lit city windows & culinary/commercial neon signage
      shophouseAtlas.emissiveIntensity = 0.06 + f * 1.15;
      glassWindowLit.emissiveIntensity = 0.12 + f * 1.25;
      vincomRedSign.emissiveIntensity = 0.25 + f * 1.65;
      camThanhBlueSign.emissiveIntensity = 0.22 + f * 1.5;
      foodSignDon.emissiveIntensity = 0.2 + f * 1.45;
      foodSignRamBap.emissiveIntensity = 0.2 + f * 1.45;
      foodSignMiQuang.emissiveIntensity = 0.2 + f * 1.45;
      foodSignCafeBoKe.emissiveIntensity = 0.2 + f * 1.45;
      phoDemArchSign.emissiveIntensity = 0.35 + f * 1.95;
      tamQuanPlaque.emissiveIntensity = 0.06 + f * 0.35;
      chinhDienHoanhPhi.emissiveIntensity = 0.12 + f * 0.45;
      nhaToHoanhPhi.emissiveIntensity = 0.12 + f * 0.45;
    },

    update: (elapsed: number) => {
      // Gentle Sông Trà Khúc & Hồ Điều Hòa water ripple drift
      river.nTex.offset.x = (elapsed * 0.032) % 1;
      river.nTex.offset.y = Math.sin(elapsed * 0.18) * 0.025;
      lake.nTex.offset.x = (elapsed * 0.015) % 1;
      lake.nTex.offset.y = (elapsed * 0.01) % 1;

      // Signature 2026 Bán Cầu Ánh Sáng smooth RGB LED hue wave
      const boost = 0.75 + currentNight * 2.15;
      const w1 = (Math.sin(elapsed * 1.1) + 1) * 0.5;
      const w2 = (Math.sin(elapsed * 1.1 + 2.1) + 1) * 0.5;
      const w3 = (Math.sin(elapsed * 1.1 + 4.2) + 1) * 0.5;
      ledCyan.emissive.set('#00d4ff').lerp(new THREE.Color('#2a6bff'), w1 * 0.65);
      ledMagenta.emissive.set('#ff2b7a').lerp(new THREE.Color('#00d4ff'), w2 * 0.45);
      ledAmber.emissive.set('#ffb830').lerp(new THREE.Color('#ff4068'), w3 * 0.4);
      ledCyan.emissiveIntensity = boost + w1 * 0.45;
      ledMagenta.emissiveIntensity = boost + w2 * 0.45;
      ledAmber.emissiveIntensity = boost * 0.92 + w3 * 0.4;
    },
  };

  return bank;
}

export function disposeQngCityMaterials(bank: QngCityMaterialBank): void {
  const seenTex = new Set<THREE.Texture>();
  const seenMat = new Set<THREE.Material>();

  for (const val of Object.values(bank)) {
    if (!(val instanceof THREE.Material) || seenMat.has(val)) continue;
    seenMat.add(val);
    const rec = val as unknown as Record<string, unknown>;
    for (const key of ['map', 'normalMap', 'roughnessMap', 'emissiveMap', 'alphaMap']) {
      const tex = rec[key];
      if (tex instanceof THREE.Texture && !seenTex.has(tex)) {
        seenTex.add(tex);
        tex.dispose();
      }
    }
    val.dispose();
  }
}
