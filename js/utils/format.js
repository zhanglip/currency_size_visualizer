/**
 * 数字与尺寸相关工具函数
 */

/**
 * 非线性滑块映射（分段式）
 * 要求：
 * - 0-10000：细粒度（大部分滑动区间在这里）
 * - 10000-100000：中等粒度
 * - 100000-1000000：粗粒度
 *
 * slider 输入范围 0-1000，输出真实张数 0-1000000
 *
 * 分段方案：
 *  slider 0  - 500   => count 0      - 10000    （线性）
 *  slider 500- 800   => count 10000  - 100000   （线性）
 *  slider 800-1000   => count 100000 - 1000000  （线性）
 */
export function sliderToCount(slider) {
  slider = Math.max(0, Math.min(1000, slider));
  if (slider <= 500) {
    return Math.round((slider / 500) * 10000);
  } else if (slider <= 800) {
    return Math.round(10000 + ((slider - 500) / 300) * 90000);
  } else {
    return Math.round(100000 + ((slider - 800) / 200) * 900000);
  }
}

export function countToSlider(count) {
  count = Math.max(0, Math.min(1000000, count));
  if (count <= 10000) {
    return (count / 10000) * 500;
  } else if (count <= 100000) {
    return 500 + ((count - 10000) / 90000) * 300;
  } else {
    return 800 + ((count - 100000) / 900000) * 200;
  }
}

/**
 * 格式化数字（千分位 + 中文数量级）
 */
export function formatCount(n) {
  if (n < 10000) return n.toLocaleString();
  if (n < 100000000) {
    const w = n / 10000;
    return w >= 100 ? `${Math.round(w).toLocaleString()} 万` : `${w.toFixed(w >= 10 ? 1 : 2)} 万`;
  }
  return `${(n / 100000000).toFixed(2)} 亿`;
}

/**
 * 将毫米尺寸自动换算为人类可读单位
 */
export function formatDimension(mm) {
  if (mm < 10) return `${mm.toFixed(2)} mm`;
  if (mm < 1000) return `${(mm / 10).toFixed(2)} cm`;
  if (mm < 1000000) return `${(mm / 1000).toFixed(2)} m`;
  return `${(mm / 1000000).toFixed(2)} km`;
}

/**
 * 将立方毫米体积自动换算
 */
export function formatVolume(mm3) {
  const cm3 = mm3 / 1000;        // 1 cm³ = 1000 mm³
  const m3 = cm3 / 1000000;      // 1 m³ = 1,000,000 cm³
  if (cm3 < 1) return `${mm3.toFixed(1)} mm³`;
  if (cm3 < 1000) return `${cm3.toFixed(2)} cm³`;
  if (m3 < 0.001) return `${cm3.toFixed(0)} cm³`;
  if (m3 < 1000) return `${m3.toFixed(m3 < 1 ? 3 : 2)} m³`;
  return `${(m3 / 1000).toFixed(2)} 千 m³`;
}

/**
 * 格式化重量
 */
export function formatWeight(grams) {
  if (grams < 1000) return `${grams.toFixed(1)} g`;
  if (grams < 1000000) return `${(grams / 1000).toFixed(2)} kg`;
  return `${(grams / 1000000).toFixed(2)} 吨`;
}

/**
 * 格式化美元价值
 */
export function formatUSD(usd) {
  if (usd < 1000) return `$${usd.toFixed(2)}`;
  if (usd < 1000000) return `$${(usd / 1000).toFixed(2)}K`;
  if (usd < 1000000000) return `$${(usd / 1000000).toFixed(2)}M`;
  if (usd < 1000000000000) return `$${(usd / 1000000000).toFixed(2)}B`;
  return `$${(usd / 1000000000000).toFixed(2)}T`;
}

/**
 * 计算堆叠立方体尺寸
 * 规则：
 *   - <= 10000 张：直接线性堆叠（长×宽×count*thickness）
 *   - > 10000 张：使用立方堆叠规则
 *     - 每个立方体内：垂直放10000张纸币（高度 = 10000 × thickness）
 *     - 俯视 10×10 排列 100 个立方体 = 100万张/大立方体
 *   - > 1,000,000 张：继续按大立方体堆叠
 *
 * @returns {
 *   totalWidth,      // mm
 *   totalDepth,      // mm
 *   totalHeight,     // mm
 *   unitsX, unitsZ, unitsY,  // 小单位立方体在各轴的数量
 *   strategy,  // 'single' | 'cube'
 * }
 */
export function computeStackGeometry(denom, count) {
  const { width, height, thickness } = denom;

  if (count <= 10000) {
    return {
      totalWidth: width,
      totalDepth: height,
      totalHeight: count * thickness,
      unitsX: 1,
      unitsZ: 1,
      unitsY: 1,
      countPerUnit: count,
      strategy: "single",
    };
  }

  // 立方堆叠：每个小立方体 10000张 (1 x 1 x 10000*thickness)
  // 10x10x1 = 100 个小立方体 = 100万张（此时形成一个大平台）
  // 更大则继续向上/向四周扩展
  const unitCapacity = 10000;
  const unitHeight = unitCapacity * thickness; // 每个小立方体的高度
  // 每个小立方体的底面就是单张纸币的尺寸 width × height

  const totalUnits = Math.ceil(count / unitCapacity);

  // 在 10x10 网格中摆放：优先填满 10×10，再堆叠多层
  const gridSize = 10;
  let layers = Math.ceil(totalUnits / (gridSize * gridSize));

  // 若层数过多，自动扩大网格
  let effGridSize = gridSize;
  if (totalUnits > 100 && layers > 10) {
    effGridSize = Math.ceil(Math.sqrt(totalUnits / 10));
    effGridSize = Math.max(gridSize, effGridSize);
    layers = Math.ceil(totalUnits / (effGridSize * effGridSize));
  }

  return {
    totalWidth: effGridSize * width,
    totalDepth: effGridSize * height,
    totalHeight: layers * unitHeight,
    unitsX: effGridSize,
    unitsZ: effGridSize,
    unitsY: layers,
    totalUnits,
    countPerUnit: unitCapacity,
    unitHeight,
    strategy: "cube",
  };
}

/**
 * 返回 mm → Three.js 世界单位的缩放系数
 * 让货币堆叠/参照物能在合适的视野内显示
 * 基准：最大尺寸 = 6 世界单位
 */
export function computeWorldScale(maxDimMm) {
  const target = 6; // 目标最大世界尺寸
  return target / Math.max(maxDimMm, 10);
}
