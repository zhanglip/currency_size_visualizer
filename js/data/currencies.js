/**
 * 各国法定货币物理规格数据
 * 所有尺寸单位：毫米 (mm)
 * 所有重量单位：克 (g)
 * usdValue: 每张纸币兑换美元的参考汇率（2024年）
 */

export const CURRENCIES = {
  USD: {
    code: "USD",
    name: "美元",
    nameEn: "US Dollar",
    symbol: "$",
    flag: "🇺🇸",
    color: "#2e7d5c", // 经典美钞绿
    textureColor: "#85a686",
    denominations: [
      { value: 1,   width: 156.1, height: 66.3, thickness: 0.11, weight: 1.0, usdValue: 1 },
      { value: 5,   width: 156.1, height: 66.3, thickness: 0.11, weight: 1.0, usdValue: 5 },
      { value: 10,  width: 156.1, height: 66.3, thickness: 0.11, weight: 1.0, usdValue: 10 },
      { value: 20,  width: 156.1, height: 66.3, thickness: 0.11, weight: 1.0, usdValue: 20 },
      { value: 50,  width: 156.1, height: 66.3, thickness: 0.11, weight: 1.0, usdValue: 50 },
      { value: 100, width: 156.1, height: 66.3, thickness: 0.11, weight: 1.0, usdValue: 100 },
    ],
    defaultDenomIdx: 5, // 100美元
  },
  CNY: {
    code: "CNY",
    name: "人民币",
    nameEn: "Chinese Yuan",
    symbol: "¥",
    flag: "🇨🇳",
    color: "#b83a3a",
    textureColor: "#d77272",
    denominations: [
      { value: 1,   width: 130, height: 63, thickness: 0.10, weight: 0.8, usdValue: 0.14 },
      { value: 5,   width: 135, height: 63, thickness: 0.10, weight: 0.85, usdValue: 0.70 },
      { value: 10,  width: 140, height: 70, thickness: 0.10, weight: 0.9, usdValue: 1.40 },
      { value: 20,  width: 145, height: 70, thickness: 0.10, weight: 0.95, usdValue: 2.80 },
      { value: 50,  width: 150, height: 70, thickness: 0.10, weight: 1.0, usdValue: 7.00 },
      { value: 100, width: 155, height: 77, thickness: 0.10, weight: 1.15, usdValue: 14.00 },
    ],
    defaultDenomIdx: 5, // 100元
  },
  JPY: {
    code: "JPY",
    name: "日元",
    nameEn: "Japanese Yen",
    symbol: "¥",
    flag: "🇯🇵",
    color: "#5a3e8a",
    textureColor: "#8d75b5",
    denominations: [
      { value: 1000,  width: 150, height: 76, thickness: 0.10, weight: 1.0, usdValue: 6.5 },
      { value: 2000,  width: 154, height: 76, thickness: 0.10, weight: 1.0, usdValue: 13 },
      { value: 5000,  width: 156, height: 76, thickness: 0.10, weight: 1.0, usdValue: 32.5 },
      { value: 10000, width: 160, height: 76, thickness: 0.10, weight: 1.05, usdValue: 65 },
    ],
    defaultDenomIdx: 3, // 10000日元
  },
  EUR: {
    code: "EUR",
    name: "欧元",
    nameEn: "Euro",
    symbol: "€",
    flag: "🇪🇺",
    color: "#1d4a8a",
    textureColor: "#6b8fc0",
    denominations: [
      { value: 5,   width: 120, height: 62, thickness: 0.10, weight: 0.63, usdValue: 5.4 },
      { value: 10,  width: 127, height: 67, thickness: 0.10, weight: 0.72, usdValue: 10.8 },
      { value: 20,  width: 133, height: 72, thickness: 0.10, weight: 0.81, usdValue: 21.6 },
      { value: 50,  width: 140, height: 77, thickness: 0.10, weight: 0.92, usdValue: 54 },
      { value: 100, width: 147, height: 82, thickness: 0.10, weight: 1.02, usdValue: 108 },
      { value: 200, width: 153, height: 82, thickness: 0.10, weight: 1.11, usdValue: 216 },
    ],
    defaultDenomIdx: 4,
  },
  GBP: {
    code: "GBP",
    name: "英镑",
    nameEn: "Pound Sterling",
    symbol: "£",
    flag: "🇬🇧",
    color: "#6b3a8a",
    textureColor: "#9a75b8",
    denominations: [
      { value: 5,  width: 125, height: 65, thickness: 0.10, weight: 0.7, usdValue: 6.3 },
      { value: 10, width: 132, height: 69, thickness: 0.10, weight: 0.75, usdValue: 12.6 },
      { value: 20, width: 139, height: 73, thickness: 0.10, weight: 0.82, usdValue: 25.2 },
      { value: 50, width: 146, height: 77, thickness: 0.10, weight: 0.9, usdValue: 63 },
    ],
    defaultDenomIdx: 3,
  },
  KRW: {
    code: "KRW",
    name: "韩元",
    nameEn: "Korean Won",
    symbol: "₩",
    flag: "🇰🇷",
    color: "#3a6b8a",
    textureColor: "#7a9fc0",
    denominations: [
      { value: 1000,  width: 136, height: 68, thickness: 0.10, weight: 0.9, usdValue: 0.72 },
      { value: 5000,  width: 142, height: 68, thickness: 0.10, weight: 0.95, usdValue: 3.6 },
      { value: 10000, width: 148, height: 68, thickness: 0.10, weight: 1.0, usdValue: 7.2 },
      { value: 50000, width: 154, height: 68, thickness: 0.10, weight: 1.05, usdValue: 36 },
    ],
    defaultDenomIdx: 3, // 50000韩元
  },
};

/** 主展示的三种货币（需求 #1） */
export const MAIN_CURRENCIES = ["USD", "CNY", "JPY"];

/** 在对比模式下为三币赋予的 x 轴偏移颜色方案 */
export const CURRENCY_DEFAULT_DENOM = {
  USD: 100,
  CNY: 100,
  JPY: 10000,
};
