/**
 * 参照物数据
 * 所有尺寸单位：毫米 (mm)
 * category 用于决定在什么尺度下自动出现
 */

export const REFERENCES = [
  {
    id: "ant",
    name: "蚂蚁",
    icon: "🐜",
    // ~5mm长
    width: 5, height: 2, depth: 2,
    color: "#5a3828",
    description: "工蚁（约5毫米）",
    minScale: 0,       // 对比物至少尺寸（mm），本参照物在堆叠 <= 50mm 时显示
    maxScale: 80,
  },
  {
    id: "coin",
    name: "硬币",
    icon: "🪙",
    // 1元硬币 直径25mm 厚1.85mm（以立方体近似展示）
    width: 25, height: 2, depth: 25,
    color: "#c9a94a",
    description: "1元硬币（直径25mm）",
    minScale: 10,
    maxScale: 300,
  },
  {
    id: "smartphone",
    name: "智能手机",
    icon: "📱",
    width: 75, height: 8, depth: 155,
    color: "#1e293b",
    description: "iPhone大小（约75×155×8mm）",
    minScale: 40,
    maxScale: 500,
  },
  {
    id: "cat",
    name: "猫",
    icon: "🐱",
    // 身长约46cm，高约25cm，宽约15cm
    width: 150, height: 250, depth: 460,
    color: "#d4a574",
    description: "家猫（约4.5kg，肩高25cm）",
    minScale: 100,
    maxScale: 2000,
  },
  {
    id: "dog",
    name: "狗",
    icon: "🐕",
    // 中型犬，金毛 身长约60cm，肩高55cm，宽约25cm
    width: 250, height: 550, depth: 700,
    color: "#b8926a",
    description: "中型犬（肩高55cm）",
    minScale: 200,
    maxScale: 3000,
  },
  {
    id: "human",
    name: "人类",
    icon: "🧍",
    // 成年人 身高175cm，肩宽45cm，厚25cm
    width: 450, height: 1750, depth: 250,
    color: "#5a8abf",
    description: "成年人（身高175cm）",
    minScale: 500,
    maxScale: 8000,
  },
  {
    id: "oilbarrel",
    name: "标准石油桶",
    icon: "🛢️",
    // 标准55加仑油桶 直径58cm，高88cm
    width: 580, height: 880, depth: 580,
    color: "#2c5e2c",
    description: "55加仑石油桶（约208升）",
    minScale: 400,
    maxScale: 5000,
  },
  {
    id: "car",
    name: "汽车",
    icon: "🚗",
    // 普通轿车
    width: 1800, height: 1450, depth: 4700,
    color: "#c73e3e",
    description: "家用轿车（约1.8×4.7m）",
    minScale: 1500,
    maxScale: 15000,
  },
  {
    id: "truck",
    name: "卡车",
    icon: "🚛",
    // 中型货车
    width: 2500, height: 3500, depth: 9000,
    color: "#2c5e8a",
    description: "中型货车（约2.5×9m）",
    minScale: 3000,
    maxScale: 30000,
  },
  {
    id: "house",
    name: "小别墅",
    icon: "🏡",
    // 两层独栋小别墅
    width: 10000, height: 7000, depth: 12000,
    color: "#e8d5a3",
    roofColor: "#8b4a3a",
    description: "两层独栋别墅（约10×12m）",
    minScale: 8000,
    maxScale: 80000,
  },
  {
    id: "bus",
    name: "公交车",
    icon: "🚌",
    width: 2550, height: 3200, depth: 12000,
    color: "#e8b84a",
    description: "标准公交车（约12m）",
    minScale: 5000,
    maxScale: 40000,
  },
  {
    id: "building",
    name: "小型办公楼",
    icon: "🏢",
    width: 20000, height: 30000, depth: 25000,
    color: "#94a3b8",
    description: "10层办公楼（约30m高）",
    minScale: 20000,
    maxScale: 300000,
  },
];

/**
 * 根据当前货币堆叠的最大尺寸（mm），挑选最合适的参照物
 * 返回 1~3 个对比物
 */
export function pickReferences(maxDimMm) {
  const suitable = REFERENCES.filter(
    (r) => maxDimMm >= r.minScale && maxDimMm <= r.maxScale
  );
  if (suitable.length === 0) {
    // 取最接近的一个
    let closest = REFERENCES[0];
    let closestDist = Infinity;
    for (const r of REFERENCES) {
      const center = (r.minScale + r.maxScale) / 2;
      const dist = Math.abs(Math.log10(center + 1) - Math.log10(maxDimMm + 1));
      if (dist < closestDist) {
        closestDist = dist;
        closest = r;
      }
    }
    return [closest];
  }
  // 挑选合适的 2-3 个，优先小于货币的
  return suitable.slice(0, 3);
}
