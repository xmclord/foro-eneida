/* ═══════════════════════════════════════════════════════════════
   shader-water.js
   Water ripple displacement on slide images via GLSL.
   - Loads the active slide image as a texture
   - Distorts UVs with sinusoidal waves (refraction-like)
   - Subtle caustics overlay
   Activated only on slides 3 & 6.
   ═══════════════════════════════════════════════════════════════ */

const WATER_VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const WATER_FRAGMENT = `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D u_texture;
  uniform float u_time;
  uniform float u_bass;
  uniform float u_strength;
  uniform vec2 u_imgAspect;   // for contain-fit

  void main() {
    // Compute "image space" UVs that respect contain-fit (image 16:9 in viewport)
    vec2 uv = vUv;

    // Layered sinusoidal displacement for refraction-like wobble
    float ripple1 = sin(uv.y * 24.0 + u_time * 1.6) * 0.0035;
    float ripple2 = sin(uv.x * 20.0 - u_time * 1.1) * 0.0028;
    float ripple3 = sin((uv.x + uv.y) * 12.0 + u_time * 0.7) * 0.0022;

    float bassBoost = 1.0 + u_bass * 0.6;
    vec2 disp = vec2(
      (ripple1 + ripple2) * bassBoost * u_strength,
      (ripple3 - ripple1 * 0.5) * bassBoost * u_strength
    );

    // Apply image aspect correction so distortion matches actual image bounds
    vec2 sampleUv = uv + disp;

    // Sample the slide image with displaced UV
    vec4 base = texture2D(u_texture, sampleUv);

    // Caustic-like bright ribbons drifting upward
    float caustic = sin(sampleUv.x * 36.0 + u_time * 0.9) *
                    sin(sampleUv.y * 30.0 - u_time * 0.7);
    caustic = smoothstep(0.55, 1.0, caustic) * 0.18 * u_strength;

    vec3 color = base.rgb + vec3(0.7, 0.85, 1.0) * caustic;

    gl_FragColor = vec4(color, base.a);
  }
`;

class WaterShader {
  constructor() {
    this.active = false;
    this.bass = 0;
    this.strength = 1.0;
    this.currentImage = null;

    if (typeof THREE === 'undefined') {
      console.warn('[shader-water] Three.js not loaded — water shader disabled');
      return;
    }

    this.canvas = document.createElement('canvas');
    this.canvas.id = 'water-canvas';
    Object.assign(this.canvas.style, {
      position: 'absolute',
      inset: '0',
      width: '100%',
      height: '100%',
      pointerEvents: 'none',
      zIndex: '2',          // above slide image, below particles/HUD
      opacity: '0',
      transition: 'opacity 0.5s ease-out',
    });
    document.getElementById('stage').appendChild(this.canvas);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      alpha: true,
      antialias: true,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this._resize();

    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.uniforms = {
      u_time:      { value: 0 },
      u_bass:      { value: 0 },
      u_strength:  { value: 1.0 },
      u_texture:   { value: null },
      u_imgAspect: { value: new THREE.Vector2(1672, 941) },
    };

    this.material = new THREE.ShaderMaterial({
      vertexShader: WATER_VERTEX,
      fragmentShader: WATER_FRAGMENT,
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
    });

    const geo = new THREE.PlaneGeometry(2, 2);
    this.mesh = new THREE.Mesh(geo, this.material);
    this.scene.add(this.mesh);

    this.loader = new THREE.TextureLoader();
    window.addEventListener('resize', () => this._resize());
    this._loop();
  }

  _resize() {
    const W = window.innerWidth, H = window.innerHeight;
    this.renderer.setSize(W, H, false);
  }

  /**
   * Precarga una imagen como textura GPU SIN activarla.
   * Llamar al iniciar la app para tener slides 3 & 6 listos
   * antes de la transición → evita atascamiento en el cambio.
   */
  preload(url) {
    if (!this.loader || !url) return;
    this._cache = this._cache || {};
    if (this._cache[url]) return;
    this.loader.load(url, (tex) => {
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      this._cache[url] = tex;
    });
  }

  /**
   * Activar la imagen del slide actual como textura.
   * Si ya estaba precargada → swap inmediato (sin lag).
   */
  setImage(url) {
    if (!this.loader || url === this.currentImage) return;
    this.currentImage = url;
    this._cache = this._cache || {};
    if (this._cache[url]) {
      this.uniforms.u_texture.value = this._cache[url];
      return;
    }
    this.loader.load(url, (tex) => {
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      this._cache[url] = tex;
      this.uniforms.u_texture.value = tex;
    });
  }

  setActive(on) {
    this.active = on;
    if (this.canvas) {
      this.canvas.style.opacity = on ? '1' : '0';
    }
  }
  setBass(b) { this.bass = b; }
  setStrength(s) { this.strength = s; }

  _loop() {
    const tick = () => {
      requestAnimationFrame(tick);
      if (!this.active || !this.uniforms.u_texture.value) return;
      this.uniforms.u_time.value += 0.016;
      this.uniforms.u_bass.value += (this.bass - this.uniforms.u_bass.value) * 0.10;
      this.uniforms.u_strength.value = this.strength;
      this.renderer.render(this.scene, this.camera);
    };
    tick();
  }
}

const waterShader = new WaterShader();
window.waterShader = waterShader;
export default waterShader;
