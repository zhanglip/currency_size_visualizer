/**
 * 货币堆叠模型构建器
 * 根据 computeStackGeometry 的结果构建 3D 货币堆叠体
 * 关键特性：使用真实纸币正面图片作为顶/底面贴图，更逼真
 */
import * as THREE from "three";

// 最小可视厚度：避免单张/极少量纸币时因高度过小导致 Z-fighting 闪烁
const MIN_VISIBLE_H = 0.02;
// 离地抬升量：避免与地面 y=0 / 网格 y=0.001 的深度冲突
const LIFT_EPS = 0.003;

// 图片纹理缓存（按 URL）
const _textureCache = new Map();

/** 加载图片纹理（带缓存、跨域、sRGB） */
function loadBillTexture(url, onReady) {
  if (!url) return null;
  if (_textureCache.has(url)) {
    const tex = _textureCache.get(url);
    if (tex.__ready) onReady && onReady();
    else tex.__pending.push(onReady);
    return tex;
  }
  const loader = new THREE.TextureLoader();
  loader.setCrossOrigin("anonymous");
  // 先用一个 1×1 占位色（纯色），避免加载过程中出现黑块
  const placeholder = makePlaceholderTexture("#cbd5e1");
  placeholder.__pending = [];
  placeholder.__ready = false;
  _textureCache.set(url, placeholder);
  if (onReady) placeholder.__pending.push(onReady);

  loader.load(
    url,
    (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.__ready = true;
      // 替换缓存
      _textureCache.set(url, tex);
      // 触发之前的回调
      const pendings = placeholder.__pending || [];
      pendings.forEach((cb) => cb && cb(tex));
      placeholder.dispose();
    },
    undefined,
    () => {
      // 加载失败：保持占位
      placeholder.__ready = true;
    }
  );
  return placeholder;
}

function makePlaceholderTexture(color) {
  const c = document.createElement("canvas");
  c.width = c.height = 4;
  const ctx = c.getContext("2d");
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 4, 4);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * 构建货币堆叠网格
 * @param {Object} currency     货币元数据
 * @param {Object} denom        面值 {width,height,thickness,imageUrl,...}
 * @param {Object} geo          computeStackGeometry 返回值
 * @param {number} worldScale   mm -> world 单位
 */
export function buildStack(currency, denom, geo, worldScale) {
  const group = new THREE.Group();
  group.name = `stack-${currency.code}`;

  const mainColor = new THREE.Color(currency.color);
  const lightColor = new THREE.Color(currency.textureColor);

  const w = denom.width * worldScale;
  const d = denom.height * worldScale;

  if (geo.strategy === "single" || geo.unitsY === 0) {
    // ==== 单堆模式 ====
    const count = geo.countPerUnit;
    if (count === 0) {
      // 占位轮廓
      const placeholderH = Math.max(0.05, denom.thickness * worldScale * 10);
      const phGeo = new THREE.BoxGeometry(w, placeholderH, d);
      const phEdges = new THREE.EdgesGeometry(phGeo);
      const phLine = new THREE.LineSegments(
        phEdges,
        new THREE.LineDashedMaterial({
          color: mainColor,
          dashSize: 0.15,
          gapSize: 0.1,
          transparent: true,
          opacity: 0.4,
        })
      );
      phLine.computeLineDistances();
      phLine.position.y = LIFT_EPS + placeholderH / 2;
      group.add(phLine);
      group.userData.topY = placeholderH + LIFT_EPS;
      return group;
    }
    const realH = geo.totalHeight * worldScale;
    const totalH = Math.max(realH, MIN_VISIBLE_H);
    const mesh = makeStackedBlock(
      w,
      totalH,
      d,
      mainColor,
      lightColor,
      denom.imageUrl,
      count
    );
    mesh.position.set(0, LIFT_EPS + totalH / 2, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    group.userData.topY = totalH + LIFT_EPS;
  } else {
    // ==== 立方堆叠模式 ====
    const unitH = geo.unitHeight * worldScale;
    const gx = geo.unitsX;
    const gz = geo.unitsZ;
    const layers = geo.unitsY;
    const totalUnits = geo.totalUnits;

    const startX = -(gx - 1) * w * 0.5;
    const startZ = -(gz - 1) * d * 0.5;

    const fullLayers = Math.floor(totalUnits / (gx * gz));
    const lastLayerUnits = totalUnits - fullLayers * gx * gz;

    // 为每个小立方体构建 6 面材质：顶/底=图片，侧面=分层条纹
    const materials = makeBoxMaterials(mainColor, lightColor, denom.imageUrl);
    const unitGeom = new THREE.BoxGeometry(w, unitH, d);

    const totalInstances = fullLayers * gx * gz + lastLayerUnits;
    if (totalInstances > 0) {
      // 注意：InstancedMesh 不支持"每面不同材质"，因此我们单独为 6 个面分别生成 6 个 InstancedMesh
      // 但这样成本过高；折中方案：使用 Mesh 组（当 totalInstances 较少）或
      // 用单一 ShaderMaterial 统一处理。
      // 这里采用更简单可行的做法：当 totalInstances <= 400 时使用普通 Mesh 组，否则使用 InstancedMesh + 单一侧面材质（顶面不贴图）
      if (totalInstances <= 400) {
        const positions = collectUnitPositions(
          fullLayers,
          lastLayerUnits,
          gx,
          gz,
          startX,
          startZ,
          w,
          d,
          unitH
        );
        positions.forEach((p) => {
          const mesh = new THREE.Mesh(unitGeom, materials);
          mesh.position.copy(p);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          group.add(mesh);
        });
      } else {
        // 超大量实例：退化为单材质（侧面条纹），避免性能问题
        const sideMat = makeSideStripeMaterial(mainColor, lightColor);
        const instanced = new THREE.InstancedMesh(
          unitGeom,
          sideMat,
          totalInstances
        );
        instanced.castShadow = true;
        instanced.receiveShadow = true;
        const dummy = new THREE.Object3D();
        let idx = 0;
        // 完整层
        for (let ly = 0; ly < fullLayers; ly++) {
          for (let ix = 0; ix < gx; ix++) {
            for (let iz = 0; iz < gz; iz++) {
              dummy.position.set(
                startX + ix * w,
                unitH / 2 + ly * unitH,
                startZ + iz * d
              );
              dummy.updateMatrix();
              instanced.setMatrixAt(idx++, dummy.matrix);
            }
          }
        }
        if (lastLayerUnits > 0) {
          const ly = fullLayers;
          let placed = 0;
          outer: for (let iz = 0; iz < gz; iz++) {
            for (let ix = 0; ix < gx; ix++) {
              if (placed >= lastLayerUnits) break outer;
              dummy.position.set(
                startX + ix * w,
                unitH / 2 + ly * unitH,
                startZ + iz * d
              );
              dummy.updateMatrix();
              instanced.setMatrixAt(idx++, dummy.matrix);
              placed++;
            }
          }
        }
        instanced.instanceMatrix.needsUpdate = true;
        group.add(instanced);

        // 在最上层中心放置一张"样张"——用真实贴图的薄片，让用户看到币种面值
        const sampleGeom = new THREE.BoxGeometry(w, unitH * 0.2, d);
        const sampleMats = makeBoxMaterials(
          mainColor,
          lightColor,
          denom.imageUrl
        );
        const sample = new THREE.Mesh(sampleGeom, sampleMats);
        sample.position.set(
          0,
          layers * unitH + unitH * 0.1 + 0.01,
          0
        );
        sample.castShadow = true;
        group.add(sample);
      }
    }

    const totalH = layers * unitH;
    const totalW = gx * w;
    const totalD = gz * d;
    group.position.y = LIFT_EPS;
    group.userData.topY = totalH + LIFT_EPS;
    group.userData.totalW = totalW;
    group.userData.totalD = totalD;

    // 外框轮廓
    if (geo.unitsY > 1) {
      const edgesGeom = new THREE.BoxGeometry(totalW, totalH, totalD);
      const edges = new THREE.EdgesGeometry(edgesGeom);
      const line = new THREE.LineSegments(
        edges,
        new THREE.LineBasicMaterial({
          color: mainColor,
          transparent: true,
          opacity: 0.25,
        })
      );
      line.position.y = totalH / 2;
      group.add(line);
    }
  }

  return group;
}

function collectUnitPositions(fullLayers, lastLayerUnits, gx, gz, startX, startZ, w, d, unitH) {
  const list = [];
  for (let ly = 0; ly < fullLayers; ly++) {
    for (let ix = 0; ix < gx; ix++) {
      for (let iz = 0; iz < gz; iz++) {
        list.push(
          new THREE.Vector3(
            startX + ix * w,
            unitH / 2 + ly * unitH,
            startZ + iz * d
          )
        );
      }
    }
  }
  if (lastLayerUnits > 0) {
    const ly = fullLayers;
    let placed = 0;
    outer: for (let iz = 0; iz < gz; iz++) {
      for (let ix = 0; ix < gx; ix++) {
        if (placed >= lastLayerUnits) break outer;
        list.push(
          new THREE.Vector3(
            startX + ix * w,
            unitH / 2 + ly * unitH,
            startZ + iz * d
          )
        );
        placed++;
      }
    }
  }
  return list;
}

/**
 * 制作 Box 的 6 面材质数组（顶/底=真实纸币图，侧面=分层条纹）
 * Three.js BoxGeometry 材质顺序：[+X, -X, +Y, -Y, +Z, -Z]
 */
function makeBoxMaterials(mainColor, lightColor, imageUrl) {
  const sideMat = makeSideStripeMaterial(mainColor, lightColor);

  // 先声明材质（避免 TDZ：回调中引用 topMat/bottomMat 必须在其初始化之后）
  const topMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.55,
    metalness: 0.0,
  });
  topMat.__url = imageUrl;

  const bottomMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.6,
    metalness: 0.0,
  });

  // 加载贴图；占位纹理立刻挂上，真图加载完成后热替换
  const billTex = loadBillTexture(imageUrl, () => {
    const cached = _textureCache.get(imageUrl);
    if (cached) {
      topMat.map = cached;
      topMat.needsUpdate = true;
      bottomMat.map = cached;
      bottomMat.needsUpdate = true;
    }
  });

  if (billTex) {
    topMat.map = billTex;
    topMat.needsUpdate = true;
    bottomMat.map = billTex;
    bottomMat.needsUpdate = true;
  }

  return [sideMat, sideMat, topMat, bottomMat, sideMat, sideMat];
}

/**
 * 侧面分层条纹材质（模拟一叠纸币侧面）
 * 真实纸币堆叠侧面：大部分是白/米色纸张截面，每张之间有一条细色线（印刷边缘颜色）
 */
function makeSideStripeMaterial(mainColor, lightColor) {
  const canvas = document.createElement("canvas");
  // 用更高分辨率使条纹更细腻
  canvas.width = 64;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  // 底色：接近真实纸张截面的白/米白色
  ctx.fillStyle = "#f0ede6";
  ctx.fillRect(0, 0, 64, 512);

  // 从货币主色提取 R/G/B，混合出印刷边缘颜色（比主色浅，接近纸张）
  const r = Math.round(mainColor.r * 255);
  const g = Math.round(mainColor.g * 255);
  const b = Math.round(mainColor.b * 255);
  // 与米白色混合：70% 纸张色 + 30% 货币色
  const mr = Math.round(r * 0.30 + 240 * 0.70);
  const mg = Math.round(g * 0.30 + 237 * 0.70);
  const mb = Math.round(b * 0.30 + 230 * 0.70);
  const edgeColor = `rgb(${mr},${mg},${mb})`;

  // 深色分隔线（每张纸币的暗色截面边缘，1px）
  const dr = Math.round(r * 0.60 + 80 * 0.40);
  const dg = Math.round(g * 0.60 + 80 * 0.40);
  const db = Math.round(b * 0.60 + 80 * 0.40);
  const lineColor = `rgb(${dr},${dg},${db})`;

  // 每"张"纸币占 8px：6px 米白纸张 + 1px 印刷边缘 + 1px 暗色缝隙
  const stripH = 8;
  for (let i = 0; i < 512; i += stripH) {
    // 纸张主体（米白色，略带货币色调）
    ctx.fillStyle = "#f2eeea";
    ctx.fillRect(0, i, 64, stripH - 2);
    // 印刷颜色渗出的浅色边缘
    ctx.fillStyle = edgeColor;
    ctx.fillRect(0, i + stripH - 2, 64, 1);
    // 纸张间的暗色缝隙
    ctx.fillStyle = lineColor;
    ctx.fillRect(0, i + stripH - 1, 64, 1);
  }

  // 叠加左右方向的亮度渐变，模拟侧面光照（左侧略亮、右侧略暗）
  const grad = ctx.createLinearGradient(0, 0, 64, 0);
  grad.addColorStop(0,   "rgba(255,255,255,0.18)");
  grad.addColorStop(0.4, "rgba(255,255,255,0.05)");
  grad.addColorStop(1,   "rgba(0,0,0,0.12)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 512);

  // 顶部（最上方）略亮
  const topGrad = ctx.createLinearGradient(0, 0, 0, 32);
  topGrad.addColorStop(0, "rgba(255,255,255,0.20)");
  topGrad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, 64, 32);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  // repeat.y 控制条纹密度：数值越大，条纹越细（更多张钞票感）
  tex.repeat.set(1, 6);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;

  return new THREE.MeshStandardMaterial({
    map: tex,
    color: 0xffffff,
    roughness: 0.80,
    metalness: 0.0,
  });
}

/**
 * 单堆线性模式的长方体：顶/底贴真实纸币图，侧面条纹
 */
function makeStackedBlock(w, h, d, mainColor, lightColor, imageUrl, count) {
  const mats = makeBoxMaterials(mainColor, lightColor, imageUrl);
  const geom = new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(geom, mats);
  return mesh;
}
