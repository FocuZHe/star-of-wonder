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

  let tier = 'high';
  if (isMobile) {
    if (isIOS) {
      tier = 'medium';
    } else {
      tier = cores <= 4 || deviceMemory <= 3 ? 'low' : 'medium';
    }
  } else if (cores <= 4) {
    tier = 'medium';
  }

  // Ultra-restrained 35mm film halation bloom: only true highlights catch a gentle halo, ZERO light pollution!
  // Sharpness-for-free budget: crisp 2.0× DPR + on-chip 4× MSAA, paid for by half-resolution Bloom (~75% less fill-rate).
  const profiles = {
    high: {
      tier: 'high',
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
    },
    medium: {
      tier: 'medium',
      isMobile,
      isIOS,
      reducedMotion,
      maxDpr: 2,
      minDpr: 1.35,
      msaaSamples: 4,
      bloomResolutionScale: isMobile ? 0.42 : 0.65,
      treeParticles: isMobile ? 9200 : 11000,
      snowCount: 520,
      coverDustCount: 220,
      starfieldCount: 1100,
      bloomStrength: 0.22,
      bloomRadius: 0.32,
      bloomThreshold: 0.92,
      pageTextureSize: 896,
      shadowMapSize: 1024,
      enableBloom: true,
    },
    low: {
      tier: 'low',
      isMobile,
      isIOS,
      reducedMotion,
      maxDpr: 1.75,
      minDpr: 1.25,
      msaaSamples: 4,
      bloomResolutionScale: 0.38,
      treeParticles: 6000,
      snowCount: 340,
      coverDustCount: 160,
      starfieldCount: 750,
      bloomStrength: 0.18,
      bloomRadius: 0.28,
      bloomThreshold: 0.94,
      pageTextureSize: 768,
      shadowMapSize: 768,
      enableBloom: true,
    },
  };

  return profiles[tier];
}
