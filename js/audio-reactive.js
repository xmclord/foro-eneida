/* ═══════════════════════════════════════════════════════════════
   audio-reactive.js
   Web Audio API → frequency analysis (bass / mids / highs)
   Exports a singleton `audio` with .bass, .mids, .highs, .energy
   ═══════════════════════════════════════════════════════════════ */

class AudioReactive {
  constructor() {
    this.bass  = 0;
    this.mids  = 0;
    this.highs = 0;
    this.energy = 0;
    this.ready = false;
    this.howl = null;
    this.muted = false;
    this._raf = null;
    this._listeners = [];
  }

  async init(src = 'assets/musica.mp3') {
    if (this.ready) return;

    return new Promise((resolve, reject) => {
      this.howl = new Howl({
        src: [src],
        loop: true,
        volume: 0.3,
        html5: false,  // need WebAudio for AnalyserNode
        onload: () => {
          this._setupAnalyser();
          this.ready = true;
          resolve();
        },
        onloaderror: (id, err) => reject(err),
      });
    });
  }

  _setupAnalyser() {
    // Howler exposes its AudioContext + master node
    const ctx = Howler.ctx;
    const master = Howler.masterGain;

    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 1024;
    this.analyser.smoothingTimeConstant = 0.85;

    // Insert analyser between master and destination
    master.disconnect();
    master.connect(this.analyser);
    this.analyser.connect(ctx.destination);

    this.bins = new Uint8Array(this.analyser.frequencyBinCount);  // 512
  }

  play() {
    if (!this.howl) return;
    this.howl.play();
    this._loop();
  }

  toggleMute() {
    if (!this.howl) return false;
    this.muted = !this.muted;
    this.howl.mute(this.muted);
    return this.muted;
  }

  _loop() {
    if (!this.ready || !this.analyser) return;
    this.analyser.getByteFrequencyData(this.bins);

    // FFT 1024 → 512 bins. Sample rate ~44.1k.
    // bin width ≈ 22050/512 ≈ 43Hz
    // bass: 0-200Hz → bins 0-5
    // mids: 200-2000Hz → bins 5-46
    // highs: 2000-8000Hz → bins 46-186

    let bass = 0, mids = 0, highs = 0;
    for (let i = 0; i < 5; i++)  bass  += this.bins[i];
    for (let i = 5; i < 46; i++) mids  += this.bins[i];
    for (let i = 46; i < 186; i++) highs += this.bins[i];

    this.bass  = bass  / (5 * 255);
    this.mids  = mids  / (41 * 255);
    this.highs = highs / (140 * 255);
    this.energy = (this.bass + this.mids + this.highs) / 3;

    // Dispatch event for listeners
    this._listeners.forEach(fn => fn(this));

    this._raf = requestAnimationFrame(() => this._loop());
  }

  on(fn) { this._listeners.push(fn); }

  destroy() {
    if (this._raf) cancelAnimationFrame(this._raf);
    if (this.howl) this.howl.unload();
  }
}

const audio = new AudioReactive();
window.audio = audio;
export default audio;
