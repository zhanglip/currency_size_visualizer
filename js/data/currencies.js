/**
 * 各国法定货币物理规格数据
 * 所有尺寸单位：毫米 (mm)
 * 所有重量单位：克 (g)
 * usdValue: 每张纸币兑换美元的参考汇率（2024年）
 * imageUrl: 该面值纸币正面真实图片（用于 3D 顶/底面贴图）
 */

// 统一的图片 URL 常量（避免字符串在多处散落）
// USD 各面值
const IMG_USD_1   = "./images/usd_1.jpg";
const IMG_USD_5   = "./images/usd_5.jpg";
const IMG_USD_10  = "./images/usd_10.jpg";
const IMG_USD_20  = "./images/usd_20.jpg";
const IMG_USD_50  = "./images/usd_50.jpg";
const IMG_USD_100 = "./images/usd_100.jpg";

// CNY 各面值
const IMG_CNY_1   = "./images/cny_1.jpg";
const IMG_CNY_5   = "./images/cny_5.jpg";
const IMG_CNY_10  = "./images/cny_10.jpg";
const IMG_CNY_20  = "./images/cny_20.jpg";
const IMG_CNY_50  = "./images/cny_50.jpg";
const IMG_CNY_100 = "./images/cny_100.jpg";

// JPY 各面值
const IMG_JPY_1000  = "./images/jpy_1000.jpg";
const IMG_JPY_2000  = "./images/jpy_2000.jpg";
const IMG_JPY_5000  = "./images/jpy_5000.jpg";
const IMG_JPY_10000 = "./images/jpy_10000.jpg";

// EUR 各面值
const IMG_EUR_5   = "./images/eur_5.png";
const IMG_EUR_10  = "./images/eur_10.png";
const IMG_EUR_20  = "./images/eur_20.jpg";
const IMG_EUR_50  = "./images/eur_50.jpg";
const IMG_EUR_100 = "./images/eur_100.jpg";
const IMG_EUR_200 = "./images/eur_200.jpg";

// GBP 各面值
const IMG_GBP_5  = "./images/gbp_5.jpg";
const IMG_GBP_10 = "./images/gbp_10.jpg";
const IMG_GBP_20 = "./images/gbp_20.jpg";
const IMG_GBP_50 = "./images/gbp_50.jpg";

// KRW 各面值
const IMG_KRW_1000  = "./images/krw_1000.jpg";
const IMG_KRW_5000  = "./images/krw_5000.jpg";
const IMG_KRW_10000 = "./images/krw_10000.jpg";
const IMG_KRW_50000 = "./images/krw_50000.jpg";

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
      { value: 1,   width: 156.1, height: 66.3, thickness: 0.11, weight: 1.0, usdValue: 1,   imageUrl: IMG_USD_1   },
      { value: 5,   width: 156.1, height: 66.3, thickness: 0.11, weight: 1.0, usdValue: 5,   imageUrl: IMG_USD_5   },
      { value: 10,  width: 156.1, height: 66.3, thickness: 0.11, weight: 1.0, usdValue: 10,  imageUrl: IMG_USD_10  },
      { value: 20,  width: 156.1, height: 66.3, thickness: 0.11, weight: 1.0, usdValue: 20,  imageUrl: IMG_USD_20  },
      { value: 50,  width: 156.1, height: 66.3, thickness: 0.11, weight: 1.0, usdValue: 50,  imageUrl: IMG_USD_50  },
      { value: 100, width: 156.1, height: 66.3, thickness: 0.11, weight: 1.0, usdValue: 100, imageUrl: IMG_USD_100 },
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
      { value: 1,   width: 130, height: 63, thickness: 0.10, weight: 0.8,  usdValue: 0.14657,  imageUrl: IMG_CNY_1   },
      { value: 5,   width: 135, height: 63, thickness: 0.10, weight: 0.85, usdValue: 0.73283,  imageUrl: IMG_CNY_5   },
      { value: 10,  width: 140, height: 70, thickness: 0.10, weight: 0.9,  usdValue: 1.46567,  imageUrl: IMG_CNY_10  },
      { value: 20,  width: 145, height: 70, thickness: 0.10, weight: 0.95, usdValue: 2.93133,  imageUrl: IMG_CNY_20  },
      { value: 50,  width: 150, height: 70, thickness: 0.10, weight: 1.0,  usdValue: 7.32833,  imageUrl: IMG_CNY_50  },
      { value: 100, width: 155, height: 77, thickness: 0.10, weight: 1.15, usdValue: 14.65666, imageUrl: IMG_CNY_100 },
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
      { value: 1000,  width: 150, height: 76, thickness: 0.10, weight: 1.0,  usdValue: 6.27390,  imageUrl: IMG_JPY_1000  },
      { value: 2000,  width: 154, height: 76, thickness: 0.10, weight: 1.0,  usdValue: 12.54782, imageUrl: IMG_JPY_2000  },
      { value: 5000,  width: 156, height: 76, thickness: 0.10, weight: 1.0,  usdValue: 31.36955, imageUrl: IMG_JPY_5000  },
      { value: 10000, width: 160, height: 76, thickness: 0.10, weight: 1.0, usdValue: 62.73910, imageUrl: IMG_JPY_10000 },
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
      { value: 5,   width: 120, height: 62, thickness: 0.10, weight: 0.63, usdValue: 5.87475,   imageUrl: IMG_EUR_5   },
      { value: 10,  width: 127, height: 67, thickness: 0.10, weight: 0.72, usdValue: 11.74951,  imageUrl: IMG_EUR_10  },
      { value: 20,  width: 133, height: 72, thickness: 0.10, weight: 0.81, usdValue: 23.49902,  imageUrl: IMG_EUR_20  },
      { value: 50,  width: 140, height: 77, thickness: 0.10, weight: 0.92, usdValue: 58.74756,  imageUrl: IMG_EUR_50  },
      { value: 100, width: 147, height: 77, thickness: 0.10, weight: 1.02, usdValue: 117.49512, imageUrl: IMG_EUR_100 },
      { value: 200, width: 153, height: 77, thickness: 0.10, weight: 1.11, usdValue: 234.99024, imageUrl: IMG_EUR_200 },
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
      { value: 5,  width: 125, height: 65, thickness: 0.10, weight: 0.7,  usdValue: 6.75493,  imageUrl: IMG_GBP_5  },
      { value: 10, width: 132, height: 69, thickness: 0.10, weight: 0.75, usdValue: 13.50986, imageUrl: IMG_GBP_10 },
      { value: 20, width: 139, height: 73, thickness: 0.10, weight: 0.82, usdValue: 27.01973, imageUrl: IMG_GBP_20 },
      { value: 50, width: 146, height: 77, thickness: 0.10, weight: 0.9,  usdValue: 67.54931, imageUrl: IMG_GBP_50 },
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
      { value: 1000,  width: 136, height: 68, thickness: 0.10, weight: 0.9,  usdValue: 0.67559,  imageUrl: IMG_KRW_1000  },
      { value: 5000,  width: 142, height: 68, thickness: 0.10, weight: 0.95, usdValue: 3.37792,  imageUrl: IMG_KRW_5000  },
      { value: 10000, width: 148, height: 68, thickness: 0.10, weight: 1.0,  usdValue: 6.75585,  imageUrl: IMG_KRW_10000 },
      { value: 50000, width: 154, height: 68, thickness: 0.10, weight: 1.05, usdValue: 33.77922, imageUrl: IMG_KRW_50000 },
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