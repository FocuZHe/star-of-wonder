import * as THREE from 'three';
import { PALETTE } from '../../config/palette.js';

/**
 * Seamless Page-Turn Golden Stardust Sweep + Occasional Midnight Shooting Stars.
 * Bridges chapter transitions organically so turning pages feels enchanted rather than a hard cut.
 */
export class TransitionDust {
  constructor(sparkleTexture) {
    this.group = new THREE.Group();

    // 1. Page-turn stardust swirl pool (320 motes)
    this.maxCount = 320;
    this.cursor = 0;
    const pos = new Float32Array(this.maxCount * 3);
    const col = new Float32Array(this.maxCount * 3);
    this.baseCol = new Float32Array(this.maxCount * 3);
    this.vel = new Float32Array(this.maxCount * 3);
    this.life = new Float32Array(this.maxCount);
    this.maxLife = new Float32Array(this.maxCount);

    for (let i = 0; i < this.maxCount; i++) {
      pos[i * 3 + 1] = -999;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.16,
      map: sparkleTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.points = new THREE.Points(geo, mat);
    this.points.visible = false;
    this.group.add(this.points);

    // 2. Occasional Shooting Star streaking gracefully across the deep sky dome
    this.starTimer = 3.5;
    this.starActive = false;
    this.starAge = 0;
    this.starDuration = 1.1;
    this.starStart = new THREE.Vector3();
    this.starDir = new THREE.Vector3();
    this.starHead = new THREE.Vector3();
    this.starTail = new THREE.Vector3();

    const linePositions = new Float32Array(6);
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
    this.starMat = new THREE.LineBasicMaterial({
      color: 0xfff0c6,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.shootingStar = new THREE.Line(lineGeo, this.starMat);
    this.group.add(this.shootingStar);

    this.cGold = new THREE.Color(PALETTE.champagneGold);
    this.cBright = new THREE.Color(PALETTE.brightGold);
    this.cEmerald = new THREE.Color(PALETTE.emeraldBright);
  }

  /**
   * Fires a sweeping ribbon of stardust arcing across the spine in direction (-1 or +1).
   */
  triggerPageSweep(direction = 1) {
    const pos = this.points.geometry.attributes.position;
    const col = this.points.geometry.attributes.color;
    const burst = 140;

    for (let k = 0; k < burst; k++) {
      const i = this.cursor;
      this.cursor = (this.cursor + 1) % this.maxCount;
      const idx = i * 3;

      const t = k / burst;
      const startX = direction > 0 ? 1.8 - t * 2.2 : -1.8 + t * 2.2;
      pos.array[idx] = startX + (Math.random() - 0.5) * 0.6;
      pos.array[idx + 1] = 0.25 + Math.random() * 1.4;
      pos.array[idx + 2] = (Math.random() - 0.5) * 2.8;

      this.vel[idx] = -direction * (1.2 + Math.random() * 1.6);
      this.vel[idx + 1] = 0.65 + Math.random() * 1.1;
      this.vel[idx + 2] = (Math.random() - 0.5) * 0.55;

      const l = 0.85 + Math.random() * 0.65;
      this.life[i] = l;
      this.maxLife[i] = l;

      const c = k % 3 === 0 ? this.cEmerald : k % 2 === 0 ? this.cGold : this.cBright;
      this.baseCol[idx] = c.r;
      this.baseCol[idx + 1] = c.g;
      this.baseCol[idx + 2] = c.b;
      col.array[idx] = c.r;
      col.array[idx + 1] = c.g;
      col.array[idx + 2] = c.b;
    }

    this.points.visible = true;
    pos.needsUpdate = true;
    col.needsUpdate = true;
  }

  /**
   * Fires a cinematic radial-and-ascending stardust vortex burst right from a plucked ornament
   * to bridge opening the gift into the 3D Gilded-Relief Tarot Card reveal!
   */
  triggerTarotBurst(origin) {
    const pos = this.points.geometry.attributes.position;
    const col = this.points.geometry.attributes.color;
    const ox = origin ? origin.x : 0;
    const oy = origin ? origin.y : 2.3;
    const oz = origin ? origin.z : 2.6;
    const burst = 210;

    for (let k = 0; k < burst; k++) {
      const i = this.cursor;
      this.cursor = (this.cursor + 1) % this.maxCount;
      const idx = i * 3;

      const theta = (k / burst) * Math.PI * 10 + Math.random() * 0.4;
      const phi = (Math.random() - 0.5) * Math.PI;
      const speed = 1.15 + Math.random() * 2.45;

      pos.array[idx] = ox + (Math.random() - 0.5) * 0.16;
      pos.array[idx + 1] = oy + (Math.random() - 0.5) * 0.16;
      pos.array[idx + 2] = oz + (Math.random() - 0.5) * 0.16;

      this.vel[idx] = Math.cos(theta) * Math.cos(phi) * speed;
      this.vel[idx + 1] = Math.sin(phi) * speed * 0.8 + 0.85;
      this.vel[idx + 2] = Math.sin(theta) * Math.cos(phi) * speed * 0.75;

      const l = 0.9 + Math.random() * 0.8;
      this.life[i] = l;
      this.maxLife[i] = l;

      const c = k % 5 === 0 ? this.cEmerald : k % 2 === 0 ? this.cBright : this.cGold;
      this.baseCol[idx] = c.r;
      this.baseCol[idx + 1] = c.g;
      this.baseCol[idx + 2] = c.b;
      col.array[idx] = c.r;
      col.array[idx + 1] = c.g;
      col.array[idx + 2] = c.b;
    }

    this.points.visible = true;
    pos.needsUpdate = true;
    col.needsUpdate = true;
  }

  _spawnShootingStar() {
    this.starActive = true;
    this.starAge = 0;
    this.starDuration = 0.9 + Math.random() * 0.55;
    const side = Math.random() < 0.5 ? -1 : 1;
    this.starStart.set(side * (9 + Math.random() * 8), 8 + Math.random() * 6, -18 - Math.random() * 10);
    this.starDir.set(-side * (12 + Math.random() * 6), -(4 + Math.random() * 3.5), 0.5).normalize();
  }

  update(dt, windGust = 0) {
    // 1. Update page-turn stardust particles
    const pos = this.points.geometry.attributes.position;
    const col = this.points.geometry.attributes.color;
    let dirty = false;
    let anyAlive = false;

    if (this.points.visible) {
      for (let i = 0; i < this.maxCount; i++) {
        if (this.life[i] > 0) {
          dirty = true;
          this.life[i] -= dt;
          const idx = i * 3;
          const ratio = Math.max(0, this.life[i] / this.maxLife[i]);
          const drag = Math.pow(0.32, dt);

          this.vel[idx] = this.vel[idx] * drag + windGust * 0.25 * dt;
          this.vel[idx + 1] = this.vel[idx + 1] * drag - 0.35 * dt;
          this.vel[idx + 2] *= drag;

          pos.array[idx] += this.vel[idx] * dt;
          pos.array[idx + 1] += this.vel[idx + 1] * dt;
          pos.array[idx + 2] += this.vel[idx + 2] * dt;

          const fade = Math.sin(ratio * Math.PI);
          col.array[idx] = this.baseCol[idx] * fade;
          col.array[idx + 1] = this.baseCol[idx + 1] * fade;
          col.array[idx + 2] = this.baseCol[idx + 2] * fade;

          if (this.life[i] <= 0) {
            pos.array[idx + 1] = -999;
          } else {
            anyAlive = true;
          }
        }
      }

      if (dirty) {
        pos.needsUpdate = true;
        col.needsUpdate = true;
      }
      if (!anyAlive) {
        this.points.visible = false;
      }
    }

    // 2. Update occasional sky shooting star
    if (!this.starActive) {
      this.starTimer -= dt;
      if (this.starTimer <= 0) {
        this._spawnShootingStar();
      }
    } else {
      this.starAge += dt;
      const t = this.starAge / this.starDuration;
      if (t >= 1) {
        this.starActive = false;
        this.starMat.opacity = 0;
        this.starTimer = 6.5 + Math.random() * 6.0;
      } else {
        const travel = t * 18.0;
        const tailLen = 2.6 * Math.sin(t * Math.PI);
        this.starHead.copy(this.starStart).addScaledVector(this.starDir, travel);
        this.starTail.copy(this.starStart).addScaledVector(this.starDir, Math.max(0, travel - tailLen));

        const lp = this.shootingStar.geometry.attributes.position;
        lp.array[0] = this.starTail.x;
        lp.array[1] = this.starTail.y;
        lp.array[2] = this.starTail.z;
        lp.array[3] = this.starHead.x;
        lp.array[4] = this.starHead.y;
        lp.array[5] = this.starHead.z;
        lp.needsUpdate = true;
        this.starMat.opacity = Math.sin(t * Math.PI) * 0.78;
      }
    }
  }
}
