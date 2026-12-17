import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MaterialBank } from './PbrMaterials';
import { ColliderBox } from './CampusBuilder';

type FoliageVariant = 'emerald' | 'deep' | 'phuong' | 'bougainvillea';

interface TreeSpec {
  x: number;
  z: number;
  scale: number;
  variant: FoliageVariant;
  whitewash?: boolean;
  ringRadius?: number;
  benchAngles?: number[];
  hasBombBell?: boolean;
  bombBellBranch?: { dx: number; dz: number; rotY: number };
  canopyLift?: number;
  spreadFactor?: number;
}

interface TrafficVehicle {
  mesh: THREE.Group;
  wheels: THREE.Object3D[];
  wheelRadius: number;
  dir: 1 | -1;
  speed: number;
  laneZ: number;
}

interface SwayItem {
  obj: THREE.Object3D;
  phase: number;
  ampZ: number;
  ampX: number;
  freq: number;
}

/** Deterministic fast PRNG for reproducible natural tree silhouettes & prop placement */
function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Paints a uniform sRGB color onto a geometry's vertex `color` attribute so multi-colored props merge into 1 draw call! */
function applyUniformVertexColor(geo: THREE.BufferGeometry, colorHex: number): THREE.BufferGeometry {
  const col = new THREE.Color(colorHex);
  const count = geo.attributes.position.count;
  const arr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    arr[i * 3] = col.r;
    arr[i * 3 + 1] = col.g;
    arr[i * 3 + 2] = col.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}

/** Mark every mesh inside an Object3D subtree as excluded from GTAO (for foliage, glass, decals, petals) */
function markNoGTAO(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh || (obj as THREE.Points).isPoints) {
      obj.userData.noGTAO = true;
    }
  });
}

interface BatchStats {
  beforeMeshes: number;
  afterMeshes: number;
  beforeShadowCasters: number;
  afterShadowCasters: number;
}

/**
 * Auto-batches all static single-material meshes under `root` (skipping any subtree in `excludeRoots`)
 * grouped by (material.uuid, hasVertexColor, castShadow, receiveShadow, noGTAO).
 * Uses `mergeGeometries` with normalized non-indexed attributes (position, normal, uv[, color])
 * and safely disposes obsolete individual geometries once merged.
 */
function batchStaticSubtree(
  root: THREE.Object3D,
  excludeRoots: Set<THREE.Object3D>,
  bakeLocalSpace = false
): BatchStats {
  root.updateMatrixWorld(true);
  const invRoot = bakeLocalSpace ? root.matrixWorld.clone().invert() : null;
  const relMat = new THREE.Matrix4();

  // Collect geometries referenced by excluded subtrees so shared geometries are never disposed prematurely
  const excludedGeos = new Set<THREE.BufferGeometry>();
  const isExcluded = (obj: THREE.Object3D): boolean => {
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      if (excludeRoots.has(cur)) return true;
      if (cur === root) break;
      cur = cur.parent;
    }
    return false;
  };

  for (const ex of excludeRoots) {
    ex.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.isMesh && m.geometry) excludedGeos.add(m.geometry);
    });
  }

  interface Bucket {
    material: THREE.Material;
    castShadow: boolean;
    receiveShadow: boolean;
    noGTAO: boolean;
    geos: THREE.BufferGeometry[];
  }

  const buckets = new Map<string, Bucket>();
  const sourceMeshes: THREE.Mesh[] = [];
  const sourceGeos = new Set<THREE.BufferGeometry>();
  let beforeMeshes = 0;
  let beforeShadowCasters = 0;
  let skippedMeshes = 0;
  let skippedShadowCasters = 0;

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (isExcluded(mesh)) return;

    beforeMeshes++;
    if (mesh.castShadow) beforeShadowCasters++;

    if (Array.isArray(mesh.material) || !mesh.geometry || !mesh.geometry.attributes.position) {
      skippedMeshes++;
      if (mesh.castShadow) skippedShadowCasters++;
      return;
    }

    const mat = mesh.material;
    const hasColor = Boolean(mesh.geometry.attributes.color);
    const noGTAO = mesh.userData.noGTAO === true;
    const key = `${mat.uuid}|${hasColor ? 1 : 0}|${mesh.castShadow ? 1 : 0}|${mesh.receiveShadow ? 1 : 0}|${noGTAO ? 1 : 0}`;

    const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    if (invRoot) {
      relMat.multiplyMatrices(invRoot, mesh.matrixWorld);
      g.applyMatrix4(relMat);
    } else {
      g.applyMatrix4(mesh.matrixWorld);
    }

    if (!g.attributes.normal) {
      g.computeVertexNormals();
    }
    if (!g.attributes.uv) {
      const vCount = g.attributes.position.count;
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(vCount * 2), 2));
    }

    // Keep strictly uniform attributes so mergeGeometries never fails on optional mismatches
    for (const attrName of Object.keys(g.attributes)) {
      if (
        attrName !== 'position' &&
        attrName !== 'normal' &&
        attrName !== 'uv' &&
        !(hasColor && attrName === 'color')
      ) {
        g.deleteAttribute(attrName);
      }
    }

    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = {
        material: mat,
        castShadow: mesh.castShadow,
        receiveShadow: mesh.receiveShadow,
        noGTAO,
        geos: []
      };
      buckets.set(key, bucket);
    }
    bucket.geos.push(g);
    sourceMeshes.push(mesh);
    sourceGeos.add(mesh.geometry);
  });

  // Remove batched source meshes from their parent groups
  for (const m of sourceMeshes) {
    m.parent?.remove(m);
  }

  let afterMeshes = skippedMeshes;
  let afterShadowCasters = skippedShadowCasters;

  // Merge each bucket into one static batched mesh
  for (const bucket of buckets.values()) {
    const merged = mergeGeometries(bucket.geos, false);
    for (const g of bucket.geos) g.dispose();
    if (!merged) continue;

    merged.computeBoundingBox();
    merged.computeBoundingSphere();

    const mergedMesh = new THREE.Mesh(merged, bucket.material);
    mergedMesh.castShadow = bucket.castShadow;
    mergedMesh.receiveShadow = bucket.receiveShadow;
    if (bucket.noGTAO) mergedMesh.userData.noGTAO = true;
    root.add(mergedMesh);

    afterMeshes++;
    if (bucket.castShadow) afterShadowCasters++;
  }

  // Dispose unique source geometries that are no longer referenced anywhere
  for (const geo of sourceGeos) {
    if (!excludedGeos.has(geo)) geo.dispose();
  }

  // Prune now-empty static wrapper groups (never removing excluded roots or ancestors of excluded roots)
  const pruneEmpty = (node: THREE.Object3D): void => {
    for (let i = node.children.length - 1; i >= 0; i--) {
      const ch = node.children[i];
      if (excludeRoots.has(ch)) continue;
      if (ch.type === 'Group' || ch.type === 'Object3D') {
        pruneEmpty(ch);
        if (ch.children.length === 0) {
          node.remove(ch);
        }
      }
    }
  };
  pruneEmpty(root);

  return { beforeMeshes, afterMeshes, beforeShadowCasters, afterShadowCasters };
}

/**
 * Builds a tapered organic tube geometry along a sub-range [ringStart..ringEnd] of a CatmullRomCurve3,
 * sharing precomputed Frenet frames so whitewashed lower trunks seamlessly join upper bark trunks!
 */
function buildTaperedTubeSegment(
  curve: THREE.CatmullRomCurve3,
  frames: { tangents: THREE.Vector3[]; normals: THREE.Vector3[]; binormals: THREE.Vector3[] },
  totalSegs: number,
  ringStart: number,
  ringEnd: number,
  radialSegs: number,
  rStart: number,
  rEnd: number,
  rootFlare = 0,
  flarePhase = 0,
  vScale = 1.0,
  normalizeV = false
): THREE.BufferGeometry {
  const ringCount = ringEnd - ringStart + 1;
  const vertCount = ringCount * (radialSegs + 1);
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices: number[] = [];

  const P = new THREE.Vector3();
  const N = new THREE.Vector3();
  const B = new THREE.Vector3();

  let vi = 0;
  for (let r = ringStart; r <= ringEnd; r++) {
    const t = r / totalSegs;
    const localV = normalizeV ? (r - ringStart) / Math.max(1, ringEnd - ringStart) : t;
    curve.getPointAt(t, P);
    N.copy(frames.normals[r]);
    B.copy(frames.binormals[r]);

    const baseR = rStart + (rEnd - rStart) * Math.pow(t, 0.86);
    const flareZone = rootFlare > 0 && t < 0.28 ? 1 - t / 0.28 : 0;

    for (let j = 0; j <= radialSegs; j++) {
      const u = j / radialSegs;
      const theta = u * Math.PI * 2;
      const cosT = -Math.cos(theta);
      const sinT = Math.sin(theta);

      let rad = baseR;
      if (flareZone > 0) {
        // Organic 5-flute tropical root buttress flare at trunk base
        const flute = 0.62 + 0.38 * Math.cos(theta * 5 + flarePhase);
        rad *= 1 + rootFlare * flareZone * flareZone * flute;
      }

      const ox = cosT * N.x + sinT * B.x;
      const oy = cosT * N.y + sinT * B.y;
      const oz = cosT * N.z + sinT * B.z;

      positions[vi * 3] = P.x + ox * rad;
      positions[vi * 3 + 1] = P.y + oy * rad;
      positions[vi * 3 + 2] = P.z + oz * rad;

      uvs[vi * 2] = u;
      uvs[vi * 2 + 1] = localV * vScale;
      vi++;
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < ringCount - 1; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      // Outward CCW winding matching Three.js TubeGeometry (-cos*N + sin*B)
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Merges multiple indexed non-color BufferGeometries (position, normal, uv) into a single low-drawcall mesh */
function mergeSimpleGeos(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  let totalVerts = 0;
  let totalIdx = 0;
  for (const g of geos) {
    totalVerts += g.attributes.position.count;
    totalIdx += g.index ? g.index.count : g.attributes.position.count;
  }

  const pos = new Float32Array(totalVerts * 3);
  const norm = new Float32Array(totalVerts * 3);
  const uv = new Float32Array(totalVerts * 2);
  const idx = new Uint32Array(totalIdx);

  let vOffset = 0;
  let iOffset = 0;
  for (const g of geos) {
    const pAttr = g.attributes.position as THREE.BufferAttribute;
    const nAttr = g.attributes.normal as THREE.BufferAttribute;
    const uAttr = g.attributes.uv as THREE.BufferAttribute;

    pos.set(pAttr.array as Float32Array, vOffset * 3);
    norm.set(nAttr.array as Float32Array, vOffset * 3);
    uv.set(uAttr.array as Float32Array, vOffset * 2);

    if (g.index) {
      const srcIdx = g.index.array;
      for (let k = 0; k < srcIdx.length; k++) {
        idx[iOffset + k] = srcIdx[k] + vOffset;
      }
      iOffset += srcIdx.length;
    } else {
      for (let k = 0; k < pAttr.count; k++) {
        idx[iOffset + k] = vOffset + k;
      }
      iOffset += pAttr.count;
    }
    vOffset += pAttr.count;
    g.dispose();
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
}

/**
 * Builds a volumetric foliage crown from many overlapping gently-cupped 2x2 leaf cluster cards
 * with SPHERICAL CROWN-OUTWARD VERTEX NORMALS + VERTEX-COLOR INTERIOR-TO-TIP AO!
 * Eliminates harsh intersecting X-card creases completely while preserving rich feathery silhouettes.
 */
function buildVolumetricCrownGeometry(
  lobes: { center: THREE.Vector3; radius: number; cards: number }[],
  rng: () => number,
  warmSunTint = true
): THREE.BufferGeometry {
  let totalCards = 0;
  for (const l of lobes) totalCards += l.cards;

  // 2x2 subdivided cupped card = 9 vertices, 8 triangles (24 indices)
  const vertsPerCard = 9;
  const idxPerCard = 24;
  const positions = new Float32Array(totalCards * vertsPerCard * 3);
  const normals = new Float32Array(totalCards * vertsPerCard * 3);
  const uvs = new Float32Array(totalCards * vertsPerCard * 2);
  const colors = new Float32Array(totalCards * vertsPerCard * 3);
  const indices = new Uint32Array(totalCards * idxPerCard);

  // Compute overall crown volume center & radii for spherical outward normal & AO calculation
  const crownCenter = new THREE.Vector3();
  let weightSum = 0;
  let minY = Infinity;
  let maxY = -Infinity;
  let maxR = 0.5;

  for (const l of lobes) {
    crownCenter.addScaledVector(l.center, l.radius);
    weightSum += l.radius;
    minY = Math.min(minY, l.center.y - l.radius);
    maxY = Math.max(maxY, l.center.y + l.radius);
  }
  crownCenter.divideScalar(Math.max(0.001, weightSum));
  // Bias crown center slightly downward so top & upper-side foliage catches sky light naturally
  crownCenter.y -= (maxY - minY) * 0.12;

  for (const l of lobes) {
    maxR = Math.max(maxR, l.center.distanceTo(crownCenter) + l.radius);
  }
  const crownRy = Math.max(0.8, (maxY - minY) * 0.52);

  // Precompute local 3x3 cupped grid offsets
  const localU = [-0.5, 0, 0.5];
  const localV = [-0.5, 0, 0.5];
  const cardLocalPts: [number, number, number, number, number][] = [];
  for (let iy = 0; iy < 3; iy++) {
    for (let ix = 0; ix < 3; ix++) {
      const u = localU[ix];
      const v = localV[iy];
      const cupZ = -0.18 * (u * u + v * v);
      cardLocalPts.push([u, v, cupZ, ix * 0.5, iy * 0.5]);
    }
  }

  const cardQuadIndices = [
    0, 1, 3, 1, 4, 3,
    1, 2, 4, 2, 5, 4,
    3, 4, 6, 4, 7, 6,
    4, 5, 7, 5, 8, 7
  ];

  const euler = new THREE.Euler();
  const quat = new THREE.Quaternion();
  const lookMat = new THREE.Matrix4();
  const upVec = new THREE.Vector3(0, 1, 0);
  const cardPos = new THREE.Vector3();
  const vPos = new THREE.Vector3();
  const nCrown = new THREE.Vector3();
  const nLobe = new THREE.Vector3();
  const nOut = new THREE.Vector3();

  let cardIdx = 0;
  for (const lobe of lobes) {
    for (let c = 0; c < lobe.cards; c++) {
      // Golden-angle Fibonacci distribution around lobe + organic jitter for even 3D coverage
      const frac = (c + 0.5) / lobe.cards;
      const phi = Math.acos(1 - 1.65 * frac); // mostly upper/outer hemisphere with soft underside
      const theta = c * 2.3999632 + rng() * 0.85;
      const dist = lobe.radius * (0.22 + 0.62 * Math.pow(rng(), 0.55));

      cardPos.set(
        lobe.center.x + Math.sin(phi) * Math.cos(theta) * dist,
        lobe.center.y + Math.cos(phi) * dist * 0.72,
        lobe.center.z + Math.sin(phi) * Math.sin(theta) * dist
      );

      // Blend outward-tangent billboard alignment with natural varied tilt (zero X-cross seams!)
      nOut.subVectors(cardPos, crownCenter);
      if (nOut.lengthSq() < 0.001) nOut.set(0, 1, 0);
      nOut.normalize();

      // Half the cards roughly face outward/upward (pillowy aerial volume); half tilt obliquely (eye-level depth)
      if (c % 2 === 0) {
        lookMat.lookAt(cardPos.clone().add(nOut), cardPos, upVec);
        quat.setFromRotationMatrix(lookMat);
        euler.set((rng() - 0.5) * 0.85, (rng() - 0.5) * 0.85, rng() * Math.PI * 2);
        quat.multiply(new THREE.Quaternion().setFromEuler(euler));
      } else {
        euler.set(
          (rng() - 0.5) * 1.15 - 0.2,
          rng() * Math.PI * 2,
          (rng() - 0.5) * 0.9
        );
        quat.setFromEuler(euler);
      }

      const cardSize = lobe.radius * (0.98 + rng() * 0.42);
      const cardShadeJitter = 0.93 + rng() * 0.13;

      const baseVert = cardIdx * vertsPerCard;
      for (let k = 0; k < vertsPerCard; k++) {
        const [lu, lv, lz, texU, texV] = cardLocalPts[k];
        vPos.set(lu * cardSize, lv * cardSize * 0.92, lz * cardSize).applyQuaternion(quat).add(cardPos);

        const vi = baseVert + k;
        positions[vi * 3] = vPos.x;
        positions[vi * 3 + 1] = vPos.y;
        positions[vi * 3 + 2] = vPos.z;
        uvs[vi * 2] = texU;
        uvs[vi * 2 + 1] = texV;

        // SPHERICAL CROWN-OUTWARD NORMAL (82% crown sphere + 18% local bough lobe)
        nCrown.set(
          (vPos.x - crownCenter.x) / maxR,
          (vPos.y - crownCenter.y) / crownRy + 0.34,
          (vPos.z - crownCenter.z) / maxR
        );
        if (nCrown.lengthSq() < 1e-5) nCrown.set(0, 1, 0);
        nCrown.normalize();

        nLobe.set(
          vPos.x - lobe.center.x,
          vPos.y - lobe.center.y + 0.25,
          vPos.z - lobe.center.z
        );
        if (nLobe.lengthSq() < 1e-5) nLobe.set(0, 1, 0);
        nLobe.normalize();

        nOut.copy(nCrown).multiplyScalar(0.82).addScaledVector(nLobe, 0.18).normalize();
        normals[vi * 3] = nOut.x;
        normals[vi * 3 + 1] = nOut.y;
        normals[vi * 3 + 2] = nOut.z;

        // VERTEX-COLOR INTERIOR-TO-TIP AMBIENT OCCLUSION
        const radRatio = clamp(
          Math.hypot(
            (vPos.x - crownCenter.x) / maxR,
            (vPos.y - crownCenter.y) / (crownRy * 1.15),
            (vPos.z - crownCenter.z) / maxR
          ),
          0,
          1.2
        );
        const hRatio = clamp((vPos.y - minY) / Math.max(0.5, maxY - minY), 0, 1);
        const ao = (0.43 + 0.57 * smoothstep(0.12, 0.98, radRatio * 0.62 + hRatio * 0.48)) * cardShadeJitter;

        if (warmSunTint) {
          // Cool deep shadow inside, warm sunlit chlorophyll at top outer tips
          colors[vi * 3] = clamp(ao * (0.9 + hRatio * 0.15), 0.25, 1.0);
          colors[vi * 3 + 1] = clamp(ao * (0.96 + hRatio * 0.08), 0.3, 1.0);
          colors[vi * 3 + 2] = clamp(ao * (0.94 - hRatio * 0.06), 0.25, 1.0);
        } else {
          // Neutral clean AO for vivid magenta bougainvillea blossoms
          colors[vi * 3] = clamp(ao * 1.04, 0.38, 1.0);
          colors[vi * 3 + 1] = clamp(ao * 0.98, 0.34, 1.0);
          colors[vi * 3 + 2] = clamp(ao * 1.02, 0.38, 1.0);
        }
      }

      const baseIdx = cardIdx * idxPerCard;
      for (let q = 0; q < idxPerCard; q++) {
        indices[baseIdx + q] = baseVert + cardQuadIndices[q];
      }
      cardIdx++;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  return geo;
}

/**
 * Curved 6-segment parabolic drooping botanical palm frond geometry (NO flat stiff planes!).
 * Arches upward from the pot core then cascades gracefully outward & downward with a realistic midrib V-fold.
 */
function createCurvedPalmFrondGeo(width: number, length: number, archHeight: number, tipDroop: number): THREE.BufferGeometry {
  const segsL = 6;
  const segsW = 2;
  const vertCount = (segsL + 1) * (segsW + 1);
  const pos = new Float32Array(vertCount * 3);
  const uv = new Float32Array(vertCount * 2);
  const idx: number[] = [];

  let vi = 0;
  for (let iy = 0; iy <= segsL; iy++) {
    const t = iy / segsL;
    const spineY = Math.sin(t * Math.PI * 0.72) * archHeight - t * t * tipDroop;
    const spineZ = Math.pow(t, 0.9) * length;

    for (let ix = 0; ix <= segsW; ix++) {
      const u = ix / segsW;
      const side = (u - 0.5) * 2; // -1, 0, +1
      const x = side * width * 0.5;
      // Subtle botanical V-fold across leaflets + gentle outer leaflet droop
      const edgeDroop = Math.abs(side) * width * (0.08 + 0.14 * t);

      pos[vi * 3] = x;
      pos[vi * 3 + 1] = spineY - edgeDroop;
      pos[vi * 3 + 2] = spineZ;
      uv[vi * 2] = u;
      uv[vi * 2 + 1] = t;
      vi++;
    }
  }

  const stride = segsW + 1;
  for (let iy = 0; iy < segsL; iy++) {
    for (let ix = 0; ix < segsW; ix++) {
      const a = iy * stride + ix;
      const b = a + 1;
      const c = (iy + 1) * stride + ix;
      const d = c + 1;
      idx.push(a, c, b);
      idx.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/** Clones a MaterialBank foliage material with vertexColors enabled while preserving its backlit SSS onBeforeCompile hook */
function cloneFoliageWithVertexColors(base: THREE.MeshStandardMaterial, suffix: string): THREE.MeshStandardMaterial {
  const mat = base.clone();
  mat.vertexColors = true;
  mat.onBeforeCompile = base.onBeforeCompile;
  const origKey = base.customProgramCacheKey?.bind(base);
  mat.customProgramCacheKey = () => `${origKey ? origKey() : 'foliage'}_${suffix}`;
  mat.userData = { ...base.userData, noGTAO: true };
  mat.needsUpdate = true;
  return mat;
}

/** Authentic speckled Vietnamese granite-terrazzo bench texture with subtle alumni donation inscription */
function makeStoneBenchBackMat(): THREE.MeshStandardMaterial {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  const rng = makeRng(197501);

  ctx.fillStyle = '#dddad2';
  ctx.fillRect(0, 0, 512, 192);

  // Granite terrazzo aggregate speckles
  for (let i = 0; i < 4800; i++) {
    const x = rng() * 512;
    const y = rng() * 192;
    const r = 1 + rng() * 2.2;
    const pick = rng();
    ctx.fillStyle =
      pick < 0.38
        ? 'rgba(72,70,66,0.34)'
        : pick < 0.72
          ? 'rgba(255,254,250,0.45)'
          : 'rgba(138,132,124,0.28)';
    ctx.fillRect(x, y, r, r);
  }

  // Subtle weather border & authentic red/blue Vietnamese alumni gift print
  ctx.strokeStyle = 'rgba(110,104,98,0.32)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 492, 172);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(182, 36, 36, 0.84)';
  ctx.font = '700 26px "Be Vietnam Pro", Arial, sans-serif';
  ctx.fillText('CỰU HỌC SINH THPT SỐ 1 TƯ NGHĨA', 256, 74);

  ctx.fillStyle = 'rgba(28, 78, 152, 0.82)';
  ctx.font = '600 20px "Be Vietnam Pro", Arial, sans-serif';
  ctx.fillText('KỶ NIỆM 50 NĂM (1975 – 2025) • KÍNH TẶNG', 256, 120);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.04 });
}

/** Authentic blue Quảng Ngãi – Tư Nghĩa bus livery texture */
function makeQuangNgaiBusSideMat(): THREE.MeshStandardMaterial {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 384;
  const ctx = c.getContext('2d')!;

  // Clean pearl-white upper body & sky/royal blue Quảng Ngãi wave lower livery
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, 1024, 384);

  const blueGrad = ctx.createLinearGradient(0, 170, 0, 384);
  blueGrad.addColorStop(0, '#1d6ec2');
  blueGrad.addColorStop(1, '#12468a');
  ctx.fillStyle = blueGrad;
  ctx.beginPath();
  ctx.moveTo(0, 215);
  ctx.bezierCurveTo(280, 165, 680, 255, 1024, 195);
  ctx.lineTo(1024, 384);
  ctx.lineTo(0, 384);
  ctx.closePath();
  ctx.fill();

  // Warm gold accent swoosh stripe
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(0, 212);
  ctx.bezierCurveTo(280, 162, 680, 252, 1024, 192);
  ctx.stroke();

  // Tinted panoramic passenger windows
  ctx.fillStyle = '#18293b';
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(62 + i * 150, 48, 132, 118);
    ctx.fillStyle = 'rgba(148,197,248,0.16)';
    ctx.fillRect(66 + i * 150, 52, 124, 36);
    ctx.fillStyle = '#18293b';
  }

  // Bus route lettering
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 32px "Be Vietnam Pro", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('XE BUÝT QUẢNG NGÃI  •  LA HÀ – TƯ NGHĨA', 512, 290);
  ctx.fillStyle = '#fde047';
  ctx.font = '700 22px "Be Vietnam Pro", Arial, sans-serif';
  ctx.fillText('TUYẾN 01  •  76B-012.75', 512, 332);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return new THREE.MeshPhysicalMaterial({
    map: tex,
    roughness: 0.24,
    metalness: 0.16,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12
  });
}

/** Soft organic crimson phượng petal sprite texture for drifting courtyard petals */
function makePetalTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 64, 64);

  const g = ctx.createRadialGradient(32, 28, 3, 32, 32, 26);
  g.addColorStop(0, '#ff6a45');
  g.addColorStop(0.55, '#dc2626');
  g.addColorStop(1, 'rgba(185, 28, 28, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(32, 32, 24, 15, -0.35, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class CampusNatureAndLife {
  private natureRoot = new THREE.Group();
  private dynamicRoots = new Set<THREE.Object3D>();
  private vehicles: TrafficVehicle[] = [];
  private petals!: THREE.Points;
  private petalBase!: Float32Array;
  private petalAccum = 0;
  private treeCanopies: SwayItem[] = [];
  private hangingSwings: SwayItem[] = [];
  private bombBellPivots: THREE.Object3D[] = [];
  private benchIdx = 0;

  // Cached vertex-color foliage & shared prop materials (keeps batching bucket count minimal!)
  private foliageMats!: Record<FoliageVariant, THREE.MeshStandardMaterial>;
  private stoneBenchSeatMat!: THREE.MeshStandardMaterial;
  private stoneBenchBackMat!: THREE.MeshStandardMaterial;
  private soilMat!: THREE.MeshStandardMaterial;
  private bombBellMat!: THREE.MeshStandardMaterial;
  private tireMat!: THREE.MeshStandardMaterial;
  private bikeFrameVColMat!: THREE.MeshStandardMaterial;
  private scooterBodyVColMat!: THREE.MeshPhysicalMaterial;
  private glazedPotVColMat!: THREE.MeshPhysicalMaterial;
  private swingCanopyVColMat!: THREE.MeshStandardMaterial;
  private matteVColMat!: THREE.MeshStandardMaterial;

  constructor(private scene: THREE.Scene, private mats: MaterialBank) {}

  public build(colliders: ColliderBox[]): void {
    this.scene.add(this.natureRoot);
    this.initSharedMaterials();
    this.buildRealisticCampusTrees(colliders);
    this.buildMonumentIslandProps(colliders);
    this.buildPottedPalmsAndShrubs();
    this.buildParkedBicyclesAndMotorbikes();
    this.buildCourtyardAndCorridorMicroProps(colliders);
    this.buildQL1AHighwayTraffic();
    this.buildDriftingPhuongPetals();
    this.batchNatureScene();
  }

  /**
   * Batches all static nature meshes (trunks, 48 static tree canopies, rings, benches, trellis,
   * orchid pots, swing frames, 17 potted palms, shrubs, 44 parked bikes/scooters, contact shadows)
   * AND internally batches each animated pivot (swings, bomb bells, QL1A vehicles) to crush draw calls!
   */
  private batchNatureScene(): void {
    batchStaticSubtree(this.natureRoot, this.dynamicRoots, false);

    const emptyEx = new Set<THREE.Object3D>();
    for (const sw of this.hangingSwings) {
      batchStaticSubtree(sw.obj, emptyEx, true);
    }
    for (const bp of this.bombBellPivots) {
      batchStaticSubtree(bp, emptyEx, true);
    }
    for (const v of this.vehicles) {
      batchStaticSubtree(v.mesh, emptyEx, true);
    }
  }

  private initSharedMaterials(): void {
    this.foliageMats = {
      emerald: cloneFoliageWithVertexColors(this.mats.foliageGreen, 'emerald_vc'),
      deep: cloneFoliageWithVertexColors(this.mats.foliageDeepGreen, 'deep_vc'),
      phuong: cloneFoliageWithVertexColors(this.mats.foliagePhuong, 'phuong_vc'),
      bougainvillea: cloneFoliageWithVertexColors(this.mats.bougainvilleaMagenta, 'boug_vc')
    };

    this.stoneBenchSeatMat = new THREE.MeshStandardMaterial({
      color: 0xe2dfd7,
      roughness: 0.68,
      metalness: 0.04
    });
    this.stoneBenchBackMat = makeStoneBenchBackMat();

    this.soilMat = new THREE.MeshStandardMaterial({
      color: 0x3b2c20,
      roughness: 0.96,
      metalness: 0.0
    });

    // Weathered olive-brass metallic cylinder for authentic Kẻng bom (doc2025_historic_bomb_bell.jpg)
    this.bombBellMat = new THREE.MeshStandardMaterial({
      color: 0x6f6846,
      roughness: 0.48,
      metalness: 0.68
    });

    this.tireMat = new THREE.MeshStandardMaterial({
      color: 0x1a1c20,
      roughness: 0.88,
      metalness: 0.05
    });

    // Shared vertex-color materials so 8 bike paints, 7 scooter paints, 3 glazed pots & swing awnings each batch into 1 draw call!
    this.bikeFrameVColMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      metalness: 0.45,
      roughness: 0.32
    });
    this.scooterBodyVColMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      vertexColors: true,
      metalness: 0.28,
      roughness: 0.22,
      clearcoat: 0.85,
      clearcoatRoughness: 0.1
    });
    this.glazedPotVColMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.24,
      metalness: 0.06,
      clearcoat: 0.8,
      clearcoatRoughness: 0.12
    });
    this.swingCanopyVColMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.74,
      metalness: 0.04,
      side: THREE.DoubleSide
    });
    this.matteVColMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.65,
      side: THREE.DoubleSide
    });
  }

  // =========================================================================
  // 1. PHOTOREALISTIC 2025-2026 TROPICAL CAMPUS TREES (ZERO FLAT X-CARDS!)
  // =========================================================================
  private buildRealisticCampusTrees(colliders: ColliderBox[]): void {
    // Exact 2025-2026 tree positions verified from QNgTV drone aerials & Dec 2026 FB photos.
    // All footprints strictly clear buildings and preserve the unobstructed 92m Gate -> Stage axis (X = -5..+9)!
    const specs: TreeSpec[] = [
      // --- 2 GIANT ANCIENT SHADE TREES ON FRONT-LEFT PLAZA ---
      {
        x: -11.5,
        z: -14.0,
        scale: 1.46,
        variant: 'deep',
        whitewash: true,
        ringRadius: 1.45,
        benchAngles: [0.35, -1.2],
        canopyLift: 0.4,
        spreadFactor: 1.1
      },
      {
        x: -8.5,
        z: -27.0,
        scale: 1.42,
        variant: 'emerald',
        whitewash: true,
        ringRadius: 1.4,
        benchAngles: [1.75, -0.65],
        hasBombBell: true, // Authentic Historic Bomb-Casing School Bell (Kẻng bom)!
        bombBellBranch: { dx: 2.25, dz: 1.85, rotY: -0.69 },
        canopyLift: 0.65,
        spreadFactor: 1.02
      },
      // Secondary lush Front-Left Phượng tree between front bike shed & blue awning
      {
        x: -18.5,
        z: -16.0,
        scale: 1.15,
        variant: 'phuong',
        whitewash: true,
        ringRadius: 1.1,
        benchAngles: [0.2]
      },

      // --- 1 MASSIVE LUSH TREE BEHIND MONUMENT ISLAND ---
      {
        x: 12.5,
        z: -27.5,
        scale: 1.38,
        variant: 'phuong',
        whitewash: true,
        ringRadius: 1.32,
        benchAngles: [Math.PI * 0.55],
        canopyLift: 0.55,
        spreadFactor: 1.04
      },

      // --- TWIN COURTYARD SHADE-TREE AVENUES LINING MAIN ASSEMBLY COURTYARD ---
      // Whitewashed bottom 1.2m trunks + circular concrete rings + classic white Vietnamese stone benches (ghế đá)!
      { x: -7.5, z: -42.0, scale: 1.06, variant: 'deep', whitewash: true, ringRadius: 1.05, benchAngles: [0.0], canopyLift: 0.55, spreadFactor: 0.88 },
      { x: -7.5, z: -55.0, scale: 1.04, variant: 'phuong', whitewash: true, ringRadius: 1.05, benchAngles: [0.0], canopyLift: 0.55, spreadFactor: 0.86 },
      { x: -7.5, z: -70.0, scale: 1.03, variant: 'emerald', whitewash: true, ringRadius: 1.05, benchAngles: [0.0], canopyLift: 0.55, spreadFactor: 0.86 },

      { x: 11.8, z: -44.0, scale: 1.06, variant: 'emerald', whitewash: true, ringRadius: 1.05, benchAngles: [Math.PI], canopyLift: 0.55, spreadFactor: 0.88 },
      { x: 11.8, z: -58.0, scale: 1.08, variant: 'deep', whitewash: true, ringRadius: 1.05, benchAngles: [Math.PI], canopyLift: 0.55, spreadFactor: 0.88 },
      { x: 11.8, z: -73.0, scale: 1.02, variant: 'phuong', whitewash: true, ringRadius: 1.05, benchAngles: [Math.PI], canopyLift: 0.55, spreadFactor: 0.86 },

      // Corner lush tree in the gap beside Stage Building west end & Dãy B
      { x: -20.2, z: -96.0, scale: 1.14, variant: 'emerald', whitewash: true, ringRadius: 1.05 },

      // --- LUSH TWIN TREE AVENUES IN SOUTH SHADY COURTYARD (X = -29 & X = -46, Z = -35..-95) ---
      // Leaves X = -33..-43 wide open for the Outdoor Volleyball Court!
      { x: -30.2, z: -36.0, scale: 1.08, variant: 'emerald', whitewash: true, ringRadius: 1.0 },
      { x: -30.2, z: -46.5, scale: 1.14, variant: 'deep', whitewash: true, ringRadius: 1.05, benchAngles: [Math.PI] },
      // Foreground gnarled South-Courtyard tree with iconic Kẻng bom overhanging right foreground of Spot 8!
      {
        x: -31.2,
        z: -62.0,
        scale: 1.22,
        variant: 'phuong',
        whitewash: true,
        ringRadius: 1.08,
        hasBombBell: true,
        bombBellBranch: { dx: -2.4, dz: 1.5, rotY: Math.PI + 0.56 },
        canopyLift: 0.35
      },
      { x: -29.0, z: -72.0, scale: 1.22, variant: 'emerald', whitewash: true, ringRadius: 1.05, benchAngles: [Math.PI] },
      { x: -29.0, z: -83.0, scale: 1.16, variant: 'deep', whitewash: true, ringRadius: 1.05, benchAngles: [Math.PI] },
      { x: -29.0, z: -94.0, scale: 1.2, variant: 'emerald', whitewash: true, ringRadius: 1.05 },

      { x: -46.0, z: -36.0, scale: 1.18, variant: 'deep', whitewash: true, ringRadius: 1.05 },
      { x: -46.0, z: -48.0, scale: 1.24, variant: 'emerald', whitewash: true, ringRadius: 1.05, benchAngles: [0.0] },
      { x: -46.0, z: -60.0, scale: 1.22, variant: 'deep', whitewash: true, ringRadius: 1.05, benchAngles: [0.0] },
      { x: -46.0, z: -72.0, scale: 1.26, variant: 'phuong', whitewash: true, ringRadius: 1.05, benchAngles: [0.0] },
      { x: -46.0, z: -84.0, scale: 1.2, variant: 'emerald', whitewash: true, ringRadius: 1.05, benchAngles: [0.0] },
      { x: -46.0, z: -94.5, scale: 1.14, variant: 'deep', whitewash: true, ringRadius: 1.02, spreadFactor: 0.9 },

      // Framing South Courtyard near Auditorium while keeping Dãy C LỚP 12A08 doorway cone (X∈[-56,-40], Z∈[-118.5,-105]) 100% clear!
      { x: -27.5, z: -105.5, scale: 1.15, variant: 'deep', whitewash: false, spreadFactor: 0.92 },
      { x: -63.5, z: -126.5, scale: 1.24, variant: 'emerald', whitewash: false },

      // --- 2 STREET SHADE TREES FLANKING MAIN GATE SIDEWALK + QL1A BOULEVARD TREES ---
      { x: -15.0, z: 3.5, scale: 1.18, variant: 'emerald', whitewash: true, ringRadius: 0.95, canopyLift: 0.45 },
      { x: 15.0, z: 3.5, scale: 1.16, variant: 'deep', whitewash: true, ringRadius: 0.95, canopyLift: 0.45 },
      { x: -32.0, z: 3.5, scale: 1.1, variant: 'deep', whitewash: true, ringRadius: 0.9 },
      { x: 32.0, z: 3.5, scale: 1.12, variant: 'emerald', whitewash: true, ringRadius: 0.9 },
      { x: -48.0, z: 3.5, scale: 1.08, variant: 'phuong', whitewash: false, ringRadius: 0.9 },
      { x: 48.0, z: 3.5, scale: 1.1, variant: 'deep', whitewash: false, ringRadius: 0.9 },

      // --- GYM COURT ICONIC GIANT TREE & NNW PERIMETER ---
      { x: 56.0, z: -28.0, scale: 1.54, variant: 'deep', whitewash: true, ringRadius: 1.45, benchAngles: [Math.PI * 0.5, -Math.PI * 0.5], spreadFactor: 1.14 },
      { x: 55.0, z: -92.0, scale: 1.2, variant: 'emerald', whitewash: false },
      { x: 72.0, z: -94.0, scale: 1.24, variant: 'deep', whitewash: false },
      { x: 86.0, z: -42.0, scale: 1.38, variant: 'deep', whitewash: false },
      { x: 86.0, z: -66.0, scale: 1.42, variant: 'emerald', whitewash: false },
      { x: 86.0, z: -90.0, scale: 1.34, variant: 'deep', whitewash: false },

      // --- LUSH TROPICAL CANOPY BACKDROP BEHIND DÃY C (X < -67) ---
      { x: -74.0, z: -34.0, scale: 1.44, variant: 'deep', whitewash: false },
      { x: -76.0, z: -50.0, scale: 1.52, variant: 'emerald', whitewash: false },
      { x: -74.0, z: -66.0, scale: 1.48, variant: 'deep', whitewash: false },
      { x: -76.0, z: -82.0, scale: 1.55, variant: 'emerald', whitewash: false },
      { x: -74.0, z: -98.0, scale: 1.46, variant: 'deep', whitewash: false },
      { x: -76.0, z: -115.0, scale: 1.42, variant: 'emerald', whitewash: false },

      // --- REAR BOUNDARY & STAGE/AUDITORIUM GAP CANOPY ---
      { x: -14.0, z: -110.0, scale: 1.3, variant: 'deep', whitewash: false },
      { x: -5.5, z: -111.5, scale: 1.22, variant: 'emerald', whitewash: false },
      { x: -56.0, z: -132.0, scale: 1.38, variant: 'deep', whitewash: false },
      { x: -54.0, z: -148.0, scale: 1.35, variant: 'emerald', whitewash: false },
      { x: -14.0, z: -146.0, scale: 1.32, variant: 'deep', whitewash: false },
      { x: 18.0, z: -153.5, scale: 1.34, variant: 'emerald', whitewash: false },
      { x: 48.0, z: -153.5, scale: 1.38, variant: 'deep', whitewash: false },
      { x: 76.0, z: -152.5, scale: 1.32, variant: 'emerald', whitewash: false },
      { x: 98.5, z: -128.0, scale: 1.4, variant: 'deep', whitewash: false }
    ];

    specs.forEach((spec, idx) => {
      this.spawnOrganicTropicalTree(spec, idx, colliders);
    });
  }

  private spawnOrganicTropicalTree(spec: TreeSpec, idx: number, colliders: ColliderBox[]): void {
    const rng = makeRng(19750 + idx * 919);
    const sc = spec.scale;
    const spread = spec.spreadFactor ?? 1.0;
    const lift = spec.canopyLift ?? 0.0;
    // Smart shadow hygiene: skip shadow casting on far perimeter trees (Z < -105, X < -58, or X > 65)
    const castTreeShadow = !(spec.z < -105 || spec.x < -58 || spec.x > 65);
    // Keep the 3 iconic foreground plaza/monument hero trees gently swaying; batch all other 48 crowns statically!
    const animateCanopy = idx === 0 || idx === 1 || idx === 3;

    const treeGroup = new THREE.Group();
    treeGroup.position.set(spec.x, 0, spec.z);

    // Soft ground contact shadow decal (excluded from GTAO, never casts shadow)
    const aoSize = 7.4 * sc * spread;
    const ao = new THREE.Mesh(new THREE.PlaneGeometry(aoSize, aoSize), this.mats.contactShadow);
    ao.rotation.x = -Math.PI / 2;
    ao.position.y = 0.025;
    ao.castShadow = false;
    ao.userData.noGTAO = true;
    treeGroup.add(ao);

    // Optional concrete schoolyard tree ring curb + rich dark soil bed
    if (spec.ringRadius) {
      this.addConcreteTreeRing(treeGroup, spec.ringRadius);
    }

    // 1) ORGANIC 5-POINT CURVED TAPERED TRUNK (with flared root buttresses & seamless 1.2m whitewashed base!)
    const trunkH = (3.35 + rng() * 0.45) * sc + lift;
    const trunkBaseR = (0.29 + rng() * 0.05) * sc;
    const trunkTopR = trunkBaseR * 0.56;

    const leanX = (rng() - 0.5) * 0.42 * sc;
    const leanZ = (rng() - 0.5) * 0.42 * sc;
    const midBendX = (rng() - 0.5) * 0.28 * sc;
    const midBendZ = (rng() - 0.5) * 0.28 * sc;

    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(midBendX * 0.35, trunkH * 0.24, midBendZ * 0.35),
      new THREE.Vector3(midBendX, trunkH * 0.52, midBendZ),
      new THREE.Vector3(leanX * 0.72 + midBendX * 0.3, trunkH * 0.78, leanZ * 0.72 + midBendZ * 0.3),
      new THREE.Vector3(leanX, trunkH, leanZ)
    ]);

    const trunkSegs = 12;
    const trunkFrames = trunkCurve.computeFrenetFrames(trunkSegs, false);
    const flarePhase = rng() * Math.PI * 2;
    const barkGeos: THREE.BufferGeometry[] = [];

    if (spec.whitewash) {
      // whitewashedBark texture has feathered lime whitewash over bottom ~58% (v=0..0.58) & pure dark bark on top (v=0.66..1).
      // Mapping v=[0..1] over the lower ~2.05m puts the feathered lime line cleanly at ~1.2m with an invisible bark-to-bark join!
      const splitRing = clamp(Math.round((2.05 / trunkH) * trunkSegs), 3, trunkSegs - 2);
      const lowerGeo = buildTaperedTubeSegment(
        trunkCurve,
        trunkFrames,
        trunkSegs,
        0,
        splitRing,
        10,
        trunkBaseR,
        trunkTopR,
        0.34,
        flarePhase,
        1.0,
        true
      );
      const lowerMesh = new THREE.Mesh(lowerGeo, this.mats.whitewashedBark);
      lowerMesh.castShadow = castTreeShadow;
      lowerMesh.receiveShadow = true;
      treeGroup.add(lowerMesh);

      const upperGeo = buildTaperedTubeSegment(
        trunkCurve,
        trunkFrames,
        trunkSegs,
        splitRing,
        trunkSegs,
        10,
        trunkBaseR,
        trunkTopR,
        0.34,
        flarePhase,
        0.95
      );
      barkGeos.push(upperGeo);
    } else {
      barkGeos.push(
        buildTaperedTubeSegment(
          trunkCurve,
          trunkFrames,
          trunkSegs,
          0,
          trunkSegs,
          10,
          trunkBaseR,
          trunkTopR,
          0.36,
          flarePhase,
          1.1
        )
      );
    }

    // 2) CURVED 5-POINT PRIMARY LIMBS + SECONDARY FORKS + VOLUMETRIC CROWN LOBES
    const lobes: { center: THREE.Vector3; radius: number; cards: number }[] = [];
    const limbCount = sc > 1.3 ? 6 : 5;
    const forkOrigin = trunkCurve.getPointAt(0.84);
    const crownTop = trunkCurve.getPointAt(1.0);

    for (let b = 0; b < limbCount; b++) {
      const ang = (b / limbCount) * Math.PI * 2 + (rng() - 0.5) * 0.42;
      const reach = (2.15 + rng() * 0.95) * sc * spread;
      const tipY = trunkH + (1.45 + rng() * 1.1) * sc;

      const startPt = trunkCurve.getPointAt(0.76 + (b % 3) * 0.08);
      const dirX = Math.cos(ang);
      const dirZ = Math.sin(ang);
      const sideX = -dirZ;
      const sideZ = dirX;
      const swaySign = rng() > 0.5 ? 1 : -1;

      const limbCurve = new THREE.CatmullRomCurve3([
        startPt.clone(),
        new THREE.Vector3(
          startPt.x + dirX * reach * 0.26 + sideX * swaySign * 0.14 * sc,
          startPt.y + (tipY - startPt.y) * 0.38,
          startPt.z + dirZ * reach * 0.26 + sideZ * swaySign * 0.14 * sc
        ),
        new THREE.Vector3(
          startPt.x + dirX * reach * 0.56 - sideX * swaySign * 0.1 * sc,
          startPt.y + (tipY - startPt.y) * 0.72,
          startPt.z + dirZ * reach * 0.56 - sideZ * swaySign * 0.1 * sc
        ),
        new THREE.Vector3(
          startPt.x + dirX * reach * 0.82,
          startPt.y + (tipY - startPt.y) * 0.93,
          startPt.z + dirZ * reach * 0.82
        ),
        new THREE.Vector3(startPt.x + dirX * reach, tipY, startPt.z + dirZ * reach)
      ]);

      const limbSegs = 8;
      const limbFrames = limbCurve.computeFrenetFrames(limbSegs, false);
      const limbR0 = trunkTopR * (0.58 + rng() * 0.14);
      const limbR1 = limbR0 * 0.26;
      barkGeos.push(
        buildTaperedTubeSegment(limbCurve, limbFrames, limbSegs, 0, limbSegs, 7, limbR0, limbR1, 0, 0, 0.72)
      );

      // Foliage lobe around primary limb tip
      const tipPt = limbCurve.getPointAt(1.0);
      lobes.push({
        center: new THREE.Vector3(tipPt.x, tipPt.y + 0.32 * sc, tipPt.z),
        radius: (1.58 + rng() * 0.42) * sc * spread,
        cards: sc > 1.25 ? 9 : 7
      });

      // Secondary fork branch springing midway along limb for authentic canopy wood structure
      const forkStart = limbCurve.getPointAt(0.55);
      const forkAng = ang + (b % 2 === 0 ? 0.58 : -0.58) + (rng() - 0.5) * 0.22;
      const forkReach = reach * (0.48 + rng() * 0.16);
      const forkEnd = new THREE.Vector3(
        forkStart.x + Math.cos(forkAng) * forkReach,
        forkStart.y + (0.95 + rng() * 0.65) * sc,
        forkStart.z + Math.sin(forkAng) * forkReach
      );
      const forkMid = forkStart.clone().lerp(forkEnd, 0.5);
      forkMid.y += 0.24 * sc;
      const forkCurve = new THREE.CatmullRomCurve3([forkStart, forkMid, forkEnd]);
      const forkFrames = forkCurve.computeFrenetFrames(5, false);
      barkGeos.push(
        buildTaperedTubeSegment(forkCurve, forkFrames, 5, 0, 5, 5, limbR0 * 0.46, limbR1 * 0.55, 0, 0, 0.55)
      );

      lobes.push({
        center: new THREE.Vector3(forkEnd.x, forkEnd.y + 0.22 * sc, forkEnd.z),
        radius: (1.28 + rng() * 0.34) * sc * spread,
        cards: 5
      });
    }

    // Authentic Historic Bomb-Casing School Bell (Kẻng bom) suspended from a gnarled low limb!
    if (spec.hasBombBell) {
      const bdx = spec.bombBellBranch?.dx ?? 2.25;
      const bdz = spec.bombBellBranch?.dz ?? 1.85;
      const bRotY = spec.bombBellBranch?.rotY ?? 0.0;
      const bellBranchCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(forkOrigin.x * 0.45, 2.72, forkOrigin.z * 0.45),
        new THREE.Vector3(bdx * 0.25, 3.04, bdz * 0.25),
        new THREE.Vector3(bdx * 0.54, 3.22, bdz * 0.54),
        new THREE.Vector3(bdx * 0.82, 3.26, bdz * 0.82),
        new THREE.Vector3(bdx, 3.42, bdz)
      ]);
      const bbFrames = bellBranchCurve.computeFrenetFrames(8, false);
      barkGeos.push(buildTaperedTubeSegment(bellBranchCurve, bbFrames, 8, 0, 8, 7, 0.175, 0.085, 0, 0, 0.9));

      const hangPt = bellBranchCurve.getPointAt(0.78);
      this.attachHistoricBombBell(treeGroup, hangPt, bRotY);
    }

    // Merge all upper trunk + primary & secondary limbs into a single mesh (batched globally across all trees!)
    const barkMesh = new THREE.Mesh(mergeSimpleGeos(barkGeos), this.mats.treeBark);
    barkMesh.castShadow = castTreeShadow;
    barkMesh.receiveShadow = true;
    treeGroup.add(barkMesh);

    // 3) UPPER UMBRELLA CROWN DOME LOBES + MERGED SPHERICAL-NORMAL VOLUMETRIC FOLIAGE MESH
    lobes.push(
      {
        center: new THREE.Vector3(crownTop.x, crownTop.y + 2.15 * sc, crownTop.z),
        radius: 2.15 * sc * spread,
        cards: sc > 1.25 ? 14 : 11
      },
      {
        center: new THREE.Vector3(crownTop.x + 0.85 * sc * spread, crownTop.y + 1.65 * sc, crownTop.z - 0.65 * sc * spread),
        radius: 1.65 * sc * spread,
        cards: 8
      },
      {
        center: new THREE.Vector3(crownTop.x - 0.85 * sc * spread, crownTop.y + 1.55 * sc, crownTop.z + 0.72 * sc * spread),
        radius: 1.62 * sc * spread,
        cards: 8
      }
    );

    const canopyPivot = new THREE.Group();
    canopyPivot.position.set(0, trunkH * 0.7, 0);
    // Shift lobes into canopyPivot local space so breeze sways smoothly around the crown fork!
    for (const l of lobes) l.center.y -= trunkH * 0.7;

    const crownGeo = buildVolumetricCrownGeometry(lobes, rng, spec.variant !== 'bougainvillea');
    const crownMesh = new THREE.Mesh(crownGeo, this.foliageMats[spec.variant]);
    crownMesh.castShadow = castTreeShadow;
    crownMesh.receiveShadow = true;
    crownMesh.userData.noGTAO = true;
    canopyPivot.add(crownMesh);

    treeGroup.add(canopyPivot);
    if (animateCanopy) {
      this.dynamicRoots.add(canopyPivot);
      this.treeCanopies.push({
        obj: canopyPivot,
        phase: idx * 0.93,
        ampZ: 0.011 / Math.sqrt(sc),
        ampX: 0.0075 / Math.sqrt(sc),
        freq: 0.75 + (idx % 5) * 0.08
      });
    }

    // Classic white Vietnamese stone benches (ghế đá) tucked cleanly underneath shade tree!
    if (spec.benchAngles) {
      const benchDist = (spec.ringRadius ?? 1.0) + 0.88;
      for (const ang of spec.benchAngles) {
        const bx = spec.x + Math.cos(ang) * benchDist;
        const bz = spec.z + Math.sin(ang) * benchDist;
        // Bench faces outward from tree toward courtyard/path
        const rotY = Math.atan2(Math.cos(ang), Math.sin(ang));
        this.addVietnameseStoneBench(bx, bz, rotY, colliders);
      }
    }

    this.natureRoot.add(treeGroup);

    // Trunk / tree-ring collision box
    const colR = spec.ringRadius ? Math.min(spec.ringRadius * 0.85, trunkBaseR * 1.9) : trunkBaseR * 1.35;
    colliders.push({
      minX: spec.x - colR,
      maxX: spec.x + colR,
      minY: 0,
      maxY: 3.0,
      minZ: spec.z - colR,
      maxZ: spec.z + colR
    });
  }

  /** Raised beveled circular schoolyard concrete tree curb ring + dark mulch soil disc (non-shadow-casting!) */
  private addConcreteTreeRing(parent: THREE.Group, radius: number): void {
    const outerRing = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius + 0.06, 0.16, 20, 1, true),
      this.mats.planterCurb
    );
    outerRing.position.y = 0.08;
    outerRing.castShadow = false;
    outerRing.receiveShadow = true;

    const rimTop = new THREE.Mesh(
      new THREE.TorusGeometry(radius - 0.04, 0.065, 8, 22),
      this.mats.planterCurb
    );
    rimTop.rotation.x = Math.PI / 2;
    rimTop.position.y = 0.14;
    rimTop.castShadow = false;
    rimTop.receiveShadow = true;

    const soil = new THREE.Mesh(new THREE.CircleGeometry(radius - 0.08, 18), this.soilMat);
    soil.rotation.x = -Math.PI / 2;
    soil.position.y = 0.11;
    soil.castShadow = false;
    soil.receiveShadow = true;

    parent.add(outerRing, rimTop, soil);
  }

  /**
   * Authentic Historic Bomb-Casing School Bell (`Kẻng bom`) suspended by iron chains
   * from a gnarled low limb (matched to doc2025_historic_bomb_bell.jpg!).
   */
  private attachHistoricBombBell(treeGroup: THREE.Group, hangPoint: THREE.Vector3, rotY = 0): void {
    const pivot = new THREE.Group();
    pivot.position.copy(hangPoint);
    pivot.rotation.y = rotY;

    // Branch collar iron loops
    for (const dx of [-0.28, 0.28]) {
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.015, 8, 14), this.mats.darkSteelRail);
      collar.position.set(dx, 0.02, 0);
      collar.rotation.y = Math.PI / 2;
      pivot.add(collar);

      // Forged iron chain links dropping down ~0.82m
      for (let k = 0; k < 11; k++) {
        const link = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.008, 6, 10), this.mats.darkSteelRail);
        link.position.set(dx, -0.08 - k * 0.068, 0);
        link.rotation.y = k % 2 === 0 ? 0 : Math.PI / 2;
        link.castShadow = true;
        pivot.add(link);
      }
    }

    // Thick-walled hollow bomb-casing cylinder via LatheGeometry (open dark hollow mouth visible!)
    const bellGroup = new THREE.Group();
    bellGroup.position.set(0, -0.88, 0);
    bellGroup.rotation.z = Math.PI / 2 - 0.06; // Suspended near-horizontal with slight historic tilt

    const profile: THREE.Vector2[] = [
      new THREE.Vector2(0.132, -0.52), // Inner hollow open mouth rim
      new THREE.Vector2(0.168, -0.52), // Outer thick iron lip
      new THREE.Vector2(0.176, -0.36),
      new THREE.Vector2(0.182, 0.08),
      new THREE.Vector2(0.162, 0.38),
      new THREE.Vector2(0.118, 0.49), // Tapered rear shoulder
      new THREE.Vector2(0.062, 0.54),
      new THREE.Vector2(0.062, 0.47),
      new THREE.Vector2(0.134, 0.32),
      new THREE.Vector2(0.132, -0.52) // Return down inner wall
    ];
    const bellGeo = new THREE.LatheGeometry(profile, 22);
    const bellMesh = new THREE.Mesh(bellGeo, this.bombBellMat);
    bellMesh.castShadow = true;
    bellMesh.receiveShadow = true;
    bellGroup.add(bellMesh);

    // Deep pitch-black inner cavity backing so mouth reads authentically hollow like doc2025_historic_bomb_bell.jpg
    const cavityMat = new THREE.MeshBasicMaterial({ color: 0x090807, side: THREE.DoubleSide });
    const cavity = new THREE.Mesh(new THREE.CylinderGeometry(0.128, 0.128, 0.8, 16, 1, true), cavityMat);
    cavity.position.y = -0.08;
    bellGroup.add(cavity);
    const cavityCap = new THREE.Mesh(new THREE.CircleGeometry(0.128, 16), cavityMat);
    cavityCap.rotation.x = Math.PI / 2;
    cavityCap.position.y = 0.32;
    bellGroup.add(cavityCap);

    // Twin iron mounting bands around casing
    for (const by of [-0.28, 0.26]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.182, 0.017, 8, 20), this.mats.darkSteelRail);
      band.rotation.x = Math.PI / 2;
      band.position.y = by;
      bellGroup.add(band);
    }
    pivot.add(bellGroup);

    // Hanging wooden & iron striker mallet (`dùi đánh kẻng`) beside the bomb casing
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.8, 5), this.mats.darkSteelRail);
    cord.position.set(0.62, -0.44, 0.06);
    const striker = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.022, 0.46, 8), this.mats.teakWood);
    striker.position.set(0.62, -0.98, 0.06);
    striker.rotation.z = 0.14;
    striker.castShadow = true;
    pivot.add(cord, striker);

    treeGroup.add(pivot);
    this.dynamicRoots.add(pivot);
    this.bombBellPivots.push(pivot);
  }

  /** Classic curved Vietnamese schoolyard stone bench (`ghế đá`) cycling authentic alumni plaques (`A3`, `Đông Nam`, `50 Năm`)! */
  private addVietnameseStoneBench(x: number, z: number, rotY: number, colliders: ColliderBox[]): void {
    const style = this.benchIdx++ % 3;
    const seatMat = style === 1 ? this.mats.speckledGranite : this.stoneBenchSeatMat;
    const plaqueMat =
      style === 0
        ? this.mats.benchInscriptionA3
        : style === 1
          ? this.mats.benchInscriptionDongNam
          : this.stoneBenchBackMat;

    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    // Two sculpted curved terrazzo/granite legs
    for (const lx of [-0.54, 0.54]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 0.46), seatMat);
      leg.position.set(lx, 0.21, 0);
      leg.castShadow = true;
      leg.receiveShadow = true;
      g.add(leg);

      // Rear backrest brace strut
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 0.08), seatMat);
      strut.position.set(lx, 0.62, -0.22);
      strut.rotation.x = -0.22;
      strut.castShadow = true;
      strut.receiveShadow = true;
      g.add(strut);
    }

    // Thick gently curved terrazzo/granite seat slab
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.065, 0.44), seatMat);
    seat.position.set(0, 0.44, 0.02);
    seat.castShadow = true;
    seat.receiveShadow = true;
    g.add(seat);

    // Gently reclined backrest slab + verbatim front alumni donation plaque (single-material for auto-batching!)
    const backGroup = new THREE.Group();
    backGroup.position.set(0, 0.76, -0.23);
    backGroup.rotation.x = -0.22;

    const back = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.34, 0.055), seatMat);
    back.castShadow = true;
    back.receiveShadow = true;

    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 0.32), plaqueMat);
    plaque.position.z = 0.0295;
    plaque.castShadow = false;
    plaque.receiveShadow = true;

    backGroup.add(back, plaque);
    g.add(backGroup);

    const ao = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 0.95), this.mats.contactShadow);
    ao.rotation.x = -Math.PI / 2;
    ao.position.y = 0.02;
    ao.castShadow = false;
    ao.userData.noGTAO = true;
    g.add(ao);

    this.natureRoot.add(g);

    const hw = Math.abs(Math.cos(rotY)) * 0.74 + Math.abs(Math.sin(rotY)) * 0.32;
    const hd = Math.abs(Math.sin(rotY)) * 0.74 + Math.abs(Math.cos(rotY)) * 0.32;
    colliders.push({
      minX: x - hw,
      maxX: x + hw,
      minY: 0,
      maxY: 0.95,
      minZ: z - hd,
      maxZ: z + hd
    });
  }

  // =========================================================================
  // 2. FRONT-RIGHT MONUMENT ISLAND SIGNATURE PROPS (X = +7..+18.5, Z = -12..-24)
  // =========================================================================
  private buildMonumentIslandProps(colliders: ColliderBox[]): void {
    // A) White Curved Metal Garden Trellis Archway draped in vivid Magenta Bougainvillea & Hanging Orchid Pots!
    // Positioned at (X = +16.2, Z = -14.4) for clean breathing room beside the 50-year Crest & Boulder!
    this.buildBougainvilleaTrellisArch(16.2, -14.4, -0.52, colliders);

    // B) 2 Classic Shaded Metal Garden Swing Benches (`ghế xích đu`) tucked behind Boulder & 50-year Crest
    // (100% clear of the front sightline from Spot 2 (5.8, -10.8) -> Boulder (12.5, -18.5)!)
    this.buildShadedSwingBench(16.8, -21.7, -2.05, 0, colliders);
    this.buildShadedSwingBench(9.1, -22.2, 0.72, 1, colliders);

    // C) Lush ornamental flowering & emerald accent shrubs inside Monument Island corners
    // (Well clear of Boulder at +12.5,-18.5, 50-yr Crest at +15.8,-19.2, and Spot 2 sightline!)
    const islandShrubs: [number, number, number, FoliageVariant][] = [
      [8.0, -19.2, 0.85, 'bougainvillea'],
      [8.2, -14.0, 0.82, 'deep'],
      [17.5, -12.7, 0.86, 'bougainvillea'],
      [11.6, -12.8, 0.76, 'emerald'],
      [13.4, -22.8, 0.84, 'deep']
    ];
    islandShrubs.forEach(([sx, sz, sc, variant], i) => {
      this.addVolumetricShrub(sx, sz, sc, variant, 7200 + i * 97, 0.16);
    });
  }

  /**
   * White tubular-steel curved garden trellis archway with horizontal ladder rungs,
   * climbing magenta bougainvillea vines & 6 hanging perforated terracotta orchid pots!
   */
  private buildBougainvilleaTrellisArch(cx: number, cz: number, rotY: number, colliders: ColliderBox[]): void {
    const g = new THREE.Group();
    g.position.set(cx, 0.18, cz); // Sits cleanly atop the Monument Lawn Island turf
    g.rotation.y = rotY;

    const whiteSteel = new THREE.MeshStandardMaterial({
      color: 0xf1f5f8,
      roughness: 0.34,
      metalness: 0.45
    });

    const archSpan = 3.1;
    const archDepth = 2.0;
    const archH = 3.15;
    const ribZs = [-archDepth * 0.5, 0, archDepth * 0.5];

    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-archSpan * 0.5, 0, 0),
      new THREE.Vector3(-archSpan * 0.49, archH * 0.56, 0),
      new THREE.Vector3(-archSpan * 0.34, archH * 0.9, 0),
      new THREE.Vector3(0, archH, 0),
      new THREE.Vector3(archSpan * 0.34, archH * 0.9, 0),
      new THREE.Vector3(archSpan * 0.49, archH * 0.56, 0),
      new THREE.Vector3(archSpan * 0.5, 0, 0)
    ]);

    // 3 curved white steel arched ribs + concrete footing pads
    const ribGeo = new THREE.TubeGeometry(archCurve, 28, 0.036, 8, false);
    for (const rz of ribZs) {
      const rib = new THREE.Mesh(ribGeo, whiteSteel);
      rib.position.z = rz;
      rib.castShadow = true;
      rib.receiveShadow = true;
      g.add(rib);

      for (const sx of [-archSpan * 0.5, archSpan * 0.5]) {
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.34, 10), this.mats.planterCurb);
        foot.position.set(sx, -0.04, rz);
        foot.receiveShadow = true;
        g.add(foot);
      }
    }

    // 11 horizontal tubular steel ladder rungs spanning across the arch ribs (exact match to photo!)
    const rungCount = 11;
    const rungPts: THREE.Vector3[] = [];
    for (let i = 1; i <= rungCount; i++) {
      const t = i / (rungCount + 1);
      const pt = archCurve.getPointAt(t);
      rungPts.push(pt);
      const rung = new THREE.Mesh(
        new THREE.CylinderGeometry(0.02, 0.02, archDepth + 0.08, 7),
        whiteSteel
      );
      rung.rotation.x = Math.PI / 2;
      rung.position.set(pt.x, pt.y, 0);
      rung.castShadow = true;
      rung.receiveShadow = true;
      g.add(rung);
    }

    // Twisting woody bougainvillea stems climbing up both legs & cascading over top
    const rng = makeRng(202507);
    const vineGeos: THREE.BufferGeometry[] = [];
    for (const side of [-1, 1]) {
      for (let v = 0; v < 2; v++) {
        const zOff = (v === 0 ? -0.45 : 0.45) * archDepth * 0.55;
        const pts: THREE.Vector3[] = [];
        for (let k = 0; k <= 6; k++) {
          const u = k / 6;
          const t = side === -1 ? u * 0.58 : 1 - u * 0.58;
          const p = archCurve.getPointAt(t);
          pts.push(
            new THREE.Vector3(
              p.x + Math.sin(u * 9 + v) * 0.09,
              p.y + Math.cos(u * 7) * 0.06,
              zOff + Math.sin(u * 6 + side) * 0.16
            )
          );
        }
        const vc = new THREE.CatmullRomCurve3(pts);
        const vf = vc.computeFrenetFrames(14, false);
        vineGeos.push(buildTaperedTubeSegment(vc, vf, 14, 0, 14, 5, 0.045, 0.014, 0, 0, 2.0));
      }
    }
    const vineMesh = new THREE.Mesh(mergeSimpleGeos(vineGeos), this.mats.treeBark);
    vineMesh.castShadow = true;
    vineMesh.receiveShadow = true;
    g.add(vineMesh);

    // Rich draped volumetric foliage & vivid magenta bougainvillea blossom clusters along the trellis!
    const leafLobes: { center: THREE.Vector3; radius: number; cards: number }[] = [];
    const bloomLobes: { center: THREE.Vector3; radius: number; cards: number }[] = [];

    for (let i = 0; i < 11; i++) {
      const t = 0.14 + (i / 10) * 0.72;
      const p = archCurve.getPointAt(t);
      const zJit = (rng() - 0.5) * archDepth * 0.88;
      leafLobes.push({
        center: new THREE.Vector3(p.x + (rng() - 0.5) * 0.25, p.y + 0.12, zJit),
        radius: 0.58 + rng() * 0.22,
        cards: 5
      });
      bloomLobes.push({
        center: new THREE.Vector3(p.x + (rng() - 0.5) * 0.32, p.y + 0.22, (rng() - 0.5) * archDepth * 0.96),
        radius: 0.62 + rng() * 0.26,
        cards: 7
      });
    }

    const leafGeo = buildVolumetricCrownGeometry(leafLobes, rng, true);
    const leafMesh = new THREE.Mesh(leafGeo, this.foliageMats.emerald);
    leafMesh.castShadow = true;
    leafMesh.receiveShadow = true;
    leafMesh.userData.noGTAO = true;
    g.add(leafMesh);

    const bloomGeo = buildVolumetricCrownGeometry(bloomLobes, rng, false);
    const bloomMesh = new THREE.Mesh(bloomGeo, this.foliageMats.bougainvillea);
    bloomMesh.castShadow = true;
    bloomMesh.receiveShadow = true;
    bloomMesh.userData.noGTAO = true;
    g.add(bloomMesh);

    // 6 Hanging terracotta orchid pots suspended on slim wires under the inner trellis rungs!
    const orchidLeafGeo = applyUniformVertexColor(new THREE.PlaneGeometry(0.055, 0.28), 0x356828);
    const orchidBloomGeo = applyUniformVertexColor(new THREE.SphereGeometry(0.036, 6, 5), 0xd9268a);
    const potSlots = [1, 2, 3, 7, 8, 9];
    potSlots.forEach((slotIdx, pi) => {
      const anchor = rungPts[slotIdx];
      if (!anchor) return;
      const hangZ = (pi % 2 === 0 ? -0.52 : 0.52);
      const potGroup = new THREE.Group();
      potGroup.position.set(anchor.x * 0.92, anchor.y - 0.46, hangZ);

      // 3 thin wire hangers meeting at the rung
      for (let w = 0; w < 3; w++) {
        const wa = (w / 3) * Math.PI * 2;
        const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.46, 4), this.mats.chromeMetal);
        wire.position.set(Math.cos(wa) * 0.045, 0.23, Math.sin(wa) * 0.045);
        wire.rotation.z = Math.cos(wa) * 0.16;
        wire.rotation.x = -Math.sin(wa) * 0.16;
        potGroup.add(wire);
      }

      // Small hanging terracotta orchid pot (non-shadow-casting micro prop!)
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.075, 0.15, 10), this.mats.terracottaPot);
      pot.castShadow = false;
      potGroup.add(pot);

      // Arching dark-green orchid blades + magenta flower spray (batched together via matteVColMat!)
      for (let l = 0; l < 5; l++) {
        const la = (l / 5) * Math.PI * 2 + pi;
        const blade = new THREE.Mesh(orchidLeafGeo, this.matteVColMat);
        blade.position.set(Math.cos(la) * 0.09, 0.13, Math.sin(la) * 0.09);
        blade.rotation.y = -la;
        blade.rotation.x = 0.68;
        blade.userData.noGTAO = true;
        potGroup.add(blade);
      }
      for (let b = 0; b < 3; b++) {
        const ba = (b / 3) * Math.PI * 2 + pi * 0.7;
        const blossom = new THREE.Mesh(orchidBloomGeo, this.matteVColMat);
        blossom.position.set(Math.cos(ba) * 0.11, 0.2 + b * 0.035, Math.sin(ba) * 0.11);
        blossom.userData.noGTAO = true;
        potGroup.add(blossom);
      }

      g.add(potGroup);
    });

    // Subtle fallen magenta petals beneath the trellis on the lawn (batched with orchids via matteVColMat!)
    for (let f = 0; f < 18; f++) {
      const petalGeo = applyUniformVertexColor(new THREE.CircleGeometry(0.045 + rng() * 0.03, 5), 0xd9268a);
      const petal = new THREE.Mesh(petalGeo, this.matteVColMat);
      petal.rotation.x = -Math.PI / 2;
      petal.rotation.z = rng() * Math.PI;
      petal.position.set((rng() - 0.5) * 3.2, 0.025, (rng() - 0.5) * 2.2);
      petal.userData.noGTAO = true;
      g.add(petal);
    }

    this.natureRoot.add(g);

    // Colliders on the two trellis leg piers (center archway remains walkable!)
    for (const side of [-1, 1]) {
      const lx = cx + Math.cos(rotY) * side * (archSpan * 0.5);
      const lz = cz - Math.sin(rotY) * side * (archSpan * 0.5);
      colliders.push({
        minX: lx - 0.32,
        maxX: lx + 0.32,
        minY: 0,
        maxY: 2.6,
        minZ: lz - 0.95,
        maxZ: lz + 0.95
      });
    }
  }

  /**
   * Classic Vietnamese shaded metal garden swing bench (`ghế xích đu`) with A-frame steel legs,
   * curved weatherproof canopy awning, suspension chains, and slatted wood 2-seater bench!
   */
  private buildShadedSwingBench(
    x: number,
    z: number,
    rotY: number,
    idx: number,
    colliders: ColliderBox[]
  ): void {
    const g = new THREE.Group();
    g.position.set(x, 0.18, z);
    g.rotation.y = rotY;

    const frameW = 1.92;
    const legSpread = 1.24;
    const frameH = 1.96;

    // A-frame dark tubular steel legs on left & right (exact geometric join at topBar!)
    const legAngle = Math.atan2(legSpread * 0.5, frameH);
    const legLen = Math.hypot(frameH, legSpread * 0.5);
    for (const sx of [-frameW * 0.5, frameW * 0.5]) {
      for (const sz of [-legSpread * 0.5, legSpread * 0.5]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, legLen, 8), this.mats.darkSteelRail);
        leg.position.set(sx, frameH * 0.5, sz * 0.5);
        leg.rotation.x = sz > 0 ? -legAngle : legAngle;
        leg.castShadow = true;
        g.add(leg);
      }
      // Horizontal side cross-brace & lower runner bar
      const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, legSpread * 0.82, 7), this.mats.darkSteelRail);
      brace.rotation.x = Math.PI / 2;
      brace.position.set(sx, 0.42, 0);
      g.add(brace);

      const footBar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, legSpread + 0.1, 7), this.mats.darkSteelRail);
      footBar.rotation.x = Math.PI / 2;
      footBar.position.set(sx, 0.03, 0);
      g.add(footBar);

      // Anchored footing pad extending beneath turf surface so swing never floats regardless of lawn thickness
      const anchorPad = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, legSpread + 0.16), this.mats.planterCurb);
      anchorPad.position.set(sx, -0.09, 0);
      anchorPad.receiveShadow = true;
      g.add(anchorPad);
    }

    // Top main steel crossbar & rear stabilizer
    const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, frameW + 0.14, 10), this.mats.darkSteelRail);
    topBar.rotation.z = Math.PI / 2;
    topBar.position.set(0, frameH, 0);
    topBar.castShadow = true;
    g.add(topBar);

    const rearBar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, frameW, 8), this.mats.darkSteelRail);
    rearBar.rotation.z = Math.PI / 2;
    rearBar.position.set(0, 0.36, -legSpread * 0.42);
    g.add(rearBar);

    // Graceful curved overhead shade canopy awning (shared vertex-color fabric so both swings batch into 1 draw call!)
    const canopyHex = idx % 2 === 0 ? 0x26634b : 0x8a3338;
    const canopyCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, -0.68),
      new THREE.Vector3(0, 0.22, -0.34),
      new THREE.Vector3(0, 0.28, 0),
      new THREE.Vector3(0, 0.22, 0.34),
      new THREE.Vector3(0, 0, 0.68)
    ]);
    // Build curved canopy sheet cleanly across X
    const cSegs = 10;
    const cPos: number[] = [];
    const cIdx: number[] = [];
    const halfCW = (frameW + 0.24) * 0.5;
    for (let i = 0; i <= cSegs; i++) {
      const pt = canopyCurve.getPointAt(i / cSegs);
      cPos.push(-halfCW, frameH + 0.02 + pt.y, pt.z);
      cPos.push(halfCW, frameH + 0.02 + pt.y, pt.z);
      if (i < cSegs) {
        const r = i * 2;
        cIdx.push(r, r + 2, r + 1, r + 1, r + 2, r + 3);
      }
    }
    const canopyGeo = new THREE.BufferGeometry();
    canopyGeo.setAttribute('position', new THREE.Float32BufferAttribute(cPos, 3));
    canopyGeo.setIndex(cIdx);
    canopyGeo.computeVertexNormals();
    applyUniformVertexColor(canopyGeo, canopyHex);
    const canopyMesh = new THREE.Mesh(canopyGeo, this.swingCanopyVColMat);
    canopyMesh.castShadow = true;
    canopyMesh.receiveShadow = true;
    g.add(canopyMesh);

    // Front & back awning valance trim
    for (const vz of [-0.68, 0.68]) {
      const valGeo = applyUniformVertexColor(new THREE.BoxGeometry(frameW + 0.24, 0.14, 0.016), canopyHex);
      const val = new THREE.Mesh(valGeo, this.swingCanopyVColMat);
      val.position.set(0, frameH - 0.04, vz);
      val.castShadow = true;
      val.receiveShadow = true;
      g.add(val);
    }

    // Swinging 2-seater slatted wooden/metal bench hanging from topBar
    const swingPivot = new THREE.Group();
    swingPivot.position.set(0, frameH, 0);

    const seatW = 1.38;
    const hangDrop = 1.44;
    const subDy = hangDrop * 0.32;
    const subLen = Math.hypot(subDy, 0.22);
    const subAng = Math.atan2(0.22, subDy);
    for (const sx of [-seatW * 0.5, seatW * 0.5]) {
      // Main suspension rod + V-chains to front & back of seat frame
      const upperRod = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, hangDrop * 0.68, 6), this.mats.chromeMetal);
      upperRod.position.set(sx, -hangDrop * 0.34, 0);
      swingPivot.add(upperRod);

      for (const fz of [-0.22, 0.22]) {
        const subRod = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, subLen, 6), this.mats.chromeMetal);
        subRod.position.set(sx, -hangDrop + subDy * 0.5, fz * 0.5);
        subRod.rotation.x = fz > 0 ? -subAng : subAng;
        swingPivot.add(subRod);
      }

      // Contoured side armrests
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.5), this.mats.darkSteelRail);
      arm.position.set(sx, -hangDrop + 0.2, 0.02);
      swingPivot.add(arm);
    }

    // Slatted hardwood seat & reclined backrest (mahogany / teak wood)
    const slatMat = idx % 2 === 0 ? this.mats.mahoganyWood : this.mats.teakWood;
    for (let s = 0; s < 5; s++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(seatW - 0.04, 0.032, 0.075), slatMat);
      slat.position.set(0, -hangDrop + 0.01, -0.18 + s * 0.095);
      slat.castShadow = true;
      slat.receiveShadow = true;
      swingPivot.add(slat);
    }
    for (let b = 0; b < 4; b++) {
      const bSlat = new THREE.Mesh(new THREE.BoxGeometry(seatW - 0.04, 0.072, 0.03), slatMat);
      bSlat.position.set(0, -hangDrop + 0.14 + b * 0.105, -0.24 - b * 0.025);
      bSlat.rotation.x = -0.22;
      bSlat.castShadow = true;
      bSlat.receiveShadow = true;
      swingPivot.add(bSlat);
    }

    g.add(swingPivot);
    this.dynamicRoots.add(swingPivot);
    this.hangingSwings.push({
      obj: swingPivot,
      phase: idx * 2.1,
      ampZ: 0,
      ampX: 0.032,
      freq: 1.35 + idx * 0.18
    });

    const ao = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.8), this.mats.contactShadow);
    ao.rotation.x = -Math.PI / 2;
    ao.position.y = 0.02;
    ao.castShadow = false;
    ao.userData.noGTAO = true;
    g.add(ao);

    this.natureRoot.add(g);

    colliders.push({
      minX: x - 0.95,
      maxX: x + 0.95,
      minY: 0,
      maxY: 2.1,
      minZ: z - 0.85,
      maxZ: z + 0.85
    });
  }

  // =========================================================================
  // 3. ARCHED CURVED-FROND POTTED PALMS/CYCADS & LUSH ORNAMENTAL SHRUBS
  // =========================================================================
  private buildPottedPalmsAndShrubs(): void {
    // Shared arched drooping curved palm frond geometries (2 natural tiers: inner upright & outer drooping!)
    const outerFrondGeo = createCurvedPalmFrondGeo(0.54, 1.34, 0.68, 0.34);
    const innerFrondGeo = createCurvedPalmFrondGeo(0.42, 0.96, 0.72, 0.14);

    // Varied ceramic glazed colors (vertex-colored onto 1 shared glazedPotVColMat!) + ribbed terracottaPot
    const glazedPotHexes = [0, 0x1e5c4c, 0xded9cc, 0x254978];

    // Exact 2025 placements: flanking Stage steps, Admin Block entrance, Main Gate inner piers, & Dãy A entries!
    const potPlacements: { x: number; z: number; scale: number; potStyle: number }[] = [
      // Flanking the Stage steps (X = -4.5..+11.5, Z = -84.8 — leaves center steps wide open!)
      { x: -4.4, z: -84.8, scale: 1.08, potStyle: 0 },
      { x: -5.8, z: -85.8, scale: 0.96, potStyle: 1 },
      { x: 11.4, z: -84.8, scale: 1.08, potStyle: 0 },
      { x: 12.8, z: -85.8, scale: 0.96, potStyle: 1 },
      { x: -4.0, z: -86.6, scale: 0.88, potStyle: 2 },
      { x: 11.0, z: -86.6, scale: 0.88, potStyle: 2 },

      // Flanking Front-Right Admin Block (`Khu Hiệu Bộ`) entrance facing plaza (X = +20.4)
      { x: 20.4, z: -8.5, scale: 1.05, potStyle: 3 },
      { x: 20.4, z: -12.0, scale: 1.0, potStyle: 0 },
      { x: 20.4, z: -19.5, scale: 1.0, potStyle: 0 },
      { x: 20.4, z: -23.0, scale: 1.05, potStyle: 3 },
      { x: 20.4, z: -26.8, scale: 0.95, potStyle: 2 },

      // Flanking Main Gate inner piers cleanly outside central sightline
      { x: -6.8, z: -2.0, scale: 1.12, potStyle: 1 },
      { x: 6.8, z: -2.0, scale: 1.12, potStyle: 1 },

      // Flanking Dãy A signature twin stair-tower entrances
      { x: 16.0, z: -45.5, scale: 0.92, potStyle: 0 },
      { x: 16.0, z: -50.5, scale: 0.92, potStyle: 0 },
      { x: 16.0, z: -71.5, scale: 0.92, potStyle: 2 },
      { x: 16.0, z: -76.5, scale: 0.92, potStyle: 2 }
    ];

    potPlacements.forEach((p, idx) => {
      const g = new THREE.Group();
      g.position.set(p.x, 0, p.z);
      g.scale.setScalar(p.scale);

      const isTerracotta = p.potStyle === 0;
      const potHex = glazedPotHexes[p.potStyle % glazedPotHexes.length];
      const mat = isTerracotta ? this.mats.terracottaPot : this.glazedPotVColMat;
      const radialSides = isTerracotta ? 14 : 8; // Ribbed round terracotta OR octagonal glazed ceramic!

      const prepPotGeo = (geo: THREE.BufferGeometry) => (isTerracotta ? geo : applyUniformVertexColor(geo, potHex));

      // Sculpted planter pot body + foot ring + flared ceramic lip rim (all receiveShadow=true to merge cleanly!)
      const body = new THREE.Mesh(prepPotGeo(new THREE.CylinderGeometry(0.37, 0.25, 0.5, radialSides)), mat);
      body.position.y = 0.27;
      body.castShadow = true;
      body.receiveShadow = true;

      const foot = new THREE.Mesh(prepPotGeo(new THREE.CylinderGeometry(0.28, 0.26, 0.06, radialSides)), mat);
      foot.position.y = 0.03;
      foot.castShadow = true;
      foot.receiveShadow = true;

      const rim = new THREE.Mesh(prepPotGeo(new THREE.TorusGeometry(0.37, 0.038, 8, radialSides === 8 ? 8 : 16)), mat);
      rim.rotation.x = Math.PI / 2;
      rim.rotation.z = radialSides === 8 ? Math.PI / 8 : 0;
      rim.position.y = 0.51;
      rim.castShadow = true;
      rim.receiveShadow = true;

      // Dark moist potting soil disc + fibrous palm crown bulb
      const soil = new THREE.Mesh(new THREE.CircleGeometry(0.34, radialSides), this.soilMat);
      soil.rotation.x = -Math.PI / 2;
      soil.position.y = 0.485;
      soil.castShadow = false;
      soil.receiveShadow = true;

      const crownBulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), this.mats.treeBark);
      crownBulb.scale.set(1, 0.72, 1);
      crownBulb.position.y = 0.52;
      crownBulb.castShadow = false;
      crownBulb.receiveShadow = true;

      g.add(body, foot, rim, soil, crownBulb);

      // 8 outer gracefully arching & drooping curved palm fronds
      const outerCount = 8;
      for (let f = 0; f < outerCount; f++) {
        const piv = new THREE.Group();
        piv.position.y = 0.52;
        piv.rotation.y = (f / outerCount) * Math.PI * 2 + idx * 0.42;
        const frond = new THREE.Mesh(outerFrondGeo, this.mats.palmFrond);
        frond.rotation.x = 0.14 + (f % 2) * 0.08;
        frond.castShadow = true;
        frond.userData.noGTAO = true;
        piv.add(frond);
        g.add(piv);
      }

      // 5 inner steeper young palm fronds for dense natural botanical crown!
      const innerCount = 5;
      for (let f = 0; f < innerCount; f++) {
        const piv = new THREE.Group();
        piv.position.y = 0.55;
        piv.rotation.y = (f / innerCount) * Math.PI * 2 + 0.32 + idx * 0.6;
        const frond = new THREE.Mesh(innerFrondGeo, this.mats.palmFrond);
        frond.rotation.x = -0.18;
        frond.castShadow = false;
        frond.userData.noGTAO = true;
        piv.add(frond);
        g.add(piv);
      }

      const ao = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.35), this.mats.contactShadow);
      ao.rotation.x = -Math.PI / 2;
      ao.position.y = 0.02;
      ao.castShadow = false;
      ao.userData.noGTAO = true;
      g.add(ao);

      this.natureRoot.add(g);
    });

    // Lush manicured flowering bougainvillea & tropical shrubs flanking Stage ends & front fence edges
    const accentShrubs: [number, number, number, FoliageVariant][] = [
      [-6.8, -84.6, 0.82, 'bougainvillea'],
      [13.8, -84.6, 0.82, 'bougainvillea'],
      [-8.6, -1.6, 0.85, 'deep'],
      [18.8, -1.8, 0.92, 'emerald'],
      [19.2, -5.2, 0.82, 'bougainvillea'],
      [-23.0, -1.5, 0.88, 'deep'],
      [-34.0, -1.5, 0.92, 'emerald'],
      [38.5, -1.5, 0.95, 'deep']
    ];
    accentShrubs.forEach(([sx, sz, sc, variant], i) => {
      this.addVolumetricShrub(sx, sz, sc, variant, 8800 + i * 131);
    });
  }

  /** Volumetric spherical-normal leafy or flowering tropical shrub (zero geometric cones!) */
  private addVolumetricShrub(
    x: number,
    z: number,
    sc: number,
    variant: FoliageVariant,
    seed: number,
    baseY = 0
  ): void {
    const rng = makeRng(seed);
    const sg = new THREE.Group();
    sg.position.set(x, baseY, z);

    const lobes = [
      { center: new THREE.Vector3(0, 0.56 * sc, 0), radius: 0.64 * sc, cards: 8 },
      { center: new THREE.Vector3(0.32 * sc, 0.42 * sc, 0.22 * sc), radius: 0.46 * sc, cards: 5 },
      { center: new THREE.Vector3(-0.28 * sc, 0.44 * sc, -0.24 * sc), radius: 0.48 * sc, cards: 5 }
    ];
    const geo = buildVolumetricCrownGeometry(lobes, rng, variant !== 'bougainvillea');
    const mesh = new THREE.Mesh(geo, this.foliageMats[variant]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.noGTAO = true;
    sg.add(mesh);

    const ao = new THREE.Mesh(new THREE.PlaneGeometry(1.75 * sc, 1.75 * sc), this.mats.contactShadow);
    ao.rotation.x = -Math.PI / 2;
    ao.position.y = 0.022;
    ao.castShadow = false;
    ao.userData.noGTAO = true;
    sg.add(ao);

    this.natureRoot.add(sg);
  }

  // =========================================================================
  // 4. AUTHENTIC PARKED STUDENT BICYCLES & MOTORBIKES / SCOOTERS
  // =========================================================================
  private buildParkedBicyclesAndMotorbikes(): void {
    const bikeColors = [0xdc2626, 0x2563eb, 0xf8fafc, 0x16a34a, 0x475569, 0xea580c, 0x0ea5e9, 0x7c3aed];
    const scooterColors = [0xf8fafc, 0x1e293b, 0x991b1b, 0x1d4ed8, 0x3f6212, 0xb45309, 0x64748b];
    const rng = makeRng(202509);

    // 1) Neat double facing rows under the 65m `Nhà Xe` behind Dãy A (X = +33..+39, Z = -40..-84)
    for (let r = 0; r < 14; r++) {
      const zPos = -40.5 - r * 3.15;
      // Left row (X = +33.4, facing +X into aisle)
      const jitterL = (rng() - 0.5) * 0.16;
      const isScooterL = r % 3 === 0;
      const vL = isScooterL
        ? this.createRealisticScooter(scooterColors[r % scooterColors.length], false)
        : this.createRealisticBicycle(bikeColors[r % bikeColors.length]);
      vL.position.set(33.4 + (rng() - 0.5) * 0.25, 0, zPos);
      vL.rotation.y = Math.PI / 2 + jitterL;
      this.natureRoot.add(vL);

      // Right row (X = +38.6, facing -X into aisle)
      const jitterR = (rng() - 0.5) * 0.16;
      const isScooterR = (r + 1) % 3 === 0;
      const vR = isScooterR
        ? this.createRealisticScooter(scooterColors[(r + 3) % scooterColors.length], false)
        : this.createRealisticBicycle(bikeColors[(r + 4) % bikeColors.length]);
      vR.position.set(38.6 + (rng() - 0.5) * 0.25, 0, zPos + 0.75);
      vR.rotation.y = -Math.PI / 2 + jitterR;
      this.natureRoot.add(vR);
    }

    // 2) Neat row of teacher scooters & student bikes under the Front-Left Bike Shed (X = -19..-28, Z = -4.5)
    for (let i = 0; i < 9; i++) {
      const bx = -19.2 - i * 1.05;
      const isScooter = i < 5; // Teachers/staff motorbikes near Guardhouse, student bikes beside them
      const veh = isScooter
        ? this.createRealisticScooter(scooterColors[i % scooterColors.length], false)
        : this.createRealisticBicycle(bikeColors[i % bikeColors.length]);
      veh.position.set(bx, 0, -4.6 + (rng() - 0.5) * 0.22);
      veh.rotation.y = Math.PI + (rng() - 0.5) * 0.14;
      this.natureRoot.add(veh);
    }
    // (Note: The sky-blue roofed pavilion beside Dãy B [X∈-28..-22, Z∈-44..-24] is the real Outdoor Căn-tin,
    //  furnished by InteriorRoomsHalls.ts — bikes stay strictly in 65m Nhà Xe & Front-Left Bike Shed!)
  }

  // =========================================================================
  // 4B. AUTHENTIC 2025 COURTYARD & CORRIDOR MICRO-PROPS (SINK, 240L BINS, SWINGS, BOARDS, PA HORNS!)
  // =========================================================================
  private buildCourtyardAndCorridorMicroProps(colliders: ColliderBox[]): void {
    const addStatic = (
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      x: number,
      y: number,
      z: number,
      rotX = 0,
      rotY = 0,
      rotZ = 0
    ): void => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      if (rotX || rotY || rotZ) m.rotation.set(rotX, rotY, rotZ);
      m.castShadow = false; // Micro-props stay shadow-hygienic & auto-batch via batchStaticSubtree()!
      m.receiveShadow = true;
      this.natureRoot.add(m);
    };

    // 1) 6-FAUCET BRUSHED STAINLESS HANDWASHING TROUGH (`bồn rửa tay inox`) beside South end of Dãy A (X=+16.5, Z=-34.5)!
    //    Exact match to 2025_vlog_outdoor_stainless_5faucet_sink.jpg!
    const sinkX = 16.5;
    const sinkZ = -34.5;
    // Neat butter-yellow plumbing backsplash wall + concrete base plinth
    addStatic(new THREE.BoxGeometry(0.22, 2.05, 2.75), this.mats.innerYellowWall, sinkX + 0.36, 1.025, sinkZ);
    addStatic(new THREE.BoxGeometry(0.56, 0.28, 2.4), this.mats.planterCurb, sinkX + 0.04, 0.14, sinkZ);
    // Brushed stainless-steel 2.24m long handwashing trough basin + central drain pipe
    addStatic(new THREE.BoxGeometry(0.46, 0.34, 2.24), this.mats.chromeMetal, sinkX, 0.72, sinkZ);
    addStatic(new THREE.BoxGeometry(0.38, 0.06, 2.16), this.mats.darkSteelRail, sinkX - 0.01, 0.87, sinkZ);
    addStatic(new THREE.CylinderGeometry(0.032, 0.032, 0.56, 8), this.mats.chromeMetal, sinkX, 0.32, sinkZ);
    // 6 chrome water faucets spaced cleanly along the stainless backsplash
    for (let f = 0; f < 6; f++) {
      const fz = sinkZ - 0.9 + f * 0.36;
      addStatic(new THREE.CylinderGeometry(0.014, 0.014, 0.14, 6), this.mats.chromeMetal, sinkX + 0.18, 1.0, fz, 0, 0, Math.PI / 2);
      addStatic(new THREE.CylinderGeometry(0.012, 0.012, 0.08, 6), this.mats.chromeMetal, sinkX + 0.12, 0.96, fz);
      addStatic(new THREE.BoxGeometry(0.045, 0.02, 0.065), this.mats.aluminumFrame, sinkX + 0.18, 1.04, fz);
    }
    // Blue `CÔNG TRÌNH THANH NIÊN / TẮT KHI KHÔNG SỬ DỤNG` plaque + twin stainless towel-hook rails + 2-tier wire soap rack
    addStatic(new THREE.PlaneGeometry(0.36, 0.45), this.mats.youthSwitchPlaque, sinkX + 0.24, 1.62, sinkZ, 0, -Math.PI / 2);
    addStatic(new THREE.BoxGeometry(0.03, 0.04, 0.68), this.mats.chromeMetal, sinkX + 0.24, 1.32, sinkZ - 0.44);
    addStatic(new THREE.BoxGeometry(0.03, 0.04, 0.68), this.mats.chromeMetal, sinkX + 0.24, 1.32, sinkZ + 0.44);
    addStatic(new THREE.BoxGeometry(0.24, 0.32, 0.42), this.mats.aluminumFrame, sinkX + 0.13, 1.24, sinkZ + 1.02);
    // Stack of 4 bright crimson plastic stools beside the handwashing trough
    for (let s = 0; s < 4; s++) {
      addStatic(new THREE.BoxGeometry(0.28, 0.05, 0.28), this.mats.crimsonStool, sinkX + 0.02, 0.44 + s * 0.06, sinkZ - 1.56);
    }
    for (const sx of [-0.11, 0.11]) {
      for (const sz of [-0.11, 0.11]) {
        addStatic(new THREE.BoxGeometry(0.032, 0.44, 0.032), this.mats.crimsonStool, sinkX + 0.02 + sx, 0.22, sinkZ - 1.56 + sz);
      }
    }
    colliders.push({
      minX: sinkX - 0.34,
      maxX: sinkX + 0.52,
      minY: 0,
      maxY: 2.0,
      minZ: sinkZ - 1.45,
      maxZ: sinkZ + 1.45
    });

    // 2) PAIRED 240L BRIGHT-GREEN WHEELED PUBLIC TRASH BINS (`trashGreen240L`, matched to 2025_vlog_gym_exterior_green_trash_bins.jpg!)
    const binPairs: [number, number, number][] = [
      // Near Outdoor Căn-tin front entrance
      [-21.6, -24.4, Math.PI / 2],
      [-21.6, -25.22, Math.PI / 2],
      // Near Nhà Tập Đa Năng (Gym) porch (cleanly beside west edge of black granite porch on concrete court!)
      [49.1, -52.6, Math.PI / 2],
      [49.1, -53.45, Math.PI / 2],
      // Main Assembly Courtyard flanking Dãy A & Dãy B
      [16.8, -37.8, -Math.PI / 2],
      [16.8, -38.62, -Math.PI / 2],
      [-11.5, -37.8, Math.PI / 2],
      [-11.5, -38.62, Math.PI / 2],
      // South Shady Courtyard along Dãy C
      [-54.4, -55.0, Math.PI / 2],
      [-54.4, -55.82, Math.PI / 2],
      [-54.4, -88.0, Math.PI / 2],
      [-54.4, -88.82, Math.PI / 2]
    ];
    for (const [bx, bz, rotY] of binPairs) {
      const g = new THREE.Group();
      g.position.set(bx, 0, bz);
      g.rotation.y = rotY;
      // Tapered 240L HDPE green body + lip collar + hinged domed lid
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.25, 0.88, 4), this.mats.trashGreen240L);
      body.rotation.y = Math.PI / 4;
      body.position.y = 0.5;
      body.receiveShadow = true;
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.08, 0.58), this.mats.trashGreen240L);
      lid.position.set(0, 0.96, 0);
      lid.receiveShadow = true;
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.44, 6), this.tireMat);
      handle.rotation.z = Math.PI / 2;
      handle.position.set(0, 0.94, -0.32);
      g.add(body, lid, handle);
      // Twin rear rubber wheels
      for (const wx of [-0.24, 0.24]) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.055, 10), this.tireMat);
        w.rotation.z = Math.PI / 2;
        w.position.set(wx, 0.1, -0.24);
        g.add(w);
      }
      this.natureRoot.add(g);
    }

    // 3) 2 BLACK WROUGHT-IRON ALUMNI SWING BENCHES (`NIÊN KHÓA 1996-1999`) along Dãy C corridor alcoves (Z = -58, -86)!
    //    Matched to 2025_vlog_day_c_stairwell_teal_wall_and_swing.jpg (static-batched inside natureRoot!)
    for (const sz of [-58.0, -86.0]) {
      const sw = new THREE.Group();
      sw.position.set(-57.15, 0.48, sz); // Cleanly centered inside Dãy C corridor X∈[-58.1, -56.0], floorY=0.48!
      sw.rotation.y = Math.PI / 2; // Facing +X toward South Courtyard!
      const swW = 1.54;
      const swH = 1.78;
      const legAng = Math.atan2(0.42, swH);
      const legLen = Math.hypot(swH, 0.42);
      for (const sx of [-swW * 0.5, swW * 0.5]) {
        for (const fz of [-0.42, 0.42]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, legLen, 6), this.mats.darkSteelRail);
          leg.position.set(sx, swH * 0.5, fz * 0.5);
          leg.rotation.x = fz > 0 ? -legAng : legAng;
          sw.add(leg);
        }
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.84, 6), this.mats.darkSteelRail);
        bar.rotation.x = Math.PI / 2;
        bar.position.set(sx, 0.03, 0);
        sw.add(bar);
      }
      const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, swW + 0.08, 8), this.mats.darkSteelRail);
      topBar.rotation.z = Math.PI / 2;
      topBar.position.set(0, swH, 0);
      // Heritage top nameplate bar
      const headerBar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.2, 0.03), this.mats.darkSteelRail);
      headerBar.position.set(0, swH + 0.12, 0);
      sw.add(topBar, headerBar);
      // Twin iron suspension chains + maroon-red slatted steel 2-seater bench
      for (const sx of [-0.56, 0.56]) {
        const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.24, 5), this.mats.chromeMetal);
        chain.position.set(sx, swH - 0.62, 0);
        sw.add(chain);
      }
      for (let sl = 0; sl < 4; sl++) {
        const seatSlat = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.026, 0.075), this.mats.mahoganyWood);
        seatSlat.position.set(0, 0.48, -0.14 + sl * 0.095);
        const backSlat = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.068, 0.025), this.mats.mahoganyWood);
        backSlat.position.set(0, 0.62 + sl * 0.1, -0.22 - sl * 0.02);
        backSlat.rotation.x = -0.2;
        sw.add(seatSlat, backSlat);
      }
      this.natureRoot.add(sw);
    }

    // 4) BRIGHT-YELLOW 50×60cm ROOM NOTICE BOARDS (`yellowDoorNotice`) along Dãy A / B / C corridors!
    // Dãy A (xWall = 20.1, facing -X, bays = 14 from Z = -87..-33)
    const dayABay = 54.0 / 14;
    for (let i = 1; i < 14; i += 3) {
      const bzc = -87.0 + (i + 0.5) * dayABay;
      if (Math.abs(bzc - -48) < 3.0 || Math.abs(bzc - -74) < 3.0) continue;
      for (const fy of [0.55, 4.35]) {
        addStatic(new THREE.PlaneGeometry(0.5, 0.62), this.mats.yellowDoorNotice, 20.04, fy + 1.56, bzc - 1.62, 0, -Math.PI / 2);
      }
    }
    // Dãy B (xWall = -15.1, facing +X, bays = 14 from Z = -88..-33)
    const dayBBay = 55.0 / 14;
    for (let i = 1; i < 14; i += 3) {
      const bzc = -88.0 + (i + 0.5) * dayBBay;
      for (const fy of [0.5, 4.3]) {
        addStatic(new THREE.PlaneGeometry(0.5, 0.62), this.mats.yellowDoorNotice, -15.04, fy + 1.56, bzc - 1.62, 0, Math.PI / 2);
      }
    }
    // Dãy C (dcWallX = -58.1, facing +X, bays = 20 from Z = -118..-32; skip Bays 0..1 LỚP 12A08!)
    const dayCBay = 86.0 / 20;
    for (let i = 4; i < 20; i += 3) {
      const bzc = -118.0 + (i + 0.5) * dayCBay;
      for (const fy of [0.48, 4.28]) {
        addStatic(new THREE.PlaneGeometry(0.5, 0.62), this.mats.yellowDoorNotice, -58.04, fy + 1.56, bzc - 1.62, 0, Math.PI / 2);
      }
    }

    // 5) WHITE CONICAL PA HORN SPEAKERS (`loa nén trắng`) mounted high on 2F exterior columns!
    const hornPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.055, 0.0),
      new THREE.Vector2(0.062, 0.1),
      new THREE.Vector2(0.095, 0.18),
      new THREE.Vector2(0.185, 0.34),
      new THREE.Vector2(0.165, 0.34),
      new THREE.Vector2(0.075, 0.16)
    ];
    const hornGeo = new THREE.LatheGeometry(hornPts, 12);
    const horns: [number, number, number, number, number][] = [
      // Stage Building 2F golden pilasters facing +Z into Main Assembly Courtyard
      [-11.35, 7.35, -91.75, Math.PI / 2 + 0.25, 0.22],
      [18.35, 7.35, -91.75, Math.PI / 2 + 0.25, -0.22],
      // Dãy B front courtyard corner pillar facing into Front Plaza
      [-12.75, 7.25, -33.15, Math.PI / 2 + 0.28, 0.45],
      // Dãy A central stair-tower pillar facing across Assembly Courtyard
      [17.85, 7.35, -48.0, Math.PI / 2 + 0.25, -1.25]
    ];
    for (const [hx, hy, hz, rx, ry] of horns) {
      const hg = new THREE.Group();
      hg.position.set(hx, hy, hz);
      hg.rotation.y = ry;
      const bell = new THREE.Mesh(hornGeo, this.mats.stageWhiteWall);
      bell.rotation.x = rx;
      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.14), this.mats.darkSteelRail);
      bracket.position.set(0, -0.08, -0.06);
      hg.add(bell, bracket);
      this.natureRoot.add(hg);
    }
  }

  /** Detailed Vietnamese student bicycle (vertex-colored shared bikeFrameVColMat -> ALL 31 bike frames = 1 draw call!) */
  private createRealisticBicycle(colorHex: number): THREE.Group {
    const g = new THREE.Group();
    const paint = (geo: THREE.BufferGeometry) => applyUniformVertexColor(geo, colorHex);

    // Front & rear tires + silver wheel rims (parked under bike sheds -> no micro shadow casting!)
    for (const wz of [-0.54, 0.54]) {
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.028, 7, 16), this.tireMat);
      tire.rotation.y = Math.PI / 2;
      tire.position.set(0, 0.32, wz);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.011, 6, 14), this.mats.chromeMetal);
      rim.rotation.y = Math.PI / 2;
      rim.position.set(0, 0.32, wz);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.09, 6), this.mats.chromeMetal);
      hub.rotation.z = Math.PI / 2;
      hub.position.set(0, 0.32, wz);
      g.add(tire, rim, hub);
    }

    // Main frame tubes (down tube, seat tube, front fork, rear stays)
    const downTube = new THREE.Mesh(paint(new THREE.CylinderGeometry(0.016, 0.016, 0.72, 6)), this.bikeFrameVColMat);
    downTube.position.set(0, 0.56, -0.14);
    downTube.rotation.x = 0.85;

    const seatTube = new THREE.Mesh(paint(new THREE.CylinderGeometry(0.016, 0.016, 0.62, 6)), this.bikeFrameVColMat);
    seatTube.position.set(0, 0.64, 0.18);
    seatTube.rotation.x = -0.22;

    const frontFork = new THREE.Mesh(paint(new THREE.CylinderGeometry(0.015, 0.013, 0.72, 6)), this.bikeFrameVColMat);
    frontFork.position.set(0, 0.64, -0.45);
    frontFork.rotation.x = -0.24;

    const rearStay = new THREE.Mesh(paint(new THREE.CylinderGeometry(0.011, 0.011, 0.52, 5)), this.bikeFrameVColMat);
    rearStay.position.set(0, 0.45, 0.36);
    rearStay.rotation.x = Math.PI / 2 + 0.36;

    // Handlebar stem + curved chrome handlebars
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.52, 6), this.mats.chromeMetal);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 0.99, -0.37);

    // Classic Vietnamese front wire basket + rear luggage carrier
    const basket = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.22), this.mats.darkSteelRail);
    basket.position.set(0, 0.86, -0.54);

    const rack = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.025, 0.38), this.mats.chromeMetal);
    rack.position.set(0, 0.68, 0.52);

    // Saddle
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.24), this.tireMat);
    seat.position.set(0, 0.94, 0.22);

    // Slight realistic parked kickstand lean
    g.rotation.z = 0.07;
    g.add(downTube, seatTube, frontFork, rearStay, bar, basket, rack, seat);
    return g;
  }

  /** Realistic Vietnamese 50cc / Vision commuter scooter (vertex-colored shared scooterBodyVColMat -> ALL parked scooters = 1 draw call!) */
  private createRealisticScooter(colorHex: number, castShadow = true): THREE.Group {
    const g = new THREE.Group();
    const paint = (geo: THREE.BufferGeometry) => applyUniformVertexColor(geo, colorHex);

    // Wheels
    for (const wz of [-0.58, 0.56]) {
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 8, 16), this.tireMat);
      tire.rotation.y = Math.PI / 2;
      tire.position.set(0, 0.28, wz);
      tire.castShadow = castShadow;
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.07, 10), this.mats.aluminumFrame);
      rim.rotation.z = Math.PI / 2;
      rim.position.set(0, 0.28, wz);
      g.add(tire, rim);
    }

    // Front leg shield fairing + floorboard + rear body cowling
    const shield = new THREE.Mesh(paint(new THREE.BoxGeometry(0.38, 0.62, 0.22)), this.scooterBodyVColMat);
    shield.position.set(0, 0.64, -0.44);
    shield.rotation.x = -0.22;
    shield.castShadow = castShadow;

    const floor = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.09, 0.52), this.tireMat);
    floor.position.set(0, 0.28, -0.08);
    floor.castShadow = castShadow;

    const rearBody = new THREE.Mesh(paint(new THREE.BoxGeometry(0.4, 0.36, 0.72)), this.scooterBodyVColMat);
    rearBody.position.set(0, 0.54, 0.36);
    rearBody.castShadow = castShadow;

    // Dual scooter saddle + rear chrome grab rail
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.11, 0.66), this.tireMat);
    seat.position.set(0, 0.76, 0.32);
    seat.castShadow = castShadow;

    const grabRail = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.015, 6, 12, Math.PI), this.mats.chromeMetal);
    grabRail.rotation.x = Math.PI / 2;
    grabRail.position.set(0, 0.78, 0.68);

    // Handlebar head cowl + headlight + twin rearview mirrors
    const headCowl = new THREE.Mesh(paint(new THREE.BoxGeometry(0.34, 0.16, 0.2)), this.scooterBodyVColMat);
    headCowl.position.set(0, 1.02, -0.44);
    headCowl.castShadow = castShadow;

    const headlight = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.03), this.mats.lampGlow);
    headlight.position.set(0, 1.02, -0.54);

    for (const mx of [-0.24, 0.24]) {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.16, 5), this.mats.chromeMetal);
      stalk.position.set(mx * 0.75, 1.14, -0.42);
      stalk.rotation.z = mx > 0 ? -0.35 : 0.35;
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.055, 0.02), this.mats.darkSteelRail);
      mirror.position.set(mx, 1.21, -0.42);
      g.add(stalk, mirror);
    }

    // White license plate at rear
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.015), this.mats.creamTrim);
    plate.position.set(0, 0.42, 0.73);

    g.rotation.z = 0.05;
    g.add(shield, floor, rearBody, seat, grabRail, headCowl, headlight, plate);
    return g;
  }

  // =========================================================================
  // 5. 4-LANE QL1A HIGHWAY TRAFFIC (Đường Nguyễn Huệ, Z = +9..+24)
  // =========================================================================
  private buildQL1AHighwayTraffic(): void {
    // Vietnam right-hand traffic along 4-lane divided Đường Nguyễn Huệ (QL1A):
    // - Near carriageway (Z = +10.5 slow/motorbike lane, Z = +13.5 fast car lane): dir = +1 (Westbound/NNW +X)
    // - Far carriageway (Z = +19.5 fast car lane, Z = +22.5 slow/motorbike lane): dir = -1 (Eastbound/SSE -X)
    const headlightMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfff6d6,
      emissiveIntensity: 0.7,
      roughness: 0.1
    });
    const taillightMat = new THREE.MeshStandardMaterial({
      color: 0xcc1818,
      emissive: 0xff2424,
      emissiveIntensity: 0.6,
      roughness: 0.2
    });

    // 1) Sleek Clearcoat Sedans & SUVs on inner fast lanes (Z = +13.5 & Z = +19.5)
    const carConfigs: { x: number; laneZ: number; dir: 1 | -1; color: number; isSuv: boolean; speed: number }[] = [
      { x: -78, laneZ: 13.5, dir: 1, color: 0xf4f6f8, isSuv: false, speed: 12.2 },
      { x: 18, laneZ: 13.5, dir: 1, color: 0x1e3a5f, isSuv: true, speed: 11.4 },
      { x: 86, laneZ: 19.5, dir: -1, color: 0x991b1b, isSuv: false, speed: 12.6 },
      { x: -16, laneZ: 19.5, dir: -1, color: 0x334155, isSuv: true, speed: 11.8 },
      { x: -102, laneZ: 19.5, dir: -1, color: 0xd1d5db, isSuv: false, speed: 11.2 }
    ];

    for (const cfg of carConfigs) {
      const { group, wheels } = this.createSleekClearcoatCar(cfg.color, cfg.isSuv, headlightMat, taillightMat);
      group.position.set(cfg.x, 0, cfg.laneZ);
      if (cfg.dir === -1) group.rotation.y = Math.PI;
      this.natureRoot.add(group);
      this.dynamicRoots.add(group);
      this.vehicles.push({ mesh: group, wheels, wheelRadius: 0.34, dir: cfg.dir, speed: cfg.speed, laneZ: cfg.laneZ });
    }

    // 2) Iconic Blue Quảng Ngãi Bus (`XE BUÝT QUẢNG NGÃI - TƯ NGHĨA`) on Z = +13.5!
    const bus = this.createQuangNgaiBus(headlightMat, taillightMat);
    bus.group.position.set(-28, 0, 13.5);
    this.natureRoot.add(bus.group);
    this.dynamicRoots.add(bus.group);
    this.vehicles.push({ mesh: bus.group, wheels: bus.wheels, wheelRadius: 0.46, dir: 1, speed: 9.2, laneZ: 13.5 });

    // 3) Vietnamese Commuter Motorbikes / Scooters with Riders on outer lanes (Z = +10.5 & Z = +22.5)
    const riderPantsMat = new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.85 });
    const riderHelmetMat = new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      roughness: 0.22,
      clearcoat: 0.85
    });
    const riderConfigs: { x: number; laneZ: number; dir: 1 | -1; bikeColor: number; jacketColor: number; speed: number }[] = [
      { x: -64, laneZ: 10.5, dir: 1, bikeColor: 0xdc2626, jacketColor: 0x2563eb, speed: 8.6 },
      { x: -4, laneZ: 10.5, dir: 1, bikeColor: 0xf8fafc, jacketColor: 0x0f766e, speed: 9.4 },
      { x: 58, laneZ: 10.5, dir: 1, bikeColor: 0x1e293b, jacketColor: 0xb91c1c, speed: 8.2 },
      { x: 74, laneZ: 22.5, dir: -1, bikeColor: 0x1d4ed8, jacketColor: 0x334155, speed: 9.1 },
      { x: 12, laneZ: 22.5, dir: -1, bikeColor: 0x64748b, jacketColor: 0xd97706, speed: 8.4 },
      { x: -52, laneZ: 22.5, dir: -1, bikeColor: 0xf1f5f9, jacketColor: 0x15803d, speed: 8.9 }
    ];

    for (const rc of riderConfigs) {
      const { group, wheels } = this.createCommuterMotorbikeWithRider(
        rc.bikeColor,
        rc.jacketColor,
        riderPantsMat,
        riderHelmetMat
      );
      group.position.set(rc.x, 0, rc.laneZ);
      // Scooter local forward is -Z; rotate so forward points along +X (dir=1) or -X (dir=-1)
      group.rotation.y = rc.dir === 1 ? -Math.PI / 2 : Math.PI / 2;
      this.natureRoot.add(group);
      this.dynamicRoots.add(group);
      this.vehicles.push({ mesh: group, wheels, wheelRadius: 0.24, dir: rc.dir, speed: rc.speed, laneZ: rc.laneZ });
    }
  }

  /** Modern clearcoat sedan/SUV facing +X with sloped glazing, grille, mirrors, wheel rims & contact shadow */
  private createSleekClearcoatCar(
    paintHex: number,
    isSuv: boolean,
    headlightMat: THREE.Material,
    taillightMat: THREE.Material
  ): { group: THREE.Group; wheels: THREE.Object3D[] } {
    const g = new THREE.Group();
    const wheels: THREE.Object3D[] = [];

    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: paintHex,
      metalness: 0.36,
      roughness: 0.18,
      clearcoat: 0.95,
      clearcoatRoughness: 0.06
    });

    const len = isSuv ? 4.55 : 4.45;
    const bodyH = isSuv ? 0.8 : 0.68;
    const cabH = isSuv ? 0.68 : 0.56;
    const cabLen = isSuv ? 2.85 : 2.3;
    const cabX = isSuv ? -0.35 : -0.22;

    // Lower body + front/rear dark bumper valances
    const lower = new THREE.Mesh(new THREE.BoxGeometry(len, bodyH, 1.84), bodyMat);
    lower.position.y = 0.32 + bodyH * 0.5;
    lower.castShadow = true;
    lower.receiveShadow = true;

    const bumperF = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.26, 1.82), this.tireMat);
    bumperF.position.set(len * 0.5 - 0.04, 0.38, 0);
    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 1.02), this.mats.darkSteelRail);
    grille.position.set(len * 0.5 + 0.01, 0.62, 0);

    // Tapered cabin roof + tinted panoramic glass band (uniform shadow flags -> 1 car body mesh!)
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(cabLen, cabH, 1.56), bodyMat);
    cabin.position.set(cabX, 0.32 + bodyH + cabH * 0.45, 0);
    cabin.castShadow = true;
    cabin.receiveShadow = true;

    const glassBand = new THREE.Mesh(new THREE.BoxGeometry(cabLen + 0.06, cabH * 0.72, 1.6), this.mats.glassWindow);
    glassBand.position.set(cabX, 0.32 + bodyH + cabH * 0.44, 0);
    glassBand.userData.noGTAO = true;

    // Sloped front windshield & rear window planes (YXZ Euler so pitch leans cleanly onto roof!)
    const windshield = new THREE.Mesh(new THREE.PlaneGeometry(1.52, 0.68), this.mats.glassWindow);
    windshield.position.set(cabX + cabLen * 0.5 + 0.16, 0.32 + bodyH + cabH * 0.42, 0);
    windshield.rotation.set(-0.56, Math.PI / 2, 0, 'YXZ');
    windshield.userData.noGTAO = true;

    const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 0.62), this.mats.glassWindow);
    rearGlass.position.set(cabX - cabLen * 0.5 - 0.13, 0.32 + bodyH + cabH * 0.42, 0);
    rearGlass.rotation.set(-0.48, -Math.PI / 2, 0, 'YXZ');
    rearGlass.userData.noGTAO = true;

    // Headlights & taillights
    for (const lz of [-0.64, 0.64]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.32), headlightMat);
      hl.position.set(len * 0.5 + 0.01, 0.72, lz);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.13, 0.34), taillightMat);
      tl.position.set(-len * 0.5 - 0.01, 0.74, lz);
      g.add(hl, tl);
    }

    // Side mirrors (same flags as lower/cabin -> merged into 1 car body mesh!)
    for (const mz of [-0.96, 0.96]) {
      const mir = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.14), bodyMat);
      mir.position.set(cabX + cabLen * 0.44, 0.32 + bodyH + 0.12, mz);
      mir.castShadow = true;
      mir.receiveShadow = true;
      g.add(mir);
    }

    // 4 wheels with alloy rims (cylindrical wheels batch cleanly inside car group!)
    for (const wx of [-1.36, 1.38]) {
      for (const wz of [-0.88, 0.88]) {
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 14), this.tireMat);
        tire.rotation.x = Math.PI / 2;
        tire.position.set(wx, 0.34, wz);
        tire.castShadow = false;
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.235, 10), this.mats.chromeMetal);
        rim.rotation.x = Math.PI / 2;
        rim.position.set(wx, 0.34, wz);
        g.add(tire, rim);
      }
    }

    const ao = new THREE.Mesh(new THREE.PlaneGeometry(len + 0.7, 2.35), this.mats.contactShadow);
    ao.rotation.x = -Math.PI / 2;
    ao.position.y = 0.025;
    ao.userData.noGTAO = true;

    g.add(lower, bumperF, grille, cabin, glassBand, windshield, rearGlass, ao);
    return { group: g, wheels };
  }

  /** Iconic Blue Quảng Ngãi – Tư Nghĩa Province Bus facing +X */
  private createQuangNgaiBus(
    headlightMat: THREE.Material,
    taillightMat: THREE.Material
  ): { group: THREE.Group; wheels: THREE.Object3D[] } {
    const g = new THREE.Group();
    const wheels: THREE.Object3D[] = [];

    const sideMat = makeQuangNgaiBusSideMat();
    const roofWhite = new THREE.MeshPhysicalMaterial({
      color: 0xf1f5f9,
      roughness: 0.28,
      metalness: 0.12,
      clearcoat: 0.75
    });
    const busBlue = new THREE.MeshPhysicalMaterial({
      color: 0x16539c,
      roughness: 0.26,
      metalness: 0.18,
      clearcoat: 0.85
    });

    const busMats = [
      busBlue, // +X front
      busBlue, // -X rear
      roofWhite, // +Y roof
      this.tireMat, // -Y underbody
      sideMat, // +Z right side
      sideMat // -Z left side
    ];

    const body = new THREE.Mesh(new THREE.BoxGeometry(9.4, 2.48, 2.42), busMats);
    body.position.y = 1.66;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Panoramic front windshield + warm LED route header + side mirrors
    const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.18, 2.24), this.mats.glassWindow);
    frontGlass.position.set(4.71, 1.98, 0);
    frontGlass.userData.noGTAO = true;
    g.add(frontGlass);

    const routeStrip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.18, 1.56), this.mats.lampGlow);
    routeStrip.position.set(4.71, 2.66, 0);
    g.add(routeStrip);

    for (const mz of [-1.28, 1.28]) {
      const mArm = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.16), this.mats.darkSteelRail);
      mArm.position.set(4.62, 2.18, mz);
      const mHead = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, 0.12), this.mats.darkSteelRail);
      mHead.position.set(4.74, 2.04, mz * 1.04);
      g.add(mArm, mHead);
    }

    // Rooftop AC unit pod
    const acPod = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.28, 1.55), roofWhite);
    acPod.position.set(-0.3, 3.04, 0);
    acPod.castShadow = true;
    g.add(acPod);

    // Headlights & taillights
    for (const lz of [-0.88, 0.88]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.2, 0.36), headlightMat);
      hl.position.set(4.72, 0.92, lz);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.26, 0.24), taillightMat);
      tl.position.set(-4.72, 1.02, lz);
      g.add(hl, tl);
    }

    // 4 heavy bus wheels (batched cleanly inside bus group!)
    for (const wx of [-2.85, 2.95]) {
      for (const wz of [-1.14, 1.14]) {
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.28, 14), this.tireMat);
        tire.rotation.x = Math.PI / 2;
        tire.position.set(wx, 0.46, wz);
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.3, 10), this.mats.chromeMetal);
        rim.rotation.x = Math.PI / 2;
        rim.position.set(wx, 0.46, wz);
        g.add(tire, rim);
      }
    }

    const ao = new THREE.Mesh(new THREE.PlaneGeometry(10.2, 3.0), this.mats.contactShadow);
    ao.rotation.x = -Math.PI / 2;
    ao.position.y = 0.025;
    ao.userData.noGTAO = true;
    g.add(ao);

    return { group: g, wheels };
  }

  /** Vietnamese commuter scooter with stylized helmeted rider gliding down QL1A outer lane */
  private createCommuterMotorbikeWithRider(
    bikeColor: number,
    jacketColor: number,
    pantsMat: THREE.Material,
    helmetMat: THREE.Material
  ): { group: THREE.Group; wheels: THREE.Object3D[] } {
    const g = this.createRealisticScooter(bikeColor, true);
    g.rotation.z = 0; // Upright while riding!

    const jacketMat = new THREE.MeshStandardMaterial({ color: jacketColor, roughness: 0.76 });

    // Stylized seated commuter silhouette
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.34, 6, 10), jacketMat);
    torso.position.set(0, 1.16, 0.16);
    torso.rotation.x = 0.16;
    torso.castShadow = true;

    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.135, 10, 8), helmetMat);
    helmet.position.set(0, 1.54, 0.11);
    helmet.castShadow = true;

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.08), this.mats.darkSteelRail);
    visor.position.set(0, 1.53, 0.0);

    for (const sx of [-0.14, 0.14]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.036, 0.48, 6), jacketMat);
      arm.position.set(sx * 1.15, 1.14, -0.14);
      arm.rotation.x = Math.PI / 2 + 0.35;
      arm.castShadow = true;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.44, 6), pantsMat);
      leg.position.set(sx, 0.56, 0.02);
      leg.rotation.x = -0.3;
      g.add(arm, leg);
    }

    const ao = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.85), this.mats.contactShadow);
    ao.rotation.x = -Math.PI / 2;
    ao.position.y = 0.025;
    ao.userData.noGTAO = true;

    g.add(torso, helmet, visor, ao);
    return { group: g, wheels: [] };
  }

  // =========================================================================
  // 6. SUBTLE DRIFTING PHƯỢNG VĨ PETALS OVER MAIN COURTYARD (noGTAO!)
  // =========================================================================
  private buildDriftingPhuongPetals(): void {
    const count = 95;
    const rng = makeRng(202505);
    const pos = new Float32Array(count * 3);
    this.petalBase = new Float32Array(count * 3);

    // Concentrate drifting crimson petals over Front Plaza & Main Assembly Courtyard (Z = -8..-84)
    for (let i = 0; i < count; i++) {
      const px = (rng() - 0.45) * 44;
      const py = 1.2 + rng() * 10.5;
      const pz = -8 - rng() * 76;
      pos[i * 3] = px;
      pos[i * 3 + 1] = py;
      pos[i * 3 + 2] = pz;
      this.petalBase[i * 3] = px;
      this.petalBase[i * 3 + 1] = py;
      this.petalBase[i * 3 + 2] = pz;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      map: makePetalTexture(),
      color: 0xf0523c,
      size: 0.22,
      transparent: true,
      opacity: 0.78,
      alphaTest: 0.08,
      depthWrite: false
    });
    this.petals = new THREE.Points(geo, mat);
    this.petals.userData.noGTAO = true;
    markNoGTAO(this.petals);
    this.natureRoot.add(this.petals);
    this.dynamicRoots.add(this.petals);
  }

  // =========================================================================
  // REAL-TIME ANIMATION LOOP
  // =========================================================================
  public update(dt: number, elapsed: number): void {
    // 1) 4-lane QL1A highway traffic gliding smoothly in both directions
    for (const v of this.vehicles) {
      const step = v.dir * v.speed * dt;
      v.mesh.position.x += step;
      if (v.dir === 1 && v.mesh.position.x > 125) v.mesh.position.x = -125;
      if (v.dir === -1 && v.mesh.position.x < -125) v.mesh.position.x = 125;

      const spin = (v.speed * dt) / v.wheelRadius;
      for (const w of v.wheels) {
        w.rotation.z -= spin;
      }
    }

    // 2) Gentle tropical Quảng Ngãi breeze swaying tree canopies
    for (const item of this.treeCanopies) {
      item.obj.rotation.z = Math.sin(elapsed * item.freq + item.phase) * item.ampZ;
      item.obj.rotation.x = Math.cos(elapsed * (item.freq * 0.85) + item.phase * 1.15) * item.ampX;
    }

    // 3) Subtle pendulum breeze sway on Monument Island garden swing benches
    for (const sw of this.hangingSwings) {
      sw.obj.rotation.x = Math.sin(elapsed * sw.freq + sw.phase) * sw.ampX;
    }

    // 4) Very subtle historic bomb-bell (`Kẻng bom`) sway in the breeze
    this.bombBellPivots.forEach((bp, i) => {
      bp.rotation.z = Math.sin(elapsed * 0.95 + i * 1.4) * 0.014;
      bp.rotation.x = Math.cos(elapsed * 0.72 + i * 1.1) * 0.01;
    });

    // 5) Drifting crimson phượng vĩ petals over courtyard (throttled cleanly to ~30 Hz!)
    this.petalAccum += dt;
    if (this.petalAccum >= 1 / 30) {
      const stepDt = this.petalAccum;
      this.petalAccum = 0;
      const pos = this.petals.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) - stepDt * (0.36 + (i % 5) * 0.04);
        if (y < 0.25) y = 10.8;
        const bx = this.petalBase[i * 3];
        const bz = this.petalBase[i * 3 + 2];
        pos.setXYZ(
          i,
          bx + Math.sin(elapsed * 0.85 + i * 0.7) * 1.15,
          y,
          bz + Math.cos(elapsed * 0.65 + i * 0.9) * 0.95
        );
      }
      pos.needsUpdate = true;
    }
  }
}
