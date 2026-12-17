import * as THREE from 'three';

export interface MaterialBank {
  // Gate & Fence (2025-2026 exact dusty mauve-taupe, slate blue-grey cornice, butter-cream columns & LED board)
  gateTaupeWall: THREE.MeshStandardMaterial;
  gateSlateTrim: THREE.MeshStandardMaterial;
  gateCreamStone: THREE.MeshStandardMaterial;
  gateDarkPlinth: THREE.MeshStandardMaterial;
  gateSignFrieze: THREE.MeshStandardMaterial;
  gateBackSign: THREE.MeshStandardMaterial;
  gateLedBoard: THREE.MeshStandardMaterial;
  gateBackBlueBanner: THREE.MeshStandardMaterial;
  gateNumberPlaque: THREE.MeshStandardMaterial;
  gateWarningPlaque: THREE.MeshStandardMaterial;
  fenceYellowWall: THREE.MeshStandardMaterial;
  fenceCreamBar: THREE.MeshStandardMaterial;
  wroughtIron: THREE.MeshStandardMaterial;

  // Front-Right 3F Admin Block (Khu Hiệu Bộ), Guardhouse & 50-Year Granite Monument
  ivoryAdminWall: THREE.MeshStandardMaterial;
  sageGreenRoof: THREE.MeshStandardMaterial;
  guardGreenRoof: THREE.MeshStandardMaterial;
  adminBlueSign: THREE.MeshStandardMaterial;
  monumentGranite: THREE.MeshStandardMaterial;
  monumentGraniteRaw: THREE.MeshStandardMaterial;
  anniversary50Crest: THREE.MeshStandardMaterial;

  // 2025 Freshly Repainted 3-Story Stage Building (Lễ Đài)
  stageWhiteWall: THREE.MeshStandardMaterial;
  butterCreamWall: THREE.MeshStandardMaterial;
  goldenPilaster: THREE.MeshStandardMaterial;
  tealStageRoof: THREE.MeshStandardMaterial;
  stageStepTile: THREE.MeshStandardMaterial;
  stageSign3D: THREE.MeshStandardMaterial;
  stageRedBanner: THREE.MeshStandardMaterial;
  stageBackdrop: THREE.MeshStandardMaterial;
  stageCrest: THREE.MeshStandardMaterial;
  stageMottoBoard: THREE.MeshStandardMaterial;

  // Wings, Sheds, Sports Courts & Swimming Pool (plus backward-compatible legacy keys)
  innerYellowWall: THREE.MeshStandardMaterial;
  pinkWall: THREE.MeshStandardMaterial;
  creamTrim: THREE.MeshStandardMaterial;
  mintMetalRoof: THREE.MeshStandardMaterial;
  redClayRoof: THREE.MeshStandardMaterial;
  rearWhiteWall: THREE.MeshStandardMaterial;
  rearSkyBlueBand: THREE.MeshStandardMaterial;
  slateMetalRoof: THREE.MeshStandardMaterial;
  dayASign: THREE.MeshStandardMaterial;
  blueCorrugatedRoof: THREE.MeshStandardMaterial;
  brownShedRoof: THREE.MeshStandardMaterial;
  oliveAuditoriumRoof: THREE.MeshStandardMaterial;
  soccerTurf: THREE.MeshStandardMaterial;
  pinkishPoolDeck: THREE.MeshStandardMaterial;
  poolMosaicTile: THREE.MeshStandardMaterial;
  poolWater: THREE.MeshPhysicalMaterial;
  poolWaterNormal: THREE.CanvasTexture;
  volleyballCourt: THREE.MeshStandardMaterial;

  // Ground, Courtyard Pavers, Road & Backdrop Water
  frontPinkGreyPaver: THREE.MeshStandardMaterial;
  courtyardGreyTile: THREE.MeshStandardMaterial;
  terracottaPlaza: THREE.MeshStandardMaterial;
  concreteYard: THREE.MeshStandardMaterial;
  asphaltRoad: THREE.MeshStandardMaterial;
  sidewalkConcrete: THREE.MeshStandardMaterial;
  planterCurb: THREE.MeshStandardMaterial;
  lushGrass: THREE.MeshStandardMaterial;
  riceField: THREE.MeshStandardMaterial;
  lakeWater: THREE.MeshPhysicalMaterial;

  // Architectural Windows, Doors & 2025 Classrooms
  glassWindow: THREE.MeshPhysicalMaterial;
  windowInteriorAtlas: THREE.MeshStandardMaterial;
  aluminumFrame: THREE.MeshStandardMaterial;
  darkSteelRail: THREE.MeshStandardMaterial;
  darkInterior: THREE.MeshStandardMaterial;
  teakWood: THREE.MeshStandardMaterial;
  mahoganyWood: THREE.MeshStandardMaterial;
  deskWood: THREE.MeshStandardMaterial;
  classroomFloor: THREE.MeshStandardMaterial;
  classroomMintWall: THREE.MeshStandardMaterial;
  classroomTanTile: THREE.MeshStandardMaterial;
  skyBlueCurtain: THREE.MeshStandardMaterial;
  smartboard: THREE.MeshStandardMaterial;
  chalkboard: THREE.MeshStandardMaterial;
  bacHoPortrait: THREE.MeshStandardMaterial;
  traditionBoard: THREE.MeshStandardMaterial;
  noticeBoard: THREE.MeshStandardMaterial;
  chromeMetal: THREE.MeshStandardMaterial;
  bronzeGold: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;

  // Botanical / Realistic Foliage
  treeBark: THREE.MeshStandardMaterial;
  whitewashedBark: THREE.MeshStandardMaterial;
  terracottaPot: THREE.MeshStandardMaterial;
  foliageGreen: THREE.MeshStandardMaterial;
  foliageDeepGreen: THREE.MeshStandardMaterial;
  foliagePhuong: THREE.MeshStandardMaterial;
  bougainvilleaMagenta: THREE.MeshStandardMaterial;
  palmFrond: THREE.MeshStandardMaterial;

  // Animated Flags, Lamps & Per-Frame Shader Driver
  nationalFlag: THREE.MeshStandardMaterial;
  lampGlow: THREE.MeshStandardMaterial;
  makePennantMat: (hex: number) => THREE.MeshStandardMaterial;
  update: (elapsed: number) => void;

  // 2025–2026 Walkable Interiors & Campus Micro-Props (74-photo verified!)
  // Classroom 12A08 Micro-Details
  noiQuyHocSinh: THREE.MeshStandardMaterial;
  firstAidChart: THREE.MeshStandardMaterial;
  rearBacHoBanner: THREE.MeshStandardMaterial;
  youthSwitchPlaque: THREE.MeshStandardMaterial;
  teacherGreenCloth: THREE.MeshStandardMaterial;
  yellowDoorNotice: THREE.MeshStandardMaterial;
  maroonBaseboard: THREE.MeshStandardMaterial;
  honeyOakDesk: THREE.MeshStandardMaterial;

  // Phòng Truyền Thống (3F Khu Hiệu Bộ)
  pttWoodSlatWall: THREE.MeshStandardMaterial;
  pttCrimsonCove: THREE.MeshStandardMaterial;
  pttCreamGlossTile: THREE.MeshStandardMaterial;
  pttNationalStandardFlag: THREE.MeshStandardMaterial;
  pttLaborMedal: THREE.MeshStandardMaterial;
  pttPrincipalsBoard: THREE.MeshStandardMaterial;
  pttBlueCloth: THREE.MeshStandardMaterial;

  // Thư Viện Trường & Kho Sách (2F Stage Block Right)
  libGorkyBanner: THREE.MeshStandardMaterial;
  libDiderotBanner: THREE.MeshStandardMaterial;
  libNoticeBoard: THREE.MeshStandardMaterial;
  libRulesPlaque: THREE.MeshStandardMaterial;
  libSageFloorTile: THREE.MeshStandardMaterial;
  libBookshelfFilled: THREE.MeshStandardMaterial;
  crimsonStool: THREE.MeshStandardMaterial;

  // Phòng Tin Học VI TÍNH 1 & Phòng Thí Nghiệm Hóa – Sinh
  chemChalkboard: THREE.MeshStandardMaterial;
  chemScientistMendeleev: THREE.MeshStandardMaterial;
  chemScientistCurie: THREE.MeshStandardMaterial;
  labGraniteTop: THREE.MeshStandardMaterial;
  labWhiteTile: THREE.MeshStandardMaterial;
  pcMonitorScreen: THREE.MeshStandardMaterial;
  navyCurtain: THREE.MeshStandardMaterial;
  emeraldCurtain: THREE.MeshStandardMaterial;
  labPlaqueChem: THREE.MeshStandardMaterial;
  labPlaqueComp: THREE.MeshStandardMaterial;
  labPlaqueLib: THREE.MeshStandardMaterial;
  labPlaquePtt: THREE.MeshStandardMaterial;

  // Hội Trường (SW Auditorium)
  audGreenVelvet: THREE.MeshStandardMaterial;
  audCrimsonVelvet: THREE.MeshStandardMaterial;
  audPartyBanner: THREE.MeshStandardMaterial;
  audWhiteDadoTile: THREE.MeshStandardMaterial;
  audMaroonAwning: THREE.MeshStandardMaterial;

  // Nhà Tập Đa Năng (NW Multi-Purpose Gymnasium)
  gymSlateCourtFloor: THREE.MeshStandardMaterial;
  gymBannerSports1: THREE.MeshStandardMaterial;
  gymBannerSports2: THREE.MeshStandardMaterial;
  gymBannerSports3: THREE.MeshStandardMaterial;
  gymPictograms: THREE.MeshStandardMaterial;
  blackGranitePolished: THREE.MeshStandardMaterial;

  // Căn-tin & Outdoor Campus Micro-Props
  canteenSign: THREE.MeshStandardMaterial;
  speckledGranite: THREE.MeshStandardMaterial;
  blueWaterJug: THREE.MeshStandardMaterial;
  trashGreen240L: THREE.MeshStandardMaterial;
  benchInscriptionA3: THREE.MeshStandardMaterial;
  benchInscriptionDongNam: THREE.MeshStandardMaterial;
}

// =========================================================================
// DETERMINISTIC RNG, CANVAS HELPERS & SOBEL HEIGHT-TO-NORMAL GENERATOR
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

/** Converts a grayscale height canvas into a tangent-space RGB Normal Map via Sobel operator. */
function heightToNormalMap(
  heightCanvas: HTMLCanvasElement,
  strength: number,
  rx = 1,
  ry = 1,
  clamp = false
): THREE.CanvasTexture {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d')!;
  const src = srcCtx.getImageData(0, 0, w, h).data;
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
// SHARED ONBEFORECOMPILE SHADER ENHANCERS (ZERO EXTRA PROGRAM BLOAT!)
// =========================================================================

interface WorldWeatherOpts {
  mottleStrength?: number;  // 3–8m world-space tonal mottling (kills tiling on big walls & yards!)
  splashHeight?: number;    // Ground capillary/rain splash height in meters (default 0.55m)
  splashStrength?: number;  // Darkening at ground junction y=0..splashHeight
  streakStrength?: number;  // Tropical vertical monsoon streaks on exterior walls
  macroScale?: number;      // Inverse wavelength in 1/m (0.15 ≈ 6.5m patches)
}

/**
 * Injects world-space 3–8m FBM tonal mottling, tropical vertical rain streaks,
 * ground-splash darkening (y = 0..0.55m), and micro-roughness variation into any
 * MeshStandardMaterial. All parameters are uniforms so materials share 1 compiled program.
 */
function applyWorldWeathering(mat: THREE.MeshStandardMaterial, opts: WorldWeatherOpts = {}): THREE.MeshStandardMaterial {
  const mottleStrength = opts.mottleStrength ?? 0.16;
  const splashHeight = opts.splashHeight ?? 0.55;
  const splashStrength = opts.splashStrength ?? 0.24;
  const streakStrength = opts.streakStrength ?? 0.14;
  const macroScale = opts.macroScale ?? 0.16;

  mat.customProgramCacheKey = () => 'arch_world_weather_v1';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWeatherMottle = { value: mottleStrength };
    shader.uniforms.uSplashHeight = { value: splashHeight };
    shader.uniforms.uSplashStrength = { value: splashStrength };
    shader.uniforms.uStreakStrength = { value: streakStrength };
    shader.uniforms.uMacroScale = { value: macroScale };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vWPos;
        varying vec3 vWNorm;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vec4 _cWp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          _cWp = instanceMatrix * _cWp;
        #endif
        _cWp = modelMatrix * _cWp;
        vWPos = _cWp.xyz;
        vec3 _cWn = objectNormal;
        #ifdef USE_INSTANCING
          _cWn = mat3(instanceMatrix) * _cWn;
        #endif
        vWNorm = normalize(mat3(modelMatrix) * _cWn);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vWPos;
        varying vec3 vWNorm;
        uniform float uWeatherMottle;
        uniform float uSplashHeight;
        uniform float uSplashStrength;
        uniform float uStreakStrength;
        uniform float uMacroScale;

        float _wHash(vec2 p) {
          p = fract(p * vec2(127.1, 311.7));
          p += dot(p, p + 34.23);
          return fract(p.x * p.y);
        }
        float _wNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(_wHash(i), _wHash(i + vec2(1.0, 0.0)), u.x),
            mix(_wHash(i + vec2(0.0, 1.0)), _wHash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }
        float _wFbm(vec2 p) {
          float v = 0.0;
          v += 0.55 * _wNoise(p);
          v += 0.30 * _wNoise(p * 2.13 + vec2(17.1, 9.2));
          v += 0.15 * _wNoise(p * 4.41 + vec2(3.7, 29.4));
          return v;
        }`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        float _isWall = 1.0 - abs(vWNorm.y);
        vec2 _wUv = mix(vWPos.xz, vec2(vWPos.x + vWPos.z, vWPos.y), step(0.5, _isWall));
        float _macro = _wFbm(_wUv * uMacroScale);
        float _fine = _wNoise(_wUv * (uMacroScale * 5.2));
        float _mottleDelta = (_macro - 0.5) * 2.0 * uWeatherMottle;

        // Subtle tropical vertical monsoon staining on vertical walls
        float _streakNoise = _wFbm(vec2((vWPos.x + vWPos.z) * 1.45, vWPos.y * 0.22));
        float _streakMask = _isWall * smoothstep(0.56, 0.88, _streakNoise) * uStreakStrength;

        // Ground-contact capillary dampness & rain splashback (y = 0..uSplashHeight)
        float _splashTop = uSplashHeight + (_fine - 0.5) * 0.22;
        float _splashMask = _isWall * (1.0 - smoothstep(-0.05, max(0.08, _splashTop), vWPos.y));

        vec3 _weatherTint = mix(vec3(1.0 + _mottleDelta), vec3(0.76, 0.72, 0.66), _streakMask);
        _weatherTint = mix(_weatherTint, vec3(0.62, 0.58, 0.52), _splashMask * uSplashStrength);
        diffuseColor.rgb *= _weatherTint;`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float _rMacro = _wNoise((vWPos.xz + vWPos.y) * uMacroScale * 1.6);
        roughnessFactor = clamp(roughnessFactor + (_rMacro - 0.5) * 0.14 + _splashMask * 0.12, 0.2, 0.98);`
      );
  };
  return mat;
}

/**
 * Injects animated Voronoi RGB-dispersed underwater sunlight caustics into `poolMosaicTile`.
 */
function applyPoolCaustics(mat: THREE.MeshStandardMaterial, timeUniform: { value: number }): THREE.MeshStandardMaterial {
  mat.customProgramCacheKey = () => 'pool_voronoi_caustics_v1';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = timeUniform;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vPoolWPos;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vPoolWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vPoolWPos;
        uniform float uTime;

        vec2 _cHash2(vec2 p) {
          p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
          return fract(sin(p) * 43758.5453);
        }

        float _voronoiCaustic(vec2 uv, float t) {
          vec2 n = floor(uv);
          vec2 f = fract(uv);
          float md = 8.0;
          float md2 = 8.0;
          for (int j = -1; j <= 1; j++) {
            for (int i = -1; i <= 1; i++) {
              vec2 g = vec2(float(i), float(j));
              vec2 o = _cHash2(n + g);
              o = 0.5 + 0.44 * sin(t * 1.35 + 6.2831 * o);
              vec2 r = g + o - f;
              float d = dot(r, r);
              if (d < md) {
                md2 = md;
                md = d;
              } else if (d < md2) {
                md2 = d;
              }
            }
          }
          float edge = sqrt(md2) - sqrt(md);
          return pow(clamp(1.0 - edge * 2.1, 0.0, 1.0), 3.0);
        }`
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        float _underWater = 1.0 - smoothstep(0.06, 0.22, vPoolWPos.y);
        vec2 _cUv = vPoolWPos.xz * 0.92 + vec2(vPoolWPos.y * 0.4);
        float _cR = _voronoiCaustic(_cUv + vec2(0.028, 0.014), uTime) + 0.5 * _voronoiCaustic(_cUv * 1.65 - vec2(uTime * 0.14), -uTime * 0.85);
        float _cG = _voronoiCaustic(_cUv, uTime) + 0.5 * _voronoiCaustic(_cUv * 1.65 - vec2(uTime * 0.14), -uTime * 0.85);
        float _cB = _voronoiCaustic(_cUv - vec2(0.028, 0.014), uTime) + 0.5 * _voronoiCaustic(_cUv * 1.65 - vec2(uTime * 0.14), -uTime * 0.85);
        vec3 _causticCol = vec3(_cR * 0.92, _cG * 1.05, _cB * 1.15) * 0.58 * _underWater;
        reflectedLight.directDiffuse += _causticCol;`
      );
  };
  return mat;
}

/**
 * Injects dual-wave opposing micro-ripples & grazing Fresnel shimmer into water materials.
 */
function applyWaterRipples(
  mat: THREE.MeshPhysicalMaterial,
  timeUniform: { value: number },
  waveScale = 1.0
): THREE.MeshPhysicalMaterial {
  mat.customProgramCacheKey = () => 'water_dual_ripples_v1';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = timeUniform;
    shader.uniforms.uWaveScale = { value: waveScale };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vWaterWPos;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vWaterWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vWaterWPos;
        uniform float uTime;
        uniform float uWaveScale;`
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        vec2 _wp = vWaterWPos.xz * uWaveScale;
        float _w1 = sin(_wp.x * 2.4 + _wp.y * 1.7 + uTime * 1.9);
        float _w2 = cos(_wp.x * 1.9 - _wp.y * 2.8 - uTime * 1.55);
        float _w3 = sin((_wp.x - _wp.y) * 4.3 + uTime * 2.6);
        vec3 _ripplePerturb = vec3((_w1 + _w3 * 0.45) * 0.055, (_w2 - _w3 * 0.45) * 0.055, 0.0);
        normal = normalize(normal + _ripplePerturb);`
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        float _fresnel = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.6);
        reflectedLight.indirectSpecular += vec3(0.28, 0.44, 0.56) * _fresnel * 0.42;`
      );
  };
  return mat;
}

/**
 * Injects warm backlit Subsurface Scattering (SSS) transmittance & canopy wrap-lighting
 * into foliage materials so sunlit tropical crowns glow naturally without harsh card creases.
 */
function applyFoliageSSS(mat: THREE.MeshStandardMaterial, sssHex: number, strength = 0.42): THREE.MeshStandardMaterial {
  const sssColor = new THREE.Color(sssHex);
  mat.customProgramCacheKey = () => 'foliage_sss_v1';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSssColor = { value: sssColor };
    shader.uniforms.uSssStrength = { value: strength };
    shader.uniforms.uSunWorldDir = { value: new THREE.Vector3(-52, 68, 56).normalize() };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vFolWPos;
        varying vec3 vFolWNorm;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vec4 _fWp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          _fWp = instanceMatrix * _fWp;
        #endif
        _fWp = modelMatrix * _fWp;
        vFolWPos = _fWp.xyz;
        vec3 _fWn = objectNormal;
        #ifdef USE_INSTANCING
          _fWn = mat3(instanceMatrix) * _fWn;
        #endif
        vFolWNorm = normalize(mat3(modelMatrix) * _fWn);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vFolWPos;
        varying vec3 vFolWNorm;
        uniform vec3 uSssColor;
        uniform float uSssStrength;
        uniform vec3 uSunWorldDir;`
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        vec3 _viewWorld = normalize(cameraPosition - vFolWPos);
        float _backScatter = pow(clamp(dot(_viewWorld, -uSunWorldDir), 0.0, 1.0), 3.0);
        float _sunWrap = clamp(dot(vFolWNorm, uSunWorldDir) * 0.5 + 0.5, 0.0, 1.0);
        float _crownLift = smoothstep(1.2, 7.5, vFolWPos.y);
        vec3 _sss = diffuseColor.rgb * uSssColor * (_sunWrap * 0.32 + _backScatter * 0.85) * uSssStrength * (0.65 + 0.35 * _crownLift);
        reflectedLight.directDiffuse += _sss;`
      );
  };
  return mat;
}

// =========================================================================
// ARCHITECTURAL STUCCO, ROOFS, PAVERS & NATURAL GROUND GENERATORS
// =========================================================================

/** Photographic architectural stucco plaster (albedo + Sobel normal + roughness + world weathering). */
function makeArchitecturalPlaster(
  baseHex: string,
  opts: {
    seed: number;
    weathering?: number;
    splashStrength?: number;
    streakStrength?: number;
    roughness?: number;
    rx?: number;
    ry?: number;
    worldWeather?: boolean;
  }
): THREE.MeshStandardMaterial {
  const S = 512;
  const rng = mulberry32(opts.seed);
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, S, S);

  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, S, S);

  const baseR = Math.round((opts.roughness ?? 0.84) * 255);
  rctx.fillStyle = `rgb(${baseR},${baseR},${baseR})`;
  rctx.fillRect(0, 0, S, S);

  const weather = opts.weathering ?? 0.35;

  // Medium-scale limewash/roller mottling (visible cleanly at 10–30m architectural distance)
  for (let i = 0; i < 110; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const rad = 26 + rng() * 96;
    const dark = rng() > 0.46;
    for (const wx of [-S, 0, S]) {
      for (const wy of [-S, 0, S]) {
        const px = x + wx;
        const py = y + wy;
        if (px + rad < 0 || px - rad > S || py + rad < 0 || py - rad > S) continue;
        const grad = ctx.createRadialGradient(px, py, 2, px, py, rad);
        grad.addColorStop(
          0,
          dark ? `rgba(48,40,32,${0.055 * weather})` : `rgba(255,253,246,${0.045 * weather})`
        );
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(px - rad, py - rad, rad * 2, rad * 2);
      }
    }
  }

  // Fine sand-stucco micro-relief for albedo, Sobel heightfield & roughness
  for (let i = 0; i < 10500; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const sz = 1 + rng() * 2.4;
    const v = rng();
    ctx.fillStyle = v > 0.5 ? `rgba(255,255,255,${0.04 * rng()})` : `rgba(44,37,30,${0.055 * rng()})`;
    ctx.fillRect(x, y, sz, sz);

    const hv = Math.round(108 + v * 40);
    hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hctx.fillRect(x, y, sz, sz);

    const rv = Math.max(115, Math.min(252, Math.round(baseR + (v - 0.5) * 40)));
    rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rctx.fillRect(x, y, sz + 1, sz + 1);
  }

  // Subtle vertical humidity streaks
  for (let i = 0; i < 36; i++) {
    const x = rng() * S;
    const len = 70 + rng() * 210;
    const y0 = rng() * S;
    const g = ctx.createLinearGradient(x, y0, x, y0 + len);
    g.addColorStop(0, `rgba(54,48,40,${0.065 * weather})`);
    g.addColorStop(1, 'rgba(54,48,40,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, y0, 2 + rng() * 6, len);
  }

  const rx = opts.rx ?? 1;
  const ry = opts.ry ?? 1;
  const mat = new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, rx, ry),
    normalMap: heightToNormalMap(hc, 1.55, rx, ry),
    normalScale: new THREE.Vector2(0.52, 0.52),
    roughnessMap: finalizeDataTex(rc, rx, ry),
    roughness: 1.0,
    metalness: 0.02
  });

  if (opts.worldWeather !== false) {
    applyWorldWeathering(mat, {
      mottleStrength: 0.1 + weather * 0.16,
      splashHeight: 0.55,
      splashStrength: opts.splashStrength ?? weather * 0.42,
      streakStrength: opts.streakStrength ?? weather * 0.28,
      macroScale: 0.16
    });
  }
  return mat;
}

/** Corrugated metal roofing (sage-green, dark teal, guardhouse green, royal blue, brown shed, slate). */
function makeCorrugatedRoof(
  baseHex: string,
  darkHex: string,
  seed: number,
  rx: number,
  ry: number,
  metalness = 0.3
): THREE.MeshStandardMaterial {
  const S = 512;
  const rng = mulberry32(seed);
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, S, S);
  rctx.fillStyle = 'rgb(126,126,126)';
  rctx.fillRect(0, 0, S, S);

  const ribs = 24;
  const rw = S / ribs;
  for (let i = 0; i < ribs; i++) {
    const x = i * rw;
    const g = ctx.createLinearGradient(x, 0, x + rw, 0);
    g.addColorStop(0, darkHex);
    g.addColorStop(0.28, baseHex);
    g.addColorStop(0.52, 'rgba(255,255,255,0.18)');
    g.addColorStop(0.84, baseHex);
    g.addColorStop(1, darkHex);
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, rw, S);

    const hg = hctx.createLinearGradient(x, 0, x + rw, 0);
    hg.addColorStop(0, '#242424');
    hg.addColorStop(0.5, '#eaeaea');
    hg.addColorStop(1, '#242424');
    hctx.fillStyle = hg;
    hctx.fillRect(x, 0, rw, S);
  }

  // Horizontal overlapping sheet seams & subtle sun oxidation
  for (let y = 128; y < S; y += 128) {
    ctx.fillStyle = 'rgba(18,24,22,0.32)';
    ctx.fillRect(0, y, S, 3);
    hctx.fillStyle = '#161616';
    hctx.fillRect(0, y, S, 3);
    rctx.fillStyle = 'rgb(180,180,180)';
    rctx.fillRect(0, y, S, 4);
  }
  for (let i = 0; i < 3600; i++) {
    const x = rng() * S;
    const y = rng() * S;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(35,40,38,0.07)' : 'rgba(255,255,255,0.045)';
    ctx.fillRect(x, y, 2, 7);
    const rv = Math.round(105 + rng() * 52);
    rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rctx.fillRect(x, y, 3, 6);
  }

  const mat = new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, rx, ry),
    normalMap: heightToNormalMap(hc, 2.3, rx, ry),
    normalScale: new THREE.Vector2(0.88, 0.88),
    roughnessMap: finalizeDataTex(rc, rx, ry),
    roughness: 0.92,
    metalness
  });
  return applyWorldWeathering(mat, {
    mottleStrength: 0.14,
    splashStrength: 0.0,
    streakStrength: 0.05,
    macroScale: 0.12
  });
}

/** Vietnamese terracotta clay roof tiles (Dãy A, Dãy B, Dãy C — warm weathered clay with mossy overlap). */
function makeRedClayRoof(rx: number, ry: number): THREE.MeshStandardMaterial {
  const S = 512;
  const rng = mulberry32(412);
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);

  ctx.fillStyle = '#753024';
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#202020';
  hctx.fillRect(0, 0, S, S);
  rctx.fillStyle = 'rgb(198,198,198)';
  rctx.fillRect(0, 0, S, S);

  const cols = 12;
  const rows = 14;
  const tw = S / cols;
  const th = S / rows;

  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const x = col * tw;
      const y = r * th;
      const shade = Math.round((rng() - 0.5) * 28);
      const cr = Math.min(205, Math.max(108, 152 + shade));
      const cg = Math.min(98, Math.max(44, 65 + Math.round(shade * 0.5)));
      const cb = Math.min(76, Math.max(32, 48 + Math.round(shade * 0.35)));

      const tg = ctx.createLinearGradient(x, y, x + tw, y);
      tg.addColorStop(0, `rgb(${cr - 28},${cg - 14},${cb - 10})`);
      tg.addColorStop(0.45, `rgb(${cr + 12},${cg + 8},${cb + 6})`);
      tg.addColorStop(1, `rgb(${cr - 32},${cg - 16},${cb - 12})`);
      ctx.fillStyle = tg;
      ctx.fillRect(x + 1, y + 1, tw - 2, th - 2);

      // Dark tile-lip shadow & occasional Central Vietnam weathered moss fleck
      ctx.fillStyle = 'rgba(26,15,12,0.46)';
      ctx.fillRect(x, y + th - 4, tw, 4);
      if (rng() > 0.72) {
        ctx.fillStyle = 'rgba(42,48,30,0.22)';
        ctx.fillRect(x + 2, y + th - 10, tw - 4, 6);
      }

      const hg = hctx.createLinearGradient(x, y, x + tw, y);
      hg.addColorStop(0, '#2e2e2e');
      hg.addColorStop(0.5, '#e6e6e6');
      hg.addColorStop(1, '#2e2e2e');
      hctx.fillStyle = hg;
      hctx.fillRect(x + 1, y + 1, tw - 2, th - 4);

      const rv = Math.round(178 + rng() * 48);
      rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rctx.fillRect(x + 1, y + 1, tw - 2, th - 2);
    }
  }

  const mat = new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, rx, ry),
    normalMap: heightToNormalMap(hc, 2.5, rx, ry),
    normalScale: new THREE.Vector2(0.96, 0.96),
    roughnessMap: finalizeDataTex(rc, rx, ry),
    roughness: 1.0,
    metalness: 0.03
  });
  return applyWorldWeathering(mat, {
    mottleStrength: 0.18,
    splashStrength: 0.0,
    streakStrength: 0.0,
    macroScale: 0.14
  });
}

/**
 * Exact 2025–2026 Front Plaza muted dusty-pinkish-grey interlocking block pavers
 * (verified in 2025_07_26_tuoitre & 2025_qngtv_front_plaza_ground.jpg).
 */
function makeFrontPinkGreyPaver(rx: number, ry: number): THREE.MeshStandardMaterial {
  const S = 512;
  const rng = mulberry32(905);
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);

  ctx.fillStyle = '#736c68';
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#323232';
  hctx.fillRect(0, 0, S, S);
  rctx.fillStyle = 'rgb(225,225,225)';
  rctx.fillRect(0, 0, S, S);

  const cols = 8;
  const rows = 12;
  const bw = S / cols;
  const bh = S / rows;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (bw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * bw + offset;
      const y = r * bh;
      const v = Math.round((rng() - 0.5) * 20);
      const pinkTint = rng() > 0.38 ? 1 : 0;
      const cr = Math.min(212, Math.max(142, (pinkTint ? 174 : 162) + v));
      const cg = Math.min(198, Math.max(134, (pinkTint ? 156 : 158) + v));
      const cb = Math.min(194, Math.max(130, (pinkTint ? 154 : 156) + v));

      ctx.fillStyle = `rgb(${cr},${cg},${cb})`;
      ctx.fillRect(x + 2, y + 2, bw - 4, bh - 4);

      // Subtle beveled top edge catch-light
      ctx.strokeStyle = 'rgba(255,248,242,0.16)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 3, y + 3, bw - 6, bh - 6);

      hctx.fillStyle = '#d4d4d4';
      hctx.fillRect(x + 2, y + 2, bw - 4, bh - 4);

      const rv = Math.round(186 + rng() * 38);
      rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rctx.fillRect(x + 2, y + 2, bw - 4, bh - 4);
    }
  }

  for (let i = 0; i < 7500; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,250,245,0.055)' : 'rgba(54,48,44,0.07)';
    ctx.fillRect(rng() * S, rng() * S, 2, 2);
  }

  const mat = new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, rx, ry),
    normalMap: heightToNormalMap(hc, 1.75, rx, ry),
    normalScale: new THREE.Vector2(0.62, 0.62),
    roughnessMap: finalizeDataTex(rc, rx, ry),
    roughness: 1.0,
    metalness: 0.02
  });
  return applyWorldWeathering(mat, {
    mottleStrength: 0.16,
    splashStrength: 0.0,
    streakStrength: 0.0,
    macroScale: 0.12
  });
}

/**
 * Exact 2026 Main Assembly Courtyard 40×40cm light-grey embossed patterned concrete tiles
 * (matching the circular-petal relief pattern in fb_dec2026_doan_p1_img1.jpg & p1_img2.jpg!).
 */
function makeCourtyardGreyTile(rx: number, ry: number): THREE.MeshStandardMaterial {
  const S = 512;
  const rng = mulberry32(2026);
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);

  ctx.fillStyle = '#7e8286';
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#282828';
  hctx.fillRect(0, 0, S, S);
  rctx.fillStyle = 'rgb(222,222,222)';
  rctx.fillRect(0, 0, S, S);

  const grid = 4; // 4×4 tiles (1.6m×1.6m per repeat at 40cm/tile)
  const step = S / grid;

  for (let gx = 0; gx < grid; gx++) {
    for (let gy = 0; gy < grid; gy++) {
      const x = gx * step;
      const y = gy * step;
      const cx = x + step * 0.5;
      const cy = y + step * 0.5;

      const v = Math.round((rng() - 0.5) * 18);
      const base = Math.min(212, Math.max(166, 189 + v));
      ctx.fillStyle = `rgb(${base},${base + 1},${base + 3})`;
      ctx.fillRect(x + 2.5, y + 2.5, step - 5, step - 5);

      hctx.fillStyle = '#d4d4d4';
      hctx.fillRect(x + 2.5, y + 2.5, step - 5, step - 5);

      // Embossed Vietnamese terrazzo/concrete courtyard concentric & corner-petal relief grooves!
      const drawGroove = (target: CanvasRenderingContext2D, stroke: string, lw: number) => {
        target.strokeStyle = stroke;
        target.lineWidth = lw;
        // Inner border groove
        target.strokeRect(x + 9, y + 9, step - 18, step - 18);
        // Center circle & inner diamond/rosette
        target.beginPath();
        target.arc(cx, cy, step * 0.25, 0, Math.PI * 2);
        target.stroke();
        target.beginPath();
        target.arc(cx, cy, step * 0.12, 0, Math.PI * 2);
        target.stroke();
        // 4 interlocking corner quarter-arcs forming circular motifs across tile seams!
        for (const [ox, oy, a0, a1] of [
          [x, y, 0, Math.PI * 0.5],
          [x + step, y, Math.PI * 0.5, Math.PI],
          [x + step, y + step, Math.PI, Math.PI * 1.5],
          [x, y + step, Math.PI * 1.5, Math.PI * 2]
        ] as const) {
          target.beginPath();
          target.arc(ox, oy, step * 0.34, a0, a1);
          target.stroke();
        }
      };

      drawGroove(ctx, 'rgba(92,96,102,0.42)', 2.4);
      drawGroove(hctx, '#585858', 3.4);

      const rv = Math.round(182 + rng() * 34);
      rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rctx.fillRect(x + 3, y + 3, step - 6, step - 6);
    }
  }

  // Fine mineral concrete grain & foot wear
  for (let i = 0; i < 8000; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(58,62,66,0.065)';
    ctx.fillRect(rng() * S, rng() * S, 2, 2);
  }

  const mat = new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, rx, ry),
    normalMap: heightToNormalMap(hc, 1.9, rx, ry),
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughnessMap: finalizeDataTex(rc, rx, ry),
    roughness: 1.0,
    metalness: 0.02
  });
  return applyWorldWeathering(mat, {
    mottleStrength: 0.16,
    splashStrength: 0.0,
    streakStrength: 0.0,
    macroScale: 0.11
  });
}

/** Warm terracotta-ochre square pavers (stage steps, flagpole pedestal & porch risers). */
function makeTerracottaPlaza(rx: number, ry: number): THREE.MeshStandardMaterial {
  const S = 512;
  const rng = mulberry32(901);
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);

  ctx.fillStyle = '#7e5940';
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#303030';
  hctx.fillRect(0, 0, S, S);
  rctx.fillStyle = 'rgb(218,218,218)';
  rctx.fillRect(0, 0, S, S);

  const grid = 8;
  const step = S / grid;
  for (let gx = 0; gx < grid; gx++) {
    for (let gy = 0; gy < grid; gy++) {
      const x = gx * step;
      const y = gy * step;
      const v = Math.round((rng() - 0.5) * 24);
      const r = Math.min(216, Math.max(146, 186 + v));
      const g = Math.min(150, Math.max(88, 118 + Math.round(v * 0.7)));
      const b = Math.min(108, Math.max(54, 78 + Math.round(v * 0.45)));
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x + 2, y + 2, step - 4, step - 4);

      ctx.strokeStyle = 'rgba(104,64,38,0.22)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 6, y + 6, step - 12, step - 12);

      hctx.fillStyle = '#d4d4d4';
      hctx.fillRect(x + 2, y + 2, step - 4, step - 4);

      const rv = Math.round(168 + rng() * 38);
      rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rctx.fillRect(x + 2, y + 2, step - 4, step - 4);
    }
  }

  for (let i = 0; i < 6000; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,245,232,0.055)' : 'rgba(62,40,24,0.07)';
    ctx.fillRect(rng() * S, rng() * S, 2, 2);
  }

  const mat = new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, rx, ry),
    normalMap: heightToNormalMap(hc, 1.8, rx, ry),
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughnessMap: finalizeDataTex(rc, rx, ry),
    roughness: 1.0,
    metalness: 0.03
  });
  return applyWorldWeathering(mat, {
    mottleStrength: 0.15,
    splashStrength: 0.0,
    streakStrength: 0.0,
    macroScale: 0.15
  });
}

/** Realistic weathered grey poured concrete slabs with expansion joints. */
function makeConcreteYard(rx: number, ry: number, tint = '#b7b4ac'): THREE.MeshStandardMaterial {
  const S = 512;
  const rng = mulberry32(223);
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);

  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#c8c8c8';
  hctx.fillRect(0, 0, S, S);
  rctx.fillStyle = 'rgb(208,208,208)';
  rctx.fillRect(0, 0, S, S);

  for (let i = 0; i < 85; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const r = 30 + rng() * 82;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, rng() > 0.5 ? 'rgba(65,62,56,0.08)' : 'rgba(246,244,238,0.065)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 9500; i++) {
    const x = rng() * S;
    const y = rng() * S;
    ctx.fillStyle = rng() > 0.45 ? 'rgba(54,52,48,0.08)' : 'rgba(248,248,244,0.06)';
    ctx.fillRect(x, y, 2, 2);
    const rv = Math.round(176 + rng() * 54);
    rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rctx.fillRect(x, y, 3, 3);
  }

  ctx.strokeStyle = 'rgba(62,60,56,0.44)';
  ctx.lineWidth = 3;
  hctx.strokeStyle = '#383838';
  hctx.lineWidth = 4;
  for (const pos of [0, 256]) {
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, S);
    ctx.moveTo(0, pos);
    ctx.lineTo(S, pos);
    ctx.stroke();

    hctx.beginPath();
    hctx.moveTo(pos, 0);
    hctx.lineTo(pos, S);
    hctx.moveTo(0, pos);
    hctx.lineTo(S, pos);
    hctx.stroke();
  }

  const mat = new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, rx, ry),
    normalMap: heightToNormalMap(hc, 1.6, rx, ry),
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: finalizeDataTex(rc, rx, ry),
    roughness: 1.0,
    metalness: 0.02
  });
  return applyWorldWeathering(mat, {
    mottleStrength: 0.18,
    splashStrength: 0.0,
    streakStrength: 0.0,
    macroScale: 0.11
  });
}

/** Realistic 4-lane divided asphalt highway (Đường Nguyễn Huệ / QL1A) with aggregate & tire wear. */
function makeAsphaltRoad(): THREE.MeshStandardMaterial {
  const S = 512;
  const rng = mulberry32(771);
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);

  ctx.fillStyle = '#3e4248';
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, S, S);
  rctx.fillStyle = 'rgb(214,214,214)';
  rctx.fillRect(0, 0, S, S);

  // Subtle dual-carriageway tire wear tracks (smoother glossy rubber bands)
  for (const ty of [78, 178, 326, 424]) {
    ctx.fillStyle = 'rgba(26,28,33,0.24)';
    ctx.fillRect(0, ty, S, 42);
    rctx.fillStyle = 'rgb(172,172,172)';
    rctx.fillRect(0, ty, S, 42);
  }

  // Coarse asphalt stone aggregate
  for (let i = 0; i < 19000; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const v = rng();
    ctx.fillStyle = v > 0.68 ? 'rgba(182,186,192,0.13)' : 'rgba(16,18,22,0.19)';
    ctx.fillRect(x, y, 2, 2);
    const hv = Math.round(86 + v * 84);
    hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hctx.fillRect(x, y, 2, 2);
  }

  // Weathered lane markings: dashed white lane dividers & double yellow median lines
  ctx.fillStyle = 'rgba(224,228,232,0.68)';
  for (let x = 20; x < S; x += 128) {
    ctx.fillRect(x, 128, 64, 6);
    ctx.fillRect(x, 378, 64, 6);
  }
  ctx.fillStyle = 'rgba(222,188,82,0.78)';
  ctx.fillRect(0, 246, S, 6);
  ctx.fillRect(0, 260, S, 6);
  // Edge lines
  ctx.fillStyle = 'rgba(224,228,232,0.58)';
  ctx.fillRect(0, 16, S, 7);
  ctx.fillRect(0, S - 23, S, 7);

  // Scuffing over painted lines so they look truly driven-on
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = 'rgba(62,66,72,0.42)';
    ctx.fillRect(rng() * S, rng() * S, 4, 2);
  }

  const mat = new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 12, 1),
    normalMap: heightToNormalMap(hc, 1.7, 12, 1),
    normalScale: new THREE.Vector2(0.58, 0.58),
    roughnessMap: finalizeDataTex(rc, 12, 1),
    roughness: 1.0,
    metalness: 0.03
  });
  return applyWorldWeathering(mat, {
    mottleStrength: 0.14,
    splashStrength: 0.0,
    streakStrength: 0.0,
    macroScale: 0.08
  });
}

/** Realistic turquoise swimming pool mosaic tiles + animated Voronoi RGB caustics shader! */
function makePoolMosaic(timeUniform: { value: number }): THREE.MeshStandardMaterial {
  const S = 256;
  const rng = mulberry32(888);
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);

  ctx.fillStyle = '#d4eef7';
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#303030';
  hctx.fillRect(0, 0, S, S);

  const g = 12;
  const s = S / g;
  for (let x = 0; x < g; x++) {
    for (let y = 0; y < g; y++) {
      const shade = Math.round((rng() - 0.5) * 26);
      ctx.fillStyle = `rgb(${22 + shade},${142 + shade},${202 + Math.round(shade * 0.5)})`;
      ctx.fillRect(x * s + 1.5, y * s + 1.5, s - 3, s - 3);
      hctx.fillStyle = '#d8d8d8';
      hctx.fillRect(x * s + 1.5, y * s + 1.5, s - 3, s - 3);
    }
  }
  const mat = new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 8, 5),
    normalMap: heightToNormalMap(hc, 1.3, 8, 5),
    roughness: 0.28,
    metalness: 0.06
  });
  return applyPoolCaustics(mat, timeUniform);
}

/** Animated rippling water normal map for pool & Hồ Điều Hòa lake. */
function makeWaterNormalTexture(): THREE.CanvasTexture {
  const S = 256;
  const [hc, hctx] = makeCanvas(S, S);
  const img = hctx.createImageData(S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = (x / S) * Math.PI * 2;
      const v = (y / S) * Math.PI * 2;
      const val =
        Math.sin(u * 3 + Math.cos(v * 2)) * 0.35 +
        Math.cos(v * 4 - Math.sin(u * 3)) * 0.3 +
        Math.sin((u + v) * 5) * 0.2 +
        Math.cos((u - v * 2) * 3) * 0.15;
      const lum = Math.max(0, Math.min(255, Math.round((val * 0.5 + 0.5) * 255)));
      const idx = (y * S + x) * 4;
      img.data[idx] = lum;
      img.data[idx + 1] = lum;
      img.data[idx + 2] = lum;
      img.data[idx + 3] = 255;
    }
  }
  hctx.putImageData(img, 0, 0);
  return heightToNormalMap(hc, 2.2, 5, 3);
}

/** Natural tropical lawn grass (non-neon!) with world-space organic variation. */
function makeGrass(rx: number, ry: number): THREE.MeshStandardMaterial {
  const S = 512;
  const rng = mulberry32(511);
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);

  ctx.fillStyle = '#4a6f36';
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#707070';
  hctx.fillRect(0, 0, S, S);

  for (let i = 0; i < 70; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const r = 30 + rng() * 90;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, rng() > 0.5 ? 'rgba(38,62,24,0.24)' : 'rgba(124,152,60,0.18)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 12000; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const v = rng();
    ctx.fillStyle = v > 0.65 ? '#698f40' : v > 0.3 ? '#43662f' : '#324d23';
    ctx.fillRect(x, y, 2, 4 + rng() * 4);
    const hv = Math.round(90 + v * 90);
    hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hctx.fillRect(x, y, 2, 4);
  }
  const mat = new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, rx, ry),
    normalMap: heightToNormalMap(hc, 1.35, rx, ry),
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.94
  });
  return applyWorldWeathering(mat, {
    mottleStrength: 0.16,
    splashStrength: 0.0,
    streakStrength: 0.0,
    macroScale: 0.14
  });
}

/** Organic soft-blended Quảng Ngãi valley farmland & tree-dotted countryside (zero checkerboard grid!). */
function makeRiceFieldMat(): THREE.MeshStandardMaterial {
  const S = 1024;
  const rng = mulberry32(619);
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);

  // Soft natural olive-emerald tropical countryside base
  ctx.fillStyle = '#5c7c44';
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, S, S);

  // Seamless large soft-edged organic valley washes (wrapped across edges for zero tiling seams)
  const washColors = [
    'rgba(74, 110, 52, 0.28)',
    'rgba(104, 134, 68, 0.25)',
    'rgba(116, 142, 74, 0.22)',
    'rgba(62, 92, 46, 0.26)',
    'rgba(122, 132, 82, 0.18)',
    'rgba(82, 114, 58, 0.24)'
  ];
  for (let i = 0; i < 95; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const rx = 70 + rng() * 190;
    const ry = 55 + rng() * 165;
    const col = washColors[Math.floor(rng() * washColors.length)];
    for (const wx of [-S, 0, S]) {
      for (const wy of [-S, 0, S]) {
        const px = x + wx;
        const py = y + wy;
        if (px + rx < 0 || px - rx > S || py + ry < 0 || py - ry > S) continue;
        const g = ctx.createRadialGradient(px, py, 8, px, py, Math.max(rx, ry));
        g.addColorStop(0, col);
        g.addColorStop(0.65, col.replace(/0\.\d+\)/, '0.10)'));
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(px - rx, py - ry, rx * 2, ry * 2);
      }
    }
  }

  // Subtle irregular low-contrast rural crop strips & faint hedgerow tree clusters (no uniform grid!)
  for (let i = 0; i < 52; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const w = 48 + rng() * 130;
    const h = 36 + rng() * 110;
    const ang = (rng() - 0.5) * 0.28;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle = rng() > 0.5 ? 'rgba(128,150,76,0.12)' : 'rgba(54,82,42,0.13)';
    ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
    ctx.restore();
  }

  // Distant dappled foliage / rural treeline clusters in aerial view
  for (let i = 0; i < 240; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const r = 6 + rng() * 20;
    for (const wx of [-S, 0, S]) {
      for (const wy of [-S, 0, S]) {
        const px = x + wx;
        const py = y + wy;
        if (px + r < 0 || px - r > S || py + r < 0 || py - r > S) continue;
        const g = ctx.createRadialGradient(px, py, 1, px, py, r);
        g.addColorStop(0, rng() > 0.4 ? 'rgba(42,68,32,0.28)' : 'rgba(66,96,46,0.22)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(px - r, py - r, r * 2, r * 2);

        hctx.fillStyle = 'rgba(175,175,175,0.25)';
        hctx.beginPath();
        hctx.arc(px, py, r * 0.6, 0, Math.PI * 2);
        hctx.fill();
      }
    }
  }

  // Fine organic turf/vegetation micro-specks
  for (let i = 0; i < 18000; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const v = rng();
    ctx.fillStyle = v > 0.52 ? 'rgba(165,186,102,0.06)' : 'rgba(28,48,22,0.075)';
    ctx.fillRect(x, y, 2.5, 2.5);
    const hv = Math.round(105 + v * 50);
    hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hctx.fillRect(x, y, 3, 3);
  }

  const mat = new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 5, 5),
    normalMap: heightToNormalMap(hc, 1.1, 5, 5),
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughness: 0.94
  });
  return applyWorldWeathering(mat, {
    mottleStrength: 0.22,
    splashStrength: 0.0,
    streakStrength: 0.0,
    macroScale: 0.015
  });
}

/** Striped artificial turf soccer field (64×41m behind Stage Building) with crisp pitch markings. */
function makeSoccerTurfMat(): THREE.MeshStandardMaterial {
  const W = 1024;
  const H = 680;
  const rng = mulberry32(1975);
  const [c, ctx] = makeCanvas(W, H);
  const [hc, hctx] = makeCanvas(W, H);

  // Alternating mowed emerald artificial turf bands
  const stripes = 12;
  const sw = W / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f7a38' : '#398b42';
    ctx.fillRect(i * sw, 0, sw + 1, H);
  }

  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 18000; i++) {
    const x = rng() * W;
    const y = rng() * H;
    const v = rng();
    ctx.fillStyle = v > 0.5 ? 'rgba(130,210,95,0.08)' : 'rgba(20,48,22,0.1)';
    ctx.fillRect(x, y, 2, 2);
    const hv = Math.round(95 + v * 65);
    hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hctx.fillRect(x, y, 2, 2);
  }

  // Crisp regulation white pitch lines
  const pad = 42;
  const pw = W - pad * 2;
  const ph = H - pad * 2;
  ctx.strokeStyle = 'rgba(246,249,252,0.92)';
  ctx.lineWidth = 6;
  ctx.strokeRect(pad, pad, pw, ph);

  // Halfway line & center circle
  ctx.beginPath();
  ctx.moveTo(W * 0.5, pad);
  ctx.lineTo(W * 0.5, H - pad);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(W * 0.5, H * 0.5, 86, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(246,249,252,0.92)';
  ctx.beginPath();
  ctx.arc(W * 0.5, H * 0.5, 7, 0, Math.PI * 2);
  ctx.fill();

  // Left & Right penalty areas + 6-yard goal boxes + penalty arcs
  const penW = 148;
  const penH = 316;
  const goalW = 54;
  const goalH = 146;
  ctx.strokeRect(pad, H * 0.5 - penH * 0.5, penW, penH);
  ctx.strokeRect(pad, H * 0.5 - goalH * 0.5, goalW, goalH);
  ctx.strokeRect(W - pad - penW, H * 0.5 - penH * 0.5, penW, penH);
  ctx.strokeRect(W - pad - goalW, H * 0.5 - goalH * 0.5, goalW, goalH);

  ctx.beginPath();
  ctx.arc(pad + 104, H * 0.5, 68, -0.82, 0.82);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(W - pad - 104, H * 0.5, 68, Math.PI - 0.82, Math.PI + 0.82);
  ctx.stroke();

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    normalMap: heightToNormalMap(hc, 1.1, 1, 1, true),
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.86,
    metalness: 0.02
  });
}

/** Outdoor painted concrete Volleyball Court in the South Shady Courtyard. */
function makeVolleyballCourtMat(): THREE.MeshStandardMaterial {
  const W = 1024;
  const H = 560;
  const rng = mulberry32(445);
  const [c, ctx] = makeCanvas(W, H);
  const [hc, hctx] = makeCanvas(W, H);

  // Cool muted slate-green outer run-off apron + warm terracotta-clay inner court
  ctx.fillStyle = '#4b7462';
  ctx.fillRect(0, 0, W, H);
  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, W, H);

  const px = 96;
  const py = 74;
  const cw = W - px * 2;
  const ch = H - py * 2;
  ctx.fillStyle = '#b96d4e';
  ctx.fillRect(px, py, cw, ch);

  // Subtle concrete wear grain
  for (let i = 0; i < 12000; i++) {
    const x = rng() * W;
    const y = rng() * H;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,250,242,0.05)' : 'rgba(38,34,30,0.07)';
    ctx.fillRect(x, y, 2, 2);
    const hv = Math.round(105 + rng() * 48);
    hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hctx.fillRect(x, y, 2, 2);
  }

  // Crisp regulation volleyball white lines (perimeter, center line, 3m attack lines)
  ctx.strokeStyle = 'rgba(244,247,250,0.92)';
  ctx.lineWidth = 7;
  ctx.strokeRect(px, py, cw, ch);

  ctx.beginPath();
  ctx.moveTo(W * 0.5, py);
  ctx.lineTo(W * 0.5, py + ch);
  ctx.moveTo(W * 0.5 - cw / 6, py);
  ctx.lineTo(W * 0.5 - cw / 6, py + ch);
  ctx.moveTo(W * 0.5 + cw / 6, py);
  ctx.lineTo(W * 0.5 + cw / 6, py + ch);
  ctx.stroke();

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    normalMap: heightToNormalMap(hc, 1.1, 1, 1, true),
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughness: 0.84,
    metalness: 0.02
  });
}

// =========================================================================
// BOTANICAL BARK, WHITEWASHED TRUNKS & BACKLIT FOLIAGE
// =========================================================================

function makeTreeBark(whitewashed = false): THREE.MeshStandardMaterial {
  const S = 256;
  const H = whitewashed ? 512 : 256;
  const rng = mulberry32(whitewashed ? 319 : 314);
  const [c, ctx] = makeCanvas(S, H);
  const [hc, hctx] = makeCanvas(S, H);

  ctx.fillStyle = '#4e4237';
  ctx.fillRect(0, 0, S, H);
  hctx.fillStyle = '#707070';
  hctx.fillRect(0, 0, S, H);

  const fissures = whitewashed ? 1150 : 650;
  for (let i = 0; i < fissures; i++) {
    const x = rng() * S;
    const y = rng() * H;
    const w = 2 + rng() * 5;
    const h = 18 + rng() * 58;
    const dark = rng() > 0.4;
    ctx.fillStyle = dark ? 'rgba(32,26,20,0.54)' : 'rgba(112,100,84,0.36)';
    ctx.fillRect(x, y, w, h);
    hctx.fillStyle = dark ? '#303030' : '#d0d0d0';
    hctx.fillRect(x, y, w, h);
  }

  // Iconic Vietnamese schoolyard chalky lime-whitewash on lower trunk (bottom ~62%)!
  if (whitewashed) {
    const g = ctx.createLinearGradient(0, H * 0.34, 0, H * 0.46);
    g.addColorStop(0, 'rgba(236,233,224,0)');
    g.addColorStop(1, 'rgba(236,233,224,0.92)');
    ctx.fillStyle = g;
    ctx.fillRect(0, H * 0.34, S, H * 0.12);

    ctx.fillStyle = 'rgba(234,231,222,0.9)';
    ctx.fillRect(0, H * 0.45, S, H * 0.55);

    // Let dark vertical bark crevices peek subtly through the brushed lime whitewash
    for (let i = 0; i < 420; i++) {
      const x = rng() * S;
      const y = H * 0.38 + rng() * (H * 0.62);
      ctx.fillStyle = rng() > 0.3 ? 'rgba(72,64,54,0.28)' : 'rgba(128,122,110,0.22)';
      ctx.fillRect(x, y, 1.5 + rng() * 3.5, 14 + rng() * 34);
    }
    // Slight soil/moss splash right at soil base
    const baseG = ctx.createLinearGradient(0, H * 0.88, 0, H);
    baseG.addColorStop(0, 'rgba(74,64,50,0)');
    baseG.addColorStop(1, 'rgba(74,64,50,0.45)');
    ctx.fillStyle = baseG;
    ctx.fillRect(0, H * 0.88, S, H * 0.12);
  }

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 2, whitewashed ? 1 : 4),
    normalMap: heightToNormalMap(hc, 2.3, 2, whitewashed ? 1 : 4),
    normalScale: new THREE.Vector2(0.92, 0.92),
    roughness: 0.94
  });
}

/** Photorealistic botanical leaf-cluster cutout texture with SSS transmittance hook. */
function makeRealisticFoliageMat(opts: {
  seed: number;
  darkLeaf: string;
  midLeaf: string;
  sunLeaf: string;
  bloomHex?: string;
  bloomDensity?: number;
  sssHex?: number;
}): THREE.MeshStandardMaterial {
  const S = 512;
  const rng = mulberry32(opts.seed);
  const [c, ctx] = makeCanvas(S, S);
  ctx.clearRect(0, 0, S, S);

  const cx = S * 0.5;
  const cy = S * 0.5;

  ctx.strokeStyle = '#362d24';
  ctx.lineWidth = 4;
  for (let b = 0; b < 7; b++) {
    const ang = (b / 7) * Math.PI * 2 + (rng() - 0.5) * 0.35;
    const len = 105 + rng() * 75;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.quadraticCurveTo(
      cx + Math.cos(ang + 0.2) * len * 0.55,
      cy + Math.sin(ang + 0.2) * len * 0.55,
      cx + Math.cos(ang) * len,
      cy + Math.sin(ang) * len
    );
    ctx.stroke();
  }

  const layers = [
    { count: 145, color: opts.darkLeaf, rMin: 16, rMax: 158, len: 30 },
    { count: 170, color: opts.midLeaf, rMin: 28, rMax: 198, len: 26 },
    { count: 125, color: opts.sunLeaf, rMin: 52, rMax: 218, len: 22 }
  ];

  for (const layer of layers) {
    for (let i = 0; i < layer.count; i++) {
      const ang = rng() * Math.PI * 2;
      const dist = layer.rMin + Math.pow(rng(), 0.72) * (layer.rMax - layer.rMin);
      const lx = cx + Math.cos(ang) * dist;
      const ly = cy + Math.sin(ang) * dist;
      const rot = ang + (rng() - 0.5) * 1.1;
      const lLen = layer.len * (0.7 + rng() * 0.6);
      const lWid = lLen * (0.34 + rng() * 0.16);

      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(rot);
      ctx.fillStyle = layer.color;
      ctx.beginPath();
      ctx.moveTo(-lLen * 0.5, 0);
      ctx.quadraticCurveTo(0, -lWid, lLen * 0.55, 0);
      ctx.quadraticCurveTo(0, lWid, -lLen * 0.5, 0);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(20,38,15,0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-lLen * 0.4, 0);
      ctx.lineTo(lLen * 0.42, 0);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Blossom clusters (crimson Phượng Vĩ or lush cascading magenta Bougainvillea!)
  if (opts.bloomHex) {
    const count = opts.bloomDensity ?? 44;
    const isBoug = count > 80;
    for (let i = 0; i < count; i++) {
      const ang = rng() * Math.PI * 2;
      const dist = 22 + rng() * 178;
      const fx = cx + Math.cos(ang) * dist;
      const fy = cy + Math.sin(ang) * dist;
      const petals = isBoug ? 3 : 5;
      for (let p = 0; p < petals; p++) {
        const pa = (p / petals) * Math.PI * 2 + rng() * 0.4;
        ctx.fillStyle = isBoug
          ? p === 0
            ? '#f472b6'
            : p === 1
              ? opts.bloomHex
              : '#be185d'
          : p === 0
            ? '#f59e0b'
            : opts.bloomHex;
        ctx.beginPath();
        const rx = isBoug ? 7.2 : 5.2;
        const ry = isBoug ? 4.8 : 3.0;
        ctx.ellipse(fx + Math.cos(pa) * 5.8, fy + Math.sin(pa) * 5.8, rx, ry, pa, 0, Math.PI * 2);
        ctx.fill();
      }
      if (isBoug) {
        ctx.fillStyle = '#fef9c3';
        ctx.beginPath();
        ctx.arc(fx, fy, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    roughness: 0.82,
    metalness: 0.0
  });
  mat.userData.noGTAO = true;
  return applyFoliageSSS(mat, opts.sssHex ?? 0x8bc34a, 0.44);
}

/** Realistic potted palm / cycad frond texture with backlit SSS. */
function makePalmFrondMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(256, 512);
  ctx.clearRect(0, 0, 256, 512);

  ctx.strokeStyle = '#3b5c26';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(128, 502);
  ctx.lineTo(128, 20);
  ctx.stroke();

  for (let y = 446; y >= 30; y -= 15) {
    const t = 1 - (y - 30) / 416;
    const span = Math.sin(t * Math.PI * 0.88 + 0.18) * 110;
    for (const side of [-1, 1]) {
      ctx.fillStyle = y % 30 === 0 ? '#4d7c30' : '#3a6324';
      ctx.beginPath();
      ctx.moveTo(128, y);
      ctx.quadraticCurveTo(128 + side * span * 0.55, y - 10, 128 + side * span, y - 22);
      ctx.quadraticCurveTo(128 + side * span * 0.55, y - 2, 128, y + 6);
      ctx.closePath();
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    alphaTest: 0.35,
    side: THREE.DoubleSide,
    roughness: 0.72
  });
  mat.userData.noGTAO = true;
  return applyFoliageSSS(mat, 0x9ccc65, 0.36);
}

// =========================================================================
// AUTHENTIC 2025–2026 SCHOOL SIGNAGE, BOULDER MONUMENT & CLASSROOM TEXTURES
// =========================================================================

/** Exact 2025 Main Gate Front Frieze (2025_qngtv_gate_closeup_sunlit.jpg) — gold/bronze 3D lettering! */
function makeRealGateSignMat(): THREE.MeshStandardMaterial {
  const W = 2048;
  const H = 380;
  const [c, ctx] = makeCanvas(W, H);
  const [hc, hctx] = makeCanvas(W, H);
  const rng = mulberry32(1975);

  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#8d6c64');
  g.addColorStop(0.14, '#9e7c74');
  g.addColorStop(0.86, '#98766e');
  g.addColorStop(1, '#84645d');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  hctx.fillStyle = '#707070';
  hctx.fillRect(0, 0, W, H);

  for (let i = 0; i < 7500; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,248,240,0.045)' : 'rgba(46,32,28,0.055)';
    ctx.fillRect(rng() * W, rng() * H, 3, 3);
  }

  const drawGold3DText = (
    text: string,
    x: number,
    y: number,
    font: string,
    align: CanvasTextAlign,
    depth: number
  ) => {
    ctx.font = font;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    hctx.font = font;
    hctx.textAlign = align;
    hctx.textBaseline = 'middle';

    // Cast wall drop shadow
    ctx.fillStyle = 'rgba(34, 20, 14, 0.68)';
    ctx.fillText(text, x + depth * 1.45, y + depth * 1.55);
    // Dark bronze metallic side extrusion
    ctx.fillStyle = '#6c4d1a';
    ctx.fillText(text, x + depth * 0.65, y + depth * 0.7);
    // Sunlit metallic gold face gradient
    const tg = ctx.createLinearGradient(0, y - 42, 0, y + 42);
    tg.addColorStop(0, '#f5df8c');
    tg.addColorStop(0.45, '#d6ad49');
    tg.addColorStop(1, '#a97e26');
    ctx.fillStyle = tg;
    ctx.fillText(text, x, y);

    ctx.strokeStyle = 'rgba(92, 62, 18, 0.55)';
    ctx.lineWidth = Math.max(1.2, depth * 0.35);
    ctx.strokeText(text, x, y);

    hctx.fillStyle = '#f2f2f2';
    hctx.fillText(text, x, y);
  };

  // Exact top-left 2 lines from 2025_qngtv_gate_closeup_sunlit.jpg
  drawGold3DText('UBND TỈNH QUẢNG NGÃI', 64, 54, '800 32px "Be Vietnam Pro", Arial, sans-serif', 'left', 3);
  drawGold3DText('SỞ GIÁO DỤC VÀ ĐÀO TẠO', 64, 96, '800 32px "Be Vietnam Pro", Arial, sans-serif', 'left', 3);

  // Huge bold metallic gold school title
  drawGold3DText(
    'TRƯỜNG TRUNG HỌC PHỔ THÔNG SỐ 1 TƯ NGHĨA',
    W * 0.5,
    208,
    '900 76px "Be Vietnam Pro", Arial, sans-serif',
    'center',
    6
  );

  // Exact bottom address & phone lines
  drawGold3DText(
    'ĐC: THỊ TRẤN LA HÀ - HUYỆN TƯ NGHĨA - TỈNH QUẢNG NGÃI',
    64,
    324,
    '800 28px "Be Vietnam Pro", Arial, sans-serif',
    'left',
    2.5
  );
  drawGold3DText('ĐT: 055.3810777', W - 64, 324, '800 28px "Be Vietnam Pro", Arial, sans-serif', 'right', 2.5);

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    normalMap: heightToNormalMap(hc, 2.2, 1, 1, true),
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.62,
    metalness: 0.24
  });
}

/** Exact courtyard-facing back of Main Gate frieze (2026_12_fb_doan_courtyard_to_gate_inside_sign.jpg). */
function makeGateBackSignMat(): THREE.MeshStandardMaterial {
  const W = 2048;
  const H = 320;
  const [c, ctx] = makeCanvas(W, H);
  const rng = mulberry32(2024);

  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#8d6c64');
  g.addColorStop(0.5, '#9b7971');
  g.addColorStop(1, '#87675f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  for (let i = 0; i < 6000; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,248,240,0.04)' : 'rgba(46,32,28,0.05)';
    ctx.fillRect(rng() * W, rng() * H, 3, 3);
  }

  const txt = 'XÂY DỰNG NHÀ TRƯỜNG THÂN THIỆN, CHẤT LƯỢNG VÀ HỘI NHẬP';
  ctx.font = '900 58px "Be Vietnam Pro", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(38,16,14,0.65)';
  ctx.fillText(txt, W * 0.5 + 4, H * 0.5 + 5);
  ctx.fillStyle = '#7c2020';
  ctx.fillText(txt, W * 0.5, H * 0.5);

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    roughness: 0.76,
    metalness: 0.06
  });
}

/** Exact royal-blue framed black digital LED ticker board mounted under the Main Gate lintel. */
function makeGateLedBoardMat(): THREE.MeshStandardMaterial {
  const W = 2048;
  const H = 220;
  const [c, ctx] = makeCanvas(W, H);
  const [ec, ectx] = makeCanvas(W, H);

  // Royal-blue aluminum housing bezel
  ctx.fillStyle = '#2452a8';
  ctx.fillRect(0, 0, W, H);
  // Matte dark LED matrix panel inside
  ctx.fillStyle = '#15181e';
  ctx.fillRect(28, 22, W - 56, H - 44);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, W, H);

  // Subtle LED pixel matrix scanlines
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let y = 26; y < H - 24; y += 6) ctx.fillRect(30, y, W - 60, 2);

  const msg = '★ CHÀO MỪNG CỰU HỌC SINH VỀ THĂM TRƯỜNG THPT SỐ 1 TƯ NGHĨA • 2026 ★';
  for (const tCtx of [ctx, ectx]) {
    tCtx.font = '800 42px "Be Vietnam Pro", monospace';
    tCtx.textAlign = 'center';
    tCtx.textBaseline = 'middle';
    tCtx.fillStyle = '#ff4b3a';
    tCtx.fillText(msg, W * 0.5, H * 0.5 + 2);
  }

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    emissiveMap: finalizeColorTex(ec, 1, 1, true),
    emissive: new THREE.Color(0xff5a3c),
    emissiveIntensity: 0.55,
    roughness: 0.34,
    metalness: 0.18
  });
}

/** Exact courtyard-side blue crossbeam banner under Main Gate lintel. */
function makeGateBackBlueBannerMat(): THREE.MeshStandardMaterial {
  const W = 2048;
  const H = 180;
  const [c, ctx] = makeCanvas(W, H);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#2253ac');
  g.addColorStop(1, '#1a3f87');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(220,234,255,0.5)';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, W - 20, H - 20);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 46px "Be Vietnam Pro", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('HẠNH PHÚC CỦA CHÚNG EM LÀ ĐƯỢC ĐẾN TRƯỜNG VÀ TRỞ VỀ NHÀ AN TOÀN !', W * 0.5, H * 0.52);

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    roughness: 0.52,
    metalness: 0.08
  });
}

/** Blue Vietnamese enamel house number plate `366`. */
function makeGateNumberPlaqueMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(256, 176);
  ctx.fillStyle = '#1b479e';
  ctx.fillRect(0, 0, 256, 176);
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 236, 156);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 84px "Be Vietnam Pro", Arial, sans-serif';
  ctx.fillText('366', 128, 78);
  ctx.font = '700 20px "Be Vietnam Pro", Arial, sans-serif';
  ctx.fillStyle = '#dbeafe';
  ctx.fillText('ĐƯỜNG NGUYỄN HUỆ', 128, 138);

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    roughness: 0.34,
    metalness: 0.14
  });
}

/** White lower pier warning plaque (`HỌC SINH KHÔNG ĐI XE GẮN MÁY VÀO TRƯỜNG`). */
function makeGateWarningPlaqueMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(512, 340);
  ctx.fillStyle = '#f3f5f8';
  ctx.fillRect(0, 0, 512, 340);
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 492, 320);

  // Red prohibition circle symbol
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(256, 98, 52, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(220, 62);
  ctx.lineTo(292, 134);
  ctx.stroke();

  ctx.fillStyle = '#b91c1c';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 32px "Be Vietnam Pro", Arial, sans-serif';
  ctx.fillText('HỌC SINH KHÔNG ĐI', 256, 206);
  ctx.fillStyle = '#1e3a8a';
  ctx.fillText('XE GẮN MÁY VÀO TRƯỜNG', 256, 260);

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    roughness: 0.44,
    metalness: 0.08
  });
}

/** Exact bilingual royal-blue portico sign on Front-Right 3F Admin Block (`Khu Hiệu Bộ`). */
function makeAdminBlueSignMat(): THREE.MeshStandardMaterial {
  const W = 2048;
  const H = 260;
  const [c, ctx] = makeCanvas(W, H);

  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1e50b0');
  g.addColorStop(0.5, '#19459c');
  g.addColorStop(1, '#153a86');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(219,234,254,0.55)';
  ctx.lineWidth = 5;
  ctx.strokeRect(14, 14, W - 28, H - 28);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 46px "Be Vietnam Pro", Arial, sans-serif';
  ctx.fillText('TẬN TÂM VÌ CHẤT LƯỢNG  -  SÁNG TẠO VÌ PHÁT TRIỂN  -  HỢP TÁC VÌ HỘI NHẬP', W * 0.5, 96);

  ctx.fillStyle = '#e0f2fe';
  ctx.font = '700 30px "Be Vietnam Pro", Arial, sans-serif';
  ctx.fillText('DEDICATION TO QUALITY  -  CREATIVITY FOR DEVELOPMENT  -  COOPERATION FOR INTEGRATION', W * 0.5, 178);

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    roughness: 0.36,
    metalness: 0.14
  });
}

/**
 * Natural split silver-grey Quảng Ngãi granite boulder (carved front face + raw boulder back/sides)
 * faithful to `doc2025_monument_boulder_50yr.jpg`.
 */
function makeMonumentGraniteMat(carved: boolean): THREE.MeshStandardMaterial {
  const W = carved ? 1024 : 512;
  const H = carved ? 768 : 512;
  const rng = mulberry32(carved ? 5075 : 5076);
  const [c, ctx] = makeCanvas(W, H);
  const [hc, hctx] = makeCanvas(W, H);

  ctx.fillStyle = '#9aa0a4';
  ctx.fillRect(0, 0, W, H);
  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, W, H);

  // Coarse natural granite fractures & tonal mineral patches
  for (let i = 0; i < 160; i++) {
    const x = rng() * W;
    const y = rng() * H;
    const rad = 24 + rng() * 110;
    const dark = rng() > 0.45;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, dark ? 'rgba(54,58,62,0.18)' : 'rgba(225,228,230,0.16)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);

    const hg = hctx.createRadialGradient(x, y, 2, x, y, rad);
    hg.addColorStop(0, dark ? 'rgba(55,55,55,0.38)' : 'rgba(215,215,215,0.34)');
    hg.addColorStop(1, 'rgba(128,128,128,0)');
    hctx.fillStyle = hg;
    hctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // Natural split-stone crystalline quartz/mica speckles & vertical cleavage grooves
  for (let i = 0; i < (carved ? 22000 : 9000); i++) {
    const x = rng() * W;
    const y = rng() * H;
    const v = rng();
    ctx.fillStyle =
      v > 0.72
        ? 'rgba(232,235,238,0.28)'
        : v > 0.35
          ? 'rgba(120,126,130,0.22)'
          : 'rgba(42,46,50,0.32)';
    ctx.fillRect(x, y, 2 + rng() * 2, 2 + rng() * 2);
    const hv = Math.round(70 + v * 120);
    hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hctx.fillRect(x, y, 2.5, 2.5);
  }

  // Subtle green moss & soil darkening along lower boulder base
  const bg = ctx.createLinearGradient(0, H * 0.78, 0, H);
  bg.addColorStop(0, 'rgba(46,56,38,0)');
  bg.addColorStop(1, 'rgba(46,56,38,0.38)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, H * 0.78, W, H * 0.22);

  if (carved) {
    const drawEngraved = (txt: string, y: number, font: string, fill: string) => {
      ctx.font = font;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      hctx.font = font;
      hctx.textAlign = 'center';
      hctx.textBaseline = 'middle';

      // Chiseled dark rock shadow groove
      ctx.fillStyle = 'rgba(24,26,28,0.68)';
      ctx.fillText(txt, W * 0.5 + 3, y + 3);
      ctx.fillStyle = fill;
      ctx.fillText(txt, W * 0.5, y);

      hctx.fillStyle = '#202020';
      hctx.fillText(txt, W * 0.5, y);
    };

    drawEngraved('TRƯỜNG THPT SỐ 1 TƯ NGHĨA', H * 0.36, '900 56px "Be Vietnam Pro", Arial, sans-serif', '#c91c28');
    drawEngraved('Tu Nghia High School No. 1', H * 0.49, '800 46px "Be Vietnam Pro", Arial, sans-serif', '#1d4ed8');
    drawEngraved('Nơi tương lai bắt đầu!', H * 0.64, 'italic 700 50px Georgia, serif', '#b91c2b');
    drawEngraved('Where the future starts!', H * 0.76, 'italic 700 38px Georgia, serif', '#2563eb');
  }

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, carved),
    normalMap: heightToNormalMap(hc, 2.6, 1, 1, carved),
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughness: 0.88,
    metalness: 0.04
  });
}

/** Exact circular 50th Anniversary Crest (doc2025_monument_boulder_50yr.jpg) beside the boulder! */
function makeAnniversary50CrestMat(): THREE.MeshStandardMaterial {
  const S = 1024;
  const cx = S * 0.5;
  const cy = S * 0.5;
  const [c, ctx] = makeCanvas(S, S);
  ctx.clearRect(0, 0, S, S);

  // Outer royal-blue ring
  ctx.beginPath();
  ctx.arc(cx, cy, 486, 0, Math.PI * 2);
  ctx.fillStyle = '#1854b8';
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#93c5fd';
  ctx.stroke();

  // Inner white medallion disc
  ctx.beginPath();
  ctx.arc(cx, cy, 356, 0, Math.PI * 2);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#facc15';
  ctx.stroke();

  // Helper to draw arched text along circular path
  const drawArcText = (
    text: string,
    radius: number,
    startAng: number,
    endAng: number,
    font: string,
    color: string,
    bottom = false
  ) => {
    ctx.save();
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const step = (endAng - startAng) / Math.max(1, text.length - 1);
    for (let i = 0; i < text.length; i++) {
      const a = startAng + i * step;
      ctx.save();
      ctx.translate(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
      ctx.rotate(bottom ? a - Math.PI / 2 : a + Math.PI / 2);
      ctx.fillText(text[i], 0, 0);
      ctx.restore();
    }
    ctx.restore();
  };

  drawArcText(
    'KỶ NIỆM 50 NĂM THÀNH LẬP TRƯỜNG',
    420,
    -Math.PI * 0.88,
    -Math.PI * 0.12,
    '900 44px "Be Vietnam Pro", Arial, sans-serif',
    '#ffffff'
  );
  drawArcText(
    '26-07-2025',
    424,
    Math.PI * 0.65,
    Math.PI * 0.35,
    '900 48px "Be Vietnam Pro", Arial, sans-serif',
    '#ffffff',
    true
  );
  drawArcText(
    'TRƯỜNG THPT SỐ 1 TƯ NGHĨA',
    310,
    -Math.PI * 0.84,
    -Math.PI * 0.16,
    '800 32px "Be Vietnam Pro", Arial, sans-serif',
    '#0f172a'
  );

  // Left & Right gold stars + stylized golden laurel arcs
  ctx.fillStyle = '#facc15';
  ctx.font = '900 54px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★', cx - 420, cy + 16);
  ctx.fillText('★', cx + 420, cy + 16);

  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 22;
  ctx.setLineDash([18, 12]);
  ctx.beginPath();
  ctx.arc(cx, cy, 420, Math.PI * 0.12, Math.PI * 0.30);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 420, Math.PI * 0.70, Math.PI * 0.88);
  ctx.stroke();
  ctx.setLineDash([]);

  // Iconic bold stylized "50" in center (red "5" + emerald/cobalt "0")
  ctx.font = '900 330px "Be Vietnam Pro", Arial, sans-serif';
  ctx.fillStyle = '#c81e2b';
  ctx.fillText('5', cx - 102, cy + 14);

  // Stylized green-and-blue ring "0"
  ctx.lineWidth = 44;
  ctx.strokeStyle = '#16a34a';
  ctx.beginPath();
  ctx.arc(cx + 116, cy + 2, 114, Math.PI * 0.5, Math.PI * 1.65);
  ctx.stroke();
  ctx.strokeStyle = '#1d4ed8';
  ctx.beginPath();
  ctx.arc(cx + 116, cy + 2, 114, -Math.PI * 0.35, Math.PI * 0.55);
  ctx.stroke();

  // Miniature stylized gate silhouette inside the "0"
  ctx.fillStyle = '#9a6b5e';
  ctx.fillRect(cx + 56, cy - 28, 120, 22);
  ctx.fillRect(cx + 68, cy - 8, 18, 52);
  ctx.fillRect(cx + 146, cy - 8, 18, 52);

  // Inner year caption 1975-2025
  ctx.fillStyle = '#0284c7';
  ctx.font = '900 44px "Be Vietnam Pro", Arial, sans-serif';
  ctx.fillText('1975 – 2025', cx, cy + 242);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.2,
    side: THREE.DoubleSide,
    roughness: 0.34,
    metalness: 0.1
  });
  mat.userData.noGTAO = true;
  return mat;
}

/** Exact 3D Royal-Blue Stage Rooftop Lettering (`TRƯỜNG THPT SỐ 1 TƯ NGHĨA`). */
function makeStageSign3DMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(2048, 260);
  ctx.clearRect(0, 0, 2048, 260);

  const text = 'TRƯỜNG THPT SỐ 1 TƯ NGHĨA';
  ctx.font = '900 120px "Be Vietnam Pro", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = 'rgba(15, 28, 66, 0.78)';
  ctx.fillText(text, 1032, 146);
  ctx.lineWidth = 18;
  ctx.strokeStyle = '#f8fafc';
  ctx.strokeText(text, 1024, 136);
  ctx.fillStyle = '#1f54b3';
  ctx.fillText(text, 1024, 136);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.15,
    side: THREE.DoubleSide,
    roughness: 0.32,
    metalness: 0.15
  });
  mat.userData.noGTAO = true;
  return mat;
}

/**
 * Exact triangular/shield School Crest atop the Stage canopy
 * (verified in `fb_dec2026_doan_p1_img1.jpg`: white shield, light-blue trim, flame torch + open book, `QUẢNG NGÃI` ribbon!).
 */
function makeStageCrestMat(): THREE.MeshStandardMaterial {
  const S = 512;
  const [c, ctx] = makeCanvas(S, S);
  ctx.clearRect(0, 0, S, S);

  // Heraldic triangular shield outline
  ctx.beginPath();
  ctx.moveTo(256, 22);
  ctx.quadraticCurveTo(418, 92, 434, 212);
  ctx.quadraticCurveTo(426, 368, 256, 470);
  ctx.quadraticCurveTo(86, 368, 78, 212);
  ctx.quadraticCurveTo(94, 92, 256, 22);
  ctx.closePath();
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.lineWidth = 16;
  ctx.strokeStyle = '#93c5fd';
  ctx.stroke();

  ctx.lineWidth = 5;
  ctx.strokeStyle = '#1e40af';
  ctx.stroke();

  // Inner circle frame
  ctx.beginPath();
  ctx.arc(256, 232, 124, 0, Math.PI * 2);
  ctx.strokeStyle = '#3b82f6';
  ctx.lineWidth = 5;
  ctx.stroke();

  // Red flame torch + golden center
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.moveTo(256, 134);
  ctx.quadraticCurveTo(298, 174, 276, 222);
  ctx.lineTo(236, 222);
  ctx.quadraticCurveTo(214, 174, 256, 134);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(256, 188, 16, 0, Math.PI * 2);
  ctx.fill();

  // Open blue-lined book
  ctx.fillStyle = '#dbeafe';
  ctx.strokeStyle = '#1d4ed8';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(164, 256);
  ctx.quadraticCurveTo(210, 232, 256, 260);
  ctx.quadraticCurveTo(302, 232, 348, 256);
  ctx.lineTo(348, 316);
  ctx.quadraticCurveTo(302, 294, 256, 320);
  ctx.quadraticCurveTo(210, 294, 164, 316);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Curved top school text
  ctx.fillStyle = '#1e3a8a';
  ctx.font = '900 24px "Be Vietnam Pro", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TRƯỜNG THPT SỐ 1 TƯ NGHĨA', 256, 108);

  // Scrolled bottom ribbon reading QUẢNG NGÃI
  ctx.fillStyle = '#eff6ff';
  ctx.strokeStyle = '#1e40af';
  ctx.lineWidth = 6;
  ctx.fillRect(102, 368, 308, 56);
  ctx.strokeRect(102, 368, 308, 56);
  ctx.fillStyle = '#1e3a8a';
  ctx.font = '900 32px "Be Vietnam Pro", Arial, sans-serif';
  ctx.fillText('QUẢNG NGÃI', 256, 398);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.2,
    side: THREE.DoubleSide,
    roughness: 0.36
  });
  mat.userData.noGTAO = true;
  return mat;
}

/** Realistic shaded vinyl Red Motto Header Banner under stage canopy. */
function makeStageRedBannerMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(1600, 140);
  const g = ctx.createLinearGradient(0, 0, 0, 140);
  g.addColorStop(0, '#aa1b1e');
  g.addColorStop(0.5, '#c22024');
  g.addColorStop(1, '#9e171a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1600, 140);
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 1584, 124);

  ctx.fillStyle = '#fef08a';
  ctx.font = '900 45px "Be Vietnam Pro", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('NƯỚC CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM MUÔN NĂM !', 800, 72);

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    roughness: 0.72
  });
}

/** Realistic shaded vinyl Royal-Blue Ceremonial Stage Backdrop with subtle weave & soft vignette. */
function makeStageBackdropMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(1600, 860);
  const rng = mulberry32(2025);
  const g = ctx.createLinearGradient(0, 0, 1600, 860);
  g.addColorStop(0, '#1e4ea8');
  g.addColorStop(0.5, '#2560c4');
  g.addColorStop(1, '#1a428f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1600, 860);

  // Subtle ceremony sunburst
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let i = 0; i < 12; i++) {
    ctx.beginPath();
    ctx.moveTo(880, 320);
    const a1 = (i / 12) * Math.PI * 2;
    ctx.lineTo(880 + Math.cos(a1) * 1200, 320 + Math.sin(a1) * 1200);
    ctx.lineTo(880 + Math.cos(a1 + 0.14) * 1200, 320 + Math.sin(a1 + 0.14) * 1200);
    ctx.closePath();
    ctx.fill();
  }

  // Red velvet pleated ceremony drape with Hammer-Sickle & Gold Star
  ctx.fillStyle = '#bf2027';
  ctx.fillRect(250, 0, 290, 760);
  for (let x = 250; x < 540; x += 36) {
    const pg = ctx.createLinearGradient(x, 0, x + 36, 0);
    pg.addColorStop(0, 'rgba(0,0,0,0.2)');
    pg.addColorStop(0.45, 'rgba(255,255,255,0.06)');
    pg.addColorStop(1, 'rgba(0,0,0,0.22)');
    ctx.fillStyle = pg;
    ctx.fillRect(x, 0, 36, 760);
  }

  ctx.fillStyle = '#facc15';
  ctx.textAlign = 'center';
  ctx.font = '900 104px system-ui, sans-serif';
  ctx.fillText('★', 442, 168);
  ctx.font = '800 82px system-ui, sans-serif';
  ctx.fillText('☭', 332, 162);

  // 2026 Alumni Homecoming Ceremony Frame
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fillRect(670, 95, 760, 410);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 6;
  ctx.strokeRect(682, 107, 736, 386);

  ctx.fillStyle = '#e0f2fe';
  ctx.font = '700 28px "Be Vietnam Pro", Arial, sans-serif';
  ctx.fillText('SỞ GIÁO DỤC VÀ ĐÀO TẠO QUẢNG NGÃI', 1050, 160);
  ctx.fillText('TRƯỜNG THPT SỐ 1 TƯ NGHĨA • NĂM 2026', 1050, 200);

  ctx.fillStyle = '#fde047';
  ctx.font = '900 36px "Be Vietnam Pro", Arial, sans-serif';
  ctx.fillText('CHÀO MỪNG CÁC THẾ HỆ HỌC SINH', 1050, 276);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 42px "Be Vietnam Pro", Arial, sans-serif';
  ctx.fillText('VỀ THĂM TRƯỜNG', 1050, 342);
  ctx.fillStyle = '#fef08a';
  ctx.font = '600 25px "Be Vietnam Pro", Arial, sans-serif';
  ctx.fillText('"VUN ĐẮP TRI THỨC – VỮNG BƯỚC TƯƠNG LAI"', 1050, 418);

  // Soft painterly pink lotus garland along bottom edge
  for (let x = 80; x <= 1520; x += 145) {
    ctx.fillStyle = '#1b6e3a';
    ctx.beginPath();
    ctx.ellipse(x - 36, 806, 56, 20, -0.22, 0, Math.PI * 2);
    ctx.ellipse(x + 36, 806, 56, 20, 0.22, 0, Math.PI * 2);
    ctx.fill();
    for (let p = -2; p <= 2; p++) {
      ctx.fillStyle = p === 0 ? '#e3689d' : '#efa0c3';
      ctx.beginPath();
      ctx.ellipse(x + p * 16, 778 + Math.abs(p) * 8, 19, 39, p * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(x, 796, 10, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle printed-vinyl woven texture & perimeter canopy vignette
  for (let i = 0; i < 6500; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(10,16,32,0.035)';
    ctx.fillRect(rng() * 1600, rng() * 860, 4, 2);
  }
  const topSh = ctx.createLinearGradient(0, 0, 0, 120);
  topSh.addColorStop(0, 'rgba(8,14,28,0.28)');
  topSh.addColorStop(1, 'rgba(8,14,28,0)');
  ctx.fillStyle = topSh;
  ctx.fillRect(0, 0, 1600, 120);

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    roughness: 0.78,
    metalness: 0.02
  });
}

/** 5 Stacked Royal-Blue Motto Boards on Left Stage Pillar. */
function makeStageMottoBoardMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(420, 1280);
  ctx.fillStyle = '#1b4cb3';
  ctx.fillRect(0, 0, 420, 1280);

  const mottos = ['YÊU NƯỚC', 'NHÂN ÁI', 'CHĂM CHỈ', 'TRUNG THỰC', 'TRÁCH NHIỆM'];
  const rowH = 1280 / 5;
  mottos.forEach((word, i) => {
    const y0 = i * rowH;
    const g = ctx.createLinearGradient(0, y0, 0, y0 + rowH);
    g.addColorStop(0, '#2359c8');
    g.addColorStop(1, '#1b47a8');
    ctx.fillStyle = g;
    ctx.fillRect(14, y0 + 14, 392, rowH - 28);
    ctx.strokeStyle = '#93c5fd';
    ctx.lineWidth = 6;
    ctx.strokeRect(14, y0 + 14, 392, rowH - 28);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 44px "Be Vietnam Pro", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(word, 210, y0 + rowH * 0.48);

    ctx.fillStyle = '#fde047';
    ctx.font = '700 28px system-ui, sans-serif';
    ctx.fillText('★', 210, y0 + rowH * 0.78);
  });

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    roughness: 0.48
  });
}

/** Crisp blue-trimmed `DÃY A` signage plaque mounted on Dãy A stairwell tower. */
function makeDayASignMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(512, 220);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 220);
  ctx.strokeStyle = '#1d4ed8';
  ctx.lineWidth = 16;
  ctx.strokeRect(12, 12, 488, 196);

  ctx.fillStyle = '#1d4ed8';
  ctx.font = '900 106px "Be Vietnam Pro", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DÃY A', 256, 114);

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    roughness: 0.45
  });
}

/**
 * 4×2 Procedural Classroom/Office Interior Atlas (replaces flat `#1a1e24` black stickers!):
 * Each cell gives varied architectural room depth behind glazing: pale ceiling, fluorescent strip,
 * half-drawn sky-blue curtains or venetian blinds, shadowy mahogany desks, and subtle warm/cool tone.
 */
function makeWindowInteriorAtlasMat(): THREE.MeshStandardMaterial {
  const W = 1024;
  const H = 512;
  const [c, ctx] = makeCanvas(W, H);
  const cols = 4;
  const rows = 2;
  const cw = W / cols;
  const ch = H / rows;

  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const idx = r * cols + col;
      const x0 = col * cw;
      const y0 = r * ch;

      // Room back wall gradient (dark shaded classroom interior with subtle pastel mint/cream depth)
      const bg = ctx.createLinearGradient(x0, y0, x0, y0 + ch);
      const isLit = idx % 3 === 0;
      const isMint = idx % 2 === 0;
      bg.addColorStop(0, isLit ? (isMint ? '#5f7e77' : '#6c6d63') : '#232e35');
      bg.addColorStop(0.28, isLit ? (isMint ? '#496861' : '#52534a') : '#1c242b');
      bg.addColorStop(0.75, '#171d22');
      bg.addColorStop(1, '#101418');
      ctx.fillStyle = bg;
      ctx.fillRect(x0, y0, cw, ch);

      // Perspective ceiling wedge + glowing or off fluorescent tube strip
      ctx.fillStyle = isLit ? 'rgba(218,236,232,0.34)' : 'rgba(130,150,165,0.12)';
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x0 + cw, y0);
      ctx.lineTo(x0 + cw * 0.84, y0 + ch * 0.22);
      ctx.lineTo(x0 + cw * 0.16, y0 + ch * 0.22);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = isLit ? 'rgba(240,250,255,0.82)' : 'rgba(155,168,178,0.22)';
      ctx.fillRect(x0 + cw * 0.28, y0 + ch * 0.1, cw * 0.44, 7);

      // Distant classroom chalkboard / wall frame silhouette
      ctx.fillStyle = 'rgba(20,44,36,0.55)';
      ctx.fillRect(x0 + cw * 0.24, y0 + ch * 0.34, cw * 0.52, ch * 0.24);

      // Lower shadowy desk silhouettes
      ctx.fillStyle = 'rgba(28,16,12,0.72)';
      ctx.fillRect(x0 + cw * 0.1, y0 + ch * 0.72, cw * 0.8, ch * 0.12);
      ctx.fillRect(x0 + cw * 0.16, y0 + ch * 0.84, cw * 0.68, ch * 0.16);

      // Varied sky-blue tied curtains (matching doc2025_classroom_wide_front.jpg) or venetian blinds!
      if (idx % 3 === 1) {
        ctx.fillStyle = 'rgba(56,162,218,0.52)';
        ctx.fillRect(x0 + 4, y0 + 6, cw * 0.22, ch * 0.68);
        ctx.fillRect(x0 + cw * 0.78 - 4, y0 + 6, cw * 0.22, ch * 0.68);
      } else if (idx % 3 === 2) {
        // Half-lowered horizontal venetian blinds
        ctx.fillStyle = 'rgba(206,214,220,0.44)';
        for (let by = y0 + 8; by < y0 + ch * 0.46; by += 11) {
          ctx.fillRect(x0 + 6, by, cw - 12, 5);
        }
      }

      // Deep perimeter reveal shadow vignette inside each window cell
      const vig = ctx.createRadialGradient(
        x0 + cw * 0.5,
        y0 + ch * 0.5,
        cw * 0.18,
        x0 + cw * 0.5,
        y0 + ch * 0.5,
        cw * 0.65
      );
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(6,10,15,0.68)');
      ctx.fillStyle = vig;
      ctx.fillRect(x0, y0, cw, ch);
    }
  }

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1),
    roughness: 0.88,
    metalness: 0.04
  });
}

/** Exact 2025 Classroom Pastel Mint-Green wall (`#c8ece0`) with deeper seafoam-mint dado/header band. */
function makeClassroomMintWallMat(): THREE.MeshStandardMaterial {
  const S = 512;
  const rng = mulberry32(1201);
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);

  ctx.fillStyle = '#c8ece0';
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, S, S);

  // Subtle deeper seafoam-mint horizontal architectural dado band (matches doc2025_classroom_wide_front.jpg!)
  ctx.fillStyle = '#84d8be';
  ctx.fillRect(0, S * 0.12, S, S * 0.16);
  // Crisp bottom baseboard trim & lower muted mint dado
  ctx.fillStyle = '#b4dfd1';
  ctx.fillRect(0, S * 0.68, S, S * 0.32);
  ctx.fillStyle = '#88b9aa';
  ctx.fillRect(0, S * 0.68, S, 4);
  ctx.fillStyle = '#6f8780';
  ctx.fillRect(0, S * 0.96, S, S * 0.04);

  for (let i = 0; i < 6500; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const v = rng();
    ctx.fillStyle = v > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(30,68,58,0.035)';
    ctx.fillRect(x, y, 2, 2);
    const hv = Math.round(115 + v * 26);
    hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hctx.fillRect(x, y, 2, 2);
  }

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 2, 1),
    normalMap: heightToNormalMap(hc, 1.1, 2, 1),
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughness: 0.78,
    metalness: 0.02
  });
}

/** Exact 2025 Classroom warm golden-tan ceramic floor tiles (doc2025_classroom_wide_front.jpg). */
function makeClassroomTanTileMat(): THREE.MeshStandardMaterial {
  const S = 512;
  const rng = mulberry32(1202);
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);

  ctx.fillStyle = '#8c6943';
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#404040';
  hctx.fillRect(0, 0, S, S);

  const grid = 6;
  const step = S / grid;
  for (let gx = 0; gx < grid; gx++) {
    for (let gy = 0; gy < grid; gy++) {
      const x = gx * step;
      const y = gy * step;
      const v = Math.round((rng() - 0.5) * 18);
      ctx.fillStyle = `rgb(${198 + v},${154 + Math.round(v * 0.8)},${102 + Math.round(v * 0.6)})`;
      ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
      hctx.fillStyle = '#d4d4d4';
      hctx.fillRect(x + 2, y + 2, step - 4, step - 4);

      // Subtle ceramic marble wisp
      ctx.fillStyle = 'rgba(255,244,225,0.12)';
      ctx.beginPath();
      ctx.ellipse(x + step * 0.5, y + step * 0.5, step * 0.34, step * 0.14, rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 3, 3),
    normalMap: heightToNormalMap(hc, 1.0, 3, 3),
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughness: 0.32,
    metalness: 0.05
  });
}

/** Sky-blue pleated classroom window curtain fabric (doc2025_classroom_wide_front.jpg). */
function makeSkyBlueCurtainMat(): THREE.MeshStandardMaterial {
  const S = 256;
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);
  const folds = 10;
  const fw = S / folds;
  for (let i = 0; i < folds; i++) {
    const x = i * fw;
    const g = ctx.createLinearGradient(x, 0, x + fw, 0);
    g.addColorStop(0, '#1f8ac0');
    g.addColorStop(0.45, '#59c7f8');
    g.addColorStop(1, '#1c7db0');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, fw, S);

    const hg = hctx.createLinearGradient(x, 0, x + fw, 0);
    hg.addColorStop(0, '#303030');
    hg.addColorStop(0.5, '#e8e8e8');
    hg.addColorStop(1, '#303030');
    hctx.fillStyle = hg;
    hctx.fillRect(x, 0, fw, S);
  }
  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1),
    normalMap: heightToNormalMap(hc, 1.8, 1, 1),
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughness: 0.78,
    side: THREE.DoubleSide
  });
}

/** Modern classroom Interactive Smartboard (left of chalkboard in doc2025_classroom_wide_front.jpg!). */
function makeSmartboardMat(): THREE.MeshStandardMaterial {
  const W = 1024;
  const H = 640;
  const [c, ctx] = makeCanvas(W, H);
  const [ec, ectx] = makeCanvas(W, H);

  // Sleek dark bezel
  ctx.fillStyle = '#181c22';
  ctx.fillRect(0, 0, W, H);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, W, H);

  const drawScreen = (tCtx: CanvasRenderingContext2D) => {
    tCtx.fillStyle = '#f8fbff';
    tCtx.fillRect(28, 26, W - 56, H - 56);

    // Top lesson bar
    tCtx.fillStyle = '#1d4ed8';
    tCtx.fillRect(28, 26, W - 56, 66);
    tCtx.fillStyle = '#ffffff';
    tCtx.font = '800 27px "Be Vietnam Pro", sans-serif';
    tCtx.textAlign = 'left';
    tCtx.fillText('LỚP 12A08 – K43 • VỀ THĂM MÁI TRƯỜNG XƯA 2026', 56, 68);

    // Subtle coordinate grid + curve diagram
    tCtx.strokeStyle = '#cbd5e1';
    tCtx.lineWidth = 2;
    for (let x = 80; x < 520; x += 40) {
      tCtx.beginPath();
      tCtx.moveTo(x, 140);
      tCtx.lineTo(x, 470);
      tCtx.stroke();
    }
    for (let y = 140; y < 480; y += 40) {
      tCtx.beginPath();
      tCtx.moveTo(80, y);
      tCtx.lineTo(520, y);
      tCtx.stroke();
    }
    tCtx.fillStyle = 'rgba(59,130,246,0.22)';
    tCtx.beginPath();
    tCtx.moveTo(140, 420);
    tCtx.quadraticCurveTo(290, 170, 460, 420);
    tCtx.closePath();
    tCtx.fill();
    tCtx.strokeStyle = '#2563eb';
    tCtx.lineWidth = 5;
    tCtx.stroke();

    // Formula summary right side
    tCtx.fillStyle = '#0f172a';
    tCtx.font = '700 26px "Be Vietnam Pro", sans-serif';
    tCtx.fillText('S = ∫ |f(x) − g(x)| dx', 565, 210);
    tCtx.fillStyle = '#334155';
    tCtx.font = '600 22px "Be Vietnam Pro", sans-serif';
    tCtx.fillText('• Ký ức thanh xuân 12A08 – K43', 565, 275);
    tCtx.fillText('• Cựu học sinh về thăm trường 2026', 565, 320);
    tCtx.fillText('• Trường THPT Số 1 Tư Nghĩa', 565, 365);

    // Bottom smartboard OS toolbar
    tCtx.fillStyle = '#e2e8f0';
    tCtx.fillRect(28, H - 72, W - 56, 42);
    tCtx.fillStyle = '#334155';
    for (let i = 0; i < 4; i++) {
      tCtx.beginPath();
      tCtx.arc(70 + i * 28, H - 51, 8, 0, Math.PI * 2);
      tCtx.fill();
    }
  };

  drawScreen(ctx);
  drawScreen(ectx);

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    emissiveMap: finalizeColorTex(ec, 1, 1, true),
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.34,
    roughness: 0.18,
    metalness: 0.08
  });
}

/** Framed Portrait of Chủ tịch Hồ Chí Minh mounted above the classroom boards. */
function makeBacHoPortraitMat(): THREE.MeshStandardMaterial {
  const W = 400;
  const H = 500;
  const [c, ctx] = makeCanvas(W, H);

  // Classic warm golden-bronze wooden frame
  const fg = ctx.createLinearGradient(0, 0, W, H);
  fg.addColorStop(0, '#c89a42');
  fg.addColorStop(0.5, '#e8c46a');
  fg.addColorStop(1, '#946c24');
  ctx.fillStyle = fg;
  ctx.fillRect(0, 0, W, H);

  // Cream mat board + soft warm neutral studio portrait backdrop
  ctx.fillStyle = '#f4efe2';
  ctx.fillRect(28, 28, W - 56, H - 56);
  const pg = ctx.createRadialGradient(W * 0.5, H * 0.42, 20, W * 0.5, H * 0.46, 175);
  pg.addColorStop(0, '#e6e2d8');
  pg.addColorStop(1, '#b4afa4');
  ctx.fillStyle = pg;
  ctx.fillRect(46, 46, W - 92, H - 92);

  // Respectful dignified painterly bust portrait silhouette (khaki jacket, serene face, silver hair & beard)
  ctx.fillStyle = '#8b836c';
  ctx.beginPath();
  ctx.ellipse(W * 0.5, 428, 118, 96, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  // Collar
  ctx.fillStyle = '#756e59';
  ctx.fillRect(W * 0.5 - 32, 330, 64, 34);
  // Head
  ctx.fillStyle = '#dfc3a5';
  ctx.beginPath();
  ctx.ellipse(W * 0.5, 240, 56, 74, 0, 0, Math.PI * 2);
  ctx.fill();
  // Silver hair & gentle beard
  ctx.fillStyle = '#e5e7eb';
  ctx.beginPath();
  ctx.arc(W * 0.5, 206, 56, Math.PI * 1.08, Math.PI * 1.92);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(W * 0.5, 304, 28, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  // Soft brows & eyes
  ctx.fillStyle = '#5c4b3c';
  ctx.fillRect(W * 0.5 - 26, 234, 16, 4);
  ctx.fillRect(W * 0.5 + 10, 234, 16, 4);

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    roughness: 0.46,
    metalness: 0.14
  });
}

function makeChalkboardMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(1024, 384);
  const rng = mulberry32(1212);
  ctx.fillStyle = '#1b4636';
  ctx.fillRect(0, 0, 1024, 384);
  ctx.fillStyle = 'rgba(255,255,255,0.032)';
  for (let i = 0; i < 180; i++) ctx.fillRect(rng() * 1024, rng() * 384, 54, 8);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 12;
  ctx.strokeRect(6, 6, 1012, 372);

  ctx.fillStyle = 'rgba(241,245,249,0.95)';
  ctx.font = '800 30px "Be Vietnam Pro", sans-serif';
  ctx.fillText('LỚP 12A08 – K43 • TRƯỜNG THPT SỐ 1 TƯ NGHĨA', 46, 64);
  ctx.fillStyle = 'rgba(253,224,71,0.95)';
  ctx.font = '700 25px "Be Vietnam Pro", sans-serif';
  ctx.fillText('KÝ ỨC THANH XUÂN • MỘT THỜI ĐỂ NHỚ', 46, 118);
  ctx.fillStyle = 'rgba(248,250,252,0.9)';
  ctx.font = '500 22px monospace';
  ctx.fillText('1)  ∫ (2x + 3) dx = x² + 3x + C', 56, 178);
  ctx.fillText('2)  lim (sin x / x) = 1   (x → 0)', 56, 228);
  ctx.fillStyle = 'rgba(254,240,138,0.96)';
  ctx.font = '700 23px "Be Vietnam Pro", sans-serif';
  ctx.fillText('3)  Cựu học sinh 12A08 – K43 mãi nhớ về Tư Nghĩa 1!', 56, 294);

  return new THREE.MeshStandardMaterial({ map: finalizeColorTex(c, 1, 1, true), roughness: 0.88 });
}

function makeTraditionBoardMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(1024, 512);
  const g = ctx.createLinearGradient(0, 0, 1024, 512);
  g.addColorStop(0, '#7f1d1d');
  g.addColorStop(1, '#991b1b');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 512);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 12;
  ctx.strokeRect(18, 18, 988, 476);

  ctx.fillStyle = '#fde047';
  ctx.textAlign = 'center';
  ctx.font = '900 44px "Be Vietnam Pro", sans-serif';
  ctx.fillText('PHÒNG TRUYỀN THỐNG 50 NĂM', 512, 104);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 34px "Be Vietnam Pro", sans-serif';
  ctx.fillText('TRƯỜNG THPT SỐ 1 TƯ NGHĨA (1975 – 2025)', 512, 166);
  ctx.font = '600 23px "Be Vietnam Pro", sans-serif';
  ctx.fillStyle = '#fef3c7';
  ctx.fillText('• 1975: Thành lập Trường Cấp III Tư Nghĩa (tiền thân TH Công lập Thu Xà)', 512, 248);
  ctx.fillText('• 02/2001: Chính thức mang tên Trường THPT số 1 Tư Nghĩa', 512, 304);
  ctx.fillText('• 07/2025: Tự hào kỷ niệm 50 năm – "Nơi tương lai bắt đầu!"', 512, 360);
  ctx.fillText('• 366 Đường Nguyễn Huệ, Thị trấn La Hà, Huyện Tư Nghĩa, Quảng Ngãi', 512, 416);

  return new THREE.MeshStandardMaterial({ map: finalizeColorTex(c, 1, 1, true), roughness: 0.55 });
}

function makeNoticeBoardMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(512, 320);
  ctx.fillStyle = '#1e40af';
  ctx.fillRect(0, 0, 512, 320);
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 492, 300);
  ctx.fillStyle = '#fde047';
  ctx.font = '800 28px "Be Vietnam Pro", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('THÔNG BÁO NHÀ TRƯỜNG', 256, 66);
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 20px "Be Vietnam Pro", sans-serif';
  ctx.fillText('NỘI QUY HỌC SINH THPT SỐ 1 TƯ NGHĨA', 256, 128);
  ctx.fillText('• Mặc đồng phục gọn gàng, đeo bảng tên', 256, 178);
  ctx.fillText('• Dắt xe qua cổng, xếp xe ngay ngắn', 256, 218);
  ctx.fillText('• Giữ gìn khuôn viên Xanh – Sạch – Đẹp', 256, 258);
  return new THREE.MeshStandardMaterial({ map: finalizeColorTex(c, 1, 1, true), roughness: 0.48 });
}

function makeClassroomTileMat(): THREE.MeshStandardMaterial {
  const S = 512;
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);
  ctx.fillStyle = '#d8d4c8';
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#d0d0d0';
  hctx.fillRect(0, 0, S, S);
  ctx.strokeStyle = 'rgba(110,104,95,0.35)';
  ctx.lineWidth = 2;
  hctx.strokeStyle = '#505050';
  hctx.lineWidth = 3;
  for (let i = 0; i <= S; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, S);
    ctx.moveTo(0, i);
    ctx.lineTo(S, i);
    ctx.stroke();
    hctx.beginPath();
    hctx.moveTo(i, 0);
    hctx.lineTo(i, S);
    hctx.moveTo(0, i);
    hctx.lineTo(S, i);
    hctx.stroke();
  }
  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 4, 4),
    normalMap: heightToNormalMap(hc, 0.9, 4, 4),
    roughness: 0.36,
    metalness: 0.05
  });
}

function makeWoodMat(baseHex: string, grainHex: string, seed: number, roughness = 0.56): THREE.MeshStandardMaterial {
  const S = 256;
  const rng = mulberry32(seed);
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, S, S);

  for (let i = 0; i < 220; i++) {
    const y = rng() * S;
    ctx.fillStyle = rng() > 0.35 ? grainHex : 'rgba(255,240,220,0.06)';
    ctx.fillRect(0, y, S, 1 + rng() * 3);
    const hv = Math.round(108 + rng() * 44);
    hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hctx.fillRect(0, y, S, 2);
  }
  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 2, 2),
    normalMap: heightToNormalMap(hc, 0.9, 2, 2),
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughness,
    metalness: 0.04
  });
}

function makeNationalFlagMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(512, 340);
  ctx.fillStyle = '#da251d';
  ctx.fillRect(0, 0, 512, 340);
  ctx.fillStyle = '#ffff00';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 86 : 34;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const px = 256 + Math.cos(a) * r;
    const py = 170 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    roughness: 0.72,
    side: THREE.DoubleSide
  });
}

/** Soft radial ground-contact AO shadow decal (excluded from GTAO). */
function makeContactShadowMat(): THREE.MeshBasicMaterial {
  const S = 128;
  const [c, ctx] = makeCanvas(S, S);
  const g = ctx.createRadialGradient(S / 2, S / 2, 4, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(18,16,14,0.38)');
  g.addColorStop(0.55, 'rgba(18,16,14,0.14)');
  g.addColorStop(1, 'rgba(18,16,14,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  const tex = new THREE.CanvasTexture(c);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1
  });
  mat.userData.noGTAO = true;
  return mat;
}

// =========================================================================
// 2025–2026 WALKABLE INTERIORS & CAMPUS MICRO-PROPS GENERATORS
// =========================================================================

function makeHorizontalBannerMat(
  text: string,
  bgHex: string,
  textHex: string,
  borderHex: string,
  subText?: string
): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(1024, 192);
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 1024, 192);

  // Subtle fabric/vinyl sheen gradient
  const g = ctx.createLinearGradient(0, 0, 0, 192);
  g.addColorStop(0, 'rgba(255,255,255,0.12)');
  g.addColorStop(0.5, 'rgba(255,255,255,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.18)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 192);

  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 1004, 172);
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, 984, 152);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = textHex;

  const fontSize = text.length > 56 ? 30 : text.length > 44 ? 36 : 42;
  ctx.font = `900 ${fontSize}px system-ui, sans-serif`;
  ctx.fillText(text, 512, subText ? 82 : 98, 948);

  if (subText) {
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.fillStyle = '#fef9c3';
    ctx.fillText(subText, 512, 136, 940);
  }
  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    roughness: 0.56,
    metalness: 0.04
  });
}

function makeRoomPlaqueMat(title: string, sub = 'TRƯỜNG THPT SỐ 1 TƯ NGHĨA'): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(512, 160);
  ctx.fillStyle = '#143778';
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 7;
  ctx.strokeRect(8, 8, 496, 144);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 16, 480, 128);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#e0f2fe';
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText(sub, 256, 46, 456);

  ctx.fillStyle = '#fde047';
  const fs = title.length > 22 ? 28 : title.length > 16 ? 34 : 40;
  ctx.font = `900 ${fs}px system-ui, sans-serif`;
  ctx.fillText(title, 256, 102, 460);

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    roughness: 0.34,
    metalness: 0.12
  });
}

function makeNoiQuyHocSinhMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(512, 768);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 768);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 752);
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, 472, 728);

  ctx.fillStyle = '#1e293b';
  ctx.textAlign = 'center';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText('SỞ GD&ĐT QUẢNG NGÃI', 132, 46);
  ctx.font = '800 12px system-ui, sans-serif';
  ctx.fillText('TRƯỜNG THPT SỐ 1 TƯ NGHĨA', 132, 64);
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.fillText('CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM', 366, 46);
  ctx.fillText('Độc lập - Tự do - Hạnh phúc', 366, 64);

  ctx.fillStyle = '#b91c1c';
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText('NỘI QUY HỌC SINH', 256, 112);

  const rules = [
    'Điều 1: Kính trọng thầy cô, đoàn kết thân ái với bạn bè.',
    'Điều 2: Đi học đúng giờ, nghỉ học phải có giấy xin phép.',
    'Điều 3: Mặc đúng đồng phục trường, mang thẻ học sinh.',
    'Điều 4: Giữ gìn trật tự, hăng hái phát biểu xây dựng bài.',
    'Điều 5: Thực hiện tốt 5 Điều Bác Hồ dạy thanh thiếu niên.',
    'Điều 6: Bảo vệ của công, không viết vẽ lên bàn ghế tường.',
    'Điều 7: Giữ gìn vệ sinh lớp học, sân trường xanh sạch đẹp.',
    'Điều 8: Tắt quạt, đèn điện khi ra khỏi phòng học.',
    'Điều 9: Chấp hành nghiêm luật giao thông khi đến trường.',
    'Điều 10: Tích cực rèn luyện đạo đức, học tập và thể thao.'
  ];
  ctx.textAlign = 'left';
  ctx.fillStyle = '#1e293b';
  ctx.font = '600 15px system-ui, sans-serif';
  rules.forEach((line, idx) => {
    const y = 160 + idx * 52;
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(36, y - 10, 6, 6);
    ctx.fillStyle = '#1e293b';
    ctx.fillText(line, 50, y, 426);
    ctx.fillStyle = 'rgba(148,163,184,0.35)';
    ctx.fillRect(36, y + 18, 440, 1);
  });

  ctx.textAlign = 'right';
  ctx.fillStyle = '#b91c1c';
  ctx.font = '800 14px system-ui, sans-serif';
  ctx.fillText('HIỆU TRƯỞNG (Đã ký)', 462, 714);

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    roughness: 0.42
  });
}

function makeFirstAidChartMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(512, 700);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 700);
  ctx.fillStyle = '#0369a1';
  ctx.fillRect(14, 14, 484, 86);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = '900 24px system-ui, sans-serif';
  ctx.fillText('CÁC BƯỚC SƠ CẤP CỨU', 256, 48);
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillStyle = '#fef08a';
  ctx.fillText('MỘT SỐ TAI NẠN THƯỜNG GẶP', 256, 78);

  const steps = [
    ['1. Ngất xỉu / Say nắng', '#0284c7'],
    ['2. Chảy máu cam', '#dc2626'],
    ['3. Bong gân / Sai khớp', '#d97706'],
    ['4. Bỏng nhiệt nhẹ', '#ea580c'],
    ['5. Vết thương hở', '#059669'],
    ['6. Gọi y tế trường ngay', '#7c3aed']
  ];
  for (let i = 0; i < steps.length; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 24 + col * 238;
    const y = 122 + row * 184;
    ctx.fillStyle = '#eff6ff';
    ctx.fillRect(x, y, 224, 166);
    ctx.strokeStyle = steps[i][1];
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, 224, 166);
    ctx.fillStyle = steps[i][1];
    ctx.fillRect(x, y, 224, 34);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.font = '800 14px system-ui, sans-serif';
    ctx.fillText(steps[i][0], x + 10, y + 22, 206);

    // Simple medical cross & graphic lines
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(x + 22, y + 60, 26, 8);
    ctx.fillRect(x + 31, y + 51, 8, 26);
    ctx.fillStyle = '#475569';
    for (let l = 0; l < 4; l++) {
      ctx.fillRect(x + 64, y + 52 + l * 22, 138 - (l % 2) * 26, 7);
    }
  }
  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    roughness: 0.45
  });
}

function makeYouthSwitchPlaqueMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(256, 320);
  ctx.fillStyle = '#183a8c';
  ctx.fillRect(0, 0, 256, 320);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 236, 300);

  // Youth Union emblem circle
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(128, 62, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#facc15';
  ctx.font = '900 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★', 128, 63);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 18px system-ui, sans-serif';
  ctx.fillText('CÔNG TRÌNH THANH NIÊN', 128, 122, 214);

  ctx.fillStyle = '#fde047';
  ctx.font = '900 32px system-ui, sans-serif';
  ctx.fillText('TẮT KHI', 128, 188, 214);
  ctx.fillText('KHÔNG SỬ DỤNG', 128, 238, 214);

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    roughness: 0.32,
    metalness: 0.08
  });
}

function makeYellowDoorNoticeMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(384, 480);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 384, 480);
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 368, 464);

  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(20, 20, 344, 68);
  ctx.fillStyle = '#fef08a';
  ctx.textAlign = 'center';
  ctx.font = '900 28px system-ui, sans-serif';
  ctx.fillText('PHÒNG 311', 192, 54);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText('THPT SỐ 1 TƯ NGHĨA · LỊCH HỌC', 192, 76);

  // White timetable grid
  ctx.fillStyle = '#fffef0';
  ctx.fillRect(24, 102, 336, 352);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.5;
  for (let r = 0; r <= 7; r++) {
    const y = 102 + r * 50;
    ctx.beginPath();
    ctx.moveTo(24, y);
    ctx.lineTo(360, y);
    ctx.stroke();
  }
  for (let col = 0; col <= 4; col++) {
    const x = 24 + col * 84;
    ctx.beginPath();
    ctx.moveTo(x, 102);
    ctx.lineTo(x, 454);
    ctx.stroke();
  }
  ctx.fillStyle = '#334155';
  ctx.font = '700 12px system-ui, sans-serif';
  ['Tiết', 'Sáng', 'Chiều', 'Ghi chú'].forEach((h, i) => ctx.fillText(h, 66 + i * 84, 132));
  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    roughness: 0.45
  });
}

function makeFabricClothMat(hex: string, foldStrength = 0.14, doubleSide = false): THREE.MeshStandardMaterial {
  const S = 256;
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);
  ctx.fillStyle = hex;
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, S, S);

  for (let x = 0; x < S; x++) {
    const fold = Math.sin((x / S) * Math.PI * 10);
    const shade = fold * foldStrength;
    ctx.fillStyle = shade >= 0 ? `rgba(255,255,255,${shade})` : `rgba(0,0,0,${-shade * 1.45})`;
    ctx.fillRect(x, 0, 1, S);
    const hv = Math.round(128 + fold * 76);
    hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hctx.fillRect(x, 0, 1, S);
  }
  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 2, 1),
    normalMap: heightToNormalMap(hc, 1.5, 2, 1),
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.8,
    metalness: 0.02,
    side: doubleSide ? THREE.DoubleSide : THREE.FrontSide
  });
}

function makePttWoodSlatWallMat(): THREE.MeshStandardMaterial {
  const S = 512;
  const rng = mulberry32(1975);
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);
  ctx.fillStyle = '#5a2d15';
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#282828';
  hctx.fillRect(0, 0, S, S);

  const slats = 16;
  const sw = S / slats;
  for (let i = 0; i < slats; i++) {
    const x = i * sw;
    const tone = Math.round((rng() - 0.5) * 26);
    const r = Math.min(148, Math.max(82, 114 + tone));
    const g = Math.min(82, Math.max(40, 58 + Math.round(tone * 0.55)));
    const b = Math.min(48, Math.max(20, 31 + Math.round(tone * 0.35)));
    const grad = ctx.createLinearGradient(x, 0, x + sw, 0);
    grad.addColorStop(0, `rgb(${r - 18},${g - 10},${b - 6})`);
    grad.addColorStop(0.25, `rgb(${r + 8},${g + 5},${b + 3})`);
    grad.addColorStop(0.85, `rgb(${r},${g},${b})`);
    grad.addColorStop(1, `rgb(${r - 24},${g - 14},${b - 8})`);
    ctx.fillStyle = grad;
    ctx.fillRect(x + 1.5, 0, sw - 3, S);

    // Subtle vertical mahogany grain streaks
    for (let s = 0; s < 14; s++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,215,175,0.06)' : 'rgba(28,12,4,0.14)';
      ctx.fillRect(x + 3 + rng() * (sw - 6), 0, 1.5, S);
    }

    hctx.fillStyle = '#d8d8d8';
    hctx.fillRect(x + 2, 0, sw - 4, S);
  }
  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 3, 1),
    normalMap: heightToNormalMap(hc, 2.0, 3, 1),
    normalScale: new THREE.Vector2(0.72, 0.72),
    roughness: 0.46,
    metalness: 0.04
  });
}

function makeGlossTileMat(
  baseHex: string,
  groutHex: string,
  grid: number,
  seed: number,
  roughness: number,
  rx: number,
  ry: number
): THREE.MeshStandardMaterial {
  const S = 512;
  const rng = mulberry32(seed);
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);
  ctx.fillStyle = groutHex;
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#484848';
  hctx.fillRect(0, 0, S, S);

  const step = S / grid;
  const baseCol = new THREE.Color(baseHex);
  const br = Math.round(baseCol.r * 255);
  const bg = Math.round(baseCol.g * 255);
  const bb = Math.round(baseCol.b * 255);

  for (let gx = 0; gx < grid; gx++) {
    for (let gy = 0; gy < grid; gy++) {
      const x = gx * step;
      const y = gy * step;
      const dv = Math.round((rng() - 0.5) * 12);
      ctx.fillStyle = `rgb(${Math.min(255, Math.max(0, br + dv))},${Math.min(255, Math.max(0, bg + dv))},${Math.min(255, Math.max(0, bb + dv))})`;
      ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
      hctx.fillStyle = '#dadada';
      hctx.fillRect(x + 2, y + 2, step - 4, step - 4);

      // Subtle marble/ceramic mineral clouds
      for (let m = 0; m < 6; m++) {
        const mx = x + 6 + rng() * (step - 12);
        const my = y + 6 + rng() * (step - 12);
        const mr = 8 + rng() * (step * 0.25);
        const mg = ctx.createRadialGradient(mx, my, 1, mx, my, mr);
        mg.addColorStop(0, rng() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(40,45,42,0.055)');
        mg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = mg;
        ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
      }
    }
  }
  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, rx, ry),
    normalMap: heightToNormalMap(hc, 1.35, rx, ry),
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughness,
    metalness: 0.04
  });
}

function makePttNationalStandardFlagMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(512, 640);
  ctx.fillStyle = '#c81622';
  ctx.fillRect(0, 0, 512, 640);
  // Gold fringe border
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 14;
  ctx.strokeRect(14, 14, 484, 612);
  ctx.lineWidth = 3;
  ctx.strokeRect(30, 30, 452, 580);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#fde047';
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.fillText('ỦY BAN NHÂN DÂN TỈNH QUẢNG NGÃI', 256, 92, 430);
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText('TẶNG', 256, 134);

  // Gold 5-point star
  ctx.fillStyle = '#facc15';
  ctx.font = '900 120px system-ui, sans-serif';
  ctx.fillText('★', 256, 300);

  ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText('TRƯỜNG THPT SỐ 1', 256, 420, 430);
  ctx.fillText('TƯ NGHĨA', 256, 464, 430);
  ctx.font = '900 32px system-ui, sans-serif';
  ctx.fillStyle = '#fef08a';
  ctx.fillText('ĐẠT CHUẨN QUỐC GIA', 256, 540, 430);

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    roughness: 0.72,
    side: THREE.DoubleSide
  });
}

function makePttLaborMedalMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(512, 384);
  ctx.fillStyle = '#fdf6dc';
  ctx.fillRect(0, 0, 512, 384);
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 492, 364);
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, 464, 336);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#991b1b';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText('CHỦ TỊCH NƯỚC CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM', 256, 62, 444);
  ctx.fillStyle = '#b91c1c';
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText('HUÂN CHƯƠNG LAO ĐỘNG', 256, 118, 440);
  ctx.fillStyle = '#d97706';
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillText('HẠNG BA', 256, 162);

  // Medal emblem
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(236, 186, 40, 44);
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.arc(256, 248, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef08a';
  ctx.font = '900 28px system-ui, sans-serif';
  ctx.fillText('★', 256, 258);

  ctx.fillStyle = '#1e293b';
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillText('TRƯỜNG THPT SỐ 1 TƯ NGHĨA', 256, 314);
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillText('Quyết định ngày 23/07/2015', 256, 342);

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    roughness: 0.35
  });
}

function makePttPrincipalsBoardMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(768, 512);
  ctx.fillStyle = '#8b161c';
  ctx.fillRect(0, 0, 768, 512);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 748, 492);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#fde047';
  ctx.font = '900 28px system-ui, sans-serif';
  ctx.fillText('LÃNH ĐẠO NHÀ TRƯỜNG QUA CÁC THỜI KỲ', 384, 54, 700);
  ctx.fillStyle = '#fef9c3';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText('TRƯỜNG THPT SỐ 1 TƯ NGHĨA (1975 – 2025)', 384, 86);

  const names = [
    ['Thầy Cao Văn Kính', '1975 – 1976'],
    ['Thầy Nguyễn Văn An', '1976 – 1984'],
    ['Thầy Lê Thanh Hải', '1984 – 1995'],
    ['Thầy Phạm Minh Đức', '1995 – 2005'],
    ['Thầy Trần Quốc Hùng', '2005 – 2014'],
    ['Thầy Nguyễn Tấn Hoàng', '2014 – 2020'],
    ['Thầy Phạm Xuân Tám', '2020 – 2025'],
    ['Ban Giám Hiệu 2026', '50 Năm Vững Bước']
  ];
  for (let i = 0; i < names.length; i++) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = 36 + col * 178;
    const y = 114 + row * 190;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(x, y, 156, 170);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, 156, 170);

    // Portrait silhouette card
    ctx.fillStyle = '#334155';
    ctx.fillRect(x + 18, y + 12, 120, 104);
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(x + 78, y + 50, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 78, y + 114, 38, Math.PI, 0);
    ctx.fill();

    ctx.fillStyle = '#1e293b';
    ctx.font = '800 12px system-ui, sans-serif';
    ctx.fillText(names[i][0], x + 78, y + 138, 146);
    ctx.fillStyle = '#b91c1c';
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.fillText(names[i][1], x + 78, y + 156, 146);
  }
  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    roughness: 0.42
  });
}

function makeLibNoticeBoardMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(768, 448);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 768, 448);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 758, 438);
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, 732, 412);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#b91c1c';
  ctx.font = '900 28px system-ui, sans-serif';
  ctx.fillText('BẢNG TIN THƯ VIỆN', 384, 52);

  // Left schedule grid
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  ctx.strokeRect(30, 74, 360, 336);
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(30, 74, 360, 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText('LỊCH HOẠT ĐỘNG THƯ VIỆN (T2 – T7)', 210, 96);
  for (let r = 1; r <= 5; r++) {
    ctx.beginPath();
    ctx.moveTo(30, 108 + r * 52);
    ctx.lineTo(390, 108 + r * 52);
    ctx.stroke();
  }
  for (let col = 1; col <= 4; col++) {
    ctx.beginPath();
    ctx.moveTo(30 + col * 72, 108);
    ctx.lineTo(30 + col * 72, 410);
    ctx.stroke();
  }

  // Right book feature + colorful flower doodle
  ctx.strokeRect(410, 74, 326, 336);
  ctx.fillStyle = '#0f766e';
  ctx.fillRect(410, 74, 326, 34);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('GIỚI THIỆU SÁCH – GÓC CẢM NHẬN', 573, 96);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#1e293b';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('• Tiết đọc thư viện lớp 12A08 – K43', 426, 142);
  ctx.fillText('• Chủ đề: Tự hào 50 năm Tư Nghĩa 1', 426, 174);
  ctx.fillText('• Sách mới: Văn học & Khoa học 2026', 426, 206);

  // Decorative pink lotus & red flowers matching real photo!
  for (const [fx, fy, col] of [
    [470, 320, '#ec4899'],
    [540, 340, '#f43f5e'],
    [615, 315, '#f59e0b'],
    [675, 345, '#ec4899']
  ] as const) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(fx, fy, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(fx, fy, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    roughness: 0.3
  });
}

function makeLibRulesPlaqueMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(384, 512);
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(0, 0, 384, 512);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 364, 492);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#fde047';
  ctx.font = '900 26px system-ui, sans-serif';
  ctx.fillText('NỘI QUY THƯ VIỆN', 192, 54);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText('TRƯỜNG THPT SỐ 1 TƯ NGHĨA', 192, 82);

  ctx.textAlign = 'left';
  ctx.font = '600 15px system-ui, sans-serif';
  const lines = [
    '1. Xuất trình thẻ học sinh khi mượn sách.',
    '2. Giữ trật tự, đi nhẹ nói khẽ trong phòng.',
    '3. Không gấp trang, viết vẽ lên sách báo.',
    '4. Sắp xếp ghế và sách gọn gàng sau đọc.',
    '5. Trả sách đúng hạn quy định thư viện.',
    '6. Giữ gìn vệ sinh, không mang đồ ăn uống.',
    '7. Bảo quản tài sản chung của nhà trường.'
  ];
  lines.forEach((l, i) => ctx.fillText(l, 28, 134 + i * 50, 328));
  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    roughness: 0.36
  });
}

function makeLibBookshelfFilledMat(): THREE.MeshStandardMaterial {
  const S = 512;
  const rng = mulberry32(202611);
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);
  ctx.fillStyle = '#3b2114';
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#303030';
  hctx.fillRect(0, 0, S, S);

  const spineColors = [
    '#c81e24', '#1d4ed8', '#0f766e', '#d97706', '#f59e0b',
    '#e2e8f0', '#334155', '#15803d', '#7e22ce', '#0284c7',
    '#b91c1c', '#facc15', '#475569', '#059669'
  ];
  const shelves = 5;
  const sh = S / shelves;
  for (let s = 0; s < shelves; s++) {
    const yTop = s * sh;
    // Recessed shelf back shadow
    ctx.fillStyle = '#24130b';
    ctx.fillRect(10, yTop + 6, S - 20, sh - 16);

    // Packed colorful book spines
    let bx = 14;
    while (bx < S - 22) {
      const bw = 9 + Math.floor(rng() * 14);
      if (bx + bw > S - 14) break;
      const bh = Math.round(sh * (0.64 + rng() * 0.22));
      const by = yTop + sh - 11 - bh;
      const col = spineColors[Math.floor(rng() * spineColors.length)];
      ctx.fillStyle = col;
      ctx.fillRect(bx, by, bw - 1.5, bh);

      // Tiny white/gold spine label band
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillRect(bx + 1.5, by + bh * 0.16, bw - 4.5, 6);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(bx + 2, by + bh * 0.72, bw - 5.5, 4);

      hctx.fillStyle = '#c8c8c8';
      hctx.fillRect(bx, by, bw - 2, bh);
      bx += bw + (rng() > 0.88 ? 4 : 0);
    }

    // Dark mahogany horizontal shelf plank
    ctx.fillStyle = '#5c3420';
    ctx.fillRect(0, yTop + sh - 11, S, 11);
    ctx.fillStyle = 'rgba(255,220,185,0.18)';
    ctx.fillRect(0, yTop + sh - 11, S, 2);
    hctx.fillStyle = '#f0f0f0';
    hctx.fillRect(0, yTop + sh - 11, S, 11);
  }
  // Vertical side frame
  ctx.fillStyle = '#543222';
  ctx.fillRect(0, 0, 12, S);
  ctx.fillRect(S - 12, 0, 12, S);

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    normalMap: heightToNormalMap(hc, 2.0, 1, 1, true),
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.62
  });
}

function makeChemChalkboardMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(1024, 384);
  ctx.fillStyle = '#234a39';
  ctx.fillRect(0, 0, 1024, 384);
  // Subtle chalk dust clouds
  const rng = mulberry32(604);
  for (let i = 0; i < 65; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.015 + rng() * 0.025})`;
    ctx.fillRect(rng() * 1024, rng() * 384, 30 + rng() * 80, 18 + rng() * 40);
  }
  ctx.strokeStyle = '#9ca3af';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 1014, 374);

  ctx.fillStyle = '#fef08a';
  ctx.font = '800 28px system-ui, sans-serif';
  ctx.fillText('THÍ NGHIỆM HÓA – SINH: BÀI 1 — PHẢN ỨNG & DUNG DỊCH', 36, 56);

  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = '600 22px system-ui, sans-serif';
  ctx.fillText('1. Nước tinh khiết (H₂O) & Dung dịch NaCl', 44, 110);
  ctx.fillText('2. Zn + H₂SO₄ (loãng)  →  ZnSO₄ + H₂ ↑', 44, 152);
  ctx.fillText('3. CuSO₄ + 2NaOH  →  Cu(OH)₂ ↓ (xanh lam) + Na₂SO₄', 44, 194);
  ctx.fillStyle = '#bae6fd';
  ctx.fillText('Lưu ý: Đeo kính bảo hộ, rửa ống nghiệm sạch sau thí nghiệm!', 44, 248);

  // Chalk-drawn Erlenmeyer flask & beaker diagram on right
  ctx.strokeStyle = 'rgba(255,255,255,0.88)';
  ctx.lineWidth = 4;
  // Flask
  ctx.beginPath();
  ctx.moveTo(740, 104);
  ctx.lineTo(740, 162);
  ctx.lineTo(690, 290);
  ctx.lineTo(820, 290);
  ctx.lineTo(770, 162);
  ctx.lineTo(770, 104);
  ctx.stroke();
  ctx.fillStyle = 'rgba(56,189,248,0.35)';
  ctx.beginPath();
  ctx.moveTo(712, 236);
  ctx.lineTo(695, 286);
  ctx.lineTo(815, 286);
  ctx.lineTo(798, 236);
  ctx.closePath();
  ctx.fill();

  // Beaker
  ctx.strokeRect(866, 170, 104, 120);
  ctx.fillStyle = 'rgba(250,204,21,0.3)';
  ctx.fillRect(870, 224, 96, 62);
  ctx.fillStyle = '#fef9c3';
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText('Bình tam giác', 706, 326);
  ctx.fillText('Cốc thủy tinh', 866, 326);

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    roughness: 0.78
  });
}

function makeScientistPortraitMat(name: string, years: string, bgTone: string, bearded: boolean): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(256, 320);
  // Gold wood frame
  ctx.fillStyle = '#c89b3c';
  ctx.fillRect(0, 0, 256, 320);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(14, 14, 228, 292);
  ctx.fillStyle = bgTone;
  ctx.fillRect(22, 22, 212, 222);

  // Classic monochrome studio portrait
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.ellipse(128, 232, 68, 56, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.ellipse(128, 120, 34, 42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(128, 102, 36, Math.PI, 0);
  ctx.fill();
  if (bearded) {
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.ellipse(128, 152, 32, 28, 0, 0, Math.PI);
    ctx.fill();
  } else {
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(128, 76, 18, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText(name, 128, 270, 212);
  ctx.fillStyle = '#475569';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText(years, 128, 292);

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    roughness: 0.36
  });
}

function makeSpeckledGraniteMat(baseHex: string, seed: number, roughness: number, rx = 2, ry = 2): THREE.MeshStandardMaterial {
  const S = 256;
  const rng = mulberry32(seed);
  const [c, ctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, S, S);
  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, S, S);

  for (let i = 0; i < 6500; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const sz = 1 + rng() * 2.6;
    const t = rng();
    ctx.fillStyle =
      t < 0.36
        ? 'rgba(24,26,28,0.55)'
        : t < 0.72
          ? 'rgba(248,248,246,0.48)'
          : 'rgba(130,126,120,0.42)';
    ctx.fillRect(x, y, sz, sz);
    const hv = Math.round(108 + t * 44);
    hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hctx.fillRect(x, y, sz, sz);
  }
  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, rx, ry),
    normalMap: heightToNormalMap(hc, 1.15, rx, ry),
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughness,
    metalness: 0.08
  });
}

function makePcMonitorScreenMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(512, 320);
  const g = ctx.createLinearGradient(0, 0, 512, 320);
  g.addColorStop(0, '#0f2d5e');
  g.addColorStop(1, '#1e6091');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 320);

  // Code IDE window
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(36, 28, 360, 232);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(36, 28, 360, 26);
  ctx.fillStyle = '#93c5fd';
  ctx.font = '700 13px monospace';
  ctx.fillText('main.py — Tin học 12 · THPT Số 1 Tư Nghĩa', 48, 46);

  const code = [
    ['def chao_mung():', '#38bdf8'],
    ['    truong = "THPT So 1 Tu Nghia"', '#86efac'],
    ['    lop = "12A08 - K43 (2026)"', '#fde047'],
    ['    print(f"Chao mung {lop}!")', '#f8fafc'],
    ['for i in range(1, 51):', '#c084fc'],
    ['    print("50 nam vung buoc!")', '#f8fafc']
  ];
  code.forEach(([line, col], i) => {
    ctx.fillStyle = col;
    ctx.fillText(line, 52, 82 + i * 26);
  });

  // Taskbar
  ctx.fillStyle = '#0b1324';
  ctx.fillRect(0, 290, 512, 30);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(10, 296, 18, 18);

  const tex = finalizeColorTex(c, 1, 1, true);
  return new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.45,
    roughness: 0.22
  });
}

function makeAudVelvetCurtainMat(hex: string, withEmblem: boolean): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(512, 512);
  const [hc, hctx] = makeCanvas(512, 512);
  ctx.fillStyle = hex;
  ctx.fillRect(0, 0, 512, 512);
  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, 512, 512);

  // Rich vertical velvet pleats matching real Hội Trường stage!
  const pleats = withEmblem ? 10 : 18;
  for (let x = 0; x < 512; x++) {
    const wave = Math.sin((x / 512) * Math.PI * 2 * pleats);
    ctx.fillStyle = wave >= 0 ? `rgba(255,255,255,${wave * 0.14})` : `rgba(0,0,0,${-wave * 0.34})`;
    ctx.fillRect(x, 0, 1, 512);
    const hv = Math.round(128 + wave * 96);
    hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hctx.fillRect(x, 0, 1, 512);
  }

  if (withEmblem) {
    // Crisp golden Hammer-Sickle (left) & 5-pointed Star (right) in upper center
    ctx.fillStyle = '#facc15';
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 6;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 108px system-ui, sans-serif';
    ctx.fillText('☭', 194, 154);
    ctx.font = '900 112px system-ui, sans-serif';
    ctx.fillText('★', 324, 152);
  }

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, withEmblem ? 1 : 2, 1, withEmblem),
    normalMap: heightToNormalMap(hc, 2.2, withEmblem ? 1 : 2, 1, withEmblem),
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.84,
    metalness: 0.02
  });
}

function makeGymSlateCourtFloorMat(): THREE.MeshStandardMaterial {
  const S = 1024;
  const rng = mulberry32(202509);
  const [c, ctx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);

  // Matte slate-blue painted concrete (#879fb0) matching real Nhà Tập Đa Năng!
  ctx.fillStyle = '#879fb0';
  ctx.fillRect(0, 0, S, S);
  rctx.fillStyle = 'rgb(162,162,162)';
  rctx.fillRect(0, 0, S, S);

  // Subtle floor trowel variation & shoe scuff mottling
  for (let i = 0; i < 180; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const rad = 24 + rng() * 78;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, rng() > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(35,48,60,0.06)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // Subtle concrete joint grid
  ctx.strokeStyle = 'rgba(42,56,68,0.16)';
  ctx.lineWidth = 1.5;
  for (let p = 128; p < S; p += 128) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, S);
    ctx.moveTo(0, p);
    ctx.lineTo(S, p);
    ctx.stroke();
  }

  // Outer YELLOW multi-sport / volleyball court boundary (18m × 9m centered across court!)
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 6;
  ctx.strokeRect(110, 170, 804, 684);
  ctx.beginPath();
  // Volleyball centerline + 3m attack lines
  ctx.moveTo(512, 170);
  ctx.lineTo(512, 854);
  ctx.moveTo(378, 170);
  ctx.lineTo(378, 854);
  ctx.moveTo(646, 170);
  ctx.lineTo(646, 854);
  ctx.stroke();

  // 3 parallel WHITE badminton courts (running North-South cleanly!)
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 5;
  const cw = 236;
  const ch = 640;
  const cy0 = 192;
  const cxs = [98, 394, 690];
  for (const x0 of cxs) {
    ctx.strokeRect(x0, cy0, cw, ch);
    // Inner singles sidelines
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(x0 + 20, cy0);
    ctx.lineTo(x0 + 20, cy0 + ch);
    ctx.moveTo(x0 + cw - 20, cy0);
    ctx.lineTo(x0 + cw - 20, cy0 + ch);
    // Net centerline
    const midY = cy0 + ch * 0.5;
    ctx.moveTo(x0, midY);
    ctx.lineTo(x0 + cw, midY);
    // Short service lines
    ctx.moveTo(x0, midY - 96);
    ctx.lineTo(x0 + cw, midY - 96);
    ctx.moveTo(x0, midY + 96);
    ctx.lineTo(x0 + cw, midY + 96);
    // Back doubles service lines
    ctx.moveTo(x0, cy0 + 36);
    ctx.lineTo(x0 + cw, cy0 + 36);
    ctx.moveTo(x0, cy0 + ch - 36);
    ctx.lineTo(x0 + cw, cy0 + ch - 36);
    // Center service dividers
    ctx.moveTo(x0 + cw * 0.5, cy0);
    ctx.lineTo(x0 + cw * 0.5, midY - 96);
    ctx.moveTo(x0 + cw * 0.5, midY + 96);
    ctx.lineTo(x0 + cw * 0.5, cy0 + ch);
    ctx.stroke();
    ctx.lineWidth = 5;
  }

  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    roughnessMap: finalizeDataTex(rc, 1, 1, true),
    roughness: 0.72,
    metalness: 0.04
  });
}

function makeGymPictogramsMat(): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(768, 256);
  ctx.fillStyle = '#e5dcb2';
  ctx.fillRect(0, 0, 768, 256);

  const panels = [
    { x: 16, bg: '#1e3a8a', fg: '#facc15', title: 'CẦU LÔNG', ico: '🏸' },
    { x: 268, bg: '#b91c1c', fg: '#ffffff', title: 'XE ĐẠP', ico: '🚴' },
    { x: 520, bg: '#1e3a8a', fg: '#fb923c', title: 'BÓNG CHUYỀN', ico: '🏐' }
  ];
  for (const p of panels) {
    ctx.fillStyle = p.bg;
    ctx.fillRect(p.x, 16, 232, 224);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.strokeRect(p.x + 6, 22, 220, 212);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 84px system-ui, sans-serif';
    ctx.fillStyle = p.fg;
    ctx.fillText(p.ico, p.x + 116, 114);
    ctx.font = '900 22px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(p.title, p.x + 116, 198);
  }
  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    roughness: 0.45
  });
}

function makeBenchInscriptionMat(
  bgHex: string,
  textHex: string,
  line1: string,
  line2: string
): THREE.MeshStandardMaterial {
  const [c, ctx] = makeCanvas(512, 160);
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 160);
  const rng = mulberry32(line1.length * 97);
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.14)' : 'rgba(20,24,22,0.12)';
    ctx.fillRect(rng() * 512, rng() * 160, 2, 2);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 500, 148);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = textHex;
  ctx.font = '900 28px system-ui, sans-serif';
  ctx.fillText(line1, 256, 58, 476);
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.fillText(line2, 256, 110, 476);
  return new THREE.MeshStandardMaterial({
    map: finalizeColorTex(c, 1, 1, true),
    roughness: 0.42
  });
}

// =========================================================================
// MAIN MATERIAL BANK FACTORY
// =========================================================================
export function createMaterialBank(): MaterialBank {
  const timeUniform = { value: 0 };

  const poolWaterNormal = makeWaterNormalTexture();
  const poolWater = applyWaterRipples(
    new THREE.MeshPhysicalMaterial({
      color: 0x26b7da,
      roughness: 0.06,
      metalness: 0.04,
      ior: 1.333,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      normalMap: poolWaterNormal,
      normalScale: new THREE.Vector2(0.45, 0.45),
      envMapIntensity: 2.0
    }),
    timeUniform,
    1.15
  );
  poolWater.userData.noGTAO = true;

  const lakeWaterNormal = poolWaterNormal.clone();
  lakeWaterNormal.repeat.set(10, 10);
  lakeWaterNormal.needsUpdate = true;
  const lakeWater = applyWaterRipples(
    new THREE.MeshPhysicalMaterial({
      color: 0x255a66,
      roughness: 0.1,
      metalness: 0.08,
      ior: 1.333,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08,
      normalMap: lakeWaterNormal,
      normalScale: new THREE.Vector2(0.35, 0.35),
      envMapIntensity: 1.85
    }),
    timeUniform,
    0.42
  );
  lakeWater.userData.noGTAO = true;

  const glassWindow = new THREE.MeshPhysicalMaterial({
    color: 0x162534,
    roughness: 0.04,
    metalness: 0.08,
    ior: 1.52,
    reflectivity: 1.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.56,
    envMapIntensity: 2.2
  });
  glassWindow.userData.noGTAO = true;

  const blueWaterJug = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.14,
    metalness: 0.06,
    transparent: true,
    opacity: 0.72
  });
  blueWaterJug.userData.noGTAO = true;

  return {
    // Gate & Fence (exact 2025–2026 palette)
    gateTaupeWall: makeArchitecturalPlaster('#98766e', { seed: 101, weathering: 0.52, splashStrength: 0.32, streakStrength: 0.2, roughness: 0.85 }),
    gateSlateTrim: makeArchitecturalPlaster('#6d8b9f', { seed: 105, weathering: 0.32, splashStrength: 0.12, streakStrength: 0.12, roughness: 0.78 }),
    gateCreamStone: makeArchitecturalPlaster('#efe4b8', { seed: 102, weathering: 0.32, splashStrength: 0.24, streakStrength: 0.12, roughness: 0.78 }),
    gateDarkPlinth: makeArchitecturalPlaster('#3d4044', { seed: 106, weathering: 0.45, splashStrength: 0.28, streakStrength: 0.1, roughness: 0.82 }),
    gateSignFrieze: makeRealGateSignMat(),
    gateBackSign: makeGateBackSignMat(),
    gateLedBoard: makeGateLedBoardMat(),
    gateBackBlueBanner: makeGateBackBlueBannerMat(),
    gateNumberPlaque: makeGateNumberPlaqueMat(),
    gateWarningPlaque: makeGateWarningPlaqueMat(),
    fenceYellowWall: makeArchitecturalPlaster('#ece1b2', { seed: 103, weathering: 0.45, splashStrength: 0.34, streakStrength: 0.22, roughness: 0.86, rx: 2, ry: 1 }),
    fenceCreamBar: makeArchitecturalPlaster('#f4f0e4', { seed: 104, weathering: 0.24, splashStrength: 0.16, roughness: 0.76 }),
    wroughtIron: new THREE.MeshStandardMaterial({ color: 0x9aa3ab, metalness: 0.76, roughness: 0.3 }),

    // Front-Right 3F Admin Block (Khu Hiệu Bộ), Guardhouse & Monument
    ivoryAdminWall: makeArchitecturalPlaster('#f3f1e5', { seed: 211, weathering: 0.28, splashStrength: 0.22, streakStrength: 0.14, roughness: 0.8, rx: 2, ry: 2 }),
    sageGreenRoof: makeCorrugatedRoof('#7ea38e', '#597c68', 212, 6, 3, 0.28),
    guardGreenRoof: makeCorrugatedRoof('#2e7d5b', '#1e5b41', 213, 3, 2, 0.3),
    adminBlueSign: makeAdminBlueSignMat(),
    monumentGranite: makeMonumentGraniteMat(true),
    monumentGraniteRaw: makeMonumentGraniteMat(false),
    anniversary50Crest: makeAnniversary50CrestMat(),

    // 2025 Freshly Repainted 3-Story Stage Building (Lễ Đài)
    stageWhiteWall: makeArchitecturalPlaster('#f4f3ec', { seed: 300, weathering: 0.24, splashStrength: 0.2, streakStrength: 0.12, roughness: 0.78, rx: 3, ry: 2 }),
    butterCreamWall: makeArchitecturalPlaster('#f0ebd2', { seed: 301, weathering: 0.26, splashStrength: 0.22, streakStrength: 0.14, roughness: 0.8, rx: 3, ry: 2 }),
    goldenPilaster: makeArchitecturalPlaster('#ecc438', { seed: 302, weathering: 0.24, splashStrength: 0.22, streakStrength: 0.12, roughness: 0.64 }),
    tealStageRoof: makeCorrugatedRoof('#226152', '#154439', 303, 7, 3, 0.32),
    stageStepTile: makeTerracottaPlaza(3, 1),
    stageSign3D: makeStageSign3DMat(),
    stageRedBanner: makeStageRedBannerMat(),
    stageBackdrop: makeStageBackdropMat(),
    stageCrest: makeStageCrestMat(),
    stageMottoBoard: makeStageMottoBoardMat(),

    // Wings, Sheds, Sports & Pool (keeping all backward-compatible keys!)
    innerYellowWall: makeArchitecturalPlaster('#ebe0b2', { seed: 401, weathering: 0.5, splashStrength: 0.32, streakStrength: 0.32, roughness: 0.85, rx: 3, ry: 1 }),
    pinkWall: makeArchitecturalPlaster('#d69698', { seed: 201, weathering: 0.4, splashStrength: 0.24, streakStrength: 0.18, roughness: 0.84, rx: 2, ry: 1 }),
    creamTrim: makeArchitecturalPlaster('#f3efe4', { seed: 202, weathering: 0.22, splashStrength: 0.14, streakStrength: 0.08, roughness: 0.76 }),
    mintMetalRoof: makeCorrugatedRoof('#89aba2', '#64857c', 203, 5, 2),
    redClayRoof: makeRedClayRoof(7, 3),
    rearWhiteWall: makeArchitecturalPlaster('#edf1f5', { seed: 402, weathering: 0.32, splashStrength: 0.22, streakStrength: 0.14, roughness: 0.8, rx: 3, ry: 2 }),
    rearSkyBlueBand: makeArchitecturalPlaster('#7bb0dc', { seed: 403, weathering: 0.28, splashStrength: 0.1, roughness: 0.74, rx: 3, ry: 1 }),
    slateMetalRoof: makeCorrugatedRoof('#8c98a2', '#697580', 404, 6, 2),
    dayASign: makeDayASignMat(),
    blueCorrugatedRoof: makeCorrugatedRoof('#2c6fb8', '#1d4d85', 405, 5, 2, 0.34),
    brownShedRoof: makeCorrugatedRoof('#6e554d', '#4f3b35', 406, 5, 2, 0.28),
    oliveAuditoriumRoof: makeCorrugatedRoof('#7b966b', '#58704a', 407, 5, 3, 0.26),
    soccerTurf: makeSoccerTurfMat(),
    pinkishPoolDeck: makeConcreteYard(8, 8, '#ccb8b0'),
    poolMosaicTile: makePoolMosaic(timeUniform),
    poolWater,
    poolWaterNormal,
    volleyballCourt: makeVolleyballCourtMat(),

    // Ground, Courtyard Pavers, Road & Lake Backdrop
    frontPinkGreyPaver: makeFrontPinkGreyPaver(14, 10),
    courtyardGreyTile: makeCourtyardGreyTile(18, 28),
    terracottaPlaza: makeTerracottaPlaza(12, 12),
    concreteYard: makeConcreteYard(14, 18),
    asphaltRoad: makeAsphaltRoad(),
    sidewalkConcrete: makeConcreteYard(12, 2),
    planterCurb: makeArchitecturalPlaster('#cfcbc0', { seed: 501, weathering: 0.52, splashStrength: 0.3, streakStrength: 0.14, roughness: 0.88 }),
    lushGrass: makeGrass(12, 12),
    riceField: makeRiceFieldMat(),
    lakeWater,

    // Windows & 2025 Classrooms
    glassWindow,
    windowInteriorAtlas: makeWindowInteriorAtlasMat(),
    aluminumFrame: new THREE.MeshStandardMaterial({ color: 0xe6eaef, metalness: 0.54, roughness: 0.3 }),
    darkSteelRail: new THREE.MeshStandardMaterial({ color: 0x262a30, metalness: 0.68, roughness: 0.34 }),
    darkInterior: new THREE.MeshStandardMaterial({ color: 0x181d23, roughness: 0.96 }),
    teakWood: makeWoodMat('#6f4324', 'rgba(44,24,10,0.34)', 801, 0.58),
    mahoganyWood: makeWoodMat('#5d281b', 'rgba(36,12,8,0.38)', 802, 0.48),
    deskWood: makeWoodMat('#b68246', 'rgba(92,56,22,0.28)', 803, 0.54),
    classroomFloor: makeClassroomTileMat(),
    classroomMintWall: makeClassroomMintWallMat(),
    classroomTanTile: makeClassroomTanTileMat(),
    skyBlueCurtain: makeSkyBlueCurtainMat(),
    smartboard: makeSmartboardMat(),
    chalkboard: makeChalkboardMat(),
    bacHoPortrait: makeBacHoPortraitMat(),
    traditionBoard: makeTraditionBoardMat(),
    noticeBoard: makeNoticeBoardMat(),
    chromeMetal: new THREE.MeshStandardMaterial({ color: 0xdde3ea, metalness: 0.88, roughness: 0.16 }),
    bronzeGold: new THREE.MeshStandardMaterial({ color: 0xd9a13b, metalness: 0.74, roughness: 0.26 }),
    contactShadow: makeContactShadowMat(),

    // Botanical / Realistic Foliage
    treeBark: makeTreeBark(false),
    whitewashedBark: makeTreeBark(true),
    terracottaPot: makeArchitecturalPlaster('#b76143', { seed: 601, weathering: 0.42, splashStrength: 0.25, roughness: 0.82 }),
    foliageGreen: makeRealisticFoliageMat({
      seed: 701,
      darkLeaf: '#23421a',
      midLeaf: '#3a6626',
      sunLeaf: '#5a8d35',
      sssHex: 0x9ccc3c
    }),
    foliageDeepGreen: makeRealisticFoliageMat({
      seed: 702,
      darkLeaf: '#1b3516',
      midLeaf: '#2c5321',
      sunLeaf: '#45722d',
      sssHex: 0x7cb342
    }),
    foliagePhuong: makeRealisticFoliageMat({
      seed: 703,
      darkLeaf: '#24471b',
      midLeaf: '#3d6c28',
      sunLeaf: '#5c8f37',
      bloomHex: '#dc2626',
      bloomDensity: 46,
      sssHex: 0xa2cf46
    }),
    bougainvilleaMagenta: makeRealisticFoliageMat({
      seed: 704,
      darkLeaf: '#1f3e19',
      midLeaf: '#2f5a24',
      sunLeaf: '#467a32',
      bloomHex: '#db2777',
      bloomDensity: 135,
      sssHex: 0xf472b6
    }),
    palmFrond: makePalmFrondMat(),

    // Flags, Lamps & Per-Frame Animated Shader Driver
    nationalFlag: makeNationalFlagMat(),
    lampGlow: new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      emissive: 0xffc864,
      emissiveIntensity: 0.22,
      roughness: 0.2
    }),
    makePennantMat: (hex: number) =>
      new THREE.MeshStandardMaterial({ color: hex, roughness: 0.68, side: THREE.DoubleSide }),
    update: (elapsed: number) => {
      timeUniform.value = elapsed;
      poolWaterNormal.offset.set(elapsed * 0.032, elapsed * 0.022);
      lakeWaterNormal.offset.set(elapsed * 0.014, -elapsed * 0.011);
    },

    // 2025–2026 Walkable Interiors & Campus Micro-Props
    // Classroom 12A08 Micro-Details
    noiQuyHocSinh: makeNoiQuyHocSinhMat(),
    firstAidChart: makeFirstAidChartMat(),
    rearBacHoBanner: makeHorizontalBannerMat(
      'SỐNG, CHIẾN ĐẤU, LAO ĐỘNG, HỌC TẬP THEO GƯƠNG BÁC HỒ VĨ ĐẠI !',
      '#b91c1c',
      '#fde047',
      '#facc15'
    ),
    youthSwitchPlaque: makeYouthSwitchPlaqueMat(),
    teacherGreenCloth: makeFabricClothMat('#1f6e3d', 0.11, true),
    yellowDoorNotice: makeYellowDoorNoticeMat(),
    maroonBaseboard: makeGlossTileMat('#8a3c36', '#5c2622', 4, 831, 0.34, 4, 1),
    honeyOakDesk: makeWoodMat('#d8b37c', 'rgba(135,92,42,0.22)', 832, 0.42),

    // Phòng Truyền Thống (3F Khu Hiệu Bộ)
    pttWoodSlatWall: makePttWoodSlatWallMat(),
    pttCrimsonCove: new THREE.MeshStandardMaterial({ color: 0xc4121b, roughness: 0.24, metalness: 0.08 }),
    pttCreamGlossTile: makeGlossTileMat('#e8e2d8', '#c8c0b4', 4, 841, 0.16, 4, 4),
    pttNationalStandardFlag: makePttNationalStandardFlagMat(),
    pttLaborMedal: makePttLaborMedalMat(),
    pttPrincipalsBoard: makePttPrincipalsBoardMat(),
    pttBlueCloth: makeFabricClothMat('#0f7ad6', 0.14, true),

    // Thư Viện Trường & Kho Sách (2F Stage Block Right)
    libGorkyBanner: makeHorizontalBannerMat(
      'HÃY YÊU QUÝ SÁCH VÌ SÁCH LÀ NGUỒN GỐC CỦA MỌI TRI THỨC (Gorky)',
      '#243f7d',
      '#facc15',
      '#93c5fd'
    ),
    libDiderotBanner: makeHorizontalBannerMat(
      'KHÔNG CÓ SÁCH KHÔNG CÓ TRI THỨC (Di-đơ-rô)',
      '#243f7d',
      '#facc15',
      '#93c5fd'
    ),
    libNoticeBoard: makeLibNoticeBoardMat(),
    libRulesPlaque: makeLibRulesPlaqueMat(),
    libSageFloorTile: makeGlossTileMat('#7d8c83', '#5c6a62', 4, 851, 0.24, 5, 5),
    libBookshelfFilled: makeLibBookshelfFilledMat(),
    crimsonStool: new THREE.MeshStandardMaterial({ color: 0xc81e24, roughness: 0.34, metalness: 0.04 }),

    // Phòng Tin Học VI TÍNH 1 & Phòng Thí Nghiệm Hóa – Sinh
    chemChalkboard: makeChemChalkboardMat(),
    chemScientistMendeleev: makeScientistPortraitMat('D. I. MENDELEEV', '1834 – 1907', '#3b3347', true),
    chemScientistCurie: makeScientistPortraitMat('MARIE CURIE', '1867 – 1934', '#263a52', false),
    labGraniteTop: makeSpeckledGraniteMat('#6b6a67', 861, 0.28, 3, 1),
    labWhiteTile: makeGlossTileMat('#f2f4f3', '#b8c0bc', 4, 862, 0.18, 4, 2),
    pcMonitorScreen: makePcMonitorScreenMat(),
    navyCurtain: makeFabricClothMat('#1d4478', 0.16, true),
    emeraldCurtain: makeFabricClothMat('#246b47', 0.16, true),
    labPlaqueChem: makeRoomPlaqueMat('PHÒNG THÍ NGHIỆM HÓA – SINH'),
    labPlaqueComp: makeRoomPlaqueMat('PHÒNG VI TÍNH 1'),
    labPlaqueLib: makeRoomPlaqueMat('THƯ VIỆN'),
    labPlaquePtt: makeRoomPlaqueMat('PHÒNG TRUYỀN THỐNG'),

    // Hội Trường (SW Auditorium)
    audGreenVelvet: makeAudVelvetCurtainMat('#1e5c26', false),
    audCrimsonVelvet: makeAudVelvetCurtainMat('#b81822', true),
    audPartyBanner: makeHorizontalBannerMat(
      'ĐẢNG CỘNG SẢN VIỆT NAM QUANG VINH MUÔN NĂM !',
      '#b81822',
      '#fef08a',
      '#f8fafc'
    ),
    audWhiteDadoTile: makeGlossTileMat('#eef2ec', '#cbd5ce', 4, 871, 0.22, 6, 2),
    audMaroonAwning: makeCorrugatedRoof('#7d2926', '#561b18', 872, 4, 2, 0.3),

    // Nhà Tập Đa Năng (NW Multi-Purpose Gymnasium)
    gymSlateCourtFloor: makeGymSlateCourtFloorMat(),
    gymBannerSports1: makeHorizontalBannerMat(
      'TOÀN DÂN RÈN LUYỆN THÂN THỂ THEO GƯƠNG BÁC HỒ VĨ ĐẠI !',
      '#b91c1c',
      '#fde047',
      '#fef08a'
    ),
    gymBannerSports2: makeHorizontalBannerMat(
      'THỂ THAO ĐOÀN KẾT – TRUNG THỰC – CAO THƯỢNG – TIẾN BỘ !',
      '#b91c1c',
      '#fde047',
      '#fef08a'
    ),
    gymBannerSports3: makeHorizontalBannerMat(
      'KHỎE ĐỂ HỌC TẬP, LAO ĐỘNG XÂY DỰNG VÀ BẢO VỆ TỔ QUỐC !',
      '#b91c1c',
      '#fde047',
      '#fef08a'
    ),
    gymPictograms: makeGymPictogramsMat(),
    blackGranitePolished: makeSpeckledGraniteMat('#1d2126', 881, 0.14, 2, 2),

    // Căn-tin & Outdoor Campus Micro-Props
    canteenSign: makeRoomPlaqueMat('CĂN-TIN TRƯỜNG THPT SỐ 1 TƯ NGHĨA', 'PHỤC VỤ HỌC SINH · SẠCH SẼ – AN TOÀN'),
    speckledGranite: makeSpeckledGraniteMat('#a3a7aa', 891, 0.34, 2, 2),
    blueWaterJug,
    trashGreen240L: new THREE.MeshStandardMaterial({ color: 0x1b9c4a, roughness: 0.44, metalness: 0.04 }),
    benchInscriptionA3: makeBenchInscriptionMat(
      '#2d6a4f',
      '#fde047',
      'TẬP THỂ LỚP A3 · KÍNH TẶNG',
      'Niên khóa 2001 – 2004'
    ),
    benchInscriptionDongNam: makeBenchInscriptionMat(
      '#b5b9bc',
      '#1e3a8a',
      'VLXD & TRANG TRÍ NỘI THẤT ĐÔNG NAM',
      'ĐC: 115 - 117 Nguyễn Nghiêm, TT. La Hà'
    )
  };
}
