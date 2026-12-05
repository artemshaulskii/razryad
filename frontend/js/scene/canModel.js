/**
 * Процедурная 3D-модель алюминиевой банки 330 мл (Three.js):
 * - детализированный токарный профиль корпуса и верхней крышки стандарта B64/CDL
 *   (двойной закатной бортик, глубокий желобок countersink, кольцевые рёбра жёсткости)
 * - текстура круговой шлифовки алюминия на крышке с микротиснением и контактной тенью под ключом
 * - объёмный ключ-открывашка Stay-On-Tab (завальцованный трубчатый кант, кольцо под палец,
 *   продольные штампованные рёбра, прижимной носик, неподвижный островок и грибовидная заклёпка)
 * - глубокое питьевое горлышко со стенками и полумесяцем насечки + анимация вскрытия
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
    // Опорное кольцо донышка
    new THREE.Vector2(0.66, -1.62),
    new THREE.Vector2(0.71, -1.615),
    new THREE.Vector2(0.76, -1.56),
    new THREE.Vector2(0.84, -1.48),
    new THREE.Vector2(0.88, -1.39),
    // Цилиндрическая стенка корпуса
    new THREE.Vector2(0.88, -0.1),
    new THREE.Vector2(0.88, 1.18),
    // Ступенчатое сужение горловины (neck-in)
    new THREE.Vector2(0.866, 1.245),
    new THREE.Vector2(0.828, 1.335),
    new THREE.Vector2(0.774, 1.425),
    new THREE.Vector2(0.742, 1.49),
    new THREE.Vector2(0.738, 1.512),
    // Двойной закатной бортик крышки (seamed chime)
    new THREE.Vector2(0.772, 1.536),
    new THREE.Vector2(0.778, 1.575),
    new THREE.Vector2(0.774, 1.606),
    new THREE.Vector2(0.758, 1.622),
    new THREE.Vector2(0.738, 1.623),
    new THREE.Vector2(0.722, 1.611),
    new THREE.Vector2(0.714, 1.585),
    // Глубокий внутренний желобок крышки (countersink trench)
    new THREE.Vector2(0.704, 1.522),
    new THREE.Vector2(0.688, 1.515),
    new THREE.Vector2(0.672, 1.524),
    new THREE.Vector2(0.658, 1.547),
    // Внешнее усиливающее кольцо крышки (anti-buckle bead)
    new THREE.Vector2(0.595, 1.547),
    new THREE.Vector2(0.565, 1.556),
    new THREE.Vector2(0.532, 1.547),
    // Внутренняя технологическая канавка штампа
    new THREE.Vector2(0.465, 1.547),
    new THREE.Vector2(0.445, 1.543),
    new THREE.Vector2(0.422, 1.548),
    // Центральная площадка крышки
    new THREE.Vector2(0.18, 1.549),
    new THREE.Vector2(0.0, 1.549),
  ];
  return new THREE.LatheGeometry(pts, 96);
}

/**
 * Генерирует процедурные карты круговой шлифовки, контактной тени под ключом
 * и заводского микротиснения для центральной панели крышки.
 */
function createBrushedLidTextures() {
  const size = 512;
  const half = size / 2;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cctx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d');

  cctx.fillStyle = '#cfd8e4';
  cctx.fillRect(0, 0, size, size);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  // Тонкие концентрические следы токарно-прокатной шлифовки алюминия
  for (let r = 8; r < half - 4; r += 2) {
    const wave = Math.sin(r * 0.45) * 10 + ((r * 17) % 9) - 4;
    const shade = Math.max(0, Math.min(255, Math.round(128 + wave)));
    bctx.strokeStyle = `rgb(${shade},${shade},${shade})`;
    bctx.lineWidth = 1.2;
    bctx.beginPath();
    bctx.arc(half, half, r, 0, Math.PI * 2);
    bctx.stroke();

    const cShade = Math.round(206 + wave * 0.65);
    cctx.strokeStyle = `rgba(${cShade}, ${cShade + 6}, ${cShade + 14}, 0.35)`;
    cctx.lineWidth = 1;
    cctx.beginPath();
    cctx.arc(half, half, r, 0, Math.PI * 2);
    cctx.stroke();
  }

  // Углублённая ванночка (recessed well) и мягкая контактная тень под хвостом ключа
  const wellGrad = cctx.createRadialGradient(half, half - 42, 10, half, half - 36, 98);
  wellGrad.addColorStop(0, 'rgba(38, 46, 60, 0.42)');
  wellGrad.addColorStop(0.65, 'rgba(38, 46, 60, 0.16)');
  wellGrad.addColorStop(1, 'rgba(38, 46, 60, 0)');
  cctx.fillStyle = wellGrad;
  cctx.fillRect(0, 0, size, size);

  // Тиснёная заводская маркировка на боковых секторах крышки
  bctx.save();
  bctx.fillStyle = '#5c5c5c';
  bctx.font = '700 18px "JetBrains Mono", monospace';
  bctx.textAlign = 'center';
  bctx.textBaseline = 'middle';

  cctx.save();
  cctx.fillStyle = 'rgba(80, 92, 110, 0.52)';
  cctx.font = '700 18px "JetBrains Mono", monospace';
  cctx.textAlign = 'center';
  cctx.textBaseline = 'middle';

  bctx.translate(half - 122, half + 6);
  bctx.rotate(-Math.PI / 2);
  bctx.fillText('330 ML', 0, 0);
  bctx.restore();

  cctx.translate(half - 122, half + 6);
  cctx.rotate(-Math.PI / 2);
  cctx.fillText('330 ML', 0, 0);
  cctx.restore();

  bctx.save();
  bctx.fillStyle = '#5c5c5c';
  bctx.font = '700 18px "JetBrains Mono", monospace';
  bctx.textAlign = 'center';
  bctx.textBaseline = 'middle';
  bctx.translate(half + 122, half + 6);
  bctx.rotate(Math.PI / 2);
  bctx.fillText('220V', 0, 0);
  bctx.restore();

  cctx.save();
  cctx.fillStyle = 'rgba(80, 92, 110, 0.52)';
  cctx.font = '700 18px "JetBrains Mono", monospace';
  cctx.textAlign = 'center';
  cctx.textBaseline = 'middle';
  cctx.translate(half + 122, half + 6);
  cctx.rotate(Math.PI / 2);
  cctx.fillText('220V', 0, 0);
  cctx.restore();

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = 4;

  return { colorMap, bumpMap };
}

/**
 * Создаёт реалистичную заклёпку-грибок с опорной шайбой и обжимным кольцом.
 */
function buildMushroomRivet(metalMaterial, darkGrooveMat) {
  const group = new THREE.Group();
  const profile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.062, 0.0),
    new THREE.Vector2(0.062, 0.008),
    new THREE.Vector2(0.044, 0.011),
    new THREE.Vector2(0.046, 0.022),
    new THREE.Vector2(0.041, 0.03),
    new THREE.Vector2(0.024, 0.034),
    new THREE.Vector2(0.0, 0.035),
  ];
  const rivetMesh = new THREE.Mesh(new THREE.LatheGeometry(profile, 32), metalMaterial);
  group.add(rivetMesh);

  // Тонкая обжимная канавка вокруг шляпки заклёпки
  const stakeRing = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.0028, 8, 28), darkGrooveMat);
  stakeRing.rotation.x = Math.PI / 2;
  stakeRing.position.y = 0.0085;
  group.add(stakeRing);

  return group;
}

/**
 * Собирает детализированный узел крышки и ключа-открывашки Stay-On-Tab (SOT).
 */
function buildDetailedLidAndTab(metalMaterial, tabMetalMaterial) {
  const lidGroup = new THREE.Group();

  const darkGrooveMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#27303d'),
    metalness: 0.7,
    roughness: 0.45,
  });

  // 1. Накладной диск центральной панели с круговой шлифовкой и микротиснением
  const { colorMap, bumpMap } = createBrushedLidTextures();
  const brushedLidMat = new THREE.MeshPhysicalMaterial({
    map: colorMap,
    bumpMap,
    bumpScale: 0.004,
    metalness: 0.93,
    roughness: 0.25,
    clearcoat: 0.22,
    clearcoatRoughness: 0.2,
    envMapIntensity: 1.3,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const lidDiscGeo = new THREE.CircleGeometry(0.525, 72);
  lidDiscGeo.rotateX(-Math.PI / 2);
  const lidDisc = new THREE.Mesh(lidDiscGeo, brushedLidMat);
  lidDisc.position.y = 1.5494;
  lidGroup.add(lidDisc);

  // 2. Глубокое питьевое горлышко со стенками и срезом алюминия (видно при открытии)
  const holeAssembly = new THREE.Group();
  holeAssembly.position.set(0, 1.5498, 0.255);
  holeAssembly.visible = false;

  // Тёмное дно внутри открытой банки
  const floorGeo = new THREE.CircleGeometry(0.168, 36);
  floorGeo.rotateX(-Math.PI / 2);
  floorGeo.scale(0.86, 1, 1.15);
  const darkInteriorMat = new THREE.MeshBasicMaterial({ color: '#020307' });
  const floorCap = new THREE.Mesh(floorGeo, darkInteriorMat);
  floorCap.position.y = -0.14;
  holeAssembly.add(floorCap);

  // Чёрная маска на уровне крышки (перекрывает диск шлифовки в проёме отверстия)
  const topMaskGeo = new THREE.CircleGeometry(0.166, 36);
  topMaskGeo.rotateX(-Math.PI / 2);
  topMaskGeo.scale(0.86, 1, 1.15);
  const topMask = new THREE.Mesh(topMaskGeo, darkInteriorMat);
  topMask.position.y = 0.0004;
  holeAssembly.add(topMask);

  // Внутренняя стенка шахты горлышка
  const throatWallGeo = new THREE.CylinderGeometry(0.166, 0.166, 0.14, 36, 1, true);
  throatWallGeo.scale(0.86, 1, 1.15);
  const throatWallMat = new THREE.MeshStandardMaterial({
    color: '#090d16',
    metalness: 0.65,
    roughness: 0.35,
    side: THREE.BackSide,
  });
  const throatWall = new THREE.Mesh(throatWallGeo, throatWallMat);
  throatWall.position.y = -0.07;
  holeAssembly.add(throatWall);

  // Блестящая кромка прорубленного листового алюминия по краю отверстия
  const shearedLipGeo = new THREE.TorusGeometry(0.167, 0.005, 10, 44);
  shearedLipGeo.rotateX(Math.PI / 2);
  shearedLipGeo.scale(0.86, 1, 1.15);
  const shearedLip = new THREE.Mesh(shearedLipGeo, tabMetalMaterial);
  shearedLip.position.y = 0.001;
  holeAssembly.add(shearedLip);

  lidGroup.add(holeAssembly);

  // 3. Объёмный продавливаемый клапан (tear-panel) с ребром жёсткости
  const flapPivot = new THREE.Group();
  flapPivot.position.set(0, 1.551, 0.108);

  const flapShape = new THREE.Shape();
  flapShape.absellipse(0, 0, 0.14, 0.186, 0, Math.PI * 2, false, 0);
  const flapGeo = new THREE.ExtrudeGeometry(flapShape, {
    depth: 0.007,
    bevelEnabled: true,
    bevelThickness: 0.0022,
    bevelSize: 0.0022,
    bevelSegments: 2,
    curveSegments: 28,
  });
  flapGeo.rotateX(-Math.PI / 2);

  const flapMesh = new THREE.Mesh(flapGeo, brushedLidMat);
  flapMesh.position.set(0, -0.003, 0.147);
  flapPivot.add(flapMesh);

  // Выштампованное дуговое ребро жёсткости на самом клапане
  const flapRibGeo = new THREE.TorusGeometry(0.096, 0.0055, 8, 30, Math.PI * 1.45);
  flapRibGeo.rotateX(Math.PI / 2);
  flapRibGeo.rotateY(-Math.PI * 0.22);
  flapRibGeo.scale(0.85, 1, 1.12);
  const flapRib = new THREE.Mesh(flapRibGeo, tabMetalMaterial);
  flapRib.position.set(0, 0.005, 0.152);
  flapPivot.add(flapRib);

  lidGroup.add(flapPivot);

  // 4. Полумесяц насечки (score line) с неразрезанной перемычкой-петлёй позади клапана
  const scoreCrescentGeo = new THREE.TorusGeometry(0.172, 0.0042, 10, 48, Math.PI * 1.72);
  scoreCrescentGeo.rotateX(Math.PI / 2);
  scoreCrescentGeo.rotateY(-Math.PI * 0.36);
  scoreCrescentGeo.scale(0.86, 1, 1.15);
  const scoreCrescent = new THREE.Mesh(scoreCrescentGeo, darkGrooveMat);
  scoreCrescent.position.set(0, 1.5512, 0.255);
  lidGroup.add(scoreCrescent);

  // Внешний защитный валик вокруг питьевой зоны
  const guardBeadGeo = new THREE.TorusGeometry(0.194, 0.0048, 8, 48, Math.PI * 1.66);
  guardBeadGeo.rotateX(Math.PI / 2);
  guardBeadGeo.rotateY(-Math.PI * 0.33);
  guardBeadGeo.scale(0.88, 1, 1.14);
  const guardBead = new THREE.Mesh(guardBeadGeo, tabMetalMaterial);
  guardBead.position.set(0, 1.5515, 0.255);
  lidGroup.add(guardBead);

  // 5. Неподвижный центральный язычок-островок под заклёпкой (остаётся прижатым к крышке)
  const tongueShape = new THREE.Shape();
  tongueShape.moveTo(-0.056, -0.055);
  tongueShape.lineTo(0.056, -0.055);
  tongueShape.quadraticCurveTo(0.062, 0.045, 0.044, 0.082);
  tongueShape.lineTo(-0.044, 0.082);
  tongueShape.quadraticCurveTo(-0.062, 0.045, -0.056, -0.055);
  const tongueGeo = new THREE.ExtrudeGeometry(tongueShape, {
    depth: 0.01,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 1,
  });
  tongueGeo.rotateX(-Math.PI / 2);
  const tongueMesh = new THREE.Mesh(tongueGeo, tabMetalMaterial);
  tongueMesh.position.set(0, 1.552, 0.015);
  lidGroup.add(tongueMesh);

  // Грибовидная заклёпка по центру островка
  const rivet = buildMushroomRivet(tabMetalMaterial, darkGrooveMat);
  rivet.position.set(0, 1.554, 0.015);
  lidGroup.add(rivet);

  // 6. Подвижный корпус ключа-открывашки (Stay-On-Tab) с завальцованными краями и рёбрами
  const tabPivot = new THREE.Group();
  tabPivot.position.set(0, 1.563, 0.055);

  // Контур пластины ключа в локальных координатах (ось шарнира z = 0: хвост при y < 0, носик при y > 0 в 2D Shape)
  // Примечание: после rotateX(-PI/2) координата shape.y переходит в -Z, поэтому:
  //   shapeY > 0 -> задний хвост с кольцом под палец (z < 0)
  //   shapeY < 0 -> передний давящий носик над клапаном (z > 0)
  const tabShape = new THREE.Shape();
  tabShape.moveTo(-0.125, -0.155); // левый угол носика (спереди)
  tabShape.quadraticCurveTo(0.0, -0.195, 0.125, -0.155); // скруглённый прижимной носик
  tabShape.quadraticCurveTo(0.142, -0.05, 0.132, 0.04); // правая талия у заклёпки
  tabShape.quadraticCurveTo(0.178, 0.16, 0.166, 0.275); // правое расширение под палец
  tabShape.quadraticCurveTo(0.145, 0.365, 0.0, 0.375); // верхняя дуга хвоста
  tabShape.quadraticCurveTo(-0.145, 0.365, -0.166, 0.275); // левое расширение под палец
  tabShape.quadraticCurveTo(-0.178, 0.16, -0.132, 0.04); // левая талия у заклёпки
  tabShape.quadraticCurveTo(-0.142, -0.05, -0.125, -0.155);

  // Крупное эргономичное отверстие под палец в хвостовой части
  const fingerHole = new THREE.Path();
  fingerHole.absellipse(0, 0.225, 0.104, 0.098, 0, Math.PI * 2, false, 0);
  tabShape.holes.push(fingerHole);

  // Подковообразное окно вокруг центральной заклёпки и островка
  const rivetWindow = new THREE.Path();
  rivetWindow.absellipse(0, 0.038, 0.074, 0.064, 0, Math.PI * 2, false, 0);
  tabShape.holes.push(rivetWindow);

  const tabPlateGeo = new THREE.ExtrudeGeometry(tabShape, {
    depth: 0.013,
    bevelEnabled: true,
    bevelThickness: 0.0045,
    bevelSize: 0.0045,
    bevelSegments: 3,
    curveSegments: 28,
  });
  tabPlateGeo.rotateX(-Math.PI / 2);

  const tabPlate = new THREE.Mesh(tabPlateGeo, tabMetalMaterial);
  tabPivot.add(tabPlate);

  // Завальцованный трубчатый бортик по всему внешнему периметру ключа (curled rim bead)
  const rimPts2D = [
    [-0.124, -0.152],
    [0.0, -0.186],
    [0.124, -0.152],
    [0.136, -0.045],
    [0.132, 0.045],
    [0.168, 0.165],
    [0.162, 0.275],
    [0.115, 0.352],
    [0.0, 0.37],
    [-0.115, 0.352],
    [-0.162, 0.275],
    [-0.168, 0.165],
    [-0.132, 0.045],
    [-0.136, -0.045],
  ];
  const rimCurve3D = new THREE.CatmullRomCurve3(
    rimPts2D.map(([x, sy]) => new THREE.Vector3(x, 0.007, -sy)),
    true,
    'centripetal',
    0.5
  );
  const outerRolledRim = new THREE.Mesh(
    new THREE.TubeGeometry(rimCurve3D, 84, 0.0115, 12, true),
    tabMetalMaterial
  );
  tabPivot.add(outerRolledRim);

  // Завальцованный гладкий валик внутри кольца под палец
  const fingerBeadGeo = new THREE.TorusGeometry(0.102, 0.0105, 12, 42);
  fingerBeadGeo.rotateX(Math.PI / 2);
  fingerBeadGeo.scale(1.02, 0.85, 0.96);
  const fingerBead = new THREE.Mesh(fingerBeadGeo, tabMetalMaterial);
  fingerBead.position.set(0, 0.007, -0.225);
  tabPivot.add(fingerBead);

  // Боковые продольные штампованные рёбра жёсткости на плечах ключа
  const sideRibGeo = new THREE.CapsuleGeometry(0.0075, 0.155, 6, 12);
  sideRibGeo.rotateX(Math.PI / 2);
  sideRibGeo.scale(1.0, 0.65, 1.0);

  const leftRib = new THREE.Mesh(sideRibGeo, tabMetalMaterial);
  leftRib.position.set(-0.112, 0.014, -0.04);
  leftRib.rotation.y = 0.09;
  tabPivot.add(leftRib);

  const rightRib = new THREE.Mesh(sideRibGeo, tabMetalMaterial);
  rightRib.position.set(0.112, 0.014, -0.04);
  rightRib.rotation.y = -0.09;
  tabPivot.add(rightRib);

  // Контактная выемка-пуансон на давящем носике ключа
  const noseDimpleGeo = new THREE.TorusGeometry(0.036, 0.0045, 8, 24);
  noseDimpleGeo.rotateX(Math.PI / 2);
  const noseDimple = new THREE.Mesh(noseDimpleGeo, darkGrooveMat);
  noseDimple.position.set(0, 0.014, 0.132);
  tabPivot.add(noseDimple);

  // В закрытом состоянии хвост ключа чуть приподнят над крышкой (чтобы подцепить пальцем)
  tabPivot.rotation.x = 0.045;
  lidGroup.add(tabPivot);

  // Точка вылета пузырьков в локальных координатах горлышка
  const mouthAnchor = new THREE.Object3D();
  mouthAnchor.position.set(0, 1.572, 0.255);
  lidGroup.add(mouthAnchor);

  return { lidGroup, tabPivot, flapPivot, holeAssembly, mouthAnchor };
}

export function createSodaCan({ flavors, brand, dropletSettings = {} }) {
  const root = new THREE.Group();
  root.name = 'razryad-can-root';

  const rig = new THREE.Group();
  root.add(rig);

  // Холодный алюминий корпуса и закатного бортика
  const aluminumMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#cfd8e3'),
    metalness: 0.95,
    roughness: 0.21,
    clearcoat: 0.3,
    clearcoatRoughness: 0.16,
    envMapIntensity: 1.28,
  });

  // Чуть более яркий штампованный сплав для ключа-открывашки и острых кромок
  const tabAluminumMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#dce4ee'),
    metalness: 0.96,
    roughness: 0.16,
    clearcoat: 0.42,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.45,
  });

  const bodyMesh = new THREE.Mesh(buildAluminumProfile(), aluminumMat);
  rig.add(bodyMesh);

  const { lidGroup, tabPivot, flapPivot, holeAssembly, mouthAnchor } = buildDetailedLidAndTab(
    aluminumMat,
    tabAluminumMat
  );
  rig.add(lidGroup);

  const labelSets = flavors.map((flavor) => createFlavorLabelTextures(flavor, brand));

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

  // Капли конденсата на корпусе, плечике и самой крышке банки
  const droplets = createCondensationDroplets({
    heroCount: dropletSettings.heroCount ?? 160,
    microCount: dropletSettings.microCount ?? 260,
    slidingCount: dropletSettings.slidingCount ?? 6,
    lidDewCount: dropletSettings.lidDewCount ?? 34,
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

    // Реалистичная кинематика вскрытия: ключ поднимается рычагом и продавливает клапан вглубь
    openProgress += (openTarget - openProgress) * (1 - Math.exp(-8.0 * dt));
    const leverPeak = Math.sin(openProgress * Math.PI) * 0.3;
    tabPivot.rotation.x = 0.045 + openProgress * 0.56 + leverPeak;
    flapPivot.rotation.x = openProgress * 1.18;
    holeAssembly.visible = openProgress > 0.03;

    const damp = 1 - Math.exp(-7.5 * dt);
    bonusSpin += (targetBonusSpin - bonusSpin) * damp;
    popScale += (0 - popScale) * (1 - Math.exp(-6.0 * dt));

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
