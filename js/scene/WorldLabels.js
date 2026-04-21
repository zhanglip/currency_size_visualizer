/**
 * 世界标签系统（HTML overlay）
 * 将 3D 坐标投影到屏幕，显示 tooltip 标签
 */
import * as THREE from "three";

export class WorldLabels {
  constructor(container, camera) {
    this.container = container;
    this.camera = camera;
    this.labels = []; // { el, target: Vector3, visible }
    this._tmpV = new THREE.Vector3();
  }

  /** 添加一个标签 */
  add(text, worldPos, type = "currency") {
    const el = document.createElement("div");
    el.className = `world-label ${type}-label`;
    const inner = document.createElement("div");
    inner.className = "world-label-inner";
    inner.innerHTML = text;
    el.appendChild(inner);
    this.container.appendChild(el);
    const entry = {
      el,
      target: worldPos.clone(),
      type,
    };
    this.labels.push(entry);
    return entry;
  }

  /** 清空所有 */
  clear() {
    this.labels.forEach((l) => l.el.remove());
    this.labels = [];
  }

  /** 每帧更新位置 */
  update(rect) {
    const halfW = rect.width / 2;
    const halfH = rect.height / 2;
    this.labels.forEach(({ el, target }) => {
      this._tmpV.copy(target).project(this.camera);
      const x = this._tmpV.x * halfW + halfW;
      const y = -this._tmpV.y * halfH + halfH;
      // 超出视窗或背对相机
      const behind = this._tmpV.z > 1;
      if (behind) {
        el.style.display = "none";
      } else {
        el.style.display = "block";
        el.style.left = `${x}px`;
        el.style.top = `${y}px`;
      }
    });
  }
}