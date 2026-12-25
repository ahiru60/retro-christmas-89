import * as THREE from 'three';
import { RetroChristmasMusic } from './music.js';
import { RetroCRTScreen } from './crtScreen.js';
import { BunkerScene } from './bunkerScene.js';

// --- DOM Elements ---
const sceneContainer = document.getElementById('scene-container');
const crtOverlay = document.getElementById('crt-overlay');
const splashScreen = document.getElementById('splash-screen');
const splashPersonalized = document.getElementById('splash-personalized');
const enterBtn = document.getElementById('enter-btn');

const hudTop = document.getElementById('hud-top');
const hudBottom = document.getElementById('hud-bottom');
const hudWishPreview = document.getElementById('hud-wish-preview');

const wishBanner = document.getElementById('wish-banner');
const bannerTo = document.getElementById('banner-to');
const bannerMsg = document.getElementById('banner-msg');
const bannerFrom = document.getElementById('banner-from');
const closeBannerBtn = document.getElementById('close-banner');

const btnWishModal = document.getElementById('btn-wish-modal');
const btnMobileAudio = document.getElementById('btn-mobile-audio');
const btnMobileDrawer = document.getElementById('btn-mobile-drawer');
const btnCrtToggle = document.getElementById('btn-crt-toggle');
const btnChannel = document.getElementById('btn-channel');
const channelNumEl = document.getElementById('channel-num');
const btnLights = document.getElementById('btn-lights');
const camButtons = document.querySelectorAll('.cam-btn');

const btnPlayPause = document.getElementById('btn-play-pause');
const volumeSlider = document.getElementById('volume-slider');
const trackSectionEl = document.getElementById('track-section');
const vizCanvas = document.getElementById('visualizer');
const vizCtx = vizCanvas.getContext('2d');

const wishModal = document.getElementById('wish-modal');
const btnCloseModal = document.getElementById('btn-close-modal');
const inputTo = document.getElementById('input-to');
const inputFrom = document.getElementById('input-from');
const inputMsg = document.getElementById('input-msg');
const btnApplyWish = document.getElementById('btn-apply-wish');
const btnCopyLink = document.getElementById('btn-copy-link');
const copyFeedback = document.getElementById('copy-feedback');
const presetChips = document.querySelectorAll('.preset-chip');

// --- Initialize Core Systems ---
const music = new RetroChristmasMusic();
const crtScreen = new RetroCRTScreen();
const bunker = new BunkerScene(sceneContainer, crtScreen);

// --- Parse Personalized Wish from URL Query Params ---
const params = new URLSearchParams(window.location.search);
let currentWish = {
  to: params.get('to') || 'DEAR FRIEND',
  from: params.get('from') || 'RETRO 89',
  msg: params.get('msg') || 'May your Christmas glow brighter than a 1989 CRT and feel warmer than a room full of fairy lights!'
};
const hasCustomUrlWish = params.has('to') || params.has('msg') || params.has('from');

function applyWishToUI(wish, showBanner = false) {
  currentWish = { ...wish };
  crtScreen.setWish(currentWish);
  channelNumEl.textContent = '01';
  hudWishPreview.textContent = `TO ${currentWish.to.toUpperCase()} — FROM ${currentWish.from.toUpperCase()}`;

  bannerTo.textContent = `TO: ${currentWish.to.toUpperCase()}`;
  bannerMsg.textContent = currentWish.msg;
  bannerFrom.textContent = `— FROM: ${currentWish.from.toUpperCase()}`;

  inputTo.value = currentWish.to;
  inputFrom.value = currentWish.from;
  inputMsg.value = currentWish.msg;

  if (showBanner) {
    wishBanner.classList.remove('hidden');
  }
}

applyWishToUI(currentWish, false);

if (hasCustomUrlWish) {
  splashPersonalized.innerHTML = `
    <strong style="color:#ffd166;">★ SPECIAL CHRISTMAS TRANSMISSION FOR ${currentWish.to.toUpperCase()} ★</strong><br />
    From ${currentWish.from} — Press play to step inside &amp; hear the holiday synth track!
  `;
}

// --- Music Events & Retro Visualizer ---
music.onSectionChange = (sectionName) => {
  trackSectionEl.textContent = sectionName;
};

music.onPlayStateChange = (playing) => {
  btnPlayPause.textContent = playing ? '⏸ PAUSE' : '▶ PLAY';
  if (btnMobileAudio) btnMobileAudio.textContent = playing ? '⏸' : '▶';
};

const freqData = new Uint8Array(32);

function drawVisualizer() {
  const W = vizCanvas.width;
  const H = vizCanvas.height;
  vizCtx.fillStyle = '#090b12';
  vizCtx.fillRect(0, 0, W, H);

  const bars = 16;
  const barW = Math.floor(W / bars) - 2;
  for (let i = 0; i < bars; i++) {
    const val = freqData[i] / 255;
    const bh = Math.max(3, Math.floor(val * (H - 4)));
    const x = i * (barW + 2) + 2;
    const y = H - bh - 2;

    if (i < 5) vizCtx.fillStyle = '#ff3b5c';
    else if (i < 11) vizCtx.fillStyle = '#ffb347';
    else vizCtx.fillStyle = '#39e5ff';

    vizCtx.fillRect(x, y, barW, bh);
  }
}

// --- Enter Bunker Button (Starts Music & Reveals HUD) ---
enterBtn.addEventListener('click', () => {
  splashScreen.classList.add('fade-out');
  hudTop.classList.remove('hidden');
  hudBottom.classList.remove('hidden');
  if (btnMobileDrawer) btnMobileDrawer.classList.remove('hidden');

  music.start();
  btnPlayPause.textContent = '⏸ PAUSE';
  if (btnMobileAudio) btnMobileAudio.textContent = '⏸';

  if (hasCustomUrlWish) {
    wishBanner.classList.remove('hidden');
  }
});

// --- Mobile Drawer & Quick Audio Controls ---
if (btnMobileDrawer) {
  btnMobileDrawer.addEventListener('click', () => {
    const collapsed = hudBottom.classList.toggle('mobile-collapsed');
    btnMobileDrawer.textContent = collapsed ? '▲ CONTROLS' : '▼ HIDE';
    btnMobileDrawer.setAttribute('aria-expanded', String(!collapsed));
  });
}

if (btnMobileAudio) {
  btnMobileAudio.addEventListener('click', () => {
    const playing = music.toggle();
    btnPlayPause.textContent = playing ? '⏸ PAUSE' : '▶ PLAY';
    btnMobileAudio.textContent = playing ? '⏸' : '▶';
  });
}

// --- Audio Controls ---
btnPlayPause.addEventListener('click', () => {
  const playing = music.toggle();
  btnPlayPause.textContent = playing ? '⏸ PAUSE' : '▶ PLAY';
  if (!playing) trackSectionEl.textContent = 'PAUSED // TAPE HOLD';
});

volumeSlider.addEventListener('input', (e) => {
  music.setVolume(parseFloat(e.target.value));
});

// --- Camera Preset Controls ---
camButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    camButtons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    bunker.setCameraPreset(btn.dataset.cam);
  });
});

// --- TV Channel Switching (Button & 3D Click!) ---
function switchTvChannel() {
  const ch = crtScreen.nextChannel();
  channelNumEl.textContent = `0${ch}`;
}

btnChannel.addEventListener('click', switchTvChannel);

let pointerDownPos = { x: 0, y: 0 };
sceneContainer.addEventListener('pointerdown', (e) => {
  pointerDownPos = { x: e.clientX, y: e.clientY };
});
sceneContainer.addEventListener('pointerup', (e) => {
  const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
  if (dist < 6) {
    const hit = bunker.handleClick(e.clientX, e.clientY);
    if (hit === 'tv') {
      switchTvChannel();
    }
  }
});

// --- Fairy Lights Mode Toggle ---
btnLights.addEventListener('click', () => {
  const mode = bunker.cycleLightMode();
  btnLights.textContent = `✨ LIGHTS: ${mode.toUpperCase()}`;
});

// --- CRT Scanline Overlay Toggle ---
btnCrtToggle.addEventListener('click', () => {
  const isOff = crtOverlay.classList.toggle('off');
  btnCrtToggle.textContent = isOff ? 'CRT: OFF' : 'CRT: ON';
  btnCrtToggle.classList.toggle('active', !isOff);
});

// --- Wish Banner & Modal ---
closeBannerBtn.addEventListener('click', () => {
  wishBanner.classList.add('hidden');
});

btnWishModal.addEventListener('click', () => {
  copyFeedback.textContent = '';
  wishModal.classList.remove('hidden');
});

btnCloseModal.addEventListener('click', () => {
  wishModal.classList.add('hidden');
});

wishModal.addEventListener('click', (e) => {
  if (e.target === wishModal) wishModal.classList.add('hidden');
});

presetChips.forEach((chip) => {
  chip.addEventListener('click', () => {
    inputMsg.value = chip.dataset.msg;
  });
});

function readModalWish() {
  return {
    to: inputTo.value.trim() || 'DEAR FRIEND',
    from: inputFrom.value.trim() || 'RETRO 89',
    msg: inputMsg.value.trim() || 'Merry Christmas & Happy Holidays!'
  };
}

btnApplyWish.addEventListener('click', () => {
  const w = readModalWish();
  applyWishToUI(w, true);
  wishModal.classList.add('hidden');
  // Focus camera gently toward the CRT TV so they see their wish live!
  camButtons.forEach((b) => b.classList.toggle('active', b.dataset.cam === 'tv'));
  bunker.setCameraPreset('tv');
});

btnCopyLink.addEventListener('click', async () => {
  const w = readModalWish();
  applyWishToUI(w, false);
  const url = new URL(window.location.href);
  url.searchParams.set('to', w.to);
  url.searchParams.set('from', w.from);
  url.searchParams.set('msg', w.msg);

  try {
    await navigator.clipboard.writeText(url.toString());
    copyFeedback.textContent = '✓ SHAREABLE RETRO WISH LINK COPIED TO CLIPBOARD!';
  } catch {
    copyFeedback.textContent = `LINK READY: ${url.toString()}`;
  }
});

// Expose for quick debugging
window.__retroMusic = music;

// --- Main Animation Loop ---
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.getElapsedTime();

  const beatEnergy = music.getFrequencyData(freqData);
  drawVisualizer();
  bunker.update(elapsed, dt, beatEnergy);
}

animate();
