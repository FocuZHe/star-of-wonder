import * as THREE from 'three';
import { createCandleFlameMaterial } from './studioEnv.js';
import { createStudyTabletopTextures, createVelvetMatTexture } from './materialTextures.js';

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

  const g = ctx.createLinearGradient(0, 0, 512, 340);
  g.addColorStop(0, '#f5e8ce');
  g.addColorStop(0.55, '#e8d4ae');
  g.addColorStop(1, '#d7be90');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 340);

  // Subtle gilded inner frame & envelope flap diagonal fold lines
  ctx.strokeStyle = 'rgba(176, 132, 54, 0.65)';
  ctx.lineWidth = 4;
  ctx.strokeRect(16, 16, 480, 308);

  ctx.strokeStyle = 'rgba(116, 86, 44, 0.36)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(16, 16);
  ctx.lineTo(256, 186);
  ctx.lineTo(496, 16);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(16, 324);
  ctx.lineTo(208, 166);
  ctx.moveTo(496, 324);
  ctx.lineTo(304, 166);
  ctx.stroke();

  // Tiny calligraphy script accent
  ctx.fillStyle = 'rgba(92, 62, 24, 0.72)';
  ctx.font = 'italic 27px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Star of Wonder', 256, 266);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createTabletopCandlestick(heightScale, localMats, flameMat, sparkleTexture, haloList) {
  const g = new THREE.Group();
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.3, 0.06),
    new THREE.Vector2(0.18, 0.14),
    new THREE.Vector2(0.08, 0.34),
    new THREE.Vector2(0.13, 0.48),
    new THREE.Vector2(0.065, 0.74),
    new THREE.Vector2(0.11, 0.92),
    new THREE.Vector2(0.22, 1.04),
    new THREE.Vector2(0.19, 1.1),
    new THREE.Vector2(0.1, 1.08),
  ];
  const holder = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), localMats.burnishedGold);
  holder.castShadow = true;
  g.add(holder);

  const waxH = 0.95 * heightScale;
  const taper = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, waxH, 16), localMats.ivoryWax);
  taper.position.y = 1.06 + waxH * 0.5;
  g.add(taper);

  const flameY = 1.06 + waxH + 0.15;
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.28, 12), flameMat);
  flame.position.y = flameY;
  g.add(flame);

  const haloMat = new THREE.SpriteMaterial({
    map: sparkleTexture,
    color: 0xffc86b,
    transparent: true,
    opacity: 0.54,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const halo = new THREE.Sprite(haloMat);
  halo.position.y = flameY + 0.03;
  halo.scale.set(0.92, 0.92, 1);
  g.add(halo);
  haloList.push({ mat: haloMat, baseOpacity: 0.54, flame });
  return g;
}

/**
 * Low, intimate hammered-brass votive candle cup (designed specifically to frame beautifully
 * in 390px mobile portrait foreground without ever obscuring the snowglobe!).
 */
function createBrassVotiveCandle(localMats, flameMat, sparkleTexture, haloList) {
  const g = new THREE.Group();
  const cupPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.32, 0.06),
    new THREE.Vector2(0.29, 0.22),
    new THREE.Vector2(0.34, 0.42),
    new THREE.Vector2(0.31, 0.46),
    new THREE.Vector2(0.25, 0.42),
  ];
  const cup = new THREE.Mesh(new THREE.LatheGeometry(cupPts, 28), localMats.burnishedGold);
  cup.castShadow = true;
  g.add(cup);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.325, 0.022, 10, 32), localMats.brightGoldFoil);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.44;
  g.add(rim);

  const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.24, 0.34, 20), localMats.ivoryWax);
  wax.position.y = 0.29;
  g.add(wax);

  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.25, 12), flameMat);
  flame.position.y = 0.58;
  g.add(flame);

  const haloMat = new THREE.SpriteMaterial({
    map: sparkleTexture,
    color: 0xffc668,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const halo = new THREE.Sprite(haloMat);
  halo.position.y = 0.6;
  halo.scale.set(1.05, 1.05, 1);
  g.add(halo);
  haloList.push({ mat: haloMat, baseOpacity: 0.62, flame });
  return g;
}

function createLuxuryGiftParcel(w, h, d, bodyMat, ribbonMat) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bodyMat);
  body.position.y = h * 0.5;
  body.castShadow = true;
  const lid = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, h * 0.22, d + 0.04), bodyMat);
  lid.position.y = h - h * 0.09;
  const rib1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.05, h + 0.025, 0.075), ribbonMat);
  rib1.position.y = h * 0.5;
  const rib2 = new THREE.Mesh(new THREE.BoxGeometry(0.075, h + 0.025, d + 0.05), ribbonMat);
  rib2.position.y = h * 0.5;

  // Sculpted twin satin bow loops on top
  const loopGeo = new THREE.TorusGeometry(0.085, 0.022, 8, 20);
  const loopL = new THREE.Mesh(loopGeo, ribbonMat);
  loopL.position.set(-0.075, h + 0.065, 0);
  loopL.rotation.set(0.35, 0.25, 0.45);
  const loopR = new THREE.Mesh(loopGeo, ribbonMat);
  loopR.position.set(0.075, h + 0.065, 0);
  loopR.rotation.set(0.35, -0.25, -0.45);
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), ribbonMat);
  knot.position.y = h + 0.04;

  g.add(body, lid, rib1, rib2, loopL, loopR, knot);
  return g;
}

/**
 * Heirloom 3D Tabletop Crystal Snowglobe wrapping the LIVE Starlit Pine Tree!
 * Rests solidly on an illuminated hand-rubbed walnut marquetry study desk with
 * an embroidered emerald-velvet coaster mat, grounded contact shadows under every single prop,
 * mobile-first foreground treasures (brass votive, wax-sealed tarot letter, pine boughs,
 * sleigh bell, jewel box), and warm candlelit salon bokeh.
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

    this.windingKey = new THREE.Group();
    this.windingKey.position.set(2.34, -1.04, 0.36);
    this.windingKey.rotation.y = -0.15;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.44, 12), m.burnishedGold);
    shaft.rotation.z = Math.PI / 2;
    shaft.position.x = 0.16;
    const earTop = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.036, 10, 24), m.brightGoldFoil);
    earTop.position.set(0.42, 0.14, 0);
    const earBot = earTop.clone();
    earBot.position.y = -0.14;
    this.windingKey.add(shaft, earTop, earBot);
    this.baseGroup.add(this.windingKey);

    this.group.add(this.baseGroup);
  }

  _buildWalnutTabletopSetting() {
    this.deskGroup = new THREE.Group();
    const m = this.localMats;

    // 1. Illuminated Hand-Rubbed Antique Walnut & Brass Marquetry Study Tabletop (crisp 1:1 desk scale!)
    //    Top sits cleanly at y = -1.74 from sculpted rear gallery lip (z = -5.8) all the way past the
    //    bottom of every mobile & desktop viewport (z = +12.4) with ZERO abrupt front cutoff line!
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

    // Deep nocturnal study sub-floor extending cleanly behind the desk to the Alpine mountain ring (ZERO horizon gap!)
    const subFloorGeo = new THREE.CircleGeometry(38, 48);
    subFloorGeo.rotateX(-Math.PI / 2);
    const subFloor = new THREE.Mesh(
      subFloorGeo,
      new THREE.MeshBasicMaterial({ color: 0x050e0c })
    );
    subFloor.position.y = -2.22;
    this.deskGroup.add(subFloor);

    // 2. Props Group (Velvet mat, grounded shadows, mobile foreground treasures, desktop candlesticks, warm lights & bokeh)
    this.propsGroup = new THREE.Group();

    // Sculpted rear walnut study gallery rail creating an unmistakable physical desk back-edge!
    const railBody = new THREE.Mesh(new THREE.BoxGeometry(28.2, 0.28, 0.36), m.darkMahogany);
    railBody.position.set(0, -1.61, -5.8);
    const railTrim = new THREE.Mesh(new THREE.BoxGeometry(28.2, 0.045, 0.4), m.burnishedGold);
    railTrim.position.set(0, -1.46, -5.8);
    this.propsGroup.add(railBody, railTrim);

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

    // 4. MOBILE-FIRST FOREGROUND TREASURES (strictly inside x ∈ [-2.6, +2.6] so 390×844 phones see a lush, grounded still-life!)
    // 4a. Front-Left Sculpted Brass Votive Candle Cup (warm flame illuminating the wood & nameplate)
    const votiveL = createBrassVotiveCandle(m, this.flameMat, this.sparkleTexture, this.candleHalos);
    votiveL.position.set(-2.34, -1.74, 1.88);
    this._addContactShadow(this.propsGroup, -2.34, 1.88, 1.05, 1.05, 0.82);
    this.propsGroup.add(votiveL);

    // 4b. Front-Left-Center Cream-Parchment Wax-Sealed Christmas Tarot Envelope resting flat on the open walnut wood!
    const envGroup = new THREE.Group();
    envGroup.position.set(-1.18, -1.732, 3.68);
    envGroup.rotation.y = 0.22;
    const envCard = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 0.024, 0.8),
      new THREE.MeshStandardMaterial({
        map: createEnvelopeTexture(),
        roughness: 0.56,
        metalness: 0.06,
      })
    );
    envCard.position.y = 0.012;
    const waxSeal = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.13, 0.028, 18), m.burgundyEnamel);
    waxSeal.position.set(0.0, 0.032, 0.02);
    const waxStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.044, 0), m.brightGoldFoil);
    waxStar.scale.set(1, 0.35, 1);
    waxStar.position.set(0.0, 0.048, 0.02);
    envGroup.add(envCard, waxSeal, waxStar);
    this._addContactShadow(this.propsGroup, -1.18, 3.68, 1.48, 1.08, 0.72, -1.736);
    this.propsGroup.add(envGroup);

    // 4c. Front-Right Miniature Burgundy-Velvet & Gold Satin Jewel Box + Champagne Sleigh Bell!
    const miniJewelBox = createLuxuryGiftParcel(0.62, 0.38, 0.54, m.burgundyVelvet, m.brightGoldFoil);
    miniJewelBox.position.set(2.14, -1.74, 2.28);
    miniJewelBox.rotation.y = -0.38;
    this._addContactShadow(this.propsGroup, 2.14, 2.28, 1.04, 0.96, 0.84);
    this.propsGroup.add(miniJewelBox);

    const bellGroup = new THREE.Group();
    bellGroup.position.set(1.36, -1.575, 3.55);
    bellGroup.rotation.set(0.32, -0.4, 0.25);
    const bellSphere = new THREE.Mesh(new THREE.SphereGeometry(0.175, 20, 20), m.brightGoldFoil);
    const bellBand = new THREE.Mesh(new THREE.TorusGeometry(0.176, 0.017, 8, 24), m.burnishedGold);
    const bellLoop = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.014, 8, 16), m.brightGoldFoil);
    bellLoop.position.y = 0.185;
    bellGroup.add(bellSphere, bellBand, bellLoop);
    this._addContactShadow(this.propsGroup, 1.36, 3.55, 0.62, 0.62, 0.8);
    this.propsGroup.add(bellGroup);

    // 4d. Mid-Right Short Brass Taper Candlestick (balanced inside mobile right margin!)
    const candleMidR = createTabletopCandlestick(0.42, m, this.flameMat, this.sparkleTexture, this.candleHalos);
    candleMidR.position.set(2.74, -1.74, 0.68);
    candleMidR.scale.setScalar(0.84);
    this._addContactShadow(this.propsGroup, 2.74, 0.68, 0.96, 0.96, 0.8);
    this.propsGroup.add(candleMidR);

    // 4e. Curving Evergreen Pine, Holly Berry & Micro-Fairy-Light Sprigs hugging the velvet mat edge!
    //     Batched into InstancedMeshes (2 draw calls instead of 27!) for butter-smooth mobile landing & dive!
    const leafGeo = new THREE.ConeGeometry(0.095, 0.38, 6);
    leafGeo.rotateX(Math.PI / 2);
    const berryGeo = new THREE.SphereGeometry(0.068, 10, 10);
    const sprigAngles = [0.68, 0.88, 1.06, 2.08, 2.28, 2.48];
    const leafInst = new THREE.InstancedMesh(leafGeo, m.glossyHollyLeaf, sprigAngles.length * 3);
    const berryInst = new THREE.InstancedMesh(berryGeo, m.burgundyEnamel, 9);
    const sprParent = new THREE.Object3D();
    const sprChild = new THREE.Object3D();
    sprParent.add(sprChild);
    let leafIdx = 0;
    let berryIdx = 0;

    sprigAngles.forEach((ang, idx) => {
      const r = 3.06;
      const sx = Math.cos(ang) * r;
      const sz = Math.sin(ang) * r;
      sprParent.position.set(sx, -1.69, sz);
      sprParent.rotation.set(0, -ang + Math.PI / 2, 0);
      sprParent.updateMatrixWorld(true);

      for (let j = -1; j <= 1; j++) {
        sprChild.position.set(j * 0.12, 0.02, 0.08);
        sprChild.rotation.set(0, j * 0.42, 0);
        sprChild.updateMatrixWorld(true);
        leafInst.setMatrixAt(leafIdx++, sprChild.matrixWorld);
      }

      if (idx % 2 === 0) {
        for (let b = 0; b < 3; b++) {
          sprChild.position.set((b - 1) * 0.075, 0.055, 0.04 + (b % 2) * 0.05);
          sprChild.rotation.set(0, 0, 0);
          sprChild.updateMatrixWorld(true);
          berryInst.setMatrixAt(berryIdx++, sprChild.matrixWorld);
        }
      } else {
        // Delicate warm fairy dewdrop bead nestled in the holly sprig
        const dewMat = new THREE.MeshBasicMaterial({ color: 0xffdf96, transparent: true, opacity: 0.92 });
        const dew = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), dewMat);
        sprChild.position.set(0, 0.08, 0.06);
        sprChild.rotation.set(0, 0, 0);
        sprChild.updateMatrixWorld(true);
        dew.position.setFromMatrixPosition(sprChild.matrixWorld);
        this.propsGroup.add(dew);
        this.fairyGlowMats.push({ mat: dewMat, phase: idx * 1.4 });
      }
      this._addContactShadow(this.propsGroup, sx, sz, 0.72, 0.56, 0.56, -1.735);
    });
    leafInst.instanceMatrix.needsUpdate = true;
    berryInst.instanceMatrix.needsUpdate = true;
    this.propsGroup.add(leafInst, berryInst);

    // 5. WIDE DESKTOP SALON FLANKING RING (frames 1440×900 lavishly without crowding mobile!)
    const candleL = createTabletopCandlestick(0.96, m, this.flameMat, this.sparkleTexture, this.candleHalos);
    candleL.position.set(-4.35, -1.74, -0.85);
    this._addContactShadow(this.propsGroup, -4.35, -0.85, 1.15, 1.15, 0.84);

    const candleR = createTabletopCandlestick(1.12, m, this.flameMat, this.sparkleTexture, this.candleHalos);
    candleR.position.set(4.45, -1.74, -1.15);
    this._addContactShadow(this.propsGroup, 4.45, -1.15, 1.15, 1.15, 0.84);

    const candleR2 = createTabletopCandlestick(0.68, m, this.flameMat, this.sparkleTexture, this.candleHalos);
    candleR2.position.set(5.25, -1.74, -0.25);
    this._addContactShadow(this.propsGroup, 5.25, -0.25, 1.05, 1.05, 0.82);

    const deskGiftL = createLuxuryGiftParcel(0.96, 0.62, 0.8, m.burgundyVelvet, m.brightGoldFoil);
    deskGiftL.position.set(-3.85, -1.74, 1.18);
    deskGiftL.rotation.y = 0.42;
    this._addContactShadow(this.propsGroup, -3.85, 1.18, 1.5, 1.35, 0.86);

    const deskGiftR = createLuxuryGiftParcel(0.84, 0.52, 0.74, m.emeraldVelvet, m.burnishedGold);
    deskGiftR.position.set(4.12, -1.74, 1.24);
    deskGiftR.rotation.y = -0.36;
    this._addContactShadow(this.propsGroup, 4.12, 1.24, 1.35, 1.25, 0.84);

    this.propsGroup.add(candleL, candleR, candleR2, deskGiftL, deskGiftR);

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
