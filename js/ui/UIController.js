/**
 * UI 控制器
 * 负责：货币选择、面值选择、数量滑块、预设按钮、统计面板更新等
 */
import { CURRENCIES, MAIN_CURRENCIES } from "../data/currencies.js";
import { REFERENCES } from "../data/references.js";
import {
  sliderToCount,
  countToSlider,
  formatCount,
  formatDimension,
  formatVolume,
  formatWeight,
  formatUSD,
} from "../utils/format.js";

export class UIController {
  constructor({ onChange, onModeChange, onResetView, onToggleRef }) {
    this.onChange = onChange;
    this.onModeChange = onModeChange;
    this.onResetView = onResetView;
    this.onToggleRef = onToggleRef;

    this.state = {
      mode: "single", // 'single' | 'compare'
      currencyCode: "USD",
      denomIdx: CURRENCIES.USD.defaultDenomIdx,
      count: 1,
      enabledRefs: new Set(), // 自动选择
    };

    this._buildCurrencyGrid();
    this._buildDenomList();
    this._buildRefToggles();
    this._bindSlider();
    this._bindPresets();
    this._bindCountInput();
    this._bindModeButtons();
    this._bindResetBtn();

    // 初始渲染
    this._updateSlider();
    this._updateDenomList();
  }

  /* ============ 构建 UI ============ */
  _buildCurrencyGrid() {
    const grid = document.getElementById("currency-grid");
    grid.innerHTML = "";
    Object.values(CURRENCIES).forEach((c) => {
      const card = document.createElement("button");
      card.className = "currency-card";
      card.dataset.code = c.code;
      card.innerHTML = `
        <span class="flag">${c.flag}</span>
        <span class="code">${c.code}</span>
        <span class="text-[10px] text-slate-400">${c.name}</span>
      `;
      if (c.code === this.state.currencyCode) card.classList.add("active");
      card.addEventListener("click", () => {
        this._setCurrency(c.code);
      });
      grid.appendChild(card);
    });
  }

  _buildDenomList() {
    this._updateDenomList();
  }

  _updateDenomList() {
    const list = document.getElementById("denomination-list");
    list.innerHTML = "";
    const currency = CURRENCIES[this.state.currencyCode];
    currency.denominations.forEach((d, i) => {
      const chip = document.createElement("button");
      chip.className = "denom-chip";
      chip.textContent = `${currency.symbol}${d.value.toLocaleString()}`;
      if (i === this.state.denomIdx) chip.classList.add("active");
      chip.addEventListener("click", () => {
        this.state.denomIdx = i;
        this._updateDenomList();
        this._notifyChange();
      });
      list.appendChild(chip);
    });
  }

  _buildRefToggles() {
    const container = document.getElementById("reference-toggles");
    container.innerHTML = "";
    REFERENCES.forEach((r) => {
      const chip = document.createElement("button");
      chip.className = "ref-chip";
      chip.dataset.id = r.id;
      chip.innerHTML = `<span>${r.icon}</span><span>${r.name}</span>`;
      chip.title = r.description;
      chip.addEventListener("click", () => {
        if (this.state.enabledRefs.has(r.id)) {
          this.state.enabledRefs.delete(r.id);
          chip.classList.remove("active");
        } else {
          this.state.enabledRefs.add(r.id);
          chip.classList.add("active");
        }
        this.onToggleRef && this.onToggleRef(this.state.enabledRefs);
      });
      container.appendChild(chip);
    });
  }

  _bindSlider() {
    const slider = document.getElementById("count-slider");
    slider.value = countToSlider(this.state.count);
    let rafPending = false;
    slider.addEventListener("input", () => {
      const v = parseInt(slider.value, 10);
      const count = sliderToCount(v);
      this.state.count = count;
      this._updateCountDisplay();
      this._updateSliderFill(slider);
      if (!rafPending) {
        rafPending = true;
        requestAnimationFrame(() => {
          rafPending = false;
          this._notifyChange();
        });
      }
    });
    this._updateSliderFill(slider);
  }

  _updateSliderFill(slider) {
    const pct = (slider.value / slider.max) * 100;
    slider.style.setProperty("--progress", `${pct}%`);
  }

  _updateSlider() {
    const slider = document.getElementById("count-slider");
    slider.value = countToSlider(this.state.count);
    this._updateSliderFill(slider);
    this._updateCountDisplay();
  }

  _updateCountDisplay() {
    document.getElementById("count-display").textContent =
      formatCount(this.state.count);
    const inp = document.getElementById("count-input");
    if (document.activeElement !== inp) {
      inp.value = this.state.count;
    }
  }

  _bindPresets() {
    document.querySelectorAll(".preset-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const v = parseInt(btn.dataset.preset, 10);
        this.state.count = v;
        this._updateSlider();
        this._notifyChange();
      });
    });
  }

  _bindCountInput() {
    const inp = document.getElementById("count-input");
    const commit = () => {
      let v = parseInt(inp.value, 10);
      if (isNaN(v) || v < 0) v = 0;
      if (v > 1000000) v = 1000000;
      this.state.count = v;
      this._updateSlider();
      this._notifyChange();
    };
    inp.addEventListener("change", commit);
    inp.addEventListener("blur", commit);
    inp.addEventListener("keydown", (e) => {
      if (e.key === "Enter") commit();
    });
  }

  _bindModeButtons() {
    const s = document.getElementById("mode-single");
    const c = document.getElementById("mode-compare");
    s.addEventListener("click", () => {
      if (this.state.mode === "single") return;
      this.state.mode = "single";
      s.classList.add("active");
      c.classList.remove("active");
      document.getElementById("compare-section").classList.add("hidden");
      this.onModeChange && this.onModeChange("single");
    });
    c.addEventListener("click", () => {
      if (this.state.mode === "compare") return;
      this.state.mode = "compare";
      c.classList.add("active");
      s.classList.remove("active");
      document.getElementById("compare-section").classList.remove("hidden");
      this.onModeChange && this.onModeChange("compare");
    });
  }

  _bindResetBtn() {
    document
      .getElementById("btn-reset-view")
      .addEventListener("click", () => {
        this.onResetView && this.onResetView();
      });
  }

  _setCurrency(code) {
    if (this.state.currencyCode === code) return;
    this.state.currencyCode = code;
    this.state.denomIdx = CURRENCIES[code].defaultDenomIdx;
    document
      .querySelectorAll(".currency-card")
      .forEach((card) =>
        card.classList.toggle("active", card.dataset.code === code)
      );
    this._updateDenomList();
    this._notifyChange();
  }

  _notifyChange() {
    this.onChange && this.onChange(this.getSnapshot());
  }

  getSnapshot() {
    const currency = CURRENCIES[this.state.currencyCode];
    const denom = currency.denominations[this.state.denomIdx];
    return {
      mode: this.state.mode,
      currencyCode: this.state.currencyCode,
      currency,
      denom,
      count: this.state.count,
      enabledRefs: new Set(this.state.enabledRefs),
    };
  }

  /**
   * 更新统计面板
   * @param {Object} stats  { items: [ { currency, geo, denom, count, usdTotal, weight } ] }
   */
  renderStats(stats) {
    const container = document.getElementById("stats-container");
    container.innerHTML = "";

    stats.items.forEach((item, idx) => {
      const card = document.createElement("div");
      card.className = "space-y-2";
      if (idx > 0) card.classList.add("pt-3", "mt-2", "border-t", "border-slate-200/60");

      if (stats.items.length > 1) {
        card.innerHTML += `
          <div class="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <span>${item.currency.flag}</span>
            <span>${item.currency.name}</span>
          </div>
        `;
      }

      // 美元价值（大号）
      card.innerHTML += `
        <div class="flex items-baseline justify-between">
          <span class="text-xs text-slate-500">总美元价值</span>
          <span class="stat-value-big">${formatUSD(item.usdTotal)}</span>
        </div>
      `;

      // 其他数据
      const rows = [
        [
          "面值 × 数量",
          `${item.currency.symbol}${item.denom.value.toLocaleString()} × ${formatCount(item.count)}`,
        ],
        ["总长度", formatDimension(item.geo.totalWidth)],
        ["总宽度", formatDimension(item.geo.totalDepth)],
        ["总高度", formatDimension(item.geo.totalHeight)],
        ["总体积", formatVolume(
          item.geo.totalWidth * item.geo.totalDepth * item.geo.totalHeight
        )],
        ["总重量", formatWeight(item.denom.weight * item.count)],
      ];
      rows.forEach(([label, value]) => {
        card.innerHTML += `
          <div class="stat-item">
            <span class="label">${label}</span>
            <span class="value">${value}</span>
          </div>
        `;
      });
      container.appendChild(card);
    });

    // 等值黄金卡片
    if (stats.gold) {
      const g = stats.gold;
      const goldCard = document.createElement("div");
      goldCard.className =
        "mt-3 pt-3 border-t border-slate-200/60 space-y-2";
      const sideStr =
        g.sideMm <= 0
          ? "—"
          : g.sideMm < 10
          ? `${g.sideMm.toFixed(2)} mm`
          : g.sideMm < 1000
          ? `${(g.sideMm / 10).toFixed(2)} cm`
          : `${(g.sideMm / 1000).toFixed(3)} m`;
      const weightStr =
        g.grams <= 0
          ? "—"
          : g.grams < 1000
          ? `${g.grams.toFixed(2)} g`
          : g.grams < 1_000_000
          ? `${(g.grams / 1000).toFixed(2)} kg`
          : `${(g.grams / 1_000_000).toFixed(2)} 吨`;
      const baseHint = stats.goldBase
        ? `<span class="text-[10px] text-amber-600/80">（基于 ${stats.goldBase} 价值）</span>`
        : "";
      goldCard.innerHTML = `
        <div class="flex items-center gap-2 text-sm font-semibold text-amber-700">
          <span>🟨</span>
          <span>等值黄金</span>
          ${baseHint}
        </div>
        <div class="stat-item gold-stat">
          <span class="label">立方体边长</span>
          <span class="value">${sideStr}</span>
        </div>
        <div class="stat-item gold-stat">
          <span class="label">黄金质量</span>
          <span class="value">${weightStr}</span>
        </div>
        <div class="text-[10px] text-slate-400 leading-relaxed pt-0.5">
          按 $153.38/g、密度 19.32 g/cm³ 估算
        </div>
      `;
      container.appendChild(goldCard);
    }

    // 堆叠方式说明
    const stackInfo = document.getElementById("stack-info");
    const firstGeo = stats.items[0]?.geo;
    if (firstGeo) {
      if (firstGeo.strategy === "single") {
        stackInfo.innerHTML = `单堆模式：${stats.items[0].count} 张纸币垂直叠加。`;
      } else {
        stackInfo.innerHTML = `
          立方堆叠：每个小立方体含 <b class="text-slate-700">1万张</b> 纸币<br/>
          共 ${firstGeo.totalUnits} 个立方体，网格 ${firstGeo.unitsX}×${firstGeo.unitsZ}，共 ${firstGeo.unitsY} 层。
        `;
      }
    }
  }

  /** 从外部更新参考物匹配信息 */
  renderReferenceInfo(autoPickedRefs, maxDimMm) {
    const info = document.getElementById("reference-info");
    if (!autoPickedRefs || autoPickedRefs.length === 0) {
      info.textContent = "暂无合适参照物";
      return;
    }
    const dimStr = formatDimension(maxDimMm);
    info.innerHTML = `
      当前最大尺寸 <b class="text-slate-700">${dimStr}</b>，已自动匹配：
      <div class="mt-1.5 flex flex-wrap gap-1.5">
        ${autoPickedRefs
          .map(
            (r) =>
              `<span class="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-50 text-amber-700 rounded-full text-[11px]">${r.icon} ${r.name}</span>`
          )
          .join("")}
      </div>
    `;
  }
}