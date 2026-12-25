import './style.css';
import * as THREE from 'three';
import { createMaterialBank, MaterialBank } from './engine/PbrMaterials';
import {
  CAMPUS_MOODS,
  CampusMood,
  GraphicsPipeline,
  QUALITY_PRESETS,
  QualityLevel
} from './engine/GraphicsPipeline';
import { CampusBuilder } from './engine/CampusBuilder';
import { CampusNatureAndLife } from './engine/CampusNatureAndLife';
import { PlayerInput, StudentController, UniformStyle, ViewMode } from './engine/StudentController';
import {
  CinematicTour,
  MinhDucCinematicTour,
  MinhDucTourSegment,
  QngCityCinematicTour,
  QngCityTourSegment
} from './engine/CinematicTour';
import { SchoolAudio } from './engine/SchoolAudio';
import { WalkableWorld, WorldId } from './engine/WorldTypes';
import { CAMPUS_QUIZZES, CAMPUS_SPOTS, CampusQuiz, CampusSpot, SpotGroup } from './data/campusData';
import { MINHDUC_QUIZZES, MINHDUC_SPAWN, MINHDUC_SPOTS } from './data/minhDucData';
import { applyTk1Era, QNG_CITY_QUIZZES, QNG_CITY_SPAWN, QNG_CITY_SPOTS } from './data/qngCityData';
import type { Tk1Era } from './engine/qngcity/QngTraKhuc1Old';
import type { MinhDucMaterialBank } from './engine/minhduc/MinhDucMaterials';
import type { MinhDucBuilder } from './engine/minhduc/MinhDucBuilder';
import type { QngCityMaterialBank } from './engine/qngcity/QngCityMaterials';
import type { QngCityBuilder } from './engine/qngcity/QngCityBuilder';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const SAVE_KEY = 'thpt_tu_nghia_1_3d_real_v2';
const MINHDUC_SAVE_KEY = 'chua_minh_duc_3d_v1';
const QNG_CITY_SAVE_KEY = 'tp_quang_ngai_3d_v1';
const QUALITY_KEY = 'thpt_tu_nghia_1_3d_quality_v1';

const urlParams = new URLSearchParams(window.location.search);
const tourMode = urlParams.get('tour') === '1' || urlParams.get('tour') === 'true';
const tourManual = tourMode && urlParams.get('manual') === '1';
const dprParam = parseFloat(urlParams.get('dpr') ?? '');
const dprOverride = Number.isFinite(dprParam) && dprParam > 0 ? dprParam : undefined;

const rawMapParam = (urlParams.get('map') ?? urlParams.get('world') ?? '').toLowerCase();
const initialWorldId: WorldId =
  rawMapParam === 'chuaminhduc' || rawMapParam === 'minhduc'
    ? 'chuaminhduc'
    : rawMapParam === 'tunghia1' || rawMapParam === 'tunghia'
      ? 'tunghia1'
      : 'tpquangngai';

function isCompactViewport(): boolean {
  return (
    (typeof window.matchMedia === 'function' &&
      (window.matchMedia('(pointer: coarse)').matches || window.matchMedia('(hover: none)').matches)) ||
    window.innerWidth <= 880 ||
    window.innerHeight <= 500
  );
}

function loadInitialQuality(): QualityLevel {
  const qp = urlParams.get('quality');
  if (qp === 'balanced' || qp === 'smooth' || qp === 'ultra') return qp;
  if (tourMode) return 'ultra';
  try {
    const saved = localStorage.getItem(QUALITY_KEY);
    if (saved === 'balanced' || saved === 'smooth' || saved === 'ultra') return saved;
  } catch {}
  return isCompactViewport() ? 'smooth' : 'balanced';
}

interface SavedPhoto {
  id: string;
  dataUrl: string;
  time: string;
  spot: string;
}

interface WorldProgress {
  spots: Set<string>;
  quizzes: Set<string>;
  photoTaken: boolean;
}

const WORLD_PROGRESS: Record<WorldId, WorldProgress> = {
  tunghia1: { spots: new Set<string>(), quizzes: new Set<string>(), photoTaken: false },
  chuaminhduc: { spots: new Set<string>(), quizzes: new Set<string>(), photoTaken: false },
  tpquangngai: { spots: new Set<string>(), quizzes: new Set<string>(), photoTaken: false }
};

function loadProgressFor(worldId: WorldId, key: string, validSpots: CampusSpot[]) {
  const validIds = new Set(validSpots.map((s) => s.id));
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return;
    const d = JSON.parse(raw);
    if (Array.isArray(d.spots)) {
      d.spots.forEach((s: string) => {
        if (validIds.has(s)) WORLD_PROGRESS[worldId].spots.add(s);
      });
    }
    if (Array.isArray(d.quizzes)) {
      d.quizzes.forEach((q: string) => WORLD_PROGRESS[worldId].quizzes.add(q));
    }
    if (d.photoTaken) WORLD_PROGRESS[worldId].photoTaken = true;
  } catch {}
}

loadProgressFor('tunghia1', SAVE_KEY, CAMPUS_SPOTS);
loadProgressFor('chuaminhduc', MINHDUC_SAVE_KEY, MINHDUC_SPOTS);
loadProgressFor('tpquangngai', QNG_CITY_SAVE_KEY, QNG_CITY_SPOTS);

const photos: SavedPhoto[] = [];

function getActiveSpots(): CampusSpot[] {
  if (activeWorldId === 'tpquangngai') return QNG_CITY_SPOTS;
  return activeWorldId === 'chuaminhduc' ? MINHDUC_SPOTS : CAMPUS_SPOTS;
}

function getActiveQuizzes(): CampusQuiz[] {
  if (activeWorldId === 'tpquangngai') return QNG_CITY_QUIZZES;
  return activeWorldId === 'chuaminhduc' ? MINHDUC_QUIZZES : CAMPUS_QUIZZES;
}

function getActiveProgress(): WorldProgress {
  return WORLD_PROGRESS[activeWorldId];
}

function persist() {
  try {
    const prog = getActiveProgress();
    const key =
      activeWorldId === 'tpquangngai'
        ? QNG_CITY_SAVE_KEY
        : activeWorldId === 'chuaminhduc'
          ? MINHDUC_SAVE_KEY
          : SAVE_KEY;
    localStorage.setItem(
      key,
      JSON.stringify({ spots: [...prog.spots], quizzes: [...prog.quizzes], photoTaken: prog.photoTaken })
    );
  } catch {}
}

// =========================================================================
// BOOT CORE 3D ENGINE (SINGLE ACTIVE WORLD AT A TIME FOR LOCKED 60 FPS!)
// =========================================================================
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.25, 850);

function updateCameraProjection() {
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  camera.aspect = aspect;
  if (!tourMode) {
    // Preserve generous horizontal framing on narrow portrait phones (aspect ~0.46 -> ~64° vFOV)
    camera.fov = aspect < 0.85 ? THREE.MathUtils.clamp(46 + (0.85 - aspect) * 46, 46, 65) : 46;
  }
  camera.updateProjectionMatrix();
}
updateCameraProjection();

const pipeline = new GraphicsPipeline($('scene-root'), scene, camera, loadInitialQuality(), dprOverride);
const student = new StudentController(scene);
const audio = new SchoolAudio();

let activeWorldId: WorldId = initialWorldId;
let worldSwitching = false;

// Cầu Trà Khúc 1: 'now' = cầu cũ đang đóng, 'future' = cầu mới 3 vòng thép (link: &tk1=new)
let tk1Era: Tk1Era = urlParams.get('tk1') === 'new' ? 'future' : 'now';
applyTk1Era(tk1Era);

// Lazy-loaded world handles (only ONE mounted in `scene` at any moment!)
interface SchoolWorldRuntime {
  group: THREE.Group;
  mats: MaterialBank;
  campus: CampusBuilder;
  nature: CampusNatureAndLife;
}

interface MinhDucWorldRuntime {
  group: THREE.Group;
  mats: MinhDucMaterialBank;
  builder: MinhDucBuilder;
  disposeMaterials: (bank: MinhDucMaterialBank) => void;
}

interface QngCityWorldRuntime {
  group: THREE.Group;
  mats: QngCityMaterialBank;
  builder: QngCityBuilder;
  disposeMaterials: (bank: QngCityMaterialBank) => void;
}

let schoolRuntime: SchoolWorldRuntime | null = null;
let minhDucRuntime: MinhDucWorldRuntime | null = null;
let qngCityRuntime: QngCityWorldRuntime | null = null;

function disposeObjectTree(root: THREE.Object3D): void {
  const seenGeo = new Set<THREE.BufferGeometry>();
  const seenMat = new Set<THREE.Material>();
  const seenTex = new Set<THREE.Texture>();
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry && !seenGeo.has(mesh.geometry)) {
      seenGeo.add(mesh.geometry);
      mesh.geometry.dispose();
    }
    const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
    for (const m of mats) {
      if (seenMat.has(m)) continue;
      seenMat.add(m);
      const std = m as THREE.MeshStandardMaterial;
      for (const tex of [std.map, std.normalMap, std.roughnessMap, std.emissiveMap, std.alphaMap]) {
        if (tex && !seenTex.has(tex)) {
          seenTex.add(tex);
          tex.dispose();
        }
      }
      m.dispose();
    }
  });
}

function unmountInactiveWorlds(): void {
  if (schoolRuntime) {
    scene.remove(schoolRuntime.group);
    disposeObjectTree(schoolRuntime.group);
    schoolRuntime = null;
  }
  if (minhDucRuntime) {
    minhDucRuntime.builder.dispose();
    minhDucRuntime.disposeMaterials(minhDucRuntime.mats);
    scene.remove(minhDucRuntime.group);
    minhDucRuntime = null;
  }
  if (qngCityRuntime) {
    qngCityRuntime.builder.dispose();
    qngCityRuntime.disposeMaterials(qngCityRuntime.mats);
    scene.remove(qngCityRuntime.group);
    qngCityRuntime = null;
  }
}

function mountSchoolWorld(): void {
  unmountInactiveWorlds();
  const group = new THREE.Group();
  group.name = 'World_THPT_TuNghia1';
  scene.add(group);
  const mats = createMaterialBank();
  const campus = new CampusBuilder(group as unknown as THREE.Scene, mats);
  const nature = new CampusNatureAndLife(group as unknown as THREE.Scene, mats);
  campus.build(tourMode ? [] : CAMPUS_SPOTS, WORLD_PROGRESS.tunghia1.spots);
  nature.build(campus.colliders);
  schoolRuntime = { group, mats, campus, nature };
  pipeline.setWorldVisuals('tunghia1');
  student.setOnBike(false);
  student.setViewMode('third_person');
  student.teleport(0, 0.04, 18.4, 0, 0.095);
  if (tourMode) student.setTourHidden(true);
}

async function mountMinhDucWorld(): Promise<void> {
  const [{ createMinhDucMaterials, disposeMinhDucMaterials }, { MinhDucBuilder: MinhDucBuilderCtor }] =
    await Promise.all([
      import('./engine/minhduc/MinhDucMaterials'),
      import('./engine/minhduc/MinhDucBuilder')
    ]);
  unmountInactiveWorlds();
  const group = new THREE.Group();
  group.name = 'World_ChuaMinhDuc_ThienMa';
  scene.add(group);
  const mats = createMinhDucMaterials();
  const builder = new MinhDucBuilderCtor(group, mats);
  builder.build(tourMode ? [] : MINHDUC_SPOTS, WORLD_PROGRESS.chuaminhduc.spots);
  mats.setNightGlow(pipeline.nightFactor);
  minhDucRuntime = { group, mats, builder, disposeMaterials: disposeMinhDucMaterials };
  pipeline.setWorldVisuals('chuaminhduc');
  student.setOnBike(false);
  student.setViewMode('third_person');
  student.teleport(MINHDUC_SPAWN.x, MINHDUC_SPAWN.y, MINHDUC_SPAWN.z, MINHDUC_SPAWN.yaw, MINHDUC_SPAWN.pitch);
  if (tourMode) student.setTourHidden(true);
}

/** Sông soi bóng: mức Cao vẽ mỗi khung hình, Chuẩn cách khung hình, Mượt tắt. */
function syncCityMirror(builder: QngCityBuilder): void {
  builder.setMirror(pipeline.quality === 'smooth' ? 0 : pipeline.quality === 'ultra' || tourMode ? 1 : 2);
}

async function mountQngCityWorld(): Promise<void> {
  const [{ createQngCityMaterials, disposeQngCityMaterials }, { QngCityBuilder: QngCityBuilderCtor }] =
    await Promise.all([
      import('./engine/qngcity/QngCityMaterials'),
      import('./engine/qngcity/QngCityBuilder')
    ]);
  unmountInactiveWorlds();
  const group = new THREE.Group();
  group.name = 'World_TP_QuangNgai_ThienAn';
  scene.add(group);
  const mats = createQngCityMaterials();
  const builder = new QngCityBuilderCtor(group, mats);
  builder.tk1Era = tk1Era;
  builder.build(tourMode ? [] : QNG_CITY_SPOTS, WORLD_PROGRESS.tpquangngai.spots);
  mats.setNightGlow(pipeline.nightFactor);
  syncCityMirror(builder);
  qngCityRuntime = { group, mats, builder, disposeMaterials: disposeQngCityMaterials };
  pipeline.setWorldVisuals('tpquangngai');
  student.setOnBike(false);
  student.setViewMode('third_person');
  if (tk1Era === 'future') student.teleport(-37, 9.6, 44, 0, 0.12);
  else student.teleport(QNG_CITY_SPAWN.x, QNG_CITY_SPAWN.y, QNG_CITY_SPAWN.z, QNG_CITY_SPAWN.yaw, QNG_CITY_SPAWN.pitch);
  if (tourMode) student.setTourHidden(true);
}

function getSchoolRuntime(): SchoolWorldRuntime | null {
  return schoolRuntime;
}

function getActiveWalkableWorld(): WalkableWorld | null {
  if (activeWorldId === 'tpquangngai') return qngCityRuntime?.builder ?? null;
  if (activeWorldId === 'chuaminhduc') return minhDucRuntime?.builder ?? null;
  return schoolRuntime?.campus ?? null;
}

const input: PlayerInput = {
  forward: false,
  backward: false,
  left: false,
  right: false,
  sprint: false,
  joyX: 0,
  joyY: 0
};

let nearestSpot: CampusSpot | null = null;
let elapsed = 0;
let lastTime = performance.now();

// =========================================================================
// VIEW MODE & UNIFORM HELPERS
// =========================================================================
const VIEW_CYCLE: ViewMode[] = ['third_person', 'first_person', 'drone'];
const VIEW_META: Record<ViewMode, { icon: string; short: string; toast: string }> = {
  third_person: {
    icon: '🚶',
    short: 'Nhân vật',
    toast: '🚶 Góc nhìn Nhân vật 3D!'
  },
  first_person: {
    icon: '👁️',
    short: 'Mắt người',
    toast: '👁️ Góc nhìn Mắt người thực tế!'
  },
  drone: {
    icon: '🚁',
    short: 'Flycam',
    toast: '🚁 Góc nhìn Flycam Toàn Cảnh!'
  }
};

function cycleViewMode() {
  const next = VIEW_CYCLE[(VIEW_CYCLE.indexOf(student.viewMode) + 1) % VIEW_CYCLE.length];
  student.setViewMode(next);
  syncHud();
  showToast(VIEW_META[next].toast);
}

function toggleUniform() {
  const next: UniformStyle = student.uniform === 'shirt' ? 'aodai' : 'shirt';
  student.setUniform(next);
  syncHud();
  showToast(next === 'aodai' ? '👗 Đồng phục Áo Dài trắng!' : '👔 Đồng phục Áo Sơ Mi trắng!');
}

// =========================================================================
// CLEAN SHOWCASE MODE, MOBILE DRAWER & COLLAPSIBLE QUEST CHIP
// =========================================================================
let cleanMode = tourMode || urlParams.get('clean') === '1' || urlParams.get('clean') === 'true';
let cleanHideJoy = false;
let questExpanded = false;
let mobileDrawerOpen = false;
let mobileOnboardDismissed = false;

function setMobileDrawer(open: boolean): void {
  mobileDrawerOpen = open;
  $('mobile-drawer').classList.toggle('hidden', !mobileDrawerOpen);
  $('btn-mobile-menu').setAttribute('aria-expanded', String(mobileDrawerOpen));
}

function dismissMobileOnboard(): void {
  if (mobileOnboardDismissed) return;
  mobileOnboardDismissed = true;
  $('mobile-onboard-tip').classList.add('faded');
}

function setCleanMode(enabled: boolean): void {
  cleanMode = enabled;
  if (cleanMode) {
    setMobileDrawer(false);
    dismissMobileOnboard();
    $('toast-bar').innerHTML = '';
  }
  $('hud').classList.toggle('hud-clean', cleanMode);
  $('clean-restore-zone').classList.toggle('hidden', !cleanMode);
}

function setCleanHideJoy(hidden: boolean): void {
  cleanHideJoy = hidden;
  $('hud').classList.toggle('clean-hide-joy', cleanHideJoy);
  $('btn-clean-joy').classList.toggle('muted-off', cleanHideJoy);
}

function setQuestExpanded(expanded: boolean): void {
  questExpanded = expanded;
  $('quest-card').classList.toggle('collapsed', !questExpanded);
  $('btn-quest-toggle').setAttribute('aria-expanded', String(questExpanded));
}

function showToast(title: string, body = '') {
  if (cleanMode) return;
  dismissMobileOnboard();
  const bar = $('toast-bar');
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<strong>${title}</strong>${body ? `<span>${body}</span>` : ''}`;
  bar.appendChild(el);
  while (bar.children.length > 1) bar.removeChild(bar.firstChild!);
  setTimeout(() => {
    el.style.transition = 'opacity 0.28s ease';
    el.style.opacity = '0';
    setTimeout(() => el.remove(), 300);
  }, 3200);
}

// =========================================================================
// ADAPTIVE CIRCULAR MINIMAP (THPT TƯ NGHĨA 1 & CHÙA MINH ĐỨC)
// =========================================================================
const miniCanvas = $<HTMLCanvasElement>('minimap-canvas');
const mctx = miniCanvas.getContext('2d')!;

function renderMinimap() {
  if (miniCanvas.offsetParent === null) return;
  const w = miniCanvas.width;
  const h = miniCanvas.height;
  const cx = w * 0.5;
  const cy = h * 0.5;

  if (activeWorldId === 'tpquangngai') {
    // TP. Quảng Ngãi river valley green base
    mctx.fillStyle = '#2d4b36';
    mctx.fillRect(0, 0, w, h);

    const scale = 0.16;
    const toM = (wx: number, wz: number): [number, number] => [
      cx + (wx - student.position.x) * scale,
      cy + (wz - student.position.z) * scale
    ];
    const drawRect = (x0: number, z0: number, rw: number, rd: number, color: string) => {
      const [px, pz] = toM(x0, z0);
      mctx.fillStyle = color;
      mctx.fillRect(px, pz, rw * scale, rd * scale);
    };

    // Sông Trà Khúc channel (Z = -88..+52) & sandbar islands
    drawRect(-420, -88, 860, 140, '#2e7d96');
    drawRect(110, -28, 70, 22, '#bfa97e');
    drawRect(-155, -24, 60, 18, '#bfa97e');

    // Núi Thiên Ấn trapezoid & summit landmarks
    drawRect(25, -340, 280, 195, '#2d6229');
    drawRect(84, -254, 42, 78, '#7d3d35'); // Mộ Cụ Huỳnh
    drawRect(174, -278, 56, 78, '#d97706'); // Chùa Thiên Ấn
    drawRect(236, -252, 20, 20, '#c2410c'); // 9-tier Tháp Xá Lợi

    // 4 Bridges crossing Sông Trà Khúc
    const bridgeLine = (x1: number, z1: number, x2: number, z2: number, col: string, lw = 2.4) => {
      const [ax, ay] = toM(x1, z1);
      const [bx, by] = toM(x2, z2);
      mctx.strokeStyle = col;
      mctx.lineWidth = lw;
      mctx.beginPath();
      mctx.moveTo(ax, ay);
      mctx.lineTo(bx, by);
      mctx.stroke();
    };
    bridgeLine(-320, 52, -320, -88, '#dc2626', 2.8); // Phước Lộc
    bridgeLine(-195, 52, -215, -88, '#5ba4c9', 2.4); // Thạch Bích
    bridgeLine(-38, 52, -42, -88, tk1Era === 'now' ? '#94a3b8' : '#f8fafc', tk1Era === 'now' ? 1.6 : 3.0); // Trà Khúc 1
    bridgeLine(62, 52, 78, -88, '#cbd5e1', 2.6); // Trà Khúc 2

    // South Bank Icons
    drawRect(-190, 56, 140, 16, '#fbbf24'); // Phố Đêm Sông Trà
    drawRect(-20, 50, 72, 40, '#38bdf8'); // Công Viên Ba Tơ
    drawRect(48, 168, 68, 58, '#d6d3cb'); // Bảo Tàng & Thành Cổ
    drawRect(122, 184, 28, 28, '#93c5fd'); // Cẩm Thành Hotel
    drawRect(74, 245, 82, 80, '#e2e8f0'); // Quảng Trường PVD
    drawRect(156, 232, 62, 92, '#1d6f7a'); // Hồ Điều Hòa Nghĩa Chánh
    drawRect(96, 351, 44, 34, '#ef4444'); // Vincom Plaza
    drawRect(181, 366, 62, 52, '#f1f5f9'); // TTHN & Triển Lãm

    // 14 TP. Quảng Ngãi spots
    const discovered = WORLD_PROGRESS.tpquangngai.spots;
    for (const sp of QNG_CITY_SPOTS) {
      const [px, pz] = toM(sp.x, sp.z);
      mctx.fillStyle = discovered.has(sp.id) ? '#22c55e' : '#facc15';
      mctx.beginPath();
      mctx.arc(px, pz, 2.7, 0, Math.PI * 2);
      mctx.fill();
    }
  } else if (activeWorldId === 'chuaminhduc') {
    // Núi Thiên Mã emerald mountain base
    mctx.fillStyle = '#335c2a';
    mctx.fillRect(0, 0, w, h);

    const scale = 0.26;
    const toM = (wx: number, wz: number): [number, number] => [
      cx + (wx - student.position.x) * scale,
      cy + (wz - student.position.z) * scale
    ];
    const drawRect = (x0: number, z0: number, rw: number, rd: number, color: string) => {
      const [px, pz] = toM(x0, z0);
      mctx.fillStyle = color;
      mctx.fillRect(px, pz, rw * scale, rd * scale);
    };

    // Sông Trà Khúc & Biển Đông
    drawRect(-380, 260, 1100, 320, '#3e7d94');
    drawRect(360, -260, 420, 840, '#1e6f8c');

    // Cầu Cổ Lũy (white deck + crimson stay cables accent)
    const [b1x, b1y] = toM(220, 430);
    const [b2x, b2y] = toM(-210, 1220);
    mctx.strokeStyle = '#e4e7ea';
    mctx.lineWidth = 3;
    mctx.beginPath();
    mctx.moveTo(b1x, b1y);
    mctx.lineTo(b2x, b2y);
    mctx.stroke();
    mctx.strokeStyle = '#dc2626';
    mctx.lineWidth = 1;
    mctx.stroke();

    // Quảng Trường Đại Bi semicircular plaza
    const [qx, qy] = toM(52, 18);
    mctx.fillStyle = '#9ca5ac';
    mctx.beginPath();
    mctx.arc(qx, qy, 95 * scale, 0, Math.PI * 2);
    mctx.fill();

    // Chính Điện golden quadrangle + Sân Trong + Đại Hùng Bảo Điện
    drawRect(-165, -104, 122, 134, '#929698'); // stone podium
    drawRect(-161.5, -99, 114, 106.5, '#e5b526'); // golden roofs
    drawRect(-136, -52, 64, 42, '#d5cec0'); // Sân Trong
    drawRect(-129, -92, 49, 40, '#f5c736'); // Đại Hùng Bảo Điện peak

    // 125m Tượng Phật Bà Quan Thế Âm snow-white circle
    const [sx, sy] = toM(71.6, -36.3);
    mctx.fillStyle = '#d2d6da';
    mctx.beginPath();
    mctx.arc(sx, sy, 32 * scale, 0, Math.PI * 2);
    mctx.fill();
    mctx.fillStyle = '#f8fafc';
    mctx.beginPath();
    mctx.arc(sx, sy, 18 * scale, 0, Math.PI * 2);
    mctx.fill();

    // Long Hoa Viên (Phật Di Lặc) & Cối Xay Đá garden
    const [lx, ly] = toM(-230, 48);
    mctx.fillStyle = '#eab308';
    mctx.beginPath();
    mctx.arc(lx, ly, 18 * scale, 0, Math.PI * 2);
    mctx.fill();
    drawRect(-42, 150, 62, 34, '#6b8e58');

    // 12 Chùa Minh Đức spots
    const discovered = WORLD_PROGRESS.chuaminhduc.spots;
    for (const sp of MINHDUC_SPOTS) {
      const [px, pz] = toM(sp.x, sp.z);
      mctx.fillStyle = discovered.has(sp.id) ? '#22c55e' : '#facc15';
      mctx.beginPath();
      mctx.arc(px, pz, 2.8, 0, Math.PI * 2);
      mctx.fill();
    }
  } else {
    mctx.fillStyle = '#4e733b';
    mctx.fillRect(0, 0, w, h);

    const scale = 0.62;
    const toM = (wx: number, wz: number): [number, number] => [
      cx + (wx - student.position.x) * scale,
      cy + (wz - student.position.z) * scale
    ];
    const drawRect = (x0: number, z0: number, rw: number, rd: number, color: string) => {
      const [px, pz] = toM(x0, z0);
      mctx.fillStyle = color;
      mctx.fillRect(px, pz, rw * scale, rd * scale);
    };

    drawRect(-72, -152, 168, 128, '#a6a49d');
    drawRect(-44, -31, 88, 31, '#b5b2aa');
    drawRect(-22, -31, 44, 30, '#c6b0a6');
    drawRect(-13, -90, 31, 59, '#c4c7cb');
    drawRect(7, -24, 11.5, 12, '#4d7c3f');
    drawRect(-120, 7, 240, 19, '#363b42');
    drawRect(-120, 16, 240, 1.2, '#9ca3af');

    drawRect(-14.8, -6.95, 6.0, 5.5, '#2e7d5b');
    drawRect(-30, -7.5, 13, 5.0, '#6e5648');
    drawRect(22, -30, 13, 28, '#8ba878');
    drawRect(18, -87, 10, 54, '#9b3d2c');
    drawRect(-22, -88, 9, 55, '#a84231');
    drawRect(-27.5, -44, 5.5, 20, '#2b6cb0');
    drawRect(-15, -103, 37, 11, '#226152');
    drawRect(-3.5, -92, 14, 5.5, '#e8c238');
    drawRect(31, -94, 10, 60, '#8ba878');
    drawRect(50, -80, 26, 26, '#75916b');
    drawRect(-66, -118, 10, 86, '#a04434');
    drawRect(-42.5, -77, 9, 18, '#c87f4e');
    drawRect(-44, -138, 18, 24, '#6e7f48');
    drawRect(4, -146, 60, 38, '#2f8546');
    drawRect(70, -142, 22, 28, '#d4b5ae');
    drawRect(73, -140.5, 16, 25, '#22b8dc');
    drawRect(73, -146.5, 16, 4, '#8ba878');
    drawRect(-9.2, -1.2, 18.4, 2.4, '#98766e');
    drawRect(1.0, -61.5, 3.0, 3.0, '#dc2626');

    const discovered = WORLD_PROGRESS.tunghia1.spots;
    for (const sp of CAMPUS_SPOTS) {
      const [sx, sz] = toM(sp.x, sp.z);
      mctx.fillStyle = discovered.has(sp.id) ? '#22c55e' : '#facc15';
      mctx.beginPath();
      mctx.arc(sx, sz, 3.0, 0, Math.PI * 2);
      mctx.fill();
    }
  }

  // Player heading arrow (follows camera look direction)
  mctx.save();
  mctx.translate(cx, cy);
  mctx.rotate(-student.cameraYaw);
  mctx.fillStyle = '#ef4444';
  mctx.strokeStyle = '#ffffff';
  mctx.lineWidth = 1.5;
  mctx.beginPath();
  mctx.moveTo(0, -6.2);
  mctx.lineTo(4.8, 4.8);
  mctx.lineTo(0, 2.2);
  mctx.lineTo(-4.8, 4.8);
  mctx.closePath();
  mctx.fill();
  mctx.stroke();
  mctx.restore();
}

// =========================================================================
// HUD, WORLD SWITCHER & MODALS
// =========================================================================
function syncHud() {
  const isPagoda = activeWorldId === 'chuaminhduc';
  const isCity = activeWorldId === 'tpquangngai';
  const spots = getActiveSpots();
  const quizzes = getActiveQuizzes();
  const prog = getActiveProgress();

  // Brand & world-specific labels
  $('brand-desktop-name').textContent = isCity
    ? '🏙️ TP. QUẢNG NGÃI 3D'
    : isPagoda
      ? '🛕 CHÙA MINH ĐỨC 3D'
      : '🏫 THPT SỐ 1 TƯ NGHĨA 3D';
  $('brand-mobile-name').textContent = isCity
    ? '🏙️ Quảng Ngãi'
    : isPagoda
      ? '🛕 Chùa Minh Đức'
      : '🏫 Tư Nghĩa 1';
  $('brand-addr').textContent = isCity
    ? 'Sông Trà Khúc · Núi Thiên Ấn'
    : isPagoda
      ? 'Núi Thiên Mã · TP. Quảng Ngãi'
      : '366 Nguyễn Huệ · TT. La Hà';
  $('quest-card-title').textContent = isCity
    ? '🎒 Khám phá TP. Quảng Ngãi & Thiên Ấn (2026)'
    : isPagoda
      ? '🎒 Khám phá Chùa Minh Đức – Núi Thiên Mã (2026)'
      : '🎒 Khám phá THPT Số 1 Tư Nghĩa (12A08 – K43 · 2026)';
  $('hud-watermark').textContent = isCity
    ? 'Mô phỏng 3D Thực Tế TP. Quảng Ngãi · Công Viên Ba Tơ · Tứ Cầu Sông Trà · Quảng Trường PVD & Núi Thiên Ấn'
    : isPagoda
      ? 'Mô phỏng 3D Thực Tế Chùa Minh Đức · Khu Văn Hóa Thiên Mã · Sông Trà Khúc & Cầu Cổ Lũy, Quảng Ngãi'
      : 'Mô phỏng 3D Thực Tế Trường THPT Số 1 Tư Nghĩa · 366 Đường Nguyễn Huệ, TT. La Hà, Quảng Ngãi';

  // World Switcher active state (desktop + mobile drawer)
  $('btn-world-tunghia1').classList.toggle('active', activeWorldId === 'tunghia1');
  $('btn-world-chuaminhduc').classList.toggle('active', isPagoda);
  $('btn-world-tpquangngai').classList.toggle('active', isCity);
  $('m-btn-world-tunghia1').classList.toggle('active', activeWorldId === 'tunghia1');
  $('m-btn-world-chuaminhduc').classList.toggle('active', isPagoda);
  $('m-btn-world-tpquangngai').classList.toggle('active', isCity);

  // Nút đổi cầu Trà Khúc 1 hiện tại / tương lai, chỉ có trong map TP. Quảng Ngãi
  for (const id of ['btn-tk1', 'm-btn-tk1']) {
    const b = $(id);
    b.style.display = isCity ? '' : 'none';
    b.textContent = tk1Era === 'now' ? '🔮 Xem cầu Trà Khúc 1 tương lai' : '🌉 Về cầu Trà Khúc 1 hiện tại';
    b.setAttribute('aria-pressed', String(tk1Era === 'future'));
  }

  // Drum / Bell & Quiz labels (compact on desktop so all pills incl. "Ẩn UI" fit inside 1280px!)
  $('hud-drum-icon').textContent = isPagoda || isCity ? '🔔' : '🥁';
  $('hud-drum-label').textContent = isPagoda || isCity ? 'Chuông' : 'Trống';
  $('m-drum-icon').textContent = isPagoda || isCity ? '🔔' : '🥁';
  $('m-drum-label').textContent = isCity ? 'Chuông Thần' : isPagoda ? 'Chuông chùa' : 'Trống trường';
  $('m-drum-val').textContent = isPagoda || isCity ? 'Thỉnh chuông' : 'Gióng trống';

  $('hud-quiz-label').textContent = 'Quiz';
  $('m-quiz-label').textContent = isCity ? 'Quiz Quảng Ngãi' : isPagoda ? 'Quiz Thiên Mã' : 'Quiz 50 năm';

  // Progress counts
  const spotTxt = `${prog.spots.size}/${spots.length}`;
  const quizTxt = `${prog.quizzes.size}/${quizzes.length}`;
  const qSpotsSpan = $('q-spots').querySelector('span:nth-child(2)');
  if (qSpotsSpan) {
    qSpotsSpan.innerHTML = `Check-in ${spots.length} điểm thực tế (<strong id="q-count-spots">${spotTxt}</strong>)`;
  }
  const qQuizSpan = $('q-quiz').querySelector('span:nth-child(2)');
  if (qQuizSpan) {
    qQuizSpan.innerHTML = `${isPagoda ? 'Trắc nghiệm Chùa Minh Đức' : 'Trắc nghiệm 50 năm trường'} (<strong id="q-count-quiz">${quizTxt}</strong>)`;
  }
  $('q-count-photo').textContent = `${prog.photoTaken ? 1 : 0}/1`;
  $('q-chip-summary').textContent = spotTxt;
  $('btn-quest-toggle').classList.toggle('all-done', prog.spots.size >= spots.length);

  $('q-check-spots').textContent = prog.spots.size >= spots.length ? '☑' : '☐';
  $('q-check-quiz').textContent = prog.quizzes.size >= quizzes.length ? '☑' : '☐';
  $('q-check-photo').textContent = prog.photoTaken ? '☑' : '☐';

  $('q-spots').classList.toggle('done', prog.spots.size >= spots.length);
  $('q-quiz').classList.toggle('done', prog.quizzes.size >= quizzes.length);
  $('q-photo').classList.toggle('done', prog.photoTaken);

  $('hud-photo-count').textContent = String(photos.length);
  $('m-spot-count').textContent = spotTxt;
  $('m-quiz-count').textContent = quizTxt;
  $('m-photo-count').textContent = `${photos.length} ảnh`;

  // Mood sync
  const mi = CAMPUS_MOODS[pipeline.mood];
  $('hud-mood-icon').textContent = mi.icon;
  $('hud-clock').textContent = mi.clock;
  $('hud-mood-label').textContent =
    isCity && pipeline.mood === 'festival_night'
      ? 'Đêm TP. Quảng Ngãi'
      : isCity && pipeline.mood === 'golden_hour'
        ? 'Hoàng hôn Thiên Ấn'
        : isPagoda && pipeline.mood === 'festival_night'
          ? 'Đêm Hoa Đăng Thiên Mã'
          : isPagoda && pipeline.mood === 'golden_hour'
            ? 'Hoàng hôn Sông Trà'
            : mi.label;
  $('hud-temp').textContent = mi.temp;

  // Quality sync
  const qi = QUALITY_PRESETS[pipeline.quality];
  $('hud-quality-icon').textContent = qi.icon;
  $('hud-quality-label').textContent = qi.shortLabel;
  $('btn-quality').title = `${qi.label} (${qi.desc}) — Bấm để đổi`;
  $('m-quality-icon').textContent = qi.icon;
  $('m-quality-label').textContent = `Đồ họa: ${qi.shortLabel}`;

  // View mode sync
  const vm = VIEW_META[student.viewMode];
  $('hud-view-icon').textContent = vm.icon;
  $('hud-view-label').textContent = vm.short;
  const viewBtn = $('btn-view');
  viewBtn.textContent = vm.icon;
  viewBtn.classList.toggle('active', student.viewMode !== 'drone');
  viewBtn.title = `Đang ở: ${vm.short} — Bấm để đổi góc nhìn (V)`;
  $('btn-drone').classList.toggle('active', student.viewMode === 'drone');

  // Uniform sync
  const isAoDai = student.uniform === 'aodai';
  $('hud-uniform-icon').textContent = isAoDai ? '👗' : '👔';
  $('hud-uniform-label').textContent = isAoDai ? 'Áo dài' : 'Áo sơ mi';
  $('m-uniform-icon').textContent = isAoDai ? '👗' : '👔';
  $('m-uniform-val').textContent = isAoDai ? 'Áo dài' : 'Áo sơ mi';

  // Bike & Audio sync
  const bk = $('btn-bike');
  bk.textContent = student.onBike ? '🚴' : '🚶';
  bk.classList.toggle('active', student.onBike);

  const muteIcon = audio.muted ? '🔇' : '🔊';
  $('btn-mute').textContent = muteIcon;
  $('m-mute-icon').textContent = muteIcon;
  $('m-mute-val').textContent = audio.muted ? 'Đang tắt' : 'Đang bật';
}

async function switchWorld(targetId: WorldId, silent = false): Promise<void> {
  if (worldSwitching) return;
  if (
    targetId === activeWorldId &&
    ((targetId === 'tunghia1' && schoolRuntime) ||
      (targetId === 'chuaminhduc' && minhDucRuntime) ||
      (targetId === 'tpquangngai' && qngCityRuntime))
  ) {
    return;
  }
  worldSwitching = true;
  setMobileDrawer(false);
  closeModal();
  activeMapTab = 'all';
  nearestSpot = null;
  $('interact-prompt').classList.add('hidden');

  if (!silent) {
    showToast(
      targetId === 'tpquangngai'
        ? '🏙️ Đang mở TP. Quảng Ngãi & Núi Thiên Ấn...'
        : targetId === 'chuaminhduc'
          ? '🛕 Đang mở Chùa Minh Đức – Núi Thiên Mã...'
          : '🏫 Đang về Trường THPT Số 1 Tư Nghĩa...',
      'Tối ưu bộ nhớ 60 FPS'
    );
  }

  try {
    activeWorldId = targetId;
    if (targetId === 'tpquangngai') {
      await mountQngCityWorld();
    } else if (targetId === 'chuaminhduc') {
      await mountMinhDucWorld();
    } else {
      mountSchoolWorld();
    }

    // Update browser URL cleanly for shareable deep-links (?map=tpquangngai / ?map=chuaminhduc)
    if (!tourMode) {
      try {
        const u = new URL(window.location.href);
        if (targetId === 'tpquangngai') {
          u.searchParams.delete('map');
        } else if (targetId === 'chuaminhduc') {
          u.searchParams.set('map', 'chuaminhduc');
        } else {
          u.searchParams.set('map', 'tunghia1');
          u.searchParams.delete('world');
        }
        window.history.replaceState({}, '', u.toString());
      } catch {}
    }

    document.title =
      targetId === 'tpquangngai'
        ? 'TP. Quảng Ngãi 3D — Sông Trà Khúc · Công Viên Ba Tơ · Núi Thiên Ấn'
        : targetId === 'chuaminhduc'
          ? 'Chùa Minh Đức 3D — Núi Thiên Mã · Tượng Quan Âm 125m · Quảng Ngãi'
          : 'Trường THPT Số 1 Tư Nghĩa 3D — 12A08 K43 · 2026';

    syncHud();
    if (!silent) {
      showToast(
        targetId === 'tpquangngai'
          ? '🏙️ TP. Quảng Ngãi — Thiên Ấn Niêm Hà 3D'
          : targetId === 'chuaminhduc'
            ? '🛕 Chùa Minh Đức — Khu Văn Hóa Thiên Mã 3D'
            : '🏫 Trường THPT Số 1 Tư Nghĩa 3D',
        targetId === 'tpquangngai'
          ? 'Khám phá Bán Cầu Ánh Sáng, 4 cầu Sông Trà, Quảng Trường PVD, Vincom & Chùa Thiên Ấn!'
          : targetId === 'chuaminhduc'
            ? 'Mở Sơ đồ để vào Đại Hùng Bảo Điện 21m, Tiền Sảnh, Đài Sen 125m & Cầu Cổ Lũy!'
            : 'Mở Sơ đồ để tham quan Lớp 12A08 – K43, Thư Viện, Phòng Truyền Thống & Hội Trường!'
      );
    }
  } finally {
    worldSwitching = false;
  }
}

function openModal(title: string, sub: string, render: (root: HTMLElement) => void) {
  setMobileDrawer(false);
  $('modal-title').textContent = title;
  $('modal-sub').textContent = sub;
  const c = $('modal-content');
  c.innerHTML = '';
  render(c);
  $('modal-backdrop').classList.remove('hidden');
}

function closeModal() {
  $('modal-backdrop').classList.add('hidden');
}

function openSpotModal(sp: CampusSpot) {
  const prog = getActiveProgress();
  const isNew = !prog.spots.has(sp.id);
  if (isNew) {
    prog.spots.add(sp.id);
    if (activeWorldId === 'tpquangngai') {
      qngCityRuntime?.builder.markSpotDone(sp.id);
    } else if (activeWorldId === 'chuaminhduc') {
      minhDucRuntime?.builder.markSpotDone(sp.id);
    } else {
      schoolRuntime?.campus.markSpotDone(sp.id);
    }
    audio.playChime();
    persist();
    syncHud();
  }
  openModal(`✨ ${sp.title}`, `${sp.category} • ${isNew ? 'Đã lưu kỷ niệm mới!' : 'Đã khám phá'}`, (el) => {
    el.innerHTML = `
      <div class="card-box">
        <p style="font-size:0.9rem;color:#f8fafc">${sp.description}</p>
        <p style="color:#fde047;margin-top:6px;font-style:italic">${sp.memoryQuote}</p>
      </div>
      <button class="btn-act amber" id="spot-ok">Tiếp tục tham quan</button>
    `;
    el.querySelector('#spot-ok')!.addEventListener('click', closeModal);
  });
}

let activeMapTab: 'all' | SpotGroup = 'all';

function openCampusMapModal(initialTab: 'all' | SpotGroup = activeMapTab) {
  activeMapTab = initialTab;
  const isPagoda = activeWorldId === 'chuaminhduc';
  const isCity = activeWorldId === 'tpquangngai';
  const spots = getActiveSpots();
  const discovered = getActiveProgress().spots;
  const indoorCount = spots.filter((s) => s.group === 'indoor').length;
  const outdoorCount = spots.filter((s) => s.group === 'outdoor').length;

  openModal(
    isCity
      ? `🗺️ Sơ Đồ TP. Quảng Ngãi – Thiên Ấn (${spots.length} Điểm Thực Tế)`
      : isPagoda
        ? `🗺️ Sơ Đồ Chùa Minh Đức – Núi Thiên Mã (${spots.length} Điểm Thực Tế)`
        : `🗺️ Sơ Đồ Trường THPT Số 1 Tư Nghĩa (${spots.length} Điểm Thực Tế)`,
    isCity
      ? 'Chọn danh thắng bờ Nam, 4 cầu Sông Trà hoặc đỉnh Núi Thiên Ấn để dịch chuyển tức thì!'
      : isPagoda
        ? 'Chọn điện thờ bên trong hoặc danh thắng ngoài trời để dịch chuyển tức thì!'
        : 'Chọn phòng bên trong hoặc khu vực ngoài trời để dịch chuyển tức thì!',
    (el) => {
      const tabs = document.createElement('div');
      tabs.className = 'map-filter-tabs';
      tabs.setAttribute('role', 'tablist');

      const grid = document.createElement('div');
      grid.className = 'grid-2';

      const renderCards = (filter: 'all' | SpotGroup) => {
        activeMapTab = filter;
        tabs.querySelectorAll('button').forEach((b) => {
          const isAct = b.getAttribute('data-tab') === filter;
          b.classList.toggle('active', isAct);
          b.setAttribute('aria-selected', String(isAct));
        });
        grid.innerHTML = '';
        const list = filter === 'all' ? spots : spots.filter((s) => s.group === filter);
        for (const sp of list) {
          const done = discovered.has(sp.id);
          const card = document.createElement('div');
          card.className = 'card-box';
          const badgeIcon = done ? '✅' : sp.group === 'indoor' ? '🚪' : '📍';
          card.innerHTML = `
            <div class="tag-row">
              <h3>${badgeIcon} ${sp.shortLabel}</h3>
              <span class="pill-tag ${done ? 'done' : sp.group === 'indoor' ? 'indoor' : ''}">${
                done ? 'Đã ghé' : sp.group === 'indoor' ? (isPagoda ? 'Trong điện' : 'Trong phòng') : sp.category
              }</span>
            </div>
            <p>${sp.description}</p>
            <button class="btn-act ${sp.group === 'indoor' ? '' : 'amber'}">${
              sp.group === 'indoor'
                ? isPagoda
                  ? '🚪 Vào điện tham quan'
                  : '🚪 Vào tham quan phòng'
                : '🚶 Đến vị trí này ngay'
            }</button>
          `;
          card.querySelector('button')!.addEventListener('click', () => {
            closeModal();
            if (student.viewMode === 'drone') {
              student.setViewMode('third_person');
            }
            if (sp.group === 'indoor' && student.onBike) {
              student.setOnBike(false);
            }
            student.teleport(sp.x, sp.y, sp.z, sp.yaw, sp.pitch ?? 0.02);
            syncHud();
            showToast(`${sp.group === 'indoor' ? '🚪' : '📍'} ${sp.title}`, sp.memoryQuote);
          });
          grid.appendChild(card);
        }
      };

      const tabDefs: Array<{ key: 'all' | SpotGroup; label: string }> = [
        { key: 'all', label: `Tất cả (${spots.length})` },
        { key: 'indoor', label: isPagoda ? `🚪 Bên trong điện (${indoorCount})` : `🚪 Bên trong phòng (${indoorCount})` },
        { key: 'outdoor', label: isPagoda ? `🛕 Ngoài trời (${outdoorCount})` : `🏫 Ngoài trời (${outdoorCount})` }
      ];
      for (const td of tabDefs) {
        const b = document.createElement('button');
        b.className = 'map-tab-btn';
        b.type = 'button';
        b.setAttribute('role', 'tab');
        b.setAttribute('data-tab', td.key);
        b.textContent = td.label;
        b.addEventListener('click', () => renderCards(td.key));
        tabs.appendChild(b);
      }

      el.appendChild(tabs);
      el.appendChild(grid);
      renderCards(activeMapTab);
    }
  );
}

function openQuizModal() {
  const isPagoda = activeWorldId === 'chuaminhduc';
  const isCity = activeWorldId === 'tpquangngai';
  const quizzes = getActiveQuizzes();
  const prog = getActiveProgress();
  let startIdx = quizzes.findIndex((q) => !prog.quizzes.has(q.id));
  if (startIdx < 0) startIdx = 0;

  const renderQ = (idx: number) => {
    const q = quizzes[idx];
    const done = prog.quizzes.has(q.id);
    openModal(
      isCity
        ? `❓ Trắc Nghiệm TP. Quảng Ngãi – Thiên Ấn (${idx + 1}/${quizzes.length})`
        : isPagoda
          ? `❓ Trắc Nghiệm Chùa Minh Đức – Núi Thiên Mã (${idx + 1}/${quizzes.length})`
          : `❓ Trắc Nghiệm 50 Năm THPT Số 1 Tư Nghĩa (${idx + 1}/${quizzes.length})`,
      isCity
        ? 'Thử tài am hiểu vùng đất Núi Ấn – Sông Trà!'
        : isPagoda
          ? 'Khám phá kỳ quan Tam Sơn Quảng Ngãi!'
          : 'Thử tài am hiểu về ngôi trường 1975 – 2025!',
      (el) => {
        const qEl = document.createElement('div');
        qEl.className = 'quiz-q';
        qEl.textContent = q.question;
        el.appendChild(qEl);

        const opts = document.createElement('div');
        opts.className = 'quiz-options';
        const fb = document.createElement('div');

        q.options.forEach((txt, oi) => {
          const btn = document.createElement('button');
          btn.className = 'quiz-opt';
          if (done && oi === q.correctIndex) btn.classList.add('correct');
          btn.textContent = `${String.fromCharCode(65 + oi)}. ${txt}`;
          btn.addEventListener('click', () => {
            if (oi === q.correctIndex) {
              btn.classList.add('correct');
              if (!prog.quizzes.has(q.id)) {
                prog.quizzes.add(q.id);
                audio.playChime();
                persist();
                syncHud();
              }
              fb.innerHTML = `<div class="card-box" style="border-color:#22c55e"><p style="color:#86efac">✅ Chính xác! ${q.explanation}</p></div>`;
            } else {
              btn.classList.add('wrong');
              fb.innerHTML = `<div class="card-box" style="border-color:#ef4444"><p style="color:#fecaca">❌ Chưa đúng rồi, thử lại nhé!</p></div>`;
            }
          });
          opts.appendChild(btn);
        });
        el.appendChild(opts);
        el.appendChild(fb);

        const nav = document.createElement('div');
        nav.style.display = 'flex';
        nav.style.justifyContent = 'space-between';
        nav.style.gap = '10px';
        nav.innerHTML = `<button class="btn-act" id="qp">‹ Câu trước</button><button class="btn-act amber" id="qn">Câu tiếp ›</button>`;
        nav.querySelector('#qp')!.addEventListener('click', () => renderQ((idx - 1 + quizzes.length) % quizzes.length));
        nav.querySelector('#qn')!.addEventListener('click', () => renderQ((idx + 1) % quizzes.length));
        el.appendChild(nav);
      }
    );
  };
  renderQ(startIdx);
}

function openAlbumModal() {
  openModal(
    '🖼️ Album Ảnh 3D Quảng Ngãi — Tư Nghĩa 1 · Minh Đức · TP. Quảng Ngãi',
    `Đã chụp ${photos.length} tấm ảnh — tải về lưu kỷ niệm!`,
    (el) => {
      if (photos.length === 0) {
        el.innerHTML = `<div class="card-box"><p>Chưa có ảnh nào! Bấm nút <strong>📷</strong> (hoặc phím <strong>P</strong>) tại Cổng 4 trụ, Lớp 12A08, Tượng Quan Âm 125m, Bán Cầu Ánh Sáng hay Chùa Thiên Ấn để chụp ảnh lưu niệm nhé!</p></div>`;
        return;
      }
      const grid = document.createElement('div');
      grid.className = 'grid-2';
      for (const ph of photos) {
        const card = document.createElement('div');
        card.className = 'card-box photo-card';
        card.innerHTML = `
          <img src="${ph.dataUrl}" alt="Quảng Ngãi 3D" />
          <div class="tag-row"><strong>${ph.spot}</strong><span style="font-size:0.7rem;color:#94a3b8">${ph.time}</span></div>
          <a class="btn-act amber" style="text-align:center;text-decoration:none" href="${ph.dataUrl}" download="quangngai-3d-${ph.id}.png">⬇️ Tải ảnh PNG</a>
        `;
        grid.appendChild(card);
      }
      el.appendChild(grid);
    }
  );
}

function snapYearbookPhoto() {
  audio.playShutter();
  const flash = $('camera-flash');
  flash.classList.add('flash');
  requestAnimationFrame(() => flash.classList.remove('flash'));

  pipeline.requestShadowUpdate();
  pipeline.render();
  const src = pipeline.renderer.domElement;
  const out = document.createElement('canvas');
  out.width = 1280;
  out.height = 720;
  const ctx = out.getContext('2d')!;
  const srcAspect = src.width / Math.max(1, src.height);
  const outAspect = out.width / out.height;
  let sx = 0;
  let sy = 0;
  let sw = src.width;
  let sh = src.height;
  if (srcAspect > outAspect) {
    sw = src.height * outAspect;
    sx = (src.width - sw) * 0.5;
  } else {
    sh = src.width / outAspect;
    sy = (src.height - sh) * 0.5;
  }
  ctx.drawImage(src, sx, sy, sw, sh, 0, 0, out.width, out.height);

  ctx.fillStyle = 'rgba(13, 21, 38, 0.78)';
  ctx.fillRect(0, out.height - 56, out.width, 56);
  ctx.fillStyle = '#fef08a';
  ctx.font = '800 22px system-ui, sans-serif';
  const isPagoda = activeWorldId === 'chuaminhduc';
  const isCity = activeWorldId === 'tpquangngai';
  ctx.fillText(
    isCity
      ? '🏙️ TP. QUẢNG NGÃI 3D • SÔNG TRÀ KHÚC • CÔNG VIÊN BA TƠ • NÚI THIÊN ẤN'
      : isPagoda
        ? '🛕 CHÙA MINH ĐỨC 3D • NÚI THIÊN MÃ • TƯỢNG QUAN ÂM 125M • QUẢNG NGÃI'
        : '🏫 TRƯỜNG THPT SỐ 1 TƯ NGHĨA 3D • 12A08 – K43 • 2026',
    24,
    out.height - 20
  );

  photos.unshift({
    id: String(Date.now()),
    dataUrl: out.toDataURL('image/png'),
    time: new Date().toLocaleTimeString('vi-VN'),
    spot: nearestSpot
      ? nearestSpot.shortLabel
      : student.viewMode === 'drone'
        ? isCity
          ? 'Flycam TP. Quảng Ngãi & Núi Thiên Ấn'
          : isPagoda
            ? 'Flycam Chùa Minh Đức & Núi Thiên Mã'
            : 'Flycam Toàn Cảnh Trường'
        : isCity
          ? 'TP. Quảng Ngãi – Sông Trà Khúc'
          : isPagoda
            ? 'Chùa Minh Đức – Núi Thiên Mã'
            : 'Khuôn viên THPT Số 1 Tư Nghĩa'
  });

  getActiveProgress().photoTaken = true;
  persist();
  syncHud();
  showToast('📷 Đã lưu ảnh 3D vào Album!', 'Mở mục Kỷ yếu để xem và tải ảnh PNG.');
}

// =========================================================================
// TRUE MULTI-TOUCH CONTROLS (STRICT pointerId ISOLATION: JOYSTICK + LOOK)
// =========================================================================
window.addEventListener('resize', () => {
  updateCameraProjection();
  pipeline.resize();
});

const canvasEl = pipeline.renderer.domElement;
const joyWrap = $('joystick-wrap');
const joyZone = $('joystick-zone');
const joyKnob = $('joystick-knob');

let joyPointerId: number | null = null;
let lookPointerId: number | null = null;
let lookLastX = 0;
let lookLastY = 0;

const updateJoystickFromClient = (cx: number, cy: number) => {
  const r = joyZone.getBoundingClientRect();
  const maxR = Math.max(18, r.width * 0.36);
  let dx = cx - (r.left + r.width / 2);
  let dy = cy - (r.top + r.height / 2);
  const d = Math.hypot(dx, dy);
  if (d > maxR) {
    dx = (dx / d) * maxR;
    dy = (dy / d) * maxR;
  }
  const nx = dx / maxR;
  const ny = -dy / maxR;
  const mag = Math.hypot(nx, ny);
  const sprinting = mag > 0.85;

  joyKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(${sprinting ? 1.1 : 1})`;
  input.joyX = nx;
  input.joyY = ny;

  joyWrap.classList.toggle('sprinting', sprinting);
  joyZone.classList.toggle('dir-up', ny > 0.28);
  joyZone.classList.toggle('dir-down', ny < -0.28);
  joyZone.classList.toggle('dir-right', nx > 0.28);
  joyZone.classList.toggle('dir-left', nx < -0.28);
};

const releaseJoystick = (pointerId?: number) => {
  if (pointerId !== undefined && pointerId !== joyPointerId) return;
  joyPointerId = null;
  input.joyX = 0;
  input.joyY = 0;
  joyKnob.style.transform = 'translate(-50%, -50%) scale(1)';
  joyWrap.classList.remove('joy-active', 'sprinting');
  joyZone.classList.remove('dir-up', 'dir-down', 'dir-left', 'dir-right');
};

joyZone.addEventListener('pointerdown', (e) => {
  if (joyPointerId !== null) return;
  e.preventDefault();
  e.stopPropagation();
  audio.unlock();
  dismissMobileOnboard();
  if (mobileDrawerOpen) setMobileDrawer(false);
  joyPointerId = e.pointerId;
  joyWrap.classList.add('joy-active');
  try {
    joyZone.setPointerCapture(e.pointerId);
  } catch {}
  updateJoystickFromClient(e.clientX, e.clientY);
});

joyZone.addEventListener('pointermove', (e) => {
  if (e.pointerId !== joyPointerId) return;
  e.preventDefault();
  e.stopPropagation();
  updateJoystickFromClient(e.clientX, e.clientY);
});

joyZone.addEventListener('pointerup', (e) => releaseJoystick(e.pointerId));
joyZone.addEventListener('pointercancel', (e) => releaseJoystick(e.pointerId));
joyZone.addEventListener('lostpointercapture', (e) => releaseJoystick(e.pointerId));

canvasEl.addEventListener('pointerdown', (e) => {
  if (e.pointerId === joyPointerId) return;
  if (lookPointerId !== null) return;
  const target = e.target as HTMLElement | null;
  if (target && target !== canvasEl) return;

  audio.unlock();
  if (mobileDrawerOpen) setMobileDrawer(false);
  lookPointerId = e.pointerId;
  lookLastX = e.clientX;
  lookLastY = e.clientY;
  try {
    canvasEl.setPointerCapture(e.pointerId);
  } catch {}
});

canvasEl.addEventListener('pointermove', (e) => {
  if (e.pointerId !== lookPointerId) return;
  e.preventDefault();
  const mult = e.pointerType === 'touch' ? 1.35 : 1.0;
  const dx = (e.clientX - lookLastX) * mult;
  const dy = (e.clientY - lookLastY) * mult;
  lookLastX = e.clientX;
  lookLastY = e.clientY;
  if (Math.hypot(dx, dy) > 2) dismissMobileOnboard();
  student.rotateLook(dx, dy);
});

const releaseLook = (pointerId: number) => {
  if (pointerId !== lookPointerId) return;
  lookPointerId = null;
};

canvasEl.addEventListener('pointerup', (e) => releaseLook(e.pointerId));
canvasEl.addEventListener('pointercancel', (e) => releaseLook(e.pointerId));
canvasEl.addEventListener('lostpointercapture', (e) => releaseLook(e.pointerId));

// Keyboard Controls (Desktop)
const onKey = (e: KeyboardEvent, down: boolean) => {
  audio.unlock();
  const c = e.code;
  if (c === 'KeyW' || c === 'ArrowUp') input.forward = down;
  if (c === 'KeyS' || c === 'ArrowDown') input.backward = down;
  if (c === 'KeyA' || c === 'ArrowLeft') input.left = down;
  if (c === 'KeyD' || c === 'ArrowRight') input.right = down;
  if (c === 'ShiftLeft' || c === 'ShiftRight') input.sprint = down;
  if (!down) return;

  if (c === 'KeyV') {
    cycleViewMode();
  } else if (c === 'KeyU') {
    toggleUniform();
  } else if (c === 'KeyF') {
    student.setOnBike(!student.onBike);
    if (student.onBike) audio.playBikeBell();
    syncHud();
    showToast(student.onBike ? '🚴 Chế độ đạp xe dạo quanh!' : '🚶 Chế độ đi bộ tham quan!');
  } else if (c === 'KeyT') {
    ringSchoolDrumOrBell();
  } else if (c === 'KeyB') {
    audio.playBikeBell();
  } else if (c === 'KeyP') {
    snapYearbookPhoto();
  } else if (c === 'KeyM') {
    openCampusMapModal();
  } else if (c === 'KeyH') {
    setCleanMode(!cleanMode);
  } else if (c === 'KeyE' && nearestSpot) {
    openSpotModal(nearestSpot);
  } else if (c === 'Escape') {
    if (!$('modal-backdrop').classList.contains('hidden')) {
      closeModal();
    } else if (mobileDrawerOpen) {
      setMobileDrawer(false);
    } else if (cleanMode) {
      setCleanMode(false);
    }
  }
};
window.addEventListener('keydown', (e) => onKey(e, true));
window.addEventListener('keyup', (e) => onKey(e, false));

// =========================================================================
// UI BUTTON WIRING (DESKTOP + MOBILE DRAWER + WORLD SWITCHER)
// =========================================================================
function toggleMood() {
  audio.unlock();
  const moods: CampusMood[] = ['sunny_day', 'golden_hour', 'festival_night'];
  const next = moods[(moods.indexOf(pipeline.mood) + 1) % moods.length];
  pipeline.setMood(next);
  minhDucRuntime?.mats.setNightGlow(pipeline.nightFactor);
  qngCityRuntime?.mats.setNightGlow(pipeline.nightFactor);
  syncHud();
  showToast(
    `${CAMPUS_MOODS[next].icon} ${
      activeWorldId === 'tpquangngai' && next === 'festival_night'
        ? 'Đêm LED Bán Cầu Ánh Sáng & Tứ Cầu Sông Trà'
        : activeWorldId === 'tpquangngai' && next === 'golden_hour'
          ? 'Hoàng hôn Thiên Ấn Niêm Hà'
          : activeWorldId === 'chuaminhduc' && next === 'festival_night'
            ? 'Đêm Hoa Đăng Chùa Minh Đức'
            : activeWorldId === 'chuaminhduc' && next === 'golden_hour'
              ? 'Hoàng hôn Sông Trà & Cầu Cổ Lũy'
              : CAMPUS_MOODS[next].label
    }`
  );
}

function toggleQuality() {
  const order: QualityLevel[] = ['balanced', 'smooth', 'ultra'];
  const next = order[(order.indexOf(pipeline.quality) + 1) % order.length];
  pipeline.setQuality(next);
  if (qngCityRuntime) syncCityMirror(qngCityRuntime.builder);
  try {
    localStorage.setItem(QUALITY_KEY, next);
  } catch {}
  syncHud();
  const qi = QUALITY_PRESETS[next];
  showToast(`${qi.icon} ${qi.label}`, qi.desc);
}

function toggleTk1Era() {
  if (!qngCityRuntime) return;
  tk1Era = tk1Era === 'now' ? 'future' : 'now';
  const spot = applyTk1Era(tk1Era);
  qngCityRuntime.builder.setTk1Era(tk1Era, spot);
  // Đang đứng trên cầu thì đưa về giữa mặt cầu mới đổi (hai cầu rộng và cao khác nhau)
  const p = student.position;
  if (student.viewMode !== 'drone' && Math.abs(p.x + 40) < 16 && p.z > -92 && p.z < 56) {
    student.teleport(spot.x, spot.y, spot.z, spot.yaw, spot.pitch ?? 0.04);
  }
  setMobileDrawer(false);
  syncHud();
  if (tk1Era === 'future') {
    showToast('🔮 Cầu Trà Khúc 1 mới (phối cảnh)', 'Khởi công 8/10/2026, thi công dự kiến 18 tháng. Mở Sơ đồ để tới tận nơi.');
  } else {
    showToast('🌉 Cầu Trà Khúc 1 hiện tại', 'Cầu cũ năm 1964, đóng từ 18/10/2026 để thi công cầu mới.');
  }
}

function toggleMute() {
  audio.unlock();
  audio.setMuted(!audio.muted);
  syncHud();
}

function ringSchoolDrumOrBell() {
  audio.unlock();
  audio.playSchoolDrum();
  if (activeWorldId === 'tpquangngai') {
    showToast('🔔 Boong... boong... boong!', 'Tiếng Chuông Thần 1845 từ Chùa Thiên Ấn ngân vang khắp dòng Sông Trà!');
  } else if (activeWorldId === 'chuaminhduc') {
    showToast('🔔 Boong... boong... boong!', 'Tiếng Đại Hồng Chung Chùa Minh Đức ngân vang khắp Núi Thiên Mã!');
  } else {
    showToast('🥁 Tùng... tùng... tùng!', 'Tiếng trống tan trường vang vọng khắp sân THPT Số 1 Tư Nghĩa!');
  }
}

$('modal-close').addEventListener('click', closeModal);
$('modal-backdrop').addEventListener('click', (e) => {
  if (e.target === $('modal-backdrop')) closeModal();
});

$('btn-mute').addEventListener('click', toggleMute);
$('btn-mood').addEventListener('click', toggleMood);
$('btn-drum').addEventListener('click', ringSchoolDrumOrBell);
$('btn-view-cycle').addEventListener('click', cycleViewMode);
$('btn-uniform').addEventListener('click', toggleUniform);
$('btn-map').addEventListener('click', () => openCampusMapModal());
$('q-spots').addEventListener('click', () => openCampusMapModal());
$('btn-quiz').addEventListener('click', openQuizModal);
$('q-quiz').addEventListener('click', openQuizModal);
$('btn-album').addEventListener('click', openAlbumModal);
$('btn-photo').addEventListener('click', snapYearbookPhoto);
$('q-photo').addEventListener('click', snapYearbookPhoto);
$('interact-prompt').addEventListener('click', () => {
  if (nearestSpot) openSpotModal(nearestSpot);
});
$('btn-view').addEventListener('click', cycleViewMode);
$('btn-drone').addEventListener('click', () => {
  student.setViewMode(student.viewMode === 'drone' ? 'third_person' : 'drone');
  syncHud();
  showToast(VIEW_META[student.viewMode].toast);
});
$('btn-bike').addEventListener('click', () => {
  audio.unlock();
  student.setOnBike(!student.onBike);
  if (student.onBike) audio.playBikeBell();
  syncHud();
  showToast(student.onBike ? '🚴 Đang đạp xe tham quan!' : '🚶 Đã xuống xe đi bộ!');
});
$('btn-clean').addEventListener('click', () => setCleanMode(true));
$('btn-show-ui').addEventListener('click', () => setCleanMode(false));
$('btn-clean-joy').addEventListener('click', () => setCleanHideJoy(!cleanHideJoy));
$('btn-quest-toggle').addEventListener('click', () => setQuestExpanded(!questExpanded));
$('btn-quality').addEventListener('click', toggleQuality);

// World Switcher buttons (Desktop + Mobile Drawer)
$('btn-world-tunghia1').addEventListener('click', () => void switchWorld('tunghia1'));
$('btn-world-chuaminhduc').addEventListener('click', () => void switchWorld('chuaminhduc'));
$('btn-world-tpquangngai').addEventListener('click', () => void switchWorld('tpquangngai'));
$('btn-tk1').addEventListener('click', toggleTk1Era);
$('m-btn-tk1').addEventListener('click', toggleTk1Era);
$('m-btn-world-tunghia1').addEventListener('click', () => void switchWorld('tunghia1'));
$('m-btn-world-chuaminhduc').addEventListener('click', () => void switchWorld('chuaminhduc'));
$('m-btn-world-tpquangngai').addEventListener('click', () => void switchWorld('tpquangngai'));

// Mobile Drawer controls
$('btn-mobile-menu').addEventListener('click', (e) => {
  e.stopPropagation();
  setMobileDrawer(!mobileDrawerOpen);
});
$('btn-drawer-close').addEventListener('click', () => setMobileDrawer(false));
$('m-btn-uniform').addEventListener('click', toggleUniform);
$('m-btn-drum').addEventListener('click', () => {
  setMobileDrawer(false);
  ringSchoolDrumOrBell();
});
$('m-btn-quality').addEventListener('click', toggleQuality);
$('m-btn-album').addEventListener('click', () => {
  setMobileDrawer(false);
  openAlbumModal();
});
$('m-btn-quiz').addEventListener('click', () => {
  setMobileDrawer(false);
  openQuizModal();
});
$('m-btn-checkin').addEventListener('click', () => {
  setMobileDrawer(false);
  openCampusMapModal();
});
$('m-btn-mute').addEventListener('click', toggleMute);
$('m-btn-clean').addEventListener('click', () => setCleanMode(true));

setQuestExpanded(false);
setCleanHideJoy(false);
setCleanMode(cleanMode);

// Boot ONLY the active world lazily!
let minhDucTour: MinhDucCinematicTour | null = null;
let lastMinhDucTourMood: CampusMood | null = null;
const minhDucTourProxyPos = new THREE.Vector3(0, 0, 0);

const renderMinhDucSegmentAt = (
  segment: MinhDucTourSegment,
  localT: number,
  worldElapsedSec: number
) => {
  if (!minhDucRuntime || !minhDucTour) return;
  const mood: CampusMood =
    segment === 'day' ? 'sunny_day' : segment === 'golden' ? 'golden_hour' : 'festival_night';
  if (lastMinhDucTourMood !== mood) {
    pipeline.setMood(mood);
    minhDucRuntime.mats.setNightGlow(pipeline.nightFactor);
    lastMinhDucTourMood = mood;
  }
  minhDucRuntime.builder.update(1 / 30, worldElapsedSec, pipeline.nightFactor, minhDucTourProxyPos);
  minhDucRuntime.mats.update?.(worldElapsedSec);
  pipeline.update(worldElapsedSec);
  minhDucTour.applySegmentToCamera(segment, localT, camera);
  pipeline.requestShadowUpdate();
  pipeline.render();
};

let qngCityTour: QngCityCinematicTour | null = null;
let lastQngCityTourMood: CampusMood | null = null;
const qngCityTourProxyPos = new THREE.Vector3(0, 3.2, 84);

const renderQngCitySegmentAt = (
  segment: QngCityTourSegment,
  localT: number,
  worldElapsedSec: number
) => {
  if (!qngCityRuntime || !qngCityTour) return;
  const mood: CampusMood =
    segment === 'golden' ? 'golden_hour' : segment === 'night' ? 'festival_night' : 'sunny_day';
  if (lastQngCityTourMood !== mood) {
    pipeline.setMood(mood);
    qngCityRuntime.mats.setNightGlow(pipeline.nightFactor);
    lastQngCityTourMood = mood;
  }
  qngCityRuntime.builder.setSunDirection(pipeline.citySunDir);
    qngCityRuntime.builder.update(1 / 30, worldElapsedSec, pipeline.nightFactor, qngCityTourProxyPos);
  qngCityRuntime.mats.update?.(worldElapsedSec);
  pipeline.update(worldElapsedSec);
  qngCityTour.applySegmentToCamera(segment, localT, camera);
  pipeline.setCityShadowFocus(30, 0, 60, 430);
  pipeline.requestShadowUpdate();
  pipeline.render();
};

if (tourMode) {
  student.setTourHidden(true);
  $('hud').style.display = 'none';
  $('clean-restore-zone').style.display = 'none';
}

if (initialWorldId === 'tunghia1') {
  mountSchoolWorld();
  document.title = 'Trường THPT Số 1 Tư Nghĩa 3D — 12A08 K43 · 2026';
  syncHud();
} else if (initialWorldId === 'tpquangngai') {
  syncHud();
  void switchWorld('tpquangngai', true).then(() => {
    if (tourMode && qngCityRuntime) {
      qngCityTour = new QngCityCinematicTour();
      const renderQngCityTourAt = (tSec: number) => {
        if (!qngCityTour) return;
        const clamped = Math.max(0, Math.min(qngCityTour.duration, tSec));
        const { segment, localT } = qngCityTour.getSegmentForTime(clamped);
        renderQngCitySegmentAt(segment, localT, clamped);
      };
      (window as unknown as Record<string, unknown>).__tour = {
        world: 'tpquangngai',
        duration: qngCityTour.duration,
        renderAt: renderQngCityTourAt,
        renderSegmentAt: renderQngCitySegmentAt,
        scene,
        // Máy quay tự do để xuất video: vị trí, điểm nhìn, góc kính, thời gian thế giới
        renderCamera: (pos: number[], look: number[], fov: number, tSec: number, mood: CampusMood, focus: number[]) => {
          if (!qngCityRuntime) return;
          if (lastQngCityTourMood !== mood) {
            pipeline.setMood(mood);
            lastQngCityTourMood = mood;
          }
          qngCityRuntime.builder.setSunDirection(pipeline.citySunDir);
    qngCityRuntime.builder.update(1 / 30, tSec, pipeline.nightFactor);
          pipeline.update(tSec);
          camera.position.set(pos[0], pos[1], pos[2]);
          camera.fov = fov;
          camera.updateProjectionMatrix();
          camera.lookAt(look[0], look[1], look[2]);
          pipeline.setCityShadowFocus(focus[0], 0, focus[1], focus[2]);
          pipeline.requestShadowUpdate();
          pipeline.render();
        }
      };
      renderQngCityTourAt(0);
    }
  });
} else {
  syncHud();
  void switchWorld('chuaminhduc', true).then(() => {
    if (tourMode && minhDucRuntime) {
      minhDucTour = new MinhDucCinematicTour();
      const renderMinhDucTourAt = (tSec: number) => {
        if (!minhDucTour) return;
        const clamped = Math.max(0, Math.min(minhDucTour.duration, tSec));
        const { segment, localT } = minhDucTour.getSegmentForTime(clamped);
        renderMinhDucSegmentAt(segment, localT, clamped);
      };
      (window as unknown as Record<string, unknown>).__tour = {
        world: 'chuaminhduc',
        duration: minhDucTour.duration,
        renderAt: renderMinhDucTourAt,
        renderSegmentAt: renderMinhDucSegmentAt
      };
      renderMinhDucTourAt(0);
    }
  });
}

window.setTimeout(() => {
  $('controls-tip').classList.add('faded');
}, 7000);

window.setTimeout(() => {
  dismissMobileOnboard();
}, 5200);

if (!cleanMode && !isCompactViewport()) {
  showToast(
    initialWorldId === 'tpquangngai'
      ? '🏙️ TP. Quảng Ngãi — Thiên Ấn Niêm Hà 3D'
      : initialWorldId === 'chuaminhduc'
        ? '🛕 Chùa Minh Đức — Núi Thiên Mã 3D'
        : '🏫 Trường THPT Số 1 Tư Nghĩa 3D',
    'Chuyển 3 địa điểm ở góc trên trái (Tư Nghĩa 1 | Chùa Minh Đức | TP. Quảng Ngãi) · V đổi góc nhìn · H ẩn UI!'
  );
}

// =========================================================================
// HIDDEN URL-ONLY CINEMATIC FLYCAM DIRECTOR (?tour=1&manual=1&dpr=1)
// =========================================================================
const cinematicTour = tourMode ? new CinematicTour() : null;
const tourGateProxyOpen = new THREE.Vector3(0, 0.04, 0);
const tourGateProxyFar = new THREE.Vector3(0, 0.04, -60);

const tourSchool = getSchoolRuntime();
if (tourMode && cinematicTour && tourSchool) {
  student.setTourHidden(true);
  $('hud').style.display = 'none';
  $('clean-restore-zone').style.display = 'none';

  const renderTourAt = (tSec: number) => {
    const rt = getSchoolRuntime();
    if (!rt) return;
    const t = Math.max(0, Math.min(cinematicTour.duration, tSec));
    const sunsetT = cinematicTour.getSunsetBlend(t);
    pipeline.setGoldenHourBlend(sunsetT);
    const gateProxy = t < 6.5 ? tourGateProxyOpen : tourGateProxyFar;
    rt.campus.update(1 / 30, t, pipeline.nightFactor, gateProxy);
    rt.nature.update(1 / 30, t);
    rt.mats.update(t);
    pipeline.update(t);
    cinematicTour.applyToCamera(t, camera);
    pipeline.requestShadowUpdate();
    pipeline.render();
  };

  (window as unknown as Record<string, unknown>).__tour = {
    duration: cinematicTour.duration,
    renderAt: renderTourAt
  };

  for (let w = 0; w < 12; w++) {
    tourSchool.campus.update(1 / 30, 0, 0, tourGateProxyOpen);
  }
  renderTourAt(0);
}

let hudTick = 0;
let fpsFrames = 0;
let fpsAccum = 0;
let currentFps = 60;
let cityShadowSkip = false;

// QA & Performance Telemetry Hooks
(window as unknown as Record<string, unknown>).__perfStats = () => {
  let sceneMeshes = 0;
  scene.traverseVisible((obj) => {
    if ((obj as THREE.Mesh).isMesh) sceneMeshes++;
  });
  return {
    worldId: activeWorldId,
    calls: pipeline.renderer.info.render.calls,
    frameCalls: pipeline.lastFrameCalls,
    triangles: pipeline.lastFrameTriangles,
    geometries: pipeline.renderer.info.memory.geometries,
    textures: pipeline.renderer.info.memory.textures,
    sceneMeshes,
    fps: currentFps,
    quality: pipeline.quality,
    dpr: Number(pipeline.renderer.getPixelRatio().toFixed(2))
  };
};

(window as unknown as Record<string, unknown>).__studentState = () => ({
  worldId: activeWorldId,
  viewMode: student.viewMode,
  uniform: student.uniform,
  onBike: student.onBike,
  speed: Number(student.speed.toFixed(2)),
  position: {
    x: Number(student.position.x.toFixed(2)),
    y: Number(student.position.y.toFixed(2)),
    z: Number(student.position.z.toFixed(2))
  },
  yaw: Number(student.yaw.toFixed(3)),
  cameraYaw: Number(student.cameraYaw.toFixed(3)),
  cleanMode,
  mobileDrawerOpen
});

(window as unknown as Record<string, unknown>).__WORLD_TEST__ = {
  getWorld: () => activeWorldId,
  switchWorld: (id: WorldId) => switchWorld(id, true),
  getSpots: () => getActiveSpots(),
  setMood: (mood: CampusMood) => {
    pipeline.setMood(mood);
    minhDucRuntime?.mats.setNightGlow(pipeline.nightFactor);
    qngCityRuntime?.mats.setNightGlow(pipeline.nightFactor);
    syncHud();
  },
  setViewMode: (mode: ViewMode) => {
    student.setViewMode(mode);
    syncHud();
  },
  teleport: (x: number, y: number, z: number, yaw: number, pitch = 0.04) => student.teleport(x, y, z, yaw, pitch),
  teleportSpot: (spotId: string) => {
    const sp = getActiveSpots().find((s) => s.id === spotId);
    if (!sp) return false;
    if (student.viewMode === 'drone') student.setViewMode('third_person');
    if (sp.group === 'indoor' && student.onBike) student.setOnBike(false);
    student.teleport(sp.x, sp.y, sp.z, sp.yaw, sp.pitch ?? 0.02);
    syncHud();
    return true;
  }
};

function computeFloorLabel(): string {
  const py = student.position.y;
  const pz = student.position.z;
  const px = student.position.x;

  if (activeWorldId === 'tpquangngai') {
    if (student.viewMode === 'drone') return 'Flycam TP. Quảng Ngãi & Núi Thiên Ấn';
    if (py >= 46 && pz <= -145) {
      if (px >= 175 && px <= 212 && pz >= -276 && pz <= -238) return 'Chính Điện & Nhà Tổ Chùa Thiên Ấn';
      if (px >= 232 && pz >= -265 && pz <= -225) return 'Tháp Xá Lợi 9 Tầng & Vườn Tháp Cổ';
      if (px >= 208 && px <= 232 && pz >= -272 && pz <= -245) return 'Giếng Phật Đá Ong & Phật A Di Đà';
      if (px >= 82 && px <= 132 && pz >= -256 && pz <= -176) return 'Khu Mộ & Nhà Tưởng Niệm Cụ Huỳnh';
      if (pz >= -184) return 'Đài Ngắm Cảnh Đêm TP. Quảng Ngãi';
      return 'Đỉnh Núi Thiên Ấn · Thiên Ấn Niêm Hà';
    }
    if (pz >= -92 && pz <= 50 && py >= 6.0) {
      if (px <= -250) return 'Cầu Phước Lộc (3 Vòm Đỏ 2025)';
      if (px <= -140) return 'Cầu Thạch Bích';
      if (px <= 15) return tk1Era === 'now' ? 'Cầu Trà Khúc 1 cũ (1964 · đang đóng)' : 'Cầu Trà Khúc 1 mới (phối cảnh tương lai)';
      return 'Cầu Trà Khúc 2 (QL1A)';
    }
    if (px >= -195 && px <= -48 && pz >= 52 && pz <= 76) return 'Phố Đêm Sông Trà · Tôn Đức Thắng';
    if (px >= -25 && px <= 52 && pz >= 40 && pz <= 98) return 'Công Viên Ba Tơ · Bán Cầu Ánh Sáng';
    if (px >= 46 && px <= 118 && pz >= 165 && pz <= 230) return 'Bảo Tàng Tổng Hợp & Xe Tăng T-59 #377';
    if (px >= 120 && px <= 155 && pz >= 180 && pz <= 220) return 'Khách Sạn Cẩm Thành';
    if (px >= 150 && pz >= 230 && pz <= 325) return 'Hồ Điều Hòa Nghĩa Chánh & Đảo Tròn';
    if (px >= 70 && px <= 158 && pz >= 242 && pz <= 328) return 'Quảng Trường Phạm Văn Đồng (2026)';
    if (px >= 90 && px <= 165 && pz >= 338 && pz <= 395) return 'Vincom Plaza & Shophouse Quảng Ngãi';
    if (px >= 176 && pz >= 358) return 'Trung Tâm Hội Nghị & Triển Lãm (2025)';
    if (px <= -15 && pz >= 295) return 'Ngã 5 Cũ & Central Hotel';
    if (pz < -88) return 'Đường Võ Nguyên Giáp · Chân Núi Thiên Ấn';
    return 'Trung Tâm TP. Quảng Ngãi';
  }

  if (activeWorldId === 'chuaminhduc') {
    if (student.viewMode === 'drone') return 'Flycam Chùa Minh Đức & Núi Thiên Mã';
    if (px >= -130 && px <= -79 && pz >= -93 && pz <= -51 && py >= 3.5) {
      return 'Đại Hùng Bảo Điện (3 Tượng Phật 21m)';
    }
    if (px >= -146 && px <= -63 && pz >= -11 && pz <= 8.5 && py >= 3.5) {
      return 'Tiền Sảnh (7 Tượng Phật & Trần Rồng)';
    }
    if (px >= -140 && px <= -68 && pz >= -52 && pz <= -10 && py >= 3.5) {
      return 'Sân Trong Tứ Hợp Viện';
    }
    if (px >= -168 && px <= -42 && pz >= 7.5 && pz <= 31 && py >= 2.8) {
      return 'Sân Trước Chính Điện (+3.5m)';
    }
    const dQuanAm = Math.hypot(px - 71.6, pz + 36.3);
    if (dQuanAm <= 21 && py >= 14.0) return 'Đài Sen Chân Tượng Quan Âm 125m';
    if (dQuanAm <= 38) return 'Chân Tượng Phật Bà Quan Thế Âm 125m';
    if (Math.hypot(px + 230, pz - 48) <= 46) return 'Long Hoa Viên · Phật Di Lặc';
    if (pz >= 132) return 'Vườn Cối Xay Đá & Khu Tăng Xá';
    if (pz >= 100) return 'Đài Ngắm Cầu Cổ Lũy & Sông Trà Khúc';
    return 'Quảng Trường Đại Bi · Núi Thiên Mã';
  }

  return student.viewMode === 'drone'
    ? 'Flycam Toàn Cảnh 2026'
    : px >= -66.5 && px <= -57.5 && pz >= -118.5 && pz <= -108.5 && py < 3.0
      ? 'Lớp 12A08 – K43 • Dãy C (1F)'
      : px >= -11.0 && px <= -1.5 && pz >= -103.2 && pz <= -94.2 && py < 3.2
        ? 'Phòng Thí Nghiệm Hóa – Sinh (1F)'
        : px >= -11.0 && px <= -1.5 && pz >= -103.2 && pz <= -94.2 && py >= 3.2 && py < 6.8
          ? 'Phòng Tin Học VI TÍNH 1 (2F)'
          : px >= 8.5 && px <= 18.2 && pz >= -103.2 && pz <= -94.2 && py >= 3.2 && py < 6.8
            ? 'Thư Viện & Kho Sách (2F)'
            : px >= 23.8 && px <= 35.2 && pz >= -25.2 && pz <= -10.8 && py >= 6.5
              ? 'Phòng Truyền Thống 50 Năm (3F)'
              : px >= -44.2 && px <= -25.8 && pz >= -138.2 && pz <= -113.8
                ? 'Bên Trong Hội Trường (Tây Nam)'
                : px >= 49.8 && px <= 76.2 && pz >= -80.2 && pz <= -53.8
                  ? 'Bên Trong Nhà Tập Đa Năng'
                  : px >= -28.5 && px <= -21.5 && pz >= -44.5 && pz <= -20.0
                    ? 'Căn-tin Sân Trường (Mái Xanh)'
                    : px < -55 && pz < -30
                      ? 'Dãy C • Sân Nam'
                      : py > 6.5
                        ? 'Tầng 3 • Dãy Lễ Đài 2026'
                        : py > 3.0
                          ? 'Tầng 2 • Dãy Lễ Đài 2026'
                          : py > 0.65 && pz < -84 && pz > -93
                            ? 'Lễ Đài • THPT Số 1 Tư Nghĩa'
                            : py > 0.35 && pz <= -92
                              ? 'Tầng 1 • Dãy Bộ Môn 2026'
                              : px > 66 && pz < -108
                                ? 'Hồ Bơi 25m Mới'
                                : pz < -105 && px > 0
                                  ? 'Sân Bóng Cỏ Nhân Tạo'
                                  : pz > 5
                                    ? 'Đường Nguyễn Huệ (QL1A)'
                                    : 'Khuôn viên THPT Số 1 Tư Nghĩa';
}

function animate(now: number) {
  requestAnimationFrame(animate);
  const rawDt = Math.max(0.0001, (now - lastTime) / 1000);
  const dt = Math.min(0.05, rawDt);
  lastTime = now;
  elapsed += dt;

  if (tourMode && qngCityTour && qngCityRuntime) {
    const t = elapsed % qngCityTour.duration;
    const { segment, localT } = qngCityTour.getSegmentForTime(t);
    renderQngCitySegmentAt(segment, localT, t);
    return;
  }

  if (tourMode && minhDucTour && minhDucRuntime) {
    const t = elapsed % minhDucTour.duration;
    const { segment, localT } = minhDucTour.getSegmentForTime(t);
    renderMinhDucSegmentAt(segment, localT, t);
    return;
  }

  if (tourMode && cinematicTour && schoolRuntime) {
    const t = elapsed % cinematicTour.duration;
    pipeline.setGoldenHourBlend(cinematicTour.getSunsetBlend(t));
    const gateProxy = t < 6.5 ? tourGateProxyOpen : tourGateProxyFar;
    schoolRuntime.campus.update(dt, t, pipeline.nightFactor, gateProxy);
    schoolRuntime.nature.update(dt, t);
    schoolRuntime.mats.update(t);
    pipeline.update(t);
    cinematicTour.applyToCamera(t, camera);
    pipeline.render();
    return;
  }

  fpsFrames++;
  fpsAccum += rawDt;
  if (fpsAccum >= 0.5) {
    currentFps = Math.round(fpsFrames / fpsAccum);
    fpsFrames = 0;
    fpsAccum = 0;
    const fpsText = `${currentFps} FPS`;
    const isMid = currentFps >= 30 && currentFps < 50;
    const isLow = currentFps < 30;
    for (const id of ['hud-fps', 'm-hud-fps']) {
      const fpsEl = $(id);
      fpsEl.textContent = fpsText;
      fpsEl.classList.toggle('fps-mid', isMid);
      fpsEl.classList.toggle('fps-low', isLow);
    }
  }

  const activeWorld = getActiveWalkableWorld();
  if (activeWorld) {
    student.update(dt, input, activeWorld, camera);
  }
  if (activeWorldId === 'tpquangngai' && qngCityRuntime) {
    if (student.viewMode === 'drone') pipeline.setCityShadowFocus(30, 0, 60, 430);
    else pipeline.setCityShadowFocus(student.position.x, student.position.y, student.position.z, 170);
    qngCityRuntime.builder.setSunDirection(pipeline.citySunDir);
    qngCityRuntime.builder.update(dt, elapsed, pipeline.nightFactor, student.position);
    qngCityRuntime.mats.update?.(elapsed);
  } else if (activeWorldId === 'chuaminhduc' && minhDucRuntime) {
    minhDucRuntime.builder.update(dt, elapsed, pipeline.nightFactor, student.position);
    minhDucRuntime.mats.update?.(elapsed);
  } else if (schoolRuntime) {
    schoolRuntime.campus.update(dt, elapsed, pipeline.nightFactor, student.position);
    schoolRuntime.nature.update(dt, elapsed);
    schoolRuntime.mats.update(elapsed);
  }
  pipeline.update(elapsed);

  // Proximity check to active world's spots
  const spots = getActiveSpots();
  let best: CampusSpot | null = null;
  let bestD = activeWorldId === 'tpquangngai' ? 11.0 : activeWorldId === 'chuaminhduc' ? 8.5 : 5.8;
  if (student.viewMode !== 'drone') {
    for (const sp of spots) {
      const d = Math.hypot(student.position.x - sp.x, student.position.y - sp.y, student.position.z - sp.z);
      if (d < bestD) {
        bestD = d;
        best = sp;
      }
    }
  }
  nearestSpot = best;
  const prompt = $('interact-prompt');
  if (nearestSpot) {
    prompt.classList.remove('hidden');
    $('interact-label').textContent = isCompactViewport() ? nearestSpot.shortLabel : nearestSpot.title;
  } else {
    prompt.classList.add('hidden');
  }

  hudTick += dt;
  if (hudTick >= 0.08) {
    hudTick = 0;
    const floorLabel = computeFloorLabel();
    $('hud-floor').textContent = floorLabel;
    $('drawer-floor').textContent = floorLabel;
    renderMinimap();
  }

  // Map thành phố nhiều vật đổ bóng hơn nên chỉ vẽ lại bóng mỗi 2 khung hình
  cityShadowSkip = activeWorldId === 'tpquangngai' && !cityShadowSkip;
  if (!cityShadowSkip) pipeline.requestShadowUpdate();
  pipeline.render();
  if (bootFrames < 3 && (qngCityRuntime || minhDucRuntime || schoolRuntime) && ++bootFrames === 3) hideBoot();
}

// Bỏ màn hình chờ khi bản đồ đã vẽ được vài khung hình
let bootFrames = 0;
function hideBoot(): void {
  const boot = document.getElementById('boot');
  if (!boot) return;
  boot.classList.add('out');
  window.setTimeout(() => boot.remove(), 600);
}
if (tourMode) document.getElementById('boot')?.remove();

if (!tourManual) {
  requestAnimationFrame(animate);
}
