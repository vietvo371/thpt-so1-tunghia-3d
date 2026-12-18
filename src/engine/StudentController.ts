import * as THREE from 'three';
import type { DroneOrbitConfig, IndoorRoomProfile, WalkableWorld } from './WorldTypes';

export type ViewMode = 'third_person' | 'first_person' | 'drone';
export type UniformStyle = 'shirt' | 'aodai';

export interface PlayerInput {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  sprint: boolean;
  joyX: number;
  joyY: number;
}

function wrapAngle(a: number): number {
  let r = (a + Math.PI) % (Math.PI * 2);
  if (r < 0) r += Math.PI * 2;
  return r - Math.PI;
}

/** Creates a tiny crisp THPT Số 1 Tư Nghĩa crimson-gold chest badge texture */
function makeSchoolBadgeMaterial(): THREE.MeshStandardMaterial {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(0, 0, 64, 64);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 56, 56);
  ctx.fillStyle = '#fef08a';
  ctx.font = '900 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TN1', 32, 33);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 });
}

/**
 * 3rd-Person Vietnamese High-School Student Avatar, Camera-Relative Touch/WASD
 * Movement & Bulletproof Anti-Clip Walkthrough + Aerial Flycam Controller.
 *
 * - Default `'third_person'`: Proportionate THPT Số 1 Tư Nghĩa student avatar
 *   (`'shirt'` white shirt + navy trousers + backpack OR `'aodai'` flowing white Áo Dài + long hair),
 *   plus 3D student bicycle when `onBike = true` and ray-marched anti-clip trailing camera.
 * - `'first_person'`: Eye-level architectural walkthrough (+ handlebar POV when cycling).
 * - `'drone'`: High-altitude oblique 2025–2026 Flycam overview.
 */
export class StudentController {
  public root = new THREE.Group();
  public position = new THREE.Vector3(0, 0.04, 18.4);
  public yaw = 0;
  public cameraYaw = 0;
  public speed = 0;
  public onBike = false;
  public viewMode: ViewMode = 'third_person';
  public uniform: UniformStyle = 'shirt';

  public lookYawOffset = 0;
  public lookPitch = 0.085;

  private tourHidden = false;
  private velX = 0;
  private velZ = 0;
  private phase = 0;
  private idleTime = 0;
  private steerSmooth = 0;
  private wheelSpin = 0;
  private droneOrbitYaw = -0.06;
  private dronePitch = 0.48;
  private droneInitNeeded = true;
  private activeMaxBikeY = 0.65;

  private camPos = new THREE.Vector3(0, 1.56, 23.15);
  private camLook = new THREE.Vector3(0, 2.86, 3.4);
  private camSnapped = false;
  private currentCamDist = 4.75;

  // 3rd-Person Student Avatar Rig
  private avatarGroup = new THREE.Group();
  private pelvisGroup = new THREE.Group();
  private torsoGroup = new THREE.Group();
  private headGroup = new THREE.Group();
  private leftLegPivot = new THREE.Group();
  private rightLegPivot = new THREE.Group();
  private leftKneePivot = new THREE.Group();
  private rightKneePivot = new THREE.Group();
  private leftArmPivot = new THREE.Group();
  private rightArmPivot = new THREE.Group();
  private leftForearmPivot = new THREE.Group();
  private rightForearmPivot = new THREE.Group();

  // Uniform-specific groups & materials
  private shirtCollarGroup = new THREE.Group();
  private aoDaiCollarGroup = new THREE.Group();
  private aoDaiFrontPivot = new THREE.Group();
  private aoDaiBackPivot = new THREE.Group();
  private backpackGroup = new THREE.Group();
  private shortHairGroup = new THREE.Group();
  private longHairGroup = new THREE.Group();
  private longHairTailPivot = new THREE.Group();
  private longSleeveMeshes: THREE.Mesh[] = [];
  private trouserMeshes: THREE.Mesh[] = [];
  private trouserNavyMat!: THREE.MeshStandardMaterial;
  private aoDaiTrouserMat!: THREE.MeshStandardMaterial;

  // 3rd-Person Student Bicycle & 1st-Person Handlebar Rig
  private bikeGroup = new THREE.Group();
  private bikeFrontWheel = new THREE.Group();
  private bikeRearWheel = new THREE.Group();
  private bikeSteerPivot = new THREE.Group();
  private fpBikeRig = new THREE.Group();
  private fpBarPivot = new THREE.Group();

  constructor(private scene: THREE.Scene) {
    this.buildStudentAvatar();
    this.buildThirdPersonBicycle();
    this.buildFirstPersonBikeHandlebar();
    this.root.add(this.avatarGroup, this.bikeGroup, this.fpBikeRig);
    this.scene.add(this.root);
    this.applyUniformStyle();
    this.syncVisibility();
  }

  // =========================================================================
  // 1. SLEEK, PROPORTIONATE 3D VIETNAMESE HIGH-SCHOOL STUDENT AVATAR (1.66m)
  // =========================================================================
  private buildStudentAvatar(): void {
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c7a5, roughness: 0.62, metalness: 0.02 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x161414, roughness: 0.42, metalness: 0.08 });
    const shirtWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72, metalness: 0.02 });
    const aoDaiSilkMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.48,
      metalness: 0.03,
      side: THREE.DoubleSide
    });
    this.trouserNavyMat = new THREE.MeshStandardMaterial({ color: 0x1a2744, roughness: 0.78, metalness: 0.03 });
    this.aoDaiTrouserMat = new THREE.MeshStandardMaterial({ color: 0xfafcff, roughness: 0.56, metalness: 0.02 });
    const beltMat = new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.52, metalness: 0.2 });
    const shoeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.58 });
    const shoeAccentMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78 });
    const bagBodyMat = new THREE.MeshStandardMaterial({ color: 0x1f2d47, roughness: 0.78, metalness: 0.05 });
    const bagPocketMat = new THREE.MeshStandardMaterial({ color: 0x2c3e60, roughness: 0.72 });
    const bagStrapMat = new THREE.MeshStandardMaterial({ color: 0x161d2b, roughness: 0.82 });
    const badgeMat = makeSchoolBadgeMaterial();

    const makePart = (
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      x: number,
      y: number,
      z: number,
      castShadow = true,
      noGTAO = false
    ): THREE.Mesh => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = castShadow;
      m.receiveShadow = true;
      if (noGTAO) m.userData.noGTAO = true;
      return m;
    };

    // Pelvis / Hips root (y = 0.87m so sneaker soles touch y = 0.00!)
    this.pelvisGroup.position.set(0, 0.87, 0);
    this.avatarGroup.add(this.pelvisGroup);

    const hips = makePart(new THREE.CylinderGeometry(0.114, 0.126, 0.14, 14), this.trouserNavyMat, 0, 0.01, 0, true, false);
    hips.scale.set(1.16, 1, 0.74);
    this.pelvisGroup.add(hips);
    this.trouserMeshes.push(hips);

    // Belt (shown in shirt mode)
    const belt = makePart(new THREE.CylinderGeometry(0.118, 0.118, 0.032, 14), beltMat, 0, 0.075, 0, false, true);
    belt.scale.set(1.15, 1, 0.74);
    this.shirtCollarGroup.add(belt);

    // --- TORSO GROUP ---
    this.torsoGroup.position.set(0, 0.07, 0);
    this.pelvisGroup.add(this.torsoGroup);

    // Sculpted tapered shirt torso
    const chest = makePart(new THREE.CylinderGeometry(0.136, 0.11, 0.42, 16), shirtWhiteMat, 0, 0.22, 0, true, false);
    chest.scale.set(1.18, 1, 0.74);
    this.torsoGroup.add(chest);

    // Smooth rounded shoulder bridge
    const shoulders = makePart(new THREE.CapsuleGeometry(0.064, 0.24, 6, 12), shirtWhiteMat, 0, 0.39, 0, true, false);
    shoulders.rotation.z = Math.PI / 2;
    shoulders.scale.set(1, 1, 0.88);
    this.torsoGroup.add(shoulders);

    // Subtle school chest badge on left front chest (-Z is forward!)
    const badge = makePart(new THREE.PlaneGeometry(0.052, 0.052), badgeMat, -0.072, 0.31, -0.101, false, true);
    badge.rotation.y = Math.PI; // face -Z (forward)
    this.torsoGroup.add(badge);

    // Shirt folded V-collar + subtle front button placket (shirt mode)
    this.torsoGroup.add(this.shirtCollarGroup);
    for (const s of [-1, 1]) {
      const lapel = makePart(new THREE.BoxGeometry(0.058, 0.036, 0.048), shirtWhiteMat, s * 0.038, 0.435, -0.055, false, true);
      lapel.rotation.z = -s * 0.32;
      lapel.rotation.y = s * 0.25;
      this.shirtCollarGroup.add(lapel);
    }
    const placket = makePart(new THREE.BoxGeometry(0.022, 0.38, 0.012), new THREE.MeshStandardMaterial({ color: 0xe8edf3, roughness: 0.78 }), 0, 0.22, -0.098, false, true);
    this.shirtCollarGroup.add(placket);

    // Mandarin standing collar + graceful flowing front & back white Áo Dài panels (`aodai` mode!)
    this.torsoGroup.add(this.aoDaiCollarGroup);
    const mandarinCollar = makePart(new THREE.CylinderGeometry(0.054, 0.059, 0.058, 14), aoDaiSilkMat, 0, 0.455, 0, false, true);
    this.aoDaiCollarGroup.add(mandarinCollar);

    const makeAoDaiPanelGeo = (): THREE.BufferGeometry => {
      const geo = new THREE.PlaneGeometry(0.28, 0.64, 4, 8);
      const pos = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const t = 0.5 - y / 0.64; // 0 at waist, 1 at hem
        // Gracefully flare outward toward bottom hem with gentle curved silk wrap
        const flare = 1 + t * 0.34;
        const curveZ = -Math.pow(x / 0.16, 2) * 0.024 * (1 - t * 0.35);
        pos.setXYZ(i, x * flare, y - 0.32, curveZ);
      }
      geo.computeVertexNormals();
      return geo;
    };
    const panelGeo = makeAoDaiPanelGeo();

    this.aoDaiFrontPivot.position.set(0, 0.02, -0.095);
    const frontPanel = makePart(panelGeo, aoDaiSilkMat, 0, 0, 0, true, true);
    frontPanel.rotation.y = Math.PI;
    this.aoDaiFrontPivot.add(frontPanel);
    this.aoDaiCollarGroup.add(this.aoDaiFrontPivot);

    this.aoDaiBackPivot.position.set(0, 0.02, 0.095);
    const backPanel = makePart(panelGeo.clone(), aoDaiSilkMat, 0, 0, 0, true, true);
    this.aoDaiBackPivot.add(backPanel);
    this.aoDaiCollarGroup.add(this.aoDaiBackPivot);

    // Realistic contoured school backpack (shown in shirt mode!)
    this.torsoGroup.add(this.backpackGroup);
    const bagMain = makePart(new THREE.BoxGeometry(0.25, 0.33, 0.125), bagBodyMat, 0, 0.23, 0.145, true, false);
    const bagTop = makePart(new THREE.CylinderGeometry(0.062, 0.062, 0.245, 10), bagBodyMat, 0, 0.39, 0.145, false, true);
    bagTop.rotation.z = Math.PI / 2;
    const bagPocket = makePart(new THREE.BoxGeometry(0.21, 0.15, 0.045), bagPocketMat, 0, 0.155, 0.215, false, true);
    const bagZip = makePart(new THREE.BoxGeometry(0.19, 0.014, 0.015), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.7, roughness: 0.3 }), 0, 0.215, 0.238, false, true);
    this.backpackGroup.add(bagMain, bagTop, bagPocket, bagZip);
    for (const s of [-1, 1]) {
      const strap = makePart(new THREE.TorusGeometry(0.115, 0.017, 6, 14, Math.PI * 1.15), bagStrapMat, s * 0.105, 0.29, 0.01, false, true);
      strap.rotation.y = Math.PI / 2;
      strap.rotation.z = -0.25;
      this.backpackGroup.add(strap);
    }

    // --- HEAD, NECK & HAIRSTYLES ---
    this.headGroup.position.set(0, 0.45, 0);
    this.torsoGroup.add(this.headGroup);

    const neck = makePart(new THREE.CylinderGeometry(0.043, 0.049, 0.095, 12), skinMat, 0, 0.04, 0, false, true);
    const skull = makePart(new THREE.SphereGeometry(0.106, 18, 14), skinMat, 0, 0.165, 0, true, false);
    skull.scale.set(0.93, 1.07, 0.97);
    this.headGroup.add(neck, skull);

    // Subtle ears & expressive dark eyes facing -Z
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1c1816, roughness: 0.22 });
    for (const s of [-1, 1]) {
      const ear = makePart(new THREE.SphereGeometry(0.02, 8, 6), skinMat, s * 0.098, 0.16, 0.008, false, true);
      ear.scale.set(0.5, 1.2, 0.75);
      const eye = makePart(new THREE.SphereGeometry(0.011, 8, 6), eyeMat, s * 0.036, 0.172, -0.096, false, true);
      const brow = makePart(new THREE.BoxGeometry(0.028, 0.006, 0.008), hairMat, s * 0.036, 0.194, -0.097, false, true);
      this.headGroup.add(ear, eye, brow);
    }

    // Hairstyle 1: Neat Short Student Hair (`shirt` mode)
    this.headGroup.add(this.shortHairGroup);
    const shortCap = makePart(new THREE.SphereGeometry(0.112, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat, 0, 0.174, 0.006, true, true);
    shortCap.scale.set(0.95, 1.08, 1.0);
    const backHair = makePart(new THREE.SphereGeometry(0.106, 14, 10), hairMat, 0, 0.152, 0.028, false, true);
    backHair.scale.set(0.92, 0.92, 0.82);
    const fringe = makePart(new THREE.BoxGeometry(0.155, 0.042, 0.048), hairMat, 0, 0.232, -0.075, false, true);
    fringe.rotation.x = 0.22;
    this.shortHairGroup.add(shortCap, backHair, fringe);

    // Hairstyle 2: Graceful Long Silky Black Hair (`aodai` mode)
    this.headGroup.add(this.longHairGroup);
    const longCap = makePart(new THREE.SphereGeometry(0.114, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.66), hairMat, 0, 0.174, 0.005, true, true);
    longCap.scale.set(0.97, 1.1, 1.03);
    const longBackHair = makePart(new THREE.SphereGeometry(0.11, 16, 12), hairMat, 0, 0.155, 0.026, false, true);
    longBackHair.scale.set(0.95, 0.96, 0.88);
    this.longHairGroup.add(longCap, longBackHair);
    for (const s of [-1, 1]) {
      const sideLock = makePart(new THREE.CapsuleGeometry(0.022, 0.16, 6, 8), hairMat, s * 0.084, 0.105, 0.01, false, true);
      const bang = makePart(new THREE.BoxGeometry(0.072, 0.04, 0.036), hairMat, s * 0.042, 0.23, -0.078, false, true);
      bang.rotation.x = 0.22;
      bang.rotation.z = -s * 0.22;
      this.longHairGroup.add(sideLock, bang);
    }
    this.longHairTailPivot.position.set(0, 0.155, 0.068);
    const hairCascade = makePart(new THREE.CylinderGeometry(0.088, 0.056, 0.34, 14), hairMat, 0, -0.17, 0.022, true, true);
    hairCascade.scale.set(1.12, 1, 0.42);
    const hairTip = makePart(new THREE.SphereGeometry(0.056, 12, 8), hairMat, 0, -0.34, 0.022, false, true);
    hairTip.scale.set(1.12, 0.85, 0.42);
    this.longHairTailPivot.add(hairCascade, hairTip);
    this.longHairGroup.add(this.longHairTailPivot);

    // --- ARTICULATED ARMS (Short sleeve in shirt mode, slim full white sleeve in aodai mode!) ---
    const buildArm = (side: -1 | 1, armPivot: THREE.Group, forearmPivot: THREE.Group) => {
      armPivot.position.set(side * 0.18, 0.375, 0);
      this.torsoGroup.add(armPivot);

      // Smooth rounded shoulder joint cap (eliminates flat cylinder lip)
      const shoulderCap = makePart(new THREE.SphereGeometry(0.046, 10, 8), shirtWhiteMat, 0, 0.005, 0, false, true);
      // Short upper sleeve
      const upperSleeve = makePart(new THREE.CylinderGeometry(0.044, 0.04, 0.17, 10), shirtWhiteMat, 0, -0.075, 0, true, false);
      // Bare lower upper-arm (in shirt mode)
      const upperArmSkin = makePart(new THREE.CylinderGeometry(0.036, 0.033, 0.12, 10), skinMat, 0, -0.19, 0, false, true);
      armPivot.add(shoulderCap, upperSleeve, upperArmSkin);

      // Long white silk sleeve overlay (visible in aodai mode!)
      const longUpperSleeve = makePart(new THREE.CylinderGeometry(0.042, 0.036, 0.25, 10), aoDaiSilkMat, 0, -0.13, 0, true, true);
      armPivot.add(longUpperSleeve);
      this.longSleeveMeshes.push(longUpperSleeve);

      forearmPivot.position.set(0, -0.255, 0);
      armPivot.add(forearmPivot);

      const forearmSkin = makePart(new THREE.CylinderGeometry(0.033, 0.026, 0.23, 10), skinMat, 0, -0.11, 0, false, true);
      const longForearmSleeve = makePart(new THREE.CylinderGeometry(0.036, 0.03, 0.21, 10), aoDaiSilkMat, 0, -0.10, 0, false, true);
      this.longSleeveMeshes.push(longForearmSleeve);
      const hand = makePart(new THREE.SphereGeometry(0.03, 10, 8), skinMat, 0, -0.24, 0, false, true);
      hand.scale.set(0.85, 1.15, 0.72);
      forearmPivot.add(forearmSkin, longForearmSleeve, hand);
    };
    buildArm(-1, this.leftArmPivot, this.leftForearmPivot);
    buildArm(1, this.rightArmPivot, this.rightForearmPivot);

    // --- ARTICULATED LEGS & SNEAKERS (soles touch y = 0.00!) ---
    const buildLeg = (side: -1 | 1, legPivot: THREE.Group, kneePivot: THREE.Group) => {
      legPivot.position.set(side * 0.086, -0.04, 0);
      this.pelvisGroup.add(legPivot);

      const thigh = makePart(new THREE.CylinderGeometry(0.068, 0.056, 0.41, 12), this.trouserNavyMat, 0, -0.2, 0, true, false);
      legPivot.add(thigh);
      this.trouserMeshes.push(thigh);

      kneePivot.position.set(0, -0.4, 0);
      legPivot.add(kneePivot);

      const shin = makePart(new THREE.CylinderGeometry(0.055, 0.048, 0.39, 12), this.trouserNavyMat, 0, -0.19, 0, true, false);
      kneePivot.add(shin);
      this.trouserMeshes.push(shin);

      // Sculpted sporty white sneaker (bottom sits cleanly at -0.43 below knee -> 0.87 - 0.04 - 0.40 - 0.43 = 0.00!)
      const shoeUpper = makePart(new THREE.BoxGeometry(0.086, 0.064, 0.21), shoeWhiteMat, 0, -0.395, -0.042, true, true);
      const shoeSole = makePart(new THREE.BoxGeometry(0.09, 0.022, 0.22), shoeAccentMat, 0, -0.422, -0.042, false, true);
      const shoeToe = makePart(new THREE.SphereGeometry(0.043, 10, 8), shoeWhiteMat, 0, -0.395, -0.135, false, true);
      shoeToe.scale.set(1, 0.72, 1.05);
      kneePivot.add(shoeUpper, shoeSole, shoeToe);
    };
    buildLeg(-1, this.leftLegPivot, this.leftKneePivot);
    buildLeg(1, this.rightLegPivot, this.rightKneePivot);
  }

  // =========================================================================
  // 2. REALISTIC 3D VIETNAMESE STUDENT BICYCLE (3RD-PERSON & DRONE MODE)
  // =========================================================================
  private buildThirdPersonBicycle(): void {
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xbe123c, metalness: 0.55, roughness: 0.24 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.16 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x1c1f24, roughness: 0.88 });
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x22262e, roughness: 0.76 });
    const basketMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.45, roughness: 0.45 });

    const buildWheel = (group: THREE.Group) => {
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.028, 10, 24), tireMat);
      tire.rotation.y = Math.PI / 2;
      tire.castShadow = true;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.012, 6, 24), chromeMat);
      rim.rotation.y = Math.PI / 2;
      rim.userData.noGTAO = true;
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.08, 10), chromeMat);
      hub.rotation.z = Math.PI / 2;
      hub.userData.noGTAO = true;
      group.add(tire, rim, hub);
      for (let i = 0; i < 6; i++) {
        const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.58, 4), chromeMat);
        spoke.rotation.x = (i / 6) * Math.PI;
        spoke.userData.noGTAO = true;
        group.add(spoke);
      }
    };

    const addTube = (p1: THREE.Vector3, p2: THREE.Vector3, r: number, mat: THREE.Material, parent: THREE.Object3D = this.bikeGroup) => {
      const dir = new THREE.Vector3().subVectors(p2, p1);
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, dir.length(), 8), mat);
      mesh.position.lerpVectors(p1, p2, 0.5);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      mesh.castShadow = true;
      mesh.userData.noGTAO = true;
      parent.add(mesh);
    };

    this.bikeRearWheel.position.set(0, 0.34, 0.54);
    buildWheel(this.bikeRearWheel);
    this.bikeGroup.add(this.bikeRearWheel);

    // Steering assembly (front fork + wheel + handlebar + student front basket!)
    this.bikeSteerPivot.position.set(0, 0.78, -0.42);
    this.bikeGroup.add(this.bikeSteerPivot);

    this.bikeFrontWheel.position.set(0, -0.44, -0.16);
    buildWheel(this.bikeFrontWheel);
    this.bikeSteerPivot.add(this.bikeFrontWheel);

    // Front fork blades
    for (const s of [-0.042, 0.042]) {
      addTube(new THREE.Vector3(s, 0.02, 0), new THREE.Vector3(s, -0.44, -0.16), 0.015, frameMat, this.bikeSteerPivot);
    }
    // Stem + swept chrome handlebars + black grips
    addTube(new THREE.Vector3(0, 0.0, 0), new THREE.Vector3(0, 0.25, 0.06), 0.018, chromeMat, this.bikeSteerPivot);
    for (const s of [-1, 1]) {
      addTube(new THREE.Vector3(0, 0.25, 0.06), new THREE.Vector3(s * 0.24, 0.27, 0.14), 0.013, chromeMat, this.bikeSteerPivot);
      addTube(new THREE.Vector3(s * 0.2, 0.266, 0.125), new THREE.Vector3(s * 0.29, 0.275, 0.165), 0.02, seatMat, this.bikeSteerPivot);
    }
    // Classic Vietnamese front wire basket
    const basket = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.22), basketMat);
    basket.position.set(0, 0.12, -0.14);
    basket.castShadow = true;
    basket.userData.noGTAO = true;
    this.bikeSteerPivot.add(basket);

    // Main bicycle frame tubes (bottom bracket at y=0.33, z=0.05; seat tube to y=0.84, z=0.22; head tube at y=0.78, z=-0.42)
    const bb = new THREE.Vector3(0, 0.33, 0.05);
    const seatTop = new THREE.Vector3(0, 0.84, 0.22);
    const headTop = new THREE.Vector3(0, 0.82, -0.42);
    const headBot = new THREE.Vector3(0, 0.64, -0.46);

    addTube(bb, seatTop, 0.02, frameMat);
    addTube(bb, headBot, 0.021, frameMat);
    addTube(new THREE.Vector3(0, 0.58, 0.14), headTop, 0.016, frameMat);
    addTube(headBot, headTop, 0.022, frameMat);
    for (const s of [-0.045, 0.045]) {
      addTube(new THREE.Vector3(s, 0.33, 0.05), new THREE.Vector3(s, 0.34, 0.54), 0.013, frameMat);
      addTube(new THREE.Vector3(s * 0.5, 0.78, 0.2), new THREE.Vector3(s, 0.34, 0.54), 0.012, frameMat);
    }
    // Saddle + rear rack
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.25), seatMat);
    saddle.position.set(0, 0.89, 0.24);
    saddle.userData.noGTAO = true;
    const rack = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.025, 0.34), chromeMat);
    rack.position.set(0, 0.72, 0.54);
    rack.userData.noGTAO = true;
    this.bikeGroup.add(saddle, rack);
  }

  /** Sleek metallic student bicycle handlebar POV (visible only in first_person when onBike = true!) */
  private buildFirstPersonBikeHandlebar(): void {
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.16 });
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xbe123c, metalness: 0.52, roughness: 0.22 });

    this.fpBikeRig.position.set(0, 1.24, -0.58);
    this.fpBikeRig.add(this.fpBarPivot);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.44, 10), frameMat);
    stem.rotation.x = 0.28;
    stem.position.set(0, -0.22, -0.05);
    stem.userData.noGTAO = true;
    this.fpBarPivot.add(stem);

    for (const side of [-1, 1]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.4, 10), chromeMat);
      b.rotation.z = Math.PI / 2;
      b.rotation.y = side * -0.22;
      b.position.set(side * 0.18, 0.04, 0.04);
      b.userData.noGTAO = true;

      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.14, 10), gripMat);
      grip.rotation.z = Math.PI / 2;
      grip.rotation.y = side * -0.22;
      grip.position.set(side * 0.35, 0.04, 0.08);
      grip.userData.noGTAO = true;
      this.fpBarPivot.add(b, grip);
    }

    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), chromeMat);
    bell.position.set(0.16, 0.072, 0.02);
    bell.userData.noGTAO = true;
    this.fpBarPivot.add(bell);
  }

  // =========================================================================
  // 3. PUBLIC MODE, UNIFORM, LOOK & TELEPORT CONTROLS
  // =========================================================================
  private applyUniformStyle(): void {
    const isAoDai = this.uniform === 'aodai';
    this.shirtCollarGroup.visible = !isAoDai;
    this.backpackGroup.visible = !isAoDai;
    this.shortHairGroup.visible = !isAoDai;

    this.aoDaiCollarGroup.visible = isAoDai;
    this.longHairGroup.visible = isAoDai;
    for (const s of this.longSleeveMeshes) s.visible = isAoDai;

    const legMat = isAoDai ? this.aoDaiTrouserMat : this.trouserNavyMat;
    for (const m of this.trouserMeshes) m.material = legMat;
  }

  public setUniform(style: UniformStyle): void {
    this.uniform = style;
    this.applyUniformStyle();
  }

  public setOnBike(bike: boolean): void {
    if (bike && this.position.y > this.activeMaxBikeY) return;
    this.onBike = bike;
    this.syncVisibility();
  }

  public setViewMode(mode: ViewMode): void {
    const prev = this.viewMode;
    this.viewMode = mode;
    if (mode === 'drone') {
      this.droneInitNeeded = true;
    } else if (mode === 'first_person') {
      this.yaw = this.cameraYaw;
      this.lookYawOffset = 0;
      if (prev === 'drone') this.lookPitch = 0.03;
    } else {
      // third_person
      this.lookYawOffset = 0;
      if (prev === 'drone') {
        this.cameraYaw = this.yaw;
        this.lookPitch = 0.06;
        this.camSnapped = false;
      }
    }
    this.syncVisibility();
  }

  public setTourHidden(hidden: boolean): void {
    this.tourHidden = hidden;
    this.syncVisibility();
  }

  public rotateLook(dx: number, dy: number): void {
    if (this.viewMode === 'drone') {
      this.droneOrbitYaw -= dx * 0.0052;
      this.dronePitch = Math.max(0.22, Math.min(1.18, this.dronePitch + dy * 0.0042));
    } else if (this.viewMode === 'third_person') {
      this.cameraYaw -= dx * 0.0046;
      this.lookPitch = Math.max(-0.34, Math.min(0.42, this.lookPitch - dy * 0.0036));
    } else {
      this.cameraYaw -= dx * 0.0044;
      this.yaw = this.cameraYaw;
      this.lookPitch = Math.max(-0.52, Math.min(0.65, this.lookPitch - dy * 0.0036));
    }
  }

  public teleport(x: number, y: number, z: number, yaw: number, pitch = 0.04): void {
    this.position.set(x, y, z);
    this.yaw = yaw;
    this.cameraYaw = yaw;
    this.speed = 0;
    this.velX = 0;
    this.velZ = 0;
    if (y > this.activeMaxBikeY && this.onBike) this.onBike = false;
    this.lookYawOffset = 0;
    this.lookPitch = pitch;
    if (this.viewMode === 'drone') {
      this.viewMode = 'third_person';
    }
    this.camSnapped = false;
    this.syncVisibility();
    this.root.position.copy(this.position);
    this.root.rotation.y = this.yaw;
  }

  private syncVisibility(): void {
    if (this.tourHidden) {
      this.root.visible = false;
      return;
    }
    this.root.visible = true;
    const showThirdPerson = this.viewMode === 'third_person' || this.viewMode === 'drone';
    this.avatarGroup.visible = showThirdPerson;
    this.bikeGroup.visible = showThirdPerson && this.onBike;
    this.fpBikeRig.visible = this.viewMode === 'first_person' && this.onBike;
  }

  // =========================================================================
  // 4. BULLETPROOF RAY-MARCHED ANTI-CLIP CAMERA & 7-ROOM INDOOR CEILING CLAMP
  // =========================================================================
  private getIndoorRoomProfile(pos: THREE.Vector3): IndoorRoomProfile {
    // 1. Dãy C Lớp 12A08 – K43 (`X ∈ [-66.5, -55.2], Z ∈ [-118.6, -108.5]`, ceiling ~3.64m above floor)
    if (pos.x <= -55.2 && pos.x >= -66.5 && pos.z <= -108.5 && pos.z >= -118.6 && pos.y < 3.4) {
      return { indoors: true, maxCamY: pos.y + 2.35, targetDist: 2.6, shoulderOffset: 0.52, hideThreshold: 1.42, camLift: 0.38 };
    }
    // 2–4. Stage Block 1F/2F/3F (`Phòng Thí Nghiệm`, `VI TÍNH 1`, `Thư Viện`, & corridors: ceiling ~3.55m above floor)
    if (pos.x >= -15.5 && pos.x <= 22.5 && pos.z <= -91.6 && pos.z >= -103.5) {
      return { indoors: true, maxCamY: pos.y + 2.35, targetDist: 2.65, shoulderOffset: 0.52, hideThreshold: 1.42, camLift: 0.38 };
    }
    // 5. 3F Khu Hiệu Bộ `Phòng Truyền Thống 50 Năm` & 3F corridor (`X ∈ [21.8, 35.2], Z ∈ [-30.2, -2.0], y >= 6.4`, ceiling 11.45m)
    if (pos.x >= 21.8 && pos.x <= 35.2 && pos.z <= -2.0 && pos.z >= -30.2 && pos.y >= 6.4) {
      return { indoors: true, maxCamY: Math.min(10.65, pos.y + 2.35), targetDist: 2.75, shoulderOffset: 0.5, hideThreshold: 1.42, camLift: 0.38 };
    }
    // 6. SW `Hội Trường` Auditorium (`X ∈ [-44.2, -25.8], Z ∈ [-138.2, -113.8]`, ceiling 6.20m)
    if (pos.x >= -44.2 && pos.x <= -25.8 && pos.z <= -113.8 && pos.z >= -138.2 && pos.y < 5.6) {
      return { indoors: true, maxCamY: 5.45, targetDist: 3.85, shoulderOffset: 0.36, hideThreshold: 1.15, camLift: 0.46 };
    }
    // 7. NW `Nhà Tập Đa Năng` Multi-Purpose Gym (`X ∈ [49.8, 76.2], Z ∈ [-80.2, -53.8]`, truss ceiling 9.0m)
    if (pos.x >= 49.8 && pos.x <= 76.2 && pos.z <= -53.8 && pos.z >= -80.2 && pos.y < 8.5) {
      return { indoors: true, maxCamY: 8.2, targetDist: 4.35, shoulderOffset: 0.0, hideThreshold: 0.95, camLift: 0.5 };
    }
    // Outdoors
    return {
      indoors: false,
      maxCamY: Infinity,
      targetDist: this.onBike ? 5.25 : 4.75,
      shoulderOffset: 0,
      hideThreshold: 0.85,
      camLift: this.onBike ? 0.58 : 0.52
    };
  }

  private resolveCameraAntiClip(
    anchor: THREE.Vector3,
    desired: THREE.Vector3,
    world: WalkableWorld
  ): THREE.Vector3 {
    const marginXZ = 0.28;
    const marginY = 0.16;
    const steps = 18;
    let safeT = 1.0;

    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const sx = anchor.x + (desired.x - anchor.x) * t;
      const sy = anchor.y + (desired.y - anchor.y) * t;
      const sz = anchor.z + (desired.z - anchor.z) * t;

      let hit = false;
      for (const b of world.colliders) {
        if (
          sx >= b.minX - marginXZ &&
          sx <= b.maxX + marginXZ &&
          sz >= b.minZ - marginXZ &&
          sz <= b.maxZ + marginXZ &&
          sy >= b.minY - marginY &&
          sy <= b.maxY + marginY
        ) {
          hit = true;
          break;
        }
      }
      if (hit) {
        safeT = Math.max(0.14, (i - 1) / steps);
        break;
      }
    }

    return new THREE.Vector3(
      anchor.x + (desired.x - anchor.x) * safeT,
      anchor.y + (desired.y - anchor.y) * safeT,
      anchor.z + (desired.z - anchor.z) * safeT
    );
  }

  // =========================================================================
  // 5. CHARACTER WALK / CYCLE ANIMATION
  // =========================================================================
  private updateAvatarPose(dt: number, moveSpeed: number, maxSpd: number): void {
    this.idleTime += dt;
    const normSpd = Math.min(1.2, moveSpeed / Math.max(0.1, maxSpd));

    if (this.onBike) {
      // Seated athletic cycling posture!
      this.pelvisGroup.position.y = 0.96;
      this.pelvisGroup.position.z = 0.22;
      this.pelvisGroup.rotation.z = -this.steerSmooth * 0.08;
      this.torsoGroup.rotation.x = -0.26; // lean gently forward toward handlebars

      this.wheelSpin += moveSpeed * dt / 0.32;
      this.bikeFrontWheel.rotation.x = -this.wheelSpin;
      this.bikeRearWheel.rotation.x = -this.wheelSpin;
      this.bikeSteerPivot.rotation.y = this.steerSmooth * 0.34;

      // Pedaling legs
      const pL = this.wheelSpin * 0.65;
      const pR = pL + Math.PI;
      this.leftLegPivot.rotation.x = 0.68 + Math.sin(pL) * 0.34;
      this.leftKneePivot.rotation.x = -0.92 + Math.cos(pL) * 0.34;
      this.rightLegPivot.rotation.x = 0.68 + Math.sin(pR) * 0.34;
      this.rightKneePivot.rotation.x = -0.92 + Math.cos(pR) * 0.34;

      // Hands gripping swept handlebars
      this.leftArmPivot.rotation.x = 0.86;
      this.leftArmPivot.rotation.z = -0.14;
      this.leftForearmPivot.rotation.x = 0.28;
      this.rightArmPivot.rotation.x = 0.86;
      this.rightArmPivot.rotation.z = 0.14;
      this.rightForearmPivot.rotation.x = 0.28;

      // Flowing Áo Dài flaps & long hair trailing in breeze
      const breeze = 0.08 + normSpd * 0.22;
      this.aoDaiFrontPivot.rotation.x = 0.58 + Math.sin(this.idleTime * 5) * 0.04;
      this.aoDaiBackPivot.rotation.x = 0.28 + breeze + Math.sin(this.idleTime * 6.5) * 0.05;
      this.longHairTailPivot.rotation.x = 0.2 + breeze * 0.85;
      return;
    }

    // Standing / Walking / Jogging posture
    this.pelvisGroup.position.z = 0;
    const isMoving = moveSpeed > 0.15;
    if (isMoving) {
      this.phase += moveSpeed * dt * 2.25;
    }

    const swing = isMoving ? Math.sin(this.phase) * (0.48 + normSpd * 0.24) : 0;
    const bob = isMoving ? Math.abs(Math.cos(this.phase)) * (0.032 + normSpd * 0.018) : Math.sin(this.idleTime * 2.0) * 0.006;

    this.pelvisGroup.position.y = 0.87 + bob;
    this.pelvisGroup.rotation.z = isMoving ? Math.sin(this.phase) * 0.035 : 0;
    this.torsoGroup.rotation.x = isMoving ? -0.05 - normSpd * 0.06 : 0;
    this.torsoGroup.rotation.y = isMoving ? -Math.sin(this.phase) * 0.06 : 0;

    // Articulated leg stride + realistic trailing knee bend
    this.leftLegPivot.rotation.x = swing;
    this.rightLegPivot.rotation.x = -swing;
    this.leftKneePivot.rotation.x = isMoving ? -Math.max(0, -Math.cos(this.phase)) * (0.55 + normSpd * 0.25) : 0;
    this.rightKneePivot.rotation.x = isMoving ? -Math.max(0, Math.cos(this.phase)) * (0.55 + normSpd * 0.25) : 0;

    // Natural opposite-phase arm swing
    this.leftArmPivot.rotation.x = -swing * 0.72;
    this.rightArmPivot.rotation.x = swing * 0.72;
    this.leftArmPivot.rotation.z = 0.06;
    this.rightArmPivot.rotation.z = -0.06;
    this.leftForearmPivot.rotation.x = isMoving ? Math.max(0.08, -swing * 0.45 + 0.18) : 0.08;
    this.rightForearmPivot.rotation.x = isMoving ? Math.max(0.08, swing * 0.45 + 0.18) : 0.08;

    // Gentle breathing / walking sway on Áo Dài flaps & long silky hair
    const softWind = Math.sin(this.idleTime * 2.3) * 0.035;
    this.aoDaiFrontPivot.rotation.x = isMoving ? Math.abs(swing) * 0.24 + softWind : softWind;
    this.aoDaiBackPivot.rotation.x = isMoving ? 0.12 + normSpd * 0.16 + Math.abs(swing) * 0.18 + softWind : 0.03 + softWind;
    this.longHairTailPivot.rotation.x = isMoving ? 0.09 + normSpd * 0.14 + Math.abs(swing) * 0.08 : 0.02 + softWind * 0.6;
  }

  // =========================================================================
  // 6. MAIN FRAME UPDATE (CAMERA-RELATIVE MOVEMENT + 3 CAMERA MODES)
  // =========================================================================
  public update(dt: number, input: PlayerInput, world: WalkableWorld, camera: THREE.PerspectiveCamera): void {
    const inFwd = Math.max(-1, Math.min(1, (input.forward ? 1 : 0) - (input.backward ? 1 : 0) + input.joyY));
    const inRight = Math.max(-1, Math.min(1, (input.right ? 1 : 0) - (input.left ? 1 : 0) + input.joyX));
    const rawMag = Math.hypot(inFwd, inRight);
    const inputMag = Math.min(1, rawMag);

    // Auto-sprint when pushing mobile joystick near outer rim (> 0.85)
    const joyMag = Math.hypot(input.joyX, input.joyY);
    const isSprinting = input.sprint || joyMag > 0.85;

    this.activeMaxBikeY = world.maxBikeY ?? 0.65;
    if (this.onBike && this.position.y > this.activeMaxBikeY) {
      this.onBike = false;
      this.syncVisibility();
    }

    // --- DRONE / FLYCAM ORBIT MODE ---
    if (this.viewMode === 'drone') {
      const cfg: DroneOrbitConfig = world.getDroneConfig?.() ?? {
        centerX: 6.0,
        centerY: 2.0,
        centerZ: -62.0,
        radius: 148,
        minY: 18,
        defaultYaw: -0.06,
        defaultPitch: 0.48
      };
      if (this.droneInitNeeded) {
        this.droneOrbitYaw = cfg.defaultYaw ?? -0.06;
        this.dronePitch = cfg.defaultPitch ?? 0.48;
        this.droneInitNeeded = false;
      }
      this.droneOrbitYaw -= inRight * 1.15 * dt;
      this.dronePitch = Math.max(0.2, Math.min(1.18, this.dronePitch + inFwd * 0.65 * dt));

      const center = new THREE.Vector3(cfg.centerX, cfg.centerY, cfg.centerZ);
      const radius = cfg.radius;
      const desired = new THREE.Vector3(
        center.x + Math.sin(this.droneOrbitYaw) * Math.cos(this.dronePitch) * radius,
        Math.max(cfg.minY, center.y + Math.sin(this.dronePitch) * radius),
        center.z + Math.cos(this.droneOrbitYaw) * Math.cos(this.dronePitch) * radius
      );
      const k = 1 - Math.exp(-dt * 6.5);
      this.camPos.lerp(desired, k);
      this.camLook.lerp(center, k);
      camera.position.copy(this.camPos);
      camera.lookAt(this.camLook);
      this.updateAvatarPose(dt, 0, 4.6);
      return;
    }

    // --- INTUITIVE CAMERA-RELATIVE MOVEMENT (MOBILE JOYSTICK + DESKTOP WASD) ---
    const maxSpd = this.onBike ? (isSprinting ? 13.5 : 9.2) : isSprinting ? 7.6 : 4.6;
    const fwdX = -Math.sin(this.cameraYaw);
    const fwdZ = -Math.cos(this.cameraYaw);
    const rightX = Math.cos(this.cameraYaw);
    const rightZ = -Math.sin(this.cameraYaw);

    let desiredVx = 0;
    let desiredVz = 0;
    let steerGoal = 0;

    if (inputMag > 0.05) {
      const moveDirX = (fwdX * inFwd + rightX * inRight) / rawMag;
      const moveDirZ = (fwdZ * inFwd + rightZ * inRight) / rawMag;
      const targetSpeed = maxSpd * inputMag;
      desiredVx = moveDirX * targetSpeed;
      desiredVz = moveDirZ * targetSpeed;

      if (this.viewMode === 'third_person') {
        const targetYaw = Math.atan2(-moveDirX, -moveDirZ);
        const diff = wrapAngle(targetYaw - this.yaw);
        steerGoal = Math.max(-1, Math.min(1, diff * 1.4));
        const rotRate = this.onBike ? 8.5 : 13.0;
        this.yaw = wrapAngle(this.yaw + diff * Math.min(1, 1 - Math.exp(-dt * rotRate)));
      } else {
        this.yaw = this.cameraYaw;
        steerGoal = -inRight;
      }
    } else if (this.viewMode === 'first_person') {
      this.yaw = this.cameraYaw;
    }

    this.steerSmooth += (steerGoal - this.steerSmooth) * Math.min(1, dt * 10);

    const response = inputMag > 0.05 ? (this.onBike ? 10 : 16) : this.onBike ? 6.5 : 14;
    const velLerp = 1 - Math.exp(-dt * response);
    this.velX += (desiredVx - this.velX) * velLerp;
    this.velZ += (desiredVz - this.velZ) * velLerp;
    this.speed = Math.hypot(this.velX, this.velZ);
    if (this.speed < 0.04) {
      this.velX = 0;
      this.velZ = 0;
      this.speed = 0;
    }

    let nx = this.position.x + this.velX * dt;
    let nz = this.position.z + this.velZ * dt;

    // Active world walkable perimeter bounds
    const bounds = world.getWalkBounds?.() ?? { minX: -76, maxX: 98, minZ: -152, maxZ: 34 };
    nx = Math.max(bounds.minX, Math.min(bounds.maxX, nx));
    nz = Math.max(bounds.minZ, Math.min(bounds.maxZ, nz));

    const [rx, rz] = world.resolveCollisions(nx, this.position.y, nz, this.onBike ? 0.56 : 0.4);
    const groundY = world.queryGroundY(rx, rz, this.position.y);

    this.position.x = rx;
    this.position.z = rz;
    this.position.y += (groundY - this.position.y) * Math.min(1, dt * 14);

    this.root.position.copy(this.position);
    this.root.rotation.y = this.yaw;

    this.updateAvatarPose(dt, this.speed, maxSpd);
    if (this.onBike) {
      this.fpBarPivot.rotation.y = this.steerSmooth * 0.25;
    }

    // --- CAMERA PLACEMENT ---
    if (this.viewMode === 'first_person') {
      const eyeY = this.onBike ? 1.56 : 1.66;
      const bob = this.speed > 0.35 ? Math.sin(this.phase * 2) * (this.onBike ? 0.012 : 0.022) : 0;
      const totalYaw = this.cameraYaw + this.lookYawOffset;

      this.camPos.set(this.position.x, this.position.y + eyeY + bob, this.position.z);
      camera.position.copy(this.camPos);
      const ld = 18;
      this.camLook.set(
        this.position.x - Math.sin(totalYaw) * Math.cos(this.lookPitch) * ld,
        this.position.y + eyeY + Math.sin(this.lookPitch) * ld,
        this.position.z - Math.cos(totalYaw) * Math.cos(this.lookPitch) * ld
      );
      camera.lookAt(this.camLook);
      return;
    }

    // --- DEFAULT 3RD-PERSON CINEMATIC TRAILING CAMERA WITH RAY-MARCHED ANTI-CLIP ---
    // Full-body sneakers-to-head framing across Desktop (1280×800), Mobile Landscape (844×390),
    // Portrait Mobile (390×844), and ALL 7 walkable indoor rooms (classrooms, labs, library, heritage, hall, gym).
    const room = world.getIndoorRoomProfile?.(this.position, this.onBike) ?? this.getIndoorRoomProfile(this.position);
    const targetDist = room.targetDist;
    const anchorY = this.position.y + (this.onBike ? 1.32 : 1.24);
    const anchor = new THREE.Vector3(this.position.x, anchorY, this.position.z);

    // Behind cameraYaw (+sin, +cos) looking forward (-sin, -cos) over the student
    const backX = Math.sin(this.cameraYaw);
    const backZ = Math.cos(this.cameraYaw);
    const pitchLift = -Math.sin(this.lookPitch) * targetDist * (room.indoors ? 0.42 : 0.56);
    let rawCamY = anchorY + room.camLift + pitchLift;
    rawCamY = Math.max(this.position.y + 0.55, rawCamY);
    if (room.indoors) {
      rawCamY = Math.min(room.maxCamY, rawCamY);
    }

    // Right-shoulder offset in indoor rooms so teaching walls, lab islands & exhibits stay unobstructed
    const desiredPos = new THREE.Vector3(
      anchor.x + backX * targetDist + rightX * room.shoulderOffset,
      rawCamY,
      anchor.z + backZ * targetDist + rightZ * room.shoulderOffset
    );

    const safePos = this.resolveCameraAntiClip(anchor, desiredPos, world);
    const safeDist = safePos.distanceTo(anchor);

    const lookAhead = 15;
    const desiredLook = new THREE.Vector3(
      anchor.x - backX * Math.cos(this.lookPitch) * lookAhead,
      anchor.y + 0.16 + Math.sin(this.lookPitch) * lookAhead,
      anchor.z - backZ * Math.cos(this.lookPitch) * lookAhead
    );

    if (!this.camSnapped) {
      this.currentCamDist = safeDist;
      this.camPos.copy(safePos);
      this.camLook.copy(desiredLook);
      this.camSnapped = true;
    } else {
      // Pull IN fast on wall occlusion, ease OUT smoothly into open space
      const distRate = safeDist < this.currentCamDist ? 24 : 8.5;
      this.currentCamDist += (safeDist - this.currentCamDist) * (1 - Math.exp(-dt * distRate));
      const dirFromAnchor = safePos.clone().sub(anchor);
      const len = dirFromAnchor.length();
      if (len > 0.001) {
        dirFromAnchor.multiplyScalar(Math.min(safeDist, this.currentCamDist) / len);
      }
      const smoothedTarget = anchor.clone().add(dirFromAnchor);
      const posLerp = 1 - Math.exp(-dt * (safeDist < this.currentCamDist + 0.05 ? 20 : 12));
      this.camPos.lerp(smoothedTarget, posLerp);
      this.camLook.lerp(desiredLook, 1 - Math.exp(-dt * 18));
    }

    // Auto-hide avatar mesh when backed tight against a room rear wall or corner so board/exhibits stay 100% clear
    if (!this.tourHidden) {
      const tooClose = this.camPos.distanceTo(anchor) < room.hideThreshold;
      this.avatarGroup.visible = !tooClose;
      this.bikeGroup.visible = !tooClose && this.onBike;
    }

    camera.position.copy(this.camPos);
    camera.lookAt(this.camLook);
  }
}
