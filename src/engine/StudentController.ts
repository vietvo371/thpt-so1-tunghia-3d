import * as THREE from 'three';
import { CampusBuilder } from './CampusBuilder';

export type ViewMode = 'first_person' | 'drone';

export interface PlayerInput {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  sprint: boolean;
  joyX: number;
  joyY: number;
}

/**
 * Photorealistic Architectural Walkthrough & Aerial Flycam Controller
 * - Default: Immersive First-Person Eye-Level Camera (y = 1.68m, natural FOV, ZERO cartoon doll!)
 * - Optional: Smooth Bicycle Handlebar POV (press F) & High-Altitude Drone Orbit matching 2025 QNgTV oblique aerial!
 */
export class StudentController {
  public root = new THREE.Group();
  public position = new THREE.Vector3(0, 0.04, 18.4); // Starts on Đường Nguyễn Huệ (QL1A) framing full 4-pillar gate, all 7 flags & 92m vista!
  public yaw = 0;
  public speed = 0;
  public onBike = false;
  public viewMode: ViewMode = 'first_person';

  public lookYawOffset = 0;
  public lookPitch = 0.095;

  private fpBikeRig = new THREE.Group();
  private fpBarPivot = new THREE.Group();
  private phase = 0;
  private steerSmooth = 0;
  private droneOrbitYaw = -0.06;
  private dronePitch = 0.48;
  private camPos = new THREE.Vector3(0, 1.72, 18.4);
  private camLook = new THREE.Vector3(0, 3.8, -20);

  constructor(private scene: THREE.Scene) {
    this.buildFirstPersonBikeHandlebar();
    this.root.add(this.fpBikeRig);
    this.scene.add(this.root);
    this.syncVisibility();
  }

  /** Sleek metallic student bicycle handlebar POV (visible only when cycling mode F is toggled!) */
  private buildFirstPersonBikeHandlebar(): void {
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.16 });
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xbe123c, metalness: 0.52, roughness: 0.22 });

    this.fpBikeRig.position.set(0, 1.24, -0.58);
    this.fpBikeRig.add(this.fpBarPivot);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.44, 10), frameMat);
    stem.rotation.x = 0.28;
    stem.position.set(0, -0.22, -0.05);
    this.fpBarPivot.add(stem);

    for (const side of [-1, 1]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.4, 10), chromeMat);
      b.rotation.z = Math.PI / 2;
      b.rotation.y = side * -0.22;
      b.position.set(side * 0.18, 0.04, 0.04);

      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.14, 10), gripMat);
      grip.rotation.z = Math.PI / 2;
      grip.rotation.y = side * -0.22;
      grip.position.set(side * 0.35, 0.04, 0.08);
      this.fpBarPivot.add(b, grip);
    }

    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), chromeMat);
    bell.position.set(0.16, 0.072, 0.02);
    this.fpBarPivot.add(bell);
  }

  public setOnBike(bike: boolean): void {
    if (bike && this.position.y > 0.65) return;
    this.onBike = bike;
    this.syncVisibility();
  }

  public setViewMode(mode: ViewMode): void {
    this.viewMode = mode;
    if (mode === 'drone') {
      // Snap cleanly over QL1A framing the Main Gate at bottom across the full 2025 campus to Soccer Field, Pool & Quảng Trường!
      this.droneOrbitYaw = -0.06;
      this.dronePitch = 0.48;
    } else {
      this.lookYawOffset = 0;
      this.lookPitch = 0.02;
    }
    this.syncVisibility();
  }

  public rotateLook(dx: number, dy: number): void {
    if (this.viewMode === 'drone') {
      this.droneOrbitYaw -= dx * 0.0052;
      this.dronePitch = Math.max(0.22, Math.min(1.18, this.dronePitch + dy * 0.0042));
    } else {
      this.yaw -= dx * 0.0042;
      this.lookPitch = Math.max(-0.52, Math.min(0.65, this.lookPitch - dy * 0.0036));
    }
  }

  public teleport(x: number, y: number, z: number, yaw: number, pitch = 0.02): void {
    this.position.set(x, y, z);
    this.yaw = yaw;
    this.speed = 0;
    if (y > 0.65 && this.onBike) this.onBike = false;
    this.lookYawOffset = 0;
    this.lookPitch = pitch;
    this.viewMode = 'first_person';
    this.syncVisibility();
    this.root.position.copy(this.position);
    this.root.rotation.y = this.yaw;
  }

  private syncVisibility(): void {
    this.fpBikeRig.visible = this.viewMode === 'first_person' && this.onBike;
  }

  public update(dt: number, input: PlayerInput, campus: CampusBuilder, camera: THREE.PerspectiveCamera): void {
    const fwd = Math.max(-1, Math.min(1, (input.forward ? 1 : 0) - (input.backward ? 1 : 0) + input.joyY));
    const steer = Math.max(-1, Math.min(1, (input.left ? 1 : 0) - (input.right ? 1 : 0) - input.joyX));
    this.steerSmooth += (steer - this.steerSmooth) * Math.min(1, dt * 11);

    if (this.onBike && this.position.y > 0.65) {
      this.onBike = false;
      this.syncVisibility();
    }

    if (this.viewMode === 'drone') {
      // Allow keyboard orbiting & elevation pitching in Drone mode too!
      this.droneOrbitYaw += steer * 1.15 * dt;
      this.dronePitch = Math.max(0.2, Math.min(1.18, this.dronePitch + fwd * 0.65 * dt));

      // Orbit centered on the 2025 campus so QL1A & 4-pillar Main Gate frame cleanly at bottom all the way to Soccer Field, Pool & Quảng Trường!
      const center = new THREE.Vector3(6.0, 2.0, -62.0);
      const radius = 148;
      const desired = new THREE.Vector3(
        center.x + Math.sin(this.droneOrbitYaw) * Math.cos(this.dronePitch) * radius,
        Math.max(18, Math.sin(this.dronePitch) * radius),
        center.z + Math.cos(this.droneOrbitYaw) * Math.cos(this.dronePitch) * radius
      );
      const k = 1 - Math.exp(-dt * 6.5);
      this.camPos.lerp(desired, k);
      this.camLook.lerp(center, k);
      camera.position.copy(this.camPos);
      camera.lookAt(this.camLook);
      return;
    }

    const maxSpd = this.onBike ? (input.sprint ? 14.0 : 9.5) : input.sprint ? 7.8 : 4.6;
    const accel = this.onBike ? 18 : 28;
    if (Math.abs(fwd) > 0.05) {
      this.speed += fwd * accel * dt;
    } else {
      const drag = this.onBike ? 8 : 22;
      if (Math.abs(this.speed) < drag * dt) this.speed = 0;
      else this.speed -= Math.sign(this.speed) * drag * dt;
    }
    this.speed = Math.max(-maxSpd * 0.5, Math.min(maxSpd, this.speed));

    const turnRate = this.onBike ? 2.0 : 2.25;
    this.yaw += this.steerSmooth * turnRate * (this.speed < -0.2 ? -1 : 1) * dt;

    let nx = this.position.x - Math.sin(this.yaw) * this.speed * dt;
    let nz = this.position.z - Math.cos(this.yaw) * this.speed * dt;

    // Full 2025–2026 Campus + Đường Nguyễn Huệ (QL1A) bounds
    nx = Math.max(-76, Math.min(98, nx));
    nz = Math.max(-152, Math.min(34, nz));

    const [rx, rz] = campus.resolveCollisions(nx, this.position.y, nz, this.onBike ? 0.58 : 0.4);
    const groundY = campus.queryGroundY(rx, rz, this.position.y);

    this.position.x = rx;
    this.position.z = rz;
    this.position.y += (groundY - this.position.y) * Math.min(1, dt * 14);

    this.root.position.copy(this.position);
    this.root.rotation.y = this.yaw;

    if (Math.abs(this.speed) > 0.15) {
      this.phase += Math.abs(this.speed) * dt * (this.onBike ? 1.4 : 2.3);
    }
    if (this.onBike) {
      this.fpBarPivot.rotation.y = this.steerSmooth * 0.25;
    }

    // Crisp Eye-Level Architectural First-Person Camera!
    const eyeY = this.onBike ? 1.56 : 1.68;
    const bob = Math.abs(this.speed) > 0.35 ? Math.sin(this.phase * 2) * (this.onBike ? 0.012 : 0.024) : 0;
    const totalYaw = this.yaw + this.lookYawOffset;

    this.camPos.set(this.position.x, this.position.y + eyeY + bob, this.position.z);
    camera.position.copy(this.camPos);
    const ld = 18;
    this.camLook.set(
      this.position.x - Math.sin(totalYaw) * Math.cos(this.lookPitch) * ld,
      this.position.y + eyeY + Math.sin(this.lookPitch) * ld,
      this.position.z - Math.cos(totalYaw) * Math.cos(this.lookPitch) * ld
    );
    camera.lookAt(this.camLook);
  }
}
