/**
 * 参照物数据
 * 所有尺寸单位：毫米 (mm)
 *
 * minCount / maxCount：当纸币张数落在此区间时，该参照物纳入候选
 *
 * 设计基准：USD 100，slider 0→1000 对应 0→100万张
 *   slider 0   → count 0        maxDimMm ≈ 156mm
 *   slider 100 → count 2000     maxDimMm ≈ 220mm
 *   slider 200 → count 4000     maxDimMm ≈ 440mm
 *   slider 300 → count 6000     maxDimMm ≈ 660mm
 *   slider 400 → count 8000     maxDimMm ≈ 880mm
 *   slider 500 → count 10000    maxDimMm ≈ 1100mm
 *   slider 500+→ count 10000+   maxDimMm 锁死 ≈ 1561mm（几何不再增长）
 *
 * 因此后半段（1万→100万张）必须用 count 而非几何尺寸来触发切换
 */

export const REFERENCES = [
  {
    id: "coin",
    name: "硬币",
    icon: "🪙",
    width: 25, height: 2, depth: 25,
    color: "#c9a94a",
    description: "1元硬币（直径25mm）",
    minCount: 0, maxCount: 200,
  },
  {
    id: "smartphone",
    name: "智能手机",
    icon: "📱",
    width: 75, height: 8, depth: 155,
    color: "#1e293b",
    description: "iPhone大小（约75×155×8mm）",
    minCount: 50, maxCount: 800,
  },
  {
    id: "shoebox",
    name: "鞋盒",
    icon: "📦",
    // 标准运动鞋盒：约 320×180×120mm
    width: 320, height: 120, depth: 180,
    color: "#a07850",
    description: "标准运动鞋盒（约32×18×12cm）",
    minCount: 400, maxCount: 3000,
  },
  {
    id: "backpack",
    name: "商务通勤包",
    icon: "💼",
    // 匹配 Alex Safayan 商务通勤包模型比例（1:1:1），约42×42×42cm
    width: 380, height: 420, depth: 280,
    color: "#4a6b52",
    description: "商务通勤双肩包（约38×42×28cm）",
    minCount: 1500, maxCount: 8000,
  },
  {
    id: "luggage20",
    name: "20寸行李箱",
    icon: "🧳",
    width: 340, height: 550, depth: 220,
    color: "#2563eb",
    description: "20寸登机行李箱（高约55cm）",
    minCount: 4000, maxCount: 15000,
  },
  {
    id: "luggage24",
    name: "24寸行李箱",
    icon: "🧳",
    width: 400, height: 640, depth: 250,
    color: "#dc2626",
    description: "24寸行李箱（高约64cm）",
    minCount: 8000, maxCount: 30000,
  },
  {
    id: "luggage28",
    name: "28寸行李箱",
    icon: "🧳",
    width: 470, height: 740, depth: 280,
    color: "#16a34a",
    description: "28寸行李箱（高约74cm）",
    minCount: 15000, maxCount: 80000,
  },
  {
    id: "human",
    name: "人类",
    icon: "🧍",
    width: 450, height: 1750, depth: 250,
    color: "#5a8abf",
    description: "成年人（身高175cm）",
    minCount: 40000, maxCount: 300000,
  },
  {
    id: "car",
    name: "汽车",
    icon: "🚗",
    width: 1800, height: 1450, depth: 4700,
    color: "#c73e3e",
    description: "家用轿车（约1.8×4.7m）",
    minCount: 150000, maxCount: 1000000,
  },
];

/**
 * 根据当前货币堆叠的最大尺寸（mm），挑选最合适的参照物
 * 策略：
 *   1. 筛选 minCount <= count <= maxCount 的候选
 *   2. 按区间中心（几何平均）与 count 的对数距离升序排列
 *   3. 取最近的1个；若第2个与第1个参照物尺寸相差 ≥ 4倍，则一并返回（最多2个）
 *   4. 无候选时取全局对数距离最近的1个
 */
export function pickReferences(count) {
  const c = Math.max(count, 1);

  const candidates = REFERENCES.filter(r => c >= r.minCount && c <= r.maxCount);

  if (candidates.length === 0) {
    let closest = REFERENCES[0];
    let closestDist = Infinity;
    for (const r of REFERENCES) {
      const center = Math.sqrt((r.minCount + 1) * (r.maxCount + 1));
      const dist = Math.abs(Math.log10(center) - Math.log10(c));
      if (dist < closestDist) { closestDist = dist; closest = r; }
    }
    return [closest];
  }

  // 按区间几何中心与 count 的对数距离升序
  candidates.sort((a, b) => {
    const aC = Math.sqrt((a.minCount + 1) * (a.maxCount + 1));
    const bC = Math.sqrt((b.minCount + 1) * (b.maxCount + 1));
    return Math.abs(Math.log10(aC) - Math.log10(c))
         - Math.abs(Math.log10(bC) - Math.log10(c));
  });

  const result = [candidates[0]];

  // 第2个：与第1个参照物实物尺寸需相差 ≥ 4倍，才有对比意义
  if (candidates.length > 1) {
    const firstMax = Math.max(result[0].width, result[0].height, result[0].depth);
    for (let i = 1; i < candidates.length; i++) {
      const cMax = Math.max(candidates[i].width, candidates[i].height, candidates[i].depth);
      const ratio = cMax > firstMax ? cMax / firstMax : firstMax / cMax;
      if (ratio >= 4) {
        result.push(candidates[i]);
        break;
      }
    }
  }

  return result;
}
