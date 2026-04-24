/**
 * 参照物 3D 模型构建
 */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

// 全局 GLTF 缓存：模型只加载一次，后续 rebuild 直接 clone scene
const _gltfCache = new Map(); // url -> { scene, pending: [] }
const _gltfLoader = new GLTFLoader();

/**
 * 加载 glb 并缓存；已缓存则直接回调；多次并发请求只发一次网络请求
 */
function loadGLTFCached(url, onLoad, onError) {
  if (_gltfCache.has(url)) {
    const entry = _gltfCache.get(url);
    if (entry.scene) {
      onLoad(entry.scene.clone(true));
    } else {
      entry.pending.push(onLoad);
    }
    return;
  }
  const entry = { scene: null, pending: [onLoad] };
  _gltfCache.set(url, entry);
  _gltfLoader.load(
    url,
    (gltf) => {
      entry.scene = gltf.scene;
      entry.pending.forEach((cb) => cb(gltf.scene.clone(true)));
      entry.pending = [];
    },
    undefined,
    (err) => {
      _gltfCache.delete(url);
      onError && onError(err);
    }
  );
}

/**
 * 根据参照物元数据生成 3D 模型
 * 所有尺寸来自 REFERENCES 数据（mm），此处乘以 worldScale 转换为世界单位
 */
export function buildReference(ref, worldScale) {
  const group = new THREE.Group();
  group.name = `ref-${ref.id}`;

  const builder = REFERENCE_BUILDERS[ref.id] || buildGenericBox;
  builder(group, ref, worldScale);

  // 所有子网格启用阴影
  group.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });

  return group;
}

/* ========== 基础材质工具 ========== */
const stdMat = (color, opts = {}) =>
  new THREE.MeshStandardMaterial({
    color,
    roughness: 0.75,
    metalness: 0.05,
    ...opts,
  });

/* ========== 通用立方体 ========== */
function buildGenericBox(group, ref, s) {
  const w = ref.width * s;
  const h = ref.height * s;
  const d = ref.depth * s;
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    stdMat(ref.color || "#94a3b8")
  );
  mesh.position.y = h / 2;
  group.add(mesh);
}

/* ========== 蚂蚁：三节身体 ========== */
function buildAnt(group, ref, s) {
  const w = ref.width * s;
  const mat = stdMat("#3c2216");
  const bodySize = w / 3;
  const positions = [-bodySize, 0, bodySize];
  positions.forEach((x, i) => {
    const size = i === 1 ? bodySize * 0.8 : bodySize;
    const part = new THREE.Mesh(new THREE.SphereGeometry(size / 2, 12, 10), mat);
    part.position.set(x * 0.7, size / 2, 0);
    group.add(part);
  });
  // 腿（简化为线）
}

/* ========== 硬币：圆柱 ========== */
function buildCoin(group, ref, s) {
  const r = (ref.width * s) / 2;
  const h = ref.height * s;
  const coin = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, h, 32),
    new THREE.MeshStandardMaterial({
      color: ref.color,
      roughness: 0.35,
      metalness: 0.75,
    })
  );
  coin.position.y = h / 2;
  group.add(coin);
}

/* ========== 手机：圆角矩形 ========== */
function buildPhone(group, ref, s) {
  const w = ref.width * s;
  const h = ref.height * s;
  const d = ref.depth * s;
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    stdMat(ref.color, { roughness: 0.4 })
  );
  body.position.y = h / 2;
  group.add(body);
  // 屏幕
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 0.9, d * 0.93),
    new THREE.MeshBasicMaterial({ color: 0x0f172a })
  );
  screen.rotation.x = -Math.PI / 2;
  screen.position.y = h + 0.001;
  group.add(screen);
}

/* ========== 猫/狗：四足动物 ========== */
function buildQuadruped(group, ref, s, opts) {
  const w = ref.width * s;
  const h = ref.height * s;
  const d = ref.depth * s;
  const color = ref.color;
  const bodyColor = stdMat(color);
  const darkColor = stdMat(new THREE.Color(color).multiplyScalar(0.7).getHex());

  // 身体
  const bodyH = h * 0.45;
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(w, bodyH, d * 0.7),
    bodyColor
  );
  body.position.y = h * 0.5;
  group.add(body);

  // 头
  const headSize = w * (opts.headRatio || 0.8);
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(headSize / 2, 14, 12),
    bodyColor
  );
  head.position.set(0, h * 0.65, d * 0.42);
  group.add(head);

  // 耳朵
  const earGeo = new THREE.ConeGeometry(headSize / 4, headSize / 3, 6);
  const ear1 = new THREE.Mesh(earGeo, bodyColor);
  ear1.position.set(-headSize * 0.3, h * 0.85, d * 0.42);
  const ear2 = ear1.clone();
  ear2.position.x = headSize * 0.3;
  group.add(ear1, ear2);

  // 腿
  const legH = h * 0.4;
  const legR = w * 0.12;
  const legGeo = new THREE.CylinderGeometry(legR, legR, legH, 8);
  const legXs = [-w * 0.3, w * 0.3];
  const legZs = [-d * 0.28, d * 0.28];
  legXs.forEach((lx) => {
    legZs.forEach((lz) => {
      const leg = new THREE.Mesh(legGeo, darkColor);
      leg.position.set(lx, legH / 2, lz);
      group.add(leg);
    });
  });

  // 尾巴
  const tailGeo = new THREE.CylinderGeometry(legR * 0.5, legR, d * 0.4, 6);
  const tail = new THREE.Mesh(tailGeo, bodyColor);
  tail.position.set(0, h * 0.55, -d * 0.45);
  tail.rotation.x = Math.PI / 4;
  group.add(tail);
}

function buildCat(group, ref, s) {
  buildQuadruped(group, ref, s, { headRatio: 1.0 });
}

function buildDog(group, ref, s) {
  buildQuadruped(group, ref, s, { headRatio: 0.9 });
}

/* ========== 人类 ========== */
function buildHuman(group, ref, s) {
  const w = ref.width * s;
  const h = ref.height * s;
  const d = ref.depth * s;

  const skin = stdMat("#f2c7a0");
  const cloth = stdMat(ref.color);
  const pants = stdMat("#334155");

  // 头
  const head = new THREE.Mesh(new THREE.SphereGeometry(w * 0.38, 16, 14), skin);
  head.position.y = h * 0.92;
  head.position.z = 0;
  group.add(head);

  // 身体
  const torsoH = h * 0.38;
  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.9, torsoH, d * 0.85),
    cloth
  );
  torso.position.y = h * 0.65;
  group.add(torso);

  // 腿
  const legH = h * 0.45;
  const legGeo = new THREE.CylinderGeometry(w * 0.18, w * 0.15, legH, 10);
  [-w * 0.22, w * 0.22].forEach((x) => {
    const leg = new THREE.Mesh(legGeo, pants);
    leg.position.set(x, legH / 2, 0);
    group.add(leg);
  });

  // 手臂
  const armH = h * 0.4;
  const armGeo = new THREE.CylinderGeometry(w * 0.1, w * 0.09, armH, 8);
  [-w * 0.52, w * 0.52].forEach((x) => {
    const arm = new THREE.Mesh(armGeo, cloth);
    arm.position.set(x, h * 0.68, 0);
    group.add(arm);
  });
}

/* ========== 石油桶：圆柱 + 环 ========== */
function buildOilBarrel(group, ref, s) {
  const r = (ref.width * s) / 2;
  const h = ref.height * s;
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, h, 24),
    stdMat(ref.color, { roughness: 0.5, metalness: 0.35 })
  );
  barrel.position.y = h / 2;
  group.add(barrel);
  // 装饰环
  const ringMat = stdMat("#1a2e1a", { roughness: 0.4, metalness: 0.5 });
  [h * 0.2, h * 0.8].forEach((y) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(r * 1.03, r * 0.04, 6, 24),
      ringMat
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    group.add(ring);
  });
}

/* ========== 汽车 ========== */
function buildCar(group, ref, s) {
  const w = ref.width * s;
  const h = ref.height * s;
  const d = ref.depth * s;
  const bodyColor = stdMat(ref.color, { roughness: 0.4, metalness: 0.3 });
  const glass = new THREE.MeshStandardMaterial({
    color: "#1e293b",
    roughness: 0.1,
    metalness: 0.6,
    transparent: true,
    opacity: 0.75,
  });

  // 底盘
  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(w, h * 0.45, d),
    bodyColor
  );
  chassis.position.y = h * 0.35;
  group.add(chassis);

  // 车顶
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.85, h * 0.35, d * 0.55),
    glass
  );
  roof.position.set(0, h * 0.78, -d * 0.05);
  group.add(roof);

  // 轮子
  const wheelGeo = new THREE.CylinderGeometry(h * 0.22, h * 0.22, w * 0.1, 16);
  const wheelMat = stdMat("#1e1e1e");
  const wheelPositions = [
    [-w * 0.4, -d * 0.35],
    [w * 0.4, -d * 0.35],
    [-w * 0.4, d * 0.35],
    [w * 0.4, d * 0.35],
  ];
  wheelPositions.forEach(([x, z]) => {
    const wheel = new THREE.Mesh(wheelGeo, wheelMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(x, h * 0.22, z);
    group.add(wheel);
  });
}

/* ========== 卡车 ========== */
function buildTruck(group, ref, s) {
  const w = ref.width * s;
  const h = ref.height * s;
  const d = ref.depth * s;
  const bodyColor = stdMat(ref.color);
  const cabColor = stdMat(new THREE.Color(ref.color).multiplyScalar(1.15).getHex());

  // 货箱
  const cargoH = h * 0.75;
  const cargo = new THREE.Mesh(
    new THREE.BoxGeometry(w, cargoH, d * 0.65),
    bodyColor
  );
  cargo.position.set(0, cargoH / 2 + h * 0.18, -d * 0.17);
  group.add(cargo);

  // 驾驶室
  const cabH = h * 0.55;
  const cab = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.95, cabH, d * 0.25),
    cabColor
  );
  cab.position.set(0, cabH / 2 + h * 0.18, d * 0.38);
  group.add(cab);

  // 轮子
  const wheelR = h * 0.18;
  const wheelGeo = new THREE.CylinderGeometry(wheelR, wheelR, w * 0.08, 16);
  const wheelMat = stdMat("#1e1e1e");
  const wheelPositions = [
    [-w * 0.45, d * 0.35],
    [w * 0.45, d * 0.35],
    [-w * 0.45, -d * 0.15],
    [w * 0.45, -d * 0.15],
    [-w * 0.45, -d * 0.4],
    [w * 0.45, -d * 0.4],
  ];
  wheelPositions.forEach(([x, z]) => {
    const wheel = new THREE.Mesh(wheelGeo, wheelMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(x, wheelR, z);
    group.add(wheel);
  });
}

/* ========== 公交车 ========== */
function buildBus(group, ref, s) {
  const w = ref.width * s;
  const h = ref.height * s;
  const d = ref.depth * s;
  const bodyColor = stdMat(ref.color);
  const glass = new THREE.MeshStandardMaterial({
    color: "#1e293b",
    roughness: 0.15,
    metalness: 0.5,
    transparent: true,
    opacity: 0.65,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.85, d), bodyColor);
  body.position.y = h * 0.55;
  group.add(body);

  // 窗户
  const winH = h * 0.3;
  const winGeo = new THREE.BoxGeometry(w * 1.002, winH, d * 0.92);
  const win = new THREE.Mesh(winGeo, glass);
  win.position.y = h * 0.75;
  group.add(win);

  // 轮
  const wheelR = h * 0.12;
  const wheelGeo = new THREE.CylinderGeometry(wheelR, wheelR, w * 0.08, 16);
  const wheelMat = stdMat("#1e1e1e");
  [
    [-w * 0.45, d * 0.38],
    [w * 0.45, d * 0.38],
    [-w * 0.45, -d * 0.38],
    [w * 0.45, -d * 0.38],
  ].forEach(([x, z]) => {
    const wheel = new THREE.Mesh(wheelGeo, wheelMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(x, wheelR, z);
    group.add(wheel);
  });
}

/* ========== 小别墅 ========== */
function buildHouse(group, ref, s) {
  const w = ref.width * s;
  const h = ref.height * s;
  const d = ref.depth * s;
  const wallColor = stdMat(ref.color);
  const roofColor = stdMat(ref.roofColor || "#8b4a3a");
  const windowMat = new THREE.MeshStandardMaterial({
    color: "#87ceeb",
    roughness: 0.2,
    metalness: 0.3,
    transparent: true,
    opacity: 0.7,
  });

  // 主体
  const wallH = h * 0.65;
  const walls = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), wallColor);
  walls.position.y = wallH / 2;
  group.add(walls);

  // 屋顶（四面坡）
  const roofGeom = new THREE.ConeGeometry(
    Math.max(w, d) * 0.75,
    h * 0.4,
    4
  );
  const roof = new THREE.Mesh(roofGeom, roofColor);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = wallH + h * 0.2;
  roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
  group.add(roof);

  // 门
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.15, wallH * 0.55, 0.01),
    stdMat("#5a3a28")
  );
  door.position.set(0, wallH * 0.275, d / 2 + 0.002);
  group.add(door);

  // 窗户
  const winSize = Math.min(w, d) * 0.15;
  const winGeo = new THREE.PlaneGeometry(winSize, winSize);
  const winPos = [
    [-w * 0.32, wallH * 0.65, d / 2 + 0.002, 0],
    [w * 0.32, wallH * 0.65, d / 2 + 0.002, 0],
    [-w * 0.32, wallH * 0.3, d / 2 + 0.002, 0],
    [w * 0.32, wallH * 0.3, d / 2 + 0.002, 0],
    // 侧面
    [w / 2 + 0.002, wallH * 0.5, 0, Math.PI / 2],
    [-w / 2 - 0.002, wallH * 0.5, 0, -Math.PI / 2],
  ];
  winPos.forEach(([x, y, z, ry]) => {
    const win = new THREE.Mesh(winGeo, windowMat);
    win.position.set(x, y, z);
    win.rotation.y = ry;
    group.add(win);
  });

  // 烟囱
  const chimney = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.08, h * 0.2, d * 0.08),
    stdMat("#8b4a3a")
  );
  chimney.position.set(w * 0.25, wallH + h * 0.25, -d * 0.2);
  group.add(chimney);
}

/* ========== 办公楼 ========== */
function buildBuilding(group, ref, s) {
  const w = ref.width * s;
  const h = ref.height * s;
  const d = ref.depth * s;
  const base = stdMat(ref.color, { roughness: 0.6 });

  const building = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), base);
  building.position.y = h / 2;
  group.add(building);

  // 窗户阵列（用纹理代替）
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#94a3b8";
  ctx.fillRect(0, 0, 128, 256);
  for (let y = 8; y < 256; y += 24) {
    for (let x = 8; x < 128; x += 24) {
      ctx.fillStyle = Math.random() > 0.3 ? "#bae6fd" : "#475569";
      ctx.fillRect(x, y, 14, 16);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;

  const winMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.35,
    metalness: 0.4,
  });
  // 覆盖侧面
  const sideGeo = new THREE.PlaneGeometry(w, h);
  const frontGeo = new THREE.PlaneGeometry(d, h);
  const s1 = new THREE.Mesh(sideGeo, winMat);
  s1.position.set(0, h / 2, d / 2 + 0.001);
  group.add(s1);
  const s2 = new THREE.Mesh(sideGeo, winMat);
  s2.position.set(0, h / 2, -d / 2 - 0.001);
  s2.rotation.y = Math.PI;
  group.add(s2);
  const s3 = new THREE.Mesh(frontGeo, winMat);
  s3.position.set(w / 2 + 0.001, h / 2, 0);
  s3.rotation.y = Math.PI / 2;
  group.add(s3);
  const s4 = new THREE.Mesh(frontGeo, winMat);
  s4.position.set(-w / 2 - 0.001, h / 2, 0);
  s4.rotation.y = -Math.PI / 2;
  group.add(s4);
}

/* ========== 行李箱 ========== */
function buildLuggage(group, ref, s) {
  const w = ref.width * s;
  const h = ref.height * s;
  const d = ref.depth * s;

  const bodyColor = stdMat(ref.color, { roughness: 0.45, metalness: 0.1 });
  const darkColor = stdMat(new THREE.Color(ref.color).multiplyScalar(0.6).getHex(), { roughness: 0.5 });
  const silver = stdMat("#b0b8c1", { roughness: 0.35, metalness: 0.65 });
  const black = stdMat("#1e293b", { roughness: 0.6 });

  // 箱体主体（轻微倒角感用 BoxGeometry + scale）
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.93, d), bodyColor);
  body.position.y = h / 2;
  group.add(body);

  // 箱体中央分缝线（深色细线）
  const seamH = h * 0.015;
  const seam = new THREE.Mesh(
    new THREE.BoxGeometry(w * 1.002, seamH, d * 1.002),
    darkColor
  );
  seam.position.y = h / 2;
  group.add(seam);

  // 拉杆（两根银色细杆）
  const rodW = w * 0.04;
  const rodH = h * 0.55;
  const rodGeo = new THREE.BoxGeometry(rodW, rodH, rodW);
  [-w * 0.22, w * 0.22].forEach((x) => {
    const rod = new THREE.Mesh(rodGeo, silver);
    rod.position.set(x, h * 0.93 + rodH / 2, 0);
    group.add(rod);
  });
  // 拉杆横梁
  const bar = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.48, rodW, rodW * 1.2),
    silver
  );
  bar.position.set(0, h * 0.93 + rodH, 0);
  group.add(bar);

  // 滚轮（底部4个小轮子）
  const wheelR = h * 0.028;
  const wheelGeo = new THREE.CylinderGeometry(wheelR, wheelR, d * 0.15, 12);
  const wheelPositions = [
    [-w * 0.35, d * 0.38],
    [ w * 0.35, d * 0.38],
    [-w * 0.35, -d * 0.38],
    [ w * 0.35, -d * 0.38],
  ];
  wheelPositions.forEach(([x, z]) => {
    const wheel = new THREE.Mesh(wheelGeo, black);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(x, wheelR, z);
    group.add(wheel);
  });

  // 拉链装饰线（箱体四周边缘）
  const zipMat = stdMat("#8a9ab0", { roughness: 0.5, metalness: 0.4 });
  const zipThick = h * 0.012;
  // 正面上下横条
  [h * 0.03, h * 0.97].forEach((y) => {
    const zip = new THREE.Mesh(
      new THREE.BoxGeometry(w * 1.01, zipThick, zipThick),
      zipMat
    );
    zip.position.set(0, y, d / 2);
    group.add(zip);
  });
  // 两侧竖条
  [-w / 2, w / 2].forEach((x) => {
    const zip = new THREE.Mesh(
      new THREE.BoxGeometry(zipThick, h * 0.94, zipThick),
      zipMat
    );
    zip.position.set(x, h / 2, d / 2);
    group.add(zip);
  });

  // 把手（顶部）
  const handleMat = stdMat("#475569", { roughness: 0.5 });
  const handle = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.28, h * 0.025, d * 0.12),
    handleMat
  );
  handle.position.set(0, h * 0.97, 0);
  group.add(handle);
}

/* ========== 鞋盒 ========== */
function buildShoebox(group, ref, s) {
  const w = ref.width * s;
  const h = ref.height * s;
  const d = ref.depth * s;

  const boxColor = stdMat(ref.color, { roughness: 0.8 });
  const lidColor = stdMat(new THREE.Color(ref.color).multiplyScalar(1.25).getHexString().padStart(6,'0').replace(/^/, '#'), { roughness: 0.75 });
  const labelMat = stdMat("#f8f4ef", { roughness: 0.9 });

  // 盒体下半部分（约60%高度）
  const bodyH = h * 0.6;
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, bodyH, d), boxColor);
  body.position.y = bodyH / 2;
  group.add(body);

  // 盒盖（约40%高度，略大一圈）
  const lidH = h * 0.42;
  const lid = new THREE.Mesh(
    new THREE.BoxGeometry(w * 1.01, lidH, d * 1.01),
    lidColor
  );
  lid.position.y = bodyH + lidH / 2;
  group.add(lid);

  // 正面标签贴纸
  const label = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 0.6, bodyH * 0.55),
    labelMat
  );
  label.position.set(0, bodyH * 0.45, d / 2 + 0.001);
  group.add(label);
}

/* ========== 双肩包（缓存 glb，只加载一次） ========== */
function buildBackpack(group, ref, s) {
  const w = ref.width  * s;
  const h = ref.height * s;
  const d = ref.depth  * s;

  // 占位盒：加载完成前显示，加载成功后立即隐藏（不删除，避免闪）
  const phMat = new THREE.MeshStandardMaterial({
    color: ref.color, transparent: true, opacity: 0.18, roughness: 0.9,
  });
  const placeholder = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), phMat);
  placeholder.position.y = h / 2;
  group.add(placeholder);

  loadGLTFCached(
    "./models/backpack.glb?v=alex",
    (model) => {
      // 以高度为基准缩放（背包最显著的特征是高度）
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      box.getSize(size);
      const scale = h / size.y;
      model.scale.setScalar(scale);

      // 重新计算包围盒并将底部贴地、水平居中
      const box2 = new THREE.Box3().setFromObject(model);
      const center = new THREE.Vector3();
      box2.getCenter(center);
      model.position.x -= center.x;
      model.position.z -= center.z;
      model.position.y -= box2.min.y;

      model.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });

      // 隐藏占位盒，加入真实模型
      placeholder.visible = false;
      group.add(model);

      // 记录模型缩放后实际宽度/深度，供外部布局按此留出间距
      const finalBox = new THREE.Box3().setFromObject(model);
      const finalSize = new THREE.Vector3();
      finalBox.getSize(finalSize);
      group.userData.actualWidth = finalSize.x;
      group.userData.actualDepth = finalSize.z;
    },
    () => {
      // 加载失败：占位盒改实色
      phMat.transparent = false;
      phMat.opacity = 1;
    }
  );
}

/* ========== 注册表 ========== */
const REFERENCE_BUILDERS = {
  coin: buildCoin,
  smartphone: buildPhone,
  shoebox: buildShoebox,
  backpack: buildBackpack,
  luggage20: buildLuggage,
  luggage24: buildLuggage,
  luggage28: buildLuggage,
  human: buildHuman,
  car: buildCar,
};
