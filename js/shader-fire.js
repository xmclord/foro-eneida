/* ═══════════════════════════════════════════════════════════════
   shader-fire.js
   GPU-accelerated fire effect via Three.js + GLSL fragment shader.
   Real fire feel using Fractional Brownian Motion (fbm) noise
   advected upward, with red→orange→yellow→white color ramp.

   Activated only on slide 8 (closing scene). Bass-reactive intensity.
   ═══════════════════════════════════════════════════════════════ */

const FIRE_VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Adapted from classic Shadertoy "fire" patterns — fbm noise displaced upward
const FIRE_FRAGMENT = `
  precision highp float;
  varying vec2 vUv;
  uniform float u_time;
  uniform float u_bass;
  uniform float u_intensity;
  uniform vec2 u_resolution;

  // Hash + noise + fbm (classic patterns)
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p *= 2.0;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    // UV: x in [0,1] horizontal, y in [0,1] bottom→top (after flip)
    vec2 uv = vUv;

    // Fire only lives in bottom 55% of viewport
    float fireZone = 1.0 - smoothstep(0.0, 0.55, uv.y);

    // Distort upward with time — flames "rise" by sampling noise that scrolls down
    vec2 p = vec2(uv.x * 3.0, uv.y * 2.0 - u_time * 1.4);
    float n = fbm(p);

    // Add lateral wobble per row
    p.x += sin(uv.y * 8.0 + u_time * 0.8) * 0.4;
    n = (n + fbm(p)) * 0.5;

    // Shape: stronger flames at the bottom, fading up
    float flame = n * fireZone;

    // Bass amplifies
    flame *= 0.85 + u_bass * 0.7;

    // Threshold to keep solid flames vs dim halo
    flame = smoothstep(0.18, 0.95, flame);

    // Color ramp: deep red → orange → yellow → white
    vec3 colA = vec3(0.8, 0.05, 0.0);   // red base
    vec3 colB = vec3(1.0, 0.45, 0.05);  // orange
    vec3 colC = vec3(1.0, 0.85, 0.30);  // yellow
    vec3 colD = vec3(1.0, 1.0, 0.95);   // white-hot core

    vec3 color = mix(colA, colB, smoothstep(0.0, 0.35, flame));
    color = mix(color, colC, smoothstep(0.35, 0.7, flame));
    color = mix(color, colD, smoothstep(0.85, 1.0, flame));

    // Final alpha — flames are mostly transparent except where they exist
    float alpha = flame * u_intensity;

    gl_FragColor = vec4(color * alpha, alpha);
  }
`;

class FireShader {
  constructor() {
    this.active = false;
    this.bass = 0;
    this.intensity = 1.0;

    if (typeof THREE === 'undefined') {
      console.warn('[shader-fire] Three.js not loaded — fire shader disabled');
      return;
    }

    // Create dedicated canvas
    this.canvas = document.createElement('canvas');
    this.canvas.id = 'fire-canvas';
    Object.assign(this.canvas.style, {
      position: 'absolute',
      inset: '0',
      width: '100%',
      height: '100%',
      pointerEvents: 'none',
      zIndex: '4',           // above slide image, below HUD
      mixBlendMode: 'screen', // additive composite — flames glow on slide
      opacity: '0',
      transition: 'opacity 0.6s ease-out',
    });
    document.getElementById('stage').appendChild(this.canvas);

    // Three.js renderer
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      alpha: true,
      antialias: false,
      premultipliedAlpha: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this._resize();

    // Scene + ortho camera + full-screen quad
    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.uniforms = {
      u_time:       { value: 0 },
      u_bass:       { value: 0 },
      u_intensity:  { value: 1.0 },
      u_resolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
    };

    this.material = new THREE.ShaderMaterial({
      vertexShader: FIRE_VERTEX,
      fragmentShader: FIRE_FRAGMENT,
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
    });

    const geo = new THREE.PlaneGeometry(2, 2);
    this.mesh = new THREE.Mesh(geo, this.material);
    this.scene.add(this.mesh);

    window.addEventListener('resize', () => this._resize());
    this._loop();
  }

  _resize() {
    const W = window.innerWidth, H = window.innerHeight;
    this.renderer.setSize(W, H, false);
    if (this.uniforms) this.uniforms.u_resolution.value.set(W, H);
  }

  setActive(on) {
    this.active = on;
    if (this.canvas) {
      this.canvas.style.opacity = on ? '1' : '0';
    }
  }
  setBass(b) { this.bass = b; }
  setIntensity(i) { this.intensity = i; }

  _loop() {
    const tick = () => {
      requestAnimationFrame(tick);
      if (!this.active) return;
      this.uniforms.u_time.value += 0.016;
      this.uniforms.u_bass.value += (this.bass - this.uniforms.u_bass.value) * 0.15;
      this.uniforms.u_intensity.value = this.intensity;
      this.renderer.render(this.scene, this.camera);
    };
    tick();
  }
}

const fireShader = new FireShader();
window.fireShader = fireShader;
export default fireShader;
