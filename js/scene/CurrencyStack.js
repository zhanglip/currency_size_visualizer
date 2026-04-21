/**
 * 货币堆叠模型构建器
 * 根据 computeStackGeometry 的结果构建 3D 货币堆叠体
 */
import * as THREE from "three";

// 最小可视厚度：避免单张/极少量纸币时因高度过小导致 Z-fighting 闪烁
const MIN_VISIBLE_H = 0.02;
// 离地抬升量：避免与地面 y=0 / 网格 y=0.001 的深度冲突
const LIFT_EPS = 0.003;

/**
 * 构建货币堆叠网格
 * @param {Object} currency     货币元数据
 * @param {Object} denom        面值 {width,height,thickness,...}
 * @param {Object} geo          computeStackGeometry 返回值
 * @param {number} worldScale   mm -> world 单位
 */
export function buildStack(currency, denom, geo, worldScale) {
  const group = new THREE.Group();
  group.name = `stack-${currency.code}`;

  // 颜色
  const mainColor = new THREE.Color(currency.color);
  const lightColor = new THREE.Color(currency.textureColor);

  const w = denom.width * worldScale;
  const d = denom.height * worldScale;

  if (geo.strategy === "single" || geo.unitsY === 0) {
    // 单堆直接堆叠
    const count = geo.countPerUnit;
    if (count === 0) {
      // 占位轮廓：显示单张纸币的平面位置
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
    // 关键修复：对极小厚度设最小显示值，避免 top/bottom 面距离过近产生 Z-fighting
    const totalH = Math.max(realH, MIN_VISIBLE_H);
    const mesh = makeStackedBlock(w, totalH, d, mainColor, lightColor, count);
    mesh.position.set(0, LIFT_EPS + totalH / 2, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    group.userData.topY = totalH + LIFT_EPS;
  } else {
    // 立方堆叠模式
    const unitH = geo.unitHeight * worldScale;
    const gx = geo.unitsX;
    const gz = geo.unitsZ;
    const layers = geo.unitsY;
    const totalUnits = geo.totalUnits;

    // 起始偏移（让整体居中）
    const startX = -(gx - 1) * w * 0.5;
    const startZ = -(gz - 1) * d * 0.5;

    // 批量渲染使用 InstancedMesh
    // 但为了美观，最后一层可能不满，需要逐个放置
    const fullLayers = Math.floor(totalUnits / (gx * gz));
    const lastLayerUnits = totalUnits - fullLayers * gx * gz;

    // 材质 - 每个小立方体的侧面带线条纹理
    const mat = makeCurrencyMaterial(mainColor, lightColor);
    const unitGeom = new THREE.BoxGeometry(w, unitH, d);

    const totalInstances =
      fullLayers * gx * gz + lastLayerUnits;
    if (totalInstances > 0) {
      const instanced = new THREE.InstancedMesh(unitGeom, mat, totalInstances);
      instanced.castShadow = true;
      instanced.receiveShadow = true;
      let idx = 0;
      const dummy = new THREE.Object3D();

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
      // 最后一层
      if (lastLayerUnits > 0) {
        const ly = fullLayers;
        let placed = 0;
        // 螺旋从中心向外放置更美观；简化为按行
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
    }

    const totalH = layers * unitH;
    const totalW = gx * w;
    const totalD = gz * d;
    // 整体抬升，避免最底层与地面共面
    group.position.y = LIFT_EPS;
    group.userData.topY = totalH + LIFT_EPS;
    group.userData.totalW = totalW;
    group.userData.totalD = totalD;

    // 包围框辅助线（非常淡）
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

/**
 * 创建带纹理的货币材质
 */
function makeCurrencyMaterial(mainColor, lightColor) {
  // 使用程序化 Canvas 纹理展示"一叠纸币"效果
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  // 底色
  ctx.fillStyle = `#${mainColor.getHexString()}`;
  ctx.fillRect(0, 0, 256, 256);
  // 横线条纹（模拟一叠纸币侧面）
  for (let i = 0; i < 256; i += 2) {
    ctx.fillStyle =
      i % 4 === 0
        ? `#${lightColor.getHexString()}`
        : `#${mainColor.getHexString()}`;
    ctx.fillRect(0, i, 256, 1);
  }
  // 顶部稍亮
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, "rgba(255,255,255,0.22)");
  grad.addColorStop(0.5, "rgba(255,255,255,0)");
  grad.addColorStop(1, "rgba(0,0,0,0.12)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 4);
  tex.anisotropy = 4;

  return new THREE.MeshStandardMaterial({
    map: tex,
    color: 0xffffff,
    roughness: 0.7,
    metalness: 0.05,
  });
}

/**
 * 线性堆叠的块（单堆模式，count ≤ 10000）
 */
function makeStackedBlock(w, h, d, mainColor, lightColor, count) {
  const mat = makeCurrencyMaterial(mainColor, lightColor);
  // 顶部用纯色（因为从上看是一张纸币面）
  const topMat = new THREE.MeshStandardMaterial({
    color: lightColor,
    roughness: 0.6,
  });
  const materials = [mat, mat, topMat, topMat, mat, mat];
  const geom = new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(geom, materials);
  return mesh;
}