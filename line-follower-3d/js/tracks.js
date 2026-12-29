/**
 * tracks.js — Compact, non-crossing mini F1 circuit track & exact IR line sampler.
 *
 * Uses a single smooth closed loop inspired by a Formula 1 circuit:
 *   - Fast main straight
 *   - Sweeping Turn 1–2 arc
 *   - Flowing S-bend / chicane
 *   - Wide sweeping return hairpin
 * Zero line crossings, 24 mm matte black electrical tape on a clean off-white board.
 */

import * as THREE from 'three';

export const TAPE_WIDTH = 0.24; // 24 mm black PVC electrical tape
export const TAPE_HALF_WIDTH = TAPE_WIDTH * 0.5;

/**
 * Compact F1-style non-crossing closed loop (1 unit = 10 cm).
 * Smooth flowing corners (all large sweeping radii, zero tight kinks) so the
 * 4WD robot loops continuously lap after lap without ever stalling or overshooting.
 */
const F1_CIRCUIT = {
  name: 'Mini F1 Circuit',
  boardWidth: 16.4,
  boardDepth: 11.4,
  points: [
    [-3.0, -3.6],  // Main straight start
    [0.6, -3.6],   // Main straight mid
    [3.8, -3.5],   // Turn 1 braking zone
    [5.8, -2.0],   // Turn 1 wide right sweeper
    [6.0, 0.5],    // Turn 2 exit
    [4.6, 2.8],    // Back sweeper entry
    [2.1, 3.6],    // Gentle flowing S-curve entry
    [0.0, 2.8],    // Smooth shallow F1 chicane apex (no sharp kink)
    [-2.3, 3.6],   // S-curve exit
    [-4.8, 3.0],   // Hairpin entry
    [-6.0, 0.8],   // Wide sweeping hairpin apex
    [-5.4, -1.9]   // Final corner back onto main straight
  ]
};

function createBoardTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  // Clean matte off-white robotics demo sheet
  ctx.fillStyle = '#eef0f4';
  ctx.fillRect(0, 0, 1024, 1024);

  // Very subtle studio drafting grid
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.045)';
  ctx.lineWidth = 1.25;
  const step = 64;
  for (let i = 0; i <= 1024; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 1024);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(1024, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

/**
 * Builds a clean flat black PVC electrical tape ribbon along the closed F1 spline.
 */
function buildTapeMesh(samples) {
  const n = samples.length;
  const positions = new Float32Array((n + 1) * 2 * 3);
  const normals = new Float32Array((n + 1) * 2 * 3);
  const indices = [];

  for (let i = 0; i <= n; i++) {
    const curr = samples[i % n];
    const next = samples[(i + 1) % n];
    const prev = samples[(i - 1 + n) % n];

    const tx = next.x - prev.x;
    const tz = next.z - prev.z;
    const len = Math.hypot(tx, tz) || 1;
    const nx = -tz / len;
    const nz = tx / len;

    const vi = i * 2;
    const y = 0.005;

    positions[vi * 3 + 0] = curr.x + nx * TAPE_HALF_WIDTH;
    positions[vi * 3 + 1] = y;
    positions[vi * 3 + 2] = curr.z + nz * TAPE_HALF_WIDTH;

    positions[(vi + 1) * 3 + 0] = curr.x - nx * TAPE_HALF_WIDTH;
    positions[(vi + 1) * 3 + 1] = y;
    positions[(vi + 1) * 3 + 2] = curr.z - nz * TAPE_HALF_WIDTH;

    normals[vi * 3 + 1] = 1;
    normals[(vi + 1) * 3 + 1] = 1;

    if (i < n) {
      const a = vi;
      const b = vi + 1;
      const c = vi + 2;
      const d = vi + 3;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setIndex(indices);

  const mat = new THREE.MeshStandardMaterial({
    color: 0x14161b,
    roughness: 0.46,
    metalness: 0.06,
    polygonOffset: true,
    polygonOffsetFactor: -1
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

function distSqToSegment(px, pz, ax, az, bx, bz) {
  const abx = bx - ax;
  const abz = bz - az;
  const apx = px - ax;
  const apz = pz - az;
  const abLenSq = abx * abx + abz * abz;
  let t = abLenSq > 1e-8 ? (apx * abx + apz * abz) / abLenSq : 0;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  const dx = px - (ax + abx * t);
  const dz = pz - (az + abz * t);
  return dx * dx + dz * dz;
}

export function createTrackArena() {
  const def = F1_CIRCUIT;
  const group = new THREE.Group();

  const vecPoints = def.points.map(([x, z]) => new THREE.Vector3(x, 0, z));
  const curve = new THREE.CatmullRomCurve3(vecPoints, true, 'centripetal', 0.5);

  const sampleCount = 720;
  const samples = curve.getSpacedPoints(sampleCount);
  samples.pop();

  // Matte Robotics Demo Board + Dark Beveled Plinth
  const boardTex = createBoardTexture();
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(def.boardWidth, 0.24, def.boardDepth),
    new THREE.MeshStandardMaterial({
      map: boardTex,
      roughness: 0.86,
      metalness: 0.02
    })
  );
  board.position.y = -0.12;
  board.receiveShadow = true;
  group.add(board);

  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(def.boardWidth + 0.18, 0.18, def.boardDepth + 0.18),
    new THREE.MeshStandardMaterial({
      color: 0x262a34,
      roughness: 0.58,
      metalness: 0.16
    })
  );
  trim.position.y = -0.16;
  trim.receiveShadow = true;
  group.add(trim);

  // Smooth Black Electrical Tape F1 Circuit
  group.add(buildTapeMesh(samples));

  // Subtle F1 Start/Finish Marker Bars flanking the straight (well clear of IR sensors)
  const startPt = samples[18];
  const nextPt = samples[20];
  const startYaw = Math.atan2(nextPt.x - startPt.x, nextPt.z - startPt.z);

  const gateGroup = new THREE.Group();
  const darkCheckMat = new THREE.MeshBasicMaterial({ color: 0x2a2f3a, transparent: true, opacity: 0.45 });
  const sqGeo = new THREE.PlaneGeometry(0.08, 0.08);
  sqGeo.rotateX(-Math.PI / 2);

  for (const side of [-1, 1]) {
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 2; col++) {
        if ((row + col) % 2 !== 0) continue;
        const sq = new THREE.Mesh(sqGeo, darkCheckMat);
        sq.position.set(side * (0.34 + col * 0.085), 0.008, (row - 0.5) * 0.085);
        gateGroup.add(sq);
      }
    }
  }
  gateGroup.position.set(startPt.x, 0, startPt.z);
  gateGroup.rotation.y = startYaw;
  group.add(gateGroup);

  const n = samples.length;
  const xs = new Float32Array(n);
  const zs = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    xs[i] = samples[i].x;
    zs[i] = samples[i].z;
  }

  const detectRadiusSq = (TAPE_HALF_WIDTH + 0.012) ** 2;

  return {
    name: def.name,
    group,
    boardWidth: def.boardWidth,
    boardDepth: def.boardDepth,
    startPose: {
      x: startPt.x,
      z: startPt.z,
      yaw: startYaw
    },
    sampleIR(px, pz) {
      let minSq = Infinity;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const dSq = distSqToSegment(px, pz, xs[i], zs[i], xs[j], zs[j]);
        if (dSq < minSq) {
          minSq = dSq;
          if (minSq <= detectRadiusSq) return 1;
        }
      }
      return 0;
    },
    dispose() {
      group.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (obj.material.map) obj.material.map.dispose();
          obj.material.dispose();
        }
      });
    }
  };
}
