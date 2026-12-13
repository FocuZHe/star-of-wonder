import * as THREE from 'three';

/**
 * Generates a crisp 2x2 sprite atlas (512x512) of 4 distinct intricate 6-fold
 * crystalline winter snowflakes — lace dendritic arms, hexagonal cores & frost facets.
 */
function createSnowflakeAtlasTexture() {
  const size = 512;
  const half = size / 2;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  ctx.clearRect(0, 0, size, size);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const drawFlake = (cx, cy, r, variant) => {
    ctx.save();
    ctx.translate(cx, cy);

    // Whisper-soft frost glow behind crystal lace (very restrained — never a bright orb!)
    const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 0.92);
    aura.addColorStop(0.0, 'rgba(245, 253, 255, 0.34)');
    aura.addColorStop(0.42, 'rgba(220, 244, 250, 0.12)');
    aura.addColorStop(1.0, 'rgba(210, 240, 248, 0.0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(248, 253, 255, 0.96)';
    ctx.fillStyle = 'rgba(248, 253, 255, 0.95)';

    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);

      // Primary crystal spine
      ctx.lineWidth = variant === 2 ? 4.4 : 3.8;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -r * 0.88);
      ctx.stroke();

      if (variant === 0) {
        // Classic dendritic Fern-Star crystal
        [
          [0.34, 0.25, 3.2],
          [0.58, 0.28, 2.8],
          [0.76, 0.16, 2.2],
        ].forEach(([pos, len, lw]) => {
          ctx.lineWidth = lw;
          const y = -r * pos;
          const dx = r * len * 0.78;
          const dy = r * len * 0.52;
          ctx.beginPath();
          ctx.moveTo(-dx, y - dy);
          ctx.lineTo(0, y);
          ctx.lineTo(dx, y - dy);
          ctx.stroke();
        });
      } else if (variant === 1) {
        // Royal Diamond-Plate & Twin-Chevron crystal
        [
          [0.44, 0.24, 3.0],
          [0.68, 0.18, 2.4],
        ].forEach(([pos, len, lw]) => {
          ctx.lineWidth = lw;
          const y = -r * pos;
          ctx.beginPath();
          ctx.moveTo(-r * len * 0.72, y - r * len * 0.56);
          ctx.lineTo(0, y);
          ctx.lineTo(r * len * 0.72, y - r * len * 0.56);
          ctx.stroke();
        });
        // Tiny faceted crystal diamond at tip
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.96);
        ctx.lineTo(r * 0.08, -r * 0.84);
        ctx.lineTo(0, -r * 0.74);
        ctx.lineTo(-r * 0.08, -r * 0.84);
        ctx.closePath();
        ctx.fill();
      } else if (variant === 2) {
        // Delicate Stellar Lace with inner hexagonal ring & feathered tips
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(-r * 0.26, -r * 0.48);
        ctx.lineTo(0, -r * 0.35);
        ctx.lineTo(r * 0.26, -r * 0.48);
        ctx.moveTo(-r * 0.18, -r * 0.74);
        ctx.lineTo(0, -r * 0.62);
        ctx.lineTo(r * 0.18, -r * 0.74);
        ctx.stroke();
      } else {
        // Minimalist Frosted Star-Cross crystal with pearled tips
        ctx.lineWidth = 3.0;
        ctx.beginPath();
        ctx.moveTo(-r * 0.22, -r * 0.58);
        ctx.lineTo(0, -r * 0.42);
        ctx.lineTo(r * 0.22, -r * 0.58);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, -r * 0.88, r * 0.055, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Crisp hexagonal core plate
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + Math.PI / 6;
      const hr = r * (variant === 1 ? 0.24 : 0.17);
      if (i === 0) ctx.moveTo(Math.cos(a) * hr, Math.sin(a) * hr);
      else ctx.lineTo(Math.cos(a) * hr, Math.sin(a) * hr);
    }
    ctx.closePath();
    ctx.stroke();

    ctx.restore();
  };

  drawFlake(half * 0.5, half * 0.5, half * 0.44, 0);
  drawFlake(half * 1.5, half * 0.5, half * 0.44, 1);
  drawFlake(half * 0.5, half * 1.5, half * 0.44, 2);
  drawFlake(half * 1.5, half * 1.5, half * 0.44, 3);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const SNOWFLAKE_VERTEX = `
  attribute float aSize;
  attribute float aPhase;
  attribute float aRotSpeed;
  attribute float aTile;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uTarotDim;
  uniform float uSanctuary;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vAngle;
  varying float vTile;

  void main() {
    vColor = color;
    vTile = aTile;
    vAngle = aPhase * 6.2831 + uTime * aRotSpeed;

    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float depth = max(-mvPos.z, 1.5);
    gl_PointSize = clamp(aSize * uPixelRatio * (270.0 / depth), 4.0, 34.0);

    // Smooth depth fade — whisper-quiet outside the snowglobe on Landing, blossoming to 100% Alpine snowfall inside!
    float nearFade = smoothstep(1.8, 4.4, depth);
    float farFade = 1.0 - smoothstep(15.0, 24.0, depth);
    float shimmer = 0.82 + 0.18 * sin(uTime * 1.6 + aPhase * 6.2831);
    float sanctuaryBloom = mix(0.18, 1.0, uSanctuary);
    vAlpha = nearFade * farFade * shimmer * 0.82 * sanctuaryBloom * mix(1.0, 0.34, uTarotDim);
  }
`;

const SNOWFLAKE_FRAGMENT = `
  uniform sampler2D uAtlas;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vAngle;
  varying float vTile;

  void main() {
    if (vAlpha <= 0.01) discard;

    // Rotate each individual snowflake smoothly in 2D sprite space
    vec2 centered = gl_PointCoord - 0.5;
    float c = cos(vAngle);
    float s = sin(vAngle);
    vec2 rot = vec2(centered.x * c - centered.y * s, centered.x * s + centered.y * c) + 0.5;
    if (rot.x < 0.02 || rot.x > 0.98 || rot.y < 0.02 || rot.y > 0.98) discard;

    // Sample 1 of 4 crisp crystalline snowflake variants from 2x2 atlas
    float tx = mod(floor(vTile + 0.5), 2.0);
    float ty = floor((vTile + 0.5) * 0.5);
    vec2 atlasUv = (vec2(tx, ty) + rot) * 0.5;

    vec4 tex = texture2D(uAtlas, atlasUv);
    float a = tex.a * vAlpha;
    if (a < 0.025) discard;
    gl_FragColor = vec4(vColor * tex.rgb, a);
  }
`;

/**
 * Restrained, crystalline 6-fold tumbling winter snowflakes drifting softly
 * through the midnight Alpine air (replaces cluttered floating light dots).
 */
export class AmbientSnow {
  constructor(profile, _glowTexture) {
    this.count = profile.tier === 'low' ? 115 : profile.tier === 'medium' ? 165 : 210;
    this.reducedMotion = profile.reducedMotion;
    this._tarotTarget = 0;

    const positions = new Float32Array(this.count * 3);
    const colors = new Float32Array(this.count * 3);
    const sizes = new Float32Array(this.count);
    const phases = new Float32Array(this.count);
    const rotSpeeds = new Float32Array(this.count);
    const tiles = new Float32Array(this.count);

    this.speeds = new Float32Array(this.count);
    this.sways = new Float32Array(this.count);
    this.phases = phases;

    const snowPure = new THREE.Color(0xf6fcfd);
    const frostSilver = new THREE.Color(0xd7eef5);
    const paleMintFrost = new THREE.Color(0xdbf7ef);

    for (let i = 0; i < this.count; i++) {
      // Spread softly across wide winter foreground/midground/background volume
      positions[i * 3] = (Math.random() - 0.5) * 21;
      positions[i * 3 + 1] = Math.random() * 11.8 - 0.8;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 18;

      this.speeds[i] = 0.24 + Math.random() * 0.42;
      this.sways[i] = 0.22 + Math.random() * 0.34;
      phases[i] = Math.random();
      rotSpeeds[i] = (Math.random() < 0.5 ? -1 : 1) * (0.25 + Math.random() * 0.55);
      tiles[i] = i % 4;

      // Delicate editorial scale hierarchy: mostly small distant crystals + a few graceful mid flakes
      const bigFlake = Math.random() > 0.78;
      sizes[i] = bigFlake ? 0.56 + Math.random() * 0.34 : 0.24 + Math.random() * 0.28;

      const pick = Math.random();
      const c = pick < 0.62 ? snowPure : pick < 0.88 ? frostSilver : paleMintFrost;
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aRotSpeed', new THREE.BufferAttribute(rotSpeeds, 1));
    geo.setAttribute('aTile', new THREE.BufferAttribute(tiles, 1));

    this.atlasTexture = createSnowflakeAtlasTexture();
    this.uniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, profile.maxDpr) },
      uTarotDim: { value: 0 },
      uSanctuary: { value: 0 },
      uAtlas: { value: this.atlasTexture },
    };

    const mat = new THREE.ShaderMaterial({
      vertexShader: SNOWFLAKE_VERTEX,
      fragmentShader: SNOWFLAKE_FRAGMENT,
      uniforms: this.uniforms,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });

    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
  }

  setTarotMode(active) {
    this._tarotTarget = active ? 1 : 0;
  }

  setPixelRatio(dpr) {
    if (this.uniforms?.uPixelRatio) {
      this.uniforms.uPixelRatio.value = dpr;
    }
  }

  update(dt, elapsed, enterProgress = 1) {
    const u = THREE.MathUtils.clamp(enterProgress, 0, 1);
    this.uniforms.uTime.value = elapsed;
    this.uniforms.uSanctuary.value = THREE.MathUtils.smoothstep(u, 0.2, 0.76);
    this.uniforms.uTarotDim.value = THREE.MathUtils.lerp(
      this.uniforms.uTarotDim.value,
      this._tarotTarget,
      1 - Math.exp(-4.5 * dt)
    );

    const pos = this.points.geometry.attributes.position;
    const portalBreeze = Math.sin(THREE.MathUtils.clamp((u - 0.24) / 0.56, 0, 1) * Math.PI);
    const motionFactor = (this.reducedMotion ? 0.22 : 1.0) * (1.0 + portalBreeze * 0.72);

    for (let i = 0; i < this.count; i++) {
      const idx = i * 3;
      const p = this.phases[i] * Math.PI * 2;
      let x = pos.array[idx];
      let y = pos.array[idx + 1];
      let z = pos.array[idx + 2];

      y -= this.speeds[i] * dt * motionFactor;
      x += Math.sin(elapsed * 0.48 + p) * this.sways[i] * dt * motionFactor;
      z += Math.cos(elapsed * 0.36 + p) * this.sways[i] * 0.55 * dt * motionFactor;

      if (y < -0.9) {
        y = 10.8;
        x = (Math.random() - 0.5) * 21;
        z = (Math.random() - 0.5) * 18;
      }

      pos.array[idx] = x;
      pos.array[idx + 1] = y;
      pos.array[idx + 2] = z;
    }

    pos.needsUpdate = true;
  }
}
