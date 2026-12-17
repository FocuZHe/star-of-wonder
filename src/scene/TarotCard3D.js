import * as THREE from 'three';

const CARD_W = 2.18;
const CARD_H = 3.68;
const CARD_R = 0.13;
const TEX_W = 1080;
const TEX_H = 1820;

const ARCH_PX = {
  left: 118,
  top: 186,
  width: 844,
  height: 986,
  springY: 478,
};

function pxToWorldX(px) {
  return (px / TEX_W - 0.5) * CARD_W;
}
function pxToWorldY(py) {
  return (0.5 - py / TEX_H) * CARD_H;
}

function easeOutQuint(t) {
  return 1 - Math.pow(1 - t, 5);
}
function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function createRoundedRectShape(w, h, r) {
  const hw = w / 2;
  const hh = h / 2;
  const s = new THREE.Shape();
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

function createGothicArchPath3D(insetWorld = 0, asShape = false) {
  const left = pxToWorldX(ARCH_PX.left) + insetWorld;
  const right = pxToWorldX(ARCH_PX.left + ARCH_PX.width) - insetWorld;
  const top = pxToWorldY(ARCH_PX.top) - insetWorld;
  const bottom = pxToWorldY(ARCH_PX.top + ARCH_PX.height) + insetWorld;
  const springY = pxToWorldY(ARCH_PX.springY);
  const cx = (left + right) * 0.5;
  const w = right - left;
  const archH = top - springY;

  const p = asShape ? new THREE.Shape() : new THREE.Path();
  p.moveTo(left, bottom);
  p.lineTo(right, bottom);
  p.lineTo(right, springY);
  p.bezierCurveTo(right, springY + archH * 0.56, cx + w * 0.24, top - archH * 0.14, cx, top);
  p.bezierCurveTo(cx - w * 0.24, top - archH * 0.14, left, springY + archH * 0.56, left, springY);
  p.lineTo(left, bottom);
  return p;
}

function sampleGothicArchCurve3D(insetWorld = 0, zPos = 0.072) {
  const path = createGothicArchPath3D(insetWorld, false);
  const pts2 = path.getSpacedPoints(88);
  const pts3 = pts2.map((pt) => new THREE.Vector3(pt.x, pt.y, zPos));
  return new THREE.CatmullRomCurve3(pts3, true, 'catmullrom', 0.1);
}

function createNormalizedFaceGeometry(shape, w, h, curveSegments = 28) {
  const geo = new THREE.ShapeGeometry(shape, curveSegments);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv.setXY(i, (x + w / 2) / w, (y + h / 2) / h);
  }
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function createNormalizedArchGeometry(insetWorld = 0) {
  const shape = createGothicArchPath3D(insetWorld, true);
  const geo = new THREE.ShapeGeometry(shape, 32);
  const left = pxToWorldX(ARCH_PX.left);
  const right = pxToWorldX(ARCH_PX.left + ARCH_PX.width);
  const top = pxToWorldY(ARCH_PX.top);
  const bottom = pxToWorldY(ARCH_PX.top + ARCH_PX.height);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv.setXY(i, (x - left) / (right - left), (y - bottom) / (top - bottom));
  }
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/* -------------------------------------------------------------------------- */
/* 3D Sculpted Satin-Gold Mini-Geometries (Stars, Moons, Corner Scrolls)      */
/* -------------------------------------------------------------------------- */

function createSculpted3DStar(outerR, innerR, points = 4, depth = 0.02) {
  const s = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const a = (i * Math.PI) / points - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  return new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelSize: Math.min(0.007, outerR * 0.16),
    bevelThickness: Math.min(0.009, depth * 0.5),
    bevelSegments: 2,
  });
}

function createSculpted3DCrescent(r = 0.052, depth = 0.016, facingRight = true) {
  const s = new THREE.Shape();
  for (let i = 0; i <= 20; i++) {
    const a = 0.35 * Math.PI + (i / 20) * (1.3 * Math.PI);
    const x = Math.cos(a) * r * (facingRight ? 1 : -1);
    const y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  for (let i = 20; i >= 0; i--) {
    const a = 0.48 * Math.PI + (i / 20) * (1.04 * Math.PI);
    const x = (r * 0.44 + Math.cos(a) * r * 0.82) * (facingRight ? 1 : -1);
    const y = Math.sin(a) * r * 0.82;
    s.lineTo(x, y);
  }
  s.closePath();
  return new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelSize: 0.004,
    bevelThickness: 0.004,
    bevelSegments: 2,
  });
}

function createSculpted3DCornerScroll(size = 0.24, depth = 0.016) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(size, 0);
  s.lineTo(size, 0.03);
  s.quadraticCurveTo(0.075, 0.036, 0.03, size);
  s.lineTo(0, size);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelSize: 0.005,
    bevelThickness: 0.006,
    bevelSegments: 2,
  });
}

/* -------------------------------------------------------------------------- */
/* GPU Shaders:                                                               */
/* 1) 16-Step Depth-Map Parallax Occlusion Portal (100% Crisp Full Panorama!) */
/* 2) Anti-Reflective Crystal Museum Glass (ZERO Center Fog / Whisper Edge!)  */
/* -------------------------------------------------------------------------- */

const PARALLAX_PORTAL_VERTEX = `
  uniform vec3 uLocalCamPos;
  varying vec2 vUv;
  varying vec3 vLocalViewDir;

  void main() {
    vUv = uv;
    vLocalViewDir = normalize(uLocalCamPos - position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const PARALLAX_PORTAL_FRAGMENT = `
  uniform sampler2D uColorMap;
  uniform sampler2D uDepthMap;
  uniform float uTime;
  uniform float uParallaxStrength;

  varying vec2 vUv;
  varying vec3 vLocalViewDir;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  // Whisper-subtle snow motes drifting naturally inside the glass shadow-box
  float subtleSnow(vec2 uv, float scale, float speed, float timeVal) {
    vec2 g = uv * scale;
    g.y += timeVal * speed;
    g.x += sin(timeVal * 0.55 + g.y * 0.4) * 0.2;
    vec2 id = floor(g);
    vec2 f = fract(g) - 0.5;
    float rnd = hash21(id);
    if (rnd < 0.84) return 0.0;
    vec2 offset = vec2(hash21(id + 17.3) - 0.5, hash21(id + 91.7) - 0.5) * 0.56;
    float d = length(f - offset);
    float twinkle = 0.55 + 0.45 * sin(timeVal * 2.8 + rnd * 40.0);
    return smoothstep(0.095, 0.015, d) * twinkle;
  }

  void main() {
    vec2 parallaxDir = vLocalViewDir.xy / max(abs(vLocalViewDir.z), 0.48);
    parallaxDir = clamp(parallaxDir, vec2(-0.62), vec2(0.62));

    const int STEPS = PARALLAX_STEPS;
    float layerDepth = 1.0 / float(STEPS);
    vec2 maxDelta = parallaxDir * uParallaxStrength;
    vec2 deltaUV = maxDelta / float(STEPS);

    vec2 currUV = vUv + maxDelta * 0.34;
    float currLayer = 1.0;
    float sampledDepth = texture2D(uDepthMap, clamp(currUV, 0.012, 0.988)).r;

    for (int i = 0; i < STEPS; i++) {
      if (currLayer <= sampledDepth) break;
      currUV -= deltaUV;
      currLayer -= layerDepth;
      sampledDepth = texture2D(uDepthMap, clamp(currUV, 0.012, 0.988)).r;
    }

    vec2 prevUV = currUV + deltaUV;
    float afterDiff = sampledDepth - currLayer;
    float beforeDiff = texture2D(uDepthMap, clamp(prevUV, 0.012, 0.988)).r - (currLayer + layerDepth);
    float weight = clamp(afterDiff / max(0.0001, afterDiff - beforeDiff), 0.0, 1.0);
    vec2 finalUV = clamp(mix(currUV, prevUV, weight), vec2(0.008), vec2(0.992));

    vec3 sceneCol = texture2D(uColorMap, finalUV).rgb;
    // Crisp high-contrast jewel tone balance (compensates cleanly for OutputPass without washing out!)
    sceneCol = pow(max(sceneCol, vec3(0.0001)), vec3(0.93)) * 1.15;

    // Gentle snow parallax drifting delicately inside the scene
    vec2 nearUV = vUv + parallaxDir * (uParallaxStrength * 0.45);
    float flakes = subtleSnow(nearUV, 15.0, 0.24, uTime);
    sceneCol += vec3(1.0, 0.93, 0.76) * flakes * 0.28;

    // Soft inner recessed shadow-box edge AO
    float edgeX = min(vUv.x, 1.0 - vUv.x);
    float edgeY = min(vUv.y, 1.0 - vUv.y);
    float boxAO = smoothstep(0.0, 0.095, edgeX) * smoothstep(0.0, 0.08, edgeY);
    sceneCol *= mix(0.68, 1.0, boxAO);

    gl_FragColor = vec4(sceneCol, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/**
 * Museum Anti-Reflective (AR) Crystal Glass Shader:
 * - Center of the arched window is 98% CRYSTAL CLEAR (zero milky white stripe hiding the scene!)
 * - Only whisper-delicate edge Fresnel sheen & subtle grazing corner reflection kiss the glass
 *   as the card sways left and right!
 */
const CRYSTAL_GLASS_VERTEX = `
  uniform vec3 uLocalCamPos;
  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vViewDirWorld;
  varying vec3 vLocalView;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    vViewDirWorld = normalize(cameraPosition - wp.xyz);
    vLocalView = normalize(uLocalCamPos - position);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const CRYSTAL_GLASS_FRAGMENT = `
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vViewDirWorld;
  varying vec3 vLocalView;

  void main() {
    float ndotv = clamp(abs(dot(normalize(vNormalWorld), normalize(vViewDirWorld))), 0.0, 1.0);
    float fresnel = pow(clamp(1.0 - ndotv, 0.0001, 1.0), 2.6);

    // Authentic glossy museum-photo & curved crystal reflection sweeping cleanly across the WHOLE photo
    // as the card sways left/right or tilts under your finger — translucent & crisp, NEVER milky fog!
    float tiltShift = vLocalView.x * 1.55 + vLocalView.y * 0.45 + sin(uTime * 0.55) * 0.07;
    float diag = (vUv.x * 0.82 + vUv.y * 0.54) - 0.64 - tiltShift * 0.62;

    // Two subtle parallel gallery skylight bands (broad silk veil + fine crisp crystal edge line)
    float dBroad = diag * 4.2;
    float dSharp = (diag - 0.16) * 18.0;
    float dSec   = (diag + 0.24) * 14.0;
    float broadSheen = exp(-(dBroad * dBroad)) * 0.095;
    float sharpSkylight = exp(-(dSharp * dSharp)) * 0.095;
    float secondGlint = exp(-(dSec * dSec)) * 0.045;

    // Delicate beveled optical glass perimeter glint hugging the recessed 3D gold arch
    float edgeDist = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
    float bevelEdge = (1.0 - smoothstep(0.0, 0.042, edgeDist)) * (0.16 + fresnel * 0.26);

    vec3 glassTint = mix(vec3(0.96, 0.99, 0.98), vec3(1.0, 0.93, 0.78), 0.48);
    float alpha = clamp(broadSheen + sharpSkylight + secondGlint + fresnel * 0.11 + bevelEdge, 0.0, 0.24);
    gl_FragColor = vec4(glassTint, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/* -------------------------------------------------------------------------- */
/* 2D Canvas Royal-Emerald Velvet, Crisp Typography & 9 Unique Tarot Backs    */
/* -------------------------------------------------------------------------- */

const NO_LINE_START_PUNCT = new Set(['，', '。', '、', '；', '：', '！', '？', '」', '』', '”', '’', '）']);

function traceRoundedRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function traceGothicArchPath2D(ctx, left, top, width, height, springY) {
  const cx = left + width / 2;
  const right = left + width;
  const bottom = top + height;
  const archH = springY - top;
  ctx.beginPath();
  ctx.moveTo(left, bottom);
  ctx.lineTo(left, springY);
  ctx.bezierCurveTo(left, springY - archH * 0.56, cx - width * 0.24, top + archH * 0.14, cx, top);
  ctx.bezierCurveTo(cx + width * 0.24, top + archH * 0.14, right, springY - archH * 0.56, right, springY);
  ctx.lineTo(right, bottom);
  ctx.closePath();
}

function drawStar2D(ctx, cx, cy, outerR, innerR, pts = 4) {
  ctx.beginPath();
  for (let i = 0; i < pts * 2; i++) {
    const a = (i * Math.PI) / pts - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawCrescent2D(ctx, cx, cy, r, facingRight = true) {
  ctx.save();
  ctx.translate(cx, cy);
  if (!facingRight) ctx.scale(-1, 1);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0.35 * Math.PI, 1.65 * Math.PI, false);
  ctx.arc(r * 0.44, 0, r * 0.82, 1.52 * Math.PI, 0.48 * Math.PI, true);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawWrappedChinese(ctx, text, cx, startY, maxWidth, lineHeight) {
  const paragraphs = String(text).split('\n');
  const lines = [];
  for (const para of paragraphs) {
    const chars = Array.from(para);
    let line = '';
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      const test = line + ch;
      if (ctx.measureText(test).width > maxWidth && line.length > 0) {
        if (NO_LINE_START_PUNCT.has(ch)) {
          lines.push(line + ch);
          line = '';
        } else {
          // Prefer breaking right after a nearby clause punctuation when the remainder fits cleanly on the next line
          let breakIdx = -1;
          for (let k = line.length - 1; k >= Math.max(4, line.length - 7); k--) {
            if (NO_LINE_START_PUNCT.has(line[k])) {
              const candidateRest = line.slice(k + 1) + chars.slice(i).join('');
              if (ctx.measureText(candidateRest).width <= maxWidth * 1.02) {
                breakIdx = k;
              }
              break;
            }
          }
          if (breakIdx >= 0) {
            lines.push(line.slice(0, breakIdx + 1));
            line = line.slice(breakIdx + 1) + ch;
          } else {
            lines.push(line);
            line = ch;
          }
        }
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
  }
  lines.forEach((ln, idx) => ctx.fillText(ln, cx, startY + idx * lineHeight));
  return startY + lines.length * lineHeight;
}

function drawWrappedEnglish(ctx, text, cx, startY, maxWidth, lineHeight) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = words[i];
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  lines.forEach((ln, idx) => ctx.fillText(ln, cx, startY + idx * lineHeight));
}

/**
 * Paints rich, unmistakable ROYAL CHRISTMAS EMERALD VELVET (never pitch black!)
 * with subtle tone-on-tone emerald damask weave and fine textile tooth.
 */
function paintRoyalEmeraldVelvet(ctx, w, h) {
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.44, 60, w * 0.5, h * 0.5, h * 0.72);
  grad.addColorStop(0.0, '#1A664D'); // Luminous jewel royal emerald center glow
  grad.addColorStop(0.48, '#114A37'); // Rich authentic Christmas emerald green
  grad.addColorStop(0.84, '#0C3728'); // Deep forest emerald borders
  grad.addColorStop(1.0, '#08271C');  // Grounded deep velvet edge
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle woven linen/velvet nap texture
  ctx.save();
  ctx.globalAlpha = 0.055;
  for (let y = 0; y < h; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(180,255,220,0.35)' : 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, y, w, 1);
  }
  ctx.restore();

  // Tone-on-tone emerald satin damask filigree diamond lattice
  ctx.save();
  ctx.strokeStyle = 'rgba(72, 185, 142, 0.14)';
  ctx.lineWidth = 1.4;
  const step = 76;
  for (let y = step / 2; y < h; y += step) {
    for (let x = step / 2; x < w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, y - 18);
      ctx.lineTo(x + 18, y);
      ctx.lineTo(x, y + 18);
      ctx.lineTo(x - 18, y);
      ctx.closePath();
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * Paints spot-UV glossy damask filigree diamonds onto bump / roughness / clearcoat maps
 * so subtle silky light ripples travel across the ENTIRE emerald card body as it sways!
 */
function paintSpotUVDamaskMaps(bCtx, rCtx, kCtx, w, h) {
  const step = 76;
  const traceLattice = (ctx) => {
    for (let y = step / 2; y < h; y += step) {
      for (let x = step / 2; x < w; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, y - 18);
        ctx.lineTo(x + 18, y);
        ctx.lineTo(x, y + 18);
        ctx.lineTo(x - 18, y);
        ctx.closePath();
        ctx.stroke();
        // Tiny central spot-UV diamond seed
        ctx.beginPath();
        ctx.arc(x, y, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  // Slightly raised silky relief in bumpMap
  bCtx.save();
  bCtx.strokeStyle = '#787878';
  bCtx.fillStyle = '#787878';
  bCtx.lineWidth = 2.4;
  traceLattice(bCtx);
  bCtx.restore();

  // Smoother spot-UV sheen in roughnessMap (catches soft sweeping reflections across velvet!)
  rCtx.save();
  rCtx.strokeStyle = '#525252';
  rCtx.fillStyle = '#525252';
  rCtx.lineWidth = 3.2;
  traceLattice(rCtx);
  rCtx.restore();

  // Spot-UV satin lacquer coat on the damask pattern only!
  kCtx.save();
  kCtx.strokeStyle = '#B8B8B8';
  kCtx.fillStyle = '#B8B8B8';
  kCtx.lineWidth = 3.2;
  traceLattice(kCtx);
  kCtx.restore();
}

/**
 * Paints front filigree & multi-material hot-stamped gold + crisp ivory typography!
 * Material differentiation across the card:
 *  - Royal Emerald Velvet body: soft matte-silk velvet (`roughness: 0.78`, `sheen: 0.95`)
 *  - Spot-UV Damask Lattice: smooth satin clearcoat (`roughness: 0.32`, `clearcoat: 0.72`)
 *  - Hot-Stamped Gold Filigree, Roman Numeral & Arcana Title: luminous brushed gold foil (`metalness: 0.88`, `roughness: 0.26`, raised bump!)
 *  - Poetic Chinese & English Blessing Body: crisp satin-ivory ink (`metalness: 0.08`, `roughness: 0.62`, razor-sharp legibility!)
 */
function paintFrontPlateArtwork(ctx, card, mode, includeFlatExportFrame = false) {
  const w = TEX_W;
  const h = TEX_H;
  const isColor = mode === 'color';
  const isBump = mode === 'bump';
  const isMetal = mode === 'metal';
  const isRough = mode === 'rough';
  const isCoat = mode === 'coat';

  let foilStroke;
  let foilFill;
  let softFoil;
  if (isColor) {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0.0, '#FCE6A8');
    g.addColorStop(0.32, '#D09F46');
    g.addColorStop(0.58, '#FFF0BE');
    g.addColorStop(1.0, '#C6943B');
    foilStroke = g;
    foilFill = g;
    softFoil = 'rgba(238, 204, 130, 0.76)';
  } else if (isBump) {
    foilStroke = '#FFFFFF';
    foilFill = '#FFFFFF';
    softFoil = '#C2C2C2';
  } else if (isMetal) {
    // Authentic hot-stamped gold foil (0.88 metalness)
    foilStroke = '#E0E0E0';
    foilFill = '#E0E0E0';
    softFoil = '#B0B0B0';
  } else if (isRough) {
    // Rich brushed satin-gold lustre (~0.26 roughness — glides with light without blinding glare!)
    foilStroke = '#424242';
    foilFill = '#424242';
    softFoil = '#606060';
  } else {
    // Clearcoat on hot-stamped foil
    foilStroke = '#A8A8A8';
    foilFill = '#A8A8A8';
    softFoil = '#707070';
  }

  ctx.save();
  if (isBump) {
    ctx.shadowColor = '#CFCFCF';
    ctx.shadowBlur = 4;
  } else if (isColor) {
    ctx.shadowColor = 'rgba(4, 18, 13, 0.72)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 2;
  }

  ctx.strokeStyle = foilStroke;
  ctx.fillStyle = foilFill;

  ctx.lineWidth = includeFlatExportFrame ? 11 : 4.2;
  traceRoundedRectPath(ctx, 40, 40, w - 80, h - 80, 46);
  ctx.stroke();

  ctx.lineWidth = 2.5;
  traceRoundedRectPath(ctx, 74, 74, w - 148, h - 148, 28);
  ctx.stroke();

  if (includeFlatExportFrame) {
    ctx.lineWidth = 10;
    traceGothicArchPath2D(ctx, ARCH_PX.left - 8, ARCH_PX.top - 8, ARCH_PX.width + 16, ARCH_PX.height + 16, ARCH_PX.springY);
    ctx.stroke();
    ctx.lineWidth = 3.5;
    traceGothicArchPath2D(ctx, ARCH_PX.left + 4, ARCH_PX.top + 4, ARCH_PX.width - 8, ARCH_PX.height - 8, ARCH_PX.springY + 4);
    ctx.stroke();

    for (let x = 148; x <= w - 148; x += 44) {
      ctx.beginPath();
      ctx.arc(x, 56, 4.5, 0, Math.PI * 2);
      ctx.arc(x, h - 56, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let y = 156; y <= h - 156; y += 48) {
      ctx.beginPath();
      ctx.arc(56, y, 4.5, 0, Math.PI * 2);
      ctx.arc(w - 56, y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    drawCrescent2D(ctx, 294, 122, 20, true);
    drawCrescent2D(ctx, w - 294, 122, 20, false);
    drawStar2D(ctx, w / 2, ARCH_PX.top - 16, 22, 6.5, 8);
    drawStar2D(ctx, 180, 250, 18, 5.5, 4);
    drawStar2D(ctx, w - 180, 250, 18, 5.5, 4);

    ctx.beginPath();
    ctx.moveTo(w / 2, 82);
    ctx.lineTo(w / 2 + 78, 122);
    ctx.lineTo(w / 2, 162);
    ctx.lineTo(w / 2 - 78, 122);
    ctx.closePath();
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(126, 1214);
    ctx.lineTo(w / 2 - 42, 1214);
    ctx.moveTo(w / 2 + 42, 1214);
    ctx.lineTo(w - 126, 1214);
    ctx.stroke();
    drawStar2D(ctx, w / 2, 1214, 18, 5.5, 4);
  }

  // Subtle spandrel engraved arcs
  ctx.strokeStyle = softFoil;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.arc(140, 214, 62, 0, Math.PI * 0.48);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w - 140, 214, 62, Math.PI * 0.52, Math.PI);
  ctx.stroke();

  const hasRecipient = Boolean(card.recipientName && card.recipientName.trim());

  // Recipient Name Cartouche outline (when personalized) OR sculpted filigree divider (public/anonymous edition)
  const nameY = 1396;
  if (hasRecipient) {
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = softFoil;
    traceRoundedRectPath(ctx, w / 2 - 224, nameY - 27, 448, 54, 27);
    ctx.stroke();
    if (isColor) {
      ctx.save();
      ctx.fillStyle = 'rgba(7, 34, 25, 0.58)';
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = foilFill;
    drawStar2D(ctx, w / 2 - 198, nameY, 9.5, 3, 4);
    drawStar2D(ctx, w / 2 + 198, nameY, 9.5, 3, 4);
  } else {
    ctx.lineWidth = 2.1;
    ctx.strokeStyle = softFoil;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 180, nameY);
    ctx.lineTo(w / 2 - 34, nameY);
    ctx.moveTo(w / 2 + 34, nameY);
    ctx.lineTo(w / 2 + 180, nameY);
    ctx.stroke();
    ctx.fillStyle = foilFill;
    drawStar2D(ctx, w / 2, nameY, 12.5, 3.8, 4);
    drawStar2D(ctx, w / 2 - 198, nameY, 6.2, 2.1, 4);
    drawStar2D(ctx, w / 2 + 198, nameY, 6.2, 2.1, 4);
  }

  // Hot-stamped satin-gold relief for Roman Numeral & Arcana Title (subtly gleams across sway!)
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = isColor ? '#FCE9B8' : foilFill;
  ctx.font = '700 44px "Cinzel", Georgia, serif';
  ctx.fillText(card.roman, w / 2, 124);

  ctx.fillStyle = isColor ? '#E8C57B' : softFoil;
  ctx.font = '600 28px "Cinzel", Georgia, serif';
  ctx.fillText(`${card.roman}  ·  ${card.arcanaEn}`, w / 2, hasRecipient ? 1266 : 1272);

  ctx.fillStyle = isColor ? '#FDF0CC' : foilFill;
  ctx.font = '600 48px "Noto Serif SC", "Songti SC", Georgia, serif';
  ctx.fillText(card.arcanaZh, w / 2, hasRecipient ? 1326 : 1336);

  ctx.fillStyle = isColor ? 'rgba(232, 197, 123, 0.8)' : softFoil;
  ctx.font = '600 18px "Cinzel", Georgia, serif';
  ctx.fillText('STAR OF WONDER  ·  MMXXVI', w / 2, 1708);
  ctx.restore();

  // --- RAZOR-SHARP SATIN-IVORY BLESSING & RECIPIENT NAME (stays 100% legible at every tilt angle!) ---
  if (isColor || isCoat) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (isColor) {
      ctx.shadowColor = 'rgba(3, 14, 10, 0.85)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 2;
    }

    if (hasRecipient) {
      ctx.fillStyle = isColor ? '#FFF6DF' : '#585858';
      ctx.font = '600 32px "Noto Serif SC", "Cinzel", Georgia, serif';
      ctx.fillText(card.recipientName, w / 2, nameY + 2);
    }

    ctx.textBaseline = 'top';
    ctx.fillStyle = isColor ? '#FFFBF0' : '#404040';
    ctx.font = '500 34px "Noto Serif SC", "Songti SC", Georgia, serif';
    const blessingStartY = hasRecipient ? 1456 : 1440;
    const blessingLineH = hasRecipient ? 53 : 56;
    const nextY = drawWrappedChinese(ctx, card.blessingZh, w / 2, blessingStartY, 824, blessingLineH);

    ctx.fillStyle = isColor ? 'rgba(244, 217, 152, 0.94)' : '#484848';
    ctx.font = 'italic 400 22px "Cormorant Garamond", Georgia, serif';
    drawWrappedEnglish(
      ctx,
      card.blessingEn,
      w / 2,
      Math.min(1628, nextY + (hasRecipient ? 13 : 20)),
      810,
      29,
    );
    ctx.restore();
  }
}

// Shared pre-rendered emerald velvet & spot-UV damask templates cached once across all 18 card faces (~80× faster!)
const SHARED_CARD_BASES = new Map();

function getSharedCardBases(colorScale = 1.0, auxScale = 0.5) {
  const key = `${colorScale.toFixed(3)}|${auxScale.toFixed(3)}`;
  if (SHARED_CARD_BASES.has(key)) return SHARED_CARD_BASES.get(key);

  const cw = Math.max(256, Math.round(TEX_W * colorScale));
  const ch = Math.max(256, Math.round(TEX_H * colorScale));
  const aw = Math.max(128, Math.round(TEX_W * auxScale));
  const ah = Math.max(128, Math.round(TEX_H * auxScale));

  const makeScaled = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };

  const velvetC = makeScaled(cw, ch);
  const vCtx = velvetC.getContext('2d');
  vCtx.scale(cw / TEX_W, ch / TEX_H);
  paintRoyalEmeraldVelvet(vCtx, TEX_W, TEX_H);

  const bumpC = makeScaled(aw, ah);
  const metalC = makeScaled(aw, ah);
  const roughC = makeScaled(aw, ah);
  const coatC = makeScaled(aw, ah);

  const bCtx = bumpC.getContext('2d');
  const mCtx = metalC.getContext('2d');
  const rCtx = roughC.getContext('2d');
  const kCtx = coatC.getContext('2d');

  const sx = aw / TEX_W;
  const sy = ah / TEX_H;
  [bCtx, mCtx, rCtx, kCtx].forEach((ctx) => ctx.scale(sx, sy));

  bCtx.fillStyle = '#404040';
  bCtx.fillRect(0, 0, TEX_W, TEX_H);
  mCtx.fillStyle = '#060606';
  mCtx.fillRect(0, 0, TEX_W, TEX_H);
  rCtx.fillStyle = '#C8C8C8';
  rCtx.fillRect(0, 0, TEX_W, TEX_H);
  kCtx.fillStyle = '#242424';
  kCtx.fillRect(0, 0, TEX_W, TEX_H);

  paintSpotUVDamaskMaps(bCtx, rCtx, kCtx, TEX_W, TEX_H);

  const bundle = { cw, ch, aw, ah, velvetC, bumpC, metalC, roughC, coatC };
  SHARED_CARD_BASES.set(key, bundle);
  return bundle;
}

function makeCardTexture(canvas, isColor = false, maxAniso = 8) {
  const tex = new THREE.CanvasTexture(canvas);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
  } else {
    // Aux PBR maps (bump/metal/rough/coat) are smooth material modifiers: skipping mipmaps saves 25% VRAM & upload time!
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
  }
  return tex;
}

function buildFallbackExportCanvas(card, colorCanvas) {
  const exportC = document.createElement('canvas');
  exportC.width = TEX_W;
  exportC.height = TEX_H;
  const eCtx = exportC.getContext('2d');

  paintRoyalEmeraldVelvet(eCtx, TEX_W, TEX_H);
  eCtx.save();
  traceGothicArchPath2D(eCtx, ARCH_PX.left, ARCH_PX.top, ARCH_PX.width, ARCH_PX.height, ARCH_PX.springY);
  eCtx.clip();
  if (colorCanvas) {
    eCtx.drawImage(colorCanvas, ARCH_PX.left - 12, ARCH_PX.top - 8, ARCH_PX.width + 24, ARCH_PX.height + 16);
  }
  const sheen = eCtx.createLinearGradient(ARCH_PX.left, ARCH_PX.top, ARCH_PX.left + ARCH_PX.width, ARCH_PX.top + ARCH_PX.height);
  sheen.addColorStop(0, 'rgba(255,250,235,0)');
  sheen.addColorStop(0.4, 'rgba(255,250,235,0.02)');
  sheen.addColorStop(0.5, 'rgba(255,252,240,0.09)');
  sheen.addColorStop(0.6, 'rgba(255,250,235,0.02)');
  sheen.addColorStop(1, 'rgba(255,250,235,0)');
  eCtx.fillStyle = sheen;
  eCtx.fillRect(ARCH_PX.left, ARCH_PX.top, ARCH_PX.width, ARCH_PX.height);
  eCtx.restore();
  paintFrontPlateArtwork(eCtx, card, 'color', true);
  return exportC;
}

function buildFrontBezelPBR(card, colorScale = 1.0, auxScale = 0.5, maxAniso = 8) {
  const base = getSharedCardBases(colorScale, auxScale);
  const makeC = (w, h, src) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.drawImage(src, 0, 0);
    ctx.scale(w / TEX_W, h / TEX_H);
    return { c, ctx };
  };

  const { c: colorC, ctx: cCtx } = makeC(base.cw, base.ch, base.velvetC);
  const { c: bumpC, ctx: bCtx } = makeC(base.aw, base.ah, base.bumpC);
  const { c: metalC, ctx: mCtx } = makeC(base.aw, base.ah, base.metalC);
  const { c: roughC, ctx: rCtx } = makeC(base.aw, base.ah, base.roughC);
  const { c: coatC, ctx: kCtx } = makeC(base.aw, base.ah, base.coatC);

  paintFrontPlateArtwork(cCtx, card, 'color', false);
  paintFrontPlateArtwork(bCtx, card, 'bump', false);
  paintFrontPlateArtwork(mCtx, card, 'metal', false);
  paintFrontPlateArtwork(rCtx, card, 'rough', false);
  paintFrontPlateArtwork(kCtx, card, 'coat', false);

  return {
    map: makeCardTexture(colorC, true, maxAniso),
    bumpMap: makeCardTexture(bumpC, false, maxAniso),
    metalnessMap: makeCardTexture(metalC, false, maxAniso),
    roughnessMap: makeCardTexture(roughC, false, maxAniso),
    clearcoatMap: makeCardTexture(coatC, false, maxAniso),
  };
}

/**
 * Draws ONE OF NINE (9) COMPLETELY DISTINCT BESPOKE COLLECTOR TAROT BACKS!
 * Each card back has its own unique sacred frame geometry, Roman numeral cartouches,
 * title, and bespoke gilded holiday totem matching the front card's story!
 */
function paintUniqueBackArtwork(ctx, card, mode) {
  const w = TEX_W;
  const h = TEX_H;
  const cx = w / 2;
  const cy = h / 2;
  const idx = card.styleId ?? card.index;

  const isColor = mode === 'color';
  const isBump = mode === 'bump';
  const isMetal = mode === 'metal';

  let gold;
  let soft;
  if (isColor) {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0.0, '#F7E0A0');
    g.addColorStop(0.35, '#CE9E46');
    g.addColorStop(0.65, '#FCE8B2');
    g.addColorStop(1.0, '#C2913B');
    gold = g;
    soft = 'rgba(238, 204, 130, 0.62)';
  } else if (isBump) {
    gold = '#FFFFFF';
    soft = '#C4C4C4';
  } else if (isMetal) {
    gold = '#E2E2E2';
    soft = '#B2B2B2';
  } else if (mode === 'rough') {
    gold = '#404040';
    soft = '#606060';
  } else {
    gold = '#B8B8B8';
    soft = '#787878';
  }

  ctx.save();
  if (isBump) {
    ctx.shadowColor = '#B8B8B8';
    ctx.shadowBlur = 3;
  } else if (isColor) {
    ctx.shadowColor = 'rgba(3, 16, 11, 0.65)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 2;
  }

  ctx.strokeStyle = gold;
  ctx.fillStyle = gold;

  // Shared inner satin gilded border lining inside the 3D back frame
  ctx.lineWidth = 3.5;
  traceRoundedRectPath(ctx, 74, 74, w - 148, h - 148, 28);
  ctx.stroke();

  // Top & Bottom Card-Specific Mirrored Roman Numeral Diamond Cartouches
  [148, h - 148].forEach((ry) => {
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, ry - 42);
    ctx.lineTo(cx + 82, ry);
    ctx.lineTo(cx, ry + 42);
    ctx.lineTo(cx - 82, ry);
    ctx.closePath();
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(150, ry);
    ctx.lineTo(cx - 98, ry);
    ctx.moveTo(cx + 98, ry);
    ctx.lineTo(w - 150, ry);
    ctx.stroke();
    drawStar2D(ctx, 136, ry, 10, 3.2, 4);
    drawStar2D(ctx, w - 136, ry, 10, 3.2, 4);
  });

  // --- NINE UNIQUE SACRED GEOMETRY FRAMES & CENTRAL TOTEMS ---
  if (idx === 0) {
    // I · THE HEIRLOOM — Double Baroque Oval Frame + Fabergé Crowned Egg & Laurel Wreath
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 345, 560, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = soft;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 305, 515, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Laurel sprigs curving along oval sides
    ctx.fillStyle = gold;
    for (let i = -5; i <= 5; i++) {
      const ang = i * 0.22;
      [-1, 1].forEach((s) => {
        const lx = cx + s * Math.cos(ang) * 325;
        const ly = cy + Math.sin(ang) * 485;
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(s * (-ang + 0.55));
        ctx.beginPath();
        ctx.ellipse(0, 0, 22, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    }
    // Engraved Fabergé Egg ribs & equatorial jewel band
    ctx.strokeStyle = gold;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 20, 175, 240, 0, 0, Math.PI * 2);
    ctx.stroke();
    [-110, -55, 0, 55, 110].forEach((ox) => {
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 20, Math.abs(ox), 240, 0, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx - 175, cy + 20);
    ctx.lineTo(cx + 175, cy + 20);
    ctx.stroke();
    // Imperial crown atop egg
    ctx.beginPath();
    ctx.moveTo(cx - 72, cy - 230);
    ctx.lineTo(cx - 56, cy - 295);
    ctx.lineTo(cx - 24, cy - 256);
    ctx.lineTo(cx, cy - 312);
    ctx.lineTo(cx + 24, cy - 256);
    ctx.lineTo(cx + 56, cy - 295);
    ctx.lineTo(cx + 72, cy - 230);
    ctx.closePath();
    ctx.stroke();
  } else if (idx === 1) {
    // II · THE SNOWGLOBE — Hexagonal Crystal Lattice + Intricate 6-Fold Snowflake Mandala
    ctx.lineWidth = 4;
    const drawHex = (r, rot = 0) => {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 2 + rot;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    };
    drawHex(390, 0);
    ctx.strokeStyle = soft;
    ctx.lineWidth = 2.4;
    drawHex(330, Math.PI / 6);
    // 6-fold snow crystal arms with fractal chevrons
    ctx.strokeStyle = gold;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -340);
      ctx.stroke();
      [110, 195, 275].forEach((d, k) => {
        const bLen = 82 - k * 18;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(0, -d);
        ctx.lineTo(-bLen * 0.72, -d - bLen * 0.68);
        ctx.moveTo(0, -d);
        ctx.lineTo(bLen * 0.72, -d - bLen * 0.68);
        ctx.stroke();
      });
      drawStar2D(ctx, 0, -352, 22, 8, 4);
      ctx.restore();
    }
  } else if (idx === 2) {
    // III · THE SANCTUARY — Twin Pointed Gothic Cathedral Frame + Radiant Hanging Lantern
    ctx.lineWidth = 4.2;
    traceGothicArchPath2D(ctx, 162, 265, w - 324, h - 530, 560);
    ctx.stroke();
    ctx.strokeStyle = soft;
    ctx.lineWidth = 2.2;
    traceGothicArchPath2D(ctx, 198, 305, w - 396, h - 610, 580);
    ctx.stroke();
    // Radiant light rays behind hexagonal sanctuary lantern
    ctx.strokeStyle = soft;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      ctx.lineWidth = i % 2 === 0 ? 2.4 : 1.3;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 140, cy + Math.sin(a) * 140);
      ctx.lineTo(cx + Math.cos(a) * (i % 2 === 0 ? 310 : 230), cy + Math.sin(a) * (i % 2 === 0 ? 310 : 230));
      ctx.stroke();
    }
    // Victorian Hanging Lantern silhouette
    ctx.strokeStyle = gold;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(cx, 320);
    ctx.lineTo(cx, cy - 230);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 115, cy - 135);
    ctx.lineTo(cx, cy - 230);
    ctx.lineTo(cx + 115, cy - 135);
    ctx.lineTo(cx + 88, cy + 135);
    ctx.lineTo(cx, cy + 210);
    ctx.lineTo(cx - 88, cy + 135);
    ctx.closePath();
    ctx.stroke();
    drawStar2D(ctx, cx, cy - 10, 52, 16, 8);
  } else if (idx === 3) {
    // IV · THE CARILLON — Celestial Soundwave Circles + Twin Crossed Bells & Crescent Arch
    ctx.strokeStyle = soft;
    [360, 290, 215].forEach((r, k) => {
      ctx.lineWidth = k === 0 ? 3.5 : 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    });
    // Graceful ribbon soundwave staves top & bottom
    ctx.strokeStyle = gold;
    [-405, 405].forEach((dy) => {
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(180, cy + dy);
      ctx.bezierCurveTo(360, cy + dy - 45, 720, cy + dy + 45, w - 180, cy + dy);
      ctx.stroke();
      drawCrescent2D(ctx, cx, cy + dy, 38, dy < 0);
    });
    // Twin tilted sculpted bells meeting under a bow
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(cx + side * 62, cy - 40);
      ctx.rotate(side * -0.34);
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(0, -130);
      ctx.bezierCurveTo(95, -90, 110, 65, 145, 130);
      ctx.lineTo(-145, 130);
      ctx.bezierCurveTo(-110, 65, -95, -90, 0, -130);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 152, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  } else if (idx === 4) {
    // V · THE VOYAGER — Diamond Celestial Star-Map + Sweeping Comet Orbit & Antlered Crest
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, 250);
    ctx.lineTo(w - 155, cy);
    ctx.lineTo(cx, h - 250);
    ctx.lineTo(155, cy);
    ctx.closePath();
    ctx.stroke();
    // Diagonal tilted orbital comet ellipses
    ctx.strokeStyle = soft;
    ctx.lineWidth = 2.6;
    [0.52, -0.52].forEach((rot) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, 355, 135, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });
    // Stylized heraldic celestial stag antlers framing a central guiding star
    ctx.strokeStyle = gold;
    ctx.lineWidth = 5;
    [-1, 1].forEach((s) => {
      ctx.beginPath();
      ctx.moveTo(cx + s * 22, cy + 120);
      ctx.bezierCurveTo(cx + s * 65, cy - 20, cx + s * 225, cy - 80, cx + s * 245, cy - 260);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + s * 105, cy - 30);
      ctx.lineTo(cx + s * 95, cy - 170);
      ctx.moveTo(cx + s * 170, cy - 100);
      ctx.lineTo(cx + s * 255, cy - 140);
      ctx.stroke();
    });
    drawStar2D(ctx, cx, cy - 120, 62, 18, 8);
  } else if (idx === 5) {
    // VI · THE GRIMOIRE — Library Arched Panel + Open Chronicle Book & Rising Starlight Quill
    ctx.lineWidth = 4;
    traceRoundedRectPath(ctx, 165, 270, w - 330, h - 540, 180);
    ctx.stroke();
    ctx.strokeStyle = soft;
    ctx.lineWidth = 2.2;
    traceRoundedRectPath(ctx, 198, 302, w - 396, h - 604, 150);
    ctx.stroke();
    // Open illuminated hardcover book spread
    ctx.strokeStyle = gold;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 150);
    ctx.quadraticCurveTo(cx - 135, cy + 95, cx - 250, cy + 145);
    ctx.lineTo(cx - 250, cy - 40);
    ctx.quadraticCurveTo(cx - 135, cy - 90, cx, cy - 35);
    ctx.quadraticCurveTo(cx + 135, cy - 90, cx + 250, cy - 40);
    ctx.lineTo(cx + 250, cy + 145);
    ctx.quadraticCurveTo(cx + 135, cy + 95, cx, cy + 150);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy - 35);
    ctx.lineTo(cx, cy + 150);
    ctx.stroke();
    // Constellation starlight fountain ascending from open pages
    [[-95, -140, 22], [95, -140, 22], [0, -245, 58], [-155, -245, 16], [155, -245, 16], [0, -375, 28]].forEach(([ox, oy, sr]) => {
      drawStar2D(ctx, cx + ox, cy + oy, sr, sr * 0.3, sr > 40 ? 8 : 4);
    });
  } else if (idx === 6) {
    // VII · THE NORTH STAR — Sacred Mandorla + 16-Ray Bethlehem Compass Astrolabe
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(cx, 240);
    ctx.bezierCurveTo(cx + 380, 490, cx + 380, h - 490, cx, h - 240);
    ctx.bezierCurveTo(cx - 380, h - 490, cx - 380, 490, cx, 240);
    ctx.closePath();
    ctx.stroke();
    [320, 250, 175].forEach((r, k) => {
      ctx.lineWidth = k === 0 ? 4.5 : 2.2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const len = i % 4 === 0 ? 360 : i % 2 === 0 ? 275 : 190;
      const wb = i % 4 === 0 ? 24 : 14;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
      ctx.lineTo(cx + Math.cos(a + 0.14) * wb, cy + Math.sin(a + 0.14) * wb);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a - 0.14) * wb, cy + Math.sin(a - 0.14) * wb);
      ctx.closePath();
      if (i % 2 === 0) ctx.fill();
      else ctx.stroke();
    }
  } else if (idx === 7) {
    // VIII · THE CATHEDRAL — 12-Petal Gothic Stained-Glass Rose Window & Holly Wreath Border
    [350, 270, 165, 85].forEach((r, k) => {
      ctx.lineWidth = k % 2 === 0 ? 4.5 : 2.4;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 85, cy + Math.sin(a) * 85);
      ctx.lineTo(cx + Math.cos(a) * 350, cy + Math.sin(a) * 350);
      ctx.stroke();
      // Gothic trefoil petal between spokes
      const midA = a + Math.PI / 12;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(midA) * 218, cy + Math.sin(midA) * 218, 42, 22, midA, 0, Math.PI * 2);
      ctx.stroke();
      // Scalloped holly berries circling outside
      ctx.beginPath();
      ctx.arc(cx + Math.cos(midA) * 310, cy + Math.sin(midA) * 310, 11, 0, Math.PI * 2);
      ctx.fill();
    }
    // Upper & lower pointed cathedral rose finials
    [-465, 465].forEach((dy) => {
      drawStar2D(ctx, cx, cy + dy, 38, 12, 8);
      drawCrescent2D(ctx, cx - 125, cy + dy, 26, true);
      drawCrescent2D(ctx, cx + 125, cy + dy, 26, false);
    });
  } else {
    // IX · THE KEEPSAKE — Palace Celestial Hourglass & Radiant Midnight Fireworks Sunburst!
    ctx.strokeStyle = soft;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      ctx.lineWidth = i % 2 === 0 ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 165, cy + Math.sin(a) * 165);
      ctx.lineTo(cx + Math.cos(a) * (i % 2 === 0 ? 380 : 290), cy + Math.sin(a) * (i % 2 === 0 ? 380 : 290));
      ctx.stroke();
      if (i % 2 === 0) {
        drawStar2D(ctx, cx + Math.cos(a) * 395, cy + Math.sin(a) * 395, 14, 4.5, 4);
      }
    }
    // Sculpted Palace Hourglass frame & twin crystal bulbs
    ctx.strokeStyle = gold;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx - 175, cy - 265);
    ctx.lineTo(cx + 175, cy - 265);
    ctx.moveTo(cx - 175, cy + 265);
    ctx.lineTo(cx + 175, cy + 265);
    ctx.moveTo(cx - 150, cy - 265);
    ctx.lineTo(cx - 150, cy + 265);
    ctx.moveTo(cx + 150, cy - 265);
    ctx.lineTo(cx + 150, cy + 265);
    ctx.stroke();

    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - 118, cy - 255);
    ctx.bezierCurveTo(cx - 118, cy - 75, cx - 18, cy - 35, cx - 12, cy);
    ctx.bezierCurveTo(cx - 18, cy + 35, cx - 118, cy + 75, cx - 118, cy + 255);
    ctx.lineTo(cx + 118, cy + 255);
    ctx.bezierCurveTo(cx + 118, cy + 75, cx + 18, cy + 35, cx + 12, cy);
    ctx.bezierCurveTo(cx + 18, cy - 35, cx + 118, cy - 75, cx + 118, cy - 255);
    ctx.closePath();
    ctx.stroke();
    drawStar2D(ctx, cx, cy, 32, 10, 4);
  }
  ctx.restore();

  // Crisp Non-Glare Back Typography (Roman Numerals & Card Arcana Name on Color map ONLY!)
  if (isColor) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(3, 14, 10, 0.8)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 2;

    ctx.fillStyle = '#FBE8B6';
    ctx.font = '700 40px "Cinzel", Georgia, serif';
    ctx.fillText(card.roman, cx, 150);
    ctx.fillText(card.roman, cx, h - 146);

    ctx.fillStyle = '#EBD08A';
    ctx.font = '600 22px "Cinzel", Georgia, serif';
    ctx.fillText(card.arcanaEn, cx, 232);
    ctx.fillText('STAR OF WONDER · MMXXVI', cx, h - 230);
    ctx.restore();
  }
}

function buildUniqueTarotBackPBR(card, colorScale = 1.0, auxScale = 0.5, maxAniso = 8) {
  const base = getSharedCardBases(colorScale, auxScale);
  const makeC = (w, h, src) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.drawImage(src, 0, 0);
    ctx.scale(w / TEX_W, h / TEX_H);
    return { c, ctx };
  };

  const { c: colorC, ctx: cCtx } = makeC(base.cw, base.ch, base.velvetC);
  const { c: bumpC, ctx: bCtx } = makeC(base.aw, base.ah, base.bumpC);
  const { c: metalC, ctx: mCtx } = makeC(base.aw, base.ah, base.metalC);
  const { c: roughC, ctx: rCtx } = makeC(base.aw, base.ah, base.roughC);
  const { c: coatC, ctx: kCtx } = makeC(base.aw, base.ah, base.coatC);

  paintUniqueBackArtwork(cCtx, card, 'color');
  paintUniqueBackArtwork(bCtx, card, 'bump');
  paintUniqueBackArtwork(mCtx, card, 'metal');
  paintUniqueBackArtwork(rCtx, card, 'rough');
  paintUniqueBackArtwork(kCtx, card, 'coat');

  return {
    map: makeCardTexture(colorC, true, maxAniso),
    bumpMap: makeCardTexture(bumpC, false, maxAniso),
    metalnessMap: makeCardTexture(metalC, false, maxAniso),
    roughnessMap: makeCardTexture(roughC, false, maxAniso),
    clearcoatMap: makeCardTexture(coatC, false, maxAniso),
  };
}

/**
 * Physical 3D Luxury Sculpted Satin-Gold & Royal-Emerald Tarot Card:
 * - Unmistakable Royal Christmas Emerald matte-satin velvet body (zero pitch-black washout!)
 * - Soft satin-brushed antique 18K gold 3D sculpted relief (zero chrome white-glare light pollution!)
 * - Razor-sharp non-glare typography (metalness = 0, matte cream-ivory ink on deep emerald!)
 * - Anti-reflective crystal glass portal + GPU depth-map parallax revealing 9 complete panoramic worlds
 * - NINE (9) completely distinct bespoke 2D + 3D raised collector Tarot Backs!
 */
export class TarotCard3D {
  constructor(tarotStudio, materials, sparkleTexture, profile = null) {
    this.studio = tarotStudio;
    this.materials = materials;
    this.sparkleTexture = sparkleTexture;
    this.profile = profile;
    this.colorScale = profile?.cardColorScale ?? 1.0;
    this.auxScale = profile?.cardAuxScale ?? 0.5;
    this.maxAniso = 8;

    // Dedicated Multi-Material Luxury Gold & Antique Brass PBR materials:
    // Rich champagne-gold specular glints on 3D edges/pearls/stars without white bloom glare!
    this.satinGold = new THREE.MeshPhysicalMaterial({
      color: 0xedca7e,
      metalness: 0.92,
      roughness: 0.26,
      clearcoat: 0.36,
      clearcoatRoughness: 0.2,
      envMapIntensity: 1.24,
    });
    this.satinAntiqueBrass = new THREE.MeshPhysicalMaterial({
      color: 0xc99c4a,
      metalness: 0.88,
      roughness: 0.35,
      clearcoat: 0.22,
      clearcoatRoughness: 0.28,
      envMapIntensity: 1.05,
    });

    this.group = new THREE.Group();
    this.group.visible = false;

    this.cardPivot = new THREE.Group();
    this.group.add(this.cardPivot);

    this.cardAssetCache = new Map();
    this.activeCard = null;
    this.activeExportCanvas = null;

    this.isOpen = false;
    this.isFlipped = false;
    this.revealProgress = 0;
    this.revealState = 'hidden';
    this.revealTimer = 0;
    this.revealDuration = 0.92;

    this.switchAnim = 0;
    this.switchDir = 1;

    this.flipAngle = 0;
    this.dragTiltX = 0;
    this.dragTiltY = 0;
    this.targetDragX = 0;
    this.targetDragY = 0;
    this.isDragging = false;
    this.zoomScale = 1.0;
    this.targetZoom = 1.0;
    this.isPinchZooming = false;
    this.swayTime = 0;

    this._originPos = new THREE.Vector3(0, 2.2, 2.5);
    this._heroPos = new THREE.Vector3(0, 2.42, 0.92);
    this._curPos = new THREE.Vector3();
    this._invMat = new THREE.Matrix4();
    this._localCamPos = new THREE.Vector3();

    this._buildSculptedReliefCard();
    this._buildGlassPortalAndSubtleSparkles();
    this._buildGalleryLighting();
  }

  _buildSculptedReliefCard() {
    const goldSatin = this.satinGold;
    const goldBrass = this.satinAntiqueBrass;

    // 1. Solid Satin-Gold Card Backing Chassis (z = -0.058 .. +0.008 — strictly BEHIND recessed portal at +0.020!)
    const coreShape = createRoundedRectShape(CARD_W, CARD_H, CARD_R);
    const coreGeo = new THREE.ExtrudeGeometry(coreShape, {
      depth: 0.042,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 3,
      curveSegments: 24,
    });
    coreGeo.translate(0, 0, -0.046);
    const coreMesh = new THREE.Mesh(coreGeo, goldBrass);
    coreMesh.castShadow = true;
    this.cardPivot.add(coreMesh);

    // 2. REAL 3D Cut-Out Gothic Arch Shadow-Box Bezel with Satin-Gold Recessed Interior Walls!
    const bezelShape = createRoundedRectShape(CARD_W - 0.022, CARD_H - 0.022, CARD_R - 0.01);
    const archHole = createGothicArchPath3D(0.0, false);
    bezelShape.holes.push(archHole);

    const bezelExtrudeGeo = new THREE.ExtrudeGeometry(bezelShape, {
      depth: 0.054,
      bevelEnabled: true,
      bevelThickness: 0.009,
      bevelSize: 0.008,
      bevelSegments: 2,
      curveSegments: 28,
    });
    bezelExtrudeGeo.translate(0, 0, 0.012);
    this.cardPivot.add(new THREE.Mesh(bezelExtrudeGeo, goldBrass));

    // Royal-Emerald Silk Velvet + Spot-UV Gloss Damask + Hot-Stamped Gold Foil Front Plate!
    const bezelFaceGeo = createNormalizedFaceGeometry(bezelShape, CARD_W, CARD_H, 28);
    this.frontBezelMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 1.0, // Driven per-pixel: 0.02 velvet, 0.88 hot-stamped gold foil!
      roughness: 1.0, // Driven per-pixel: 0.78 silk velvet, 0.32 spot-UV damask, 0.26 gold foil!
      bumpScale: 0.044,
      sheen: 0.95, // Authentic physical emerald silk-velvet luster across whole card!
      sheenRoughness: 0.42,
      sheenColor: new THREE.Color(0x45c898),
      clearcoat: 1.0, // Driven per-pixel by clearcoatMap (spot-UV damask + foil lacquer!)
      clearcoatRoughness: 0.24,
      envMapIntensity: 1.12,
    });
    this.frontBezelMesh = new THREE.Mesh(bezelFaceGeo, this.frontBezelMat);
    this.frontBezelMesh.position.z = 0.0765;
    this.cardPivot.add(this.frontBezelMesh);

    // 3. REAL PHYSICAL 3D SCULPTED SATIN-GOLD RELIEF ORNAMENTS (front)
    const relief = new THREE.Group();
    relief.position.z = 0.076;
    this.cardPivot.add(relief);

    // 3a. Outer Raised 3D Bevelled Satin-Gold Frame Rim
    const outerFrameShape = createRoundedRectShape(CARD_W - 0.065, CARD_H - 0.065, CARD_R - 0.025);
    const outerFrameHole = createRoundedRectShape(CARD_W - 0.145, CARD_H - 0.145, CARD_R - 0.04);
    outerFrameShape.holes.push(outerFrameHole);
    const outerFrameGeo = new THREE.ExtrudeGeometry(outerFrameShape, {
      depth: 0.017,
      bevelEnabled: true,
      bevelSize: 0.0055,
      bevelThickness: 0.007,
      bevelSegments: 2,
      curveSegments: 24,
    });
    relief.add(new THREE.Mesh(outerFrameGeo, goldSatin));

    // 3b. 48 Real 3D Satin-Gold Pearl Beads lining the relief channel
    const pearlGeo = new THREE.SphereGeometry(0.014, 10, 10);
    const hw = CARD_W * 0.5 - 0.052;
    const hh = CARD_H * 0.5 - 0.052;
    for (let i = 0; i < 11; i++) {
      const x = -hw + 0.24 + (i / 10) * (hw * 2 - 0.48);
      const pTop = new THREE.Mesh(pearlGeo, goldSatin);
      pTop.position.set(x, hh, 0.017);
      const pBot = new THREE.Mesh(pearlGeo, goldSatin);
      pBot.position.set(x, -hh, 0.017);
      relief.add(pTop, pBot);
    }
    for (let i = 0; i < 17; i++) {
      const y = -hh + 0.26 + (i / 16) * (hh * 2 - 0.52);
      const pL = new THREE.Mesh(pearlGeo, goldSatin);
      pL.position.set(-hw, y, 0.017);
      const pR = new THREE.Mesh(pearlGeo, goldSatin);
      pR.position.set(hw, y, 0.017);
      relief.add(pL, pR);
    }

    // 3c. Four Real 3D Baroque Sculpted Corner Brackets & Stars
    const cornerGeo = createSculpted3DCornerScroll(0.24, 0.015);
    const cornerStarGeo = createSculpted3DStar(0.035, 0.013, 4, 0.015);
    [[-1, -1, 0], [1, -1, Math.PI / 2], [1, 1, Math.PI], [-1, 1, -Math.PI / 2]].forEach(([sx, sy, rot]) => {
      const cg = new THREE.Group();
      cg.position.set(sx * (CARD_W * 0.5 - 0.072), sy * (CARD_H * 0.5 - 0.072), 0.004);
      cg.rotation.z = rot;
      cg.add(new THREE.Mesh(cornerGeo, goldBrass));
      const star = new THREE.Mesh(cornerStarGeo, goldSatin);
      star.position.set(0.052, 0.052, 0.011);
      cg.add(star);
      relief.add(cg);
    });

    // 3d. Twin Sculpted 3D Curved Gothic Arch Moldings
    const archOuterCurve = sampleGothicArchCurve3D(-0.018, 0.012);
    const archInnerCurve = sampleGothicArchCurve3D(0.012, 0.015);
    relief.add(
      new THREE.Mesh(new THREE.TubeGeometry(archOuterCurve, 108, 0.022, 10, true), goldBrass),
      new THREE.Mesh(new THREE.TubeGeometry(archInnerCurve, 108, 0.012, 8, true), goldSatin)
    );

    // 3e. Crowning 3D 8-Point Gothic Apex Star + Spandrel Stars
    const apexStar = new THREE.Mesh(createSculpted3DStar(0.07, 0.024, 8, 0.018), goldSatin);
    apexStar.position.set(0, pxToWorldY(ARCH_PX.top) + 0.03, 0.013);
    relief.add(apexStar);

    const spandrelStarGeo = createSculpted3DStar(0.046, 0.015, 4, 0.014);
    [-1, 1].forEach((side) => {
      const s1 = new THREE.Mesh(spandrelStarGeo, goldSatin);
      s1.position.set(side * 0.72, pxToWorldY(252), 0.008);
      const s2 = new THREE.Mesh(createSculpted3DStar(0.026, 0.009, 4, 0.012), goldBrass);
      s2.position.set(side * 0.8, pxToWorldY(325), 0.006);
      relief.add(s1, s2);
    });

    // 3f. Top 3D Raised Roman-Numeral Diamond Cartouche, Flanking Crescent Moons & Rails
    const topY = pxToWorldY(122);
    const diaPts = [
      new THREE.Vector3(0, topY + 0.09, 0.013),
      new THREE.Vector3(0.18, topY, 0.013),
      new THREE.Vector3(0, topY - 0.09, 0.013),
      new THREE.Vector3(-0.18, topY, 0.013),
    ];
    relief.add(
      new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(diaPts, true, 'catmullrom', 0.01), 32, 0.012, 8, true), goldSatin)
    );
    [-1, 1].forEach((side) => {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.44, 8), goldBrass);
      rail.rotation.z = Math.PI / 2;
      rail.position.set(side * 0.43, topY, 0.01);
      const moon = new THREE.Mesh(createSculpted3DCrescent(0.052, 0.015, side < 0), goldSatin);
      moon.position.set(side * 0.49, topY, 0.004);
      const dot = new THREE.Mesh(new THREE.OctahedronGeometry(0.019, 0), goldSatin);
      dot.position.set(side * 0.68, topY, 0.012);
      relief.add(rail, moon, dot);
    });

    // 3g. Raised 3D Divider Bar + Faceted Emerald Brooch
    const divY = pxToWorldY(1214);
    [-1, 1].forEach((side) => {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.68, 8), goldBrass);
      bar.rotation.z = Math.PI / 2;
      bar.position.set(side * 0.45, divY, 0.012);
      const st = new THREE.Mesh(createSculpted3DStar(0.023, 0.0085, 4, 0.012), goldSatin);
      st.position.set(side * 0.14, divY, 0.01);
      relief.add(bar, st);
    });
    const broochRing = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.012, 8, 24), goldSatin);
    broochRing.position.set(0, divY, 0.014);
    const broochGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), this.materials.emeraldCrystal);
    broochGem.scale.set(0.95, 1.15, 0.55);
    broochGem.position.set(0, divY, 0.021);
    relief.add(broochRing, broochGem);

    const botSeal = new THREE.Mesh(createSculpted3DStar(0.035, 0.013, 4, 0.013), goldSatin);
    botSeal.position.set(0, pxToWorldY(1748), 0.008);
    relief.add(botSeal);

    // 4. Back Royal-Emerald Silk Velvet + Spot-UV Damask + Hot-Stamped Foil Plate (unique per card I–IX!)
    const backFaceGeo = createNormalizedFaceGeometry(createRoundedRectShape(CARD_W - 0.024, CARD_H - 0.024, CARD_R - 0.01), CARD_W, CARD_H, 24);
    this.backMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 1.0,
      roughness: 1.0,
      bumpScale: 0.044,
      sheen: 0.95,
      sheenRoughness: 0.42,
      sheenColor: new THREE.Color(0x45c898),
      clearcoat: 1.0,
      clearcoatRoughness: 0.24,
      envMapIntensity: 1.12,
    });
    this.backMesh = new THREE.Mesh(backFaceGeo, this.backMat);
    this.backMesh.rotation.y = Math.PI;
    this.backMesh.position.z = -0.0585;
    this.cardPivot.add(this.backMesh);

    const backRelief = new THREE.Group();
    backRelief.rotation.y = Math.PI;
    backRelief.position.z = -0.059;
    // Shared raised 3D satin-gold outer back frame + 4 corner stars
    backRelief.add(new THREE.Mesh(outerFrameGeo, goldBrass));
    [[-1, -1, 0], [1, -1, Math.PI / 2], [1, 1, Math.PI], [-1, 1, -Math.PI / 2]].forEach(([sx, sy, rot]) => {
      const cg = new THREE.Group();
      cg.position.set(sx * (CARD_W * 0.5 - 0.072), sy * (CARD_H * 0.5 - 0.072), 0.004);
      cg.rotation.z = rot;
      cg.add(new THREE.Mesh(cornerGeo, goldBrass));
      backRelief.add(cg);
    });

    // Build NINE (9) distinct physical 3D satin-gold back relief medallions (toggled per active card!)
    this.backEmblems = this._buildNine3DBackEmblems(goldSatin, goldBrass);
    this.backEmblems.forEach((em) => {
      em.visible = false;
      backRelief.add(em);
    });
    this.cardPivot.add(backRelief);
  }

  _buildNine3DBackEmblems(goldSatin, goldBrass) {
    const emblems = [];

    // 0 (I · THE HEIRLOOM): 3D Oval Fabergé Egg Medallion + Equatorial Ring + Ruby Center Gem
    const e0 = new THREE.Group();
    const eggRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.016, 10, 48), goldSatin);
    eggRing.scale.set(0.84, 1.16, 1);
    const eggEq = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.7, 8), goldBrass);
    eggEq.rotation.z = Math.PI / 2;
    const eggGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), this.materials.burgundyEnamel);
    eggGem.scale.set(0.8, 1.15, 0.35);
    eggGem.position.z = 0.015;
    const crownStar = new THREE.Mesh(createSculpted3DStar(0.09, 0.032, 6, 0.016), goldSatin);
    crownStar.position.set(0, 0.56, 0.004);
    e0.add(eggRing, eggEq, eggGem, crownStar);
    emblems.push(e0);

    // 1 (II · THE SNOWGLOBE): 3D Six-Fold Snowflake Crystal & Hexagonal Gold Frame
    const e1 = new THREE.Group();
    const hex = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.013, 8, 6), goldBrass);
    hex.rotation.z = Math.PI / 6;
    e1.add(hex);
    for (let i = 0; i < 6; i++) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.92, 6), goldSatin);
      arm.rotation.z = (i / 6) * Math.PI;
      e1.add(arm);
    }
    const snowGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), this.materials.clearCrystal);
    snowGem.scale.set(1, 1, 0.38);
    snowGem.position.z = 0.016;
    e1.add(snowGem);
    emblems.push(e1);

    // 2 (III · THE SANCTUARY): 3D Pointed Sanctuary Lantern Frame & Glowing 8-Point Star
    const e2 = new THREE.Group();
    const lanPts = [
      new THREE.Vector3(0, 0.46, 0.012),
      new THREE.Vector3(0.24, 0.25, 0.012),
      new THREE.Vector3(0.18, -0.26, 0.012),
      new THREE.Vector3(0, -0.44, 0.012),
      new THREE.Vector3(-0.18, -0.26, 0.012),
      new THREE.Vector3(-0.24, 0.25, 0.012),
    ];
    e2.add(
      new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lanPts, true, 'catmullrom', 0.02), 48, 0.015, 8, true), goldSatin),
      new THREE.Mesh(createSculpted3DStar(0.14, 0.048, 8, 0.018), goldSatin)
    );
    emblems.push(e2);

    // 3 (IV · THE CARILLON): 3D Acoustic Concentric Chime Rings + Twin Crescent Moons
    const e3 = new THREE.Group();
    e3.add(
      new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.014, 8, 52), goldBrass),
      new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.012, 8, 44), goldSatin)
    );
    const mTop = new THREE.Mesh(createSculpted3DCrescent(0.11, 0.016, true), goldSatin);
    mTop.position.set(0, 0.78, 0.004);
    const mBot = new THREE.Mesh(createSculpted3DCrescent(0.11, 0.016, false), goldSatin);
    mBot.position.set(0, -0.78, 0.004);
    const cGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), this.materials.emeraldCrystal);
    cGem.scale.set(0.85, 1.25, 0.35);
    cGem.position.z = 0.015;
    e3.add(mTop, mBot, cGem);
    emblems.push(e3);

    // 4 (V · THE VOYAGER): 3D Diamond Star-Map Frame + Tilted Orbital Comet Rings + Guiding Star
    const e4 = new THREE.Group();
    const o1 = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.012, 8, 52), goldSatin);
    o1.scale.set(1.25, 0.48, 1);
    o1.rotation.z = 0.52;
    const o2 = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.012, 8, 52), goldBrass);
    o2.scale.set(1.25, 0.48, 1);
    o2.rotation.z = -0.52;
    const vStar = new THREE.Mesh(createSculpted3DStar(0.16, 0.05, 8, 0.018), goldSatin);
    vStar.position.y = 0.22;
    e4.add(o1, o2, vStar);
    emblems.push(e4);

    // 5 (VI · THE GRIMOIRE): 3D Sculpted Open Book Silhouette + Rising Celestial Starburst
    const e5 = new THREE.Group();
    [-1, 1].forEach((side) => {
      const page = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.018), goldBrass);
      page.position.set(side * 0.22, -0.1, 0.01);
      page.rotation.y = side * -0.16;
      e5.add(page);
    });
    const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.38, 8), goldSatin);
    spine.position.set(0, -0.1, 0.014);
    const gStar = new THREE.Mesh(createSculpted3DStar(0.15, 0.048, 8, 0.018), goldSatin);
    gStar.position.set(0, 0.42, 0.005);
    e5.add(spine, gStar);
    emblems.push(e5);

    // 6 (VII · THE NORTH STAR): 3D Triple Concentric Astrolabe Rings + 8-Point Bethlehem Star
    const e6 = new THREE.Group();
    e6.add(
      new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.014, 10, 60), goldSatin),
      new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.01, 8, 52), goldBrass),
      new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.011, 8, 44), goldSatin),
      new THREE.Mesh(createSculpted3DStar(0.2, 0.055, 8, 0.018), goldSatin)
    );
    emblems.push(e6);

    // 7 (VIII · THE CATHEDRAL): 3D 12-Spoke Stained-Glass Rose Wheel + Emerald/Ruby Jewels
    const e7 = new THREE.Group();
    e7.add(
      new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.016, 10, 56), goldSatin),
      new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.011, 8, 40), goldBrass)
    );
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.18, 6), goldBrass);
      sp.rotation.z = (i / 6) * Math.PI;
      e7.add(sp);
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + Math.PI / 12;
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.036, 0),
        i % 2 === 0 ? this.materials.emeraldCrystal : this.materials.burgundyEnamel
      );
      gem.scale.set(0.85, 0.85, 0.4);
      gem.position.set(Math.cos(a) * 0.46, Math.sin(a) * 0.46, 0.014);
      e7.add(gem);
    }
    e7.add(new THREE.Mesh(createSculpted3DStar(0.11, 0.04, 6, 0.016), goldSatin));
    emblems.push(e7);

    // 8 (IX · THE KEEPSAKE): 3D Sculpted Palace Brass Hourglass & Radiant Sunburst Halo
    const e8 = new THREE.Group();
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.032, 0.022), goldSatin);
    topBar.position.set(0, 0.52, 0.012);
    const botBar = topBar.clone();
    botBar.position.y = -0.52;
    const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.04, 8), goldBrass);
    pL.position.set(-0.26, 0, 0.012);
    const pR = pL.clone();
    pR.position.x = 0.26;
    const bulbTop = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.48, 16), goldSatin);
    bulbTop.rotation.x = Math.PI;
    bulbTop.scale.set(1, 1, 0.14);
    bulbTop.position.set(0, 0.25, 0.012);
    const bulbBot = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.48, 16), goldSatin);
    bulbBot.scale.set(1, 1, 0.14);
    bulbBot.position.set(0, -0.25, 0.012);
    const waistStar = new THREE.Mesh(createSculpted3DStar(0.08, 0.028, 4, 0.016), goldSatin);
    waistStar.position.z = 0.016;
    e8.add(topBar, botBar, pL, pR, bulbTop, bulbBot, waistStar);
    emblems.push(e8);

    return emblems;
  }

  _buildGlassPortalAndSubtleSparkles() {
    const archGeo = createNormalizedArchGeometry(0.0);

    // 1. RECESSED 3D DEPTH-MAPPED PARALLAX OCCLUSION PORTAL (z = +0.020)
    this.portalUniforms = {
      uColorMap: { value: null },
      uDepthMap: { value: null },
      uLocalCamPos: { value: new THREE.Vector3(0, 0, 6) },
      uTime: { value: 0 },
      uParallaxStrength: { value: 0.1 },
    };
    const parallaxSteps = this.profile?.parallaxSteps ?? 16;
    this.portalMat = new THREE.ShaderMaterial({
      vertexShader: PARALLAX_PORTAL_VERTEX,
      fragmentShader: `#define PARALLAX_STEPS ${parallaxSteps}\n${PARALLAX_PORTAL_FRAGMENT}`,
      uniforms: this.portalUniforms,
    });
    this.portalMesh = new THREE.Mesh(archGeo, this.portalMat);
    this.portalMesh.position.z = 0.020;
    this.cardPivot.add(this.portalMesh);

    // 2. ANTI-REFLECTIVE MUSEUM CRYSTAL GLASS PANE (z = +0.068 — 98% crystal clear center, whisper edge glint!)
    this.glassUniforms = {
      uLocalCamPos: { value: new THREE.Vector3(0, 0, 6) },
      uTime: { value: 0 },
    };
    this.glassMat = new THREE.ShaderMaterial({
      vertexShader: CRYSTAL_GLASS_VERTEX,
      fragmentShader: CRYSTAL_GLASS_FRAGMENT,
      uniforms: this.glassUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });
    this.glassPaneMesh = new THREE.Mesh(archGeo, this.glassMat);
    this.glassPaneMesh.position.z = 0.068;
    this.glassPaneMesh.renderOrder = 2;
    this.cardPivot.add(this.glassPaneMesh);

    const syncLocalCam = (_renderer, _scene, camera) => {
      this._invMat.copy(this.cardPivot.matrixWorld).invert();
      this._localCamPos.copy(camera.position).applyMatrix4(this._invMat);
      this.portalUniforms.uLocalCamPos.value.copy(this._localCamPos);
      this.glassUniforms.uLocalCamPos.value.copy(this._localCamPos);
    };
    this.portalMesh.onBeforeRender = syncLocalCam;

    // 3. Delicate ultra-subtle floating starlight dust outside the glass (never blocks the artwork!)
    const count = 18;
    const pos = new Float32Array(count * 3);
    this.holoSeeds = new Float32Array(count * 4);
    const minX = pxToWorldX(ARCH_PX.left + 60);
    const maxX = pxToWorldX(ARCH_PX.left + ARCH_PX.width - 60);
    const minY = pxToWorldY(ARCH_PX.top + ARCH_PX.height - 60);
    const maxY = pxToWorldY(ARCH_PX.top + 120);

    for (let i = 0; i < count; i++) {
      const x0 = minX + Math.random() * (maxX - minX);
      const y0 = minY + Math.random() * (maxY - minY);
      const z0 = 0.095 + Math.random() * 0.075;
      this.holoSeeds[i * 4] = x0;
      this.holoSeeds[i * 4 + 1] = y0;
      this.holoSeeds[i * 4 + 2] = z0;
      this.holoSeeds[i * 4 + 3] = Math.random() * Math.PI * 2;
      pos[i * 3] = x0;
      pos[i * 3 + 1] = y0;
      pos[i * 3 + 2] = z0;
    }
    const hGeo = new THREE.BufferGeometry();
    hGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.holoMat = new THREE.PointsMaterial({
      size: 0.042,
      map: this.sparkleTexture,
      color: 0xffe9b0,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.holoPoints = new THREE.Points(hGeo, this.holoMat);
    this.cardPivot.add(this.holoPoints);
  }

  _buildGalleryLighting() {
    // Soft diffused gallery raking light (restrained intensity -> brings out 3D satin-gold relief with ZERO glare!)
    this.reliefKeyLight = new THREE.DirectionalLight(0xfff1d6, 0);
    this.reliefKeyLight.position.set(2.8, 3.2, 4.2);
    this.group.add(this.reliefKeyLight);

    this.reliefRimLight = new THREE.DirectionalLight(0x4be0ad, 0);
    this.reliefRimLight.position.set(-3.4, 1.8, 2.8);
    this.group.add(this.reliefRimLight);

    const dustCount = 36;
    const pos = new Float32Array(dustCount * 3);
    this.auraSeeds = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      const a = (i / dustCount) * Math.PI * 2;
      const r = 1.45 + Math.random() * 0.85;
      this.auraSeeds[i * 3] = a;
      this.auraSeeds[i * 3 + 1] = r;
      this.auraSeeds[i * 3 + 2] = (Math.random() - 0.5) * 3.8;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = this.auraSeeds[i * 3 + 2];
      pos[i * 3 + 2] = -0.55 - Math.random() * 0.5;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.auraMat = new THREE.PointsMaterial({
      size: 0.11,
      map: this.sparkleTexture,
      color: 0xffdf99,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.auraPoints = new THREE.Points(geo, this.auraMat);
    this.group.add(this.auraPoints);
  }

  _getOrCreateCardAssets(card) {
    let entry = this.cardAssetCache.get(card.index);
    if (!entry) {
      const { colorCanvas, depthCanvas } = this.studio.renderScenePair(card.studioSceneId);
      const bezelPBR = buildFrontBezelPBR(card, this.colorScale, this.auxScale, this.maxAniso);
      const backPBR = buildUniqueTarotBackPBR(card, this.colorScale, this.auxScale, this.maxAniso);

      const colorTex = new THREE.CanvasTexture(colorCanvas);
      colorTex.colorSpace = THREE.SRGBColorSpace;
      colorTex.anisotropy = this.maxAniso;

      const depthTex = new THREE.CanvasTexture(depthCanvas);
      depthTex.generateMipmaps = false;
      depthTex.minFilter = THREE.LinearFilter;
      depthTex.magFilter = THREE.LinearFilter;

      entry = { colorCanvas, colorTex, depthTex, bezelPBR, backPBR, exportCanvas: null };
      this.cardAssetCache.set(card.index, entry);
    }
    return entry;
  }

  /**
   * Pre-renders & uploads all GPU textures for a card during startup preloading
   * so opening or switching ANY card during the live experience is 100% instant (0ms hitch)!
   */
  preloadCard(card, renderer = null) {
    const entry = this._getOrCreateCardAssets(card);
    if (renderer && typeof renderer.initTexture === 'function') {
      renderer.initTexture(entry.colorTex);
      renderer.initTexture(entry.depthTex);
      Object.values(entry.bezelPBR).forEach((tex) => {
        if (tex) renderer.initTexture(tex);
      });
      Object.values(entry.backPBR).forEach((tex) => {
        if (tex) renderer.initTexture(tex);
      });
    }
    return entry;
  }

  _applyCardAssets(card) {
    const entry = this._getOrCreateCardAssets(card);

    // Apply front panoramic glass portal + front royal emerald plate
    this.portalUniforms.uColorMap.value = entry.colorTex;
    this.portalUniforms.uDepthMap.value = entry.depthTex;

    this.frontBezelMat.map = entry.bezelPBR.map;
    this.frontBezelMat.bumpMap = entry.bezelPBR.bumpMap;
    this.frontBezelMat.metalnessMap = entry.bezelPBR.metalnessMap;
    this.frontBezelMat.roughnessMap = entry.bezelPBR.roughnessMap;
    this.frontBezelMat.clearcoatMap = entry.bezelPBR.clearcoatMap;
    this.frontBezelMat.needsUpdate = true;

    // Apply card-specific UNIQUE 2D embossed back + card-specific UNIQUE 3D sculpted back emblem!
    this.backMat.map = entry.backPBR.map;
    this.backMat.bumpMap = entry.backPBR.bumpMap;
    this.backMat.metalnessMap = entry.backPBR.metalnessMap;
    this.backMat.roughnessMap = entry.backPBR.roughnessMap;
    this.backMat.clearcoatMap = entry.backPBR.clearcoatMap;
    this.backMat.needsUpdate = true;

    const backStyleIdx = card.styleId ?? card.index;
    this.backEmblems.forEach((em, idx) => {
      em.visible = idx === backStyleIdx;
    });

    this.activeCard = card;
    this.activeExportCanvas = entry.exportCanvas;
  }

  /**
   * One-shot full flagship resolution texture override (`1080×1820` card plate + `540×910` PBR relief +
   * `920×1080` studio diorama) used ONLY during「保存礼卡」studio capture on mobile/low-end tiers,
   * then immediately disposed so exported PNGs match desktop flagship 100% with 0 permanent RAM cost!
   */
  createFullResPhotoOverride(card, side = 'front') {
    if (!card) return null;
    const needsCardUpgrade = this.colorScale < 0.995 || this.auxScale < 0.495;
    const needsStudioUpgrade = side === 'front' && (this.studio.photoW < 920 || this.studio.photoH < 1080);
    if (!needsCardUpgrade && !needsStudioUpgrade) return null;

    const entry = this._getOrCreateCardAssets(card);
    const disposables = [];
    let fullPlatePBR = null;
    let fullStudioTex = null;

    if (needsCardUpgrade) {
      fullPlatePBR =
        side === 'back'
          ? buildUniqueTarotBackPBR(card, 1.0, 0.5, 8)
          : buildFrontBezelPBR(card, 1.0, 0.5, 8);
      Object.values(fullPlatePBR).forEach((t) => {
        if (t) disposables.push(t);
      });
    }

    if (needsStudioUpgrade) {
      const fullColorCanvas = this.studio.renderFullResColorCanvas(card.studioSceneId);
      if (fullColorCanvas) {
        fullStudioTex = new THREE.CanvasTexture(fullColorCanvas);
        fullStudioTex.colorSpace = THREE.SRGBColorSpace;
        fullStudioTex.anisotropy = 8;
        disposables.push(fullStudioTex);
      }
    }

    return {
      apply: () => {
        if (fullStudioTex) {
          this.portalUniforms.uColorMap.value = fullStudioTex;
        }
        if (fullPlatePBR) {
          const mat = side === 'back' ? this.backMat : this.frontBezelMat;
          mat.map = fullPlatePBR.map;
          mat.bumpMap = fullPlatePBR.bumpMap;
          mat.metalnessMap = fullPlatePBR.metalnessMap;
          mat.roughnessMap = fullPlatePBR.roughnessMap;
          mat.clearcoatMap = fullPlatePBR.clearcoatMap;
          mat.needsUpdate = true;
        }
      },
      restoreAndDispose: () => {
        if (fullStudioTex) {
          this.portalUniforms.uColorMap.value = entry.colorTex;
        }
        if (fullPlatePBR) {
          const mat = side === 'back' ? this.backMat : this.frontBezelMat;
          const orig = side === 'back' ? entry.backPBR : entry.bezelPBR;
          mat.map = orig.map;
          mat.bumpMap = orig.bumpMap;
          mat.metalnessMap = orig.metalnessMap;
          mat.roughnessMap = orig.roughnessMap;
          mat.clearcoatMap = orig.clearcoatMap;
          mat.needsUpdate = true;
        }
        disposables.forEach((t) => t.dispose());
      },
    };
  }

  openCard(card, originWorldPos = null) {
    this._applyCardAssets(card);
    if (originWorldPos) this._originPos.copy(originWorldPos);
    else this._originPos.set(0, 2.2, 2.6);

    this.isOpen = true;
    this.isFlipped = false;
    this.flipAngle = 0;
    this.revealState = 'opening';
    this.revealTimer = 0;
    this.revealDuration = 0.92;
    this.swayTime = 0;
    this.targetDragX = 0;
    this.targetDragY = 0;
    this.zoomScale = 1.0;
    this.targetZoom = 1.0;
    this.isPinchZooming = false;
    this.group.visible = true;
  }

  switchCard(card, direction = 1) {
    this._applyCardAssets(card);
    this.isFlipped = false;
    this.switchAnim = 1.0;
    this.switchDir = direction >= 0 ? 1 : -1;
    this.swayTime = 0;
    this.targetZoom = 1.0;
    this.isPinchZooming = false;
  }

  closeCard() {
    if (!this.isOpen && this.revealState === 'hidden') return;
    this.isOpen = false;
    this.targetZoom = 1.0;
    this.isPinchZooming = false;
    this.revealState = 'closing';
    this.revealTimer = 0;
    this.revealDuration = 0.5;
  }

  toggleFlip() {
    if (!this.isOpen) return false;
    this.isFlipped = !this.isFlipped;
    return this.isFlipped;
  }

  setDragTilt(deltaX, deltaY) {
    this.isDragging = true;
    this.targetDragY = THREE.MathUtils.clamp(this.targetDragY + deltaX * 2.4, -0.56, 0.56);
    this.targetDragX = THREE.MathUtils.clamp(this.targetDragX + deltaY * 1.5, -0.34, 0.34);
  }

  releaseDragTilt() {
    this.isDragging = false;
    this.targetDragX = 0;
    this.targetDragY = 0;
  }

  adjustPinchZoom(scaleFactor) {
    if (!this.isOpen || this.revealState !== 'open') return;
    if (!Number.isFinite(scaleFactor) || scaleFactor <= 0) return;
    this.isPinchZooming = true;
    this.targetZoom = THREE.MathUtils.clamp(this.targetZoom * scaleFactor, 1.0, 1.3);
  }

  releasePinchZoom() {
    this.isPinchZooming = false;
    this.targetZoom = 1.0;
  }

  exportFrontDataURL() {
    if (!this.activeCard) return null;
    const entry = this.cardAssetCache.get(this.activeCard.index);
    if (!entry) return null;
    if (!entry.exportCanvas) {
      entry.exportCanvas = buildFallbackExportCanvas(this.activeCard, entry.colorCanvas);
      this.activeExportCanvas = entry.exportCanvas;
    }
    return entry.exportCanvas.toDataURL('image/png');
  }

  update(dt, elapsed, isPortrait = true) {
    if (this.revealState === 'hidden') {
      this.group.visible = false;
      this.reliefKeyLight.intensity = 0;
      this.reliefRimLight.intensity = 0;
      return;
    }

    this._heroPos.set(0, isPortrait ? 2.42 : 2.34, 0.92);

    if (this.revealState === 'opening') {
      this.revealTimer += dt;
      const raw = Math.min(1, this.revealTimer / this.revealDuration);
      this.revealProgress = easeOutQuint(raw);
      if (raw >= 1) {
        this.revealState = 'open';
        this.revealProgress = 1;
      }
    } else if (this.revealState === 'closing') {
      this.revealTimer += dt;
      const raw = Math.min(1, this.revealTimer / this.revealDuration);
      this.revealProgress = 1 - easeInOutCubic(raw);
      if (raw >= 1) {
        this.revealState = 'hidden';
        this.revealProgress = 0;
        this.group.visible = false;
        this.reliefKeyLight.intensity = 0;
        this.reliefRimLight.intensity = 0;
        return;
      }
    }

    const p = this.revealProgress;

    if (this.switchAnim > 0.001) {
      this.switchAnim = Math.max(0, this.switchAnim - dt * 3.1);
    }
    const swEase = easeOutQuint(1 - this.switchAnim);
    const swOffset = (1 - swEase) * this.switchDir;

    this._curPos.lerpVectors(this._originPos, this._heroPos, p);
    const arcLift = Math.sin(p * Math.PI) * 0.4;
    const floatY = Math.sin(elapsed * 1.1) * 0.032 * p;
    this.cardPivot.position.set(
      this._curPos.x + swOffset * 0.85,
      this._curPos.y + arcLift + floatY,
      this._curPos.z - Math.abs(swOffset) * 0.45
    );

    const zoomSmooth = 1 - Math.exp(-(this.isPinchZooming ? 18 : 8.5) * dt);
    this.zoomScale = THREE.MathUtils.lerp(this.zoomScale, this.targetZoom, zoomSmooth);

    const heroScale = isPortrait ? 0.95 : 0.96;
    const scale = THREE.MathUtils.lerp(0.14, heroScale, p) * (1 - Math.abs(swOffset) * 0.1) * this.zoomScale;
    this.cardPivot.scale.setScalar(scale);

    const targetFlip = this.isFlipped ? Math.PI : 0;
    this.flipAngle = THREE.MathUtils.lerp(this.flipAngle, targetFlip, 1 - Math.exp(-7.2 * dt));

    const dragSmooth = 1 - Math.exp(-(this.isDragging ? 14 : 5.2) * dt);
    this.dragTiltX = THREE.MathUtils.lerp(this.dragTiltX, this.targetDragX, dragSmooth);
    this.dragTiltY = THREE.MathUtils.lerp(this.dragTiltY, this.targetDragY, dragSmooth);

    if (this.revealState === 'open') {
      this.swayTime += dt;
    }
    const swayFade = this.isDragging || this.isPinchZooming || this.zoomScale > 1.03 ? 0.14 : 1.0;
    const swayYaw = Math.sin(this.swayTime * 0.7) * 0.24 * p * swayFade;
    const swayPitch = Math.cos(this.swayTime * 0.46) * 0.048 * p * swayFade;
    const swayRoll = Math.sin(this.swayTime * 0.34) * 0.016 * p * swayFade;

    const revealSpin = this.revealState === 'opening' ? (1 - p) * Math.PI * 2.0 : (1 - p) * Math.PI * 0.75;
    const switchSpin = swOffset * 0.65;

    this.cardPivot.rotation.set(
      swayPitch + this.dragTiltX + (1 - p) * 0.25,
      swayYaw + this.dragTiltY + this.flipAngle + revealSpin + switchSpin,
      swayRoll
    );

    this.portalUniforms.uTime.value = elapsed;
    this.glassUniforms.uTime.value = elapsed;

    const hPos = this.holoPoints.geometry.attributes.position;
    for (let i = 0; i < this.holoSeeds.length / 4; i++) {
      const x0 = this.holoSeeds[i * 4];
      const y0 = this.holoSeeds[i * 4 + 1];
      const z0 = this.holoSeeds[i * 4 + 2];
      const ph = this.holoSeeds[i * 4 + 3];
      hPos.array[i * 3] = x0 + Math.sin(elapsed * 0.65 + ph) * 0.04;
      hPos.array[i * 3 + 1] = y0 + Math.cos(elapsed * 0.5 + ph) * 0.05;
      hPos.array[i * 3 + 2] = z0 + Math.sin(elapsed * 0.8 + ph) * 0.015;
    }
    hPos.needsUpdate = true;
    this.holoPoints.visible = !this.isFlipped && p > 0.35;
    this.holoMat.opacity = p * 0.34;

    // Sweeping wide gallery softbox raking light: glides a cohesive physical reflection across
    // 3D gold pearls -> silk-velvet & spot-UV damask -> hot-stamped foil -> glossy crystal photo glass!
    const rakeX = Math.sin(elapsed * 0.62 + 0.5) * 3.8;
    this.reliefKeyLight.position.set(rakeX, 3.3, 4.1);
    this.reliefKeyLight.intensity = p * 1.28;

    this.reliefRimLight.position.set(-rakeX * 0.85, 1.9, 2.8);
    this.reliefRimLight.intensity = p * 0.52;

    this.auraPoints.position.copy(this._heroPos);
    this.auraMat.opacity = p * 0.42;
    const posAttr = this.auraPoints.geometry.attributes.position;
    for (let i = 0; i < this.auraSeeds.length / 3; i++) {
      const a = this.auraSeeds[i * 3] + elapsed * 0.14;
      const r = this.auraSeeds[i * 3 + 1];
      const y0 = this.auraSeeds[i * 3 + 2];
      posAttr.array[i * 3] = Math.cos(a) * r;
      posAttr.array[i * 3 + 1] = y0 + Math.sin(elapsed * 0.9 + i) * 0.14;
    }
    posAttr.needsUpdate = true;
  }
}
