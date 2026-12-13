import * as THREE from 'three';
import { PALETTE } from '../../config/palette.js';

/**
 * Seamless Page-Turn Golden Stardust Sweep + Occasional Midnight Shooting Stars.
 * Bridges chapter transitions organically so turning pages feels enchanted rather than a hard cut.
 */
export class TransitionDust {
  constructor(sparkleTexture) {
    this.group = new THREE.Group();

    // 1. Page-turn & Star-Sea stardust swirl pool (420 motes)
    this.maxCount = 420;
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
    this.group.add(this.points);

    // 2. Twin Simultaneous Shooting Stars streaking gracefully across the deep sky dome
    this.isStarSea = false;
    this.shootingStars = [];
    for (let s = 0; s < 2; s++) {
      const linePositions = new Float32Array(6);
      const lineGeo = new THREE.BufferGeometry();
      lineGeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
      const starMat = new THREE.LineBasicMaterial({
        color: s === 0 ? 0xfff0c6 : 0x8ef7da,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const line = new THREE.Line(lineGeo, starMat);
      this.group.add(line);
      this.shootingStars.push({
        line,
        mat: starMat,
        timer: s === 0 ? 3.5 : 8.5,
        active: false,
        age: 0,
        duration: 1.1,
        start: new THREE.Vector3(),
        dir: new THREE.Vector3(),
        head: new THREE.Vector3(),
        tail: new THREE.Vector3(),
      });
    }

    this.cGold = new THREE.Color(PALETTE.champagneGold);
    this.cBright = new THREE.Color(PALETTE.brightGold);
    this.cEmerald = new THREE.Color(PALETTE.emeraldBright);
    this.cSapphire = new THREE.Color(0x74ccff);
  }

  setStarSeaMode(active) {
    this.isStarSea = Boolean(active);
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

    pos.needsUpdate = true;
    col.needsUpdate = true;
  }

  /**
   * Fires a multi-arm spiral comet burst along the tilted galaxy plane & launches twin sky meteors
   * when toggling "绽放星海" / "聚拢星树"!
   */
  triggerStarSeaBloom(origin, isScattering = true) {
    const pos = this.points.geometry.attributes.position;
    const col = this.points.geometry.attributes.color;
    const ox = origin ? origin.x : 0;
    const oy = origin ? origin.y : 2.95;
    const oz = origin ? origin.z : 0;
    const burst = 280;

    for (let k = 0; k < burst; k++) {
      const i = this.cursor;
      this.cursor = (this.cursor + 1) % this.maxCount;
      const idx = i * 3;

      const arm = k % 4;
      const frac = k / burst;
      const theta = (arm * Math.PI) / 2 + frac * Math.PI * 5.2 + (Math.random() - 0.5) * 0.45;
      const startR = isScattering ? 0.12 + Math.random() * 0.4 : 2.2 + Math.random() * 2.6;
      const speed = isScattering ? 1.8 + Math.random() * 3.4 : -(1.6 + Math.random() * 2.2);

      // Keep spiral motes along the 0.34 rad tilted galactic plane strictly above the floor
      const lx = Math.cos(theta) * startR;
      const lz = Math.sin(theta) * startR;
      const ly = (Math.random() - 0.5) * 0.55;
      const cT = 0.9428;
      const sT = 0.3335;

      pos.array[idx] = ox + lx;
      pos.array[idx + 1] = Math.max(0.45, oy + ly * cT - lz * sT);
      pos.array[idx + 2] = oz + ly * sT + lz * cT;

      const vx = Math.cos(theta + (isScattering ? 0.42 : -0.42)) * speed;
      const vz = Math.sin(theta + (isScattering ? 0.42 : -0.42)) * speed;
      const vy = (Math.random() - 0.32) * (isScattering ? 1.45 : 0.85);
      this.vel[idx] = vx;
      this.vel[idx + 1] = vy * cT - vz * sT + (isScattering ? 0.55 : 0.2);
      this.vel[idx + 2] = vy * sT + vz * cT;

      const l = 1.1 + Math.random() * 0.95;
      this.life[i] = l;
      this.maxLife[i] = l;

      const c =
        k % 4 === 0 ? this.cEmerald : k % 4 === 1 ? this.cSapphire : k % 2 === 0 ? this.cBright : this.cGold;
      this.baseCol[idx] = c.r;
      this.baseCol[idx + 1] = c.g;
      this.baseCol[idx + 2] = c.b;
      col.array[idx] = c.r;
      col.array[idx + 1] = c.g;
      col.array[idx + 2] = c.b;
    }

    pos.needsUpdate = true;
    col.needsUpdate = true;

    if (isScattering) {
      this.shootingStars.forEach((s, idx) => {
        this._spawnShootingStar(s, idx === 0 ? -1 : 1);
      });
    }
  }

  _spawnShootingStar(star, forcedSide = 0) {
    star.active = true;
    star.age = 0;
    star.duration = 0.88 + Math.random() * 0.55;
    const side = forcedSide || (Math.random() < 0.5 ? -1 : 1);
    star.start.set(side * (9 + Math.random() * 8), 8.2 + Math.random() * 5.8, -18 - Math.random() * 10);
    star.dir.set(-side * (12 + Math.random() * 6), -(3.6 + Math.random() * 3.4), 0.5).normalize();
  }

  update(dt, windGust = 0) {
    // 1. Update page-turn & Star-Sea stardust particles
    const pos = this.points.geometry.attributes.position;
    const col = this.points.geometry.attributes.color;
    let dirty = false;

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
        }
      }
    }

    if (dirty) {
      pos.needsUpdate = true;
      col.needsUpdate = true;
    }

    // 2. Update twin sky shooting stars (more frequent aurora meteors while in Star-Sea mode!)
    for (let s = 0; s < this.shootingStars.length; s++) {
      const star = this.shootingStars[s];
      if (!star.active) {
        star.timer -= dt;
        if (star.timer <= 0) {
          this._spawnShootingStar(star);
        }
      } else {
        star.age += dt;
        const t = star.age / star.duration;
        if (t >= 1) {
          star.active = false;
          star.mat.opacity = 0;
          star.timer = this.isStarSea ? 2.6 + Math.random() * 3.4 : 6.2 + Math.random() * 5.8;
        } else {
          const travel = t * 18.5;
          const tailLen = (this.isStarSea ? 3.2 : 2.6) * Math.sin(t * Math.PI);
          star.head.copy(star.start).addScaledVector(star.dir, travel);
          star.tail.copy(star.start).addScaledVector(star.dir, Math.max(0, travel - tailLen));

          const lp = star.line.geometry.attributes.position;
          lp.array[0] = star.tail.x;
          lp.array[1] = star.tail.y;
          lp.array[2] = star.tail.z;
          lp.array[3] = star.head.x;
          lp.array[4] = star.head.y;
          lp.array[5] = star.head.z;
          lp.needsUpdate = true;
          star.mat.opacity = Math.sin(t * Math.PI) * (this.isStarSea ? 0.92 : 0.78);
        }
      }
    }
  }
}
