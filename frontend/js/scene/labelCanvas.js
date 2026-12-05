/**
 * Генератор текстур брендированной этикетки на HTML5 Canvas (2048x1024).
 * Создаёт пару текстур для каждого вкуса:
 *  - map: основная цветная этикетка (лицевая сторона + оборот с составом и штрихкодом)
 *  - emissiveMap: маска неонового свечения (молния, кольца, контуры и код напряжения)
 */

import * as THREE from 'three';

function drawLightning(ctx, cx, cy, scale, fillStyle, strokeStyle = null) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.moveTo(8, -58);
  ctx.lineTo(-34, 6);
  ctx.lineTo(-4, 6);
  ctx.lineTo(-14, 58);
  ctx.lineTo(34, -8);
  ctx.lineTo(4, -8);
  ctx.closePath();
  if (fillStyle) {
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }
  if (strokeStyle) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = 3.5;
    ctx.stroke();
  }
  ctx.restore();
}

export function createFlavorLabelTextures(flavor, brand) {
  const width = 2048;
  const height = 1024;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = width;
  colorCanvas.height = height;
  const ctx = colorCanvas.getContext('2d');

  const emitCanvas = document.createElement('canvas');
  emitCanvas.width = width;
  emitCanvas.height = height;
  const ectx = emitCanvas.getContext('2d');

  // 1. Базовый матово-графитовый фон с цветным отливом вкуса
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, '#090c14');
  bgGrad.addColorStop(0.5, flavor.can_base || '#0d121d');
  bgGrad.addColorStop(1, '#06080e');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Чёрная подложка для карты свечения
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, width, height);

  // Мягкое диагональное техническое тиснение на фоне этикетки
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
  ctx.lineWidth = 2;
  for (let x = -height; x < width + height; x += 44) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + height * 0.55, height);
    ctx.stroke();
  }
  ctx.restore();

  // Радиальный неоновый ореол на лицевой стороне (центр холста x = 1024)
  const frontX = width * 0.5;
  const frontGlow = ctx.createRadialGradient(frontX, height * 0.46, 30, frontX, height * 0.46, 440);
  frontGlow.addColorStop(0, `${flavor.neon}38`);
  frontGlow.addColorStop(0.55, `${flavor.secondary}18`);
  frontGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = frontGlow;
  ctx.fillRect(frontX - 500, 0, 1000, height);

  // Верхний и нижний неоновые канты вокруг всей банки
  const bandGrad = ctx.createLinearGradient(0, 0, width, 0);
  bandGrad.addColorStop(0, flavor.secondary);
  bandGrad.addColorStop(0.5, flavor.neon);
  bandGrad.addColorStop(1, flavor.secondary);

  ctx.fillStyle = bandGrad;
  ctx.fillRect(0, 26, width, 12);
  ctx.fillRect(0, height - 38, width, 12);

  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(0, 46, width, 2);
  ctx.fillRect(0, height - 48, width, 2);

  ectx.fillStyle = flavor.neon;
  ectx.fillRect(0, 26, width, 12);
  ectx.fillRect(0, height - 38, width, 12);

  // 2. ЛИЦЕВАЯ СТОРОНА (x = 1024)
  // Верхняя техническая плашка кода
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 28px "JetBrains Mono", monospace';
  ctx.fillStyle = flavor.neon;
  ctx.fillText(`${flavor.code}  //  HIGH CARBONATION 6.4 G/L`, frontX, 108);

  // Крупный логотип бренда РАЗРЯД
  const brandTitle = (brand?.name || 'РАЗРЯД').toUpperCase();
  ctx.font = '900 124px "Unbounded", system-ui, sans-serif';
  ctx.fillStyle = '#f8fbff';
  ctx.fillText(brandTitle, frontX, 224);

  // Тонкий неоновый дубль названия в emissive-карту
  ectx.textAlign = 'center';
  ectx.textBaseline = 'middle';
  ectx.font = '900 124px "Unbounded", system-ui, sans-serif';
  ectx.strokeStyle = flavor.neon;
  ectx.lineWidth = 4;
  ectx.strokeText(brandTitle, frontX, 224);

  // Подзаголовок под брендом
  ctx.font = '700 24px "Manrope", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(244, 247, 251, 0.72)';
  ctx.fillText('КРАФТОВАЯ ЭЛЕКТРО-ГАЗИРОВКА · БЕЗ БЕЛОГО САХАРА', frontX, 304);

  // Центральный энергетический медальон с молнией
  const medalY = 505;
  ctx.save();
  ctx.beginPath();
  ctx.arc(frontX, medalY, 126, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(7, 10, 18, 0.85)';
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = flavor.neon;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(frontX, medalY, 106, 0, Math.PI * 2);
  ctx.setLineDash([14, 10]);
  ctx.lineWidth = 3;
  ctx.strokeStyle = flavor.secondary;
  ctx.stroke();
  ctx.restore();

  // Свечение медальона в emissive
  ectx.save();
  ectx.beginPath();
  ectx.arc(frontX, medalY, 126, 0, Math.PI * 2);
  ectx.lineWidth = 9;
  ectx.strokeStyle = flavor.neon;
  ectx.stroke();
  ectx.restore();

  drawLightning(ctx, frontX, medalY, 1.35, flavor.neon, '#ffffff');
  drawLightning(ectx, frontX, medalY, 1.35, flavor.neon);

  // Плашка названия вкуса на лицевой стороне
  const pillW = 640;
  const pillH = 92;
  const pillX = frontX - pillW / 2;
  const pillY = 690;

  ctx.fillStyle = flavor.neon;
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 46);
  ctx.fill();

  ectx.fillStyle = flavor.neon;
  ectx.globalAlpha = 0.42;
  ectx.beginPath();
  ectx.roundRect(pillX, pillY, pillW, pillH, 46);
  ectx.fill();
  ectx.globalAlpha = 1.0;

  ctx.font = '800 50px "Unbounded", system-ui, sans-serif';
  ctx.fillStyle = '#06090f';
  ctx.fillText(flavor.name.toUpperCase(), frontX, pillY + pillH / 2 + 2);

  // Ноты вкуса и метраж внизу лицевой стороны
  ctx.font = '700 28px "Manrope", system-ui, sans-serif';
  ctx.fillStyle = '#e5ecf6';
  ctx.fillText(flavor.notes.slice(0, 3).join('  ·  ').toUpperCase(), frontX, 836);

  ctx.font = '700 26px "JetBrains Mono", monospace';
  ctx.fillStyle = flavor.neon;
  ctx.fillText(`330 МЛ   |   ${flavor.kcal} ККАЛ   |   ${flavor.caffeine_mg} МГ КОФЕИНА`, frontX, 906);

  // 3. БОКОВЫЕ ТЕХНИЧЕСКИЕ ИНДИКАТОРЫ И ОБОРОТНАЯ СТОРОНА (видна при вращении на 360°)
  const leftSideX = width * 0.19;
  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = '800 32px "Unbounded", sans-serif';
  ctx.fillText('ПИЩЕВАЯ ЦЕННОСТЬ', leftSideX - 160, 170);

  ctx.font = '600 25px "Manrope", sans-serif';
  ctx.fillStyle = 'rgba(225,233,245,0.78)';
  const specsLines = [
    `На банку 330 мл: ${flavor.kcal} ккал`,
    `Карбонизация: ${flavor.co2_gl} г/л CO₂`,
    `Природный кофеин: ${flavor.caffeine_mg} мг`,
    'Сахар рафинированный: 0 г',
    'Пейте охлаждённой до +2...+5 °C',
  ];
  specsLines.forEach((line, idx) => {
    ctx.fillText(line, leftSideX - 160, 235 + idx * 48);
  });

  ctx.strokeStyle = flavor.neon;
  ctx.lineWidth = 3;
  ctx.strokeRect(leftSideX - 180, 120, 470, 390);
  ctx.restore();

  // Правое крыло (штрихкод и девиз марки)
  const rightSideX = width * 0.82;
  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = flavor.neon;
  ctx.font = '700 26px "JetBrains Mono", monospace';
  ctx.fillText(`SER // ${flavor.stamp}`, rightSideX - 150, 175);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 28px "Manrope", sans-serif';
  ctx.fillText('330 МЛ ЧИСТОГО НАПРЯЖЕНИЯ', rightSideX - 150, 230);

  // Вертикальный штрихкод
  const barX = rightSideX - 150;
  const barY = 580;
  ctx.fillStyle = '#f4f7fb';
  ctx.fillRect(barX, barY, 280, 190);
  ctx.fillStyle = '#070a12';
  for (let i = 0; i < 34; i++) {
    const w = (i * 7) % 3 === 0 ? 5 : 2.5;
    ctx.fillRect(barX + 18 + i * 7.3, barY + 16, w, 136);
  }
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.fillText('4 607924 003309', barX + 34, barY + 172);
  ctx.restore();

  const colorTex = new THREE.CanvasTexture(colorCanvas);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.wrapS = THREE.RepeatWrapping;
  colorTex.wrapT = THREE.ClampToEdgeWrapping;
  colorTex.anisotropy = 8;
  colorTex.needsUpdate = true;

  const emissiveTex = new THREE.CanvasTexture(emitCanvas);
  emissiveTex.colorSpace = THREE.SRGBColorSpace;
  emissiveTex.wrapS = THREE.RepeatWrapping;
  emissiveTex.wrapT = THREE.ClampToEdgeWrapping;
  emissiveTex.anisotropy = 8;
  emissiveTex.needsUpdate = true;

  return { colorTex, emissiveTex };
}
