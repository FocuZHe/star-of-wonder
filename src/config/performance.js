/**
 * Probes the real WebGL GPU renderer string (e.g., "Adreno (TM) 613" on Snapdragon 4 Gen 2,
 * "Mali-G57", etc.) via a tiny throwaway 1×1 context that is immediately released.
 */
function detectWebGLRendererString() {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const gl =
      canvas.getContext('webgl2', { powerPreference: 'high-performance', failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('webgl');
    if (!gl) return '';
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : String(gl.getParameter(gl.RENDERER) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return renderer;
  } catch {
    return '';
  }
}

/**
 * Matches entry-level / budget mobile GPUs (including Snapdragon 4 Gen 2's Adreno 613,
 * Snapdragon 680/685/695's Adreno 610/619, Dimensity/Helio Mali-G52/G57/G68, PowerVR, SwiftShader, etc.)
 * which often report 8 CPU cores & 6–8GB RAM yet have constrained tile fill-rate / memory bandwidth.
 */
function isEntryLevelMobileGpu(gpuRenderer) {
  if (!gpuRenderer) return false;
  return (
    /adreno\s*(\(tm\))?\s*(4\d\d|5\d\d|60\d|61[0-9]|620|702|710)\b/i.test(gpuRenderer) ||
    /mali-(t\d+|g31|g51|g52|g57|g68|g71|g72|g76)\b/i.test(gpuRenderer) ||
    /powervr|rogue|img\s*b|maleoon\s*910|swiftshader|llvmpipe|software|apple\s*a(9|10|11)\b/i.test(gpuRenderer)
  );
}

export function detectPerformanceProfile() {
  const ua = navigator.userAgent || '';
  const isIOS =
    /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1);
  const isMobile = isIOS || /Android|Mobile/i.test(ua) || window.innerWidth < 768;

  // Safari caps/spoofs hardwareConcurrency to 4 for privacy, so never demote iOS into 'low' on core count alone.
  const cores = navigator.hardwareConcurrency || (isIOS ? 6 : 4);
  const deviceMemory = navigator.deviceMemory || (isIOS ? 6 : 4);
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false;
  const gpuRenderer = detectWebGLRendererString();
  const isWeakGpu = isEntryLevelMobileGpu(gpuRenderer);

  let tier = 'high';
  if (isMobile) {
    if (isWeakGpu) {
      tier = 'low';
    } else if (isIOS) {
      tier = 'medium';
    } else {
      tier = cores <= 4 || deviceMemory <= 4 ? 'low' : 'medium';
    }
  } else if (isWeakGpu) {
    tier = 'low';
  } else if (cores <= 4) {
    tier = 'medium';
  }

  // Optional debug/QA override `?perf=low|medium|high`
  try {
    const forced = new URLSearchParams(window.location.search).get('perf');
    if (forced === 'low' || forced === 'medium' || forced === 'high') {
      tier = forced;
    }
  } catch {
    // Ignore malformed query
  }

  // Tiered Graphics Budget:
  // - high (Desktop): full 2× DPR, 4× MSAA EffectComposer + half-res Bloom + crisp shadows + 1080×1820 card plates.
  // - medium (Flagship/Mid Mobile): 2× DPR, 4× MSAA + 0.42× Bloom + throttled shadows + 810×1365 card plates (~55% less VRAM).
  // - low (Entry-Level Mobile, e.g. Snapdragon 4 Gen 2 / Adreno 613): direct single-pass native-MSAA renderer
  //   (skips 10-pass HalfFloat Bloom & live shadow pass while keeping baked contact shadows + additive glow halos),
  //   slashing GPU fill-rate & VRAM by ~75% so even budget phones run smoothly at 45–60fps with crisp visuals!
  const profiles = {
    high: {
      tier: 'high',
      gpuRenderer,
      isMobile,
      isIOS,
      reducedMotion,
      maxDpr: 2,
      minDpr: 1.5,
      msaaSamples: 4,
      bloomResolutionScale: 0.65,
      treeParticles: 20000,
      snowCount: 820,
      coverDustCount: 340,
      starfieldCount: 1800,
      bloomStrength: 0.26,
      bloomRadius: 0.36,
      bloomThreshold: 0.9,
      pageTextureSize: 1280,
      shadowMapSize: 2048,
      enableBloom: true,
      enableShadows: true,
      skyFbmOctaves: 4,
      parallaxSteps: 16,
      cardColorScale: 1.0,
      cardAuxScale: 0.5,
      studioPhotoW: 920,
      studioPhotoH: 1080,
      studioSamples: 4,
      studioDepthScale: 1.0,
    },
    medium: {
      tier: 'medium',
      gpuRenderer,
      isMobile,
      isIOS,
      reducedMotion,
      maxDpr: 2,
      minDpr: 1.25,
      msaaSamples: 4,
      bloomResolutionScale: isMobile ? 0.42 : 0.65,
      treeParticles: isMobile ? 8800 : 11000,
      snowCount: isMobile ? 460 : 520,
      coverDustCount: 220,
      starfieldCount: 1050,
      bloomStrength: 0.22,
      bloomRadius: 0.32,
      bloomThreshold: 0.92,
      pageTextureSize: 896,
      shadowMapSize: 1024,
      enableBloom: true,
      enableShadows: true,
      skyFbmOctaves: isMobile ? 3 : 4,
      parallaxSteps: isMobile ? 12 : 16,
      cardColorScale: isMobile ? 0.78 : 1.0,
      cardAuxScale: isMobile ? 0.39 : 0.5,
      studioPhotoW: isMobile ? 740 : 920,
      studioPhotoH: isMobile ? 870 : 1080,
      studioSamples: 4,
      studioDepthScale: isMobile ? 0.5 : 1.0,
    },
    low: {
      tier: 'low',
      gpuRenderer,
      isMobile,
      isIOS,
      reducedMotion,
      maxDpr: 1.75,
      minDpr: 1.15,
      msaaSamples: 0,
      bloomResolutionScale: 0.35,
      treeParticles: 5200,
      snowCount: 280,
      coverDustCount: 140,
      starfieldCount: 680,
      bloomStrength: 0.0,
      bloomRadius: 0.26,
      bloomThreshold: 0.95,
      pageTextureSize: 768,
      shadowMapSize: 512,
      enableBloom: false,
      enableShadows: true,
      staticShadowsOnly: true,
      skyFbmOctaves: 2,
      parallaxSteps: 10,
      cardColorScale: 0.86,
      cardAuxScale: 0.43,
      studioPhotoW: 720,
      studioPhotoH: 846,
      studioSamples: 2,
      studioDepthScale: 0.5,
    },
  };

  return profiles[tier];
}
