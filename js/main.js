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
  const autoRefs = pickReferences(Math.max(maxDim, 10));
  const userRefs = REFERENCES.filter((r) => enabledRefs.has(r.id));
  const refsToShow = userRefs.length > 0 ? userRefs : autoRefs;

  // 世界缩放
  // 同时考虑货币和参照物中的最大尺寸
  const refMax = refsToShow.reduce(
    (max, r) => Math.max(max, r.width, r.height, r.depth),
    0
  );
  const overallMax = Math.max(maxDim, refMax, 50);
  const worldScale = computeWorldScale(overallMax);

  // ========= 构建货币堆叠 =========
  const stackGroup = buildStack(currency, denom, geo, worldScale);
  scene.contentGroup.add(stackGroup);

  // 堆叠的世界尺寸
  const sW = Math.max(geo.totalWidth * worldScale, denom.width * worldScale);
  const sH =
    (geo.strategy === "single"
      ? geo.totalHeight
      : geo.unitsY * geo.unitHeight) * worldScale;

  // 货币标签
  if (count > 0) {
    labels.add(
      `${currency.flag} ${currency.name} ${currency.symbol}${denom.value.toLocaleString()} × ${count.toLocaleString()}`,
      new THREE.Vector3(0, Math.max(sH, 0.3) + 0.6, 0),
      "currency"
    );
  } else {
    labels.add(
      `${currency.flag} ${currency.name} · 0 张`,
      new THREE.Vector3(0, 0.8, 0),
      "currency"
    );
  }

  // ========= 参照物放置 =========
  const gap = Math.max(overallMax * worldScale * 0.05, 0.8);
  let cursorX = sW / 2 + gap * 2;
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
  const usdTotal = denom.usdValue * count;
  const weight = denom.weight * count;
  ui.renderStats({
    items: [{ currency, denom, count, geo, usdTotal, weight }],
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

  // 参照物
  const autoRefs = pickReferences(Math.max(maxDim, 10));
  const userRefs = REFERENCES.filter((r) => enabledRefs.has(r.id));
  const refsToShow = userRefs.length > 0 ? userRefs : autoRefs;
  const refMax = refsToShow.reduce(
    (m, r) => Math.max(m, r.width, r.height, r.depth),
    0
  );
  const worldScale = computeWorldScale(Math.max(maxDim, refMax, 50));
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
  });
  ui.renderReferenceInfo(autoRefs, maxDim);
}

/* ==================== 标签更新循环 ==================== */
(function labelLoop() {
  const rect = container.getBoundingClientRect();
  labels.update(rect);
  requestAnimationFrame(labelLoop);
})();

/* ==================== 首次构建 ==================== */
rebuild();