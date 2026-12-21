import * as THREE from 'three';

const BEST_SCORE_KEY = 'stackTower3d_bestScore';
const BLOCK_HEIGHT = 0.55;
const INITIAL_SIZE = 3.2;
const MOVE_BOUNDS = 4.3;
const PERFECT_TOLERANCE = 0.14;
const BASE_SPEED = 3.2;
const MAX_SPEED = 8.4;

export class StackTowerGame {
  constructor(canvas, sound, callbacks = {}) {
    this.canvas = canvas;
    this.sound = sound;
    this.callbacks = callbacks;

    this.state = 'menu'; // 'menu' | 'playing' | 'paused' | 'gameover'
    this.score = 0;
    this.bestScore = Number(localStorage.getItem(BEST_SCORE_KEY) || 0);
    this.combo = 0;
    this.level = 0;
    this.revivedThisRun = false;
    this.baseHue = Math.floor(Math.random() * 360);

    this.stack = [];
    this.fallingPieces = [];
    this.particles = [];
    this.rings = [];
    this.activeBlock = null;

    this.cameraTargetY = 1.5;
    this.cameraZoomOffset = 0;
    this.lastTime = 0;
    this.rafId = null;

    this._initThree();
    this._buildInitialTower();
    this._updateBackground(0);
    this._startLoop();
  }

  _initThree() {
    this.scene = new THREE.Scene();

    const aspect = window.innerWidth / window.innerHeight;
    const d = this._getFrustumSize(aspect);
    this.camera = new THREE.OrthographicCamera(-d * aspect, d * aspect, d, -d, 0.1, 100);
    this.camera.position.set(10, 10, 10);
    this.camera.lookAt(0, this.cameraTargetY, 0);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const ambient = new THREE.AmbientLight(0xffffff, 0.68);
    this.scene.add(ambient);

    const hemi = new THREE.HemisphereLight(0xeef2ff, 0x1e293b, 0.45);
    this.scene.add(hemi);

    this.dirLight = new THREE.DirectionalLight(0xffffff, 1.05);
    this.dirLight.position.set(8, 18, 10);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.width = 2048;
    this.dirLight.shadow.mapSize.height = 2048;
    this.dirLight.shadow.camera.near = 1;
    this.dirLight.shadow.camera.far = 45;
    const s = 7;
    this.dirLight.shadow.camera.left = -s;
    this.dirLight.shadow.camera.right = s;
    this.dirLight.shadow.camera.top = s;
    this.dirLight.shadow.camera.bottom = -s;
    this.dirLight.shadow.bias = -0.0005;
    this.scene.add(this.dirLight);
    this.scene.add(this.dirLight.target);
  }

  _getFrustumSize(aspect) {
    return aspect < 0.75 ? 6.2 : 5.2;
  }

  _getBlockColor(level) {
    const hue = (this.baseHue + level * 10) % 360;
    return new THREE.Color(`hsl(${hue}, 78%, 60%)`);
  }

  _updateBackground(level) {
    const h1 = (this.baseHue + level * 5 + 210) % 360;
    const h2 = (h1 + 32) % 360;
    document.body.style.background = `linear-gradient(160deg, hsl(${h1}, 42%, 13%) 0%, hsl(${h2}, 48%, 24%) 100%)`;
  }

  _createBlockMesh(width, height, depth, color, x, y, z) {
    const geo = new THREE.BoxGeometry(width, height, depth);
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.34,
      metalness: 0.08
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);
    return mesh;
  }

  _disposeMesh(mesh) {
    if (!mesh) return;
    this.scene.remove(mesh);
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => m.dispose());
      } else {
        mesh.material.dispose();
      }
    }
  }

  _clearSceneObjects() {
    this.stack.forEach((b) => this._disposeMesh(b.mesh));
    this.stack = [];

    this.fallingPieces.forEach((p) => this._disposeMesh(p.mesh));
    this.fallingPieces = [];

    this.particles.forEach((p) => this._disposeMesh(p.mesh));
    this.particles = [];

    this.rings.forEach((r) => this._disposeMesh(r.mesh));
    this.rings = [];

    if (this.activeBlock) {
      this._disposeMesh(this.activeBlock.mesh);
      this.activeBlock = null;
    }
  }

  _buildInitialTower() {
    this._clearSceneObjects();
    this.baseHue = Math.floor(Math.random() * 360);
    this.level = 0;
    this.score = 0;
    this.combo = 0;
    this.cameraTargetY = 1.4;
    this.cameraZoomOffset = 0;

    // Tall foundation pedestal
    const pedestalHeight = 6;
    const pedestalMesh = this._createBlockMesh(
      INITIAL_SIZE,
      pedestalHeight,
      INITIAL_SIZE,
      this._getBlockColor(0),
      0,
      -pedestalHeight / 2 + BLOCK_HEIGHT / 2,
      0
    );

    this.stack.push({
      mesh: pedestalMesh,
      width: INITIAL_SIZE,
      depth: INITIAL_SIZE,
      x: 0,
      y: 0,
      z: 0
    });

    this.camera.position.set(10, this.cameraTargetY + 8.5, 10);
    this.camera.lookAt(0, this.cameraTargetY, 0);
    this._updateBackground(0);
  }

  _spawnNextBlock() {
    const prev = this.stack[this.stack.length - 1];
    this.level += 1;

    const axis = this.level % 2 === 1 ? 'x' : 'z';
    const y = this.level * BLOCK_HEIGHT;
    const color = this._getBlockColor(this.level);

    const startSign = this.level % 4 < 2 ? -1 : 1;
    const x = axis === 'x' ? startSign * MOVE_BOUNDS : prev.x;
    const z = axis === 'z' ? startSign * MOVE_BOUNDS : prev.z;

    const mesh = this._createBlockMesh(prev.width, BLOCK_HEIGHT, prev.depth, color, x, y, z);
    const speed = Math.min(MAX_SPEED, BASE_SPEED + this.level * 0.085);

    this.activeBlock = {
      mesh,
      width: prev.width,
      depth: prev.depth,
      x,
      y,
      z,
      axis,
      dir: -startSign,
      speed,
      color
    };

    this.cameraTargetY = y + 1.1;
  }

  start() {
    this._buildInitialTower();
    this.state = 'playing';
    this.revivedThisRun = false;
    this._spawnNextBlock();
    this.sound.ensureContext();
    this.sound.startMusic();
    this.callbacks.onScoreChange?.(this.score, this.bestScore);
    this.callbacks.onComboChange?.(0);
  }

  canContinueWithAd() {
    return this.state === 'gameover' && !this.revivedThisRun && this.stack.length > 0;
  }

  continueAfterAd() {
    if (!this.canContinueWithAd()) return false;
    this.revivedThisRun = true;
    this.level = Math.max(0, this.level - 1);
    this.cameraZoomOffset = 0;
    this.state = 'playing';
    this.lastTime = performance.now();
    this._spawnNextBlock();
    this.sound.ensureContext();
    this.sound.startMusic();
    return true;
  }

  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
  }

  resume() {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    this.lastTime = performance.now();
  }

  restart() {
    this.start();
  }

  returnToMenu() {
    this.state = 'menu';
    this._buildInitialTower();
    this.callbacks.onScoreChange?.(0, this.bestScore);
    this.callbacks.onComboChange?.(0);
  }

  placeBlock() {
    if (this.state !== 'playing' || !this.activeBlock) return;

    const curr = this.activeBlock;
    const prev = this.stack[this.stack.length - 1];
    const axis = curr.axis;
    const sizeKey = axis === 'x' ? 'width' : 'depth';

    const currPos = curr[axis];
    const prevPos = prev[axis];
    const prevSize = prev[sizeKey];
    const delta = currPos - prevPos;
    const absDelta = Math.abs(delta);

    // Complete miss -> Game Over
    if (absDelta >= prevSize) {
      this._spawnFallingPiece(
        curr.width,
        curr.depth,
        curr.x,
        curr.y,
        curr.z,
        curr.color,
        axis,
        Math.sign(delta) || curr.dir
      );
      this._disposeMesh(curr.mesh);
      this.activeBlock = null;
      this._triggerGameOver();
      return;
    }

    let isPerfect = false;
    let placedWidth = curr.width;
    let placedDepth = curr.depth;
    let placedX = curr.x;
    let placedZ = curr.z;

    if (absDelta <= PERFECT_TOLERANCE) {
      // Perfect placement!
      isPerfect = true;
      this.combo += 1;
      if (axis === 'x') placedX = prev.x;
      else placedZ = prev.z;

      // Subtle width/depth recovery reward on 5+ combo
      if (this.combo >= 5) {
        if (axis === 'x' && placedWidth < INITIAL_SIZE) {
          placedWidth = Math.min(INITIAL_SIZE, placedWidth + 0.12);
        } else if (axis === 'z' && placedDepth < INITIAL_SIZE) {
          placedDepth = Math.min(INITIAL_SIZE, placedDepth + 0.12);
        }
      }

      this._disposeMesh(curr.mesh);
      const snappedMesh = this._createBlockMesh(
        placedWidth,
        BLOCK_HEIGHT,
        placedDepth,
        curr.color,
        placedX,
        curr.y,
        placedZ
      );

      this.stack.push({
        mesh: snappedMesh,
        width: placedWidth,
        depth: placedDepth,
        x: placedX,
        y: curr.y,
        z: placedZ
      });

      this._spawnPerfectEffect(placedX, curr.y, placedZ, placedWidth, placedDepth, curr.color);
      this.sound.playPerfect(this.combo);
    } else {
      // Partial overlap -> slice overhang
      this.combo = 0;
      const overlap = prevSize - absDelta;
      const newCenter = prevPos + delta / 2;

      if (axis === 'x') {
        placedWidth = overlap;
        placedX = newCenter;
      } else {
        placedDepth = overlap;
        placedZ = newCenter;
      }

      this._disposeMesh(curr.mesh);
      const placedMesh = this._createBlockMesh(
        placedWidth,
        BLOCK_HEIGHT,
        placedDepth,
        curr.color,
        placedX,
        curr.y,
        placedZ
      );

      this.stack.push({
        mesh: placedMesh,
        width: placedWidth,
        depth: placedDepth,
        x: placedX,
        y: curr.y,
        z: placedZ
      });

      // Spawn falling overhang
      const overhangSize = absDelta;
      const overhangCenter = newCenter + Math.sign(delta) * (overlap / 2 + overhangSize / 2);
      const fallW = axis === 'x' ? overhangSize : placedWidth;
      const fallD = axis === 'z' ? overhangSize : placedDepth;
      const fallX = axis === 'x' ? overhangCenter : placedX;
      const fallZ = axis === 'z' ? overhangCenter : placedZ;

      this._spawnFallingPiece(fallW, fallD, fallX, curr.y, fallZ, curr.color, axis, Math.sign(delta));
      this.sound.playPlace(this.level);
      this.sound.playFall();
    }

    this.activeBlock = null;

    // Score calculation: +1 normal, +5 bonus * combo for perfect
    const points = isPerfect ? 1 + 5 * this.combo : 1;
    this.score += points;

    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      localStorage.setItem(BEST_SCORE_KEY, String(this.bestScore));
    }

    this.callbacks.onScoreChange?.(this.score, this.bestScore, points, isPerfect, this.combo);
    this.callbacks.onComboChange?.(this.combo);

    this._updateBackground(this.level);
    this._spawnNextBlock();
  }

  _spawnFallingPiece(width, depth, x, y, z, color, axis, dir) {
    const mesh = this._createBlockMesh(width, BLOCK_HEIGHT, depth, color, x, y, z);
    this.fallingPieces.push({
      mesh,
      vy: 0,
      vx: axis === 'x' ? dir * 1.4 : 0,
      vz: axis === 'z' ? dir * 1.4 : 0,
      rx: axis === 'z' ? dir * 2.8 : 0,
      rz: axis === 'x' ? -dir * 2.8 : 0
    });
  }

  _spawnPerfectEffect(x, y, z, width, depth, color) {
    // Expanding shockwave ring
    const ringGeo = new THREE.RingGeometry(
      Math.max(width, depth) * 0.55,
      Math.max(width, depth) * 0.65,
      4
    );
    ringGeo.rotateZ(Math.PI / 4);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.position.set(x, y - BLOCK_HEIGHT / 2 + 0.02, z);
    this.scene.add(ringMesh);
    this.rings.push({ mesh: ringMesh, age: 0, maxAge: 0.45 });

    // Subtle 3D burst particles
    const count = 12;
    for (let i = 0; i < count; i++) {
      const pGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11);
      const pMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xffd166 : color,
        transparent: true,
        opacity: 1
      });
      const pMesh = new THREE.Mesh(pGeo, pMat);
      const angle = (i / count) * Math.PI * 2;
      pMesh.position.set(
        x + Math.cos(angle) * (width * 0.45),
        y,
        z + Math.sin(angle) * (depth * 0.45)
      );
      this.scene.add(pMesh);
      this.particles.push({
        mesh: pMesh,
        vx: Math.cos(angle) * (2.2 + Math.random() * 1.4),
        vy: 1.8 + Math.random() * 1.8,
        vz: Math.sin(angle) * (2.2 + Math.random() * 1.4),
        age: 0,
        maxAge: 0.55
      });
    }
  }

  _triggerGameOver() {
    this.state = 'gameover';
    this.sound.playGameOver();
    const prevBest = Number(localStorage.getItem(BEST_SCORE_KEY) || 0);
    const isNewBest = this.score > 0 && this.score >= prevBest;
    if (this.score > prevBest) {
      this.bestScore = this.score;
      localStorage.setItem(BEST_SCORE_KEY, String(this.bestScore));
    }
    this.cameraZoomOffset = 2.5;
    this.callbacks.onGameOver?.(this.score, this.bestScore, isNewBest);
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const aspect = w / h;
    const d = this._getFrustumSize(aspect);

    this.camera.left = -d * aspect;
    this.camera.right = d * aspect;
    this.camera.top = d;
    this.camera.bottom = -d;
    this.camera.updateProjectionMatrix();

    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  }

  _startLoop() {
    this.lastTime = performance.now();
    const tick = (now) => {
      this.rafId = requestAnimationFrame(tick);
      const dt = Math.min((now - this.lastTime) / 1000, 0.05);
      this.lastTime = now;
      this._update(dt);
      this.renderer.render(this.scene, this.camera);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  _update(dt) {
    // Move active block
    if (this.state === 'playing' && this.activeBlock) {
      const b = this.activeBlock;
      b[b.axis] += b.dir * b.speed * dt;
      if (b[b.axis] >= MOVE_BOUNDS) {
        b[b.axis] = MOVE_BOUNDS;
        b.dir = -1;
      } else if (b[b.axis] <= -MOVE_BOUNDS) {
        b[b.axis] = -MOVE_BOUNDS;
        b.dir = 1;
      }
      b.mesh.position[b.axis] = b[b.axis];
    }

    // Idle gentle camera orbit on menu
    if (this.state === 'menu') {
      const t = performance.now() * 0.00035;
      this.camera.position.x = Math.cos(t) * 11;
      this.camera.position.z = Math.sin(t) * 11;
      this.camera.position.y = 9.5;
      this.camera.lookAt(0, 1.0, 0);
    } else {
      const targetCamX = 10 + this.cameraZoomOffset;
      const targetCamZ = 10 + this.cameraZoomOffset;
      const targetCamY = this.cameraTargetY + 8.5 + this.cameraZoomOffset * 0.6;
      const lerpFactor = Math.min(1, dt * 6);

      this.camera.position.x += (targetCamX - this.camera.position.x) * lerpFactor;
      this.camera.position.z += (targetCamZ - this.camera.position.z) * lerpFactor;
      this.camera.position.y += (targetCamY - this.camera.position.y) * lerpFactor;

      const lookY = this.cameraTargetY - (this.state === 'gameover' ? Math.min(2.5, this.level * 0.15) : 0);
      this.camera.lookAt(0, lookY, 0);

      this.dirLight.position.y = this.cameraTargetY + 16;
      this.dirLight.target.position.set(0, this.cameraTargetY - 2, 0);
    }

    // Update falling pieces
    for (let i = this.fallingPieces.length - 1; i >= 0; i--) {
      const p = this.fallingPieces[i];
      p.vy -= 24 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += p.rx * dt;
      p.mesh.rotation.z += p.rz * dt;

      if (p.mesh.position.y < this.cameraTargetY - 18) {
        this._disposeMesh(p.mesh);
        this.fallingPieces.splice(i, 1);
      }
    }

    // Update perfect rings
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.age += dt;
      const progress = r.age / r.maxAge;
      const scale = 1 + progress * 0.9;
      r.mesh.scale.set(scale, scale, scale);
      r.mesh.material.opacity = Math.max(0, 0.9 * (1 - progress));
      if (r.age >= r.maxAge) {
        this._disposeMesh(r.mesh);
        this.rings.splice(i, 1);
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      p.vy -= 8 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      const progress = p.age / p.maxAge;
      p.mesh.material.opacity = Math.max(0, 1 - progress);
      p.mesh.scale.setScalar(Math.max(0.01, 1 - progress * 0.7));
      if (p.age >= p.maxAge) {
        this._disposeMesh(p.mesh);
        this.particles.splice(i, 1);
      }
    }
  }

  dispose() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this._clearSceneObjects();
    this.renderer.dispose();
  }
}
