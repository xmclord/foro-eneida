/* ═══════════════════════════════════════════════════════════════
   shader-spotlights-v3.js
   5 focos teatrales TENUES, claramente diferenciados, distribuidos
   en el borde superior. Cono suave, color tungsteno, max() compose
   para evitar manchones amarillos.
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

  // ── Hash + fbm (3 octavas) para edge wobble ───────────────────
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

  // ── Movimiento orgánico ─────────────────────────────────────────
  float oX(float seed, float t) {
    return sin(t * 0.27 + seed)        * 0.012 +
           sin(t * 0.41 + seed * 1.31) * 0.008;
  }
  float oY(float seed, float t) {
    return sin(t * 0.23 + seed * 1.1) * 0.010 +
           sin(t * 0.37 + seed * 0.8) * 0.006;
  }
  float oW(float seed, float t) {
    return 1.0 + sin(t * 0.31 + seed) * 0.07;
  }
  float oI(float seed, float t) {
    return 0.85 + sin(t * 0.43 + seed) * 0.10;
  }

  // ── Cono individual TENUE ───────────────────────────────────────
  float coneOf(vec2 uv, vec2 origin, vec2 target,
               float wSrc, float wPool, float seed, float time) {
    vec2 axis    = target - origin;
    float axisLen = max(length(axis), 1e-4);
    vec2 axisN   = axis / axisLen;
    vec2 perpN   = vec2(-axisN.y, axisN.x);

    vec2 rel = uv - origin;
    float t  = dot(rel, axisN) / axisLen;
    float d  = dot(rel, perpN);

    // Edge sutil con wobble
    float edgeWobble = (fbm3(vec3(uv * 6.0, time * 0.15 + seed)) - 0.5) * 0.05;
    float halfW = mix(wSrc, wPool, clamp(t, 0.0, 1.0));
    halfW *= (1.0 + edgeWobble);

    // Falloff cuadrático suave
    float r = abs(d) / max(halfW, 1e-4);
    float radial = 1.0 - smoothstep(0.40, 1.0, r);
    radial *= radial;

    // Fade longitudinal
    float fadeIn  = smoothstep(-0.05, 0.18, t);
    float fadeOut = 1.0 - smoothstep(0.92, 1.18, t);
    float along   = fadeIn * fadeOut;

    // Cuerpo tenue
    float cone = radial * along * 0.95;

    // Polvo volumétrico mínimo
    vec2 dustUV = vec2(d * 2.5, t * 3.5 - time * 0.08 + seed * 7.3);
    float dust = fbm3(vec3(dustUV, time * 0.05 + seed));
    dust = smoothstep(0.50, 0.90, dust);
    float volumetric = dust * cone * 0.10;

    // Halo en la fuente, MUY sutil
    float srcDist = length(uv - origin);
    float halo = exp(-srcDist * srcDist / (wSrc * wSrc * 0.6)) * 0.18;
    float core = exp(-srcDist * srcDist / (wSrc * wSrc * 0.10)) * 0.22;

    return cone + volumetric + halo + core;
  }

  void main() {
    vec2 uv = vUv;
    uv.y = 1.0 - uv.y;
    float t = u_time;

    // ── 5 focos en el borde superior, separados ─────────────────
    vec2 origins[5];
    origins[0] = vec2(0.10, 0.02);
    origins[1] = vec2(0.30, 0.02);
    origins[2] = vec2(0.50, 0.02);
    origins[3] = vec2(0.70, 0.02);
    origins[4] = vec2(0.90, 0.02);

    // Los 5 focos apuntan hacia ABAJO desde su origen (mismo X que el origen),
    // con un drift lateral mínimo. Todos a la misma altura final.
    vec2 targets[5];
    targets[0] = vec2(0.10 + sin(t * 0.18)        * 0.02, 0.78);
    targets[1] = vec2(0.30 + sin(t * 0.16 + 1.1)  * 0.02, 0.78);
    targets[2] = vec2(0.50 + sin(t * 0.14 + 2.3)  * 0.02, 0.78);
    targets[3] = vec2(0.70 + sin(t * 0.17 + 3.4)  * 0.02, 0.78);
    targets[4] = vec2(0.90 + sin(t * 0.19 + 4.5)  * 0.02, 0.78);

    float seeds[5];
    seeds[0] = 0.10; seeds[1] = 1.30; seeds[2] = 2.50; seeds[3] = 3.71; seeds[4] = 4.92;

    float fadeIn = smoothstep(0.0, 1.5, t);
    float total = 0.0;

    for (int i = 0; i < 5; i++) {
      float seed = seeds[i];
      vec2 target = targets[i];
      target.x += oX(seed, t) * 0.15;

      vec2 origin = origins[i];   // sin micro-vibración, focos quietos

      // Anchos UNIFORMES para todos los focos
      float wSrc  = 0.016;
      float wPool = 0.14;

      float lum = coneOf(uv, origin, target, wSrc, wPool, seed, t);

      // MAX composition, NO sum — y sin variación per-foco para uniformizar
      total = max(total, lum);
    }

    total *= fadeIn * (1.0 + u_bass * 0.12) * u_intensity;

    // Tungsteno suave (más blanco, menos saturado)
    vec3 colEdge = vec3(0.97, 0.78, 0.50);
    vec3 colMid  = vec3(1.00, 0.91, 0.70);
    vec3 colCore = vec3(1.00, 0.97, 0.88);

    float band = clamp(total * 0.85, 0.0, 1.0);
    vec3 color = mix(colEdge, colMid, band);
    color = mix(color, colCore, smoothstep(0.55, 1.0, band));

    // ALPHA TENUE — éste es el control principal de "no quema"
    float alpha = clamp(total * 0.40, 0.0, 0.55);
    gl_FragColor = vec4(color * alpha * 1.10, alpha);
  }
`;

class Spotlights {
  constructor() {
    this.active = false;
    this.bass = 0;
    this.intensity = 1.3;   // muy tenue, uniforme

    if (typeof THREE === 'undefined') {
      console.warn('[shader-spotlights-v3] Three.js not loaded');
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
      u_intensity: { value: 1.3 },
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
  setIntensity(i) { this.intensity = i; this.uniforms.u_intensity.value = i; }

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
