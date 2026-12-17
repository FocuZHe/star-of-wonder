import * as THREE from 'three';

import { resolveTarotCards } from './config/tarotCards.js';
import { detectPerformanceProfile } from './config/performance.js';
import { createGlowTexture, createSparkleTexture } from './scene/textures.js';
import { SceneManager } from './scene/SceneManager.js';
import { TreeWorld } from './scene/TreeWorld.js';
import { SnowglobeRig } from './scene/SnowglobeRig.js';
import { TarotStudio } from './scene/TarotStudio.js';
import { TarotCard3D } from './scene/TarotCard3D.js';
import { AmbientSnow } from './scene/effects/AmbientSnow.js';
import { MagicCursor } from './scene/effects/MagicCursor.js';
import { Fireworks } from './scene/effects/Fireworks.js';
import { TransitionDust } from './scene/effects/TransitionDust.js';
import { SoundEngine } from './audio/soundEngine.js';
import { FallbackControls } from './input/fallbackControls.js';

/* -------------------------------------------------------------------------- */
/* Modern Web Guidance: Top-Layer Dialog Exit & Light-Dismiss Fallbacks       */
/* -------------------------------------------------------------------------- */
let cachedDisplayTransitionSupport;
function canTransitionDisplay() {
  if (cachedDisplayTransitionSupport !== undefined) return cachedDisplayTransitionSupport;
  if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
    return false;
  }
  const probe = document.createElement('div');
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = 'none';
  cachedDisplayTransitionSupport = getComputedStyle(probe).display === 'block';
  probe.remove();
  return cachedDisplayTransitionSupport;
}

function supportsTopLayerExit() {
  return Boolean(window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay());
}

async function closeTopLayerDialog(dialog) {
  if (!dialog?.open) return;
  if (!supportsTopLayerExit()) {
    dialog.setAttribute('data-closing', '');
    const animations = dialog.getAnimations({ subtree: true });
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((a) => a.finished)),
        new Promise((r) => setTimeout(r, 450)),
      ]);
    }
    if (!dialog.hasAttribute('data-closing')) return;
    dialog.removeAttribute('data-closing');
  }
  dialog.close();
}

function bindDialogBehaviors(dialog) {
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeTopLayerDialog(dialog);
  });

  if (!('closedBy' in HTMLDialogElement.prototype)) {
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) {
        closeTopLayerDialog(dialog);
      }
    });
  }
}

/* -------------------------------------------------------------------------- */
/* Application Bootstrap                                                      */
/* -------------------------------------------------------------------------- */
const profile = detectPerformanceProfile();
if (profile.tier === 'low') {
  document.body.classList.add('perf-low');
}
const tarotCards = resolveTarotCards();

const loaderEl = document.getElementById('app-loader');
const loaderFillEl = document.getElementById('loader-bar-fill');
const loaderStatusEl = document.getElementById('loader-status');

function setLoaderProgress(pct, text) {
  if (loaderFillEl) loaderFillEl.style.width = `${Math.max(4, Math.min(100, Math.round(pct)))}%`;
  if (loaderStatusEl && text) loaderStatusEl.textContent = text;
}

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => resolve()));

setLoaderProgress(10, '正在搭建雪夜冷杉与水晶球…');

const container = document.getElementById('scene-container');
const sceneManager = new SceneManager(container, profile);
const { materials } = sceneManager;

const glowTex = createGlowTexture(128);
const sparkleTex = createSparkleTexture(128);

// 1. Hero Starlit Pine Sanctuary with 9 Distinct Sculpted Ornaments & 7 Luxury Gifts
const treeWorld = new TreeWorld(profile, glowTex, sparkleTex, materials);
sceneManager.scene.add(treeWorld.group);

// 1b. Live 3D Tabletop Crystal Snowglobe wrapping the real Starlit Pine on opening landing screen!
const snowglobeRig = new SnowglobeRig(materials, sparkleTex);
sceneManager.scene.add(snowglobeRig.group);

// 2. Off-Screen 9-Scene Bespoke Macro 3D Photography Studio + Physical 3D Gilded-Relief Tarot Card
const tarotStudio = new TarotStudio(
  sceneManager.renderer,
  sceneManager.studioEnv,
  materials,
  glowTex,
  sparkleTex,
  profile
);
const tarotCard3D = new TarotCard3D(tarotStudio, materials, sparkleTex, profile);
sceneManager.scene.add(tarotCard3D.group);

// 3. Atmospheric Effects
const ambientSnow = new AmbientSnow(profile, glowTex);
sceneManager.scene.add(ambientSnow.points);

const magicCursor = new MagicCursor(sparkleTex);
sceneManager.scene.add(magicCursor.group);

const fireworks = new Fireworks(glowTex, profile.maxDpr);
sceneManager.scene.add(fireworks.group);

const transitionDust = new TransitionDust(sparkleTex);
sceneManager.scene.add(transitionDust.group);

sceneManager._onDprChanged = (dpr) => {
  treeWorld.setPixelRatio(dpr);
  ambientSnow.setPixelRatio(dpr);
  fireworks.setPixelRatio(dpr);
};

// 4. Web Audio Real-Time Christmas Synthesizer (prefetches firework audio in background immediately)
const soundEngine = new SoundEngine();

/* -------------------------------------------------------------------------- */
/* UI References & State                                                      */
/* -------------------------------------------------------------------------- */
let isPreloadDone = false;
let isLanding = true;
let entryActStage = 0; // Frame-locked 4-Act milestone tracker: 0=idle, 1=exiting, 2=glass-crossed, 3=curtain-hidden, 4=hud-revealed
let selectedIndex = -1; // -1 = resting tree, 0..8 = ornament plucked / Tarot open
let isTarotOpen = false;
let isCinemaMode = false;
let toastTimer = null;
const openedIndices = new Set();

const el = {
  topBar: document.querySelector('.top-bar'),
  landingScreen: document.getElementById('landing-screen'),
  btnLandingAudio: document.getElementById('btn-landing-audio'),
  landingAudioLabel: document.getElementById('landing-audio-label'),
  btnEnterSanctuary: document.getElementById('btn-enter-sanctuary'),
  modeBadge: document.getElementById('mode-badge'),
  btnCinema: document.getElementById('btn-cinema'),
  btnExitCinema: document.getElementById('btn-exit-cinema'),
  btnAudio: document.getElementById('btn-audio'),
  iconSoundOn: document.getElementById('icon-sound-on'),
  iconSoundOff: document.getElementById('icon-sound-off'),
  btnGuide: document.getElementById('btn-guide'),

  ornamentCard: document.getElementById('ornament-card'),
  ornamentRoman: document.getElementById('ornament-roman'),
  ornamentEn: document.getElementById('ornament-en'),
  ornamentZh: document.getElementById('ornament-zh'),
  ornamentRecipientChip: document.getElementById('ornament-recipient-chip'),
  ornamentRecipient: document.getElementById('ornament-recipient'),
  ornamentTeaser: document.getElementById('ornament-teaser'),
  btnOpenGift: document.getElementById('btn-open-gift'),
  btnOrnamentPrev: document.getElementById('btn-ornament-prev'),
  btnOrnamentNext: document.getElementById('btn-ornament-next'),
  btnOrnamentClose: document.getElementById('btn-ornament-close'),

  treeDock: document.getElementById('tree-dock'),
  ornamentPips: Array.from(document.querySelectorAll('.ornament-pip')),
  btnScatter: document.getElementById('btn-scatter'),
  btnFirework: document.getElementById('btn-firework'),

  tarotDock: document.getElementById('tarot-dock'),
  btnTarotPrev: document.getElementById('btn-tarot-prev'),
  btnTarotNext: document.getElementById('btn-tarot-next'),
  btnTarotFlip: document.getElementById('btn-tarot-flip'),
  btnTarotSave: document.getElementById('btn-tarot-save'),
  btnTarotBack: document.getElementById('btn-tarot-back'),

  toast: document.getElementById('toast'),

  saveDialog: document.getElementById('save-tarot-dialog'),
  saveTitle: document.getElementById('save-tarot-title'),
  saveImg: document.getElementById('save-tarot-img'),
  btnSaveFront: document.getElementById('btn-save-front'),
  btnSaveBack: document.getElementById('btn-save-back'),
  btnSaveReangle: document.getElementById('btn-save-reangle'),
  btnDownloadTarot: document.getElementById('btn-download-tarot'),
  btnCloseSave: document.getElementById('btn-close-save'),
  btnDismissSave: document.getElementById('btn-dismiss-save'),

  guideDialog: document.getElementById('guide-dialog'),
  btnCloseGuide: document.getElementById('btn-close-guide'),
  btnDismissGuide: document.getElementById('btn-dismiss-guide'),
};

bindDialogBehaviors(el.saveDialog);
bindDialogBehaviors(el.guideDialog);

/* -------------------------------------------------------------------------- */
/* Landing Auto-BGM & Unified Audio State Synchronization                     */
/* -------------------------------------------------------------------------- */
function syncAudioButtons(state = soundEngine.getPlaybackState()) {
  const isMuted = state === 'muted';
  el.iconSoundOn.classList.toggle('is-hidden', isMuted);
  el.iconSoundOff.classList.toggle('is-hidden', !isMuted);
  el.btnAudio.setAttribute('aria-pressed', String(isMuted));

  if (el.btnLandingAudio) {
    el.btnLandingAudio.dataset.state = state;
    el.btnLandingAudio.setAttribute('aria-pressed', String(state === 'playing'));
    if (el.landingAudioLabel) {
      el.landingAudioLabel.textContent =
        state === 'playing' ? '八音盒夜曲' : state === 'muted' ? '已静音' : '轻触聆听夜曲';
    }
  }
}

soundEngine.onStateChange = (state) => syncAudioButtons(state);

// 1. Proactively attempt immediate Snowglobe Music-Box autoplay right on page open!
soundEngine.tryAutoStart().then(() => syncAudioButtons());

// 2. On autoplay-restricted mobile browsers (iOS Safari / Android Chrome / WeChat),
//    silently unlock & start the Snowglobe Music-Box on the very first touch or key anywhere!
function wakeLandingAudioOnGesture(event) {
  if (el.btnLandingAudio && el.btnLandingAudio.contains(event.target)) return;
  if (soundEngine.getPlaybackState() === 'waiting') {
    soundEngine.unlock();
    syncAudioButtons();
  }
  if (soundEngine.ctx && soundEngine.ctx.state === 'running') {
    window.removeEventListener('pointerdown', wakeLandingAudioOnGesture, true);
    window.removeEventListener('touchstart', wakeLandingAudioOnGesture, true);
    window.removeEventListener('keydown', wakeLandingAudioOnGesture, true);
  }
}
window.addEventListener('pointerdown', wakeLandingAudioOnGesture, { capture: true, passive: true });
window.addEventListener('touchstart', wakeLandingAudioOnGesture, { capture: true, passive: true });
window.addEventListener('keydown', wakeLandingAudioOnGesture, { capture: true });

function handleToggleAudio(showFeedback = true) {
  const state = soundEngine.getPlaybackState();
  if (state === 'waiting') {
    soundEngine.unlock();
    soundEngine.setMuted(false);
    syncAudioButtons();
    if (showFeedback) showToast('八音盒圣诞夜曲已开启', 1600);
    return;
  }
  const muted = soundEngine.toggleMute();
  syncAudioButtons();
  if (showFeedback) showToast(muted ? '声音已静音' : '圣诞夜曲音景已开启', 1600);
}

function enterSanctuary() {
  if (!isPreloadDone || !isLanding) return;
  isLanding = false;
  entryActStage = 1;

  // Act I (u = 0.00): Unlock real-time Christmas audio, brass wind-up latch + crystal portal sound,
  // part landing typography gracefully upward/downward, and give the Starlit Pine a welcoming spin!
  soundEngine.unlock();
  soundEngine.playSnowglobeEnter();

  el.landingScreen.classList.add('is-exiting');
  treeWorld.setLandingMode(false);
  treeWorld.addSpinImpulse(0.92);
  sceneManager.enterFromLanding();
}

function showToast(message, duration = 2400) {
  el.toast.textContent = message;
  el.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.toast.hidden = true;
  }, duration);
}

function syncOrnamentPips() {
  el.ornamentPips.forEach((btn, idx) => {
    const active = idx === selectedIndex;
    btn.classList.toggle('is-active', active);
    btn.classList.toggle('is-opened', openedIndices.has(idx));
    btn.setAttribute('aria-selected', String(active));
  });
}

function syncScatterLabel() {
  el.btnScatter.textContent = treeWorld.isScattered ? '✦ 聚拢星树' : '✦ 绽放星海';
}

/* -------------------------------------------------------------------------- */
/* Stage 1: Select & Inspect Any of the 9 Sculpted Tree Ornaments             */
/* -------------------------------------------------------------------------- */
function selectOrnament(index, playSound = true) {
  const safeIdx = ((index % 9) + 9) % 9;
  const card = tarotCards[safeIdx];
  selectedIndex = safeIdx;

  // If currently in Tarot mode, switch seamlessly to that card instead
  if (isTarotOpen) {
    openedIndices.add(safeIdx);
    tarotCard3D.switchCard(card, 1);
    updateTarotChrome(card);
    syncOrnamentPips();
    if (playSound) soundEngine.playCardSwitch(1);
    return;
  }

  treeWorld.selectOrnament(safeIdx);
  if (playSound) soundEngine.playOrnamentPluck(card.styleId ?? safeIdx);

  el.ornamentRoman.textContent = card.roman;
  el.ornamentEn.textContent = card.ornamentNameEn;
  el.ornamentZh.textContent = card.ornamentNameZh;
  const hasRecipient = Boolean(card.recipientName && card.recipientName.trim());
  el.ornamentRecipient.textContent = hasRecipient ? card.recipientName : '';
  if (el.ornamentRecipientChip) {
    el.ornamentRecipientChip.hidden = !hasRecipient;
  }
  el.ornamentTeaser.textContent = card.ornamentTeaser;
  el.ornamentCard.hidden = false;
  el.modeBadge.textContent = `${card.roman} · ${card.ornamentNameZh}`;
  syncOrnamentPips();
  schedulePortraitInspectBoundsRefresh();
}

function clearOrnamentSelection() {
  if (isTarotOpen) return;
  selectedIndex = -1;
  treeWorld.clearSelection();
  el.ornamentCard.hidden = true;
  el.modeBadge.textContent = '星光落满冷杉时';
  syncOrnamentPips();
}

/* -------------------------------------------------------------------------- */
/* Stage 2: Open Gift -> Cinematic Transition to 3D Gilded-Relief Card        */
/* -------------------------------------------------------------------------- */
function updateTarotChrome(card) {
  el.modeBadge.textContent = `${card.roman} · ${card.arcanaZh}`;
  el.btnTarotFlip.textContent = tarotCard3D.isFlipped ? '翻回正面 ↻' : '翻转卡背 ↻';
}

function openGiftTarot(index = selectedIndex) {
  const targetIdx = index >= 0 ? index : 0;
  const card = tarotCards[targetIdx];
  selectedIndex = targetIdx;
  isTarotOpen = true;
  openedIndices.add(targetIdx);

  // Capture ornament world position for seamless stardust vortex emergence!
  const originPos = treeWorld.getSelectedOrnamentWorldPos(new THREE.Vector3());

  // 1. Theatrical stardust vortex burst + celesta-harp fanfare + hushed Tarot nocturne mood
  transitionDust.triggerTarotBurst(originPos);
  magicCursor.burstAt(originPos, 28, true);
  soundEngine.playGiftFanfare();
  soundEngine.setSceneMood('tarot');

  // 2. Dim & recede the Starlit Pine, hide ornament card & tree dock, glide camera to hero Tarot showcase
  treeWorld.setTarotMode(true);
  ambientSnow.setTarotMode(true);
  sceneManager.setViewMode('tarot');
  el.ornamentCard.hidden = true;
  el.treeDock.hidden = true;
  el.tarotDock.hidden = false;

  // 3. Render bespoke 3D studio photo (if not cached) & launch cinematic 360° flip emergence!
  tarotCard3D.openCard(card, originPos);
  updateTarotChrome(card);
  syncOrnamentPips();
}

function switchTarotCard(delta) {
  if (!isTarotOpen) return;
  const nextIdx = (selectedIndex + delta + 9) % 9;
  const card = tarotCards[nextIdx];
  selectedIndex = nextIdx;
  openedIndices.add(nextIdx);
  treeWorld.selectOrnament(nextIdx);

  soundEngine.playCardSwitch(delta);
  transitionDust.triggerPageSweep(delta);
  tarotCard3D.switchCard(card, delta);
  updateTarotChrome(card);
  syncOrnamentPips();
}

function closeTarotToTree() {
  if (!isTarotOpen) return;
  isTarotOpen = false;
  tarotCard3D.closeCard();
  treeWorld.setTarotMode(false);
  ambientSnow.setTarotMode(false);
  treeWorld.clearSelection();
  selectedIndex = -1;
  sceneManager.setViewMode('tree');

  soundEngine.playTarotClose();
  soundEngine.setSceneMood(treeWorld.isScattered ? 'starsea' : 'tree');
  el.tarotDock.hidden = true;
  el.treeDock.hidden = false;
  el.ornamentCard.hidden = true;
  el.modeBadge.textContent = '星光落满冷杉时';
  syncOrnamentPips();
}

function flipTarotCard() {
  if (!isTarotOpen) return;
  const flipped = tarotCard3D.toggleFlip();
  soundEngine.playCardFlip(flipped);
  el.btnTarotFlip.textContent = flipped ? '翻回正面 ↻' : '翻转卡背 ↻';
}

const SAVE_LIGHT_PRESETS = ['signature', 'right', 'top'];
let savePhotoSide = 'front';
let savePhotoLightIdx = 0;

function syncSaveStudioControls() {
  const isBack = savePhotoSide === 'back';
  if (el.btnSaveFront) {
    el.btnSaveFront.classList.toggle('is-active', !isBack);
    el.btnSaveFront.setAttribute('aria-selected', String(!isBack));
  }
  if (el.btnSaveBack) {
    el.btnSaveBack.classList.toggle('is-active', isBack);
    el.btnSaveBack.setAttribute('aria-selected', String(isBack));
  }
}

function captureAndApplySavePhoto() {
  if (!isTarotOpen || selectedIndex < 0) return false;
  const card = tarotCards[selectedIndex];
  const anglePreset = SAVE_LIGHT_PRESETS[savePhotoLightIdx] || 'signature';

  const studioDataUrl = sceneManager.captureCardStudioPhoto(tarotCard3D, {
    width: 1080,
    height: 1820,
    side: savePhotoSide,
    anglePreset,
    hideObjects: [
      treeWorld.group,
      snowglobeRig.group,
      ambientSnow.points,
      magicCursor.group,
      transitionDust.group,
      fireworks.group,
    ],
  });

  const dataUrl = studioDataUrl || tarotCard3D.exportFrontDataURL();
  if (!dataUrl) {
    showToast('礼卡正在准备中，请稍候');
    return false;
  }

  const sideTag = savePhotoSide === 'back' ? '（卡背）' : '';
  const fileTag = savePhotoSide === 'back' ? '-Back' : '';
  el.saveTitle.textContent = `${card.roman} · ${card.arcanaZh}${sideTag}`;
  el.saveImg.src = dataUrl;
  el.btnDownloadTarot.href = dataUrl;
  el.btnDownloadTarot.download = `Star-of-Wonder-${card.roman}${fileTag}.png`;
  syncSaveStudioControls();
  return true;
}

function openSaveTarotModal() {
  if (!isTarotOpen || selectedIndex < 0) return;
  savePhotoSide = tarotCard3D.isFlipped ? 'back' : 'front';
  savePhotoLightIdx = 0; // Start with our signature straight-on studio lighting
  if (!captureAndApplySavePhoto()) return;
  if (!el.saveDialog.open) {
    el.saveDialog.showModal();
  }
}

/* -------------------------------------------------------------------------- */
/* Utility Actions                                                            */
/* -------------------------------------------------------------------------- */
function toggleScatter() {
  if (isTarotOpen) return;
  soundEngine.unlock();
  const scattered = treeWorld.toggleScatter();
  sceneManager.setStarSeaMode(scattered);
  soundEngine.playMorph(scattered);
  soundEngine.setSceneMood(scattered ? 'starsea' : 'tree');
  // Theatrical golden stardust burst & celebratory sparkle ring at elevated Star-Sea center!
  const burstCenter = new THREE.Vector3(0, 4.33, 0);
  transitionDust.triggerTarotBurst(burstCenter);
  magicCursor.burstAt(burstCenter, 36, true);
  if (scattered) {
    showToast('星海已绽放 · 轻点环绕的 9 枚挂饰即可拆开圣诞礼卡', 2600);
  }
  syncScatterLabel();
}

function triggerFirework(worldPos = null) {
  soundEngine.unlock();
  const pan = worldPos ? THREE.MathUtils.clamp(worldPos.x / 3.2, -0.6, 0.6) : (Math.random() - 0.5) * 0.35;
  const { rate, usedSample } = soundEngine.playRecordedFireworkSalvo(pan);

  // If the authentic recorded `/audio/firework.mp3` is playing, sync the 3 visual rockets directly
  // to its exact 1.01s / 1.35s / 1.72s boom timestamps without double-playing synth bursts!
  const onBurst = usedSample ? null : (p) => soundEngine.playFirework(p);
  const onLaunch = usedSample ? null : (p, d) => soundEngine.playFireworkLaunch(p, d);

  if (worldPos) {
    fireworks.launch(worldPos, sceneManager.isPortrait, onBurst, onLaunch, usedSample ? 1.01 / rate : null);
  } else {
    fireworks.launchSalvo(3, sceneManager.isPortrait, onBurst, onLaunch, rate);
  }
}

function toggleCinemaMode(forceState = null) {
  isCinemaMode = forceState !== null ? Boolean(forceState) : !isCinemaMode;
  document.body.classList.toggle('is-cinema-mode', isCinemaMode);
  el.btnCinema.setAttribute('aria-pressed', String(isCinemaMode));
  if (isCinemaMode) {
    showToast('已进入纯净观赏模式 · 轻触右上角退出', 2200);
  }
}

/* -------------------------------------------------------------------------- */
/* Raycasting & Mobile-First Touch / Pointer Controls                         */
/* -------------------------------------------------------------------------- */
const raycaster = new THREE.Raycaster();
const tapVec = new THREE.Vector2();

function handleSceneTap(ndcX, ndcY) {
  if (isLanding) {
    // Tapping directly on the 3D crystal snowglobe zooms right inside!
    enterSanctuary();
    return;
  }
  soundEngine.unlock();
  tapVec.set(ndcX, ndcY);
  raycaster.setFromCamera(tapVec, sceneManager.camera);

  if (isTarotOpen) {
    // Keep single tap gentle on Tarot card (double-tap flips, drag tilts!)
    return;
  }

  const hits = raycaster.intersectObjects(treeWorld.getOrnamentMeshes(), false);
  if (hits.length > 0) {
    const idx = hits[0].object.userData.index;
    selectOrnament(idx, true);
    return;
  }

  if (selectedIndex >= 0) {
    clearOrnamentSelection();
  }
}

const fallbackControls = new FallbackControls(sceneManager.renderer.domElement, {
  onNext: () => {
    if (isLanding) return;
    if (isTarotOpen) switchTarotCard(1);
    else selectOrnament(selectedIndex < 0 ? 0 : selectedIndex + 1, true);
  },
  onPrev: () => {
    if (isLanding) return;
    if (isTarotOpen) switchTarotCard(-1);
    else selectOrnament(selectedIndex < 0 ? 8 : selectedIndex - 1, true);
  },
  onSelectIndex: (idx) => {
    if (isLanding) return;
    selectOrnament(idx, true);
  },
  onEnter: () => {
    if (isLanding) {
      enterSanctuary();
      return;
    }
    soundEngine.unlock();
    if (isTarotOpen) flipTarotCard();
    else if (selectedIndex >= 0) openGiftTarot(selectedIndex);
    else selectOrnament(0, true);
  },
  onSpace: () => {
    if (isLanding) {
      enterSanctuary();
      return;
    }
    soundEngine.unlock();
    if (isTarotOpen) flipTarotCard();
    else if (selectedIndex >= 0) openGiftTarot(selectedIndex);
    else toggleScatter();
  },
  onFirework: () => {
    if (isLanding) return;
    triggerFirework();
  },
  onToggleCinema: () => {
    if (isLanding) return;
    toggleCinemaMode();
  },
  onToggleMute: () => {
    handleToggleAudio(true);
  },
  onSpin: (delta) => {
    if (isLanding) return;
    if (!isTarotOpen) treeWorld.addSpinImpulse(delta);
  },
  onEscape: () => {
    if (isLanding) return;
    if (isCinemaMode) toggleCinemaMode(false);
    else if (isTarotOpen) closeTarotToTree();
    else if (selectedIndex >= 0) clearOrnamentSelection();
  },
  onPointerMove: (nx, ny) => {
    sceneManager.setParallaxPointer(nx, ny);
    if (!isLanding) {
      magicCursor.setPointerNDC(nx, ny, sceneManager.camera, false);
    }
  },
  onDrag: (dx, dy) => {
    if (isLanding) {
      // Gentle tactile interaction right on the landing snowglobe: swipe to spin the tree & swirl the inner snow!
      treeWorld.addSpinImpulse(dx * 0.012);
      snowglobeRig.addSnowSwirl(Math.abs(dx) * 0.025 + Math.abs(dy) * 0.015);
      if (Math.abs(dx) > 3.5) {
        soundEngine.playSnowglobeShimmer(THREE.MathUtils.clamp(dx * 0.04, -0.7, 0.7));
      }
      return;
    }
    if (isTarotOpen) {
      tarotCard3D.setDragTilt(dx * 0.0042, dy * 0.0038);
    } else {
      treeWorld.addSpinImpulse(dx * 0.015);
    }
  },
  onDragEnd: () => {
    if (isLanding) return;
    if (isTarotOpen) {
      tarotCard3D.releaseDragTilt();
    }
  },
  onTap: (nx, ny) => handleSceneTap(nx, ny),
  onDoubleTap: () => {
    if (isLanding) return;
    soundEngine.unlock();
    if (isTarotOpen) {
      flipTarotCard();
    } else {
      toggleScatter();
    }
  },
  onPinchZoom: (scaleFactor) => {
    if (isLanding) return;
    if (isTarotOpen) {
      tarotCard3D.adjustPinchZoom(scaleFactor);
    } else {
      sceneManager.adjustTreeZoom(scaleFactor);
    }
  },
  onPinchEnd: () => {
    if (isTarotOpen) {
      tarotCard3D.releasePinchZoom();
    }
  },
  onWheelZoom: (scaleFactor) => {
    if (isLanding) return false;
    if (isTarotOpen) {
      tarotCard3D.adjustPinchZoom(scaleFactor);
      return true;
    }
    sceneManager.adjustTreeZoom(scaleFactor);
    return true;
  },
  onWheelZoomEnd: () => {
    if (isTarotOpen) {
      tarotCard3D.releasePinchZoom();
    }
  },
});

/* -------------------------------------------------------------------------- */
/* Bind DOM Controls                                                          */
/* -------------------------------------------------------------------------- */
el.btnEnterSanctuary.addEventListener('click', () => enterSanctuary());
if (el.btnLandingAudio) {
  el.btnLandingAudio.addEventListener('click', (event) => {
    event.stopPropagation();
    handleToggleAudio(true);
  });
}
el.ornamentPips.forEach((btn) => {
  btn.addEventListener('click', () => {
    soundEngine.unlock();
    selectOrnament(Number(btn.dataset.ornament), true);
  });
});

el.btnOpenGift.addEventListener('click', () => {
  soundEngine.unlock();
  openGiftTarot(selectedIndex);
});

el.btnOrnamentPrev.addEventListener('click', () => selectOrnament(selectedIndex - 1, true));
el.btnOrnamentNext.addEventListener('click', () => selectOrnament(selectedIndex + 1, true));
el.btnOrnamentClose.addEventListener('click', () => clearOrnamentSelection());

el.btnScatter.addEventListener('click', () => toggleScatter());
el.btnFirework.addEventListener('click', () => triggerFirework());

el.btnTarotPrev.addEventListener('click', () => switchTarotCard(-1));
el.btnTarotNext.addEventListener('click', () => switchTarotCard(1));
el.btnTarotFlip.addEventListener('click', () => flipTarotCard());
el.btnTarotSave.addEventListener('click', () => openSaveTarotModal());
el.btnTarotBack.addEventListener('click', () => closeTarotToTree());

el.btnCinema.addEventListener('click', () => toggleCinemaMode());
el.btnExitCinema.addEventListener('click', () => toggleCinemaMode(false));

el.btnAudio.addEventListener('click', () => {
  handleToggleAudio(true);
});

el.btnGuide.addEventListener('click', () => el.guideDialog.showModal());
el.btnCloseGuide.addEventListener('click', () => closeTopLayerDialog(el.guideDialog));
el.btnDismissGuide.addEventListener('click', () => closeTopLayerDialog(el.guideDialog));

el.btnCloseSave.addEventListener('click', () => closeTopLayerDialog(el.saveDialog));
el.btnDismissSave.addEventListener('click', () => closeTopLayerDialog(el.saveDialog));
if (el.btnSaveFront) {
  el.btnSaveFront.addEventListener('click', () => {
    if (savePhotoSide === 'front') return;
    savePhotoSide = 'front';
    captureAndApplySavePhoto();
  });
}
if (el.btnSaveBack) {
  el.btnSaveBack.addEventListener('click', () => {
    if (savePhotoSide === 'back') return;
    savePhotoSide = 'back';
    captureAndApplySavePhoto();
  });
}
if (el.btnSaveReangle) {
  el.btnSaveReangle.addEventListener('click', () => {
    savePhotoLightIdx = (savePhotoLightIdx + 1) % SAVE_LIGHT_PRESETS.length;
    captureAndApplySavePhoto();
  });
}

/* -------------------------------------------------------------------------- */
/* Main Render Loop                                                           */
/* -------------------------------------------------------------------------- */
const clock = new THREE.Clock();
let rafHandle = 0;
let smoothDt = 1 / 60;
const portraitInspectCtx = {
  camera: sceneManager.camera,
  clearTopPx: 64,
  clearBottomPx: 300,
  viewportH: window.innerHeight,
};

function refreshPortraitInspectBounds() {
  if (!sceneManager.isPortrait || el.ornamentCard.hidden) return;
  portraitInspectCtx.viewportH = window.innerHeight;
  portraitInspectCtx.clearTopPx = (el.topBar ? el.topBar.getBoundingClientRect().bottom : 56) + 10;
  portraitInspectCtx.clearBottomPx = el.ornamentCard.getBoundingClientRect().top - 12;
}

function schedulePortraitInspectBoundsRefresh() {
  refreshPortraitInspectBounds();
  requestAnimationFrame(refreshPortraitInspectBounds);
}

window.addEventListener('resize', schedulePortraitInspectBoundsRefresh, { passive: true });

function animate() {
  rafHandle = requestAnimationFrame(animate);
  const rawDt = Math.min(clock.getDelta(), 0.045);
  smoothDt = smoothDt * 0.72 + rawDt * 0.28;
  const dt = smoothDt;
  const elapsed = clock.elapsedTime;
  const wind = sceneManager.windGust;

  sceneManager.update(dt, elapsed);
  sceneManager.monitorAdaptiveDpr(rawDt, elapsed);
  const enterProgress = sceneManager.enterProgress;

  // 100% Frame-Locked 4-Act Choreography (synced seamlessly across 120Hz, 60Hz, and mobile GPUs!)
  // Act IV HUD backdrop-filter reveal waits until u >= 0.77 right AFTER snowglobeRig hides at u = 0.76 -> ZERO stutter!
  if (entryActStage === 1 && enterProgress >= 0.24) {
    entryActStage = 2;
    soundEngine.setSceneMood('tree');
    transitionDust.triggerTarotBurst(new THREE.Vector3(0, 2.35, 3.2));
  } else if (entryActStage === 2 && enterProgress >= 0.56) {
    entryActStage = 3;
    el.landingScreen.hidden = true;
  } else if (entryActStage === 3 && enterProgress >= 0.77) {
    entryActStage = 4;
    document.body.classList.add('is-sanctuary-revealing');
    document.body.classList.remove('is-landing');
    setTimeout(() => {
      document.body.classList.remove('is-sanctuary-revealing');
    }, 1450);
  }

  const inspectCtx =
    selectedIndex >= 0 && !isTarotOpen && !isCinemaMode && sceneManager.isPortrait && !el.ornamentCard.hidden
      ? portraitInspectCtx
      : null;

  treeWorld.update(dt, elapsed, wind, enterProgress, inspectCtx);
  snowglobeRig.update(dt, elapsed, wind, enterProgress);
  tarotCard3D.update(dt, elapsed, sceneManager.isPortrait);

  ambientSnow.update(dt, elapsed, enterProgress);
  magicCursor.update(dt);
  fireworks.update(dt);
  transitionDust.update(dt, wind);

  sceneManager.render();
}

/**
 * Full Upfront Preloading Pipeline:
 * Yields one frame per keepsake card so the Starlight Curtain animates smoothly while pre-baking
 * ALL 9 3D miniature dioramas, front/back textures, GPU uploads, shaders & firework audio upfront.
 * Result: 0ms click-to-open latency on every ornament, gift card, flip, Star-Sea & firework!
 */
async function preloadAndLaunch() {
  try {
    setLoaderProgress(18, '正在准备烫金字形与烛光材质…');
    await nextFrame();

    // Wait briefly for web fonts (capped at 650ms so slow/blocked font CDNs never delay opening!)
    if (document.fonts && document.fonts.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 650)),
      ]);
    }

    // Pre-bake & GPU-upload all 9 bespoke 3D keepsake cards (one per frame for responsive progress UI)
    for (let i = 0; i < tarotCards.length; i++) {
      const pct = 24 + ((i + 1) / tarotCards.length) * 62;
      setLoaderProgress(pct, `正在封存九封圣诞礼卡（${i + 1} / ${tarotCards.length}）…`);
      await nextFrame();
      tarotCard3D.preloadCard(tarotCards[i], sceneManager.renderer);
    }

    // Reclaim temporary TarotStudio offscreen MSAA/Bloom GPU buffers (~15–25 MB VRAM saved permanently!)
    tarotStudio.releaseOffscreenBuffers();

    // Attach Card I once before shader warmup so TarotCard3D's PBR & parallax pipelines compile 100% upfront
    setLoaderProgress(92, '正在点亮全部星光着色器…');
    await nextFrame();
    tarotCard3D._applyCardAssets(tarotCards[0]);
    sceneManager.warmupScene([
      ...(treeWorld.outerLanterns || []),
      treeWorld.starCoronaRing,
      tarotCard3D.group,
      transitionDust.points,
      fireworks.points,
      magicCursor.trailPoints,
    ]);

    setLoaderProgress(100, '圣诞星夜已点亮 ✦');
    await nextFrame();
  } catch (err) {
    console.warn('[Star of Wonder] Preload fallback:', err);
  } finally {
    isPreloadDone = true;
    clock.start();
    animate();
    // Wait two rendered frames before lifting the Starlight Curtain so the first visible frame is rock-solid!
    await nextFrame();
    await nextFrame();
    if (loaderEl) {
      loaderEl.classList.add('is-ready');
      setTimeout(() => {
        loaderEl.hidden = true;
      }, 620);
    }
  }
}

preloadAndLaunch();

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    cancelAnimationFrame(rafHandle);
    fallbackControls.dispose();
    soundEngine.dispose();
    sceneManager.dispose();
  });
}
