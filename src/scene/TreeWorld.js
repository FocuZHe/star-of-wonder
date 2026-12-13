import * as THREE from 'three';
import { TAROT_CARDS } from '../config/tarotCards.js';
import { createCandleFlameMaterial } from './studioEnv.js';

const TREE_VERTEX = `
  attribute vec3 aNebulaPos;
  attribute vec3 aColor;
  attribute vec3 aNebulaColor;
  attribute float aSize;
  attribute float aPhase;
  attribute float aHeightNorm;
  attribute float aDelay;
  attribute float aRingId;

  uniform float uTime;
  uniform float uMorph;
  uniform float uDim;
  uniform float uPixelRatio;
  uniform float uTreeSpin;
  uniform mat4 uRingMat0;
  uniform mat4 uRingMat1;
  uniform mat4 uRingMat2;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vSpark;

  void main() {
    // Staggered bottom-to-top supernova unwind wave so the tree unravels like living magic!
    float localMorph = smoothstep(aDelay * 0.40, aDelay * 0.40 + 0.60, uMorph);
    float easeM = localMorph * localMorph * (3.0 - 2.0 * localMorph);

    // 1. Starlit Pine position rotated by live tree spin
    float cTree = cos(uTreeSpin);
    float sTree = sin(uTreeSpin);
    vec3 treePos = vec3(
      position.x * cTree + position.z * sTree,
      position.y + sin(uTime * 1.45 + aPhase * 6.2831) * 0.018,
      -position.x * sTree + position.z * cTree
    );

    // 2. Star-Sea position LOCKED 1:1 to the 3 tumbling 3D brass armillary rings + spherical core shell!
    vec3 galPos;
    if (aRingId < 2.5) {
      // aNebulaPos = (ringLocalRadius, ringLocalYOffset, baseOrbitalAngle)
      float orbSpeed = aRingId < 0.5 ? 0.34 : (aRingId < 1.5 ? -0.40 : 0.26);
      float orbAng = aNebulaPos.z + uTime * orbSpeed;
      float ribbonWave = sin(orbAng * 3.0 + aPhase * 6.2831 + uTime * 0.9) * 0.085;
      float rLocal = aNebulaPos.x + ribbonWave;
      float yLocal = aNebulaPos.y + cos(orbAng * 2.0 + aPhase * 6.2831 + uTime * 1.1) * 0.055;
      vec4 lp = vec4(cos(orbAng) * rLocal, yLocal, sin(orbAng) * rLocal, 1.0);
      if (aRingId < 0.5) {
        galPos = (uRingMat0 * lp).xyz;
      } else if (aRingId < 1.5) {
        galPos = (uRingMat1 * lp).xyz;
      } else {
        galPos = (uRingMat2 * lp).xyz;
      }
    } else {
      // Luminous central pulsar vortex + outer spherical astrolabe starlight shell (centered at GALAXY_CENTER_Y)
      float shellAng = uTreeSpin * 0.62 + uTime * (0.16 + aPhase * 0.08);
      float cS = cos(shellAng);
      float sS = sin(shellAng);
      vec3 rel = aNebulaPos;
      vec3 rotRel = vec3(
        rel.x * cS + rel.z * sS,
        rel.y + sin(uTime * 1.2 + aPhase * 6.2831) * 0.09,
        -rel.x * sS + rel.z * cS
      );
      galPos = vec3(rotRel.x, max(1.35, 4.55 + rotRel.y), rotRel.z);
    }

    // 3. Mid-transition sweeping supernova vortex wave (zero at both ends so Star-Sea stays dead-locked to rings!)
    float burstCurve = sin(localMorph * 3.14159265);
    vec3 blended = mix(treePos, galPos, easeM);
    float swirlAngle = burstCurve * (4.6 + (1.0 - aHeightNorm) * 2.2);
    float cs = cos(swirlAngle);
    float sn = sin(swirlAngle);
    vec2 horiz = blended.xz;
    float hLen = length(horiz);
    if (hLen > 0.001) {
      blended.xz += (horiz / hLen) * burstCurve * (0.42 + 0.52 * (1.0 - aHeightNorm));
    }
    vec3 finalPos = vec3(
      blended.x * cs - blended.z * sn,
      blended.y + burstCurve * 0.24,
      blended.x * sn + blended.z * cs
    );

    vec4 mvPos = modelViewMatrix * vec4(finalPos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float shimmerWave = 0.8 + 0.2 * sin(aHeightNorm * 16.0 - uTime * 2.6);
    float twinkle = (0.62 + 0.38 * sin(uTime * 3.4 + aPhase * 6.2831)) * shimmerWave;
    float ringBoost = aRingId < 2.5 ? 1.12 : 0.96;
    float sizeFactor = aSize * mix(1.0, 1.48 * ringBoost, easeM) * (1.0 + burstCurve * 0.56) * twinkle;
    gl_PointSize = clamp(sizeFactor * uPixelRatio * (210.0 / max(-mvPos.z, 1.0)), 1.6, 26.0);

    vec3 warmGold = vec3(1.0, 0.88, 0.58);
    vec3 baseCol = mix(aColor, aNebulaColor, easeM);
    vec3 novaTint = mix(baseCol, warmGold, burstCurve * 0.65);
    vColor = novaTint * (0.88 + twinkle * 0.42 + burstCurve * 0.45) * mix(1.0, 0.42, uDim);
    vAlpha = clamp((0.68 + 0.26 * twinkle + burstCurve * 0.2) * mix(1.0, 0.48, uDim), 0.0, 1.0);
    vSpark = clamp(easeM * 0.78 + burstCurve * 0.65, 0.0, 1.0);
  }
`;

const TREE_FRAGMENT = `
  uniform sampler2D uSprite;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vSpark;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;
    vec4 tex = texture2D(uSprite, gl_PointCoord);
    float crossRay = (exp(-abs(uv.x) * 22.0) * exp(-abs(uv.y) * 5.2) +
                      exp(-abs(uv.y) * 22.0) * exp(-abs(uv.x) * 5.2)) * 0.48 * vSpark;
    float a = clamp((tex.a + crossRay) * vAlpha, 0.0, 1.0);
    if (a < 0.025) discard;
    gl_FragColor = vec4(vColor * (tex.rgb + crossRay * 0.65), a);
  }
`;

const GALAXY_CENTER_Y = 4.55;

const NEBULA_VERTEX = `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    // Camera-facing spherical volumetric nebula halo centered right inside the 3 tumbling armillary rings!
    vec4 centerView = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    vec4 mvPos = centerView + vec4(position.xy, 0.0, 0.0);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const NEBULA_FRAGMENT = `
  uniform float uTime;
  uniform float uOpacity;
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
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.05 + vec2(5.2, 9.7);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    if (uOpacity <= 0.004) discard;
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r >= 1.0) discard;

    float ang = atan(p.y, p.x);
    // Soft spherical swirling star-cluster nebula matching the 3D armillary sphere core
    vec2 flowUv = vec2(cos(ang - r * 1.8 - uTime * 0.14), sin(ang - r * 1.8 - uTime * 0.14)) * (r * 2.8);
    float cloud = fbm(flowUv + vec2(uTime * 0.06, -uTime * 0.04));
    float wisp = pow(0.5 + 0.5 * cos(ang * 3.0 - r * 4.2 - uTime * 0.35 + cloud * 2.2), 1.6);

    float coreGlow = exp(-r * r * 11.5);
    float sphereMist = exp(-r * r * 3.6) * (0.45 + 0.55 * cloud) * (0.62 + 0.38 * wisp);
    float edgeMask = 1.0 - smoothstep(0.52, 0.98, r);

    vec3 coreCol = vec3(1.0, 0.91, 0.66);
    vec3 emeraldCol = vec3(0.16, 0.88, 0.68);
    vec3 sapphireCol = vec3(0.36, 0.72, 1.0);

    vec3 mistCol = mix(emeraldCol, sapphireCol, smoothstep(0.24, 0.78, r));
    vec3 col = coreCol * coreGlow * 0.62 + mistCol * sphereMist * 0.46;
    float alpha = clamp((coreGlow * 0.44 + sphereMist * 0.34) * edgeMask * uOpacity, 0.0, 0.65);
    gl_FragColor = vec4(col, alpha);
  }
`;

const SHOCKWAVE_VERTEX = `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    // True 3D spherical supernova shockwave radiating symmetrically from the Star-Sea core!
    vec4 centerView = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    vec4 mvPos = centerView + vec4(position.xy, 0.0, 0.0);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const SHOCKWAVE_FRAGMENT = `
  uniform float uProgress;
  uniform float uDir;
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    if (uProgress <= 0.002 || uProgress >= 0.998) discard;
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r >= 1.0) discard;

    float ang = atan(p.y, p.x);
    float ease = 1.0 - pow(1.0 - uProgress, 2.4);
    float radiusMain = uDir > 0.0 ? mix(0.05, 0.92, ease) : mix(0.88, 0.04, ease);
    float radiusInner = uDir > 0.0 ? mix(0.02, 0.64, ease) : mix(0.60, 0.02, ease);

    float ring1 = exp(-pow((r - radiusMain) * 19.0, 2.0));
    float ring2 = exp(-pow((r - radiusInner) * 15.0, 2.0)) * 0.68;
    float rays = pow(0.5 + 0.5 * cos(ang * 12.0 + uTime * 2.2 * uDir), 4.0) * exp(-r * 2.8) * 0.36;

    float env = sin(uProgress * 3.14159265) * (1.0 - smoothstep(0.72, 1.0, r));

    vec3 gold = vec3(1.0, 0.89, 0.58);
    vec3 aurora = vec3(0.24, 0.94, 0.74);
    vec3 sapphire = vec3(0.45, 0.78, 1.0);

    vec3 col = gold * (ring2 + rays) + mix(aurora, sapphire, smoothstep(0.25, 0.85, r)) * ring1 * 1.1;
    float alpha = clamp((ring1 * 0.68 + ring2 * 0.52 + rays) * env, 0.0, 0.82);
    gl_FragColor = vec4(col, alpha);
  }
`;

const HELIX_VERTEX = `
  attribute float aT;
  attribute float aStrand;
  attribute float aOffset;
  uniform float uTime;
  uniform float uMorph;
  uniform float uDim;
  uniform float uPixelRatio;
  uniform float uTreeSpin;
  uniform mat4 uRingMat0;
  uniform mat4 uRingMat1;
  uniform mat4 uRingMat2;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    // 1. Living golden-emerald fairy stardust continuously flowing upward around the Starlit Pine!
    float t = fract(aT + uTime * (0.048 + aStrand * 0.009));
    float yTree = 0.88 + t * 3.45;
    float rTree = (1.46 * pow(1.0 - t, 0.86) + 0.08) + aOffset * 0.14;
    float aTree = t * 24.5 + aStrand * 2.0943951 + uTime * 0.22 - uTreeSpin;
    vec3 treePos = vec3(cos(aTree) * rTree, yTree, sin(aTree) * rTree);

    // 2. In Star-Sea mode, all 3 luminous comet ribbons lock 1:1 onto the 3 tumbling brass armillary rings!
    float dir = aStrand > 0.5 && aStrand < 1.5 ? -1.0 : 1.0;
    float ringAng = (aT * 6.2831853) + uTime * (0.58 + aStrand * 0.11) * dir;
    float baseR = aStrand < 0.5 ? 2.14 : (aStrand < 1.5 ? 2.28 : 2.42);
    float rOrb = baseR + aOffset * 0.095;
    float yOrb = sin(ringAng * 3.0 + aOffset * 4.0) * 0.055 + aOffset * 0.04;
    vec4 lp = vec4(cos(ringAng) * rOrb, yOrb, sin(ringAng) * rOrb, 1.0);
    vec3 galPos;
    if (aStrand < 0.5) {
      galPos = (uRingMat0 * lp).xyz;
    } else if (aStrand < 1.5) {
      galPos = (uRingMat1 * lp).xyz;
    } else {
      galPos = (uRingMat2 * lp).xyz;
    }

    float easeM = uMorph * uMorph * (3.0 - 2.0 * uMorph);
    vec3 finalPos = mix(treePos, galPos, easeM);

    vec4 mvPos = modelViewMatrix * vec4(finalPos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float endFade = mix(smoothstep(0.0, 0.08, t) * (1.0 - smoothstep(0.90, 1.0, t)), 1.0, easeM);
    float cometHead = pow(0.5 + 0.5 * sin(ringAng * 2.0 - uTime * 3.2), 3.0);
    float pulse = 0.55 + 0.45 * sin(uTime * 5.2 + aT * 42.0 + aStrand * 3.0);
    float sz = (0.085 + 0.065 * pulse + cometHead * 0.055 * easeM) * (1.0 + easeM * 0.45);
    gl_PointSize = clamp(sz * uPixelRatio * (190.0 / max(-mvPos.z, 1.0)), 1.4, 12.0);

    vec3 gold = vec3(1.0, 0.84, 0.44);
    vec3 mint = vec3(0.22, 0.92, 0.68);
    vec3 sapphire = vec3(0.46, 0.80, 1.0);
    vec3 strandCol = aStrand < 0.5 ? gold : (aStrand < 1.5 ? mint : mix(gold, sapphire, 0.58));
    vColor = strandCol * (0.84 + 0.36 * pulse + cometHead * 0.35 * easeM);
    vAlpha = endFade * (0.42 + 0.28 * pulse + cometHead * 0.2 * easeM) * mix(1.0, 0.12, uDim);
  }
`;

const HELIX_FRAGMENT = `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;
    float core = exp(-d * d * 22.0);
    float halo = (1.0 - smoothstep(0.06, 0.5, d)) * 0.55;
    gl_FragColor = vec4(vColor, (core + halo) * vAlpha);
  }
`;

function createRuffledPineTierGeometry(radius, height, lobes = 11) {
  const geo = new THREE.ConeGeometry(radius, height, 42, 5, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.001) {
      const ang = Math.atan2(z, x);
      const hNorm = (y + height * 0.5) / height;
      const wave = (1 - hNorm) * (0.84 + 0.2 * Math.cos(ang * lobes) + 0.06 * Math.sin(ang * lobes * 2));
      const scaleR = hNorm + wave;
      const droop = -(1 - hNorm) * 0.09 * (0.5 + 0.5 * Math.cos(ang * lobes));
      pos.setXYZ(i, x * scaleR, y + droop, z * scaleR);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

function createHollyLeafGeometry(scale = 1) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(0.045 * scale, 0.03 * scale, 0.075 * scale, 0.022 * scale);
  s.quadraticCurveTo(0.06 * scale, 0.07 * scale, 0.105 * scale, 0.095 * scale);
  s.quadraticCurveTo(0.06 * scale, 0.12 * scale, 0.082 * scale, 0.17 * scale);
  s.quadraticCurveTo(0.03 * scale, 0.18 * scale, 0, 0.22 * scale);
  s.quadraticCurveTo(-0.03 * scale, 0.18 * scale, -0.082 * scale, 0.17 * scale);
  s.quadraticCurveTo(-0.06 * scale, 0.12 * scale, -0.105 * scale, 0.095 * scale);
  s.quadraticCurveTo(-0.06 * scale, 0.07 * scale, -0.075 * scale, 0.022 * scale);
  s.quadraticCurveTo(-0.045 * scale, 0.03 * scale, 0, 0);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.006 * scale,
    bevelEnabled: true,
    bevelSize: 0.0025 * scale,
    bevelThickness: 0.0025 * scale,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function createCurvedSilkBow(materials, scale = 1, ribbonMat = null) {
  const g = new THREE.Group();
  const mat = ribbonMat || materials.brightGoldFoil;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(Math.cos(a) * 0.085 * scale, 0.09 * scale, Math.sin(a) * 0.085 * scale),
      new THREE.Vector3(Math.cos(a) * 0.145 * scale, 0.04 * scale, Math.sin(a) * 0.145 * scale),
      new THREE.Vector3(Math.cos(a) * 0.06 * scale, 0, Math.sin(a) * 0.06 * scale),
    ]);
    const geo = new THREE.TubeGeometry(curve, 14, 0.015 * scale, 6, false);
    geo.scale(1, 0.55, 1);
    g.add(new THREE.Mesh(geo, mat));
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.036 * scale, 10, 10), mat);
  knot.position.y = 0.02 * scale;
  g.add(knot);
  return g;
}

function createMiniLantern(scale, materials, flameMat, sparkleTexture) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.105, 0.042, 6), materials.antiqueBrass);
  base.position.y = 0.021;
  g.add(base);

  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.062, 0.175, 6, 1, true),
    materials.clearCrystal
  );
  glass.position.y = 0.128;
  g.add(glass);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.185, 5), materials.burnishedGold);
    strut.position.set(Math.cos(a) * 0.07, 0.128, Math.sin(a) * 0.07);
    g.add(strut);
  }

  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.108, 0.09, 6), materials.burnishedGold);
  roof.position.y = 0.258;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.006, 6, 14), materials.brightGoldFoil);
  ring.position.y = 0.312;
  g.add(roof, ring);

  const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.07, 10), materials.ivoryWax);
  wax.position.y = 0.075;
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.078, 8), flameMat);
  flame.position.y = 0.148;
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: sparkleTexture,
      color: 0xffc66e,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  halo.position.y = 0.15;
  halo.scale.set(0.28, 0.28, 1);
  g.add(wax, flame, halo);

  g.scale.setScalar(scale);
  return g;
}

/**
 * Builds NINE (9) completely distinct, heirloom-grade sculpted 3D Christmas ornaments:
 *   0: Fabergé Burgundy Enamel & Gold-Ribbed Egg
 *   1: Six-Fold Crystal & Gold Snowflake Medallion
 *   2: Miniature Victorian Hexagonal Brass & Glass Candle Lantern
 *   3: Celestial 3-Ring Brass Armillary Pendant
 *   4: Royal Emerald Crystal Teardrop Finial wrapped in Helical Gold Wire
 *   5: Baroque Lathed Burnished-Gold Christmas Bell with Ruby Clapper
 *   6: Sculpted Brushed-Gold Lunar Crescent cradling a Faceted Diamond Star
 *   7: Miniature Royal Glossy Scalloped Holly Wreath with Ruby Berries & Gold Bow
 *   8: Palace Brass & Crystal Hourglass Pendant filled with Glowing Golden Stardust
 */
export function createSculptedOrnamentByIndex(styleIndex, materials, flameMat, sparkleTexture) {
  const root = new THREE.Group();
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.007, 8, 16), materials.brightGoldFoil);
  loop.position.y = 0.21;
  root.add(loop);

  if (styleIndex === 0) {
    // I. Fabergé Burgundy Enamel & Gold-Ribbed Egg
    const pts = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      const ang = t * Math.PI;
      pts.push(new THREE.Vector2(Math.max(0.002, Math.sin(ang) * (0.125 - t * 0.022)), -Math.cos(ang) * 0.165));
    }
    root.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 32), materials.burgundyEnamel));

    for (let i = 0; i < 6; i++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.008, 8, 32), materials.brightGoldFoil);
      rib.scale.set(0.92, 1.24, 1);
      rib.rotation.y = (i / 6) * Math.PI;
      root.add(rib);
    }
    const eqBand = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.011, 8, 32), materials.burnishedGold);
    eqBand.rotation.x = Math.PI / 2;
    root.add(eqBand);
    for (let p = 0; p < 12; p++) {
      const a = (p / 12) * Math.PI * 2;
      const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), materials.brightGoldFoil);
      pearl.position.set(Math.cos(a) * 0.124, 0, Math.sin(a) * 0.124);
      root.add(pearl);
    }
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.052, 0.055, 16), materials.brightGoldFoil);
    crown.position.y = 0.165;
    root.add(crown);
  } else if (styleIndex === 1) {
    // II. Six-Fold Crystal & Gold Snowflake Medallion
    root.add(
      new THREE.Mesh(new THREE.OctahedronGeometry(0.058, 0), materials.emeraldCrystal),
      new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.011, 8, 36), materials.burnishedGold)
    );
    for (let i = 0; i < 6; i++) {
      const arm = new THREE.Group();
      arm.rotation.z = (i / 6) * Math.PI * 2;
      arm.add(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.011, 0.34, 6), materials.brightGoldFoil));
      [-1, 1].forEach((s) => {
        const barb = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.007, 0.075, 5), materials.clearCrystal);
        barb.position.set(s * 0.028, 0.11, 0);
        barb.rotation.z = -s * 0.72;
        arm.add(barb);
      });
      const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.024, 0), materials.clearCrystal);
      tip.position.y = 0.175;
      arm.add(tip);
      root.add(arm);
    }
  } else if (styleIndex === 2) {
    // III. Miniature Victorian Brass & Glass Candle Lantern
    const lantern = createMiniLantern(1.05, materials, flameMat, sparkleTexture);
    lantern.position.y = -0.14;
    root.add(lantern);
  } else if (styleIndex === 3) {
    // IV. Celestial 3-Ring Brass Armillary Pendant
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.012, 8, 36), materials.burnishedGold);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.009, 8, 32), materials.brightGoldFoil);
    r2.rotation.set(0.4, Math.PI / 3, 0);
    const r3 = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.007, 8, 28), materials.antiqueBrass);
    r3.rotation.x = Math.PI / 2.2;
    const coreGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), materials.emeraldCrystal);
    root.add(r1, r2, r3, coreGem);
  } else if (styleIndex === 4) {
    // V. Royal Emerald Crystal Teardrop Finial wrapped in Helical Gold Wire
    const dropPts = [
      new THREE.Vector2(0.002, -0.2),
      new THREE.Vector2(0.055, -0.14),
      new THREE.Vector2(0.115, -0.05),
      new THREE.Vector2(0.118, 0.03),
      new THREE.Vector2(0.075, 0.12),
      new THREE.Vector2(0.032, 0.17),
      new THREE.Vector2(0.002, 0.18),
    ];
    root.add(new THREE.Mesh(new THREE.LatheGeometry(dropPts, 28), materials.emeraldCrystal));
    const spiralPts = [];
    for (let i = 0; i <= 36; i++) {
      const t = i / 36;
      const y = -0.16 + t * 0.31;
      const r = Math.sin(t * Math.PI) * 0.126 + 0.01;
      const a = t * Math.PI * 5.0;
      spiralPts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    }
    root.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiralPts), 48, 0.0085, 6, false),
        materials.brightGoldFoil
      )
    );
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.08, 16), materials.burnishedGold);
    cap.position.y = 0.16;
    const tipBall = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 12), materials.brightGoldFoil);
    tipBall.position.y = -0.21;
    root.add(cap, tipBall);
  } else if (styleIndex === 5) {
    // VI. Baroque Lathed Burnished-Gold Christmas Bell with Ruby Clapper & Velvet Crown Bow
    const bellPts = [
      new THREE.Vector2(0.008, 0.15),
      new THREE.Vector2(0.052, 0.12),
      new THREE.Vector2(0.078, 0.04),
      new THREE.Vector2(0.098, -0.05),
      new THREE.Vector2(0.145, -0.13),
      new THREE.Vector2(0.152, -0.145),
      new THREE.Vector2(0.132, -0.15),
    ];
    root.add(new THREE.Mesh(new THREE.LatheGeometry(bellPts, 28), materials.burnishedGold));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.012, 8, 28), materials.brightGoldFoil);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = -0.142;
    const clapper = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), materials.burgundyEnamel);
    clapper.position.y = -0.165;
    const bow = createCurvedSilkBow(materials, 0.72, materials.burgundyVelvet);
    bow.position.y = 0.145;
    root.add(rim, clapper, bow);
  } else if (styleIndex === 6) {
    // VII. Sculpted Brushed-Gold Lunar Crescent cradling a Faceted Diamond Star
    const moonShape = new THREE.Shape();
    const oR = 0.165;
    const iR = 0.132;
    for (let i = 0; i <= 24; i++) {
      const a = 0.45 + (i / 24) * (Math.PI * 2 - 0.9);
      const px = Math.cos(a) * oR;
      const py = Math.sin(a) * oR;
      if (i === 0) moonShape.moveTo(px, py);
      else moonShape.lineTo(px, py);
    }
    for (let i = 24; i >= 0; i--) {
      const a = 0.72 + (i / 24) * (Math.PI * 2 - 1.44);
      moonShape.lineTo(0.068 + Math.cos(a) * iR, Math.sin(a) * iR);
    }
    moonShape.closePath();
    const moonGeo = new THREE.ExtrudeGeometry(moonShape, {
      depth: 0.026,
      bevelEnabled: true,
      bevelSize: 0.008,
      bevelThickness: 0.008,
      bevelSegments: 2,
    });
    moonGeo.translate(0, 0, -0.013);
    root.add(new THREE.Mesh(moonGeo, materials.brightGoldFoil));

    // Cradled faceted crystal star hanging inside the crescent
    const starV = new THREE.Mesh(new THREE.OctahedronGeometry(0.056, 0), materials.clearCrystal);
    starV.scale.set(0.35, 1.35, 0.35);
    starV.position.set(0.052, 0.01, 0);
    const starH = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), materials.clearCrystal);
    starH.scale.set(1.25, 0.32, 0.32);
    starH.position.set(0.052, 0.01, 0);
    const tether = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.08, 6), materials.burnishedGold);
    tether.position.set(0.052, 0.09, 0);
    root.add(starV, starH, tether);
  } else if (styleIndex === 7) {
    // VIII. Miniature Royal Glossy Scalloped Holly Wreath with Ruby Berries & Gold Bow
    const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.024, 10, 28), materials.pineFoliage);
    root.add(baseRing);

    const miniLeafGeo = createHollyLeafGeometry(0.42);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const leaf = new THREE.Mesh(miniLeafGeo, materials.glossyHollyLeaf);
      leaf.position.set(Math.cos(a) * 0.132, Math.sin(a) * 0.132, 0.014);
      leaf.rotation.x = Math.PI / 2;
      leaf.rotation.y = a - Math.PI / 2;
      root.add(leaf);

      if (i % 2 === 0) {
        const berry = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 10), materials.burgundyEnamel);
        berry.position.set(Math.cos(a) * 0.135, Math.sin(a) * 0.135, 0.026);
        root.add(berry);
      }
    }
    // Delicate gold bow crowning bottom/top of wreath
    const bow = createCurvedSilkBow(materials, 0.65, materials.brightGoldFoil);
    bow.rotation.x = Math.PI / 2;
    bow.position.set(0, -0.145, 0.022);
    root.add(bow);
  } else {
    // IX. Palace Brass & Crystal Hourglass Pendant filled with Glowing Golden Stardust
    const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.022, 18), materials.brightGoldFoil);
    topCap.position.y = 0.165;
    const botCap = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.022, 18), materials.brightGoldFoil);
    botCap.position.y = -0.165;
    root.add(topCap, botCap);

    // 3 turned slender brass frame pillars
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.33, 8), materials.burnishedGold);
      col.position.set(Math.cos(a) * 0.078, 0, Math.sin(a) * 0.078);
      root.add(col);
    }

    // Lathed crystal hourglass twin glass bulbs
    const glassPts = [
      new THREE.Vector2(0.062, -0.15),
      new THREE.Vector2(0.065, -0.095),
      new THREE.Vector2(0.036, -0.03),
      new THREE.Vector2(0.011, 0.0),
      new THREE.Vector2(0.036, 0.03),
      new THREE.Vector2(0.065, 0.095),
      new THREE.Vector2(0.062, 0.15),
    ];
    root.add(new THREE.Mesh(new THREE.LatheGeometry(glassPts, 24), materials.clearCrystal));

    // Glowing golden sand cones inside upper & lower glass bulbs!
    const lowerSand = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.09, 16), materials.warmWindowGlow);
    lowerSand.position.y = -0.105;
    const upperSand = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.065, 16), materials.warmWindowGlow);
    upperSand.rotation.x = Math.PI;
    upperSand.position.y = 0.062;
    const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.12, 6), materials.warmWindowGlow);
    stream.position.y = -0.02;
    root.add(lowerSand, upperSand, stream);
  }

  return root;
}

/**
 * Hero Starlit Pine Sanctuary World (Mobile-First Main Stage):
 * - 20,000 crisp glittering particles + sculpted ruffled pine core + 14-point Moravian Star
 * - 9 completely distinct museum-grade sculpted 3D ornaments (each linked to Tarot Card I–IX)
 * - 7 exquisite luxury sculpted gifts beneath the tree on a veined emerald-marble & armillary dais
 * - Smooth tree-orbit focus & cinematic dim/recede when opening a 3D Tarot Card
 */
export class TreeWorld {
  constructor(profile, glowTexture, sparkleTexture, materials) {
    this.group = new THREE.Group();
    // Grounded solidly on walnut study desk (y = -0.32)
    this.group.position.set(0, -0.32, 0);

    this.treePivot = new THREE.Group();
    this.group.add(this.treePivot);

    this.profile = profile;
    this.materials = materials;
    this.sparkleTexture = sparkleTexture;
    this.flameMat = createCandleFlameMaterial();

    this.isScattered = false;
    this.morphValue = 0;
    this.morphVelocity = 0;
    this.targetMorph = 0;
    this.waveAge = -1;
    this.waveDuration = 1.65;
    this.waveDir = 1;

    this.spinAngle = 0;
    this.spinVelocity = 0.16;
    this.userDragSpin = 0;
    this.targetFocusAngle = null;
    this.ringMatrices = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4()];

    this.selectedOrnamentIndex = -1;
    this.tarotModeActive = false;
    this.landingModeActive = true;
    this.dimAmount = 0;

    // Pre-allocated scratch vectors (zero per-frame GC!)
    this._desiredWorld = new THREE.Vector3();
    this._inspectLocal = new THREE.Vector3();
    this._restingPos = new THREE.Vector3();
    this._tempWorld = new THREE.Vector3();

    this._buildSanctuaryDaisAndLuxuryGifts();
    this._buildSculptedRuffledPineCore();
    this._buildParticleTree(glowTexture);
    this._buildFlowingStardustHelix();
    this._buildSculptedGoldenGarland(sparkleTexture);
    this._buildMoravianBethlehemStar(sparkleTexture);
    this._buildNineOrnaments();
    this._buildStarSeaCelestialVFX();
  }

  _buildSanctuaryDaisAndLuxuryGifts() {
    this.baseGroup = new THREE.Group();
    this.group.add(this.baseGroup);
    const m = this.materials;

    // 1. Wide Stepped Veined Emerald-Marble & Brushed-Brass Circular Dais (Zero-Clipping Layout!)
    // Outer lower dais r = 1.90 holds all 7 luxury gifts cleanly around the outer ring (r = 1.44..1.52);
    // Inner upper pedestal r = 0.96 elevates the sculpted mahogany trunk & pine canopy strictly above y >= 0.83!
    const daisLower = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.02, 0.11, 96), m.emeraldMarble);
    daisLower.position.y = 0.055;
    daisLower.receiveShadow = true;

    const rimLower = new THREE.Mesh(new THREE.TorusGeometry(1.94, 0.022, 14, 112), m.burnishedGold);
    rimLower.rotation.x = Math.PI / 2;
    rimLower.position.y = 0.11;

    const daisUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.94, 1.02, 0.11, 84), m.emeraldVelvet);
    daisUpper.position.y = 0.165;
    daisUpper.receiveShadow = true;

    const rimUpper = new THREE.Mesh(new THREE.TorusGeometry(0.97, 0.018, 14, 96), m.brightGoldFoil);
    rimUpper.rotation.x = Math.PI / 2;
    rimUpper.position.y = 0.22;

    // Tiny brass pearl beading encircling the upper tree pedestal rim
    const beadGeo = new THREE.SphereGeometry(0.016, 8, 8);
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const p = new THREE.Mesh(beadGeo, m.brightGoldFoil);
      p.position.set(Math.cos(a) * 1.0, 0.22, Math.sin(a) * 1.0);
      this.baseGroup.add(p);
    }

    // Visible Sculpted Dark-Mahogany & Burnished-Gold Tree Trunk elevating canopy above every gift box!
    const trunkPts = [
      new THREE.Vector2(0.0, 0.22),
      new THREE.Vector2(0.32, 0.22),
      new THREE.Vector2(0.28, 0.28),
      new THREE.Vector2(0.21, 0.36),
      new THREE.Vector2(0.18, 0.72),
      new THREE.Vector2(0.15, 1.08),
      new THREE.Vector2(0.0, 1.08),
    ];
    const trunk = new THREE.Mesh(new THREE.LatheGeometry(trunkPts, 24), m.darkMahogany);
    trunk.castShadow = true;
    const trunkCollar = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.028, 10, 32), m.burnishedGold);
    trunkCollar.rotation.x = Math.PI / 2;
    trunkCollar.position.y = 0.26;
    this.trunkGroup = new THREE.Group();
    this.trunkGroup.add(trunk, trunkCollar);
    this.baseGroup.add(daisLower, rimLower, daisUpper, rimUpper, this.trunkGroup);

    // 2. SEVEN (7) Exquisite Sculpted Heirloom Christmas Gifts arranged around outer ring r = 1.47..1.52
    //    Vertical top with bows <= 0.63 << lowest pine needle droop (0.83) -> 100% ZERO CLIPPING!
    //    Radial range [1.22..1.74] strictly outside inner pedestal (1.02) & inside lower dais (1.90)!
    this.giftMeshes = [];

    // Gift 1 (Front-Left Hero): Miniature Emerald Damask Keepsake Coffer with brass feet, pearl cornice & satin bow!
    const cofferGift = new THREE.Group();
    cofferGift.position.set(-0.88, 0.11, 1.22); // r = 1.50
    cofferGift.rotation.y = 0.56;
    const cfBody = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.24, 0.3), m.emeraldVelvet);
    cfBody.position.y = 0.145;
    cfBody.castShadow = true;
    const cfTrim = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.024, 0.32), m.brightGoldFoil);
    cfTrim.position.y = 0.26;
    const cfLid = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.32), m.burgundyEnamel);
    cfLid.position.y = 0.298;
    cfLid.castShadow = true;
    [[-0.16, -0.11], [0.16, -0.11], [-0.16, 0.11], [0.16, 0.11]].forEach(([fx, fz]) => {
      const ft = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), m.burnishedGold);
      ft.position.set(fx, 0.022, fz);
      cofferGift.add(ft);
    });
    const cfClasp = new THREE.Mesh(new THREE.OctahedronGeometry(0.026, 0), m.emeraldCrystal);
    cfClasp.position.set(0, 0.25, 0.165);
    const cfBow = createCurvedSilkBow(m, 0.8, m.brightGoldFoil);
    cfBow.position.y = 0.332;
    cofferGift.add(cfBody, cfTrim, cfLid, cfClasp, cfBow);
    this.baseGroup.add(cofferGift);

    // Gift 2 (Front-Right Hero): Stacked Twin Burgundy Velvet Luxury Hatboxes! (Top y = 0.11 + 0.51 = 0.62 << 0.83!)
    const hatStack = new THREE.Group();
    hatStack.position.set(0.94, 0.11, 1.15); // r = 1.49
    const hb1 = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.22, 28), m.burgundyVelvet);
    hb1.position.y = 0.11;
    hb1.castShadow = true;
    const hb1Lid = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.05, 28), m.burgundyEnamel);
    hb1Lid.position.y = 0.23;
    const hb1Rim = new THREE.Mesh(new THREE.TorusGeometry(0.236, 0.009, 8, 32), m.brightGoldFoil);
    hb1Rim.rotation.x = Math.PI / 2;
    hb1Rim.position.y = 0.205;

    const hb2 = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.15, 24), m.emeraldVelvet);
    hb2.position.set(0.02, 0.33, -0.02);
    hb2.castShadow = true;
    const hb2Lid = new THREE.Mesh(new THREE.CylinderGeometry(0.158, 0.158, 0.038, 24), m.burnishedGold);
    hb2Lid.position.set(0.02, 0.415, -0.02);
    const hbBow = createCurvedSilkBow(m, 0.68, m.brightGoldFoil);
    hbBow.position.set(0.02, 0.438, -0.02);
    hatStack.add(hb1, hb1Lid, hb1Rim, hb2, hb2Lid, hbBow);
    this.baseGroup.add(hatStack);

    // Gift 3 (Front-Center Jewel Parcel): Bevelled Gold-Foil & Burgundy Satin Ribbon Parcel + Wax Seal Tag!
    const frontParcel = new THREE.Group();
    frontParcel.position.set(0.04, 0.11, 1.5); // r = 1.50
    frontParcel.rotation.y = -0.14;
    const fpBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.28), m.antiqueBrass);
    fpBody.position.y = 0.1;
    fpBody.castShadow = true;
    const fpRibA = new THREE.Mesh(new THREE.BoxGeometry(0.335, 0.208, 0.048), m.burgundyVelvet);
    fpRibA.position.y = 0.1;
    const fpRibB = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.208, 0.295), m.burgundyVelvet);
    fpRibB.position.y = 0.1;
    const fpBow = createCurvedSilkBow(m, 0.74, m.burgundyEnamel);
    fpBow.position.y = 0.205;
    const waxTag = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.01, 14), m.burgundyEnamel);
    waxTag.position.set(0.08, 0.206, 0.08);
    frontParcel.add(fpBody, fpRibA, fpRibB, fpBow, waxTag);
    this.baseGroup.add(frontParcel);

    // Gifts 4–7 (Flanking & Rear Luxury Parcels evenly spaced around r = 1.48 on outer lower marble dais!)
    [
      { pos: [-1.48, 0.11, 0.14], size: [0.28, 0.3, 0.28], rot: 0.28, body: m.emeraldMarble, rib: m.brightGoldFoil },
      { pos: [1.48, 0.11, 0.1], size: [0.34, 0.22, 0.26], rot: -0.35, body: m.burgundyVelvet, rib: m.brightGoldFoil },
      { pos: [-0.96, 0.11, -1.14], size: [0.32, 0.26, 0.3], rot: 0.52, body: m.emeraldVelvet, rib: m.brightGoldFoil },
      { pos: [0.98, 0.11, -1.1], size: [0.32, 0.24, 0.26], rot: -0.38, body: m.burgundyEnamel, rib: m.burnishedGold },
    ].forEach(({ pos, size, rot, body, rib }) => {
      const p = new THREE.Group();
      p.position.set(...pos);
      p.rotation.y = rot;
      const b = new THREE.Mesh(new THREE.BoxGeometry(...size), body);
      b.position.y = size[1] * 0.5;
      b.castShadow = true;
      const lidLip = new THREE.Mesh(
        new THREE.BoxGeometry(size[0] + 0.028, 0.042, size[2] + 0.028),
        body
      );
      lidLip.position.y = size[1] - 0.015;
      const r1 = new THREE.Mesh(new THREE.BoxGeometry(size[0] + 0.034, size[1] + 0.015, 0.036), rib);
      r1.position.y = size[1] * 0.5;
      const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.036, size[1] + 0.015, size[2] + 0.034), rib);
      r2.position.y = size[1] * 0.5;
      const bow = createCurvedSilkBow(m, 0.68, rib);
      bow.position.y = size[1] + 0.012;
      p.add(b, lidLip, r1, r2, bow);
      this.baseGroup.add(p);
    });

    // Glossy Scalloped Holly Sprigs & Ruby Berries tucked delicately along the outer marble dais rim
    const leafGeo = createHollyLeafGeometry(0.9);
    [
      [-0.5, 0.11, 1.7],
      [0.54, 0.11, 1.68],
      [-1.68, 0.11, -0.58],
      [1.68, 0.11, -0.58],
    ].forEach(([hx, hy, hz]) => {
      const cluster = new THREE.Group();
      cluster.position.set(hx, hy, hz);
      for (let i = 0; i < 3; i++) {
        const lf = new THREE.Mesh(leafGeo, m.glossyHollyLeaf);
        lf.rotation.y = (i / 3) * Math.PI * 2 + 0.4;
        lf.rotation.x = 0.1;
        cluster.add(lf);
      }
      for (let b = 0; b < 3; b++) {
        const br = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), m.burgundyEnamel);
        br.position.set(Math.cos(b * 2.1) * 0.025, 0.04, Math.sin(b * 2.1) * 0.025);
        cluster.add(br);
      }
      this.baseGroup.add(cluster);
    });

    // 3. Three Counter-Rotating Brass Armillary Astrolabe Rings strictly OUTSIDE r = 2.02 dais (r = 2.14..2.42)
    //    Resting (mv=0): clean floor clearance across full 360° precession (min world Y >= -0.21 vs floor -0.32).
    //    Star-Sea (mv=1): soar to GALAXY_CENTER_Y (4.55) at FULL grand proportions (1.68x / 1.86x / 2.04x)
    //    with living 3D gyroscopic diameter-axis precession (`holder.rotation.y` in XYZ Euler order) while
    //    guaranteeing worst-case 360° min world Y >= +1.12 (+1.44m above floor, +0.81m above tallest gift!).
    this.armillaryRings = [];
    [
      { r: 2.14, tube: 0.015, y: 0.30, tiltX: 0.05, tiltZ: 0.03, galTiltX: 0.48, galTiltZ: 0.28, galScale: 1.68, speed: 0.24 },
      { r: 2.28, tube: 0.013, y: 0.38, tiltX: -0.06, tiltZ: 0.04, galTiltX: -0.40, galTiltZ: 0.42, galScale: 1.86, speed: -0.30 },
      { r: 2.42, tube: 0.01, y: 0.24, tiltX: 0.03, tiltZ: -0.025, galTiltX: 0.30, galTiltZ: -0.36, galScale: 2.04, speed: 0.18 },
    ].forEach((spec, idx) => {
      const holder = new THREE.Group();
      holder.position.y = spec.y;
      holder.rotation.x = spec.tiltX;
      holder.rotation.z = spec.tiltZ;

      // Inner spin group rotates strictly within the tilted ring plane so tilt never compounds into floor clipping!
      const spinGroup = new THREE.Group();
      holder.add(spinGroup);

      const torus = new THREE.Mesh(
        new THREE.TorusGeometry(spec.r, spec.tube, 12, 112),
        idx === 1 ? m.brightGoldFoil : m.burnishedGold
      );
      torus.rotation.x = Math.PI / 2;
      spinGroup.add(torus);

      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        const bead = new THREE.Mesh(
          new THREE.OctahedronGeometry(k % 2 === 0 ? 0.038 : 0.024, 0),
          k % 2 === 0 ? m.emeraldCrystal : m.brightGoldFoil
        );
        bead.position.set(Math.cos(a) * spec.r, 0, Math.sin(a) * spec.r);
        spinGroup.add(bead);
      }

      this.baseGroup.add(holder);
      this.armillaryRings.push({ holder, spinGroup, ...spec });
    });

    // 4. Four Glowing Victorian Brass & Glass Candle Lanterns strictly OUTSIDE widest armillary ring (r ~ 2.64)
    //    Front pair tucked slightly closer on X so all 4 lanterns frame cleanly even inside 390px mobile portrait!
    this.outerLanterns = [];
    [
      [-1.56, 0.0, 2.12],
      [1.56, 0.0, 2.12],
      [-1.92, 0.0, -1.82],
      [1.92, 0.0, -1.82],
    ].forEach(([lx, ly, lz]) => {
      const lantern = createMiniLantern(1.04, m, this.flameMat, this.sparkleTexture);
      lantern.position.set(lx, ly, lz);
      lantern.scale.setScalar(0.001);
      lantern.visible = false;
      this.baseGroup.add(lantern);
      this.outerLanterns.push(lantern);
    });
  }

  _buildSculptedRuffledPineCore() {
    this.corePineGroup = new THREE.Group();
    const coreMat = this.materials.pineFoliage.clone();
    coreMat.transparent = true;
    coreMat.opacity = 0.84;

    // 7 Elevated Sculpted Pine Tiers starting cleanly at y = 1.24 (lowest needle y >= 0.83 >> gifts <= 0.63!)
    const tiers = 7;
    for (let i = 0; i < tiers; i++) {
      const t = i / (tiers - 1);
      const r = 1.18 * Math.pow(1 - t, 0.82) + 0.09;
      const h = 0.66 - t * 0.08;
      const y = 1.24 + i * 0.45;

      const bough = new THREE.Mesh(createRuffledPineTierGeometry(r, h, 9 + (i % 3)), coreMat);
      bough.position.y = y;
      bough.rotation.y = i * 0.55;
      bough.castShadow = true;
      bough.receiveShadow = true;
      this.corePineGroup.add(bough);

      if (i < 5) {
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + i * 0.4;
          const ic = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.088, 5), this.materials.clearCrystal);
          ic.rotation.x = Math.PI;
          ic.position.set(Math.cos(a) * r * 0.92, y - h * 0.45, Math.sin(a) * r * 0.92);
          this.corePineGroup.add(ic);
        }
      }
    }
    this.treePivot.add(this.corePineGroup);
  }

  _buildParticleTree(glowTexture) {
    const count = Math.round(this.profile.treeParticles * 1.2);
    const treePositions = new Float32Array(count * 3);
    const nebulaPositions = new Float32Array(count * 3);
    const ringIds = new Float32Array(count);
    const colors = new Float32Array(count * 3);
    const nebulaColors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const heightNorms = new Float32Array(count);
    const delays = new Float32Array(count);

    const pineDeep = new THREE.Color(0x076244);
    const pineBright = new THREE.Color(0x1fd094);
    const champagne = new THREE.Color(0xe8c474);
    const warmBulb = new THREE.Color(0xffbe52);
    const ivoryStar = new THREE.Color(0xfff4d8);
    const rubySpark = new THREE.Color(0xd8324c);

    // Harmonized 3-ring cosmic astrolabe palette: gold core + emerald/champagne/sapphire/rose ring streams!
    const galCoreCol = new THREE.Color(0xfff0c2);
    const galGoldArm = new THREE.Color(0xf6c968);
    const galEmeraldArm = new THREE.Color(0x28ebb0);
    const galSapphireArm = new THREE.Color(0x66c6ff);
    const galRoseArm = new THREE.Color(0xef6c8c);

    const treeHeight = 3.48;
    const baseRadius = 1.38;
    const tiers = 8;
    const ringBaseRadii = [2.14, 2.28, 2.42];

    for (let i = 0; i < count; i++) {
      const hNorm = Math.pow(Math.random(), 0.78);
      const y = 0.88 + hNorm * treeHeight;

      const tierPhase = (hNorm * tiers) % 1;
      const tierFlare = 0.74 + 0.32 * (1 - tierPhase);
      const maxR = baseRadius * Math.pow(1 - hNorm, 0.86) * tierFlare;

      const angle = Math.random() * Math.PI * 2;
      const frondWave = 0.9 + 0.12 * Math.sin(angle * 7 + hNorm * 14);
      const radialFill = Math.random() < 0.78 ? 0.68 + Math.random() * 0.32 : Math.random() * 0.66;
      const r = maxR * radialFill * frondWave;
      const droop = radialFill > 0.75 ? -0.075 * (1 - hNorm) * (radialFill - 0.75) * 4 : 0;

      treePositions[i * 3] = Math.cos(angle) * r;
      treePositions[i * 3 + 1] = Math.max(0.84, y + droop);
      treePositions[i * 3 + 2] = Math.sin(angle) * r;

      // Cohesive 3D Celestial Armillary Particle Distribution:
      //   62% -> 3 dense luminous stardust ribbon streams locked 1:1 to Ring 0, Ring 1, Ring 2 (tumbling in 3D!)
      //   20% -> Radiant spherical pulsar nucleus swirling around the central Moravian Bethlehem Star
      //   18% -> Soft 3D spherical celestial astrolabe stardust shell matching the outer ring envelope!
      let nCol;
      const galRoll = Math.random();
      if (galRoll < 0.62) {
        const ringIdx = i % 3;
        ringIds[i] = ringIdx;
        // Gaussian-like ribbon concentration tightly hugging the brass ring with wispy cosmic trail edges!
        const g1 = (Math.random() + Math.random() + Math.random()) / 3 - 0.5;
        const g2 = (Math.random() + Math.random() + Math.random()) / 3 - 0.5;
        const radialOffset = g1 * (0.42 + ringIdx * 0.08);
        const verticalOffset = g2 * (0.24 + ringIdx * 0.04);
        const orbAngle = Math.random() * Math.PI * 2;

        nebulaPositions[i * 3] = ringBaseRadii[ringIdx] + radialOffset;
        nebulaPositions[i * 3 + 1] = verticalOffset;
        nebulaPositions[i * 3 + 2] = orbAngle;

        const edgeMix = Math.min(1, Math.abs(radialOffset) * 3.6);
        if (ringIdx === 0) {
          nCol = galCoreCol.clone().lerp(galGoldArm, 0.4 + edgeMix * 0.55);
        } else if (ringIdx === 1) {
          nCol = galGoldArm.clone().lerp(galEmeraldArm, 0.35 + edgeMix * 0.65);
        } else {
          nCol = galEmeraldArm.clone().lerp(Math.random() < 0.65 ? galSapphireArm : galRoseArm, 0.3 + edgeMix * 0.7);
        }
      } else if (galRoll < 0.82) {
        // Luminous central 3D pulsar core & inner spiral vortex around Moravian Bethlehem Star
        ringIds[i] = 3.0;
        const cr = Math.pow(Math.random(), 1.4) * 2.15;
        const th = Math.random() * Math.PI * 2;
        const ph = Math.acos(2 * Math.random() - 1);
        nebulaPositions[i * 3] = cr * Math.sin(ph) * Math.cos(th);
        nebulaPositions[i * 3 + 1] = cr * Math.cos(ph) * 0.72;
        nebulaPositions[i * 3 + 2] = cr * Math.sin(ph) * Math.sin(th);
        nCol = galCoreCol.clone().lerp(Math.random() < 0.65 ? galGoldArm : galEmeraldArm, cr / 2.15);
      } else {
        // Spherical celestial starlight shell enveloping the 3 interlocking brass rings (r = 3.0..4.95)
        ringIds[i] = 3.0;
        const hr = 3.05 + Math.random() * 1.9;
        const th = Math.random() * Math.PI * 2;
        const ph = Math.acos(2 * Math.random() - 1);
        nebulaPositions[i * 3] = hr * Math.sin(ph) * Math.cos(th);
        nebulaPositions[i * 3 + 1] = hr * Math.cos(ph) * 0.72;
        nebulaPositions[i * 3 + 2] = hr * Math.sin(ph) * Math.sin(th);
        nCol = Math.random() < 0.48 ? galCoreCol : Math.random() < 0.55 ? galEmeraldArm : galSapphireArm;
      }

      let col;
      const roll = Math.random();
      if (radialFill > 0.86 && roll < 0.56) {
        col = roll < 0.28 ? ivoryStar : champagne;
        sizes[i] = 0.13 + Math.random() * 0.14;
      } else if (roll < 0.66) {
        col = pineDeep.clone().lerp(pineBright, Math.random() * 0.8 + hNorm * 0.2);
        sizes[i] = 0.085 + Math.random() * 0.09;
      } else if (roll < 0.88) {
        col = champagne.clone().lerp(warmBulb, Math.random() * 0.72);
        sizes[i] = 0.12 + Math.random() * 0.11;
      } else if (roll < 0.95) {
        col = ivoryStar;
        sizes[i] = 0.15 + Math.random() * 0.11;
      } else {
        col = rubySpark;
        sizes[i] = 0.14 + Math.random() * 0.09;
      }

      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
      nebulaColors[i * 3] = nCol.r;
      nebulaColors[i * 3 + 1] = nCol.g;
      nebulaColors[i * 3 + 2] = nCol.b;
      phases[i] = Math.random();
      heightNorms[i] = hNorm;
      // Bottom particles unwind first, cascading rapidly up to the crown star!
      delays[i] = hNorm * 0.75 + Math.random() * 0.25;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(treePositions, 3));
    geo.setAttribute('aNebulaPos', new THREE.BufferAttribute(nebulaPositions, 3));
    geo.setAttribute('aRingId', new THREE.BufferAttribute(ringIds, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aNebulaColor', new THREE.BufferAttribute(nebulaColors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aHeightNorm', new THREE.BufferAttribute(heightNorms, 1));
    geo.setAttribute('aDelay', new THREE.BufferAttribute(delays, 1));

    this.treeUniforms = {
      uTime: { value: 0 },
      uMorph: { value: 0 },
      uDim: { value: 0 },
      uTreeSpin: { value: 0 },
      uRingMat0: { value: this.ringMatrices[0] },
      uRingMat1: { value: this.ringMatrices[1] },
      uRingMat2: { value: this.ringMatrices[2] },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, this.profile.maxDpr) },
      uSprite: { value: glowTexture },
    };

    const mat = new THREE.ShaderMaterial({
      vertexShader: TREE_VERTEX,
      fragmentShader: TREE_FRAGMENT,
      uniforms: this.treeUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.particleTree = new THREE.Points(geo, mat);
    this.particleTree.frustumCulled = false;
    this.group.add(this.particleTree);
  }

  _buildFlowingStardustHelix() {
    const count = this.profile.tier === 'low' ? 1050 : 2100;
    const dummyPos = new Float32Array(count * 3);
    const aT = new Float32Array(count);
    const aStrand = new Float32Array(count);
    const aOffset = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      aT[i] = Math.random();
      aStrand[i] = i % 3;
      aOffset[i] = (Math.random() - 0.5) * 2.0;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(dummyPos, 3));
    geo.setAttribute('aT', new THREE.BufferAttribute(aT, 1));
    geo.setAttribute('aStrand', new THREE.BufferAttribute(aStrand, 1));
    geo.setAttribute('aOffset', new THREE.BufferAttribute(aOffset, 1));

    this.helixUniforms = {
      uTime: { value: 0 },
      uMorph: { value: 0 },
      uDim: { value: 0 },
      uTreeSpin: { value: 0 },
      uRingMat0: { value: this.ringMatrices[0] },
      uRingMat1: { value: this.ringMatrices[1] },
      uRingMat2: { value: this.ringMatrices[2] },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, this.profile.maxDpr) },
    };

    const mat = new THREE.ShaderMaterial({
      vertexShader: HELIX_VERTEX,
      fragmentShader: HELIX_FRAGMENT,
      uniforms: this.helixUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.flowingHelix = new THREE.Points(geo, mat);
    this.flowingHelix.frustumCulled = false;
    this.group.add(this.flowingHelix);
  }

  _buildSculptedGoldenGarland(sparkleTexture) {
    this.garlandGroup = new THREE.Group();

    for (let strand = 0; strand < 2; strand++) {
      const pts = [];
      const steps = 104;
      const offset = strand * Math.PI;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const y = 0.94 + t * 3.34;
        const r = (1.38 * Math.pow(1 - t, 0.85) + 0.07) * (strand === 0 ? 1.0 : 0.94);
        const a = t * Math.PI * 7.4 + offset;
        const festoon = Math.sin(t * Math.PI * 24) * 0.022;
        pts.push(new THREE.Vector3(Math.cos(a) * r, y + festoon, Math.sin(a) * r));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      this.garlandGroup.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(curve, 168, strand === 0 ? 0.013 : 0.008, 10, false),
          strand === 0 ? this.materials.brightGoldFoil : this.materials.antiqueBrass
        )
      );
    }

    const pearlGeo = new THREE.SphereGeometry(0.018, 8, 8);
    for (let i = 0; i < 52; i++) {
      const t = i / 52;
      const y = 0.96 + t * 3.32;
      const r = 1.4 * Math.pow(1 - t, 0.85) + 0.07;
      const a = t * Math.PI * 7.4;
      const pearl = new THREE.Mesh(pearlGeo, this.materials.brightGoldFoil);
      pearl.position.set(Math.cos(a) * r, y - 0.015, Math.sin(a) * r);
      this.garlandGroup.add(pearl);
    }

    const beadCount = 120;
    const beadPos = new Float32Array(beadCount * 3);
    for (let i = 0; i < beadCount; i++) {
      const t = i / beadCount;
      const y = 0.96 + t * 3.32;
      const r = 1.41 * Math.pow(1 - t, 0.85) + 0.08;
      const a = t * Math.PI * 7.4;
      beadPos[i * 3] = Math.cos(a) * r;
      beadPos[i * 3 + 1] = y;
      beadPos[i * 3 + 2] = Math.sin(a) * r;
    }
    const beadGeo = new THREE.BufferGeometry();
    beadGeo.setAttribute('position', new THREE.BufferAttribute(beadPos, 3));
    const beadMat = new THREE.PointsMaterial({
      size: 0.11,
      map: sparkleTexture,
      color: 0xffefc6,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.garlandGroup.add(new THREE.Points(beadGeo, beadMat));
    this.treePivot.add(this.garlandGroup);
  }

  _buildMoravianBethlehemStar(sparkleTexture) {
    this.starGroup = new THREE.Group();
    this.starGroup.position.set(0, 4.54, 0);

    const longSpokeGeo = new THREE.ConeGeometry(0.082, 0.42, 4);
    longSpokeGeo.translate(0, 0.21, 0);
    const up = new THREE.Vector3(0, 1, 0);
    [
      [0, 1, 0], [0, -1, 0],
      [1, 0, 0], [-1, 0, 0],
      [0, 0, 1], [0, 0, -1],
    ].forEach(([dx, dy, dz]) => {
      const spoke = new THREE.Mesh(longSpokeGeo, this.materials.brightGoldFoil);
      spoke.quaternion.setFromUnitVectors(up, new THREE.Vector3(dx, dy, dz).normalize());
      this.starGroup.add(spoke);
    });

    const diagGeo = new THREE.ConeGeometry(0.056, 0.26, 4);
    diagGeo.translate(0, 0.13, 0);
    [-1, 1].forEach((sx) => {
      [-1, 1].forEach((sy) => {
        [-1, 1].forEach((sz) => {
          const spoke = new THREE.Mesh(diagGeo, this.materials.burnishedGold);
          spoke.quaternion.setFromUnitVectors(up, new THREE.Vector3(sx, sy, sz).normalize());
          this.starGroup.add(spoke);
        });
      });
    });

    const crystalCenter = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), this.materials.clearCrystal);
    const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.01, 8, 44), this.materials.burnishedGold);
    const flare = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: sparkleTexture,
        color: 0xffeec2,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    flare.scale.set(1.08, 1.08, 1);

    this.starHalo = haloRing;
    this.starFlare = flare;
    this.starGroup.add(crystalCenter, haloRing, flare);
    this.treePivot.add(this.starGroup);
  }

  _buildNineOrnaments() {
    this.ornaments = [];

    // 9 Cone-Volume-Balanced Descending Placements (smaller Roman numeral = HIGHER on the tree!)
    // Because the pine tapers sharply toward the apex and widens toward the skirt:
    //   - Upper third (slender peak): 2 ornaments (I Lunar Crescent near crown star, II upper shoulder)
    //   - Middle third: 3 ornaments (III, IV, V)
    //   - Lower wide skirt: 4 ornaments (VI, VII, VIII, IX — lush, balanced & strictly above gifts y >= 1.15!)
    const harmonicHeights = [0.86, 0.67, 0.52, 0.41, 0.32, 0.24, 0.17, 0.11, 0.06];
    const goldenStep = 2.39996;
    for (let idx = 0; idx < 9; idx++) {
      const card = TAROT_CARDS[idx];
      const h = harmonicHeights[idx];
      const angle = Math.PI / 2 + idx * goldenStep;
      const y = 0.96 + h * 3.24; // I = 3.75 (highest!) -> IX = 1.15 (lowest, bottom bell y >= 0.96 >> gifts <= 0.63!)
      const garlandR = 1.4 * Math.pow(1 - h, 0.85) + 0.07;
      const r = garlandR + 0.30;
      const homePos = new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r);

      // Orbiting Cosmic Constellation Ring Position when in Star-Sea Galaxy mode (spacious inside the grand 3.6..4.94 rings!)
      const galOrbitAngle = (idx / 9) * Math.PI * 2 + Math.PI / 2;
      const galOrbitR = 3.15;
      const gX = Math.cos(galOrbitAngle) * galOrbitR;
      const gZ = Math.sin(galOrbitAngle) * galOrbitR;
      const gY = GALAXY_CENTER_Y - gZ * 0.34;
      const galaxyPos = new THREE.Vector3(gX, gY, gZ * 0.94);

      const holder = new THREE.Group();
      holder.position.copy(homePos);

      const sculpture = createSculptedOrnamentByIndex(
        card.styleId ?? idx,
        this.materials,
        this.flameMat,
        this.sparkleTexture
      );
      holder.add(sculpture);

      const orbitalRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.23, 0.0065, 8, 32),
        this.materials.burnishedGold
      );
      orbitalRing.rotation.x = Math.PI * 0.42;
      holder.add(orbitalRing);

      // Generous invisible touch hit-sphere for effortless mobile finger tapping
      const hitMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.46, 10, 10),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitMesh.userData = { type: 'ornament', index: idx };
      holder.add(hitMesh);

      this.treePivot.add(holder);

      this.ornaments.push({
        holder,
        orbitalRing,
        hitMesh,
        homePos,
        galaxyPos,
        homeAngle: angle,
        index: idx,
        card,
        pluckedLerp: 0,
      });
    }
  }

  _buildStarSeaCelestialVFX() {
    // 1. Spherical View-Aligned Volumetric Core Nebula Halo centered inside the 3 tumbling armillary rings
    this.nebulaUniforms = {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
    };
    const nebulaMat = new THREE.ShaderMaterial({
      vertexShader: NEBULA_VERTEX,
      fragmentShader: NEBULA_FRAGMENT,
      uniforms: this.nebulaUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    this.nebulaDisc = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 8.2), nebulaMat);
    this.nebulaDisc.position.set(0, GALAXY_CENTER_Y, 0);
    this.nebulaDisc.renderOrder = 2;
    this.nebulaDisc.visible = false;
    this.group.add(this.nebulaDisc);

    // 2. Spherical Supernova / Convergence Shockwave Plane radiating symmetrically from the core on bloom & gather
    this.shockwaveUniforms = {
      uProgress: { value: 0 },
      uDir: { value: 1 },
      uTime: { value: 0 },
    };
    const shockMat = new THREE.ShaderMaterial({
      vertexShader: SHOCKWAVE_VERTEX,
      fragmentShader: SHOCKWAVE_FRAGMENT,
      uniforms: this.shockwaveUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    this.shockwaveDisc = new THREE.Mesh(new THREE.PlaneGeometry(10.6, 10.6), shockMat);
    this.shockwaveDisc.position.set(0, GALAXY_CENTER_Y, 0);
    this.shockwaveDisc.renderOrder = 4;
    this.shockwaveDisc.visible = false;
    this.group.add(this.shockwaveDisc);

    // 3. Secondary Counter-Rotating Pulsar Corona Ring embracing the central Moravian Bethlehem Star in Star-Sea mode
    this.starCoronaMat = new THREE.MeshBasicMaterial({
      color: 0x52f2c4,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.starCoronaRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.012, 10, 64), this.starCoronaMat);
    this.starCoronaRing.visible = false;
    this.starGroup.add(this.starCoronaRing);
  }

  getOrnamentMeshes() {
    return this.ornaments.map((o) => o.hitMesh);
  }

  setScattered(scattered) {
    const next = Boolean(scattered);
    if (this.isScattered !== next) {
      this.waveAge = 0;
      this.waveDir = next ? 1 : -1;
    }
    this.isScattered = next;
    this.targetMorph = this.isScattered ? 1 : 0;
  }

  toggleScatter() {
    this.setScattered(!this.isScattered);
    return this.isScattered;
  }

  addSpinImpulse(delta) {
    this.targetFocusAngle = null;
    this.spinVelocity = THREE.MathUtils.clamp(this.spinVelocity + delta, -2.8, 2.8);
  }

  selectOrnament(index) {
    if (index < 0 || index >= this.ornaments.length) {
      this.selectedOrnamentIndex = -1;
      return null;
    }
    this.selectedOrnamentIndex = index;
    return this.ornaments[index].card;
  }

  clearSelection() {
    this.selectedOrnamentIndex = -1;
  }

  setTarotMode(active) {
    this.tarotModeActive = Boolean(active);
  }

  setLandingMode(active) {
    this.landingModeActive = Boolean(active);
  }

  getSelectedOrnamentWorldPos(outVec = new THREE.Vector3()) {
    const o = this.ornaments[this.selectedOrnamentIndex];
    if (!o) return outVec.set(0, 1.8, 2.4);
    this.treePivot.updateMatrixWorld();
    o.holder.getWorldPosition(outVec);
    return outVec;
  }

  update(dt, elapsed, windGust = 0, enterProgress = 1, inspectCtx = null) {
    this.flameMat.uniforms.uTime.value = elapsed;
    this.flameMat.uniforms.uWind.value = windGust;

    // Smooth dim & subtle theatrical recede when viewing the 3D Gilded Relief Tarot Card
    const targetDim = this.tarotModeActive ? 1 : 0;
    this.dimAmount = THREE.MathUtils.lerp(this.dimAmount, targetDim, 1 - Math.exp(-4.2 * dt));
    this.treeUniforms.uDim.value = this.dimAmount;

    const targetZ = this.tarotModeActive ? -6.8 : 0;
    const targetY = this.tarotModeActive ? -4.4 : -0.32;
    const recedeEase = 1 - Math.exp(-4.6 * dt);
    this.group.position.z = THREE.MathUtils.lerp(this.group.position.z, targetZ, recedeEase);
    this.group.position.y = THREE.MathUtils.lerp(this.group.position.y, targetY, recedeEase);
    this.group.visible = !this.tarotModeActive || this.dimAmount < 0.96;

    // Act III Sequential Sanctuary Awakening: 4 Victorian lanterns rise & ignite one by one around the dais!
    if (this.outerLanterns) {
      const u = THREE.MathUtils.clamp(enterProgress, 0, 1);
      this.outerLanterns.forEach((lt, idx) => {
        const startU = 0.48 + idx * 0.075;
        const p = THREE.MathUtils.smoothstep(u, startU, startU + 0.26);
        if (p <= 0.005) {
          lt.visible = false;
          lt.scale.setScalar(0.001);
          return;
        }
        lt.visible = true;
        // Graceful elastic overshoot settle as each lantern rises from the marble edge!
        const easeOut = 1 - Math.pow(1 - p, 3);
        const subtlePop = 1 + Math.sin(p * Math.PI) * 0.065;
        lt.scale.setScalar(Math.max(0.001, easeOut * subtlePop));
        lt.position.y = -0.22 * (1 - easeOut);
      });
    }

    // Critically-damped spring morph between Starlit Pine (0) and Cosmic Star-Sea Galaxy (1)
    const force = (this.targetMorph - this.morphValue) * 14.5;
    this.morphVelocity = (this.morphVelocity + force * dt) * Math.exp(-7.2 * dt);
    this.morphValue = THREE.MathUtils.clamp(this.morphValue + this.morphVelocity * dt, 0, 1);
    const easeM = this.morphValue * this.morphValue * (3 - 2 * this.morphValue);

    const restingSpeed = this.tarotModeActive
      ? 0.04
      : this.selectedOrnamentIndex >= 0
        ? 0.05
        : this.isScattered
          ? 0.22
          : 0.16;
    this.spinVelocity = THREE.MathUtils.lerp(this.spinVelocity, restingSpeed, 1 - Math.exp(-2.6 * dt));
    this.spinAngle += this.spinVelocity * dt;
    this.userDragSpin += (this.spinVelocity - restingSpeed) * dt * 0.65;
    this.treePivot.rotation.y = this.spinAngle;

    // Armillary Rings lift FIRST well above the gifts/floor, then expand to FULL grand size & tumble in 3D!
    // Driving `holder.rotation.y` in XYZ Euler order restores true sculptural 3D diameter-axis gyroscopic
    // precession, and copying each ring's live local matrix into `this.ringMatrices` locks 62% of the galaxy
    // stardust + all 3 flowing comet streams in 100% exact 3D sync with the 3 tumbling brass rings!
    const liftEase = THREE.MathUtils.smoothstep(this.morphValue, 0.0, 0.56);
    const scaleEase = THREE.MathUtils.smoothstep(this.morphValue, 0.14, 1.0);
    const tiltEase = THREE.MathUtils.smoothstep(this.morphValue, 0.24, 1.0);
    this.armillaryRings.forEach((rObj, idx) => {
      const spinPhase = elapsed * (rObj.speed * (1 + easeM * 1.45)) + this.userDragSpin * (idx === 1 ? -0.8 : 0.8);
      rObj.holder.rotation.y = spinPhase;
      rObj.spinGroup.rotation.y = spinPhase * 0.45;
      rObj.holder.position.y = THREE.MathUtils.lerp(rObj.y, GALAXY_CENTER_Y, liftEase);
      rObj.holder.rotation.x = THREE.MathUtils.lerp(rObj.tiltX, rObj.galTiltX, tiltEase);
      rObj.holder.rotation.z =
        THREE.MathUtils.lerp(rObj.tiltZ, rObj.galTiltZ, tiltEase) +
        Math.sin(elapsed * (0.42 + idx * 0.14) + idx * 2.1) * 0.055 * tiltEase;
      rObj.holder.scale.setScalar(THREE.MathUtils.lerp(1.0, rObj.galScale, scaleEase));
      rObj.holder.updateMatrix();
      this.ringMatrices[idx].copy(rObj.holder.matrix);
    });

    this.treeUniforms.uTime.value = elapsed;
    this.treeUniforms.uMorph.value = this.morphValue;
    this.treeUniforms.uTreeSpin.value = this.spinAngle;
    if (this.helixUniforms) {
      this.helixUniforms.uTime.value = elapsed;
      this.helixUniforms.uMorph.value = this.morphValue;
      this.helixUniforms.uDim.value = this.dimAmount;
      this.helixUniforms.uTreeSpin.value = this.spinAngle;
    }

    // Volumetric Spiral Nebula Disc & Supernova Shockwave VFX
    const activeVisibility = 1 - this.dimAmount;
    if (this.nebulaDisc && this.nebulaUniforms) {
      const nebOp = THREE.MathUtils.smoothstep(easeM, 0.08, 0.92) * activeVisibility;
      this.nebulaDisc.visible = nebOp > 0.005;
      this.nebulaUniforms.uTime.value = elapsed;
      this.nebulaUniforms.uOpacity.value = nebOp;
    }

    if (this.shockwaveDisc && this.shockwaveUniforms) {
      if (this.waveAge >= 0) {
        this.waveAge += dt;
        const wp = this.waveAge / this.waveDuration;
        if (wp >= 1) {
          this.waveAge = -1;
          this.shockwaveDisc.visible = false;
        } else {
          this.shockwaveDisc.visible = activeVisibility > 0.05;
          this.shockwaveUniforms.uProgress.value = wp;
          this.shockwaveUniforms.uDir.value = this.waveDir;
          this.shockwaveUniforms.uTime.value = elapsed;
        }
      }
    }

    const solidTreeFactor = 1 - THREE.MathUtils.smoothstep(this.morphValue, 0.03, 0.45);
    this.corePineGroup.visible = solidTreeFactor > 0.02;
    this.corePineGroup.scale.setScalar(Math.max(0.001, solidTreeFactor));

    if (this.trunkGroup) {
      this.trunkGroup.visible = solidTreeFactor > 0.02;
      this.trunkGroup.scale.setScalar(Math.max(0.001, solidTreeFactor));
    }

    this.garlandGroup.visible = solidTreeFactor > 0.02;
    this.garlandGroup.scale.setScalar(Math.max(0.001, solidTreeFactor));

    // Moravian Bethlehem Star descends into the blazing Galactic Pulsar Core in Star-Sea mode!
    const pulseStar = 1 + Math.sin(elapsed * 2.8) * 0.08 * easeM;
    this.starGroup.scale.setScalar((1 + easeM * 0.48) * pulseStar);
    this.starGroup.rotation.y = elapsed * (0.6 + easeM * 0.95);
    this.starHalo.rotation.x = elapsed * (0.72 + easeM * 0.85);
    this.starGroup.position.y =
      THREE.MathUtils.lerp(4.54, GALAXY_CENTER_Y, easeM) + Math.sin(elapsed * 1.65) * 0.05;
    if (this.starCoronaRing && this.starCoronaMat) {
      const coronaOp = THREE.MathUtils.smoothstep(easeM, 0.2, 0.95) * activeVisibility;
      this.starCoronaRing.visible = coronaOp > 0.005;
      this.starCoronaMat.opacity = 0.56 * coronaOp;
      this.starCoronaRing.rotation.x = -elapsed * 1.15;
      this.starCoronaRing.rotation.z = elapsed * 0.72;
    }
    if (this.starFlare) {
      const fScale = THREE.MathUtils.lerp(1.08, 2.85, easeM) * (0.94 + 0.08 * Math.sin(elapsed * 4.0));
      this.starFlare.scale.set(fScale, fScale, 1);
    }

    // Update all 9 museum ornaments — zoom selected ornament to clean mobile/desktop macro showcase!
    this.treePivot.updateMatrixWorld();
    const isPortrait = window.innerHeight > window.innerWidth;
    let portraitScale = 2.35;

    if (isPortrait && inspectCtx?.camera && this.selectedOrnamentIndex >= 0 && !this.tarotModeActive) {
      // Dynamically center the plucked 3D ornament strictly inside the unobstructed sky window
      // between the top bar and the top edge of #ornament-card (works on ALL phone browser heights & zoom levels!)
      const cam = inspectCtx.camera;
      cam.updateMatrixWorld();
      const viewH = Math.max(1, inspectCtx.viewportH || window.innerHeight);
      const clearTop = inspectCtx.clearTopPx ?? 64;
      const clearBottom = inspectCtx.clearBottomPx ?? viewH * 0.44;
      const clearH = Math.max(96, clearBottom - clearTop);
      const centerY = clearTop + clearH * 0.5;
      const ndcY = 1 - (centerY / viewH) * 2;

      const dist = 5.4;
      const halfFovTan = Math.tan(THREE.MathUtils.degToRad(cam.fov * 0.5));
      const visibleWorldH = 2 * dist * halfFovTan;
      const availWorldH = visibleWorldH * (clearH / viewH);
      // Every sculpted ornament spans ~0.48 world units vertically; fill ~66% of the clear sky band!
      portraitScale = THREE.MathUtils.clamp((availWorldH * 0.66) / 0.48, 1.35, 2.45);

      const camLocalY = ndcY * dist * halfFovTan - 0.012 * portraitScale;
      this._desiredWorld.set(0, camLocalY, -dist);
      cam.localToWorld(this._desiredWorld);
    } else {
      // Desktop layout untouched: sits cleanly to the left of the right-side ornament card!
      this._desiredWorld.set(isPortrait ? 0.0 : -1.45, isPortrait ? 3.55 : 2.2, isPortrait ? 5.15 : 3.9);
    }
    this._inspectLocal.copy(this._desiredWorld);
    this.treePivot.worldToLocal(this._inspectLocal);

    const lerpRate = 1 - Math.exp(-6.2 * dt);

    for (let idx = 0; idx < this.ornaments.length; idx++) {
      const o = this.ornaments[idx];
      const isSelected = idx === this.selectedOrnamentIndex && !this.tarotModeActive;
      o.pluckedLerp = THREE.MathUtils.lerp(o.pluckedLerp, isSelected ? 1 : 0, lerpRate);

      // In Tree mode: height-ordered spiral (I highest -> IX lowest);
      // In Star-Sea mode: glide into grand orbiting 9-planet Celestial Constellation Ring!
      this._restingPos.lerpVectors(o.homePos, o.galaxyPos, easeM);
      this._restingPos.y += Math.sin(elapsed * 1.55 + idx * 0.72) * (0.04 + easeM * 0.09);

      o.holder.position.lerpVectors(this._restingPos, this._inspectLocal, o.pluckedLerp);
      // Dissolve selected ornament cleanly when Tarot card opens
      const tarotHide = idx === this.selectedOrnamentIndex && this.tarotModeActive ? 0.001 : 1.0;
      const baseScale = 1.0 + easeM * 0.28;
      const targetScale = THREE.MathUtils.lerp(baseScale, isPortrait ? portraitScale : 2.35, o.pluckedLerp) * tarotHide;
      o.holder.scale.setScalar(
        THREE.MathUtils.lerp(o.holder.scale.x, targetScale, 1 - Math.exp(-8 * dt))
      );

      o.holder.rotation.y = elapsed * (isSelected ? 0.92 : 0.42 + easeM * 0.35) + idx;
      o.orbitalRing.rotation.z = elapsed * (0.85 + easeM * 0.6);
      o.orbitalRing.scale.setScalar(1 + easeM * 0.35);
      o.orbitalRing.visible = !isSelected && !this.tarotModeActive;
    }
  }

  setPixelRatio(dpr) {
    if (this.treeUniforms) this.treeUniforms.uPixelRatio.value = dpr;
    if (this.helixUniforms) this.helixUniforms.uPixelRatio.value = dpr;
  }
}
