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

function buildPullTabMechanism(metalMaterial) {
  const lidGroup = new THREE.Group();

  // 1. Тёмное отверстие питьевого горлышка (открывается при продавливании клапана)
  const holeGeo = new THREE.CircleGeometry(0.168, 32);
  holeGeo.rotateX(-Math.PI / 2);
  holeGeo.scale(0.86, 1, 1.15);
  const holeMat = new THREE.MeshBasicMaterial({ color: '#020306' });
  const holeMesh = new THREE.Mesh(holeGeo, holeMat);
  holeMesh.position.set(0, 1.549, 0.25);
  holeMesh.visible = false;
  lidGroup.add(holeMesh);

  // 2. Продавливаемый алюминиевый клапан на петле у заклёпки
  const flapPivot = new THREE.Group();
  flapPivot.position.set(0, 1.5505, 0.105);
  const flapGeo = new THREE.CircleGeometry(0.164, 32);
  flapGeo.rotateX(-Math.PI / 2);
  flapGeo.scale(0.85, 1, 1.14);
  const flapMesh = new THREE.Mesh(flapGeo, metalMaterial);
  flapMesh.position.set(0, 0, 0.145);
  flapPivot.add(flapMesh);
  lidGroup.add(flapPivot);

  // 3. Шарнир ключа-язычка с осью вращения на центральной заклёпке
  const tabPivot = new THREE.Group();
  tabPivot.position.set(0, 1.564, 0.02);

  const shape = new THREE.Shape();
  shape.moveTo(-0.145, -0.22);
  shape.quadraticCurveTo(-0.175, 0.0, -0.125, 0.2);
  shape.quadraticCurveTo(0.0, 0.27, 0.125, 0.2);
  shape.quadraticCurveTo(0.175, 0.0, 0.145, -0.22);
  shape.quadraticCurveTo(0.0, -0.3, -0.145, -0.22);

  const fingerHole = new THREE.Path();
  fingerHole.absellipse(0, -0.11, 0.085, 0.095, 0, Math.PI * 2, false, 0);
  shape.holes.push(fingerHole);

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
  tabMesh.position.set(0, 0, 0.03);
  tabPivot.add(tabMesh);
  tabPivot.rotation.x = -0.045;
  lidGroup.add(tabPivot);

  // Центральная заклёпка
  const rivetGeo = new THREE.CylinderGeometry(0.042, 0.046, 0.026, 24);
  const rivet = new THREE.Mesh(rivetGeo, metalMaterial);
  rivet.position.set(0, 1.562, 0.02);
  lidGroup.add(rivet);

  // Насечка питьевого клапана на крышке
  const scoreRingGeo = new THREE.TorusGeometry(0.175, 0.0065, 8, 36);
  scoreRingGeo.rotateX(Math.PI / 2);
  scoreRingGeo.scale(0.86, 1, 1.15);
  const scoreRing = new THREE.Mesh(scoreRingGeo, metalMaterial);
  scoreRing.position.set(0, 1.55, 0.25);
  lidGroup.add(scoreRing);

  // Точка вылета пузырьков в локальных координатах крышки
  const mouthAnchor = new THREE.Object3D();
  mouthAnchor.position.set(0, 1.57, 0.25);
  lidGroup.add(mouthAnchor);

  return { lidGroup, tabPivot, flapPivot, holeMesh, mouthAnchor };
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

  const { lidGroup, tabPivot, flapPivot, holeMesh, mouthAnchor } = buildPullTabMechanism(aluminumMat);
  rig.add(lidGroup);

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
  let openTarget = 0;
  let openProgress = 0;

  function setOpen(isOpen) {
    const next = isOpen ? 1 : 0;
    if (next === 1 && openTarget === 0) {
      popScale = Math.max(popScale, 0.055);
    }
    openTarget = next;
  }

  function getMouthWorldPosition(out = new THREE.Vector3()) {
    rig.updateWorldMatrix(true, false);
    return mouthAnchor.getWorldPosition(out);
  }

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

    // Плавная анимация открытия язычка и продавливания клапана внутрь банки
    openProgress += (openTarget - openProgress) * (1 - Math.exp(-8.0 * dt));
    const leverPeak = Math.sin(openProgress * Math.PI) * 0.28;
    tabPivot.rotation.x = -0.045 + openProgress * 0.64 + leverPeak;
    flapPivot.rotation.x = openProgress * 1.15;
    holeMesh.visible = openProgress > 0.03;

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
    setOpen,
    getOpenProgress: () => openProgress,
    getMouthWorldPosition,
    triggerCelebration,
    update,
    getActiveFlavorIndex: () => activeFlavorIndex,
  };
}
