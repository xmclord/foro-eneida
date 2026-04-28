/* ═══════════════════════════════════════════════════════════════
   scenes.js
   Per-slide cinematic scene profiles.
   Each profile defines: particle mode, breath effect, audio reactivity,
   shimmer interval, and any signature element.
   ═══════════════════════════════════════════════════════════════ */

import {
  particles,
  godRays,
  sunRays,
  waterSheen,
  fire,
  triggerShimmer,
  startSlowZoom,
  stopSlowZoom,
} from './effects.js?v=20260427h';
import fireShader   from './shader-fire.js?v=20260427h';
import waterShader  from './shader-water.js?v=20260427h';
import seaShimmer   from './shader-sea-shimmer.js?v=20260427h';
import spotlights   from './shader-spotlights-v3.js?v=20260427h';
import threadLines  from './shader-thread-lines.js?v=20260427h';
import arcGlow      from './shader-arc-glow.js?v=20260427h';

/* Fuse glow removed — user feedback (didn't fit the aesthetic) */
const FUSE_ZONES = {};

/**
 * Compute the actual rectangle (in viewport pixels) where the slide image lives,
 * given that we're using `background-size: contain` with center positioning.
 * The image is 1672x941 (16:9). Returns {left, top, width, height}.
 */
function getImageRect() {
  const W = window.innerWidth, H = window.innerHeight;
  const imgRatio = 1672 / 941;
  const vpRatio = W / H;
  let imgW, imgH, left, top;
  if (vpRatio > imgRatio) {
    // viewport wider — image fills height, side bands
    imgH = H;
    imgW = H * imgRatio;
    left = (W - imgW) / 2;
    top = 0;
  } else {
    // viewport taller — image fills width, top/bottom bands
    imgW = W;
    imgH = W / imgRatio;
    left = 0;
    top = (H - imgH) / 2;
  }
  return { left, top, width: imgW, height: imgH };
}

/* ─── Spawn fuse glow overlays for current scene ─── */
let _fuseGlows = [];
function clearFuseGlows() {
  _fuseGlows.forEach(el => el.remove());
  _fuseGlows = [];
}
function spawnFuseGlows(slideNum) {
  clearFuseGlows();
  const zones = FUSE_ZONES[slideNum];
  if (!zones) return;
  const stage = document.getElementById('stage');
  const rect = getImageRect();

  zones.forEach(z => {
    const el = document.createElement('div');
    el.className = 'fuse-glow' + (z.vertical ? ' vertical' : '');
    el.style.left   = (rect.left + rect.width  * z.xPct / 100) + 'px';
    el.style.top    = (rect.top  + rect.height * z.yPct / 100) + 'px';
    el.style.width  = (rect.width  * z.wPct / 100) + 'px';
    el.style.height = (rect.height * z.hPct / 100) + 'px';
    el.style.setProperty('--fuse-delay', `${z.delay}ms`);
    stage.appendChild(el);
    _fuseGlows.push(el);
  });
}

// Re-spawn on resize
window.addEventListener('resize', () => {
  if (sceneState.current) spawnFuseGlows(sceneState.current);
});

// Scene profiles indexed by slide number (1-8)
export const SCENE_PROFILES = {
  1: {
    name: 'opening',
    particles: 'gold-drift',
    audio: {
      spotlights: true,           // theatrical overhead lights
      lightning: false, sunRays: false, hinokami: false, waterSheen: false,
    },
    shimmerEvery: null,           // shimmer removed
    slowZoom: false,
    description: 'Theatrical overhead spotlights + golden drift particles',
  },
  2: {
    name: 'reveal',
    particles: 'gold-drift',
    audio: { lightning: false, sunRays: false, hinokami: false, waterSheen: false },
    shimmerEvery: null,
    slowZoom: false,
    description: 'Subtle gold drift, no shimmer, no embers',
  },
  3: {
    name: 'water-immersive',
    particles: 'water-bubbles-dense',  // MORE bubbles
    audio: { lightning: false, sunRays: false, hinokami: false, waterSheen: false },  // no horrible waves
    shimmerEvery: null,
    slowZoom: false,
    description: 'Water breathing — DENSE ascending bubbles, no current sheen',
  },
  4: {
    name: 'strategies-thunder',
    particles: 'gold-strategy',
    audio: { lightning: true, sunRays: false, hinokami: false, waterSheen: false },
    shimmerEvery: null,
    slowZoom: false,
    description: 'Zenitsu thunder bolts on bass drops',
  },
  5: {
    name: 'banner-procession',
    particles: 'gold-procession',
    audio: { lightning: false, sunRays: false, hinokami: false, waterSheen: false },
    shimmerEvery: null,           // shimmer removed
    slowZoom: false,
    description: 'Solemn procession of golden particles, no shimmer',
  },
  6: {
    name: 'water-immersive-2',
    particles: 'water-bubbles-bottom',  // bubbles only in bottom 60% (sea zone)
    audio: { lightning: false, sunRays: false, hinokami: false, waterSheen: false },  // no waves
    shimmerEvery: null,
    slowZoom: false,
    description: 'Bubbles restricted to sea zone (bottom half), no current sheen',
  },
  7: {
    name: 'expectations-warm-rain',
    particles: 'warm-rain',
    audio: {
      threadLines: false,         // removed
      lightning: false, sunRays: false, hinokami: false, waterSheen: false,
    },
    shimmerEvery: null,
    slowZoom: false,
    description: 'Warm rain falling from sky to sea — orange/gold drops',
  },
  8: {
    name: 'closing-arc-glow',
    particles: 'golden-dust-fall',
    audio: {
      arcGlow: true,              // warm halo through the arc
      lightning: false, sunRays: false, hinokami: false,
      waterSheen: false, fire: false, seaShimmer: false,    // sea-shimmer REMOVED
    },
    shimmerEvery: null,
    slowZoom: false,
    description: 'Warm sunlight halo behind the rock arch + soft golden dust',
  },
};

// Live state of audio reactivity flags (read by orchestrator audio loop)
export const sceneState = {
  current: 1,
  audioFlags: SCENE_PROFILES[1].audio,
};

// Internal: shimmer interval handle
let _shimmerInterval = null;

/**
 * Apply a scene profile based on slide number (1-8).
 * Called by orchestrator at every slide change.
 */
export function applyScene(slideNum) {
  const profile = SCENE_PROFILES[slideNum];
  if (!profile) return;

  sceneState.current = slideNum;
  sceneState.audioFlags = profile.audio;

  // 1. Particles
  particles.setProfile(profile.particles);

  // 2. Slow zoom
  if (profile.slowZoom) startSlowZoom();
  else stopSlowZoom();

  // 3. Sun rays
  sunRays.setActive(profile.audio.sunRays);
  if (profile.audio.sunRays) sunRays.setIntensity(0.6);

  // 4. Water sheen (legacy canvas — kept off; replaced by GLSL water shader)
  waterSheen.setActive(false);

  // 4.5. Fire — Canvas 2D version OFF (replaced by GLSL fire shader on slide 8)
  fire.setActive(false);

  // 4.6. GLSL Fire shader (deprecated for slide 8, kept for future)
  fireShader.setActive(profile.audio.fire || false);

  // 4.65. GLSL Sea shimmer (deprecated for slide 8 — kept for future use)
  seaShimmer.setActive(profile.audio.seaShimmer || false);

  // 4.7. Spotlights — slide 1 (theatrical overhead lights)
  spotlights.setActive(profile.audio.spotlights || false);
  if (profile.audio.spotlights) spotlights.setIntensity(1.3);

  // 4.8. Thread lines — slide 7 (gold threads connecting numerals)
  threadLines.setActive(profile.audio.threadLines || false);

  // 4.9. Arc glow — slide 8 (warm sunlight halo through the rock arch)
  arcGlow.setActive(profile.audio.arcGlow || false);

  // 4.7. GLSL Water shader — slides 3 & 6 (water-immersive scenes)
  const isWaterScene = profile.name === 'water-immersive' || profile.name === 'water-immersive-2';
  if (isWaterScene) {
    // Load current slide image into shader
    const slideEl = document.querySelector(`.slide[data-slide="${slideNum}"]`);
    if (slideEl) {
      const url = slideEl.dataset.bg;
      waterShader.setImage(url);
    }
    waterShader.setActive(true);
  } else {
    waterShader.setActive(false);
  }

  // 5. Shimmer interval
  if (_shimmerInterval) clearInterval(_shimmerInterval);
  if (profile.shimmerEvery) {
    setTimeout(triggerShimmer, 1500);
    _shimmerInterval = setInterval(triggerShimmer, profile.shimmerEvery);
  }

  // 6. Fuse glow ("mecha encendida") on titles
  spawnFuseGlows(slideNum);

  console.log(`[scene] slide ${slideNum} → ${profile.name}`);
}

/**
 * Hook for orchestrator audio loop:
 * given current audio frame, fire scene-specific reactions.
 */
export function reactSceneToAudio(a) {
  const flags = sceneState.audioFlags;

  // Lightning only when slide 4
  if (flags.lightning) {
    godRays.reactToAudio(a.bass, a.mids);
  }

  // Sun rays intensity follows mids+highs when active
  if (flags.sunRays) {
    sunRays.setIntensity(0.45 + a.mids * 0.4 + a.highs * 0.25);
  }

  // GLSL Fire shader bass-driven
  if (flags.fire) {
    fireShader.setBass(a.bass);
  }

  // Sea shimmer bass-driven (deprecated)
  if (flags.seaShimmer) {
    seaShimmer.setBass(a.bass);
  }

  // Spotlights bass-driven (slide 1)
  if (flags.spotlights) {
    spotlights.setBass(a.bass);
  }

  // Thread lines bass-driven (slide 7)
  if (flags.threadLines) {
    threadLines.setBass(a.bass);
  }

  // Arc glow bass-driven (slide 8)
  if (flags.arcGlow) {
    arcGlow.setBass(a.bass);
  }

  // Water shader bass-driven (slides 3 & 6)
  if (sceneState.current === 3 || sceneState.current === 6) {
    waterShader.setBass(a.bass);
  }
}

window.scenes = { applyScene, reactSceneToAudio, SCENE_PROFILES, sceneState };
