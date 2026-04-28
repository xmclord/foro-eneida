/* ═══════════════════════════════════════════════════════════════
   shader-sea-shimmer.js
   GLSL fragment shader: reflective shimmer lines on the sea zone.
   Used on slide 8 closing scene to make the water below the rock arch
   come alive with golden reflections.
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

  void main() {
    vec2 uv = vUv;

    // Sea zone: bottom ~45% of the viewport (where the water is on slide 8)
    float seaZone = smoothstep(0.50, 0.92, uv.y);

    // Two layered horizontal "ripple" highlights drifting at different speeds
    float l1 = sin(uv.y * 90.0 + u_time * 1.4) *
               sin(uv.x *  5.0 - u_time * 0.5);
    float l2 = sin(uv.y * 60.0 - u_time * 1.1) *
               cos(uv.x *  3.5 + u_time * 0.35);
    float l3 = sin(uv.y * 140.0 + u_time * 1.9 + uv.x * 4.0);

    float shimmer = (l1 + l2 * 0.6 + l3 * 0.3) * 0.5 + 0.5;
    shimmer = pow(shimmer, 5.0);              // sharp glints
    shimmer *= seaZone;                       // confine to sea
    shimmer *= 0.55 + u_bass * 0.55;          // bass-reactive

    // Warm white-gold reflection
    vec3 color = vec3(1.0, 0.94, 0.72);

    gl_FragColor = vec4(color * shimmer * 1.6, shimmer * 0.85);
  }
`;

class SeaShimmer {
  constructor() {
    this.active = false;
    this.bass = 0;

    if (typeof THREE === 'undefined') {
      console.warn('[shader-sea-shimmer] Three.js not loaded');
      return;
    }

    this.canvas = document.createElement('canvas');
    this.canvas.id = 'sea-shimmer-canvas';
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
      canvas: this.canvas,
      alpha: true,
      antialias: true,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this._resize();

    this.scene  = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.uniforms = {
      u_time: { value: 0 },
      u_bass: { value: 0 },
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

  _loop() {
    const tick = () => {
      requestAnimationFrame(tick);
      if (!this.active) return;
      this.uniforms.u_time.value += 0.016;
      this.uniforms.u_bass.value += (this.bass - this.uniforms.u_bass.value) * 0.10;
      this.renderer.render(this.scene, this.camera);
    };
    tick();
  }
}

const seaShimmer = new SeaShimmer();
window.seaShimmer = seaShimmer;
export default seaShimmer;
