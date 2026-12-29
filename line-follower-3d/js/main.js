/**
 * main.js — Clean Client-Demo Three.js Stage for the Arduino 4WD Line Follower.
 *
 * No telemetry panels or monitor displays — focuses purely on showcasing the 3D robot
 * smoothly following the compact non-crossing mini F1 black-tape circuit.
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createArduinoCar } from './carModel.js';
import { createTrackArena } from './tracks.js';
import { LineFollowerController } from './controller.js';

const THEME_STORAGE_KEY = 'sim-theme';
const FIXED_DT = 1 / 120;

function getEffectiveTheme() {
  const meta = document.querySelector('meta[name="color-scheme"]');
  const content = meta ? meta.getAttribute('content') : 'light dark';
  if (content === 'dark' || content === 'light') return content;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function setTheme(theme) {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) meta.setAttribute('content', theme);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage errors in private browsing modes
  }
}

function init() {
  const host = document.getElementById('canvas-host');
  const loader = document.getElementById('stage-loader');
  if (!host) return;

  // 1. Scene & Renderer
  const scene = new THREE.Scene();

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(host.clientWidth, host.clientHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  host.appendChild(renderer.domElement);

  // 2. Camera & OrbitControls
  const camera = new THREE.PerspectiveCamera(40, host.clientWidth / host.clientHeight, 0.1, 140);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.065;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.minDistance = 1.7;
  controls.maxDistance = 28;

  // 3. Studio Lighting
  const hemiLight = new THREE.HemisphereLight(0xf6f8fc, 0x3b4252, 0.92);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfffaf0, 1.9);
  keyLight.position.set(9, 17, 8);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 42;
  const shadowExtent = 12;
  keyLight.shadow.camera.left = -shadowExtent;
  keyLight.shadow.camera.right = shadowExtent;
  keyLight.shadow.camera.top = shadowExtent;
  keyLight.shadow.camera.bottom = -shadowExtent;
  keyLight.shadow.bias = -0.0004;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x88b4ff, 0.65);
  rimLight.position.set(-10, 8, -9);
  scene.add(rimLight);

  // Surrounding studio floor beneath the tabletop arena
  const studioFloorGeo = new THREE.PlaneGeometry(140, 140);
  studioFloorGeo.rotateX(-Math.PI / 2);
  const studioFloorMat = new THREE.MeshStandardMaterial({
    color: 0x101218,
    roughness: 0.92,
    metalness: 0.04
  });
  const studioFloor = new THREE.Mesh(studioFloorGeo, studioFloorMat);
  studioFloor.position.y = -0.26;
  studioFloor.receiveShadow = true;
  scene.add(studioFloor);

  function applySceneTheme(theme) {
    const isDark = theme === 'dark';
    const bgHex = isDark ? 0x0d0e11 : 0xe4e8f0;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.Fog(bgHex, 24, 68);
    studioFloorMat.color.setHex(isDark ? 0x0b0c0f : 0xdbe0ea);
    hemiLight.intensity = isDark ? 0.84 : 1.05;
    keyLight.intensity = isDark ? 1.85 : 2.0;
  }
  applySceneTheme(getEffectiveTheme());

  // 4. Car, Mini F1 Circuit Track & Controller
  const car = createArduinoCar();
  // Hide technical debug cones by default so the robot looks like a clean physical demo
  car.setBeamsVisible(false);
  scene.add(car.root);

  const track = createTrackArena();
  scene.add(track.group);

  const controller = new LineFollowerController();
  controller.reset(track.startPose);

  function syncCarPose() {
    car.root.position.set(controller.x, 0, controller.z);
    car.root.rotation.y = controller.yaw;
  }

  // 5. Playback & Camera State
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let isRunning = !prefersReducedMotion;
  let cameraMode = 'follow';
  const desiredCamPos = new THREE.Vector3();
  const desiredTarget = new THREE.Vector3();
  let userInteracted = false;

  const ui = {
    btnPlayPause: document.getElementById('btn-play-pause'),
    iconPause: document.getElementById('icon-pause'),
    iconPlay: document.getElementById('icon-play'),
    playPauseLabel: document.getElementById('play-pause-label'),
    btnReset: document.getElementById('btn-reset'),
    btnTheme: document.getElementById('btn-theme'),
    orbitHint: document.getElementById('orbit-hint'),
    camButtons: document.querySelectorAll('[data-cam]')
  };

  function updatePlayPauseUI() {
    ui.iconPause.classList.toggle('is-hidden', !isRunning);
    ui.iconPlay.classList.toggle('is-hidden', isRunning);
    ui.playPauseLabel.textContent = isRunning ? 'Pause' : 'Play';
    ui.btnPlayPause.setAttribute('aria-label', isRunning ? 'Pause demo' : 'Play demo');
  }
  updatePlayPauseUI();

  function setCameraMode(mode) {
    cameraMode = mode;
    ui.camButtons.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.cam === mode);
    });

    if (mode === 'orbit') {
      // Frame the entire closed mini F1 loop cleanly in a hero 3/4 tabletop view
      const aspect = Math.max(0.6, camera.aspect);
      const scale = aspect < 1.2 ? 1.35 / aspect : 1;
      desiredTarget.set(0, 0.1, 0);
      desiredCamPos.set(0, 12.2 * scale, 13.8 * scale);
      camera.position.copy(desiredCamPos);
      controls.target.copy(desiredTarget);
      controls.update();
    } else if (mode === 'top') {
      const aspect = Math.max(0.55, camera.aspect);
      const topHeight = aspect < 1.35 ? 25 / aspect : 19.2;
      desiredTarget.set(0, 0, 0);
      desiredCamPos.set(0, topHeight, 2.2);
      camera.position.copy(desiredCamPos);
      controls.target.copy(desiredTarget);
      controls.update();
    }
  }

  function updateCameraTracking(dt) {
    const smooth = 1 - Math.exp(-5.0 * dt);
    const sinY = Math.sin(controller.yaw);
    const cosY = Math.cos(controller.yaw);

    if (cameraMode === 'follow') {
      desiredCamPos.set(
        controller.x - sinY * 4.5,
        3.2,
        controller.z - cosY * 4.5
      );
      desiredTarget.set(
        controller.x + sinY * 0.85,
        0.42,
        controller.z + cosY * 0.85
      );
      camera.position.lerp(desiredCamPos, smooth);
      controls.target.lerp(desiredTarget, smooth * 1.35);
    } else if (cameraMode === 'closeup') {
      // Front-quarter hero angle showing the 65mm yellow 5-spoke wheels, TT motors & IR glow
      const rightX = -cosY;
      const rightZ = sinY;
      desiredCamPos.set(
        controller.x + sinY * 2.85 + rightX * 1.85,
        1.25,
        controller.z + cosY * 2.85 + rightZ * 1.85
      );
      desiredTarget.set(
        controller.x + sinY * 0.35,
        0.38,
        controller.z + cosY * 0.35
      );
      camera.position.lerp(desiredCamPos, smooth * 1.2);
      controls.target.lerp(desiredTarget, smooth * 1.4);
    } else if (cameraMode === 'top') {
      const aspect = Math.max(0.55, camera.aspect);
      const topHeight = aspect < 1.35 ? 24 / aspect : 17.5;
      desiredTarget.set(0, 0, 0);
      desiredCamPos.set(0, topHeight, 3.2);
      camera.position.lerp(desiredCamPos, smooth);
      controls.target.lerp(desiredTarget, smooth);
    }
  }

  controls.addEventListener('start', () => {
    if (!userInteracted) {
      userInteracted = true;
      if (ui.orbitHint) ui.orbitHint.classList.add('is-faded');
    }
    if (cameraMode !== 'orbit') {
      cameraMode = 'orbit';
      ui.camButtons.forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.cam === 'orbit');
      });
    }
  });

  // 6. Wire Minimal Demo Controls
  ui.btnPlayPause.addEventListener('click', () => {
    isRunning = !isRunning;
    updatePlayPauseUI();
  });

  ui.btnReset.addEventListener('click', () => {
    controller.reset(track.startPose);
    syncCarPose();
    car.setSensorStates(0, 0);
  });

  ui.btnTheme.addEventListener('click', () => {
    const next = getEffectiveTheme() === 'dark' ? 'light' : 'dark';
    setTheme(next);
    applySceneTheme(next);
  });

  ui.camButtons.forEach((btn) => {
    btn.addEventListener('click', () => setCameraMode(btn.dataset.cam));
  });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
      e.preventDefault();
      isRunning = !isRunning;
      updatePlayPauseUI();
    } else if (e.key === 'r' || e.key === 'R') {
      controller.reset(track.startPose);
      syncCarPose();
    } else if (e.key === '1') {
      setCameraMode('follow');
    } else if (e.key === '2') {
      setCameraMode('orbit');
    } else if (e.key === '3') {
      setCameraMode('closeup');
    } else if (e.key === '4') {
      setCameraMode('top');
    }
  });

  const resizeObserver = new ResizeObserver(() => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (w === 0 || h === 0) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
  resizeObserver.observe(host);

  // Initial pose & smooth chase camera
  syncCarPose();
  const initSin = Math.sin(controller.yaw);
  const initCos = Math.cos(controller.yaw);
  camera.position.set(controller.x - initSin * 4.5, 3.2, controller.z - initCos * 4.5);
  controls.target.set(controller.x + initSin * 0.85, 0.42, controller.z + initCos * 0.85);
  controls.update();

  requestAnimationFrame(() => {
    if (loader) loader.classList.add('is-ready');
  });

  // 7. Render & Fixed-Timestep Simulation Loop
  let lastTime = performance.now();
  let accumulator = 0;

  function animate(now) {
    requestAnimationFrame(animate);
    const frameDt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    if (isRunning) {
      accumulator += frameDt;
      let totalLeftDelta = 0;
      let totalRightDelta = 0;

      while (accumulator >= FIXED_DT) {
        const tel = controller.step(FIXED_DT, car, track);
        totalLeftDelta += tel.leftWheelDelta;
        totalRightDelta += tel.rightWheelDelta;
        accumulator -= FIXED_DT;
      }

      syncCarPose();
      car.spinWheels(totalLeftDelta, totalRightDelta);
      car.setSensorStates(controller.telemetry.leftSensor, controller.telemetry.rightSensor);
    }

    updateCameraTracking(frameDt);
    controls.update();
    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
}

init();
