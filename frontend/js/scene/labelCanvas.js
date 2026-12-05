/**
 * Генератор текстур брендированной этикетки на HTML5 Canvas (2048x1024).
 * Создаёт пару текстур для каждого вкуса:
 *  - colorTex: основная цветная этикетка (лицевая сторона + таблица ценности/состава + паспорт и штрихкод)
 *  - emissiveTex: деликатная маска акцентов (тонкие кольца и молния)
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

/**
 * Аккуратный перенос многострочного текста строго внутри заданной ширины maxWidth.
 */
function drawWrappedText(ctx, text, x, startY, maxWidth, lineHeight, maxLines = 6) {
  const words = text.split(/\s+/);
  let line = '';
  let y = startY;
  let linesDrawn = 0;

  for (let i = 0; i < words.length; i++) {
    const candidate = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(candidate).width > maxWidth && line) {
      ctx.fillText(line, x, y, maxWidth);
      line = words[i];
      y += lineHeight;
      linesDrawn++;
      if (linesDrawn >= maxLines - 1) {
        const rest = [line, ...words.slice(i + 1)].join(' ');
        ctx.fillText(rest, x, y, maxWidth);
        return y + lineHeight;
      }
    } else {
      line = candidate;
    }
  }
  if (line) {
    ctx.fillText(line, x, y, maxWidth);
    y += lineHeight;
  }
  return y;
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

  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, width, height);

  // Мягкое диагональное техническое тиснение
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.032)';
  ctx.lineWidth = 2;
  for (let x = -height; x < width + height; x += 46) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + height * 0.55, height);
    ctx.stroke();
  }
  ctx.restore();

  // Радиальный ореол на лицевой стороне (x = 1024)
  const frontX = width * 0.5;
  const frontGlow = ctx.createRadialGradient(frontX, height * 0.46, 30, frontX, height * 0.46, 410);
  frontGlow.addColorStop(0, `${flavor.neon}34`);
  frontGlow.addColorStop(0.55, `${flavor.secondary}16`);
  frontGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = frontGlow;
  ctx.fillRect(frontX - 430, 0, 860, height);

  // Верхний и нижний канты по всей окружности банки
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

  // =========================================================================
  // 2. ЛИЦЕВАЯ ЗОНА (x = 640 .. 1408, центр frontX = 1024)
  // =========================================================================
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = '700 26px "JetBrains Mono", monospace';
  ctx.fillStyle = flavor.neon;
  ctx.fillText(`${flavor.code}  //  CARBONATION ${flavor.co2_gl} G/L`, frontX, 106, 680);

  const brandTitle = (brand?.name || 'РАЗРЯД').toUpperCase();
  ctx.font = '900 118px "Unbounded", system-ui, sans-serif';
  ctx.fillStyle = '#f8fbff';
  ctx.fillText(brandTitle, frontX, 218, 700);

  ctx.font = '700 22px "Manrope", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(244, 247, 251, 0.74)';
  ctx.fillText('КРАФТОВАЯ ЭЛЕКТРО-ГАЗИРОВКА · 0 Г БЕЛОГО САХАРА', frontX, 300, 680);

  // Центральный медальон с молнией
  const medalY = 496;
  ctx.beginPath();
  ctx.arc(frontX, medalY, 122, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(7, 10, 18, 0.88)';
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = flavor.neon;
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.arc(frontX, medalY, 102, 0, Math.PI * 2);
  ctx.setLineDash([14, 10]);
  ctx.lineWidth = 3;
  ctx.strokeStyle = flavor.secondary;
  ctx.stroke();
  ctx.restore();

  ectx.save();
  ectx.beginPath();
  ectx.arc(frontX, medalY, 122, 0, Math.PI * 2);
  ectx.lineWidth = 8;
  ectx.strokeStyle = flavor.neon;
  ectx.stroke();
  ectx.restore();

  drawLightning(ctx, frontX, medalY, 1.3, flavor.neon, '#ffffff');
  drawLightning(ectx, frontX, medalY, 1.3, flavor.neon);

  // Плашка названия вкуса (строго вписана с отступами)
  const pillW = 620;
  const pillH = 88;
  const pillX = frontX - pillW / 2;
  const pillY = 678;

  ctx.fillStyle = flavor.neon;
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 10);
  ctx.fill();

  ctx.font = '800 46px "Unbounded", system-ui, sans-serif';
  ctx.fillStyle = '#06090f';
  ctx.fillText(flavor.name.toUpperCase(), frontX, pillY + pillH / 2 + 2, pillW - 48);

  ctx.font = '700 25px "Manrope", system-ui, sans-serif';
  ctx.fillStyle = '#e5ecf6';
  ctx.fillText(flavor.notes.slice(0, 3).join('  ·  ').toUpperCase(), frontX, 824, 680);

  ctx.font = '700 24px "JetBrains Mono", monospace';
  ctx.fillStyle = flavor.neon;
  ctx.fillText(`330 МЛ   |   ${flavor.kcal} ККАЛ   |   ${flavor.caffeine_mg} МГ КОФЕИНА`, frontX, 898, 680);
  ctx.restore();

  // =========================================================================
  // 3. ЛЕВАЯ ОБОРОТНАЯ ПАНЕЛЬ: СОСТАВ И ПИЩЕВАЯ ЦЕННОСТЬ (x = 76 .. 546)
  // =========================================================================
  const boxX = 76;
  const boxY = 104;
  const boxW = 470;
  const boxH = 812;
  const pad = 24;
  const innerW = boxW - pad * 2;

  ctx.save();
  ctx.fillStyle = 'rgba(6, 9, 16, 0.78)';
  ctx.fillRect(boxX, boxY, boxW, boxH);
  ctx.strokeStyle = flavor.neon;
  ctx.lineWidth = 3;
  ctx.strokeRect(boxX, boxY, boxW, boxH);

  // Инверсная шапка блока
  ctx.fillStyle = flavor.neon;
  ctx.fillRect(boxX, boxY, boxW, 54);
  ctx.fillStyle = '#06090f';
  ctx.font = '800 22px "Unbounded", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('СОСТАВ И ЦЕННОСТЬ', boxX + pad, boxY + 28, innerW);

  // Двухколоночная таблица пищевой ценности (на 330 мл)
  const rows = [
    ['Объём банки', `${brand?.volume_ml || 330} мл`],
    ['Энерг. ценность', `${flavor.kcal} ккал`],
    ['Углеводы (сок)', '5,8 г'],
    ['Белый сахар', '0 г'],
    ['Природный кофеин', `${flavor.caffeine_mg} мг`],
    ['Карбонизация CO₂', `${flavor.co2_gl} г/л`],
  ];

  let rowY = boxY + 94;
  for (const [label, val] of rows) {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = '600 22px "Manrope", sans-serif';
    ctx.fillStyle = 'rgba(230, 236, 246, 0.86)';
    ctx.fillText(label, boxX + pad, rowY, innerW * 0.68);

    ctx.textAlign = 'right';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(val, boxX + boxW - pad, rowY, innerW * 0.3);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(boxX + pad, rowY + 13);
    ctx.lineTo(boxX + boxW - pad, rowY + 13);
    ctx.stroke();

    rowY += 46;
  }

  // Многострочный блок СОСТАВ с автоматическим переносом по словам
  const ingHeaderY = rowY + 18;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '800 20px "JetBrains Mono", monospace';
  ctx.fillStyle = flavor.neon;
  ctx.fillText('СОСТАВ НАПИТКА:', boxX + pad, ingHeaderY, innerW);

  ctx.font = '600 21px "Manrope", sans-serif';
  ctx.fillStyle = 'rgba(226, 233, 244, 0.84)';
  const ingredientsText =
    `Вода подготовленная сильной газации, соки и настои (${flavor.notes.join(', ').toLowerCase()}), ` +
    'экстракт зелёного кофе, натуральный лимонный сок. Без консервантов.';
  const afterIngY = drawWrappedText(ctx, ingredientsText, boxX + pad, ingHeaderY + 34, innerW, 30, 6);

  // Рекомендация по охлаждению внизу рамки
  ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
  ctx.font = '600 19px "JetBrains Mono", monospace';
  const footerLineY = Math.min(boxY + boxH - 24, Math.max(afterIngY + 24, boxY + boxH - 28));
  ctx.fillText('ХРАНИТЬ +2...+20 °C · ПЕЙТЕ ЛЕДЯНОЙ', boxX + pad, footerLineY, innerW);
  ctx.restore();

  // =========================================================================
  // 4. ПРАВАЯ ОБОРОТНАЯ ПАНЕЛЬ: ПАСПОРТ ПАРТИИ И ШТРИХКОД (x = 1502 .. 1972)
  // =========================================================================
  const rBoxX = 1502;
  const rBoxY = 104;
  const rBoxW = 470;
  const rBoxH = 812;
  const rInnerW = rBoxW - pad * 2;

  ctx.save();
  ctx.fillStyle = 'rgba(6, 9, 16, 0.78)';
  ctx.fillRect(rBoxX, rBoxY, rBoxW, rBoxH);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(rBoxX, rBoxY, rBoxW, rBoxH);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = flavor.neon;
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText(`SER // ${flavor.stamp}`, rBoxX + pad, rBoxY + 48, rInnerW);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 26px "Unbounded", sans-serif';
  ctx.fillText('ПАСПОРТ ВЫПУСКА', rBoxX + pad, rBoxY + 94, rInnerW);

  ctx.font = '600 21px "Manrope", sans-serif';
  ctx.fillStyle = 'rgba(226, 233, 244, 0.82)';
  const mottoText = `Девиз: ${brand?.motto || '330 мл чистого напряжения.'} Изготовлено в г. ${brand?.city || 'Екатеринбург'}.`;
  drawWrappedText(ctx, mottoText, rBoxX + pad, rBoxY + 142, rInnerW, 31, 5);

  // Маркировка переработки алюминия ALU 41
  ctx.strokeStyle = flavor.neon;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(rBoxX + pad, rBoxY + 340, 150, 64);
  ctx.font = '800 22px "JetBrains Mono", monospace';
  ctx.fillStyle = flavor.neon;
  ctx.fillText('ALU 41', rBoxX + pad + 26, rBoxY + 380, 110);

  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.strokeRect(rBoxX + pad + 170, rBoxY + 340, rInnerW - 170, 64);
  ctx.fillStyle = '#e5ecf6';
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.fillText('ГОСТ 28188', rBoxX + pad + 194, rBoxY + 380, rInnerW - 200);

  // Белое окно штрихкода EAN-13 строго по центру правой панели
  const barW = rInnerW;
  const barH = 228;
  const barX = rBoxX + pad;
  const barY = rBoxY + rBoxH - barH - pad;

  ctx.fillStyle = '#f4f7fb';
  ctx.fillRect(barX, barY, barW, barH);
  ctx.fillStyle = '#070a12';
  const barsCount = 46;
  const usableBarW = barW - 44;
  const step = usableBarW / barsCount;
  for (let i = 0; i < barsCount; i++) {
    const bw = (i * 11 + 3) % 4 === 0 ? step * 0.66 : step * 0.34;
    const bh = i < 3 || i > barsCount - 4 || (i > 21 && i < 25) ? 174 : 156;
    ctx.fillRect(barX + 22 + i * step, barY + 20, bw, bh);
  }
  ctx.textAlign = 'center';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText('4 607924 003309', barX + barW / 2, barY + barH - 18, barW - 30);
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
