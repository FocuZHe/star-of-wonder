import * as THREE from 'three';

/**
 * Generates a crisp jewel-like micro-star glow sprite (tight core, soft halo — prevents washed-out white blobs).
 */
export function createGlowTexture(size = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const half = size / 2;

  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, 'rgba(255, 252, 242, 1)');
  grad.addColorStop(0.14, 'rgba(255, 241, 204, 0.82)');
  grad.addColorStop(0.36, 'rgba(232, 197, 123, 0.24)');
  grad.addColorStop(0.68, 'rgba(16, 185, 129, 0.04)');
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a razor-sharp celestial 4-point diamond star glint sprite.
 */
export function createSparkleTexture(size = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const c = size / 2;

  ctx.clearRect(0, 0, size, size);

  const core = ctx.createRadialGradient(c, c, 0, c, c, c * 0.45);
  core.addColorStop(0, 'rgba(255, 253, 245, 1)');
  core.addColorStop(0.22, 'rgba(248, 224, 165, 0.62)');
  core.addColorStop(0.6, 'rgba(232, 197, 123, 0.08)');
  core.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.translate(c, c);
  for (let i = 0; i < 2; i++) {
    ctx.rotate((i * Math.PI) / 2);
    const ray = ctx.createLinearGradient(-c * 0.94, 0, c * 0.94, 0);
    ray.addColorStop(0, 'rgba(255,245,215,0)');
    ray.addColorStop(0.45, 'rgba(255,248,225,0.5)');
    ray.addColorStop(0.5, 'rgba(255,255,255,0.96)');
    ray.addColorStop(0.55, 'rgba(255,248,225,0.5)');
    ray.addColorStop(1, 'rgba(255,245,215,0)');
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.ellipse(0, 0, c * 0.92, c * 0.036, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawBookclothGrain(ctx, w, h, topHex, midHex, botHex) {
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, topHex);
  bg.addColorStop(0.5, midHex);
  bg.addColorStop(1, botHex);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Fine woven linen / morocco leather micro-texture
  ctx.save();
  ctx.globalAlpha = 0.055;
  for (let y = 0; y < h; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.5)';
    ctx.fillRect(0, y, w, 1);
  }
  for (let x = 0; x < w; x += 4) {
    ctx.fillStyle = x % 8 === 0 ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.22)';
    ctx.fillRect(x, 0, 1, h);
  }
  for (let i = 0; i < 4200; i++) {
    const rx = Math.random() * w;
    const ry = Math.random() * h;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(232,197,123,0.16)' : 'rgba(0,0,0,0.42)';
    ctx.fillRect(rx, ry, 2, 2);
  }
  ctx.restore();
}

function drawBaroqueCorner(ctx, x, y, size, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  // Outer scrolled bracket
  ctx.beginPath();
  ctx.moveTo(0, size);
  ctx.lineTo(0, 0);
  ctx.lineTo(size, 0);
  ctx.moveTo(size * 0.16, size * 0.82);
  ctx.bezierCurveTo(size * 0.16, size * 0.3, size * 0.3, size * 0.16, size * 0.82, size * 0.16);
  ctx.moveTo(size * 0.34, size * 0.56);
  ctx.quadraticCurveTo(size * 0.34, size * 0.34, size * 0.56, size * 0.34);
  ctx.stroke();

  // Botanical acanthus flourish petals
  for (let p = 0; p < 3; p++) {
    const a = 0.25 + p * 0.52;
    ctx.beginPath();
    ctx.ellipse(
      Math.cos(a) * size * 0.44,
      Math.sin(a) * size * 0.44,
      size * 0.085,
      size * 0.032,
      a,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  // Jewel dot
  ctx.beginPath();
  ctx.arc(size * 0.22, size * 0.22, size * 0.045, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEightPointStar(ctx, cx, cy, outerR, innerR) {
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const r = i % 2 === 0 ? (i % 4 === 0 ? outerR : outerR * 0.58) : innerR;
    const angle = (i * Math.PI) / 8 - Math.PI / 2;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawHollySprig(ctx, cx, cy, scale, flip = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(flip * scale, scale);
  // Delicate etched holly leaves
  for (let i = -1; i <= 1; i++) {
    ctx.save();
    ctx.rotate(i * 0.52);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(16, -12, 34, -4);
    ctx.quadraticCurveTo(22, 2, 38, 8);
    ctx.quadraticCurveTo(16, 12, 0, 0);
    ctx.stroke();
    ctx.restore();
  }
  // Three clustered berries
  [
    [0, -4],
    [6, 3],
    [-4, 5],
  ].forEach(([bx, by]) => {
    ctx.beginPath();
    ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

/**
 * Generates high-resolution collector hardcover color, gold-foil bump, metalness, and roughness maps.
 */
export function createCoverTextures(bookSubtitle = '暗夜星辰圣诞书', baseSize = 1280) {
  const w = baseSize;
  const h = Math.round(baseSize * 1.34);

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const ctx = colorCanvas.getContext('2d');

  const foilCanvas = document.createElement('canvas');
  foilCanvas.width = w;
  foilCanvas.height = h;
  const fctx = foilCanvas.getContext('2d');

  // Deep emerald morocco bookcloth with rich darker perimeter shading
  drawBookclothGrain(ctx, w, h, '#0E3729', '#08221A', '#0D3326');

  // Spine hinge deboss shadow along left edge
  const hingeShadow = ctx.createLinearGradient(0, 0, w * 0.12, 0);
  hingeShadow.addColorStop(0, 'rgba(0,0,0,0.55)');
  hingeShadow.addColorStop(0.5, 'rgba(0,0,0,0.18)');
  hingeShadow.addColorStop(0.6, 'rgba(232,197,123,0.12)');
  hingeShadow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = hingeShadow;
  ctx.fillRect(0, 0, w * 0.12, h);

  const vig = ctx.createRadialGradient(w * 0.52, h * 0.45, w * 0.14, w * 0.5, h * 0.5, w * 0.85);
  vig.addColorStop(0, 'rgba(22, 98, 72, 0.18)');
  vig.addColorStop(1, 'rgba(2, 9, 7, 0.62)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  fctx.fillStyle = '#000000';
  fctx.fillRect(0, 0, w, h);

  const drawEngraving = (target, isMask) => {
    const goldGrad = target.createLinearGradient(0, 0, w, h);
    if (isMask) {
      goldGrad.addColorStop(0, '#ffffff');
      goldGrad.addColorStop(1, '#ffffff');
    } else {
      goldGrad.addColorStop(0, '#F7E2AF');
      goldGrad.addColorStop(0.32, '#CFA353');
      goldGrad.addColorStop(0.65, '#FFF0C4');
      goldGrad.addColorStop(1, '#A97C32');
    }

    target.strokeStyle = goldGrad;
    target.fillStyle = goldGrad;

    // Triple nested collector bookbinding frames
    const p1 = w * 0.068;
    const p2 = w * 0.088;
    const p3 = w * 0.105;

    target.lineWidth = Math.max(2.6, w * 0.0046);
    target.strokeRect(p1, p1, w - p1 * 2, h - p1 * 2);

    target.lineWidth = Math.max(1.2, w * 0.0018);
    target.strokeRect(p2, p2, w - p2 * 2, h - p2 * 2);

    target.setLineDash([w * 0.005, w * 0.007]);
    target.strokeRect(p3, p3, w - p3 * 2, h - p3 * 2);
    target.setLineDash([]);

    // Ornate Baroque corner acanthus filigree
    const cSize = w * 0.115;
    target.lineWidth = Math.max(1.6, w * 0.0026);
    drawBaroqueCorner(target, p2 + 6, p2 + 6, cSize, 0);
    drawBaroqueCorner(target, w - p2 - 6, p2 + 6, cSize, Math.PI / 2);
    drawBaroqueCorner(target, w - p2 - 6, h - p2 - 6, cSize, Math.PI);
    drawBaroqueCorner(target, p2 + 6, h - p2 - 6, cSize, -Math.PI / 2);

    // Central celestial astrolabe & botanical medallion
    const cx = w * 0.52;
    const cy = h * 0.425;
    const rOuter = w * 0.285;

    target.lineWidth = Math.max(2.2, w * 0.0034);
    target.beginPath();
    target.arc(cx, cy, rOuter, 0, Math.PI * 2);
    target.stroke();

    target.lineWidth = Math.max(1.2, w * 0.0018);
    target.beginPath();
    target.arc(cx, cy, rOuter * 0.91, 0, Math.PI * 2);
    target.stroke();

    target.beginPath();
    target.arc(cx, cy, rOuter * 0.72, 0, Math.PI * 2);
    target.stroke();

    // Fine 36-tick astrolabe degree ring
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const inner = i % 3 === 0 ? rOuter * 0.85 : rOuter * 0.88;
      target.beginPath();
      target.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
      target.lineTo(cx + Math.cos(a) * rOuter * 0.91, cy + Math.sin(a) * rOuter * 0.91);
      target.stroke();
    }

    // Subtle gothic arch framing the sculpted filigree pine inside medallion
    target.lineWidth = Math.max(1.6, w * 0.0024);
    target.beginPath();
    target.moveTo(cx - rOuter * 0.42, cy + rOuter * 0.46);
    target.lineTo(cx - rOuter * 0.42, cy - rOuter * 0.05);
    target.quadraticCurveTo(cx - rOuter * 0.36, cy - rOuter * 0.46, cx, cy - rOuter * 0.62);
    target.quadraticCurveTo(cx + rOuter * 0.36, cy - rOuter * 0.46, cx + rOuter * 0.42, cy - rOuter * 0.05);
    target.lineTo(cx + rOuter * 0.42, cy + rOuter * 0.46);
    target.closePath();
    target.stroke();

    // Sculpted layered fir inside the arch
    for (let tier = 0; tier < 4; tier++) {
      const topY = cy - rOuter * 0.34 + tier * rOuter * 0.16;
      const botY = topY + rOuter * 0.24;
      const halfSpan = rOuter * (0.12 + tier * 0.085);
      target.beginPath();
      target.moveTo(cx, topY);
      target.quadraticCurveTo(cx + halfSpan * 0.55, botY - rOuter * 0.02, cx + halfSpan, botY);
      target.quadraticCurveTo(cx, botY - rOuter * 0.05, cx - halfSpan, botY);
      target.quadraticCurveTo(cx - halfSpan * 0.55, botY - rOuter * 0.02, cx, topY);
      target.stroke();
    }

    // Bethlehem North Star crowning the pine
    drawEightPointStar(target, cx, cy - rOuter * 0.48, rOuter * 0.15, rOuter * 0.028);

    // Botanical holly engravings flanking the medallion
    target.lineWidth = Math.max(1.3, w * 0.002);
    drawHollySprig(target, cx - rOuter * 0.85, cy + rOuter * 0.78, w * 0.0015, -1);
    drawHollySprig(target, cx + rOuter * 0.85, cy + rOuter * 0.78, w * 0.0015, 1);

    // Constellation micro-stars in corners
    drawEightPointStar(target, cx - rOuter * 1.1, cy - rOuter * 0.4, w * 0.018, w * 0.004);
    drawEightPointStar(target, cx + rOuter * 1.1, cy - rOuter * 0.25, w * 0.015, w * 0.004);
    drawEightPointStar(target, cx + rOuter * 1.06, cy + rOuter * 0.38, w * 0.02, w * 0.0045);

    // Edition header
    target.textAlign = 'center';
    target.textBaseline = 'middle';
    target.font = `500 ${Math.round(w * 0.022)}px "Cinzel", Georgia, serif`;
    target.fillText('EDITION NOCTURNE  ·  MMXXVI', cx, h * 0.145);

    // Main Embossed Serif Title
    target.font = `600 ${Math.round(w * 0.068)}px "Cormorant Garamond", "Cinzel", Georgia, serif`;
    target.fillText('NOCTURNE', cx, h * 0.718);
    target.font = `italic 500 ${Math.round(w * 0.056)}px "Cormorant Garamond", Georgia, serif`;
    target.fillText('of Noël', cx, h * 0.774);

    // Ornate divider rule
    target.lineWidth = Math.max(1.3, w * 0.002);
    target.beginPath();
    target.moveTo(cx - w * 0.2, h * 0.82);
    target.lineTo(cx - w * 0.032, h * 0.82);
    target.moveTo(cx + w * 0.032, h * 0.82);
    target.lineTo(cx + w * 0.2, h * 0.82);
    target.stroke();
    drawEightPointStar(target, cx, h * 0.82, w * 0.014, w * 0.0038);

    // Chinese collector subtitle
    target.font = `500 ${Math.round(w * 0.035)}px "Noto Serif SC", "Songti SC", serif`;
    target.fillText(bookSubtitle, cx, h * 0.868);
  };

  drawEngraving(ctx, false);
  drawEngraving(fctx, true);

  // Roughness map: matte bookcloth (~0.88), metallic gold foil (~0.18)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rctx = roughCanvas.getContext('2d');
  rctx.fillStyle = '#e0e0e0';
  rctx.fillRect(0, 0, w, h);
  rctx.globalCompositeOperation = 'difference';
  rctx.drawImage(foilCanvas, 0, 0);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(foilCanvas);
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  const metalnessMap = new THREE.CanvasTexture(foilCanvas);

  return { map, bumpMap, roughnessMap, metalnessMap };
}

/**
 * Generates realistic layered gilt-edge book block page striations.
 */
export function createPageEdgeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 160, 0);
  grad.addColorStop(0, '#846026');
  grad.addColorStop(0.35, '#D4AF62');
  grad.addColorStop(0.62, '#F4DB9C');
  grad.addColorStop(0.85, '#B58A3F');
  grad.addColorStop(1, '#78551F');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 160, 512);

  for (let x = 0; x < 160; x += 2) {
    ctx.fillStyle = x % 4 === 0 ? 'rgba(18, 12, 5, 0.28)' : 'rgba(255, 248, 224, 0.18)';
    ctx.fillRect(x, 0, 1, 512);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates museum-grade illustrated fine-art cotton paper spread textures.
 */
export function createPageTexture(side, spreadIndex, baseSize = 1024) {
  const w = baseSize;
  const h = Math.round(baseSize * 1.34);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Rich fine-art midnight-emerald cotton paper
  drawBookclothGrain(ctx, w, h, '#0E241E', '#0A1A15', '#0D211B');

  // Authentic center book-gutter shadow
  const spineGrad =
    side === 'left'
      ? ctx.createLinearGradient(w * 0.72, 0, w, 0)
      : ctx.createLinearGradient(0, 0, w * 0.28, 0);
  if (side === 'left') {
    spineGrad.addColorStop(0, 'rgba(0,0,0,0)');
    spineGrad.addColorStop(1, 'rgba(0,0,0,0.62)');
  } else {
    spineGrad.addColorStop(0, 'rgba(0,0,0,0.62)');
    spineGrad.addColorStop(1, 'rgba(0,0,0,0)');
  }
  ctx.fillStyle = spineGrad;
  ctx.fillRect(0, 0, w, h);

  const gold = 'rgba(232, 197, 123, 0.82)';
  const softGold = 'rgba(232, 197, 123, 0.28)';
  const pad = w * 0.065;

  ctx.strokeStyle = gold;
  ctx.fillStyle = gold;
  ctx.lineWidth = Math.max(1.6, w * 0.0024);
  ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

  ctx.strokeStyle = softGold;
  ctx.lineWidth = Math.max(1, w * 0.0014);
  ctx.strokeRect(pad + 12, pad + 12, w - (pad + 12) * 2, h - (pad + 12) * 2);

  // Outer-edge Baroque filigree corners on every page
  ctx.strokeStyle = gold;
  ctx.fillStyle = gold;
  if (side === 'left') {
    drawBaroqueCorner(ctx, pad + 14, pad + 14, w * 0.085, 0);
    drawBaroqueCorner(ctx, pad + 14, h - pad - 14, w * 0.085, -Math.PI / 2);
  } else {
    drawBaroqueCorner(ctx, w - pad - 14, pad + 14, w * 0.085, Math.PI / 2);
    drawBaroqueCorner(ctx, w - pad - 14, h - pad - 14, w * 0.085, Math.PI);
  }

  if (spreadIndex === 1) {
    // Spread I: Alpine Nocturne & Musical Score Staves
    ctx.strokeStyle = softGold;
    for (let s = 0; s < 5; s++) {
      const y = h * 0.72 + s * (h * 0.014);
      ctx.beginPath();
      ctx.moveTo(pad * 1.6, y);
      ctx.lineTo(w - pad * 1.6, y);
      ctx.stroke();
    }

    // Subtle snow contour arcs
    const cx = side === 'left' ? w : 0;
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.22)';
    [0.42, 0.62, 0.82].forEach((r) => {
      ctx.beginPath();
      ctx.arc(cx, h * 0.48, w * r, 0, Math.PI * 2);
      ctx.stroke();
    });

    ctx.fillStyle = gold;
    ctx.textAlign = 'center';
    if (side === 'left') {
      ctx.font = `500 ${Math.round(w * 0.024)}px "Cinzel", Georgia, serif`;
      ctx.fillText('CHAPTER I', w * 0.46, h * 0.135);
      ctx.font = `italic 500 ${Math.round(w * 0.046)}px "Cormorant Garamond", Georgia, serif`;
      ctx.fillText('Nocturne of Aurora', w * 0.46, h * 0.188);
      ctx.font = `400 ${Math.round(w * 0.03)}px "Noto Serif SC", serif`;
      ctx.fillStyle = 'rgba(246, 235, 210, 0.76)';
      ctx.fillText('极 光 乐 章', w * 0.46, h * 0.234);
    } else {
      ctx.font = `italic 400 ${Math.round(w * 0.028)}px "Cormorant Garamond", Georgia, serif`;
      ctx.fillStyle = 'rgba(246, 235, 210, 0.72)';
      ctx.fillText('“Sweep the midnight sky,', w * 0.54, h * 0.852);
      ctx.fillText('and let brass chimes answer.”', w * 0.54, h * 0.888);
    }
  } else if (spreadIndex === 2) {
    // Spread II: Intricate Engraved Celestial Astrolabe Rose directly beneath the 3D Armillary & Pine
    const cx = side === 'left' ? w : 0;
    const cy = h * 0.52;

    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, w * 0.86);
    glow.addColorStop(0, 'rgba(232, 197, 123, 0.22)');
    glow.addColorStop(0.45, 'rgba(16, 185, 129, 0.1)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    ctx.lineWidth = Math.max(1.8, w * 0.0026);
    [0.24, 0.38, 0.54, 0.68, 0.82].forEach((ratio, idx) => {
      ctx.save();
      if (idx === 1 || idx === 3) ctx.setLineDash([6, 8]);
      ctx.strokeStyle = idx % 2 === 0 ? gold : softGold;
      ctx.beginPath();
      ctx.arc(cx, cy, w * ratio, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });

    ctx.strokeStyle = softGold;
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * w * 0.16, cy + Math.sin(a) * w * 0.16);
      ctx.lineTo(cx + Math.cos(a) * w * 0.82, cy + Math.sin(a) * w * 0.82);
      ctx.stroke();
    }

    ctx.fillStyle = gold;
    ctx.textAlign = 'center';
    if (side === 'left') {
      ctx.font = `500 ${Math.round(w * 0.024)}px "Cinzel", Georgia, serif`;
      ctx.fillText('CHAPTER II', w * 0.44, h * 0.135);
      ctx.font = `italic 500 ${Math.round(w * 0.046)}px "Cormorant Garamond", Georgia, serif`;
      ctx.fillText('The Starlit Pine', w * 0.44, h * 0.188);
      ctx.font = `400 ${Math.round(w * 0.03)}px "Noto Serif SC", serif`;
      ctx.fillStyle = 'rgba(246, 235, 210, 0.76)';
      ctx.fillText('掌 中 星 河', w * 0.44, h * 0.234);
    } else {
      ctx.font = `italic 400 ${Math.round(w * 0.027)}px "Cormorant Garamond", Georgia, serif`;
      ctx.fillStyle = 'rgba(246, 235, 210, 0.72)';
      ctx.fillText('Gather stardust into pine,', w * 0.56, h * 0.852);
      ctx.fillText('or scatter it into galaxies.', w * 0.56, h * 0.888);
    }
  } else {
    // Spread III: Baroque Conservatory Parquet & Golden Sunburst Floor
    const cx = side === 'left' ? w : 0;
    const cy = h * 0.53;

    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, w * 0.8);
    glow.addColorStop(0, 'rgba(212, 168, 86, 0.22)');
    glow.addColorStop(0.5, 'rgba(142, 27, 43, 0.12)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Engraved marble-and-gold conservatory floor medallions
    ctx.strokeStyle = gold;
    ctx.lineWidth = 1.5;
    [0.32, 0.56, 0.76].forEach((r, idx) => {
      ctx.strokeStyle = idx === 1 ? gold : softGold;
      ctx.beginPath();
      ctx.arc(cx, cy, w * r, 0, Math.PI * 2);
      ctx.stroke();
    });

    ctx.strokeStyle = softGold;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * w * 0.32, cy + Math.sin(a) * w * 0.32);
      ctx.lineTo(cx + Math.cos(a) * w * 0.76, cy + Math.sin(a) * w * 0.76);
      ctx.stroke();
    }

    ctx.fillStyle = gold;
    ctx.textAlign = 'center';
    if (side === 'left') {
      ctx.font = `500 ${Math.round(w * 0.024)}px "Cinzel", Georgia, serif`;
      ctx.fillText('FINALE', w * 0.44, h * 0.135);
      ctx.font = `italic 500 ${Math.round(w * 0.046)}px "Cormorant Garamond", Georgia, serif`;
      ctx.fillText('The Gilded Keepsake', w * 0.44, h * 0.188);
      ctx.font = `400 ${Math.round(w * 0.03)}px "Noto Serif SC", serif`;
      ctx.fillStyle = 'rgba(246, 235, 210, 0.76)';
      ctx.fillText('星 辰 礼 赞', w * 0.44, h * 0.234);
    } else {
      drawEightPointStar(ctx, w * 0.55, h * 0.17, w * 0.032, w * 0.008);
      ctx.font = `500 ${Math.round(w * 0.022)}px "Cinzel", Georgia, serif`;
      ctx.fillText('WINTER SOLSTICE · MMXXVI', w * 0.55, h * 0.89);
    }
  }

  const numMap = {
    1: side === 'left' ? 'I' : 'II',
    2: side === 'left' ? 'III' : 'IV',
    3: side === 'left' ? 'V' : 'VI',
  };
  ctx.fillStyle = 'rgba(232, 197, 123, 0.72)';
  ctx.font = `500 ${Math.round(w * 0.024)}px "Cinzel", Georgia, serif`;
  ctx.textAlign = side === 'left' ? 'left' : 'right';
  ctx.fillText(numMap[spreadIndex], side === 'left' ? pad * 1.45 : w - pad * 1.45, h - pad * 1.45);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
