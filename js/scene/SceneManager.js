/**
 * Three.js 场景管理器
 * 负责：场景、相机、渲染器、光照、坐标轴、可拖拽基准点
 */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

export class SceneManager {
  constructor(container) {
    this.container = container;
    this.width = container.clientWidth;
    this.height = container.clientHeight;

    // 场景
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color("#f5f9fc");
    this.scene.fog = new THREE.Fog("#f5f9fc", 80, 300);

    // 相机
    this.camera = new THREE.PerspectiveCamera(
      45,
      this.width / this.height,
      0.01,
      5000
    );
    this.camera.position.set(15, 12, 18);

    // 渲染器
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(this.width, this.height);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    // 控制器
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.rotateSpeed = 0.8;
    this.controls.zoomSpeed = 0.9;
    this.controls.minDistance = 1;
    this.controls.maxDistance = 300;
    this.controls.mouseButtons = {
      LEFT: THREE.MOUSE.ROTATE,
      MIDDLE: THREE.MOUSE.DOLLY,
      RIGHT: THREE.MOUSE.PAN,
    };

    // 内容容器
    this.contentGroup = new THREE.Group();
    this.scene.add(this.contentGroup);

    // 光照
    this._setupLights();
    // 地面
    this._setupGround();
    // 基准点指示器
    this._setupPivotMarker();

    // 响应窗口
    window.addEventListener("resize", () => this._onResize());

    // 动画循环
    this._animate = this._animate.bind(this);
    this._animate();
  }

  _setupLights() {
    const ambient = new THREE.AmbientLight(0xffffff, 0.55);
    this.scene.add(ambient);

    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0xcbd5e1, 0.5);
    this.scene.add(hemi);

    const dir = new THREE.DirectionalLight(0xffffff, 0.9);
    dir.position.set(20, 40, 25);
    dir.castShadow = true;
    dir.shadow.mapSize.set(2048, 2048);
    dir.shadow.camera.near = 1;
    dir.shadow.camera.far = 120;
    dir.shadow.camera.left = -40;
    dir.shadow.camera.right = 40;
    dir.shadow.camera.top = 40;
    dir.shadow.camera.bottom = -40;
    dir.shadow.bias = -0.0005;
    this.scene.add(dir);
    this.dirLight = dir;

    const fill = new THREE.DirectionalLight(0xcfe8ff, 0.25);
    fill.position.set(-20, 15, -20);
    this.scene.add(fill);
  }

  _setupGround() {
    const geom = new THREE.PlaneGeometry(400, 400);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.95,
      metalness: 0.0,
    });
    const ground = new THREE.Mesh(geom, mat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = 0;
    ground.receiveShadow = true;
    this.scene.add(ground);
    this.ground = ground;

    // 网格
    const grid = new THREE.GridHelper(200, 80, 0xcbd5e1, 0xe2e8f0);
    grid.material.transparent = true;
    grid.material.opacity = 0.45;
    grid.position.y = 0.001;
    this.scene.add(grid);
    this.grid = grid;
  }

  _setupPivotMarker() {
    const group = new THREE.Group();
    const ringGeom = new THREE.RingGeometry(0.28, 0.4, 32);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    const ring = new THREE.Mesh(ringGeom, ringMat);
    ring.rotation.x = -Math.PI / 2;
    group.add(ring);

    const dotGeom = new THREE.SphereGeometry(0.12, 16, 16);
    const dotMat = new THREE.MeshBasicMaterial({ color: 0x10b981 });
    const dot = new THREE.Mesh(dotGeom, dotMat);
    dot.position.y = 0.02;
    group.add(dot);

    group.visible = false;
    this.scene.add(group);
    this.pivotMarker = group;
  }

  /** 显示基准点（短时间内） */
  flashPivotMarker() {
    this.pivotMarker.position.copy(this.controls.target);
    this.pivotMarker.visible = true;
    clearTimeout(this._pivotTimer);
    this._pivotTimer = setTimeout(() => {
      this.pivotMarker.visible = false;
    }, 1500);
  }

  /** 设置视角（自动聚焦内容） */
  focusOn(boundingBox, padding = 1.4) {
    const size = new THREE.Vector3();
    boundingBox.getSize(size);
    const center = new THREE.Vector3();
    boundingBox.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z);
    const fov = (this.camera.fov * Math.PI) / 180;
    const dist = (maxDim / 2 / Math.tan(fov / 2)) * padding;

    // 等轴视角方向
    const dir = new THREE.Vector3(1, 0.75, 1).normalize();
    const newPos = center.clone().add(dir.multiplyScalar(dist));

    this._tweenCamera(newPos, center);
  }

  _tweenCamera(targetPos, targetLookAt, duration = 800) {
    const startPos = this.camera.position.clone();
    const startTarget = this.controls.target.clone();
    const startTime = performance.now();
    const ease = (t) => 1 - Math.pow(1 - t, 3);

    const step = () => {
      const t = Math.min((performance.now() - startTime) / duration, 1);
      const k = ease(t);
      this.camera.position.lerpVectors(startPos, targetPos, k);
      this.controls.target.lerpVectors(startTarget, targetLookAt, k);
      this.controls.update();
      if (t < 1) requestAnimationFrame(step);
    };
    step();
  }

  resetView() {
    this._tweenCamera(
      new THREE.Vector3(15, 12, 18),
      new THREE.Vector3(0, 2, 0)
    );
  }

  _onResize() {
    this.width = this.container.clientWidth;
    this.height = this.container.clientHeight;
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.width, this.height);
  }

  _animate() {
    requestAnimationFrame(this._animate);
    this.controls.update();
    // 基准点标记跟随 target
    if (this.pivotMarker.visible) {
      this.pivotMarker.position.copy(this.controls.target);
    }
    this.renderer.render(this.scene, this.camera);
  }

  /** 清空内容容器中所有对象 */
  clearContent() {
    while (this.contentGroup.children.length > 0) {
      const obj = this.contentGroup.children[0];
      this.contentGroup.remove(obj);
      this._disposeObject(obj);
    }
  }

  _disposeObject(obj) {
    obj.traverse((child) => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        if (Array.isArray(child.material)) {
          child.material.forEach((m) => m.dispose());
        } else {
          child.material.dispose();
        }
      }
    });
  }
}
