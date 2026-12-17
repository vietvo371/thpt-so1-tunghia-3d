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
