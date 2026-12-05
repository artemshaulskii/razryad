/**
 * Процедурная 3D-модель алюминиевой банки 330 мл (Three.js):
 * - точный токарный профиль (донышко, опорный обод, корпус, сужение плеча, закатной бортик и крышка)
 * - детализированная крышка с насечкой отверстия, заклёпкой и объёмным ключом-язычком
 * - сменная неоновая этикетка (albedo + emissive свечение)
 * - интегрированный слой капель холодного конденсата
 */

import * as THREE from 'three';
import { createFlavorLabelTextures } from './labelCanvas.js';
import { createCondensationDroplets } from './droplets.js';

function buildAluminumProfile() {
  const pts = [
    // Вогнутый купол донышка
    new THREE.Vector2(0.0, -1.5),
    new THREE.Vector2(0.32, -1.52),
    new THREE.Vector2(0.56, -1.58),
    // Опорное кольцо (нижний кант)
    new THREE.Vector2(0.66, -1.62),
    new THREE.Vector2(0.71, -1.615),
    new THREE.Vector2(0.76, -1.56),
    new THREE.Vector2(0.84, -1.48),
    new THREE.Vector2(0.88, -1.39),
    // Цилиндрическая стенка корпуса
    new THREE.Vector2(0.88, -0.1),
    new THREE.Vector2(0.88, 1.18),
    // Плавное сужение плечика (neck-in)
    new THREE.Vector2(0.865, 1.25),
    new THREE.Vector2(0.825, 1.34),
    new THREE.Vector2(0.77, 1.43),
    new THREE.Vector2(0.742, 1.5),
    // Двойной закатной бортик крышки (chime)
    new THREE.Vector2(0.772, 1.545),
    new THREE.Vector2(0.775, 1.595),
    new THREE.Vector2(0.748, 1.62),
    new THREE.Vector2(0.722, 1.605),
    // Внутренний желобок крышки (countersink)
    new THREE.Vector2(0.705, 1.535),
    new THREE.Vector2(0.675, 1.545),
    // Площадка крышки
    new THREE.Vector2(0.0, 1.548),
  ];
  return new THREE.LatheGeometry(pts, 72);
}

function buildPullTabMesh(metalMaterial) {
  const tabGroup = new THREE.Group();

  const shape = new THREE.Shape();
  // Контур ключа: заднее кольцо под палец + передний носик-рычаг
  shape.moveTo(-0.145, -0.22);
  shape.quadraticCurveTo(-0.175, 0.0, -0.125, 0.2);
  shape.quadraticCurveTo(0.0, 0.27, 0.125, 0.2);
  shape.quadraticCurveTo(0.175, 0.0, 0.145, -0.22);
  shape.quadraticCurveTo(0.0, -0.3, -0.145, -0.22);

  // Отверстие под палец в задней части ключа
  const fingerHole = new THREE.Path();
  fingerHole.absellipse(0, -0.11, 0.085, 0.095, 0, Math.PI * 2, false, 0);
  shape.holes.push(fingerHole);

  // Малое переднее окошко у заклёпки
  const frontSlot = new THREE.Path();
  frontSlot.absellipse(0, 0.11, 0.055, 0.04, 0, Math.PI * 2, false, 0);
  shape.holes.push(frontSlot);

  const tabGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 20,
  });
  tabGeo.rotateX(-Math.PI / 2);

  const tabMesh = new THREE.Mesh(tabGeo, metalMaterial);
  tabMesh.position.set(0, 1.564, 0.05);
  tabMesh.rotation.x = -0.045; // лёгкий реалистичный подъём хвостика ключа
  tabGroup.add(tabMesh);

  // Центральная заклёпка
  const rivetGeo = new THREE.CylinderGeometry(0.042, 0.046, 0.026, 24);
  const rivet = new THREE.Mesh(rivetGeo, metalMaterial);
  rivet.position.set(0, 1.562, 0.02);
  tabGroup.add(rivet);

  // Насечка питьевого клапана на крышке
  const scoreRingGeo = new THREE.TorusGeometry(0.175, 0.0065, 8, 36);
  scoreRingGeo.rotateX(Math.PI / 2);
  scoreRingGeo.scale(0.86, 1, 1.15);
  const scoreRing = new THREE.Mesh(scoreRingGeo, metalMaterial);
  scoreRing.position.set(0, 1.55, 0.25);
  tabGroup.add(scoreRing);

  return tabGroup;
}

export function createSodaCan({ flavors, brand, dropletSettings = {} }) {
  const root = new THREE.Group();
  root.name = 'razryad-can-root';

  // Внутренний узел для левитации, наклона от мыши и праздничного вращения
  const rig = new THREE.Group();
  root.add(rig);

  // Полированный холодный алюминий
  const aluminumMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#cfd8e3'),
    metalness: 0.95,
    roughness: 0.22,
    clearcoat: 0.3,
    clearcoatRoughness: 0.16,
    envMapIntensity: 1.25,
  });

  const bodyMesh = new THREE.Mesh(buildAluminumProfile(), aluminumMat);
  rig.add(bodyMesh);

  const pullTab = buildPullTabMesh(aluminumMat);
  rig.add(pullTab);

  // Предварительно генерируем текстуры этикеток для всех вкусов
  const labelSets = flavors.map((flavor) => createFlavorLabelTextures(flavor, brand));

  // Цилиндр этикетки: thetaStart = Math.PI, чтобы центр текстуры (u=0.5) смотрел прямо в камеру (+Z), а шов был сзади
  const labelGeo = new THREE.CylinderGeometry(0.8825, 0.8825, 2.55, 72, 1, true, Math.PI, Math.PI * 2);
  const labelMat = new THREE.MeshPhysicalMaterial({
    map: labelSets[0].colorTex,
    emissive: new THREE.Color('#ffffff'),
    emissiveMap: labelSets[0].emissiveTex,
    emissiveIntensity: 0.22,
    metalness: 0.38,
    roughness: 0.28,
    clearcoat: 0.52,
    clearcoatRoughness: 0.14,
    envMapIntensity: 1.05,
  });

  const labelMesh = new THREE.Mesh(labelGeo, labelMat);
  labelMesh.position.y = -0.105;
  rig.add(labelMesh);

  // Капли конденсата и роса на банке
  const droplets = createCondensationDroplets({
    heroCount: dropletSettings.heroCount ?? 145,
    microCount: dropletSettings.microCount ?? 620,
    slidingCount: dropletSettings.slidingCount ?? 6,
  });
  rig.add(droplets.group);

  let activeFlavorIndex = 0;
  let bonusSpin = 0;
  let targetBonusSpin = 0;
  let popScale = 0;

  function setFlavor(index, withSpinImpulse = false) {
    const safeIdx = ((index % labelSets.length) + labelSets.length) % labelSets.length;
    if (safeIdx !== activeFlavorIndex) {
      activeFlavorIndex = safeIdx;
      labelMat.map = labelSets[safeIdx].colorTex;
      labelMat.emissiveMap = labelSets[safeIdx].emissiveTex;
      labelMat.needsUpdate = true;
    }
    if (withSpinImpulse) {
      targetBonusSpin += Math.PI * 2;
      popScale = 0.08;
    }
  }

  function triggerCelebration() {
    targetBonusSpin += Math.PI * 2;
    popScale = 0.13;
  }

  function update(dt, elapsed, pointer = { x: 0, y: 0 }, mouseTilt = 0.16) {
    droplets.update(elapsed);

    // Плавное докручивание при ручном выборе вкуса или заказе коробки
    const damp = 1 - Math.exp(-7.5 * dt);
    bonusSpin += (targetBonusSpin - bonusSpin) * damp;
    popScale += (0 - popScale) * (1 - Math.exp(-6.0 * dt));

    // Живая невесомая левитация банки и отклик на курсор
    const floatY = Math.sin(elapsed * 1.85) * 0.065;
    const floatRoll = Math.cos(elapsed * 1.35) * 0.028;

    rig.position.y = floatY;
    rig.rotation.x = pointer.y * mouseTilt;
    rig.rotation.y = bonusSpin + pointer.x * (mouseTilt * 1.4);
    rig.rotation.z = floatRoll - pointer.x * 0.05;

    const s = 1 + popScale;
    rig.scale.setScalar(s);
  }

  return {
    root,
    rig,
    setFlavor,
    triggerCelebration,
    update,
    getActiveFlavorIndex: () => activeFlavorIndex,
  };
}
