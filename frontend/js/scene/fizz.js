/**
 * Система 3D-пузырьков газа, вылетающих из открытого горлышка банки:
 * - залповый выброс (burst) в момент вскрытия клапана ("пшшш!") и при заказе коробки
 * - непрерывная струйка пузырьков (emitStream), пока банка стоит открытой в секции покупки
 */

import * as THREE from 'three';

export function createFizzEmitter({ maxBubbles = 150, initialHex = '#b8ff2c' } = {}) {
  const geo = new THREE.SphereGeometry(1, 12, 10);

  const tintColor = new THREE.Color('#eefaff').lerp(new THREE.Color(initialHex), 0.25);
  const targetTint = tintColor.clone();

  const mat = new THREE.MeshPhysicalMaterial({
    color: tintColor,
    transmission: 0.9,
    thickness: 0.12,
    ior: 1.33,
    roughness: 0.04,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 1.9,
  });

  const mesh = new THREE.InstancedMesh(geo, mat, maxBubbles);
  mesh.name = 'can-fizz-bubbles';
  mesh.frustumCulled = false;

  const dummy = new THREE.Object3D();
  const hideMatrix = new THREE.Matrix4().makeScale(0, 0, 0);

  const pool = Array.from({ length: maxBubbles }, () => ({
    active: false,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    age: 0,
    life: 1,
    radius: 0.02,
    swirlFreq: 4,
    swirlAmp: 0.04,
    phase: 0,
  }));

  for (let i = 0; i < maxBubbles; i++) {
    mesh.setMatrixAt(i, hideMatrix);
  }
  mesh.instanceMatrix.needsUpdate = true;

  let cursor = 0;
  let streamCarry = 0;
  let activeCount = 0;

  function spawnOne(origin, isBurst = false) {
    const p = pool[cursor];
    cursor = (cursor + 1) % maxBubbles;

    const angle = Math.random() * Math.PI * 2;
    const spread = Math.random() * 0.085;

    p.active = true;
    p.x = origin.x + Math.cos(angle) * spread;
    p.y = origin.y + (Math.random() - 0.3) * 0.04;
    p.z = origin.z + Math.sin(angle) * spread;

    const lateralSpeed = isBurst ? 0.22 + Math.random() * 0.55 : 0.05 + Math.random() * 0.18;
    p.vx = Math.cos(angle) * lateralSpeed;
    p.vz = Math.sin(angle) * lateralSpeed;
    p.vy = isBurst ? 1.15 + Math.random() * 1.65 : 0.65 + Math.random() * 0.95;

    p.age = 0;
    p.life = isBurst ? 0.85 + Math.random() * 0.85 : 1.05 + Math.random() * 0.95;
    p.radius = isBurst ? 0.014 + Math.random() * 0.032 : 0.016 + Math.random() * 0.028;
    p.swirlFreq = 3.5 + Math.random() * 4.5;
    p.swirlAmp = 0.015 + Math.random() * 0.035;
    p.phase = Math.random() * Math.PI * 2;
  }

  function burst(origin, count = 46) {
    for (let i = 0; i < count; i++) {
      spawnOne(origin, true);
    }
  }

  function emitStream(origin, dt, ratePerSec = 28) {
    streamCarry += dt * ratePerSec;
    while (streamCarry >= 1) {
      streamCarry -= 1;
      spawnOne(origin, false);
    }
  }

  function setColor(hex) {
    targetTint.set('#eefaff').lerp(new THREE.Color(hex), 0.28);
  }

  function update(dt, elapsed) {
    tintColor.lerp(targetTint, 1 - Math.exp(-5 * dt));
    mat.color.copy(tintColor);

    let alive = 0;
    for (let i = 0; i < maxBubbles; i++) {
      const p = pool[i];
      if (!p.active) {
        mesh.setMatrixAt(i, hideMatrix);
        continue;
      }

      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        mesh.setMatrixAt(i, hideMatrix);
        continue;
      }

      alive++;
      const u = p.age / p.life;

      // Затухание бокового разлёта + всплытие пузырьков вверх
      const drag = Math.exp(-2.4 * dt);
      p.vx *= drag;
      p.vz *= drag;
      p.vy += 0.42 * dt;

      p.x += p.vx * dt + Math.cos(elapsed * p.swirlFreq + p.phase) * p.swirlAmp * dt * 6;
      p.y += p.vy * dt;
      p.z += p.vz * dt + Math.sin(elapsed * p.swirlFreq + p.phase) * p.swirlAmp * dt * 6;

      // Быстрое надувание на старте и схлопывание ("лопание") в верхней точке
      const grow = Math.min(1, u * 5.5);
      const pop = u > 0.82 ? Math.max(0, 1 - (u - 0.82) / 0.18) : 1;
      const s = p.radius * grow * pop;

      dummy.position.set(p.x, p.y, p.z);
      dummy.scale.setScalar(Math.max(0.0001, s));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }

    activeCount = alive;
    mesh.instanceMatrix.needsUpdate = true;
    return alive;
  }

  return {
    mesh,
    burst,
    emitStream,
    setColor,
    update,
    getActiveCount: () => activeCount,
  };
}
