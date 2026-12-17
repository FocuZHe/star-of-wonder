import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createCandleFlameMaterial } from './studioEnv.js';
import {
  createCompassDialTexture,
  createGiftChampagneStripeTexture,
  createGiftStarryWrapTextures,
  createGiftTagTexture,
  createGiftTartanTexture,
  createStudyTabletopTextures,
  createVelvetMatTexture,
  createVintageBookCoverTexture,
} from './materialTextures.js';

const DOME_GLASS_VERTEX = `
  varying vec3 vWorldPos;
  varying vec3 vDomeCenter;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vDomeCenter = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const DOME_GLASS_FRAGMENT = `
  uniform float uOpacity;
  uniform float uTime;
  uniform float uPortalFlash;
  varying vec3 vWorldPos;
  varying vec3 vDomeCenter;

  float ditherNoise(vec2 p) {
    return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
  }

  void main() {
    if (uOpacity <= 0.004) discard;
    // Exact per-pixel analytical sphere normal & view direction (eliminates triangle Mach-band faceting!)
    vec3 N = normalize(vWorldPos - vDomeCenter);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float ndv = clamp(dot(N, V), 0.0, 1.0);

    // Sub-pixel analytical rim feathering removes the abrupt alpha cliff along the outermost glass silhouette
    float edgeAA = smoothstep(0.0, 0.085, ndv);

    // 1. Crisp crystal Fresnel rim refraction + optical lead-crystal wall thickness band (center stays 99% clear!)
    float invNdv = clamp(1.0 - ndv, 0.0001, 1.0);
    float fresnel = pow(invNdv, 4.0) * edgeAA;
    float innerRim = pow(invNdv, 2.6) * 0.03 * edgeAA;
    float wtTerm = (ndv - 0.16) / 0.075;
    float wallThickness = exp(-(wtTerm * wtTerm)) * 0.14;

    // 2. Crisp curved optical skylight reflection crescent on upper-left & delicate emerald right rim glint
    vec3 R = reflect(-V, N);
    vec3 keyLightDir = normalize(vec3(-0.62, 0.74, 0.34));
    vec3 secLightDir = normalize(vec3(0.72, 0.34, 0.48));

    float mainSpec = pow(max(dot(R, keyLightDir), 0.0001), 86.0) * edgeAA;
    float crescentGlow = smoothstep(0.86, 0.985, dot(R, normalize(vec3(-0.58, 0.72, 0.42)))) * 0.14 * edgeAA;
    float rightGlint = pow(max(dot(R, secLightDir), 0.0001), 44.0) * 0.3 * edgeAA;

    // Warm tabletop candlelight bounce along the lower curved glass wall
    float candleBounce = smoothstep(0.0, 0.72, -N.y + 0.34) * fresnel * (0.38 + 0.05 * sin(uTime * 3.4));

    // Razor-thin champagne-gold iridescent optical glint strictly along grazing edge (ZERO milky haze!)
    float portalRim = pow(invNdv, 4.6) * uPortalFlash * 0.46 * edgeAA;

    vec3 iceTint = vec3(0.88, 0.98, 0.97);
    vec3 champagneTint = vec3(1.0, 0.93, 0.76);
    vec3 emeraldTint = vec3(0.28, 0.9, 0.74);

    vec3 col = mix(iceTint, champagneTint, clamp(mainSpec + candleBounce * 0.75 + uPortalFlash * 0.55, 0.0, 1.0));
    col = mix(col, emeraldTint, clamp(rightGlint * 0.35 + portalRim * 0.32, 0.0, 1.0));

    float alpha = (
      0.008 * edgeAA +
      innerRim +
      wallThickness +
      fresnel * 0.36 +
      crescentGlow +
      mainSpec * 0.7 +
      rightGlint * 0.24 +
      candleBounce * 0.22 +
      portalRim
    );

    // 1-LSB screen-space dithering eliminates translucent glass contour banding on OLED screens
    float d = (ditherNoise(gl_FragCoord.xy) - 0.5) / 255.0;
    gl_FragColor = vec4(max(col + d, 0.0), clamp(alpha + d * 0.5, 0.0, 0.76) * uOpacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function createNameplateTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, 512, 128);
  g.addColorStop(0, '#cf9e46');
  g.addColorStop(0.32, '#fff0c0');
  g.addColorStop(0.58, '#e3b359');
  g.addColorStop(1, '#c3913a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = 'rgba(42, 26, 8, 0.68)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 492, 108);
  ctx.strokeStyle = 'rgba(255, 248, 224, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(16, 16, 480, 96);

  [[28, 28], [484, 28], [28, 100], [484, 100]].forEach(([rx, ry]) => {
    ctx.fillStyle = '#5c3c12';
    ctx.beginPath();
    ctx.arc(rx, ry, 5, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = '#261705';
  ctx.font = '700 34px "Cinzel", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('STAR OF WONDER', 256, 51);

  ctx.font = '600 16px "Cinzel", Georgia, serif';
  ctx.fillStyle = 'rgba(38, 23, 5, 0.85)';
  ctx.fillText('✦  CHRISTMAS EVE · MMXXVI  ✦', 256, 92);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createContactShadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 24, 128, 128, 126);
  g.addColorStop(0.0, 'rgba(0, 0, 0, 0.88)');
  g.addColorStop(0.48, 'rgba(0, 0, 0, 0.62)');
  g.addColorStop(0.76, 'rgba(0, 0, 0, 0.24)');
  g.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createBokehTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  g.addColorStop(0.0, 'rgba(255, 244, 210, 0.85)');
  g.addColorStop(0.52, 'rgba(255, 212, 132, 0.42)');
  g.addColorStop(0.84, 'rgba(255, 196, 108, 0.14)');
  g.addColorStop(1.0, 'rgba(255, 196, 108, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createEnvelopeTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 340;
  const ctx = c.getContext('2d');

  // Heavy warm cotton-rag cream parchment gradient
  const g = ctx.createLinearGradient(0, 0, 512, 340);
  g.addColorStop(0, '#f8eed8');
  g.addColorStop(0.52, '#ecd9b5');
  g.addColorStop(1, '#dac194');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 340);

  // Subtle tactile cotton paper fiber speckle
  for (let i = 0; i < 1600; i++) {
    const px = (i * 97 + 13) % 512;
    const py = (i * 61 + 29) % 340;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 252, 244, 0.22)' : 'rgba(122, 88, 42, 0.07)';
    ctx.fillRect(px, py, 2, 1);
  }

  // Double hand-ruled gilded inner frame with corner dots
  ctx.strokeStyle = 'rgba(182, 134, 48, 0.72)';
  ctx.lineWidth = 3.5;
  ctx.strokeRect(16, 16, 480, 308);
  ctx.strokeStyle = 'rgba(182, 134, 48, 0.36)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(24, 24, 464, 292);

  // Soft diagonal pocket fold shadows underneath the 3D top flap
  ctx.strokeStyle = 'rgba(104, 74, 36, 0.36)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(18, 322);
  ctx.lineTo(206, 168);
  ctx.moveTo(494, 322);
  ctx.lineTo(306, 168);
  ctx.stroke();

  // Miniature vintage corner postage vignette (top-right)
  ctx.save();
  ctx.translate(432, 58);
  ctx.strokeStyle = 'rgba(138, 34, 48, 0.56)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([3, 3]);
  ctx.strokeRect(-26, -22, 52, 44);
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(138, 34, 48, 0.14)';
  ctx.fillRect(-20, -16, 40, 32);
  ctx.fillStyle = 'rgba(138, 34, 48, 0.65)';
  ctx.font = '700 13px "Cinzel", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('✦ 25', 0, 1);
  ctx.restore();

  // Editorial calligraphy script on lower envelope face (facing viewer)
  ctx.fillStyle = 'rgba(84, 54, 20, 0.78)';
  ctx.font = 'italic 600 31px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Star of Wonder', 256, 250);

  ctx.fillStyle = 'rgba(128, 90, 36, 0.66)';
  ctx.font = '600 13px "Cinzel", Georgia, serif';
  ctx.fillText('✦  NOËL · MMXXVI  ✦', 256, 286);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Merges static prop meshes inside a standalone group by material & shadow/order flags so
 * museum-grade multi-part props render in ~14 draw calls total for butter-smooth mobile 60fps!
 */
function batchStaticPropsGroup(rootGroup) {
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

    const g = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry.clone();
    g.applyMatrix4(child.matrixWorld);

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

/**
 * Multi-tiered Haute-Couture Satin Bow with double sweeping loops, pleated knot,
 * and twin S-curved cascading ribbon tails resting softly across gift lids.
 */
function createCoutureBow(m, scale = 1, primaryMat = null, accentMat = null, withTails = true) {
  const g = new THREE.Group();
  const matMain = primaryMat || m.brightGoldFoil;
  const matAccent = accentMat || matMain;

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.014 * scale, 0),
      new THREE.Vector3(Math.cos(a) * 0.08 * scale, 0.098 * scale, Math.sin(a) * 0.08 * scale),
      new THREE.Vector3(Math.cos(a) * 0.17 * scale, 0.058 * scale, Math.sin(a) * 0.17 * scale),
      new THREE.Vector3(Math.cos(a) * 0.125 * scale, 0.01 * scale, Math.sin(a) * 0.125 * scale),
      new THREE.Vector3(Math.cos(a) * 0.03 * scale, 0.01 * scale, Math.sin(a) * 0.03 * scale),
    ]);
    const geo = new THREE.TubeGeometry(curve, 14, 0.02 * scale, 6, false);
    geo.scale(1, 0.52, 1);
    g.add(new THREE.Mesh(geo, matMain));
  }

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.024 * scale, 0),
      new THREE.Vector3(Math.cos(a) * 0.052 * scale, 0.112 * scale, Math.sin(a) * 0.052 * scale),
      new THREE.Vector3(Math.cos(a) * 0.106 * scale, 0.078 * scale, Math.sin(a) * 0.106 * scale),
      new THREE.Vector3(Math.cos(a) * 0.032 * scale, 0.018 * scale, Math.sin(a) * 0.032 * scale),
    ]);
    const geo = new THREE.TubeGeometry(curve, 12, 0.0145 * scale, 6, false);
    geo.scale(1, 0.58, 1);
    g.add(new THREE.Mesh(geo, matAccent));
  }

  if (withTails) {
    [-1, 1].forEach((side) => {
      const a = side * 0.5 + 0.16;
      const tailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.018 * scale, 0),
        new THREE.Vector3(Math.sin(a) * 0.095 * scale, 0.016 * scale, Math.cos(a) * 0.088 * scale),
        new THREE.Vector3(Math.sin(a + side * 0.24) * 0.175 * scale, 0.006 * scale, Math.cos(a) * 0.155 * scale),
        new THREE.Vector3(Math.sin(a + side * 0.12) * 0.215 * scale, -0.014 * scale, Math.cos(a) * 0.195 * scale),
      ]);
      const tGeo = new THREE.TubeGeometry(tailCurve, 12, 0.015 * scale, 5, false);
      tGeo.scale(1, 0.34, 1);
      g.add(new THREE.Mesh(tGeo, matMain));
    });
  }

  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.037 * scale, 10, 8), matMain);
  knot.scale.set(1.12, 0.78, 1.12);
  knot.position.y = 0.028 * scale;
  g.add(knot);
  return g;
}

/**
 * Sculpted Scalloped 3D Holly Leaf Geometry with subtle organic arched curvature
 */
function createHollyLeafGeometry(scale = 1) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(0.052 * scale, 0.035 * scale, 0.088 * scale, 0.026 * scale);
  s.quadraticCurveTo(0.068 * scale, 0.082 * scale, 0.118 * scale, 0.112 * scale);
  s.quadraticCurveTo(0.07 * scale, 0.145 * scale, 0.094 * scale, 0.2 * scale);
  s.quadraticCurveTo(0.036 * scale, 0.215 * scale, 0, 0.26 * scale);
  s.quadraticCurveTo(-0.036 * scale, 0.215 * scale, -0.094 * scale, 0.2 * scale);
  s.quadraticCurveTo(-0.07 * scale, 0.145 * scale, -0.118 * scale, 0.112 * scale);
  s.quadraticCurveTo(-0.068 * scale, 0.082 * scale, -0.088 * scale, 0.026 * scale);
  s.quadraticCurveTo(-0.052 * scale, 0.035 * scale, 0, 0);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.008 * scale,
    bevelEnabled: true,
    bevelSize: 0.003 * scale,
    bevelThickness: 0.003 * scale,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);

  // Subtle botanical mid-arch & lateral V-cup so each glossy leaf catches warm candlelight!
  const pos = geo.attributes.position;
  const maxLen = 0.26 * scale;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = THREE.MathUtils.clamp(-z / maxLen, 0, 1);
    const arch = Math.sin(t * Math.PI) * 0.022 * scale;
    const cup = Math.abs(x) * 0.14;
    pos.setY(i, y + arch + cup);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Feathery Branching Evergreen Pine-Needle Shoot Cluster (single merged geometry for InstancedMesh!)
 */
function createPineShootGeometry() {
  const parts = [];
  const twig = new THREE.CylinderGeometry(0.009, 0.014, 0.44, 5);
  twig.rotateX(Math.PI / 2);
  twig.translate(0, 0.015, -0.22);
  parts.push(twig.toNonIndexed());

  for (let i = 0; i < 14; i++) {
    const t = i / 13;
    const zPos = -0.04 - t * 0.38;
    const side = i % 2 === 0 ? 1 : -1;
    const len = (0.16 - t * 0.055) * (0.9 + (i % 3) * 0.08);
    const needle = new THREE.ConeGeometry(0.014, len, 4);
    needle.rotateX(-Math.PI / 2 + 0.16);
    needle.rotateY(side * (0.58 + (i % 3) * 0.1));
    needle.translate(side * 0.022, 0.024 + (i % 2) * 0.008, zPos);
    parts.push(needle.toNonIndexed());
  }

  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged;
}

/**
 * Sculpted Multi-Scale Frosted Alpine Pinecone (woody core + 4 concentric overlapping scale rings!)
 */
function createAlpinePinecone(scale, woodMat, frostMat) {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), woodMat);
  core.scale.set(0.86, 1.32, 0.86);
  core.position.y = 0.11;
  g.add(core);

  const scaleGeo = new THREE.SphereGeometry(0.036, 6, 5);
  scaleGeo.scale(0.72, 1.15, 0.34);

  const tiers = [
    { y: 0.048, r: 0.072, n: 6, tilt: 1.05, sc: 0.92 },
    { y: 0.095, r: 0.086, n: 8, tilt: 0.92, sc: 1.05 },
    { y: 0.145, r: 0.074, n: 7, tilt: 0.72, sc: 0.94 },
    { y: 0.188, r: 0.048, n: 5, tilt: 0.48, sc: 0.76 },
  ];
  tiers.forEach((tier, tIdx) => {
    for (let i = 0; i < tier.n; i++) {
      const a = (i / tier.n) * Math.PI * 2 + tIdx * 0.45;
      const petal = new THREE.Mesh(scaleGeo, woodMat);
      petal.position.set(Math.cos(a) * tier.r, tier.y, Math.sin(a) * tier.r);
      petal.rotation.order = 'YXZ';
      petal.rotation.y = -a + Math.PI / 2;
      petal.rotation.x = tier.tilt;
      petal.scale.setScalar(tier.sc);
      g.add(petal);

      // Subtle frosted champagne snow-dust bead on outer scale tips
      if ((i + tIdx) % 2 === 0 && tIdx >= 1) {
        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.012, 5, 5), frostMat);
        tip.position.set(Math.cos(a) * (tier.r + 0.022), tier.y + 0.008, Math.sin(a) * (tier.r + 0.022));
        g.add(tip);
      }
    }
  });

  // Resting naturally on its side on the desk/mat
  g.rotation.z = Math.PI * 0.46;
  g.scale.setScalar(scale);
  return g;
}

/**
 * Heirloom Baroque Footed Brass Taper Candlestick with Beaded Drip-Pan Bobèche,
 * Spiral-Fluted Ivory Beeswax Taper, Organic Melted Wax Drips & Charred Curved Wick.
 * Returns { group, flameLocalPos } so static geometry merges cleanly while the flame stays live!
 */
function createBaroqueCandlestick(heightScale, m) {
  const g = new THREE.Group();

  // 4 miniature sculpted brass bun feet supporting the plinth
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 8), m.antiqueBrass);
    foot.scale.set(1.15, 0.72, 1.15);
    foot.position.set(Math.cos(a) * 0.255, 0.028, Math.sin(a) * 0.255);
    g.add(foot);
  }

  // Ornate multi-knop Baroque baluster shaft & concave drip-pan bobèche
  const pts = [
    new THREE.Vector2(0.0, 0.045),
    new THREE.Vector2(0.325, 0.045),
    new THREE.Vector2(0.335, 0.075),
    new THREE.Vector2(0.295, 0.115),
    new THREE.Vector2(0.245, 0.145),
    new THREE.Vector2(0.165, 0.22),
    new THREE.Vector2(0.088, 0.34),
    new THREE.Vector2(0.142, 0.44),
    new THREE.Vector2(0.115, 0.51),
    new THREE.Vector2(0.068, 0.68),
    new THREE.Vector2(0.118, 0.8),
    new THREE.Vector2(0.078, 0.89),
    new THREE.Vector2(0.105, 0.96),
    new THREE.Vector2(0.255, 1.045), // wide scalloped wax drip-pan bobèche
    new THREE.Vector2(0.268, 1.078),
    new THREE.Vector2(0.235, 1.092),
    new THREE.Vector2(0.145, 1.055), // concave saucer interior
    new THREE.Vector2(0.125, 1.155), // tulip socket lip
    new THREE.Vector2(0.098, 1.16),
    new THREE.Vector2(0.086, 1.06),
  ];
  const holder = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), m.burnishedGold);
  holder.castShadow = true;
  g.add(holder);

  // Decorative bright-gold collar & beaded rings on base and bobèche drip-pan
  const baseBeadGeo = new THREE.SphereGeometry(0.017, 7, 7);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const b1 = new THREE.Mesh(baseBeadGeo, m.brightGoldFoil);
    b1.position.set(Math.cos(a) * 0.312, 0.095, Math.sin(a) * 0.312);
    g.add(b1);

    const b2 = new THREE.Mesh(baseBeadGeo, m.brightGoldFoil);
    b2.scale.setScalar(0.86);
    b2.position.set(Math.cos(a) * 0.255, 1.084, Math.sin(a) * 0.255);
    g.add(b2);
  }

  const knopRing = new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.014, 8, 24), m.brightGoldFoil);
  knopRing.rotation.x = Math.PI / 2;
  knopRing.position.y = 0.445;
  g.add(knopRing);

  // Tapered ivory beeswax candle with sculpted concave melted-wax top rim
  const waxH = 0.92 * heightScale;
  const waxBaseY = 1.12;
  const waxTopY = waxBaseY + waxH;
  const taper = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.084, waxH, 18), m.ivoryWax);
  taper.position.y = waxBaseY + waxH * 0.5;
  taper.castShadow = true;
  g.add(taper);

  // Softly rolled melted wax crown rim & 4 asymmetric wax teardrop drips clinging down the taper
  const meltedRim = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.016, 8, 18), m.ivoryWax);
  meltedRim.rotation.x = Math.PI / 2;
  meltedRim.position.y = waxTopY - 0.006;
  g.add(meltedRim);

  [
    { a: 0.4, len: 0.16, r: 0.014 },
    { a: 1.85, len: 0.24, r: 0.015 },
    { a: 3.3, len: 0.12, r: 0.013 },
    { a: 4.9, len: 0.19, r: 0.014 },
  ].forEach(({ a, len, r }) => {
    const dripH = Math.min(len, waxH * 0.45);
    const drip = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r, dripH, 7), m.ivoryWax);
    drip.position.set(Math.cos(a) * 0.067, waxTopY - dripH * 0.52, Math.sin(a) * 0.067);
    const bead = new THREE.Mesh(new THREE.SphereGeometry(r * 1.18, 7, 7), m.ivoryWax);
    bead.position.set(Math.cos(a) * 0.068, waxTopY - dripH, Math.sin(a) * 0.068);
    g.add(drip, bead);
  });

  // Charred curved wick emerging from melted wax crater
  const wickCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, waxTopY - 0.01, 0),
    new THREE.Vector3(0.005, waxTopY + 0.032, 0.002),
    new THREE.Vector3(0.012, waxTopY + 0.065, -0.004),
  ]);
  const wick = new THREE.Mesh(new THREE.TubeGeometry(wickCurve, 6, 0.0065, 5, false), m.obsidianRecess);
  g.add(wick);

  return { group: g, flameLocalY: waxTopY + 0.175 };
}

/**
 * Museum-Grade Openwork Filigree Brass Hurricane Votive Lantern with 4 Ball Feet,
 * 8 Gothic-Arched Pilasters, Frosted Backlit Amber Hurricane Chimney, Melted Wax Pool & Wick.
 */
function createFiligreeHurricaneVotive(m, hurricaneGlassMat) {
  const g = new THREE.Group();

  // 4 sculpted brass ball feet lifting the lantern off the walnut tabletop
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), m.antiqueBrass);
    foot.scale.set(1.1, 0.76, 1.1);
    foot.position.set(Math.cos(a) * 0.28, 0.03, Math.sin(a) * 0.28);
    g.add(foot);
  }

  // Stepped circular gallery plinth base
  const basePts = [
    new THREE.Vector2(0.0, 0.048),
    new THREE.Vector2(0.34, 0.048),
    new THREE.Vector2(0.352, 0.075),
    new THREE.Vector2(0.328, 0.112),
    new THREE.Vector2(0.285, 0.125),
    new THREE.Vector2(0.0, 0.11),
  ];
  const plinth = new THREE.Mesh(new THREE.LatheGeometry(basePts, 28), m.burnishedGold);
  plinth.castShadow = true;
  g.add(plinth);

  // Openwork Baroque filigree cage: 8 slender turned brass pilasters + pointed arch tracery + beaded crown
  const cageR = 0.308;
  const colBot = 0.108;
  const colTop = 0.495;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const cx = Math.cos(a) * cageR;
    const cz = Math.sin(a) * cageR;

    const pilaster = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, colTop - colBot, 8), m.burnishedGold);
    pilaster.position.set(cx, (colBot + colTop) * 0.5, cz);
    pilaster.castShadow = true;
    g.add(pilaster);

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), m.brightGoldFoil);
    finial.position.set(cx, colTop + 0.024, cz);
    g.add(finial);

    // Delicate arched filigree rib connecting adjacent pilasters
    const aNext = ((i + 1) / 8) * Math.PI * 2;
    const aMid = (a + aNext) * 0.5;
    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * cageR, colTop - 0.11, Math.sin(a) * cageR),
      new THREE.Vector3(Math.cos(aMid) * (cageR + 0.008), colTop - 0.025, Math.sin(aMid) * (cageR + 0.008)),
      new THREE.Vector3(Math.cos(aNext) * cageR, colTop - 0.11, Math.sin(aNext) * cageR),
    ]);
    const arch = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 10, 0.009, 6, false), m.brightGoldFoil);
    g.add(arch);
  }

  // Lower & upper crown rings framing the filigree cage
  const botRing = new THREE.Mesh(new THREE.TorusGeometry(cageR + 0.006, 0.016, 8, 32), m.brightGoldFoil);
  botRing.rotation.x = Math.PI / 2;
  botRing.position.y = colBot + 0.01;
  const topRing = new THREE.Mesh(new THREE.TorusGeometry(cageR + 0.004, 0.017, 10, 32), m.brightGoldFoil);
  topRing.rotation.x = Math.PI / 2;
  topRing.position.y = colTop;
  g.add(botRing, topRing);

  // Sculpted ivory pillar wax inside with concave melted crater rim & wax drips
  const waxPts = [
    new THREE.Vector2(0.0, 0.115),
    new THREE.Vector2(0.215, 0.115),
    new THREE.Vector2(0.212, 0.37),
    new THREE.Vector2(0.195, 0.415),
    new THREE.Vector2(0.155, 0.405),
    new THREE.Vector2(0.085, 0.365),
    new THREE.Vector2(0.0, 0.36),
  ];
  const wax = new THREE.Mesh(new THREE.LatheGeometry(waxPts, 24), m.ivoryWax);
  g.add(wax);

  // Subtle curved charred wick
  const wickCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.36, 0),
    new THREE.Vector3(0.006, 0.405, 0.004),
    new THREE.Vector3(0.014, 0.44, -0.004),
  ]);
  const wick = new THREE.Mesh(new THREE.TubeGeometry(wickCurve, 6, 0.007, 5, false), m.obsidianRecess);
  g.add(wick);

  // Translucent backlit frosted-amber tulip hurricane glass chimney (zero transmission -> mobile 60fps!)
  const glassPts = [
    new THREE.Vector2(0.258, 0.115),
    new THREE.Vector2(0.264, 0.28),
    new THREE.Vector2(0.278, 0.44),
    new THREE.Vector2(0.302, 0.555),
    new THREE.Vector2(0.292, 0.562),
  ];
  const chimney = new THREE.Mesh(new THREE.LatheGeometry(glassPts, 28), hurricaneGlassMat);
  chimney.renderOrder = 6;
  g.add(chimney);

  return { group: g, flameLocalY: 0.565 };
}

/**
 * Heirloom Engraved Victorian Sleigh Bell resting naturally on the walnut desk with
 * recessed dark acoustic cross-slits, gold-bezeled sound holes, ornate crown bail &
 * a sculpted burgundy-velvet ribbon bow with S-curved tails draping onto the desk!
 */
function createEngravedSleighBell(m) {
  const root = new THREE.Group();
  const bellTilt = new THREE.Group();
  const R = 0.212;
  bellTilt.position.y = R - 0.004;
  bellTilt.rotation.set(0.36, -0.42, 0.28);

  // Baroque acorn-contoured sleigh bell body
  const pts = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    const phi = t * Math.PI;
    const rad = Math.max(0.003, Math.sin(phi) * R * (0.98 + 0.04 * Math.sin(phi * 2)));
    const y = -Math.cos(phi) * R * 1.03;
    pts.push(new THREE.Vector2(rad, y));
  }
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), m.brightGoldFoil);
  body.castShadow = true;
  bellTilt.add(body);

  // Twin recessed antique-brass equatorial filigree collars + 16 micro-rivets
  [-0.018, 0.018].forEach((ey) => {
    const band = new THREE.Mesh(new THREE.TorusGeometry(R * 0.998, 0.011, 8, 28), m.burnishedGold);
    band.rotation.x = Math.PI / 2;
    band.position.y = ey;
    bellTilt.add(band);
  });
  const rivetGeo = new THREE.SphereGeometry(0.011, 6, 6);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const rv = new THREE.Mesh(rivetGeo, m.antiqueBrass);
    rv.position.set(Math.cos(a) * (R * 1.01), 0, Math.sin(a) * (R * 1.01));
    bellTilt.add(rv);
  }

  // Dark acoustic cross-slit grooves & 4 gold-rimmed circular sound holes on lower hemisphere
  [0, Math.PI / 2].forEach((rotY) => {
    const slitArc = new THREE.Mesh(
      new THREE.TorusGeometry(R * 1.002, 0.013, 6, 16, Math.PI * 0.64),
      m.obsidianRecess
    );
    slitArc.rotation.y = rotY;
    slitArc.rotation.z = -Math.PI * 0.82;
    bellTilt.add(slitArc);
  });

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const hx = Math.cos(a) * R * 0.82;
    const hy = -R * 0.56;
    const hz = Math.sin(a) * R * 0.82;
    const hole = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), m.obsidianRecess);
    hole.scale.set(1, 0.55, 1);
    hole.position.set(hx, hy, hz);
    hole.lookAt(hx * 2, hy * 2, hz * 2);
    bellTilt.add(hole);

    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.0085, 7, 16), m.burnishedGold);
    bezel.position.set(hx * 1.015, hy * 1.015, hz * 1.015);
    bezel.lookAt(hx * 2, hy * 2, hz * 2);
    bellTilt.add(bezel);
  }

  // Turned Baroque crown cap & ribbed suspension bail + jump-ring
  const crownCap = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.095, 0.052, 16), m.burnishedGold);
  crownCap.position.y = R * 1.01;
  const bail = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.017, 8, 20), m.brightGoldFoil);
  bail.position.y = R * 1.24;
  const jumpRing = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.011, 7, 16), m.antiqueBrass);
  jumpRing.rotation.y = Math.PI / 2;
  jumpRing.position.set(0.052, R * 1.28, 0);
  bellTilt.add(crownCap, bail, jumpRing);
  root.add(bellTilt);

  // Sculpted wide burgundy-velvet ribbon bow tied tightly to the bail & draping flat onto the walnut wood!
  const bowAnchor = new THREE.Vector3(-0.075, 0.405, 0.085);
  [
    [bowAnchor, new THREE.Vector3(-0.2, 0.47, 0.05), new THREE.Vector3(-0.26, 0.41, 0.14), new THREE.Vector3(-0.15, 0.39, 0.12), bowAnchor],
    [bowAnchor, new THREE.Vector3(-0.04, 0.48, 0.22), new THREE.Vector3(0.05, 0.41, 0.24), new THREE.Vector3(-0.01, 0.39, 0.16), bowAnchor],
  ].forEach((ptsArr) => {
    const loopGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsArr), 16, 0.028, 6, false);
    loopGeo.scale(1, 0.42, 1);
    const mesh = new THREE.Mesh(loopGeo, m.burgundyVelvet);
    mesh.castShadow = true;
    root.add(mesh);
  });

  const ribbonKnot = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), m.burgundyVelvet);
  ribbonKnot.scale.set(1.15, 0.78, 1.15);
  ribbonKnot.position.copy(bowAnchor);
  root.add(ribbonKnot);

  // Two broad, flat-draping burgundy velvet ribbon tails flowing cleanly down & resting flush on the walnut tabletop
  const tail1 = new THREE.CatmullRomCurve3([
    bowAnchor,
    new THREE.Vector3(0.05, 0.24, 0.2),
    new THREE.Vector3(0.19, 0.032, 0.24),
    new THREE.Vector3(0.36, 0.008, 0.19),
    new THREE.Vector3(0.52, 0.007, 0.25),
  ]);
  const tail2 = new THREE.CatmullRomCurve3([
    bowAnchor,
    new THREE.Vector3(-0.17, 0.21, 0.22),
    new THREE.Vector3(-0.24, 0.03, 0.31),
    new THREE.Vector3(-0.14, 0.008, 0.4),
  ]);
  [tail1, tail2].forEach((curve) => {
    const tGeo = new THREE.TubeGeometry(curve, 18, 0.03, 6, false);
    tGeo.scale(1, 0.24, 1);
    root.add(new THREE.Mesh(tGeo, m.burgundyVelvet));
  });

  return root;
}

/**
 * Layered Parisian Wax-Sealed Christmas Letter with Gilt Under-Card, True 3D Folded Flap,
 * Braided Gold Twine Bow & Sculpted Organic Molten Burgundy Wax Seal + Bethlehem Star!
 */
function createLayeredChristmasLetter(m, envMat, parchmentMat) {
  const g = new THREE.Group();

  // Slightly rotated emerald-and-gold invitation under-card peeking softly beneath
  const underCard = new THREE.Group();
  underCard.rotation.y = -0.15;
  underCard.position.set(0.06, 0.008, -0.02);
  const ucBody = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.014, 0.76), m.emeraldVelvet);
  const ucGoldEdge = new THREE.Mesh(new THREE.BoxGeometry(1.158, 0.007, 0.778), m.brightGoldFoil);
  ucGoldEdge.position.y = -0.002;
  underCard.add(ucBody, ucGoldEdge);
  g.add(underCard);

  // Heavy cotton-rag cream parchment envelope body
  const envBody = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.026, 0.8), envMat);
  envBody.position.y = 0.028;
  envBody.castShadow = true;
  envBody.receiveShadow = true;
  g.add(envBody);

  // True 3D sculpted beveled triangular envelope flap folded from back edge (-Z) to center-front (+Z)
  const flapShape = new THREE.Shape();
  flapShape.moveTo(-0.575, 0.382);
  flapShape.lineTo(0.575, 0.382);
  flapShape.lineTo(0.045, -0.025);
  flapShape.quadraticCurveTo(0, -0.055, -0.045, -0.025);
  flapShape.closePath();
  const flapGeo = new THREE.ExtrudeGeometry(flapShape, {
    depth: 0.007,
    bevelEnabled: true,
    bevelSize: 0.005,
    bevelThickness: 0.003,
    bevelSegments: 2,
  });
  flapGeo.rotateX(-Math.PI / 2);
  const flap = new THREE.Mesh(flapGeo, parchmentMat);
  flap.position.y = 0.044;
  flap.castShadow = true;
  g.add(flap);

  // Delicate champagne-gold silk twine wrapped asymmetrically across the left third + tiny corner bow
  const twineX = -0.34;
  const twineWrap = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.036, 0.818), m.brightGoldFoil);
  twineWrap.position.set(twineX, 0.03, 0);
  const twineCross = new THREE.Mesh(new THREE.BoxGeometry(1.216, 0.034, 0.014), m.brightGoldFoil);
  twineCross.position.set(0, 0.029, -0.15);
  const miniKnot = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), m.brightGoldFoil);
  miniKnot.position.set(twineX, 0.058, -0.15);
  g.add(twineWrap, twineCross, miniKnot);

  [-1, 1].forEach((s) => {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.0075, 6, 16), m.brightGoldFoil);
    loop.position.set(twineX + s * 0.042, 0.06, -0.15 + s * 0.018);
    loop.rotation.set(Math.PI / 2 + 0.16, 0.18 * s, 0.4 * s);
    g.add(loop);
  });

  // Organic hand-poured molten burgundy wax seal at flap apex (z = 0.048)
  const waxShape = new THREE.Shape();
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const rad = 0.125 + Math.sin(a * 5 + 0.6) * 0.013 + Math.cos(a * 3 - 0.4) * 0.009;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) waxShape.moveTo(px, py);
    else waxShape.lineTo(px, py);
  }
  const waxPuddleGeo = new THREE.ExtrudeGeometry(waxShape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelSize: 0.01,
    bevelThickness: 0.008,
    bevelSegments: 2,
  });
  waxPuddleGeo.rotateX(-Math.PI / 2);
  const waxPuddle = new THREE.Mesh(waxPuddleGeo, m.burgundyEnamel);
  waxPuddle.position.set(0, 0.052, 0.048);
  waxPuddle.castShadow = true;

  const sealRim = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.014, 8, 22), m.burgundyEnamel);
  sealRim.rotation.x = Math.PI / 2;
  sealRim.position.set(0, 0.072, 0.048);

  // Embossed 8-point gilded Bethlehem star crest inside wax seal
  for (let k = 0; k < 2; k++) {
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), m.brightGoldFoil);
    star.scale.set(k === 0 ? 1.0 : 0.72, 0.22, k === 0 ? 0.34 : 0.72);
    star.rotation.y = k * (Math.PI / 4);
    star.position.set(0, 0.076, 0.048);
    g.add(star);
  }
  const starCross = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), m.brightGoldFoil);
  starCross.scale.set(0.34, 0.22, 1.0);
  starCross.position.set(0, 0.076, 0.048);
  g.add(waxPuddle, sealRim, starCross);

  return g;
}

/**
 * Turned Dark-Mahogany & Solid-Brass Wax Sealing Stamp + Companion Sealing Wax Stick
 */
function createWaxSealStamp(m) {
  const g = new THREE.Group();

  // Beveled octagonal solid-brass stamp die
  const die = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.125, 0.048, 8), m.burnishedGold);
  die.position.y = 0.024;
  die.castShadow = true;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.092, 0.068, 16), m.brightGoldFoil);
  collar.position.y = 0.08;
  const ferruleRing = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.012, 8, 18), m.brightGoldFoil);
  ferruleRing.rotation.x = Math.PI / 2;
  ferruleRing.position.y = 0.114;

  // Glossy hand-turned mahogany finial handle
  const handlePts = [
    new THREE.Vector2(0.045, 0.114),
    new THREE.Vector2(0.036, 0.17),
    new THREE.Vector2(0.068, 0.27),
    new THREE.Vector2(0.086, 0.35),
    new THREE.Vector2(0.072, 0.415),
    new THREE.Vector2(0.032, 0.445),
    new THREE.Vector2(0.0, 0.45),
  ];
  const handle = new THREE.Mesh(new THREE.LatheGeometry(handlePts, 20), m.darkMahogany);
  handle.castShadow = true;

  const topBead = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), m.burgundyEnamel);
  topBead.position.y = 0.458;
  const topRing = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 7, 16), m.brightGoldFoil);
  topRing.rotation.x = Math.PI / 2;
  topRing.position.y = 0.445;

  g.add(die, collar, ferruleRing, handle, topBead, topRing);
  return g;
}

/**
 * Front-Right Parisian Hexagonal Burgundy-Damask & Brass-Claw Keepsake Jewel Casket
 */
function createHexagonalJewelCasket(m) {
  const g = new THREE.Group();

  // 6 brass bun feet raising the casket slightly off the walnut desk
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 8), m.antiqueBrass);
    foot.scale.set(1.1, 0.72, 1.1);
    foot.position.set(Math.cos(a) * 0.305, 0.024, Math.sin(a) * 0.305);
    g.add(foot);
  }

  const basePlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.352, 0.038, 6), m.burnishedGold);
  basePlinth.position.y = 0.056;
  basePlinth.castShadow = true;

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.33, 0.31, 6), m.burgundyVelvet);
  body.position.y = 0.228;
  body.castShadow = true;

  // 6 gleaming brushed-gold vertical corner ribs along hexagonal facets
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.315, 6), m.brightGoldFoil);
    rib.position.set(Math.cos(a) * 0.325, 0.228, Math.sin(a) * 0.325);
    g.add(rib);
  }

  // Stepped domed lacquered burgundy-enamel lid + gilded rim piping
  const lidPiping = new THREE.Mesh(new THREE.CylinderGeometry(0.354, 0.354, 0.016, 6), m.brightGoldFoil);
  lidPiping.position.y = 0.376;
  const lidMain = new THREE.Mesh(new THREE.CylinderGeometry(0.342, 0.35, 0.068, 6), m.burgundyEnamel);
  lidMain.position.y = 0.418;
  lidMain.castShadow = true;
  const lidCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.335, 0.036, 6), m.burgundyEnamel);
  lidCrown.position.y = 0.47;

  // Miniature antique brass keyhole escutcheon plate on front facet (+Z)
  const escutcheon = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.026, 0.012, 8), m.brightGoldFoil);
  escutcheon.rotation.x = Math.PI / 2;
  escutcheon.position.set(0, 0.318, 0.286);
  const keyhole = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.026, 0.014), m.obsidianRecess);
  keyhole.position.set(0, 0.316, 0.29);

  // Haute-couture gold satin bow + faceted emerald brooch
  const bow = createCoutureBow(m, 1.05, m.brightGoldFoil, m.burnishedGold, true);
  bow.position.y = 0.49;
  const brooch = new THREE.Mesh(new THREE.OctahedronGeometry(0.034, 0), m.emeraldCrystal);
  brooch.position.y = 0.538;

  g.add(basePlinth, body, lidPiping, lidMain, lidCrown, escutcheon, keyhole, bow, brooch);
  return g;
}

/**
 * Stacked Twin Gilded Leather-Bound Antique Christmas Volumes with Raised Spine Ribs,
 * Cream Gilded Page Blocks & Cascading Crimson Silk Bookmark Ribbon.
 */
function createVintageBookStack(m, emeraldBookMat, burgundyBookMat, pageMat) {
  const g = new THREE.Group();

  const buildTome = (w, h, d, coverMat, spineRibCount) => {
    const b = new THREE.Group();
    // Recessed gilded cream page block (open edges on ±X and -Z; rounded spine faces +Z toward viewer!)
    const pages = new THREE.Mesh(new THREE.BoxGeometry(w - 0.065, h - 0.044, d - 0.075), pageMat);
    pages.position.set(0, h * 0.5, -0.022);
    b.add(pages);

    // Subtle metallic gold-leaf fore-edge stripe along right (+X) page block
    const giltFront = new THREE.Mesh(new THREE.BoxGeometry(0.008, h - 0.054, d - 0.085), m.burnishedGold);
    giltFront.position.set((w - 0.065) * 0.5 + 0.002, h * 0.5, -0.022);
    b.add(giltFront);

    // Overhanging leather top & bottom boards
    const topBoard = new THREE.Mesh(new THREE.BoxGeometry(w, 0.024, d), coverMat);
    topBoard.position.y = h - 0.012;
    topBoard.castShadow = true;
    topBoard.receiveShadow = true;
    const botBoard = new THREE.Mesh(new THREE.BoxGeometry(w, 0.024, d), coverMat);
    botBoard.position.y = 0.012;
    botBoard.castShadow = true;
    b.add(topBoard, botBoard);

    // Rounded leather spine bulging cleanly along +Z (length w along X)
    const spine = new THREE.Mesh(
      new THREE.CylinderGeometry(h * 0.5, h * 0.5, w, 14, 1, false, -Math.PI / 2, Math.PI),
      coverMat
    );
    spine.rotation.z = Math.PI / 2;
    spine.position.set(0, h * 0.5, d * 0.5 - 0.012);
    b.add(spine);

    // Raised gold-tooled horizontal spine bands hugging the rounded +Z spine bulge
    for (let i = 0; i < spineRibCount; i++) {
      const t = (i + 1) / (spineRibCount + 1);
      const rx = -w * 0.44 + t * w * 0.88;
      const rib = new THREE.Mesh(
        new THREE.TorusGeometry(h * 0.506, 0.012, 6, 14, Math.PI),
        m.brightGoldFoil
      );
      rib.rotation.order = 'YXZ';
      rib.rotation.z = -Math.PI / 2;
      rib.rotation.y = -Math.PI / 2;
      rib.position.set(rx, h * 0.5, d * 0.5 - 0.01);
      b.add(rib);
    }

    // 4 antique brass corner guards on upper board
    [
      [-w * 0.49, -d * 0.49],
      [w * 0.49, -d * 0.49],
      [-w * 0.49, d * 0.49],
      [w * 0.49, d * 0.49],
    ].forEach(([cx, cz]) => {
      const corner = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.032, 0.075), m.burnishedGold);
      corner.position.set(cx, h - 0.012, cz);
      b.add(corner);
    });

    return b;
  };

  // Bottom emerald-leather folio
  const botBook = buildTome(1.62, 0.24, 1.16, emeraldBookMat, 5);
  botBook.rotation.y = 0.22;
  g.add(botBook);

  // Upper imperial-burgundy folio rotated artfully on top
  const topBook = buildTome(1.34, 0.2, 0.96, burgundyBookMat, 4);
  topBook.position.set(0.04, 0.24, 0.02);
  topBook.rotation.y = 0.42;
  g.add(topBook);

  // Draping crimson-velvet silk bookmark ribbon emerging from upper book pages onto walnut desk!
  const markCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.55, 0.34, 0.16),
    new THREE.Vector3(0.76, 0.31, 0.24),
    new THREE.Vector3(0.88, 0.16, 0.32),
    new THREE.Vector3(0.98, 0.016, 0.42),
    new THREE.Vector3(1.16, 0.012, 0.46),
  ]);
  const markGeo = new THREE.TubeGeometry(markCurve, 16, 0.022, 5, false);
  markGeo.scale(1, 0.32, 1);
  g.add(new THREE.Mesh(markGeo, m.burgundyVelvet));

  return g;
}

/**
 * Antique Brass Celestial Pocket Compass with Open Hinged Hunter Lid, Printed Compass Rose Dial,
 * 3D Dual-Pointed Needle, Winding Crown Fob & Glossy Crystal Lens!
 */
function createAntiquePocketCompass(m, dialMat, compassGlassMat) {
  const root = new THREE.Group();
  const R = 0.305;

  // Low sculpted antique-brass rear display cradle so the compass tilts gently toward the viewer with zero floating!
  const cradleFoot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.095, 0.06), m.antiqueBrass);
  cradleFoot.position.set(0, 0.047, -0.22);
  root.add(cradleFoot);

  const g = new THREE.Group();
  g.position.set(0, 0.062, 0);
  g.rotation.x = 0.24; // Gentle editorial reading pitch displaying the ivory compass rose dial clearly!
  root.add(g);

  // Turned solid-brass watch case body & knurled bezel rim
  const caseBody = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 0.94, 0.088, 28), m.burnishedGold);
  caseBody.position.y = 0.044;
  caseBody.castShadow = true;
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(R, 0.02, 10, 32), m.brightGoldFoil);
  bezel.rotation.x = Math.PI / 2;
  bezel.position.y = 0.088;
  g.add(caseBody, bezel);

  // Crisp printed ivory Mariner's Compass Rose Dial
  const dial = new THREE.Mesh(new THREE.CircleGeometry(R * 0.91, 28), dialMat);
  dial.rotation.x = -Math.PI / 2;
  dial.position.y = 0.091;
  g.add(dial);

  // 3D miniature dual-pointed ruby-north / brass-south compass needle + central pivot cap
  const needleN = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.19, 4), m.burgundyEnamel);
  needleN.rotation.x = -Math.PI / 2;
  needleN.rotation.z = -0.35;
  needleN.position.set(0.032, 0.104, -0.086);
  const needleS = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.19, 4), m.antiqueBrass);
  needleS.rotation.x = Math.PI / 2;
  needleS.rotation.z = -0.35;
  needleS.position.set(-0.032, 0.104, 0.086);
  const pivotCap = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), m.brightGoldFoil);
  pivotCap.position.y = 0.106;
  g.add(needleN, needleS, pivotCap);

  // Glossy domed watch crystal lens over the dial (zero transmission!)
  const crystal = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.92, R * 0.92, 0.012, 24), compassGlassMat);
  crystal.position.y = 0.114;
  crystal.renderOrder = 6;
  g.add(crystal);

  // Pocket-watch crown stem & hanging fob bow loop on +X side
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.075, 10), m.burnishedGold);
  stem.rotation.z = Math.PI / 2;
  stem.position.set(R + 0.036, 0.056, 0);
  const crownKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.032, 12), m.brightGoldFoil);
  crownKnob.rotation.z = Math.PI / 2;
  crownKnob.position.set(R + 0.08, 0.056, 0);
  const fobBow = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.014, 8, 22), m.brightGoldFoil);
  fobBow.rotation.x = Math.PI / 2;
  fobBow.position.set(R + 0.145, 0.056, 0);
  g.add(stem, crownKnob, fobBow);

  // Hinged Domed Hunter Lid swung open at 112° behind the compass (-Z edge)
  const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.11, 8), m.antiqueBrass);
  hinge.rotation.z = Math.PI / 2;
  hinge.position.set(0, 0.088, -R - 0.008);
  g.add(hinge);

  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.088, -R - 0.008);
  lidPivot.rotation.x = -1.94; // propped gracefully open!
  const lidDisc = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.98, R * 0.94, 0.026, 28), m.burnishedGold);
  lidDisc.position.set(0, 0.014, R + 0.008);
  lidDisc.castShadow = true;
  const lidInnerRing = new THREE.Mesh(new THREE.TorusGeometry(R * 0.72, 0.01, 7, 24), m.brightGoldFoil);
  lidInnerRing.rotation.x = Math.PI / 2;
  lidInnerRing.position.set(0, 0.002, R + 0.008);
  const lidStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), m.brightGoldFoil);
  lidStar.scale.set(1, 0.18, 1);
  lidStar.position.set(0, 0.002, R + 0.008);
  lidPivot.add(lidDisc, lidInnerRing, lidStar);
  g.add(lidPivot);

  return root;
}

/**
 * Helper to add a leaning cream parchment "Noël ✦" gift tag with brass cord onto tabletop gift parcels
 */
function addTabletopGiftTag(parent, x, y, z, rx, ry, rz, scale, tagMat, goldMat) {
  const tg = new THREE.Group();
  tg.position.set(x, y, z);
  tg.rotation.set(rx, ry, rz);
  tg.scale.setScalar(scale);
  const card = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.012), tagMat);
  const eyelet = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.005, 6, 12), goldMat);
  eyelet.position.set(-0.085, 0, 0.007);
  tg.add(card, eyelet);
  parent.add(tg);
}

/**
 * Heirloom 3D Tabletop Crystal Snowglobe wrapping the LIVE Starlit Pine Tree!
 * Rests solidly on an illuminated hand-rubbed walnut marquetry study desk with
 * an embroidered emerald-velvet coaster mat, grounded contact shadows under every single prop,
 * museum-grade foreground & salon treasures (filigree hurricane votive, layered wax-sealed letter
 * & mahogany seal stamp, engraved sleigh bell with velvet ribbon, hexagonal jewel casket,
 * Baroque candlesticks with melted wax drips, vintage gilded books, antique pocket compass,
 * couture tartan/starry gift boxes & sculpted holly/pine/pinecone garland), and warm salon bokeh.
 */
export class SnowglobeRig {
  constructor(sharedMaterials, sparkleTexture) {
    this.group = new THREE.Group();
    this.sparkleTexture = sparkleTexture;
    this.flameMat = createCandleFlameMaterial();
    this.shadowTex = createContactShadowTexture();

    // Clone only the materials owned by the snowglobe rig so nothing ever mutates TreeWorld!
    this.localMats = {
      darkMahogany: sharedMaterials.darkMahogany.clone(),
      burnishedGold: sharedMaterials.burnishedGold.clone(),
      brightGoldFoil: sharedMaterials.brightGoldFoil.clone(),
      antiqueBrass: sharedMaterials.antiqueBrass.clone(),
      ivoryWax: sharedMaterials.ivoryWax.clone(),
      burgundyVelvet: sharedMaterials.burgundyVelvet.clone(),
      burgundyEnamel: sharedMaterials.burgundyEnamel.clone(),
      emeraldVelvet: sharedMaterials.emeraldVelvet.clone(),
      glossyHollyLeaf: sharedMaterials.glossyHollyLeaf.clone(),
      pineFoliage: sharedMaterials.pineFoliage.clone(),
      emeraldCrystal: sharedMaterials.emeraldCrystal.clone(),
      obsidianRecess: new THREE.MeshStandardMaterial({
        color: 0x160e08,
        roughness: 0.88,
        metalness: 0.12,
      }),
      pineconeWood: new THREE.MeshStandardMaterial({
        color: 0x5c371d,
        roughness: 0.74,
        metalness: 0.04,
      }),
      pineconeFrost: new THREE.MeshStandardMaterial({
        color: 0xd9c7a6,
        roughness: 0.62,
        metalness: 0.08,
      }),
    };
    this.candleHalos = [];
    this.contactShadowMats = [];
    this.bokehSprites = [];
    this.fairyGlowMats = [];
    this.swirlBoost = 0;

    this.domeCenterY = 2.02;
    this.domeRadius = 3.35;

    this._buildCrystalGlassDome();
    this._buildInnerSnowFlurry();
    this._buildCarvedMusicBoxBase();
    this._buildWalnutTabletopSetting();
  }

  addSnowSwirl(impulse = 1.0) {
    this.swirlBoost = THREE.MathUtils.clamp(this.swirlBoost + Math.abs(impulse), 0, 3.2);
  }

  _addContactShadow(parent, x, z, sx, sz, opacity = 0.78, y = -1.734) {
    const mat = new THREE.MeshBasicMaterial({
      map: this.shadowTex,
      transparent: true,
      opacity,
      depthWrite: false,
    });
    this.contactShadowMats.push({ mat, baseOpacity: opacity });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  _buildCrystalGlassDome() {
    const phiMax = Math.acos(-2.44 / this.domeRadius);
    const domeGeo = new THREE.SphereGeometry(this.domeRadius, 112, 84, 0, Math.PI * 2, 0, phiMax);

    this.domeUniforms = {
      uOpacity: { value: 1.0 },
      uTime: { value: 0.0 },
      uPortalFlash: { value: 0.0 },
    };

    this.domeMat = new THREE.ShaderMaterial({
      vertexShader: DOME_GLASS_VERTEX,
      fragmentShader: DOME_GLASS_FRAGMENT,
      uniforms: this.domeUniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
    });

    // Anchor dome pivot at the brass seating collar (y = -0.41) so gentle expansion NEVER drops below the pedestal!
    this.domePivot = new THREE.Group();
    this.domePivot.position.y = -0.41;

    this.domeMesh = new THREE.Mesh(domeGeo, this.domeMat);
    this.domeMesh.position.y = this.domeCenterY - -0.41;
    this.domeMesh.renderOrder = 10;
    this.domePivot.add(this.domeMesh);
    this.group.add(this.domePivot);

    const collarR = Math.sqrt(this.domeRadius * this.domeRadius - 2.44 * 2.44);
    this.seatingRing = new THREE.Mesh(
      new THREE.TorusGeometry(collarR + 0.02, 0.072, 24, 128),
      this.localMats.brightGoldFoil
    );
    this.seatingRing.rotation.x = Math.PI / 2;
    this.seatingRing.position.y = -0.41;
    this.group.add(this.seatingRing);

    // Subtle frosted snow-crystal gasket tucked cleanly inside the glass seating rim
    const frostMat = new THREE.MeshStandardMaterial({
      color: 0xeef7f6,
      roughness: 0.65,
      metalness: 0.05,
      emissive: 0x35504a,
      emissiveIntensity: 0.25,
    });
    this.frostSeal = new THREE.Mesh(new THREE.TorusGeometry(collarR - 0.14, 0.042, 14, 96), frostMat);
    this.frostSeal.rotation.x = Math.PI / 2;
    this.frostSeal.position.y = -0.37;
    this.group.add(this.frostSeal);
  }

  _buildInnerSnowFlurry() {
    const count = 110;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    this.innerSnowData = [];

    const cFrost = new THREE.Color(0xf6fcfd);
    const cGold = new THREE.Color(0xffe7b3);

    for (let i = 0; i < count; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const r = 0.85 + Math.pow(Math.random(), 0.55) * 2.15;

      const x = r * Math.sin(phi) * Math.cos(theta);
      const y = this.domeCenterY + r * Math.cos(phi) * 0.88;
      const z = r * Math.sin(phi) * Math.sin(theta);

      positions[i * 3] = x;
      positions[i * 3 + 1] = THREE.MathUtils.clamp(y, -0.15, this.domeCenterY + 2.85);
      positions[i * 3 + 2] = z;

      const c = Math.random() < 0.7 ? cFrost : cGold;
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;

      this.innerSnowData.push({
        baseR: Math.hypot(x, z),
        angle: Math.atan2(z, x),
        y: positions[i * 3 + 1],
        fallSpeed: 0.16 + Math.random() * 0.24,
        orbitSpeed: (Math.random() < 0.5 ? 1 : -1) * (0.14 + Math.random() * 0.24),
        phase: Math.random() * Math.PI * 2,
      });
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    this.innerSnowMat = new THREE.PointsMaterial({
      map: this.sparkleTexture,
      size: 0.135,
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.innerSnowPoints = new THREE.Points(geo, this.innerSnowMat);
    this.innerSnowPoints.renderOrder = 9;
    this.group.add(this.innerSnowPoints);
  }

  _buildCarvedMusicBoxBase() {
    this.baseGroup = new THREE.Group();
    const m = this.localMats;

    const basePts = [
      new THREE.Vector2(0.0, -1.715),
      new THREE.Vector2(2.76, -1.715),
      new THREE.Vector2(2.8, -1.6),
      new THREE.Vector2(2.68, -1.48),
      new THREE.Vector2(2.42, -1.35),
      new THREE.Vector2(2.26, -1.06),
      new THREE.Vector2(2.28, -0.76),
      new THREE.Vector2(2.46, -0.56),
      new THREE.Vector2(2.42, -0.42),
      new THREE.Vector2(2.08, -0.34),
      new THREE.Vector2(0.0, -0.34),
    ];
    const baseBody = new THREE.Mesh(new THREE.LatheGeometry(basePts, 112), m.darkMahogany);
    baseBody.castShadow = true;
    baseBody.receiveShadow = true;
    this.baseGroup.add(baseBody);

    [
      { r: 2.45, tube: 0.044, y: -0.54, mat: m.burnishedGold },
      { r: 2.29, tube: 0.032, y: -1.02, mat: m.antiqueBrass },
      { r: 2.74, tube: 0.048, y: -1.56, mat: m.burnishedGold },
      { r: 2.81, tube: 0.038, y: -1.685, mat: m.brightGoldFoil },
    ].forEach(({ r, tube, y, mat }) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 16, 112), mat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = y;
      this.baseGroup.add(ring);
    });

    const pearlGeo = new THREE.SphereGeometry(0.042, 10, 10);
    const basePearls = new THREE.InstancedMesh(pearlGeo, m.brightGoldFoil, 40);
    const pearlDummy = new THREE.Object3D();
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      pearlDummy.position.set(Math.cos(a) * 2.48, -0.51, Math.sin(a) * 2.48);
      pearlDummy.updateMatrix();
      basePearls.setMatrixAt(i, pearlDummy.matrix);
    }
    basePearls.instanceMatrix.needsUpdate = true;
    this.baseGroup.add(basePearls);

    const plateTex = createNameplateTexture();
    const plateGeo = new THREE.CylinderGeometry(2.33, 2.34, 0.44, 28, 1, true, -0.36, 0.72);
    const plateMat = new THREE.MeshStandardMaterial({
      map: plateTex,
      metalness: 0.78,
      roughness: 0.28,
      emissive: 0x3a280a,
      emissiveIntensity: 0.35,
      envMapIntensity: 1.25,
    });
    const nameplate = new THREE.Mesh(plateGeo, plateMat);
    nameplate.position.y = -0.96;
    this.baseGroup.add(nameplate);

    // Stationary antique-brass keyhole rosette collar mounted flush on the mahogany side
    const keyEscutcheon = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.165, 0.048, 20), m.antiqueBrass);
    keyEscutcheon.rotation.z = Math.PI / 2;
    keyEscutcheon.rotation.y = -0.15;
    keyEscutcheon.position.set(2.3, -1.04, 0.354);
    const keyEscRim = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.016, 8, 24), m.brightGoldFoil);
    keyEscRim.rotation.y = Math.PI / 2 - 0.15;
    keyEscRim.position.set(2.32, -1.04, 0.357);
    this.baseGroup.add(keyEscutcheon, keyEscRim);

    // Ornate Baroque filigree clockwork winding key
    this.windingKey = new THREE.Group();
    this.windingKey.position.set(2.34, -1.04, 0.36);
    this.windingKey.rotation.y = -0.15;
    const shaftPts = [
      new THREE.Vector2(0.056, -0.04),
      new THREE.Vector2(0.046, 0.1),
      new THREE.Vector2(0.072, 0.18),
      new THREE.Vector2(0.042, 0.25),
      new THREE.Vector2(0.068, 0.35),
      new THREE.Vector2(0.048, 0.44),
      new THREE.Vector2(0.0, 0.51),
    ];
    const shaft = new THREE.Mesh(new THREE.LatheGeometry(shaftPts, 18), m.burnishedGold);
    shaft.rotation.z = -Math.PI / 2;
    const keyFinial = new THREE.Mesh(new THREE.OctahedronGeometry(0.044, 0), m.brightGoldFoil);
    keyFinial.position.set(0.54, 0, 0);
    const earTop = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.032, 10, 26), m.brightGoldFoil);
    earTop.scale.set(1.15, 0.92, 1);
    earTop.position.set(0.41, 0.145, 0);
    const earTopInner = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.016, 8, 18), m.burnishedGold);
    earTopInner.position.set(0.42, 0.135, 0);
    const earBot = earTop.clone();
    earBot.position.y = -0.145;
    const earBotInner = earTopInner.clone();
    earBotInner.position.y = -0.135;
    this.windingKey.add(shaft, keyFinial, earTop, earTopInner, earBot, earBotInner);
    this.baseGroup.add(this.windingKey);

    this.group.add(this.baseGroup);
  }

  _addLiveCandleFlame(wx, wy, wz, coneR = 0.065, coneH = 0.28, haloScale = 0.96, baseOpacity = 0.56) {
    const flame = new THREE.Mesh(new THREE.ConeGeometry(coneR, coneH, 12), this.flameMat);
    flame.position.set(wx, wy, wz);
    this.propsGroup.add(flame);

    const haloMat = new THREE.SpriteMaterial({
      map: this.sparkleTexture,
      color: 0xffc86b,
      transparent: true,
      opacity: baseOpacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(wx, wy + 0.028, wz);
    halo.scale.set(haloScale, haloScale, 1);
    this.propsGroup.add(halo);
    this.candleHalos.push({ mat: haloMat, baseOpacity, flame });
  }

  _buildWalnutTabletopSetting() {
    this.deskGroup = new THREE.Group();
    const m = this.localMats;

    // 1. Illuminated Hand-Rubbed Antique Walnut & Brass Marquetry Study Tabletop (crisp 1:1 desk scale!)
    const { map: deskMap, bumpMap: deskBump } = createStudyTabletopTextures();
    const deskGeo = new THREE.BoxGeometry(28, 0.28, 18.2);
    const deskMat = new THREE.MeshPhysicalMaterial({
      map: deskMap,
      bumpMap: deskBump,
      bumpScale: 0.022,
      color: 0xffffff,
      roughness: 0.34,
      metalness: 0.08,
      clearcoat: 0.62,
      clearcoatRoughness: 0.22,
      envMapIntensity: 0.92,
    });
    const desk = new THREE.Mesh(deskGeo, deskMat);
    desk.position.set(0, -1.88, 3.3); // Top surface at y = -1.74, rear edge flush with rail at z = -5.8!
    desk.receiveShadow = true;
    this.deskGroup.add(desk);

    // Deep nocturnal study sub-floor extending cleanly behind the desk to the Alpine mountain ring
    const subFloorGeo = new THREE.CircleGeometry(38, 48);
    subFloorGeo.rotateX(-Math.PI / 2);
    const subFloor = new THREE.Mesh(
      subFloorGeo,
      new THREE.MeshBasicMaterial({ color: 0x050e0c })
    );
    subFloor.position.y = -2.22;
    this.deskGroup.add(subFloor);

    // 2. Props Group + Static Batch Staging Container (merges hundreds of micro-parts into ~15 draw calls!)
    this.propsGroup = new THREE.Group();
    const staticPropsRaw = new THREE.Group();

    // Shared procedural textures & bespoke tabletop materials (lightweight 256x256–512x340, zero transmission!)
    const hurricaneGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xffdfa8,
      metalness: 0.04,
      roughness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.31,
      emissive: 0xffa63d,
      emissiveIntensity: 0.32,
      depthWrite: false,
      side: THREE.DoubleSide,
      envMapIntensity: 1.85,
    });
    const compassGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xf4fcfb,
      metalness: 0.08,
      roughness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      envMapIntensity: 2.2,
    });
    const envMat = new THREE.MeshStandardMaterial({
      map: createEnvelopeTexture(),
      roughness: 0.56,
      metalness: 0.05,
    });
    const parchmentFlapMat = new THREE.MeshStandardMaterial({
      color: 0xf0dfbc,
      roughness: 0.58,
      metalness: 0.04,
    });
    const tartanWrapMat = new THREE.MeshPhysicalMaterial({
      map: createGiftTartanTexture(),
      roughness: 0.72,
      metalness: 0.06,
      sheen: 0.65,
      sheenColor: new THREE.Color(0xc98a4a),
      envMapIntensity: 0.82,
    });
    const champagneStripeMat = new THREE.MeshPhysicalMaterial({
      map: createGiftChampagneStripeTexture(),
      roughness: 0.42,
      metalness: 0.22,
      clearcoat: 0.25,
      envMapIntensity: 1.15,
    });
    const starryTex = createGiftStarryWrapTextures();
    const starryWrapMat = new THREE.MeshPhysicalMaterial({
      map: starryTex.map,
      roughnessMap: starryTex.roughnessMap,
      roughness: 0.68,
      metalness: 0.28,
      clearcoat: 0.22,
      envMapIntensity: 1.18,
    });
    const giftTagMat = new THREE.MeshStandardMaterial({
      map: createGiftTagTexture(),
      roughness: 0.55,
      metalness: 0.08,
    });
    const emeraldBookMat = new THREE.MeshPhysicalMaterial({
      map: createVintageBookCoverTexture('#10382a', '#0a241b', 'NOËL'),
      roughness: 0.54,
      metalness: 0.14,
      clearcoat: 0.28,
      envMapIntensity: 0.95,
    });
    const burgundyBookMat = new THREE.MeshPhysicalMaterial({
      map: createVintageBookCoverTexture('#641422', '#420b15', 'WINTER'),
      roughness: 0.52,
      metalness: 0.14,
      clearcoat: 0.3,
      envMapIntensity: 0.95,
    });
    const gildedPageMat = new THREE.MeshStandardMaterial({
      color: 0xecdfc4,
      roughness: 0.72,
      metalness: 0.04,
    });
    const compassDialMat = new THREE.MeshStandardMaterial({
      map: createCompassDialTexture(),
      roughness: 0.42,
      metalness: 0.1,
    });

    // 2b. Full-Width Victorian Mahogany & Turned-Brass Rear Desk Gallery Balustrade (z = -5.8)
    const railBody = new THREE.Mesh(new THREE.BoxGeometry(28.2, 0.24, 0.36), m.darkMahogany);
    railBody.position.set(0, -1.62, -5.8);
    const railLowerBrass = new THREE.Mesh(new THREE.BoxGeometry(28.2, 0.04, 0.39), m.antiqueBrass);
    railLowerBrass.position.set(0, -1.49, -5.8);
    const railUpperRod = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 28.2, 10), m.antiqueBrass);
    railUpperRod.rotation.z = Math.PI / 2;
    railUpperRod.position.set(0, -1.24, -5.8);
    staticPropsRaw.add(railBody, railLowerBrass, railUpperRod);

    // 25 Instanced turned antique-brass gallery balusters spanning the entire study desk back edge
    const balusterPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.042, 0.0),
      new THREE.Vector2(0.024, 0.05),
      new THREE.Vector2(0.044, 0.11),
      new THREE.Vector2(0.02, 0.19),
      new THREE.Vector2(0.036, 0.24),
      new THREE.Vector2(0.024, 0.28),
      new THREE.Vector2(0.04, 0.325),
      new THREE.Vector2(0.0, 0.36),
    ];
    const balusterInst = new THREE.InstancedMesh(new THREE.LatheGeometry(balusterPts, 10), m.antiqueBrass, 25);
    const balDummy = new THREE.Object3D();
    for (let i = 0; i < 25; i++) {
      const bx = -12.0 + i * 1.0;
      balDummy.position.set(bx, -1.48, -5.8);
      balDummy.scale.setScalar(i % 4 === 0 ? 1.15 : 1.0);
      balDummy.updateMatrix();
      balusterInst.setMatrixAt(i, balDummy.matrix);
    }
    balusterInst.instanceMatrix.needsUpdate = true;
    this.propsGroup.add(balusterInst);

    // 3. Plush Circular Emerald-Velvet & Gold-Embroidered Coaster Mat grounded directly on the walnut desk!
    this._addContactShadow(this.propsGroup, 0, 0, 7.3, 7.3, 0.72, -1.737);
    const matTex = createVelvetMatTexture();
    const matTop = new THREE.Mesh(
      new THREE.CylinderGeometry(3.26, 3.3, 0.028, 96),
      new THREE.MeshStandardMaterial({
        map: matTex,
        roughness: 0.84,
        metalness: 0.14,
        envMapIntensity: 0.65,
      })
    );
    matTop.position.y = -1.726;
    matTop.receiveShadow = true;
    const matBraidedRim = new THREE.Mesh(new THREE.TorusGeometry(3.28, 0.026, 14, 112), m.burnishedGold);
    matBraidedRim.rotation.x = Math.PI / 2;
    matBraidedRim.position.y = -1.718;
    this.propsGroup.add(matTop, matBraidedRim);

    // Deep crisp contact shadow directly beneath the carved mahogany music-box pedestal ON TOP of the velvet mat!
    this._addContactShadow(this.propsGroup, 0, 0, 6.15, 6.15, 0.88, -1.71);

    // 4. MOBILE-FIRST FOREGROUND TREASURES (zero mat-rim clipping: all cleanly outside r = 3.31!)
    // 4a. Front-Left Museum-Grade Openwork Filigree Brass Hurricane Votive Lantern
    const votiveL = createFiligreeHurricaneVotive(m, hurricaneGlassMat);
    votiveL.group.position.set(-2.42, -1.74, 2.86);
    staticPropsRaw.add(votiveL.group);
    this._addLiveCandleFlame(-2.42, -1.74 + votiveL.flameLocalY, 2.86, 0.062, 0.25, 1.06, 0.64);
    this._addContactShadow(this.propsGroup, -2.42, 2.86, 1.12, 1.12, 0.84);

    // 4b. Front-Left-Center Layered Wax-Sealed Christmas Letter + Turned Mahogany Brass Seal Stamp + Wax Stick
    const letter = createLayeredChristmasLetter(m, envMat, parchmentFlapMat);
    letter.position.set(-0.98, -1.74, 3.88);
    letter.rotation.y = 0.22;
    staticPropsRaw.add(letter);
    this._addContactShadow(this.propsGroup, -0.98, 3.88, 1.54, 1.12, 0.74, -1.736);

    const sealStamp = createWaxSealStamp(m);
    sealStamp.position.set(-1.92, -1.74, 3.74);
    sealStamp.rotation.y = 0.4;
    staticPropsRaw.add(sealStamp);
    this._addContactShadow(this.propsGroup, -1.92, 3.74, 0.44, 0.44, 0.82);

    // Companion chamfered burgundy sealing-wax bar resting diagonally beside the stamp
    const waxStickGroup = new THREE.Group();
    waxStickGroup.position.set(-1.68, -1.74, 3.38);
    waxStickGroup.rotation.y = 0.68;
    const waxBar = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.04, 0.044), m.burgundyEnamel);
    waxBar.position.y = 0.02;
    waxBar.castShadow = true;
    const waxBand = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.043, 0.047), m.brightGoldFoil);
    waxBand.position.set(-0.04, 0.02, 0);
    const waxTip = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), m.burgundyEnamel);
    waxTip.scale.set(1.2, 0.85, 0.92);
    waxTip.position.set(0.18, 0.019, 0);
    waxStickGroup.add(waxBar, waxBand, waxTip);
    staticPropsRaw.add(waxStickGroup);
    this._addContactShadow(this.propsGroup, -1.68, 3.38, 0.46, 0.18, 0.68);

    // 4c. Front-Right Engraved Victorian Sleigh Bell with Draping Burgundy-Velvet Ribbon!
    const bellGroup = createEngravedSleighBell(m);
    bellGroup.position.set(1.18, -1.74, 3.78);
    bellGroup.rotation.y = -0.18;
    staticPropsRaw.add(bellGroup);
    this._addContactShadow(this.propsGroup, 1.18, 3.78, 0.86, 0.78, 0.82);

    // 4d. Front-Right Parisian Hexagonal Burgundy-Velvet & Brass-Footed Keepsake Jewel Casket!
    const miniJewelBox = createHexagonalJewelCasket(m);
    miniJewelBox.position.set(2.28, -1.74, 2.98);
    miniJewelBox.rotation.y = -0.36;
    staticPropsRaw.add(miniJewelBox);
    this._addContactShadow(this.propsGroup, 2.28, 2.98, 1.08, 1.02, 0.86);

    // 4e. Mid-Right Short Baroque Brass Taper Candlestick (cleanly outside velvet mat & framed on 390px mobile!)
    const candleMidR = createBaroqueCandlestick(0.42, m);
    const midRScale = 0.84;
    candleMidR.group.position.set(3.04, -1.74, 1.98);
    candleMidR.group.scale.setScalar(midRScale);
    candleMidR.group.rotation.y = -0.5;
    staticPropsRaw.add(candleMidR.group);
    this._addLiveCandleFlame(3.04, -1.74 + candleMidR.flameLocalY * midRScale, 1.98, 0.056, 0.24, 0.88, 0.56);
    this._addContactShadow(this.propsGroup, 3.04, 1.98, 0.94, 0.94, 0.82);

    // 4f. Botanical Velvet-Mat Garland: Sculpted Scalloped Holly Leaves + Feathery Pine Boughs +
    //     4 Carved Frosted Alpine Pinecones + Glossy Holly Berries + Copper-Wire Fairy Lights!
    const hollyLeafGeo = createHollyLeafGeometry(1.42);
    const pineShootGeo = createPineShootGeometry();
    const berryGeo = new THREE.SphereGeometry(0.054, 9, 9);

    const garlandSpecs = [
      // Front-right curving bough arc (r = 3.22..3.32)
      { ang: 0.44, pine: 2, leaves: 3, berries: true },
      { ang: 0.64, pine: 2, leaves: 3, berries: false },
      { ang: 0.84, pine: 2, leaves: 3, berries: true },
      { ang: 1.04, pine: 2, leaves: 3, berries: false },
      { ang: 1.22, pine: 1, leaves: 2, berries: true },
      // Front-left curving bough arc (mirrored symmetrically with organic variation)
      { ang: 1.92, pine: 1, leaves: 2, berries: true },
      { ang: 2.1, pine: 2, leaves: 3, berries: false },
      { ang: 2.3, pine: 2, leaves: 3, berries: true },
      { ang: 2.5, pine: 2, leaves: 3, berries: false },
      { ang: 2.7, pine: 2, leaves: 3, berries: true },
      // Subtle rear-flank botanical accents visible on wide desktop
      { ang: -0.42, pine: 2, leaves: 2, berries: true },
      { ang: -2.72, pine: 2, leaves: 2, berries: true },
    ];

    const totalLeaves = garlandSpecs.reduce((acc, s) => acc + s.leaves, 0);
    const totalPines = garlandSpecs.reduce((acc, s) => acc + s.pine, 0);
    const totalBerries = garlandSpecs.reduce((acc, s) => acc + (s.berries ? 3 : 0), 0);

    const hollyInst = new THREE.InstancedMesh(hollyLeafGeo, m.glossyHollyLeaf, totalLeaves);
    const pineInst = new THREE.InstancedMesh(pineShootGeo, m.pineFoliage, totalPines);
    const berryInst = new THREE.InstancedMesh(berryGeo, m.burgundyEnamel, totalBerries);
    const bParent = new THREE.Object3D();
    const bChild = new THREE.Object3D();
    bParent.add(bChild);
    let hIdx = 0;
    let pIdx = 0;
    let rIdx = 0;

    garlandSpecs.forEach((spec, idx) => {
      const r = 3.24 + (idx % 2) * 0.04;
      const sx = Math.cos(spec.ang) * r;
      const sz = Math.sin(spec.ang) * r;
      bParent.position.set(sx, -1.706, sz);
      bParent.rotation.set(0, -spec.ang + Math.PI / 2, 0);
      bParent.updateMatrixWorld(true);

      // Feathery evergreen pine shoots fanning tangentially along the embroidered gold border
      for (let p = 0; p < spec.pine; p++) {
        const dir = p === 0 ? -1 : 1;
        bChild.position.set(dir * 0.05, 0.002, 0.02);
        bChild.rotation.set(0.05, dir * (1.15 + (idx % 3) * 0.12), dir * 0.04);
        bChild.scale.setScalar(0.92 + (idx % 3) * 0.08);
        bChild.updateMatrixWorld(true);
        pineInst.setMatrixAt(pIdx++, bChild.matrixWorld);
      }

      // Glossy sculpted scalloped holly leaves fanning outward
      for (let j = 0; j < spec.leaves; j++) {
        const spread = spec.leaves === 2 ? (j === 0 ? -0.45 : 0.45) : (j - 1) * 0.55;
        bChild.position.set(spread * 0.14, 0.014 + (j % 2) * 0.008, 0.03);
        bChild.rotation.set(0.08, Math.PI + spread * 0.85, spread * 0.12);
        bChild.scale.setScalar(0.88 + (j % 2) * 0.14);
        bChild.updateMatrixWorld(true);
        hollyInst.setMatrixAt(hIdx++, bChild.matrixWorld);
      }

      // Clustered glossy ruby-burgundy holly berries
      if (spec.berries) {
        for (let b = 0; b < 3; b++) {
          const ba = b * 2.1 + idx * 0.4;
          bChild.position.set(Math.cos(ba) * 0.052, 0.046 + (b === 1 ? 0.02 : 0), 0.02 + Math.sin(ba) * 0.048);
          bChild.rotation.set(0, 0, 0);
          bChild.scale.setScalar(b === 1 ? 1.06 : 0.92);
          bChild.updateMatrixWorld(true);
          berryInst.setMatrixAt(rIdx++, bChild.matrixWorld);
        }
      }
    });
    hollyInst.instanceMatrix.needsUpdate = true;
    pineInst.instanceMatrix.needsUpdate = true;
    berryInst.instanceMatrix.needsUpdate = true;
    this.propsGroup.add(pineInst, hollyInst, berryInst);

    // 4 Carved Multi-Scale Frosted Alpine Pinecones tucked organically along the velvet mat boughs!
    [
      { x: -1.54, z: 2.92, ry: 0.65, sc: 1.15 },
      { x: 1.64, z: 2.86, ry: -0.82, sc: 1.12 },
      { x: -2.96, z: 1.48, ry: 1.42, sc: 1.24 },
      { x: 3.02, z: 1.32, ry: -1.55, sc: 1.18 },
    ].forEach(({ x, z, ry, sc }) => {
      const cone = createAlpinePinecone(sc, m.pineconeWood, m.pineconeFrost);
      cone.position.set(x, -1.63, z);
      cone.rotation.y = ry;
      staticPropsRaw.add(cone);
      this._addContactShadow(this.propsGroup, x, z, 0.46, 0.42, 0.68, -1.732);
    });

    // Hair-thin antique-copper fairy-light wire curving along front-left & front-right botanical arcs + 10 glowing bulbs
    [
      [0.42, 1.26],
      [1.88, 2.72],
    ].forEach(([aStart, aEnd], arcIdx) => {
      const wirePts = [];
      for (let i = 0; i <= 14; i++) {
        const t = i / 14;
        const a = aStart + t * (aEnd - aStart);
        const r = 3.27 + Math.sin(t * Math.PI * 3) * 0.055;
        const y = -1.66 + Math.sin(t * Math.PI * 4) * 0.018;
        wirePts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
      }
      const wireCurve = new THREE.CatmullRomCurve3(wirePts);
      staticPropsRaw.add(new THREE.Mesh(new THREE.TubeGeometry(wireCurve, 24, 0.007, 5, false), m.antiqueBrass));

      for (let k = 0; k < 5; k++) {
        const pt = wireCurve.getPoint((k + 0.5) / 5);
        const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.024, 7), m.burnishedGold);
        socket.position.set(pt.x, pt.y + 0.006, pt.z);
        staticPropsRaw.add(socket);

        const dewMat = new THREE.MeshBasicMaterial({ color: 0xffe29b, transparent: true, opacity: 0.94 });
        const dew = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 10), dewMat);
        dew.position.set(pt.x, pt.y + 0.036, pt.z);
        this.propsGroup.add(dew);
        this.fairyGlowMats.push({ mat: dewMat, phase: arcIdx * 2.3 + k * 1.15 });
      }
    });

    // 5. WIDE DESKTOP SALON FLANKING RING (Museum-editorial composition framing 1440×900 lavishly!)
    // 5a. Left Back-Flank: Stacked Twin Leather-Bound Gilded Christmas Volumes + Tall Baroque Candlestick atop!
    const bookStack = createVintageBookStack(m, emeraldBookMat, burgundyBookMat, gildedPageMat);
    bookStack.position.set(-4.95, -1.74, -0.68);
    staticPropsRaw.add(bookStack);
    this._addContactShadow(this.propsGroup, -4.95, -0.68, 2.08, 1.62, 0.84);

    const candleL = createBaroqueCandlestick(0.86, m);
    const cLScale = 0.88;
    candleL.group.position.set(-4.91, -1.3, -0.66); // Grounded directly on top of the upper burgundy tome!
    candleL.group.scale.setScalar(cLScale);
    candleL.group.rotation.y = 0.3;
    staticPropsRaw.add(candleL.group);
    this._addLiveCandleFlame(-4.91, -1.3 + candleL.flameLocalY * cLScale, -0.66, 0.064, 0.27, 0.96, 0.56);
    this._addContactShadow(this.propsGroup, -4.91, -0.66, 0.88, 0.88, 0.72, -1.296);

    // 5b. Left Front-Flank: Grand Stacked Couture Gift Parcels (Royal Tartan + Parisian Champagne-Striped Hatbox!)
    const deskGiftL = new THREE.Group();
    deskGiftL.position.set(-3.96, -1.74, 1.32);
    deskGiftL.rotation.y = 0.38;
    const dgLBody = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.54, 0.84), tartanWrapMat);
    dgLBody.position.y = 0.27;
    dgLBody.castShadow = true;
    const dgLLid = new THREE.Mesh(new THREE.BoxGeometry(1.07, 0.11, 0.89), tartanWrapMat);
    dgLLid.position.y = 0.51;
    dgLLid.castShadow = true;
    const dgLPiping = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.018, 0.9), m.brightGoldFoil);
    dgLPiping.position.y = 0.455;
    const dgLRib1 = new THREE.Mesh(new THREE.BoxGeometry(1.085, 0.575, 0.095), m.burgundyVelvet);
    dgLRib1.position.y = 0.285;
    const dgLRib1Trim = new THREE.Mesh(new THREE.BoxGeometry(1.09, 0.58, 0.02), m.brightGoldFoil);
    dgLRib1Trim.position.y = 0.285;
    const dgLRib2 = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.575, 0.905), m.burgundyVelvet);
    dgLRib2.position.y = 0.285;
    const dgLRib2Trim = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.58, 0.91), m.brightGoldFoil);
    dgLRib2Trim.position.y = 0.285;
    addTabletopGiftTag(deskGiftL, 0.24, 0.572, 0.25, -Math.PI / 2, 0, -0.32, 1.08, giftTagMat, m.brightGoldFoil);

    // Stacked Parisian Round Champagne-Striped Hatbox perched artfully on top of the tartan parcel!
    const hatBox = new THREE.Group();
    hatBox.position.set(-0.08, 0.568, -0.04);
    hatBox.rotation.y = 0.52;
    const hbBody = new THREE.Mesh(new THREE.CylinderGeometry(0.295, 0.3, 0.24, 28), champagneStripeMat);
    hbBody.position.y = 0.12;
    hbBody.castShadow = true;
    const hbLid = new THREE.Mesh(new THREE.CylinderGeometry(0.318, 0.32, 0.062, 28), m.burgundyEnamel);
    hbLid.position.y = 0.235;
    hbLid.castShadow = true;
    const hbRim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.011, 8, 28), m.brightGoldFoil);
    hbRim.rotation.x = Math.PI / 2;
    hbRim.position.y = 0.205;
    const hbBow = createCoutureBow(m, 1.15, m.brightGoldFoil, m.burgundyVelvet, true);
    hbBow.position.y = 0.27;
    hatBox.add(hbBody, hbLid, hbRim, hbBow);
    deskGiftL.add(dgLBody, dgLLid, dgLPiping, dgLRib1, dgLRib1Trim, dgLRib2, dgLRib2Trim, hatBox);
    staticPropsRaw.add(deskGiftL);
    this._addContactShadow(this.propsGroup, -3.96, 1.32, 1.62, 1.42, 0.86);

    // 5c. Right Back-Flank: Graduated Pair of Baroque Brass Candlesticks + Antique Brass Pocket Compass!
    const candleR = createBaroqueCandlestick(1.12, m);
    candleR.group.position.set(4.46, -1.74, -1.08);
    candleR.group.rotation.y = -0.35;
    staticPropsRaw.add(candleR.group);
    this._addLiveCandleFlame(4.46, -1.74 + candleR.flameLocalY, -1.08, 0.066, 0.29, 0.98, 0.55);
    this._addContactShadow(this.propsGroup, 4.46, -1.08, 1.16, 1.16, 0.84);

    const candleR2 = createBaroqueCandlestick(0.68, m);
    candleR2.group.position.set(5.38, -1.74, -0.22);
    candleR2.group.rotation.y = 0.65;
    staticPropsRaw.add(candleR2.group);
    this._addLiveCandleFlame(5.38, -1.74 + candleR2.flameLocalY, -0.22, 0.062, 0.27, 0.92, 0.54);
    this._addContactShadow(this.propsGroup, 5.38, -0.22, 1.06, 1.06, 0.82);

    const compass = createAntiquePocketCompass(m, compassDialMat, compassGlassMat);
    compass.position.set(5.16, -1.74, 1.08);
    compass.rotation.y = -0.62;
    staticPropsRaw.add(compass);
    this._addContactShadow(this.propsGroup, 5.16, 1.08, 0.92, 0.92, 0.8);

    // 5d. Right Front-Flank: Starlit Midnight-Constellation Heritage Keepsake Trunk Gift Parcel!
    const deskGiftR = new THREE.Group();
    deskGiftR.position.set(4.12, -1.74, 1.48);
    deskGiftR.rotation.y = -0.34;
    const dgRBody = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.76), starryWrapMat);
    dgRBody.position.y = 0.25;
    dgRBody.castShadow = true;
    const dgRLid = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.105, 0.8), starryWrapMat);
    dgRLid.position.y = 0.475;
    dgRLid.castShadow = true;
    const dgRPiping = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.018, 0.81), m.brightGoldFoil);
    dgRPiping.position.y = 0.42;
    // Twin embossed burnished-gold heritage trunk straps + front brass buckles
    [-0.24, 0.24].forEach((sx) => {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.542, 0.825), m.burnishedGold);
      strap.position.set(sx, 0.268, 0);
      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.074, 0.028), m.brightGoldFoil);
      buckle.position.set(sx, 0.42, 0.412);
      deskGiftR.add(strap, buckle);
    });
    // 8 gilded brass protective trunk corner caps
    [
      [-0.445, -0.375],
      [0.445, -0.375],
      [-0.445, 0.375],
      [0.445, 0.375],
    ].forEach(([cx, cz]) => {
      [0.036, 0.502].forEach((cy) => {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.062, 0.062), m.brightGoldFoil);
        cap.position.set(cx, cy, cz);
        deskGiftR.add(cap);
      });
    });
    const dgRBow = createCoutureBow(m, 1.28, m.brightGoldFoil, m.burgundyEnamel, true);
    dgRBow.position.y = 0.532;
    const dgRGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.04, 0), m.emeraldCrystal);
    dgRGem.position.y = 0.588;
    addTabletopGiftTag(deskGiftR, 0.0, 0.534, 0.22, -Math.PI / 2, 0, 0.22, 1.05, giftTagMat, m.brightGoldFoil);
    deskGiftR.add(dgRBody, dgRLid, dgRPiping, dgRBow, dgRGem);
    staticPropsRaw.add(deskGiftR);
    this._addContactShadow(this.propsGroup, 4.12, 1.48, 1.44, 1.3, 0.85);

    // Batch ALL sculpted tabletop props into ~15 merged GPU buffers for effortless mobile 60fps!
    const batchedStaticProps = batchStaticPropsGroup(staticPropsRaw);
    this.propsGroup.add(batchedStaticProps);

    // 6. Localized Warm Candlelight Pools (illuminates wood grain, velvet mat, nameplate & glass rim!)
    this.deskWarmLight = new THREE.PointLight(0xffbc62, 4.4, 16, 1.35);
    this.deskWarmLight.position.set(-2.3, 0.45, 3.2);
    this.deskAccentLight = new THREE.PointLight(0xffe0a2, 2.75, 14, 1.45);
    this.deskAccentLight.position.set(2.75, 0.65, 2.95);
    this.propsGroup.add(this.deskWarmLight, this.deskAccentLight);

    // 7. Soft Out-of-Focus Warm Salon Window Bokeh Spheres behind the study desk
    const bokehTex = createBokehTexture();
    const bokehSpecs = [
      [-5.6, 2.4, -7.8, 1.35, 0xffd082, 0.22],
      [-3.8, 3.6, -8.5, 1.05, 0xffe4aa, 0.18],
      [-2.1, 1.2, -7.2, 0.85, 0xffc66e, 0.2],
      [2.4, 1.6, -7.4, 0.92, 0xffd48a, 0.19],
      [4.2, 3.4, -8.6, 1.25, 0xffe6b0, 0.2],
      [6.1, 2.1, -8.0, 1.4, 0xffcb78, 0.21],
      [-4.9, 0.2, -6.8, 0.78, 0x52c4a0, 0.14],
      [5.1, 0.4, -6.9, 0.82, 0x52c4a0, 0.14],
      [-1.1, 4.8, -9.2, 1.15, 0xffe8b8, 0.14],
      [1.8, 4.5, -9.0, 0.98, 0xffd78c, 0.15],
    ];
    bokehSpecs.forEach(([bx, by, bz, scale, col, baseOp], i) => {
      const mat = new THREE.SpriteMaterial({
        map: bokehTex,
        color: col,
        transparent: true,
        opacity: baseOp,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sp = new THREE.Sprite(mat);
      sp.position.set(bx, by, bz);
      sp.scale.set(scale, scale, 1);
      this.propsGroup.add(sp);
      this.bokehSprites.push({ sprite: sp, mat, baseOp, baseY: by, phase: i * 1.15 });
    });

    this.deskGroup.add(this.propsGroup);
    this.group.add(this.deskGroup);
  }

  /**
   * Driven directly by SceneManager's unified master `enterProgress` (`0` = resting on walnut desk,
   * `1` = completely entered inside the Starlit Pine Sanctuary) for 100% frame-locked cinema transitions!
   */
  update(dt, elapsed, windGust = 0, enterProgress = 0) {
    const u = THREE.MathUtils.clamp(enterProgress, 0, 1);

    if (u >= 0.76) {
      this.group.visible = false;
      return;
    }
    this.group.visible = true;

    const stepDt = Math.min(dt || 0.016, 0.045);
    this.swirlBoost = Math.max(0, this.swirlBoost - stepDt * 1.45);

    this.flameMat.uniforms.uTime.value = elapsed;
    this.flameMat.uniforms.uWind.value = windGust;

    // Brass clockwork key turns gently while music box plays, accelerating smoothly as portal unlocks!
    if (this.windingKey) {
      this.windingKey.rotation.x = elapsed * 0.45 + u * 8.5;
    }

    // 1. Crystal Glass Dome: expands cleanly past the diving camera lens & dissolves into starlight!
    const domeExpandPhase = THREE.MathUtils.smoothstep(u, 0.02, 0.48);
    const domeAlpha = 1.0 - THREE.MathUtils.smoothstep(u, 0.14, 0.45);
    const portalFlash = Math.sin(THREE.MathUtils.clamp((u - 0.04) / 0.36, 0, 1) * Math.PI);

    this.domeUniforms.uTime.value = elapsed;
    this.domeUniforms.uOpacity.value = domeAlpha;
    this.domeUniforms.uPortalFlash.value = portalFlash;
    this.domePivot.visible = domeAlpha > 0.006;
    this.domePivot.scale.setScalar(1.0 + domeExpandPhase * 0.96);

    // 1b. Inner Snowglobe Crystal Flurry: gently swirls inside glass, seamlessly handing off to sanctuary snowfall!
    if (this.innerSnowPoints) {
      const innerAlpha = 1.0 - THREE.MathUtils.smoothstep(u, 0.26, 0.58);
      this.innerSnowPoints.visible = innerAlpha > 0.01;
      if (this.innerSnowPoints.visible) {
        this.innerSnowMat.opacity = 0.8 * innerAlpha;
        const pos = this.innerSnowPoints.geometry.attributes.position;
        const swirlMult = 1.0 + portalFlash * 2.2 + this.swirlBoost * 2.2;
        const expand = 1.0 + domeExpandPhase * 0.52;

        for (let i = 0; i < this.innerSnowData.length; i++) {
          const d = this.innerSnowData[i];
          d.angle += d.orbitSpeed * swirlMult * stepDt;
          d.y -= d.fallSpeed * (1.0 - Math.min(0.55, this.swirlBoost * 0.2)) * stepDt;
          const maxY = this.domeCenterY + Math.sqrt(Math.max(0.2, 8.8 - d.baseR * d.baseR));
          if (d.y < -0.1) d.y = maxY - 0.15;

          const r = d.baseR * expand;
          pos.array[i * 3] = Math.cos(d.angle) * r + Math.sin(elapsed * 1.2 + d.phase) * 0.05;
          pos.array[i * 3 + 1] = d.y;
          pos.array[i * 3 + 2] = Math.sin(d.angle) * r + Math.cos(elapsed * 1.1 + d.phase) * 0.05;
        }
        pos.needsUpdate = true;
      }
    }

    // 2. Unified Rigid Tabletop & Music-Box Base:
    //    Keep mahogany base, brass collar, frost seal, velvet mat, candles, gifts & walnut desk LOCKED TOGETHER
    //    with ZERO early pop-out! As the Sanctuary Mirror Floor blossoms radially outward from beneath the
    //    tree dais, the entire grounded tabletop glides smoothly 3.85 units down below the opaque mirror floor!
    const worldDropPhase = THREE.MathUtils.smoothstep(u, 0.20, 0.74);
    const worldDropEase = worldDropPhase * worldDropPhase * (3 - 2 * worldDropPhase);
    const unifiedSink = worldDropEase * 3.85;

    this.baseGroup.position.y = -unifiedSink;
    this.baseGroup.visible = true;
    this.seatingRing.position.y = -0.41 - unifiedSink;
    this.seatingRing.visible = true;
    if (this.frostSeal) {
      this.frostSeal.position.y = -0.37 - unifiedSink;
      this.frostSeal.visible = true;
    }

    if (this.propsGroup) {
      this.propsGroup.position.y = 0;
      this.propsGroup.visible = true;
    }
    this.deskGroup.position.y = -unifiedSink;
    this.deskGroup.visible = true;

    const lightFade = 1.0 - THREE.MathUtils.smoothstep(u, 0.20, 0.64);
    this.contactShadowMats.forEach(({ mat, baseOpacity }) => {
      mat.opacity = baseOpacity * (1.0 - THREE.MathUtils.smoothstep(u, 0.24, 0.62));
    });
    this.candleHalos.forEach(({ mat, baseOpacity, flame }) => {
      mat.opacity = baseOpacity * lightFade;
      flame.scale.setScalar(Math.max(0.001, lightFade));
      flame.visible = lightFade > 0.03;
    });
    this.fairyGlowMats.forEach(({ mat, phase }) => {
      mat.opacity = (0.72 + 0.26 * Math.sin(elapsed * 2.4 + phase)) * lightFade;
    });
    this.bokehSprites.forEach(({ sprite, mat, baseOp, baseY, phase }) => {
      mat.opacity = baseOp * (0.82 + 0.18 * Math.sin(elapsed * 1.1 + phase)) * lightFade;
      sprite.position.y = baseY + Math.sin(elapsed * 0.55 + phase) * 0.16;
    });

    const flicker = Math.sin(elapsed * 3.4) * 0.24 + Math.cos(elapsed * 7.1) * 0.11;
    if (this.deskWarmLight) {
      this.deskWarmLight.intensity = (4.4 + flicker) * lightFade;
    }
    if (this.deskAccentLight) {
      this.deskAccentLight.intensity = (2.75 + flicker * 0.6) * lightFade;
    }
  }
}
