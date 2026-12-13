import * as THREE from 'three';

/**
 * Procedural Museum-Grade Surface Texture Suite:
 * Generates rich tileable color, bump, and roughness CanvasTextures so every material
 * (brocade velvet, veined emerald marble, brushed antique brass, pine needles, stone/timber,
 * cracked frozen ice, diamond-tufted silk) exhibits authentic micro-surface craft under HDRI lighting.
 */

function makeTileTex(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * 1. Baroque Damask Brocade Velvet (Color + Bump + Roughness) for Coffer, Gift Boxes & Plush Surfaces
 */
export function createDamaskVelvetTextures(baseHex = '#0E3B2D', motifHex = '#1B5A45', repeat = 2) {
  const S = 512;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = S;
  cCanvas.height = S;
  const ctx = cCanvas.getContext('2d');

  const bCanvas = document.createElement('canvas');
  bCanvas.width = S;
  bCanvas.height = S;
  const bctx = bCanvas.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#404040';
  bctx.fillRect(0, 0, S, S);

  // Subtle plush micro-pile noise
  for (let i = 0; i < 6000; i++) {
    const x = Math.random() * S;
    const y = Math.random() * S;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(x, y, 2, 2);
    bctx.fillStyle = i % 2 === 0 ? '#525252' : '#303030';
    bctx.fillRect(x, y, 2, 2);
  }

  // Symmetrical Baroque ogee damask medallion tile
  const drawMotif = (target, strokeCol, fillCol) => {
    target.strokeStyle = strokeCol;
    target.fillStyle = fillCol;
    const centers = [
      [S * 0.5, S * 0.5],
      [0, 0],
      [S, 0],
      [0, S],
      [S, S],
    ];
    centers.forEach(([cx, cy]) => {
      target.save();
      target.translate(cx, cy);

      // Ogee lattice frame
      target.lineWidth = 4;
      target.beginPath();
      target.moveTo(0, -148);
      target.bezierCurveTo(68, -95, 112, -55, 132, 0);
      target.bezierCurveTo(112, 55, 68, 95, 0, 148);
      target.bezierCurveTo(-68, 95, -112, 55, -132, 0);
      target.bezierCurveTo(-112, -55, -68, -95, 0, -148);
      target.closePath();
      target.stroke();

      // Botanical fleur-de-lis / star petals inside damask medallion
      for (let i = 0; i < 8; i++) {
        target.save();
        target.rotate((i * Math.PI) / 4);
        target.beginPath();
        target.ellipse(0, -56, i % 2 === 0 ? 15 : 9, i % 2 === 0 ? 38 : 26, 0, 0, Math.PI * 2);
        target.fill();
        target.restore();
      }

      // Central woven jewel dot
      target.beginPath();
      target.arc(0, 0, 14, 0, Math.PI * 2);
      target.fill();
      target.restore();
    });
  };

  drawMotif(ctx, motifHex, motifHex);
  drawMotif(bctx, '#b8b8b8', '#d2d2d2');

  return {
    map: makeTileTex(cCanvas, repeat, repeat, true),
    bumpMap: makeTileTex(bCanvas, repeat, repeat, false),
  };
}

/**
 * 2. Veined Dark Emerald Marble (Color + Roughness) for Fluted Columns, Pedestals & Octagonal Dais
 */
export function createEmeraldMarbleTextures(repeat = 1) {
  const S = 512;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = S;
  cCanvas.height = S;
  const ctx = cCanvas.getContext('2d');

  const rCanvas = document.createElement('canvas');
  rCanvas.width = S;
  rCanvas.height = S;
  const rctx = rCanvas.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, S, S);
  bg.addColorStop(0, '#0C3025');
  bg.addColorStop(0.45, '#072018');
  bg.addColorStop(0.75, '#0E3A2C');
  bg.addColorStop(1, '#08251C');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, S, S);

  rctx.fillStyle = '#4a4a4a'; // Polished satin stone roughness (~0.29)
  rctx.fillRect(0, 0, S, S);

  // Organic mineral clouds
  for (let i = 0; i < 45; i++) {
    const x = Math.random() * S;
    const y = Math.random() * S;
    const r = 40 + Math.random() * 110;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, i % 3 === 0 ? 'rgba(34, 118, 88, 0.16)' : 'rgba(2, 12, 9, 0.22)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Fine mineral calcite & antique-gold marble veins
  for (let v = 0; v < 14; v++) {
    const isGoldVein = v % 3 === 0;
    ctx.strokeStyle = isGoldVein ? 'rgba(226, 189, 112, 0.34)' : 'rgba(175, 224, 206, 0.18)';
    rctx.strokeStyle = '#242424'; // Veins catch slightly crisper specular glint
    ctx.lineWidth = isGoldVein ? 1.4 + Math.random() * 1.4 : 0.9 + Math.random() * 2.2;
    rctx.lineWidth = ctx.lineWidth;

    let x = Math.random() * S;
    let y = 0;
    ctx.beginPath();
    rctx.beginPath();
    ctx.moveTo(x, y);
    rctx.moveTo(x, y);
    for (let step = 0; step < 26; step++) {
      x += (Math.random() - 0.42) * 38;
      y += S / 24;
      ctx.lineTo(x, y);
      rctx.lineTo(x, y);
    }
    ctx.stroke();
    rctx.stroke();
  }

  return {
    map: makeTileTex(cCanvas, repeat, repeat, true),
    roughnessMap: makeTileTex(rCanvas, repeat, repeat, false),
  };
}

/**
 * 3. Hand-Brushed Antique Brass Micro-Grain (Bump + Roughness) for Sculpted Metalwork
 */
export function createBrushedBrassTextures() {
  const S = 256;
  const bCanvas = document.createElement('canvas');
  bCanvas.width = S;
  bCanvas.height = S;
  const bctx = bCanvas.getContext('2d');

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, S, S);

  // Fine directional anisotropic satin brushing streaks
  for (let y = 0; y < S; y++) {
    const shade = 112 + Math.floor(Math.random() * 34);
    bctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    bctx.fillRect(0, y, S, 1);
  }
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * S;
    const y = Math.random() * S;
    const len = 28 + Math.random() * 90;
    bctx.fillStyle = i % 2 === 0 ? 'rgba(220,220,220,0.22)' : 'rgba(40,40,40,0.24)';
    bctx.fillRect(x, y, len, 1);
  }

  return {
    bumpMap: makeTileTex(bCanvas, 2, 2, false),
    roughnessMap: makeTileTex(bCanvas, 2, 2, false),
  };
}

/**
 * 4. Sculpted Evergreen Pine Needle Foliage Texture (Color + Bump)
 */
export function createPineFoliageTextures() {
  const S = 512;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = S;
  cCanvas.height = S;
  const ctx = cCanvas.getContext('2d');

  const bCanvas = document.createElement('canvas');
  bCanvas.width = S;
  bCanvas.height = S;
  const bctx = bCanvas.getContext('2d');

  ctx.fillStyle = '#092B20';
  ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#303030';
  bctx.fillRect(0, 0, S, S);

  for (let i = 0; i < 3600; i++) {
    const x = Math.random() * S;
    const y = Math.random() * S;
    const len = 10 + Math.random() * 18;
    const ang = Math.PI * 0.5 + (Math.random() - 0.5) * 1.15;

    const pick = Math.random();
    ctx.strokeStyle = pick < 0.5 ? '#104735' : pick < 0.85 ? '#1B664C' : '#6A9488';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();

    bctx.strokeStyle = pick < 0.5 ? '#909090' : '#d6d6d6';
    bctx.lineWidth = 1.4;
    bctx.beginPath();
    bctx.moveTo(x, y);
    bctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    bctx.stroke();
  }

  return {
    map: makeTileTex(cCanvas, 2, 2, true),
    bumpMap: makeTileTex(bCanvas, 2, 2, false),
  };
}

/**
 * 5. Cracked Frozen Winter Pond Ice Texture (Color + Bump + Roughness)
 */
export function createFrozenIceTextures() {
  const S = 512;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = S;
  cCanvas.height = S;
  const ctx = cCanvas.getContext('2d');

  const bCanvas = document.createElement('canvas');
  bCanvas.width = S;
  bCanvas.height = S;
  const bctx = bCanvas.getContext('2d');

  const rad = ctx.createRadialGradient(S * 0.5, S * 0.5, 20, S * 0.5, S * 0.5, S * 0.5);
  rad.addColorStop(0, '#0E3538');
  rad.addColorStop(0.72, '#144446');
  rad.addColorStop(1, '#4C7675');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, S, S);

  bctx.fillStyle = '#202020';
  bctx.fillRect(0, 0, S, S);

  // Delicate skate marks & crystalline ice stress cracks
  for (let i = 0; i < 32; i++) {
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(218, 244, 242, 0.35)' : 'rgba(150, 210, 208, 0.16)';
    bctx.strokeStyle = '#9a9a9a';
    ctx.lineWidth = i % 4 === 0 ? 1.5 : 0.8;
    bctx.lineWidth = ctx.lineWidth;

    const sx = Math.random() * S;
    const sy = Math.random() * S;
    ctx.beginPath();
    bctx.beginPath();
    ctx.moveTo(sx, sy);
    bctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(
      sx + (Math.random() - 0.5) * 160,
      sy + (Math.random() - 0.5) * 160,
      sx + (Math.random() - 0.5) * 240,
      sy + (Math.random() - 0.5) * 240
    );
    ctx.stroke();
    bctx.stroke();
  }

  return {
    map: makeTileTex(cCanvas, 1, 1, true),
    bumpMap: makeTileTex(bCanvas, 1, 1, false),
  };
}

/**
 * 6. Diamond-Tufted Burgundy Silk Velvet Interior Lining Texture (Color + Bump)
 */
export function createTuftedVelvetTextures() {
  const S = 512;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = S;
  cCanvas.height = S;
  const ctx = cCanvas.getContext('2d');

  const bCanvas = document.createElement('canvas');
  bCanvas.width = S;
  bCanvas.height = S;
  const bctx = bCanvas.getContext('2d');

  ctx.fillStyle = '#6A1220';
  ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#c8c8c8';
  bctx.fillRect(0, 0, S, S);

  const step = 64;
  for (let y = 0; y <= S; y += step) {
    for (let x = 0; x <= S; x += step) {
      const cx = x + ((y / step) % 2 === 0 ? 0 : step * 0.5);
      // Soft pillow gradient inside each diamond tuft
      const pillow = ctx.createRadialGradient(cx, y, 4, cx, y, step * 0.65);
      pillow.addColorStop(0, '#8E1E30');
      pillow.addColorStop(1, '#4A0A14');
      ctx.fillStyle = pillow;
      ctx.beginPath();
      ctx.moveTo(cx, y - step * 0.5);
      ctx.lineTo(cx + step * 0.5, y);
      ctx.lineTo(cx, y + step * 0.5);
      ctx.lineTo(cx - step * 0.5, y);
      ctx.closePath();
      ctx.fill();

      // Deep stitch crease & tiny gold button stud at each tuft vertex
      ctx.strokeStyle = 'rgba(32, 4, 8, 0.72)';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      bctx.strokeStyle = '#181818';
      bctx.lineWidth = 5;
      bctx.beginPath();
      bctx.moveTo(cx, y - step * 0.5);
      bctx.lineTo(cx + step * 0.5, y);
      bctx.lineTo(cx, y + step * 0.5);
      bctx.lineTo(cx - step * 0.5, y);
      bctx.closePath();
      bctx.stroke();

      // Tiny gold pinhead button at diamond corners
      ctx.fillStyle = '#E8C57B';
      ctx.beginPath();
      ctx.arc(cx, y - step * 0.5, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return {
    map: makeTileTex(cCanvas, 2, 2, true),
    bumpMap: makeTileTex(bCanvas, 2, 2, false),
  };
}

/**
 * 7. Dark Hand-Rubbed Walnut Desk Wood-Grain Texture for the Grand Christmas Study Tabletop
 */
export function createWalnutDeskTexture() {
  const S = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  const c = S / 2;

  const base = ctx.createRadialGradient(c, c, 40, c, c, S * 0.52);
  base.addColorStop(0, '#122620');
  base.addColorStop(0.42, '#0A1814');
  base.addColorStop(0.82, '#060F0D');
  base.addColorStop(1, '#020605');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, S, S);

  // Subtle horizontal fine walnut wood grain veneers
  ctx.save();
  ctx.globalAlpha = 0.08;
  for (let y = 0; y < S; y += 3) {
    const wave = Math.sin(y * 0.03) * 14;
    ctx.strokeStyle = y % 6 === 0 ? '#5C4426' : '#000000';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(S * 0.33, y + wave, S * 0.66, y - wave, S, y);
    ctx.stroke();
  }
  ctx.restore();

  // Inlaid brushed-brass celestial compass circles on the study tabletop
  ctx.strokeStyle = 'rgba(226, 189, 112, 0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(c, c, 345, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(226, 189, 112, 0.14)';
  ctx.setLineDash([7, 13]);
  ctx.beginPath();
  ctx.arc(c, c, 388, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const major = i % 3 === 0;
    ctx.strokeStyle = major ? 'rgba(232,197,123,0.34)' : 'rgba(232,197,123,0.12)';
    ctx.lineWidth = major ? 1.8 : 1;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * 336, c + Math.sin(a) * 336);
    ctx.lineTo(c + Math.cos(a) * (major ? 366 : 354), c + Math.sin(a) * (major ? 366 : 354));
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * 8. Warm Candlelit Hand-Rubbed Walnut & Inlaid Brass Marquetry Tabletop Texture (Color + Bump)
 *    Specifically calibrated for the Landing Snowglobe Study Desk so warm wood grain & gold inlay
 *    glow clearly under candlelight and ground every tabletop object with zero floating illusion!
 */
export function createStudyTabletopTextures() {
  const S = 1024;
  const c = S / 2;

  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');

  const bCanvas = document.createElement('canvas');
  bCanvas.width = S;
  bCanvas.height = S;
  const bctx = bCanvas.getContext('2d');

  // Warm illuminated mahogany-walnut center tapering gracefully toward deep espresso edges
  const base = ctx.createRadialGradient(c, c, 28, c, c, S * 0.54);
  base.addColorStop(0.0, '#6B4226');
  base.addColorStop(0.28, '#53301A');
  base.addColorStop(0.58, '#361D10');
  base.addColorStop(0.86, '#1E1008');
  base.addColorStop(1.0, '#120905');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, S, S);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, S, S);

  // Authentic book-matched hand-rubbed walnut planks & organic wavy grain fibers
  ctx.save();
  for (let y = 0; y < S; y += 2) {
    const wave = Math.sin(y * 0.022) * 18 + Math.cos(y * 0.068) * 6;
    const isLight = y % 6 === 0;
    const isPore = y % 11 === 0;
    ctx.strokeStyle = isLight
      ? 'rgba(186, 126, 76, 0.16)'
      : isPore
        ? 'rgba(18, 8, 3, 0.28)'
        : 'rgba(116, 70, 38, 0.11)';
    ctx.lineWidth = isPore ? 1.8 : 1.3;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(S * 0.32, y + wave, S * 0.68, y - wave, S, y);
    ctx.stroke();

    if (y % 4 === 0) {
      bctx.strokeStyle = isLight ? '#9e9e9e' : '#646464';
      bctx.lineWidth = 1.4;
      bctx.beginPath();
      bctx.moveTo(0, y);
      bctx.bezierCurveTo(S * 0.32, y + wave, S * 0.68, y - wave, S, y);
      bctx.stroke();
    }
  }
  ctx.restore();

  // Subtle horizontal parquet join lines so depth & perspective read immediately on mobile!
  ctx.strokeStyle = 'rgba(20, 9, 4, 0.34)';
  ctx.lineWidth = 2;
  for (let py = 128; py < S; py += 128) {
    ctx.beginPath();
    ctx.moveTo(0, py);
    ctx.lineTo(S, py);
    ctx.stroke();
  }

  // Inlaid antique-brass tabletop marquetry ring framing the snowglobe & props
  ctx.strokeStyle = 'rgba(232, 197, 123, 0.36)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(c, c, 215, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(232, 197, 123, 0.22)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(c, c, 232, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(232, 197, 123, 0.18)';
  ctx.setLineDash([8, 12]);
  ctx.beginPath();
  ctx.arc(c, c, 326, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(244, 215, 148, 0.42)' : 'rgba(232, 197, 123, 0.22)';
    ctx.beginPath();
    ctx.arc(c + Math.cos(a) * 223.5, c + Math.sin(a) * 223.5, i % 3 === 0 ? 3.2 : 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.anisotropy = 4;

  return { map, bumpMap };
}

/**
 * 9. Heirloom Circular Emerald-Velvet & Gold-Embroidered Tabletop Mat Texture
 */
export function createVelvetMatTexture() {
  const S = 512;
  const c = S / 2;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');

  const g = ctx.createRadialGradient(c, c, 30, c, c, c);
  g.addColorStop(0.0, '#164A39');
  g.addColorStop(0.62, '#0E382B');
  g.addColorStop(0.9, '#09251C');
  g.addColorStop(1.0, '#061A13');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);

  // Subtle plush velvet weave speckle
  for (let i = 0; i < 4200; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,245,215,0.03)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(Math.random() * S, Math.random() * S, 2, 2);
  }

  // Gold embroidered concentric lace borders & compass starbursts around visible outer rim
  ctx.strokeStyle = 'rgba(238, 206, 134, 0.72)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(c, c, 240, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(238, 206, 134, 0.42)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(c, c, 224, 0, Math.PI * 2);
  ctx.stroke();

  // Scalloped Baroque gold embroidery petals along the mat border
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    const rx = c + Math.cos(a) * 232;
    const ry = c + Math.sin(a) * 232;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(248, 222, 158, 0.72)' : 'rgba(220, 182, 102, 0.48)';
    ctx.beginPath();
    ctx.arc(rx, ry, i % 2 === 0 ? 4.2 : 2.6, 0, Math.PI * 2);
    ctx.fill();

    if (i % 4 === 0) {
      ctx.save();
      ctx.translate(c + Math.cos(a) * 204, c + Math.sin(a) * 204);
      ctx.rotate(a);
      ctx.fillStyle = 'rgba(240, 208, 136, 0.56)';
      ctx.beginPath();
      ctx.moveTo(9, 0);
      ctx.lineTo(0, 4.5);
      ctx.lineTo(-9, 0);
      ctx.lineTo(0, -4.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * 10. Royal Christmas Tartan Plaid with Woven Champagne-Gold Thread (256x256 lightweight couture wrap)
 */
export function createGiftTartanTexture() {
  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');

  // Deep Alpine pine woven base
  ctx.fillStyle = '#0c3a2b';
  ctx.fillRect(0, 0, S, S);

  // Subtle woven twill diagonal grain
  ctx.strokeStyle = 'rgba(255, 245, 220, 0.035)';
  ctx.lineWidth = 1;
  for (let i = -S; i < S * 2; i += 4) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + S, S);
    ctx.stroke();
  }

  // Wide imperial burgundy plaid bands (horizontal + vertical with multiply-like rich depth)
  const drawBand = (pos, w, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, pos, S, w);
    ctx.fillRect(pos, 0, w, S);
  };
  drawBand(22, 54, 'rgba(132, 20, 38, 0.62)');
  drawBand(150, 54, 'rgba(132, 20, 38, 0.62)');

  // Secondary festive crimson center accents
  drawBand(42, 14, 'rgba(176, 32, 52, 0.56)');
  drawBand(170, 14, 'rgba(176, 32, 52, 0.56)');

  // Deep midnight pine shadow checks
  drawBand(104, 24, 'rgba(5, 22, 16, 0.52)');
  drawBand(232, 20, 'rgba(5, 22, 16, 0.52)');

  // Crisp woven champagne-gold metallic pinstripe threads
  const drawGoldLine = (pos, w, alpha) => {
    ctx.fillStyle = `rgba(244, 210, 128, ${alpha})`;
    ctx.fillRect(0, pos, S, w);
    ctx.fillRect(pos, 0, w, S);
  };
  drawGoldLine(48, 2.2, 0.85);
  drawGoldLine(176, 2.2, 0.85);
  drawGoldLine(114, 1.5, 0.68);
  drawGoldLine(118, 1.5, 0.68);
  drawGoldLine(241, 1.5, 0.62);

  return makeTileTex(canvas, 1, 1, true);
}

/**
 * 11. Parisian Boutique Warm Ivory-Pearl & Champagne-Gold Vertical Striped Silk Wrap (256x256)
 */
export function createGiftChampagneStripeTexture() {
  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f3e7ce';
  ctx.fillRect(0, 0, S, S);

  const stripeW = 32;
  for (let x = 0; x < S; x += stripeW) {
    const g = ctx.createLinearGradient(x, 0, x + stripeW * 0.52, 0);
    g.addColorStop(0, '#cfa65a');
    g.addColorStop(0.5, '#ebd08d');
    g.addColorStop(1, '#c79b4d');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, stripeW * 0.46, S);

    // Delicate antique-gold hairline border flanking each satin stripe
    ctx.fillStyle = 'rgba(122, 84, 30, 0.28)';
    ctx.fillRect(x + stripeW * 0.46 + 2, 0, 1.2, S);
    ctx.fillRect(x - 3, 0, 1.2, S);
  }

  // Whisper-fine horizontal silk slub texture
  for (let y = 0; y < S; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255, 250, 236, 0.09)' : 'rgba(105, 76, 36, 0.045)';
    ctx.fillRect(0, y, S, 1);
  }

  return makeTileTex(canvas, 2, 1, true);
}

/**
 * 12. Starlit Midnight Sapphire-Pine & Embossed Gold-Foil Constellation Wrap (256x256, Color + Roughness)
 */
export function createGiftStarryWrapTextures() {
  const S = 256;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = S;
  cCanvas.height = S;
  const ctx = cCanvas.getContext('2d');

  const rCanvas = document.createElement('canvas');
  rCanvas.width = S;
  rCanvas.height = S;
  const rctx = rCanvas.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, S, S);
  bg.addColorStop(0, '#0a222b');
  bg.addColorStop(0.5, '#0e3238');
  bg.addColorStop(1, '#081b24');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, S, S);

  rctx.fillStyle = '#9e9e9e'; // Matte silk paper
  rctx.fillRect(0, 0, S, S);

  // Subtle gold constellation connecting lines
  ctx.strokeStyle = 'rgba(232, 197, 123, 0.22)';
  ctx.lineWidth = 1;
  const stars = [
    [36, 42, 11], [112, 28, 8], [198, 52, 13], [68, 122, 14],
    [158, 114, 10], [228, 144, 9], [42, 206, 9], [128, 196, 13], [212, 218, 11],
  ];
  ctx.beginPath();
  ctx.moveTo(36, 42); ctx.lineTo(112, 28); ctx.lineTo(158, 114); ctx.lineTo(68, 122); ctx.closePath();
  ctx.moveTo(198, 52); ctx.lineTo(228, 144); ctx.lineTo(128, 196);
  ctx.stroke();

  const drawFourStar = (target, cx, cy, r, fill) => {
    target.fillStyle = fill;
    target.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const rad = i % 2 === 0 ? r : r * 0.28;
      const px = cx + Math.cos(a) * rad;
      const py = cy + Math.sin(a) * rad;
      if (i === 0) target.moveTo(px, py);
      else target.lineTo(px, py);
    }
    target.closePath();
    target.fill();
  };

  stars.forEach(([sx, sy, sr]) => {
    drawFourStar(ctx, sx, sy, sr, '#f2cf7e');
    drawFourStar(rctx, sx, sy, sr, '#242424'); // Glossy gold-foil glint!
  });

  // Tiny gold foil crescent moons & stardust dots
  [
    [86, 76], [184, 88], [98, 162], [176, 174], [24, 158], [238, 88],
  ].forEach(([mx, my]) => {
    ctx.fillStyle = '#e7be6a';
    ctx.beginPath();
    ctx.arc(mx, my, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0c2931';
    ctx.beginPath();
    ctx.arc(mx + 2.4, my - 1.2, 4.6, 0, Math.PI * 2);
    ctx.fill();
  });

  for (let i = 0; i < 42; i++) {
    const px = ((i * 67 + 19) % S);
    const py = ((i * 113 + 37) % S);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 236, 184, 0.72)' : 'rgba(130, 230, 196, 0.5)';
    ctx.beginPath();
    ctx.arc(px, py, i % 3 === 0 ? 1.8 : 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  return {
    map: makeTileTex(cCanvas, 1, 1, true),
    roughnessMap: makeTileTex(rCanvas, 1, 1, false),
  };
}

/**
 * 13. Miniature Cream Parchment & Gold-Bordered "Noël" Gift Tag Texture (256x128)
 */
export function createGiftTagTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, 256, 128);
  g.addColorStop(0, '#fbf3e2');
  g.addColorStop(1, '#e7d4b0');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 128);

  ctx.strokeStyle = '#c5953e';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 236, 108);
  ctx.strokeStyle = 'rgba(197, 149, 62, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(17, 17, 222, 94);

  // Brass eyelet ring on left
  ctx.strokeStyle = '#b4822c';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(36, 64, 9, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#4e2e10';
  ctx.font = 'italic 600 44px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Noël ✦', 142, 66);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * 14. Soft Radial Contact Shadow Texture for Grounding Luxury Tree Gifts on Veined Marble Dais
 */
export function createSoftShadowDiscTexture() {
  const S = 128;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(S / 2, S / 2, 10, S / 2, S / 2, S / 2 - 2);
  g.addColorStop(0.0, 'rgba(2, 10, 8, 0.72)');
  g.addColorStop(0.55, 'rgba(2, 10, 8, 0.42)');
  g.addColorStop(0.84, 'rgba(2, 10, 8, 0.12)');
  g.addColorStop(1.0, 'rgba(2, 10, 8, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  const tex = new THREE.CanvasTexture(c);
  return tex;
}

/**
 * 15. Gilded Antique Leather-Bound Christmas Storybook Cover & Spine Texture (256x256)
 */
export function createVintageBookCoverTexture(baseHex = '#10382a', midHex = '#0a261c', titleText = 'NOËL') {
  const S = 256;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, S, S);
  g.addColorStop(0, baseHex);
  g.addColorStop(0.55, midHex);
  g.addColorStop(1, baseHex);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);

  // Fine Moroccan leather pebble grain
  for (let i = 0; i < 1800; i++) {
    const x = (i * 73 + 17) % S;
    const y = (i * 139 + 29) % S;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 240, 210, 0.035)' : 'rgba(0, 0, 0, 0.08)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Double gold-tooled Victorian rectangular framing
  ctx.strokeStyle = 'rgba(236, 198, 118, 0.85)';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, S - 28, S - 28);
  ctx.strokeStyle = 'rgba(236, 198, 118, 0.45)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(22, 22, S - 44, S - 44);

  // Corner gold botanical fleurons
  [
    [30, 30],
    [S - 30, 30],
    [30, S - 30],
    [S - 30, S - 30],
  ].forEach(([cx, cy]) => {
    ctx.fillStyle = '#efd08a';
    ctx.beginPath();
    ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Central gilded medallion & 8-point star crest
  ctx.strokeStyle = 'rgba(242, 208, 134, 0.72)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(S / 2, S / 2, 54, 68, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#f2d085';
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    const r = i % 2 === 0 ? 22 : 7;
    const px = S / 2 + Math.cos(a) * r;
    const py = S / 2 - 14 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#f5d896';
  ctx.font = '700 22px "Cinzel", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(titleText, S / 2, S / 2 + 28);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * 16. Antique Brass Celestial Pocket Compass Rose Dial Texture (256x256)
 */
export function createCompassDialTexture() {
  const S = 256;
  const cx = S / 2;
  const cy = S / 2;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');

  // Aged ivory-parchment compass face
  const bg = ctx.createRadialGradient(cx, cy, 10, cx, cy, S * 0.5);
  bg.addColorStop(0, '#fbf1da');
  bg.addColorStop(0.75, '#e7d3aa');
  bg.addColorStop(1, '#bfa270');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, S, S);

  // Concentric engraved degree rings
  ctx.strokeStyle = '#3b2810';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 114, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(cx, cy, 102, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(138, 92, 32, 0.55)';
  ctx.beginPath();
  ctx.arc(cx, cy, 66, 0, Math.PI * 2);
  ctx.stroke();

  // 36 radial degree tick marks
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const major = i % 3 === 0;
    ctx.strokeStyle = major ? '#3b2810' : 'rgba(59, 40, 16, 0.55)';
    ctx.lineWidth = major ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (major ? 96 : 103), cy + Math.sin(a) * (major ? 96 : 103));
    ctx.lineTo(cx + Math.cos(a) * 114, cy + Math.sin(a) * 114);
    ctx.stroke();
  }

  // Ornate 8-point mariner's compass rose
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const len = i % 2 === 0 ? 74 : 52;
    const hw = i % 2 === 0 ? 11 : 7;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);

    ctx.fillStyle = i === 0 ? '#8e1b2b' : '#3a250d';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(len, 0);
    ctx.lineTo(14, -hw);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = i === 0 ? '#c9384a' : '#c89b44';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(len, 0);
    ctx.lineTo(14, hw);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Cardinal letters
  ctx.fillStyle = '#2d1c08';
  ctx.font = '700 20px "Cinzel", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', cx, cy - 83);
  ctx.fillText('S', cx, cy + 85);
  ctx.fillText('E', cx + 84, cy + 1);
  ctx.fillText('W', cx - 84, cy + 1);

  ctx.fillStyle = '#d9ae52';
  ctx.beginPath();
  ctx.arc(cx, cy, 8, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
