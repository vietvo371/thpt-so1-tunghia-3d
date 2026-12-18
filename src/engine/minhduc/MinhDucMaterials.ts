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

  // AAA Phase 2B Ultra-Detail Sculpture, Colonnade, Podium & Valley Materials (14 new keys!)
  quanAmFaceMat: THREE.MeshStandardMaterial;
  buddhaFaceMat: THREE.MeshStandardMaterial;
  tienSanhFaceMat: THREE.MeshStandardMaterial;
  diLacFaceMat: THREE.MeshStandardMaterial;
  snailCurlHairMat: THREE.MeshStandardMaterial;
  ceruleanBibMat: THREE.MeshStandardMaterial;
  mandorlaFlameMat: THREE.MeshStandardMaterial;
  statueLotusCarvedMat: THREE.MeshStandardMaterial;
  oceanWaveFriezeMat: THREE.MeshStandardMaterial;
  colonnadePanel2FMat: THREE.MeshStandardMaterial;
  turquoiseCloudFriezeMat: THREE.MeshStandardMaterial;
  podiumBasReliefMat: THREE.MeshStandardMaterial;
  asphaltRoadMat: THREE.MeshStandardMaterial;
  ricePaddyMat: THREE.MeshStandardMaterial;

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
// AAA 1024×1024 SCULPTURAL FACE, HAIR & IMPERIAL ROBE BROCADE GENERATORS
// =========================================================================

/**
 * Shared Buddhist Sculptural Face Texture Generator (512×512 color + Sobel facial normal).
 *
 * UV Layout Contract (front-projected spherical/cylindrical head UVs, synced w/ #133):
 *   - Face center:      u = 0.50, v = 0.50  (Canvas x = 256, y = 256)
 *   - Forehead Urna:    u = 0.50, v = 0.620 (Canvas y = 195)
 *   - Arched Brows:     u ∈ [0.36..0.48] & [0.52..0.64], v ≈ 0.580 (Canvas y ≈ 215)
 *   - Meditative Eyes:  u = 0.418 & 0.582, v ≈ 0.508 (Canvas y ≈ 252)
 *   - Nose bridge/tip:  u = 0.50, v ∈ [0.43..0.54] (Canvas y ∈ [235..290])
 *   - Cupid's-bow Lips: u = 0.50, v ≈ 0.363 (Canvas y ≈ 326)
 *   - Outer head wrap (`u < 0.28` or `u > 0.72`): seamless uniform skin/stone/gold tone.
 */
function makeSculptedFaceMat(style: 'quanam' | 'buddha21m' | 'tiensanh' | 'dilac'): THREE.MeshStandardMaterial {
  const S = 512;
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);

  const palette =
    style === 'quanam'
      ? {
          base: '#eef1f4',
          blush: 'rgba(205,214,224,0.22)',
          brow: 'rgba(92,98,108,0.62)',
          lash: 'rgba(42,46,54,0.88)',
          lidShade: 'rgba(130,138,148,0.34)',
          lip: '#d6dce2',
          lipDark: 'rgba(84,90,98,0.65)',
          urna: '#a81e28',
          roughness: 0.62,
          metalness: 0.02
        }
      : style === 'buddha21m'
        ? {
            base: '#d69b84',
            blush: 'rgba(214,106,104,0.44)',
            brow: '#141418',
            lash: '#0e0e12',
            lidShade: 'rgba(132,74,64,0.44)',
            lip: '#c94872',
            lipDark: '#7a1f3d',
            urna: '#b81e28',
            roughness: 0.52,
            metalness: 0.02
          }
        : style === 'tiensanh'
          ? {
              base: '#c4a632',
              blush: 'rgba(166,128,28,0.28)',
              brow: '#1f1b14',
              lash: '#14110c',
              lidShade: 'rgba(84,62,14,0.38)',
              lip: '#b82a24',
              lipDark: '#731410',
              urna: '#b81e28',
              roughness: 0.28,
              metalness: 0.76
            }
          : {
              // Mirror-gold laughing Phật Di Lặc (`F01`)
              base: '#dfb434',
              blush: 'rgba(176,126,18,0.30)',
              brow: '#4c3808',
              lash: '#2a1d04',
              lidShade: 'rgba(116,84,12,0.42)',
              lip: '#b48418',
              lipDark: '#261804',
              urna: '#a81822',
              roughness: 0.2,
              metalness: 0.85
            };

  ctx.fillStyle = palette.base;
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, S, S);

  // Soft cheek warmth / sculptural contour modeling
  for (const cx of [204, 308]) {
    const cg = ctx.createRadialGradient(cx, 276, 4, cx, 276, 42);
    cg.addColorStop(0, palette.blush);
    cg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cg;
    ctx.fillRect(cx - 44, 232, 88, 88);

    const hcg = hctx.createRadialGradient(cx, 274, 4, cx, 274, 40);
    hcg.addColorStop(0, 'rgba(215,215,215,0.45)');
    hcg.addColorStop(1, 'rgba(128,128,128,0)');
    hctx.fillStyle = hcg;
    hctx.fillRect(cx - 42, 232, 84, 84);
  }

  // Subtle forehead, nasal bridge & brow ridge height sculpting
  const noseH = hctx.createLinearGradient(244, 226, 268, 226);
  noseH.addColorStop(0, 'rgba(100,100,100,0.4)');
  noseH.addColorStop(0.5, 'rgba(245,245,245,0.85)');
  noseH.addColorStop(1, 'rgba(100,100,100,0.4)');
  hctx.fillStyle = noseH;
  hctx.fillRect(244, 224, 24, 66);

  // Subtle shaded nose sides & nostrils
  ctx.strokeStyle = palette.lidShade;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(246, 228);
  ctx.quadraticCurveTo(243, 266, 239, 284);
  ctx.moveTo(266, 228);
  ctx.quadraticCurveTo(269, 266, 273, 284);
  ctx.stroke();

  // Delicate nostril alcoves
  ctx.fillStyle = palette.lash;
  ctx.globalAlpha = style === 'quanam' ? 0.35 : 0.45;
  ctx.beginPath();
  ctx.ellipse(244, 288, 5.5, 3.2, -0.22, 0, Math.PI * 2);
  ctx.ellipse(268, 288, 5.5, 3.2, 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1.0;

  if (style === 'dilac') {
    // JOYFUL LAUGHING PHẬT DI LẶC (`F01`): high arched brows, squinting crescent happy eyes, wide open laughing mouth w/ teeth!
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      const ex = 256 + side * 44;
      // Arched joyful brow (v ≈ 0.58)
      ctx.strokeStyle = palette.brow;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(256 + side * 14, 218);
      ctx.quadraticCurveTo(ex, 198, 256 + side * 76, 222);
      ctx.stroke();

      // Squinting upward-curved crescent laughing eye (v ≈ 0.508)
      ctx.strokeStyle = palette.lash;
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.moveTo(ex - 22, 254);
      ctx.quadraticCurveTo(ex, 236, ex + 22, 254);
      ctx.stroke();

      // Lower laugh crease & plump cheek mound
      ctx.strokeStyle = palette.lidShade;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(ex - 18, 262);
      ctx.quadraticCurveTo(ex, 252, ex + 18, 262);
      ctx.stroke();

      hctx.strokeStyle = '#383838';
      hctx.lineWidth = 6;
      hctx.beginPath();
      hctx.moveTo(ex - 22, 254);
      hctx.quadraticCurveTo(ex, 236, ex + 22, 254);
      hctx.stroke();
    }

    // Wide joyful laughing open mouth (`F01`) with sculpted upper teeth & dimpled corners
    ctx.fillStyle = palette.lipDark;
    ctx.beginPath();
    ctx.moveTo(206, 308);
    ctx.quadraticCurveTo(256, 294, 306, 308);
    ctx.quadraticCurveTo(294, 348, 256, 350);
    ctx.quadraticCurveTo(218, 348, 206, 308);
    ctx.closePath();
    ctx.fill();

    // Sculpted gilded laughing teeth arc
    ctx.fillStyle = '#f5d460';
    ctx.beginPath();
    ctx.moveTo(214, 309);
    ctx.quadraticCurveTo(256, 300, 298, 309);
    ctx.quadraticCurveTo(256, 320, 214, 309);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#7c5a0a';
    ctx.lineWidth = 1.5;
    for (let tx = 224; tx <= 288; tx += 9) {
      ctx.beginPath();
      ctx.moveTo(tx, 305);
      ctx.lineTo(tx, 316);
      ctx.stroke();
    }
    // Lower laughing tongue highlight & lip rim
    ctx.fillStyle = '#c89824';
    ctx.beginPath();
    ctx.ellipse(256, 336, 26, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f8df7c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(204, 308);
    ctx.quadraticCurveTo(256, 358, 308, 308);
    ctx.stroke();

    // Deep laughing nasolabial fold lines
    ctx.strokeStyle = palette.lidShade;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(222, 276);
    ctx.quadraticCurveTo(198, 298, 198, 326);
    ctx.moveTo(290, 276);
    ctx.quadraticCurveTo(314, 298, 314, 326);
    ctx.stroke();

    hctx.fillStyle = '#242424';
    hctx.beginPath();
    hctx.ellipse(256, 326, 46, 18, 0, 0, Math.PI * 2);
    hctx.fill();
  } else {
    // SERENE COMPASSIONATE BUDDHA / QUAN ÂM FACE (`A01`, `B01`, `C01`)
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      const ex = 256 + side * 42;
      // High-arching willow-leaf brow (`lông mày lá liễu`, v ≈ 0.58) sweeping into nasal bridge
      ctx.strokeStyle = palette.brow;
      ctx.lineWidth = style === 'quanam' ? 4.8 : 6.4;
      ctx.beginPath();
      ctx.moveTo(256 + side * 9, 234);
      ctx.quadraticCurveTo(256 + side * 24, 204, ex + side * 10, 210);
      ctx.quadraticCurveTo(ex + side * 26, 214, 256 + side * 78, 230);
      ctx.stroke();

      hctx.strokeStyle = '#d8d8d8';
      hctx.lineWidth = 7;
      hctx.beginPath();
      hctx.moveTo(256 + side * 10, 234);
      hctx.quadraticCurveTo(ex, 206, 256 + side * 74, 230);
      hctx.stroke();

      // Recessed orbital crease directly above plump upper eyelid
      ctx.strokeStyle = palette.lidShade;
      ctx.lineWidth = 4.0;
      ctx.beginPath();
      ctx.moveTo(ex - 23, 246);
      ctx.quadraticCurveTo(ex, 229, ex + 23, 246);
      ctx.stroke();

      // Half-closed serene almond eyelid + dark downward-gazing eye slit (v ≈ 0.508)
      ctx.fillStyle = style === 'quanam' ? 'rgba(38,42,50,0.86)' : '#161214';
      ctx.beginPath();
      ctx.moveTo(ex - 23, 251);
      ctx.quadraticCurveTo(ex, 239, ex + 23, 252);
      ctx.quadraticCurveTo(ex, 261, ex - 23, 251);
      ctx.closePath();
      ctx.fill();

      // Subtle sclera/iris hint on polychrome 21m Buddhas (`B01`)
      if (style === 'buddha21m') {
        ctx.fillStyle = '#ede2dc';
        ctx.beginPath();
        ctx.ellipse(ex, 252, 13, 3.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#141012';
        ctx.beginPath();
        ctx.arc(ex, 252.5, 4.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Crisp upper eyelash arch & soft lower lid highlight
      ctx.strokeStyle = palette.lash;
      ctx.lineWidth = style === 'buddha21m' ? 4.4 : 3.6;
      ctx.beginPath();
      ctx.moveTo(ex - 25, 252);
      ctx.quadraticCurveTo(ex, 238, ex + 25, 252);
      ctx.stroke();

      hctx.fillStyle = '#323232';
      hctx.beginPath();
      hctx.ellipse(ex, 252, 20, 5, 0, 0, Math.PI * 2);
      hctx.fill();
    }

    // Defined gentle Cupid's-bow smiling lips (`A01`, `B01`, `C01`, v ≈ 0.363)
    ctx.fillStyle = palette.lip;
    ctx.beginPath();
    ctx.moveTo(226, 325);
    ctx.quadraticCurveTo(242, 313, 256, 319);
    ctx.quadraticCurveTo(270, 313, 286, 325);
    ctx.quadraticCurveTo(256, 329, 226, 325);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(229, 326);
    ctx.quadraticCurveTo(256, 344, 283, 326);
    ctx.quadraticCurveTo(256, 329, 229, 326);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = palette.lipDark;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(223, 324);
    ctx.quadraticCurveTo(242, 328, 256, 327);
    ctx.quadraticCurveTo(270, 328, 289, 324);
    ctx.stroke();

    ctx.strokeStyle = palette.lidShade;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(240, 348);
    ctx.quadraticCurveTo(256, 354, 272, 348);
    ctx.stroke();

    hctx.fillStyle = '#dadada';
    hctx.beginPath();
    hctx.ellipse(256, 327, 30, 11, 0, 0, Math.PI * 2);
    hctx.fill();
    hctx.strokeStyle = '#343434';
    hctx.lineWidth = 3;
    hctx.beginPath();
    hctx.moveTo(224, 325);
    hctx.lineTo(288, 325);
    hctx.stroke();
  }

  // Glossy Crimson Forehead Urna Jewel (`Bạch Hào`, v = 0.620) centered midway between inner brows!
  ctx.fillStyle = palette.urna;
  ctx.beginPath();
  ctx.arc(256, 195, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,220,220,0.65)';
  ctx.beginPath();
  ctx.arc(253, 192, 3, 0, Math.PI * 2);
  ctx.fill();
  hctx.fillStyle = '#ffffff';
  hctx.beginPath();
  hctx.arc(256, 195, 9.5, 0, Math.PI * 2);
  hctx.fill();

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    normalMap: heightToNormalMap(hc, 1.85, 1, 1, true),
    normalScale: new THREE.Vector2(0.72, 0.72),
    roughness: palette.roughness,
    metalness: palette.metalness
  });
}

/** Charcoal-black sculpted snail-shell curls (`ốc xoắn`, `#1C1E22`) with deep Sobel normal (`B01`, `C01`) */
function makeSnailCurlHairMat(): THREE.MeshStandardMaterial {
  const S = 512;
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);

  ctx.fillStyle = '#121316';
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#161616';
  hctx.fillRect(0, 0, S, S);

  const cols = 12;
  const rows = 12;
  const cw = S / cols;
  const ch = S / rows;

  for (let r = -1; r <= rows; r++) {
    const off = (r & 1) * (cw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const cx = col * cw + off;
      const cy = r * ch;
      const rad = cw * 0.46;

      const cg = ctx.createRadialGradient(cx - rad * 0.25, cy - rad * 0.25, 2, cx, cy, rad);
      cg.addColorStop(0, '#3a3e46');
      cg.addColorStop(0.5, '#1e2126');
      cg.addColorStop(1, '#0c0d10');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();

      // Spiral curl groove
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 4.5; a += 0.35) {
        const sr = (a / (Math.PI * 4.5)) * rad * 0.78;
        const px = cx + Math.cos(a) * sr;
        const py = cy + Math.sin(a) * sr;
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      const hg = hctx.createRadialGradient(cx, cy, 1, cx, cy, rad);
      hg.addColorStop(0, '#ffffff');
      hg.addColorStop(0.65, '#b8b8b8');
      hg.addColorStop(1, '#181818');
      hctx.fillStyle = hg;
      hctx.beginPath();
      hctx.arc(cx, cy, rad, 0, Math.PI * 2);
      hctx.fill();
    }
  }

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 3, 2),
    normalMap: heightToNormalMap(hc, 2.8, 3, 2),
    normalScale: new THREE.Vector2(1.25, 1.25),
    roughness: 0.46,
    metalness: 0.1
  });
}

/**
 * AAA 1024×1024 Imperial Monastic Silk Brocade (ZERO horizontal stripes!).
 * Diagonal flowing silk weave + ornate golden lotus-scroll vines + circular `卍` brocade medallions (`B01`–`B03`).
 */
function makeImperialRobeBrocadeMat(
  baseHex: string,
  shadowHex: string,
  accentHex: string,
  seed: number,
  style: 'adida' | 'thichca' | 'duocsu'
): THREE.MeshStandardMaterial {
  const S = 1024;
  const rng = mulberry32(seed);
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, S, S);

  // Smooth organic diagonal silk drapery folds (periodic along 45° so ZERO horizontal banding!)
  for (let i = -S; i < S * 2; i += 4) {
    const wave = Math.sin((i / S) * Math.PI * 6) * 0.5 + Math.sin((i / S) * Math.PI * 12 + 1.1) * 0.5;
    ctx.strokeStyle = wave >= 0 ? `rgba(255,235,190,${wave * 0.055})` : `rgba(20,4,4,${-wave * 0.12})`;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i - S * 0.5, S);
    ctx.stroke();

    const hv = Math.round(128 + wave * 34);
    hctx.strokeStyle = `rgb(${hv},${hv},${hv})`;
    hctx.lineWidth = 10;
    hctx.beginPath();
    hctx.moveTo(i, 0);
    hctx.lineTo(i - S * 0.5, S);
    hctx.stroke();
  }

  // Subtle woven silk mottling
  for (let i = 0; i < 65; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const r = 45 + rng() * 110;
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, rng() > 0.5 ? 'rgba(255,220,165,0.04)' : `${shadowHex}28`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Delicate golden lotus-vine & cloud arabesque embroidery (`#E5BA42`, `B01`–`B03`)
  const drawLotusVine = (cx: number, cy: number, rad: number, withMedallion: boolean) => {
    if (withMedallion) {
      // Concentric gold & accent circular `卍` medallion (`B01` A Di Đà & `B03` Dược Sư)
      ctx.fillStyle = style === 'duocsu' ? 'rgba(60,74,126,0.55)' : 'rgba(130,22,18,0.45)';
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, rad * 0.72, 0, Math.PI * 2);
      ctx.stroke();

      // Ring of tiny lotus petals
      for (let p = 0; p < 12; p++) {
        const a = (p / 12) * Math.PI * 2;
        ctx.fillStyle = 'rgba(235,190,66,0.62)';
        ctx.beginPath();
        ctx.ellipse(cx + Math.cos(a) * rad * 0.85, cy + Math.sin(a) * rad * 0.85, 6, 3.5, a, 0, Math.PI * 2);
        ctx.fill();
      }

      // Centered gold `卍` symbol
      ctx.fillStyle = '#f3cc52';
      ctx.font = `900 ${Math.round(rad * 0.82)}px system-ui, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('卍', cx, cy + 2);

      hctx.strokeStyle = '#ececec';
      hctx.lineWidth = 5;
      hctx.beginPath();
      hctx.arc(cx, cy, rad, 0, Math.PI * 2);
      hctx.stroke();
    } else {
      // Flowing gold cloud & lotus scroll sprig
      ctx.strokeStyle = 'rgba(234,188,66,0.56)';
      ctx.lineWidth = 2.6;
      for (let p = 0; p < 6; p++) {
        const a = (p / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(cx + Math.cos(a) * rad * 0.45, cy + Math.sin(a) * rad * 0.45, rad * 0.34, rad * 0.16, a, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Swirling tendril vines
      ctx.beginPath();
      ctx.arc(cx - rad * 0.7, cy + rad * 0.35, rad * 0.28, 0, Math.PI * 1.45);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + rad * 0.7, cy - rad * 0.35, rad * 0.28, Math.PI, Math.PI * 2.45);
      ctx.stroke();
    }
  };

  // Seamless periodic grid of brocade motifs (4×4 medallions + staggered cloud vines)
  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 4; col++) {
      const mx = (col + 0.5) * 256;
      const my = (r + 0.5) * 256;
      const isMedallion = style !== 'thichca' && (r + col) % 2 === 0;
      drawLotusVine(mx, my, isMedallion ? 56 : 44, isMedallion);
      // Secondary diagonal cloud scrolls
      drawLotusVine((mx + 128) % S, (my + 128) % S, 34, false);
    }
  }

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 2, 2),
    normalMap: heightToNormalMap(hc, 1.5, 2, 2),
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.48,
    metalness: 0.14
  });
}

/** Cerulean sky-blue lower chest bib w/ indigo floral band & crimson-rose bow for `Phật Dược Sư` (`B03`) */
function makeCeruleanBibMat(): THREE.MeshStandardMaterial {
  const S = 512;
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);
  ctx.fillStyle = '#46a0d8';
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, S, S);

  // Upper indigo-blue embroidered floral collar band
  ctx.fillStyle = '#2d4078';
  ctx.fillRect(0, 0, S, 160);
  ctx.strokeStyle = '#e6ba40';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(0, 160);
  ctx.lineTo(S, 160);
  ctx.stroke();

  // Golden floral lotus pattern along indigo band
  for (let x = 32; x < S; x += 64) {
    ctx.fillStyle = '#e6ba40';
    ctx.beginPath();
    ctx.arc(x, 80, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c84260';
    ctx.beginPath();
    ctx.arc(x, 80, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crimson-rose bow knot at center chest (`B03`)
  ctx.fillStyle = '#c84260';
  ctx.beginPath();
  ctx.ellipse(216, 174, 42, 20, -0.25, 0, Math.PI * 2);
  ctx.ellipse(296, 174, 42, 20, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e0607c';
  ctx.beginPath();
  ctx.arc(256, 174, 18, 0, Math.PI * 2);
  ctx.fill();

  // Subtle gathered vertical silk folds on sky-blue lower bib
  for (let x = 0; x < S; x += 4) {
    const f = Math.sin((x / S) * Math.PI * 16);
    ctx.fillStyle = f >= 0 ? `rgba(255,255,255,${f * 0.14})` : `rgba(18,54,84,${-f * 0.18})`;
    ctx.fillRect(x, 166, 4, S - 166);
    const hv = Math.round(128 + f * 64);
    hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hctx.fillRect(x, 166, 4, S - 166);
  }

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    normalMap: heightToNormalMap(hc, 1.5, 1, 1, true),
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.46,
    metalness: 0.12
  });
}

/** 2-tone canary-gold to vermilion-crimson sculpted licking flame mandorla (`B01`–`B03`) */
function makeMandorlaFlameMat(): THREE.MeshStandardMaterial {
  const S = 512;
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);

  const g = ctx.createLinearGradient(0, S, 0, 0);
  g.addColorStop(0, '#f4ca42');
  g.addColorStop(0.55, '#eb9824');
  g.addColorStop(0.84, '#d94d1e');
  g.addColorStop(1, '#b82518');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#707070';
  hctx.fillRect(0, 0, S, S);

  // Swirling carved flame tongue ridges
  for (let x = 16; x < S; x += 32) {
    ctx.strokeStyle = 'rgba(255,244,180,0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, S);
    ctx.bezierCurveTo(x - 16, S * 0.68, x + 22, S * 0.34, x, 0);
    ctx.stroke();

    hctx.strokeStyle = '#ececec';
    hctx.lineWidth = 7;
    hctx.beginPath();
    hctx.moveTo(x, S);
    hctx.bezierCurveTo(x - 16, S * 0.68, x + 22, S * 0.34, x, 0);
    hctx.stroke();
  }

  const tex = finalizeColorTex(c, 2, 1);
  return new THREE.MeshStandardMaterial({
    map: tex,
    normalMap: heightToNormalMap(hc, 2.0, 2, 1),
    normalScale: new THREE.Vector2(0.8, 0.8),
    emissiveMap: tex,
    emissive: new THREE.Color(0xffb43a),
    emissiveIntensity: 0.22,
    roughness: 0.36,
    metalness: 0.42,
    side: THREE.DoubleSide
  });
}

/** Giant carved white lotus petal w/ raised double-beveled spiral-volute rim & triple-arch base (`A07`) */
function makeStatueLotusCarvedMat(): THREE.MeshStandardMaterial {
  const S = 512;
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);

  ctx.fillStyle = '#dfe3e8';
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#787878';
  hctx.fillRect(0, 0, S, S);

  // Soft vertical petal concavity shading
  const g = ctx.createRadialGradient(256, 290, 24, 256, 260, 260);
  g.addColorStop(0, '#f3f5f8');
  g.addColorStop(0.75, '#dce0e6');
  g.addColorStop(1, '#bcc2ca');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);

  // Raised double-contour outer pointed petal rim curling inward into symmetrical spiral volutes (`A07`)
  const drawRim = (target: CanvasRenderingContext2D, stroke: string, lw: number) => {
    target.strokeStyle = stroke;
    target.lineWidth = lw;
    target.lineCap = 'round';
    target.beginPath();
    target.moveTo(46, 476);
    target.bezierCurveTo(24, 300, 74, 130, 256, 22);
    target.bezierCurveTo(438, 130, 488, 300, 466, 476);
    target.stroke();

    // Inner spiral volute curls at upper third
    for (const side of [-1, 1]) {
      const vx = 256 + side * 124;
      target.beginPath();
      target.arc(vx, 178, 32, side < 0 ? Math.PI * 0.6 : -Math.PI * 0.4, side < 0 ? Math.PI * 2.3 : Math.PI * 1.3);
      target.stroke();
      target.beginPath();
      target.arc(vx - side * 12, 228, 22, 0, Math.PI * 1.5);
      target.stroke();
    }

    // Triple-arched scalloped base motif
    target.beginPath();
    target.arc(256, 478, 92, Math.PI, 0);
    target.stroke();
    target.beginPath();
    target.arc(256, 478, 62, Math.PI, 0);
    target.stroke();
    target.beginPath();
    target.arc(154, 478, 42, Math.PI, 0);
    target.stroke();
    target.beginPath();
    target.arc(358, 478, 42, Math.PI, 0);
    target.stroke();
  };

  drawRim(ctx, 'rgba(130,138,148,0.5)', 18);
  drawRim(ctx, '#f8fafc', 10);
  drawRim(hctx, '#f4f4f4', 18);

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    normalMap: heightToNormalMap(hc, 2.5, 1, 1, true),
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughness: 0.68,
    metalness: 0.02
  });
}

/** 360° roaring carved white ocean-wave frieze at ground footing of 125m Quan Âm (`A07`) */
function makeOceanWaveFriezeMat(): THREE.MeshStandardMaterial {
  const S = 512;
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);

  ctx.fillStyle = '#cdd3da';
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#404040';
  hctx.fillRect(0, 0, S, S);

  for (let row = 0; row < 3; row++) {
    const yBase = 140 + row * 145;
    for (let x = -64; x <= S + 64; x += 128) {
      const cx = x + (row % 2) * 64;
      // Rolling wave crest arch
      for (let k = 3; k >= 1; k--) {
        const rad = k * 24;
        ctx.strokeStyle = k === 3 ? '#f4f6f9' : k === 2 ? '#e2e6ec' : '#bcc4ce';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.arc(cx, yBase, rad, Math.PI * 1.05, Math.PI * 1.95);
        ctx.stroke();

        hctx.strokeStyle = k === 3 ? '#f0f0f0' : k === 2 ? '#c0c0c0' : '#909090';
        hctx.lineWidth = 12;
        hctx.beginPath();
        hctx.arc(cx, yBase, rad, Math.PI * 1.05, Math.PI * 1.95);
        hctx.stroke();
      }
      // Curling foam spiral tip
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(cx + 38, yBase - 46, 16, 0, Math.PI * 2);
      ctx.fill();
      hctx.fillStyle = '#ffffff';
      hctx.beginPath();
      hctx.arc(cx + 38, yBase - 46, 16, 0, Math.PI * 2);
      hctx.fill();
    }
  }

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 8, 1),
    normalMap: heightToNormalMap(hc, 2.6, 8, 1),
    normalScale: new THREE.Vector2(1.2, 1.2),
    roughness: 0.72,
    metalness: 0.02
  });
}

// =========================================================================
// AAA ARCHITECTURAL COLONNADE, PODIUM, ROOF & VALLEY MATERIALS
// =========================================================================

/** Dual-stacked 2F painted pier mural (`D01`, `D02`): bold burnt-orange vase cartouche top / vivid sky-blue `tranh tứ quý` bottom */
function makeColonnadePanel2FMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(512, 1024);
  const [hc, hctx] = makeCanvas(512, 1024);

  // Saffron-gold stucco border frame
  ctx.fillStyle = '#d99612';
  ctx.fillRect(0, 0, 512, 1024);
  hctx.fillStyle = '#b8b8b8';
  hctx.fillRect(0, 0, 512, 1024);

  // --- UPPER PANEL: Warm cream cartouche packed with bold burnt-orange Buddhist vase (`D01`, `D02`) ---
  ctx.fillStyle = '#f0e2c2';
  ctx.fillRect(28, 28, 456, 462);
  ctx.strokeStyle = '#b85012';
  ctx.lineWidth = 18;
  ctx.strokeRect(36, 36, 440, 446);
  ctx.strokeStyle = '#e5a824';
  ctx.lineWidth = 5;
  ctx.strokeRect(52, 52, 408, 414);
  hctx.fillStyle = '#707070';
  hctx.fillRect(44, 44, 424, 428);

  // Rich burnt-orange fill motif & lotus vase filling 78% width so it reads crisply from 72m!
  ctx.fillStyle = '#c85a16';
  ctx.beginPath();
  ctx.ellipse(256, 336, 126, 110, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(198, 196, 116, 78);
  ctx.fillStyle = '#a8420c';
  ctx.fillRect(172, 428, 168, 30);
  ctx.fillRect(178, 180, 156, 26);

  // Bold blooming orange-gold lotus crown above vase
  for (const [lx, ly, r, col] of [
    [256, 118, 52, '#d66418'],
    [152, 168, 42, '#c85a16'],
    [360, 168, 42, '#c85a16'],
    [256, 124, 24, '#f0ba38']
  ] as const) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(lx, ly, r, 0, Math.PI * 2);
    ctx.fill();
    hctx.fillStyle = '#e0e0e0';
    hctx.beginPath();
    hctx.arc(lx, ly, r, 0, Math.PI * 2);
    hctx.fill();
  }
  ctx.fillStyle = '#f8e6b4';
  ctx.font = '900 72px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('卍', 256, 338);

  // --- LOWER PANEL: Vivid sky-blue (`#66AAD8`) `Tranh Tứ Quý` landscape & floral panel (`D01`, `D02`) ---
  const bg = ctx.createLinearGradient(0, 514, 0, 996);
  bg.addColorStop(0, '#5ea2d4');
  bg.addColorStop(0.58, '#78b4dc');
  bg.addColorStop(1, '#a4d0e6');
  ctx.fillStyle = bg;
  ctx.fillRect(28, 514, 456, 482);
  ctx.strokeStyle = '#b4741c';
  ctx.lineWidth = 18;
  ctx.strokeRect(36, 522, 440, 466);
  ctx.strokeStyle = '#f2cf62';
  ctx.lineWidth = 4;
  ctx.strokeRect(52, 538, 408, 434);
  hctx.fillStyle = '#707070';
  hctx.fillRect(44, 528, 424, 452);

  // Layered blue-teal mountain peaks & emerald river terrace
  ctx.fillStyle = '#2d6896';
  ctx.beginPath();
  ctx.moveTo(46, 836);
  ctx.lineTo(154, 636);
  ctx.lineTo(278, 764);
  ctx.lineTo(392, 614);
  ctx.lineTo(466, 836);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#266d38';
  ctx.fillRect(46, 824, 420, 152);

  // Expressive gnarled pine & plum branch (`Tranh Tứ Quý`)
  ctx.strokeStyle = '#5c3114';
  ctx.lineWidth = 20;
  ctx.beginPath();
  ctx.moveTo(96, 962);
  ctx.quadraticCurveTo(182, 770, 356, 650);
  ctx.stroke();

  for (const [bx, by, rad, col] of [
    [214, 716, 42, '#1e662f'],
    [304, 660, 44, '#1e662f'],
    [382, 648, 36, '#e08b18'],
    [152, 778, 34, '#d62848'],
    [318, 738, 34, '#f59e0b']
  ] as const) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(bx, by, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  // White crane flying over emerald bank
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(296, 882, 32, 16, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(316, 846, 8, 34);

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    normalMap: heightToNormalMap(hc, 1.5, 1, 1, true),
    normalScale: new THREE.Vector2(0.5, 0.5),
    roughness: 0.62,
    metalness: 0.05
  });
}

/** Vivid turquoise-cyan (`#3AB6A6`) painted cornice & stair-stringer cloud-wave frieze (`D01`, `D09`, `D10`) */
function makeTurquoiseCloudFriezeMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(1024, 256);
  const [hc, hctx] = makeCanvas(1024, 256);

  ctx.fillStyle = '#38b2a2';
  ctx.fillRect(0, 0, 1024, 256);
  hctx.fillStyle = '#707070';
  hctx.fillRect(0, 0, 1024, 256);

  // Top & bottom gold-white beaded cornice trim
  ctx.fillStyle = '#e5c152';
  ctx.fillRect(0, 0, 1024, 22);
  ctx.fillRect(0, 234, 1024, 22);
  hctx.fillStyle = '#f0f0f0';
  hctx.fillRect(0, 0, 1024, 22);
  hctx.fillRect(0, 234, 1024, 22);

  // Flowing white-gold-coral rolling Vietnamese cloud & wave scrolls (`D09`)
  for (let x = 0; x < 1024; x += 256) {
    ctx.strokeStyle = '#e8fbf8';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 12, 162);
    ctx.bezierCurveTo(x + 76, 62, x + 150, 198, x + 244, 110);
    ctx.stroke();

    ctx.strokeStyle = '#187c74';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x + 12, 182);
    ctx.bezierCurveTo(x + 76, 86, x + 150, 218, x + 244, 130);
    ctx.stroke();

    // Accent golden-coral lotus blossom every repeat
    ctx.fillStyle = '#f4b938';
    ctx.beginPath();
    ctx.arc(x + 128, 128, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ec6a54';
    ctx.beginPath();
    ctx.arc(x + 128, 128, 16, 0, Math.PI * 2);
    ctx.fill();

    hctx.strokeStyle = '#f0f0f0';
    hctx.lineWidth = 16;
    hctx.beginPath();
    hctx.moveTo(x + 12, 162);
    hctx.bezierCurveTo(x + 76, 62, x + 150, 198, x + 244, 110);
    hctx.stroke();
    hctx.fillStyle = '#ffffff';
    hctx.beginPath();
    hctx.arc(x + 128, 128, 34, 0, Math.PI * 2);
    hctx.fill();
  }

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 4, 1),
    normalMap: heightToNormalMap(hc, 2.0, 4, 1),
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.48,
    metalness: 0.08
  });
}

/** Dual stacked carved grey granite podium pier bas-relief panels (`D01`, `D03`) */
function makePodiumBasReliefMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(512, 1024);
  const [hc, hctx] = makeCanvas(512, 1024);
  const rng = mulberry32(707);

  ctx.fillStyle = '#85898d';
  ctx.fillRect(0, 0, 512, 1024);
  hctx.fillStyle = '#888888';
  hctx.fillRect(0, 0, 512, 1024);

  for (let i = 0; i < 8000; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(24,26,28,0.08)';
    ctx.fillRect(rng() * 512, rng() * 1024, 2, 2);
  }

  for (const y0 of [42, 534]) {
    // Deep beveled stone frame
    ctx.strokeStyle = '#5c6064';
    ctx.lineWidth = 16;
    ctx.strokeRect(36, y0, 440, 444);
    ctx.strokeStyle = '#aeb3b8';
    ctx.lineWidth = 6;
    ctx.strokeRect(52, y0 + 16, 408, 412);
    hctx.strokeStyle = '#f0f0f0';
    hctx.lineWidth = 18;
    hctx.strokeRect(36, y0, 440, 444);

    // Recessed inner stone relief carving (cloud dragon & lotus rosette)
    const cx = 256;
    const cy = y0 + 222;
    ctx.fillStyle = '#75797d';
    ctx.fillRect(60, y0 + 24, 392, 396);
    hctx.fillStyle = '#4e4e4e';
    hctx.fillRect(60, y0 + 24, 392, 396);

    ctx.strokeStyle = '#b6bcc2';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(cx, cy, 118, 0, Math.PI * 2);
    ctx.stroke();
    hctx.strokeStyle = '#e8e8e8';
    hctx.lineWidth = 16;
    hctx.beginPath();
    hctx.arc(cx, cy, 118, 0, Math.PI * 2);
    hctx.stroke();

    // Carved 8-petal stone lotus & corner cloud scrolls
    for (let p = 0; p < 8; p++) {
      const a = (p / 8) * Math.PI * 2;
      const px = cx + Math.cos(a) * 66;
      const py = cy + Math.sin(a) * 66;
      ctx.fillStyle = '#a4aab0';
      ctx.beginPath();
      ctx.ellipse(px, py, 34, 18, a, 0, Math.PI * 2);
      ctx.fill();
      hctx.fillStyle = '#dcdcdc';
      hctx.beginPath();
      hctx.ellipse(px, py, 34, 18, a, 0, Math.PI * 2);
      hctx.fill();
    }
    ctx.fillStyle = '#bcc2c8';
    ctx.beginPath();
    ctx.arc(cx, cy, 28, 0, Math.PI * 2);
    ctx.fill();
    hctx.fillStyle = '#f6f6f6';
    hctx.beginPath();
    hctx.arc(cx, cy, 28, 0, Math.PI * 2);
    hctx.fill();
  }

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    normalMap: heightToNormalMap(hc, 2.4, 1, 1, true),
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughness: 0.84,
    metalness: 0.03
  });
}

/** 2-lane brushed concrete-slab mountain access road w/ expansion joints & dashed centerline (`H04`, `H05`) */
function makeMountainRoadMat(): THREE.MeshStandardMaterial {
  const S = 512;
  const rng = mulberry32(804);
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);

  ctx.fillStyle = '#b8b3a6';
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#a8a8a8';
  hctx.fillRect(0, 0, S, S);

  // Subtle tire tracks & aggregate wear
  for (let i = 0; i < 8500; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,252,246,0.06)' : 'rgba(64,58,50,0.08)';
    ctx.fillRect(rng() * S, rng() * S, 2, 2);
  }
  ctx.fillStyle = 'rgba(72,68,62,0.12)';
  ctx.fillRect(108, 0, 56, S);
  ctx.fillRect(348, 0, 56, S);

  // Transverse concrete slab expansion joints
  ctx.fillStyle = 'rgba(68,64,58,0.52)';
  ctx.fillRect(0, 254, S, 4);
  ctx.fillRect(254, 0, 4, S);
  hctx.fillStyle = '#303030';
  hctx.fillRect(0, 254, S, 5);
  hctx.fillRect(254, 0, 5, S);

  // Dashed golden-yellow centerline & crisp white edge stripes
  ctx.fillStyle = '#eab308';
  ctx.fillRect(250, 28, 12, 160);
  ctx.fillRect(250, 294, 12, 160);
  ctx.fillStyle = 'rgba(248,250,252,0.82)';
  ctx.fillRect(22, 0, 10, S);
  ctx.fillRect(S - 32, 0, 10, S);

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 18),
    normalMap: heightToNormalMap(hc, 1.4, 1, 18),
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.86,
    metalness: 0.02
  });
}

/** Quảng Ngãi valley emerald & golden rice paddy mosaic (`H03`, `H06`) */
function makeRicePaddyMat(): THREE.MeshStandardMaterial {
  const S = 1024;
  const rng = mulberry32(906);
  const [c, ctx] = makeCanvas(S, S);

  const paddyTones = ['#4b8832', '#5e9b39', '#3f762b', '#76aa42', '#9ab646', '#c2b44c', '#538f34'];
  ctx.fillStyle = '#6c7c48';
  ctx.fillRect(0, 0, S, S);

  // Irregular patchwork of rectangular valley paddy fields separated by narrow earthen bunds
  const rows = 8;
  const rh = S / rows;
  for (let r = 0; r < rows; r++) {
    let x = 0;
    while (x < S) {
      const pw = Math.min(S - x, 96 + Math.floor(rng() * 140));
      const col = paddyTones[Math.floor(rng() * paddyTones.length)];
      ctx.fillStyle = col;
      ctx.fillRect(x + 4, r * rh + 4, pw - 8, rh - 8);

      // Subtle crop row ripples
      ctx.fillStyle = 'rgba(255,255,235,0.06)';
      for (let ry = r * rh + 10; ry < (r + 1) * rh - 8; ry += 8) {
        ctx.fillRect(x + 6, ry, pw - 12, 2);
      }
      x += pw;
    }
  }
  // Thin reflective irrigation ditches
  ctx.fillStyle = 'rgba(75,132,153,0.45)';
  ctx.fillRect(0, 508, S, 8);
  ctx.fillRect(508, 0, 8, S);

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 6, 6),
    roughness: 0.82,
    metalness: 0.04
  });
}

/** Lush multi-tone seamless Quảng Ngãi woodland mountain slope texture (`H04`, `H05`) */
function makeMountainWoodlandMat(): THREE.MeshStandardMaterial {
  const S = 1024;
  const rng = mulberry32(5011);
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);

  ctx.fillStyle = '#365d2a';
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, S, S);

  const canopyTones = ['#24401f', '#355c29', '#4a7634', '#608c3e', '#76a044', '#5c5234'];
  for (let i = 0; i < 420; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const rad = 24 + rng() * 68;
    const tone = canopyTones[Math.floor(rng() * canopyTones.length)];
    for (const wx of [-S, 0, S]) {
      for (const wy of [-S, 0, S]) {
        const px = x + wx;
        const py = y + wy;
        if (px + rad < 0 || px - rad > S || py + rad < 0 || py - rad > S) continue;
        const g = ctx.createRadialGradient(px, py, 2, px, py, rad);
        g.addColorStop(0, `${tone}99`);
        g.addColorStop(1, `${tone}00`);
        ctx.fillStyle = g;
        ctx.fillRect(px - rad, py - rad, rad * 2, rad * 2);

        const hg = hctx.createRadialGradient(px, py, 2, px, py, rad * 0.7);
        hg.addColorStop(0, 'rgba(210,210,210,0.28)');
        hg.addColorStop(1, 'rgba(128,128,128,0)');
        hctx.fillStyle = hg;
        hctx.fillRect(px - rad, py - rad, rad * 2, rad * 2);
      }
    }
  }

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 16, 16),
    normalMap: heightToNormalMap(hc, 1.8, 16, 16),
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.94,
    metalness: 0.01
  });
}

// =========================================================================
// CORE UPGRADED 1024×1024 PAGODA EXTERIOR & INTERIOR MATERIALS
// =========================================================================

/** Deeply ribbed cylindrical imperial-gold glazed `ngói ống` roof tiles (`1024×1024`, `D04`–`D06`) */
function makeGoldRoofTileMat(): THREE.MeshStandardMaterial {
  const S = 1024;
  const rng = mulberry32(202601);
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);

  ctx.fillStyle = '#a8760c';
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#1c1c1c';
  hctx.fillRect(0, 0, S, S);

  const cols = 16;
  const rows = 12;
  const tw = S / cols;
  const th = S / rows;

  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const x = col * tw;
      const y = r * th;
      const v = Math.round((rng() - 0.5) * 18);
      const cr = Math.min(254, Math.max(206, 234 + v));
      const cg = Math.min(212, Math.max(154, 186 + Math.round(v * 0.85)));
      const cb = Math.min(82, Math.max(24, 40 + Math.round(v * 0.4)));

      // Cylindrical tubular `ngói ống` profile with bright glazed ridge specular
      const tg = ctx.createLinearGradient(x, y, x + tw, y);
      tg.addColorStop(0, `rgb(${cr - 58},${cg - 48},${cb - 16})`);
      tg.addColorStop(0.22, `rgb(${cr},${cg},${cb})`);
      tg.addColorStop(0.42, `rgb(${Math.min(255, cr + 22)},${Math.min(242, cg + 26)},${cb + 42})`);
      tg.addColorStop(0.74, `rgb(${cr - 8},${cg - 8},${cb})`);
      tg.addColorStop(1, `rgb(${cr - 64},${cg - 54},${cb - 18})`);
      ctx.fillStyle = tg;
      ctx.fillRect(x + 1, y + 1, tw - 2, th - 2);

      // Deep overlapping barrel-tile lip shadow
      ctx.fillStyle = 'rgba(62,36,4,0.56)';
      ctx.fillRect(x, y + th - 7, tw, 7);

      const hg = hctx.createLinearGradient(x, y, x + tw, y);
      hg.addColorStop(0, '#181818');
      hg.addColorStop(0.46, '#fafafa');
      hg.addColorStop(1, '#181818');
      hctx.fillStyle = hg;
      hctx.fillRect(x + 1, y + 1, tw - 2, th - 7);
    }
  }

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 5, 3),
    normalMap: heightToNormalMap(hc, 2.8, 5, 3),
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughness: 0.28,
    metalness: 0.16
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

function makeSeamlessCrushedGraniteMat(baseHex: string, seed: number, rx: number, ry: number): THREE.MeshStandardMaterial {
  const S = 512;
  const rng = mulberry32(seed);
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, S, S);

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

  ctx.fillStyle = '#3d1f18';
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#545454';
  hctx.fillRect(0, 0, S, S);

  ctx.strokeStyle = '#633224';
  ctx.lineWidth = 22;
  ctx.strokeRect(14, 14, S - 28, S - 28);
  hctx.strokeStyle = '#e0e0e0';
  hctx.lineWidth = 22;
  hctx.strokeRect(14, 14, S - 28, S - 28);

  // Carved diagonal `chữ Vạn` swastika-lattice tracery (`D01`, `D09`)
  ctx.strokeStyle = '#d9a72a';
  ctx.lineWidth = 5;
  hctx.strokeStyle = '#ececec';
  hctx.lineWidth = 6;
  const cell = 64;
  for (let x = 44; x < S - 64; x += cell) {
    for (let y = 44; y < 328; y += cell) {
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

  ctx.fillStyle = '#311711';
  ctx.fillRect(42, 348, S - 84, 122);
  ctx.strokeStyle = '#e5b526';
  ctx.lineWidth = 5;
  ctx.strokeRect(42, 348, S - 84, 122);
  ctx.fillStyle = '#d9a72a';
  ctx.beginPath();
  ctx.arc(S * 0.5, 409, 34, 0, Math.PI * 2);
  ctx.fill();

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    normalMap: heightToNormalMap(hc, 2.2, 1, 1, true),
    normalScale: new THREE.Vector2(0.82, 0.82),
    roughness: 0.4,
    metalness: 0.14
  });
}

/** Crimson `chữ Triện` pierced key-fret `cửa võng` outlined in cream-gold w/ solid gold sun discs (`D09`) */
function makeCrimsonBracketMat(): THREE.MeshStandardMaterial {
  const S = 512;
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);
  ctx.fillStyle = '#8c1e22';
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#707070';
  hctx.fillRect(0, 0, S, S);

  ctx.strokeStyle = '#ebd27a';
  ctx.lineWidth = 8;
  hctx.strokeStyle = '#ececec';
  hctx.lineWidth = 8;
  for (let x = 0; x < S; x += 128) {
    for (const target of [ctx, hctx]) {
      target.strokeRect(x + 12, 20, 104, 104);
      target.strokeRect(x + 30, 38, 68, 68);
      target.strokeRect(x + 12, S - 124, 104, 104);
    }
  }
  // Centered gleaming solid gold sun disc (`D09`)
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(256, 256, 62, 0, Math.PI * 2);
  ctx.fill();
  hctx.fillStyle = '#ffffff';
  hctx.beginPath();
  hctx.arc(256, 256, 62, 0, Math.PI * 2);
  hctx.fill();

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 3, 1),
    normalMap: heightToNormalMap(hc, 2.0, 3, 1),
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.44,
    metalness: 0.14
  });
}

function makeMuralThousandBuddhaMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(1024, 512);
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#f0cc58');
  g.addColorStop(0.38, '#dfaa2c');
  g.addColorStop(1, '#c48216');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 512);

  const rng = mulberry32(2100);
  for (let i = 0; i < 42; i++) {
    const x = rng() * 1024;
    const y = rng() * 440;
    const r = 42 + rng() * 94;
    const cg = ctx.createRadialGradient(x, y, 4, x, y, r);
    cg.addColorStop(0, 'rgba(255,244,195,0.34)');
    cg.addColorStop(1, 'rgba(255,244,195,0)');
    ctx.fillStyle = cg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 18; col++) {
      const x = 28 + col * 56 + (row % 2) * 24;
      const y = 44 + row * 78;
      ctx.fillStyle = 'rgba(255,242,175,0.46)';
      ctx.beginPath();
      ctx.arc(x, y, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(154,90,14,0.68)';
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
    emissive: new THREE.Color(0xffd268),
    emissiveIntensity: 0.14,
    roughness: 0.56
  });
}

function makeSkyCeilingMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(512, 512);
  const g = ctx.createLinearGradient(0, 0, 512, 512);
  g.addColorStop(0, '#4b8df8');
  g.addColorStop(0.5, '#72aafb');
  g.addColorStop(1, '#5492f6');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  const rng = mulberry32(4840);
  for (let i = 0; i < 52; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const rx = 28 + rng() * 72;
    const ry = 18 + rng() * 44;
    const cg = ctx.createRadialGradient(x, y, 4, x, y, rx);
    cg.addColorStop(0, 'rgba(246,251,255,0.78)');
    cg.addColorStop(0.55, 'rgba(222,236,252,0.38)');
    cg.addColorStop(1, 'rgba(222,236,252,0)');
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
    emissiveIntensity: 0.24,
    roughness: 0.8
  });
}

/**
 * AAA 1024×1024 Tiền Sảnh Coffered Ceiling (`C05` / `yt2026_tiensanh_ceiling_dragon_lotus.jpg`):
 * Alternating Burnt-Amber 12-Petal Lotus/Crane Coffer + Cobalt-Framed Sinuous Dragon Coffer!
 */
function makeTienSanhCeilingMat(): THREE.MeshStandardMaterial {
  const S = 1024;
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);

  ctx.fillStyle = '#c87e1c';
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#686868';
  hctx.fillRect(0, 0, S, S);

  const drawCofferFrame = (x0: number, y0: number) => {
    ctx.strokeStyle = '#9e1c1c';
    ctx.lineWidth = 28;
    ctx.strokeRect(x0 + 14, y0 + 14, 484, 484);
    ctx.strokeStyle = '#258e8c';
    ctx.lineWidth = 14;
    ctx.strokeRect(x0 + 36, y0 + 36, 440, 440);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 6;
    ctx.strokeRect(x0 + 48, y0 + 48, 416, 416);

    hctx.strokeStyle = '#f2f2f2';
    hctx.lineWidth = 30;
    hctx.strokeRect(x0 + 15, y0 + 15, 482, 482);
  };

  const drawLotusCoffer = (x0: number, y0: number) => {
    drawCofferFrame(x0, y0);
    ctx.fillStyle = '#d88b1c';
    ctx.fillRect(x0 + 54, y0 + 54, 404, 404);
    const cx = x0 + 256;
    const cy = y0 + 256;

    // 12-petal gold & sky-blue lotus medallion inside key-fret crimson ring (`C05`)
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.arc(cx, cy, 108, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#38a6d8';
    ctx.beginPath();
    ctx.arc(cx, cy, 92, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 6;
    ctx.stroke();

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.save();
      ctx.translate(cx + Math.cos(a) * 52, cy + Math.sin(a) * 52);
      ctx.rotate(a);
      ctx.fillStyle = i % 2 === 0 ? '#f6d248' : '#38b2ac';
      ctx.beginPath();
      ctx.ellipse(0, 0, 30, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      hctx.fillStyle = '#ececec';
      hctx.beginPath();
      hctx.arc(cx + Math.cos(a) * 52, cy + Math.sin(a) * 52, 16, 0, Math.PI * 2);
      hctx.fill();
    }
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.fill();

    // 2 flanking sky-blue Dharma Wheels + 4 golden flying cranes
    for (const [wx, wy] of [
      [cx, y0 + 106],
      [cx, y0 + 406]
    ] as const) {
      ctx.fillStyle = '#3b73c9';
      ctx.beginPath();
      ctx.arc(wx, wy, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 4;
      ctx.stroke();
      for (let s = 0; s < 8; s++) {
        const sa = (s / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.lineTo(wx + Math.cos(sa) * 35, wy + Math.sin(sa) * 35);
        ctx.stroke();
      }
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(wx, wy, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const [hx, hy] of [
      [x0 + 114, y0 + 174],
      [x0 + 398, y0 + 174],
      [x0 + 114, y0 + 338],
      [x0 + 398, y0 + 338]
    ] as const) {
      ctx.fillStyle = '#f5d252';
      ctx.beginPath();
      ctx.ellipse(hx, hy, 28, 10, 0.35, 0, Math.PI * 2);
      ctx.ellipse(hx, hy, 10, 28, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const drawDragonCoffer = (x0: number, y0: number) => {
    drawCofferFrame(x0, y0);
    // Royal cobalt-blue stepped frame around burnt-orange inner field (`C05`)
    ctx.fillStyle = '#38559e';
    ctx.fillRect(x0 + 54, y0 + 54, 404, 404);
    ctx.fillStyle = '#c87e1c';
    ctx.fillRect(x0 + 96, y0 + 96, 320, 320);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 4;
    ctx.strokeRect(x0 + 96, y0 + 96, 320, 320);

    // Sinuous 3D golden-emerald celestial dragon (`Rồng`) + swirling clouds
    ctx.strokeStyle = '#249888';
    ctx.lineWidth = 28;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0 + 136, y0 + 356);
    ctx.bezierCurveTo(x0 + 140, y0 + 160, x0 + 340, y0 + 350, x0 + 368, y0 + 156);
    ctx.stroke();

    ctx.strokeStyle = '#f5cc42';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(x0 + 136, y0 + 356);
    ctx.bezierCurveTo(x0 + 140, y0 + 160, x0 + 340, y0 + 350, x0 + 368, y0 + 156);
    ctx.stroke();

    hctx.strokeStyle = '#f2f2f2';
    hctx.lineWidth = 28;
    hctx.beginPath();
    hctx.moveTo(x0 + 136, y0 + 356);
    ctx.bezierCurveTo(x0 + 140, y0 + 160, x0 + 340, y0 + 350, x0 + 368, y0 + 156);
    hctx.stroke();

    // Crimson dragon head crest & fiery pearl
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(x0 + 368, y0 + 156, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(x0 + 256, y0 + 186, 16, 0, Math.PI * 2);
    ctx.fill();
  };

  // Checkerboard of alternating Lotus-Crane & Cobalt-Dragon coffers!
  drawLotusCoffer(0, 0);
  drawDragonCoffer(512, 0);
  drawDragonCoffer(0, 512);
  drawLotusCoffer(512, 512);

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 3, 1),
    normalMap: heightToNormalMap(hc, 2.2, 3, 1),
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.34,
    metalness: 0.36
  });
}

/** AAA 1024×1024 Polychrome 64 Bas-Relief Murals Atlas (`B01`, `B04`, `B05`) */
function makeBasReliefAtlasMat(): THREE.MeshStandardMaterial {
  const S = 1024;
  const rng = mulberry32(6464);
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);

  ctx.fillStyle = '#7e632a';
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#e8e8e8';
  hctx.fillRect(0, 0, S, S);

  const scenes = [
    { sky: '#6eb0e0', hill: '#3d7a36', roof: '#e4b438', robe: '#c64622', extra: 'elephant' },
    { sky: '#8ec4e6', hill: '#2f6f44', roof: '#d99a26', robe: '#b62a24', extra: 'bodhi' },
    { sky: '#d8be74', hill: '#4b823b', roof: '#e8c456', robe: '#c4481c', extra: 'pavilion' },
    { sky: '#639ec9', hill: '#356b48', roof: '#dfaa32', robe: '#8e2d3b', extra: 'lotus' }
  ] as const;

  for (let gy = 0; gy < 2; gy++) {
    for (let gx = 0; gx < 2; gx++) {
      const sc = scenes[gy * 2 + gx];
      const x = gx * 512 + 24;
      const y = gy * 512 + 24;
      const w = 464;
      const h = 464;

      // Sky & emerald mountain hills (`B04`, `B05`)
      const sg = ctx.createLinearGradient(x, y, x, y + h * 0.6);
      sg.addColorStop(0, sc.sky);
      sg.addColorStop(1, '#dceef7');
      ctx.fillStyle = sg;
      ctx.fillRect(x, y, w, h * 0.58);

      ctx.fillStyle = sc.hill;
      ctx.beginPath();
      ctx.moveTo(x, y + h);
      ctx.lineTo(x, y + h * 0.56);
      ctx.quadraticCurveTo(x + w * 0.25, y + h * 0.36, x + w * 0.52, y + h * 0.54);
      ctx.quadraticCurveTo(x + w * 0.78, y + h * 0.4, x + w, y + h * 0.56);
      ctx.lineTo(x + w, y + h);
      ctx.closePath();
      ctx.fill();

      hctx.fillStyle = '#5c5c5c';
      hctx.fillRect(x, y, w, h);

      // Golden temple pavilion or Bodhi tree canopy in background
      ctx.fillStyle = sc.roof;
      ctx.beginPath();
      ctx.moveTo(x + 48, y + 188);
      ctx.lineTo(x + 150, y + 114);
      ctx.lineTo(x + 252, y + 188);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#8b2d1c';
      ctx.fillRect(x + 76, y + 188, 148, 92);

      // Optional white elephant motif (`B01` left wall!)
      if (sc.extra === 'elephant') {
        ctx.fillStyle = '#dde4ea';
        ctx.beginPath();
        ctx.ellipse(x + 344, y + 324, 62, 42, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x + 292, y + 306, 28, 0, Math.PI * 2);
        ctx.fill();
      }

      // Central Buddha figure with golden halo & disciples
      const bx = x + w * 0.5;
      const by = y + h * 0.54;
      ctx.fillStyle = '#f5d252';
      ctx.beginPath();
      ctx.arc(bx, by - 36, 52, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = sc.robe;
      ctx.beginPath();
      ctx.ellipse(bx, by + 64, 68, 72, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#e5b9a6';
      ctx.beginPath();
      ctx.arc(bx, by - 34, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1b1d22';
      ctx.beginPath();
      ctx.arc(bx, by - 44, 22, Math.PI, 0);
      ctx.fill();

      hctx.fillStyle = '#e6e6e6';
      hctx.beginPath();
      hctx.arc(bx, by - 34, 28, 0, Math.PI * 2);
      hctx.ellipse(bx, by + 64, 68, 72, 0, Math.PI, 0);
      hctx.fill();

      // Flanking crimson/saffron robed monks & foliage trees
      for (let k = 0; k < 4; k++) {
        const mx = x + 64 + k * 110;
        const my = y + 360 + (rng() - 0.5) * 20;
        if (Math.abs(mx - bx) < 60) continue;
        ctx.fillStyle = k % 2 === 0 ? '#c4481c' : '#b62a24';
        ctx.beginPath();
        ctx.ellipse(mx, my + 24, 24, 42, 0, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#e5b9a6';
        ctx.beginPath();
        ctx.arc(mx, my - 18, 14, 0, Math.PI * 2);
        ctx.fill();
        hctx.fillStyle = '#d4d4d4';
        hctx.beginPath();
        hctx.arc(mx, my, 24, 0, Math.PI * 2);
        hctx.fill();
      }

      // Recessed beveled dark bronze-gold frame
      ctx.strokeStyle = '#7e632a';
      ctx.lineWidth = 14;
      ctx.strokeRect(x, y, w, h);
      ctx.strokeStyle = '#dfb23b';
      ctx.lineWidth = 4;
      ctx.strokeRect(x + 8, y + 8, w - 16, h - 16);
    }
  }

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    normalMap: heightToNormalMap(hc, 2.1, 1, 1, true),
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughness: 0.56,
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

/** 5-panel mahogany & gold `CÚNG DƯỜNG TAM BẢO` altar (`Wheel–Lotus–Wheel–Lotus–Wheel`, `B06`) */
function makeAltarWoodMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(1024, 384);
  const [hc, hctx] = makeCanvas(1024, 384);
  ctx.fillStyle = '#4b1a16';
  ctx.fillRect(0, 0, 1024, 384);
  hctx.fillStyle = '#606060';
  hctx.fillRect(0, 0, 1024, 384);

  ctx.strokeStyle = '#e0b234';
  ctx.lineWidth = 12;
  ctx.strokeRect(12, 12, 1000, 360);
  hctx.strokeStyle = '#ececec';
  hctx.lineWidth = 12;
  hctx.strokeRect(12, 12, 1000, 360);

  // Header band `CÚNG DƯỜNG TAM BẢO`
  ctx.fillStyle = '#3b120e';
  ctx.fillRect(28, 26, 968, 56);
  ctx.strokeStyle = '#e0b234';
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 26, 968, 56);
  ctx.fillStyle = '#facc15';
  ctx.font = '900 32px "Be Vietnam Pro", system-ui, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CÚNG DƯỜNG TAM BẢO', 512, 56);

  // 5 alternating recessed panels: Wheel — Lotus — Wheel — Lotus — Wheel (`B06`)
  const pw = 180;
  for (let i = 0; i < 5; i++) {
    const x = 34 + i * 194;
    const y = 102;
    ctx.strokeStyle = '#e0b234';
    ctx.lineWidth = 5;
    ctx.strokeRect(x, y, pw, 246);
    hctx.strokeRect(x, y, pw, 246);
    const cx = x + pw * 0.5;
    const cy = y + 123;

    if (i % 2 === 0) {
      // 8-spoked Dharma Wheel
      ctx.beginPath();
      ctx.arc(cx, cy, 48, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 16, 0, Math.PI * 2);
      ctx.stroke();
      for (let s = 0; s < 8; s++) {
        const a = (s / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * 48, cy + Math.sin(a) * 48);
        ctx.stroke();
      }
      hctx.strokeStyle = '#f0f0f0';
      hctx.lineWidth = 6;
      hctx.beginPath();
      hctx.arc(cx, cy, 48, 0, Math.PI * 2);
      hctx.stroke();
    } else {
      // 7-petal golden lotus blossom
      ctx.fillStyle = '#e0b234';
      for (let p = -3; p <= 3; p++) {
        const ang = p * 0.36;
        ctx.save();
        ctx.translate(cx + Math.sin(ang) * 28, cy + 16 - Math.cos(ang) * 20);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.ellipse(0, 0, 12, 34, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      hctx.fillStyle = '#f0f0f0';
      hctx.beginPath();
      hctx.arc(cx, cy, 40, 0, Math.PI * 2);
      hctx.fill();
    }
  }

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    normalMap: heightToNormalMap(hc, 2.0, 1, 1, true),
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughness: 0.34,
    metalness: 0.24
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

  for (let i = 0; i < 210; i++) {
    const a = rng() * Math.PI * 2;
    const rad = Math.sqrt(rng()) * 106;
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

/**
 * AAA 1024×1024 Giant 10-Lobed Emerald Lotus Leaf Canopy (`G04`)
 * Mottled deep forest / emerald / chartreuse blade with raised ochre-yellow (`#B5942C`) bifurcating radial veins!
 */
function makeLotusLeafMat(): THREE.MeshStandardMaterial {
  const S = 1024;
  const rng = mulberry32(4044);
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);

  const g = ctx.createRadialGradient(512, 512, 24, 512, 512, 512);
  g.addColorStop(0, '#4ea846');
  g.addColorStop(0.55, '#34903e');
  g.addColorStop(1, '#246b30');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#747474';
  hctx.fillRect(0, 0, S, S);

  // Mottled sunlit chartreuse & deep forest botanical patches (`G04`)
  for (let i = 0; i < 240; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const r = 24 + rng() * 68;
    const patch = ctx.createRadialGradient(x, y, 2, x, y, r);
    patch.addColorStop(0, rng() > 0.45 ? 'rgba(120,176,60,0.28)' : 'rgba(24,78,36,0.32)');
    patch.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = patch;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // 10 primary raised ochre-yellow (`#B5942C`) radial veins bifurcating into Y-branches near rim!
  ctx.lineCap = 'round';
  hctx.lineCap = 'round';
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const mx = 512 + Math.cos(a) * 310;
    const my = 512 + Math.sin(a) * 310;
    const ex = 512 + Math.cos(a) * 498;
    const ey = 512 + Math.sin(a) * 498;

    // Primary trunk vein
    ctx.strokeStyle = '#b5942c';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(512, 512);
    ctx.lineTo(mx, my);
    ctx.stroke();

    hctx.strokeStyle = '#f8f8f8';
    hctx.lineWidth = 14;
    hctx.beginPath();
    hctx.moveTo(512, 512);
    hctx.lineTo(mx, my);
    hctx.stroke();

    // Bifurcating Y-veins out to leaf lobes
    for (const da of [-0.17, 0, 0.17]) {
      const bx = 512 + Math.cos(a + da) * 494;
      const by = 512 + Math.sin(a + da) * 494;
      ctx.strokeStyle = '#c4a438';
      ctx.lineWidth = da === 0 ? 7 : 6;
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(da === 0 ? ex : bx, da === 0 ? ey : by);
      ctx.stroke();

      hctx.strokeStyle = '#e0e0e0';
      hctx.lineWidth = 8;
      hctx.beginPath();
      hctx.moveTo(mx, my);
      hctx.lineTo(da === 0 ? ex : bx, da === 0 ? ey : by);
      hctx.stroke();
    }
  }
  // Central stem hub highlight
  ctx.fillStyle = '#c8aa44';
  ctx.beginPath();
  ctx.arc(512, 512, 34, 0, Math.PI * 2);
  ctx.fill();
  hctx.fillStyle = '#ffffff';
  hctx.beginPath();
  hctx.arc(512, 512, 34, 0, Math.PI * 2);
  hctx.fill();

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    normalMap: heightToNormalMap(hc, 2.4, 1, 1, true),
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughness: 0.56,
    side: THREE.DoubleSide
  });
}

function makeLotusBudPinkMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(256, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#e698a0');
  g.addColorStop(0.42, '#f2bcc4');
  g.addColorStop(1, '#efece6');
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
// MAIN FACTORY & CLEAN DISPOSE (ALL 73 PBR KEYS!)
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
  const mandorlaFlameMat = makeMandorlaFlameMat();
  const signChuaMinhDuc = makePlaqueMat('CHÙA MINH ĐỨC', '#e8c632', '#b81d24', '#a16207', 768, 192, 74);
  const signDaiHungBaoDien = makePlaqueMat('ĐẠI HÙNG BẢO ĐIỆN', '#991b1b', '#facc15', '#f59e0b', 768, 192, 62);
  const signRidgeCrest = makePlaqueMat('明德禪寺', '#e8c632', '#b81d24', '#92400e', 512, 160, 78);
  const signThienMaSon = makePlaqueMat('THIÊN MÃ SƠN', '#767a7e', '#f8fafc', '#94a3b8', 768, 160, 68);
  const signCungDuong = makePlaqueMat('CÚNG DƯỜNG TAM BẢO', '#501b16', '#facc15', '#dfb23b', 512, 112, 34);

  const bank: MinhDucMaterialBank = {
    // Exterior Pagoda & Quadrangle
    goldRoofTile: makeGoldRoofTileMat(),
    goldRidge: new THREE.MeshStandardMaterial({ color: 0xd9a72a, roughness: 0.26, metalness: 0.68 }),
    goldWall: makeStuccoMat('#e4a216', 101, 0.76, 3, 2),
    goldColumn: new THREE.MeshStandardMaterial({ color: 0xbb9d4c, roughness: 0.26, metalness: 0.6 }),
    crimsonBracket: makeCrimsonBracketMat(),
    celadonCeiling: makeStuccoMat('#84b8a4', 105, 0.74, 2, 2),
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
    statueLotusGrey: makeStuccoMat('#d8dce0', 302, 0.7, 4, 2, 0.03),
    pewterVase: new THREE.MeshStandardMaterial({ color: 0x9da4aa, roughness: 0.22, metalness: 0.86 }),
    urnaRed: new THREE.MeshStandardMaterial({ color: 0xa81e28, roughness: 0.18, metalness: 0.12 }),
    statueWindowDark: new THREE.MeshStandardMaterial({ color: 0x1a2129, roughness: 0.45, metalness: 0.15 }),

    // Đại Hùng Bảo Điện & Tiền Sảnh Interiors (AAA non-striped brocade!)
    buddhaSkin: new THREE.MeshStandardMaterial({ color: 0xd69b84, roughness: 0.52, metalness: 0.02 }),
    robeCrimson: makeImperialRobeBrocadeMat('#b62a24', '#7e1916', '#e5ba42', 401, 'adida'),
    robeSaffron: makeImperialRobeBrocadeMat('#c4481c', '#8b2d0e', '#e8be42', 402, 'thichca'),
    robePlum: makeImperialRobeBrocadeMat('#6d2a5c', '#461b3c', '#d8a838', 403, 'duocsu'),
    lotusIvory: makeStuccoMat('#f2ede2', 404, 0.4, 2, 2, 0.05),
    muralThousandBuddha,
    skyCeiling: makeSkyCeilingMat(),
    tienSanhCeiling: makeTienSanhCeilingMat(),
    basReliefAtlas: makeBasReliefAtlasMat(),
    crimsonCarpet: makeCrimsonCarpetMat(),
    altarWood: makeAltarWoodMat(),
    jewelTeal: new THREE.MeshStandardMaterial({ color: 0x0b6872, roughness: 0.25, metalness: 0.68 }),
    jewelViolet: new THREE.MeshStandardMaterial({ color: 0x2f3d8a, roughness: 0.25, metalness: 0.68 }),
    jewelEmerald: new THREE.MeshStandardMaterial({ color: 0x4c7a3c, roughness: 0.25, metalness: 0.68 }),
    jewelCopper: new THREE.MeshStandardMaterial({ color: 0xb84432, roughness: 0.25, metalness: 0.68 }),
    jewelGold: new THREE.MeshStandardMaterial({ color: 0xdfb434, roughness: 0.2, metalness: 0.85 }),

    // Exact Temple Signage & Flags
    signChuaMinhDuc,
    signDaiHungBaoDien,
    signRidgeCrest,
    signThienMaSon,
    signCungDuong,
    buddhistFlags: makeBuddhistFlagsMat(),

    // Núi Thiên Mã, Sông Trà Khúc, Cầu Cổ Lũy, Biển Đông & Gardens
    mountainForest: makeMountainWoodlandMat(),
    riverWater,
    seaWater,
    sandbar: makeStuccoMat('#d4a476', 502, 0.88, 10, 10),
    bridgeWhite: makeStuccoMat('#e4e7ea', 503, 0.54, 2, 2, 0.06),
    bridgeRedCable: new THREE.MeshStandardMaterial({ color: 0xc62f35, roughness: 0.42, metalness: 0.35 }),
    bridgeAsphalt: makeBridgeAsphaltMat(),
    bridgeTerracotta: makeStuccoMat('#9a5d5c', 504, 0.78, 1, 20),
    pineFoliage: makeFoliageCutoutMat('#243e20', '#35522e', '#4f763c', 601),
    bodhiFoliage: makeFoliageCutoutMat('#245220', '#3d7230', '#6ca844', 602),
    lotusLeafGreen: makeLotusLeafMat(),
    lotusBudPink: makeLotusBudPinkMat(),
    bronzeIncense: new THREE.MeshStandardMaterial({ color: 0x9b7e3e, roughness: 0.34, metalness: 0.74 }),
    bougainvillea: makeFoliageCutoutMat('#1f441c', '#2d5c26', '#4a7f34', 603, '#d92b9c'),
    millstoneGrey: makeGraniteSlabMat('#8e8e88', 2, 604, 2, 2, 0.92),
    incenseSmoke: makeIncenseSmokeMat(),

    // AAA Phase 2B Ultra-Detail Sculpture, Colonnade, Podium & Valley Materials
    quanAmFaceMat: makeSculptedFaceMat('quanam'),
    buddhaFaceMat: makeSculptedFaceMat('buddha21m'),
    tienSanhFaceMat: makeSculptedFaceMat('tiensanh'),
    diLacFaceMat: makeSculptedFaceMat('dilac'),
    snailCurlHairMat: makeSnailCurlHairMat(),
    ceruleanBibMat: makeCeruleanBibMat(),
    mandorlaFlameMat,
    statueLotusCarvedMat: makeStatueLotusCarvedMat(),
    oceanWaveFriezeMat: makeOceanWaveFriezeMat(),
    colonnadePanel2FMat: makeColonnadePanel2FMat(),
    turquoiseCloudFriezeMat: makeTurquoiseCloudFriezeMat(),
    podiumBasReliefMat: makePodiumBasReliefMat(),
    asphaltRoadMat: makeMountainRoadMat(),
    ricePaddyMat: makeRicePaddyMat(),

    setNightGlow: (factor: number) => {
      const f = Math.max(0, Math.min(1, factor));
      nightLedGold.emissiveIntensity = 0.22 + f * 2.4;
      nightLedWhite.emissiveIntensity = 0.2 + f * 2.2;
      muralThousandBuddha.emissiveIntensity = 0.16 + f * 0.34;
      mandorlaFlameMat.emissiveIntensity = 0.22 + f * 0.42;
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
