/* ═══════════════════════════════════════════════════════════════
   effects.js
   Particle system + visual effects (Castillo Infinito vibe)
   - Ascending particles (water breathing style)
   - Bass-reactive bloom
   - Slash cuts triggered on transition
   ═══════════════════════════════════════════════════════════════ */

/* ═══════════════════════════════════════════════════════════════
   PARTICLE FIELD — multi-mode (gold-drift, hanafuda-embers,
   water-bubbles, hinokami-fire, sparkle, procession)
   ═══════════════════════════════════════════════════════════════ */

const PARTICLE_PROFILES = {
  // Slide 1 portada — drift dorado lento ascendente
  'gold-drift': {
    count: 70,
    hue: [40, 55], sat: [60, 85], lig: [65, 80],
    vy: [-0.3, -1.0], vx: [-0.15, 0.15],
    size: [0.6, 2.0],
    life: [220, 480],
    drift: 0.008,
    glow: 8, bassMult: 0.4,
  },
  // Slide 2 — Hanafuda embers (Tanjiro warm sparks)
  'hanafuda-embers': {
    count: 55,
    hue: [12, 35], sat: [70, 90], lig: [55, 75],
    vy: [-0.2, -0.8], vx: [-0.2, 0.2],
    size: [0.8, 2.4],
    life: [180, 360],
    drift: 0.015,
    glow: 14, bassMult: 0.6,
    flicker: true,  // amber sparks pulse
  },
  // Slides 3 & 6 — water bubbles ascending
  'water-bubbles': {
    count: 80,
    hue: [185, 210], sat: [40, 65], lig: [70, 90],
    vy: [-0.5, -1.4], vx: [-0.1, 0.1],
    size: [0.5, 3.0],
    life: [240, 520],
    drift: 0.022,
    glow: 6, bassMult: 0.3,
    bubble: true,
  },
  // Slide 3 — DENSE bubbles (más cantidad)
  'water-bubbles-dense': {
    count: 180,                       // 2.25× más
    hue: [180, 210], sat: [45, 75], lig: [70, 92],
    vy: [-0.5, -1.6], vx: [-0.15, 0.15],
    size: [0.4, 3.4],
    life: [220, 540],
    drift: 0.025,
    glow: 8, bassMult: 0.4,
    bubble: true,
  },
  // Slide 6 — bubbles ONLY in bottom 55% (sea zone)
  'water-bubbles-bottom': {
    count: 130,
    hue: [180, 210], sat: [45, 75], lig: [70, 92],
    vy: [-0.4, -1.4], vx: [-0.15, 0.15],
    size: [0.4, 3.0],
    life: [200, 480],
    drift: 0.024,
    glow: 8, bassMult: 0.4,
    bubble: true,
    spawnZone: 'sea-bottom',          // restrict to bottom 55%
  },
  // Slide 4 — strategy gold sparks (subtle, lightning is the star here)
  'gold-strategy': {
    count: 40,
    hue: [42, 55], sat: [55, 80], lig: [60, 78],
    vy: [-0.4, -1.0], vx: [-0.3, 0.3],
    size: [0.5, 1.6],
    life: [180, 320],
    drift: 0.008,
    glow: 6, bassMult: 0.4,
  },
  // Slide 5 — procession gold rising (ordered ascent)
  'gold-procession': {
    count: 80,
    hue: [42, 52], sat: [70, 90], lig: [70, 85],
    vy: [-0.6, -1.2], vx: [-0.05, 0.05],  // very narrow horizontal drift
    size: [0.7, 2.0],
    life: [200, 380],
    drift: 0.004,  // subtle drift
    glow: 12, bassMult: 0.35,
  },
  // Slide 7 — sparkle (tiny twinkles)
  'gold-sparkle': {
    count: 95,
    hue: [40, 60], sat: [70, 95], lig: [75, 92],
    vy: [-0.1, -0.5], vx: [-0.15, 0.15],
    size: [0.4, 1.4],
    life: [60, 180],  // short life — twinkle
    drift: 0.020,
    glow: 16, bassMult: 0.5,
    flicker: true,
  },
  // Slide 8 — Hinokami fire (Tanjiro Sun Breathing)
  'fire-hinokami': {
    count: 110,
    hue: [10, 45], sat: [75, 95], lig: [55, 80],
    vy: [-0.8, -2.2], vx: [-0.4, 0.4],
    size: [0.8, 3.2],
    life: [120, 280],
    drift: 0.030,
    glow: 22, bassMult: 0.85,
    flicker: true,
    flame: true,
  },
  // Slide 8 — INTENSE flames (deprecated)
  'fire-hinokami-intense': {
    count: 200,
    hue: [5, 50], sat: [85, 100], lig: [55, 85],
    vy: [-1.0, -3.0], vx: [-0.6, 0.6],
    size: [1.0, 4.5],
    life: [80, 240],
    drift: 0.045,
    glow: 30, bassMult: 1.2,
    flicker: true,
    flame: true,
    spawnZone: 'fire-bottom',
  },
  // Slide 8 (NEW) — Golden dust descending (closing magic)
  'golden-dust-fall': {
    count: 160,
    hue: [42, 56], sat: [70, 95], lig: [72, 92],
    vy: [0.25, 0.95],
    vx: [-0.18, 0.18],
    size: [0.7, 2.6],
    life: [320, 620],
    drift: 0.018,
    glow: 16, bassMult: 0.45,
    flicker: true,
    spawnZone: 'top-edge',
  },
  // Slide 7 (NEW) — Warm rain descending from sky to sea
  'warm-rain': {
    count: 220,
    hue: [22, 48],                    // warm orange-gold
    sat: [75, 95],
    lig: [70, 92],
    vy: [1.6, 3.6],                   // FALL FAST
    vx: [-0.05, 0.05],                // mostly straight
    size: [0.5, 1.6],
    life: [120, 280],
    drift: 0.005,                     // very subtle wind
    glow: 12, bassMult: 0.35,
    flicker: false,
    raindrop: true,                   // vertical streak shape
    spawnZone: 'top-edge',
  },
};

class ParticleField {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.profileName = 'gold-drift';
    this.profile = PARTICLE_PROFILES[this.profileName];
    this.bassIntensity = 0;
    this._resize();
    window.addEventListener('resize', () => this._resize());
    this._spawn();
  }

  _resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width  = window.innerWidth  * dpr;
    this.canvas.height = window.innerHeight * dpr;
    this.canvas.style.width  = window.innerWidth  + 'px';
    this.canvas.style.height = window.innerHeight + 'px';
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.scale(dpr, dpr);
    this.W = window.innerWidth;
    this.H = window.innerHeight;
  }

  _rand([a, b]) { return a + Math.random() * (b - a); }

  _spawn() {
    this.particles = [];
    const p = this.profile;
    for (let i = 0; i < p.count; i++) {
      this.particles.push(this._make(true));
    }
  }

  _make(initial = false) {
    const p = this.profile;
    // Spawn zone restrictions
    let spawnY;
    if (p.spawnZone === 'sea-bottom') {
      // Restrict to bottom 55% (sea zone in slide 6)
      const seaTop = this.H * 0.45;
      spawnY = initial
        ? seaTop + Math.random() * (this.H - seaTop)
        : this.H + 20;
    } else if (p.spawnZone === 'fire-bottom') {
      // Spawn from bottom 30% edge (rising fire — deprecated)
      spawnY = this.H - 30 + Math.random() * 60;
    } else if (p.spawnZone === 'top-edge') {
      // Spawn from top edge (descending gold dust)
      spawnY = initial
        ? Math.random() * this.H
        : -20 - Math.random() * 40;
    } else {
      spawnY = initial ? Math.random() * this.H : this.H + 20;
    }

    return {
      x: Math.random() * this.W,
      y: spawnY,
      vx: this._rand(p.vx),
      vy: this._rand(p.vy),
      size: this._rand(p.size),
      life: 0,
      maxLife: this._rand(p.life),
      hue: this._rand(p.hue),
      sat: this._rand(p.sat),
      lig: this._rand(p.lig),
      drift: Math.random() * Math.PI * 2,
      driftSpeed: p.drift * (0.5 + Math.random() * 1.5),
      flicker: p.flicker,
      bubble: p.bubble,
      flame: p.flame,
      spawnZone: p.spawnZone,
    };
  }

  setProfile(name) {
    if (!PARTICLE_PROFILES[name] || name === this.profileName) return;
    this.profileName = name;
    this.profile = PARTICLE_PROFILES[name];
    // Gradually replace particles (organic transition)
    const target = this.profile.count;
    if (this.particles.length > target) {
      this.particles.length = target;
    } else {
      while (this.particles.length < target) this.particles.push(this._make(true));
    }
    // Re-roll each particle to new profile (keep some so it feels continuous)
    this.particles.forEach(p => Object.assign(p, this._make(true)));
  }

  // Backwards-compat: old code calls setMood(slideMood)
  setMood(mood) {
    const map = {
      opening: 'gold-drift',
      reveal: 'hanafuda-embers',
      immersive: 'water-bubbles',
      strategies: 'gold-strategy',
      banner: 'gold-procession',
      closing: 'fire-hinokami',
    };
    this.setProfile(map[mood] || 'gold-drift');
  }

  setBass(b) { this.bassIntensity = b; }

  step() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.W, this.H);

    const profile = this.profile;
    const glow = profile.glow + this.bassIntensity * profile.glow * 1.0;

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.life++;

      // Drift
      p.drift += p.driftSpeed;
      const dx = Math.sin(p.drift) * (p.bubble ? 1.2 : 0.4);
      p.x += p.vx + dx;
      p.y += p.vy * (1 + this.bassIntensity * profile.bassMult);

      // For sea-bottom zone, also kill if particle goes above the sea zone
      const aboveSeaZone = (p.spawnZone === 'sea-bottom' && p.y < this.H * 0.42);
      // For top-edge spawn (falling), kill when reach bottom
      const belowFloor = (p.spawnZone === 'top-edge' && p.y > this.H + 20);

      // Reset if off-screen / dead / out of zone
      if (p.y < -30 || aboveSeaZone || belowFloor ||
          p.x < -30 || p.x > this.W + 30 || p.life > p.maxLife) {
        if (p._burst) { this.particles.splice(i, 1); i--; continue; }
        Object.assign(p, this._make(false));
        continue;
      }

      // Fade in/out
      const t = p.life / p.maxLife;
      let fade = t < 0.15 ? t / 0.15 : (t > 0.7 ? 1 - (t - 0.7) / 0.3 : 1);
      // Flicker (amber/sparkle)
      if (p.flicker) fade *= (0.7 + Math.sin(p.life * 0.12) * 0.3);

      const alpha = 0.55 * fade;
      const sizeNow = p.size * (1 + this.bassIntensity * 0.4);

      // Bloom
      ctx.shadowBlur = glow;
      ctx.shadowColor = `hsla(${p.hue}, ${p.sat}%, ${p.lig}%, ${alpha * 0.8})`;

      // Bubble (hollow ring)
      if (p.bubble && sizeNow > 1.4) {
        ctx.strokeStyle = `hsla(${p.hue}, ${p.sat}%, ${p.lig + 10}%, ${alpha})`;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, sizeNow, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.raindrop) {
        // Warm rain: vertical gradient streak with bright tip
        const len = sizeNow * 7;
        const grad = ctx.createLinearGradient(p.x, p.y - len, p.x, p.y);
        grad.addColorStop(0,    `hsla(${p.hue}, ${p.sat}%, ${p.lig}%, 0)`);
        grad.addColorStop(0.7,  `hsla(${p.hue}, ${p.sat}%, ${p.lig}%, ${alpha * 0.6})`);
        grad.addColorStop(1,    `hsla(${p.hue}, ${p.sat}%, ${Math.min(95, p.lig + 8)}%, ${alpha})`);
        ctx.fillStyle = grad;
        ctx.fillRect(p.x - sizeNow * 0.35, p.y - len, sizeNow * 0.7, len);
        // Bright dot at tip
        ctx.fillStyle = `hsla(${p.hue}, ${p.sat}%, 92%, ${alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, sizeNow * 0.55, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.flame) {
        // Vertical smear (taller ellipse)
        ctx.fillStyle = `hsla(${p.hue}, ${p.sat}%, ${p.lig}%, ${alpha})`;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, sizeNow * 0.7, sizeNow * 1.8, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = `hsla(${p.hue}, ${p.sat}%, ${p.lig}%, ${alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, sizeNow, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.shadowBlur = 0;
  }
}

/* ═══════════════════════════════════════════════════════════════
   FX: Slash cuts
   ═══════════════════════════════════════════════════════════════ */
function triggerSlash() {
  const slashes = document.querySelectorAll('.slash');
  slashes.forEach((s, i) => {
    gsap.set(s, { x: '-120%', scaleY: 0, opacity: 0 });
    gsap.timeline()
      .to(s, { duration: 0.05, opacity: 1, scaleY: 1, ease: 'none', delay: i * 0.08 })
      .to(s, { duration: 0.42, x: '120%', ease: 'power3.in' }, '<')
      .to(s, { duration: 0.18, opacity: 0, scaleY: 0, ease: 'power2.out' }, '-=0.1');
  });
}

/* ═══════════════════════════════════════════════════════════════
   FX: Ink splash transition (sumi-e)
   ═══════════════════════════════════════════════════════════════ */
function triggerInkSplash() {
  const ink = document.querySelector('.ink-layer');
  return new Promise((resolve) => {
    gsap.set(ink, { opacity: 0, clipPath: 'circle(0% at 50% 50%)' });
    gsap.timeline({ onComplete: resolve })
      .to(ink, { duration: 0.0, opacity: 1 })
      .to(ink, {
        duration: 0.6,
        clipPath: 'circle(120% at 50% 50%)',
        ease: 'power2.in'
      })
      .add('mid')
      .to(ink, { duration: 0.5, opacity: 0, ease: 'power2.out' }, '+=0.05');
  });
}

/* ═══════════════════════════════════════════════════════════════
   FX: Bass ring pulse (synced to audio)
   ═══════════════════════════════════════════════════════════════ */
function pulseBassRing(intensity) {
  const ring = document.querySelector('.bass-ring');
  if (!ring) return;
  const scale = 0.85 + intensity * 0.35;
  const opacity = intensity * 0.55;
  ring.style.transform = `translate(-50%, -50%) scale(${scale})`;
  ring.style.opacity = opacity.toFixed(2);
}

/* ═══════════════════════════════════════════════════════════════
   FX: Chromatic aberration on transitions
   ═══════════════════════════════════════════════════════════════ */
function triggerAberration(duration = 0.6) {
  const ab = document.querySelector('.aberration');
  gsap.timeline()
    .to(ab, { duration: duration * 0.4, opacity: 1, ease: 'power2.in' })
    .to(ab, { duration: duration * 0.6, opacity: 0, ease: 'power2.out' });
}

/* ═══════════════════════════════════════════════════════════════
   FX: Camera push-in (slide-level scale + filter punch)
   ═══════════════════════════════════════════════════════════════ */
function pushInActive() {
  const slide = document.querySelector('.slide.active');
  if (!slide) return;
  gsap.fromTo(slide,
    { scale: 1.06, filter: 'brightness(0.82) contrast(1.05) saturate(0.95)' },
    {
      scale: 1.0,
      filter: 'brightness(1.0) contrast(1.05) saturate(1.05)',
      duration: 0.55,
      ease: 'power2.out',
      onComplete: () => {
        slide.style.removeProperty('filter');
        slide.style.removeProperty('transform');
      }
    }
  );
}

/* ═══════════════════════════════════════════════════════════════
   FX: Camera shake — ONLY for transition impacts (not continuous)
   ═══════════════════════════════════════════════════════════════ */
function cameraShake(intensity = 0.8, duration = 0.25) {
  const stage = document.getElementById('stage');
  if (!stage) return;
  const amp = intensity * 7;
  const tl = gsap.timeline({
    onComplete: () => { stage.style.transform = ''; }
  });
  // 6 quick jitters
  for (let i = 0; i < 6; i++) {
    tl.to(stage, {
      x: (Math.random() - 0.5) * amp * (1 - i/6),
      y: (Math.random() - 0.5) * amp * (1 - i/6),
      duration: duration / 6,
      ease: 'none'
    });
  }
  tl.to(stage, { x: 0, y: 0, duration: 0.08, ease: 'power2.out' });
}

/* ═══════════════════════════════════════════════════════════════
   FX: Particle burst (radial explosion on onset/beat)
   ═══════════════════════════════════════════════════════════════ */
let _lastBurst = 0;
function particleBurst(intensity) {
  const now = performance.now();
  if (now - _lastBurst < 320) return; // throttle
  if (intensity < 0.78) return;
  _lastBurst = now;

  const W = window.innerWidth, H = window.innerHeight;
  const cx = W * 0.5, cy = H * 0.5;
  // Inject 16 fast particles diverging from center
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2 + Math.random() * 0.3;
    const speed = 8 + Math.random() * 6;
    particles.particles.push({
      x: cx, y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 1.4 + Math.random() * 1.6,
      life: 0,
      maxLife: 60 + Math.random() * 30,
      hue: 40 + Math.random() * 25,
      sat: 80,
      lig: 75,
      drift: 0,
      driftSpeed: 0,
      _burst: true,
    });
  }
}

/* ═══════════════════════════════════════════════════════════════
   FX: Lightning bolts (Zenitsu Thunder Breathing style)
   - Episodic, organic zigzag with branches
   - Triggered on bass spikes / climaxes
   - Random position/angle each time
   ═══════════════════════════════════════════════════════════════ */

// Generate a natural lightning path between two points using midpoint displacement
function _genBolt(x1, y1, x2, y2, displaceFactor, iters = 5) {
  let segments = [{x: x1, y: y1}, {x: x2, y: y2}];
  let disp = displaceFactor;
  for (let iter = 0; iter < iters; iter++) {
    const newSegs = [segments[0]];
    for (let i = 0; i < segments.length - 1; i++) {
      const a = segments[i], b = segments[i+1];
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const dx = b.x - a.x, dy = b.y - a.y;
      const len = Math.sqrt(dx*dx + dy*dy) || 1;
      const nx = -dy / len, ny = dx / len;
      const offset = (Math.random() - 0.5) * disp;
      newSegs.push({x: mx + nx * offset, y: my + ny * offset});
      newSegs.push(b);
    }
    segments = newSegs;
    disp *= 0.55;
  }
  return segments;
}

class LightningBolt {
  constructor(x1, y1, x2, y2, options = {}) {
    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.sqrt(dx*dx + dy*dy);
    this.segments = _genBolt(x1, y1, x2, y2, len * 0.20, 6);
    this.life = 0;
    this.maxLife = options.maxLife || (220 + Math.random() * 140);
    this.coreWidth = options.coreWidth || (1.6 + Math.random() * 1.0);
    this.dead = false;

    // Random branches
    this.branches = [];
    if (options.canBranch !== false && Math.random() < 0.85) {
      const nBranches = 1 + Math.floor(Math.random() * 3);
      for (let i = 0; i < nBranches; i++) {
        const idx = 1 + Math.floor(Math.random() * (this.segments.length - 2));
        const root = this.segments[idx];
        const angle = Math.atan2(dy, dx) + (Math.random() - 0.5) * 1.4;
        const branchLen = len * (0.18 + Math.random() * 0.26);
        const ex = root.x + Math.cos(angle) * branchLen;
        const ey = root.y + Math.sin(angle) * branchLen;
        this.branches.push(new LightningBolt(root.x, root.y, ex, ey, {
          canBranch: false,
          coreWidth: this.coreWidth * 0.5,
          maxLife: this.maxLife * 0.65,
        }));
      }
    }
  }

  draw(ctx, parentAlpha = 1) {
    if (this.dead) return;
    const t = this.life / this.maxLife;
    if (t >= 1) { this.dead = true; return; }

    // Sharp peak at start, fade out
    const alpha = parentAlpha * Math.pow(1 - t, 1.6);

    // Outer glow halo
    ctx.shadowColor = `rgba(255, 215, 110, ${alpha * 0.95})`;
    ctx.shadowBlur = 28 + alpha * 30;
    ctx.strokeStyle = `rgba(255, 230, 150, ${alpha * 0.65})`;
    ctx.lineWidth = this.coreWidth + 4;
    ctx.beginPath();
    ctx.moveTo(this.segments[0].x, this.segments[0].y);
    for (let i = 1; i < this.segments.length; i++) {
      ctx.lineTo(this.segments[i].x, this.segments[i].y);
    }
    ctx.stroke();

    // Bright core (white-hot)
    ctx.shadowBlur = 12 + alpha * 18;
    ctx.strokeStyle = `rgba(255, 252, 230, ${alpha})`;
    ctx.lineWidth = this.coreWidth;
    ctx.beginPath();
    ctx.moveTo(this.segments[0].x, this.segments[0].y);
    for (let i = 1; i < this.segments.length; i++) {
      ctx.lineTo(this.segments[i].x, this.segments[i].y);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Branches
    for (const b of this.branches) b.draw(ctx, alpha * 0.85);

    this.life += 16; // ~60fps step
  }
}

class LightningSystem {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.bolts = [];
    this.lastTrigger = 0;
    this._resize();
    window.addEventListener('resize', () => this._resize());
  }
  _resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width  = window.innerWidth  * dpr;
    this.canvas.height = window.innerHeight * dpr;
    this.canvas.style.width  = window.innerWidth  + 'px';
    this.canvas.style.height = window.innerHeight + 'px';
    this.ctx.setTransform(1, 0, 0, 1, 0, 0); // reset
    this.ctx.scale(dpr, dpr);
    this.W = window.innerWidth; this.H = window.innerHeight;
  }
  // Trigger a strike from random edge to random target inside
  strike(intensity = 1) {
    const W = this.W, H = this.H;
    // Random entry point on top/sides
    const edge = Math.random();
    let x1, y1;
    if (edge < 0.5) {
      // from top
      x1 = W * (0.1 + Math.random() * 0.8);
      y1 = -30;
    } else if (edge < 0.75) {
      // from left
      x1 = -30;
      y1 = H * (0.1 + Math.random() * 0.7);
    } else {
      // from right
      x1 = W + 30;
      y1 = H * (0.1 + Math.random() * 0.7);
    }
    // Random end point (bias toward center for visibility)
    const x2 = W * (0.25 + Math.random() * 0.5);
    const y2 = H * (0.35 + Math.random() * 0.45);
    this.bolts.push(new LightningBolt(x1, y1, x2, y2, {
      maxLife: 200 + intensity * 200,
      coreWidth: 1.4 + intensity * 1.6,
    }));
  }
  // Multiple strikes for a climax (Zenitsu's signature flurry)
  flurry(count = 3, intensity = 1) {
    for (let i = 0; i < count; i++) {
      setTimeout(() => this.strike(intensity), i * 80 + Math.random() * 50);
    }
  }
  // Triggered by audio analyser
  reactToBass(bass, mids) {
    const now = performance.now();
    // Throttle: minimum 280ms between triggers
    if (now - this.lastTrigger < 280) return;
    if (bass > 0.78) {
      this.lastTrigger = now;
      // Big climax → flurry
      if (bass > 0.88) this.flurry(2 + Math.floor(Math.random() * 2), bass);
      else this.strike(bass);
    } else if (bass > 0.55 && mids > 0.55 && Math.random() < 0.06) {
      // Occasional ambient strike
      this.lastTrigger = now;
      this.strike(0.6);
    }
  }
  step() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.W, this.H);
    if (this.bolts.length === 0) return;
    ctx.globalCompositeOperation = 'screen';
    for (const bolt of this.bolts) bolt.draw(ctx);
    ctx.globalCompositeOperation = 'source-over';
    this.bolts = this.bolts.filter(b => !b.dead);
  }
}

const fxCanvas = document.getElementById('fx-canvas');
const lightning = new LightningSystem(fxCanvas);
function lightningLoop() {
  lightning.step();
  requestAnimationFrame(lightningLoop);
}
lightningLoop();

// Backwards-compat shim: keep `godRays` name exported, but it's now a no-op + exposes lightning
const godRays = {
  setIntensity: () => {}, // no-op (continuous rays removed)
  reactToAudio: (bass, mids) => lightning.reactToBass(bass, mids),
  flurry: (n, i) => lightning.flurry(n, i),
  strike: (i) => lightning.strike(i),
};

/* ═══════════════════════════════════════════════════════════════
   Init particle canvas
   ═══════════════════════════════════════════════════════════════ */
const particleCanvas = document.getElementById('particle-canvas');
const particles = new ParticleField(particleCanvas);

function loop() {
  particles.step();
  requestAnimationFrame(loop);
}
loop();

/* ═══════════════════════════════════════════════════════════════
   FX: Hinokami Kagura — Sun rays radial (slide 8 closing)
   Radial god-rays emerging from a center point, pulsing with audio
   ═══════════════════════════════════════════════════════════════ */
class SunRays {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.intensity = 0;
    this.targetIntensity = 0;
    this.rotation = 0;
    this.cx = 0; this.cy = 0;
    this.active = false;
    this._resize();
    window.addEventListener('resize', () => this._resize());
  }
  _resize() {
    this.W = window.innerWidth; this.H = window.innerHeight;
    this.cx = this.W * 0.5;
    this.cy = this.H * 0.55;
  }
  setActive(on) { this.active = on; }
  setIntensity(i) { this.targetIntensity = Math.max(0, Math.min(1, i)); }
  step() {
    if (!this.active) {
      this.intensity *= 0.94;
      if (this.intensity < 0.02) return;
    } else {
      this.intensity += (this.targetIntensity - this.intensity) * 0.05;
    }
    if (this.intensity < 0.02) return;

    const ctx = this.ctx;
    this.rotation += 0.0015;
    const rays = 24;
    const baseAlpha = this.intensity * 0.28;
    const maxR = Math.sqrt(this.W * this.W + this.H * this.H);
    ctx.globalCompositeOperation = 'screen';

    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * Math.PI * 2 + this.rotation;
      const x1 = this.cx + Math.cos(a) * 30;
      const y1 = this.cy + Math.sin(a) * 30;
      const x2 = this.cx + Math.cos(a) * maxR;
      const y2 = this.cy + Math.sin(a) * maxR;
      const grad = ctx.createLinearGradient(x1, y1, x2, y2);
      // sun warm: deep orange → amber → transparent
      grad.addColorStop(0,    `rgba(255, 195, 90, ${baseAlpha})`);
      grad.addColorStop(0.4,  `rgba(255, 175, 70, ${baseAlpha * 0.55})`);
      grad.addColorStop(1,    'rgba(255, 175, 70, 0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 14 + Math.sin(i * 1.7) * 6;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    // Central halo glow
    const halo = ctx.createRadialGradient(this.cx, this.cy, 0, this.cx, this.cy, 240);
    halo.addColorStop(0, `rgba(255, 220, 130, ${baseAlpha * 0.7})`);
    halo.addColorStop(1, 'rgba(255, 220, 130, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(this.cx - 240, this.cy - 240, 480, 480);
    ctx.globalCompositeOperation = 'source-over';
  }
}

/* ═══════════════════════════════════════════════════════════════
   FX: Water Sheen — horizontal sinusoidal sweep (slides 3 & 6)
   ═══════════════════════════════════════════════════════════════ */
class WaterSheen {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.active = false;
    this.t = 0;
    this._resize();
    window.addEventListener('resize', () => this._resize());
  }
  _resize() { this.W = window.innerWidth; this.H = window.innerHeight; }
  setActive(on) { this.active = on; }
  step() {
    if (!this.active) return;
    this.t += 0.012;
    const ctx = this.ctx;
    ctx.globalCompositeOperation = 'screen';

    // 3 horizontal sinusoidal "current lines" drifting upward slowly
    for (let line = 0; line < 3; line++) {
      const yBase = this.H * (0.25 + line * 0.25);
      const yOff = Math.sin(this.t + line * 1.7) * 30;
      ctx.beginPath();
      ctx.moveTo(0, yBase + yOff);
      const steps = 60;
      for (let s = 0; s <= steps; s++) {
        const x = (s / steps) * this.W;
        const y = yBase + yOff + Math.sin(s * 0.5 + this.t * 2 + line) * 22;
        ctx.lineTo(x, y);
      }
      const grad = ctx.createLinearGradient(0, yBase, this.W, yBase);
      grad.addColorStop(0,   'rgba(160, 220, 255, 0)');
      grad.addColorStop(0.5, 'rgba(180, 230, 255, 0.18)');
      grad.addColorStop(1,   'rgba(160, 220, 255, 0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2 + Math.sin(this.t + line) * 1;
      ctx.shadowColor = 'rgba(180, 230, 255, 0.5)';
      ctx.shadowBlur = 16;
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    ctx.globalCompositeOperation = 'source-over';
  }
}

/* ═══════════════════════════════════════════════════════════════
   FX: Real Fire System (slide 8)
   - Spawns flame blobs from bottom edge
   - Each flame is a radial gradient: white-hot core → yellow → orange → deep red
   - Flames rise, narrow as they age, fade out
   - Sparks fly off occasionally
   ═══════════════════════════════════════════════════════════════ */
class FireSystem {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.flames = [];
    this.sparks = [];
    this.active = false;
    this.bass = 0;
    this._resize();
    window.addEventListener('resize', () => this._resize());
  }
  _resize() { this.W = window.innerWidth; this.H = window.innerHeight; }
  setActive(on) {
    this.active = on;
    if (!on) { this.flames = []; this.sparks = []; }
  }
  setBass(b) { this.bass = b; }

  _spawnFlame() {
    // Spawn from a wide horizontal strip near the bottom
    const x = Math.random() * this.W;
    const y = this.H - 10 + Math.random() * 20;
    this.flames.push({
      x, y,
      vx: (Math.random() - 0.5) * 1.2,
      vy: -2.6 - Math.random() * 3.4 - this.bass * 1.5,
      size: 32 + Math.random() * 50,
      life: 0,
      maxLife: 70 + Math.random() * 50,
      wobble: Math.random() * Math.PI * 2,
      wobbleSpeed: 0.06 + Math.random() * 0.08,
    });
  }
  _spawnSpark() {
    const x = Math.random() * this.W;
    const y = this.H - 10;
    this.sparks.push({
      x, y,
      vx: (Math.random() - 0.5) * 3,
      vy: -3 - Math.random() * 4,
      size: 1 + Math.random() * 2,
      life: 0,
      maxLife: 30 + Math.random() * 40,
    });
  }

  step() {
    if (!this.active) return;
    const ctx = this.ctx;

    // Spawn rate scaled with bass
    const baseSpawn = 4;
    const spawnsThisFrame = baseSpawn + Math.floor(this.bass * 6);
    for (let i = 0; i < spawnsThisFrame; i++) this._spawnFlame();
    if (Math.random() < 0.4 + this.bass * 0.4) this._spawnSpark();

    // Use additive blending — flames combine into bright heat
    ctx.globalCompositeOperation = 'lighter';

    // ─── FLAMES ───
    for (let i = this.flames.length - 1; i >= 0; i--) {
      const p = this.flames[i];
      p.life++;
      if (p.life >= p.maxLife) { this.flames.splice(i, 1); continue; }

      const t = p.life / p.maxLife;

      // Movement
      p.wobble += p.wobbleSpeed;
      p.x += p.vx + Math.sin(p.wobble) * 0.6;
      p.y += p.vy * (1 - t * 0.3);
      p.vy *= 0.985;
      p.vx *= 0.96;

      // Size: shrinks as the flame rises (real flame physics)
      const sizeNow = p.size * (1 - t * 0.55);
      if (sizeNow < 4) continue;

      // Height fraction (0 = bottom, 1 = up high)
      const heightFrac = Math.max(0, Math.min(1, (this.H - p.y) / (this.H * 0.75)));

      // Color shift: red at base → orange → yellow → white
      // Hue: 0 (red) → 50 (yellow). Lightness: 50 → 80
      const hue = 4 + heightFrac * 46;
      const sat = 95 - heightFrac * 15;
      const lig = 50 + heightFrac * 30;

      // Alpha fades in/out
      let alpha;
      if (t < 0.15) alpha = t / 0.15;
      else if (t > 0.65) alpha = 1 - (t - 0.65) / 0.35;
      else alpha = 1;
      alpha *= 0.55;

      // Radial gradient — bright core, soft edges
      const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, sizeNow);
      grad.addColorStop(0,    `hsla(${hue + 25}, 100%, ${Math.min(95, lig + 25)}%, ${alpha})`);
      grad.addColorStop(0.25, `hsla(${hue + 10}, 100%, ${lig + 10}%, ${alpha * 0.85})`);
      grad.addColorStop(0.55, `hsla(${hue}, ${sat}%, ${lig}%, ${alpha * 0.6})`);
      grad.addColorStop(1,    `hsla(${hue - 4}, ${sat}%, ${Math.max(20, lig - 30)}%, 0)`);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, sizeNow, 0, Math.PI * 2);
      ctx.fill();
    }

    // ─── SPARKS ───
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life++;
      if (s.life >= s.maxLife) { this.sparks.splice(i, 1); continue; }

      const t = s.life / s.maxLife;
      s.x += s.vx;
      s.y += s.vy;
      s.vy += 0.08; // slight gravity

      const alpha = (1 - t) * 0.95;
      ctx.shadowBlur = 12;
      ctx.shadowColor = `hsla(45, 100%, 70%, ${alpha})`;
      ctx.fillStyle = `hsla(45, 100%, 80%, ${alpha})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
    ctx.globalCompositeOperation = 'source-over';
  }
}

const sunRays = new SunRays(fxCanvas);
const waterSheen = new WaterSheen(fxCanvas);
const fire = new FireSystem(fxCanvas);
function effectsLoop() {
  sunRays.step();
  waterSheen.step();
  fire.step();
  requestAnimationFrame(effectsLoop);
}
effectsLoop();

/* ═══════════════════════════════════════════════════════════════
   FX: Shimmer sweep — diagonal gold shine across screen
   Triggers periodically on configured slides
   ═══════════════════════════════════════════════════════════════ */
function triggerShimmer() {
  let layer = document.querySelector('.shimmer-layer');
  if (!layer) {
    layer = document.createElement('div');
    layer.className = 'shimmer-layer';
    document.getElementById('stage').appendChild(layer);
  }
  gsap.fromTo(layer,
    { opacity: 0, x: '-110vw' },
    { opacity: 1, x: '110vw', duration: 1.6, ease: 'power2.inOut',
      onComplete: () => gsap.to(layer, { opacity: 0, duration: 0.2 })
    }
  );
}

/* ═══════════════════════════════════════════════════════════════
   FX: Slow zoom-in (continuous, slide-level)
   ═══════════════════════════════════════════════════════════════ */
let _slowZoomTween = null;
function startSlowZoom() {
  const slide = document.querySelector('.slide.active');
  if (!slide) return;
  if (_slowZoomTween) _slowZoomTween.kill();
  _slowZoomTween = gsap.fromTo(slide,
    { scale: 1.0 },
    { scale: 1.05, duration: 8, ease: 'sine.inOut' }
  );
}
function stopSlowZoom() {
  if (_slowZoomTween) { _slowZoomTween.kill(); _slowZoomTween = null; }
}

/* ═══════════════════════════════════════════════════════════════
   FX: Parallax on mouse move (subtle, no shake)
   ═══════════════════════════════════════════════════════════════ */
function enableParallax() {
  let raf = null;
  let tx = 0, ty = 0, cx = 0, cy = 0;
  document.addEventListener('mousemove', (e) => {
    tx = (e.clientX / window.innerWidth - 0.5) * 14;  // ±7px max
    ty = (e.clientY / window.innerHeight - 0.5) * 10;
    if (!raf) raf = requestAnimationFrame(loop);
  });
  function loop() {
    cx += (tx - cx) * 0.06;
    cy += (ty - cy) * 0.06;
    const slide = document.querySelector('.slide.active');
    if (slide) {
      slide.style.setProperty('--parallax-x', `${cx.toFixed(2)}px`);
      slide.style.setProperty('--parallax-y', `${cy.toFixed(2)}px`);
    }
    if (Math.abs(cx - tx) > 0.05 || Math.abs(cy - ty) > 0.05) {
      raf = requestAnimationFrame(loop);
    } else {
      raf = null;
    }
  }
}
enableParallax();

window.fx = {
  particles,
  triggerSlash,
  triggerInkSplash,
  pulseBassRing,
  triggerAberration,
  pushInActive,
  cameraShake,
  particleBurst,
  godRays,
  lightning,
  sunRays,
  waterSheen,
  fire,
  triggerShimmer,
  startSlowZoom,
  stopSlowZoom,
};

export {
  particles,
  triggerSlash,
  triggerInkSplash,
  pulseBassRing,
  triggerAberration,
  pushInActive,
  cameraShake,
  particleBurst,
  godRays,
  lightning,
  sunRays,
  waterSheen,
  fire,
  triggerShimmer,
  startSlowZoom,
  stopSlowZoom,
};
