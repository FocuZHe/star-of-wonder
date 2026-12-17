import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { TAROT_CARDS } from '../config/tarotCards.js';
import { createCandleFlameMaterial } from './studioEnv.js';
import {
  createGiftTartanTexture,
  createGiftChampagneStripeTexture,
  createGiftStarryWrapTextures,
  createGiftTagTexture,
  createSoftShadowDiscTexture,
} from './materialTextures.js';

const TREE_VERTEX = `
  attribute vec3 aNebulaPos;
  attribute vec3 aColor;
  attribute vec3 aNebulaColor;
  attribute float aSize;
  attribute float aPhase;
  attribute float aHeightNorm;
  attribute float aDelay;

  uniform float uTime;
  uniform float uMorph;
  uniform float uDim;
  uniform float uPixelRatio;
  uniform float uMaxPointSize;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vSpark;

  void main() {
    // Staggered bottom-to-top supernova unwind wave so the tree unravels like living magic!
    float localMorph = smoothstep(aDelay * 0.42, aDelay * 0.42 + 0.58, uMorph);
    float easeM = localMorph * localMorph * (3.0 - 2.0 * localMorph);

    // Sweeping spiral vortex acceleration + radial burst pulse mid-transition
    float burstCurve = sin(localMorph * 3.14159265);
    float swirlAngle = burstCurve * (5.4 + (1.0 - aHeightNorm) * 2.6) + easeM * uTime * 0.14;
    float cs = cos(swirlAngle);
    float sn = sin(swirlAngle);

    vec3 blended = mix(position, aNebulaPos, easeM);
    // Outward vortex wave crest mid-morph
    vec2 horiz = blended.xz;
    float hLen = length(horiz);
    if (hLen > 0.001) {
      blended.xz += (horiz / hLen) * burstCurve * (0.45 + 0.65 * (1.0 - aHeightNorm));
    }
    vec3 finalPos = vec3(
      blended.x * cs - blended.z * sn,
      blended.y + sin(uTime * 1.45 + aPhase) * (0.018 + easeM * 0.16) + burstCurve * 0.25,
      blended.x * sn + blended.z * cs
    );

    vec4 mvPos = modelViewMatrix * vec4(finalPos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float shimmerWave = 0.8 + 0.2 * sin(aHeightNorm * 16.0 - uTime * 2.6);
    float twinkle = (0.62 + 0.38 * sin(uTime * 3.4 + aPhase * 6.2831)) * shimmerWave;
    float sizeFactor = aSize * (1.0 + easeM * 0.52 + burstCurve * 0.62) * twinkle;
    gl_PointSize = clamp(sizeFactor * uPixelRatio * (210.0 / max(-mvPos.z, 1.0)), 1.6, uMaxPointSize);

    vec3 warmGold = vec3(1.0, 0.88, 0.58);
    vec3 baseCol = mix(aColor, aNebulaColor, easeM);
    // Radiant champagne-gold nova flare as particles burst into the Star-Sea galaxy!
    vec3 novaTint = mix(baseCol, warmGold, burstCurve * 0.68);
    vColor = novaTint * (0.88 + twinkle * 0.42 + burstCurve * 0.45) * mix(1.0, 0.42, uDim);
    vAlpha = clamp((0.68 + 0.26 * twinkle + burstCurve * 0.2) * mix(1.0, 0.48, uDim), 0.0, 1.0);
    vSpark = clamp(easeM * 0.75 + burstCurve * 0.65, 0.0, 1.0);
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
    float crossRay = 0.0;
    if (vSpark > 0.01) {
      crossRay = (exp(-abs(uv.x) * 22.0) * exp(-abs(uv.y) * 5.2) +
                  exp(-abs(uv.y) * 22.0) * exp(-abs(uv.x) * 5.2)) * 0.48 * vSpark;
    }
    float a = clamp((tex.a + crossRay) * vAlpha, 0.0, 1.0);
    if (a < 0.025) discard;
    gl_FragColor = vec4(vColor * (tex.rgb + crossRay * 0.65), a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const GALAXY_CENTER_Y = 4.65;

const HELIX_VERTEX = `
  attribute float aT;
  attribute float aStrand;
  attribute float aOffset;
  uniform float uTime;
  uniform float uMorph;
  uniform float uDim;
  uniform float uPixelRatio;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    // Living golden-emerald fairy stardust continuously flowing upward around the Starlit Pine!
    float t = fract(aT + uTime * (0.048 + aStrand * 0.012));
    float yTree = 0.88 + t * 3.45;
    float rTree = (1.46 * pow(max(1.0 - t, 0.0001), 0.86) + 0.08) + aOffset * 0.14;
    float aTree = t * 24.5 + aStrand * 3.14159265 + uTime * 0.22;
    vec3 treePos = vec3(cos(aTree) * rTree, yTree, sin(aTree) * rTree);

    // In Star-Sea mode, streams unfold into two grand luminous tilted cosmic Milky Way rivers!
    float galR = 0.75 + t * 6.8;
    float galAng = aStrand * 3.14159265 + t * 8.2 + uTime * 0.25;
    float gx = cos(galAng) * galR;
    float gz = sin(galAng) * galR;
    float gy = (aOffset * 0.42) * (1.0 - t * 0.4);
    // Tilt galactic river 0.36 rad toward viewer
    float cT = 0.9359;
    float sT = 0.3523;
    vec3 galPos = vec3(gx, 4.65 + gy * cT - gz * sT, gy * sT + gz * cT);

    float easeM = uMorph * uMorph * (3.0 - 2.0 * uMorph);
    vec3 finalPos = mix(treePos, galPos, easeM);

    vec4 mvPos = modelViewMatrix * vec4(finalPos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float endFade = smoothstep(0.0, 0.08, t) * (1.0 - smoothstep(0.90, 1.0, t));
    float pulse = 0.58 + 0.42 * sin(uTime * 5.2 + aT * 42.0 + aStrand * 3.0);
    gl_PointSize = clamp((0.085 + 0.065 * pulse) * (1.0 + easeM * 0.55) * uPixelRatio * (190.0 / max(-mvPos.z, 1.0)), 1.4, 11.5);

    vec3 gold = vec3(0.96, 0.77, 0.34);
    vec3 mint = vec3(0.18, 0.86, 0.62);
    vColor = mix(gold, mint, aStrand * 0.62) * (0.78 + 0.34 * pulse);
    vAlpha = endFade * (0.38 + 0.24 * pulse) * mix(1.0, 0.12, uDim);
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
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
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

/**
 * Multi-tiered Haute-Couture Satin Bow with sculpted double loops, pleated center knot,
 * and twin S-curved cascading ribbon tails draping gracefully onto luxury gift lids.
 */
function createCoutureRibbonBow(materials, scale = 1, primaryMat = null, accentMat = null, withTails = true) {
  const g = new THREE.Group();
  const matMain = primaryMat || materials.brightGoldFoil;
  const matAccent = accentMat || matMain;

  // Lower tier: 4 sweeping sculptural wide satin loops
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.012 * scale, 0),
      new THREE.Vector3(Math.cos(a) * 0.075 * scale, 0.092 * scale, Math.sin(a) * 0.075 * scale),
      new THREE.Vector3(Math.cos(a) * 0.165 * scale, 0.056 * scale, Math.sin(a) * 0.165 * scale),
      new THREE.Vector3(Math.cos(a) * 0.12 * scale, 0.008 * scale, Math.sin(a) * 0.12 * scale),
      new THREE.Vector3(Math.cos(a) * 0.03 * scale, 0.008 * scale, Math.sin(a) * 0.03 * scale),
    ]);
    const geo = new THREE.TubeGeometry(curve, 16, 0.019 * scale, 6, false);
    geo.scale(1, 0.52, 1);
    g.add(new THREE.Mesh(geo, matMain));
  }

  // Upper inner tier: 4 perked couture loops rotated 45° for rich Parisian florist volume
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.022 * scale, 0),
      new THREE.Vector3(Math.cos(a) * 0.048 * scale, 0.105 * scale, Math.sin(a) * 0.048 * scale),
      new THREE.Vector3(Math.cos(a) * 0.102 * scale, 0.075 * scale, Math.sin(a) * 0.102 * scale),
      new THREE.Vector3(Math.cos(a) * 0.032 * scale, 0.018 * scale, Math.sin(a) * 0.032 * scale),
    ]);
    const geo = new THREE.TubeGeometry(curve, 12, 0.014 * scale, 6, false);
    geo.scale(1, 0.58, 1);
    g.add(new THREE.Mesh(geo, matAccent));
  }

  // Twin graceful S-curved cascading ribbon tails resting softly across the lid
  if (withTails) {
    [-1, 1].forEach((side) => {
      const a = side * 0.52 + 0.18;
      const tailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.018 * scale, 0),
        new THREE.Vector3(Math.sin(a) * 0.095 * scale, 0.016 * scale, Math.cos(a) * 0.085 * scale),
        new THREE.Vector3(Math.sin(a + side * 0.25) * 0.165 * scale, 0.006 * scale, Math.cos(a) * 0.15 * scale),
        new THREE.Vector3(Math.sin(a + side * 0.12) * 0.205 * scale, -0.018 * scale, Math.cos(a) * 0.185 * scale),
      ]);
      const tGeo = new THREE.TubeGeometry(tailCurve, 12, 0.0145 * scale, 5, false);
      tGeo.scale(1, 0.32, 1);
      g.add(new THREE.Mesh(tGeo, matMain));
    });
  }

  // Sculpted pinched silk center knot + tiny gold pinhead highlight
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.035 * scale, 10, 8), matMain);
  knot.scale.set(1.12, 0.78, 1.12);
  knot.position.y = 0.026 * scale;
  g.add(knot);

  return g;
}

/**
 * Merges static child meshes inside a standalone group (positioned at origin) by material & shadow flags,
 * slashing hundreds of intricate micro-part draw calls down to ~1 per material with zero visual loss!
 */
function batchStaticGiftGroup(rootGroup) {
  rootGroup.updateMatrixWorld(true);
  const buckets = new Map();

  rootGroup.traverse((child) => {
    if (!child.isMesh || !child.geometry || !child.material) return;
    const key = `${child.material.uuid}|${child.castShadow ? 1 : 0}|${child.receiveShadow ? 1 : 0}|${child.renderOrder}`;
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = {
        material: child.material,
        castShadow: child.castShadow,
        receiveShadow: child.receiveShadow,
        renderOrder: child.renderOrder,
        geos: [],
      };
      buckets.set(key, bucket);
    }

    let g = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry.clone();
    g.applyMatrix4(child.matrixWorld);

    // Strip any non-standard attributes & ensure position + normal + uv exist uniformly for mergeGeometries
    for (const attrName of Object.keys(g.attributes)) {
      if (attrName !== 'position' && attrName !== 'normal' && attrName !== 'uv') {
        g.deleteAttribute(attrName);
      }
    }
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) {
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    }
    bucket.geos.push(g);
  });

  const batched = new THREE.Group();
  buckets.forEach(({ material, castShadow, receiveShadow, renderOrder, geos }) => {
    if (geos.length === 0) return;
    const merged = mergeGeometries(geos, false);
    geos.forEach((g) => g.dispose());
    if (!merged) return;
    const mesh = new THREE.Mesh(merged, material);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    mesh.renderOrder = renderOrder;
    batched.add(mesh);
  });

  return batched;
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

    this.spinAngle = 0;
    this.spinVelocity = 0.16;
    this.targetFocusAngle = null;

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

    // Tiny brass pearl beading encircling the upper tree pedestal rim (batched into 1 InstancedMesh draw call!)
    const beadGeo = new THREE.SphereGeometry(0.016, 8, 8);
    const rimBeads = new THREE.InstancedMesh(beadGeo, m.brightGoldFoil, 36);
    const beadDummy = new THREE.Object3D();
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      beadDummy.position.set(Math.cos(a) * 1.0, 0.22, Math.sin(a) * 1.0);
      beadDummy.updateMatrix();
      rimBeads.setMatrixAt(i, beadDummy.matrix);
    }
    rimBeads.instanceMatrix.needsUpdate = true;
    this.baseGroup.add(rimBeads);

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

    // 2. SEVEN (7) Haute-Couture Sculpted Heirloom Christmas Gifts around outer marble dais (r = 1.47..1.52)
    //    Strictly confined to radial [1.22..1.76] and vertical top <= 0.66 << lowest pine needle droop (0.83)!
    //    All static sub-parts are batched per material via mergeGeometries for silky mobile 60fps performance!
    this.giftMeshes = [];
    const giftsRaw = new THREE.Group();

    const tartanMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: createGiftTartanTexture(),
      roughness: 0.64,
      metalness: 0.08,
      sheen: 0.65,
      sheenRoughness: 0.55,
      sheenColor: new THREE.Color(0xe6c37a),
      envMapIntensity: 0.85,
    });
    const champagneStripeMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: createGiftChampagneStripeTexture(),
      roughness: 0.36,
      metalness: 0.22,
      clearcoat: 0.38,
      clearcoatRoughness: 0.24,
      envMapIntensity: 1.15,
    });
    const starryTex = createGiftStarryWrapTextures();
    const starryWrapMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: starryTex.map,
      roughnessMap: starryTex.roughnessMap,
      roughness: 0.62,
      metalness: 0.28,
      clearcoat: 0.32,
      clearcoatRoughness: 0.22,
      envMapIntensity: 1.25,
    });
    const giftTagMat = new THREE.MeshStandardMaterial({
      map: createGiftTagTexture(),
      roughness: 0.54,
      metalness: 0.06,
      side: THREE.DoubleSide,
    });
    const giftShadowMat = new THREE.MeshBasicMaterial({
      map: createSoftShadowDiscTexture(),
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
    });

    const addGiftContactShadow = (x, z, sx, sz, rotY = 0) => {
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), giftShadowMat);
      sh.rotation.x = -Math.PI / 2;
      sh.rotation.z = -rotY;
      sh.position.set(x, 0.1116, z);
      sh.renderOrder = 1;
      giftsRaw.add(sh);
    };

    const addGiftTag = (parent, x, y, z, rx, ry, rz, scale = 1) => {
      const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.115 * scale, 0.058 * scale), giftTagMat);
      tag.position.set(x, y, z);
      tag.rotation.set(rx, ry, rz);
      parent.add(tag);
    };

    const addWaxSeal = (parent, x, y, z, scale = 1) => {
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.028 * scale, 0.032 * scale, 0.009 * scale, 14),
        m.burgundyEnamel
      );
      disc.position.set(x, y, z);
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.011 * scale, 0), m.brightGoldFoil);
      star.scale.set(1, 0.36, 1);
      star.position.set(x, y + 0.006 * scale, z);
      parent.add(disc, star);
    };

    // Gift 1 (Front-Left Hero): Imperial Emerald Damask & Gold Filigree Keepsake Treasure Chest
    const cofferGift = new THREE.Group();
    cofferGift.position.set(-0.88, 0.11, 1.22); // r = 1.50
    cofferGift.rotation.y = 0.56;
    addGiftContactShadow(-0.88, 1.22, 0.56, 0.45, 0.56);
    const cfPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.425, 0.022, 0.325), m.burnishedGold);
    cfPlinth.position.y = 0.034;
    const cfBody = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.215, 0.305), m.emeraldVelvet);
    cfBody.position.y = 0.15;
    cfBody.castShadow = true;
    // Four vertical brushed-gold corner pilasters framing the velvet coffer
    [[-0.204, -0.151], [0.204, -0.151], [-0.204, 0.151], [0.204, 0.151]].forEach(([cx, cz]) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.222, 0.022), m.burnishedGold);
      post.position.set(cx, 0.15, cz);
      cofferGift.add(post);
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), m.brightGoldFoil);
      foot.position.set(cx * 0.84, 0.021, cz * 0.8);
      cofferGift.add(foot);
    });
    const cfTrim = new THREE.Mesh(new THREE.BoxGeometry(0.438, 0.02, 0.332), m.brightGoldFoil);
    cfTrim.position.y = 0.262;
    const cfLid = new THREE.Mesh(new THREE.BoxGeometry(0.434, 0.056, 0.328), m.burgundyEnamel);
    cfLid.position.y = 0.298;
    cfLid.castShadow = true;
    const cfLidCrown = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.02, 0.255), m.emeraldVelvet);
    cfLidCrown.position.y = 0.333;
    const cfLidBeadFrame = new THREE.Mesh(new THREE.BoxGeometry(0.376, 0.012, 0.27), m.brightGoldFoil);
    cfLidBeadFrame.position.y = 0.329;
    // Front gilded keyhole escutcheon plate with faceted emerald cabochon & micro-studs along cornice
    const cfPlate = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.058, 0.014), m.brightGoldFoil);
    cfPlate.position.set(0, 0.254, 0.163);
    const cfClasp = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), m.emeraldCrystal);
    cfClasp.position.set(0, 0.254, 0.174);
    for (let s = -3; s <= 3; s++) {
      if (s === 0) continue;
      const stud = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 6, 6), m.brightGoldFoil);
      stud.position.set(s * 0.058, 0.264, 0.168);
      cofferGift.add(stud);
    }
    const cfBow = createCoutureRibbonBow(m, 0.84, m.brightGoldFoil, m.burnishedGold, true);
    cfBow.position.y = 0.343;
    // Tiny ruby holly-berry pin nestled in the center of the gold bow
    for (let b = 0; b < 3; b++) {
      const berry = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 6), m.burgundyEnamel);
      berry.position.set(Math.cos(b * 2.1) * 0.014, 0.372, Math.sin(b * 2.1) * 0.014 + 0.018);
      cofferGift.add(berry);
    }
    cofferGift.add(cfPlinth, cfBody, cfTrim, cfLid, cfLidBeadFrame, cfLidCrown, cfPlate, cfClasp, cfBow);
    giftsRaw.add(cofferGift);

    // Gift 2 (Front-Right Hero): Parisian Stacked Twin Couture Hatboxes (Ivory-Gold Stripes + Burgundy Velvet!)
    const hatStack = new THREE.Group();
    hatStack.position.set(0.94, 0.11, 1.15); // r = 1.49
    hatStack.rotation.y = -0.38;
    addGiftContactShadow(0.94, 1.15, 0.56, 0.56, 0);
    const hb1 = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.228, 0.225, 28), champagneStripeMat);
    hb1.position.y = 0.1125;
    hb1.castShadow = true;
    const hb1FootRim = new THREE.Mesh(new THREE.TorusGeometry(0.228, 0.009, 8, 28), m.burnishedGold);
    hb1FootRim.rotation.x = Math.PI / 2;
    hb1FootRim.position.y = 0.01;
    // Burgundy satin waist band cinched with a sculpted gold oval brooch clasp at front
    const hb1Waist = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.044, 28), m.burgundyVelvet);
    hb1Waist.position.y = 0.112;
    const hb1Buckle = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.007, 8, 16), m.brightGoldFoil);
    hb1Buckle.position.set(0, 0.112, 0.233);
    const hb1BroochGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.015, 0), m.emeraldCrystal);
    hb1BroochGem.position.set(0, 0.112, 0.236);
    const hb1Lid = new THREE.Mesh(new THREE.CylinderGeometry(0.242, 0.244, 0.054, 28), m.burgundyVelvet);
    hb1Lid.position.y = 0.236;
    hb1Lid.castShadow = true;
    const hb1RimBot = new THREE.Mesh(new THREE.TorusGeometry(0.244, 0.008, 8, 28), m.brightGoldFoil);
    hb1RimBot.rotation.x = Math.PI / 2;
    hb1RimBot.position.y = 0.21;
    const hb1RimTop = new THREE.Mesh(new THREE.TorusGeometry(0.242, 0.007, 8, 28), m.brightGoldFoil);
    hb1RimTop.rotation.x = Math.PI / 2;
    hb1RimTop.position.y = 0.262;
    // Miniature parchment "Noël" gift tag hanging gracefully over the lower hatbox rim
    addGiftTag(hatStack, -0.145, 0.266, 0.125, -Math.PI / 2 + 0.16, 0.34, 0.24, 0.92);

    // Stacked upper miniature royal-burgundy round hatbox
    const hb2 = new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.15, 0.152, 24), m.burgundyVelvet);
    hb2.position.set(0.025, 0.338, -0.02);
    hb2.castShadow = true;
    const hb2GoldBand = new THREE.Mesh(new THREE.CylinderGeometry(0.152, 0.152, 0.022, 24), m.brightGoldFoil);
    hb2GoldBand.position.set(0.025, 0.338, -0.02);
    const hb2Lid = new THREE.Mesh(new THREE.CylinderGeometry(0.162, 0.164, 0.04, 24), m.emeraldVelvet);
    hb2Lid.position.set(0.025, 0.422, -0.02);
    const hb2LidRim = new THREE.Mesh(new THREE.TorusGeometry(0.163, 0.007, 8, 24), m.brightGoldFoil);
    hb2LidRim.rotation.x = Math.PI / 2;
    hb2LidRim.position.set(0.025, 0.442, -0.02);
    const hbBow = createCoutureRibbonBow(m, 0.72, m.brightGoldFoil, m.burgundyEnamel, true);
    hbBow.position.set(0.025, 0.442, -0.02);
    hatStack.add(
      hb1, hb1FootRim, hb1Waist, hb1Buckle, hb1BroochGem, hb1Lid, hb1RimBot, hb1RimTop,
      hb2, hb2GoldBand, hb2Lid, hb2LidRim, hbBow
    );
    giftsRaw.add(hatStack);

    // Gift 3 (Front-Center Hero): Royal Christmas Tartan Couture Parcel with Double-Faced Ribbon, Wax Seal & Mini Bell!
    const frontParcel = new THREE.Group();
    frontParcel.position.set(0.04, 0.11, 1.5); // r = 1.50
    frontParcel.rotation.y = -0.14;
    addGiftContactShadow(0.04, 1.5, 0.49, 0.42, -0.14);
    const fpBody = new THREE.Mesh(new THREE.BoxGeometry(0.355, 0.2, 0.285), tartanMat);
    fpBody.position.y = 0.1;
    fpBody.castShadow = true;
    const fpLid = new THREE.Mesh(new THREE.BoxGeometry(0.382, 0.046, 0.312), tartanMat);
    fpLid.position.y = 0.194;
    fpLid.castShadow = true;
    const fpLidTrim = new THREE.Mesh(new THREE.BoxGeometry(0.386, 0.009, 0.316), m.brightGoldFoil);
    fpLidTrim.position.y = 0.171;
    // Double-faced luxury ribbon: wide burgundy velvet backed by gleaming gold-foil piping strips!
    const fpGoldUnderA = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.222, 0.056), m.brightGoldFoil);
    fpGoldUnderA.position.y = 0.109;
    const fpGoldUnderB = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.222, 0.32), m.brightGoldFoil);
    fpGoldUnderB.position.y = 0.109;
    const fpRibA = new THREE.Mesh(new THREE.BoxGeometry(0.394, 0.225, 0.042), m.burgundyVelvet);
    fpRibA.position.y = 0.109;
    const fpRibB = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.225, 0.324), m.burgundyVelvet);
    fpRibB.position.y = 0.109;
    const fpBow = createCoutureRibbonBow(m, 0.82, m.burgundyEnamel, m.brightGoldFoil, true);
    fpBow.position.y = 0.221;
    // Miniature golden jingle bell + embossed crimson wax seal + angled "Noël" parchment tag!
    const miniBell = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), m.brightGoldFoil);
    miniBell.position.set(-0.045, 0.236, 0.052);
    const miniBellBand = new THREE.Mesh(new THREE.TorusGeometry(0.0225, 0.0035, 6, 14), m.burnishedGold);
    miniBellBand.position.set(-0.045, 0.236, 0.052);
    addWaxSeal(frontParcel, 0.108, 0.222, 0.088, 1.0);
    addGiftTag(frontParcel, -0.102, 0.22, 0.088, -Math.PI / 2, 0, -0.26, 0.94);
    frontParcel.add(fpBody, fpLid, fpLidTrim, fpGoldUnderA, fpGoldUnderB, fpRibA, fpRibB, fpBow, miniBell, miniBellBand);
    giftsRaw.add(frontParcel);

    // Gift 4 (Left Flank): Tall Starlit Midnight Constellation Keepsake Box on Brushed-Brass Plinth
    const starGift = new THREE.Group();
    starGift.position.set(-1.48, 0.11, 0.14); // r = 1.49
    starGift.rotation.y = 0.28;
    addGiftContactShadow(-1.48, 0.14, 0.44, 0.44, 0.28);
    const sgPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.315, 0.026, 0.315), m.burnishedGold);
    sgPlinth.position.y = 0.013;
    const sgBody = new THREE.Mesh(new THREE.BoxGeometry(0.288, 0.3, 0.288), starryWrapMat);
    sgBody.position.y = 0.175;
    sgBody.castShadow = true;
    const sgLid = new THREE.Mesh(new THREE.BoxGeometry(0.316, 0.05, 0.316), m.burnishedGold);
    sgLid.position.y = 0.328;
    sgLid.castShadow = true;
    const sgLidTop = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.014, 0.27), starryWrapMat);
    sgLidTop.position.y = 0.356;
    const sgRibA = new THREE.Mesh(new THREE.BoxGeometry(0.322, 0.34, 0.036), m.brightGoldFoil);
    sgRibA.position.y = 0.19;
    const sgRibB = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.34, 0.322), m.brightGoldFoil);
    sgRibB.position.y = 0.19;
    const sgBow = createCoutureRibbonBow(m, 0.78, m.brightGoldFoil, m.burnishedGold, true);
    sgBow.position.y = 0.364;
    const sgGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.02, 0), m.emeraldCrystal);
    sgGem.position.y = 0.398;
    starGift.add(sgPlinth, sgBody, sgLid, sgLidTop, sgRibA, sgRibB, sgBow, sgGem);
    giftsRaw.add(starGift);

    // Gift 5 (Right Flank): Architectural Hexagonal Royal Burgundy Velvet Jewel Box with Gold Ribs!
    const hexGift = new THREE.Group();
    hexGift.position.set(1.48, 0.11, 0.1); // r = 1.48
    hexGift.rotation.y = -0.35;
    addGiftContactShadow(1.48, 0.1, 0.54, 0.54, -0.35);
    const hxBody = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.222, 0.225, 6), m.burgundyVelvet);
    hxBody.position.y = 0.1125;
    hxBody.castShadow = true;
    const hxBaseCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.228, 0.234, 0.02, 6), m.burnishedGold);
    hxBaseCollar.position.y = 0.01;
    const hxLid = new THREE.Mesh(new THREE.CylinderGeometry(0.236, 0.24, 0.048, 6), m.burgundyEnamel);
    hxLid.position.y = 0.235;
    hxLid.castShadow = true;
    const hxLidRim = new THREE.Mesh(new THREE.CylinderGeometry(0.243, 0.243, 0.012, 6), m.brightGoldFoil);
    hxLidRim.position.y = 0.211;
    // 6 sleek brushed-gold vertical corner ribs along the hexagonal edges
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
      const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.23, 6), m.brightGoldFoil);
      rib.position.set(Math.cos(a) * 0.218, 0.115, Math.sin(a) * 0.218);
      hexGift.add(rib);
    }
    const hxBow = createCoutureRibbonBow(m, 0.78, m.brightGoldFoil, m.burnishedGold, true);
    hxBow.position.y = 0.26;
    const hxFinial = new THREE.Mesh(new THREE.OctahedronGeometry(0.024, 0), m.emeraldCrystal);
    hxFinial.position.y = 0.296;
    hexGift.add(hxBody, hxBaseCollar, hxLid, hxLidRim, hxBow, hxFinial);
    giftsRaw.add(hexGift);

    // Gift 6 (Back-Left): Artfully Stacked Twin Emerald Damask & Ivory-Gold Striped Parcels!
    const twinStack = new THREE.Group();
    twinStack.position.set(-0.96, 0.11, -1.14); // r = 1.49
    twinStack.rotation.y = 0.52;
    addGiftContactShadow(-0.96, -1.14, 0.5, 0.45, 0.52);
    const tsBot = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.195, 0.305), m.emeraldVelvet);
    tsBot.position.y = 0.0975;
    tsBot.castShadow = true;
    const tsBotLid = new THREE.Mesh(new THREE.BoxGeometry(0.376, 0.042, 0.33), m.emeraldVelvet);
    tsBotLid.position.y = 0.19;
    const tsBotPiping = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.009, 0.334), m.brightGoldFoil);
    tsBotPiping.position.y = 0.169;
    const tsBotRibA = new THREE.Mesh(new THREE.BoxGeometry(0.384, 0.214, 0.036), m.brightGoldFoil);
    tsBotRibA.position.y = 0.106;
    const tsBotRibB = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.214, 0.338), m.brightGoldFoil);
    tsBotRibB.position.y = 0.106;
    // Petite rotated upper parcel in Champagne-Gold Striped Silk!
    const tsTopGroup = new THREE.Group();
    tsTopGroup.position.set(0.015, 0.214, -0.01);
    tsTopGroup.rotation.y = 0.46;
    const tsTop = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.132, 0.195), champagneStripeMat);
    tsTop.position.y = 0.066;
    tsTop.castShadow = true;
    const tsTopLid = new THREE.Mesh(new THREE.BoxGeometry(0.238, 0.032, 0.212), m.burgundyEnamel);
    tsTopLid.position.y = 0.128;
    const tsTopRibA = new THREE.Mesh(new THREE.BoxGeometry(0.242, 0.146, 0.028), m.burgundyVelvet);
    tsTopRibA.position.y = 0.072;
    const tsTopRibB = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.146, 0.216), m.burgundyVelvet);
    tsTopRibB.position.y = 0.072;
    const tsBow = createCoutureRibbonBow(m, 0.64, m.brightGoldFoil, m.burgundyEnamel, true);
    tsBow.position.y = 0.146;
    addWaxSeal(tsTopGroup, 0.065, 0.146, 0.055, 0.78);
    tsTopGroup.add(tsTop, tsTopLid, tsTopRibA, tsTopRibB, tsBow);
    twinStack.add(tsBot, tsBotLid, tsBotPiping, tsBotRibA, tsBotRibB, tsTopGroup);
    giftsRaw.add(twinStack);

    // Gift 7 (Back-Right): Lacquered Burgundy Enamel & Brushed-Brass Heritage Travel Trunk Parcel!
    const trunkGift = new THREE.Group();
    trunkGift.position.set(0.98, 0.11, -1.1); // r = 1.47
    trunkGift.rotation.y = -0.38;
    addGiftContactShadow(0.98, -1.1, 0.5, 0.4, -0.38);
    const tkBody = new THREE.Mesh(new THREE.BoxGeometry(0.355, 0.23, 0.265), m.burgundyEnamel);
    tkBody.position.y = 0.115;
    tkBody.castShadow = true;
    const tkLid = new THREE.Mesh(new THREE.BoxGeometry(0.376, 0.048, 0.286), m.burgundyEnamel);
    tkLid.position.y = 0.22;
    const tkRim = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.011, 0.29), m.brightGoldFoil);
    tkRim.position.y = 0.195;
    // Twin brushed-brass heritage trunk straps wrapping over the sides & lid
    [-0.095, 0.095].forEach((sx) => {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.252, 0.294), m.burnishedGold);
      strap.position.set(sx, 0.124, 0);
      trunkGift.add(strap);
      const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.034, 0.014), m.brightGoldFoil);
      clasp.position.set(sx, 0.195, 0.148);
      trunkGift.add(clasp);
    });
    // 8 gilded brass protective corner caps
    [[-0.176, -0.131], [0.176, -0.131], [-0.176, 0.131], [0.176, 0.131]].forEach(([cx, cz]) => {
      [0.018, 0.236].forEach((cy) => {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.028, 0.028), m.brightGoldFoil);
        cap.position.set(cx, cy, cz);
        trunkGift.add(cap);
      });
    });
    const tkBow = createCoutureRibbonBow(m, 0.76, m.brightGoldFoil, m.burnishedGold, true);
    tkBow.position.y = 0.247;
    addGiftTag(trunkGift, 0.0, 0.248, 0.088, -Math.PI / 2, 0, 0.18, 0.88);
    trunkGift.add(tkBody, tkLid, tkRim, tkBow);
    giftsRaw.add(trunkGift);

    // Batch all 7 hyper-detailed luxury gifts into ~10 merged GPU buffers for effortless mobile 60fps!
    const batchedGifts = batchStaticGiftGroup(giftsRaw);
    this.baseGroup.add(batchedGifts);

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
    //    In Star-Sea Galaxy mode, they rise to y = 2.45 and open into a dramatic 3D Celestial Gyroscope!
    this.armillaryRings = [];
    [
      { r: 2.14, tube: 0.015, y: 0.24, tiltX: 0.09, tiltZ: 0.05, galTiltX: 0.56, galTiltZ: 0.22, speed: 0.2 },
      { r: 2.28, tube: 0.013, y: 0.31, tiltX: -0.11, tiltZ: 0.07, galTiltX: -0.48, galTiltZ: 0.62, speed: -0.28 },
      { r: 2.42, tube: 0.01, y: 0.16, tiltX: 0.04, tiltZ: -0.04, galTiltX: 0.34, galTiltZ: -0.58, speed: 0.14 },
    ].forEach((spec, idx) => {
      const holder = new THREE.Group();
      holder.position.y = spec.y;
      holder.rotation.x = spec.tiltX;
      holder.rotation.z = spec.tiltZ;

      const torus = new THREE.Mesh(
        new THREE.TorusGeometry(spec.r, spec.tube, 12, 112),
        idx === 1 ? m.brightGoldFoil : m.burnishedGold
      );
      torus.rotation.x = Math.PI / 2;
      holder.add(torus);

      const emeraldBeads = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.036, 0), m.emeraldCrystal, 5);
      const goldBeads = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.022, 0), m.brightGoldFoil, 5);
      const bDummy = new THREE.Object3D();
      let eIdx = 0;
      let gIdx = 0;
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        bDummy.position.set(Math.cos(a) * spec.r, 0, Math.sin(a) * spec.r);
        bDummy.updateMatrix();
        if (k % 2 === 0) emeraldBeads.setMatrixAt(eIdx++, bDummy.matrix);
        else goldBeads.setMatrixAt(gIdx++, bDummy.matrix);
      }
      emeraldBeads.instanceMatrix.needsUpdate = true;
      goldBeads.instanceMatrix.needsUpdate = true;
      holder.add(emeraldBeads, goldBeads);

      this.baseGroup.add(holder);
      this.armillaryRings.push({ holder, ...spec });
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

    // 7 Elevated Sculpted Pine Tiers starting cleanly at y = 1.24 (lowest needle y >= 0.83 >> gifts <= 0.65!)
    const tiers = 7;
    const icicleGeo = new THREE.ConeGeometry(0.012, 0.088, 5);
    const icicleMesh = new THREE.InstancedMesh(icicleGeo, this.materials.clearCrystal, 30);
    const icDummy = new THREE.Object3D();
    let icIdx = 0;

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
          icDummy.position.set(Math.cos(a) * r * 0.92, y - h * 0.45, Math.sin(a) * r * 0.92);
          icDummy.rotation.set(Math.PI, 0, 0);
          icDummy.updateMatrix();
          icicleMesh.setMatrixAt(icIdx++, icDummy.matrix);
        }
      }
    }
    icicleMesh.instanceMatrix.needsUpdate = true;
    this.corePineGroup.add(icicleMesh);
    this.treePivot.add(this.corePineGroup);
  }

  _buildParticleTree(glowTexture) {
    const count = this.profile.isMobile
      ? this.profile.treeParticles
      : Math.round(this.profile.treeParticles * 1.2);
    const treePositions = new Float32Array(count * 3);
    const nebulaPositions = new Float32Array(count * 3);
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

    // Rich cosmic Star-Sea palette: bright gold core -> glowing emerald/aqua spiral arms -> sapphire/ruby rim!
    const galCoreCol = new THREE.Color(0xfff0c2);
    const galGoldArm = new THREE.Color(0xf6c968);
    const galEmeraldArm = new THREE.Color(0x28ebb0);
    const galSapphireArm = new THREE.Color(0x66c6ff);
    const galRoseArm = new THREE.Color(0xef6c8c);

    const treeHeight = 3.48;
    const baseRadius = 1.38;
    const tiers = 8;

    // Tilt 3D cosmic spiral galaxy toward the viewer (0.36 rad X, -0.14 rad Z) so arms read dramatically!
    const tiltX = 0.36;
    const tiltZ = -0.14;
    const cosX = Math.cos(tiltX);
    const sinX = Math.sin(tiltX);
    const cosZ = Math.cos(tiltZ);
    const sinZ = Math.sin(tiltZ);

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

      // 4-Arm Logarithmic Sculpted 3D Cosmic Spiral Galaxy with dense glowing pulsar core & outer stardust halo!
      let gx;
      let gy;
      let gz;
      let nCol;
      const galRoll = Math.random();
      if (galRoll < 0.16) {
        // Luminous dense galactic nucleus around the Moravian Pulsar Core
        const cr = Math.pow(Math.random(), 1.6) * 1.45;
        const th = Math.random() * Math.PI * 2;
        const ph = Math.acos(2 * Math.random() - 1);
        gx = cr * Math.sin(ph) * Math.cos(th);
        gy = cr * Math.cos(ph) * 0.52;
        gz = cr * Math.sin(ph) * Math.sin(th);
        nCol = galCoreCol.clone().lerp(galGoldArm, cr / 1.45);
      } else if (galRoll < 0.86) {
        // 4 Sweeping Logarithmic Spiral Milky Way Arms
        const arm = i % 4;
        const armT = Math.pow(Math.random(), 0.68); // 0..1 along arm
        const galR = 0.95 + armT * 6.45;
        const spread = (Math.random() - 0.5) * (0.34 + armT * 0.72);
        const galAngle = (arm * Math.PI * 2) / 4 + Math.log(galR + 0.4) * 2.55 + spread;
        const thickness = (Math.random() - 0.5) * (0.95 * Math.exp(-armT * 1.35) + 0.18);
        gx = Math.cos(galAngle) * galR;
        gy = thickness;
        gz = Math.sin(galAngle) * galR;
        if (arm % 2 === 0) {
          nCol = galGoldArm.clone().lerp(galEmeraldArm, armT * 0.85);
        } else {
          nCol = galCoreCol.clone().lerp(arm === 1 ? galSapphireArm : galRoseArm, 0.25 + armT * 0.7);
        }
      } else {
        // Wide enveloping cosmic stardust halo sphere
        const hr = 2.6 + Math.random() * 5.6;
        const th = Math.random() * Math.PI * 2;
        const ph = Math.acos(2 * Math.random() - 1);
        gx = hr * Math.sin(ph) * Math.cos(th);
        gy = hr * Math.cos(ph) * 0.68;
        gz = hr * Math.sin(ph) * Math.sin(th);
        nCol = Math.random() < 0.55 ? galCoreCol : galEmeraldArm;
      }

      // Apply scenic 3D galaxy tilt toward camera + lift to elevated GALAXY_CENTER_Y (4.65)
      const y1 = gy * cosX - gz * sinX;
      const z1 = gy * sinX + gz * cosX;
      const x2 = gx * cosZ - y1 * sinZ;
      const y2 = gx * sinZ + y1 * cosZ;
      nebulaPositions[i * 3] = x2;
      nebulaPositions[i * 3 + 1] = Math.max(0.75, GALAXY_CENTER_Y + y2);
      nebulaPositions[i * 3 + 2] = z1 - 0.2;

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
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, this.profile.maxDpr) },
      uMaxPointSize: { value: this.profile.isMobile ? 20.0 : 28.0 },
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
    this.treePivot.add(this.particleTree);
  }

  _buildFlowingStardustHelix() {
    const count = this.profile.tier === 'low' ? 900 : 1800;
    const dummyPos = new Float32Array(count * 3);
    const aT = new Float32Array(count);
    const aStrand = new Float32Array(count);
    const aOffset = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      aT[i] = Math.random();
      aStrand[i] = i % 2;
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
    this.treePivot.add(this.flowingHelix);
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
    const garlandPearls = new THREE.InstancedMesh(pearlGeo, this.materials.brightGoldFoil, 52);
    const pDummy = new THREE.Object3D();
    for (let i = 0; i < 52; i++) {
      const t = i / 52;
      const y = 0.96 + t * 3.32;
      const r = 1.4 * Math.pow(1 - t, 0.85) + 0.07;
      const a = t * Math.PI * 7.4;
      pDummy.position.set(Math.cos(a) * r, y - 0.015, Math.sin(a) * r);
      pDummy.updateMatrix();
      garlandPearls.setMatrixAt(i, pDummy.matrix);
    }
    garlandPearls.instanceMatrix.needsUpdate = true;
    this.garlandGroup.add(garlandPearls);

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

    this.starHalo = haloRing;
    this.starFlare = flare;
    this.starGroup.add(crystalCenter, haloRing, flare, this.starCoronaRing);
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

      // Orbiting Cosmic Constellation Ring Position when in Star-Sea Galaxy mode!
      const galOrbitAngle = (idx / 9) * Math.PI * 2 + Math.PI / 2;
      const galOrbitR = 3.05;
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

  getOrnamentMeshes() {
    return this.ornaments.map((o) => o.hitMesh);
  }

  setScattered(scattered) {
    this.isScattered = Boolean(scattered);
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

    // Act III Sequential Sanctuary Awakening: 4 Victorian lanterns rise & ignite smoothly one by one around the dais!
    if (this.outerLanterns) {
      const u = THREE.MathUtils.clamp(enterProgress, 0, 1);
      this.outerLanterns.forEach((lt, idx) => {
        const startU = 0.46 + idx * 0.068;
        const p = THREE.MathUtils.smoothstep(u, startU, startU + 0.28);
        if (p <= 0.005) {
          lt.visible = false;
          lt.scale.setScalar(0.001);
          return;
        }
        lt.visible = true;
        // Silky cubic ease-out rise with whisper-gentle elastic settle!
        const easeOut = 1 - Math.pow(1 - p, 3);
        const subtlePop = 1 + Math.sin(p * Math.PI) * 0.042;
        lt.scale.setScalar(Math.max(0.001, easeOut * subtlePop));
        lt.position.y = -0.2 * (1 - easeOut);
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
    this.treePivot.rotation.y = this.spinAngle;

    this.treeUniforms.uTime.value = elapsed;
    this.treeUniforms.uMorph.value = this.morphValue;
    if (this.helixUniforms) {
      this.helixUniforms.uTime.value = elapsed;
      this.helixUniforms.uMorph.value = this.morphValue;
      this.helixUniforms.uDim.value = this.dimAmount;
    }

    // Armillary Rings soar UP to elevated GALAXY_CENTER_Y (4.65) and unfold into the original 3D Celestial Gyroscope!
    const liftEase = THREE.MathUtils.smoothstep(this.morphValue, 0.0, 0.62);
    this.armillaryRings.forEach((rObj, idx) => {
      rObj.holder.rotation.y = elapsed * (rObj.speed * (1 + easeM * 1.4));
      rObj.holder.position.y = THREE.MathUtils.lerp(rObj.y, GALAXY_CENTER_Y, liftEase);
      rObj.holder.rotation.x = THREE.MathUtils.lerp(rObj.tiltX, rObj.galTiltX, easeM);
      rObj.holder.rotation.z = THREE.MathUtils.lerp(rObj.tiltZ, rObj.galTiltZ, easeM);
      rObj.holder.scale.setScalar(1 + easeM * (0.68 + idx * 0.18));
    });

    const solidTreeFactor = 1 - THREE.MathUtils.smoothstep(this.morphValue, 0.03, 0.45);
    this.corePineGroup.visible = solidTreeFactor > 0.02;
    this.corePineGroup.scale.setScalar(Math.max(0.001, solidTreeFactor));

    if (this.trunkGroup) {
      this.trunkGroup.visible = solidTreeFactor > 0.02;
      this.trunkGroup.scale.setScalar(Math.max(0.001, solidTreeFactor));
    }

    this.garlandGroup.visible = solidTreeFactor > 0.02;
    this.garlandGroup.scale.setScalar(Math.max(0.001, solidTreeFactor));

    // Moravian Bethlehem Star glows at the elevated Galactic Pulsar Core in Star-Sea mode!
    const pulseStar = 1 + Math.sin(elapsed * 2.8) * 0.08 * easeM;
    this.starGroup.scale.setScalar((1 + easeM * 0.48) * pulseStar);
    this.starGroup.rotation.y = elapsed * (0.6 + easeM * 0.95);
    this.starHalo.rotation.x = elapsed * (0.72 + easeM * 0.85);
    this.starGroup.position.y =
      THREE.MathUtils.lerp(4.54, GALAXY_CENTER_Y, easeM) + Math.sin(elapsed * 1.65) * 0.05;
    if (this.starCoronaRing && this.starCoronaMat) {
      const coronaOp = THREE.MathUtils.smoothstep(easeM, 0.2, 0.95) * (1 - this.dimAmount);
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
