/**
 * 世界标签系统（HTML overlay）
 * 将 3D 坐标投影到屏幕，显示 tooltip 标签
 * 采用 DOM 复用池：clear 不销毁节点，add 优先复用，彻底消除 rebuild 时的闪烁
 */
import * as THREE from "three";

export class WorldLabels {
  constructor(container, camera) {
    this.container = container;
    this.camera = camera;
    this.labels = [];   // 当前帧活跃的标签 { el, target, type }
    this._pool = [];    // 空闲节点池
    this._tmpV = new THREE.Vector3();
  }

  /** 清空活跃标签（节点归还到池，不从 DOM 移除） */
  clear() {
    this.labels.forEach((l) => {
      l.el.style.display = "none";
      this._pool.push(l.el);
    });
    this.labels = [];
  }

  /** 添加一个标签（优先从池中复用节点） */
  add(text, worldPos, type = "currency") {
    let el = this._pool.pop();
    if (el) {
      // 复用：重置 class 和内容
      el.className = `world-label ${type}-label`;
      el.firstChild.innerHTML = text;
    } else {
      // 首次创建
      el = document.createElement("div");
      el.className = `world-label ${type}-label`;
      const inner = document.createElement("div");
      inner.className = "world-label-inner";
      inner.innerHTML = text;
      el.appendChild(inner);
      this.container.appendChild(el);
    }
    el.style.display = "none"; // 先隐藏，等 update 定位后再显示
    const entry = { el, target: worldPos.clone(), type };
    this.labels.push(entry);
    return entry;
  }

  /** 每帧更新位置 */
  update(rect) {
    const halfW = rect.width / 2;
    const halfH = rect.height / 2;
    this.labels.forEach(({ el, target }) => {
      this._tmpV.copy(target).project(this.camera);
      const x = this._tmpV.x * halfW + halfW;
      const y = -this._tmpV.y * halfH + halfH;
      const behind = this._tmpV.z > 1;
      if (behind) {
        el.style.display = "none";
      } else {
        el.style.display = "block";
        el.style.left = `${x}px`;
        el.style.top  = `${y}px`;
      }
    });
  }
}