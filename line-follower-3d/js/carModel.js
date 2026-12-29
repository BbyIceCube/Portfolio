/**
 * carModel.js — Procedural 3D model of the user's actual 4WD Arduino Line Follower.
 *
 * Coordinate system (1 world unit = 10 cm = 100 mm):
 *   +Z = Forward (front nose with dual IR sensors underneath & 4× 18650 batteries)
 *   -Z = Rear (Arduino UNO with colorful jumper wires)
 *   +X = Left side of the car
 *   -X = Right side of the car
 *   +Y = Up (ground plane is Y = 0; wheel centers sit at Y = WHEEL_RADIUS = 0.325)
 *
 * Components modeled from reference photos & components.txt:
 *   - Laser-cut beige 4WD chassis plate with rounded noses, cutouts, and wheel wells
 *   - 4× DC 3-6V Yellow TT gear motors with metallic rear cans & white output shafts
 *   - 4× 65mm black rubber tires (chevron tread bump map) + yellow 5-spoke star rims
 *   - 4× 18650 Li-ion batteries (2× blue/orange CHAOLISHI 4800mAh + 2× green) in 2S2P holders
 *   - Red L298N dual H-bridge driver with black heatsink, blue terminals, glowing red LED
 *   - Black/yellow-header Arduino UNO with silver USB-B port, ATmega328P DIP, LEDs, jumper wires
 *   - Compact blue DC-DC buck converter & black rocker power switch
 *   - 2× underside front IR line sensors (Pin 8 Left, Pin 9 Right) with live LEDs & optional laser cones
 */

import * as THREE from 'three';

export const CAR_SPECS = Object.freeze({
  WHEEL_RADIUS: 0.325,       // 65 mm diameter -> 32.5 mm radius
  WHEEL_WIDTH: 0.27,         // 27 mm rubber tire width
  TRACK_WIDTH: 1.52,         // 152 mm left-to-right wheel center distance
  WHEELBASE: 1.24,           // 124 mm front-to-rear axle distance
  SENSOR_Z: 1.12,            // IR sensors mounted 112 mm ahead of center (under front nose)
  SENSOR_HALF_SPACING: 0.165 // 33 mm center-to-center spacing (straddles 24 mm black tape)
});

/* --------------------------------------------------------------------------
 * Procedural Canvas Textures (zero external image assets required)
 * -------------------------------------------------------------------------- */

function createTireTreadTextures() {
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 256;
  bumpCanvas.height = 512;
  const bCtx = bumpCanvas.getContext('2d');

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = 256;
  colorCanvas.height = 512;
  const cCtx = colorCanvas.getContext('2d');

  // Deep tread grooves base
  bCtx.fillStyle = '#181a1e';
  bCtx.fillRect(0, 0, 256, 512);
  cCtx.fillStyle = '#121418';
  cCtx.fillRect(0, 0, 256, 512);

  // Raised directional chevron tread lugs matching 65mm robot wheel photo
  const rows = 20;
  const rowH = 512 / rows;

  const drawLugs = (ctx, fill) => {
    ctx.fillStyle = fill;
    for (let i = 0; i < rows; i++) {
      const y = i * rowH;

      // Left angled chevron block
      ctx.beginPath();
      ctx.moveTo(16, y + 3);
      ctx.lineTo(118, y + rowH * 0.42);
      ctx.lineTo(118, y + rowH * 0.86);
      ctx.lineTo(16, y + rowH * 0.48);
      ctx.closePath();
      ctx.fill();

      // Right staggered chevron block
      ctx.beginPath();
      ctx.moveTo(240, y + rowH * 0.34);
      ctx.lineTo(138, y + rowH * 0.76);
      ctx.lineTo(138, y + rowH * 1.2);
      ctx.lineTo(240, y + rowH * 0.78);
      ctx.closePath();
      ctx.fill();

      // Sidewall shoulder lugs
      ctx.fillRect(0, y + 2, 12, rowH * 0.5);
      ctx.fillRect(244, y + rowH * 0.32, 12, rowH * 0.5);
    }
  };

  drawLugs(bCtx, '#e2e6ec');
  drawLugs(cCtx, '#2a2e36');

  const bumpTex = new THREE.CanvasTexture(bumpCanvas);
  bumpTex.wrapS = THREE.RepeatWrapping;
  bumpTex.wrapT = THREE.RepeatWrapping;
  bumpTex.repeat.set(1, 2);

  const colorTex = new THREE.CanvasTexture(colorCanvas);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.wrapS = THREE.RepeatWrapping;
  colorTex.wrapT = THREE.RepeatWrapping;
  colorTex.repeat.set(1, 2);

  return { bumpTex, colorTex };
}

function createChassisTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Warm laser-cut kraft / tan plywood acrylic look from photo
  ctx.fillStyle = '#d7be96';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle horizontal fiber streaks
  for (let i = 0; i < 160; i++) {
    const y = Math.random() * 512;
    const alpha = 0.025 + Math.random() * 0.035;
    ctx.fillStyle = i % 2 === 0 ? `rgba(110, 78, 38, ${alpha})` : `rgba(255, 246, 228, ${alpha})`;
    ctx.fillRect(0, y, 512, 1 + Math.random() * 2.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createBatteryWrapTexture(variant) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (variant === 'chaolishi') {
    // Blue, silver, and orange wrap matching the two CHAOLISHI 4800mAh cells in the photo
    ctx.fillStyle = '#c8d0db';
    ctx.fillRect(0, 0, 256, 256);

    // Orange band near one end
    ctx.fillStyle = '#e86820';
    ctx.fillRect(0, 0, 256, 62);

    // Deep blue band on the opposite end
    ctx.fillStyle = '#2563c9';
    ctx.fillRect(0, 178, 256, 78);

    // Metallic label text
    ctx.fillStyle = '#151c29';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('4800 mAh', 128, 126);

    ctx.fillStyle = '#eef2f7';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('CHAOLISHI 3.7V', 128, 218);

    ctx.fillStyle = '#18181b';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('+', 128, 38);
  } else {
    // Bright green 18650 wrap matching the other two cells in the photo
    ctx.fillStyle = '#3bb54a';
    ctx.fillRect(0, 0, 256, 256);

    // Subtle glossy white stripe & polarity marks
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fillRect(0, 18, 256, 18);
    ctx.fillRect(0, 224, 256, 10);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ICR 18650 3.7V', 128, 134);
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('+', 128, 66);
    ctx.fillText('−', 128, 206);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* --------------------------------------------------------------------------
 * Component Sub-Assemblies
 * -------------------------------------------------------------------------- */

function buildWheelMesh(sharedMaterials) {
  const wheel = new THREE.Group();
  const r = CAR_SPECS.WHEEL_RADIUS;
  const w = CAR_SPECS.WHEEL_WIDTH;
  const rimOuterR = r * 0.72;
  const rimInnerR = r * 0.62;

  // Hollow rubber tire tread barrel (openEnded = true so the recessed yellow 5-spoke rim stays visible!)
  const tireGeo = new THREE.CylinderGeometry(r, r, w, 36, 1, true);
  tireGeo.rotateZ(Math.PI / 2);
  const tire = new THREE.Mesh(tireGeo, sharedMaterials.rubberTire);
  tire.castShadow = true;
  tire.receiveShadow = true;
  wheel.add(tire);

  // Inner tire rubber wall & annular sidewall faces connecting tire outer edge to yellow rim lip
  const sidewallGeo = new THREE.RingGeometry(rimOuterR, r, 36);
  const shoulderGeo = new THREE.TorusGeometry(r - 0.032, 0.034, 12, 32);
  shoulderGeo.rotateY(Math.PI / 2);

  for (const side of [-1, 1]) {
    const sidewall = new THREE.Mesh(sidewallGeo, sharedMaterials.rubberSidewall);
    sidewall.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    sidewall.position.x = side * (w * 0.5 - 0.004);
    wheel.add(sidewall);

    const shoulder = new THREE.Mesh(shoulderGeo, sharedMaterials.rubberSidewall);
    shoulder.position.x = side * (w * 0.5 - 0.028);
    wheel.add(shoulder);
  }

  // Bright yellow outer rim lip & inner barrel cylinder
  const rimLipGeo = new THREE.TorusGeometry((rimOuterR + rimInnerR) * 0.5, 0.025, 10, 28);
  rimLipGeo.rotateY(Math.PI / 2);
  for (const side of [-1, 1]) {
    const lip = new THREE.Mesh(rimLipGeo, sharedMaterials.yellowRim);
    lip.position.x = side * (w * 0.5 - 0.02);
    wheel.add(lip);
  }

  // Hollow inner yellow rim barrel
  const rimBarrelGeo = new THREE.CylinderGeometry(rimInnerR, rimInnerR, w * 0.86, 28, 1, true);
  rimBarrelGeo.rotateZ(Math.PI / 2);
  const rimBarrelMat = sharedMaterials.yellowRimDark.clone();
  rimBarrelMat.side = THREE.DoubleSide;
  wheel.add(new THREE.Mesh(rimBarrelGeo, rimBarrelMat));

  // Center yellow backing web deep inside the rim so light doesn't leak straight through
  const centerWebGeo = new THREE.CylinderGeometry(rimInnerR * 0.98, rimInnerR * 0.98, 0.035, 24);
  centerWebGeo.rotateZ(Math.PI / 2);
  wheel.add(new THREE.Mesh(centerWebGeo, sharedMaterials.yellowRimDark));

  // Iconic 5-spoke yellow star spokes clearly visible & recessed inside BOTH faces of the tire
  const spokeGeo = new THREE.BoxGeometry(0.042, 0.056, rimInnerR * 0.98);
  for (const side of [-1, 1]) {
    const spokeGroup = new THREE.Group();
    spokeGroup.position.x = side * (w * 0.34);

    for (let i = 0; i < 5; i++) {
      const angle = (i * Math.PI * 2) / 5;
      const spoke = new THREE.Mesh(spokeGeo, sharedMaterials.yellowRim);
      spoke.position.y = Math.sin(angle) * (rimInnerR * 0.48);
      spoke.position.z = Math.cos(angle) * (rimInnerR * 0.48);
      spoke.rotation.x = -angle;
      spokeGroup.add(spoke);
    }

    // Center hub boss with TT motor shaft recess
    const hubGeo = new THREE.CylinderGeometry(0.082, 0.095, 0.06, 20);
    hubGeo.rotateZ(Math.PI / 2);
    const hub = new THREE.Mesh(hubGeo, sharedMaterials.yellowRim);
    spokeGroup.add(hub);

    const axleCapGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.072, 12);
    axleCapGeo.rotateZ(Math.PI / 2);
    const axleCap = new THREE.Mesh(axleCapGeo, sharedMaterials.whiteShaft);
    spokeGroup.add(axleCap);

    wheel.add(spokeGroup);
  }

  return wheel;
}

/**
 * Builds one yellow DC 3-6V TT gear motor matching Photo 1:
 * yellow gearbox body, white output shaft, silver metallic DC motor can,
 * black rear endcap, and translucent retention clip.
 */
function buildTTMotor(sideSign, zSign, sharedMaterials) {
  const motor = new THREE.Group();

  // Yellow rectangular gearbox housing (oriented along Z; shaft points outward along sideSign * X)
  const gearbox = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.22, 0.38),
    sharedMaterials.yellowPlastic
  );
  gearbox.castShadow = true;
  gearbox.receiveShadow = true;
  motor.add(gearbox);

  // White plastic output shaft extending horizontally toward the wheel hub
  const shaftGeo = new THREE.CylinderGeometry(0.034, 0.034, 0.38, 12);
  shaftGeo.rotateZ(Math.PI / 2);
  const shaft = new THREE.Mesh(shaftGeo, sharedMaterials.whiteShaft);
  shaft.position.set(sideSign * 0.14, 0, zSign * 0.06);
  motor.add(shaft);

  // Direction motor body points (inward toward car center along Z)
  const inwardDir = -zSign;

  // Yellow collar where motor meets gearbox
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.098, 0.09, 16),
    sharedMaterials.yellowPlastic
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0, inwardDir * 0.22);
  motor.add(collar);

  // Brushed metallic cylindrical DC motor body (130-size motor)
  const can = new THREE.Mesh(
    new THREE.CylinderGeometry(0.096, 0.096, 0.24, 18),
    sharedMaterials.motorMetal
  );
  can.rotation.x = Math.PI / 2;
  can.scale.set(0.84, 1, 1); // Slight flat sides just like real 130 DC motors
  can.position.set(0, 0, inwardDir * 0.37);
  can.castShadow = true;
  motor.add(can);

  // Black plastic rear endcap
  const endcap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.092, 0.086, 0.055, 16),
    sharedMaterials.blackPlastic
  );
  endcap.rotation.x = Math.PI / 2;
  endcap.scale.set(0.84, 1, 1);
  endcap.position.set(0, 0, inwardDir * 0.51);
  motor.add(endcap);

  // Translucent retention strap around motor can
  const strap = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.05, 0.26),
    sharedMaterials.clearClip
  );
  strap.position.set(0, -0.02, inwardDir * 0.38);
  motor.add(strap);

  return motor;
}

/**
 * Laser-cut 4WD robot car chassis plate matching Photo 3:
 * Rounded noses front & back, side rectangular wheel cutouts, center waist tabs,
 * and crescent slot cutouts near the front & rear noses.
 */
function buildChassisDeck(sharedMaterials) {
  const group = new THREE.Group();

  // Define 2D profile in (X = width, Y = length -> rotated to X,Z)
  const s = new THREE.Shape();
  const halfW = 0.74;
  const wellX = 0.56;

  // Trace clockwise starting from front-right curve
  s.moveTo(-0.42, 1.24);
  s.quadraticCurveTo(0, 1.36, 0.42, 1.24);
  s.quadraticCurveTo(0.68, 1.15, halfW, 0.98);
  // Front-left wheel well cutout
  s.lineTo(wellX, 0.98);
  s.lineTo(wellX, 0.26);
  s.lineTo(halfW, 0.26);
  // Mid-left tab
  s.lineTo(halfW, -0.26);
  // Rear-left wheel well cutout
  s.lineTo(wellX, -0.26);
  s.lineTo(wellX, -0.98);
  s.lineTo(halfW, -0.98);
  // Rear rounded nose
  s.quadraticCurveTo(0.68, -1.15, 0.42, -1.24);
  s.quadraticCurveTo(0, -1.36, -0.42, -1.24);
  s.quadraticCurveTo(-0.68, -1.15, -halfW, -0.98);
  // Rear-right wheel well cutout
  s.lineTo(-wellX, -0.98);
  s.lineTo(-wellX, -0.26);
  s.lineTo(-halfW, -0.26);
  // Mid-right tab
  s.lineTo(-halfW, 0.26);
  // Front-right wheel well cutout
  s.lineTo(-wellX, 0.26);
  s.lineTo(-wellX, 0.98);
  s.lineTo(-halfW, 0.98);
  s.quadraticCurveTo(-0.68, 1.15, -0.42, 1.24);

  // Front AND rear crescent ventilation/sensor slots (shape -Y maps to world +Z front nose,
  // letting the red IR sensor underglow shine up through the front cutouts like Photo 3!)
  for (const ySign of [-1, 1]) {
    const slotL = new THREE.Path();
    slotL.absellipse(0.28, ySign * 1.07, 0.14, 0.042, 0, Math.PI * 2, false, -0.35 * ySign);
    s.holes.push(slotL);

    const slotR = new THREE.Path();
    slotR.absellipse(-0.28, ySign * 1.07, 0.14, 0.042, 0, Math.PI * 2, false, 0.35 * ySign);
    s.holes.push(slotR);

    const centerHole = new THREE.Path();
    centerHole.absarc(0, ySign * 1.1, 0.072, 0, Math.PI * 2, false);
    s.holes.push(centerHole);
  }

  // Wire pass-through slots near L298N
  for (const sx of [-0.42, 0.42]) {
    const slot = new THREE.Path();
    slot.moveTo(sx - 0.03, -0.14);
    slot.lineTo(sx + 0.03, -0.14);
    slot.lineTo(sx + 0.03, 0.14);
    slot.lineTo(sx - 0.03, 0.14);
    slot.closePath();
    s.holes.push(slot);
  }

  const extrudeGeo = new THREE.ExtrudeGeometry(s, {
    depth: 0.042,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 24
  });
  // Extrude builds along +Z; rotate so shape Y becomes world +Z and extrusion depth becomes +Y
  extrudeGeo.rotateX(-Math.PI / 2);

  const deck = new THREE.Mesh(extrudeGeo, sharedMaterials.chassisBeige);
  deck.castShadow = true;
  deck.receiveShadow = true;
  group.add(deck);

  // Silver M3 mounting screw heads at the four corners
  const screwGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.016, 12);
  const screwPositions = [
    [0.56, 0.052, 1.04],
    [-0.56, 0.052, 1.04],
    [0.56, 0.052, -1.04],
    [-0.56, 0.052, -1.04],
    [0.64, 0.052, 0.16],
    [-0.64, 0.052, 0.16],
    [0.64, 0.052, -0.16],
    [-0.64, 0.052, -0.16]
  ];
  for (const [x, y, z] of screwPositions) {
    const screw = new THREE.Mesh(screwGeo, sharedMaterials.metalSilver);
    screw.position.set(x, y, z);
    group.add(screw);
  }

  return group;
}

/**
 * 4× 18650 Li-ion batteries in 2 side-by-side dual black holders (2S2P),
 * matching Photo 3: 2× blue/orange CHAOLISHI 4800mAh + 2× bright green cells.
 */
function buildBatteryPack(sharedMaterials) {
  const pack = new THREE.Group();

  // Two side-by-side black 2-cell 18650 holders (total width ~0.82 along Z, length ~0.76 along X)
  const holderBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.78, 0.04, 0.84),
    sharedMaterials.blackPlastic
  );
  holderBase.position.y = 0.02;
  holderBase.castShadow = true;
  holderBase.receiveShadow = true;
  pack.add(holderBase);

  // End walls & center divider ribs
  const endWallGeo = new THREE.BoxGeometry(0.032, 0.18, 0.84);
  for (const ex of [-0.375, 0.375]) {
    const wall = new THREE.Mesh(endWallGeo, sharedMaterials.blackPlastic);
    wall.position.set(ex, 0.11, 0);
    wall.castShadow = true;
    pack.add(wall);
  }

  const dividerGeo = new THREE.BoxGeometry(0.78, 0.14, 0.022);
  for (const dz of [-0.41, 0, 0.41]) {
    const div = new THREE.Mesh(dividerGeo, sharedMaterials.blackPlastic);
    div.position.set(0, 0.09, dz);
    pack.add(div);
  }

  // 4× 18650 cylindrical cells oriented sideways across the chassis (along X, just like Photo 3)
  const cellGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.66, 22);
  cellGeo.rotateZ(Math.PI / 2);

  const cellSpecs = [
    { z: -0.30, mat: sharedMaterials.cellChaolishi, rotX: 0.4 },
    { z: -0.10, mat: sharedMaterials.cellChaolishi, rotX: 2.6 },
    { z: 0.10, mat: sharedMaterials.cellGreen, rotX: 0.2 },
    { z: 0.30, mat: sharedMaterials.cellGreen, rotX: 1.9 }
  ];

  const capGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.69, 14);
  capGeo.rotateZ(Math.PI / 2);

  for (const spec of cellSpecs) {
    const cell = new THREE.Mesh(cellGeo, spec.mat);
    cell.position.set(0, 0.13, spec.z);
    cell.rotation.x = spec.rotX;
    cell.castShadow = true;
    cell.receiveShadow = true;
    pack.add(cell);

    const terminalCap = new THREE.Mesh(capGeo, sharedMaterials.metalSilver);
    terminalCap.position.set(0, 0.13, spec.z);
    pack.add(terminalCap);
  }

  // Black rocker power switch mounted near the front-left nose (visible in Photo 3)
  const swGroup = new THREE.Group();
  const swBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.12, 0.18),
    sharedMaterials.blackPlastic
  );
  swBody.castShadow = true;
  swGroup.add(swBody);
  const swToggle = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 0.045, 0.12),
    sharedMaterials.blackPlastic
  );
  swToggle.position.set(0, 0.065, 0);
  swToggle.rotation.x = 0.22;
  swGroup.add(swToggle);
  swGroup.position.set(0.56, 0.06, 0.42);
  swGroup.rotation.y = 0.45;
  pack.add(swGroup);

  return pack;
}

/**
 * Red L298N Dual H-Bridge Motor Driver mounted in the center of the chassis.
 */
function buildL298N(sharedMaterials) {
  const mod = new THREE.Group();

  // Red PCB (43mm × 43mm -> 0.43 × 0.43)
  const pcb = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.024, 0.44),
    sharedMaterials.redPcb
  );
  pcb.position.y = 0.012;
  pcb.castShadow = true;
  pcb.receiveShadow = true;
  mod.add(pcb);

  // Iconic black aluminum finned heatsink on the front side
  const hsBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.23, 0.05),
    sharedMaterials.blackMetal
  );
  hsBase.position.set(0, 0.135, 0.11);
  hsBase.castShadow = true;
  mod.add(hsBase);

  for (let i = -2; i <= 2; i++) {
    const fin = new THREE.Mesh(
      new THREE.BoxGeometry(0.024, 0.23, 0.11),
      sharedMaterials.blackMetal
    );
    fin.position.set(i * 0.052, 0.135, 0.15);
    fin.castShadow = true;
    mod.add(fin);
  }

  // Blue 2-pin motor screw terminals on Left (+X) and Right (-X) edges + 3-pin power block
  const termGeo = new THREE.BoxGeometry(0.1, 0.11, 0.16);
  for (const sx of [-0.18, 0.18]) {
    const term = new THREE.Mesh(termGeo, sharedMaterials.blueTerminal);
    term.position.set(sx, 0.075, -0.02);
    term.castShadow = true;
    mod.add(term);

    // Tiny silver terminal screws on top
    for (const sz of [-0.04, 0.04]) {
      const screw = new THREE.Mesh(
        new THREE.CylinderGeometry(0.016, 0.016, 0.014, 10),
        sharedMaterials.metalSilver
      );
      screw.position.set(sx, 0.132, -0.02 + sz);
      mod.add(screw);
    }
  }

  // Power 3-pin blue terminal at back edge
  const pwrTerm = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.11, 0.09),
    sharedMaterials.blueTerminal
  );
  pwrTerm.position.set(0.02, 0.075, -0.17);
  mod.add(pwrTerm);

  // Two cylindrical electrolytic capacitors
  const capGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.11, 14);
  for (const [cx, cz] of [[-0.07, -0.04], [0.06, -0.06]]) {
    const cap = new THREE.Mesh(capGeo, sharedMaterials.blackMetal);
    cap.position.set(cx, 0.078, cz);
    mod.add(cap);
    const capTop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.034, 0.034, 0.008, 14),
      sharedMaterials.metalSilver
    );
    capTop.position.set(cx, 0.135, cz);
    mod.add(capTop);
  }

  // Bright red Power LED (distinctive focal glow from Photo 3!)
  const led = new THREE.Mesh(
    new THREE.SphereGeometry(0.022, 12, 12),
    sharedMaterials.ledRedOn
  );
  led.position.set(-0.04, 0.04, -0.11);
  mod.add(led);

  const ledGlow = new THREE.PointLight(0xff2b1f, 0.55, 0.9, 2);
  ledGlow.position.set(-0.04, 0.1, -0.11);
  mod.add(ledGlow);

  return mod;
}

/**
 * Arduino UNO clone matching Photo 3:
 * Dark charcoal PCB, bright yellow female pin headers, silver USB-B port,
 * black DC jack, ATmega328P IC, amber/green LEDs.
 */
function buildArduinoUno(sharedMaterials) {
  const uno = new THREE.Group();

  // UNO PCB (68.6mm × 53.4mm -> rotated sideways across rear deck matching Photo 3)
  const pcb = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.024, 0.52),
    sharedMaterials.darkPcb
  );
  pcb.position.y = 0.012;
  pcb.castShadow = true;
  pcb.receiveShadow = true;
  uno.add(pcb);

  // Iconic bright yellow female header rows along top & bottom edges (from Photo 3!)
  const headerTop = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.08, 0.045),
    sharedMaterials.yellowPlastic
  );
  headerTop.position.set(0.04, 0.06, 0.22);
  uno.add(headerTop);

  const headerBottom = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.08, 0.045),
    sharedMaterials.yellowPlastic
  );
  headerBottom.position.set(0.05, 0.06, -0.22);
  uno.add(headerBottom);

  // Silver USB Type-B port facing -X side edge
  const usb = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.11, 0.12),
    sharedMaterials.metalSilver
  );
  usb.position.set(-0.31, 0.075, 0.11);
  usb.castShadow = true;
  uno.add(usb);

  // Black DC barrel power jack
  const jack = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.1, 0.09),
    sharedMaterials.blackPlastic
  );
  jack.position.set(-0.31, 0.07, -0.14);
  uno.add(jack);

  // ATmega328P microcontroller IC
  const mcu = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.04, 0.095),
    sharedMaterials.blackPlastic
  );
  mcu.position.set(0.08, 0.042, -0.05);
  uno.add(mcu);

  // Two small SMD silver electrolytic capacitors near USB
  for (const cz of [0.0, -0.09]) {
    const smd = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.028, 0.05, 12),
      sharedMaterials.metalSilver
    );
    smd.position.set(-0.15, 0.046, cz);
    uno.add(smd);
  }

  // Amber/yellow power & TX LEDs + green ON LED (from Photo 3)
  const amberLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.018, 10, 10),
    sharedMaterials.ledAmber
  );
  amberLed.position.set(-0.08, 0.036, 0.09);
  uno.add(amberLed);

  const greenLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.016, 10, 10),
    sharedMaterials.ledGreen
  );
  greenLed.position.set(0.18, 0.036, 0.12);
  uno.add(greenLed);

  const unoLight = new THREE.PointLight(0xffb422, 0.35, 0.75, 2);
  unoLight.position.set(-0.08, 0.1, 0.09);
  uno.add(unoLight);

  return uno;
}

/**
 * Compact blue DC-to-DC Buck Converter module (from components.txt).
 */
function buildBuckConverter(sharedMaterials) {
  const buck = new THREE.Group();

  const pcb = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.02, 0.19),
    sharedMaterials.bluePcb
  );
  pcb.position.y = 0.01;
  pcb.castShadow = true;
  buck.add(pcb);

  // Toroidal/square inductor
  const inductor = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 0.06, 0.09),
    sharedMaterials.blackPlastic
  );
  inductor.position.set(-0.06, 0.045, 0);
  buck.add(inductor);

  // Blue potentiometer trimmer with tiny brass screw
  const pot = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.08, 0.04),
    sharedMaterials.blueTerminal
  );
  pot.position.set(0.07, 0.055, 0.04);
  buck.add(pot);

  const brassScrew = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.012, 10),
    sharedMaterials.yellowPlastic
  );
  brassScrew.position.set(0.07, 0.098, 0.04);
  buck.add(brassScrew);

  return buck;
}

/**
 * Organic arching colorful jumper wires connecting Arduino UNO -> L298N -> TT Motors -> IR Sensors,
 * giving the unmistakable handmade Arduino prototype look from Photo 3.
 */
function buildJumperWires() {
  const wires = new THREE.Group();

  const wireDefs = [
    // Arduino D3..D7 & D10 to L298N control pins (green, blue, orange, red, yellow)
    { color: 0x228b42, pts: [[0.14, 0.56, -0.56], [0.22, 0.76, -0.35], [0.06, 0.62, -0.18], [0.02, 0.54, -0.12]] },
    { color: 0x2867d6, pts: [[0.10, 0.56, -0.56], [0.28, 0.80, -0.32], [0.12, 0.64, -0.16], [0.05, 0.54, -0.12]] },
    { color: 0xd94528, pts: [[0.04, 0.56, -0.56], [0.18, 0.72, -0.38], [-0.04, 0.62, -0.18], [-0.02, 0.54, -0.12]] },
    { color: 0xe68a19, pts: [[-0.02, 0.56, -0.56], [-0.14, 0.70, -0.36], [-0.08, 0.58, -0.16], [-0.06, 0.54, -0.12]] },
    // Sensor signal wires looping cleanly from Arduino D8/D9 forward into the mid-deck slots
    { color: 0x2ea043, pts: [[-0.14, 0.56, -0.56], [-0.36, 0.72, -0.3], [-0.41, 0.56, -0.02], [-0.41, 0.42, 0.08]] },
    { color: 0xd9d9de, pts: [[0.20, 0.56, -0.56], [0.38, 0.70, -0.28], [0.41, 0.54, 0.0], [0.41, 0.42, 0.08]] },
    // Motor power leads from L298N blue terminals diving down through side wire slots
    { color: 0xc92a2a, pts: [[0.18, 0.58, -0.05], [0.34, 0.60, -0.06], [0.42, 0.46, -0.06], [0.42, 0.34, -0.22]] },
    { color: 0x1e2024, pts: [[0.18, 0.58, 0.01], [0.34, 0.60, 0.04], [0.42, 0.46, 0.08], [0.42, 0.34, 0.24]] },
    { color: 0xc92a2a, pts: [[-0.18, 0.58, -0.05], [-0.34, 0.60, -0.06], [-0.42, 0.46, -0.06], [-0.42, 0.34, -0.22]] },
    { color: 0x1e2024, pts: [[-0.18, 0.58, 0.01], [-0.34, 0.60, 0.04], [-0.42, 0.46, 0.08], [-0.42, 0.34, 0.24]] },
    // Battery power wire arching to rocker switch & L298N
    { color: 0xb92525, pts: [[0.36, 0.58, 0.72], [0.48, 0.64, 0.54], [0.22, 0.56, 0.18], [0.04, 0.55, -0.16]] },
    { color: 0x1a1c20, pts: [[0.42, 0.54, 0.96], [0.58, 0.56, 1.02], [0.56, 0.53, 0.94]] }
  ];

  for (const def of wireDefs) {
    const curve = new THREE.CatmullRomCurve3(def.pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    const geo = new THREE.TubeGeometry(curve, 18, 0.011, 6, false);
    const mat = new THREE.MeshStandardMaterial({
      color: def.color,
      roughness: 0.55,
      metalness: 0.05
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    wires.add(mesh);
  }

  return wires;
}

/**
 * Builds one underside IR Line Sensor module (TCRT5000 / FC-51 style)
 * with dual IR emitter/receiver diodes, glowing red detection LED,
 * and an optional visual sensor ray + ground footprint ring.
 */
function buildIRSensor(sharedMaterials) {
  const sensor = new THREE.Group();

  // Compact blue sensor PCB facing downward
  const pcb = new THREE.Mesh(
    new THREE.BoxGeometry(0.13, 0.02, 0.24),
    sharedMaterials.bluePcb
  );
  sensor.add(pcb);

  // Two 5mm IR LEDs pointing straight down toward the track (-Y)
  const diodeGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.06, 12);
  const emitter = new THREE.Mesh(diodeGeo, sharedMaterials.irClearLed);
  emitter.position.set(-0.026, -0.04, 0.065);
  sensor.add(emitter);

  const receiver = new THREE.Mesh(diodeGeo, sharedMaterials.blackPlastic);
  receiver.position.set(0.026, -0.04, 0.065);
  sensor.add(receiver);

  // Red power LED (always subtly glowing red, visible through chassis cutouts like Photo 3)
  const pwrLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.016, 10, 10),
    sharedMaterials.ledRedOn
  );
  pwrLed.position.set(-0.03, 0.016, -0.04);
  sensor.add(pwrLed);

  // Detection status LED (brightens sharply when detecting BLACK line = 1)
  const detectMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xff261b,
    emissiveIntensity: 0.15,
    roughness: 0.3
  });
  const detectLed = new THREE.Mesh(new THREE.SphereGeometry(0.019, 10, 10), detectMat);
  detectLed.position.set(0.03, 0.016, -0.04);
  sensor.add(detectLed);

  // Visual translucent sensor beam & floor target ring (toggled via HUD)
  const beamGroup = new THREE.Group();
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0x3b82f6,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const beamCone = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.16, 16, 1, true), beamMat);
  beamCone.position.set(0, -0.11, 0.065);
  beamGroup.add(beamCone);

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x3b82f6,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.042, 0.072, 24), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, -0.172, 0.065);
  beamGroup.add(ring);

  sensor.add(beamGroup);

  return {
    group: sensor,
    beamGroup,
    setDetected(isBlack) {
      detectMat.emissiveIntensity = isBlack ? 3.2 : 0.18;
      detectMat.color.setHex(isBlack ? 0xff453a : 0x552222);
      const hex = isBlack ? 0xff3b30 : 0x38bdf8;
      beamMat.color.setHex(hex);
      beamMat.opacity = isBlack ? 0.52 : 0.22;
      ringMat.color.setHex(hex);
      ringMat.opacity = isBlack ? 0.95 : 0.65;
    }
  };
}

/* --------------------------------------------------------------------------
 * Public Factory
 * -------------------------------------------------------------------------- */

export function createArduinoCar() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // Shared materials for performance & crisp visual consistency
  const { bumpTex: treadBump, colorTex: treadColor } = createTireTreadTextures();
  const chassisTex = createChassisTexture();

  const sharedMaterials = {
    rubberTire: new THREE.MeshStandardMaterial({
      map: treadColor,
      color: 0xffffff,
      roughness: 0.86,
      metalness: 0.04,
      bumpMap: treadBump,
      bumpScale: 0.055
    }),
    rubberSidewall: new THREE.MeshStandardMaterial({
      color: 0x1b1d21,
      roughness: 0.82,
      metalness: 0.05
    }),
    yellowRim: new THREE.MeshStandardMaterial({
      color: 0xf7cf1e,
      roughness: 0.34,
      metalness: 0.06
    }),
    yellowRimDark: new THREE.MeshStandardMaterial({
      color: 0xdcb30c,
      roughness: 0.42,
      metalness: 0.05
    }),
    yellowPlastic: new THREE.MeshStandardMaterial({
      color: 0xf5c71a,
      roughness: 0.36,
      metalness: 0.04
    }),
    whiteShaft: new THREE.MeshStandardMaterial({
      color: 0xf0f2f5,
      roughness: 0.45,
      metalness: 0.02
    }),
    motorMetal: new THREE.MeshStandardMaterial({
      color: 0xbac0ca,
      roughness: 0.32,
      metalness: 0.82
    }),
    metalSilver: new THREE.MeshStandardMaterial({
      color: 0xd0d5dd,
      roughness: 0.26,
      metalness: 0.86
    }),
    blackMetal: new THREE.MeshStandardMaterial({
      color: 0x1c1f24,
      roughness: 0.42,
      metalness: 0.62
    }),
    blackPlastic: new THREE.MeshStandardMaterial({
      color: 0x191b20,
      roughness: 0.62,
      metalness: 0.06
    }),
    clearClip: new THREE.MeshPhysicalMaterial({
      color: 0xf4f6f9,
      roughness: 0.18,
      transmission: 0.55,
      transparent: true,
      opacity: 0.55
    }),
    chassisBeige: new THREE.MeshStandardMaterial({
      map: chassisTex,
      color: 0xebd9b8,
      roughness: 0.68,
      metalness: 0.02
    }),
    redPcb: new THREE.MeshStandardMaterial({
      color: 0xa61d24,
      roughness: 0.42,
      metalness: 0.12
    }),
    darkPcb: new THREE.MeshStandardMaterial({
      color: 0x181c22,
      roughness: 0.38,
      metalness: 0.16
    }),
    bluePcb: new THREE.MeshStandardMaterial({
      color: 0x14529e,
      roughness: 0.42,
      metalness: 0.15
    }),
    blueTerminal: new THREE.MeshStandardMaterial({
      color: 0x1c6cd4,
      roughness: 0.4,
      metalness: 0.05
    }),
    cellChaolishi: new THREE.MeshStandardMaterial({
      map: createBatteryWrapTexture('chaolishi'),
      roughness: 0.32,
      metalness: 0.22
    }),
    cellGreen: new THREE.MeshStandardMaterial({
      map: createBatteryWrapTexture('green'),
      roughness: 0.34,
      metalness: 0.18
    }),
    ledRedOn: new THREE.MeshStandardMaterial({
      color: 0xff3b30,
      emissive: 0xff2216,
      emissiveIntensity: 2.6,
      roughness: 0.2
    }),
    ledAmber: new THREE.MeshStandardMaterial({
      color: 0xffbe2e,
      emissive: 0xffa600,
      emissiveIntensity: 2.2,
      roughness: 0.2
    }),
    ledGreen: new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x22c55e,
      emissiveIntensity: 1.8,
      roughness: 0.2
    }),
    irClearLed: new THREE.MeshStandardMaterial({
      color: 0xcbd8ff,
      emissive: 0x6085ff,
      emissiveIntensity: 0.25,
      roughness: 0.2,
      transparent: true,
      opacity: 0.82
    })
  };

  // 1. Main Laser-Cut Beige 4WD Chassis Deck
  const deckY = 0.435;
  const chassis = buildChassisDeck(sharedMaterials);
  chassis.position.y = deckY;
  body.add(chassis);

  // 2. 4× Wheels (65mm rubber + yellow 5-spoke) & 4× Yellow TT Gear Motors
  const halfTrack = CAR_SPECS.TRACK_WIDTH * 0.5;
  const halfBase = CAR_SPECS.WHEELBASE * 0.5;
  const leftWheels = [];
  const rightWheels = [];

  const corners = [
    { side: 1, zSign: 1, list: leftWheels },   // Front Left
    { side: 1, zSign: -1, list: leftWheels },  // Rear Left
    { side: -1, zSign: 1, list: rightWheels }, // Front Right
    { side: -1, zSign: -1, list: rightWheels } // Rear Right
  ];

  for (const c of corners) {
    const wheel = buildWheelMesh(sharedMaterials);
    wheel.position.set(c.side * halfTrack, CAR_SPECS.WHEEL_RADIUS, c.zSign * halfBase);
    root.add(wheel);
    c.list.push(wheel);

    const motor = buildTTMotor(c.side, c.zSign, sharedMaterials);
    motor.position.set(c.side * 0.45, CAR_SPECS.WHEEL_RADIUS, c.zSign * (halfBase - 0.06));
    body.add(motor);
  }

  // 3. Top Deck Electronics (matching Photo 3 layout)
  const topSurfaceY = deckY + 0.044;

  // Front top: 4× 18650 Battery Pack (2× CHAOLISHI blue/orange + 2× Green)
  const batteryPack = buildBatteryPack(sharedMaterials);
  batteryPack.position.set(0, topSurfaceY, 0.55);
  body.add(batteryPack);

  // Center top: Red L298N Motor Driver Module
  const l298n = buildL298N(sharedMaterials);
  l298n.position.set(0, topSurfaceY, -0.05);
  body.add(l298n);

  // Rear top: Dark PCB Arduino UNO with yellow headers
  const arduino = buildArduinoUno(sharedMaterials);
  arduino.position.set(0, topSurfaceY, -0.76);
  body.add(arduino);

  // Underside / mid-deck: Compact blue DC-DC Buck Converter (from components.txt)
  const buck = buildBuckConverter(sharedMaterials);
  buck.position.set(0, deckY - 0.04, 0.0);
  buck.rotation.z = Math.PI; // Mounted neatly on underside between motors
  body.add(buck);

  // Colorful jumper wires arching across the deck
  body.add(buildJumperWires());

  // 4. Dual Front Underside IR Line Sensors (Left = Pin 8, Right = Pin 9)
  const leftSensor = buildIRSensor(sharedMaterials);
  leftSensor.group.position.set(CAR_SPECS.SENSOR_HALF_SPACING, 0.18, CAR_SPECS.SENSOR_Z - 0.065);
  body.add(leftSensor.group);

  const rightSensor = buildIRSensor(sharedMaterials);
  rightSensor.group.position.set(-CAR_SPECS.SENSOR_HALF_SPACING, 0.18, CAR_SPECS.SENSOR_Z - 0.065);
  body.add(rightSensor.group);

  // Subtle red underglow PointLight under front nose (just like Photo 3!)
  const underglow = new THREE.PointLight(0xff2a1e, 0.75, 1.35, 2);
  underglow.position.set(0, 0.22, 1.04);
  body.add(underglow);

  return {
    root,
    body,
    /**
     * Spin left and right wheel pairs based on their physical angular displacements.
     */
    spinWheels(leftAngleDelta, rightAngleDelta) {
      for (const w of leftWheels) w.rotation.x += leftAngleDelta;
      for (const w of rightWheels) w.rotation.x += rightAngleDelta;
    },
    /**
     * Update IR sensor detection LEDs and floor indicators (1 = black tape, 0 = white).
     */
    setSensorStates(leftVal, rightVal) {
      leftSensor.setDetected(leftVal === 1);
      rightSensor.setDetected(rightVal === 1);
      underglow.intensity = (leftVal || rightVal) ? 1.15 : 0.65;
    },
    /**
     * Toggle visibility of the translucent IR sensor laser beams & floor target rings.
     */
    setBeamsVisible(visible) {
      leftSensor.beamGroup.visible = visible;
      rightSensor.beamGroup.visible = visible;
    },
    /**
     * Compute exact world-space (x, z) coordinates of both IR sensors on the track plane.
     */
    getSensorWorldPositions(carX, carZ, carYaw) {
      const sinY = Math.sin(carYaw);
      const cosY = Math.cos(carYaw);
      const fwdX = sinY;
      const fwdZ = cosY;
      const leftX = cosY;
      const leftZ = -sinY;

      const noseX = carX + fwdX * CAR_SPECS.SENSOR_Z;
      const noseZ = carZ + fwdZ * CAR_SPECS.SENSOR_Z;

      return {
        left: {
          x: noseX + leftX * CAR_SPECS.SENSOR_HALF_SPACING,
          z: noseZ + leftZ * CAR_SPECS.SENSOR_HALF_SPACING
        },
        right: {
          x: noseX - leftX * CAR_SPECS.SENSOR_HALF_SPACING,
          z: noseZ - leftZ * CAR_SPECS.SENSOR_HALF_SPACING
        }
      };
    }
  };
}
