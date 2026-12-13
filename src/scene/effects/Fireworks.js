import * as THREE from 'three';

const FIREWORK_VERTEX = `
  attribute float aSize;
  attribute float aAlpha;
  uniform float uPixelRatio;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vColor = color;
    vAlpha = aAlpha;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPos;
    float dist = max(-mvPos.z, 1.0);
    gl_PointSize = clamp(aSize * uPixelRatio * (270.0 / dist), 1.8, 36.0);
  }
`;

const FIREWORK_FRAGMENT = `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    if (vAlpha <= 0.01) discard;
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;

    float core = exp(-d * d * 24.0);
    float halo = (1.0 - smoothstep(0.06, 0.5, d)) * 0.58;
    float crossRay = (exp(-abs(uv.x) * 22.0) * exp(-abs(uv.y) * 5.0) +
                      exp(-abs(uv.y) * 22.0) * exp(-abs(uv.x) * 5.0)) * 0.42;
    float shape = clamp(core + halo + crossRay, 0.0, 1.0);
    vec3 col = mix(vColor, vec3(1.0, 0.98, 0.9), core * 0.55);
    gl_FragColor = vec4(col, shape * vAlpha);
  }
`;

const PALETTE_THEMES = [
  // 0: Royal Champagne Gold + Starlight Ivory
  { primary: 0xffe08a, secondary: 0xfff6dc, flash: 0xffd572 },
  // 1: Northern Emerald Mint + Champagne Gold
  { primary: 0x3ef2be, secondary: 0xffe49a, flash: 0x45e8b6 },
  // 2: Imperial Rose Crimson + Warm Gold
  { primary: 0xf46d86, secondary: 0xffdf8c, flash: 0xf28296 },
  // 3: Winter Sapphire Ice + Diamond White
  { primary: 0x76d0ff, secondary: 0xfff3d4, flash: 0x8cd8ff },
];

/**
 * Multi-Stage 3D Luxury Christmas Firework Spectacle:
 *   1. Glittering golden ascending comet rocket with live spark trail
 *   2. Brief radiant expanding detonation flash halo
 *   3. Lush twin-ring chrysanthemum & weeping-willow starbursts with drooping gravity arcs,
 *      secondary trail sparks, and shimmering crackle twinkle!
 */
export class Fireworks {
  constructor(glowTexture, maxDpr = 2) {
    this.group = new THREE.Group();
    this.glowTexture = glowTexture;
    this.maxParticles = 4200;
    this.cursor = 0;
    this.themeIdx = 0;

    const positions = new Float32Array(this.maxParticles * 3);
    const colors = new Float32Array(this.maxParticles * 3);
    const sizes = new Float32Array(this.maxParticles);
    const alphas = new Float32Array(this.maxParticles);

    this.baseColors = new Float32Array(this.maxParticles * 3);
    this.baseSizes = new Float32Array(this.maxParticles);
    this.velocities = new Float32Array(this.maxParticles * 3);
    this.drags = new Float32Array(this.maxParticles);
    this.gravities = new Float32Array(this.maxParticles);
    this.lives = new Float32Array(this.maxParticles);
    this.maxLives = new Float32Array(this.maxParticles);
    this.isWillow = new Uint8Array(this.maxParticles);

    for (let i = 0; i < this.maxParticles; i++) {
      positions[i * 3 + 1] = -999;
      alphas[i] = 0;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));

    const mat = new THREE.ShaderMaterial({
      vertexShader: FIREWORK_VERTEX,
      fragmentShader: FIREWORK_FRAGMENT,
      uniforms: {
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, maxDpr) },
      },
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    this.points.visible = false;
    this.group.add(this.points);

    // Active ascending rockets & expanding burst flash sprites
    this.rockets = [];
    this.flashes = [];
    this.pendingTimers = [];
    this._hasActiveParticles = false;
    this._trailCol = new THREE.Color();
    this._goldTrail = new THREE.Color(0xffe59c);
  }

  setPixelRatio(dpr) {
    if (this.points?.material?.uniforms?.uPixelRatio) {
      this.points.material.uniforms.uPixelRatio.value = dpr;
    }
  }

  _spawnParticle(x, y, z, vx, vy, vz, col, size, life, drag = 0.28, gravity = 1.45, willow = 0) {
    const i = this.cursor;
    this.cursor = (this.cursor + 1) % this.maxParticles;
    const idx = i * 3;

    const posArr = this.points.geometry.attributes.position.array;
    const colArr = this.points.geometry.attributes.color.array;
    const sizeArr = this.points.geometry.attributes.aSize.array;
    const alphaArr = this.points.geometry.attributes.aAlpha.array;

    posArr[idx] = x;
    posArr[idx + 1] = y;
    posArr[idx + 2] = z;

    this.velocities[idx] = vx;
    this.velocities[idx + 1] = vy;
    this.velocities[idx + 2] = vz;

    this.baseColors[idx] = col.r;
    this.baseColors[idx + 1] = col.g;
    this.baseColors[idx + 2] = col.b;
    colArr[idx] = col.r;
    colArr[idx + 1] = col.g;
    colArr[idx + 2] = col.b;

    this.baseSizes[i] = size;
    sizeArr[i] = size;
    alphaArr[i] = 1.0;

    this.drags[i] = drag;
    this.gravities[i] = gravity;
    this.lives[i] = life;
    this.maxLives[i] = life;
    this.isWillow[i] = willow;
    this._hasActiveParticles = true;
    this.points.visible = true;
  }

  _detonate(center, theme, onBurst, pan = 0) {
    const cPrim = new THREE.Color(theme.primary);
    const cSec = new THREE.Color(theme.secondary);
    const cGold = new THREE.Color(0xffe9a6);

    // 1. Expanding brief radial flash halo right at burst center
    const flashSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.glowTexture,
        color: theme.flash,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    flashSprite.position.copy(center);
    flashSprite.scale.set(0.6, 0.6, 1);
    this.group.add(flashSprite);
    this.flashes.push({ sprite: flashSprite, age: 0, maxAge: 0.38 });

    // 2. Outer Lush Weeping-Willow Chrysanthemum Sphere (185 glowing arcing sparks!)
    for (let k = 0; k < 185; k++) {
      const u = Math.random();
      const v = Math.random();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const speed = 2.6 + Math.random() * 1.45;
      const vx = Math.sin(phi) * Math.cos(theta) * speed;
      const vy = Math.cos(phi) * speed + 0.55;
      const vz = Math.sin(phi) * Math.sin(theta) * speed * 0.72;
      const col = k % 5 === 0 ? cSec : cPrim;
      const sz = 0.24 + Math.random() * 0.16;
      const life = 1.55 + Math.random() * 0.75;
      this._spawnParticle(center.x, center.y, center.z, vx, vy, vz, col, sz, life, 0.26, 1.55, 1);
    }

    // 3. Inner High-Contrast Jewel Core Ring (85 tight radiant stars!)
    for (let k = 0; k < 85; k++) {
      const a = (k / 85) * Math.PI * 2 + (Math.random() - 0.5) * 0.12;
      const elev = (Math.random() - 0.5) * 0.85;
      const speed = 1.35 + Math.random() * 0.55;
      const vx = Math.cos(a) * Math.cos(elev) * speed;
      const vy = Math.sin(elev) * speed + 0.35;
      const vz = Math.sin(a) * Math.cos(elev) * speed * 0.65;
      this._spawnParticle(center.x, center.y, center.z, vx, vy, vz, cSec, 0.28 + Math.random() * 0.12, 1.2 + Math.random() * 0.45, 0.22, 1.15, 0);
    }

    // 4. Central Glittering Golden Crackle Cluster (28 bright sparks!)
    for (let k = 0; k < 28; k++) {
      const vx = (Math.random() - 0.5) * 1.1;
      const vy = (Math.random() - 0.5) * 1.1;
      const vz = (Math.random() - 0.5) * 0.8;
      this._spawnParticle(center.x, center.y, center.z, vx, vy, vz, cGold, 0.32, 0.72 + Math.random() * 0.35, 0.35, 0.65, 0);
    }

    this._markGeometryDirty();
    if (typeof onBurst === 'function') onBurst(pan);
  }

  launch(origin = null, isPortrait = true, onBurst = null, onLaunch = null, customDuration = null) {
    const theme = PALETTE_THEMES[this.themeIdx % PALETTE_THEMES.length];
    this.themeIdx++;

    const maxX = isPortrait ? 1.68 : 3.45;
    const target =
      origin ||
      new THREE.Vector3(
        (Math.random() - 0.5) * 2 * maxX,
        4.1 + Math.random() * 1.45,
        -1.0 - Math.random() * 1.1
      );

    const pan = THREE.MathUtils.clamp(target.x / Math.max(1.2, maxX), -0.78, 0.78);
    const duration = customDuration ?? 0.56 + Math.random() * 0.1;
    if (typeof onLaunch === 'function') onLaunch(pan, duration);

    // Launch an ascending glowing golden comet rocket from behind the sanctuary floor!
    const start = new THREE.Vector3(target.x * 0.52, 0.55, target.z - 0.25);
    this.rockets.push({
      start,
      target,
      age: 0,
      duration,
      theme,
      onBurst,
      pan,
      trailAccum: 0,
    });
  }

  /**
   * Launches a choreographed 3-burst festive firework salvo synced TO THE MILLISECOND
   * with the recorded `/audio/firework.mp3` whistle & 3 pyrotechnic detonation peaks
   * (1.01s, 1.35s, 1.72s scaled by playbackRate)!
   */
  launchSalvo(count = 3, isPortrait = true, onBurst = null, onLaunch = null, playbackRate = 1.0) {
    const slots = isPortrait
      ? [
          new THREE.Vector3(-1.55 + (Math.random() - 0.5) * 0.3, 4.35 + Math.random() * 0.32, -1.1),
          new THREE.Vector3(1.48 + (Math.random() - 0.5) * 0.3, 4.82 + Math.random() * 0.32, -1.35),
          new THREE.Vector3(-0.18 + (Math.random() - 0.5) * 0.55, 5.28 + Math.random() * 0.3, -1.55),
        ]
      : [
          new THREE.Vector3(-3.05 + (Math.random() - 0.5) * 0.5, 4.15 + Math.random() * 0.4, -1.2),
          new THREE.Vector3(3.15 + (Math.random() - 0.5) * 0.5, 4.55 + Math.random() * 0.4, -1.45),
          new THREE.Vector3(0.15 + (Math.random() - 0.5) * 0.85, 5.18 + Math.random() * 0.35, -1.8),
        ];

    // Exact waveform-measured boom timestamps in /audio/firework.mp3: 1.01s, 1.35s, 1.72s
    const schedule = [
      { launchDelay: 0.0, boomAt: 1.01 / playbackRate },
      { launchDelay: 0.34 / playbackRate, boomAt: 1.35 / playbackRate },
      { launchDelay: 0.7 / playbackRate, boomAt: 1.72 / playbackRate },
    ];

    for (let i = 0; i < count; i++) {
      const target = slots[i % slots.length];
      const cue = schedule[i % schedule.length];
      const flightDur = Math.max(0.45, cue.boomAt - cue.launchDelay);
      if (cue.launchDelay <= 0.005) {
        this.launch(target, isPortrait, onBurst, onLaunch, flightDur);
      } else {
        const tid = setTimeout(() => {
          this.launch(target, isPortrait, onBurst, onLaunch, flightDur);
        }, Math.round(cue.launchDelay * 1000));
        this.pendingTimers.push(tid);
      }
    }
  }

  _markGeometryDirty() {
    this.points.geometry.attributes.position.needsUpdate = true;
    this.points.geometry.attributes.color.needsUpdate = true;
    this.points.geometry.attributes.aSize.needsUpdate = true;
    this.points.geometry.attributes.aAlpha.needsUpdate = true;
  }

  update(dt) {
    if (!this._hasActiveParticles && this.rockets.length === 0 && this.flashes.length === 0) {
      return;
    }
    let dirty = false;
    let anyAlive = false;
    const goldTrail = this._goldTrail;

    // 1. Update ascending comet rockets & emit glittering ascent tails
    for (let r = this.rockets.length - 1; r >= 0; r--) {
      const rk = this.rockets[r];
      rk.age += dt;
      const t = Math.min(1, rk.age / rk.duration);
      const ease = 1 - Math.pow(1 - t, 2.2);
      const rx = THREE.MathUtils.lerp(rk.start.x, rk.target.x, ease);
      const ry = THREE.MathUtils.lerp(rk.start.y, rk.target.y, ease);
      const rz = THREE.MathUtils.lerp(rk.start.z, rk.target.z, ease);

      // Emit bright rocket head + soft descending spark trail
      for (let s = 0; s < 3; s++) {
        this._spawnParticle(
          rx + (Math.random() - 0.5) * 0.04,
          ry + (Math.random() - 0.5) * 0.04,
          rz,
          (Math.random() - 0.5) * 0.28,
          -0.6 - Math.random() * 0.45,
          (Math.random() - 0.5) * 0.25,
          goldTrail,
          s === 0 ? 0.24 : 0.14,
          0.32 + Math.random() * 0.16,
          0.35,
          0.9,
          0
        );
      }
      dirty = true;

      if (t >= 1) {
        this._detonate(rk.target, rk.theme, rk.onBurst, rk.pan ?? 0);
        this.rockets.splice(r, 1);
      }
    }

    // 2. Update detonation flash sprites
    for (let f = this.flashes.length - 1; f >= 0; f--) {
      const fl = this.flashes[f];
      fl.age += dt;
      const p = fl.age / fl.maxAge;
      if (p >= 1) {
        this.group.remove(fl.sprite);
        fl.sprite.material.dispose();
        this.flashes.splice(f, 1);
      } else {
        const sc = 0.7 + Math.pow(p, 0.55) * 3.8;
        fl.sprite.scale.set(sc, sc, 1);
        fl.sprite.material.opacity = (1 - p) * (1 - p) * 0.85;
      }
    }

    // 3. Simulate all firework particles with drag, gravity droop, willow trails & crackle twinkle
    const posArr = this.points.geometry.attributes.position.array;
    const colArr = this.points.geometry.attributes.color.array;
    const sizeArr = this.points.geometry.attributes.aSize.array;
    const alphaArr = this.points.geometry.attributes.aAlpha.array;

    for (let i = 0; i < this.maxParticles; i++) {
      if (this.lives[i] > 0) {
        dirty = true;
        this.lives[i] -= dt;
        const idx = i * 3;
        const t = Math.max(0, this.lives[i] / this.maxLives[i]);

        const drag = Math.pow(this.drags[i], dt);
        this.velocities[idx] *= drag;
        this.velocities[idx + 1] = this.velocities[idx + 1] * drag - this.gravities[i] * dt;
        this.velocities[idx + 2] *= drag;

        posArr[idx] += this.velocities[idx] * dt;
        posArr[idx + 1] += this.velocities[idx + 1] * dt;
        posArr[idx + 2] += this.velocities[idx + 2] * dt;

        // Subtle weeping-willow ember breadcrumb trail on brightest falling strands
        if (this.isWillow[i] && t > 0.35 && Math.random() < dt * 7.5) {
          this._trailCol.setRGB(this.baseColors[idx], this.baseColors[idx + 1], this.baseColors[idx + 2]);
          this._spawnParticle(
            posArr[idx],
            posArr[idx + 1],
            posArr[idx + 2],
            (Math.random() - 0.5) * 0.14,
            -0.25,
            (Math.random() - 0.5) * 0.14,
            this._trailCol,
            this.baseSizes[i] * 0.48,
            0.28 + Math.random() * 0.16,
            0.5,
            0.75,
            0
          );
        }

        // Sparkling crackle flicker near the end of each strand
        const crackle = t < 0.42 ? 0.52 + 0.48 * Math.sin(this.lives[i] * 36 + i * 1.7) : 0.88 + 0.12 * Math.sin(this.lives[i] * 18 + i);
        const fade = Math.pow(t, 1.15);
        colArr[idx] = this.baseColors[idx];
        colArr[idx + 1] = this.baseColors[idx + 1];
        colArr[idx + 2] = this.baseColors[idx + 2];
        sizeArr[i] = this.baseSizes[i] * (0.45 + 0.55 * t) * (0.85 + 0.22 * crackle);
        alphaArr[i] = fade * crackle;

        if (this.lives[i] <= 0) {
          posArr[idx + 1] = -999;
          alphaArr[i] = 0;
        } else {
          anyAlive = true;
        }
      }
    }

    this._hasActiveParticles = anyAlive || this.rockets.length > 0;
    this.points.visible = this._hasActiveParticles;

    if (dirty) {
      this._markGeometryDirty();
    }
  }
}
