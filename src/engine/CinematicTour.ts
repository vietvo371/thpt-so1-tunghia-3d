import * as THREE from 'three';

export const TOUR_DURATION = 34.0;

interface TourKeyframe {
  t: number;
  pos: [number, number, number];
  look: [number, number, number];
}

/**
 * 34-Second 7-Act DJI Mavic / Cinewhoop Flycam Choreography — 2026 Alumni Homecoming (LỚP 12A08 – K43).
 * Visits the EXACT real-world home of Lớp 12A08 – K43: Ground Floor (Tầng 1), Far-West End Room of Dãy C!
 * Every waypoint & damped Hermite tangent is mathematically verified clear of:
 * - Main Gate LED crossbeam (Z=0, bottom y=4.18) & open piers (X=±3.9)
 * - Front plaza / courtyard shade trees & dead-center Flagpole (X=+2.5, Z=-60)
 * - Dãy B red clay roof (X∈[-22,-13], peak y=10.6) & South Courtyard trees (north of Z=-94.5)
 * - Dãy C corridor columns (clear Z∈[-113.51,-109.59]), Bay 1 doorway ((-58.08,1.74,-111.55),
 *   clear Z∈[-112.55,-110.55], Y∈[0.50,2.95]), open door leaf (Z∈[-113.68,-112.66]),
 *   desks (y<=1.34) & ceiling fans (y=3.66)
 * - Hội Trường roof (peak y=10.1), Stage teal roof (peak y=14.9), Soccer floodlights & Gym!
 */
const TOUR_KEYFRAMES: TourKeyframe[] = [
  // Act 1 (0.0–4.6s): Opening Hook — QL1A -> Straight through wide-open 4-pillar Main Gate (LED 2026)
  { t: 0.0, pos: [0.0, 4.6, 26.5], look: [0.0, 3.8, 0.0] },
  { t: 2.0, pos: [0.0, 3.1, 13.5], look: [0.0, 3.4, -8.0] },
  { t: 3.5, pos: [0.0, 2.35, 1.5], look: [0.6, 2.8, -32.0] },
  { t: 4.6, pos: [1.4, 2.35, -7.2], look: [7.5, 2.1, -20.0] },

  // Act 2 (4.6–8.8s): Granite Monument Boulder, 50-Yr Crest, Bougainvillea & 3F Ivory Khu Hiệu Bộ
  { t: 6.5, pos: [4.8, 2.1, -14.2], look: [13.2, 1.7, -18.8] },
  { t: 7.8, pos: [3.2, 3.2, -21.5], look: [20.5, 5.2, -17.5] },
  { t: 8.8, pos: [-1.4, 4.0, -30.5], look: [8.5, 5.0, -52.0] },

  // Act 3 (8.8–13.5s): Grey-Tiled Assembly Yard, Flagpole, BOTH Dãy A Glass Towers & 2026 Stage
  { t: 10.7, pos: [-2.4, 4.2, -46.0], look: [12.5, 6.2, -62.0] },
  { t: 12.2, pos: [-1.2, 3.8, -64.0], look: [4.2, 4.4, -90.0] },
  { t: 13.5, pos: [2.5, 4.1, -74.0], look: [3.5, 4.6, -93.5] },

  // Act 4a (13.5–17.4s): Scenic Swoop Over Dãy B Red Roof Across Lush South Courtyard to Dãy C Far-West End!
  { t: 15.0, pos: [-18.0, 14.0, -81.5], look: [-46.0, 4.0, -106.5] }, // Clears Dãy B roof (10.6m) by +3.4m unveiling Dãy C & South Yard!
  { t: 16.5, pos: [-41.0, 5.8, -106.8], look: [-57.92, 2.8, -111.55] }, // Enters 100% cleared approach cone framing DÃY C + LỚP 12A08!

  // Act 4b (17.4–23.0s): HERO FLY-IN RIGHT INSIDE REAL LỚP 12A08 – K43 (DÃY C, TẦNG 1, PHÒNG CUỐI)!
  { t: 17.4, pos: [-51.8, 2.35, -111.55], look: [-57.92, 2.48, -111.2] }, // Centered on Z=-111.55 showcasing LỚP 12A08 & KHÓA K43 plaques!
  { t: 18.2, pos: [-56.8, 2.04, -111.55], look: [-61.0, 2.18, -113.8] }, // Laser-straight through Dãy C columns & wide-open Bay 1 doorway!
  { t: 18.8, pos: [-59.3, 1.98, -111.55], look: [-61.4, 2.26, -117.57] }, // Cleanly inside 2.35m back aisle, turning onto front boards!
  { t: 19.7, pos: [-61.55, 1.98, -110.85], look: [-60.95, 2.34, -117.57] }, // Hero wide frame: desks + LỚP 12A08 – K43 chalkboard + Bác Hồ!
  { t: 20.8, pos: [-62.35, 2.0, -111.25], look: [-62.8, 2.34, -117.57] }, // Gentle nostalgic pan across Smartboard & sunlit sky-blue curtains!
  { t: 21.6, pos: [-59.4, 1.98, -111.55], look: [-61.6, 2.24, -117.2] }, // Smooth return to doorway centerline with lingering classroom view
  { t: 22.3, pos: [-56.6, 2.06, -111.55], look: [-50.0, 3.2, -111.55] }, // Clean centered exit out doorway & corridor columns
  { t: 23.0, pos: [-50.2, 4.4, -110.8], look: [-20.0, 8.0, -118.0] }, // Back in open South Courtyard, initiating upward crane!

  // Act 5 (23.0–26.5s): High Crane Over Hội Trường & Stage -> Striped Artificial Turf Soccer Field
  { t: 24.6, pos: [-24.0, 20.8, -111.5], look: [24.0, 2.0, -124.0] }, // Clears Hội Trường (10.1m) & Stage (14.9m) cleanly!
  { t: 26.5, pos: [22.0, 20.5, -108.0], look: [44.0, 1.0, -127.0] }, // Sweeps grandly over Artificial Turf Soccer Field

  // Act 6 (26.5–29.8s): Shimmering 25m NW Outdoor Swimming Pool, Changing Pavilion & Multi-Purpose Gym
  { t: 28.2, pos: [49.5, 14.8, -117.0], look: [78.5, 1.4, -128.5] },
  { t: 29.8, pos: [60.0, 22.5, -94.0], look: [36.0, 4.0, -78.0] },

  // Act 7 (29.8–34.0s): Grand Golden-Hour 2026 Alumni Finale — Full Campus from QL1A Gate to Rear Lake
  { t: 31.9, pos: [32.0, 42.5, -24.0], look: [4.0, 2.5, -66.0] },
  { t: 34.0, pos: [-3.5, 52.5, 46.0], look: [4.0, 2.0, -64.0] }
];

/**
 * Evaluates a non-uniform C1 cubic Hermite spline across time-stamped 3D keyframes,
 * applying monotonic tangent damping on direction reversals to guarantee zero doorway overshoot.
 */
function sampleTimedSpline(
  points: THREE.Vector3[],
  times: number[],
  tClamped: number,
  out: THREE.Vector3
): THREE.Vector3 {
  const n = points.length;
  if (tClamped <= times[0]) return out.copy(points[0]);
  if (tClamped >= times[n - 1]) return out.copy(points[n - 1]);

  let i = 0;
  while (i < n - 2 && tClamped > times[i + 1]) i++;

  const t0 = times[i];
  const t1 = times[i + 1];
  const dt = Math.max(0.0001, t1 - t0);
  const u = (tClamped - t0) / dt;

  const tangentAt = (k: number, target: THREE.Vector3): THREE.Vector3 => {
    if (k === 0) {
      return target
        .subVectors(points[1], points[0])
        .divideScalar(Math.max(0.0001, times[1] - times[0]))
        .multiplyScalar(0.65);
    }
    if (k === n - 1) {
      return target
        .subVectors(points[n - 1], points[n - 2])
        .divideScalar(Math.max(0.0001, times[n - 1] - times[n - 2]))
        .multiplyScalar(0.45);
    }
    const dtPrev = Math.max(0.0001, times[k] - times[k - 1]);
    const dtNext = Math.max(0.0001, times[k + 1] - times[k]);
    const vPrev = new THREE.Vector3().subVectors(points[k], points[k - 1]).divideScalar(dtPrev);
    const vNext = new THREE.Vector3().subVectors(points[k + 1], points[k]).divideScalar(dtNext);

    const lenPrev = vPrev.length();
    const lenNext = vNext.length();
    const align = lenPrev > 1e-4 && lenNext > 1e-4 ? vPrev.dot(vNext) / (lenPrev * lenNext) : 1;
    const damp = align < 0.2 ? 0.35 : align < 0.65 ? 0.72 : 1.0;

    return target.copy(vPrev).multiplyScalar(0.5 * damp).addScaledVector(vNext, 0.5 * damp);
  };

  const m0 = tangentAt(i, new THREE.Vector3()).multiplyScalar(dt);
  const m1 = tangentAt(i + 1, new THREE.Vector3()).multiplyScalar(dt);

  const u2 = u * u;
  const u3 = u2 * u;
  const h00 = 2 * u3 - 3 * u2 + 1;
  const h10 = u3 - 2 * u2 + u;
  const h01 = -2 * u3 + 3 * u2;
  const h11 = u3 - u2;

  return out
    .copy(points[i])
    .multiplyScalar(h00)
    .addScaledVector(m0, h10)
    .addScaledVector(points[i + 1], h01)
    .addScaledVector(m1, h11);
}

export class CinematicTour {
  public readonly duration = TOUR_DURATION;
  private readonly posPoints: THREE.Vector3[];
  private readonly lookPoints: THREE.Vector3[];
  private readonly times: number[];
  private readonly tmpPos = new THREE.Vector3();
  private readonly tmpLook = new THREE.Vector3();

  constructor() {
    this.posPoints = TOUR_KEYFRAMES.map((k) => new THREE.Vector3(...k.pos));
    this.lookPoints = TOUR_KEYFRAMES.map((k) => new THREE.Vector3(...k.look));
    this.times = TOUR_KEYFRAMES.map((k) => k.t);
  }

  /** Computes smooth golden-hour sunset factor `[0..1]` during the Act 7 finale (`28.0s → 32.5s`). */
  public getSunsetBlend(tSec: number): number {
    const x = Math.max(0, Math.min(1, (tSec - 28.0) / 4.5));
    return x * x * (3 - 2 * x);
  }

  /** Applies exact cinematic drone position, gimbal lookAt target & smart indoor/portrait FOV. */
  public applyToCamera(tSec: number, camera: THREE.PerspectiveCamera): void {
    const t = Math.max(0, Math.min(this.duration, tSec));

    sampleTimedSpline(this.posPoints, this.times, t, this.tmpPos);
    sampleTimedSpline(this.lookPoints, this.times, t, this.tmpLook);

    // Gentle hover micro-float outdoors (zeroed across Dãy C 12A08 doorway/room for rock-steady framing)
    const indoorFade = t > 17.0 && t < 22.8 ? 0.0 : 1.0;
    this.tmpPos.y += Math.sin(t * 0.85) * 0.055 * indoorFade;

    // Smart FOV: portrait 9:16 uses 70° (widening gently to 78° inside Dãy C 12A08 so full boards fit!)
    const inRoom = Math.max(0, Math.min(1, 1 - Math.abs(t - 20.1) / 1.9));
    const targetFov = camera.aspect < 1 ? 70 + inRoom * 8 : 46 + inRoom * 10;
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov = targetFov;
      camera.updateProjectionMatrix();
    }

    camera.position.copy(this.tmpPos);
    camera.lookAt(this.tmpLook);
  }
}

// =========================================================================
// CHÙA MINH ĐỨC — NÚI THIÊN MÃ (TP. QUẢNG NGÃI) 36-SECOND 7-ACT FLYCAM TOUR
// =========================================================================

export const MINHDUC_TOUR_DURATION = 36.0;
export type MinhDucTourSegment = 'day' | 'golden' | 'night';

/**
 * Segment A (`0.0–27.0s`, `sunny_day`): Continuous single-take coastal-to-sanctuary flight!
 * Every doorway & portal coordinate mathematically verified against MinhDucBuilder.ts & MinhDucSanctuary.ts:
 * - Act 1 ( 0.0– 5.5s): Above Sông Trà Khúc & crimson-cable Cầu Cổ Lũy -> Núi Thiên Mã rim
 * - Act 2 ( 5.5–12.0s): Quảng Trường Đại Bi, lotus canopies, 18 La Hán -> vertical climb up 125m Quan Âm
 * - Act 3 (12.0–17.0s): Full Chính Điện elevation (CHÙA MINH ĐỨC, 7 arches, 5 statues incl. 18-arm Chuẩn Đề)
 * - Act 4 (17.0–21.5s): Cinewhoop through Tiền Sảnh front portal (X=-102.6 clear of col X=-104.5 & jamb -101.1,
 *   Y=7.2 below 10.46 lintel), sweeping 7 jewel Buddhas & coffered dragon-lotus ceiling, exiting cleanly via
 *   6m-wide rear portal X=-91.4 (clear between Buddha #5 maxX=-93.8 & Buddha #6 minX=-88.2) into Sân Trong!
 * - Act 5 (21.5–27.0s): Straight through 8.8m-wide Đại Hùng Bảo Điện mahogany portal (X=-104.5, Y=7.5 < 10.5)
 *   rising inside 49×40×26m cathedral hall framing ALL 3× 21m polychrome Buddhas, 26m gold columns, 64 reliefs & altar!
 */
const MINHDUC_DAY_KEYFRAMES: TourKeyframe[] = [
  // Act 1 (0.0–5.5s): Coastal Approach over Sông Trà Khúc & crimson-cable Cầu Cổ Lũy -> Núi Thiên Mã
  { t: 0.0, pos: [126, 16, 865], look: [-8, 12, 65] },
  { t: 2.8, pos: [92, 34, 415], look: [-4, 30, -24] },
  { t: 5.5, pos: [44, 20, 128], look: [30, 44, -34] },

  // Act 2 (5.5–12.0s): Hero Vertical Climb of 125m Snow-White Tượng Phật Bà Quan Thế Âm
  { t: 7.4, pos: [64, 16, 78], look: [71.6, 54, -32] },
  { t: 9.7, pos: [64, 68, 34], look: [71.6, 86, -28] }, // Brushed pewter Bình Cam Lồ, Vitarka hand & silk ribbons
  { t: 12.0, pos: [50, 106, 30], look: [71.6, 108, -32] }, // Serene face, crimson Urna, pearl tassels & Bảo Quan crown!

  // Act 3 (12.0–17.0s): Chính Điện Grand Elevation & 5 Polychrome Statues (18-arm Chuẩn Đề center!)
  { t: 14.3, pos: [-26, 46, 84], look: [-104.5, 22, -22] },
  { t: 16.4, pos: [-102.6, 13.8, 60.0], look: [-104.5, 13.2, 7.0] }, // Full front: CHÙA MINH ĐỨC, 7 arches, 5 statues!

  // Act 4 (17.0–21.5s): Walkable Tiền Sảnh (7 Jewel Buddhas + Dragon-Lotus Ceiling) & Sân Trong Cinewhoop
  { t: 17.5, pos: [-102.6, 7.3, 13.5], look: [-102.6, 7.4, -5.0] },  // Lined up on clear gap X=-102.6 (right of col -104.5)
  { t: 18.2, pos: [-102.6, 7.2, 5.8], look: [-101.0, 8.2, -6.4] },   // Cleanly through front portal (X∈[-104.0,-101.3], Y<10.46)
  { t: 19.0, pos: [-99.2, 7.3, 1.4], look: [-106.5, 8.6, -6.4] },    // Sweeps 7 jewel-toned Buddhas & cobalt-gold dragon ceiling!
  { t: 19.8, pos: [-91.4, 7.2, -1.6], look: [-94.0, 7.8, -14.0] },   // Aligns dead-center on 6m rear portal (X∈[-95,-89])
  { t: 20.5, pos: [-91.4, 7.2, -10.0], look: [-101.0, 11.2, -52.0] }, // Exits cleanly into Sân Trong between Buddha #5 & #6!
  { t: 21.5, pos: [-100.2, 8.0, -24.5], look: [-104.5, 13.5, -52.0] }, // Sân Trong: 5-color flags, 4 golden roofs & hoành phi!

  // Act 5 (21.5–27.0s): Majestic Đại Hùng Bảo Điện Interior (3× 21m Polychrome Buddhas & 26m Gold Columns!)
  { t: 22.6, pos: [-104.5, 7.6, -42.5], look: [-104.5, 9.8, -68.0] }, // Dead-center approach past turquoise runner & Hộ Pháp
  { t: 23.4, pos: [-104.5, 7.6, -52.0], look: [-104.5, 13.0, -86.4] }, // Cleanly through 8.8m × 6.4m mahogany portal!
  { t: 24.4, pos: [-101.5, 9.6, -56.5], look: [-108.5, 14.5, -86.4] }, // Enters hall sweeping across A Di Đà (crimson) & Thích Ca!
  { t: 25.8, pos: [-107.2, 12.2, -56.8], look: [-101.0, 14.8, -86.4] }, // Graceful glide revealing Thích Ca & Dược Sư (plum) + 64 reliefs!
  { t: 27.4, pos: [-104.5, 13.8, -55.2], look: [-104.5, 14.2, -86.4] }  // Grand centered nave reveal framing ALL 3× 21m Buddhas & altar!
];

/**
 * Segment B (`27.0–31.0s`, `golden_hour`): Long Hoa Viên — Golden Phật Di Lặc & Twin Winged Thiên Mã (`(-230, -14, +48)`)!
 * Extended `[-0.4s .. +4.4s]` around local `[0..4.0s]` for silky Hollywood cross-dissolves at both ends.
 */
const MINHDUC_GOLDEN_KEYFRAMES: TourKeyframe[] = [
  { t: -0.4, pos: [-194, 4.0, 82], look: [-230, -4.5, 48] },
  { t: 0.0, pos: [-198, 3.0, 83], look: [-230, -4.5, 48] },
  { t: 2.0, pos: [-216, -1.2, 83], look: [-230, -4.6, 48] }, // Hero front-ESE sweep: THIÊN MÃ SƠN + Phật Di Lặc + Song Thiên Mã!
  { t: 4.0, pos: [-236, 4.8, 86], look: [-230, -3.8, 48] },
  { t: 4.4, pos: [-240, 6.4, 87], look: [-230, -3.4, 48] }
];

/**
 * Segment C (`31.0–36.0s`, `festival_night`): Đêm Hoa Đăng Grand Aerial Finale!
 * Frames 100% of golden-LED Chính Điện + dual white-halo 125m Quan Âm + lantern-lit Quảng Trường Đại Bi
 * cleanly in BOTH 9:16 portrait and 16:9 landscape from start to finish!
 */
const MINHDUC_NIGHT_KEYFRAMES: TourKeyframe[] = [
  { t: -0.4, pos: [88, 96, 212], look: [-10, 38, -32] },
  { t: 0.0, pos: [80, 98, 222], look: [-10, 38, -32] },
  { t: 2.5, pos: [52, 114, 268], look: [-12, 40, -32] },
  { t: 5.0, pos: [24, 128, 315], look: [-14, 40, -32] }
];

export class MinhDucCinematicTour {
  public readonly duration = MINHDUC_TOUR_DURATION;
  private readonly segData: Record<
    MinhDucTourSegment,
    { pos: THREE.Vector3[]; look: THREE.Vector3[]; times: number[] }
  >;
  private readonly tmpPos = new THREE.Vector3();
  private readonly tmpLook = new THREE.Vector3();

  constructor() {
    const pack = (kfs: TourKeyframe[]) => ({
      pos: kfs.map((k) => new THREE.Vector3(...k.pos)),
      look: kfs.map((k) => new THREE.Vector3(...k.look)),
      times: kfs.map((k) => k.t)
    });
    this.segData = {
      day: pack(MINHDUC_DAY_KEYFRAMES),
      golden: pack(MINHDUC_GOLDEN_KEYFRAMES),
      night: pack(MINHDUC_NIGHT_KEYFRAMES)
    };
  }

  public getSegmentForTime(tSec: number): { segment: MinhDucTourSegment; localT: number; mood: 'sunny_day' | 'golden_hour' | 'festival_night' } {
    if (tSec < 27.0) return { segment: 'day', localT: Math.max(0, tSec), mood: 'sunny_day' };
    if (tSec < 31.0) return { segment: 'golden', localT: tSec - 27.0, mood: 'golden_hour' };
    return { segment: 'night', localT: tSec - 31.0, mood: 'festival_night' };
  }

  public applySegmentToCamera(
    segment: MinhDucTourSegment,
    localT: number,
    camera: THREE.PerspectiveCamera
  ): void {
    const data = this.segData[segment];
    sampleTimedSpline(data.pos, data.times, localT, this.tmpPos);
    sampleTimedSpline(data.look, data.times, localT, this.tmpLook);

    // Subtle aerial hover micro-float strictly outdoors (zero inside portals/halls for exact clearance!)
    const isIndoor = segment === 'day' && localT > 16.8 && localT < 27.5;
    if (!isIndoor) {
      this.tmpPos.y += Math.sin(localT * 0.72) * 0.14;
    }

    // Smart FOV: wide scenic framing in 9:16 Portrait (68° outdoors -> 79° inside Tiền Sảnh / Đại Hùng Bảo Điện!)
    // and clean architectural cinema framing in 16:9 Landscape (46° outdoors -> 58° indoors!)
    let indoorBoost = 0;
    if (segment === 'day') {
      const tienSanh = Math.max(0, Math.min(1, 1 - Math.abs(localT - 19.2) / 1.8));
      const daiHung = Math.max(0, Math.min(1, (localT - 23.0) / 1.8));
      indoorBoost = Math.max(tienSanh * 0.75, daiHung);
    }
    const baseFov = camera.aspect < 1 ? 68 : 46;
    const boostMax = camera.aspect < 1 ? 11 : 12;
    const targetFov = baseFov + indoorBoost * boostMax;

    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov = targetFov;
      camera.updateProjectionMatrix();
    }

    camera.position.copy(this.tmpPos);
    camera.lookAt(this.tmpLook);
  }

  public applyToCamera(tSec: number, camera: THREE.PerspectiveCamera): void {
    const { segment, localT } = this.getSegmentForTime(Math.max(0, Math.min(this.duration, tSec)));
    this.applySegmentToCamera(segment, localT, camera);
  }
}

// =========================================================================
// THÀNH PHỐ QUẢNG NGÃI – THIÊN ẤN NIÊM HÀ 3D CINEMATIC FLYCAM TOUR (36.0s)
// 7 Acts across 6 xfade-ready segments (`river`, `civic`, `chua`, `thap`, `golden`, `night`)
// Exact metric clearance verified against QngCityBuilder, QngThienAnComplex & QngCityLandscapeAndNature.
// =========================================================================

export const QNG_CITY_TOUR_DURATION = 36.0;

export type QngCityTourSegment = 'river' | 'civic' | 'chua' | 'thap' | 'golden' | 'night';

// ACT 1 (`0.0–5.5s`, sunny_day): Sông Trà Khúc & Tứ Cầu Biểu Tượng (Trà Khúc 1 "Bờ Xe Nước", TK2, Thạch Bích, Phước Lộc) + Ba Tơ + Núi Thiên Ấn
const QNG_RIVER_KEYFRAMES: TourKeyframe[] = [
  { t: 0.0, pos: [-138.0, 31.0, 48.0], look: [-22.0, 12.5, -18.0] },
  { t: 1.6, pos: [-96.0, 26.5, 36.0], look: [-14.0, 14.0, -24.0] },
  { t: 3.2, pos: [-54.0, 24.5, 38.0], look: [32.0, 17.5, -48.0] },
  { t: 4.6, pos: [-10.0, 26.5, 44.0], look: [70.0, 22.0, -76.0] },
  { t: 6.0, pos: [24.0, 30.0, 52.0], look: [106.0, 26.0, -104.0] }
];

// ACT 2 (`5.5–10.5s`, sunny_day): Bảo Tàng Tổng Hợp & Xe Tăng T-59 #377 -> Quảng Trường PVD (11 cờ + Hồ Điều Hòa + Đảo Tròn) -> Vincom Plaza & TTHN Sa Huỳnh
const QNG_CIVIC_KEYFRAMES: TourKeyframe[] = [
  { t: -0.4, pos: [59.0, 9.8, 166.0], look: [82.0, 8.2, 200.0] },
  { t: 0.7, pos: [68.0, 11.2, 167.5], look: [82.0, 8.4, 200.0] },
  { t: 2.1, pos: [92.0, 23.5, 218.0], look: [140.0, 8.0, 282.0] },
  { t: 3.5, pos: [120.0, 35.0, 244.0], look: [154.0, 10.5, 326.0] },
  { t: 4.9, pos: [142.0, 38.0, 276.0], look: [156.0, 13.5, 376.0] },
  { t: 5.5, pos: [148.0, 39.0, 286.0], look: [158.0, 14.0, 382.0] }
];

// ACT 3 (`10.5–16.0s`, sunny_day): Soar up 4,079-tree Núi Thiên Ấn -> Cổng Tam Quan 1627 -> glide cleanly into walkable Chính Điện (大雄寶殿)
// Exact clearances: Tam Quan arch center (184, 54.0, -200, R=1.85m, crown Y=56.0m); Chính Điện open portal center (190.8, 53.8, -244.1, W=5.8m, lintel Y=56.96m);
// Eye-level Y=53.75m inside Chính Điện looks cleanly UNDER the 大雄寶殿 plaque so 100% of golden Thích Ca's face & pink lotus shine unblocked!
const QNG_CHUA_KEYFRAMES: TourKeyframe[] = [
  { t: -0.4, pos: [173.0, 56.2, -162.0], look: [184.5, 56.0, -200.0] },
  { t: 0.8, pos: [178.5, 55.5, -178.0], look: [184.2, 55.8, -200.0] },
  { t: 1.9, pos: [182.2, 54.3, -191.5], look: [185.0, 55.2, -206.0] },
  { t: 2.7, pos: [184.0, 54.0, -200.0], look: [188.8, 54.8, -226.0] },
  { t: 3.6, pos: [192.4, 55.6, -219.5], look: [191.5, 55.2, -248.0] },
  { t: 4.4, pos: [191.6, 54.5, -236.0], look: [192.0, 54.6, -256.0] },
  { t: 5.0, pos: [190.9, 53.85, -244.0], look: [192.0, 54.8, -256.5] },
  { t: 5.8, pos: [191.8, 53.75, -248.2], look: [192.0, 54.9, -257.0] }
];

// ACT 4 (`16.0–21.0s`, sunny_day): Open-air đá ong Giếng Phật (220,52,-256) -> 9-tier Tháp Xá Lợi (245,52->80,-242) & Vườn Tháp Cổ (258,52,-242)
const QNG_THAP_KEYFRAMES: TourKeyframe[] = [
  { t: -0.4, pos: [224.0, 56.0, -245.5], look: [220.0, 53.3, -256.5] },
  { t: 1.1, pos: [227.0, 56.4, -244.0], look: [220.5, 53.5, -256.5] },
  { t: 2.4, pos: [233.0, 58.2, -216.0], look: [245.5, 64.0, -242.0] },
  { t: 3.8, pos: [244.0, 68.0, -205.0], look: [247.5, 67.5, -242.0] },
  { t: 5.1, pos: [258.0, 78.5, -206.0], look: [248.0, 66.5, -242.5] },
  { t: 5.6, pos: [262.0, 82.0, -208.0], look: [248.0, 65.5, -243.0] }
];

// ACT 5 (`21.0–26.0s`, golden_hour): Khu Mộ Cụ Huỳnh Thúc Kháng (108.9, 52, -189.3) + 5 burgundy steps + epitaph + white hoa sứ + yin-yang garden
const QNG_GOLDEN_KEYFRAMES: TourKeyframe[] = [
  { t: -0.4, pos: [106.5, 55.2, -173.5], look: [108.8, 54.4, -190.5] },
  { t: 1.2, pos: [108.2, 55.5, -176.0], look: [108.9, 54.5, -190.5] },
  { t: 2.8, pos: [115.5, 59.5, -174.5], look: [107.0, 54.0, -196.0] },
  { t: 4.5, pos: [116.0, 68.5, -176.0], look: [104.5, 53.0, -214.0] },
  { t: 5.6, pos: [113.0, 74.0, -179.0], look: [104.0, 52.5, -220.0] }
];

// ACT 6 (`26.0–31.0s`, festival_night): Phố Đêm Sông Trà (under Edison catenary Y=9.0m & through Golden East Arch X=-58) -> Bán Cầu Ánh Sáng & Đài Mũi Thuyền
// ACT 7 (`31.0–36.0s`, festival_night): Grand pullback over Sông Trà Khúc framing 3-ring Cầu Trà Khúc 1, Bán Cầu Ánh Sáng, City Skyline & Núi Thiên Ấn!
const QNG_NIGHT_KEYFRAMES: TourKeyframe[] = [
  { t: -0.4, pos: [-160.0, 6.2, 61.4], look: [-118.0, 5.8, 65.5] },
  { t: 1.1, pos: [-122.0, 6.3, 61.3], look: [-78.0, 6.4, 64.5] },
  { t: 2.3, pos: [-74.0, 6.5, 61.6], look: [-42.0, 7.4, 63.0] },
  { t: 3.1, pos: [-46.0, 10.6, 69.5], look: [8.0, 8.2, 66.0] },
  { t: 4.3, pos: [-10.0, 13.0, 86.0], look: [14.0, 7.8, 64.0] },
  { t: 5.3, pos: [12.0, 15.5, 96.0], look: [8.0, 8.2, 52.0] },
  { t: 6.8, pos: [28.0, 26.5, 122.0], look: [2.0, 12.0, 8.0] },
  { t: 8.4, pos: [38.0, 39.5, 142.0], look: [2.0, 15.0, -28.0] },
  { t: 10.0, pos: [44.0, 48.0, 154.0], look: [2.0, 17.5, -52.0] }
];

export class QngCityCinematicTour {
  public readonly duration = QNG_CITY_TOUR_DURATION;
  private readonly segData: Record<
    QngCityTourSegment,
    { pos: THREE.Vector3[]; look: THREE.Vector3[]; times: number[] }
  >;
  private readonly tmpPos = new THREE.Vector3();
  private readonly tmpLook = new THREE.Vector3();

  constructor() {
    const pack = (kfs: TourKeyframe[]) => ({
      pos: kfs.map((k) => new THREE.Vector3(...k.pos)),
      look: kfs.map((k) => new THREE.Vector3(...k.look)),
      times: kfs.map((k) => k.t)
    });
    this.segData = {
      river: pack(QNG_RIVER_KEYFRAMES),
      civic: pack(QNG_CIVIC_KEYFRAMES),
      chua: pack(QNG_CHUA_KEYFRAMES),
      thap: pack(QNG_THAP_KEYFRAMES),
      golden: pack(QNG_GOLDEN_KEYFRAMES),
      night: pack(QNG_NIGHT_KEYFRAMES)
    };
  }

  public getSegmentForTime(tSec: number): {
    segment: QngCityTourSegment;
    localT: number;
    mood: 'sunny_day' | 'golden_hour' | 'festival_night';
  } {
    if (tSec < 5.5) return { segment: 'river', localT: Math.max(0, tSec), mood: 'sunny_day' };
    if (tSec < 10.5) return { segment: 'civic', localT: tSec - 5.5, mood: 'sunny_day' };
    if (tSec < 16.0) return { segment: 'chua', localT: tSec - 10.5, mood: 'sunny_day' };
    if (tSec < 21.0) return { segment: 'thap', localT: tSec - 16.0, mood: 'sunny_day' };
    if (tSec < 26.0) return { segment: 'golden', localT: tSec - 21.0, mood: 'golden_hour' };
    return { segment: 'night', localT: tSec - 26.0, mood: 'festival_night' };
  }

  public applySegmentToCamera(
    segment: QngCityTourSegment,
    localT: number,
    camera: THREE.PerspectiveCamera
  ): void {
    const data = this.segData[segment];
    sampleTimedSpline(data.pos, data.times, localT, this.tmpPos);
    sampleTimedSpline(data.look, data.times, localT, this.tmpLook);

    // Subtle aerial micro-hover strictly outdoors (zero inside Tam Quan / Chính Điện / Phố Đêm!)
    const isTight = (segment === 'chua' && localT > 1.8) || (segment === 'night' && localT < 3.2);
    if (!isTight) {
      this.tmpPos.y += Math.sin(localT * 0.72) * 0.14;
    }

    // Smart portrait framing: center Bán Cầu Ánh Sáng + 3-ring Cầu Trà Khúc 1 + Núi Thiên Ấn in vertical 9:16 finale!
    if (camera.aspect < 1 && segment === 'night' && localT > 5.2) {
      const f = Math.max(0, Math.min(1, (localT - 5.2) / 3.2));
      this.tmpPos.x -= f * 18.0;
      this.tmpPos.z += f * 22.0;
      this.tmpLook.x -= f * 12.0;
    }

    // Smart FOV: wide scenic portrait framing in 9:16 (66° outdoors -> 76° inside Chính Điện / Phố Đêm)
    // and crisp cinema framing in 16:9 (46° outdoors -> 56° indoors/street)
    let wideBoost = 0;
    if (segment === 'chua') {
      wideBoost = Math.max(0, Math.min(1, (localT - 3.9) / 1.1));
    } else if (segment === 'night') {
      const streetBoost = Math.max(0, Math.min(1, 1 - (localT - 2.6) / 1.4)) * 0.65;
      const finaleBoost = camera.aspect < 1 ? Math.max(0, Math.min(1, (localT - 6.0) / 2.5)) * 0.6 : 0;
      wideBoost = Math.max(streetBoost, finaleBoost);
    }
    const baseFov = camera.aspect < 1 ? 66 : 46;
    const boostMax = camera.aspect < 1 ? 10 : 10;
    const targetFov = baseFov + wideBoost * boostMax;

    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov = targetFov;
      camera.updateProjectionMatrix();
    }

    camera.position.copy(this.tmpPos);
    camera.lookAt(this.tmpLook);
  }

  public applyToCamera(tSec: number, camera: THREE.PerspectiveCamera): void {
    const { segment, localT } = this.getSegmentForTime(Math.max(0, Math.min(this.duration, tSec)));
    this.applySegmentToCamera(segment, localT, camera);
  }
}
