import * as THREE from 'three';

export type WorldId = 'tunghia1' | 'chuaminhduc' | 'tpquangngai';

export interface ColliderBox {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface IndoorRoomProfile {
  indoors: boolean;
  maxCamY: number;
  targetDist: number;
  shoulderOffset: number;
  hideThreshold: number;
  camLift: number;
}

export interface WorldBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface DroneOrbitConfig {
  centerX: number;
  centerY: number;
  centerZ: number;
  radius: number;
  minY: number;
  defaultYaw?: number;
  defaultPitch?: number;
}

export interface WalkableWorld {
  colliders: ColliderBox[];
  resolveCollisions(x: number, y: number, z: number, radius: number): [number, number];
  queryGroundY(x: number, z: number, currentY: number): number;
  getWalkBounds?(): WorldBounds;
  getDroneConfig?(): DroneOrbitConfig;
  getIndoorRoomProfile?(pos: THREE.Vector3, onBike: boolean): IndoorRoomProfile;
  maxBikeY?: number;
}
