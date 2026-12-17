import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { PALETTE } from '../config/palette.js';
import { createStudioEnvironment, createLuxuryMaterialLibrary } from './studioEnv.js';
import { createWalnutDeskTexture } from './materialTextures.js';

const SKY_VERTEX_SHADER = `
  varying vec3 vWorldPosition;
  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const SKY_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform float uTarotDim;
  uniform float uStarSea;
  uniform float uSanctuary;
  varying vec3 vWorldPosition;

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
    for (int i = 0; i < SKY_FBM_OCTAVES; i++) {
      v += a * noise(p);
      p = p * 2.06 + vec2(7.3, 11.9);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldPosition);
    float y = dir.y;
    float az = atan(dir.x, -dir.z); // 0 directly behind tree!

    // Rich nocturnal sapphire-pine gradient with soft alpine winter twilight mist
    vec3 zenithCol  = vec3(0.0024, 0.0068, 0.0145);
    vec3 midPine    = vec3(0.0065, 0.0235, 0.0295);
    vec3 horizonCol = vec3(0.0155, 0.056, 0.049);
    vec3 warmMist   = vec3(0.044, 0.028, 0.010);

    float elev = clamp(y, 0.0, 1.0);
    vec3 col = mix(midPine, zenithCol, smoothstep(0.05, 0.68, elev));
    float horTerm = (y - 0.02) * 5.2;
    float horBand = exp(-(horTerm * horTerm));
    col += horizonCol * horBand * (0.68 + 0.14 * sin(uTime * 0.22 + az * 2.0));
    float mistTerm = (y + 0.04) * 6.5;
    col += warmMist * exp(-(mistTerm * mistTerm)) * 0.42;

    // Early-skip expensive fbm Milky Way & Aurora curtains below the horizon or when dimmed!
    if (y > -0.04 && uTarotDim < 0.98) {
      // Subtle Milky Way cosmic stardust band arching diagonally overhead (intensifies in Star-Sea!)
      float mwCoord = dir.x * 0.62 + dir.y * 0.78 - 0.18;
      float mwTerm = mwCoord * 4.2;
      float mwBand = exp(-(mwTerm * mwTerm)) * smoothstep(0.02, 0.28, y);
      if (mwBand > 0.004) {
        float mwCloud = fbm(vec2(az * 2.6 + 1.4, y * 4.5));
        vec3 mwColor = mix(vec3(0.03, 0.08, 0.12), vec3(0.11, 0.09, 0.05), mwCloud);
        col += mwColor * mwBand * mwCloud * (0.48 + uStarSea * 0.65) * mix(0.42, 1.0, uSanctuary) * (1.0 - uTarotDim * 0.75);
      }

      // Volumetric Undulating Northern Lights (Aurora Borealis) — Emerald-Teal & Champagne-Gold Silk Curtains!
      float aurY1 = 0.24 + 0.085 * sin(az * 2.4 + uTime * 0.19) + 0.045 * cos(az * 4.1 - uTime * 0.14);
      float d1 = y - aurY1;
      float aurEnv1 = smoothstep(-0.08, 0.03, d1) * (1.0 - smoothstep(0.05, 0.36, d1));

      float aurY2 = 0.36 + 0.075 * cos(az * 1.9 - uTime * 0.15 + 1.2);
      float d2 = y - aurY2;
      float aurEnv2 = smoothstep(-0.07, 0.04, d2) * (1.0 - smoothstep(0.06, 0.34, d2));

      if (aurEnv1 > 0.004 || aurEnv2 > 0.004) {
        vec3 aurTeal    = vec3(0.02, 0.36, 0.30);
        vec3 aurEmerald = vec3(0.07, 0.68, 0.48);
        vec3 aurGold    = vec3(0.84, 0.65, 0.28);
        vec3 aurSum     = vec3(0.0);

        if (aurEnv1 > 0.004) {
          float rw1 = clamp(0.5 + 0.5 * sin(az * 17.0 + uTime * 0.36 + fbm(vec2(az * 3.2, uTime * 0.08)) * 5.2), 0.0001, 1.0);
          float ribs1 = pow(rw1, 2.2);
          float curtain1 = aurEnv1 * (0.42 + 0.58 * ribs1) * fbm(vec2(az * 2.8 - uTime * 0.07, y * 2.6));
          vec3 aCol1 = mix(aurTeal, aurEmerald, smoothstep(0.0, 0.16, d1));
          aCol1 = mix(aCol1, aurGold, smoothstep(0.14, 0.32, d1) * 0.58);
          aurSum += aCol1 * curtain1;
        }

        if (aurEnv2 > 0.004) {
          float rw2 = clamp(0.5 + 0.5 * sin(az * 13.0 - uTime * 0.28 + fbm(vec2(az * 2.5 + 4.1, uTime * 0.06)) * 4.4), 0.0, 1.0);
          float ribs2 = rw2 * rw2;
          float curtain2 = aurEnv2 * (0.38 + 0.62 * ribs2) * fbm(vec2(az * 2.2 + uTime * 0.05, y * 3.1));
          vec3 aCol2 = mix(aurEmerald, aurGold, smoothstep(0.04, 0.26, d2) * 0.72);
          aurSum += aCol2 * curtain2 * 0.72;
        }

        float aurStrength = (0.46 + uStarSea * 0.28) * mix(0.36, 1.0, uSanctuary) * (1.0 - uTarotDim * 0.84);
        float azTerm = az * 0.68;
        float azFocus = 0.55 + 0.45 * exp(-(azTerm * azTerm));
        col += aurSum * aurStrength * azFocus;
      }
    }

    // Calm dark emerald velvet backdrop in Tarot mode so the 3D card stays supreme
    col *= mix(1.0, 0.45, uTarotDim);

    // 1-LSB triangular screen-space dithering eliminates 8-bit OLED gradient banding in dark twilight skies
    float dither = (hash21(gl_FragCoord.xy) + hash21(gl_FragCoord.xy + 19.37) - 1.0) / 255.0;
    col = max(col + dither * 0.75, 0.0);

    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const STARFIELD_VERTEX = `
  attribute float aSize;
  attribute float aPhase;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uStarSea;
  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    vColor = color;
    float tw = 0.55 + 0.45 * sin(uTime * (1.4 + fract(aPhase) * 2.1) + aPhase * 6.2831);
    vTwinkle = tw;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPos;
    float sz = aSize * (0.82 + 0.34 * tw) * (1.0 + uStarSea * 0.35);
    gl_PointSize = clamp(sz * uPixelRatio * (185.0 / max(-mvPos.z, 1.0)), 1.0, 5.2);
  }
`;

const STARFIELD_FRAGMENT = `
  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;
    float core = exp(-d * d * 26.0);
    float crossRay = exp(-abs(uv.x) * 24.0) * exp(-abs(uv.y) * 5.0) +
                     exp(-abs(uv.y) * 24.0) * exp(-abs(uv.x) * 5.0);
    float halo = exp(-d * d * 7.5) * 0.42;
    float alpha = clamp(core + crossRay * 0.32 * vTwinkle + halo, 0.0, 1.0);
    gl_FragColor = vec4(vColor * (0.85 + 0.45 * vTwinkle), alpha * 0.92);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/**
 * Mobile-First 3D SceneManager for the Starlit Pine & Gilded-Relief Tarot Showcase.
 */
export class SceneManager {
  constructor(container, profile) {
    this.container = container;
    this.profile = profile;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x051012, 0.0165);

    this.width = container.clientWidth || window.innerWidth;
    this.height = container.clientHeight || window.innerHeight;
    this.isPortrait = this.height > this.width;

    this.camera = new THREE.PerspectiveCamera(this.isPortrait ? 46 : 38, this.width / this.height, 0.1, 120);
    this.cameraTargetPos = new THREE.Vector3(0, 3.6, 10.6);
    this.cameraLookTarget = new THREE.Vector3(0, 2.0, 0);
    this.currentLookAt = new THREE.Vector3(0, 2.0, 0);
    this.camera.position.copy(this.cameraTargetPos);

    this._desiredPos = new THREE.Vector3();
    this._zoomOffset = new THREE.Vector3();
    this.treeZoomTarget = 1.0;
    this.treeZoom = 1.0;
    this._preStarSeaZoom = 1.0;
    this._zoomRate = 12;
    this.parallaxPointer = { x: 0, y: 0 };
    this.smoothedParallax = { x: 0, y: 0 };
    this.windGust = 0;
    this.viewMode = 'landing'; // 'landing' | 'tree' | 'tarot'
    this.isStarSea = false;
    this.starSeaLerp = 0;
    this.tarotDimLerp = 0;
    this.landingLerp = 1;
    this.enterProgress = 0; // Unified master cinema progress: 0 (tabletop snowglobe) -> 1 (sanctuary)
    this.enterDiveAge = -1;
    this._enterDivePendingFrame = false;
    this.enterDiveDuration = 2.05;
    this.baseFov = this.isPortrait ? 46 : 38;
    this._diveStartPos = new THREE.Vector3();
    this._diveStartLook = new THREE.Vector3();

    this.currentMaxDpr = profile.maxDpr;
    this._onDprChanged = null;
    this._slowFrameAccum = 0;
    this._severeSlowAccum = 0;
    this._shadowFrameCounter = 0;
    this.useComposer = Boolean(profile.enableBloom);

    // When EffectComposer is enabled, it owns WebGL2 MSAA rendering (avoiding a redundant MSAA backbuffer).
    // On entry-level mobile GPUs (e.g. Snapdragon 4 Gen 2 / Adreno 613), direct single-pass rendering with
    // native hardware MSAA (`antialias: true`) cuts pixel bandwidth by ~75% while keeping razor-sharp edges!
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.useComposer,
      powerPreference: 'high-performance',
      alpha: false,
    });
    const initialDpr = Math.min(window.devicePixelRatio || 1, this.currentMaxDpr);
    this.renderer.setPixelRatio(initialDpr);
    this.renderer.setSize(this.width, this.height);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = profile.enableShadows !== false;
    this.renderer.shadowMap.type = profile.staticShadowsOnly ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    // On mobile GPUs: 'staticShadowsOnly' bakes shadows ONCE per scene phase (0ms/frame during animation!);
    // standard mobile updates every 3rd resting frame while paused during dive/Tarot.
    if ((this.profile.isMobile || this.profile.staticShadowsOnly) && this.renderer.shadowMap.enabled) {
      this.renderer.shadowMap.autoUpdate = false;
      this.renderer.shadowMap.needsUpdate = true;
    }

    container.appendChild(this.renderer.domElement);

    // Parisian Museum-Gallery Studio HDRI & Shared Physical Material Library
    this.studioEnv = createStudioEnvironment(this.renderer);
    this.scene.environment = this.studioEnv;
    this.materials = createLuxuryMaterialLibrary(this.profile.isMobile, this.profile.tier === 'low');

    this._setupPostProcessing();
    this._setupEnvironment();
    this._setupLights();

    this.setViewMode('landing', true);

    this._onResizeBound = () => this.resize();
    window.addEventListener('resize', this._onResizeBound);
  }

  _setupPostProcessing() {
    if (!this.useComposer) {
      this.msaaSamples = 0;
      this.composer = null;
      this.renderPass = null;
      this.bloomPass = null;
      this.outputPass = null;
      return;
    }

    const dpr = this.renderer.getPixelRatio();
    const isWebGL2 = this.renderer.capabilities.isWebGL2;
    const maxSamples = this.renderer.capabilities.maxSamples || 4;
    const samples = isWebGL2 ? Math.min(this.profile.msaaSamples ?? 4, maxSamples) : 0;
    this.msaaSamples = samples;

    // WebGL2 hardware 4× MSAA render target resolves in on-chip tile memory on mobile GPUs (TBDR),
    // eliminating jagged edges across the snowglobe, brass trims, ribbons & 3D keepsake cards!
    const rt = new THREE.WebGLRenderTarget(
      Math.max(1, Math.round(this.width * dpr)),
      Math.max(1, Math.round(this.height * dpr)),
      {
        type: THREE.HalfFloatType,
        samples,
      }
    );
    rt.texture.name = 'EffectComposer.msaa1';

    this.composer = new EffectComposer(this.renderer, rt);
    // Sync logical viewport dimensions & pixelRatio before adding passes so passes never double-multiply DPR
    this.composer.setPixelRatio(dpr);
    this.composer.setSize(this.width, this.height);

    this.renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(this.renderPass);

    if (this.profile.enableBloom) {
      // Half-resolution Bloom slashes mobile Bloom fill-rate by ~75%, more than paying for DPR 2.0 + 4× MSAA!
      const bloomScale = this.profile.bloomResolutionScale ?? (this.profile.isMobile ? 0.5 : 0.65);
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(
          Math.max(32, Math.round(this.width * dpr * bloomScale)),
          Math.max(32, Math.round(this.height * dpr * bloomScale))
        ),
        this.profile.bloomStrength,
        this.profile.bloomRadius,
        this.profile.bloomThreshold
      );
      const origBloomSetSize = this.bloomPass.setSize.bind(this.bloomPass);
      this.bloomPass.setSize = (w, h) => {
        origBloomSetSize(
          Math.max(32, Math.round(w * bloomScale)),
          Math.max(32, Math.round(h * bloomScale))
        );
      };
      this.composer.addPass(this.bloomPass);
    }

    this.outputPass = new OutputPass();
    this.composer.addPass(this.outputPass);
  }

  _setupEnvironment() {
    this.skyUniforms = {
      uTime: { value: 0 },
      uTarotDim: { value: 0 },
      uStarSea: { value: 0 },
      uSanctuary: { value: 0 },
    };
    const skyGeo = new THREE.SphereGeometry(58, 36, 28);
    const skyOctaves = this.profile.skyFbmOctaves ?? (this.profile.isMobile ? 3 : 4);
    const skyMat = new THREE.ShaderMaterial({
      vertexShader: SKY_VERTEX_SHADER,
      fragmentShader: `#define SKY_FBM_OCTAVES ${skyOctaves}\n${SKY_FRAGMENT_SHADER}`,
      uniforms: this.skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
    });
    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.skyDome);

    // Restrained, Fine Pinpoint Starfield (clean night sky so the crystal snowflakes & Starlit Pine breathe!)
    const count = Math.round(this.profile.starfieldCount * 0.72);
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const goldCol = new THREE.Color(PALETTE.champagneGold);
    const emeraldCol = new THREE.Color(0x4ef0be);
    const sapphireCol = new THREE.Color(0xa6dcff);
    const ivoryCol = new THREE.Color(0xf9f3e4);

    for (let i = 0; i < count; i++) {
      const r = 22 + Math.random() * 30;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = Math.abs(r * Math.cos(phi)) * 0.9 - 1.2;
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const pick = Math.random();
      const c = pick < 0.52 ? ivoryCol : pick < 0.78 ? goldCol : pick < 0.9 ? emeraldCol : sapphireCol;
      const b = 0.42 + Math.random() * 0.58;
      colors[i * 3] = c.r * b;
      colors[i * 3 + 1] = c.g * b;
      colors[i * 3 + 2] = c.b * b;
      sizes[i] = pick > 0.94 ? 0.34 + Math.random() * 0.24 : 0.12 + Math.random() * 0.18;
      phases[i] = Math.random() * 10.0;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    starGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    starGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    this.starUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, this.profile.maxDpr) },
      uStarSea: { value: 0 },
    };
    const starMat = new THREE.ShaderMaterial({
      vertexShader: STARFIELD_VERTEX,
      fragmentShader: STARFIELD_FRAGMENT,
      uniforms: this.starUniforms,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.starfield = new THREE.Points(starGeo, starMat);
    this.scene.add(this.starfield);

    // Distant Moonlit Alpine Mountain Silhouette Ring + Soft Luminous Winter Moon (visible in Tree / Star-Sea!)
    this.horizonGroup = new THREE.Group();
    const ringSegs = 128;
    const ridgeGeo = new THREE.CylinderGeometry(30, 32, 4.6, ringSegs, 8, true);
    const rPos = ridgeGeo.attributes.position;
    const rCols = new Float32Array(rPos.count * 3);
    const cBase = new THREE.Color(0x040d10);
    const cMid = new THREE.Color(0x0b2226);
    const cSnow = new THREE.Color(0x2d5b5e);
    const cTmp = new THREE.Color();

    for (let i = 0; i < rPos.count; i++) {
      const x = rPos.getX(i);
      const y = rPos.getY(i);
      const z = rPos.getZ(i);
      const ang = Math.atan2(z, x);
      const hFrac = (y + 2.3) / 4.6; // 0..1 bottom to top
      const p1 = 1.0 - Math.abs(Math.sin(ang * 5.0 + 0.6));
      const p2 = 1.0 - Math.abs(Math.sin(ang * 11.0 - 1.4));
      const p3 = 0.5 + 0.5 * Math.cos(ang * 23.0 + 2.1);
      const peakH = (Math.pow(p1, 1.6) * 0.56 + Math.pow(p2, 1.8) * 0.3 + p3 * 0.14) * 5.2 + 0.65;
      const newY = -2.25 + hFrac * (peakH + 1.5);
      rPos.setY(i, newY);

      if (hFrac < 0.55) cTmp.copy(cBase).lerp(cMid, hFrac / 0.55);
      else cTmp.copy(cMid).lerp(cSnow, (hFrac - 0.55) / 0.45);
      rCols[i * 3] = cTmp.r;
      rCols[i * 3 + 1] = cTmp.g;
      rCols[i * 3 + 2] = cTmp.b;
    }
    ridgeGeo.setAttribute('color', new THREE.BufferAttribute(rCols, 3));
    ridgeGeo.computeVertexNormals();
    const ridgeMesh = new THREE.Mesh(
      ridgeGeo,
      new THREE.MeshBasicMaterial({
        vertexColors: true,
        side: THREE.BackSide,
        transparent: false,
        fog: true,
      })
    );
    this.horizonGroup.add(ridgeMesh);

    // Subtle Distant Luminous Winter Moon & Soft Halo in the upper-right sky
    const moonCanvas = document.createElement('canvas');
    moonCanvas.width = 256;
    moonCanvas.height = 256;
    const mCtx = moonCanvas.getContext('2d');
    const mg = mCtx.createRadialGradient(128, 128, 10, 128, 128, 126);
    mg.addColorStop(0.0, 'rgba(255, 248, 224, 0.96)');
    mg.addColorStop(0.22, 'rgba(255, 236, 186, 0.85)');
    mg.addColorStop(0.32, 'rgba(215, 242, 230, 0.28)');
    mg.addColorStop(0.65, 'rgba(90, 195, 165, 0.08)');
    mg.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
    mCtx.fillStyle = mg;
    mCtx.fillRect(0, 0, 256, 256);
    const moonTex = new THREE.CanvasTexture(moonCanvas);
    moonTex.colorSpace = THREE.SRGBColorSpace;
    const moonSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: moonTex,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
    );
    moonSprite.position.set(5.8, 8.6, -24.0);
    moonSprite.scale.set(4.8, 4.8, 1);
    this.horizonGroup.add(moonSprite);
    this.scene.add(this.horizonGroup);

    // Polished Mirror-Lustre Dark Walnut & Inlaid Brass Celestial Sanctuary Floor:
    // Expands radially outward from beneath the marble dais as a solid liquid-gold & emerald mirror tide
    // (100% opaque inside the ripple -> cleanly occludes the receding snowglobe pedestal with ZERO X-ray ghosting!)
    const tableTex = createWalnutDeskTexture();
    const tableGeo = new THREE.CircleGeometry(38, 84);
    tableGeo.rotateX(-Math.PI / 2);
    this.floorWaveUniforms = {
      uRevealRadius: { value: 0.0 },
      uWaveGlow: { value: 0.0 },
      uFloorOpacity: { value: 0.0 },
    };
    this.pedestalTableMat = new THREE.MeshPhysicalMaterial({
      map: tableTex,
      roughness: 0.36,
      metalness: 0.24,
      clearcoat: 0.56,
      clearcoatRoughness: 0.24,
      envMapIntensity: 0.85,
      transparent: true,
      depthWrite: true,
    });
    this.pedestalTableMat.onBeforeCompile = (shader) => {
      shader.uniforms.uRevealRadius = this.floorWaveUniforms.uRevealRadius;
      shader.uniforms.uWaveGlow = this.floorWaveUniforms.uWaveGlow;
      shader.uniforms.uFloorOpacity = this.floorWaveUniforms.uFloorOpacity;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vFloorWorldPos;')
        .replace(
          '#include <project_vertex>',
          '#include <project_vertex>\nvFloorWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;'
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nuniform float uRevealRadius;\nuniform float uWaveGlow;\nuniform float uFloorOpacity;\nvarying vec3 vFloorWorldPos;'
        )
        .replace(
          '#include <dithering_fragment>',
          `
          float rDist = length(vFloorWorldPos.xz);
          float revealMask = 1.0;
          float waveRing = 0.0;
          if (uRevealRadius < 40.5) {
            revealMask = 1.0 - smoothstep(uRevealRadius - 3.6, uRevealRadius + 0.5, rDist);
            float wTerm = (rDist - (uRevealRadius - 1.15)) * 0.92;
            waveRing = exp(-(wTerm * wTerm)) * uWaveGlow;
          }
          float finalAlpha = revealMask * uFloorOpacity;
          if (finalAlpha < 0.012) discard;
          gl_FragColor.rgb += mix(vec3(0.14, 0.72, 0.56), vec3(1.0, 0.86, 0.54), 0.65) * waveRing * 0.28;
          gl_FragColor.a *= finalAlpha;
          #include <dithering_fragment>
          `
        );
    };
    this.pedestalTable = new THREE.Mesh(tableGeo, this.pedestalTableMat);
    this.pedestalTable.position.y = -0.32;
    this.pedestalTable.receiveShadow = true;
    this.pedestalTable.renderOrder = -2;
    this.pedestalTable.visible = false;
    this.scene.add(this.pedestalTable);

    // Subtle glowing gold inlaid celestial compass floor rings rippling outward on sanctuary awakening
    this.floorRings = new THREE.Group();
    this.floorRings.position.y = -0.312;
    this.floorRingSpecs = [];
    [2.75, 4.15, 6.2].forEach((r, idx) => {
      const targetOpacity = idx === 0 ? 0.42 : 0.2;
      const mat = new THREE.MeshBasicMaterial({
        color: idx === 0 ? 0xdcb466 : 0x4b8f7a,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(r - (idx === 0 ? 0.022 : 0.012), r + (idx === 0 ? 0.022 : 0.012), 96),
        mat
      );
      ring.rotation.x = -Math.PI / 2;
      ring.renderOrder = -1;
      this.floorRings.add(ring);
      this.floorRingSpecs.push({ mesh: ring, mat, targetOpacity, idx });
    });
    this.floorRings.visible = false;
    this.scene.add(this.floorRings);
  }

  _setupLights() {
    this.hemiLight = new THREE.HemisphereLight(0x3a7e67, 0x091511, 0.58);
    this.scene.add(this.hemiLight);

    // 1. Editorial Warm Champagne Key Light casting crisp soft shadows (skipped on entry-level GPUs where baked contact shadows shine!)
    this.keyLight = new THREE.DirectionalLight(0xffe7bf, 2.05);
    this.keyLight.position.set(5.0, 8.6, 5.8);
    this.keyLight.castShadow = this.renderer.shadowMap.enabled;
    this.keyLight.shadow.mapSize.set(this.profile.shadowMapSize, this.profile.shadowMapSize);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 25;
    const d = 5.6;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.00045;
    this.keyLight.shadow.normalBias = 0.025;
    this.scene.add(this.keyLight);

    // 2. Cool Nocturnal Emerald Rim Light
    this.rimLight = new THREE.DirectionalLight(0x2be0a8, 1.12);
    this.rimLight.position.set(-6.0, 5.2, -5.0);
    this.scene.add(this.rimLight);

    // 3. Soft Front-Left Warm Candlelit Fill
    this.fillLight = new THREE.DirectionalLight(0xe5c282, 0.72);
    this.fillLight.position.set(-3.6, 3.2, 6.4);
    this.scene.add(this.fillLight);

    // 4. Warm Practical Tree Hearth Accent (kept INSIDE tree z = 0.25 so it NEVER touches the Tarot plane at z = 0.92!)
    this.treeCoreLight = new THREE.PointLight(0xffd27e, 1.8, 7.6, 1.85);
    this.treeCoreLight.position.set(0, 1.18, 0.25);
    this.scene.add(this.treeCoreLight);
  }

  setParallaxPointer(nx, ny) {
    this.parallaxPointer.x = THREE.MathUtils.clamp(nx, -1, 1);
    this.parallaxPointer.y = THREE.MathUtils.clamp(ny, -1, 1);
  }

  adjustTreeZoom(scaleFactor) {
    if (this.viewMode !== 'tree' || this.enterDiveAge >= 0) return;
    if (!Number.isFinite(scaleFactor) || scaleFactor <= 0) return;
    this._zoomRate = 12;
    this.treeZoomTarget = THREE.MathUtils.clamp(this.treeZoomTarget * scaleFactor, 0.5, 1.3);
  }

  setStarSeaMode(scattered) {
    const next = Boolean(scattered);
    if (this.isStarSea !== next) {
      this._zoomRate = 4.6;
      if (next) {
        this._preStarSeaZoom = this.treeZoomTarget;
        // Automatically pull back to exact 0.7x of Christmas Tree focal framing to showcase the full Star-Sea!
        this.treeZoomTarget = 0.7;
      } else {
        this.treeZoomTarget = this._preStarSeaZoom ?? 1.0;
      }
    }
    this.isStarSea = next;
    if (this.viewMode === 'tree') {
      this.setViewMode('tree', false);
    }
  }

  /**
   * Pre-compiles ALL WebGL2 shaders & pipelines on startup (including sanctuary floor, floor rings,
   * outer lanterns, Star-Sea nebula/shockwave & 3D Tarot card) so mobile transitions NEVER freeze!
   */
  warmupScene(extraObjects = []) {
    const targets = [this.pedestalTable, this.floorRings, ...extraObjects].filter(Boolean);
    const savedVis = targets.map((obj) => ({ obj, visible: obj.visible }));
    try {
      targets.forEach((obj) => {
        obj.visible = true;
      });
      this.renderer.compile(this.scene, this.camera);
    } catch {
      // Non-fatal fallback
    } finally {
      savedVis.forEach(({ obj, visible }) => {
        obj.visible = visible;
      });
    }
    // Pre-allocate MSAA / Bloom composer buffers (or direct WebGL pipeline) before first visible frame
    this._renderLiveFrame();
  }

  _renderLiveFrame() {
    if (this.useComposer && this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  enterFromLanding() {
    this._diveStartPos.copy(this.camera.position);
    this._diveStartLook.copy(this.currentLookAt);
    this.enterDiveAge = 0;
    this._enterDivePendingFrame = true;
    this.setViewMode('tree', false);
  }

  setViewMode(mode = 'tree', immediate = false) {
    this.viewMode = mode === 'tarot' ? 'tarot' : mode === 'landing' ? 'landing' : 'tree';
    const p = this.isPortrait;
    const aspect = this.width / Math.max(1, this.height);
    // Continuous narrow-phone compensation (360×800 / 390×844 / 430×932 / 375×667) so horizontal edges never clip!
    const narrowBoost = p ? THREE.MathUtils.clamp((0.52 - aspect) * 14.5, 0, 2.8) : 0;

    let pos;
    let look;
    if (this.viewMode === 'tarot') {
      // Generous portrait-first Tarot framing with clean velvet margins even during ±14.5° sway & drag tilt!
      pos = p ? [0.0, 2.38, 7.85 + narrowBoost * 0.62] : [0.0, 2.28, 8.15];
      look = p ? [0.0, 2.22, 0.92] : [0.0, 2.18, 0.92];
    } else if (this.viewMode === 'landing') {
      // Elevated 3/4 candlelit tabletop vantage (~6.5° downward gaze) revealing the gleaming walnut wood grain,
      // emerald velvet mat, grounded shadows, wax-sealed envelope, brass votive & full crystal snowglobe!
      pos = p ? [0.0, 3.32, 18.3 + narrowBoost * 0.95] : [0.0, 3.22, 19.0];
      look = p ? [0.0, 1.06, 0.0] : [0.0, 1.34, 0.0];
    } else if (this.isStarSea) {
      // Same base distance as Christmas Tree mode (so treeZoom = 0.7 yields exact 0.7x focal panorama!),
      // lifting gaze smoothly to frame the elevated Star-Sea galaxy & 3 rings cleanly above the dais!
      pos = p ? [0.0, 5.12, 11.2 + narrowBoost * 0.72] : [0.0, 4.52, 9.65];
      look = p ? [0.0, 3.38, 0.0] : [0.0, 3.26, 0.0];
    } else {
      // Hero Starlit Pine Sanctuary framing showing Moravian Crown Star down to 7 zero-clip luxury gifts & 4 lanterns!
      pos = p ? [0.0, 3.82, 11.2 + narrowBoost * 0.72] : [0.0, 3.28, 9.65];
      look = p ? [0.0, 2.02, 0.0] : [0.0, 1.92, 0.0];
    }

    this.cameraTargetPos.set(...pos);
    this.cameraLookTarget.set(...look);

    if (immediate) {
      this.camera.position.copy(this.cameraTargetPos);
      this.currentLookAt.copy(this.cameraLookTarget);
      this.camera.lookAt(this.currentLookAt);
    }
  }

  resize() {
    this.width = this.container.clientWidth || window.innerWidth;
    this.height = this.container.clientHeight || window.innerHeight;
    this.isPortrait = this.height > this.width;

    this.camera.aspect = this.width / this.height;
    this.baseFov = this.isPortrait ? 46 : 38;
    this.camera.fov = this.baseFov;
    this.camera.updateProjectionMatrix();

    const dpr = Math.min(window.devicePixelRatio || 1, this.currentMaxDpr);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(this.width, this.height);
    if (this.useComposer && this.composer) {
      this.composer.setPixelRatio(dpr);
      this.composer.setSize(this.width, this.height);
    }
    if (this.starUniforms) {
      this.starUniforms.uPixelRatio.value = dpr;
    }
    if (this._onDprChanged) {
      this._onDprChanged(dpr);
    }

    this.setViewMode(this.viewMode, false);
  }

  /**
   * 2-Stage Adaptive Mobile Performance Governor:
   *  - Stage 1: If sustained < 34 FPS, smoothly step DPR down toward `profile.minDpr`.
   *  - Stage 2: If an unrecognized budget GPU still runs < 28 FPS at `minDpr`, drop multi-pass
   *             Bloom & dynamic shadow maps and enable lightweight UI mode automatically!
   */
  monitorAdaptiveDpr(rawDt, elapsed) {
    if (!this.profile.isMobile || elapsed < 2.2) return;
    const minDpr = this.profile.minDpr ?? 1.25;

    if (rawDt > 0.029) {
      this._slowFrameAccum += rawDt;
      if (this.currentMaxDpr > minDpr + 0.01 && this._slowFrameAccum >= 1.6) {
        this._slowFrameAccum = 0;
        this.currentMaxDpr = Math.max(minDpr, Number((this.currentMaxDpr - 0.25).toFixed(2)));
        const dpr = Math.min(window.devicePixelRatio || 1, this.currentMaxDpr);
        this.renderer.setPixelRatio(dpr);
        this.renderer.setSize(this.width, this.height);
        if (this.useComposer && this.composer) {
          this.composer.setPixelRatio(dpr);
          this.composer.setSize(this.width, this.height);
        }
        if (this.starUniforms) {
          this.starUniforms.uPixelRatio.value = dpr;
        }
        if (this._onDprChanged) {
          this._onDprChanged(dpr);
        }
      } else if (this.currentMaxDpr <= minDpr + 0.01 && rawDt > 0.036 && this.useComposer) {
        this._severeSlowAccum += rawDt;
        if (this._severeSlowAccum >= 1.8) {
          this._severeSlowAccum = 0;
          this.useComposer = false;
          this.renderer.shadowMap.enabled = false;
          this.keyLight.castShadow = false;
          this.renderer.toneMappingExposure = 1.1;
          document.body.classList.add('perf-low');
          if (this.bloomPass) {
            this.bloomPass.dispose();
            this.bloomPass = null;
          }
          if (this.composer) {
            this.composer.renderTarget1?.dispose();
            this.composer.renderTarget2?.dispose();
            this.composer = null;
          }
        }
      }
    } else {
      this._slowFrameAccum = Math.max(0, this._slowFrameAccum - rawDt * 0.65);
      this._severeSlowAccum = Math.max(0, this._severeSlowAccum - rawDt * 0.8);
    }
  }

  update(dt, elapsed) {
    const isTarot = this.viewMode === 'tarot';
    const isLanding = this.viewMode === 'landing';
    const lightEase = 1 - Math.exp(-4.5 * dt);

    this.tarotDimLerp = THREE.MathUtils.lerp(this.tarotDimLerp, isTarot ? 1 : 0, lightEase);
    this.starSeaLerp = THREE.MathUtils.lerp(this.starSeaLerp, !isTarot && !isLanding && this.isStarSea ? 1 : 0, lightEase);
    this.landingLerp = THREE.MathUtils.lerp(this.landingLerp, isLanding ? 1 : 0, 1 - Math.exp(-2.8 * dt));

    // Advance unified 4-Act Cinematic Entry Progress (`0` on landing -> `1` inside sanctuary)
    // Skip first-tick click delta & clamp max step per frame so mobile browsers NEVER stutter or skip the dive!
    let portalBreath = 0;
    if (this.enterDiveAge >= 0) {
      if (this._enterDivePendingFrame) {
        this._enterDivePendingFrame = false;
      } else {
        this.enterDiveAge += Math.min(dt, 0.032);
      }
      this.enterProgress = Math.min(1, this.enterDiveAge / this.enterDiveDuration);
      // Gentle optical glass-pass-through halation & FOV breath cresting right as camera crosses the glass dome
      portalBreath = Math.pow(
        Math.sin(THREE.MathUtils.clamp((this.enterProgress - 0.14) / 0.56, 0, 1) * Math.PI),
        1.6
      );
    } else {
      this.enterProgress = isLanding ? 0 : 1;
    }

    const u = this.enterProgress;

    this.skyUniforms.uTime.value = elapsed;
    this.skyUniforms.uTarotDim.value = this.tarotDimLerp;
    this.skyUniforms.uStarSea.value = this.starSeaLerp + portalBreath * 0.28;
    this.skyUniforms.uSanctuary.value = THREE.MathUtils.smoothstep(u, 0.22, 0.84);

    if (this.starUniforms) {
      this.starUniforms.uTime.value = elapsed;
      this.starUniforms.uStarSea.value = this.starSeaLerp + portalBreath * 0.25;
    }
    this.starfield.rotation.y = elapsed * (0.008 + this.starSeaLerp * 0.018);

    // Silky mist-feathered Sanctuary mirror floor emergence — stays cleanly above the descending snowglobe base (-0.34)!
    const tidePhase = THREE.MathUtils.smoothstep(u, 0.16, 0.72);
    if (this.pedestalTable && this.floorWaveUniforms) {
      this.pedestalTable.visible = tidePhase > 0.004;
      this.pedestalTable.position.y = THREE.MathUtils.lerp(-0.345, -0.32, THREE.MathUtils.smoothstep(tidePhase, 0.0, 0.42));
      this.floorWaveUniforms.uRevealRadius.value = 1.88 + Math.pow(tidePhase, 1.55) * 41.0;
      const glowEnv = Math.sin(THREE.MathUtils.clamp(tidePhase / 0.84, 0, 1) * Math.PI);
      this.floorWaveUniforms.uWaveGlow.value = glowEnv * glowEnv;
      this.floorWaveUniforms.uFloorOpacity.value = THREE.MathUtils.smoothstep(tidePhase, 0.0, 0.3);
    }
    if (this.horizonGroup) {
      this.horizonGroup.visible = this.tarotDimLerp < 0.88;
    }
    // Sequential water-ripple outward awakening of the 3 inlaid golden compass floor rings!
    if (this.floorRings && this.floorRingSpecs) {
      const ringsActive = u > 0.40 && this.tarotDimLerp < 0.86;
      this.floorRings.visible = ringsActive;
      this.floorRings.rotation.y = elapsed * (0.04 + this.starSeaLerp * 0.03);
      if (ringsActive) {
        const tarotFade = 1 - THREE.MathUtils.smoothstep(this.tarotDimLerp, 0.1, 0.82);
        const starBoost = 1 + this.starSeaLerp * 0.35;
        this.floorRingSpecs.forEach(({ mesh, mat, targetOpacity, idx }) => {
          const rStart = 0.42 + idx * 0.08;
          const rPhase = THREE.MathUtils.smoothstep(u, rStart, rStart + 0.32);
          const easeOut = 1 - Math.pow(1 - rPhase, 3);
          mesh.scale.setScalar(0.68 + 0.32 * easeOut);
          mat.opacity = Math.min(0.68, targetOpacity * easeOut * tarotFade * starBoost);
        });
      }
    }

    this.windGust =
      Math.sin(elapsed * 0.43) * 0.55 +
      Math.sin(elapsed * 1.17 + 1.3) * 0.3 +
      Math.cos(elapsed * 2.13) * 0.15;

    // Subtle parallax in Tree mode; keep camera ultra-steady in Tarot mode so the card's own sway shines!
    const parallaxScale =
      this.profile.reducedMotion || this.viewMode === 'tarot' ? 0.05 : 0.3;
    this.smoothedParallax.x = THREE.MathUtils.lerp(
      this.smoothedParallax.x,
      this.parallaxPointer.x * parallaxScale,
      Math.min(1, dt * 3.5)
    );
    this.smoothedParallax.y = THREE.MathUtils.lerp(
      this.smoothedParallax.y,
      this.parallaxPointer.y * parallaxScale * 0.45,
      Math.min(1, dt * 3.5)
    );

    if (this.enterDiveAge >= 0) {
      // C2-continuous Quintic Smootherstep Steadicam Dive (zero initial jerk, silky glass pass-through, zero-seam settle!)
      const dive = u * u * u * (u * (u * 6 - 15) + 10);
      const craneBell = Math.sin(dive * Math.PI);
      const craneArc = craneBell * craneBell;
      const craneArcX = craneArc * (this.isPortrait ? 0.22 : 0.4);
      const craneLiftY = craneArc * 0.24;
      const settleBreathY = Math.sin(elapsed * 0.58) * 0.025 * dive;

      this.camera.position.lerpVectors(this._diveStartPos, this.cameraTargetPos, dive);
      this.camera.position.x += craneArcX + this.smoothedParallax.x * dive;
      this.camera.position.y += craneLiftY + this.smoothedParallax.y * dive + settleBreathY;

      this.currentLookAt.lerpVectors(this._diveStartLook, this.cameraLookTarget, dive);
      this.camera.lookAt(this.currentLookAt);

      // Velvety anamorphic wide-angle breath (+3.6 deg) right as the lens glides through the crystal dome wall!
      const targetFov = this.baseFov + portalBreath * 3.6;
      if (Math.abs(this.camera.fov - targetFov) > 0.015) {
        this.camera.fov = targetFov;
        this.camera.updateProjectionMatrix();
      }

      if (u >= 1) {
        this.enterDiveAge = -1;
        this.camera.fov = this.baseFov;
        this.camera.updateProjectionMatrix();
        if (this.renderer.shadowMap.enabled) {
          this.renderer.shadowMap.needsUpdate = true;
        }
      }
    } else {
      let targetFov = this.baseFov;
      const breathY = this.viewMode === 'tarot' ? 0 : Math.sin(elapsed * 0.58) * 0.025;

      if (this.viewMode === 'tree') {
        this.treeZoom = THREE.MathUtils.lerp(
          this.treeZoom,
          this.treeZoomTarget,
          1 - Math.exp(-(this._zoomRate || 10) * dt)
        );
        this._zoomOffset.subVectors(this.cameraTargetPos, this.cameraLookTarget);
        const baseDist = this._zoomOffset.length();
        const desiredDist = baseDist / this.treeZoom;
        const maxSafeDist = 25.0;
        const actualDist = Math.min(desiredDist, maxSafeDist);
        const fovRem = desiredDist / Math.max(actualDist, 0.001);

        this._zoomOffset.multiplyScalar(actualDist / Math.max(baseDist, 0.001));
        this._desiredPos.copy(this.cameraLookTarget).add(this._zoomOffset);
        this._desiredPos.x += this.smoothedParallax.x;
        this._desiredPos.y += this.smoothedParallax.y + breathY;

        if (fovRem > 1.0005) {
          targetFov = THREE.MathUtils.radToDeg(
            2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(this.baseFov * 0.5)) * fovRem)
          );
        }
      } else {
        this._desiredPos.set(
          this.cameraTargetPos.x + this.smoothedParallax.x,
          this.cameraTargetPos.y + this.smoothedParallax.y + breathY,
          this.cameraTargetPos.z
        );
      }

      if (Math.abs(this.camera.fov - targetFov) > 0.02) {
        this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, 1 - Math.exp(-10 * dt));
        this.camera.updateProjectionMatrix();
      }

      const isActivelyZooming =
        this.viewMode === 'tree' && Math.abs(this.treeZoomTarget - this.treeZoom) > 0.004;
      const camSmooth = 1 - Math.exp(-(isActivelyZooming ? Math.max(5.2, this._zoomRate * 0.82) : 4.2) * dt);
      this.camera.position.lerp(this._desiredPos, camSmooth);
      this.currentLookAt.lerp(this.cameraLookTarget, 1 - Math.exp(-4.5 * dt));
      this.camera.lookAt(this.currentLookAt);
    }

    // Modulate scene lights & bloom cleanly across Landing Portal -> Sanctuary -> Star-Sea -> Tarot!
    const flicker = Math.sin(elapsed * 3.1) * 0.1 + Math.cos(elapsed * 6.7) * 0.045;
    this.treeCoreLight.intensity = THREE.MathUtils.lerp(
      this.treeCoreLight.intensity,
      isTarot ? 0.0 : (this.isStarSea ? 2.45 : 1.85 + portalBreath * 0.75) + flicker,
      lightEase
    );
    this.hemiLight.intensity = THREE.MathUtils.lerp(
      this.hemiLight.intensity,
      isTarot ? 0.98 : 0.62 + portalBreath * 0.12,
      lightEase
    );
    this.keyLight.intensity = THREE.MathUtils.lerp(
      this.keyLight.intensity,
      isTarot ? 1.06 : 2.1,
      lightEase
    );
    this.fillLight.intensity = THREE.MathUtils.lerp(
      this.fillLight.intensity,
      isTarot ? 0.72 : 0.78,
      lightEase
    );
    if (this.bloomPass) {
      this.bloomPass.threshold = THREE.MathUtils.lerp(
        this.bloomPass.threshold,
        isTarot
          ? 0.975
          : this.isStarSea
            ? Math.max(0.76, this.profile.bloomThreshold - 0.1)
            : this.profile.bloomThreshold - portalBreath * 0.06,
        lightEase
      );
      this.bloomPass.strength = THREE.MathUtils.lerp(
        this.bloomPass.strength,
        isTarot
          ? 0.06
          : this.isStarSea
            ? this.profile.bloomStrength + 0.14
            : this.profile.bloomStrength + 0.03 + portalBreath * 0.16,
        lightEase
      );
    }
  }

  render() {
    if (this.profile.isMobile && this.renderer.shadowMap.enabled && !this.profile.staticShadowsOnly) {
      // Skip shadow-map re-renders during Tarot mode & Landing->Tree dive; refresh every 3rd frame while resting!
      if (this.viewMode !== 'tarot' && this.enterDiveAge < 0) {
        this._shadowFrameCounter = (this._shadowFrameCounter + 1) % 3;
        if (this._shadowFrameCounter === 0) {
          this.renderer.shadowMap.needsUpdate = true;
        }
      }
    }
    this._renderLiveFrame();
  }

  /**
   * Live 3D Studio Photograph Capture ("实机拍摄"):
   * Renders the actual physical 3D beveled keepsake card (front OR bespoke 3D back) inside the
   * live studio HDRI, sweeping raking relief lights, 16-step parallax portal, museum crystal glass
   * reflection, and ACES + subtle Bloom post-processing at crisp MSAA 1080×1820 portrait resolution.
   * Synchronous & non-destructive: original renderer size, DPR, camera, card pose, and visibility
   * are restored before control returns to the browser (zero visible screen flicker).
   */
  captureCardStudioPhoto(tarotCard3D, options = {}) {
    if (!tarotCard3D || !tarotCard3D.activeCard) return null;

    const width = options.width || 1080;
    const height = options.height || 1820;
    const side = options.side === 'front' ? 'front' : options.side === 'back' ? 'back' : tarotCard3D.isFlipped ? 'back' : 'front';
    const captureBack = side === 'back';
    const preset = options.anglePreset || 'live';
    const hideObjects = Array.isArray(options.hideObjects) ? options.hideObjects : [];

    // 1. Snapshot ALL mutable state so restoration is 100% lossless
    const origSize = this.renderer.getSize(new THREE.Vector2());
    const origDpr = this.renderer.getPixelRatio();
    const origGroupVis = tarotCard3D.group.visible;
    const origPivotPos = tarotCard3D.cardPivot.position.clone();
    const origPivotRot = tarotCard3D.cardPivot.rotation.clone();
    const origPivotScale = tarotCard3D.cardPivot.scale.clone();

    const origKeyLightPos = tarotCard3D.reliefKeyLight.position.clone();
    const origKeyLightInt = tarotCard3D.reliefKeyLight.intensity;
    const origRimLightPos = tarotCard3D.reliefRimLight.position.clone();
    const origRimLightInt = tarotCard3D.reliefRimLight.intensity;

    const origAuraPos = tarotCard3D.auraPoints.position.clone();
    const origAuraOp = tarotCard3D.auraMat.opacity;
    const origHoloVis = tarotCard3D.holoPoints.visible;
    const origHoloOp = tarotCard3D.holoMat.opacity;
    const origPortalTime = tarotCard3D.portalUniforms.uTime.value;
    const origGlassTime = tarotCard3D.glassUniforms.uTime.value;

    const origSkyTarotDim = this.skyUniforms.uTarotDim.value;
    const origStarDpr = this.starUniforms ? this.starUniforms.uPixelRatio.value : 1;
    const origHorizonVis = this.horizonGroup ? this.horizonGroup.visible : false;
    const origRingsVis = this.floorRings ? this.floorRings.visible : false;
    const origTableVis = this.pedestalTable ? this.pedestalTable.visible : false;
    const origTreeCoreInt = this.treeCoreLight.intensity;
    const origHemiInt = this.hemiLight.intensity;
    const origSceneKeyPos = this.keyLight.position.clone();
    const origSceneKeyInt = this.keyLight.intensity;
    const origFillPos = this.fillLight.position.clone();
    const origFillInt = this.fillLight.intensity;
    const origRimPos = this.rimLight.position.clone();
    const origRimInt = this.rimLight.intensity;

    const savedHideVis = hideObjects.map((obj) => ({ obj, visible: obj ? obj.visible : false }));

    let rt = null;
    let photoComposer = null;
    let photoBloom = null;
    let photoOutput = null;
    let fullResOverride = null;

    try {
      // Upgrade mobile/low-end textures temporarily to full desktop flagship 1080×1820 + 920×1080 for this 1-shot PNG!
      if (typeof tarotCard3D.createFullResPhotoOverride === 'function') {
        fullResOverride = tarotCard3D.createFullResPhotoOverride(tarotCard3D.activeCard, side);
        fullResOverride?.apply();
      }

      // 2. Isolate clean dark-emerald studio backdrop (zero horizon line, zero stray particles over text)
      savedHideVis.forEach(({ obj }) => {
        if (obj) obj.visible = false;
      });
      if (this.horizonGroup) this.horizonGroup.visible = false;
      if (this.floorRings) this.floorRings.visible = false;
      if (this.pedestalTable) this.pedestalTable.visible = false;

      this.skyUniforms.uTarotDim.value = 1.0;
      if (this.starUniforms) this.starUniforms.uPixelRatio.value = 1.4;

      // 3. Dead-straight-on full-frame card pose (zero perspective trapezoid skew!)
      const heroY = 2.38;
      const heroZ = 0.92;
      const baseFlip = captureBack ? Math.PI : 0;

      tarotCard3D.group.visible = true;
      tarotCard3D.cardPivot.position.set(0, heroY, heroZ);
      tarotCard3D.cardPivot.scale.setScalar(1.0);
      tarotCard3D.cardPivot.rotation.set(0, baseFlip, 0);
      tarotCard3D.cardPivot.updateMatrixWorld(true);

      // 4. Dedicated Macro Jewelry-Studio Raking Lighting crafted specifically for straight-on 3D relief:
      // Shallow ~40° grazing incidence catches every 3D gold pearl, gothic arch wall, embossed letter,
      // velvet damask sheen, and rounded brass bevel with sculptural highlight-to-shadow contrast!
      this.treeCoreLight.intensity = 0;
      this.hemiLight.intensity = 0.78;

      if (preset === 'right') {
        // Upper-right warm champagne raking key + lower-left emerald rim kicker
        tarotCard3D.reliefKeyLight.position.set(2.75, heroY + 2.35, heroZ + 2.15);
        tarotCard3D.reliefKeyLight.intensity = 1.95;
        tarotCard3D.reliefRimLight.position.set(-2.95, heroY - 1.55, heroZ + 1.85);
        tarotCard3D.reliefRimLight.intensity = 0.82;
        this.keyLight.position.set(-2.1, heroY + 3.4, heroZ + 3.2);
        this.keyLight.intensity = 1.02;
        this.fillLight.position.set(2.4, heroY - 1.1, heroZ + 3.3);
        this.fillLight.intensity = 0.56;
        this.rimLight.position.set(-3.4, heroY + 1.4, heroZ + 1.4);
        this.rimLight.intensity = 0.78;
        tarotCard3D.glassUniforms.uTime.value = 4.65;
      } else if (preset === 'top') {
        // High cathedral zenith spotlight + balanced velvet side fill
        tarotCard3D.reliefKeyLight.position.set(0.45, heroY + 3.65, heroZ + 2.3);
        tarotCard3D.reliefKeyLight.intensity = 2.08;
        tarotCard3D.reliefRimLight.position.set(-2.6, heroY - 1.9, heroZ + 2.0);
        tarotCard3D.reliefRimLight.intensity = 0.72;
        this.keyLight.position.set(-1.6, heroY + 3.2, heroZ + 3.4);
        this.keyLight.intensity = 0.96;
        this.fillLight.position.set(2.3, heroY - 0.8, heroZ + 3.4);
        this.fillLight.intensity = 0.62;
        this.rimLight.position.set(3.2, heroY + 1.2, heroZ + 1.6);
        this.rimLight.intensity = 0.68;
        tarotCard3D.glassUniforms.uTime.value = 2.15;
      } else {
        // 'signature' (Default Best Single Studio Light):
        // Shallow upper-left warm champagne raking key carves crisp speculars onto every 3D pearl,
        // corner scroll, arch rim & hot-stamped Chinese/English gold foil, balanced by lower-right
        // nocturnal emerald rim luster and a diagonal museum skylight sheen across the crystal arch!
        tarotCard3D.reliefKeyLight.position.set(-2.75, heroY + 2.35, heroZ + 2.15);
        tarotCard3D.reliefKeyLight.intensity = 1.95;
        tarotCard3D.reliefRimLight.position.set(2.95, heroY - 1.55, heroZ + 1.85);
        tarotCard3D.reliefRimLight.intensity = 0.82;
        this.keyLight.position.set(2.15, heroY + 3.45, heroZ + 3.25);
        this.keyLight.intensity = 1.02;
        this.fillLight.position.set(-2.35, heroY - 1.15, heroZ + 3.35);
        this.fillLight.intensity = 0.56;
        this.rimLight.position.set(3.4, heroY + 1.35, heroZ + 1.45);
        this.rimLight.intensity = 0.78;
        tarotCard3D.glassUniforms.uTime.value = 0.85;
      }

      tarotCard3D.auraPoints.position.set(0, heroY, heroZ);
      tarotCard3D.auraMat.opacity = 0.25;
      tarotCard3D.holoPoints.visible = !captureBack;
      tarotCard3D.holoMat.opacity = 0.34;

      // 5. Telephoto macro lens (fov = 22°) framing the full 3D card edge-to-edge (99.4% frame fill)
      // while preserving true 3D recessed shadow-box depth inside the gothic arch!
      const photoCam = new THREE.PerspectiveCamera(22, width / height, 0.1, 120);
      const faceZ = heroZ + (captureBack ? 0.062 : 0.082);
      photoCam.position.set(0, heroY, faceZ + 9.56);
      photoCam.lookAt(0, heroY, heroZ);
      photoCam.updateMatrixWorld(true);

      // 6. Always render full flagship 4× MSAA + golden Bloom + ACES Filmic OutputPass for saved PNGs on ALL devices!
      this.renderer.setPixelRatio(1);
      this.renderer.setSize(width, height, false);

      const samples = this.renderer.capabilities.isWebGL2
        ? Math.min(4, this.renderer.capabilities.maxSamples || 4)
        : 0;
      rt = new THREE.WebGLRenderTarget(width, height, {
        type: THREE.HalfFloatType,
        samples,
      });

      photoComposer = new EffectComposer(this.renderer, rt);
      photoComposer.setPixelRatio(1);
      photoComposer.setSize(width, height);
      photoComposer.addPass(new RenderPass(this.scene, photoCam));

      photoBloom = new UnrealBloomPass(new THREE.Vector2(width, height), 0.072, 0.36, 0.955);
      photoComposer.addPass(photoBloom);

      photoOutput = new OutputPass();
      photoComposer.addPass(photoOutput);
      photoComposer.render();

      return this.renderer.domElement.toDataURL('image/png');
    } catch (err) {
      console.warn('[SceneManager] 3D studio photo capture fallback:', err);
      return null;
    } finally {
      fullResOverride?.restoreAndDispose();
      if (photoBloom) photoBloom.dispose();
      if (photoOutput) photoOutput.dispose();
      if (photoComposer) {
        photoComposer.renderTarget1?.dispose();
        photoComposer.renderTarget2?.dispose();
      } else if (rt) {
        rt.dispose();
      }

      // Restore live viewport, lighting, card pose, and visibility seamlessly
      this.renderer.setPixelRatio(origDpr);
      this.renderer.setSize(origSize.x, origSize.y, false);

      tarotCard3D.group.visible = origGroupVis;
      tarotCard3D.cardPivot.position.copy(origPivotPos);
      tarotCard3D.cardPivot.rotation.copy(origPivotRot);
      tarotCard3D.cardPivot.scale.copy(origPivotScale);
      tarotCard3D.cardPivot.updateMatrixWorld(true);

      tarotCard3D.reliefKeyLight.position.copy(origKeyLightPos);
      tarotCard3D.reliefKeyLight.intensity = origKeyLightInt;
      tarotCard3D.reliefRimLight.position.copy(origRimLightPos);
      tarotCard3D.reliefRimLight.intensity = origRimLightInt;

      tarotCard3D.auraPoints.position.copy(origAuraPos);
      tarotCard3D.auraMat.opacity = origAuraOp;
      tarotCard3D.holoPoints.visible = origHoloVis;
      tarotCard3D.holoMat.opacity = origHoloOp;
      tarotCard3D.portalUniforms.uTime.value = origPortalTime;
      tarotCard3D.glassUniforms.uTime.value = origGlassTime;

      this.skyUniforms.uTarotDim.value = origSkyTarotDim;
      if (this.starUniforms) this.starUniforms.uPixelRatio.value = origStarDpr;
      if (this.horizonGroup) this.horizonGroup.visible = origHorizonVis;
      if (this.floorRings) this.floorRings.visible = origRingsVis;
      if (this.pedestalTable) this.pedestalTable.visible = origTableVis;
      this.treeCoreLight.intensity = origTreeCoreInt;
      this.hemiLight.intensity = origHemiInt;
      this.keyLight.position.copy(origSceneKeyPos);
      this.keyLight.intensity = origSceneKeyInt;
      this.fillLight.position.copy(origFillPos);
      this.fillLight.intensity = origFillInt;
      this.rimLight.position.copy(origRimPos);
      this.rimLight.intensity = origRimInt;

      savedHideVis.forEach(({ obj, visible }) => {
        if (obj) obj.visible = visible;
      });

      // Immediately repopulate live WebGL buffer so the screen never flashes
      this._renderLiveFrame();
    }
  }

  dispose() {
    window.removeEventListener('resize', this._onResizeBound);
    this.renderer.dispose();
  }
}
