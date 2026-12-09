export function detectPerformanceProfile() {
  const isMobile =
    /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
    window.innerWidth < 768;
  const cores = navigator.hardwareConcurrency || 4;
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false;

  let tier = 'high';
  if (isMobile) {
    tier = cores <= 4 ? 'low' : 'medium';
  } else if (cores <= 4) {
    tier = 'medium';
  }

  // Ultra-restrained 35mm film halation bloom: only true highlights catch a gentle halo, ZERO light pollution!
  const profiles = {
    high: {
      tier: 'high',
      isMobile,
      reducedMotion,
      maxDpr: 2,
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
      reducedMotion,
      maxDpr: 1.75,
      treeParticles: 11000,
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
      reducedMotion,
      maxDpr: 1.5,
      treeParticles: 6500,
      snowCount: 340,
      coverDustCount: 160,
      starfieldCount: 750,
      bloomStrength: 0.18,
      bloomRadius: 0.28,
      bloomThreshold: 0.94,
      pageTextureSize: 768,
      shadowMapSize: 512,
      enableBloom: true,
    },
  };

  return profiles[tier];
}
