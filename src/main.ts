import './style.css';
import * as THREE from 'three';
import { createMaterialBank } from './engine/PbrMaterials';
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
import { CinematicTour } from './engine/CinematicTour';
import { SchoolAudio } from './engine/SchoolAudio';
import { CAMPUS_QUIZZES, CAMPUS_SPOTS, CampusSpot, SpotGroup } from './data/campusData';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const SAVE_KEY = 'thpt_tu_nghia_1_3d_real_v2';
const QUALITY_KEY = 'thpt_tu_nghia_1_3d_quality_v1';

const urlParams = new URLSearchParams(window.location.search);
const tourMode = urlParams.get('tour') === '1' || urlParams.get('tour') === 'true';
const tourManual = tourMode && urlParams.get('manual') === '1';
const dprParam = parseFloat(urlParams.get('dpr') ?? '');
const dprOverride = Number.isFinite(dprParam) && dprParam > 0 ? dprParam : undefined;

function isCompactViewport(): boolean {
  return (
    (typeof window.matchMedia === 'function' &&
      (window.matchMedia('(pointer: coarse)').matches || window.matchMedia('(hover: none)').matches)) ||
    window.innerWidth <= 880 ||
    window.innerHeight <= 500
  );
}

function loadInitialQuality(): QualityLevel {
  if (tourMode) return 'ultra';
  const qp = urlParams.get('quality');
  if (qp === 'balanced' || qp === 'smooth' || qp === 'ultra') return qp;
  try {
    const saved = localStorage.getItem(QUALITY_KEY);
    if (saved === 'balanced' || saved === 'smooth' || saved === 'ultra') return saved;
  } catch {}
  // Auto-select smooth 60 FPS preset on phones / touch devices for zero-lag mobile deploy
  return isCompactViewport() ? 'smooth' : 'balanced';
}

interface SavedPhoto {
  id: string;
  dataUrl: string;
  time: string;
  spot: string;
}

const discoveredSpots = new Set<string>();
const answeredQuizzes = new Set<string>();
let photoTaken = false;
const photos: SavedPhoto[] = [];

const validSpotIds = new Set(CAMPUS_SPOTS.map((s) => s.id));
try {
  const raw = localStorage.getItem(SAVE_KEY);
  if (raw) {
    const d = JSON.parse(raw);
    if (Array.isArray(d.spots)) {
      d.spots.forEach((s: string) => {
        if (validSpotIds.has(s)) discoveredSpots.add(s);
      });
    }
    if (Array.isArray(d.quizzes)) d.quizzes.forEach((q: string) => answeredQuizzes.add(q));
    if (d.photoTaken) photoTaken = true;
  }
} catch {}

function persist() {
  try {
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({ spots: [...discoveredSpots], quizzes: [...answeredQuizzes], photoTaken })
    );
  } catch {}
}

// =========================================================================
// BOOT PHOTOREALISTIC 3D CAMPUS SCENE (NATURAL 46° ARCHITECTURAL LENS)
// =========================================================================
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.25, 850);

function updateCameraProjection() {
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  camera.aspect = aspect;
  if (!tourMode) {
    // Dynamically widen vertical FOV on narrow portrait phones (aspect ~0.46 -> ~64°)
    // so the full 4-pillar gate + 3rd-person student frame cleanly without horizontal cropping!
    camera.fov = aspect < 0.85 ? THREE.MathUtils.clamp(46 + (0.85 - aspect) * 46, 46, 65) : 46;
  }
  camera.updateProjectionMatrix();
}
updateCameraProjection();

const pipeline = new GraphicsPipeline($('scene-root'), scene, camera, loadInitialQuality(), dprOverride);
const mats = createMaterialBank();
const campus = new CampusBuilder(scene, mats);
const nature = new CampusNatureAndLife(scene, mats);
const student = new StudentController(scene);
const audio = new SchoolAudio();

campus.build(tourMode ? [] : CAMPUS_SPOTS, discoveredSpots);
nature.build(campus.colliders);

// Spawn standing on Đường Nguyễn Huệ (QL1A) right outside the 4-pillar gate framing student + 7 flags + 92m vista!
student.teleport(0, 0.04, 18.4, 0, 0.095);
if (tourMode) {
  student.setTourHidden(true);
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
    toast: '🚶 Góc nhìn Nhân vật 3D — Thấy rõ học sinh Tư Nghĩa 1!'
  },
  first_person: {
    icon: '👁️',
    short: 'Mắt người',
    toast: '👁️ Góc nhìn Mắt người thực tế!'
  },
  drone: {
    icon: '🚁',
    short: 'Flycam',
    toast: '🚁 Góc nhìn Flycam Toàn Cảnh Trường!'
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
  showToast(
    next === 'aodai' ? '👗 Đồng phục Áo Dài trắng THPT Tư Nghĩa 1!' : '👔 Đồng phục Áo Sơ Mi trắng học sinh!'
  );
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
// CIRCULAR CAMPUS MINIMAP (MATCHES EXACT REAL AERIAL LAYOUT!)
// =========================================================================
const miniCanvas = $<HTMLCanvasElement>('minimap-canvas');
const mctx = miniCanvas.getContext('2d')!;

function renderMinimap() {
  if (miniCanvas.offsetParent === null) return; // Skip canvas draw when hidden on mobile
  const w = miniCanvas.width;
  const h = miniCanvas.height;
  mctx.fillStyle = '#4e733b';
  mctx.fillRect(0, 0, w, h);

  const scale = 0.62;
  const cx = w * 0.5;
  const cy = h * 0.5;
  const toM = (wx: number, wz: number): [number, number] => [
    cx + (wx - student.position.x) * scale,
    cy + (wz - student.position.z) * scale
  ];
  const drawRect = (x0: number, z0: number, rw: number, rd: number, color: string) => {
    const [px, pz] = toM(x0, z0);
    mctx.fillStyle = color;
    mctx.fillRect(px, pz, rw * scale, rd * scale);
  };

  // Campus Concrete Base, South Courtyard, Front Pink-Grey Plaza & Main Grey Assembly Courtyard
  drawRect(-72, -152, 168, 128, '#a6a49d');
  drawRect(-44, -31, 88, 31, '#b5b2aa');
  drawRect(-22, -31, 44, 30, '#c6b0a6');   // Front Plaza pavers
  drawRect(-13, -90, 31, 59, '#c4c7cb');   // 2026 Grey Assembly Courtyard
  drawRect(7, -24, 11.5, 12, '#4d7c3f');   // Monument Lawn Island

  // Đường Nguyễn Huệ (QL1A 4-Lane Divided Highway)
  drawRect(-120, 7, 240, 19, '#363b42');
  drawRect(-120, 16, 240, 1.2, '#9ca3af');

  // Exact Real 2025–2026 Campus Buildings & Sports Complex!
  drawRect(-14.8, -6.95, 6.0, 5.5, '#2e7d5b');  // Guardhouse (teal roof)
  drawRect(-30, -7.5, 13, 5.0, '#6e5648');      // Front-left bike shed
  drawRect(22, -30, 13, 28, '#8ba878');         // Khu Hiệu Bộ 3F (sage roof)
  drawRect(18, -87, 10, 54, '#9b3d2c');         // Dãy A (North Wing, red roof)
  drawRect(-22, -88, 9, 55, '#a84231');         // Dãy B (South Wing, red roof)
  drawRect(-27.5, -44, 5.5, 20, '#2b6cb0');     // Blue corrugated bike awning
  drawRect(-15, -103, 37, 11, '#226152');       // Hero 3F Stage & Lab Block (teal roof)
  drawRect(-3.5, -92, 14, 5.5, '#e8c238');      // Permanent Stage (Lễ Đài)
  drawRect(31, -94, 10, 60, '#8ba878');         // 65m Nhà Xe (sage roof)
  drawRect(50, -80, 26, 26, '#75916b');         // Nhà Đa Năng (Gymnasium)
  drawRect(-66, -118, 10, 86, '#a04434');       // Dãy C (Far-South Wing)
  drawRect(-42.5, -77, 9, 18, '#c87f4e');       // Outdoor Volleyball Court
  drawRect(-44, -138, 18, 24, '#6e7f48');       // Hội Trường (Auditorium)
  drawRect(4, -146, 60, 38, '#2f8546');         // Artificial Turf Soccer Field
  drawRect(70, -142, 22, 28, '#d4b5ae');        // Pool Deck
  drawRect(73, -140.5, 16, 25, '#22b8dc');      // Real 25m NW Swimming Pool
  drawRect(73, -146.5, 16, 4, '#8ba878');       // Pool Changing Pavilion

  // Main Gate & Flagpole markers
  drawRect(-9.2, -1.2, 18.4, 2.4, '#98766e');
  drawRect(1.0, -61.5, 3.0, 3.0, '#dc2626');    // Center Flagpole

  // Spot Dots
  for (const sp of CAMPUS_SPOTS) {
    const [sx, sz] = toM(sp.x, sp.z);
    mctx.fillStyle = discoveredSpots.has(sp.id) ? '#22c55e' : '#facc15';
    mctx.beginPath();
    mctx.arc(sx, sz, 3.0, 0, Math.PI * 2);
    mctx.fill();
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
// HUD & MODALS
// =========================================================================
function syncHud() {
  const spotTxt = `${discoveredSpots.size}/${CAMPUS_SPOTS.length}`;
  const quizTxt = `${answeredQuizzes.size}/${CAMPUS_QUIZZES.length}`;

  $('q-count-spots').textContent = spotTxt;
  $('q-count-quiz').textContent = quizTxt;
  $('q-count-photo').textContent = `${photoTaken ? 1 : 0}/1`;
  $('q-chip-summary').textContent = spotTxt;
  $('btn-quest-toggle').classList.toggle('all-done', discoveredSpots.size >= CAMPUS_SPOTS.length);

  $('q-check-spots').textContent = discoveredSpots.size >= CAMPUS_SPOTS.length ? '☑' : '☐';
  $('q-check-quiz').textContent = answeredQuizzes.size >= CAMPUS_QUIZZES.length ? '☑' : '☐';
  $('q-check-photo').textContent = photoTaken ? '☑' : '☐';

  $('q-spots').classList.toggle('done', discoveredSpots.size >= CAMPUS_SPOTS.length);
  $('q-quiz').classList.toggle('done', answeredQuizzes.size >= CAMPUS_QUIZZES.length);
  $('q-photo').classList.toggle('done', photoTaken);

  $('hud-photo-count').textContent = String(photos.length);

  // Mobile drawer counters
  $('m-spot-count').textContent = spotTxt;
  $('m-quiz-count').textContent = quizTxt;
  $('m-photo-count').textContent = `${photos.length} ảnh`;

  // Mood sync
  const mi = CAMPUS_MOODS[pipeline.mood];
  $('hud-mood-icon').textContent = mi.icon;
  $('hud-clock').textContent = mi.clock;
  $('hud-mood-label').textContent = mi.label;
  $('hud-temp').textContent = mi.temp;

  // Quality sync (desktop + mobile drawer)
  const qi = QUALITY_PRESETS[pipeline.quality];
  $('hud-quality-icon').textContent = qi.icon;
  $('hud-quality-label').textContent = qi.shortLabel;
  $('btn-quality').title = `${qi.label} (${qi.desc}) — Bấm để đổi`;
  $('m-quality-icon').textContent = qi.icon;
  $('m-quality-label').textContent = `Đồ họa: ${qi.shortLabel}`;

  // View mode sync (top cycle pill + bottom-right buttons)
  const vm = VIEW_META[student.viewMode];
  $('hud-view-icon').textContent = vm.icon;
  $('hud-view-label').textContent = vm.short;
  const viewBtn = $('btn-view');
  viewBtn.textContent = vm.icon;
  viewBtn.classList.toggle('active', student.viewMode !== 'drone');
  viewBtn.title = `Đang ở: ${vm.short} — Bấm để đổi góc nhìn (V)`;
  $('btn-drone').classList.toggle('active', student.viewMode === 'drone');

  // Uniform sync (desktop + mobile drawer)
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
  const isNew = !discoveredSpots.has(sp.id);
  if (isNew) {
    discoveredSpots.add(sp.id);
    campus.markSpotDone(sp.id);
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
      <button class="btn-act amber" id="spot-ok">Tiếp tục tham quan trường</button>
    `;
    el.querySelector('#spot-ok')!.addEventListener('click', closeModal);
  });
}

let activeMapTab: 'all' | SpotGroup = 'all';

function openCampusMapModal(initialTab: 'all' | SpotGroup = activeMapTab) {
  activeMapTab = initialTab;
  const indoorCount = CAMPUS_SPOTS.filter((s) => s.group === 'indoor').length;
  const outdoorCount = CAMPUS_SPOTS.filter((s) => s.group === 'outdoor').length;

  openModal(
    `🗺️ Sơ Đồ Trường THPT Số 1 Tư Nghĩa (${CAMPUS_SPOTS.length} Điểm Thực Tế)`,
    'Chọn phòng bên trong hoặc khu vực ngoài trời để dịch chuyển tức thì!',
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
        const list = filter === 'all' ? CAMPUS_SPOTS : CAMPUS_SPOTS.filter((s) => s.group === filter);
        for (const sp of list) {
          const done = discoveredSpots.has(sp.id);
          const card = document.createElement('div');
          card.className = 'card-box';
          const badgeIcon = done ? '✅' : sp.group === 'indoor' ? '🚪' : '📍';
          card.innerHTML = `
            <div class="tag-row">
              <h3>${badgeIcon} ${sp.shortLabel}</h3>
              <span class="pill-tag ${done ? 'done' : sp.group === 'indoor' ? 'indoor' : ''}">${
                done ? 'Đã ghé' : sp.group === 'indoor' ? 'Trong phòng' : sp.category
              }</span>
            </div>
            <p>${sp.description}</p>
            <button class="btn-act ${sp.group === 'indoor' ? '' : 'amber'}">${
              sp.group === 'indoor' ? '🚪 Vào tham quan phòng' : '🚶 Đến vị trí này ngay'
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
        { key: 'all', label: `Tất cả (${CAMPUS_SPOTS.length})` },
        { key: 'indoor', label: `🚪 Bên trong phòng (${indoorCount})` },
        { key: 'outdoor', label: `🏫 Ngoài trời (${outdoorCount})` }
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
  let startIdx = CAMPUS_QUIZZES.findIndex((q) => !answeredQuizzes.has(q.id));
  if (startIdx < 0) startIdx = 0;

  const renderQ = (idx: number) => {
    const q = CAMPUS_QUIZZES[idx];
    const done = answeredQuizzes.has(q.id);
    openModal(
      `❓ Trắc Nghiệm 50 Năm THPT Số 1 Tư Nghĩa (${idx + 1}/${CAMPUS_QUIZZES.length})`,
      'Thử tài am hiểu về ngôi trường 1975 – 2025!',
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
              if (!answeredQuizzes.has(q.id)) {
                answeredQuizzes.add(q.id);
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
        nav.querySelector('#qp')!.addEventListener('click', () =>
          renderQ((idx - 1 + CAMPUS_QUIZZES.length) % CAMPUS_QUIZZES.length)
        );
        nav.querySelector('#qn')!.addEventListener('click', () => renderQ((idx + 1) % CAMPUS_QUIZZES.length));
        el.appendChild(nav);
      }
    );
  };
  renderQ(startIdx);
}

function openAlbumModal() {
  openModal(
    '🖼️ Album Ảnh Thực Tế 3D — THPT Số 1 Tư Nghĩa',
    `Đã chụp ${photos.length} tấm ảnh — tải về lưu kỷ niệm!`,
    (el) => {
      if (photos.length === 0) {
        el.innerHTML = `<div class="card-box"><p>Chưa có ảnh nào! Bấm nút <strong>📷</strong> (hoặc phím <strong>P</strong>) tại Cổng 4 trụ, Lễ Đài 2025, Hồ Bơi hay Lớp 12A08 để chụp ảnh lưu niệm nhé!</p></div>`;
        return;
      }
      const grid = document.createElement('div');
      grid.className = 'grid-2';
      for (const ph of photos) {
        const card = document.createElement('div');
        card.className = 'card-box photo-card';
        card.innerHTML = `
          <img src="${ph.dataUrl}" alt="THPT Số 1 Tư Nghĩa 3D" />
          <div class="tag-row"><strong>${ph.spot}</strong><span style="font-size:0.7rem;color:#94a3b8">${ph.time}</span></div>
          <a class="btn-act amber" style="text-align:center;text-decoration:none" href="${ph.dataUrl}" download="thpt-tunghia1-${ph.id}.png">⬇️ Tải ảnh PNG</a>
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
  // Center-crop / cover source canvas cleanly so portrait mobile photos don't stretch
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
  ctx.fillText('🏫 TRƯỜNG THPT SỐ 1 TƯ NGHĨA 3D • 12A08 – K43 • 2026', 24, out.height - 20);

  photos.unshift({
    id: String(Date.now()),
    dataUrl: out.toDataURL('image/png'),
    time: new Date().toLocaleTimeString('vi-VN'),
    spot: nearestSpot
      ? nearestSpot.shortLabel
      : student.viewMode === 'drone'
        ? 'Flycam Toàn Cảnh Trường'
        : 'Khuôn viên THPT Số 1 Tư Nghĩa'
  });

  photoTaken = true;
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

// 1) Left Virtual Joystick — exclusively captures joyPointerId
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

// 2) Canvas Camera Look — exclusively captures lookPointerId (never stolen by joystick or HUD!)
canvasEl.addEventListener('pointerdown', (e) => {
  if (e.pointerId === joyPointerId) return;
  if (lookPointerId !== null) return;
  // Ignore anything starting inside HUD buttons or modals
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
    showToast(student.onBike ? '🚴 Chế độ đạp xe dạo sân trường!' : '🚶 Chế độ đi bộ tham quan!');
  } else if (c === 'KeyT') {
    audio.playSchoolDrum();
    showToast('🥁 Tùng... tùng... tùng!', 'Tiếng trống Trường THPT Số 1 Tư Nghĩa vang vọng cả sân trường!');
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
// UI BUTTON WIRING (DESKTOP + MOBILE DRAWER)
// =========================================================================
function toggleMood() {
  audio.unlock();
  const moods: CampusMood[] = ['sunny_day', 'golden_hour', 'festival_night'];
  const next = moods[(moods.indexOf(pipeline.mood) + 1) % moods.length];
  pipeline.setMood(next);
  syncHud();
  showToast(`${CAMPUS_MOODS[next].icon} ${CAMPUS_MOODS[next].label}`);
}

function toggleQuality() {
  const order: QualityLevel[] = ['balanced', 'smooth', 'ultra'];
  const next = order[(order.indexOf(pipeline.quality) + 1) % order.length];
  pipeline.setQuality(next);
  try {
    localStorage.setItem(QUALITY_KEY, next);
  } catch {}
  syncHud();
  const qi = QUALITY_PRESETS[next];
  showToast(`${qi.icon} ${qi.label}`, qi.desc);
}

function toggleMute() {
  audio.unlock();
  audio.setMuted(!audio.muted);
  syncHud();
}

function ringSchoolDrum() {
  audio.unlock();
  audio.playSchoolDrum();
  showToast('🥁 Tùng... tùng... tùng!', 'Tiếng trống tan trường vang vọng khắp sân THPT Số 1 Tư Nghĩa!');
}

$('modal-close').addEventListener('click', closeModal);
$('modal-backdrop').addEventListener('click', (e) => {
  if (e.target === $('modal-backdrop')) closeModal();
});

$('btn-mute').addEventListener('click', toggleMute);
$('btn-mood').addEventListener('click', toggleMood);
$('btn-drum').addEventListener('click', ringSchoolDrum);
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
  showToast(student.onBike ? '🚴 Đang đạp xe quanh trường!' : '🚶 Đã xuống xe đi bộ!');
});
$('btn-clean').addEventListener('click', () => setCleanMode(true));
$('btn-show-ui').addEventListener('click', () => setCleanMode(false));
$('btn-clean-joy').addEventListener('click', () => setCleanHideJoy(!cleanHideJoy));
$('btn-quest-toggle').addEventListener('click', () => setQuestExpanded(!questExpanded));
$('btn-quality').addEventListener('click', toggleQuality);

// Mobile Drawer controls
$('btn-mobile-menu').addEventListener('click', (e) => {
  e.stopPropagation();
  setMobileDrawer(!mobileDrawerOpen);
});
$('btn-drawer-close').addEventListener('click', () => setMobileDrawer(false));
$('m-btn-uniform').addEventListener('click', () => {
  toggleUniform();
});
$('m-btn-drum').addEventListener('click', () => {
  setMobileDrawer(false);
  ringSchoolDrum();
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

const qSpotsSpan = $('q-spots').querySelector('span:nth-child(2)');
if (qSpotsSpan) {
  qSpotsSpan.innerHTML = `Check-in ${CAMPUS_SPOTS.length} góc thật của trường (<strong id="q-count-spots">0/${CAMPUS_SPOTS.length}</strong>)`;
}

setQuestExpanded(false);
setCleanHideJoy(false);
setCleanMode(cleanMode);
syncHud();

// Smoothly fade the bottom keyboard hint (7s) and mobile onboarding pill (5s)
window.setTimeout(() => {
  $('controls-tip').classList.add('faded');
}, 7000);

window.setTimeout(() => {
  dismissMobileOnboard();
}, 5200);

if (!cleanMode && !isCompactViewport()) {
  showToast('🏫 Trường THPT Số 1 Tư Nghĩa 3D', 'Bấm V đổi góc nhìn Nhân vật / Flycam, U đổi Áo dài, H ẩn giao diện!');
}

// =========================================================================
// HIDDEN URL-ONLY CINEMATIC FLYCAM DIRECTOR (?tour=1&manual=1&dpr=1)
// =========================================================================
const cinematicTour = tourMode ? new CinematicTour() : null;
const tourGateProxyOpen = new THREE.Vector3(0, 0.04, 0);
const tourGateProxyFar = new THREE.Vector3(0, 0.04, -60);

if (tourMode && cinematicTour) {
  student.setTourHidden(true);
  // Completely hide ALL HUD chrome & restore zone during tour recording
  $('hud').style.display = 'none';
  $('clean-restore-zone').style.display = 'none';

  const renderTourAt = (tSec: number) => {
    const t = Math.max(0, Math.min(cinematicTour.duration, tSec));
    const sunsetT = cinematicTour.getSunsetBlend(t);
    pipeline.setGoldenHourBlend(sunsetT);
    const gateProxy = t < 6.5 ? tourGateProxyOpen : tourGateProxyFar;
    campus.update(1 / 30, t, pipeline.nightFactor, gateProxy);
    nature.update(1 / 30, t);
    mats.update(t);
    pipeline.update(t);
    cinematicTour.applyToCamera(t, camera);
    pipeline.requestShadowUpdate();
    pipeline.render();
  };

  (window as unknown as Record<string, unknown>).__tour = {
    duration: cinematicTour.duration,
    renderAt: renderTourAt
  };

  // Pre-warm wrought-iron gate wide open & render crisp frame 0 immediately
  for (let w = 0; w < 12; w++) {
    campus.update(1 / 30, 0, 0, tourGateProxyOpen);
  }
  renderTourAt(0);
}

let hudTick = 0;
let fpsFrames = 0;
let fpsAccum = 0;
let currentFps = 60;

// Performance & student telemetry hooks for QA verification
(window as unknown as Record<string, unknown>).__perfStats = () => {
  let sceneMeshes = 0;
  scene.traverseVisible((obj) => {
    if ((obj as THREE.Mesh).isMesh) sceneMeshes++;
  });
  return {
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

function animate(now: number) {
  requestAnimationFrame(animate);
  const rawDt = Math.max(0.0001, (now - lastTime) / 1000);
  const dt = Math.min(0.05, rawDt);
  lastTime = now;
  elapsed += dt;

  if (tourMode && cinematicTour) {
    const t = elapsed % cinematicTour.duration;
    pipeline.setGoldenHourBlend(cinematicTour.getSunsetBlend(t));
    const gateProxy = t < 6.5 ? tourGateProxyOpen : tourGateProxyFar;
    campus.update(dt, t, pipeline.nightFactor, gateProxy);
    nature.update(dt, t);
    mats.update(t);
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

  student.update(dt, input, campus, camera);
  campus.update(dt, elapsed, pipeline.nightFactor, student.position);
  nature.update(dt, elapsed);
  mats.update(elapsed);
  pipeline.update(elapsed);

  // Proximity check to 8 campus memory spots (active in both 3rd-person & 1st-person)
  let best: CampusSpot | null = null;
  let bestD = 5.8;
  if (student.viewMode !== 'drone') {
    for (const sp of CAMPUS_SPOTS) {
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
    const py = student.position.y;
    const pz = student.position.z;
    const px = student.position.x;
    const floorLabel =
      student.viewMode === 'drone'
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
    $('hud-floor').textContent = floorLabel;
    $('drawer-floor').textContent = floorLabel;
    renderMinimap();
  }

  pipeline.requestShadowUpdate();
  pipeline.render();
}

if (!tourManual) {
  requestAnimationFrame(animate);
}
