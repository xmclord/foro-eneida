/* ═══════════════════════════════════════════════════════════════
   shader-spotlights.js
   Premium theatrical spotlights — clear cone silhouette with
   subtle volumetric dust, elliptical landing pool, and tungsten
   color ramp. Cone shape ALWAYS dominates over noise.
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
  uniform float u_intensity;
  uniform float u_bass;

  // ── Hash + 3-octave fbm (deliberately low octaves so cone shape survives)
  float hash3(vec3 p) {
    p = fract(p * vec3(443.897, 441.423, 437.195));
    p += dot(p, p.yzx + 19.19);
    return fract((p.x + p.y) * p.z);
  }
  float noise3(vec3 p) {
    vec3 i = floor(p); vec3 f = fract(p);
    vec3 u = f * f * (3.0 - 2.0 * f);
    float n000 = hash3(i + vec3(0,0,0));
    float n100 = hash3(i + vec3(1,0,0));
    float n010 = hash3(i + vec3(0,1,0));
    float n110 = hash3(i + vec3(1,1,0));
    float n001 = hash3(i + vec3(0,0,1));
    float n101 = hash3(i + vec3(1,0,1));
    float n011 = hash3(i + vec3(0,1,1));
    float n111 = hash3(i + vec3(1,1,1));
    float nx00 = mix(n000, n100, u.x);
    float nx10 = mix(n010, n110, u.x);
    float nx01 = mix(n001, n101, u.x);
    float nx11 = mix(n011, n111, u.x);
    return mix(mix(nx00, nx10, u.y), mix(nx01, nx11, u.y), u.z);
  }
  float fbm3(vec3 p) {
    float v = 0.0; float a = 0.5;
    for (int i = 0; i < 3; i++) { v += a * noise3(p); p *= 2.02; a *= 0.5; }
    return v;
  }

  // ── Operator-driven organic motion (multi-sine, non-periodic) ─
  float organicX(float seed, float t) {
    return sin(t * 0.27 + seed)        * 0.014 +
           sin(t * 0.41 + seed * 1.31)  * 0.009 +
           sin(t * 0.13 + seed * 2.07)  * 0.007;
  }
  float organicY(float seed, float t) {
    return sin(t * 0.23 + seed * 1.1)  * 0.012 +
           sin(t * 0.37 + seed * 0.8)  * 0.008;
  }
  float organicWidth(float seed, float t) {
    return 1.0 +
           sin(t * 0.31 + seed)        * 0.10 +
           sin(t * 0.19 + seed * 1.7)  * 0.06;
  }
  float organicIntensity(float seed, float t) {
    return 0.85 +
           sin(t * 0.43 + seed)        * 0.10 +
           sin(t * 0.27 + seed * 1.5)  * 0.06 +
           sin(t * 1.7  + seed * 0.7)  * 0.03;
  }

  // ── Premium cinematic spotlight cone ──────────────────────────
  // Returns luminance ~0..1 for additive screen-blend compositing.
  // CALIBRATED so that 5 overlapping cones DO NOT wash out the subject.
  float spotlightCone(vec2 uv, vec2 origin, vec2 target,
                      float halfWidthAtSource, float halfWidthAtPool,
                      float seed, float time) {
    vec2 axis    = target - origin;
    float axisLen = max(length(axis), 1e-4);
    vec2 axisN   = axis / axisLen;
    vec2 perpN   = vec2(-axisN.y, axisN.x);

    vec2 rel = uv - origin;
    float t  = dot(rel, axisN) / axisLen;
    float d  = dot(rel, perpN);

    // Cone half-width grows linearly, with subtle ~6% organic edge wobble
    float edgeWobble = (fbm3(vec3(uv * 6.0, time * 0.15 + seed)) - 0.5) * 0.06;
    float halfW = mix(halfWidthAtSource, halfWidthAtPool, clamp(t, 0.0, 1.0));
    halfW *= (1.0 + edgeWobble);

    // Quadratic radial falloff — cono con edge suave (no demasiado crisp)
    float r = abs(d) / max(halfW, 1e-4);
    float radial = 1.0 - smoothstep(0.45, 1.0, r);
    radial *= radial;

    // Longitudinal fade (no hard cuts at top or past pool)
    float fadeIn  = smoothstep(-0.05, 0.18, t);
    float fadeOut = 1.0 - smoothstep(0.95, 1.20, t);   // earlier fade-out
    float along   = fadeIn * fadeOut;

    // Beam body — tenue, claramente diferenciado
    float cone = radial * along * 1.20;

    // Volumetric dust INSIDE the cone
    vec2 dustUV = vec2(d * 2.5, t * 3.5 - time * 0.08 + seed * 7.3);
    float dust = fbm3(vec3(dustUV, time * 0.05 + seed));
    dust = smoothstep(0.45, 0.85, dust);
    float volumetric = dust * cone * 0.15;

    // Pool ELIMINATED (no oval at the cone end)

    // Lens flare at the source — sutil, no ciega la esquina
    float srcDist = length(uv - origin);
    float halo = exp(-srcDist * srcDist / (halfWidthAtSource * halfWidthAtSource * 0.6)) * 0.22;
    float core = exp(-srcDist * srcDist / (halfWidthAtSource * halfWidthAtSource * 0.10)) * 0.30;
    float flare = halo + core;

    return cone + volumetric + flare;
  }

  void main() {
    vec2 uv = vUv;
    uv.y = 1.0 - uv.y;          // top = 0, bottom = 1
    float t = u_time;

    // ── 5 spotlights distribuidos en el borde superior ──
    vec2 origins[5];
    origins[0] = vec2(0.10, 0.02);   // top-left
    origins[1] = vec2(0.30, 0.02);   // top-left-center
    origins[2] = vec2(0.50, 0.02);   // top-center
    origins[3] = vec2(0.70, 0.02);   // top-right-center
    origins[4] = vec2(0.90, 0.02);   // top-right

    // ── Targets diferenciados que recorren zonas distintas ──
    // Cada foco "vigila" una franja del slide y se mueve suavemente
    // dentro de ella. Movimiento orgánico, no sincronizado.
    vec2 targets[5];
    targets[0] = vec2(
      0.18 + sin(t * 0.21)        * 0.10,
      0.55 + sin(t * 0.27 + 0.7)  * 0.18
    );
    targets[1] = vec2(
      0.36 + sin(t * 0.19 + 1.1)  * 0.10,
      0.62 + sin(t * 0.31 + 2.0)  * 0.16
    );
    targets[2] = vec2(
      0.52 + sin(t * 0.17 + 2.3)  * 0.10,
      0.70 + sin(t * 0.33 + 3.1)  * 0.14
    );
    targets[3] = vec2(
      0.70 + sin(t * 0.23 + 3.4)  * 0.10,
      0.62 + sin(t * 0.29 + 4.2)  * 0.16
    );
    targets[4] = vec2(
      0.84 + sin(t * 0.25 + 4.5)  * 0.10,
      0.55 + sin(t * 0.27 + 5.3)  * 0.18
    );

    float seeds[5];
    seeds[0] = 0.10; seeds[1] = 1.30; seeds[2] = 2.50; seeds[3] = 3.71; seeds[4] = 4.92;

    // Soft fade-in over first 1.5s
    float fadeIn = smoothstep(0.0, 1.5, t);

    float total = 0.0;

    for (int i = 0; i < 5; i++) {
      float seed = seeds[i];

      // Pequeño jitter orgánico encima del movimiento amplio
      vec2 target = targets[i];
      target.x += organicX(seed, t) * 0.5;
      target.y += organicY(seed, t) * 0.4;

      // Microvibración del origen
      vec2 origin = origins[i] + vec2(organicX(seed * 1.7, t * 0.6) * 0.2, 0.0);

      float widthMul = organicWidth(seed, t);
      float wSrc  = 0.018 * widthMul;
      float wPool = 0.16  * widthMul;

      float lum = spotlightCone(uv, origin, target, wSrc, wPool, seed, t);
      float intensity = organicIntensity(seed, t);

      // MAX composition (no sum) — beams overlap sin saturarse en amarillo
      total = max(total, lum * intensity);
    }

    total *= fadeIn * (1.0 + u_bass * 0.15) * u_intensity;

    // Tungsten color ramp
    vec3 colEdge = vec3(0.98, 0.68, 0.34);
    vec3 colMid  = vec3(1.00, 0.88, 0.58);
    vec3 colCore = vec3(1.00, 0.97, 0.86);

    float band = clamp(total * 0.85, 0.0, 1.0);
    vec3 color = mix(colEdge, colMid, band);
    color = mix(color, colCore, smoothstep(0.55, 1.0, band));

    float alpha = clamp(total * 0.50, 0.0, 0.72);
    gl_FragColor = vec4(color * alpha * 1.25, alpha);
  }
`;

class Spotlights {
  constructor() {
    this.active = false;
    this.bass = 0;
    this.intensity = 3.0;

    if (typeof THREE === 'undefined') {
      console.warn('[shader-spotlights] Three.js not loaded');
      return;
    }

    this.canvas = document.createElement('canvas');
    this.canvas.id = 'spotlights-canvas';
    Object.assign(this.canvas.style, {
      position: 'absolute',
      inset: '0',
      width: '100%',
      height: '100%',
      pointerEvents: 'none',
      zIndex: '6',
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
      u_intensity: { value: 3.0 },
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

const spotlights = new Spotlights();
window.spotlights = spotlights;
export default spotlights;
