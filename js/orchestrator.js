/* ═══════════════════════════════════════════════════════════════
   orchestrator.js
   Maestro: navigation, audio sync, mode toggle, slide transitions
   ═══════════════════════════════════════════════════════════════ */

import audio from './audio-reactive.js?v=20260427h';
import {
  particles,
  triggerSlash,
  triggerInkSplash,
  pulseBassRing,
  triggerAberration,
  pushInActive,
  cameraShake,
  particleBurst,
  godRays,
  triggerShimmer,
} from './effects.js?v=20260427h';
import { applyScene, reactSceneToAudio } from './scenes.js?v=20260427h';

const stage = document.getElementById('stage');
const slides = Array.from(document.querySelectorAll('.slide'));
const TOTAL = slides.length;
let current = 0;
let mode = 'cinematic';   // or 'editorial'
let isTransitioning = false;
let started = false;

// Preload backgrounds + apply data-bg + CSS var for ::before
slides.forEach(s => {
  const url = s.dataset.bg;
  s.style.backgroundImage = `url("${url}")`;
  s.style.setProperty('--bg-img', `url("${url}")`);
});

// ═════════════════════════════════════════
// Navigation
// ═════════════════════════════════════════
function go(idx) {
  if (idx < 0 || idx >= TOTAL || idx === current || isTransitioning) return;
  isTransitioning = true;
  stage.classList.add('transitioning');

  const out = slides[current];
  const inn = slides[idx];
  const ink = document.querySelector('.ink-layer');

  if (mode === 'cinematic') {
    // ═══ CINEMATIC TRANSITION SEQUENCE (sequential, no conflicts) ═══

    // Phase 0: instant reset
    gsap.set(ink, {
      opacity: 1,
      clipPath: 'circle(0% at 50% 50%)',
      overwrite: 'auto'
    });

    // Phase 1: ink expands to cover (0.40s)
    gsap.to(ink, {
      clipPath: 'circle(140% at 50% 50%)',
      duration: 0.40,
      ease: 'power2.in',
      overwrite: 'auto',
      onComplete: () => {
        // Phase 2: at peak, swap slides AND apply scene shaders BEFORE ink retreats
        // so when the ink fades back, the scene effects are already running
        out.classList.remove('active');
        out.style.opacity = '0';
        inn.classList.add('active');
        inn.style.opacity = '1';
        current = idx;
        updateHud();
        applyScene(idx + 1);   // ← MOVED HERE so shader is active during ink fade

        // Pre-set incoming for push-in (less dark to feel snappier)
        gsap.set(inn, {
          scale: 1.06,
          filter: 'brightness(0.85) contrast(1.05) saturate(0.95)'
        });

        // Phase 3: ink retreats AND incoming pushes in (parallel, non-conflicting)
        gsap.to(ink, {
          opacity: 0,
          duration: 0.55,
          ease: 'power2.out',
          overwrite: 'auto',
          onComplete: () => {
            gsap.set(ink, { opacity: 0, clipPath: 'circle(0% at 50% 50%)' });
            isTransitioning = false;
            stage.classList.remove('transitioning');
          }
        });

        gsap.to(inn, {
          scale: 1.0,
          filter: 'brightness(1.0) contrast(1.05) saturate(1.05)',
          duration: 0.40,
          ease: 'power2.out',
          overwrite: 'auto',
          onComplete: () => {
            // Clear inline filter so CSS .active class takes over
            inn.style.removeProperty('filter');
            inn.style.removeProperty('transform');
          }
        });
      }
    });

    // FX bursts on outgoing (parallel) — ONLY at transition moment
    setTimeout(() => triggerSlash(), 60);
    setTimeout(() => triggerAberration(0.6), 80);
    // Single quick camera shake at impact (NOT during reading)
    setTimeout(() => cameraShake(0.7, 0.18), 380);
    // Lightning flurry ONLY when entering slide 4 (strategies-thunder scene)
    if (idx + 1 === 4) {
      setTimeout(() => godRays.flurry(2 + Math.floor(Math.random() * 2), 1), 90);
    }

  } else {
    // ═══ EDITORIAL TRANSITION (subtle cross-fade) ═══
    out.classList.remove('active');
    inn.classList.add('active');
    inn.style.opacity = '0';
    current = idx;
    updateHud();

    gsap.fromTo(inn,
      { opacity: 0, scale: 1.04, filter: 'brightness(0.85)' },
      {
        opacity: 1, scale: 1.0,
        filter: 'brightness(1.0) contrast(1.05) saturate(1.05)',
        duration: 0.9,
        ease: 'power2.out',
        onComplete: () => {
          isTransitioning = false;
          stage.classList.remove('transitioning');
          applyScene(idx + 1);
        }
      }
    );
    gsap.to(out, { opacity: 0, duration: 0.6, ease: 'power2.in' });
  }
}

function next() { go(current + 1); }
function prev() { go(current - 1); }
window.__nav = { next, prev, go, getCurrent: () => current, getTransitioning: () => isTransitioning };

// ═════════════════════════════════════════
// HUD
// ═════════════════════════════════════════
const hudCurrent  = document.getElementById('hudCurrent');
const hudProgress = document.getElementById('hudProgress');
const hudPrev     = document.getElementById('hudPrev');
const hudNext     = document.getElementById('hudNext');
const hudMode     = document.getElementById('hudMode');
const hudMusic    = document.getElementById('hudMusic');

const hudSlideNum = document.getElementById('hudSlideNum');
function updateHud() {
  const n = String(current + 1).padStart(2, '0');
  hudCurrent.textContent = n;
  if (hudSlideNum) hudSlideNum.textContent = n;
  hudProgress.style.width = `${((current + 1) / TOTAL) * 100}%`;
  hudPrev.disabled = current === 0;
  hudNext.disabled = current === TOTAL - 1;
}
updateHud();

hudPrev.addEventListener('click', prev);
hudNext.addEventListener('click', next);

hudMode.addEventListener('click', () => {
  mode = (mode === 'cinematic') ? 'editorial' : 'cinematic';
  stage.classList.toggle('mode-editorial', mode === 'editorial');
  hudMode.querySelector('.hud-mode-label').textContent = mode.toUpperCase();
});

hudMusic.addEventListener('click', () => {
  const muted = audio.toggleMute();
  hudMusic.classList.toggle('muted', muted);
});

// ═════════════════════════════════════════
// Keyboard navigation
// ═════════════════════════════════════════
window.addEventListener('keydown', (e) => {
  // Always allow navigation (splash visibility doesn't block keys after dismissal)
  if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
    e.preventDefault(); next();
  } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
    e.preventDefault(); prev();
  } else if (e.key === 'f' || e.key === 'F') {
    document.documentElement.requestFullscreen?.();
  } else if (e.key === 'Escape') {
    if (document.fullscreenElement) document.exitFullscreen();
  } else if (/^[1-8]$/.test(e.key)) {
    go(parseInt(e.key, 10) - 1);
  }
});

// Touch swipe
let touchStartX = 0;
window.addEventListener('touchstart', (e) => { touchStartX = e.touches[0].clientX; });
window.addEventListener('touchend', (e) => {
  if (!started) return;
  const dx = e.changedTouches[0].clientX - touchStartX;
  if (Math.abs(dx) > 60) { dx < 0 ? next() : prev(); }
});

// ═════════════════════════════════════════
// SPLASH → start audio + activate first slide
// ═════════════════════════════════════════
const splash = document.getElementById('splash');
const splashStart = document.getElementById('splashStart');

splashStart.addEventListener('click', async () => {
  splashStart.disabled = true;
  splashStart.querySelector('span').textContent = 'CARGANDO…';

  try {
    await audio.init('assets/musica.mp3');
    audio.play();

    // Audio-reactive loop · scene-aware (no shake during reading)
    audio.on(a => {
      if (mode === 'cinematic') {
        // Particle intensity (always)
        particles.setBass(a.bass);
        // Scene-specific reactions (lightning, sun rays, etc.)
        reactSceneToAudio(a);
        // Particle burst on strong energy onsets (any slide)
        if (a.energy > 0.72 && a.bass > 0.72) particleBurst(a.energy);
        // Chromatic aberration micro-flicker on bass drops (any slide)
        const ab = document.querySelector('.aberration');
        if (a.bass > 0.62) {
          ab.style.opacity = (a.bass * 0.30).toFixed(2);
        } else {
          ab.style.opacity = '0';
        }
      } else {
        // editorial: muted reactivity
        particles.setBass(a.bass * 0.5);
      }
    });

  } catch (err) {
    console.warn('Audio load failed (fallback to silent):', err);
  }

  splash.classList.add('hidden');

  // CLEAR all inline styles AND the idle-dim class so the slide reaches full brightness
  stage.classList.remove('idle-dim');
  slides[0].style.removeProperty('opacity');
  slides[0].style.removeProperty('filter');
  slides[0].style.removeProperty('transform');

  // Precargar texturas water-shader (slides 3 & 6) ANTES de que se necesiten
  // así no hay lag al transicionar a esos slides
  if (window.waterShader && window.waterShader.preload) {
    [3, 6].forEach(n => {
      const el = document.querySelector(`.slide[data-slide="${n}"]`);
      if (el && el.dataset.bg) window.waterShader.preload(el.dataset.bg);
    });
  }

  // First slide push-in + scene 1 activation
  setTimeout(() => {
    pushInActive();
    applyScene(1);  // start opening scene (gold drift + slow zoom + shimmer)
    started = true;
  }, 200);
});

// ═════════════════════════════════════════
// Subtle pre-splash idle: dim slide 1 behind splash via class
// (so we can cleanly remove it on INICIAR)
// ═════════════════════════════════════════
slides[0].classList.add('active');
stage.classList.add('idle-dim');

console.log('Foro 1 · Cinematic ready · 8 slides loaded');
