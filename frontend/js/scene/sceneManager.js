/**
 * Менеджер 3D-сцены:
 * - WebGLRenderer + процедурная тёмная фотостудия с узкими HDR-софтбоксами (без белой засветки корпуса и капель)
 * - Сбалансированный предметный студийный свет
 * - Деликатная пост-обработка только для острых бликов
 */

import * as THREE from 'three';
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
  g.addColorStop(0, 'rgba(255, 255, 255, 0.34)');
  g.addColorStop(0.5, 'rgba(255, 255, 255, 0.1)');
  g.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

/**
 * Создаёт карту окружения тёмной рекламной студии:
 * глубокая чёрная циклорама + узкие вертикальные и верхний HDR-стрипбоксы.
 * Благодаря этому капли воды не заливаются молочно-белым цветом, а дают зеркальные блики!
 */
function buildDarkBeverageStudioEnv(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const studio = new THREE.Scene();
  studio.background = new THREE.Color('#020307');

  const addStrip = (w, h, colorRgb, pos) => {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(...colorRgb),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(...pos);
    mesh.lookAt(0, 0, 0);
    studio.add(mesh);
  };

  // Левый вертикальный ключевой стрипбокс
  addStrip(2.2, 13.0, [4.2, 4.5, 5.0], [-7.2, 1.4, 5.2]);
  // Правый узкий контровой стрипбокс (острый блик на каплях и алюминии)
  addStrip(1.3, 12.0, [3.8, 4.2, 4.8], [7.6, 1.0, 3.8]);
  // Верхний софтбокс над крышкой и язычком
  addStrip(6.8, 3.2, [3.4, 3.6, 4.0], [0.0, 8.8, 2.2]);
  // Тонкий фронтальный микро-блик для линз капель
  addStrip(0.75, 8.5, [2.4, 2.7, 3.1], [2.4, 2.0, 8.4]);
  // Холодный нижний рефлекс
  addStrip(7.0, 4.0, [0.18, 0.26, 0.42], [0.0, -7.5, 4.0]);

  const envTexture = pmrem.fromScene(studio, 0.02).texture;
  pmrem.dispose();
  return envTexture;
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
  renderer.toneMappingExposure = 1.0;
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

  scene.environment = buildDarkBeverageStudioEnv(renderer);

  // Мягкий базовый заполняющий свет без высветления теней
  const hemiLight = new THREE.HemisphereLight('#bfd8f2', '#05070d', 0.34);
  scene.add(hemiLight);

  // Ключевой направленный свет слева-сверху
  const keyLight = new THREE.DirectionalLight('#ffffff', 1.25);
  keyLight.position.set(-4.5, 5.2, 5.6);
  scene.add(keyLight);

  // Точечный бликовый источник для искр на каплях воды
  const dropletKickLight = new THREE.DirectionalLight('#e4f4ff', 1.05);
  dropletKickLight.position.set(4.8, 3.4, 4.2);
  scene.add(dropletKickLight);

  // Аккуратный цветной контровой свет по контуру банки
  const rimPrimaryColor = new THREE.Color(initialFlavor?.neon || '#b8ff2c');
  const rimPrimaryTarget = rimPrimaryColor.clone();
  const rimPrimary = new THREE.PointLight(rimPrimaryColor, 5.2, 12, 1.8);
  rimPrimary.position.set(3.0, 1.3, -1.8);
  scene.add(rimPrimary);

  const rimSecondaryColor = new THREE.Color(initialFlavor?.secondary || '#18e299');
  const rimSecondaryTarget = rimSecondaryColor.clone();
  const rimSecondary = new THREE.PointLight(rimSecondaryColor, 3.6, 11, 1.8);
  rimSecondary.position.set(-3.0, -1.4, -1.6);
  scene.add(rimSecondary);

  // Едва заметная атмосферная подсветка глубины фона (не засвечивает саму банку)
  const haloMat = new THREE.SpriteMaterial({
    map: createGlowSpriteTexture(),
    color: rimPrimaryColor.clone(),
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const haloSprite = new THREE.Sprite(haloMat);
  haloSprite.scale.set(6.8, 6.8, 1);
  haloSprite.position.set(2.0, 0, -3.6);
  scene.add(haloSprite);

  // Деликатный bloom с высоким порогом (срабатывает только на сверхъярких бликах > 1.45)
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
      rimPrimary.position.x = canPosition.x + 2.2;
      rimPrimary.position.y = canPosition.y + 1.1;
      rimSecondary.position.x = canPosition.x - 2.2;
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
