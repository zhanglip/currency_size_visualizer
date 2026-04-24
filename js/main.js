/**
 * 主入口
 * 整合：SceneManager、CurrencyStack、ReferenceModels、WorldLabels、UIController
 */
import * as THREE from "three";
import { SceneManager } from "./scene/SceneManager.js";
import { buildStack } from "./scene/CurrencyStack.js";
import { buildReference } from "./scene/ReferenceModels.js";
import { WorldLabels } from "./scene/WorldLabels.js";
import { UIController } from "./ui/UIController.js";
import { CURRENCIES, MAIN_CURRENCIES, CURRENCY_DEFAULT_DENOM } from "./data/currencies.js";
import { REFERENCES, pickReferences } from "./data/references.js";
import { computeGold, buildGoldCube } from "./scene/GoldCube.js";
import {
  computeStackGeometry,
  computeWorldScale,
} from "./utils/format.js";

/* ==================== 初始化场景 ==================== */
const container = document.getElementById("canvas-container");
const scene = new SceneManager(container);

// 标签容器
const labels = new WorldLabels(container, scene.camera);

/* ==================== 初始化 UI ==================== */
const ui = new UIController({
  onChange: () => rebuild(),
  onModeChange: () => rebuild(),
  onResetView: () => scene.resetView(),
  onToggleRef: () => rebuild(),
});

/* ==================== 拖拽基准点 ==================== */
(function setupPivotDrag() {
  const controls = scene.controls;
  const pivotHint = document.getElementById("pivot-hint");
  // 右键拖动时提示
  let dragging = false;
  controls.addEventListener("start", () => {
    dragging = true;
  });
  controls.addEventListener("end", () => {
    dragging = false;
    pivotHint.style.opacity = 0;
  });
  // 右键按下时闪烁基准点
  container.addEventListener("mousedown", (e) => {
    if (e.button === 2 || e.shiftKey) {
      scene.flashPivotMarker();
      pivotHint.style.opacity = 1;
      setTimeout(() => (pivotHint.style.opacity = 0), 1200);
    }
  });
  container.addEventListener("contextmenu", (e) => e.preventDefault());
})();

/* ==================== 重建场景 ==================== */
function rebuild() {
  const snap = ui.getSnapshot();
  scene.clearContent();
  labels.clear();

  if (snap.mode === "single") {
    renderSingleMode(snap);
  } else {
    renderCompareMode(snap);
  }
}

/* ==================== 单币模式 ==================== */
function renderSingleMode(snap) {
  const { currency, denom, count, enabledRefs } = snap;
  const geo = computeStackGeometry(denom, count);

  // 参照物自动匹配（若用户未手动选择）
  const maxDim = Math.max(geo.totalWidth, geo.totalDepth, geo.totalHeight, denom.width);
  const autoRefs = pickReferences(count);
  const userRefs = REFERENCES.filter((r) => enabledRefs.has(r.id));
  const refsToShow = userRefs.length > 0 ? userRefs : autoRefs;

  // 等值黄金
  const usdTotal = denom.usdValue * count;
  const gold = computeGold(usdTotal);

  // 世界缩放
  // 同时考虑货币、参照物、黄金立方体中的最大尺寸
  const refMax = refsToShow.reduce(
    (max, r) => Math.max(max, r.width, r.height, r.depth),
    0
  );
  const overallMax = Math.max(maxDim, refMax, gold.sideMm, 50);
  const worldScale = computeWorldScale(overallMax);

  // ========= 构建货币堆叠 =========
  // 堆叠的世界尺寸
  const sW = Math.max(geo.totalWidth * worldScale, denom.width * worldScale);
  const sH =
    (geo.strategy === "single"
      ? geo.totalHeight
      : geo.unitsY * geo.unitHeight) * worldScale;

  const stackGroup = buildStack(currency, denom, geo, worldScale);
  // 右对齐：stackGroup 内部以 X=0 居中，向左偏移半宽使右边缘固定在 X=0
  // 纸币增多时向左扩展（黄箭头方向），参照物始终紧贴右边缘
  stackGroup.position.x = -sW / 2;
  scene.contentGroup.add(stackGroup);

  // 货币标签（跟随堆叠中心）
  if (count > 0) {
    labels.add(
      `${currency.flag} ${currency.name} ${currency.symbol}${denom.value.toLocaleString()} × ${count.toLocaleString()}`,
      new THREE.Vector3(-sW / 2, Math.max(sH, 0.3) + 0.6, 0),
      "currency"
    );
  } else {
    labels.add(
      `${currency.flag} ${currency.name} · 0 张`,
      new THREE.Vector3(-sW / 2, 0.8, 0),
      "currency"
    );
  }

  // ========= 参照物放置（从纸币右边缘 X=0 开始，间距固定）=========
  const gap = Math.max(overallMax * worldScale * 0.05, 0.8);
  let cursorX = gap * 2;
  refsToShow.forEach((ref) => {
    const refMesh = buildReference(ref, worldScale);
    const rW = ref.width * worldScale;
    // 微抬 0.003 世界单位，避免与地面 / 网格 Z-fighting
    refMesh.position.set(cursorX + rW / 2, 0.003, 0);
    scene.contentGroup.add(refMesh);

    labels.add(
      `${ref.icon} ${ref.name}`,
      new THREE.Vector3(
        cursorX + rW / 2,
        ref.height * worldScale + 0.4,
        0
      ),
      "ref"
    );

    cursorX += rW + gap;
  });

  // ========= 常驻：等值黄金立方体 =========
  const goldGroup = buildGoldCube(gold.sideMm, worldScale);
  const goldHalfW = goldGroup.userData.halfW || 0.15;
  goldGroup.position.set(cursorX + goldHalfW, 0, 0);
  scene.contentGroup.add(goldGroup);
  const goldLabelText =
    gold.sideMm > 0
      ? `🟨 等值黄金 · ${formatGoldSide(gold.sideMm)}`
      : `🟨 等值黄金 · 0`;
  labels.add(
    goldLabelText,
    new THREE.Vector3(
      cursorX + goldHalfW,
      (goldGroup.userData.topY || 0) + 0.4,
      0
    ),
    "gold"
  );
  cursorX += goldHalfW * 2 + gap;

  // ========= 自动聚焦 =========
  const box = new THREE.Box3().setFromObject(scene.contentGroup);
  const size = new THREE.Vector3();
  box.getSize(size);
  if (isFinite(box.min.x) && size.length() > 0.01) {
    scene.focusOn(box, 1.5);
  } else {
    // 空场景时使用默认视角
    scene.resetView();
  }

  // ========= 更新 UI =========
  const weight = denom.weight * count;
  ui.renderStats({
    items: [{ currency, denom, count, geo, usdTotal, weight }],
    gold,
  });
  ui.renderReferenceInfo(autoRefs, maxDim);
}

/* ==================== 对比模式 ==================== */
function renderCompareMode(snap) {
  const { count, enabledRefs } = snap;

  // 三币数据
  const threeItems = MAIN_CURRENCIES.map((code) => {
    const currency = CURRENCIES[code];
    const defaultValue = CURRENCY_DEFAULT_DENOM[code];
    const denom =
      currency.denominations.find((d) => d.value === defaultValue) ||
      currency.denominations[currency.defaultDenomIdx];
    const geo = computeStackGeometry(denom, count);
    return { currency, denom, count, geo };
  });

  // 确定世界缩放（以三者中最大尺寸为准）
  const maxDim = threeItems.reduce((mx, it) => {
    return Math.max(
      mx,
      it.geo.totalWidth,
      it.geo.totalDepth,
      it.geo.totalHeight,
      it.denom.width
    );
  }, 0);

  // 对比模式：使用美元价值最大的那一币作为黄金基准，避免三块金子堆太多
  // 这里选"美元最高"的一种
  const bestItem = threeItems.reduce((best, it) => {
    const usd = it.denom.usdValue * it.count;
    return usd > (best ? best.denom.usdValue * best.count : -1) ? it : best;
  }, null);
  const goldUsd = bestItem ? bestItem.denom.usdValue * bestItem.count : 0;
  const gold = computeGold(goldUsd);

  // 参照物
  const autoRefs = pickReferences(count);
  const userRefs = REFERENCES.filter((r) => enabledRefs.has(r.id));
  const refsToShow = userRefs.length > 0 ? userRefs : autoRefs;
  const refMax = refsToShow.reduce(
    (m, r) => Math.max(m, r.width, r.height, r.depth),
    0
  );
  const worldScale = computeWorldScale(
    Math.max(maxDim, refMax, gold.sideMm, 50)
  );
  const gap = Math.max(maxDim * worldScale * 0.05, 1.2);

  // 三币横向排列
  const worldWidths = threeItems.map((it) =>
    Math.max(it.geo.totalWidth, it.denom.width) * worldScale
  );
  const totalWidth =
    worldWidths.reduce((a, b) => a + b, 0) + gap * (threeItems.length - 1);
  let cursorX = -totalWidth / 2;

  threeItems.forEach((it, i) => {
    const w = worldWidths[i];
    const sH =
      (it.geo.strategy === "single"
        ? it.geo.totalHeight
        : it.geo.unitsY * it.geo.unitHeight) * worldScale;
    const stack = buildStack(it.currency, it.denom, it.geo, worldScale);
    stack.position.x = cursorX + w / 2;
    scene.contentGroup.add(stack);

    if (count > 0) {
      labels.add(
        `${it.currency.flag} ${it.currency.name} ${it.currency.symbol}${it.denom.value.toLocaleString()}`,
        new THREE.Vector3(cursorX + w / 2, Math.max(sH, 0.3) + 0.6, 0),
        "currency"
      );
    } else {
      labels.add(
        `${it.currency.flag} ${it.currency.name} · 0 张`,
        new THREE.Vector3(cursorX + w / 2, 0.8, 0),
        "currency"
      );
    }

    cursorX += w + gap;
  });

  // 参照物放在右侧
  cursorX = cursorX + gap;
  refsToShow.forEach((ref) => {
    const refMesh = buildReference(ref, worldScale);
    const rW = ref.width * worldScale;
    refMesh.position.set(cursorX + rW / 2, 0.003, 0);
    scene.contentGroup.add(refMesh);
    labels.add(
      `${ref.icon} ${ref.name}`,
      new THREE.Vector3(
        cursorX + rW / 2,
        ref.height * worldScale + 0.4,
        0
      ),
      "ref"
    );
    cursorX += rW + gap;
  });

  // ========= 常驻：等值黄金立方体（以美元价值最高的一币为基准） =========
  const goldGroup = buildGoldCube(gold.sideMm, worldScale);
  const goldHalfW = goldGroup.userData.halfW || 0.15;
  goldGroup.position.set(cursorX + goldHalfW, 0, 0);
  scene.contentGroup.add(goldGroup);
  const goldLabelText =
    gold.sideMm > 0
      ? `🟨 等值黄金 · ${formatGoldSide(gold.sideMm)}${
          bestItem ? ` (${bestItem.currency.code})` : ""
        }`
      : `🟨 等值黄金 · 0`;
  labels.add(
    goldLabelText,
    new THREE.Vector3(
      cursorX + goldHalfW,
      (goldGroup.userData.topY || 0) + 0.4,
      0
    ),
    "gold"
  );
  cursorX += goldHalfW * 2 + gap;

  // 自动聚焦
  const box = new THREE.Box3().setFromObject(scene.contentGroup);
  const size = new THREE.Vector3();
  box.getSize(size);
  if (isFinite(box.min.x) && size.length() > 0.01) {
    scene.focusOn(box, 1.5);
  } else {
    scene.resetView();
  }

  // 更新 UI
  ui.renderStats({
    items: threeItems.map((it) => ({
      ...it,
      usdTotal: it.denom.usdValue * it.count,
      weight: it.denom.weight * it.count,
    })),
    gold,
    goldBase: bestItem ? bestItem.currency.code : null,
  });
  ui.renderReferenceInfo(autoRefs, maxDim);
}

/* ==================== 工具 ==================== */
function formatGoldSide(mm) {
  if (mm < 10) return `${mm.toFixed(2)} mm 边长`;
  if (mm < 1000) return `${(mm / 10).toFixed(2)} cm 边长`;
  return `${(mm / 1000).toFixed(2)} m 边长`;
}

/* ==================== 标签更新循环 ==================== */
(function labelLoop() {
  const rect = container.getBoundingClientRect();
  labels.update(rect);
  requestAnimationFrame(labelLoop);
})();

/* ==================== 首次构建 ==================== */
rebuild();