/**
 * Менеджер 3D-сцены:
 * - WebGLRenderer + студийное окружение RoomEnvironment (для реалистичного металла и капель воды)
 * - Кинематографичный студийный и неоновый контровой свет
 * - Атмосферное фоновое пятно света, следующее за банкой
 * - Пост-обработка UnrealBloomPass с безопасным fallback-рендером
 */

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

function createGlowSpriteTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 124);
  g.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
  g.addColorStop(0.45, 'rgba(255, 255, 255, 0.14)');
  g.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

export function createSceneManager(canvas, settings, initialFlavor) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#05070d');
  scene.fog = new THREE.FogExp2('#05070d', 0.045);

  const camera = new THREE.PerspectiveCamera(
    settings.cameraFov,
    window.innerWidth / window.innerHeight,
    0.1,
    60
  );
  camera.position.set(0, 0, settings.cameraZ);

  // Студийная карта отражений для алюминия и капель росы
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmrem.dispose();

  // Студийная схема света
  const hemiLight = new THREE.HemisphereLight('#d9ecff', '#090d18', 0.75);
  scene.add(hemiLight);

  // Ключевой холодный софтбокс слева-спереди
  const keyLight = new THREE.DirectionalLight('#ffffff', 2.15);
  keyLight.position.set(-4.2, 5.4, 5.8);
  scene.add(keyLight);

  // Жёсткий бликовый источник справа-сверху (зажигает искры на каплях воды)
  const dropletKickLight = new THREE.DirectionalLight('#e3f6ff', 1.65);
  dropletKickLight.position.set(4.8, 3.6, 4.2);
  scene.add(dropletKickLight);

  // Динамический неоновый контровой свет вкуса
  const rimPrimaryColor = new THREE.Color(initialFlavor?.neon || '#b8ff2c');
  const rimPrimaryTarget = rimPrimaryColor.clone();
  const rimPrimary = new THREE.PointLight(rimPrimaryColor, 16, 14, 1.6);
  rimPrimary.position.set(3.2, 1.4, -1.6);
  scene.add(rimPrimary);

  const rimSecondaryColor = new THREE.Color(initialFlavor?.secondary || '#18e299');
  const rimSecondaryTarget = rimSecondaryColor.clone();
  const rimSecondary = new THREE.PointLight(rimSecondaryColor, 11, 13, 1.6);
  rimSecondary.position.set(-3.2, -1.5, -1.4);
  scene.add(rimSecondary);

  // Мягкий цветной ореол позади банки (подчёркивает силуэт и капли на тёмном фоне)
  const haloMat = new THREE.SpriteMaterial({
    map: createGlowSpriteTexture(),
    color: rimPrimaryColor.clone(),
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const haloSprite = new THREE.Sprite(haloMat);
  haloSprite.scale.set(6.2, 6.2, 1);
  haloSprite.position.set(2.0, 0, -2.1);
  scene.add(haloSprite);

  // Пост-обработка с мягким неоновым свечением этикетки
  let composer = null;
  try {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      settings.bloomStrength,
      settings.bloomRadius,
      settings.bloomThreshold
    );
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());
  } catch (err) {
    console.warn('Bloom отключён, используется прямой рендер:', err);
    composer = null;
  }

  function setFlavorLighting(flavor) {
    if (!flavor) return;
    rimPrimaryTarget.set(flavor.neon);
    rimSecondaryTarget.set(flavor.secondary);
  }

  function updateLightsAndHalo(dt, canPosition) {
    const t = 1 - Math.exp(-4.5 * dt);
    rimPrimaryColor.lerp(rimPrimaryTarget, t);
    rimSecondaryColor.lerp(rimSecondaryTarget, t);

    rimPrimary.color.copy(rimPrimaryColor);
    rimSecondary.color.copy(rimSecondaryColor);
    haloMat.color.copy(rimPrimaryColor);

    if (canPosition) {
      haloSprite.position.x = canPosition.x * 0.95;
      haloSprite.position.y = canPosition.y * 0.95;
      rimPrimary.position.x = canPosition.x + 2.1;
      rimPrimary.position.y = canPosition.y + 1.1;
      rimSecondary.position.x = canPosition.x - 2.1;
      rimSecondary.position.y = canPosition.y - 1.1;
    }
  }

  function handleResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    if (composer) {
      composer.setSize(w, h);
    }
  }

  window.addEventListener('resize', handleResize);

  function render() {
    if (composer) {
      composer.render();
    } else {
      renderer.render(scene, camera);
    }
  }

  return {
    renderer,
    scene,
    camera,
    setFlavorLighting,
    updateLightsAndHalo,
    handleResize,
    render,
  };
}
