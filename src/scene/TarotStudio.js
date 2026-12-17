import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { createCandleFlameMaterial } from './studioEnv.js';
import { createSculptedOrnamentByIndex } from './TreeWorld.js';

const PHOTO_W = 920;
const PHOTO_H = 1080;

/* -------------------------------------------------------------------------- */
/* Painterly Atmospheric Night-Sky Shader:                                    */
/* Layered twilight scattering + volumetric FBM moonlit winter clouds +       */
/* subtle starry Milky Way band + optional celestial moon glow & aurora mist! */
/* -------------------------------------------------------------------------- */
const STUDIO_SKY_VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const STUDIO_SKY_FRAGMENT = `
  uniform vec3 uTopColor;
  uniform vec3 uMidColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uGlowColor;
  uniform vec2 uGlowCenter;
  uniform float uGlowRadius;
  uniform float uCloudStrength;
  uniform float uStarStrength;
  uniform float uSeed;
  varying vec2 vUv;

  float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.52;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.08 + vec2(13.7, 7.3);
      a *= 0.48;
    }
    return v;
  }

  void main() {
    // Smooth painterly zenith -> mid -> warm/teal atmospheric horizon
    vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.12, 0.56, vUv.y));
    col = mix(col, uTopColor, smoothstep(0.52, 0.96, vUv.y));

    // Soft Milky Way diagonal stardust nebula band across upper sky
    float mwAxis = (vUv.x * 0.72 + vUv.y * 0.68) - 0.88;
    float mwTerm = mwAxis * 4.2;
    float mwBand = exp(-(mwTerm * mwTerm)) * smoothstep(0.32, 0.85, vUv.y);
    float mwCloud = fbm(vUv * vec2(5.5, 4.2) + vec2(uSeed, uSeed * 0.6));
    col += mix(uHorizonColor * 0.9, vec3(0.16, 0.34, 0.32), 0.5) * mwBand * mwCloud * 0.55 * uStarStrength;

    // Volumetric moonlit clouds drifting in upper-mid horizon
    float cloudBase = fbm(vUv * vec2(4.8, 3.2) + vec2(uSeed * 1.7, 2.4));
    float cloudDetail = fbm(vUv * vec2(11.0, 6.5) - vec2(uSeed * 0.9, 1.1));
    float cloudMask = smoothstep(0.46, 0.84, cloudBase * 0.7 + cloudDetail * 0.3)
                    * smoothstep(0.22, 0.52, vUv.y)
                    * (1.0 - smoothstep(0.84, 1.0, vUv.y));
    float distGlow = distance(vUv, uGlowCenter);
    float rimTerm = distGlow / max(uGlowRadius * 1.35, 0.1);
    float moonRim = exp(-(rimTerm * rimTerm));
    vec3 cloudColor = mix(uMidColor * 1.6 + vec3(0.04, 0.08, 0.09), uGlowColor * 1.45 + vec3(0.18, 0.14, 0.08), moonRim);
    col = mix(col, cloudColor, cloudMask * uCloudStrength * 0.62);

    // Radiant atmospheric glow around moon / hearth / Bethlehem star
    float glowTerm = distGlow / max(uGlowRadius, 0.06);
    float glow = exp(-(glowTerm * glowTerm));
    col += uGlowColor * glow * 0.88;

    // Crisp multi-scale pinpoint stars (zero giant blocky sprites!)
    if (uStarStrength > 0.01) {
      vec2 sg = vUv * vec2(135.0, 155.0);
      vec2 sid = floor(sg);
      vec2 sf = fract(sg) - 0.5;
      float sr = hash21(sid + uSeed * 19.3);
      if (sr > 0.968 && vUv.y > 0.34) {
        vec2 off = vec2(hash21(sid + 3.1) - 0.5, hash21(sid + 8.7) - 0.5) * 0.55;
        float sd = length(sf - off);
        float starBright = smoothstep(0.22, 0.02, sd) * (0.45 + 0.55 * fract(sr * 73.1));
        vec3 sTint = mix(vec3(0.86, 0.96, 1.0), vec3(1.0, 0.88, 0.62), fract(sr * 19.7));
        col += sTint * starBright * uStarStrength * smoothstep(0.34, 0.6, vUv.y) * (1.0 - cloudMask * 0.75);
      }
    }

    // Gentle portrait vignette
    float vig = 1.0 - smoothstep(0.36, 0.98, distance(vUv, vec2(0.5, 0.48)));
    col *= (0.7 + 0.3 * vig);
    gl_FragColor = vec4(col, 1.0);
  }
`;

const AURORA_STUDIO_VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    float curve = (uv.x - 0.5) * 2.15;
    p.x = sin(curve) * 4.8;
    p.z = -cos(curve) * 2.7 + 1.4 + sin(uv.x * 7.5 + 1.2) * 0.28;
    p.y += sin(uv.x * 5.0 + 0.8) * 0.24;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const AURORA_STUDIO_FRAGMENT = `
  uniform float uSeed;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }
  void main() {
    vec2 uv = clamp(vUv, 0.0, 1.0);
    float f1 = noise(vec2(uv.x * 8.5 + uSeed, uv.y * 1.5));
    float f2 = noise(vec2(uv.x * 18.0 - uSeed * 0.7, uv.y * 2.8));
    float ribWave = clamp(0.5 + 0.5 * sin(uv.x * 42.0 + f1 * 5.2), 0.0001, 1.0);
    float ribs = pow(ribWave, 2.1);
    float curtain = clamp((f1 * 0.55 + f2 * 0.45) * (0.55 + ribs * 0.65), 0.0, 1.0);
    float hMask = smoothstep(0.0, 0.18, uv.x) * (1.0 - smoothstep(0.82, 1.0, uv.x));
    float vFade = clamp(1.0 - uv.y, 0.0001, 1.0);
    float vMask = smoothstep(0.0, 0.18, uv.y) * pow(vFade, 1.38) * smoothstep(1.0, 0.96, uv.y);

    vec3 deepTeal = vec3(0.02, 0.34, 0.28);
    vec3 emerald = vec3(0.09, 0.78, 0.54);
    vec3 goldTip = vec3(0.95, 0.78, 0.38);
    vec3 col = mix(deepTeal, emerald, smoothstep(0.08, 0.52, uv.y));
    col = mix(col, goldTip, smoothstep(0.54, 0.92, uv.y) * 0.68);
    gl_FragColor = vec4(col, clamp(curtain * hMask * vMask * 0.85, 0.0, 1.0));
  }
`;

function createLinearDepthMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uNearDepth: { value: 2.0 },
      uFarDepth: { value: 11.0 },
    },
    vertexShader: `
      varying float vViewDist;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewDist = -mvPos.z;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uNearDepth;
      uniform float uFarDepth;
      varying float vViewDist;
      void main() {
        float norm = 1.0 - clamp((vViewDist - uNearDepth) / max(0.001, uFarDepth - uNearDepth), 0.0, 1.0);
        norm = pow(max(norm, 0.0001), 0.85) * step(0.0001, norm);
        gl_FragColor = vec4(vec3(norm), 1.0);
      }
    `,
  });
}

/* -------------------------------------------------------------------------- */
/* High-Craft Sculpted Terrain, Architecture & Holiday Prop Builders          */
/* -------------------------------------------------------------------------- */

function seededRand(seed) {
  let s = seed * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

/**
 * REAL High-Resolution Sculpted Alpine Mountain Range (Ridged Multi-Octave Displaced Terrain
 * with vertex-colored midnight rock crevices + moonlit snow slopes — ZERO crude low-poly cones!).
 */
function createSculptedAlpineRange(zPos, yBase, width = 15, heightScale = 2.6, seed = 1) {
  const segX = 76;
  const segZ = 24;
  const geo = new THREE.PlaneGeometry(width, 4.8, segX, segZ);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const rockDeep = new THREE.Color(0x0b1c1c);
  const rockSlate = new THREE.Color(0x1b3738);
  const snowShadow = new THREE.Color(0x5d7e82);
  const snowRidge = new THREE.Color(0xc2dcd8);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const nx = x / (width * 0.5); // -1..1
    const nz = z / 2.4; // -1..1

    // Cross-profile envelope peaking along the center ridge and tapering smoothly to front/back valleys
    const zMask = Math.exp(-nz * nz * 2.6);
    const xSilhouette = 0.72 + 0.28 * Math.cos(nx * 2.4 + seed);

    // Multi-octave ridged Alpine peaks (crisp natural crests + subsidiary shoulders)
    const r1 = 1.0 - Math.abs(Math.sin(x * 0.58 + seed * 1.7 + z * 0.35));
    const r2 = 1.0 - Math.abs(Math.sin(x * 1.24 - seed * 2.3 - z * 0.72));
    const r3 = 0.5 + 0.5 * Math.cos(x * 2.65 + z * 1.85 + seed);
    const ridge = (Math.pow(r1, 1.55) * 0.62 + Math.pow(r2, 1.7) * 0.28 + r3 * 0.1) * zMask * xSilhouette;

    const h = ridge * heightScale;
    pos.setY(i, yBase + h);

    // Paint natural rock-vs-snowline stratification by altitude & micro-slope
    const hNorm = Math.min(1, h / Math.max(0.1, heightScale * 0.85));
    if (hNorm < 0.34) {
      tmp.copy(rockDeep).lerp(rockSlate, hNorm / 0.34);
    } else if (hNorm < 0.62) {
      tmp.copy(rockSlate).lerp(snowShadow, (hNorm - 0.34) / 0.28);
    } else {
      tmp.copy(snowShadow).lerp(snowRidge, (hNorm - 0.62) / 0.38);
    }
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.04,
    sheen: 0.35,
    sheenColor: new THREE.Color(0x98c9c2),
    envMapIntensity: 0.42,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.z = zPos;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Smooth rolling moonlit snow terrain with gentle drifted banks & sculpted foreground path.
 */
function createSnowyGround(radius = 6.2, yBase = 0, seed = 1) {
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 1.8, 56, 48);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const nearSnow = new THREE.Color(0x9ab4b4);
  const midSnow = new THREE.Color(0x6c898f);
  const farShadow = new THREE.Color(0x28434a);
  const tmpCol = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    // Keep center plaza flat, gentle drifted hills beyond radius 2.2 (never a high flat wall at the horizon!)
    const dist = Math.hypot(x * 0.72, z * 0.88);
    const outerLift = Math.max(0, dist - 2.1) * 0.058;
    const wave =
      (Math.sin(x * 0.85 + seed) * Math.cos(z * 0.75 - seed) * 0.065 +
        Math.sin(x * 1.8 - z * 1.4) * 0.025) *
      Math.min(1, dist * 0.5);
    pos.setY(i, yBase + outerLift + wave);

    const dNorm = Math.min(1, dist / (radius * 0.92));
    if (dNorm < 0.48) {
      tmpCol.copy(nearSnow).lerp(midSnow, dNorm / 0.48);
    } else {
      tmpCol.copy(midSnow).lerp(farShadow, (dNorm - 0.48) / 0.52);
    }
    colors[i * 3] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.9,
    metalness: 0.02,
    sheen: 0.42,
    sheenColor: new THREE.Color(0xc4dfdc),
    envMapIntensity: 0.34,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

function createRuffledConeGeo(radius, height, lobes = 10) {
  const geo = new THREE.ConeGeometry(radius, height, 34, 4, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.001) {
      const ang = Math.atan2(z, x);
      const hNorm = (y + height * 0.5) / height;
      const wave = (1 - hNorm) * (0.84 + 0.2 * Math.cos(ang * lobes) + 0.05 * Math.sin(ang * lobes * 2));
      const scaleR = hNorm + wave;
      const droop = -(1 - hNorm) * 0.068 * (0.5 + 0.5 * Math.cos(ang * lobes));
      pos.setXYZ(i, x * scaleR, y + droop, z * scaleR);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Lush 7-tier sculpted Alpine spruce with staggered drooping ruffled pine fronds,
 * sculpted upper snow dusting, and subtle warm fairy-light micro-pearls.
 */
function createFineAlpineSpruce(scale, materials, lit = false) {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026 * scale, 0.048 * scale, 0.26 * scale, 10),
    materials.darkMahogany
  );
  trunk.position.y = 0.13 * scale;
  tree.add(trunk);

  const tiers = 6;
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const r = (0.31 - t * 0.22) * scale;
    const h = (0.32 - t * 0.06) * scale;
    const y = (0.26 + i * 0.175) * scale;
    const bough = new THREE.Mesh(createRuffledConeGeo(r, h, 9 + (i % 3)), materials.pineFoliage);
    bough.position.y = y;
    bough.rotation.y = i * 0.65;
    bough.castShadow = true;
    tree.add(bough);

    const snow = new THREE.Mesh(createRuffledConeGeo(r * 0.7, h * 0.42, 9 + (i % 3)), materials.snowFlock);
    snow.position.y = y + h * 0.25;
    snow.rotation.y = i * 0.65;
    tree.add(snow);

    if (lit && i < 5) {
      for (let b = 0; b < 4; b++) {
        const a = i * 1.45 + (b / 4) * Math.PI * 2;
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.015 * scale, 6, 6), materials.warmWindowGlow);
        bulb.position.set(Math.cos(a) * r * 0.87, y - h * 0.22, Math.sin(a) * r * 0.87);
        tree.add(bulb);
      }
    }
  }
  return tree;
}

/**
 * Detailed Half-Timbered (Fachwerk) Alpine Chalet with stone foundation, timber framing,
 * overhanging snow gable roof with crystal icicles, glowing mullioned windows, and curling chimney smoke!
 */
function createFineChalet(scale, materials, glowTexture = null) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.07, 0.46), materials.emeraldMarble);
  base.position.y = 0.035;
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.36, 0.42), materials.deepPinePaper);
  body.position.y = 0.25;
  body.castShadow = true;

  // Exposed mahogany timber beams (Fachwerk framing!)
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.026, 0.44), materials.darkMahogany);
  belt.position.y = 0.41;
  [[-0.26, 0.2], [0.26, 0.2], [-0.26, -0.2], [0.26, -0.2]].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.36, 0.032), materials.darkMahogany);
    post.position.set(px, 0.25, pz);
    g.add(post);
  });

  // Steep overhanging snow-capped chalet roof + dark timber fascia
  const rs = new THREE.Shape();
  rs.moveTo(-0.37, 0);
  rs.lineTo(0, 0.33);
  rs.lineTo(0.37, 0);
  rs.closePath();
  const rGeo = new THREE.ExtrudeGeometry(rs, { depth: 0.54, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012 });
  rGeo.translate(0, 0.41, -0.27);
  const roof = new THREE.Mesh(rGeo, materials.snowFlock);
  roof.castShadow = true;

  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.26, 0.088), materials.burgundyVelvet);
  chimney.position.set(0.16, 0.65, -0.06);
  const chimCap = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.024, 0.11), materials.antiqueBrass);
  chimCap.position.set(0.16, 0.785, -0.06);
  g.add(base, body, belt, roof, chimney, chimCap);

  // Subtle curling warm hearth smoke wisps rising from chimney!
  if (glowTexture) {
    for (let s = 0; s < 4; s++) {
      const wisp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTexture,
          color: 0xd4e4e2,
          transparent: true,
          opacity: 0.2 - s * 0.035,
          depthWrite: false,
        })
      );
      wisp.position.set(0.16 + s * 0.04, 0.88 + s * 0.13, -0.06 - s * 0.02);
      wisp.scale.setScalar(0.12 + s * 0.07);
      wisp.userData.skipDepth = true;
      g.add(wisp);
    }
  }

  // Mullioned warm glowing front windows & cozy arched door
  [-0.145, 0.145].forEach((wx) => {
    const fr = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.135, 0.02), materials.burnishedGold);
    fr.position.set(wx, 0.25, 0.212);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.098, 0.108), materials.warmWindowGlow);
    gl.position.set(wx, 0.25, 0.224);
    const mv = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.11, 0.006), materials.darkMahogany);
    mv.position.set(wx, 0.25, 0.228);
    const mh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.009, 0.006), materials.darkMahogany);
    mh.position.set(wx, 0.25, 0.228);
    g.add(fr, gl, mv, mh);
  });

  const door = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.17, 0.025), materials.darkMahogany);
  door.position.set(0, 0.155, 0.212);
  const atticRing = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.01, 6, 18), materials.burnishedGold);
  atticRing.position.set(0, 0.54, 0.282);
  const attic = new THREE.Mesh(new THREE.CircleGeometry(0.046, 16), materials.warmWindowGlow);
  attic.position.set(0, 0.54, 0.278);
  g.add(door, atticRing, attic);

  g.scale.setScalar(scale);
  return g;
}

function createGothicCathedral(materials, scale = 1) {
  const cath = new THREE.Group();
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.09, 0.68), materials.emeraldMarble);
  plinth.position.y = 0.045;
  const nave = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.62, 0.56), materials.deepPinePaper);
  nave.position.y = 0.4;
  nave.castShadow = true;
  cath.add(plinth, nave);

  [[-0.42, 0.26], [0.42, 0.26], [-0.42, -0.26], [0.42, -0.26]].forEach(([bx, bz]) => {
    const bt = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.64, 0.09), materials.emeraldMarble);
    bt.position.set(bx, 0.38, bz);
    const cp = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.1, 4), materials.burnishedGold);
    cp.rotation.y = Math.PI / 4;
    cp.position.set(bx, 0.74, bz);
    cath.add(bt, cp);
  });

  const gs = new THREE.Shape();
  gs.moveTo(-0.48, 0);
  gs.lineTo(0, 0.45);
  gs.lineTo(0.48, 0);
  gs.closePath();
  const gGeo = new THREE.ExtrudeGeometry(gs, { depth: 0.64, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012 });
  gGeo.translate(0, 0.69, -0.32);
  cath.add(new THREE.Mesh(gGeo, materials.snowFlock));

  const tower = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.18, 0.38), materials.emeraldMarble);
  tower.position.set(0, 0.66, -0.11);
  const cLow = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.048, 0.44), materials.burnishedGold);
  cLow.position.set(0, 1.25, -0.11);
  const cUp = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.048, 0.42), materials.brightGoldFoil);
  cUp.position.set(0, 1.54, -0.11);
  const bell = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.11, 14), materials.brightGoldFoil);
  bell.position.set(0, 1.39, -0.11);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.94, 8), materials.antiqueBrass);
  spire.position.set(0, 2.02, -0.11);
  const crossV = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.26, 6), materials.brightGoldFoil);
  crossV.position.set(0, 2.58, -0.11);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.02, 0.02), materials.brightGoldFoil);
  crossH.position.set(0, 2.63, -0.11);
  cath.add(tower, cLow, cUp, bell, spire, crossV, crossH);

  [[-0.145, -0.255], [0.145, -0.255], [-0.145, 0.035], [0.145, 0.035]].forEach(([px, pz]) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.28, 8), materials.burnishedGold);
    col.position.set(px, 1.39, pz);
    cath.add(col);
  });

  // Detailed spoke rose window on front facade
  const rRing = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.017, 8, 28), materials.brightGoldFoil);
  rRing.position.set(0, 0.89, 0.33);
  const rGlass = new THREE.Mesh(new THREE.CircleGeometry(0.104, 20), materials.warmWindowGlow);
  rGlass.position.set(0, 0.89, 0.326);
  cath.add(rRing, rGlass);
  for (let s = 0; s < 3; s++) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.01, 0.008), materials.burnishedGold);
    sp.position.set(0, 0.89, 0.332);
    sp.rotation.z = (s * Math.PI) / 3;
    cath.add(sp);
  }

  [-0.24, 0.24].forEach((wx) => {
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, 0.026), materials.burnishedGold);
    f.position.set(wx, 0.4, 0.28);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.102, 0.235), materials.warmWindowGlow);
    gl.position.set(wx, 0.4, 0.295);
    const mv = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.24, 0.008), materials.antiqueBrass);
    mv.position.set(wx, 0.4, 0.298);
    cath.add(f, gl, mv);
  });
  const portal = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.32, 0.06), materials.emeraldMarble);
  portal.position.set(0, 0.24, 0.28);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.24), materials.warmWindowGlow);
  door.position.set(0, 0.22, 0.314);
  cath.add(portal, door);

  cath.scale.setScalar(scale);
  return cath;
}

function createArchedStoneBridge(materials) {
  const g = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.62, 0.02, 0),
    new THREE.Vector3(-0.3, 0.19, 0),
    new THREE.Vector3(0.0, 0.24, 0),
    new THREE.Vector3(0.3, 0.19, 0),
    new THREE.Vector3(0.62, 0.02, 0),
  ]);
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const p = curve.getPoint(t);
    const tang = curve.getTangent(t);
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.032, 0.34), materials.darkMahogany);
    plank.position.copy(p);
    plank.rotation.z = Math.atan2(tang.y, tang.x);
    g.add(plank);
  }
  [-0.16, 0.16].forEach((rz) => {
    const rPts = curve.getPoints(20).map((pt) => new THREE.Vector3(pt.x, pt.y + 0.15, rz));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rPts), 24, 0.012, 6, false), materials.burnishedGold));
    [0.04, 0.28, 0.5, 0.72, 0.96].forEach((t) => {
      const bp = curve.getPoint(t);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.16, 6), materials.antiqueBrass);
      post.position.set(bp.x, bp.y + 0.08, rz);
      g.add(post);
    });
  });
  return g;
}

function createStreetLamp(materials, height = 0.62, sparkleTexture = null) {
  const lamp = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.056, 0.09, 8), materials.antiqueBrass);
  base.position.y = 0.045;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.024, height, 8), materials.antiqueBrass);
  post.position.y = 0.09 + height * 0.5;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.024, 0.04, 6), materials.burnishedGold);
  collar.position.y = 0.09 + height;
  const globe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.036, 0.095, 6), materials.warmWindowGlow);
  globe.position.y = 0.09 + height + 0.06;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.066, 0.06, 6), materials.burnishedGold);
  cap.position.y = 0.09 + height + 0.135;
  lamp.add(base, post, collar, globe, cap);

  if (sparkleTexture) {
    const aura = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: sparkleTexture,
        color: 0xffcf78,
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    aura.position.y = 0.09 + height + 0.06;
    aura.scale.set(0.32, 0.32, 1);
    aura.userData.skipDepth = true;
    lamp.add(aura);
  }
  return lamp;
}

function createStudioCandlestick(heightScale, materials, flameMat, sparkleTexture) {
  const g = new THREE.Group();
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.115, 0.0),
    new THREE.Vector2(0.11, 0.026),
    new THREE.Vector2(0.068, 0.062),
    new THREE.Vector2(0.03, 0.125),
    new THREE.Vector2(0.05, 0.185),
    new THREE.Vector2(0.024, 0.28),
    new THREE.Vector2(0.038, 0.36),
    new THREE.Vector2(0.082, 0.41),
    new THREE.Vector2(0.074, 0.435),
    new THREE.Vector2(0.04, 0.43),
  ];
  const holder = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), materials.burnishedGold);
  holder.castShadow = true;
  g.add(holder);

  const candleH = 0.38 * heightScale;
  const taper = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, candleH, 14), materials.ivoryWax);
  taper.position.y = 0.42 + candleH * 0.5;
  g.add(taper);

  const flameY = 0.42 + candleH + 0.062;
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.11, 10), flameMat);
  flame.position.y = flameY;
  flame.userData.skipDepth = true;
  g.add(flame);

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: sparkleTexture,
      color: 0xffc464,
      transparent: true,
      opacity: 0.38,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  halo.position.y = flameY + 0.01;
  halo.scale.set(0.24, 0.24, 1);
  halo.userData.skipDepth = true;
  g.add(halo);
  return g;
}

function createHollyGarlandArc(pts3, materials) {
  const g = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3(pts3);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 0.048, 8, false), materials.pineFoliage));
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const p = curve.getPoint(t);
    if (i % 2 === 0) {
      const berry = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), materials.burgundyEnamel);
      berry.position.set(p.x, p.y - 0.02, p.z + 0.04);
      g.add(berry);
    } else {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), materials.warmWindowGlow);
      bulb.position.set(p.x, p.y - 0.02, p.z + 0.042);
      g.add(bulb);
    }
  }
  return g;
}

function createLuxuryGiftParcel(w, h, d, bodyMat, ribMat) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bodyMat);
  body.position.y = h * 0.5;
  body.castShadow = true;
  const lid = new THREE.Mesh(new THREE.BoxGeometry(w + 0.024, 0.038, d + 0.024), bodyMat);
  lid.position.y = h - 0.012;
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.03, h + 0.015, 0.034), ribMat);
  r1.position.y = h * 0.5;
  const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.034, h + 0.015, d + 0.03), ribMat);
  r2.position.y = h * 0.5;
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.011, 8, 16), ribMat);
  bow.position.y = h + 0.034;
  const bow2 = bow.clone();
  bow2.rotation.y = Math.PI / 2;
  g.add(body, lid, r1, r2, bow, bow2);
  return g;
}

function createAuroraRibbon(y, z, seed = 2.0, width = 8.4, height = 2.8) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height, 48, 8),
    new THREE.ShaderMaterial({
      vertexShader: AURORA_STUDIO_VERTEX,
      fragmentShader: AURORA_STUDIO_FRAGMENT,
      uniforms: { uSeed: { value: seed } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    })
  );
  mesh.position.set(0, y, z);
  mesh.userData.skipDepth = true;
  return mesh;
}

function createGentleSnow(count, bounds, spriteTex, seed = 1, palette = [0xffe7b2, 0x52ebb8, 0xf6fbfa]) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const rand = seededRand(seed);
  const cols = palette.map((hex) => new THREE.Color(hex));

  for (let i = 0; i < count; i++) {
    pos[i * 3] = (rand() - 0.5) * bounds.x;
    pos[i * 3 + 1] = bounds.yMin + rand() * (bounds.yMax - bounds.yMin);
    pos[i * 3 + 2] = bounds.zMin + rand() * (bounds.zMax - bounds.zMin);
    const c = cols[Math.floor(rand() * cols.length)];
    const b = 0.48 + rand() * 0.52;
    col[i * 3] = c.r * b;
    col[i * 3 + 1] = c.g * b;
    col[i * 3 + 2] = c.b * b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(
    geo,
    new THREE.PointsMaterial({
      size: bounds.size || 0.11,
      map: spriteTex,
      vertexColors: true,
      transparent: true,
      opacity: bounds.opacity || 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  pts.userData.skipDepth = true;
  return pts;
}

function createFireworkBurst(center, radius, spriteTex, seed, colorHex = 0xffdf88) {
  const count = 110;
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const rand = seededRand(seed);
  const cMain = new THREE.Color(colorHex);
  const cWhite = new THREE.Color(0xfff7e2);

  for (let i = 0; i < count; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    const r = Math.pow(rand(), 0.42) * radius;
    pos[i * 3] = center[0] + Math.sin(phi) * Math.cos(theta) * r;
    pos[i * 3 + 1] = center[1] + Math.cos(phi) * r;
    pos[i * 3 + 2] = center[2] + Math.sin(phi) * Math.sin(theta) * r * 0.45;
    const c = r < radius * 0.35 ? cWhite : cMain;
    const fade = 1.0 - (r / radius) * 0.42;
    col[i * 3] = c.r * fade;
    col[i * 3 + 1] = c.g * fade;
    col[i * 3 + 2] = c.b * fade;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(
    geo,
    new THREE.PointsMaterial({
      size: 0.13,
      map: spriteTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  pts.userData.skipDepth = true;
  return pts;
}

/**
 * Procedural illuminated manuscript parchment texture for Card VI's Open Collector Chronicle.
 */
function createOpenParchmentTexture(isLeft = true) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 700;
  const ctx = c.getContext('2d');

  // Warm antique cream parchment with gentle spine shadow
  const bg = ctx.createLinearGradient(isLeft ? 512 : 0, 0, isLeft ? 0 : 512, 0);
  bg.addColorStop(0, '#c7b089');
  bg.addColorStop(0.14, '#efe0be');
  bg.addColorStop(0.85, '#f6ebd0');
  bg.addColorStop(1, '#dfd0ab');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 700);

  // Double gilded illuminated frame
  ctx.strokeStyle = '#b48735';
  ctx.lineWidth = 5;
  ctx.strokeRect(42, 48, 428, 604);
  ctx.strokeStyle = '#d4ad5c';
  ctx.lineWidth = 2;
  ctx.strokeRect(54, 60, 404, 580);

  // Illuminated chapter header & ornamental star compass
  ctx.fillStyle = '#8b2630';
  ctx.beginPath();
  ctx.arc(256, 148, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d4af5e';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#f2d995';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(isLeft ? '✦' : '✧', 256, 149);

  // Delicate calligraphic manuscript ruling lines & gilded drop-cap
  ctx.fillStyle = 'rgba(72, 54, 34, 0.52)';
  for (let row = 0; row < 14; row++) {
    const y = 216 + row * 27;
    const xStart = row < 3 ? 132 : 84;
    const w = row === 13 ? 210 : row % 4 === 3 ? 290 : 340 - (xStart - 84);
    ctx.fillRect(xStart, y, w, 4.5);
  }
  ctx.fillStyle = '#18543d';
  ctx.fillRect(82, 212, 38, 62);
  ctx.strokeStyle = '#c89e48';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(82, 212, 38, 62);
  ctx.fillStyle = '#f4de9c';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(isLeft ? 'N' : 'M', 101, 246);

  // Golden botanical vignette at footer
  ctx.strokeStyle = '#b88d3a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(126, 610);
  ctx.lineTo(386, 610);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Shared radiant molten-gold star material so hero crowns/finials gleam warmly at any angle (never black).
 */
function createLuminousGoldStarMat() {
  return new THREE.MeshStandardMaterial({
    color: 0xffefbd,
    emissive: 0xdfa635,
    emissiveIntensity: 0.72,
    metalness: 0.48,
    roughness: 0.22,
  });
}

/**
 * Off-screen Bespoke Full-World 3D Photography Studio for all 9 Collector Tarot Cards.
 * Each of the 9 complete panoramic worlds directly illustrates its card's Christmas blessing,
 * backed by painterly FBM cloud/star skies, high-resolution sculpted Alpine ranges & fine architecture.
 */
export class TarotStudio {
  constructor(renderer, studioEnv, materials, glowTexture, sparkleTexture, profile = null) {
    this.renderer = renderer;
    this.studioEnv = studioEnv;
    this.materials = materials;
    this.glowTexture = glowTexture;
    this.sparkleTexture = sparkleTexture;
    this.profile = profile;
    this.photoW = profile?.studioPhotoW || PHOTO_W;
    this.photoH = profile?.studioPhotoH || PHOTO_H;
    this.depthScale = profile?.studioDepthScale ?? 1.0;
    // Studio renders run ONLY ONCE during startup preload (0ms runtime FPS cost!),
    // so ALWAYS preserve full cinema OutputPass + Bloom lighting on every tier (zero dark/black card interiors!).
    this.useStudioBloom = true;
    this.flameMat = createCandleFlameMaterial();
    this.flameMat.uniforms.uTime.value = 1.75;
    this.flameMat.uniforms.uWind.value = 0.08;

    this.cache = new Map();
    this.sharedMaterialsSet = new Set(Object.values(materials));
    this.sharedMaterialsSet.add(this.flameMat);
    this.linearDepthMat = createLinearDepthMaterial();

    this.studioScene = new THREE.Scene();
    this.studioScene.environment = studioEnv;
    this.studioScene.background = new THREE.Color(0x000000);
    this.studioCamera = new THREE.PerspectiveCamera(36, this.photoW / this.photoH, 0.1, 60);

    // Rich Editorial 3-Point Cinema Lighting
    this.hemi = new THREE.HemisphereLight(0x4b8e78, 0x0e1412, 0.72);
    this.keyLight = new THREE.DirectionalLight(0xffebc8, 2.05);
    this.keyLight.position.set(4.6, 7.4, 5.6);
    this.keyLight.castShadow = profile?.enableShadows !== false;
    this.keyLight.shadow.mapSize.set(profile?.isMobile ? 512 : 1024, profile?.isMobile ? 512 : 1024);
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 26;
    const d = 5.5;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;

    this.rimLight = new THREE.DirectionalLight(0x36e6b0, 1.18);
    this.rimLight.position.set(-5.4, 4.6, -4.8);

    this.fillLight = new THREE.DirectionalLight(0xf0c982, 0.76);
    this.fillLight.position.set(-3.2, 2.5, 5.4);

    this.accentPoint = new THREE.PointLight(0xffc96d, 1.5, 8.8, 1.8);
    this.accentPoint.position.set(0.4, 1.6, 1.5);

    this.studioScene.add(this.hemi, this.keyLight, this.rimLight, this.fillLight, this.accentPoint);

    // Painterly Atmospheric Sky Backdrop Plane
    this.bgUniforms = {
      uTopColor: { value: new THREE.Color(0x040b14) },
      uMidColor: { value: new THREE.Color(0x0b2226) },
      uHorizonColor: { value: new THREE.Color(0x163a33) },
      uGlowColor: { value: new THREE.Color(0x4a3518) },
      uGlowCenter: { value: new THREE.Vector2(0.5, 0.56) },
      uGlowRadius: { value: 0.42 },
      uCloudStrength: { value: 0.85 },
      uStarStrength: { value: 0.9 },
      uSeed: { value: 1.0 },
    };
    this.backdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 36),
      new THREE.ShaderMaterial({
        vertexShader: STUDIO_SKY_VERTEX,
        fragmentShader: STUDIO_SKY_FRAGMENT,
        uniforms: this.bgUniforms,
        depthWrite: false,
      })
    );
    this.backdrop.userData.skipDepth = true;
    this.studioScene.add(this.backdrop);

    this.studioRoot = new THREE.Group();
    this.studioScene.add(this.studioRoot);

    this.composer = null;
    this.bloomPass = null;
    this.outputPass = null;
    this._ensureStudioPipeline();
  }

  _ensureStudioPipeline() {
    if (!this.useStudioBloom || this.composer) return;
    const desiredSamples = this.profile?.studioSamples ?? 4;
    const studioSamples = this.renderer.capabilities.isWebGL2
      ? Math.min(desiredSamples, this.renderer.capabilities.maxSamples || 4)
      : 0;
    const studioRt = new THREE.WebGLRenderTarget(this.photoW, this.photoH, {
      type: THREE.HalfFloatType,
      samples: studioSamples,
    });
    this.composer = new EffectComposer(this.renderer, studioRt);
    this.composer.setPixelRatio(1);
    this.composer.setSize(this.photoW, this.photoH);
    this.composer.addPass(new RenderPass(this.studioScene, this.studioCamera));
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(this.photoW, this.photoH), 0.13, 0.28, 0.92);
    this.composer.addPass(this.bloomPass);
    this.outputPass = new OutputPass();
    this.composer.addPass(this.outputPass);
  }

  /**
   * Releases temporary offscreen composer & MSAA render targets after all 9 scenes are pre-baked,
   * reclaiming ~15–25 MB of mobile GPU VRAM permanently!
   */
  releaseOffscreenBuffers() {
    if (this.bloomPass) {
      this.bloomPass.dispose();
      this.bloomPass = null;
    }
    if (this.outputPass) {
      this.outputPass.dispose();
      this.outputPass = null;
    }
    if (this.composer) {
      this.composer.renderTarget1?.dispose();
      this.composer.renderTarget2?.dispose();
      this.composer = null;
    }
  }

  renderScenePair(studioSceneId) {
    if (this.cache.has(studioSceneId)) {
      return this.cache.get(studioSceneId);
    }

    this._ensureStudioPipeline();
    this._clearStudioRoot();
    const shot = this._populateStoryWorld(studioSceneId);

    this.studioCamera.aspect = this.photoW / this.photoH;
    this.studioCamera.fov = shot.fov || 38;
    this.studioCamera.position.set(...shot.camPos);
    this.studioCamera.lookAt(...shot.camLook);
    this.studioCamera.updateProjectionMatrix();

    const gazeDir = new THREE.Vector3(...shot.camLook).sub(this.studioCamera.position).normalize();
    this.backdrop.position.copy(this.studioCamera.position).addScaledVector(gazeDir, 18.5);
    this.backdrop.quaternion.copy(this.studioCamera.quaternion);

    const prevSize = new THREE.Vector2();
    this.renderer.getSize(prevSize);
    const prevDpr = this.renderer.getPixelRatio();
    const prevExposure = this.renderer.toneMappingExposure;

    const pw = this.photoW;
    const ph = this.photoH;

    this.renderer.setPixelRatio(1);
    this.renderer.setSize(pw, ph, false);
    this.renderer.toneMappingExposure = shot.exposure || 1.1;

    // PASS 1: Crisp Cinema Color Render
    this.backdrop.visible = true;
    this.studioScene.overrideMaterial = null;
    if (this.useStudioBloom && this.composer) {
      this.composer.setPixelRatio(1);
      this.composer.setSize(pw, ph);
      this.bloomPass.strength = shot.bloom ?? 0.13;
      this.bloomPass.setSize(pw, ph);
      this.composer.render();
    } else {
      this.renderer.setClearColor(0x000000, 1);
      this.renderer.clear();
      this.renderer.render(this.studioScene, this.studioCamera);
    }

    const colorCanvas = document.createElement('canvas');
    colorCanvas.width = pw;
    colorCanvas.height = ph;
    const cCtx = colorCanvas.getContext('2d');
    cCtx.drawImage(this.renderer.domElement, 0, 0, pw, ph);

    // Subtle editorial edge vignette
    const vig = cCtx.createRadialGradient(
      pw * 0.5,
      ph * 0.45,
      pw * 0.34,
      pw * 0.5,
      ph * 0.5,
      ph * 0.68
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(0.8, 'rgba(3,9,7,0.08)');
    vig.addColorStop(1, 'rgba(2,7,5,0.34)');
    cCtx.fillStyle = vig;
    cCtx.fillRect(0, 0, pw, ph);

    // PASS 2: Smooth Linear 3D Depth Map for True Stereoscopic Glass Parallax
    const hiddenForDepth = [];
    this.studioScene.traverse((obj) => {
      if (obj.userData?.skipDepth && obj.visible) {
        obj.visible = false;
        hiddenForDepth.push(obj);
      }
    });
    this.linearDepthMat.uniforms.uNearDepth.value = shot.depthNear ?? 2.4;
    this.linearDepthMat.uniforms.uFarDepth.value = shot.depthFar ?? 11.2;

    const dw = Math.max(128, Math.round(pw * this.depthScale));
    const dh = Math.max(128, Math.round(ph * this.depthScale));
    if (dw !== pw || dh !== ph) {
      this.renderer.setSize(dw, dh, false);
    }

    this.studioScene.overrideMaterial = this.linearDepthMat;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.setClearColor(0x000000, 1);
    this.renderer.clear();
    this.renderer.render(this.studioScene, this.studioCamera);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.studioScene.overrideMaterial = null;
    hiddenForDepth.forEach((o) => {
      o.visible = true;
    });

    const depthCanvas = document.createElement('canvas');
    depthCanvas.width = dw;
    depthCanvas.height = dh;
    const dCtx = depthCanvas.getContext('2d');
    dCtx.fillStyle = '#000000';
    dCtx.fillRect(0, 0, dw, dh);
    const blurPx = Math.max(2, Math.round(5 * this.depthScale));
    dCtx.filter = `blur(${blurPx}px)`;
    dCtx.drawImage(this.renderer.domElement, 0, 0, dw, dh);
    dCtx.filter = 'none';

    // Restore live renderer
    this.renderer.toneMappingExposure = prevExposure;
    this.renderer.setPixelRatio(prevDpr);
    this.renderer.setSize(prevSize.x, prevSize.y, false);
    this._clearStudioRoot();

    const pair = { colorCanvas, depthCanvas };
    this.cache.set(studioSceneId, pair);
    return pair;
  }

  /**
   * One-shot full-resolution (920×1080, 4× MSAA + Bloom + OutputPass) studio color render
   * used ONLY when saving a keepsake PNG on mobile/low-end tiers so exported images match
   * desktop flagship quality 100% with ZERO permanent VRAM retention!
   */
  renderFullResColorCanvas(studioSceneId) {
    if (this.photoW >= PHOTO_W && this.photoH >= PHOTO_H && this.cache.has(studioSceneId)) {
      return this.cache.get(studioSceneId).colorCanvas;
    }

    this._clearStudioRoot();
    const shot = this._populateStoryWorld(studioSceneId);

    const prevAspect = this.studioCamera.aspect;
    const prevSize = new THREE.Vector2();
    this.renderer.getSize(prevSize);
    const prevDpr = this.renderer.getPixelRatio();
    const prevExposure = this.renderer.toneMappingExposure;

    let tempRt = null;
    let tempComposer = null;
    let tempBloom = null;
    let tempOutput = null;

    try {
      this.studioCamera.aspect = PHOTO_W / PHOTO_H;
      this.studioCamera.fov = shot.fov || 38;
      this.studioCamera.position.set(...shot.camPos);
      this.studioCamera.lookAt(...shot.camLook);
      this.studioCamera.updateProjectionMatrix();

      const gazeDir = new THREE.Vector3(...shot.camLook).sub(this.studioCamera.position).normalize();
      this.backdrop.position.copy(this.studioCamera.position).addScaledVector(gazeDir, 18.5);
      this.backdrop.quaternion.copy(this.studioCamera.quaternion);

      this.renderer.setPixelRatio(1);
      this.renderer.setSize(PHOTO_W, PHOTO_H, false);
      this.renderer.toneMappingExposure = shot.exposure || 1.1;

      const samples = this.renderer.capabilities.isWebGL2
        ? Math.min(4, this.renderer.capabilities.maxSamples || 4)
        : 0;
      tempRt = new THREE.WebGLRenderTarget(PHOTO_W, PHOTO_H, {
        type: THREE.HalfFloatType,
        samples,
      });
      tempComposer = new EffectComposer(this.renderer, tempRt);
      tempComposer.setPixelRatio(1);
      tempComposer.setSize(PHOTO_W, PHOTO_H);
      tempComposer.addPass(new RenderPass(this.studioScene, this.studioCamera));
      tempBloom = new UnrealBloomPass(new THREE.Vector2(PHOTO_W, PHOTO_H), shot.bloom ?? 0.13, 0.28, 0.92);
      tempComposer.addPass(tempBloom);
      tempOutput = new OutputPass();
      tempComposer.addPass(tempOutput);

      this.backdrop.visible = true;
      this.studioScene.overrideMaterial = null;
      tempComposer.render();

      const colorCanvas = document.createElement('canvas');
      colorCanvas.width = PHOTO_W;
      colorCanvas.height = PHOTO_H;
      const cCtx = colorCanvas.getContext('2d');
      cCtx.drawImage(this.renderer.domElement, 0, 0, PHOTO_W, PHOTO_H);

      const vig = cCtx.createRadialGradient(
        PHOTO_W * 0.5,
        PHOTO_H * 0.45,
        PHOTO_W * 0.34,
        PHOTO_W * 0.5,
        PHOTO_H * 0.5,
        PHOTO_H * 0.68
      );
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(0.8, 'rgba(3,9,7,0.08)');
      vig.addColorStop(1, 'rgba(2,7,5,0.34)');
      cCtx.fillStyle = vig;
      cCtx.fillRect(0, 0, PHOTO_W, PHOTO_H);

      return colorCanvas;
    } finally {
      if (tempBloom) tempBloom.dispose();
      if (tempOutput) tempOutput.dispose();
      if (tempComposer) {
        tempComposer.renderTarget1?.dispose();
        tempComposer.renderTarget2?.dispose();
      } else if (tempRt) {
        tempRt.dispose();
      }
      this.studioCamera.aspect = prevAspect;
      this.studioCamera.updateProjectionMatrix();
      this.renderer.toneMappingExposure = prevExposure;
      this.renderer.setPixelRatio(prevDpr);
      this.renderer.setSize(prevSize.x, prevSize.y, false);
      this._clearStudioRoot();
    }
  }

  _clearStudioRoot() {
    this.studioRoot.traverse((obj) => {
      if (obj.geometry && typeof obj.geometry.dispose === 'function') obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (m && !this.sharedMaterialsSet.has(m)) {
            if (m.map && m.map !== this.glowTexture && m.map !== this.sparkleTexture && m.map.dispose) m.map.dispose();
            if (m.bumpMap && m.bumpMap.dispose) m.bumpMap.dispose();
            if (m.roughnessMap && m.roughnessMap.dispose) m.roughnessMap.dispose();
            m.dispose();
          }
        });
      }
    });
    while (this.studioRoot.children.length > 0) {
      this.studioRoot.remove(this.studioRoot.children[0]);
    }
  }

  _setSkyMood({
    top,
    mid,
    horizon,
    glow,
    glowCenter = [0.5, 0.56],
    glowRadius = 0.44,
    clouds = 0.85,
    stars = 0.92,
    seed = 1.0,
    rimHex = 0x36e6b0,
    accentHex = 0xffca70,
    accentPos = [0.4, 1.8, 1.8],
    accentIntensity = 1.55,
  }) {
    this.bgUniforms.uTopColor.value.setHex(top);
    this.bgUniforms.uMidColor.value.setHex(mid);
    this.bgUniforms.uHorizonColor.value.setHex(horizon);
    this.bgUniforms.uGlowColor.value.setHex(glow);
    this.bgUniforms.uGlowCenter.value.set(...glowCenter);
    this.bgUniforms.uGlowRadius.value = glowRadius;
    this.bgUniforms.uCloudStrength.value = clouds;
    this.bgUniforms.uStarStrength.value = stars;
    this.bgUniforms.uSeed.value = seed;
    this.rimLight.color.setHex(rimHex);
    this.accentPoint.color.setHex(accentHex);
    this.accentPoint.position.set(...accentPos);
    this.accentPoint.intensity = accentIntensity;
  }

  /* ------------------------------------------------------------------------ */
  /* NINE (9) BLESSING-MATCHED FINE-SCULPTED PANORAMIC 3D CHRISTMAS WORLDS    */
  /* ------------------------------------------------------------------------ */
  _populateStoryWorld(id) {
    const m = this.materials;

    // =========================================================================
    // I · THE HEIRLOOM (珍藏之匣) — 《壁炉暖光·帝国鎏金彩蛋圣龛》
    // Matches blessing: "把每一个寻常冬日，都酿成值得反复翻阅的闪光珍藏"
    // Symmetrical, unmistakable Hero Composition: Carved Marble Fireplace Hearth
    // + Imperial Fabergé Egg centerpiece on mantel + Gothic Snowy Night Window!
    // =========================================================================
    if (id === 'heirloom') {
      this._setSkyMood({
        top: 0x040b18,
        mid: 0x0b2232,
        horizon: 0x16383a,
        glow: 0x4c391c,
        glowCenter: [0.5, 0.72],
        glowRadius: 0.34,
        clouds: 0.85,
        stars: 1.0,
        seed: 1.4,
        rimHex: 0x35deb0,
        accentHex: 0xffaa48,
        accentPos: [0.0, 0.72, -0.35],
        accentIntensity: 2.45,
      });

      // Distant snowy Alpine peaks, luminous golden crescent moon & framing snow pines visible through arched window
      this.studioRoot.add(createSculptedAlpineRange(-6.2, 0.15, 14, 2.2, 1.3));
      const moonGroup = new THREE.Group();
      moonGroup.position.set(0.56, 3.04, -4.8);
      const moonDisc = new THREE.Mesh(
        new THREE.CircleGeometry(0.24, 32),
        new THREE.MeshBasicMaterial({ color: 0xfef0cb })
      );
      moonDisc.userData.skipDepth = true;
      const moonGlow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.glowTexture,
          color: 0xffe49e,
          transparent: true,
          opacity: 0.42,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      moonGlow.scale.set(1.25, 1.25, 1);
      moonGlow.userData.skipDepth = true;
      moonGroup.add(moonDisc, moonGlow);
      const outP1 = createFineAlpineSpruce(1.5, m, true);
      outP1.position.set(-0.92, 0.4, -3.55);
      const outP2 = createFineAlpineSpruce(1.58, m, true);
      outP2.position.set(0.95, 0.38, -3.7);
      this.studioRoot.add(moonGroup, outP1, outP2);

      // Polished Dark Walnut Salon Floor & Paneled Emerald-Velvet Flanking Walls
      const floor = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.22, 4.4), m.darkMahogany);
      floor.position.set(0, -0.11, 0.25);
      floor.receiveShadow = true;
      this.studioRoot.add(floor);

      [-2.18, 2.18].forEach((wx) => {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(2.24, 4.8, 0.24), m.emeraldVelvet);
        wall.position.set(wx, 2.2, -1.24);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.055, 0.28), m.burnishedGold);
        rail.position.set(wx, 1.34, -1.22);
        const wainscot = new THREE.Mesh(new THREE.BoxGeometry(2.24, 1.32, 0.26), m.darkMahogany);
        wainscot.position.set(wx, 0.66, -1.23);
        this.studioRoot.add(wall, rail, wainscot);
      });

      // Centered Tall Gothic Arched Snowy Night Window directly above the Mantelpiece
      const archPts = [];
      for (let i = 0; i <= 28; i++) {
        const a = (i / 28) * Math.PI;
        archPts.push(new THREE.Vector3(Math.cos(a) * 1.08, 2.48 + Math.sin(a) * 1.08, -1.22));
      }
      const winArch = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(archPts), 40, 0.068, 10, false),
        m.burnishedGold
      );
      [-1.08, 1.08].forEach((jx) => {
        const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.24, 0.14), m.burnishedGold);
        jamb.position.set(jx, 1.88, -1.22);
        this.studioRoot.add(jamb);
      });
      // Delicate arched window mullions framing the starry sky (kept off center so Fabergé Egg silhouette stays clean!)
      [-0.54, 0.54].forEach((mx) => {
        const mv = new THREE.Mesh(new THREE.BoxGeometry(0.026, 2.08, 0.03), m.antiqueBrass);
        mv.position.set(mx, 2.34, -1.24);
        this.studioRoot.add(mv);
      });
      const mh = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.028, 0.03), m.antiqueBrass);
      mh.position.set(0, 2.48, -1.24);
      this.studioRoot.add(winArch, mh);

      // GRAND SYMMETRICAL CARVED EMERALD-MARBLE & GOLD CHRISTMAS FIREPLACE HEARTH (x = 0)
      const hearth = new THREE.Group();
      hearth.position.set(0, 0, -0.78);

      const hearthSlab = new THREE.Mesh(new THREE.BoxGeometry(3.06, 0.12, 0.96), m.emeraldMarble);
      hearthSlab.position.set(0, 0.06, 0.12);
      const slabRim = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.028, 0.98), m.burnishedGold);
      slabRim.position.set(0, 0.125, 0.12);
      hearth.add(hearthSlab, slabRim);

      // Fluted Marble Fireplace Jamb Pillars with Gold Capitals
      [-1.06, 1.06].forEach((px) => {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.12, 0.46), m.emeraldMarble);
        pil.position.set(px, 0.68, 0);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.075, 0.52), m.burnishedGold);
        cap.position.set(px, 1.23, 0);
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.52), m.antiqueBrass);
        base.position.set(px, 0.16, 0);
        hearth.add(pil, cap, base);
      });

      // Carved Mantel Frieze & Wide Sculpted Mantel Shelf (top at y = 1.38)
      const frieze = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.18, 0.44), m.emeraldMarble);
      frieze.position.set(0, 1.18, 0);
      const mantel = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.12, 0.58), m.emeraldMarble);
      mantel.position.set(0, 1.32, 0.04);
      const mantelTrim = new THREE.Mesh(new THREE.BoxGeometry(2.78, 0.036, 0.61), m.brightGoldFoil);
      mantelTrim.position.set(0, 1.39, 0.04);
      hearth.add(frieze, mantel, mantelTrim);

      // Deep Warm Firebox + Wrought Brass Fire Grate + Rich Layered Crackling Amber Fire
      const firebox = new THREE.Mesh(
        new THREE.BoxGeometry(1.78, 1.02, 0.32),
        new THREE.MeshBasicMaterial({ color: 0x1a0905 })
      );
      firebox.position.set(0, 0.61, -0.14);
      const fireBackGlow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.glowTexture,
          color: 0xff7e26,
          transparent: true,
          opacity: 0.42,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      fireBackGlow.position.set(0, 0.48, 0.02);
      fireBackGlow.scale.set(1.65, 0.95, 1);
      fireBackGlow.userData.skipDepth = true;
      hearth.add(firebox, fireBackGlow);

      // Crossed Hearth Logs + Glowing Embers + Layered Painterly Flames
      const log1 = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.082, 0.88, 10), m.darkMahogany);
      log1.rotation.z = Math.PI / 2 + 0.14;
      log1.position.set(-0.04, 0.24, 0.0);
      const log2 = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.074, 0.82, 10), m.darkMahogany);
      log2.rotation.z = Math.PI / 2 - 0.16;
      log2.rotation.y = 0.28;
      log2.position.set(0.06, 0.28, 0.04);
      const emberMat = new THREE.MeshStandardMaterial({
        color: 0xb8300a,
        emissive: 0xec4e10,
        emissiveIntensity: 1.05,
        roughness: 0.72,
      });
      const embers = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 10), emberMat);
      embers.scale.set(1.38, 0.28, 0.56);
      embers.position.set(0, 0.19, 0.01);
      hearth.add(log1, log2, embers);

      const flameOuterMat = new THREE.MeshBasicMaterial({ color: 0xf06518, transparent: true, opacity: 0.9 });
      const flameInnerMat = new THREE.MeshBasicMaterial({ color: 0xffb838, transparent: true, opacity: 0.92 });
      const flameCoreMat = new THREE.MeshBasicMaterial({ color: 0xffe89c });
      [
        { x: -0.26, h: 0.34, r: 0.095 },
        { x: -0.07, h: 0.48, r: 0.125 },
        { x: 0.12, h: 0.42, r: 0.112 },
        { x: 0.28, h: 0.3, r: 0.088 },
      ].forEach(({ x, h, r }) => {
        const fo = new THREE.Mesh(new THREE.ConeGeometry(r, h, 10), flameOuterMat);
        fo.position.set(x, 0.22 + h * 0.45, 0.03);
        fo.userData.skipDepth = true;
        const fi = new THREE.Mesh(new THREE.ConeGeometry(r * 0.62, h * 0.72, 10), flameInnerMat);
        fi.position.set(x, 0.22 + h * 0.34, 0.048);
        fi.userData.skipDepth = true;
        const fc = new THREE.Mesh(new THREE.ConeGeometry(r * 0.32, h * 0.42, 8), flameCoreMat);
        fc.position.set(x, 0.22 + h * 0.22, 0.062);
        fc.userData.skipDepth = true;
        hearth.add(fo, fi, fc);
      });

      // Ornate Brass Fireplace Grate & Twin Andirons
      for (let gx = -0.64; gx <= 0.641; gx += 0.213) {
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 8), m.antiqueBrass);
        bar.position.set(gx, 0.32, 0.2);
        hearth.add(bar);
      }
      [0.22, 0.44].forEach((ry) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.022, 0.022), m.burnishedGold);
        rail.position.set(0, ry, 0.2);
        hearth.add(rail);
      });
      [-0.72, 0.72].forEach((ax) => {
        const andiron = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.042, 0.46, 10), m.burnishedGold);
        andiron.position.set(ax, 0.35, 0.24);
        const finial = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 12), m.brightGoldFoil);
        finial.position.set(ax, 0.6, 0.24);
        hearth.add(andiron, finial);
      });

      // Lush Christmas Holly, Ruby Berries & Fairy Lights Mantel Garland
      hearth.add(
        createHollyGarlandArc(
          [
            new THREE.Vector3(-1.26, 1.36, 0.34),
            new THREE.Vector3(-0.62, 1.24, 0.36),
            new THREE.Vector3(0.0, 1.32, 0.36),
            new THREE.Vector3(0.62, 1.24, 0.36),
            new THREE.Vector3(1.26, 1.36, 0.34),
          ],
          m
        )
      );

      // UNDISPUTED HERO CENTERPIECE ON MANTEL: Imperial Fabergé Egg on Velvet-Gold Goblet Plinth!
      const heroPlinth = new THREE.Group();
      heroPlinth.position.set(0, 1.4, 0.06);
      const cushionBase = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.1, 24), m.burgundyVelvet);
      cushionBase.position.y = 0.05;
      const cushionRim = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.018, 10, 36), m.brightGoldFoil);
      cushionRim.rotation.x = Math.PI / 2;
      cushionRim.position.y = 0.1;

      // Turned gold Fabergé imperial chalice stand cradling the egg base cleanly (zero clipping!)
      const cupPts = [
        new THREE.Vector2(0.0, 0.1),
        new THREE.Vector2(0.24, 0.1),
        new THREE.Vector2(0.16, 0.14),
        new THREE.Vector2(0.08, 0.2),
        new THREE.Vector2(0.11, 0.25),
        new THREE.Vector2(0.2, 0.32),
        new THREE.Vector2(0.18, 0.33),
      ];
      const chalice = new THREE.Mesh(new THREE.LatheGeometry(cupPts, 28), m.burnishedGold);
      const egg = createSculptedOrnamentByIndex(0, m, this.flameMat, this.sparkleTexture);
      egg.scale.setScalar(2.65);
      egg.position.set(0, 0.68, 0); // bottom of egg sits nested neatly in chalice at y=0.25..0.32!

      // Delicate Golden Filigree Halo behind the Imperial Egg so it crowns against the dark starry window!
      const haloOuter = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.014, 10, 48), m.brightGoldFoil);
      haloOuter.position.set(0, 0.68, -0.18);
      const haloInner = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.008, 8, 40), m.burnishedGold);
      haloInner.position.set(0, 0.68, -0.18);
      for (let s = 0; s < 12; s++) {
        const a = (s / 12) * Math.PI * 2;
        const starBead = new THREE.Mesh(new THREE.OctahedronGeometry(0.028, 0), createLuminousGoldStarMat());
        starBead.position.set(Math.cos(a) * 0.62, 0.68 + Math.sin(a) * 0.62, -0.18);
        heroPlinth.add(starBead);
      }
      heroPlinth.add(cushionBase, cushionRim, chalice, egg, haloOuter, haloInner);
      hearth.add(heroPlinth);

      // Symmetrical Twin Brass Candlesticks flanking the Imperial Fabergé Egg on the Mantel
      [-0.96, 0.96].forEach((cx) => {
        const cs = createStudioCandlestick(0.86, m, this.flameMat, this.sparkleTexture);
        cs.position.set(cx, 1.4, 0.06);
        hearth.add(cs);
      });
      this.studioRoot.add(hearth);

      // Clean, Balanced Foreground Hearth Accents (well separated from fireplace center)
      const gL = createLuxuryGiftParcel(0.44, 0.28, 0.36, m.burgundyVelvet, m.brightGoldFoil);
      gL.position.set(-1.38, 0, 0.36);
      gL.rotation.y = 0.28;
      const gR = createLuxuryGiftParcel(0.44, 0.3, 0.36, m.emeraldVelvet, m.brightGoldFoil);
      gR.position.set(1.38, 0, 0.36);
      gR.rotation.y = -0.28;
      const sideLanternL = createStreetLamp(m, 0.42, this.sparkleTexture);
      sideLanternL.position.set(-1.68, 0, -0.22);
      const sideLanternR = createStreetLamp(m, 0.42, this.sparkleTexture);
      sideLanternR.position.set(1.68, 0, -0.22);

      this.studioRoot.add(
        gL,
        gR,
        sideLanternL,
        sideLanternR,
        createGentleSnow(110, { x: 4.2, yMin: 1.4, yMax: 4.0, zMin: -4.6, zMax: -1.6, size: 0.11 }, this.sparkleTexture, 14)
      );

      return { camPos: [0.0, 1.66, 4.22], camLook: [0.0, 1.54, -0.72], fov: 39, depthNear: 2.3, depthFar: 10.6, exposure: 1.12, bloom: 0.13 };
    }

    // =========================================================================
    // II · THE SNOWGLOBE (雪境微光) — 《风雪露台·发光水晶雪境》
    // Matches blessing: "外头纵然凛冬风雪漫天，愿你心中永远留有一座安静发光的水晶雪境"
    // =========================================================================
    if (id === 'snowglobe') {
      this._setSkyMood({
        top: 0x040b16,
        mid: 0x0a252d,
        horizon: 0x16413b,
        glow: 0x2c6050,
        glowCenter: [0.5, 0.58],
        glowRadius: 0.52,
        clouds: 1.0,
        stars: 0.95,
        seed: 2.6,
        rimHex: 0x3ef0ba,
        accentHex: 0xffd584,
        accentPos: [0.0, 1.35, 0.4],
        accentIntensity: 1.9,
      });

      // Dramatic Sculpted FBM Alpine Peaks + Swirling Snowstorm + Emerald Aurora outside!
      this.studioRoot.add(
        createSculptedAlpineRange(-5.8, -0.3, 16, 3.0, 2.2),
        createAuroraRibbon(3.1, -4.6, 1.6, 8.8, 2.6)
      );

      // Carved Snow-Dusted Stone Balcony & Balustrade
      const terrace = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.26, 3.2), m.emeraldMarble);
      terrace.position.set(0, -0.13, 0.2);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.11, 0.24), m.antiqueBrass);
      rail.position.set(0, 0.72, -1.28);
      const railSnow = new THREE.Mesh(new THREE.BoxGeometry(6.7, 0.04, 0.2), m.snowFlock);
      railSnow.position.set(0, 0.78, -1.28);
      this.studioRoot.add(terrace, rail, railSnow);
      for (let bx = -2.6; bx <= 2.6; bx += 0.58) {
        const bal = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.062, 0.72, 10), m.emeraldMarble);
        bal.position.set(bx, 0.36, -1.28);
        this.studioRoot.add(bal);
      }

      // Hero Crystal-Clear Snowglobe housing an ENTIRE Warmly Lit Serene Miniature Winter Village!
      const globe = new THREE.Group();
      globe.position.set(0, 0, 0.1);
      const basePts = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.86, 0.0),
        new THREE.Vector2(0.82, 0.11),
        new THREE.Vector2(0.7, 0.23),
        new THREE.Vector2(0.66, 0.38),
        new THREE.Vector2(0.72, 0.46),
        new THREE.Vector2(0.66, 0.52),
      ];
      globe.add(new THREE.Mesh(new THREE.LatheGeometry(basePts, 36), m.darkMahogany));
      const rimTop = new THREE.Mesh(new THREE.TorusGeometry(0.69, 0.025, 10, 48), m.burnishedGold);
      rimTop.rotation.x = Math.PI / 2;
      rimTop.position.y = 0.51;
      const snowMound = new THREE.Mesh(new THREE.SphereGeometry(0.66, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.45), m.snowFlock);
      snowMound.scale.set(1, 0.32, 1);
      snowMound.position.y = 0.51;
      globe.add(rimTop, snowMound);

      // Detailed serene illuminated village inside the crystal sphere
      const miniChapel = createGothicCathedral(m, 0.36);
      miniChapel.position.set(-0.08, 0.62, -0.15);
      const miniH1 = createFineChalet(0.42, m);
      miniH1.position.set(0.32, 0.61, 0.12);
      miniH1.rotation.y = -0.52;
      const miniH2 = createFineChalet(0.35, m);
      miniH2.position.set(-0.34, 0.61, 0.14);
      miniH2.rotation.y = 0.48;
      const mTree1 = createFineAlpineSpruce(0.54, m, true);
      mTree1.position.set(0.24, 0.6, -0.26);
      const mTree2 = createFineAlpineSpruce(0.46, m, true);
      mTree2.position.set(-0.38, 0.6, -0.14);
      const mPond = new THREE.Mesh(new THREE.CircleGeometry(0.21, 20), m.frozenIce);
      mPond.rotation.x = -Math.PI / 2;
      mPond.position.set(0.0, 0.65, 0.3);
      globe.add(miniChapel, miniH1, miniH2, mTree1, mTree2, mPond);

      // Ultra-clear subtle glass dome outline (ZERO foggy washout!)
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0xdff8f2,
        metalness: 0.05,
        roughness: 0.08,
        clearcoat: 0.9,
        clearcoatRoughness: 0.08,
        transparent: true,
        opacity: 0.11,
        depthWrite: false,
        envMapIntensity: 1.5,
      });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.95, 48, 48), glassMat);
      dome.position.y = 1.16;
      const glassRim = new THREE.Mesh(
        new THREE.TorusGeometry(0.945, 0.011, 10, 64),
        new THREE.MeshBasicMaterial({ color: 0xfff3d4, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      glassRim.position.y = 1.16;
      glassRim.userData.skipDepth = true;
      globe.add(dome, glassRim);
      this.studioRoot.add(globe);

      // Foreground warm terrace storm lantern, snow pine & gifts
      const lamp = createStreetLamp(m, 0.78, this.sparkleTexture);
      lamp.position.set(-1.42, 0, -0.45);
      const tPine = createFineAlpineSpruce(1.22, m, true);
      tPine.position.set(1.58, 0, -0.58);
      const g1 = createLuxuryGiftParcel(0.44, 0.3, 0.36, m.burgundyVelvet, m.brightGoldFoil);
      g1.position.set(-1.18, 0, 0.68);
      g1.rotation.y = 0.38;
      const g2 = createLuxuryGiftParcel(0.38, 0.26, 0.32, m.emeraldVelvet, m.brightGoldFoil);
      g2.position.set(1.2, 0, 0.7);
      g2.rotation.y = -0.32;

      this.studioRoot.add(
        lamp,
        tPine,
        g1,
        g2,
        createGentleSnow(180, { x: 6.4, yMin: 0.2, yMax: 4.3, zMin: -4.2, zMax: 1.6, size: 0.11 }, this.sparkleTexture, 27)
      );

      return { camPos: [-0.32, 1.78, 4.95], camLook: [0, 1.24, -0.2], fov: 38, depthNear: 2.7, depthFar: 11.4, exposure: 1.1, bloom: 0.13 };
    }

    // =========================================================================
    // III · THE SANCTUARY (冬夜圣咏) — 《雪夜归途·暖灯教堂河畔》
    // Matches blessing: "愿每一个奔赴远方的夜晚，都有一盏为你亮起的暖金色灯火，照见安稳归途"
    // =========================================================================
    if (id === 'sanctuary') {
      this._setSkyMood({
        top: 0x030a15,
        mid: 0x082224,
        horizon: 0x143e36,
        glow: 0x265e4c,
        glowCenter: [0.5, 0.62],
        glowRadius: 0.54,
        clouds: 0.92,
        stars: 1.0,
        seed: 3.3,
        rimHex: 0x2be8ab,
        accentHex: 0xffc668,
        accentPos: [0.0, 1.35, 1.8],
        accentIntensity: 1.85,
      });

      this.studioRoot.add(
        createSculptedAlpineRange(-5.6, -0.1, 16, 3.1, 3.5),
        createAuroraRibbon(3.25, -4.4, 2.4, 9.0, 2.8),
        createSnowyGround(6.4, 0, 3.1)
      );

      // Frozen Winding River Mirror + Warm Carved Arched Stone-and-Timber Footbridge guiding home!
      const river = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.25), m.frozenIce);
      river.rotation.x = -Math.PI / 2;
      river.rotation.z = -0.18;
      river.position.set(0, 0.025, 1.05);
      const bridge = createArchedStoneBridge(m);
      bridge.position.set(0.28, 0.02, 1.02);
      bridge.rotation.y = -0.22;
      this.studioRoot.add(river, bridge);

      // Warmly Lit Gothic Village Sanctuary & Half-Timbered Chalets with Chimney Smoke!
      const cath = createGothicCathedral(m, 1.08);
      cath.position.set(-0.15, 0.01, -0.62);
      cath.rotation.y = 0.16;
      this.studioRoot.add(cath);

      [
        { pos: [-1.55, 0.02, -0.18], rot: 0.44, sc: 0.96 },
        { pos: [1.4, 0.02, -0.45], rot: -0.36, sc: 1.02 },
        { pos: [1.85, 0.04, 0.45], rot: -0.72, sc: 0.85 },
        { pos: [-1.72, 0.04, 0.68], rot: 0.65, sc: 0.84 },
      ].forEach(({ pos, rot, sc }) => {
        const ch = createFineChalet(sc, m, this.glowTexture);
        ch.position.set(...pos);
        ch.rotation.y = rot;
        this.studioRoot.add(ch);
      });

      // Row of Warm Golden Victorian Lantern Streetlamps lighting the snowy pathway home!
      [[-0.82, 0.02, 0.62], [0.95, 0.02, 0.56], [-0.28, 0.02, 1.65], [0.42, 0.02, 0.08]].forEach(([lx, ly, lz]) => {
        const lm = createStreetLamp(m, 0.52, this.sparkleTexture);
        lm.position.set(lx, ly, lz);
        this.studioRoot.add(lm);
      });

      // Richly layered Snow-Dusted Pine Forest
      [
        [-2.42, -1.25, 1.42, true],
        [-1.32, -1.58, 1.55, false],
        [0.72, -1.62, 1.52, true],
        [2.05, -1.35, 1.42, false],
        [2.55, -0.32, 1.24, true],
        [-2.35, 0.28, 1.15, true],
        [-1.35, 1.75, 0.92, true],
        [1.52, 1.68, 0.95, true],
      ].forEach(([px, pz, sc, lit]) => {
        const sp = createFineAlpineSpruce(sc, m, lit);
        sp.position.set(px, 0.02, pz);
        this.studioRoot.add(sp);
      });

      this.studioRoot.add(
        createGentleSnow(150, { x: 6.8, yMin: 0.3, yMax: 4.6, zMin: -4.2, zMax: 2.2, size: 0.11 }, this.sparkleTexture, 38)
      );

      return { camPos: [0.38, 1.88, 5.35], camLook: [0, 1.15, -0.35], fov: 39, depthNear: 2.7, depthFar: 12.2, exposure: 1.12, bloom: 0.14 };
    }

    // =========================================================================
    // IV · THE CARILLON (星铃清音) — 《星月钟亭·极光雪地钟楼》
    // Matches blessing: "愿新岁的所有消息都如冬夜银铃般清脆动听，烦恼随初雪轻轻散去"
    // =========================================================================
    if (id === 'carillon') {
      this._setSkyMood({
        top: 0x030a14,
        mid: 0x082424,
        horizon: 0x133e34,
        glow: 0x2a664f,
        glowCenter: [0.5, 0.62],
        glowRadius: 0.56,
        clouds: 0.85,
        stars: 1.0,
        seed: 4.2,
        rimHex: 0x35f0b8,
        accentHex: 0xffd680,
        accentPos: [0, 2.0, 2.0],
        accentIntensity: 1.75,
      });

      this.studioRoot.add(
        createSculptedAlpineRange(-6.0, -0.1, 16, 3.0, 4.4),
        createAuroraRibbon(3.25, -4.4, 5.2, 9.2, 3.0),
        createSnowyGround(6.4, 0, 4.2)
      );

      // Stepped Circular Emerald-Marble Carillon Plaza
      const plaza = new THREE.Mesh(new THREE.CylinderGeometry(2.18, 2.34, 0.14, 48), m.emeraldMarble);
      plaza.position.y = 0.07;
      const plazaRim = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.025, 10, 64), m.burnishedGold);
      plazaRim.rotation.x = Math.PI / 2;
      plazaRim.position.y = 0.14;
      this.studioRoot.add(plaza, plazaRim);

      // Twin Fluted Brass Pilasters + Double-Ribbed Victorian Chime Arch + Crescent Moon!
      [-1.72, 1.72].forEach((px) => {
        const pil = new THREE.Group();
        pil.position.set(px, 0.14, 0);
        const pBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.22, 16), m.antiqueBrass);
        pBase.position.y = 0.11;
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.074, 1.78, 16), m.burnishedGold);
        shaft.position.y = 1.1;
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.068, 0.15, 16), m.brightGoldFoil);
        cap.position.y = 2.05;
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.072, 14, 14), m.emeraldCrystal);
        orb.position.y = 2.21;
        pil.add(pBase, shaft, cap, orb);
        this.studioRoot.add(pil);
      });

      const oPts = [];
      const iPts = [];
      for (let i = 0; i <= 32; i++) {
        const t = i / 32;
        const x = (t - 0.5) * 3.44;
        const y = 2.18 + Math.sin(t * Math.PI) * 1.18;
        oPts.push(new THREE.Vector3(x, y, 0));
        iPts.push(new THREE.Vector3(x * 0.94, y - 0.16, 0));
      }
      const oC = new THREE.CatmullRomCurve3(oPts);
      const iC = new THREE.CatmullRomCurve3(iPts);
      this.studioRoot.add(
        new THREE.Mesh(new THREE.TubeGeometry(oC, 48, 0.038, 10, false), m.burnishedGold),
        new THREE.Mesh(new THREE.TubeGeometry(iC, 48, 0.022, 8, false), m.brightGoldFoil)
      );
      for (let i = 1; i <= 9; i++) {
        const mid = oC.getPoint(i / 10).lerp(iC.getPoint(i / 10), 0.5);
        const r = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.01, 8, 18), m.brightGoldFoil);
        r.position.copy(mid);
        this.studioRoot.add(r);
      }

      // Sculpted Crescent Moon Crest
      const mShape = new THREE.Shape();
      for (let i = 0; i <= 24; i++) {
        const a = 0.45 + (i / 24) * (Math.PI * 2 - 0.9);
        if (i === 0) mShape.moveTo(Math.cos(a) * 0.3, Math.sin(a) * 0.3);
        else mShape.lineTo(Math.cos(a) * 0.3, Math.sin(a) * 0.3);
      }
      for (let i = 24; i >= 0; i--) {
        const a = 0.72 + (i / 24) * (Math.PI * 2 - 1.44);
        mShape.lineTo(0.12 + Math.cos(a) * 0.24, Math.sin(a) * 0.24);
      }
      mShape.closePath();
      const moonMat = new THREE.MeshStandardMaterial({
        color: 0xf7da8a,
        emissive: 0xd9a844,
        emissiveIntensity: 0.72,
        metalness: 0.45,
        roughness: 0.32,
      });
      const moon = new THREE.Mesh(
        new THREE.ExtrudeGeometry(mShape, { depth: 0.032, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008 }),
        moonMat
      );
      moon.position.set(0, 3.65, -0.016);
      moon.rotation.z = 0.22;
      this.studioRoot.add(moon);

      // 7 Swinging Brass Chime Bells + Shimmering Acoustic Golden Ripple Rings!
      const bellPts = [
        new THREE.Vector2(0.01, 0),
        new THREE.Vector2(0.052, -0.02),
        new THREE.Vector2(0.082, -0.09),
        new THREE.Vector2(0.106, -0.19),
        new THREE.Vector2(0.148, -0.26),
        new THREE.Vector2(0.156, -0.278),
        new THREE.Vector2(0.138, -0.282),
      ];
      const bellGeo = new THREE.LatheGeometry(bellPts, 28);
      for (let idx = 0; idx < 7; idx++) {
        const t = 0.14 + (idx / 6) * 0.72;
        const pt = iC.getPoint(t);
        const bp = new THREE.Group();
        bp.position.copy(pt);
        bp.rotation.z = (idx - 3) * 0.06;
        const rodLen = 0.22 + Math.abs(idx - 3) * 0.035;
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, rodLen, 6), m.antiqueBrass);
        rod.position.y = -rodLen * 0.5;
        const dome = new THREE.Mesh(bellGeo, m.burnishedGold);
        dome.position.y = -rodLen;
        const clapper = new THREE.Mesh(new THREE.OctahedronGeometry(0.056, 0), idx % 2 === 0 ? m.emeraldCrystal : m.clearCrystal);
        clapper.scale.set(0.8, 1.35, 0.8);
        clapper.position.y = -rodLen - 0.3;
        bp.add(rod, dome, clapper);

        if (idx === 2 || idx === 3 || idx === 4) {
          const ring = new THREE.Mesh(
            new THREE.RingGeometry(0.22, 0.24, 36),
            new THREE.MeshBasicMaterial({ color: 0xffdf8e, transparent: true, opacity: idx === 3 ? 0.52 : 0.28, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })
          );
          ring.rotation.x = Math.PI / 2;
          ring.position.y = -rodLen - 0.29;
          ring.userData.skipDepth = true;
          bp.add(ring);
        }
        this.studioRoot.add(bp);
      }

      // Cozy snowy village chalets, glowing streetlamps & snow-dusted pines framing the plaza
      [[-2.18, 0.75], [2.18, 0.75], [-1.38, -1.65], [1.38, -1.65]].forEach(([lx, lz]) => {
        const lm = createStreetLamp(m, 0.62, this.sparkleTexture);
        lm.position.set(lx, 0.02, lz);
        this.studioRoot.add(lm);
      });
      [[-2.42, -0.75, 1.42, true], [2.42, -0.75, 1.42, true], [-1.05, -2.65, 1.25, false], [1.05, -2.65, 1.28, true]].forEach(([px, pz, sc, lit]) => {
        const sp = createFineAlpineSpruce(sc, m, lit);
        sp.position.set(px, 0.02, pz);
        this.studioRoot.add(sp);
      });
      const backChalet1 = createFineChalet(0.82, m, this.glowTexture);
      backChalet1.position.set(-0.55, 0.02, -2.48);
      backChalet1.rotation.y = 0.22;
      const backChalet2 = createFineChalet(0.75, m, this.glowTexture);
      backChalet2.position.set(0.68, 0.02, -2.62);
      backChalet2.rotation.y = -0.25;
      this.studioRoot.add(
        backChalet1,
        backChalet2,
        createGentleSnow(150, { x: 6.6, yMin: 0.3, yMax: 4.8, zMin: -4.2, zMax: 2.0, size: 0.11 }, this.sparkleTexture, 46)
      );

      return { camPos: [0.22, 1.66, 5.65], camLook: [0, 1.85, -0.25], fov: 40, depthNear: 2.9, depthFar: 12.4, exposure: 1.12, bloom: 0.14 };
    }

    // =========================================================================
    // V · THE VOYAGER (乘星夜航) — 《乘星夜航·云海雪谷驯鹿雪橇》
    // Matches blessing: "愿你始终保有乘风逐星的勇气与浪漫，所赴之处皆是星河璀璨"
    // =========================================================================
    if (id === 'sleigh') {
      this._setSkyMood({
        top: 0x030816,
        mid: 0x0a212a,
        horizon: 0x163c35,
        glow: 0x4d3c1e,
        glowCenter: [0.4, 0.64],
        glowRadius: 0.44,
        clouds: 0.95,
        stars: 1.0,
        seed: 5.7,
        rimHex: 0x3ef2b6,
        accentHex: 0xffd584,
        accentPos: [-0.6, 2.5, 2.0],
        accentIntensity: 1.8,
      });

      this.studioRoot.add(
        createSculptedAlpineRange(-6.2, -0.35, 16, 3.2, 5.4),
        createAuroraRibbon(3.45, -4.8, 8.2, 9.4, 2.8),
        createSnowyGround(6.6, 0, 5.2)
      );

      // Luminous Full Winter Moon framing the leaping stags!
      const moonHalo = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: this.glowTexture, color: 0xffe8b5, transparent: true, opacity: 0.56, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      moonHalo.position.set(-0.55, 2.65, -2.9);
      moonHalo.scale.set(2.6, 2.6, 1);
      moonHalo.userData.skipDepth = true;
      const moonDisk = new THREE.Mesh(new THREE.CircleGeometry(0.64, 40), new THREE.MeshBasicMaterial({ color: 0xfbf0d6 }));
      moonDisk.position.set(-0.55, 2.65, -3.1);
      moonDisk.userData.skipDepth = true;
      this.studioRoot.add(moonDisk, moonHalo);

      // Warmly Glowing Valley Village far below the flying sleigh
      const vCath = createGothicCathedral(m, 0.62);
      vCath.position.set(-0.22, 0.02, -1.65);
      const vCh1 = createFineChalet(0.64, m, this.glowTexture);
      vCh1.position.set(-1.38, 0.02, -1.18);
      vCh1.rotation.y = 0.4;
      const vCh2 = createFineChalet(0.66, m, this.glowTexture);
      vCh2.position.set(1.22, 0.02, -1.25);
      vCh2.rotation.y = -0.35;
      this.studioRoot.add(vCath, vCh1, vCh2);

      [[-2.18, 0.55, 1.45, true], [-1.18, 0.25, 1.15, false], [1.18, 0.35, 1.2, true], [2.2, 0.5, 1.48, true], [-0.32, 0.78, 0.95, true], [0.48, -0.45, 1.05, false]].forEach(([px, pz, sc, lit]) => {
        const sp = createFineAlpineSpruce(sc, m, lit);
        sp.position.set(px, 0.02, pz);
        this.studioRoot.add(sp);
      });

      // Sculpted Baroque Swan-Neck Sleigh + 3 Leaping Multi-Tine Antlered Golden Stags!
      const sleigh = new THREE.Group();
      [-0.1, 0.1].forEach((rz) => {
        const c = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.36, 0, rz),
          new THREE.Vector3(0.22, 0, rz),
          new THREE.Vector3(0.38, 0.08, rz),
          new THREE.Vector3(0.45, 0.2, rz),
          new THREE.Vector3(0.38, 0.25, rz),
        ]);
        sleigh.add(new THREE.Mesh(new THREE.TubeGeometry(c, 22, 0.014, 6, false), m.brightGoldFoil));
      });
      const sideShape = new THREE.Shape();
      sideShape.moveTo(-0.3, 0.07);
      sideShape.lineTo(0.26, 0.07);
      sideShape.quadraticCurveTo(0.35, 0.16, 0.3, 0.28);
      sideShape.quadraticCurveTo(0.16, 0.2, 0.02, 0.23);
      sideShape.quadraticCurveTo(-0.16, 0.27, -0.28, 0.38);
      sideShape.quadraticCurveTo(-0.38, 0.29, -0.3, 0.07);
      const hullGeo = new THREE.ExtrudeGeometry(sideShape, { depth: 0.2, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012 });
      hullGeo.translate(0, 0, -0.1);
      sleigh.add(new THREE.Mesh(hullGeo, [m.burgundyEnamel, m.brightGoldFoil]));

      const sack = new THREE.Mesh(new THREE.DodecahedronGeometry(0.105, 1), m.emeraldVelvet);
      sack.position.set(-0.1, 0.29, 0);
      const gift = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.095, 0.095), m.brightGoldFoil);
      gift.position.set(0.06, 0.27, 0.02);
      sleigh.add(sack, gift);

      for (let d = 0; d < 3; d++) {
        const stag = new THREE.Group();
        stag.position.set(0.68 + d * 0.52, 0.16 + d * 0.09, d === 1 ? 0.08 : -0.06);
        stag.rotation.z = 0.16;
        const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.18, 8, 12), m.burnishedGold);
        torso.rotation.z = Math.PI / 2;
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.16, 10), m.burnishedGold);
        neck.position.set(0.1, 0.09, 0);
        neck.rotation.z = -0.45;
        const head = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.11, 10), m.brightGoldFoil);
        head.rotation.z = -Math.PI * 0.56;
        head.position.set(0.17, 0.16, 0);
        [-1, 1].forEach((side) => {
          const ac = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0.14, 0.18, side * 0.016),
            new THREE.Vector3(0.155, 0.25, side * 0.05),
            new THREE.Vector3(0.11, 0.31, side * 0.072),
          ]);
          stag.add(new THREE.Mesh(new THREE.TubeGeometry(ac, 10, 0.006, 5, false), m.brightGoldFoil));
        });
        [[-0.095, -0.075, -0.6], [0.09, -0.075, 0.65]].forEach(([lx, ly, rot]) => {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.007, 0.16, 6), m.antiqueBrass);
          leg.position.set(lx, ly, 0);
          leg.rotation.z = rot;
          stag.add(leg);
        });
        stag.add(torso, neck, head);
        sleigh.add(stag);
      }

      const rein = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.2, 0.23, 0),
        new THREE.Vector3(0.7, 0.24, 0),
        new THREE.Vector3(1.75, 0.44, 0),
      ]);
      sleigh.add(new THREE.Mesh(new THREE.TubeGeometry(rein, 22, 0.006, 5, false), m.brightGoldFoil));

      sleigh.position.set(-0.92, 2.08, 0.35);
      sleigh.rotation.set(0.04, -0.18, 0.14);
      sleigh.scale.setScalar(0.95);
      this.studioRoot.add(sleigh);

      // Sweeping golden stardust comet river behind sleigh
      const tCount = 160;
      const tPos = new Float32Array(tCount * 3);
      const tCol = new Float32Array(tCount * 3);
      const rand = seededRand(55);
      const cGold = new THREE.Color(0xffe094);
      const cEm = new THREE.Color(0x36e6ae);
      for (let i = 0; i < tCount; i++) {
        const u = i / tCount;
        tPos[i * 3] = -1.12 - u * 1.55 + (rand() - 0.5) * (0.12 + u * 0.36);
        tPos[i * 3 + 1] = 2.05 - Math.pow(u, 1.3) * 0.65 + (rand() - 0.5) * (0.1 + u * 0.3);
        tPos[i * 3 + 2] = 0.25 - u * 0.4;
        const c = i % 4 === 0 ? cEm : cGold;
        tCol[i * 3] = c.r;
        tCol[i * 3 + 1] = c.g;
        tCol[i * 3 + 2] = c.b;
      }
      const tGeo = new THREE.BufferGeometry();
      tGeo.setAttribute('position', new THREE.BufferAttribute(tPos, 3));
      tGeo.setAttribute('color', new THREE.BufferAttribute(tCol, 3));
      const trail = new THREE.Points(
        tGeo,
        new THREE.PointsMaterial({ size: 0.13, map: this.sparkleTexture, vertexColors: true, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      trail.userData.skipDepth = true;
      this.studioRoot.add(
        trail,
        createGentleSnow(120, { x: 6.5, yMin: 0.6, yMax: 4.5, zMin: -4.2, zMax: 1.5, size: 0.11 }, this.sparkleTexture, 58)
      );

      return { camPos: [0.05, 1.72, 5.45], camLook: [-0.05, 1.58, -0.35], fov: 40, depthNear: 2.8, depthFar: 12.2, exposure: 1.1, bloom: 0.14 };
    }

    // =========================================================================
    // VI · THE GRIMOIRE (鎏金秘典) — 《星穹藏书阁·启封鎏金典籍》
    // Matches blessing: "把过往的收获妥帖装订成册，再以从容与热爱翻开新年的鎏金扉页"
    // =========================================================================
    if (id === 'grimoire') {
      this._setSkyMood({
        top: 0x040916,
        mid: 0x081e26,
        horizon: 0x152522,
        glow: 0x3a2d16,
        glowCenter: [0.5, 0.58],
        glowRadius: 0.32,
        clouds: 0.78,
        stars: 1.0,
        seed: 6.3,
        rimHex: 0x2de0a8,
        accentHex: 0xffc66e,
        accentPos: [0.0, 1.85, 1.45],
        accentIntensity: 1.9,
      });

      const floor = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.2, 6.4), m.emeraldMarble);
      floor.position.set(0, -0.1, -0.5);
      floor.receiveShadow = true;
      this.studioRoot.add(floor);

      // Flanking double-height mahogany library bookcases packed with leather & gold-spined tomes!
      const rand = seededRand(61);
      [-1.95, 1.95].forEach((bx) => {
        const shelfUnit = new THREE.Group();
        shelfUnit.position.set(bx, 0, -1.55);
        shelfUnit.rotation.y = bx < 0 ? 0.32 : -0.32;
        const back = new THREE.Mesh(new THREE.BoxGeometry(1.58, 3.8, 0.14), m.darkMahogany);
        back.position.y = 1.9;
        shelfUnit.add(back);
        for (let row = 0; row < 5; row++) {
          const sy = 0.45 + row * 0.68;
          const board = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.06, 0.36), m.darkMahogany);
          board.position.set(0, sy, 0.12);
          shelfUnit.add(board);
          for (let b = 0; b < 9; b++) {
            const bh = 0.36 + rand() * 0.15;
            const bm = b % 3 === 0 ? m.burgundyVelvet : b % 3 === 1 ? m.emeraldVelvet : m.antiqueBrass;
            const book = new THREE.Mesh(new THREE.BoxGeometry(0.12, bh, 0.24), bm);
            book.position.set(-0.62 + b * 0.155, sy + 0.03 + bh * 0.5, 0.12);
            shelfUnit.add(book);
          }
        }
        // Brass library ladder rails along upper cornice
        const cornice = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.08, 0.42), m.burnishedGold);
        cornice.position.set(0, 3.78, 0.14);
        shelfUnit.add(cornice);
        this.studioRoot.add(shelfUnit);
      });

      // Arched Observatory Skylight Window with gilded astrolabe tracery & deep starry backdrop!
      const skyRing = new THREE.Mesh(new THREE.TorusGeometry(1.04, 0.055, 10, 48), m.burnishedGold);
      skyRing.position.set(0, 2.58, -2.45);
      const skyRingIn = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.02, 8, 40), m.antiqueBrass);
      skyRingIn.position.set(0, 2.58, -2.45);
      for (let sp = 0; sp < 4; sp++) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.018, 0.018), m.antiqueBrass);
        spoke.position.set(0, 2.58, -2.45);
        spoke.rotation.z = (sp * Math.PI) / 4;
        this.studioRoot.add(spoke);
      }
      this.studioRoot.add(skyRing, skyRingIn);

      // Center Carved Mahogany Pedestal Lectern + TRUE OPEN-SPREAD ILLUMINATED CHRONICLE (Zero Clipping!)
      const lectern = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.24, 0.56, 20), m.darkMahogany);
      lectern.position.set(0, 0.28, 0.14);
      const lecRim = new THREE.Mesh(new THREE.TorusGeometry(1.14, 0.025, 10, 48), m.brightGoldFoil);
      lecRim.rotation.x = Math.PI / 2;
      lecRim.position.set(0, 0.56, 0.14);
      this.studioRoot.add(lectern, lecRim);

      // True Sculpted Open-Spread Hardcover Collector Chronicle resting cleanly at y = 0.57..0.79!
      const openBook = new THREE.Group();
      openBook.position.set(0, 0.57, 0.18);
      openBook.rotation.y = 0.08;

      const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.18, 14), m.emeraldVelvet);
      spine.rotation.x = Math.PI / 2;
      spine.position.set(0, 0.04, 0);
      const spineRib1 = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.01, 6, 20), m.brightGoldFoil);
      spineRib1.position.set(0, 0.04, 0.48);
      const spineRib2 = spineRib1.clone();
      spineRib2.position.z = -0.48;
      openBook.add(spine, spineRib1, spineRib2);

      const pageTexL = createOpenParchmentTexture(true);
      const pageTexR = createOpenParchmentTexture(false);
      const pageMatL = new THREE.MeshStandardMaterial({ map: pageTexL, roughness: 0.78, metalness: 0.06 });
      const pageMatR = new THREE.MeshStandardMaterial({ map: pageTexR, roughness: 0.78, metalness: 0.06 });

      [-1, 1].forEach((side) => {
        const wing = new THREE.Group();
        wing.position.set(side * 0.03, 0.04, 0);
        wing.rotation.z = side * 0.095; // gentle natural open-book spread angle (max height y <= 0.79!)
        const board = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.036, 1.18), m.emeraldVelvet);
        board.position.set(side * 0.39, 0.0, 0);
        const boardTrim = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.018, 1.2), m.burnishedGold);
        boardTrim.position.set(side * 0.39, -0.012, 0);
        const pBlock = new THREE.Mesh(new THREE.BoxGeometry(0.71, 0.092, 1.08), [
          m.brightGoldFoil, // gilded fore-edges!
          m.brightGoldFoil,
          side < 0 ? pageMatL : pageMatR,
          m.ivoryWax,
          m.brightGoldFoil,
          m.brightGoldFoil,
        ]);
        pBlock.position.set(side * 0.365, 0.062, 0);
        wing.add(board, boardTrim, pBlock);
        openBook.add(wing);
      });

      // Draped burgundy silk ribbon bookmark cascading off the open center spine
      const ribbonPts = [
        new THREE.Vector3(0.0, 0.11, -0.42),
        new THREE.Vector3(0.0, 0.115, 0.18),
        new THREE.Vector3(0.03, 0.1, 0.56),
        new THREE.Vector3(0.06, -0.04, 0.72),
      ];
      const ribbon = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ribbonPts), 24, 0.018, 6, false),
        m.burgundyVelvet
      );
      openBook.add(ribbon);
      this.studioRoot.add(openBook);

      // Luminous Golden Starlight Halo hovering strictly between the Open Chronicle (y<=0.79) & Mirage Tree (y>=1.24)!
      const magicHalo = new THREE.Mesh(
        new THREE.RingGeometry(0.28, 0.42, 48),
        new THREE.MeshBasicMaterial({ color: 0xffe094, transparent: true, opacity: 0.46, side: THREE.DoubleSide })
      );
      magicHalo.rotation.x = -Math.PI / 2;
      magicHalo.position.set(0.0, 0.92, 0.14);
      magicHalo.userData.skipDepth = true;
      const magicCoreGlow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.glowTexture,
          color: 0xffd778,
          transparent: true,
          opacity: 0.5,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      magicCoreGlow.position.set(0.0, 0.98, 0.14);
      magicCoreGlow.scale.set(1.1, 0.55, 1);
      magicCoreGlow.userData.skipDepth = true;
      this.studioRoot.add(magicHalo, magicCoreGlow);

      // Spectral Emerald-Gold Crystal Tree & Gyroscopic Rings levitating HIGH above the Open Chronicle!
      // Bottom cone lowest edge: y = 1.40 - 0.16 = 1.24  >>  book top y = 0.79 (0.45 units clear air gap!)
      const mirage = new THREE.Group();
      mirage.position.set(0.0, 1.4, 0.14);
      const mirageCrystalMat = m.emeraldCrystal.clone();
      mirageCrystalMat.emissive = new THREE.Color(0x0c4a35);
      mirageCrystalMat.emissiveIntensity = 0.36;
      for (let t = 0; t < 5; t++) {
        const tr = 0.42 - t * 0.076;
        const cone = new THREE.Mesh(new THREE.ConeGeometry(tr, 0.32, 16), mirageCrystalMat);
        cone.position.y = t * 0.23;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(tr * 0.94, 0.011, 8, 32), m.brightGoldFoil);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = t * 0.23 - 0.14;
        mirage.add(cone, ring);
      }
      // Radiant Molten-Gold Sculpted 6-Point Crown Star + Soft Flare (gleaming bright gold, NEVER black!)
      const crownStar = new THREE.Group();
      crownStar.position.y = 1.22;
      const starGoldMat = createLuminousGoldStarMat();
      const sUp = new THREE.Vector3(0, 1, 0);
      const sGeo = new THREE.ConeGeometry(0.044, 0.18, 4);
      sGeo.translate(0, 0.09, 0);
      [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]].forEach(([dx, dy, dz]) => {
        const sp = new THREE.Mesh(sGeo, starGoldMat);
        sp.quaternion.setFromUnitVectors(sUp, new THREE.Vector3(dx, dy, dz).normalize());
        crownStar.add(sp);
      });
      const starGlow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.sparkleTexture,
          color: 0xffe9a6,
          transparent: true,
          opacity: 0.78,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      starGlow.scale.set(0.68, 0.68, 1);
      starGlow.userData.skipDepth = true;
      crownStar.add(starGlow);

      // Twin concentric gyroscopic brass rings clearing the open book cleanly (lowest y = 1.40 + 0.58 - 0.62 = 1.36 >> 0.79!)
      const orbRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.014, 8, 48), m.burnishedGold);
      orbRing.rotation.set(0.28, 0.38, 0);
      orbRing.position.y = 0.58;
      const orbRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.01, 8, 42), m.brightGoldFoil);
      orbRing2.rotation.set(-0.42, -0.52, 0.2);
      orbRing2.position.y = 0.58;
      mirage.add(crownStar, orbRing, orbRing2);
      this.studioRoot.add(mirage);

      const cL = createStudioCandlestick(1.22, m, this.flameMat, this.sparkleTexture);
      cL.position.set(-1.38, 0, 0.72);
      const cR = createStudioCandlestick(1.22, m, this.flameMat, this.sparkleTexture);
      cR.position.set(1.38, 0, 0.72);
      const armSphere = createSculptedOrnamentByIndex(3, m, this.flameMat, this.sparkleTexture);
      armSphere.scale.setScalar(1.9);
      armSphere.position.set(1.45, 0.56, -0.32);

      this.studioRoot.add(
        cL,
        cR,
        armSphere,
        createGentleSnow(140, { x: 4.5, yMin: 0.7, yMax: 3.7, zMin: -2.6, zMax: 1.2, size: 0.12 }, this.sparkleTexture, 68)
      );

      return { camPos: [0.16, 1.98, 5.08], camLook: [0, 1.46, -0.18], fov: 40, depthNear: 2.6, depthFar: 10.6, exposure: 1.12, bloom: 0.13 };
    }

    // =========================================================================
    // VII · THE NORTH STAR (伯利恒星) — 《圣诞星河广场·伯利恒之星》
    // Matches blessing: "愿高悬冬夜的伯利恒之星常伴你左右，你始终清楚自己闪耀的方向"
    // Zero Clipping: Elevated sculpted trunk + outer stepped gift ring + rich midnight sky!
    // =========================================================================
    if (id === 'northstar') {
      this._setSkyMood({
        top: 0x030816,
        mid: 0x081e27,
        horizon: 0x102e2c,
        glow: 0x3f361a,
        glowCenter: [0.5, 0.78],
        glowRadius: 0.28,
        clouds: 0.85,
        stars: 1.0,
        seed: 7.4,
        rimHex: 0x35eaae,
        accentHex: 0xffd98a,
        accentPos: [0, 2.4, 2.2],
        accentIntensity: 1.72,
      });

      this.studioRoot.add(
        createSculptedAlpineRange(-5.8, -0.12, 16, 3.1, 7.1),
        createSnowyGround(6.4, 0, 7.2)
      );

      // Wide Stepped Emerald-Marble Plaza Dais (r = 1.66) + Elevated Inner Tree Pedestal (r = 0.74)
      const dais = new THREE.Mesh(new THREE.CylinderGeometry(1.64, 1.76, 0.12, 56), m.emeraldMarble);
      dais.position.y = 0.06;
      const daisRim = new THREE.Mesh(new THREE.TorusGeometry(1.67, 0.024, 8, 60), m.brightGoldFoil);
      daisRim.rotation.x = Math.PI / 2;
      daisRim.position.y = 0.12;
      const innerPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.78, 0.12, 40), m.emeraldMarble);
      innerPedestal.position.y = 0.18;
      const innerRim = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.018, 8, 48), m.burnishedGold);
      innerRim.rotation.x = Math.PI / 2;
      innerRim.position.y = 0.24;
      const armRing = new THREE.Mesh(new THREE.TorusGeometry(1.94, 0.016, 8, 64), m.burnishedGold);
      armRing.rotation.set(Math.PI / 2 + 0.08, 0, 0.05);
      armRing.position.y = 0.22;
      this.studioRoot.add(dais, daisRim, innerPedestal, innerRim, armRing);

      // Monumental Starlit Emerald Pine on Visible Sculpted Mahogany Trunk (lowest boughs strictly y >= 0.66!)
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.62, 14), m.darkMahogany);
      trunk.position.y = 0.54;
      const trunkCollar = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.028, 8, 28), m.burnishedGold);
      trunkCollar.rotation.x = Math.PI / 2;
      trunkCollar.position.y = 0.26;
      tree.add(trunk, trunkCollar);

      for (let i = 0; i < 7; i++) {
        const t = i / 6;
        const r = 0.96 * Math.pow(1 - t, 0.82) + 0.08;
        const h = 0.58 - t * 0.05;
        const y = 1.02 + i * 0.35; // tier 0 lowest needle y >= 1.02 - 0.29 - 0.068 = 0.662 >> gift tops (<= 0.46)!
        const tier = new THREE.Mesh(createRuffledConeGeo(r, h, 10), m.pineFoliage);
        tier.position.y = y;
        tier.rotation.y = i * 0.55;
        tier.castShadow = true;
        tree.add(tier);
      }
      const gPts = [];
      for (let i = 0; i <= 76; i++) {
        const t = i / 76;
        const y = 0.78 + t * 2.48;
        const r = 1.02 * Math.pow(1 - t, 0.84) + 0.07;
        const a = t * Math.PI * 7.6;
        gPts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
      }
      tree.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(gPts), 96, 0.015, 8, false), m.brightGoldFoil));

      // Hanging sculpted ornaments positioned cleanly outside outer pine silhouette
      [
        { idx: 0, pos: [-0.68, 1.32, 0.66] },
        { idx: 1, pos: [0.6, 1.76, 0.54] },
        { idx: 4, pos: [-0.46, 2.24, 0.42] },
        { idx: 5, pos: [0.48, 1.24, 0.74] },
        { idx: 6, pos: [0.28, 2.66, 0.3] },
      ].forEach(({ idx, pos }) => {
        const orn = createSculptedOrnamentByIndex(idx, m, this.flameMat, this.sparkleTexture);
        orn.position.set(...pos);
        tree.add(orn);
      });

      // Blazing Luminous 14-point Moravian Bethlehem Star + Compass Star Halo!
      const star = new THREE.Group();
      star.position.set(0, 3.52, 0);
      const starMat = createLuminousGoldStarMat();
      const up = new THREE.Vector3(0, 1, 0);
      const spGeo = new THREE.ConeGeometry(0.088, 0.48, 4);
      spGeo.translate(0, 0.24, 0);
      [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]].forEach(([dx, dy, dz]) => {
        const sp = new THREE.Mesh(spGeo, starMat);
        sp.quaternion.setFromUnitVectors(up, new THREE.Vector3(dx, dy, dz).normalize());
        star.add(sp);
      });
      const sHalo = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.014, 8, 48), m.brightGoldFoil);
      const flare = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.sparkleTexture,
          color: 0xfff0c4,
          transparent: true,
          opacity: 0.74,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      flare.scale.set(1.42, 1.42, 1);
      flare.userData.skipDepth = true;
      star.add(sHalo, flare);
      tree.add(star);
      this.studioRoot.add(tree);

      // 4 Luxury Gifts seated STRICTLY on Outer Lower Dais Ring (r = 1.29..1.31, top y <= 0.46 << tree y >= 0.662 — 0% clipping!)
      [
        [-1.02, 0.12, 0.80, 0.38, 0.24, 0.30, m.burgundyVelvet, m.brightGoldFoil, 0.46],
        [-0.36, 0.12, 1.24, 0.34, 0.22, 0.28, m.burgundyEnamel, m.burnishedGold, 0.18],
        [0.42, 0.12, 1.22, 0.34, 0.25, 0.28, m.emeraldVelvet, m.brightGoldFoil, -0.22],
        [1.06, 0.12, 0.76, 0.38, 0.24, 0.30, m.burgundyVelvet, m.brightGoldFoil, -0.48],
      ].forEach(([gx, gy, gz, w, h, d, bm, rm, ry]) => {
        const gf = createLuxuryGiftParcel(w, h, d, bm, rm);
        gf.position.set(gx, gy, gz);
        gf.rotation.y = ry;
        this.studioRoot.add(gf);
      });

      // Festive Christmas Market Chalets, Background Pines, Gothic Cathedral Spire & Victorian Streetlamps!
      const stallL = createFineChalet(0.95, m, this.glowTexture);
      stallL.position.set(-2.36, 0.02, -0.92);
      stallL.rotation.y = 0.56;
      const stallR = createFineChalet(0.95, m, this.glowTexture);
      stallR.position.set(2.36, 0.02, -0.92);
      stallR.rotation.y = -0.56;
      const spireBg = createGothicCathedral(m, 0.66);
      spireBg.position.set(-1.58, 0.02, -3.15);
      const bgPine1 = createFineAlpineSpruce(1.45, m, true);
      bgPine1.position.set(1.85, 0.02, -2.75);
      const bgPine2 = createFineAlpineSpruce(1.25, m, true);
      bgPine2.position.set(-2.72, 0.02, -2.35);
      const bgPine3 = createFineAlpineSpruce(1.3, m, true);
      bgPine3.position.set(2.86, 0.02, -2.2);
      this.studioRoot.add(stallL, stallR, spireBg, bgPine1, bgPine2, bgPine3);

      [[-1.96, 0.96], [1.96, 0.96], [-1.78, -1.68], [1.78, -1.68]].forEach(([lx, lz]) => {
        const lm = createStreetLamp(m, 0.66, this.sparkleTexture);
        lm.position.set(lx, 0.02, lz);
        this.studioRoot.add(lm);
      });

      this.studioRoot.add(
        createFireworkBurst([-1.48, 3.68, -2.3], 0.85, this.sparkleTexture, 71, 0xffdf88),
        createFireworkBurst([1.54, 3.48, -2.5], 0.78, this.sparkleTexture, 72, 0x3ef0b4),
        createGentleSnow(140, { x: 6.4, yMin: 0.3, yMax: 4.8, zMin: -4.0, zMax: 2.0, size: 0.11 }, this.sparkleTexture, 77)
      );

      return { camPos: [0.0, 2.02, 6.28], camLook: [0, 1.82, -0.2], fov: 40, depthNear: 3.1, depthFar: 13.0, exposure: 1.12, bloom: 0.14 };
    }

    // =========================================================================
    // VIII · THE CATHEDRAL (玫瑰穹光) — 《冬青圣殿·玫瑰花窗花房》
    // Matches blessing: "愿生命常青如冬青，炽热如红果；收获满室暖光与长久安宁"
    // =========================================================================
    if (id === 'cathedral') {
      this._setSkyMood({
        top: 0x040914,
        mid: 0x0b221d,
        horizon: 0x2a1f14,
        glow: 0x5c3e16,
        glowCenter: [0.5, 0.58],
        glowRadius: 0.48,
        clouds: 0.75,
        stars: 0.95,
        seed: 8.1,
        rimHex: 0x2de0a8,
        accentHex: 0xffca72,
        accentPos: [0, 2.1, 1.4],
        accentIntensity: 1.8,
      });

      const floor = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.2, 8.6), m.emeraldMarble);
      floor.position.set(0, -0.1, -1.2);
      floor.receiveShadow = true;
      const runner = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.02, 7.2), m.burgundyVelvet);
      runner.position.set(0, 0.01, -0.6);
      const runnerTrimL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.024, 7.2), m.brightGoldFoil);
      runnerTrimL.position.set(-0.63, 0.012, -0.6);
      const runnerTrimR = runnerTrimL.clone();
      runnerTrimR.position.x = 0.63;
      this.studioRoot.add(floor, runner, runnerTrimL, runnerTrimR);

      const makeCol = (cx, cz, h = 2.05) => {
        const c = new THREE.Group();
        c.position.set(cx, 0, cz);
        const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.14, 0.4), m.antiqueBrass);
        p1.position.y = 0.07;
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, h, 20), m.emeraldMarble);
        shaft.position.y = 0.14 + h * 0.5;
        for (let f = 0; f < 8; f++) {
          const a = (f / 8) * Math.PI * 2;
          const fl = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, h - 0.06, 6), m.burnishedGold);
          fl.position.set(Math.cos(a) * 0.132, 0.14 + h * 0.5, Math.sin(a) * 0.132);
          c.add(fl);
        }
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.125, 0.19, 18), m.burnishedGold);
        cap.position.y = 0.14 + h + 0.095;
        const ab = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.07, 0.38), m.brightGoldFoil);
        ab.position.y = 0.14 + h + 0.22;
        c.add(p1, shaft, cap, ab);
        return c;
      };

      const makeGothicRib = (spanX, baseY, apexY, zPos) => {
        const pts = [];
        for (let i = 0; i <= 32; i++) {
          const s = (i / 32) * 2 - 1;
          pts.push(new THREE.Vector3(s * spanX, baseY + (apexY - baseY) * Math.pow(1 - Math.pow(Math.abs(s), 1.65), 0.72), zPos));
        }
        return new THREE.CatmullRomCurve3(pts);
      };

      [-2.1, -0.35, 1.35].forEach((zBay, bayIdx) => {
        this.studioRoot.add(makeCol(-1.68, zBay, 2.05), makeCol(1.68, zBay, 2.05));
        const oC = makeGothicRib(1.68, 2.38, 3.65, zBay);
        const iC = makeGothicRib(1.46, 2.3, 3.34, zBay);
        this.studioRoot.add(
          new THREE.Mesh(new THREE.TubeGeometry(oC, 48, 0.045, 10, false), m.burnishedGold),
          new THREE.Mesh(new THREE.TubeGeometry(iC, 48, 0.025, 8, false), m.brightGoldFoil)
        );
        if (bayIdx === 0) {
          for (let i = 1; i <= 9; i++) {
            const mid = oC.getPoint(i / 10).lerp(iC.getPoint(i / 10), 0.5);
            const tr = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.012, 8, 20), m.antiqueBrass);
            tr.position.copy(mid);
            this.studioRoot.add(tr);
          }
        }
        if (bayIdx < 2) {
          // Evergreen Holly Garlands with Ruby Berries draped between columns!
          this.studioRoot.add(
            createHollyGarlandArc([new THREE.Vector3(-1.58, 2.22, zBay), new THREE.Vector3(-1.58, 1.98, zBay + 0.85), new THREE.Vector3(-1.58, 2.22, zBay + 1.7)], m),
            createHollyGarlandArc([new THREE.Vector3(1.58, 2.22, zBay), new THREE.Vector3(1.58, 1.98, zBay + 0.85), new THREE.Vector3(1.58, 2.22, zBay + 1.7)], m)
          );
          const pL = createFineAlpineSpruce(0.88, m, true);
          pL.position.set(-1.3, 0, zBay + 0.85);
          const pR = createFineAlpineSpruce(0.88, m, true);
          pR.position.set(1.3, 0, zBay + 0.85);
          const cL = createStudioCandlestick(1.08, m, this.flameMat, this.sparkleTexture);
          cL.position.set(-0.92, 0, zBay + 0.65);
          const cR = createStudioCandlestick(1.08, m, this.flameMat, this.sparkleTexture);
          cR.position.set(0.92, 0, zBay + 0.65);
          this.studioRoot.add(pL, pR, cL, cR);
        }
      });

      // Radiant 12-Spoke Stained-Glass Rose Window Mandala
      const rose = new THREE.Group();
      rose.position.set(0, 2.38, -2.14);
      rose.add(
        new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.036, 10, 52), m.burnishedGold),
        new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.02, 8, 40), m.brightGoldFoil),
        new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.018, 8, 28), m.brightGoldFoil)
      );
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 1.52, 6), m.burnishedGold);
        sp.rotation.z = a;
        rose.add(sp);
        const pet = new THREE.Mesh(new THREE.OctahedronGeometry(0.105, 0), i % 3 === 0 ? m.burgundyEnamel : i % 3 === 1 ? m.emeraldCrystal : m.warmWindowGlow);
        pet.scale.set(0.65, 1.4, 0.26);
        pet.position.set(Math.cos(a + Math.PI / 12) * 0.6, Math.sin(a + Math.PI / 12) * 0.6, 0);
        pet.rotation.z = a + Math.PI / 12 - Math.PI / 2;
        rose.add(pet);
      }
      rose.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), m.brightGoldFoil));
      this.studioRoot.add(rose);

      // Hanging Golden Hexagonal Lanterns
      [-0.75, 0.75].forEach((lx) => {
        const lan = createSculptedOrnamentByIndex(2, m, this.flameMat, this.sparkleTexture);
        lan.scale.setScalar(1.55);
        lan.position.set(lx, 2.15, -0.35);
        const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.85, 6), m.antiqueBrass);
        chain.position.set(lx, 2.75, -0.35);
        this.studioRoot.add(lan, chain);
      });

      this.studioRoot.add(
        createGentleSnow(100, { x: 6.0, yMin: 0.4, yMax: 4.5, zMin: -4.5, zMax: 2.0, size: 0.11 }, this.sparkleTexture, 88)
      );

      return { camPos: [0.0, 1.65, 4.95], camLook: [0, 1.75, -1.6], fov: 42, depthNear: 2.2, depthFar: 11.2, exposure: 1.12, bloom: 0.14 };
    }

    // =========================================================================
    // IX · THE KEEPSAKE (星辰礼赞) — 《皇家钟楼露台·星辰鎏金沙漏圣坛与跨年烟花》
    // Matches blessing: "每一粒滑落的鎏金时光，都凝结成明年如期而至的惊喜与幸运"
    // Complete Redesign: Monumental Baroque Crystal & Brass Celestial Hourglass
    // Altar with cascading glowing golden stardust, revolving astrolabe rings &
    // triple midnight New Year fireworks over snowy European Gothic spires!
    // =========================================================================
    this._setSkyMood({
      top: 0x040715,
      mid: 0x0c1b2e,
      horizon: 0x1d1c28,
      glow: 0x4d3518,
      glowCenter: [0.5, 0.62],
      glowRadius: 0.42,
      clouds: 0.82,
      stars: 1.0,
      seed: 9.2,
      rimHex: 0x32e8b4,
      accentHex: 0xffcf72,
      accentPos: [0.0, 1.85, 1.9],
      accentIntensity: 1.85,
    });

    // Sculpted Alpine Peaks + Twinkling Snowy European Gothic Spires beyond Royal Balustrade
    this.studioRoot.add(createSculptedAlpineRange(-6.8, -0.45, 16, 2.9, 9.1));
    [[-1.92, -3.55, 0.72], [1.85, -3.65, 0.76]].forEach(([cx, cz, sc]) => {
      const spire = createGothicCathedral(m, sc);
      spire.position.set(cx, -0.32, cz);
      this.studioRoot.add(spire);
    });

    const terrace = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.24, 4.6), m.emeraldMarble);
    terrace.position.set(0, -0.12, 0.2);
    const balRail = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.1, 0.24), m.burnishedGold);
    balRail.position.set(0, 0.78, -1.78);
    this.studioRoot.add(
      terrace,
      balRail,
      createHollyGarlandArc(
        [
          new THREE.Vector3(-2.15, 0.78, -1.62),
          new THREE.Vector3(-1.05, 0.62, -1.62),
          new THREE.Vector3(0.0, 0.78, -1.62),
          new THREE.Vector3(1.05, 0.62, -1.62),
          new THREE.Vector3(2.15, 0.78, -1.62),
        ],
        m
      )
    );
    for (let bx = -2.8; bx <= 2.8; bx += 0.56) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.78, 10), m.emeraldMarble);
      b.position.set(bx, 0.39, -1.78);
      this.studioRoot.add(b);
    }

    // MONUMENTAL BAROQUE PALACE CELESTIAL HOURGLASS ALTAR (Hero Centerpiece!)
    const altar = new THREE.Group();
    altar.position.set(0, 0, 0.06);

    // 1. Stepped Veined Emerald-Marble Sundial Plinth + 24 Golden Degree Studs
    const step1 = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.34, 0.12, 48), m.emeraldMarble);
    step1.position.y = 0.06;
    const step1Rim = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.022, 10, 56), m.brightGoldFoil);
    step1Rim.rotation.x = Math.PI / 2;
    step1Rim.position.y = 0.12;
    const step2 = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.96, 0.12, 40), m.emeraldMarble);
    step2.position.y = 0.18;
    const step2Rim = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.018, 10, 48), m.burnishedGold);
    step2Rim.rotation.x = Math.PI / 2;
    step2Rim.position.y = 0.24;
    altar.add(step1, step1Rim, step2, step2Rim);

    for (let d = 0; d < 24; d++) {
      const a = (d / 24) * Math.PI * 2;
      const stud = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), m.brightGoldFoil);
      stud.position.set(Math.cos(a) * 1.07, 0.13, Math.sin(a) * 1.07);
      altar.add(stud);
    }

    // 2. Sculpted Turned Burnished-Gold Lower Pedestal & Upper Baroque Crown Canopy (LatheGeometry)
    const lowerBasePts = [
      new THREE.Vector2(0.0, 0.24),
      new THREE.Vector2(0.62, 0.24),
      new THREE.Vector2(0.6, 0.3),
      new THREE.Vector2(0.5, 0.36),
      new THREE.Vector2(0.56, 0.44),
      new THREE.Vector2(0.54, 0.52),
      new THREE.Vector2(0.42, 0.56),
      new THREE.Vector2(0.0, 0.56),
    ];
    const lowerCap = new THREE.Mesh(new THREE.LatheGeometry(lowerBasePts, 40), m.burnishedGold);

    const upperCanopyPts = [
      new THREE.Vector2(0.0, 1.94),
      new THREE.Vector2(0.46, 1.94),
      new THREE.Vector2(0.56, 1.98),
      new THREE.Vector2(0.54, 2.06),
      new THREE.Vector2(0.38, 2.13),
      new THREE.Vector2(0.22, 2.2),
      new THREE.Vector2(0.08, 2.25),
      new THREE.Vector2(0.0, 2.26),
    ];
    const upperCap = new THREE.Mesh(new THREE.LatheGeometry(upperCanopyPts, 40), m.burnishedGold);
    altar.add(lowerCap, upperCap);

    // 3. Six Fluted Gilded Brass Frame Columns + Central Equatorial Emerald-Studded Zodiac Ring
    for (let c = 0; c < 6; c++) {
      const a = (c / 6) * Math.PI * 2 + Math.PI / 6;
      const px = Math.cos(a) * 0.46;
      const pz = Math.sin(a) * 0.46;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 1.44, 12), m.brightGoldFoil);
      col.position.set(px, 1.25, pz);
      const midBead = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 12), m.burnishedGold);
      midBead.position.set(px, 1.25, pz);
      const topBead = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), m.brightGoldFoil);
      topBead.position.set(px, 1.95, pz);
      const botBead = topBead.clone();
      botBead.position.y = 0.55;
      const emeraldGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.034, 0), m.emeraldCrystal);
      emeraldGem.position.set(Math.cos(a) * 0.54, 1.25, Math.sin(a) * 0.54);
      altar.add(col, midBead, topBead, botBead, emeraldGem);
    }
    const eqRing = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.018, 10, 48), m.brightGoldFoil);
    eqRing.rotation.x = Math.PI / 2;
    eqRing.position.y = 1.25;
    altar.add(eqRing);

    // 4. Hand-Blown Crystal Twin Hourglass Bulbs (Crisp Low-Opacity Optical Glass — Zero Milky Haze!)
    const bulbPts = [];
    for (let i = 0; i <= 36; i++) {
      const t = i / 36; // 0..1 from y=0.56 to y=1.94
      const y = 0.56 + t * 1.38;
      const u = (t - 0.5) * 2.0; // -1..1
      const bulge = Math.sin(Math.abs(u) * Math.PI * 0.88);
      const r = 0.046 + 0.325 * Math.pow(Math.max(0, bulge), 0.72);
      bulbPts.push(new THREE.Vector2(r, y));
    }
    const crystalGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xdff6f2,
      roughness: 0.05,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      envMapIntensity: 1.65,
      side: THREE.DoubleSide,
    });
    const glassBulbs = new THREE.Mesh(new THREE.LatheGeometry(bulbPts, 40), crystalGlassMat);
    const waistCollar = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.014, 8, 28), m.brightGoldFoil);
    waistCollar.rotation.x = Math.PI / 2;
    waistCollar.position.y = 1.25;
    altar.add(glassBulbs, waistCollar);

    // 5. Luminous Glowing Golden Stardust Cones + Falling Stardust Stream ("每一粒滑落的鎏金时光")
    const goldenSandMat = new THREE.MeshStandardMaterial({
      color: 0xffe296,
      emissive: 0xe29f2c,
      emissiveIntensity: 0.68,
      roughness: 0.36,
      metalness: 0.28,
    });
    // Upper inverted golden sand funnel draining smoothly into the waist
    const upperSand = new THREE.Mesh(new THREE.ConeGeometry(0.255, 0.36, 28), goldenSandMat);
    upperSand.rotation.x = Math.PI;
    upperSand.position.y = 1.47;
    // Lower gleaming golden stardust mound
    const lowerSandPts = [
      new THREE.Vector2(0.0, 0.57),
      new THREE.Vector2(0.31, 0.57),
      new THREE.Vector2(0.29, 0.66),
      new THREE.Vector2(0.18, 0.83),
      new THREE.Vector2(0.06, 0.96),
      new THREE.Vector2(0.0, 1.0),
    ];
    const lowerSand = new THREE.Mesh(new THREE.LatheGeometry(lowerSandPts, 32), goldenSandMat);
    // Thin glowing falling golden stardust filament + glittering cascading motes
    const sandStream = new THREE.Mesh(
      new THREE.CylinderGeometry(0.01, 0.013, 0.44, 10),
      new THREE.MeshBasicMaterial({ color: 0xffefba })
    );
    sandStream.position.y = 1.15;
    const sandGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.glowTexture,
        color: 0xffd572,
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    sandGlow.position.y = 1.22;
    sandGlow.scale.set(0.92, 1.35, 1);
    sandGlow.userData.skipDepth = true;
    altar.add(upperSand, lowerSand, sandStream, sandGlow);

    // 6. Crowning 8-Point Radiant Golden Moravian Star Finial at Top of Hourglass (y = 2.42)
    const finialStar = new THREE.Group();
    finialStar.position.y = 2.44;
    const fStarMat = createLuminousGoldStarMat();
    const fUp = new THREE.Vector3(0, 1, 0);
    const fCone = new THREE.ConeGeometry(0.056, 0.26, 4);
    fCone.translate(0, 0.13, 0);
    [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]].forEach(([dx, dy, dz]) => {
      const sp = new THREE.Mesh(fCone, fStarMat);
      sp.quaternion.setFromUnitVectors(fUp, new THREE.Vector3(dx, dy, dz).normalize());
      finialStar.add(sp);
    });
    const finialHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.sparkleTexture,
        color: 0xfff0be,
        transparent: true,
        opacity: 0.74,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    finialHalo.scale.set(0.88, 0.88, 1);
    finialHalo.userData.skipDepth = true;
    finialStar.add(finialHalo);
    altar.add(finialStar);

    // 7. Twin Tilted Revolving Brass Astrolabe Orbital Rings embracing the Hourglass!
    const orbOuter = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.016, 10, 64), m.brightGoldFoil);
    orbOuter.position.y = 1.26;
    orbOuter.rotation.set(0.42, 0.34, 0.22);
    const orbInner = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.012, 8, 56), m.burnishedGold);
    orbInner.position.y = 1.26;
    orbInner.rotation.set(-0.56, 0.48, -0.18);
    // Tiny orbiting star jewels pinned onto the outer orbital ring
    [0.45, 2.45, 4.45].forEach((ang) => {
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.044, 0), fStarMat);
      const v = new THREE.Vector3(Math.cos(ang) * 0.98, Math.sin(ang) * 0.98, 0).applyEuler(orbOuter.rotation);
      gem.position.set(v.x, 1.26 + v.y, v.z);
      altar.add(gem);
    });
    altar.add(orbOuter, orbInner);
    this.studioRoot.add(altar);

    // Flanking Royal Palace Terrace Pines, Victorian Streetlamps & Tall Candlesticks (Symmetrical Framing!)
    const pL = createFineAlpineSpruce(1.22, m, true);
    pL.position.set(-2.14, 0, -1.04);
    const pR = createFineAlpineSpruce(1.22, m, true);
    pR.position.set(2.14, 0, -1.04);
    const lampL = createStreetLamp(m, 0.78, this.sparkleTexture);
    lampL.position.set(-1.62, 0, -0.78);
    const lampR = createStreetLamp(m, 0.78, this.sparkleTexture);
    lampR.position.set(1.62, 0, -0.78);
    const cL = createStudioCandlestick(1.06, m, this.flameMat, this.sparkleTexture);
    cL.position.set(-1.38, 0, 0.56);
    const cR = createStudioCandlestick(1.06, m, this.flameMat, this.sparkleTexture);
    cR.position.set(1.38, 0, 0.56);

    this.studioRoot.add(
      pL,
      pR,
      lampL,
      lampR,
      cL,
      cR,
      createFireworkBurst([-1.32, 3.18, -2.5], 0.98, this.sparkleTexture, 95, 0xffdf86),
      createFireworkBurst([1.36, 2.98, -2.65], 0.9, this.sparkleTexture, 96, 0x3bf0b6),
      createFireworkBurst([0.04, 3.58, -3.05], 0.84, this.sparkleTexture, 97, 0xffb878),
      createGentleSnow(140, { x: 6.4, yMin: 0.4, yMax: 4.5, zMin: -4.2, zMax: 1.8, size: 0.11 }, this.sparkleTexture, 99)
    );

    return { camPos: [0.0, 1.66, 4.98], camLook: [0.0, 1.38, -0.25], fov: 40, depthNear: 2.6, depthFar: 11.8, exposure: 1.12, bloom: 0.14 };
  }
}
