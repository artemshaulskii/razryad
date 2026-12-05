/**
 * Система конденсата и холодных капель на поверхности 3D-банки:
 * 1. Крупные объёмные капли (InstancedMesh, преломление + студийный блик)
 * 2. Мелкая холодная изморозь / роса (InstancedMesh)
 * 3. Живые стекающие капли, медленно скользящие вниз по холодному металлу
 */

import * as THREE from 'three';

function mulberry32(seed) {
  let t = seed >>> 0;
  return function rand() {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Возвращает радиус и нормаль поверхности банки для высоты y.
 */
function sampleCanSurface(y) {
  if (y <= 1.18) {
    return { r: 0.883, ny: 0 };
  }
  // Плавное сужение горлышка от y = 1.18 (r = 0.883) до y = 1.48 (r = 0.745)
  const t = Math.min(1, Math.max(0, (y - 1.18) / 0.3));
  const smooth = t * t * (3 - 2 * t);
  const r = 0.883 * (1 - smooth) + 0.745 * smooth;
  return { r, ny: 0.36 * Math.sin(t * Math.PI) };
}

/**
 * Геометрия пухлой капли воды, слегка вытянутой вниз под силой тяжести.
 */
function createTeardropGeometry() {
  const geo = new THREE.SphereGeometry(1, 22, 16);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Сплющиваем основание капли, прилегающее к стенке банки (ось Z направлена наружу по нормали)
    if (z < 0) {
      z *= 0.22;
    } else {
      z *= 0.96;
    }

    // Лёгкая каплевидность: верх чуть уже, низ чуть полнее
    const bulge = 1 - 0.16 * y;
    x *= bulge;
    y *= 1.16;

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

export function createCondensationDroplets({
  heroCount = 160,
  microCount = 260,
  slidingCount = 6,
  lidDewCount = 34,
} = {}) {
  const group = new THREE.Group();
  group.name = 'condensation-droplets';

  const rand = mulberry32(20260512);

  const dropGeo = createTeardropGeometry();
  const microGeo = new THREE.SphereGeometry(1, 10, 8);

  // Настоящая прозрачная вода: преломляет этикетку под собой и зеркально отражает студийные софтбоксы
  const waterMaterial = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#ffffff'),
    transmission: 1.0,
    thickness: 0.34,
    ior: 1.35,
    roughness: 0.025,
    metalness: 0.0,
    attenuationColor: new THREE.Color('#d8eeff'),
    attenuationDistance: 0.9,
    clearcoat: 1.0,
    clearcoatRoughness: 0.015,
    specularIntensity: 1.0,
    envMapIntensity: 1.55,
  });

  const dewMaterial = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#ffffff'),
    transmission: 0.96,
    thickness: 0.12,
    ior: 1.34,
    roughness: 0.05,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    specularIntensity: 1.0,
    envMapIntensity: 1.35,
  });

  // 1. Крупные и средние капли без грубых пересечений
  const placed = [];
  const heroMesh = new THREE.InstancedMesh(dropGeo, waterMaterial, heroCount);
  const dummy = new THREE.Object3D();
  const normalVec = new THREE.Vector3();
  const zAxis = new THREE.Vector3(0, 0, 1);

  let count = 0;
  let attempts = 0;
  while (count < heroCount && attempts < heroCount * 22) {
    attempts++;
    const theta = rand() * Math.PI * 2;
    const y = -1.34 + rand() * 2.76; // от низа этикетки до алюминиевого плеча
    const size = 0.021 + Math.pow(rand(), 1.7) * 0.034;

    const { r, ny } = sampleCanSurface(y);
    const x = Math.sin(theta) * r;
    const z = Math.cos(theta) * r;

    let overlaps = false;
    for (let i = 0; i < placed.length; i++) {
      const p = placed[i];
      const dx = x - p.x;
      const dy = y - p.y;
      const dz = z - p.z;
      const minDist = (size + p.size) * 1.45;
      if (dx * dx + dy * dy + dz * dz < minDist * minDist) {
        overlaps = true;
        break;
      }
    }
    if (overlaps) continue;

    placed.push({ x, y, z, size });
    dummy.position.set(x, y, z);
    normalVec.set(Math.sin(theta), ny, Math.cos(theta)).normalize();
    dummy.quaternion.setFromUnitVectors(zAxis, normalVec);
    dummy.scale.set(size, size * (1.05 + rand() * 0.25), size * 0.92);
    dummy.updateMatrix();
    heroMesh.setMatrixAt(count, dummy.matrix);
    count++;
  }
  heroMesh.count = count;
  heroMesh.instanceMatrix.needsUpdate = true;
  group.add(heroMesh);

  // 2. Мелкая холодная роса по всему корпусу и плечику банки
  const microMesh = new THREE.InstancedMesh(microGeo, dewMaterial, microCount);
  for (let i = 0; i < microCount; i++) {
    const theta = rand() * Math.PI * 2;
    const y = -1.42 + rand() * 2.88;
    const size = 0.007 + rand() * 0.011;
    const { r, ny } = sampleCanSurface(y);

    dummy.position.set(Math.sin(theta) * r, y, Math.cos(theta) * r);
    normalVec.set(Math.sin(theta), ny, Math.cos(theta)).normalize();
    dummy.quaternion.setFromUnitVectors(zAxis, normalVec);
    dummy.scale.set(size, size * 1.08, size * 0.52);
    dummy.updateMatrix();
    microMesh.setMatrixAt(i, dummy.matrix);
  }
  microMesh.instanceMatrix.needsUpdate = true;
  group.add(microMesh);

  // 2b. Мелкие капли холодной росы на плоскости верхней крышки (в обход ключа и клапана)
  if (lidDewCount > 0) {
    const lidMesh = new THREE.InstancedMesh(microGeo, dewMaterial, lidDewCount);
    const upVec = new THREE.Vector3(0, 1, 0);
    let lidPlaced = 0;
    let lidGuard = 0;
    while (lidPlaced < lidDewCount && lidGuard < lidDewCount * 16) {
      lidGuard++;
      const rad = 0.24 + rand() * 0.39;
      const ang = rand() * Math.PI * 2;
      const lx = Math.sin(ang) * rad;
      const lz = Math.cos(ang) * rad;

      // Пропускаем коридор ключа-открывашки и питьевого отверстия
      if (Math.abs(lx) < 0.23 && lz > -0.38 && lz < 0.46) continue;

      const dropR = 0.008 + rand() * 0.015;
      dummy.position.set(lx, 1.551, lz);
      dummy.quaternion.setFromUnitVectors(zAxis, upVec);
      dummy.scale.set(dropR, dropR, dropR * 0.58);
      dummy.updateMatrix();
      lidMesh.setMatrixAt(lidPlaced, dummy.matrix);
      lidPlaced++;
    }
    lidMesh.count = lidPlaced;
    lidMesh.instanceMatrix.needsUpdate = true;
    group.add(lidMesh);
  }

  // 3. Живые стекающие капли (медленно скользят вниз по холодной банке)
  const sliders = [];
  const sliderMesh = new THREE.InstancedMesh(dropGeo, waterMaterial, slidingCount);
  for (let i = 0; i < slidingCount; i++) {
    sliders.push({
      theta: (i / slidingCount) * Math.PI * 2 + (rand() - 0.5) * 0.45,
      y: -1.1 + rand() * 2.3,
      speed: 0.08 + rand() * 0.09,
      phase: rand() * Math.PI * 2,
      size: 0.036 + rand() * 0.016,
    });
  }
  group.add(sliderMesh);

  function update(elapsed) {
    for (let i = 0; i < sliders.length; i++) {
      const s = sliders[i];
      // Неравномерное скольжение, как у настоящей капли по металлу
      const pulse = 0.35 + 0.65 * Math.pow(Math.max(0, Math.sin(elapsed * 1.1 + s.phase)), 2);
      const yRange = 2.52;
      const yOffset = ((elapsed * s.speed + i * 0.41 + pulse * 0.06) % 1) * yRange;
      const y = 1.24 - yOffset;
      const wobbleTheta = s.theta + Math.sin(y * 5.0 + s.phase) * 0.025;

      const { r, ny } = sampleCanSurface(y);
      dummy.position.set(Math.sin(wobbleTheta) * r, y, Math.cos(wobbleTheta) * r);
      normalVec.set(Math.sin(wobbleTheta), ny, Math.cos(wobbleTheta)).normalize();
      dummy.quaternion.setFromUnitVectors(zAxis, normalVec);

      // Плавное появление вверху и исчезание у нижнего бортика
      const edgeFade = Math.min(1, (1.26 - y) * 3.2, (y + 1.32) * 3.2);
      const sc = s.size * Math.max(0.01, edgeFade);
      dummy.scale.set(sc * 0.92, sc * 1.32, sc * 0.95);
      dummy.updateMatrix();
      sliderMesh.setMatrixAt(i, dummy.matrix);
    }
    sliderMesh.instanceMatrix.needsUpdate = true;
  }

  update(0);

  return {
    group,
    update,
  };
}
