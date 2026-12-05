/**
 * Фоновые пузырьки газа и неоновые искры вокруг летающей банки.
 * Плавно меняют оттенок вслед за активным вкусом газировки.
 */

import * as THREE from 'three';

export function createFizzSparks(count = 110, initialHex = '#b8ff2c') {
  const positions = new Float32Array(count * 3);
  const scales = new Float32Array(count);
  const meta = [];

  for (let i = 0; i < count; i++) {
    const x = (Math.random() - 0.5) * 14;
    const y = (Math.random() - 0.5) * 9;
    const z = -4.5 + Math.random() * 6.2;
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    scales[i] = 0.4 + Math.random() * 0.9;

    meta.push({
      baseX: x,
      y,
      z,
      speed: 0.25 + Math.random() * 0.55,
      amp: 0.12 + Math.random() * 0.28,
      phase: Math.random() * Math.PI * 2,
    });
  }

  // Мягкая круглая текстура светящегося пузырька на маленьком canvas
  const spriteCanvas = document.createElement('canvas');
  spriteCanvas.width = 64;
  spriteCanvas.height = 64;
  const sctx = spriteCanvas.getContext('2d');
  const grad = sctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.65)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, 64, 64);

  const spriteTex = new THREE.CanvasTexture(spriteCanvas);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const currentColor = new THREE.Color(initialHex);
  const targetColor = new THREE.Color(initialHex);

  const mat = new THREE.PointsMaterial({
    size: 0.11,
    map: spriteTex,
    color: currentColor,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geo, mat);
  points.name = 'fizz-sparks';

  function setColor(hex) {
    targetColor.set(hex);
  }

  function update(dt, elapsed) {
    currentColor.lerp(targetColor, 1 - Math.exp(-4.5 * dt));
    mat.color.copy(currentColor);

    const posAttr = geo.attributes.position;
    for (let i = 0; i < count; i++) {
      const m = meta[i];
      m.y += m.speed * dt;
      if (m.y > 5.0) {
        m.y = -5.0;
      }
      const swayX = m.baseX + Math.sin(elapsed * 1.2 + m.phase) * m.amp;
      posAttr.setXYZ(i, swayX, m.y, m.z);
    }
    posAttr.needsUpdate = true;
  }

  return {
    points,
    setColor,
    update,
  };
}
