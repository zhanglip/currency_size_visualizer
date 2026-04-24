/**
 * 等值黄金立方体
 * 根据当前的总美元价值，计算等价黄金的体积，并构建金色立方体。
 *
 * 基准参数（近似值，仅用于直观对比）：
 *   - 金价：2400 USD / 金衡盎司（1 金衡盎司 = 31.1035 g） → 约 77.16 USD / g
 *   - 黄金密度：19.32 g / cm³
 *
 * 计算链：
 *   grams      = usd / USD_PER_GRAM
 *   volume_cm3 = grams / DENSITY
 *   volume_mm3 = volume_cm3 * 1000
 *   side_mm    = volume_mm3 ^ (1/3)
 */
import * as THREE from "three";

export const GOLD_USD_PER_GRAM = 153.38; // USD / g
export const GOLD_DENSITY = 19.32; // g / cm³

/**
 * @param {number} usdTotal 总美元价值
 * @returns {{ grams:number, sideMm:number, volumeMm3:number }}
 */
export function computeGold(usdTotal) {
  const grams = usdTotal <= 0 ? 0 : usdTotal / GOLD_USD_PER_GRAM;
  const volumeCm3 = grams / GOLD_DENSITY; // cm³
  const volumeMm3 = volumeCm3 * 1000;     // mm³
  const sideMm = volumeMm3 > 0 ? Math.cbrt(volumeMm3) : 0;
  return { grams, sideMm, volumeMm3 };
}

/**
 * 构建等值黄金立方体 3D 对象
 * @param {number} sideMm    边长（mm）
 * @param {number} worldScale mm → world
 */
export function buildGoldCube(sideMm, worldScale) {
  const group = new THREE.Group();
  group.name = "gold-cube";

  // 金色 PBR 材质
  const mat = new THREE.MeshStandardMaterial({
    color: 0xf5c13b,
    roughness: 0.28,
    metalness: 0.95,
    emissive: 0x3b2608,
    emissiveIntensity: 0.12,
  });

  const edgeMat = new THREE.LineBasicMaterial({
    color: 0xb8860b,
    transparent: true,
    opacity: 0.55,
  });

  if (sideMm <= 0) {
    // 价值为 0 时给一个极小的虚线占位框
    const ph = 0.3;
    const phGeom = new THREE.BoxGeometry(ph, ph, ph);
    const phEdges = new THREE.EdgesGeometry(phGeom);
    const phLine = new THREE.LineSegments(
      phEdges,
      new THREE.LineDashedMaterial({
        color: 0xd4a017,
        dashSize: 0.1,
        gapSize: 0.08,
        transparent: true,
        opacity: 0.5,
      })
    );
    phLine.computeLineDistances();
    phLine.position.y = ph / 2 + 0.003;
    group.add(phLine);
    group.userData.topY = ph + 0.003;
    group.userData.halfW = ph / 2;
    return group;
  }

  const s = sideMm * worldScale;
  const geom = new THREE.BoxGeometry(s, s, s);
  const mesh = new THREE.Mesh(geom, mat);
  mesh.position.y = 0.003 + s / 2; // 抬起一点，避免 z-fighting
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  // 高亮边（让金块更"硬朗"）
  const edges = new THREE.EdgesGeometry(geom);
  const line = new THREE.LineSegments(edges, edgeMat);
  line.position.y = 0.003 + s / 2;
  group.add(line);

  group.userData.topY = 0.003 + s;
  group.userData.halfW = s / 2;
  return group;
}