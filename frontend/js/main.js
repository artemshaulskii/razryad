/**
 * Главная точка входа фронтенда РАЗРЯД:
 * 1. Загружает единый каталог с FastAPI (/api/catalog)
 * 2. Ждёт загрузки кириллических шрифтов, чтобы Canvas-этикетки на 3D-банке отрендерились чётко
 * 3. Поднимает UI, плавный скролл Lenis, 3D-сцену Three.js и траекторию полёта банки
 */

import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

import { SCENE_SETTINGS, loadCatalog } from './config.js';
import { applyFlavorTheme, initUI } from './ui.js';
import { createSceneManager } from './scene/sceneManager.js';
import { createSodaCan } from './scene/canModel.js';
import { createFizzSparks } from './scene/sparks.js';
import { createFizzEmitter } from './scene/fizz.js';
import { createScrollFlight } from './scrollFlight.js';

gsap.registerPlugin(ScrollTrigger);

async function bootstrap() {
  const catalog = await loadCatalog();

  if (document.fonts && document.fonts.ready) {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 1500)),
      ]);
    } catch {
      // Игнорируем ошибку шрифтов, используем системный fallback
    }
  }

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const flavors = catalog.flavors;

  // Плавная прокрутка Lenis
  let lenis = null;
  if (!prefersReducedMotion) {
    lenis = new Lenis({
      duration: 1.08,
      smoothWheel: true,
      wheelMultiplier: 0.95,
    });
    lenis.on('scroll', ScrollTrigger.update);
  }

  const flight = createScrollFlight();

  // Инициализация 3D-сцены и процедурной банки с каплями
  const canvas = document.getElementById('webgl-stage');
  let sceneMgr = null;
  let sodaCan = null;
  let sparks = null;
  let fizzEmitter = null;
  const mouthWorldPos = new THREE.Vector3();

  try {
    sceneMgr = createSceneManager(canvas, SCENE_SETTINGS, flavors[0]);
    sodaCan = createSodaCan({
      flavors,
      brand: catalog.brand,
      dropletSettings: {
        heroCount: SCENE_SETTINGS.dropletsHeroCount,
        microCount: SCENE_SETTINGS.dropletsMicroCount,
        slidingCount: SCENE_SETTINGS.slidingDropsCount,
      },
    });
    sceneMgr.scene.add(sodaCan.root);

    sparks = createFizzSparks(SCENE_SETTINGS.sparksCount, flavors[0]?.neon);
    sceneMgr.scene.add(sparks.points);

    fizzEmitter = createFizzEmitter({ maxBubbles: 150, initialHex: flavors[0]?.neon });
    sceneMgr.scene.add(fizzEmitter.mesh);
  } catch (webglErr) {
    console.error('Ошибка инициализации WebGL:', webglErr);
  }

  let activeFlavorIdx = 0;

  function switchActiveFlavor(idx, withImpulse = false) {
    const clamped = Math.max(0, Math.min(flavors.length - 1, idx));
    if (clamped === activeFlavorIdx && !withImpulse) return;
    activeFlavorIdx = clamped;
    const flavor = flavors[clamped];

    applyFlavorTheme(flavor);
    if (sodaCan) sodaCan.setFlavor(clamped, withImpulse);
    if (sceneMgr) sceneMgr.setFlavorLighting(flavor);
    if (sparks) sparks.setColor(flavor.neon);
    if (fizzEmitter) fizzEmitter.setColor(flavor.neon);
  }

  const ui = initUI(catalog, {
    onFlavorSelect(idx, fromShop = false) {
      switchActiveFlavor(idx, fromShop);
    },
    onFlavorScrollJump(idx) {
      const y = flight.getFlavorScrollTarget(idx, flavors.length);
      if (lenis) {
        lenis.scrollTo(y, { duration: 1.0 });
      } else {
        window.scrollTo({ top: y, behavior: 'smooth' });
      }
    },
    onOrderCelebrate() {
      if (sodaCan) {
        sodaCan.triggerCelebration();
        if (fizzEmitter) {
          sodaCan.getMouthWorldPosition(mouthWorldPos);
          fizzEmitter.burst(mouthWorldPos, 72);
        }
      }
    },
  });

  // Плавные переходы по якорным ссылкам шапки и кнопок
  document.querySelectorAll('[data-nav]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (!href || !href.startsWith('#')) return;
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      if (lenis) {
        lenis.scrollTo(target, { offset: -24, duration: 1.15 });
      } else {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });

  // Обновление геометрии скролла после рендера карточек
  flight.refresh();
  window.addEventListener('resize', () => {
    flight.refresh();
    ScrollTrigger.refresh();
  });

  // Отслеживание курсора мыши для живого наклона банки
  const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
  window.addEventListener('pointermove', (e) => {
    pointer.targetX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    pointer.targetY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
  });

  // Начальная поза банки без ожидания первого скролла
  const targetPose = flight.samplePose(window.scrollY);
  const currentPose = { ...targetPose };

  if (sodaCan) {
    sodaCan.root.position.set(currentPose.x, currentPose.y, currentPose.z);
    sodaCan.root.rotation.set(currentPose.rx, currentPose.ry, currentPose.rz);
    sodaCan.root.scale.setScalar(currentPose.scale);
  }

  // Единый цикл рендера и сглаживания полёта банки
  let prevTime = performance.now() / 1000;
  let hasFiredOpenBurst = false;

  gsap.ticker.add((time) => {
    if (lenis) {
      lenis.raf(time * 1000);
    }

    const now = performance.now() / 1000;
    const rawDt = Math.max(0.001, now - prevTime);
    const dt = Math.min(0.25, rawDt);
    prevTime = now;

    if (!sceneMgr || !sodaCan) return;

    const scrollY = window.scrollY;
    flight.samplePose(scrollY, targetPose);

    // Плавная инерция полёта банки при прокрутке
    const smooth = prefersReducedMotion ? 1 : 1 - Math.exp(-SCENE_SETTINGS.scrollSmoothing * dt);
    currentPose.x += (targetPose.x - currentPose.x) * smooth;
    currentPose.y += (targetPose.y - currentPose.y) * smooth;
    currentPose.z += (targetPose.z - currentPose.z) * smooth;
    currentPose.rx += (targetPose.rx - currentPose.rx) * smooth;
    currentPose.ry += (targetPose.ry - currentPose.ry) * smooth;
    currentPose.rz += (targetPose.rz - currentPose.rz) * smooth;
    currentPose.scale += (targetPose.scale - currentPose.scale) * smooth;

    sodaCan.root.position.set(currentPose.x, currentPose.y, currentPose.z);
    sodaCan.root.rotation.set(currentPose.rx, currentPose.ry, currentPose.rz);
    sodaCan.root.scale.setScalar(currentPose.scale);

    // Автопереключение вкусов при прокрутке секции #flavors и открытие банки с пузырьками в #buy
    const scrollState = flight.getScrollFlavorState(scrollY, flavors.length);
    const inBuyZone = scrollState.zone === 'buy';
    sodaCan.setOpen(inBuyZone);

    if (!inBuyZone) {
      hasFiredOpenBurst = false;
    }

    if (scrollState.zone === 'flavors' && scrollState.index !== null) {
      ui.setFlavorsSectionIndex(scrollState.index);
      switchActiveFlavor(scrollState.index, false);
    } else if (scrollState.zone === 'intro') {
      switchActiveFlavor(0, false);
    } else if (inBuyZone) {
      const shopIdx = ui.getSelectedShopFlavorIndex();
      switchActiveFlavor(shopIdx, false);
    }

    pointer.x += (pointer.targetX - pointer.x) * (1 - Math.exp(-6 * dt));
    pointer.y += (pointer.targetY - pointer.y) * (1 - Math.exp(-6 * dt));

    sodaCan.update(dt, now, pointer, SCENE_SETTINGS.mouseTiltAmount);

    if (fizzEmitter) {
      if (inBuyZone && sodaCan.getOpenProgress() > 0.35) {
        sodaCan.getMouthWorldPosition(mouthWorldPos);
        if (!hasFiredOpenBurst) {
          hasFiredOpenBurst = true;
          fizzEmitter.burst(mouthWorldPos, 48);
        }
        fizzEmitter.emitStream(mouthWorldPos, dt, 26);
      }
      fizzEmitter.update(dt, now);
    }

    sparks.update(dt, now);
    sceneMgr.updateLightsAndHalo(dt, sodaCan.root.position);
    sceneMgr.render();
  });

  // Маркер готовности для E2E-тестов и скриншотов
  window.__RAZRYAD_READY__ = {
    catalog,
    flight,
    switchActiveFlavor,
    getCanPose: () => ({ ...currentPose }),
    getCanOpenProgress: () => (sodaCan ? sodaCan.getOpenProgress() : 0),
    getActiveFizzCount: () => (fizzEmitter ? fizzEmitter.getActiveCount() : 0),
  };
  document.body.dataset.ready = 'true';
}

bootstrap();
