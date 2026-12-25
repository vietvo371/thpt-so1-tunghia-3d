import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { WorldId } from './WorldTypes';

export type CampusMood = 'sunny_day' | 'golden_hour' | 'festival_night';
export type QualityLevel = 'balanced' | 'smooth' | 'ultra';

export interface MoodInfo {
  label: string;
  clock: string;
  temp: string;
  icon: string;
  nightFactor: number;
}

export interface QualityInfo {
  label: string;
  shortLabel: string;
  icon: string;
  desc: string;
}

export const CAMPUS_MOODS: Record<CampusMood, MoodInfo> = {
  sunny_day: {
    label: 'Nắng đẹp Quảng Ngãi',
    clock: '09:30',
    temp: '30°C',
    icon: '☀️',
    nightFactor: 0.0
  },
  golden_hour: {
    label: 'Chiều vàng tan trường',
    clock: '16:50',
    temp: '28°C',
    icon: '🌇',
    nightFactor: 0.22
  },
  festival_night: {
    label: 'Đêm hội trại 50 năm',
    clock: '20:15',
    temp: '24°C',
    icon: '🌙',
    nightFactor: 1.0
  }
};

export const QUALITY_PRESETS: Record<QualityLevel, QualityInfo> = {
  balanced: {
    label: 'Đồ họa Chuẩn (60 FPS)',
    shortLabel: 'Chuẩn',
    icon: '⚡',
    desc: '1.35× DPR · MSAA 2× · bóng 2048px · GTAO 0.5× tối ưu'
  },
  smooth: {
    label: 'Đồ họa Mượt tối đa',
    shortLabel: 'Mượt',
    icon: '🚀',
    desc: '1.0× DPR · MSAA 2× · bóng 1024px · tối đa tốc độ khung hình'
  },
  ultra: {
    label: 'Đồ họa Siêu nét',
    shortLabel: 'Cao',
    icon: '✨',
    desc: 'Retina 2× · MSAA 4× · bóng 4096px · GTAO 0.75× chi tiết'
  }
};

interface QualityConfig {
  maxDpr: number;
  maxSamples: number;
  shadowSize: number;
  shadowInterval: number;
  gtaoEnabled: boolean;
  aoScale: number;
  aoMaxWidth: number;
  gtaoSamples: number;
  pdSamples: number;
  pdRadius: number;
  pdRings: number;
  bloomAllowed: boolean;
}

const QUALITY_CONFIGS: Record<QualityLevel, QualityConfig> = {
  balanced: {
    maxDpr: 1.35,
    maxSamples: 2,
    shadowSize: 2048,
    shadowInterval: 4,
    gtaoEnabled: true,
    aoScale: 0.5,
    aoMaxWidth: 1024,
    gtaoSamples: 8,
    pdSamples: 8,
    pdRadius: 3,
    pdRings: 2,
    bloomAllowed: true
  },
  smooth: {
    maxDpr: 1.0,
    maxSamples: 2,
    shadowSize: 1024,
    shadowInterval: 6,
    gtaoEnabled: false,
    aoScale: 0.5,
    aoMaxWidth: 768,
    gtaoSamples: 8,
    pdSamples: 8,
    pdRadius: 3,
    pdRings: 2,
    bloomAllowed: false
  },
  ultra: {
    maxDpr: 2.0,
    maxSamples: 4,
    shadowSize: 4096,
    shadowInterval: 3,
    gtaoEnabled: true,
    aoScale: 0.75,
    aoMaxWidth: 1440,
    gtaoSamples: 12,
    pdSamples: 12,
    pdRadius: 4,
    pdRings: 2,
    bloomAllowed: true
  }
};

/**
 * Artifact-free Architectural GTAO Pass for Three.js 0.172:
 * - Excludes transparent, alphaTest (foliage/cutouts), non-depthWriting (contact shadows/rings),
 *   and `userData.noGTAO` meshes (sky/cloud dome) from the G-buffer override pass so they NEVER
 *   produce opaque black AO rectangles.
 * - Supports dynamic quality resolution scaling (`aoScale` & `aoMaxWidth`) for smooth 60fps performance.
 */
class ArchitecturalGTAOPass extends GTAOPass {
  private aoScale: number;
  private aoMaxWidth: number;

  constructor(
    scene: THREE.Scene,
    camera: THREE.Camera,
    width: number,
    height: number,
    aoScale = 0.5,
    aoMaxWidth = 1024
  ) {
    const cap = Math.min(1, aoMaxWidth / Math.max(1, width));
    const eff = Math.min(aoScale, cap);
    super(
      scene,
      camera,
      Math.max(1, Math.floor(width * eff)),
      Math.max(1, Math.floor(height * eff))
    );
    this.aoScale = aoScale;
    this.aoMaxWidth = aoMaxWidth;
  }

  public setAoScale(scale: number, maxWidth: number): void {
    this.aoScale = scale;
    this.aoMaxWidth = maxWidth;
  }

  public override setSize(width: number, height: number): void {
    const cap = Math.min(1, this.aoMaxWidth / Math.max(1, width));
    const eff = Math.min(this.aoScale, cap);
    super.setSize(
      Math.max(1, Math.floor(width * eff)),
      Math.max(1, Math.floor(height * eff))
    );
  }

  public override overrideVisibility(): void {
    super.overrideVisibility();
    this.scene.traverse((obj) => {
      if (!obj.visible) return;
      if (obj.userData && obj.userData.noGTAO === true) {
        obj.visible = false;
        return;
      }
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh || !mesh.material) return;
      const skipMat = (m: THREE.Material) =>
        m.transparent || m.alphaTest > 0 || m.depthWrite === false || m.userData?.noGTAO === true;
      const mat = mesh.material;
      if (Array.isArray(mat) ? mat.some(skipMat) : skipMat(mat)) {
        mesh.visible = false;
      }
    });
  }
}

/**
 * Creates a Three.js Preetham physical `Sky` patched with a linear `uSkyExposure` uniform
 * so the sky zenith stays rich Quảng Ngãi cobalt-azure at architectural camera exposure (~1.06)
 * while retaining true HDR solar disc luminance for PMREM reflections and highlights.
 */
function createCalibratedSky(): Sky {
  const sky = new Sky();
  sky.frustumCulled = false;
  sky.userData.noGTAO = true;
  sky.material.uniforms.uSkyExposure = { value: 0.41 };
  sky.material.fragmentShader =
    'uniform float uSkyExposure;\n' +
    sky.material.fragmentShader.replace(
      'gl_FragColor = vec4( retColor, 1.0 );',
      'gl_FragColor = vec4( retColor * uSkyExposure, 1.0 );'
    );
  sky.material.needsUpdate = true;
  return sky;
}

/**
 * Procedural FBM volumetric cumulus cloud & starlit night sky dome:
 * - Perspective-foreshortened cloud plane (`dir.xz / (dir.y + 0.22)`)
 * - 2-tap directional self-shadowing (sunlit silver-white cloud tops + cool shadowed undersides)
 * - Clean horizon haze integration and full starlit/moonlit night mode
 */
function createCloudAndNightDomeMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    name: 'CampusCloudAndNightDome',
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(-0.5, 0.68, 0.54).normalize() },
      uNight: { value: 0.0 },
      uCoverage: { value: 0.44 },
      uCloudSunColor: { value: new THREE.Color('#ffffff') },
      uCloudShadeColor: { value: new THREE.Color('#89a8ce') },
      uHorizonColor: { value: new THREE.Color('#b7d8f4') },
      uClear: { value: 0.0 },
      uDayZenith: { value: new THREE.Color('#1560d0').multiplyScalar(1.25) },
      uDayMid: { value: new THREE.Color('#4f9cf2').multiplyScalar(1.45) },
      uNightZenith: { value: new THREE.Color('#071024') },
      uNightHorizon: { value: new THREE.Color('#182a4c') }
    },
    vertexShader: /* glsl */ `
      varying vec3 vLocalDir;
      void main() {
        vLocalDir = normalize(position);
        vec4 pos = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position = vec4(pos.xy, pos.w * 0.999995, pos.w);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform float uNight;
      uniform float uCoverage;
      uniform vec3 uCloudSunColor;
      uniform vec3 uCloudShadeColor;
      uniform vec3 uHorizonColor;
      uniform float uClear;
      uniform vec3 uDayZenith;
      uniform vec3 uDayMid;
      uniform vec3 uNightZenith;
      uniform vec3 uNightHorizon;

      varying vec3 vLocalDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2D(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float amp = 0.5;
        mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
        for (int i = 0; i < 4; i++) {
          v += amp * noise2D(p);
          p = rot * p * 2.04 + vec2(13.1, 7.7);
          amp *= 0.5;
        }
        return v;
      }

      float sampleCloudDensity(vec2 p, float t) {
        vec2 drift1 = vec2(t * 0.0085, t * 0.0032);
        vec2 drift2 = vec2(-t * 0.0045, t * 0.0062);
        vec2 warp = vec2(
          fbm(p * 0.35 + drift1),
          fbm(p * 0.35 + vec2(5.2, 1.3) + drift2)
        );
        float base = fbm(p * 0.42 + warp * 0.72 + drift1);
        float detail = fbm(p * 1.15 - drift2);
        float raw = base * 0.78 + detail * 0.22;
        return smoothstep(uCoverage, uCoverage + 0.30, raw);
      }

      void main() {
        vec3 dir = normalize(vLocalDir);
        float elev = dir.y;

        if (uNight > 0.5) {
          float hGrad = pow(1.0 - clamp(elev, 0.0, 1.0), 2.4);
          vec3 skyCol = mix(uNightZenith, uNightHorizon, hGrad);

          if (elev > 0.03) {
            vec2 starUv = dir.xz / (elev + 0.35) * 95.0;
            vec2 cell = floor(starUv);
            vec2 f = fract(starUv) - 0.5;
            float rnd = hash21(cell);
            if (rnd > 0.968) {
              vec2 jitter = vec2(hash21(cell + 17.3), hash21(cell + 41.9)) - 0.5;
              float d = length(f - jitter * 0.55);
              float twinkle = 0.68 + 0.32 * sin(uTime * (2.2 + rnd * 4.0) + rnd * 62.8);
              float star = smoothstep(0.11, 0.015, d) * twinkle * smoothstep(0.03, 0.22, elev);
              vec3 starTint = mix(vec3(0.82, 0.90, 1.0), vec3(1.0, 0.94, 0.80), fract(rnd * 37.0));
              skyCol += starTint * star * 1.45;
            }
          }

          float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
          float moonDisc = smoothstep(0.9991, 0.9995, sunDot);
          float moonHalo = pow(sunDot, 28.0) * 0.22 + pow(sunDot, 5.0) * 0.06;
          skyCol += vec3(0.75, 0.86, 1.0) * moonHalo + vec3(1.4, 1.5, 1.65) * moonDisc;

          if (elev > 0.02) {
            vec2 cp = dir.xz / (elev + 0.24);
            float c = sampleCloudDensity(cp, uTime) * smoothstep(0.02, 0.22, elev) * 0.28;
            vec3 nightCloudCol = mix(vec3(0.08, 0.13, 0.24), vec3(0.28, 0.39, 0.58), pow(sunDot, 3.0));
            skyCol = mix(skyCol, nightCloudCol, c);
          }

          gl_FragColor = vec4(skyCol, 1.0);
          return;
        }

        // Trời nắng trong: nền trời xanh chuyển sắc liền mạch từ chân trời, mây tơi từng cụm
        if (uClear > 0.5) {
          float e = max(elev, 0.0);
          vec3 sky = mix(uHorizonColor, uDayMid, smoothstep(0.0, 0.22, e));
          sky = mix(sky, uDayZenith, smoothstep(0.12, 0.8, e));
          float sc = max(dot(dir, normalize(uSunDir)), 0.0);
          sky += vec3(1.0, 0.93, 0.80) * (pow(sc, 900.0) * 6.0 + pow(sc, 14.0) * 0.12);
          if (elev > 0.02) {
            vec2 cp = dir.xz / (elev + 0.22);
            float cd = sampleCloudDensity(cp, uTime) * smoothstep(0.03, 0.20, elev);
            float toward = sampleCloudDensity(cp + normalize(uSunDir.xz + vec2(0.0001)) * 0.24, uTime);
            float l = clamp(1.0 - (toward - cd) * 1.6, 0.35, 1.0);
            sky = mix(sky, mix(uCloudShadeColor, uCloudSunColor, l) * 1.9, cd * 0.92);
          }
          gl_FragColor = vec4(sky, 1.0);
          return;
        }

        if (elev < -0.02) {
          gl_FragColor = vec4(uHorizonColor, 1.0);
          return;
        }

        vec2 p = dir.xz / (max(elev, 0.02) + 0.22);
        float dens = sampleCloudDensity(p, uTime);
        float horizonFade = smoothstep(0.025, 0.20, elev);
        float alpha = dens * horizonFade * 0.92;

        vec2 sunStep = normalize(uSunDir.xz + vec2(0.0001)) * 0.24;
        float densTowardSun = sampleCloudDensity(p + sunStep, uTime);
        float lit = clamp(1.0 - (densTowardSun - dens) * 2.15, 0.22, 1.0);

        float sunCos = max(dot(dir, normalize(uSunDir)), 0.0);
        float silverLining = pow(sunCos, 7.0) * (1.0 - dens * 0.55) * 0.42;

        vec3 cloudCol = mix(uCloudShadeColor, uCloudSunColor, lit);
        cloudCol += uCloudSunColor * silverLining;
        cloudCol = mix(uHorizonColor, cloudCol, smoothstep(0.02, 0.26, elev));

        float horizonMist = (1.0 - smoothstep(-0.01, 0.075, elev)) * 0.30;
        vec3 outCol = mix(cloudCol, uHorizonColor, horizonMist * (1.0 - alpha));
        float outAlpha = clamp(alpha + horizonMist * (1.0 - alpha), 0.0, 1.0);

        gl_FragColor = vec4(outCol, outAlpha);
      }
    `
  });
}

/**
 * Subtle post-AgX photographic lens finish:
 * - Natural micro-contrast & saturation lift (keeps AgX foliage/terracotta/cobalt vivid)
 * - Delicate warm-highlight / cool-shadow split grade
 * - Gentle 35mm architectural lens vignette
 */
const PhotographicGradeShader = {
  name: 'PhotographicGradeShader',
  uniforms: {
    tDiffuse: { value: null },
    uContrast: { value: 1.045 },
    uSaturation: { value: 1.06 },
    uVignette: { value: 0.13 },
    uWarmTint: { value: new THREE.Vector3(1.012, 1.002, 0.988) },
    uShadowTint: { value: new THREE.Vector3(0.985, 0.996, 1.018) }
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uContrast;
    uniform float uSaturation;
    uniform float uVignette;
    uniform vec3 uWarmTint;
    uniform vec3 uShadowTint;
    varying vec2 vUv;

    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec3 col = tex.rgb;

      col = (col - 0.5) * uContrast + 0.5;
      col = max(col, 0.0);

      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, uSaturation);

      float hiMask = smoothstep(0.22, 0.82, luma);
      col *= mix(uShadowTint, uWarmTint, hiMask);

      vec2 dist = (vUv - 0.5) * vec2(1.22, 1.0);
      float vig = 1.0 - dot(dist, dist) * uVignette * 2.2;
      col *= clamp(vig, 0.78, 1.0);

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), tex.a);
    }
  `
};

export class GraphicsPipeline {
  public renderer: THREE.WebGLRenderer;
  public composer: EffectComposer;
  public gtaoPass: ArchitecturalGTAOPass;
  public bloomPass: UnrealBloomPass;
  public gradePass: ShaderPass;
  public smaaPass: SMAAPass | null = null;
  public sunLight: THREE.DirectionalLight;
  public hemiLight: THREE.HemisphereLight;
  public fillLight: THREE.DirectionalLight;
  public mood: CampusMood = 'sunny_day';
  public quality: QualityLevel = 'balanced';
  public nightFactor = 0.0;
  public lastFrameCalls = 0;
  public lastFrameTriangles = 0;

  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private skyMesh: Sky;
  private cloudDome: THREE.Mesh;
  private cloudMat: THREE.ShaderMaterial;
  private fog: THREE.FogExp2;
  private readonly campusCenter = new THREE.Vector3(8, 0, -62);
  private activeWorldId: WorldId = 'tunghia1';
  private fogDensityScale = 1.0;
  private manualTimeDriven = false;
  private readonly startPerfMs = performance.now();
  private shadowFrameCounter = 0;
  private shadowUpdateInterval = 4;
  private activeDpr = 1.0;
  private activeSamples = 2;
  private dprOverride: number | null = null;
  private lastEnvBlend = -1;
  private cityShadowHalf = 0;
  public readonly citySunDir = new THREE.Vector3(0, 1, 0);
  private readonly tmpRight = new THREE.Vector3();
  private readonly tmpUp = new THREE.Vector3();
  private readonly tmpFocus = new THREE.Vector3();

  constructor(
    container: HTMLElement,
    private scene: THREE.Scene,
    private camera: THREE.PerspectiveCamera,
    initialQuality: QualityLevel = 'balanced',
    dprOverride?: number
  ) {
    if (this.camera.near < 0.18) {
      this.camera.near = 0.18;
      this.camera.updateProjectionMatrix();
    }

    this.quality = initialQuality;
    this.dprOverride = dprOverride && dprOverride > 0 ? dprOverride : null;
    const cfg = QUALITY_CONFIGS[initialQuality];

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true
    });
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.activeDpr = this.dprOverride ?? Math.min(window.devicePixelRatio || 1, cfg.maxDpr);
    this.renderer.setPixelRatio(this.activeDpr);
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    // Smart shadow-map throttling (4× faster shadows while staying smooth for dynamic gate/cars/flag!)
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    this.shadowUpdateInterval = cfg.shadowInterval;
    this.renderer.toneMapping = THREE.AgXToneMapping;
    this.renderer.toneMappingExposure = 1.07;
    container.appendChild(this.renderer.domElement);

    this.activeSamples = this.resolveMsaaSamples(cfg.maxSamples);
    const composerRT = new THREE.WebGLRenderTarget(
      Math.max(1, Math.floor(w * this.activeDpr)),
      Math.max(1, Math.floor(h * this.activeDpr)),
      {
        type: THREE.HalfFloatType,
        samples: this.activeSamples
      }
    );

    this.composer = new EffectComposer(this.renderer, composerRT);
    this.composer.setPixelRatio(this.activeDpr);
    this.composer.setSize(w, h);

    // 1. Primary MSAA HDR scene render
    this.composer.addPass(new RenderPass(scene, camera));

    // 2. Artifact-free Architectural GTAO (default 0.5× res, 8 samples for crisp crevices at 60 FPS!)
    this.gtaoPass = new ArchitecturalGTAOPass(
      scene,
      camera,
      w * this.activeDpr,
      h * this.activeDpr,
      cfg.aoScale,
      cfg.aoMaxWidth
    );
    this.gtaoPass.output = GTAOPass.OUTPUT.Default;
    this.gtaoPass.blendIntensity = 0.66;
    this.gtaoPass.enabled = cfg.gtaoEnabled;
    this.gtaoPass.updateGtaoMaterial({
      radius: 0.85,
      distanceExponent: 1.85,
      thickness: 1.5,
      distanceFallOff: 0.9,
      scale: 1.12,
      samples: cfg.gtaoSamples,
      screenSpaceRadius: false
    });
    this.gtaoPass.updatePdMaterial({
      lumaPhi: 10,
      depthPhi: 2.0,
      normalPhi: 3.0,
      radius: cfg.pdRadius,
      radiusExponent: 2,
      rings: cfg.pdRings,
      samples: cfg.pdSamples
    });
    this.gtaoPass.setSceneClipBox(
      new THREE.Box3(new THREE.Vector3(-90, -3, -165), new THREE.Vector3(110, 42, 55))
    );
    this.composer.addPass(this.gtaoPass);

    // 3. Highlight bloom (auto-disabled in sunny_day & smooth mode to save 10 full-screen blur passes!)
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(w, h),
      0.055,
      0.35,
      1.22
    );
    this.bloomPass.enabled = false;
    this.composer.addPass(this.bloomPass);

    // 4. AgX tone-mapping + Linear-to-sRGB output conversion
    this.composer.addPass(new OutputPass());

    // 5. Subtle architectural photography contrast/split-tone/vignette grade
    this.gradePass = new ShaderPass(PhotographicGradeShader);
    this.composer.addPass(this.gradePass);

    // 6. Graceful SMAA fallback only when GPU does not support WebGL2 MSAA renderbuffers
    if (this.activeSamples === 0) {
      this.smaaPass = new SMAAPass(
        Math.max(1, Math.floor(w * this.activeDpr)),
        Math.max(1, Math.floor(h * this.activeDpr))
      );
      this.composer.addPass(this.smaaPass);
    }

    // Airy distant atmospheric haze
    this.fog = new THREE.FogExp2('#bcdbf4', 0.00068);
    scene.fog = this.fog;

    // Physically-based Preetham Sky + Volumetric FBM Cumulus Cloud / Night Dome
    this.skyMesh = createCalibratedSky();
    this.skyMesh.scale.setScalar(950);
    this.skyMesh.renderOrder = -1000;
    scene.add(this.skyMesh);

    this.cloudMat = createCloudAndNightDomeMaterial();
    this.cloudDome = new THREE.Mesh(new THREE.SphereGeometry(820, 36, 20), this.cloudMat);
    this.cloudDome.frustumCulled = false;
    this.cloudDome.renderOrder = -999;
    this.cloudDome.userData.noGTAO = true;
    scene.add(this.cloudDome);

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.pmrem.compileCubemapShader();

    // Crisp architectural sun shadows covering the entire 2025-2026 campus
    this.sunLight = new THREE.DirectionalLight(0xfff5e2, 3.85);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(cfg.shadowSize, cfg.shadowSize);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 340;
    const d = 112;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.00022;
    this.sunLight.shadow.normalBias =
      cfg.shadowSize <= 1024 ? 0.042 : cfg.shadowSize <= 2048 ? 0.03 : 0.024;
    this.sunLight.shadow.radius = 2.0;
    this.sunLight.target.position.copy(this.campusCenter);
    scene.add(this.sunLight);
    scene.add(this.sunLight.target);

    // Warm sunlit sky-ground bounce so shaded ivory corridors keep warm realism without greying out
    this.hemiLight = new THREE.HemisphereLight(0xbad8f5, 0x94836c, 0.58);
    scene.add(this.hemiLight);

    // Subtle soft opposite-azimuth sky bounce
    this.fillLight = new THREE.DirectionalLight(0xcfe2f7, 0.2);
    this.fillLight.position.set(58, 36, -54);
    scene.add(this.fillLight);

    this.setMood('sunny_day');
  }

  private resolveMsaaSamples(desired: number): number {
    const hwMax = this.renderer.capabilities.isWebGL2
      ? this.renderer.capabilities.maxSamples
      : 0;
    if (desired >= 4 && hwMax >= 4) return 4;
    if (desired >= 2 && hwMax >= 2) return 2;
    return 0;
  }

  private syncBloomEnabled(): void {
    const cfg = QUALITY_CONFIGS[this.quality];
    // Skip 10-pass bloom pyramid in sunny daylight & smooth preset for huge fillrate savings!
    this.bloomPass.enabled = cfg.bloomAllowed && this.mood !== 'sunny_day';
  }

  /**
   * Vùng đổ bóng chạy theo người chơi trong map TP. Quảng Ngãi. Tâm vùng được làm tròn theo
   * từng điểm ảnh của shadow map để mép bóng không rung khi di chuyển.
   */
  public setCityShadowFocus(x: number, y: number, z: number, half: number): void {
    const sun = this.sunLight;
    const cam = sun.shadow.camera;
    if (half !== this.cityShadowHalf) {
      this.cityShadowHalf = half;
      cam.left = cam.bottom = -half;
      cam.right = cam.top = half;
      cam.near = 10;
      cam.far = 1500;
      cam.updateProjectionMatrix();
      const texel = (half * 2) / sun.shadow.mapSize.x;
      sun.shadow.normalBias = Math.min(0.4, texel * 0.6);
    }
    const dir = this.citySunDir;
    const right = this.tmpRight.set(dir.z, 0, -dir.x).normalize();
    const up = this.tmpUp.crossVectors(dir, right);
    const step = (half * 2) / sun.shadow.mapSize.x;
    const c = this.tmpFocus.set(x, y, z);
    const r = c.dot(right);
    const u = c.dot(up);
    c.addScaledVector(right, Math.round(r / step) * step - r);
    c.addScaledVector(up, Math.round(u / step) * step - u);
    sun.target.position.copy(c);
    sun.target.updateMatrixWorld();
    sun.position.copy(c).addScaledVector(dir, 700);
  }

  public requestShadowUpdate(): void {
    this.shadowFrameCounter = 0;
    this.renderer.shadowMap.needsUpdate = true;
  }

  /**
   * Adapts camera far plane, sky/cloud dome radius, directional shadow frustum,
   * GTAO clip box, and mountain-to-sea atmospheric haze for the active Quảng Ngãi world.
   */
  public setWorldVisuals(worldId: WorldId): void {
    this.activeWorldId = worldId;
    if (worldId === 'tpquangngai') {
      this.camera.far = 3000;
      this.camera.updateProjectionMatrix();
      this.skyMesh.scale.setScalar(2850);
      this.cloudDome.scale.setScalar(3.2);
      this.campusCenter.set(45, 16, 40);
      this.fogDensityScale = 0.30;

      this.cityShadowHalf = 0; // vùng đổ bóng của map này do setCityShadowFocus() quản lý

      this.gtaoPass.setSceneClipBox(
        new THREE.Box3(new THREE.Vector3(-390, -10, -410), new THREE.Vector3(390, 120, 460))
      );
    } else if (worldId === 'chuaminhduc') {
      this.camera.far = 2800;
      this.camera.updateProjectionMatrix();
      this.skyMesh.scale.setScalar(2650);
      this.cloudDome.scale.setScalar(3.0); // 820 * 3.0 = 2460m radius (clears Cầu Cổ Lũy & Biển Đông!)
      this.campusCenter.set(-16, 10, -28);
      this.fogDensityScale = 0.38;

      const d = 165;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.sunLight.shadow.camera.near = 10;
      this.sunLight.shadow.camera.far = 520;
      this.sunLight.shadow.camera.updateProjectionMatrix();

      this.gtaoPass.setSceneClipBox(
        new THREE.Box3(new THREE.Vector3(-265, -24, -135), new THREE.Vector3(165, 138, 145))
      );
    } else {
      this.camera.far = 850;
      this.camera.updateProjectionMatrix();
      this.skyMesh.scale.setScalar(950);
      this.cloudDome.scale.setScalar(1.0);
      this.campusCenter.set(8, 0, -62);
      this.fogDensityScale = 1.0;

      const d = 112;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.sunLight.shadow.camera.near = 10;
      this.sunLight.shadow.camera.far = 340;
      this.sunLight.shadow.camera.updateProjectionMatrix();

      this.gtaoPass.setSceneClipBox(
        new THREE.Box3(new THREE.Vector3(-90, -3, -165), new THREE.Vector3(110, 42, 55))
      );
    }
    this.setMood(this.mood);
  }

  /**
   * Switches between `'balanced'` (default 60 FPS), `'smooth'` (max FPS), and `'ultra'` (Retina showcase).
   * Reallocates MSAA render targets, GTAO quality, and shadow map size cleanly without leaks.
   */
  public setQuality(level: QualityLevel): void {
    this.quality = level;
    const cfg = QUALITY_CONFIGS[level];
    const w = window.innerWidth;
    const h = window.innerHeight;
    const nextDpr = this.dprOverride ?? Math.min(window.devicePixelRatio || 1, cfg.maxDpr);
    const nextSamples = this.resolveMsaaSamples(cfg.maxSamples);

    this.shadowUpdateInterval = cfg.shadowInterval;

    // Reallocate shadow map texture cleanly when resolution changes
    if (this.sunLight.shadow.mapSize.x !== cfg.shadowSize) {
      this.sunLight.shadow.mapSize.set(cfg.shadowSize, cfg.shadowSize);
      if (this.sunLight.shadow.map) {
        this.sunLight.shadow.map.dispose();
        this.sunLight.shadow.map = null;
      }
      this.cityShadowHalf = 0;
      this.sunLight.shadow.normalBias = cfg.shadowSize <= 1024 ? 0.042 : cfg.shadowSize <= 2048 ? 0.03 : 0.024;
    }

    // Update GTAO enabled state, internal resolution scale & sample counts
    this.gtaoPass.enabled = cfg.gtaoEnabled;
    this.gtaoPass.setAoScale(cfg.aoScale, cfg.aoMaxWidth);
    if (cfg.gtaoEnabled) {
      this.gtaoPass.updateGtaoMaterial({ samples: cfg.gtaoSamples });
      this.gtaoPass.updatePdMaterial({
        samples: cfg.pdSamples,
        radius: cfg.pdRadius,
        rings: cfg.pdRings
      });
    }

    // Rebuild EffectComposer render targets cleanly if MSAA sample count changed
    this.activeDpr = nextDpr;
    this.renderer.setPixelRatio(this.activeDpr);
    this.renderer.setSize(w, h);

    if (nextSamples !== this.activeSamples) {
      this.activeSamples = nextSamples;
      const newRT = new THREE.WebGLRenderTarget(
        Math.max(1, Math.floor(w * this.activeDpr)),
        Math.max(1, Math.floor(h * this.activeDpr)),
        {
          type: THREE.HalfFloatType,
          samples: this.activeSamples
        }
      );
      this.composer.reset(newRT);
    }

    this.composer.setPixelRatio(this.activeDpr);
    this.composer.setSize(w, h);

    if (this.activeSamples === 0) {
      if (!this.smaaPass) {
        this.smaaPass = new SMAAPass(
          Math.max(1, Math.floor(w * this.activeDpr)),
          Math.max(1, Math.floor(h * this.activeDpr))
        );
        this.composer.addPass(this.smaaPass);
      } else {
        this.smaaPass.enabled = true;
      }
    } else if (this.smaaPass) {
      this.smaaPass.enabled = false;
    }

    this.syncBloomEnabled();
    this.requestShadowUpdate();
  }

  /**
   * Bakes a genuine HDR PMREM environment map from the physical Preetham `Sky`,
   * cumulus cloud layer, and warm terracotta-concrete ground bounce hemisphere.
   */
  private rebuildHdrEnvironment(
    mood: CampusMood,
    sunDir: THREE.Vector3,
    skyParams: { turbidity: number; rayleigh: number; mieCoefficient: number; mieDirectionalG: number; exposure: number }
  ): void {
    const envScene = new THREE.Scene();
    const disposables: Array<{ dispose: () => void }> = [];

    if (mood !== 'festival_night') {
      const envSky = createCalibratedSky();
      envSky.scale.setScalar(120);
      envSky.material.uniforms.turbidity.value = skyParams.turbidity;
      envSky.material.uniforms.rayleigh.value = skyParams.rayleigh;
      envSky.material.uniforms.mieCoefficient.value = skyParams.mieCoefficient;
      envSky.material.uniforms.mieDirectionalG.value = skyParams.mieDirectionalG;
      envSky.material.uniforms.sunPosition.value.copy(sunDir);
      envSky.material.uniforms.uSkyExposure.value = skyParams.exposure * 1.18;
      envScene.add(envSky);
      disposables.push(envSky.geometry, envSky.material);

      const envCloudGeo = new THREE.SphereGeometry(95, 24, 16);
      const envCloud = new THREE.Mesh(envCloudGeo, this.cloudMat);
      envScene.add(envCloud);
      disposables.push(envCloudGeo);

      const groundGeo = new THREE.SphereGeometry(85, 24, 12, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5);
      const groundMat = new THREE.MeshBasicMaterial({
        color: mood === 'sunny_day' ? 0x7d7060 : 0x5c4a3d,
        side: THREE.BackSide
      });
      envScene.add(new THREE.Mesh(groundGeo, groundMat));
      disposables.push(groundGeo, groundMat);
    } else {
      const nightDomeGeo = new THREE.SphereGeometry(95, 24, 16);
      const nightDome = new THREE.Mesh(nightDomeGeo, this.cloudMat);
      envScene.add(nightDome);
      disposables.push(nightDomeGeo);

      const warmRingGeo = new THREE.CylinderGeometry(75, 75, 18, 24, 1, true);
      const warmRingMat = new THREE.MeshBasicMaterial({
        color: 0x3b2c1e,
        side: THREE.BackSide
      });
      const warmRing = new THREE.Mesh(warmRingGeo, warmRingMat);
      warmRing.position.y = -4;
      envScene.add(warmRing);
      disposables.push(warmRingGeo, warmRingMat);
    }

    if (this.envRT) this.envRT.dispose();
    this.envRT = this.pmrem.fromScene(envScene, 0.015, 0.1, 200);
    this.scene.environment = this.envRT.texture;
    this.scene.background = null;

    for (const d of disposables) d.dispose();
  }

  public setMood(mood: CampusMood): void {
    this.mood = mood;
    this.nightFactor = CAMPUS_MOODS[mood].nightFactor;
    this.cloudMat.uniforms.uClear.value = 0.0;

    const sunOffset = new THREE.Vector3();
    let skyParams = {
      turbidity: 2.1,
      rayleigh: 2.55,
      mieCoefficient: 0.004,
      mieDirectionalG: 0.82,
      exposure: 0.41
    };

    if (mood === 'sunny_day') {
      sunOffset.set(-82, 106, 88);
      this.sunLight.color.setHex(0xfff5e2);
      this.sunLight.intensity = 3.85;

      this.hemiLight.color.setHex(0xbad8f5);
      this.hemiLight.groundColor.setHex(0x94836c);
      this.hemiLight.intensity = 0.58;

      this.fillLight.color.setHex(0xcfe2f7);
      this.fillLight.intensity = 0.2;
      this.fillLight.position.set(58, 36, -54);

      this.skyMesh.visible = true;
      this.cloudMat.uniforms.uNight.value = 0.0;
      this.cloudMat.uniforms.uCoverage.value = 0.44;
      this.cloudMat.uniforms.uCloudSunColor.value.set('#ffffff');
      this.cloudMat.uniforms.uCloudShadeColor.value.set('#89a8ce');
      this.cloudMat.uniforms.uHorizonColor.value.set('#b7d8f4');

      this.fog.color.set('#bcdbf4');
      this.fog.density = 0.00068 * this.fogDensityScale;

      this.gtaoPass.blendIntensity = 0.66;
      this.bloomPass.strength = 0.055;
      this.bloomPass.threshold = 1.22;
      this.renderer.toneMappingExposure = 1.07;
      this.scene.environmentIntensity = 0.47;

      if (this.activeWorldId === 'tpquangngai') {
        this.skyMesh.visible = false;
        this.cloudMat.uniforms.uClear.value = 1.0;
        this.cloudMat.uniforms.uCoverage.value = 0.55;
        this.cloudMat.uniforms.uDayMid.value.set('#4f9cf2').multiplyScalar(1.45);
        this.cloudMat.uniforms.uDayZenith.value.set('#1560d0').multiplyScalar(1.25);
        this.cloudMat.uniforms.uHorizonColor.value.set('#8cc6ff').multiplyScalar(1.3);
        this.fog.color.set('#9fcffa');
        this.renderer.toneMappingExposure = 1.24;
        this.gradePass.uniforms.uSaturation.value = 1.3;
        this.gradePass.uniforms.uContrast.value = 1.13;
      }

      this.gradePass.uniforms.uContrast.value = 1.045;
      this.gradePass.uniforms.uSaturation.value = 1.06;
      this.gradePass.uniforms.uVignette.value = 0.13;
      this.gradePass.uniforms.uWarmTint.value.set(1.012, 1.002, 0.988);
      this.gradePass.uniforms.uShadowTint.value.set(0.984, 0.996, 1.02);
    } else if (mood === 'golden_hour') {
      sunOffset.set(-130, 44, 74);
      this.sunLight.color.setHex(0xffbe76);
      this.sunLight.intensity = 3.4;

      this.hemiLight.color.setHex(0xffd3a8);
      this.hemiLight.groundColor.setHex(0x4d3e34);
      this.hemiLight.intensity = 0.42;

      this.fillLight.color.setHex(0x7db2f5);
      this.fillLight.intensity = 0.18;
      this.fillLight.position.set(70, 34, -46);

      skyParams = {
        turbidity: 7.2,
        rayleigh: 3.1,
        mieCoefficient: 0.0085,
        mieDirectionalG: 0.88,
        exposure: 0.44
      };

      this.skyMesh.visible = true;
      this.cloudMat.uniforms.uNight.value = 0.0;
      this.cloudMat.uniforms.uCoverage.value = 0.44;
      this.cloudMat.uniforms.uCloudSunColor.value.set('#ffdfb8');
      this.cloudMat.uniforms.uCloudShadeColor.value.set('#7d637b');
      this.cloudMat.uniforms.uHorizonColor.value.set('#dfba96');

      this.fog.color.set('#dfba96');
      this.fog.density = 0.00105 * this.fogDensityScale;

      this.gtaoPass.blendIntensity = 0.58;
      this.bloomPass.strength = 0.11;
      this.bloomPass.threshold = 1.05;
      this.renderer.toneMappingExposure = 1.02;
      this.scene.environmentIntensity = 0.38;

      if (this.activeWorldId === 'tpquangngai') {
        // Hoàng hôn: chân trời cam, giữa trời hồng tím, đỉnh trời xanh thẫm
        const u = this.cloudMat.uniforms;
        this.skyMesh.visible = false;
        u.uClear.value = 1.0;
        u.uCoverage.value = 0.50;
        u.uHorizonColor.value.set('#ffb060').multiplyScalar(1.5);
        u.uDayMid.value.set('#e58a78').multiplyScalar(1.15);
        u.uDayZenith.value.set('#3d62ab');
        u.uCloudSunColor.value.set('#ffc890');
        u.uCloudShadeColor.value.set('#a8627a');
        this.fog.color.set('#e8a878');
        this.renderer.toneMappingExposure = 1.16;
      }

      this.gradePass.uniforms.uContrast.value = 1.055;
      this.gradePass.uniforms.uSaturation.value = 1.08;
      this.gradePass.uniforms.uVignette.value = 0.16;
      this.gradePass.uniforms.uWarmTint.value.set(1.032, 1.004, 0.968);
      this.gradePass.uniforms.uShadowTint.value.set(0.972, 0.986, 1.032);
    } else {
      sunOffset.set(68, 108, 78);
      this.sunLight.color.setHex(0x88aef8);
      this.sunLight.intensity = 0.85;

      this.hemiLight.color.setHex(0x1e305a);
      this.hemiLight.groundColor.setHex(0x121622);
      this.hemiLight.intensity = 0.45;

      this.fillLight.color.setHex(0x3d598a);
      this.fillLight.intensity = 0.15;
      this.fillLight.position.set(-48, 32, -45);

      this.skyMesh.visible = false;
      this.cloudMat.uniforms.uNight.value = 1.0;
      this.cloudMat.uniforms.uCoverage.value = 0.56;
      this.cloudMat.uniforms.uHorizonColor.value.set('#0c1528');

      this.fog.color.set('#0c1528');
      this.fog.density = this.activeWorldId === 'chuaminhduc' ? 0.00062 : 0.0026;

      this.gtaoPass.blendIntensity = 0.45;
      this.bloomPass.strength = 0.34;
      this.bloomPass.threshold = 0.85;
      this.renderer.toneMappingExposure = 1.08;
      this.scene.environmentIntensity = 0.28;

      this.gradePass.uniforms.uContrast.value = 1.04;
      this.gradePass.uniforms.uSaturation.value = 1.04;
      this.gradePass.uniforms.uVignette.value = 0.18;
      this.gradePass.uniforms.uWarmTint.value.set(1.015, 1.0, 0.99);
      this.gradePass.uniforms.uShadowTint.value.set(0.97, 0.99, 1.03);
    }

    const sunScale = this.activeWorldId === 'chuaminhduc' ? 1.65 : 1.0;
    this.sunLight.position.copy(this.campusCenter).addScaledVector(sunOffset, sunScale);
    this.sunLight.target.position.copy(this.campusCenter);
    this.sunLight.target.updateMatrixWorld();

    const sunDir = sunOffset.clone().normalize();
    this.citySunDir.copy(sunDir);
    this.skyMesh.material.uniforms.turbidity.value = skyParams.turbidity;
    this.skyMesh.material.uniforms.rayleigh.value = skyParams.rayleigh;
    this.skyMesh.material.uniforms.mieCoefficient.value = skyParams.mieCoefficient;
    this.skyMesh.material.uniforms.mieDirectionalG.value = skyParams.mieDirectionalG;
    this.skyMesh.material.uniforms.sunPosition.value.copy(sunDir);
    this.skyMesh.material.uniforms.uSkyExposure.value = skyParams.exposure;
    this.cloudMat.uniforms.uSunDir.value.copy(sunDir);

    this.syncBloomEnabled();
    this.rebuildHdrEnvironment(mood, sunDir, skyParams);
    this.lastEnvBlend = mood === 'golden_hour' ? 1 : 0;
    this.requestShadowUpdate();
  }

  /**
   * Smoothly interpolates all sky, sun, fog, exposure & color-grade uniforms from
   * `sunny_day` (`t = 0`) into `golden_hour` (`t = 1`) for seamless cinematic sunset transitions.
   */
  public setGoldenHourBlend(tRaw: number): void {
    const t = Math.max(0, Math.min(1, tRaw));
    this.mood = t > 0.5 ? 'golden_hour' : 'sunny_day';
    this.nightFactor = t * 0.22;
    this.cloudMat.uniforms.uClear.value = 0.0;

    const sunOffset = new THREE.Vector3(-82, 106, 88).lerp(new THREE.Vector3(-130, 44, 74), t);
    const sunScale = this.activeWorldId === 'chuaminhduc' ? 1.65 : 1.0;
    this.sunLight.position.copy(this.campusCenter).addScaledVector(sunOffset, sunScale);
    this.sunLight.target.position.copy(this.campusCenter);
    this.sunLight.target.updateMatrixWorld();

    this.sunLight.color.setHex(0xfff5e2).lerp(new THREE.Color(0xffbe76), t);
    this.sunLight.intensity = THREE.MathUtils.lerp(3.85, 3.4, t);

    this.hemiLight.color.setHex(0xbad8f5).lerp(new THREE.Color(0xffd3a8), t);
    this.hemiLight.groundColor.setHex(0x94836c).lerp(new THREE.Color(0x4d3e34), t);
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.58, 0.42, t);

    this.fillLight.color.setHex(0xcfe2f7).lerp(new THREE.Color(0x7db2f5), t);
    this.fillLight.intensity = THREE.MathUtils.lerp(0.2, 0.18, t);
    this.fillLight.position.set(58, 36, -54).lerp(new THREE.Vector3(70, 34, -46), t);

    const skyParams = {
      turbidity: THREE.MathUtils.lerp(2.1, 7.2, t),
      rayleigh: THREE.MathUtils.lerp(2.55, 3.1, t),
      mieCoefficient: THREE.MathUtils.lerp(0.004, 0.0085, t),
      mieDirectionalG: THREE.MathUtils.lerp(0.82, 0.88, t),
      exposure: THREE.MathUtils.lerp(0.41, 0.44, t)
    };
    const sunDir = sunOffset.clone().normalize();
    this.skyMesh.visible = true;
    this.skyMesh.material.uniforms.turbidity.value = skyParams.turbidity;
    this.skyMesh.material.uniforms.rayleigh.value = skyParams.rayleigh;
    this.skyMesh.material.uniforms.mieCoefficient.value = skyParams.mieCoefficient;
    this.skyMesh.material.uniforms.mieDirectionalG.value = skyParams.mieDirectionalG;
    this.skyMesh.material.uniforms.sunPosition.value.copy(sunDir);
    this.skyMesh.material.uniforms.uSkyExposure.value = skyParams.exposure;

    this.cloudMat.uniforms.uNight.value = 0.0;
    this.cloudMat.uniforms.uCoverage.value = 0.44;
    this.cloudMat.uniforms.uSunDir.value.copy(sunDir);
    this.cloudMat.uniforms.uCloudSunColor.value.set('#ffffff').lerp(new THREE.Color('#ffdfb8'), t);
    this.cloudMat.uniforms.uCloudShadeColor.value.set('#89a8ce').lerp(new THREE.Color('#7d637b'), t);
    this.cloudMat.uniforms.uHorizonColor.value.set('#b7d8f4').lerp(new THREE.Color('#dfba96'), t);

    this.fog.color.set('#bcdbf4').lerp(new THREE.Color('#dfba96'), t);
    this.fog.density = THREE.MathUtils.lerp(0.00068, 0.00105, t);

    this.gtaoPass.blendIntensity = THREE.MathUtils.lerp(0.66, 0.58, t);
    const cfg = QUALITY_CONFIGS[this.quality];
    this.bloomPass.enabled = cfg.bloomAllowed && t > 0.15;
    this.bloomPass.strength = THREE.MathUtils.lerp(0.02, 0.11, t);
    this.bloomPass.threshold = THREE.MathUtils.lerp(1.22, 1.05, t);

    this.renderer.toneMappingExposure = THREE.MathUtils.lerp(1.07, 1.02, t);
    this.scene.environmentIntensity = THREE.MathUtils.lerp(0.47, 0.38, t);

    this.gradePass.uniforms.uContrast.value = THREE.MathUtils.lerp(1.045, 1.055, t);
    this.gradePass.uniforms.uSaturation.value = THREE.MathUtils.lerp(1.06, 1.08, t);
    this.gradePass.uniforms.uVignette.value = THREE.MathUtils.lerp(0.13, 0.16, t);
    this.gradePass.uniforms.uWarmTint.value.set(
      THREE.MathUtils.lerp(1.012, 1.032, t),
      THREE.MathUtils.lerp(1.002, 1.004, t),
      THREE.MathUtils.lerp(0.988, 0.968, t)
    );
    this.gradePass.uniforms.uShadowTint.value.set(
      THREE.MathUtils.lerp(0.984, 0.972, t),
      THREE.MathUtils.lerp(0.996, 0.986, t),
      THREE.MathUtils.lerp(1.02, 1.032, t)
    );

    // Refresh PMREM IBL sparsely (every 0.25 step) to keep specular reflections warm with zero stall
    if (this.lastEnvBlend < 0 || Math.abs(t - this.lastEnvBlend) >= 0.25 || (t === 0 && this.lastEnvBlend !== 0) || (t === 1 && this.lastEnvBlend !== 1)) {
      this.rebuildHdrEnvironment(t > 0.5 ? 'golden_hour' : 'sunny_day', sunDir, skyParams);
      this.lastEnvBlend = t;
    }
  }

  /** Optional per-frame time driver for volumetric cumulus cloud drift & star twinkle. */
  public update(elapsed: number): void {
    this.manualTimeDriven = true;
    this.cloudMat.uniforms.uTime.value = elapsed;
  }

  public resize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const cfg = QUALITY_CONFIGS[this.quality];
    this.activeDpr = this.dprOverride ?? Math.min(window.devicePixelRatio || 1, cfg.maxDpr);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(this.activeDpr);
    this.renderer.setSize(w, h);
    this.composer.setPixelRatio(this.activeDpr);
    this.composer.setSize(w, h);
  }

  public render(): void {
    if (!this.manualTimeDriven) {
      this.cloudMat.uniforms.uTime.value = (performance.now() - this.startPerfMs) * 0.001;
    }
    this.skyMesh.position.copy(this.camera.position);
    this.cloudDome.position.copy(this.camera.position);

    // Throttled shadow map refresh (~15 Hz on balanced, ~10 Hz on smooth, ~20 Hz on ultra)
    this.shadowFrameCounter++;
    if (this.shadowFrameCounter >= this.shadowUpdateInterval) {
      this.shadowFrameCounter = 0;
      this.renderer.shadowMap.needsUpdate = true;
    }

    // Accumulate true total frame draw calls & triangles across all composer passes while keeping autoReset=true outside
    const prevAutoReset = this.renderer.info.autoReset;
    this.renderer.info.autoReset = false;
    this.renderer.info.reset();
    this.composer.render();
    this.lastFrameCalls = this.renderer.info.render.calls;
    this.lastFrameTriangles = this.renderer.info.render.triangles;
    this.renderer.info.autoReset = prevAutoReset;
  }
}
