/* ═══════════════════════════════════════════════════════════════
   shader-arc-glow.js
   Warm radial glow positioned behind the rock arch (slide 8 closing).
   Feels like sunlight peeking through the opening — gentle, contemplative,
   illuminates the slide without invading.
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

    // Arc opening center (Bocas del Drago image). Adjust if needed.
    vec2 c = vec2(0.50, 0.55);
    vec2 d = (uv - c) * vec2(1.6, 1.0);   // wider radial
    float dist = length(d);

    // Main warm halo
    float halo = 1.0 - smoothstep(0.0, 0.55, dist);
    halo = pow(halo, 1.6);

    // Gentle breath (slow pulse + bass)
    float breath = 0.85 + sin(u_time * 0.45) * 0.10 + u_bass * 0.20;
    halo *= breath;

    // Soft volumetric ray streaks emerging from the arc opening
    float angle = atan(uv.x - c.x, uv.y - c.y - 0.05);
    float rays = sin(angle * 14.0 + u_time * 0.25) * 0.5 + 0.5;
    rays = pow(rays, 6.0);
    float rayMask = (1.0 - smoothstep(0.0, 0.40, dist)) *
                    smoothstep(0.05, 0.20, dist);   // ring around halo
    rays *= rayMask * 0.30;

    float intensity = (halo + rays) * u_intensity;

    // Warm sunlight color
    vec3 colCore = vec3(1.0, 0.93, 0.70);
    vec3 colEdge = vec3(1.0, 0.70, 0.40);
    vec3 color = mix(colEdge, colCore, halo);

    float alpha = clamp(intensity, 0.0, 0.9) * 0.65;

    gl_FragColor = vec4(color * alpha * 1.4, alpha);
  }
`;

class ArcGlow {
  constructor() {
    this.active = false;
    this.bass = 0;
    this.intensity = 1.0;

    if (typeof THREE === 'undefined') {
      console.warn('[shader-arc-glow] Three.js not loaded');
      return;
    }

    this.canvas = document.createElement('canvas');
    this.canvas.id = 'arc-glow-canvas';
    Object.assign(this.canvas.style, {
      position: 'absolute',
      inset: '0',
      width: '100%',
      height: '100%',
      pointerEvents: 'none',
      zIndex: '2',                   // BEHIND the rock arch isn't possible — but screen blend illuminates
      mixBlendMode: 'screen',
      opacity: '0',
      transition: 'opacity 0.7s ease-out',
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
      this.uniforms.u_bass.value += (this.bass - this.uniforms.u_bass.value) * 0.08;
      this.uniforms.u_intensity.value = this.intensity;
      this.renderer.render(this.scene, this.camera);
    };
    tick();
  }
}

const arcGlow = new ArcGlow();
window.arcGlow = arcGlow;
export default arcGlow;
