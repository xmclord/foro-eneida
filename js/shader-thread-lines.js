/* ═══════════════════════════════════════════════════════════════
   shader-thread-lines.js
   Two horizontal gold light threads connecting numerals 01 → 02 → 03
   with a traveling pulse. Used on slide 7 (Expectations).
   ═══════════════════════════════════════════════════════════════ */

const VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAG = `
  precision highp float;
  varying vec2 vUv;
  uniform float u_time;
  uniform float u_bass;
  uniform float u_intensity;

  void main() {
    vec2 uv = vUv;
    uv.y = 1.0 - uv.y;  // top = 0

    // Y position of the numeral row in slide 7 (~62% from top)
    float lineY = 0.62;
    float lineThickness = 0.0035;

    // Two thread segments: 01→02 and 02→03
    // Cycle: 0..1 = first segment, 1..2 = second, 2..3 = idle pause
    float cycle = mod(u_time * 0.45, 3.0);

    float pulseX = -1.0;
    float segMin = 0.0, segMax = 0.0;
    float trailFrom = 0.0;

    if (cycle < 1.0) {
      pulseX = mix(0.215, 0.435, cycle);
      segMin = 0.215; segMax = 0.435;
      trailFrom = 0.215;
    } else if (cycle < 2.0) {
      pulseX = mix(0.555, 0.775, cycle - 1.0);
      segMin = 0.555; segMax = 0.775;
      trailFrom = 0.555;
    }

    // Base line glow (constant subtle thread)
    float distFromLine = abs(uv.y - lineY);
    float baseLine = (1.0 - smoothstep(0.0, lineThickness, distFromLine)) *
                     0.18;

    // Bright traveling pulse (only when in segment)
    float inSeg = step(segMin, uv.x) * step(uv.x, segMax);
    float pulseDist = length(vec2((uv.x - pulseX) * 1.0, (uv.y - lineY) * 6.0));
    float pulse = (1.0 - smoothstep(0.0, 0.022, pulseDist));
    pulse = pow(pulse, 1.4) * inSeg;

    // Glowing trail behind pulse
    float trail = smoothstep(trailFrom, pulseX, uv.x) *
                  (1.0 - smoothstep(0.0, lineThickness * 2.0, distFromLine)) *
                  inSeg * 0.55;

    // Soft halo around pulse
    float halo = (1.0 - smoothstep(0.0, 0.06, pulseDist)) * inSeg * 0.35;

    float intensity = (baseLine + trail + pulse + halo) * u_intensity;
    intensity *= 0.85 + u_bass * 0.30;

    vec3 color = vec3(1.0, 0.90, 0.62);    // warm gold
    float alpha = clamp(intensity, 0.0, 1.0) * 0.95;

    gl_FragColor = vec4(color * alpha * 1.4, alpha);
  }
`;

class ThreadLines {
  constructor() {
    this.active = false;
    this.bass = 0;
    this.intensity = 1.0;

    if (typeof THREE === 'undefined') {
      console.warn('[shader-thread-lines] Three.js not loaded');
      return;
    }

    this.canvas = document.createElement('canvas');
    this.canvas.id = 'thread-lines-canvas';
    Object.assign(this.canvas.style, {
      position: 'absolute',
      inset: '0',
      width: '100%',
      height: '100%',
      pointerEvents: 'none',
      zIndex: '3',
      mixBlendMode: 'screen',
      opacity: '0',
      transition: 'opacity 0.6s ease-out',
    });
    document.getElementById('stage').appendChild(this.canvas);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas, alpha: true, antialias: true,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this._resize();

    this.scene  = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.uniforms = {
      u_time:      { value: 0 },
      u_bass:      { value: 0 },
      u_intensity: { value: 1.0 },
    };

    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    this.scene.add(this.mesh);

    window.addEventListener('resize', () => this._resize());
    this._loop();
  }

  _resize() {
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
  }
  setActive(on) {
    this.active = on;
    if (this.canvas) this.canvas.style.opacity = on ? '1' : '0';
  }
  setBass(b) { this.bass = b; }
  setIntensity(i) { this.intensity = i; }

  _loop() {
    const tick = () => {
      requestAnimationFrame(tick);
      if (!this.active) return;
      this.uniforms.u_time.value += 0.016;
      this.uniforms.u_bass.value += (this.bass - this.uniforms.u_bass.value) * 0.10;
      this.uniforms.u_intensity.value = this.intensity;
      this.renderer.render(this.scene, this.camera);
    };
    tick();
  }
}

const threadLines = new ThreadLines();
window.threadLines = threadLines;
export default threadLines;
