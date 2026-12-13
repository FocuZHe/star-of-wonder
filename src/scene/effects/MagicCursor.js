import * as THREE from 'three';
import { PALETTE } from '../../config/palette.js';

/**
 * A luminous champagne-gold stardust trail in 3D space that maps the active fingertip
 * (from camera hand gesture) or mouse/touch pointer cleanly into the artwork—replacing
 * any intrusive webcam box with pure diegetic magic.
 */
export class MagicCursor {
  constructor(sparkleTexture) {
    this.group = new THREE.Group();
    this.maxParticles = 90;
    this.cursorIndex = 0;
    this.active = false;
    this.worldPos = new THREE.Vector3(0, 1.5, 0.5);
    this.prevWorldPos = new THREE.Vector3(0, 1.5, 0.5);
    this.speed = 0;

    // Core subtle wand orb (only glows softly when active)
    const coreMat = new THREE.SpriteMaterial({
      map: sparkleTexture,
      color: PALETTE.brightGold,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.coreSprite = new THREE.Sprite(coreMat);
    this.coreSprite.scale.set(0.52, 0.52, 1);
    this.group.add(this.coreSprite);

    // Trail particles ring buffer
    const positions = new Float32Array(this.maxParticles * 3);
    const colors = new Float32Array(this.maxParticles * 3);
    this.velocities = new Float32Array(this.maxParticles * 3);
    this.lives = new Float32Array(this.maxParticles);
    this.maxLives = new Float32Array(this.maxParticles);

    for (let i = 0; i < this.maxParticles; i++) {
      positions[i * 3 + 1] = -999;
      this.lives[i] = 0;
      this.maxLives[i] = 1;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.24,
      map: sparkleTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.trailPoints = new THREE.Points(geo, mat);
    this.group.add(this.trailPoints);

    this.raycaster = new THREE.Raycaster();
    this.plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.35);
    this.tempNdc = new THREE.Vector2();
    this.tempHit = new THREE.Vector3();
    this.goldColor = new THREE.Color(PALETTE.champagneGold);
    this.emeraldColor = new THREE.Color(PALETTE.emeraldBright);
    this.emitAccum = 0;
  }

  /**
   * Projects normalized device coordinates (-1..1) onto the active theatrical plane in front of the book.
   */
  setPointerNDC(ndcX, ndcY, camera, isGesture = false) {
    this.tempNdc.set(ndcX, ndcY);
    this.raycaster.setFromCamera(this.tempNdc, camera);
    const hit = this.raycaster.ray.intersectPlane(this.plane, this.tempHit);
    if (hit) {
      this.worldPos.lerp(hit, isGesture ? 0.35 : 0.65);
      this.active = true;
      this.isGesture = isGesture;
    }
  }

  setInactive() {
    this.active = false;
  }

  burstAt(pos, count = 18, tintEmerald = false) {
    const posAttr = this.trailPoints.geometry.attributes.position;
    const colAttr = this.trailPoints.geometry.attributes.color;
    for (let k = 0; k < count; k++) {
      const i = this.cursorIndex;
      this.cursorIndex = (this.cursorIndex + 1) % this.maxParticles;

      posAttr.array[i * 3] = pos.x;
      posAttr.array[i * 3 + 1] = pos.y;
      posAttr.array[i * 3 + 2] = pos.z;

      const angle = Math.random() * Math.PI * 2;
      const spd = 0.6 + Math.random() * 1.6;
      this.velocities[i * 3] = Math.cos(angle) * spd;
      this.velocities[i * 3 + 1] = Math.sin(angle) * spd + 0.4;
      this.velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.9;

      const life = 0.55 + Math.random() * 0.45;
      this.lives[i] = life;
      this.maxLives[i] = life;

      const c = tintEmerald && k % 2 === 0 ? this.emeraldColor : this.goldColor;
      colAttr.array[i * 3] = c.r;
      colAttr.array[i * 3 + 1] = c.g;
      colAttr.array[i * 3 + 2] = c.b;
    }
    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
  }

  update(dt) {
    const moved = this.worldPos.distanceTo(this.prevWorldPos);
    this.speed = THREE.MathUtils.lerp(this.speed, moved / Math.max(dt, 0.008), 0.25);
    this.prevWorldPos.copy(this.worldPos);

    this.coreSprite.position.copy(this.worldPos);
    const targetOpacity = this.active ? (this.isGesture ? 0.92 : 0.42) : 0;
    this.coreSprite.material.opacity = THREE.MathUtils.lerp(
      this.coreSprite.material.opacity,
      targetOpacity,
      Math.min(1, dt * 8)
    );
    const pulse = (this.isGesture ? 0.62 : 0.42) + Math.min(0.28, this.speed * 0.04);
    this.coreSprite.scale.set(pulse, pulse, 1);

    const posAttr = this.trailPoints.geometry.attributes.position;
    const colAttr = this.trailPoints.geometry.attributes.color;

    let dirty = false;
    let anyAlive = false;

    if (this.active && moved > 0.012) {
      this.emitAccum += dt * (this.isGesture ? 75 : 55);
      while (this.emitAccum >= 1) {
        this.emitAccum -= 1;
        const i = this.cursorIndex;
        this.cursorIndex = (this.cursorIndex + 1) % this.maxParticles;

        posAttr.array[i * 3] = this.worldPos.x + (Math.random() - 0.5) * 0.08;
        posAttr.array[i * 3 + 1] = this.worldPos.y + (Math.random() - 0.5) * 0.08;
        posAttr.array[i * 3 + 2] = this.worldPos.z + (Math.random() - 0.5) * 0.08;

        this.velocities[i * 3] = (Math.random() - 0.5) * 0.3;
        this.velocities[i * 3 + 1] = 0.22 + Math.random() * 0.35;
        this.velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.25;

        const life = 0.45 + Math.random() * 0.45;
        this.lives[i] = life;
        this.maxLives[i] = life;

        const c = Math.random() < 0.72 ? this.goldColor : this.emeraldColor;
        colAttr.array[i * 3] = c.r;
        colAttr.array[i * 3 + 1] = c.g;
        colAttr.array[i * 3 + 2] = c.b;
        dirty = true;
      }
    }

    for (let i = 0; i < this.maxParticles; i++) {
      if (this.lives[i] > 0) {
        dirty = true;
        this.lives[i] -= dt;
        const ratio = Math.max(0, this.lives[i] / this.maxLives[i]);
        const idx = i * 3;
        posAttr.array[idx] += this.velocities[idx] * dt;
        posAttr.array[idx + 1] += this.velocities[idx + 1] * dt;
        posAttr.array[idx + 2] += this.velocities[idx + 2] * dt;
        this.velocities[idx + 1] -= 0.18 * dt;

        // Fade color toward black for additive blending
        colAttr.array[idx] *= 0.94 + ratio * 0.05;
        colAttr.array[idx + 1] *= 0.94 + ratio * 0.05;
        colAttr.array[idx + 2] *= 0.94 + ratio * 0.05;

        if (this.lives[i] <= 0) {
          posAttr.array[idx + 1] = -999;
        } else {
          anyAlive = true;
        }
      }
    }

    this.coreSprite.visible = this.coreSprite.material.opacity > 0.005;
    this.trailPoints.visible = anyAlive;
    if (dirty) {
      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;
    }
  }
}
