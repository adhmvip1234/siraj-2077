/* =====================================================================
   SIRAJ 2077 / سراج ٢٠٧٧  — story game, four acts
   Built for Adhm Yasser Mohamed — 7ADHM STUDIOS
   Everything (geometry, textures, audio) is generated in code.
   ===================================================================== */
(function () {
'use strict';

const CFG = {
  NAME: 'ملحمة ٢٠٧٧',
  NAME_EN: 'MALHAM 2077',
  DEV: 'ادهم ياسر محمد',
  STUDIO: '7ADHM STUDIOS',
  WA: '201097399624',
  VER: '1.0'
};

/* ------------------------------- utils ------------------------------- */
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const rndi = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const TAU = Math.PI * 2;
const nowS = () => performance.now() / 1000;
const damp = (dt, k) => 1 - Math.exp(-k * dt);
const hypot = (x, z) => Math.sqrt(x * x + z * z);
const fmtMoney = (n) => n.toLocaleString('en-US');

/* ------------------------------- save -------------------------------- */
const Save = {
  key: 'siraj2077_v1',
  d: {
    act: 1, money: 0, seen: false, best: 0,
    settings: { quality: 'auto', sound: 1, music: 1, aim: 1, sens: 1 }
  },
  load() {
    try {
      const raw = localStorage.getItem(this.key);
      if (!raw) return;
      const s = JSON.parse(raw);
      if (s && typeof s === 'object') {
        this.d.act = clamp(s.act || 1, 1, 4);
        this.d.money = s.money || 0;
        this.d.seen = !!s.seen;
        this.d.best = s.best || 0;
        Object.assign(this.d.settings, s.settings || {});
      }
    } catch (e) { /* ignore */ }
  },
  write() {
    try { localStorage.setItem(this.key, JSON.stringify(this.d)); } catch (e) { /* ignore */ }
  }
};

/* ------------------------------- audio ------------------------------- */
const Sfx = {
  ctx: null, master: null, sfxBus: null, musBus: null, ready: false,
  noiseBuf: null, musicTimer: null, musicStep: 0, musicAct: 0,
  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain(); this.master.gain.value = 0.9; this.master.connect(this.ctx.destination);
      this.sfxBus = this.ctx.createGain(); this.sfxBus.gain.value = Save.d.settings.sound ? 0.85 : 0; this.sfxBus.connect(this.master);
      this.musBus = this.ctx.createGain(); this.musBus.gain.value = Save.d.settings.music ? 0.32 : 0; this.musBus.connect(this.master);
      const len = this.ctx.sampleRate * 2;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = buf;
      this.ready = true;
    } catch (e) { this.ready = false; }
  },
  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },
  vol() {
    if (!this.ready) return;
    this.sfxBus.gain.value = Save.d.settings.sound ? 0.85 : 0;
    this.musBus.gain.value = Save.d.settings.music ? 0.3 : 0;
  },
  noise(dur, freq, q, gain, type) {
    if (!this.ready) return;
    const c = this.ctx, t = c.currentTime;
    const src = c.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
    const f = c.createBiquadFilter(); f.type = type || 'lowpass'; f.frequency.value = freq; f.Q.value = q || 1;
    const g = c.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(this.sfxBus); src.start(t); src.stop(t + dur + 0.02);
  },
  tone(freq, dur, gain, type, slideTo) {
    if (!this.ready) return;
    const c = this.ctx, t = c.currentTime;
    const o = c.createOscillator(); o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.sfxBus); o.start(t); o.stop(t + dur + 0.02);
  },
  play(name, opt) {
    if (!this.ready) return;
    opt = opt || {};
    switch (name) {
      case 'shot': this.noise(0.12, 1800, 0.8, 0.5); this.tone(180, 0.1, 0.35, 'square', 60); break;
      case 'shot2': this.noise(0.09, 2600, 0.9, 0.32); this.tone(260, 0.07, 0.2, 'sawtooth', 80); break;
      case 'laser': this.tone(900, 0.14, 0.16, 'sawtooth', 240); break;
      case 'reload': this.noise(0.07, 900, 2, 0.22); setTimeout(() => this.noise(0.06, 1400, 2, 0.2), 180); break;
      case 'empty': this.noise(0.05, 3000, 3, 0.14); break;
      case 'hit': this.noise(0.16, 700, 1.2, 0.35); break;
      case 'hurt': this.tone(120, 0.22, 0.3, 'sawtooth', 60); this.noise(0.2, 500, 1, 0.22); break;
      case 'step': this.noise(0.05, 420, 1.5, 0.09); break;
      case 'pickup': this.tone(660, 0.1, 0.18, 'triangle'); setTimeout(() => this.tone(990, 0.12, 0.16, 'triangle'), 90); break;
      case 'ui': this.tone(520, 0.06, 0.1, 'triangle'); break;
      case 'ok': this.tone(440, 0.09, 0.14, 'triangle'); setTimeout(() => this.tone(660, 0.12, 0.14, 'triangle'), 100); break;
      case 'fail': this.tone(220, 0.2, 0.16, 'square', 110); break;
      case 'wind': this.noise(opt.dur || 2, 500, 0.4, 0.1, 'bandpass'); break;
      case 'heart': this.tone(56, 0.16, 0.22, 'sine'); break;
      case 'collapse': this.tone(90, 1.4, 0.25, 'sine', 30); this.noise(1.2, 300, 0.6, 0.18); break;
      case 'wake': this.tone(300, 0.5, 0.12, 'sine', 600); this.noise(0.6, 1200, 0.6, 0.1, 'bandpass'); break;
      case 'siren': this.tone(760, 0.5, 0.1, 'sine', 520); break;
      case 'crash': this.noise(0.35, 800, 0.7, 0.5); this.tone(80, 0.3, 0.25, 'square', 40); break;
    }
  },
  startMusic(act) {
    if (!this.ready) return;
    this.stopMusic();
    this.musicAct = act; this.musicStep = 0;
    const scales = {
      1: [110, 146.8, 164.8, 220, 293.7],
      2: [98, 116.5, 146.8, 174.6, 196],
      3: [65.4, 98, 130.8, 155.6, 196],
      4: [87.3, 110, 130.8, 164.8, 220]
    };
    const scale = scales[act] || scales[1];
    const bpm = act === 3 ? 58 : act === 4 ? 104 : act === 2 ? 96 : 88;
    const stepMs = (60000 / bpm) / 2;
    this.musicTimer = setInterval(() => {
      if (!this.ready || !Save.d.settings.music) return;
      const c = this.ctx, t = c.currentTime;
      const s = this.musicStep++;
      if (s % 8 === 0) {
        const root = scale[0] / 2;
        const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = root;
        const g = c.createGain(); g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.16, t + 0.4);
        g.gain.exponentialRampToValueAtTime(0.0001, t + stepMs / 1000 * 7);
        o.connect(g); g.connect(this.musBus); o.start(t); o.stop(t + stepMs / 1000 * 8);
      }
      if (s % 2 === 0) {
        const f = scale[(s / 2) % scale.length] * (act === 4 && Math.random() < 0.3 ? 2 : 1);
        const o = c.createOscillator(); o.type = act === 4 ? 'square' : 'triangle';
        o.frequency.value = f;
        const g = c.createGain(); g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(act === 4 ? 0.05 : 0.07, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + stepMs / 1000 * 1.6);
        const flt = c.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = 1800;
        o.connect(flt); flt.connect(g); g.connect(this.musBus); o.start(t); o.stop(t + stepMs / 1000 * 2);
      }
      if (act !== 3 && s % 4 === 2) {
        const src = c.createBufferSource(); src.buffer = this.noiseBuf;
        const g = c.createGain(); g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
        const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 5200;
        src.connect(f); f.connect(g); g.connect(this.musBus); src.start(t); src.stop(t + 0.1);
      }
    }, stepMs);
  },
  stopMusic() { if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; } }
};

/* ----------------------------- textures ------------------------------ */
const TEX = {
  _c: {},
  cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; },
  tex(canvas, rx, ry) {
    const t = new THREE.CanvasTexture(canvas);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx || 1, ry || 1);
    t.anisotropy = 2;
    return t;
  },
  noise(ctx, w, h, amt, alpha) {
    for (let i = 0; i < amt; i++) {
      const a = Math.random() * (alpha || 0.08);
      ctx.fillStyle = 'rgba(' + (Math.random() < 0.5 ? '255,255,255,' : '0,0,0,') + a.toFixed(3) + ')';
      ctx.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2);
    }
  },
  wallNoise() {
    if (!this._wn) {
      const c = this.cv(128, 128), x = c.getContext('2d');
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 2600; i++) {
        const a = 0.03 + Math.random() * 0.07;
        x.fillStyle = (Math.random() < 0.5 ? 'rgba(0,0,0,' : 'rgba(255,255,255,') + a.toFixed(3) + ')';
        x.fillRect(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 3, 1 + Math.random() * 3);
      }
      for (let i = 0; i < 14; i++) {
        x.strokeStyle = 'rgba(0,0,0,0.05)'; x.lineWidth = 1 + Math.random() * 2;
        x.beginPath(); x.moveTo(0, Math.random() * 128); x.lineTo(128, Math.random() * 128); x.stroke();
      }
      this._wn = this.tex(c, 1, 1);
    }
    return this._wn;
  },
  facade(kind, litRatio) {
    const key = 'fac_' + kind + '_' + litRatio;
    if (this._c[key]) return this._c[key];
    const W = 512, H = 512;
    const c = this.cv(W, H), x = c.getContext('2d');
    const e = this.cv(W, H), ex = e.getContext('2d');
    ex.fillStyle = '#000'; ex.fillRect(0, 0, W, H);
    const base = {
      concrete: ['#5a6169', '#474d54'], brick: ['#6b4a3e', '#5a3d33'],
      glass: ['#2e4356', '#22323f'], cyber: ['#151d2b', '#0e1420'], sand: ['#b8a486', '#a08e73']
    }[kind] || ['#5a6169', '#474d54'];
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, base[0]); g.addColorStop(1, base[1]);
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) {
      x.fillStyle = 'rgba(0,0,0,' + (0.02 + Math.random() * 0.05).toFixed(3) + ')';
      const w = 2 + Math.random() * 14;
      x.fillRect(Math.random() * W, 0, w, H);
    }
    const cols = kind === 'glass' ? 7 : 5, rows = kind === 'glass' ? 9 : 7;
    const cw = W / cols, ch = H / rows;
    const litCols = ['#ffe3a8', '#fff0c8', '#ffd88a', '#cfe6ff'];
    const neonCols = ['#37e6ff', '#ff3ea5', '#ffb02e', '#8a5cff'];
    for (let r = 0; r < rows; r++) {
      const y0 = r * ch;
      x.fillStyle = 'rgba(255,255,255,.055)';
      x.fillRect(0, y0 + ch - 7, W, 7);
      x.fillStyle = 'rgba(0,0,0,.22)';
      x.fillRect(0, y0 + ch - 2, W, 2);
      const floorLit = Math.random() < 0.85;
      for (let col = 0; col < cols; col++) {
        const px = col * cw + cw * 0.18, py = y0 + ch * 0.16;
        const ww = cw * 0.64, wh = ch * 0.52;
        x.fillStyle = 'rgba(220,225,230,.35)';
        x.fillRect(px - 3, py - 3, ww + 6, wh + 6);
        x.fillStyle = 'rgba(0,0,0,.55)';
        x.fillRect(px, py, ww, wh);
        const on = floorLit && Math.random() < litRatio;
        const neon = kind === 'cyber' && Math.random() < 0.16;
        const colr = neon ? pick(neonCols) : pick(litCols);
        if (on) {
          const grd = x.createLinearGradient(px, py, px, py + wh);
          grd.addColorStop(0, colr); grd.addColorStop(1, 'rgba(255,220,150,.35)');
          x.fillStyle = grd; x.fillRect(px, py, ww, wh);
          if (Math.random() < 0.4) {
            x.fillStyle = 'rgba(0,0,0,.35)';
            x.fillRect(px, py, ww, wh * (0.25 + Math.random() * 0.4));
          }
          ex.fillStyle = colr; ex.globalAlpha = 0.5 + Math.random() * 0.5;
          ex.fillRect(px, py, ww, wh); ex.globalAlpha = 1;
        } else {
          const grd = x.createLinearGradient(px, py, px + ww, py + wh);
          grd.addColorStop(0, 'rgba(90,120,140,.35)'); grd.addColorStop(1, 'rgba(25,40,55,.9)');
          x.fillStyle = grd; x.fillRect(px, py, ww, wh);
        }
        x.fillStyle = 'rgba(20,25,30,.55)';
        x.fillRect(px + ww * 0.5 - 1, py, 2, wh);
        if (Math.random() < 0.12) {
          x.fillStyle = 'rgba(190,195,200,.55)';
          x.fillRect(px + ww * 0.6, py + wh + 4, ww * 0.35, 8);
        }
      }
      if ((kind === 'concrete' || kind === 'brick' || kind === 'sand') && Math.random() < 0.45) {
        x.fillStyle = 'rgba(30,34,38,.5)';
        x.fillRect(0, y0 + ch * 0.72, W, 5);
        for (let bx = 0; bx < W; bx += 12) x.fillRect(bx, y0 + ch * 0.58, 2, ch * 0.2);
      }
    }
    const gh = H * 0.13;
    x.fillStyle = 'rgba(20,24,30,.9)'; x.fillRect(0, H - gh, W, gh);
    for (let i = 0; i < 4; i++) {
      const sw = W / 4;
      const sgn = pick(['rgba(255,190,120,.85)', 'rgba(140,220,255,.8)', 'rgba(255,120,160,.8)']);
      x.fillStyle = sgn;
      x.fillRect(i * sw + 10, H - gh + 8, sw - 20, gh * 0.32);
      x.fillStyle = 'rgba(10,14,18,.9)';
      x.fillRect(i * sw + 8, H - gh + gh * 0.45, sw - 16, gh * 0.5);
      ex.fillStyle = pick(['#ffc46a', '#8ad8ff', '#ff7aa8']); ex.globalAlpha = 0.75;
      ex.fillRect(i * sw + 10, H - gh + 8, sw - 20, gh * 0.32); ex.globalAlpha = 1;
    }
    this.noise(x, W, H, 5000, 0.06);
    const out = { map: this.tex(c), emi: this.tex(e) };
    this._c[key] = out;
    return out;
  },
  asphalt(kind) {
    const key = 'asph_' + kind;
    if (this._c[key]) return this._c[key];
    const S = 512, c = this.cv(S, S), x = c.getContext('2d');
    x.fillStyle = kind === 'cyber' ? '#0d1117' : '#22262b';
    x.fillRect(0, 0, S, S);
    this.noise(x, S, S, 14000, 0.1);
    x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 1;
    for (let i = 0; i < 26; i++) {
      x.beginPath(); let px = Math.random() * S, py = Math.random() * S; x.moveTo(px, py);
      for (let k = 0; k < 5; k++) { px += rnd(-40, 40); py += rnd(-40, 40); x.lineTo(px, py); }
      x.stroke();
    }
    if (kind === 'cyber') {
      for (let i = 0; i < 18; i++) {
        const col = pick(['#37e6ff', '#ff3ea5', '#ffb02e', '#8a5cff']);
        const g = x.createLinearGradient(0, 0, 0, S);
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, col + '55'); g.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = g; x.fillRect(Math.random() * S, 0, rnd(6, 26), S);
      }
    }
    this._c[key] = this.tex(c);
    return this._c[key];
  },
  ground(kind) {
    const key = 'gr_' + kind;
    if (this._c[key]) return this._c[key];
    const S = 512, c = this.cv(S, S), x = c.getContext('2d');
    if (kind === 'sand') {
      x.fillStyle = '#b39a70'; x.fillRect(0, 0, S, S);
      this.noise(x, S, S, 26000, 0.12);
      for (let i = 0; i < 60; i++) {
        x.strokeStyle = 'rgba(150,125,85,.25)'; x.lineWidth = rnd(1, 3); x.beginPath();
        const y = Math.random() * S; x.moveTo(0, y);
        for (let px = 0; px <= S; px += 40) x.lineTo(px, y + Math.sin(px * 0.02 + i) * 5);
        x.stroke();
      }
    } else if (kind === 'snow') {
      x.fillStyle = '#dfe9f0'; x.fillRect(0, 0, S, S);
      this.noise(x, S, S, 30000, 0.16);
      for (let i = 0; i < 40; i++) {
        x.fillStyle = 'rgba(255,255,255,.55)';
        x.beginPath(); x.ellipse(Math.random() * S, Math.random() * S, rnd(20, 70), rnd(10, 40), Math.random() * 3, 0, TAU); x.fill();
      }
    } else if (kind === 'dirt') {
      x.fillStyle = '#9b8f7c'; x.fillRect(0, 0, S, S);
      this.noise(x, S, S, 26000, 0.14);
      for (let i = 0; i < 30; i++) {
        x.fillStyle = 'rgba(120,108,92,.35)';
        x.beginPath(); x.ellipse(Math.random() * S, Math.random() * S, rnd(8, 40), rnd(4, 16), rnd(0, 3), 0, TAU); x.fill();
      }
    } else if (kind === 'grass') {
      x.fillStyle = '#3d4a33'; x.fillRect(0, 0, S, S);
      this.noise(x, S, S, 22000, 0.14);
    } else {
      x.fillStyle = '#2a2f35'; x.fillRect(0, 0, S, S);
      this.noise(x, S, S, 16000, 0.1);
    }
    this._c[key] = this.tex(c);
    return this._c[key];
  },
  neon(text, color, vertical) {
    const W = vertical ? 128 : 512, H = vertical ? 512 : 128;
    const c = this.cv(W, H), x = c.getContext('2d');
    x.clearRect(0, 0, W, H);
    x.font = 'bold ' + (vertical ? 64 : 78) + 'px "Noto Kufi Arabic", Tahoma, sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.shadowColor = color; x.shadowBlur = 26; x.fillStyle = color;
    if (vertical) {
      const chars = text.split('');
      chars.forEach((ch, i) => x.fillText(ch, W / 2, H / (chars.length + 1) * (i + 1)));
    } else x.fillText(text, W / 2, H / 2);
    x.shadowBlur = 10; x.fillStyle = '#ffffff'; x.globalAlpha = 0.8;
    if (!vertical) x.fillText(text, W / 2, H / 2);
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 2;
    return t;
  },
  sky(top, mid, bottom) {
    const c = this.cv(8, 256), x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, top); g.addColorStop(0.55, mid); g.addColorStop(1, bottom);
    x.fillStyle = g; x.fillRect(0, 0, 8, 256);
    const t = new THREE.CanvasTexture(c);
    t.magFilter = THREE.LinearFilter;
    return t;
  }
};

/* ------------------------------- models ------------------------------ */
const Models = {
  db: {}, clips: {},
  ready: false,
  load() {
    if (!THREE.GLTFLoader) return Promise.resolve();
    const L = new THREE.GLTFLoader();
    const names = ['hero', 'soldier', 'gang', 'cop', 'car', 'police', 'drone',
      'hero_rig', 'soldier_rig', 'gang_rig', 'cop_rig', 'civ_rig',
      'hero_crim_rig', 'hero_frozen_rig', 'hero_2077_rig',
      'weapon_pistol', 'weapon_sniper', 'weapon_pulse',
      'bld_office', 'bld_apartment', 'bld_shop', 'civ_rig2', 'civ_rig3',
      'armored', 'hover', 'sedan2077', 'prop_crate', 'prop_barrier', 'prop_sign', 'prop_lamp', 'prop_dumpster'];
    return Promise.all(names.map((n) => new Promise((res) => {
      L.load((window.__MODEL_DATA && window.__MODEL_DATA[n]) || ('model-' + n + '.glb'), (g) => {
        const sc = g.scene;
        sc.traverse((o) => {
          if (o.isMesh) {
            o.castShadow = true;
            const c = (o.material && o.material.color) ? o.material.color.getHex() : 0xcccccc;
            const m = new THREE.MeshLambertMaterial({ color: c });
            m.name = (o.material && o.material.name) || '';
            if (o.material && o.material.name === 'glow') { m.color.setHex(0x37e6ff); m.emissive = new THREE.Color(0x37e6ff); m.emissiveIntensity = 1.2; }
            o.material = m;
          }
        });
        Models.db[n] = sc;
        if (g.animations && g.animations.length) {
          Models.clips = Models.clips || {};
          Models.clips[n] = g.animations;
        }
        res();
      }, undefined, () => { res(); });
    }))).then(() => { Models.ready = true; });
  },
  clone(n) { return this.db[n] ? this.db[n].clone(true) : null; }
};

/* -------------------------- geometry builder ------------------------- */
function GeoBuilder() {
  this.pos = []; this.nor = []; this.uv = []; this.idx = []; this.count = 0;
}
GeoBuilder.prototype.box = function (cx, cy, cz, w, h, d, uvScale) {
  const hw = w / 2, hh = h / 2, hd = d / 2;
  const s = uvScale || 1;
  const faces = [
    { n: [0, 0, 1], v: [[-hw, -hh, hd], [hw, -hh, hd], [hw, hh, hd], [-hw, hh, hd]], u: [w * s, h * s] },
    { n: [0, 0, -1], v: [[hw, -hh, -hd], [-hw, -hh, -hd], [-hw, hh, -hd], [hw, hh, -hd]], u: [w * s, h * s] },
    { n: [1, 0, 0], v: [[hw, -hh, hd], [hw, -hh, -hd], [hw, hh, -hd], [hw, hh, hd]], u: [d * s, h * s] },
    { n: [-1, 0, 0], v: [[-hw, -hh, -hd], [-hw, -hh, hd], [-hw, hh, hd], [-hw, hh, -hd]], u: [d * s, h * s] },
    { n: [0, 1, 0], v: [[-hw, hh, hd], [hw, hh, hd], [hw, hh, -hd], [-hw, hh, -hd]], u: [w * s, d * s] },
    { n: [0, -1, 0], v: [[-hw, -hh, -hd], [hw, -hh, -hd], [hw, -hh, hd], [-hw, -hh, hd]], u: [w * s, d * s] }
  ];
  for (let f = 0; f < 6; f++) {
    const F = faces[f];
    const base = this.count;
    for (let i = 0; i < 4; i++) {
      this.pos.push(cx + F.v[i][0], cy + F.v[i][1], cz + F.v[i][2]);
      this.nor.push(F.n[0], F.n[1], F.n[2]);
    }
    const us = F.u[0], vs = F.u[1];
    this.uv.push(0, 0, us, 0, us, vs, 0, vs);
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    this.count += 4;
  }
};
GeoBuilder.prototype.geo = function () {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
  g.setIndex(this.idx);
  g.computeBoundingSphere();
  return g;
};

/* ------------------------------- input ------------------------------- */
const Input = {
  move: { x: 0, y: 0 },
  lookX: 0, lookY: 0,
  fire: false, usePressed: false, jumpPressed: false, reloadPressed: false, sprint: false,
  keys: {},
  init() {
    const self = this;
    addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      self.keys[k] = true;
      if (k === 'r') self.reloadPressed = true;
      if (k === 'e') self.usePressed = true;
      if (k === ' ') { self.jumpPressed = true; e.preventDefault(); }
      if (k === 'escape') Game.togglePause();
    });
    addEventListener('keyup', (e) => { self.keys[e.key.toLowerCase()] = false; });
    addEventListener('blur', () => { self.keys = {}; self.fire = false; });

    const zone = $('stick-zone'), base = $('stick-base'), knob = $('stick-knob');
    let jid = null, bx = 0, by = 0;
    const R = 46;
    const start = (e) => {
      if (jid !== null) return;
      jid = e.pointerId;
      const r = base.getBoundingClientRect();
      bx = r.left + r.width / 2; by = r.top + r.height / 2;
      zone.setPointerCapture(e.pointerId);
      move(e);
    };
    const move = (e) => {
      if (e.pointerId !== jid) return;
      let dx = e.clientX - bx, dy = e.clientY - by;
      const d = hypot(dx, dy);
      if (d > R) { dx = dx / d * R; dy = dy / d * R; }
      knob.style.transform = 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px))';
      self.move.x = dx / R; self.move.y = dy / R;
      self.sprint = d > R * 0.92;
    };
    const end = (e) => {
      if (e.pointerId !== jid) return;
      jid = null; self.move.x = 0; self.move.y = 0; self.sprint = false;
      knob.style.transform = 'translate(-50%,-50%)';
    };
    zone.addEventListener('pointerdown', start);
    zone.addEventListener('pointermove', move);
    zone.addEventListener('pointerup', end);
    zone.addEventListener('pointercancel', end);

    const look = $('look-zone');
    let lid = null, lx = 0, ly = 0;
    look.addEventListener('pointerdown', (e) => {
      lid = e.pointerId; lx = e.clientX; ly = e.clientY;
      look.setPointerCapture(e.pointerId);
    });
    look.addEventListener('pointermove', (e) => {
      if (e.pointerId !== lid) return;
      const s = 0.0032 * (Save.d.settings.sens || 1);
      self.lookX += (e.clientX - lx) * s;
      self.lookY += (e.clientY - ly) * s;
      lx = e.clientX; ly = e.clientY;
    });
    const lend = (e) => { if (e.pointerId === lid) lid = null; };
    look.addEventListener('pointerup', lend);
    look.addEventListener('pointercancel', lend);

    let mid = false;
    $('gl').addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') { mid = true; lx = e.clientX; ly = e.clientY; } });
    addEventListener('pointerup', () => { mid = false; });
    addEventListener('pointermove', (e) => {
      if (!mid || e.pointerType !== 'mouse') return;
      const s = 0.0032 * (Save.d.settings.sens || 1);
      self.lookX += (e.clientX - lx) * s; self.lookY += (e.clientY - ly) * s;
      lx = e.clientX; ly = e.clientY;
    });

    const hold = (id, on, off) => {
      const el = $(id);
      if (!el) return;
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); el.classList.add('on'); on && on(); });
      const up = () => { el.classList.remove('on'); off && off(); };
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      el.addEventListener('pointerleave', up);
    };
    hold('btn-fire', () => { self.fire = true; }, () => { self.fire = false; });
    hold('btn-reload', () => { self.reloadPressed = true; });
    hold('btn-use', () => { self.usePressed = true; });
    hold('btn-jump', () => { self.jumpPressed = true; });
    hold('btn-pause', () => { Game.togglePause(); });

    /* desktop: pointer lock for mouse look + click to fire */
    const canvas = $('gl');
    canvas.addEventListener('click', () => {
      if (!document.pointerLockElement && canvas.requestPointerLock) {
        try { canvas.requestPointerLock(); } catch (err) { /* ignore */ }
      }
    });
    addEventListener('mousemove', (e) => {
      if (document.pointerLockElement !== canvas) return;
      const s = 0.0026 * (Save.d.settings.sens || 1);
      self.lookX += e.movementX * s;
      self.lookY += e.movementY * s;
    });
    canvas.addEventListener('mousedown', (e) => {
      if (e.button === 0 && document.pointerLockElement === canvas) self.fire = true;
    });
    addEventListener('mouseup', (e) => { if (e.button === 0) self.fire = false; });
    addEventListener('contextmenu', (e) => e.preventDefault());
  },
  consumeUse() { const v = this.usePressed; this.usePressed = false; return v; },
  consumeJump() { const v = this.jumpPressed; this.jumpPressed = false; return v; },
  consumeReload() { const v = this.reloadPressed; this.reloadPressed = false; return v; },
  axis() {
    if (Game.debugMove) return Game.debugMove;
    let x = this.move.x, y = this.move.y;
    if (this.keys['w'] || this.keys['arrowup']) y = -1;
    if (this.keys['s'] || this.keys['arrowdown']) y = 1;
    if (this.keys['a'] || this.keys['arrowleft']) x = -1;
    if (this.keys['d'] || this.keys['arrowright']) x = 1;
    if (this.keys['shift']) this.sprint = true;
    return { x: clamp(x, -1, 1), y: clamp(y, -1, 1) };
  },
  look() {
    const l = { x: this.lookX, y: this.lookY };
    this.lookX = 0; this.lookY = 0;
    return l;
  }
};

/* ---------------------------- physics helpers ------------------------ */
function circleVsBoxes(pos, r, boxes) {
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    const nx = clamp(pos.x, b.x1, b.x2), nz = clamp(pos.z, b.z1, b.z2);
    const dx = pos.x - nx, dz = pos.z - nz;
    const d = Math.sqrt(dx * dx + dz * dz);
    if (d < r) {
      if (d < 0.0001) {
        const dl = pos.x - b.x1, dr = b.x2 - pos.x, dt = pos.z - b.z1, db = b.z2 - pos.z;
        const m = Math.min(dl, dr, dt, db);
        if (m === dl) pos.x = b.x1 - r; else if (m === dr) pos.x = b.x2 + r;
        else if (m === dt) pos.z = b.z1 - r; else pos.z = b.z2 + r;
      } else {
        const push = (r - d) / d;
        pos.x += dx * push; pos.z += dz * push;
      }
    }
  }
}
function segmentBlocked(ax, az, bx, bz, boxes) {
  const steps = 8;
  for (let s = 1; s < steps; s++) {
    const t = s / steps;
    const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (x > b.x1 && x < b.x2 && z > b.z1 && z < b.z2) return true;
    }
  }
  return false;
}

/* ------------------------------ world -------------------------------- */
function World(scene, opts) {
  opts = opts || {};
  this.scene = scene;
  this.group = new THREE.Group();
  scene.add(this.group);
  this.colliders = [];
  this.vehicles = [];
  this.enemies = [];
  this.civilians = [];
  this.markers = [];
  this.updaters = [];
  this.animated = [];
  this.bounds = opts.bounds || 260;
  this.kind = opts.kind || 'city';
}
World.prototype.box = function (x, y, z, w, h, d, mat, opts) {
  // static boxes are batched per material and flushed once into a single mesh each
  if (!this._batches) this._batches = {};
  const key = mat.uuid || (mat.id + '');
  let b = this._batches[key];
  if (!b) {
    b = this._batches[key] = { mat: mat, gb: new GeoBuilder(), n: 0 };
    this._batchList = this._batchList || [];
    this._batchList.push(b);
  }
  b.gb.box(x, y, z, w, h, d, 0.3);
  b.n++;
  if (!opts || opts.collide !== false) this.colliders.push({ x1: x - w / 2, z1: z - d / 2, x2: x + w / 2, z2: z + d / 2, h: h, y: y });
  return null;
};
World.prototype.flushBoxes = function () {
  if (!this._batchList) return;
  for (let i = 0; i < this._batchList.length; i++) {
    const b = this._batchList[i];
    if (!b.n) continue;
    const mesh = new THREE.Mesh(b.gb.geo(), b.mat);
    mesh.frustumCulled = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);
    b.n = 0;
  }
};
World.prototype.collide = function (x, z, w, d) {
  this.colliders.push({ x1: x - w / 2, z1: z - d / 2, x2: x + w / 2, z2: z + d / 2, h: 10, y: 0 });
};
World.prototype.update = function (dt, t) {
  if (!this._flushed) { this._flushed = true; this.flushBoxes(); }
  for (let i = 0; i < this.updaters.length; i++) this.updaters[i](dt, t);
};

function addSky(scene, top, mid, bot) {
  const g = new THREE.SphereGeometry(420, 20, 14);
  const m = new THREE.MeshBasicMaterial({ map: TEX.sky(top, mid, bot), side: THREE.BackSide, depthWrite: false, fog: false });
  const mesh = new THREE.Mesh(g, m);
  mesh.renderOrder = -1;
  scene.add(mesh);
  return mesh;
}

/* cloud layer */
const CLOUD_TEX = (function () {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  for (let i = 0; i < 40; i++) {
    const g = x.createRadialGradient(64 + rnd(-30, 30), 64 + rnd(-24, 24), 2, 64, 64, rnd(20, 56));
    g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.beginPath(); x.arc(64 + rnd(-26, 26), 64 + rnd(-20, 20), rnd(18, 44), 0, TAU); x.fill();
  }
  return new THREE.CanvasTexture(c);
})();
function addClouds(scene, count, color, y) {
  const list = [];
  for (let i = 0; i < count; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: CLOUD_TEX, color: color || 0xffffff, transparent: true, opacity: rnd(0.25, 0.5), depthWrite: false, fog: false }));
    const a = rnd(0, TAU), d = rnd(60, 220);
    sp.position.set(Math.cos(a) * d, (y || 70) + rnd(-10, 18), Math.sin(a) * d);
    sp.scale.set(rnd(60, 130), rnd(26, 50), 1);
    scene.add(sp);
    list.push({ sp: sp, speed: rnd(0.3, 1.0) });
  }
  return list;
}
function setupSunShadows(scene, sun, size) {
  sun.castShadow = true;
  sun.shadow.mapSize.width = size || 1024;
  sun.shadow.mapSize.height = size || 1024;
  const d = 45;
  sun.shadow.camera.left = -d; sun.shadow.camera.right = d;
  sun.shadow.camera.top = d; sun.shadow.camera.bottom = -d;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 220;
  sun.shadow.bias = -0.0012;
  sun.shadow.normalBias = 0.03;
  scene.add(sun.target);
}

/* ============================ ACT 1: BASE ============================ */
function buildBase(scene) {
  const W = new World(scene, { bounds: 210, kind: 'base' });
  const sandMat = new THREE.MeshLambertMaterial({ map: TEX.ground('sand') });
  const sandT = sandMat.map.clone(); sandT.needsUpdate = true; sandT.repeat.set(24, 24); sandMat.map = sandT;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(460, 460), sandMat);
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const wallMat = new THREE.MeshLambertMaterial({ map: TEX.facade('sand', 0.05).map });
  const tentMat = new THREE.MeshLambertMaterial({ color: 0x6d7350 });
  const metalMat = new THREE.MeshLambertMaterial({ color: 0x555b60 });
  const crateMat = new THREE.MeshLambertMaterial({ color: 0x6a5a3a });
  const bagMat = new THREE.MeshLambertMaterial({ color: 0x9c8f6b });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x2a2d31 });
  const rockMat = new THREE.MeshLambertMaterial({ color: 0x8a7a5f });

  const wallH = 3.4, wallT = 0.8, half = 78;
  W.box(-half, wallH / 2, 0, wallT, wallH, half * 2, wallMat);
  W.box(half, wallH / 2, 0, wallT, wallH, half * 2, wallMat);
  W.box(0, wallH / 2, -half, half * 2, wallH, wallT, wallMat);
  W.box(-40, wallH / 2, half, 76, wallH, wallT, wallMat);
  W.box(40, wallH / 2, half, 76, wallH, wallT, wallMat);
  W.box(-40, 4.5, half, 5, 9, 5, wallMat);
  W.box(40, 4.5, half, 5, 9, 5, wallMat);

  for (let i = 0; i < 4; i++) {
    const x = -42 + i * 28;
    W.box(x, 2.4, 56, 20, 4.8, 12, wallMat);
    W.box(x, 5.1, 56, 21, 0.4, 13, darkMat, { collide: false });
    W.box(x, 1.2, 49.9, 3, 2.4, 0.3, darkMat, { collide: false });
    for (let k = -1; k <= 1; k++) {
      W.box(x + k * 6, 2.6, 49.95, 2.4, 1.4, 0.2, new THREE.MeshBasicMaterial({ color: 0x2b3a45 }), { collide: false });
    }
  }
  for (let i = 0; i < 3; i++) {
    const g = new THREE.ConeGeometry(6, 4.2, 4);
    const t = new THREE.Mesh(g, tentMat);
    t.position.set(-58 + i * 13, 2.1, 26);
    t.rotation.y = Math.PI / 4;
    W.group.add(t);
    W.collide(-58 + i * 13, 26, 8, 8);
  }
  const twX = -66, twZ = -30;
  for (let i = 0; i < 4; i++) {
    const dx = (i % 2 ? 1 : -1) * 2.4, dz = (i < 2 ? 1 : -1) * 2.4;
    W.box(twX + dx, 6, twZ + dz, 0.6, 12, 0.6, metalMat);
  }
  W.box(twX, 12.4, twZ, 7, 0.6, 7, metalMat);
  W.box(twX, 13.6, twZ, 6.6, 2, 6.6, new THREE.MeshLambertMaterial({ color: 0x3d4a35 }), { collide: false });
  W.collide(twX, twZ, 6, 6);

  const cratePos = [[-6, 40], [-3, 42], [-9, 43], [8, 38], [11, 41], [-14, 36], [16, 34], [-20, 44], [22, 44]];
  cratePos.forEach((p, i) => {
    const h = i % 3 === 0 ? 1.3 : 1.0;
    W.box(p[0], h / 2, p[1], 1.3, h, 1.3, i % 2 ? crateMat : new THREE.MeshLambertMaterial({ color: 0x5d6b46 }));
  });
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * TAU;
    W.box(Math.cos(a) * 9, 0.5, 24 + Math.sin(a) * 9, 2.2, 1, 1.1, bagMat);
  }
  [[-24, 18, 0.3], [26, 20, -0.4], [-8, -10, 1.6]].forEach((t) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.6, 7), new THREE.MeshLambertMaterial({ color: 0x4d5a3d }));
    body.position.y = 1.4; g.add(body);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(3, 1.6, 2.4), new THREE.MeshLambertMaterial({ color: 0x3c4630 }));
    cab.position.set(0, 1.6, -3.6); g.add(cab);
    for (let i = 0; i < 4; i++) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.4, 8), darkMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(i % 2 ? 1.5 : -1.5, 0.6, i < 2 ? 2.4 : -2.6);
      g.add(w);
    }
    g.position.set(t[0], 0, t[1]); g.rotation.y = t[2];
    W.group.add(g);
    W.collide(t[0], t[1], 4, 7.5);
  });

  const rangeZ = -6;
  W.box(0, 1.4, rangeZ - 26, 60, 2.8, 2, bagMat);
  W.rangeTargets = [];
  for (let i = 0; i < 5; i++) {
    const x = -16 + i * 8;
    W.rangeTargets.push({ x: x, z: rangeZ - 24 });
  }

  const cx = 20, cz = -62;
  W.box(cx, 2.2, cz, 26, 4.4, 18, wallMat);
  W.box(cx + 18, 3, cz + 2, 14, 6, 12, wallMat);
  W.box(cx - 18, 2.6, cz - 4, 12, 5.2, 14, wallMat);
  W.box(cx, 1.6, cz + 12, 26, 3.2, 0.7, bagMat);
  W.box(cx - 12, 1.6, cz + 4, 0.7, 3.2, 16, bagMat);
  for (let i = 0; i < 6; i++) W.box(cx - 10 + i * 4, 0.6, cz + 13.4, 2.2, 1.2, 1.2, bagMat);

  const rockIM = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 6), rockMat, 14);
  const rd = new THREE.Object3D();
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * TAU + 0.2;
    const d = 235 + rnd(-20, 30);
    const rw = rnd(45, 85), rh = rnd(34, 62);
    rd.position.set(Math.cos(a) * d, 0, Math.sin(a) * d);
    rd.rotation.set(0, rnd(0, TAU), 0);
    rd.scale.set(rw, rh, rw);
    rd.updateMatrix(); rockIM.setMatrixAt(i, rd.matrix);
  }
  rockIM.instanceMatrix.needsUpdate = true;
  W.group.add(rockIM);

  const dirtTex = TEX.ground('dirt').clone(); dirtTex.needsUpdate = true; dirtTex.repeat.set(2, 16);
  const roadMat2 = new THREE.MeshLambertMaterial({ map: dirtTex, color: 0x9c9184 });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(9, 120), roadMat2);
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0.05, 4); road.receiveShadow = true; W.group.add(road);
  const dirtTex2 = dirtTex.clone(); dirtTex2.needsUpdate = true; dirtTex2.repeat.set(10, 2);
  const road2 = new THREE.Mesh(new THREE.PlaneGeometry(70, 9), new THREE.MeshLambertMaterial({ map: dirtTex2, color: 0x9c9184 }));
  road2.rotation.x = -Math.PI / 2; road2.position.set(0, 0.05, -20); W.group.add(road2);
  const dashIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.35, 0.02, 3), new THREE.MeshBasicMaterial({ color: 0xd8cfae }), 12);
  const dd = new THREE.Object3D();
  for (let i = 0; i < 12; i++) {
    dd.position.set(0, 0.1, 55 - i * 9);
    dd.rotation.set(0, 0, 0); dd.scale.set(1, 1, 1);
    dd.updateMatrix(); dashIM.setMatrixAt(i, dd.matrix);
  }
  dashIM.instanceMatrix.needsUpdate = true;
  W.group.add(dashIM);
  const barrierMat = new THREE.MeshLambertMaterial({ color: 0xb9b09a });
  for (let i = 0; i < 10; i++) W.box(-7.5, 0.5, 40 - i * 7, 0.6, 1, 3.4, barrierMat);
  const barrelMat = new THREE.MeshLambertMaterial({ color: 0x8a5a34 });
  const barrelMat2 = new THREE.MeshLambertMaterial({ color: 0x4a5a44 });
  const barrelSpots = [[-12, 30], [-13.4, 31.2], [-11, 32], [14, 28], [15.2, 29.4], [-18, -4], [22, -6], [23, 0], [-24, 8]];
  const barrelIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.42, 0.42, 1.05, 12), barrelMat, barrelSpots.length);
  const bd = new THREE.Object3D();
  const barrelCol = new THREE.Color();
  barrelSpots.forEach((p2, i) => {
    bd.position.set(p2[0], 0.52, p2[1]);
    bd.rotation.set(0, rnd(0, TAU), 0); bd.scale.set(1, 1, 1);
    bd.updateMatrix(); barrelIM.setMatrixAt(i, bd.matrix);
    barrelCol.setHex(i % 2 ? 0x8a5a34 : 0x4a5a44);
    barrelIM.setColorAt(i, barrelCol);
    W.collide(p2[0], p2[1], 0.9, 0.9);
  });
  barrelIM.instanceMatrix.needsUpdate = true;
  if (barrelIM.instanceColor) barrelIM.instanceColor.needsUpdate = true;
  W.group.add(barrelIM);
  [[-30, 10], [30, 10], [-30, -30], [30, -30]].forEach((p2) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 9, 6), metalMat);
    pole.position.set(p2[0], 4.5, p2[1]); W.group.add(pole);
    const head = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.35, 0.9), new THREE.MeshBasicMaterial({ color: 0xfff4cf }));
    head.position.set(p2[0], 9.1, p2[1]); W.group.add(head);
    W.collide(p2[0], p2[1], 0.8, 0.8);
  });
  const netMat = new THREE.MeshLambertMaterial({ color: 0x4c5537, transparent: true, opacity: 0.92 });
  [[-6, 40, 6, 4], [8, 38, 5, 3.4]].forEach((n) => {
    const net = new THREE.Mesh(new THREE.PlaneGeometry(n[2], n[3]), netMat);
    net.rotation.x = -Math.PI / 2 + 0.18; net.position.set(n[0], 1.9, n[1]); W.group.add(net);
  });
  [[-50, 44], [46, 40], [-2, -40]].forEach((a) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 7, 5), metalMat);
    pole.position.set(a[0], 3.5, a[1]); W.group.add(pole);
    for (let i = 0; i < 3; i++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.05, 0.05), metalMat);
      bar.position.set(a[0], 4 + i * 1.1, a[1]); W.group.add(bar);
    }
  });
  const pad = new THREE.Mesh(new THREE.CircleGeometry(7, 24), new THREE.MeshLambertMaterial({ color: 0x4a4a44 }));
  pad.rotation.x = -Math.PI / 2; pad.position.set(-34, 0.06, 44); W.group.add(pad);
  const padH = new THREE.Mesh(new THREE.RingGeometry(5.2, 5.8, 24), new THREE.MeshBasicMaterial({ color: 0xd8cfae }));
  padH.rotation.x = -Math.PI / 2; padH.position.set(-34, 0.08, 44); W.group.add(padH);
  // palms: instanced trunks + curved fronds (one draw call each)
  const palmSpots = [[-9, 30], [9, 22], [-9, 12], [9, 2], [-9, -8], [9, -16], [-9, -28], [9, -36]];
  const palmTrunk = new THREE.MeshLambertMaterial({ color: 0x6b5a3e });
  const palmLeaf = new THREE.MeshLambertMaterial({ color: 0x35592f, side: THREE.DoubleSide });
  function frondGeo(len, width, droop) {
    const seg = 7, pos = [], idx = [];
    for (let i = 0; i <= seg; i++) {
      const t = i / seg;
      const x = len * t;
      const y = -droop * t * t;
      const w = width * Math.sin(Math.PI * Math.min(1, t * 1.15)) * (1 - t * 0.35) + 0.02;
      pos.push(x, y, -w, x, y + 0.05, 0, x, y, w);
    }
    for (let i = 0; i < seg; i++) {
      const a = i * 3, b = (i + 1) * 3;
      idx.push(a, b, a + 1, b, b + 1, a + 1, a + 1, b + 1, a + 2, b + 1, b + 2, a + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  const trunkIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.28, 1, 8), palmTrunk, palmSpots.length);
  const FR = 11;
  const frondIM = new THREE.InstancedMesh(frondGeo(3.4, 0.62, 1.35), palmLeaf, palmSpots.length * FR);
  const dummy = new THREE.Object3D();
  let fi = 0;
  palmSpots.forEach((p2, i) => {
    const h = rnd(6, 9);
    dummy.position.set(p2[0], h / 2, p2[1]);
    dummy.rotation.set(0, rnd(0, TAU), 0);
    dummy.scale.set(1, h, 1);
    dummy.updateMatrix(); trunkIM.setMatrixAt(i, dummy.matrix);
    for (let k = 0; k < FR; k++) {
      const a = k / FR * TAU + rnd(-0.14, 0.14);
      dummy.position.set(p2[0], h - 0.15, p2[1]);
      dummy.rotation.set(0, a, 0);
      dummy.rotateZ(rnd(0.42, 0.86));
      dummy.scale.set(rnd(0.85, 1.15), rnd(0.85, 1.15), 1);
      dummy.updateMatrix(); frondIM.setMatrixAt(fi++, dummy.matrix);
    }
    W.collide(p2[0], p2[1], 0.7, 0.7);
  });
  trunkIM.instanceMatrix.needsUpdate = true;
  frondIM.instanceMatrix.needsUpdate = true;
  W.group.add(trunkIM); W.group.add(frondIM);

  const sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xffe0a0, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  sunSprite.scale.set(90, 90, 1);
  sunSprite.position.set(150, 120, 90);
  scene.add(sunSprite);

  scene.add(new THREE.HemisphereLight(0xa8c8e8, 0x8a7550, 0.5));
  const sun = new THREE.DirectionalLight(0xfff0cc, 1.75);
  sun.position.set(60, 90, 40);
  scene.add(sun);
  setupSunShadows(scene, sun, 1024);
  ground.receiveShadow = true;
  W.sun = sun;
  W.clouds = addClouds(scene, 9, 0xffffff, 95);
  scene.fog = new THREE.Fog(0xd9c7a3, 70, 300);
  scene.background = new THREE.Color(0xd9c7a3);
  addSky(scene, '#5d8fc4', '#cfe0ea', '#e8dcc2');

  W.spawn = new THREE.Vector3(0, 0, 34);
  W.range = new THREE.Vector3(0, 0, rangeZ - 12);
  W.compound = new THREE.Vector3(cx, 0, cz + 16);
  W.tower = new THREE.Vector3(twX, 0, twZ);
  return W;
}

/* ============================ ACT 2/4: CITY ========================== */
const BLD_TYPES = { bld_office: 39.6, bld_apartment: 22.4, bld_shop: 12.0 };

function mergeModelGroup(src, placements) {
  src.updateMatrixWorld(true);
  const buckets = {};
  src.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    const col = (o.material && o.material.color) ? o.material.color.getHex() : 0xcccccc;
    const emis = (o.material && o.material.emissive && o.material.emissive.getHex() !== 0) ? 'e' : '';
    const key = col + emis;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    const local = o.matrixWorld.clone();
    const arr = (buckets[key] = buckets[key] || []);
    for (let i = 0; i < placements.length; i++) {
      const gg = g.clone();
      gg.applyMatrix4(placements[i].clone().multiply(local));
      arr.push(gg);
    }
  });
  const out = [];
  Object.keys(buckets).forEach((k) => {
    const list = buckets[k];
    let total = 0;
    for (let i = 0; i < list.length; i++) total += list[i].attributes.position.count;
    const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), uv = new Float32Array(total * 2);
    let o3 = 0, o2 = 0;
    for (let i = 0; i < list.length; i++) {
      const g = list[i];
      pos.set(g.attributes.position.array, o3);
      nor.set(g.attributes.normal.array, o3);
      if (g.attributes.uv) uv.set(g.attributes.uv.array, o2);
      o3 += g.attributes.position.count * 3; o2 += g.attributes.position.count * 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.computeBoundingSphere();
    out.push({ geo: geo, color: parseInt(k, 10), emissive: k.indexOf('e') > 0 });
  });
  return out;
}

function buildCity(scene, opts) {
  const cyber = !!opts.cyber;
  const night = cyber ? 1 : 0.22;
  const W = new World(scene, { bounds: 300, kind: cyber ? 'cyber' : 'city' });
  const N = 5, B = 46, R = 17, cell = B + R;
  const half = N * cell / 2;

  const roadTex = TEX.asphalt(cyber ? 'cyber' : 'day').clone();
  roadTex.needsUpdate = true; roadTex.repeat.set(26, 26);
  const roadMat = new THREE.MeshLambertMaterial({ map: roadTex });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(half * 2 + 220, half * 2 + 220), roadMat);
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const kinds = cyber ? ['cyber', 'glass', 'cyber'] : ['concrete', 'brick', 'glass'];
  const tints = [0xffffff, 0xd6dde4, 0xc9b8a4, 0xb9c4cc];
  const mats = kinds.map((k, i) => {
    const f = TEX.facade(k, night);
    return new THREE.MeshLambertMaterial({
      map: f.map, color: tints[i % tints.length],
      emissive: 0xffffff, emissiveMap: f.emi,
      emissiveIntensity: cyber ? 0.55 : 0.28
    });
  });
  const builders = mats.map(() => new GeoBuilder());
  const sidewalkB = new GeoBuilder();
  const lineB = new GeoBuilder();
  const sideMat = new THREE.MeshLambertMaterial({ color: cyber ? 0x2a3340 : 0x6f757a });
  const lineMat = new THREE.MeshBasicMaterial({ color: cyber ? 0x2ce6ff : 0xd9d2a8 });

  const reserved = opts.reserved || {};
  const bldPlace = {};
  const bldOrder = ['bld_office', 'bld_apartment', 'bld_shop', 'bld_apartment', 'bld_shop'];
  let bldOrderI = 0;
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      const bx = -half + i * cell + cell / 2;
      const bz = -half + j * cell + cell / 2;
      const key = i + ',' + j;
      sidewalkB.box(bx, 0.12, bz, B + 6, 0.24, B + 6, 0.5);
      if (reserved[key]) continue;
      const nb = rndi(2, 4);
      for (let k = 0; k < nb; k++) {
        const w = rnd(9, 17), d = rnd(9, 17);
        const px = bx + rnd(-B / 2 + w / 2 + 2, B / 2 - w / 2 - 2);
        const pz = bz + rnd(-B / 2 + d / 2 + 2, B / 2 - d / 2 - 2);
        const h = cyber ? rnd(16, 62) : rnd(9, 34);
        W.collide(px, pz, w, d);
        const near = Math.abs(i - 2) <= 1 && Math.abs(j - 2) <= 1;
        if (!near || !Models.db['bld_office']) {
          const bi2 = k % mats.length;
          builders[bi2].box(px, h / 2, pz, w, h, d, 0.16);
          for (let ly = 6; ly < h - 2; ly += 7) builders[bi2].box(px, ly, pz, w + 0.5, 0.28, d + 0.5, 0.5);
          builders[bi2].box(px, h + 0.5, pz - d / 2, w + 0.4, 1.0, 0.4, 0.5);
          builders[bi2].box(px, h + 0.5, pz + d / 2, w + 0.4, 1.0, 0.4, 0.5);
          continue;
        }
        const tname = bldOrder[(bldOrderI++) % bldOrder.length];
        const th = BLD_TYPES[tname];
        const sy = clamp(h / th, 0.55, 2.4);
        const m4 = new THREE.Matrix4();
        m4.compose(
          new THREE.Vector3(px, 0, pz),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rndi(0, 3) * Math.PI / 2, 0)),
          new THREE.Vector3(clamp(w / (tname === 'bld_shop' ? 16 : tname === 'bld_office' ? 15 : 12), 0.6, 1.5), sy, clamp(d / (tname === 'bld_shop' ? 12 : tname === 'bld_office' ? 15 : 13), 0.6, 1.5))
        );
        (bldPlace[tname] = bldPlace[tname] || []).push(m4);
      }
      for (let s = -1; s <= 1; s += 2) {
        for (let t = -B / 2; t < B / 2; t += 8) {
          lineB.box(bx + t, 0.03, bz + s * (B / 2 + 5), 3.6, 0.06, 0.4, 1);
          lineB.box(bx + s * (B / 2 + 5), 0.03, bz + t, 0.4, 0.06, 3.6, 1);
        }
      }
    }
  }
  Object.keys(bldPlace).forEach((tname) => {
    const src = Models.db[tname];
    if (!src || !bldPlace[tname].length) return;
    const merged = mergeModelGroup(src, bldPlace[tname]);
    merged.forEach((b) => {
      const mm = new THREE.MeshLambertMaterial({ color: b.color });
      if (!b.emissive && TEX.wallNoise) { mm.map = TEX.wallNoise(); mm.map.repeat.set(3, 3); }
      if (cyber && !b.emissive) {
        const lum = ((b.color >> 16 & 255) * 0.3 + (b.color >> 8 & 255) * 0.6 + (b.color & 255) * 0.1) / 255;
        if (lum < 0.28) {
          // glass: the lit thing at night
          mm.color.setHex(0x0b1018);
          mm.emissive = new THREE.Color(0xbfe6ff);
          mm.emissiveIntensity = 1.15;
          mm.map = null;
        } else {
          // walls: near-black at night so the windows read
          mm.color.setHex(b.color).multiplyScalar(0.17);
          mm.map = null;
        }
      } else if (cyber && b.emissive) {
        mm.emissiveIntensity = 1.6;
      }
      if (b.emissive) { mm.emissive = new THREE.Color(b.color); mm.emissiveIntensity = cyber ? 1.1 : 0.5; }
      const mesh = new THREE.Mesh(b.geo, mm);
      mesh.receiveShadow = true;
      mesh.castShadow = false;
      W.group.add(mesh);
    });
  });
  mats.forEach((m, i) => {
    if (builders[i].count === 0) return;
    const mesh = new THREE.Mesh(builders[i].geo(), m);
    mesh.frustumCulled = true;
    W.group.add(mesh);
  });
  W.group.add(new THREE.Mesh(sidewalkB.geo(), sideMat));
  W.group.add(new THREE.Mesh(lineB.geo(), lineMat));

  const poleB = new GeoBuilder();
  const lampMat = new THREE.MeshBasicMaterial({ color: cyber ? 0x66f0ff : 0xfff0c0 });
  const lampPos = [];
  for (let i = 0; i <= N; i++) {
    for (let j = 0; j <= N; j++) {
      const x = -half + i * cell, z = -half + j * cell;
      poleB.box(x + 2, 3, z + 2, 0.22, 6, 0.22, 1);
      poleB.box(x + 2, 6.05, z + 2, 1.6, 0.18, 0.35, 1);
      lampPos.push({ x: x + 2.8, y: 5.95, z: z + 2 });
    }
  }
  W.group.add(new THREE.Mesh(poleB.geo(), new THREE.MeshLambertMaterial({ color: 0x33393f })));
  const lamps = new THREE.InstancedMesh(new THREE.BoxGeometry(0.7, 0.14, 0.4), lampMat, lampPos.length);
  const m4 = new THREE.Matrix4();
  lampPos.forEach((p, i) => { m4.makeTranslation(p.x, p.y, p.z); lamps.setMatrixAt(i, m4); });
  W.group.add(lamps);

  if (cyber) {
    const words = [['سراج', '#37e6ff'], ['نيون', '#ff3ea5'], ['٢٠٧٧', '#ffb02e'], ['سوق', '#8a5cff'], ['حياة', '#37e6ff'], ['ممنوع', '#ff3ea5']];
    for (let i = 0; i < 12; i++) {
      const w = pick(words);
      const tex = TEX.neon(w[0], w[1], Math.random() < 0.4);
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(Math.random() < 0.4 ? 3 : 8, Math.random() < 0.4 ? 12 : 2), mat);
      const a = rnd(0, TAU), d = rnd(30, half - 6);
      pl.position.set(Math.cos(a) * d, rnd(6, 22), Math.sin(a) * d);
      pl.lookAt(0, pl.position.y, 0);
      W.group.add(pl);
      W.animated.push({ mesh: pl, kind: 'flicker', seed: rnd(0, 10) });
    }
    for (let i = 0; i < 5; i++) {
      const g = new THREE.TorusGeometry(rnd(4, 7), 0.12, 6, 24);
      const m = new THREE.MeshBasicMaterial({ color: pick([0x37e6ff, 0xff3ea5, 0x8a5cff]), transparent: true, opacity: 0.75, fog: false });
      const t = new THREE.Mesh(g, m);
      const a = rnd(0, TAU), d = rnd(40, 90);
      t.position.set(Math.cos(a) * d, rnd(14, 30), Math.sin(a) * d);
      t.rotation.x = Math.PI / 2;
      W.group.add(t);
      W.animated.push({ mesh: t, kind: 'spin', speed: rnd(0.2, 0.6) });
    }
  }

  if (!cyber) {
    const trunkB = new GeoBuilder(), leafB = new GeoBuilder();
    for (let i = 0; i < 26; i++) {
      const a = rnd(0, TAU), d = rnd(20, half);
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      trunkB.box(x, 1.6, z, 0.5, 3.2, 0.5, 1);
      leafB.box(x, 4.4, z, 4.4, 3.4, 4.4, 1);
      W.collide(x, z, 1.2, 1.2);
    }
    W.group.add(new THREE.Mesh(trunkB.geo(), new THREE.MeshLambertMaterial({ color: 0x4a3a2a })));
    W.group.add(new THREE.Mesh(leafB.geo(), new THREE.MeshLambertMaterial({ color: 0x33502f })));
  }

  if (cyber) {
    scene.fog = new THREE.FogExp2(0x0a1018, 0.0075);
    scene.background = new THREE.Color(0x070b12);
    addSky(scene, '#04060c', '#0a1424', '#12243a');
    scene.add(new THREE.HemisphereLight(0x2a4a6a, 0x0a0d12, 0.55));
    const starGeo = new THREE.BufferGeometry();
    const sp2 = new Float32Array(600 * 3);
    for (let i = 0; i < 600; i++) {
      const a = rnd(0, TAU), el = rnd(0.08, 1.3), rr = 380;
      sp2[i * 3] = Math.cos(a) * Math.cos(el) * rr;
      sp2[i * 3 + 1] = Math.sin(el) * rr;
      sp2[i * 3 + 2] = Math.sin(a) * Math.cos(el) * rr;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(sp2, 3));
    scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xbfd8ff, size: 1.4, sizeAttenuation: false, transparent: true, opacity: 0.8, fog: false })));
    const moon = new THREE.DirectionalLight(0x9fd8ff, 0.55);
    moon.position.set(-40, 80, 30);
    scene.add(moon);
    W.neon = [];
    const neonCols = [0xff2f9e, 0x2ce6ff, 0xff8a2a, 0x7b5cff];
    for (let i = 0; i < 4; i++) {
      const L = new THREE.PointLight(neonCols[i], 1.6, 26, 2);
      L.position.set(0, 6, 0);
      scene.add(L);
      W.neon.push(L);
    }
  } else {
    scene.fog = new THREE.Fog(0xbfa98e, 60, 260);
    scene.background = new THREE.Color(0xc9a98a);
    addSky(scene, '#3a5b8a', '#c98f6a', '#f0c79a');
    scene.add(new THREE.HemisphereLight(0xffdcb4, 0x2f3138, 0.95));
    const fill2 = new THREE.DirectionalLight(0x9fc0ff, 0.5);
    fill2.position.set(60, 30, -40);
    scene.add(fill2);
    const sun = new THREE.DirectionalLight(0xffb877, 2.35);
    sun.position.set(-70, 22, 30);
    scene.add(sun);
    setupSunShadows(scene, sun, 1024);
    sun.shadow.camera.left = -34; sun.shadow.camera.right = 34;
    sun.shadow.camera.top = 34; sun.shadow.camera.bottom = -34;
    ground.receiveShadow = true;
    W.sun = sun;
    W.sunOffset = new THREE.Vector3(-62, 44, 26);
    W.clouds = addClouds(scene, 10, 0xffd9b0, 90);
  }

  // ---- street dressing: props and parked cars along the main avenue
  const propDefs = [
    ['prop_lamp', 8, 1.0], ['prop_barrier', 6, 1.0], ['prop_crate', 5, 0.9],
    ['prop_sign', 4, 1.0], ['prop_dumpster', 4, 1.0]
  ];
  propDefs.forEach((def) => {
    const src = Models.db[def[0]];
    if (!src) return;
    let geo = null, mat0 = null;
    src.traverse((o) => { if (o.isMesh && !geo) { geo = o.geometry; mat0 = o.material; } });
    if (!geo) return;
    const im = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: mat0 && mat0.color ? mat0.color.getHex() : 0x888888 }), def[1]);
    const dd = new THREE.Object3D();
    for (let i = 0; i < def[1]; i++) {
      const side = i % 2 ? 1 : -1;
      const zz = 60 - i * 22;
      dd.position.set(side * (B / 2 + 9 + (i % 3) * 1.4), 0, zz);
      dd.rotation.set(0, rnd(0, TAU), 0);
      dd.scale.setScalar(def[2]);
      dd.updateMatrix(); im.setMatrixAt(i, dd.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
    im.castShadow = false; im.receiveShadow = true;
    W.group.add(im);
  });
  const parkKinds = cyber ? ['hover', 'sedan2077', 'hover', 'sedan2077'] : ['sedan', 'armored', 'sedan'];
  parkKinds.forEach((k, i) => {
    const side = i % 2 ? 1 : -1;
    const px = side * (B / 2 + 10.5), pz = 48 - i * 26;
    const ang = side > 0 ? Math.PI : 0;
    const col = pick([0x8a2f2f, 0x2f3f6a, 0x6a6a6a, 0x1f5f4f]);
    const mesh = makeCarMesh(col, k);
    mesh.position.set(px, 0, pz);
    mesh.rotation.y = ang;
    W.group.add(mesh);
    W.vehicles.push({ mesh: mesh, pos: new THREE.Vector3(px, 0, pz), angle: ang, speed: 0, kind: k, color: col, isPolice: false, driver: null, hp: 100, sirenT: 0, parked: true });
    W.collide(px, pz, 2.4, 5.6);
  });

  W.spawn = new THREE.Vector3(31.5, 0, 94.5);
  W.half = half; W.cell = cell; W.N = N;
  return W;
}

/* ============================== weapons ============================== */
const WEAPONS = {
  pistol: { name: 'مسدس', dmg: 34, mag: 12, rpm: 260, spread: 0.022, range: 60, reload: 1.2, auto: false, sfx: 'shot2' },
  rifle: { name: 'بندقية', dmg: 26, mag: 30, rpm: 560, spread: 0.016, range: 95, reload: 1.9, auto: true, sfx: 'shot' },
  smg: { name: 'رشاش', dmg: 17, mag: 40, rpm: 780, spread: 0.03, range: 55, reload: 1.7, auto: true, sfx: 'shot2' },
  pulse: { name: 'بندقية نبض', dmg: 46, mag: 24, rpm: 380, spread: 0.008, range: 130, reload: 1.5, auto: true, sfx: 'laser' }
};

/* =============================== effects ============================= */
const FX = {
  scene: null, lineGeo: null, lineMesh: null, lines: [], maxLines: 48,
  sparks: null, sparkPos: null, sparkLife: [], sparkVel: [], sparkMax: 160, sparkIdx: 0,
  flashes: [],
  init(scene) {
    this.scene = scene;
    this.lines = [];
    const pos = new Float32Array(this.maxLines * 6);
    const col = new Float32Array(this.maxLines * 6);
    this.lineGeo = new THREE.BufferGeometry();
    this.lineGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.lineGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    this.lineMesh = new THREE.LineSegments(this.lineGeo, mat);
    this.lineMesh.frustumCulled = false;
    scene.add(this.lineMesh);
    for (let i = 0; i < this.maxLines; i++) this.lines.push({ life: 0, a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Color() });

    const sp = new Float32Array(this.sparkMax * 3);
    this.sparkPos = sp;
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    const sm = new THREE.PointsMaterial({ color: 0xffd08a, size: 0.14, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    this.sparks = new THREE.Points(sg, sm);
    this.sparks.frustumCulled = false;
    scene.add(this.sparks);
    for (let i = 0; i < this.sparkMax; i++) { this.sparkLife.push(0); this.sparkVel.push(new THREE.Vector3()); sp[i * 3 + 1] = -999; }
    this.flashes = [];
  },
  tracer(a, b, color) {
    let slot = null;
    for (let i = 0; i < this.maxLines; i++) if (this.lines[i].life <= 0) { slot = this.lines[i]; break; }
    if (!slot) slot = this.lines[0];
    slot.a.copy(a); slot.b.copy(b); slot.life = 0.07; slot.c.set(color || 0xffe0a0);
  },
  spark(p, n, color) {
    for (let i = 0; i < (n || 5); i++) {
      const idx = this.sparkIdx = (this.sparkIdx + 1) % this.sparkMax;
      this.sparkLife[idx] = rnd(0.15, 0.4);
      this.sparkPos[idx * 3] = p.x; this.sparkPos[idx * 3 + 1] = p.y; this.sparkPos[idx * 3 + 2] = p.z;
      this.sparkVel[idx].set(rnd(-3, 3), rnd(0.5, 4), rnd(-3, 3));
    }
  },
  update(dt) {
    const pos = this.lineGeo.attributes.position.array;
    const col = this.lineGeo.attributes.color.array;
    for (let i = 0; i < this.maxLines; i++) {
      const L = this.lines[i];
      if (L.life > 0) {
        L.life -= dt;
        const k = clamp(L.life / 0.07, 0, 1);
        pos[i * 6] = L.a.x; pos[i * 6 + 1] = L.a.y; pos[i * 6 + 2] = L.a.z;
        pos[i * 6 + 3] = L.b.x; pos[i * 6 + 4] = L.b.y; pos[i * 6 + 5] = L.b.z;
        col[i * 6] = L.c.r * k; col[i * 6 + 1] = L.c.g * k; col[i * 6 + 2] = L.c.b * k;
        col[i * 6 + 3] = L.c.r * k * 0.4; col[i * 6 + 4] = L.c.g * k * 0.4; col[i * 6 + 5] = L.c.b * k * 0.4;
      } else {
        pos[i * 6] = pos[i * 6 + 3] = 0;
        pos[i * 6 + 1] = pos[i * 6 + 4] = -999;
        pos[i * 6 + 2] = pos[i * 6 + 5] = 0;
      }
    }
    this.lineGeo.attributes.position.needsUpdate = true;
    this.lineGeo.attributes.color.needsUpdate = true;

    let any = false;
    for (let i = 0; i < this.sparkMax; i++) {
      if (this.sparkLife[i] > 0) {
        any = true;
        this.sparkLife[i] -= dt;
        const v = this.sparkVel[i];
        v.y -= 9 * dt;
        this.sparkPos[i * 3] += v.x * dt;
        this.sparkPos[i * 3 + 1] += v.y * dt;
        this.sparkPos[i * 3 + 2] += v.z * dt;
        if (this.sparkLife[i] <= 0) this.sparkPos[i * 3 + 1] = -999;
      }
    }
    if (any) this.sparks.geometry.attributes.position.needsUpdate = true;
  },
  clear() {
    for (let i = 0; i < this.maxLines; i++) this.lines[i].life = 0;
    for (let i = 0; i < this.sparkMax; i++) { this.sparkLife[i] = 0; this.sparkPos[i * 3 + 1] = -999; }
  }
};

/* ---------------------------- blob shadows --------------------------- */
const SHADOW_TEX = (function () {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 2, 32, 32, 31);
  g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(0.6, 'rgba(0,0,0,.28)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();
function makeBlob(size) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size || 1.7, size || 1.7),
    new THREE.MeshBasicMaterial({ map: SHADOW_TEX, transparent: true, depthWrite: false, fog: true }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.03;
  m.renderOrder = 1;
  return m;
}

/* =============================== player ============================== */
const GEO = {
  torso: new THREE.CylinderGeometry(0.25, 0.24, 0.72, 10),
  hips: new THREE.BoxGeometry(0.46, 0.2, 0.3),
  head: new THREE.SphereGeometry(0.155, 12, 10),
  helmet: new THREE.SphereGeometry(0.19, 12, 8, 0, TAU, 0, Math.PI * 0.62),
  brim: new THREE.CylinderGeometry(0.21, 0.21, 0.04, 12),
  arm: new THREE.CylinderGeometry(0.062, 0.058, 0.48, 8),
  leg: new THREE.CylinderGeometry(0.082, 0.075, 0.6, 8),
  boot: new THREE.BoxGeometry(0.17, 0.12, 0.3),
  rig: new THREE.BoxGeometry(0.52, 0.34, 0.3),
  pack: new THREE.BoxGeometry(0.4, 0.46, 0.2)
};
function buildHumanMesh(opt) {
  opt = opt || {};
  const g = new THREE.Group();
  const skin = new THREE.MeshLambertMaterial({ color: opt.skin || 0xc99b74 });
  const cloth = new THREE.MeshLambertMaterial({ color: opt.cloth || 0x2f4a33 });
  const pants = new THREE.MeshLambertMaterial({ color: opt.pants || 0x39423a });
  const dark = new THREE.MeshLambertMaterial({ color: 0x1b1f22 });
  const metal = new THREE.MeshLambertMaterial({ color: 0x6a7278 });
  const boots = new THREE.MeshLambertMaterial({ color: 0x14181a });

  const torso = new THREE.Mesh(GEO.torso, cloth);
  torso.position.y = 1.16; g.add(torso);
  const hips = new THREE.Mesh(GEO.hips, pants);
  hips.position.y = 0.8; g.add(hips);
  if (opt.rig !== false) {
    const rig = new THREE.Mesh(GEO.rig, new THREE.MeshLambertMaterial({ color: opt.rigColor || 0x2a3327 }));
    rig.position.set(0, 1.12, -0.02); g.add(rig);
  }
  const head = new THREE.Mesh(GEO.head, skin);
  head.position.y = 1.66; g.add(head);
  if (opt.helmet) {
    const hm = new THREE.Mesh(GEO.helmet, new THREE.MeshLambertMaterial({ color: opt.helmetColor || 0x33402e }));
    hm.position.y = 1.665; g.add(hm);
    const br = new THREE.Mesh(GEO.brim, new THREE.MeshLambertMaterial({ color: opt.helmetColor || 0x33402e }));
    br.position.y = 1.7; g.add(br);
  }
  const legL = new THREE.Mesh(GEO.leg, pants);
  legL.position.set(-0.13, 0.62, 0); g.add(legL);
  const legR = new THREE.Mesh(GEO.leg, pants);
  legR.position.set(0.13, 0.62, 0); g.add(legR);
  const bootL = new THREE.Mesh(GEO.boot, boots); bootL.position.set(-0.13, 0.2, 0.04); g.add(bootL);
  const bootR = new THREE.Mesh(GEO.boot, boots); bootR.position.set(0.13, 0.2, 0.04); g.add(bootR);
  const armL = new THREE.Mesh(GEO.arm, cloth);
  armL.position.set(-0.36, 1.12, 0); g.add(armL);
  const armR = new THREE.Mesh(GEO.arm, cloth);
  armR.position.set(0.36, 1.12, 0); g.add(armR);

  let gun = null;
  if (opt.gun !== false) {
    gun = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.1, 0.62), dark);
    body.position.z = -0.26; gun.add(body);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.4, 8), metal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.012, -0.66); gun.add(barrel);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.19, 0.11), dark);
    mag.position.set(0, -0.13, -0.2); gun.add(mag);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 0.2), new THREE.MeshLambertMaterial({ color: 0x2b2f33 }));
    stock.position.set(0, -0.01, 0.16); gun.add(stock);
    const sight = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.05, 0.06), metal);
    sight.position.set(0, 0.08, -0.34); gun.add(sight);
    gun.position.set(0.3, 1.14, -0.18);
    g.add(gun);
    armR.rotation.x = -1.0;
    armR.position.set(0.28, 1.16, -0.14);
    armL.rotation.x = -1.15;
    armL.position.set(-0.05, 1.12, -0.2);
  }
  if (opt.pack) {
    const pack = new THREE.Mesh(GEO.pack, new THREE.MeshLambertMaterial({ color: opt.packColor || 0x3c4630 }));
    pack.position.set(0, 1.2, 0.26); g.add(pack);
  }
  g.add(makeBlob(1.5));
  torso.castShadow = true; hips.castShadow = true; head.castShadow = true;
  legL.castShadow = true; legR.castShadow = true; armL.castShadow = true; armR.castShadow = true;
  g.userData.parts = { torso: torso, head: head, legL: legL, legR: legR, armL: armL, armR: armR, gun: gun, bootL: bootL, bootR: bootR };
  return g;
}

function attachWeapon(holder, wname) {
  const parts = holder && holder.userData ? holder.userData.parts : null;
  if (!parts || !parts.gun || !parts.gun.parent) return;
  const bone = parts.gun.parent;
  if (holder.userData.wpn) { bone.remove(holder.userData.wpn); holder.userData.wpn = null; }
  const src = Models.db['weapon_' + wname];
  if (!src) { parts.gun.visible = true; return; }
  parts.gun.visible = false;
  try {
    const m = src.clone(true);
    m.position.copy(parts.gun.position);
    m.quaternion.copy(parts.gun.quaternion);
    m.scale.copy(parts.gun.scale);
    m.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    bone.add(m);
    holder.userData.wpn = m;
  } catch (e) { parts.gun.visible = true; }
}

function makeHuman(kind, opt) {
  opt = opt || {};
  const holder = new THREE.Group();
  const rigged = Models.db[kind + '_rig'];
  if (rigged && THREE.SkeletonUtils) {
    try {
      const m = THREE.SkeletonUtils.clone(rigged);
      m.rotation.y = Math.PI;
      holder.add(m);
      const parts = {};
      m.traverse((o) => { if (o.name === 'gun' || o.name === 'head') parts[o.name] = o; });
      holder.userData.parts = parts;
      holder.userData.rig = m;
      const clips = (Models.clips && Models.clips[kind + '_rig']) || [];
      if (clips.length) {
        const mixer = new THREE.AnimationMixer(m);
        const acts = {};
        clips.forEach((c) => { acts[c.name] = mixer.clipAction(c); });
        holder.userData.mixer = mixer;
        holder.userData.acts = acts;
        holder.userData.current = null;
        if (acts.idle) { acts.idle.play(); holder.userData.current = 'idle'; }
      }
      holder.add(makeBlob(1.55));
      return holder;
    } catch (e) { /* fall through to static */ }
  }
  const src = Models.db[kind];
  if (src) {
    const m = src.clone(true);
    m.rotation.y = Math.PI;
    holder.add(m);
    const parts = {};
    m.traverse((o) => {
      if (o.name === 'legL' || o.name === 'legR' || o.name === 'armL' || o.name === 'armR' || o.name === 'gun' || o.name === 'head') parts[o.name] = o;
    });
    holder.userData.parts = parts;
  } else {
    const proc = buildHumanMesh(opt);
    holder.add(proc);
    holder.userData.parts = proc.userData.parts;
  }
  holder.add(makeBlob(1.55));
  return holder;
}

function createPlayer(scene) {
  const mesh = makeHuman('hero');
  mesh.scale.setScalar(1.04);
  scene.add(mesh);
  const p = {
    mesh: mesh,
    pos: new THREE.Vector3(0, 0, 0),
    vel: new THREE.Vector3(),
    yaw: 0, camYaw: 0, pitch: -0.16,
    hp: 100, maxHp: 100, armor: 0,
    speed: 4.7, sprintMul: 1.55,
    weapon: 'rifle', ammo: 30, mag: 30, reserve: 999,
    reloading: 0, lastShot: 0, alive: true,
    inCar: null, walkPhase: 0, vy: 0, y: 0, jumping: false,
    hurtT: 0, deadT: 0, dashT: 0, powers: false, frost: 0,
    moveLock: false, godMode: false
  };
  p.setWeapon = function (w) {
    this.weapon = w; const W = WEAPONS[w];
    this.mag = W.mag; this.ammo = W.mag;
    $('weapon-name').textContent = W.name;
    attachWeapon(this.mesh, w);
    updateAmmo();
  };
  return p;
}

function updateAmmo() {
  const p = Game.player; if (!p) return;
  $('ammo-cur').textContent = p.ammo;
  $('ammo-max').textContent = '/' + p.mag;
  $('ammo-cur').style.color = p.ammo === 0 ? '#ff3b4e' : '#fff';
}

/* ray helpers */
function raySphere(o, d, c, r) {
  const ox = o.x - c.x, oy = o.y - c.y, oz = o.z - c.z;
  const b = ox * d.x + oy * d.y + oz * d.z;
  const cc = ox * ox + oy * oy + oz * oz - r * r;
  const disc = b * b - cc;
  if (disc < 0) return -1;
  const t = -b - Math.sqrt(disc);
  return t;
}
function rayBox(o, d, b, maxT) {
  let t1 = (b.x1 - o.x) / (d.x || 1e-6), t2 = (b.x2 - o.x) / (d.x || 1e-6);
  let tmin = Math.min(t1, t2), tmax = Math.max(t1, t2);
  t1 = (b.z1 - o.z) / (d.z || 1e-6); t2 = (b.z2 - o.z) / (d.z || 1e-6);
  tmin = Math.max(tmin, Math.min(t1, t2)); tmax = Math.min(tmax, Math.max(t1, t2));
  if (tmax < 0 || tmin > tmax) return -1;
  const y = o.y + d.y * tmin;
  if (y < 0 || y > (b.h || 10)) return -1;
  return tmin;
}
function worldRay(o, d, maxT, colliders) {
  let best = maxT;
  for (let i = 0; i < colliders.length; i++) {
    const t = rayBox(o, d, colliders[i], maxT);
    if (t > 0.2 && t < best) best = t;
  }
  return best;
}

/* =============================== enemies ============================= */
const ETYPES = {
  soldier: { hp: 100, speed: 3.1, dmg: 7, range: 34, cd: 1.15, aggro: 46, col: 0x4a5a3a, radius: 0.5, y: 0 },
  gang: { hp: 80, speed: 3.7, dmg: 6, range: 26, cd: 0.95, aggro: 40, col: 0x6b2f2f, radius: 0.5, y: 0 },
  cop: { hp: 110, speed: 3.4, dmg: 8, range: 32, cd: 1.05, aggro: 55, col: 0x2a3a55, radius: 0.5, y: 0 },
  drone: { hp: 70, speed: 6.2, dmg: 9, range: 30, cd: 1.3, aggro: 60, col: 0x2a3f55, radius: 0.8, y: 5.5 },
  dummy: { hp: 1, speed: 0, dmg: 0, range: 0, cd: 999, aggro: 0, col: 0xd9d2bd, radius: 1.0, y: 0 }
};

function makeHealthBar() {
  const g = new THREE.Group();
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.12), new THREE.MeshBasicMaterial({ color: 0x220a0a, transparent: true, opacity: 0.75, depthTest: false }));
  const fg = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.12), new THREE.MeshBasicMaterial({ color: 0xff3b4e, depthTest: false }));
  fg.position.z = 0.002;
  g.add(bg); g.add(fg);
  g.userData.fg = fg;
  g.renderOrder = 5;
  return g;
}

function spawnEnemy(type, x, z, opt) {
  opt = opt || {};
  const T = ETYPES[type] || ETYPES.soldier;
  let mesh;
  if (type === 'dummy') {
    mesh = new THREE.Group();
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.2, 0.25), new THREE.MeshLambertMaterial({ color: 0x2a2d31 }));
    post.position.y = 1.1; mesh.add(post);
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2, 0.14), new THREE.MeshLambertMaterial({ color: 0xd9d2bd }));
    board.position.y = 2.2; mesh.add(board);
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.3, 12), new THREE.MeshBasicMaterial({ color: 0xc23b2a }));
    dot.position.set(0, 2.4, -0.09); mesh.add(dot);
  } else if (type === 'drone') {
    mesh = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.35, 0.9), new THREE.MeshLambertMaterial({ color: T.col }));
    mesh.add(body);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff3b4e }));
    eye.position.set(0, 0, -0.48); mesh.add(eye);
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 0.08), new THREE.MeshLambertMaterial({ color: 0x38424a }));
      arm.position.set(i % 2 ? 0.5 : -0.5, 0.12, i < 2 ? 0.4 : -0.4);
      mesh.add(arm);
      const rot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.03, 8), new THREE.MeshBasicMaterial({ color: 0x8fd8ff, transparent: true, opacity: 0.4 }));
      rot.position.set(i % 2 ? 0.82 : -0.82, 0.14, i < 2 ? 0.4 : -0.4);
      mesh.add(rot);
    }
  } else {
    mesh = makeHuman(type === 'cop' ? 'cop' : type === 'gang' ? 'gang' : 'soldier', {
      cloth: T.col, pants: type === 'cop' ? 0x1b2436 : 0x2c2f33,
      helmet: type === 'cop', helmetColor: 0x1b2436, skin: type === 'gang' ? 0xb98a62 : 0xc99b74
    });
  }
  const bar = makeHealthBar();
  bar.position.y = type === 'drone' ? 1.0 : 2.15;
  if (type === 'dummy') bar.visible = false;
  mesh.add(bar);
  const e = {
    type: type, T: T, mesh: mesh, pos: new THREE.Vector3(x, T.y || 0, z),
    hp: T.hp * (opt.hpMul || 1), maxHp: T.hp * (opt.hpMul || 1),
    yaw: rnd(0, TAU), state: 'idle', fireCd: rnd(0.3, 1.2), dead: false, deadT: 0,
    bar: bar, phase: rnd(0, TAU), target: opt.target || null, home: new THREE.Vector3(x, 0, z),
    aggro: opt.aggro || T.aggro, alerted: !!opt.alerted
  };
  Game.world.group.add(mesh);
  Game.world.enemies.push(e);
  return e;
}

function damageEnemy(e, amount, point) {
  if (e.dead) return;
  e.hp -= amount;
  e.alerted = true;
  FX.spark(point || e.pos.clone().setY(1.2), 4);
  if (window.FX2) FX2.impact(point || e.pos.clone().setY(1.2), true);
  Sfx.play('hit');
  showHitmark();
  if (e.hp <= 0) {
    e.dead = true; e.deadT = 0;
    if (window.FX2 && e.type === 'drone') { FX2.boom(e.pos.clone(), 1.2); Sfx.play('collapse'); }
    else Sfx.play('ok');
    if (Game.onEnemyKilled) Game.onEnemyKilled(e);
  } else {
    const k = clamp(e.hp / e.maxHp, 0, 1);
    e.bar.userData.fg.scale.x = k;
    e.bar.userData.fg.position.x = -(1 - k) * 0.55;
  }
}

function updateEnemies(dt, t) {
  const p = Game.player, W = Game.world;
  const list = W.enemies;
  for (let i = list.length - 1; i >= 0; i--) {
    const e = list[i];
    const d = e.pos.distanceTo(p.pos);
    if (e.type === 'dummy') {
      if (e.dead) { e.deadT += dt; e.mesh.rotation.x = Math.min(1.4, e.mesh.rotation.x + dt * 6); if (e.deadT > 6) { W.group.remove(e.mesh); list.splice(i, 1); } }
      continue;
    }
    if (e.dead) {
      e.deadT += dt;
      if (e.type === 'drone') {
        e.mesh.position.y = Math.max(0.2, e.mesh.position.y - dt * 4);
        e.mesh.rotation.z += dt * 6;
        if (e.deadT > 1.2) e.mesh.visible = false;
      } else {
        e.mesh.rotation.x = Math.min(Math.PI / 2, e.mesh.rotation.x + dt * 5);
        e.mesh.position.y = Math.max(0, e.mesh.position.y - dt * 1.2);
      }
      if (e.deadT > 6) { W.group.remove(e.mesh); list.splice(i, 1); }
      continue;
    }
    // health bar faces camera
    e.bar.quaternion.copy(Game.camera.quaternion);
    const seePlayer = !segmentBlocked(e.pos.x, e.pos.z, p.pos.x, p.pos.z, W.colliders);
    const active = (e.alerted || Game.combat) && d < e.aggro && p.alive && (seePlayer || (Game.combat && d < 46));

    if (active) {
      e.alerted = true;
      const toP = new THREE.Vector3(p.pos.x - e.pos.x, 0, p.pos.z - e.pos.z);
      const dist = toP.length();
      toP.normalize();
      const wantDist = e.type === 'drone' ? 12 : 14;
      if (dist > wantDist) {
        e.pos.x += toP.x * e.T.speed * dt;
        e.pos.z += toP.z * e.T.speed * dt;
      } else if (dist < wantDist * 0.6) {
        e.pos.x -= toP.x * e.T.speed * 0.6 * dt;
        e.pos.z -= toP.z * e.T.speed * 0.6 * dt;
      } else {
        // strafe
        e.pos.x += -toP.z * e.T.speed * 0.5 * dt;
        e.pos.z += toP.x * e.T.speed * 0.5 * dt;
      }
      circleVsBoxes(e.pos, 0.5, W.colliders);
      if (!e._lp) { e._lp = e.pos.clone(); e._stuck = 0; }
      if (e.pos.distanceTo(e._lp) < 0.02 && dist > 4) {
        e._stuck += dt;
        if (e._stuck > 0.8) {
          // wedged against geometry: slide toward the player, and if that fails, snap out
          e.pos.x += toP.x * 1.8; e.pos.z += toP.z * 1.8;
          circleVsBoxes(e.pos, 0.5, W.colliders);
          e._rescue = (e._rescue || 0) + 1;
          if (e._rescue >= 3 && dist > 8) {
            e.pos.set(p.pos.x - toP.x * 6, 0, p.pos.z - toP.z * 6);
            circleVsBoxes(e.pos, 0.5, W.colliders);
            e._rescue = 0;
          }
          e._stuck = 0;
        }
      } else { e._stuck = 0; }
      e._lp.copy(e.pos);
      e.yaw = Math.atan2(-toP.x, -toP.z);
      // shoot
      e.fireCd -= dt;
      if (e.fireCd <= 0 && dist < e.T.range && seePlayer) {
        e.fireCd = e.T.cd * rnd(0.85, 1.25);
        const from = e.pos.clone().setY(e.type === 'drone' ? e.pos.y : 1.3);
        const hitChance = clamp(0.75 - dist / 90, 0.18, 0.7) * (p.inCar ? 0.4 : 1);
        const to = p.pos.clone().setY(1.2);
        if (Math.random() < hitChance) {
          damagePlayer(e.T.dmg * rnd(0.8, 1.2), from);
          to.x += rnd(-0.3, 0.3); to.z += rnd(-0.3, 0.3);
        } else {
          to.x += rnd(-1.6, 1.6); to.z += rnd(-1.6, 1.6);
        }
        FX.tracer(from, to, e.type === 'drone' ? 0xff5c7a : 0xffc46a);
        if (window.FX2) FX2.muzzle(from, null, e.type === 'drone' ? 1.4 : 1);
        Sfx.play(e.type === 'drone' ? 'laser' : 'shot2');
      }
      // walk bob
      e.phase += dt * 9;
    } else {
      e.phase += dt * 1.2;
      if (!e.alerted) {
        e.pos.x += Math.sin(t * 0.4 + e.phase) * 0.15 * dt;
        e.pos.z += Math.cos(t * 0.3 + e.phase) * 0.15 * dt;
      }
    }
    if (e.type === 'drone') {
      e.pos.y = e.T.y + Math.sin(t * 2 + e.phase) * 0.4;
      e.mesh.position.set(e.pos.x, e.pos.y, e.pos.z);
      e.mesh.rotation.y = e.yaw;
    } else {
      e.mesh.position.set(e.pos.x, 0, e.pos.z);
      e.mesh.rotation.y = e.yaw;
      const parts = e.mesh.userData.parts;
      if (parts && parts.legL) {
        const sw = active ? Math.sin(e.phase) * 0.6 : Math.sin(e.phase) * 0.1;
        parts.legL.rotation.x = sw; parts.legR.rotation.x = -sw;
        if (!parts.gun) { parts.armL.rotation.x = -sw * 0.7; parts.armR.rotation.x = sw * 0.7; }
      }
      if (e.mesh.userData.mixer) {
        let st = 'idle';
        if (active) {
          if (e.fireCd > e.T.cd * 0.75) st = 'shoot';
          else st = (d > 16 ? 'run' : 'walk');
        }
        animState(e.mesh, st, active ? 1.15 : 1);
        e.mesh.userData.mixer.update(dt);
      }
    }
  }
}

/* ============================== vehicles ============================= */
function makeCarMesh(color, kind) {
  const g = new THREE.Group();
  const blob = makeBlob(5.4); blob.position.y = 0.04; g.add(blob);
  const srcName = kind === 'police' ? 'police' : kind === 'armored' ? 'armored' : kind === 'hover' ? 'hover' : kind === 'sedan2077' ? 'sedan2077' : 'car';
  const src = Models.db[srcName];
  if (src) {
    const m = src.clone(true);
    m.rotation.y = Math.PI;
    const paint = new THREE.Color(color);
    m.traverse((o) => {
      if (o.isMesh && o.material) {
        if (o.material.name === 'paint' || o.material.name === 'stripe' || o.material.name === 'rubber' || o.material.name === 'glass' || o.material.name === 'light' || o.material.name === 'tail') {
          o.material = o.material.clone();
          if (o.material.name === 'paint' && kind !== 'police') o.material.color.copy(paint);
        }
        if (o.name === 'bar' || o.name === 'barRed') {
          o.material = o.material.clone();
          g.userData.lightBar = o;
        }
        o.castShadow = true;
      }
    });
    g.add(m);
    return g;
  }
  const paint = new THREE.MeshLambertMaterial({ color: color });
  const dark = new THREE.MeshLambertMaterial({ color: 0x14171a });
  const glass = new THREE.MeshLambertMaterial({ color: 0x223244 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.62, 4.2), paint);
  body.position.y = 0.72; g.add(body);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.56, 2.0), paint);
  cabin.position.set(0, 1.26, -0.1); g.add(cabin);
  const wind = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.44, 0.1), glass);
  wind.position.set(0, 1.28, -1.06); g.add(wind);
  const rear = wind.clone(); rear.position.z = 0.92; g.add(rear);
  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 1.7), glass);
  sideL.position.set(0.83, 1.28, -0.1); g.add(sideL);
  const sideR = sideL.clone(); sideR.position.x = -0.83; g.add(sideR);
  for (let i = 0; i < 4; i++) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.26, 10), dark);
    w.rotation.z = Math.PI / 2;
    w.position.set(i % 2 ? 0.92 : -0.92, 0.38, i < 2 ? 1.35 : -1.35);
    g.add(w);
  }
  const headMat = new THREE.MeshBasicMaterial({ color: 0xfff2c0 });
  for (let i = 0; i < 2; i++) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.06), headMat);
    hl.position.set(i ? 0.6 : -0.6, 0.78, -2.11); g.add(hl);
  }
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xff2b3b });
  for (let i = 0; i < 2; i++) {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 0.06), tailMat);
    tl.position.set(i ? 0.62 : -0.62, 0.8, 2.11); g.add(tl);
  }
  if (kind === 'police') {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.2, 1.4), new THREE.MeshLambertMaterial({ color: 0x1b3f8f }));
    stripe.position.set(0, 0.72, 0.2); g.add(stripe);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 0.3), new THREE.MeshBasicMaterial({ color: 0x3b6bff }));
    bar.position.set(0, 1.6, -0.1); g.add(bar);
    const red = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.32), new THREE.MeshBasicMaterial({ color: 0xff2b3b }));
    red.position.set(-0.35, 1.62, -0.1); g.add(red);
    g.userData.lightBar = bar;
  }
  if (kind === 'hover') {
    body.scale.set(1, 0.8, 1.15);
    for (let i = 0; i < 2; i++) {
      const eng = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.2, 1.2), new THREE.MeshBasicMaterial({ color: 0x37e6ff }));
      eng.position.set(i ? 0.95 : -0.95, 0.42, 0); g.add(eng);
    }
  }
  return g;
}

function spawnCar(x, z, angle, color, kind) {
  const mesh = makeCarMesh(color, kind);
  mesh.position.set(x, 0, z);
  mesh.rotation.y = angle;
  Game.world.group.add(mesh);
  const v = {
    mesh: mesh, pos: new THREE.Vector3(x, 0, z), angle: angle, speed: 0,
    kind: kind || 'sedan', color: color, isPolice: kind === 'police',
    driver: null, hp: 100, sirenT: 0
  };
  Game.world.vehicles.push(v);
  return v;
}

function updateVehicles(dt, t) {
  const p = Game.player, W = Game.world;
  for (let i = 0; i < W.vehicles.length; i++) {
    const v = W.vehicles[i];
    if (v === p.inCar) continue;
    if (v.isPolice && Game.wanted > 0 && p.alive) {
      // chase
      const dx = p.pos.x - v.pos.x, dz = p.pos.z - v.pos.z;
      const target = Math.atan2(-dx, -dz);
      let diff = ((target - v.angle + Math.PI) % TAU + TAU) % TAU - Math.PI;
      v.angle += clamp(diff, -2.4 * dt, 2.4 * dt);
      v.speed = lerp(v.speed, 20, damp(dt, 1.2));
      const nx = v.pos.x - Math.sin(v.angle) * v.speed * dt;
      const nz = v.pos.z - Math.cos(v.angle) * v.speed * dt;
      const before = { x: nx, z: nz };
      circleVsBoxes(v.pos, 1.4, W.colliders);
      const distToP = hypot(dx, dz);
      if (distToP < 4.5 && p.inCar === null && !p.godMode) {
        damagePlayer(14 * dt * 3, v.pos);
      }
      v.pos.x = nx; v.pos.z = nz;
      circleVsBoxes(v.pos, 1.4, W.colliders);
      v.sirenT += dt;
      if (v.mesh.userData.lightBar) {
        v.mesh.userData.lightBar.material.color.setHex(Math.floor(v.sirenT * 4) % 2 ? 0xff2b3b : 0x3b6bff);
      }
    } else if (v.speed !== 0) {
      v.speed = lerp(v.speed, 0, damp(dt, 3));
      v.pos.x -= Math.sin(v.angle) * v.speed * dt;
      v.pos.z -= Math.cos(v.angle) * v.speed * dt;
    }
    v.mesh.position.set(v.pos.x, 0, v.pos.z);
    v.mesh.rotation.y = v.angle;
  }
}

/* --------------------------- civilians ------------------------------- */
function spawnCivilian(x, z) {
  let mesh;
  if (Models.db['civ_rig'] && THREE.SkeletonUtils) {
    const ck = pick(['civ', 'civ', 'civ2', 'civ3']);
    mesh = makeHuman(ck);
    const tint = pick([0x8a94a8, 0xa8786a, 0x7a8a6a, 0x6a7a9a]);
    mesh.traverse((o) => {
      if (o.isMesh && o.material && (o.material.name === 'cloth' || o.material.name === 'pants')) {
        o.material = o.material.clone();
        o.material.color.setHex(tint);
      }
    });
  } else {
    mesh = buildHumanMesh({
      cloth: pick([0x4a5a6a, 0x6a4a4a, 0x5a6a4a, 0x3f4f5f]), pants: 0x2b3038,
      gun: false, skin: pick([0xc99b74, 0xa87552, 0x8a5f42])
    });
  }
  mesh.position.set(x, 0, z);
  Game.world.group.add(mesh);
  const c = { mesh: mesh, pos: new THREE.Vector3(x, 0, z), yaw: rnd(0, TAU), speed: rnd(1.0, 1.8), t: rnd(0, 10), flee: 0 };
  Game.world.civilians.push(c);
  return c;
}
function updateCivilians(dt, t) {
  const p = Game.player, W = Game.world;
  for (let i = 0; i < W.civilians.length; i++) {
    const c = W.civilians[i];
    c.t += dt;
    const d = c.pos.distanceTo(p.pos);
    if (Game.combat && d < 22) c.flee = 2.5;
    if (c.flee > 0) {
      c.flee -= dt;
      const dx = c.pos.x - p.pos.x, dz = c.pos.z - p.pos.z;
      const len = hypot(dx, dz) || 1;
      c.pos.x += dx / len * 5 * dt;
      c.pos.z += dz / len * 5 * dt;
      c.yaw = Math.atan2(-dx, -dz);
      circleVsBoxes(c.pos, 0.4, W.colliders);
    } else {
      if (Math.sin(c.t * 0.7) > 0.7) c.yaw += dt * 0.8;
      c.pos.x -= Math.sin(c.yaw) * c.speed * dt;
      c.pos.z -= Math.cos(c.yaw) * c.speed * dt;
      const before = c.pos.clone();
      circleVsBoxes(c.pos, 0.4, W.colliders);
      if (before.distanceTo(c.pos) > 0.01) c.yaw += Math.PI * 0.5;
    }
    c.mesh.position.set(c.pos.x, 0, c.pos.z);
    c.mesh.rotation.y = c.yaw;
    const parts = c.mesh.userData.parts;
    if (parts && parts.legL) {
      const sw = Math.sin(c.t * 8) * 0.5;
      parts.legL.rotation.x = sw; parts.legR.rotation.x = -sw;
      parts.armL.rotation.x = -sw * 0.7; parts.armR.rotation.x = sw * 0.7;
    }
    if (c.mesh.userData.mixer) {
      animState(c.mesh, c.flee > 0 ? 'run' : 'walk', c.flee > 0 ? 1.6 : 1);
      c.mesh.userData.mixer.update(dt);
    }
  }
}

/* ---------------------------- weather -------------------------------- */
function makeWeather(scene, kind, count) {
  const n = count || (kind === 'snow' ? 900 : 700);
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3);
  const spd = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = rnd(-45, 45);
    pos[i * 3 + 1] = rnd(0, 40);
    pos[i * 3 + 2] = rnd(-45, 45);
    spd[i] = rnd(0.6, 1.6);
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    color: kind === 'snow' ? 0xffffff : 0x9fd8ff,
    size: kind === 'snow' ? 0.16 : 0.1,
    transparent: true, opacity: kind === 'snow' ? 0.9 : 0.55, depthWrite: false, fog: true
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  scene.add(pts);
  return {
    pts: pts, kind: kind, n: n, spd: spd, pos: pos,
    update: function (dt, player) {
      const wind = kind === 'snow' ? 3.2 : 0.8;
      for (let i = 0; i < this.n; i++) {
        const i3 = i * 3;
        this.pos[i3 + 1] -= (kind === 'snow' ? 2.6 : 26) * this.spd[i] * dt;
        this.pos[i3] += wind * dt * this.spd[i];
        this.pos[i3 + 2] += (kind === 'snow' ? 1.2 : 0) * dt;
        if (this.pos[i3 + 1] < 0) {
          this.pos[i3] = player.pos.x + rnd(-40, 40);
          this.pos[i3 + 1] = kind === 'snow' ? rnd(18, 40) : rnd(12, 30);
          this.pos[i3 + 2] = player.pos.z + rnd(-40, 40);
        }
        if (Math.abs(this.pos[i3] - player.pos.x) > 50) this.pos[i3] = player.pos.x + rnd(-40, 40);
        if (Math.abs(this.pos[i3 + 2] - player.pos.z) > 50) this.pos[i3 + 2] = player.pos.z + rnd(-40, 40);
      }
      this.pts.geometry.attributes.position.needsUpdate = true;
    }
  };
}

/* drive a character's animation state */
function animState(holder, name, speed) {
  if (!holder || !holder.userData.mixer) return;
  const acts = holder.userData.acts;
  if (!acts || !acts[name]) return;
  if (holder.userData.current === name) {
    if (name === 'walk' || name === 'run') acts[name].timeScale = speed || 1;
    return;
  }
  const prev = holder.userData.current;
  const next = acts[name];
  next.reset();
  next.setLoop(name === 'shoot' || name === 'reload' ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
  next.clampWhenFinished = (name === 'shoot');
  next.timeScale = speed || 1;
  next.fadeIn(0.18).play();
  if (prev && acts[prev]) acts[prev].fadeOut(0.18);
  holder.userData.current = name;
}

/* ================================ game =============================== */
const Game = {
  state: 'boot', act: 0, scene: null, camera: null, renderer: null, player: null,
  world: null, weather: null, clock: 0, dt: 0, combat: false, wanted: 0,
  money: 0, mission: null, subQueue: [], subT: 0, fps: 60, _frames: 0, _fpsT: 0,
  quality: 'auto', lowQ: false, cineCb: null, checkpoint: null, paused: false,
  hitmarkT: 0, hintT: 0, actTitle: '', dead: false,

  init() {
    Save.load();
    this.money = Save.d.money || 0;
    this.renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: false, powerPreference: 'high-performance', alpha: false });
    this.renderer.setClearColor(0x05070a, 1);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.28;
    this.applyQuality(true);
    this.camera = new THREE.PerspectiveCamera(66, innerWidth / innerHeight, 0.1, 500);
    this.camera.position.set(0, 6, 12);
    this.scene = new THREE.Scene();
    FX.init(this.scene);
    Input.init();
    this.bindUI();
    addEventListener('resize', () => this.onResize());
    this.onResize();
    this.loop();
    $('bootbar').style.width = '100%';
    setTimeout(() => { $('boot').classList.add('hidden'); this.showMenu(); }, 420);
  },

  onResize() {
    const w = innerWidth, h = innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.applyQuality();
  },

  applyQuality(force) {
    let q = Save.d.settings.quality || 'auto';
    if (q === 'auto') {
      const mem = navigator.deviceMemory || 4;
      const cores = navigator.hardwareConcurrency || 4;
      q = (mem <= 2 || cores <= 4) ? 'low' : 'medium';
      if (this._autoUp && this.fps > 55) q = 'medium';
    }
    this.quality = q;
    const pr = q === 'ultra' ? Math.min(devicePixelRatio, 2) : q === 'high' ? Math.min(devicePixelRatio, 1.75) : q === 'medium' ? Math.min(devicePixelRatio, 1.35) : 1;
    this.renderer.setPixelRatio(pr);
    this.lowQ = (q === 'low');
    if (this.renderer) {
      const wantShadow = (q === 'high' || q === 'ultra' || q === 'medium');
      if (this.renderer.shadowMap.enabled !== wantShadow) {
        this.renderer.shadowMap.enabled = wantShadow;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        if (this.scene) this.scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
      }
    }
    if (this.world && this.weather) this.weather.pts.visible = (q !== 'low');
  },

  /* ------------------------------ UI ------------------------------- */
  bindUI() {
    const click = (id, fn) => { const el = $(id); if (el) el.addEventListener('click', () => { Sfx.init(); Sfx.resume(); Sfx.play('ui'); fn(); }); };
    click('btn-start', () => this.startAct(1, true));
    click('btn-continue', () => this.startAct(Save.d.act || 1, true));
    click('btn-acts', () => { this.renderActs(); $('acts').classList.remove('hidden'); });
    click('btn-close-acts', () => $('acts').classList.add('hidden'));
    click('btn-settings', () => { this.syncSettings(); $('settings').classList.remove('hidden'); });
    click('btn-pause-settings', () => { this.syncSettings(); $('settings').classList.remove('hidden'); });
    click('btn-close-settings', () => $('settings').classList.add('hidden'));
    click('btn-about', () => $('about').classList.remove('hidden'));
    click('btn-close-about', () => $('about').classList.add('hidden'));
    click('btn-resume', () => this.togglePause(false));
    click('btn-restart', () => { $('pause').classList.add('hidden'); this.startAct(this.act, false); });
    click('btn-to-menu', () => { $('pause').classList.add('hidden'); this.showMenu(); });
    click('btn-end-menu', () => { $('endcard').classList.add('hidden'); this.showMenu(); });
    click('btn-end-credits', () => $('about').classList.remove('hidden'));
    click('btn-chap-go', () => { $('chapter-card').classList.add('hidden'); this.beginPlay(); });
    click('btn-reset', () => {
      if (confirm('متأكد إنك عايز تمسح التقدم؟')) {
        Save.d = { act: 1, money: 0, seen: false, best: 0, settings: Save.d.settings };
        Save.write(); this.money = 0; this.renderActs(); this.toast('اتمسح التقدم');
      }
    });
    const wa = 'https://wa.me/' + CFG.WA + '?text=' + encodeURIComponent('أنا بلعب ' + CFG.NAME);
    $('wa-link').href = wa; $('wa-link2').href = wa;
    $('ver').textContent = 'v' + CFG.VER;

    /* settings segments */
    const seg = (id, key, cast, after) => {
      const box = $(id); if (!box) return;
      box.addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        const v = b.dataset.v !== undefined ? b.dataset.v : b.dataset.q;
        if (key === 'quality') Save.d.settings.quality = v; else Save.d.settings[key] = cast(v);
        Save.write(); this.syncSettings(); Sfx.vol(); Sfx.play('ui');
        if (key === 'quality') this.applyQuality(true);
        if (after) after();
      });
    };
    seg('quality-seg', 'quality', null);
    seg('sound-seg', 'sound', Number);
    seg('music-seg', 'music', Number, () => { if (Save.d.settings.music) Sfx.startMusic(this.act || 1); else Sfx.stopMusic(); });
    seg('aim-seg', 'aim', Number);
    seg('sens-seg', 'sens', Number);
  },

  syncSettings() {
    const s = Save.d.settings;
    const mark = (id, val, attr) => {
      const box = $(id); if (!box) return;
      box.querySelectorAll('button').forEach((b) => {
        const bv = attr ? b.dataset[attr] : b.dataset.v;
        b.classList.toggle('on', String(bv) === String(val));
      });
    };
    mark('quality-seg', s.quality, 'q');
    mark('sound-seg', s.sound, 'v');
    mark('music-seg', s.music, 'v');
    mark('aim-seg', s.aim, 'v');
    mark('sens-seg', s.sens, 'v');
  },

  renderActs() {
    const names = ['الجيش', 'المدينة', 'التلج', '٢٠٧٧'];
    const descs = ['يوم في الجيش', 'الطلوع في عالم الجريمة', 'السقوط في التلج', 'الصحوة في المستقبل'];
    const box = $('acts-list');
    box.innerHTML = '';
    for (let i = 1; i <= 4; i++) {
      const unlocked = i <= (Save.d.act || 1);
      const d = document.createElement('div');
      d.className = 'act-card' + (unlocked ? '' : ' locked');
      d.innerHTML = '<div class="n">فصل ' + i + '</div><div class="t">' + names[i - 1] + '</div><div class="d">' + descs[i - 1] + '</div>';
      if (unlocked) d.addEventListener('click', () => { Sfx.init(); Sfx.play('ui'); $('acts').classList.add('hidden'); this.startAct(i, true); });
      box.appendChild(d);
    }
  },

  toast(msg, ms) {
    const el = $('hint');
    el.textContent = msg; el.style.opacity = '1';
    clearTimeout(this._toastT);
    this._toastT = setTimeout(() => { el.style.opacity = '0'; }, ms || 2200);
  },

  /* --------------------------- menu / acts -------------------------- */
  showMenu() {
    this.state = 'menu';
    this.paused = false;
    Sfx.stopMusic();
    $('menu').classList.remove('hidden');
    $('hud').classList.add('hidden');
    $('touch').classList.add('hidden');
    $('pause').classList.add('hidden');
    $('chapter-card').classList.add('hidden');
    document.body.classList.remove('cinema');
    $('btn-continue').classList.toggle('hidden', !(Save.d.act > 1 || Save.d.seen));
    this.buildMenuScene();
  },

  buildMenuScene() {
    // a light city scene behind the menu
    if (this._menuScene) { this.scene = this._menuScene; return; }
    const sc = new THREE.Scene();
    this.scene = sc;
    this._menuScene = sc;
    FX.init(sc);
    const W = buildCity(sc, { cyber: false });
    this.world = W;
    // camera orbit
    this._menuCam = { a: 0 };
    const cam = this.camera;
    cam.position.set(0, 18, 60);
  },

  startAct(n, card) {
    this.act = n;
    this.buildAct(n);
    if (card) {
      const titles = ['الجيش', 'المدينة', 'التلج', '٢٠٧٧'];
      const subs = [
        'سنة ٢٠٢٩ — أول يوم في الجيش. القائد بيقول إن الشرف هو إنك تنفذ الأوامر.',
        'سنة ٢٠٣١ — بعد ما الجيش رماه، المدينة فتحت ذراعيها. الطلوع بيبدأ بسرقة عربية.',
        'سنة ٢٠٣٣ — الجبل، التلج، والدم بينزل. مفيش حد جاي.',
        'سنة ٢٠٧٧ — فتح عينه. المدينة مش زي ما سابها.'
      ];
      $('chap-k').textContent = 'الفصل ' + ['الأول', 'التاني', 'التالت', 'الرابع'][n - 1];
      $('chap-t').textContent = titles[n - 1];
      $('chap-d').textContent = subs[n - 1];
      $('chapter-card').classList.remove('hidden');
      $('menu').classList.add('hidden');
      this.state = 'card';
    } else {
      this.beginPlay();
    }
  },

  buildAct(n) {
    // fresh scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x05070a);
    FX.init(this.scene);
    this.combat = false; this.wanted = 0; this.dead = false;
    this.player = createPlayer(this.scene);
    this.weather = null;
    if (n === 1) this.world = buildBase(this.scene);
    else if (n === 2) this.world = buildCity(this.scene, { cyber: false, reserved: { '2,2': 1 } });
    else if (n === 3) this.world = buildSnow(this.scene);
    else this.world = buildCity(this.scene, { cyber: true, reserved: { '2,2': 1 } });
    if (n > 1) {
      const variant = n === 2 ? 'hero_crim' : n === 3 ? 'hero_frozen' : 'hero_2077';
      const old = this.player.mesh;
      this.scene.remove(old);
      const m2 = makeHuman(variant);
      m2.position.copy(this.player.pos);
      this.scene.add(m2);
      this.player.mesh = m2;
      const key = new THREE.PointLight(n === 4 ? 0x9fd8ff : 0xffe2b8, n === 4 ? 2.1 : 1.5, n === 4 ? 16 : 12, 2);
      key.position.set(0.6, 2.6, 1.2);
      m2.add(key);
      const rim = new THREE.PointLight(n === 4 ? 0xff3ea5 : 0xffb070, 0.9, 9, 2);
      rim.position.set(-0.8, 1.8, -1.4);
      m2.add(rim);
    }
    const sp = this.world.spawn;
    this.player.pos.set(sp.x, 0, sp.z);
    this.player.mesh.position.copy(this.player.pos);
    this.player.camYaw = 0;
    this.player.setWeapon(n === 4 ? 'pulse' : n === 2 ? 'pistol' : 'rifle');
    if (n === 3) this.weather = makeWeather(this.scene, 'snow', this.lowQ ? 500 : 1100);
    if (n === 4) this.weather = makeWeather(this.scene, 'rain', this.lowQ ? 400 : 900);
    if (n === 2 || n === 4) {
      const spots = [];
      for (let i = 0; i < 14; i++) {
        const gx = rndi(-2, 2) * 63 + 31.5;
        const gz = rndi(-2, 2) * 63 + 31.5;
        spots.push([gx + rnd(-4, 4), gz + rnd(-4, 4)]);
      }
      spots.forEach((p2) => spawnCivilian(p2[0], p2[1]));
    }
    this.checkpoint = { x: sp.x, z: sp.z };
    this.updateHUD(true);
    this.renderActs();
  },

  beginPlay() {
    this.state = 'playing';
    this.paused = false;
    $('menu').classList.add('hidden');
    $('hud').classList.remove('hidden');
    $('touch').classList.remove('hidden');
    Sfx.init(); Sfx.resume();
    if (Save.d.settings.music) Sfx.startMusic(this.act);
    this.startMission(this.act);
    this.toast('اسحب على اليمين للتصويب · العصا للحركة', 3200);
  },

  togglePause(force) {
    if (this.state !== 'playing' && !this.paused) return;
    const p = force === undefined ? !this.paused : force;
    this.paused = p;
    $('pause').classList.toggle('hidden', !p);
    if (p) { Input.fire = false; }
  },

  /* --------------------------- camera ------------------------------- */
  updateCamera(dt) {
    const p = this.player, cam = this.camera;
    const car = p.inCar;
    if (car) {
      const target = new THREE.Vector3(car.pos.x, 1.6, car.pos.z);
      const yaw = car.angle;
      const dist = 8.5, h = 3.4;
      const want = new THREE.Vector3(target.x + Math.sin(yaw) * dist, h, target.z + Math.cos(yaw) * dist);
      cam.position.lerp(want, damp(dt, 5));
      cam.lookAt(target.x, 1.4, target.z);
      p.camYaw = yaw;
      return;
    }
    const yaw = p.camYaw, pitch = p.pitch;
    const dist = p.dashT > 0 ? 4.9 : 4.15;
    const cy = Math.cos(pitch), sy = Math.sin(pitch);
    const shoulder = 0.85;
    const rx = Math.cos(yaw) * shoulder, rz = -Math.sin(yaw) * shoulder;
    const target = new THREE.Vector3(p.pos.x + rx, p.pos.y + 1.45, p.pos.z + rz);
    const want = new THREE.Vector3(
      target.x + Math.sin(yaw) * cy * dist,
      target.y - sy * dist + 0.35,
      target.z + Math.cos(yaw) * cy * dist
    );
    // keep the camera out of walls: take the farthest clear spot on the boom
    let test = null;
    for (let d2 = dist; d2 >= 1.7; d2 -= 0.5) {
      const t2 = new THREE.Vector3(
        target.x + Math.sin(yaw) * cy * d2,
        target.y - sy * d2 + 0.35,
        target.z + Math.cos(yaw) * cy * d2
      );
      const before = t2.clone();
      circleVsBoxes(t2, 0.6, this.world.colliders);
      if (t2.distanceTo(before) < 0.02) { test = t2; break; }
    }
    if (!test) {
      test = new THREE.Vector3(
        target.x + Math.sin(yaw) * cy * 1.7,
        target.y - sy * 1.7 + 0.35,
        target.z + Math.cos(yaw) * cy * 1.7
      );
    }
    cam.position.lerp(test, damp(dt, 9));
    const look = new THREE.Vector3(
      target.x - Math.sin(yaw) * 6,
      target.y + sy * 6 + 0.2,
      target.z - Math.cos(yaw) * 6
    );
    cam.lookAt(look);
  },

  /* --------------------------- player ------------------------------- */
  updatePlayer(dt, t) {
    const p = this.player, W = this.world;
    if (!p.alive) {
      p.deadT += dt;
      if (p.deadT > 2.2 && !this.dead) this.onPlayerDead();
      return;
    }
    const look = Input.look();
    p.camYaw -= look.x;
    p.pitch = clamp(p.pitch - look.y, -0.85, 0.45);

    if (p.inCar) { this.updateCarDrive(dt, t); return; }

    const ax = Input.axis();
    const fwd = new THREE.Vector3(-Math.sin(p.camYaw), 0, -Math.cos(p.camYaw));
    const right = new THREE.Vector3(Math.cos(p.camYaw), 0, -Math.sin(p.camYaw));
    const dir = new THREE.Vector3().addScaledVector(fwd, -ax.y).addScaledVector(right, ax.x);
    const mag = dir.length();
    let speed = p.speed * (Input.sprint ? p.sprintMul : 1);
    if (this.act === 3) speed *= 0.52;
    if (mag > 0.08) {
      dir.normalize();
      p.pos.x += dir.x * speed * mag * dt;
      p.pos.z += dir.z * speed * mag * dt;
      p.walkPhase += dt * (6 + speed * 0.9);
      if (Math.sin(p.walkPhase) > 0.96) Sfx.play('step');
    } else p.walkPhase += dt * 1.2;

    circleVsBoxes(p.pos, 0.42, W.colliders);
    const lim = W.bounds || 250;
    p.pos.x = clamp(p.pos.x, -lim, lim);
    p.pos.z = clamp(p.pos.z, -lim, lim);

    // jump
    if (Input.consumeJump() && !p.jumping) { p.vy = 5.2; p.jumping = true; }
    if (p.jumping) {
      p.vy -= 15 * dt; p.y += p.vy * dt;
      if (p.y <= 0) { p.y = 0; p.vy = 0; p.jumping = false; }
    }
    p.pos.y = p.y;
    p.mesh.position.set(p.pos.x, p.y, p.pos.z);
    p.mesh.rotation.y = p.camYaw;

    // walk animation
    const parts = p.mesh.userData.parts;
    if (parts && parts.legL) {
      const sw = Math.sin(p.walkPhase) * (mag > 0.08 ? 0.75 : 0.06);
      parts.legL.rotation.x = sw; parts.legR.rotation.x = -sw;
      if (parts.bootL) { parts.bootL.position.z = 0.04 + Math.sin(p.walkPhase) * 0.12; parts.bootR.position.z = 0.04 - Math.sin(p.walkPhase) * 0.12; }
      if (parts.armL && !parts.gun) parts.armL.rotation.x = -sw * 0.8;
      if (parts.armR && !parts.gun) parts.armR.rotation.x = sw * 0.8;
    }

    // animation state
    if (p.mesh.userData.mixer) {
      const moving = mag > 0.08;
      let st = 'idle';
      if (p.reloading > 0) st = 'reload';
      else if (t - p.lastShot < 0.2) st = 'shoot';
      else if (moving) st = (Input.sprint ? 'run' : 'walk');
      animState(p.mesh, st, moving ? clamp(speed / 4.7, 0.7, 1.6) : 1);
      p.mesh.userData.mixer.update(dt);
    }

    // reload
    if (Input.consumeReload() && p.reloading <= 0 && p.ammo < p.mag) this.startReload();
    if (p.reloading > 0) {
      p.reloading -= dt;
      if (p.reloading <= 0) { p.ammo = p.mag; updateAmmo(); Sfx.play('reload'); }
    }

    // shooting
    const W2 = WEAPONS[p.weapon];
    if (Input.fire && p.reloading <= 0) {
      const interval = 60 / W2.rpm;
      if (t - p.lastShot >= interval) {
        if (p.ammo <= 0) { Sfx.play('empty'); this.startReload(); }
        else { this.shoot(t); p.lastShot = t; }
      }
    }

    // use / enter car
    if (Input.consumeUse()) this.tryUse();

    // hurt flash decay
    if (p.hurtT > 0) { p.hurtT -= dt; $('damage').style.opacity = String(clamp(p.hurtT * 2.2, 0, 0.85)); }
    if (p.hurtT <= 0) $('damage').style.opacity = '0';
  },

  startReload() {
    const p = this.player, W = WEAPONS[p.weapon];
    if (p.reloading > 0) return;
    p.reloading = W.reload;
    Sfx.play('reload');
    this.toast('بتعمّر…', 900);
  },

  shoot(t) {
    const p = this.player, cam = this.camera, W = WEAPONS[p.weapon];
    const origin = cam.position.clone();
    const dir = new THREE.Vector3();
    cam.getWorldDirection(dir);
    // spread
    dir.x += rnd(-W.spread, W.spread);
    dir.y += rnd(-W.spread, W.spread);
    dir.z += rnd(-W.spread, W.spread);
    dir.normalize();

    // aim assist
    let aimE = null;
    if (Save.d.settings.aim && Game.world.enemies.length) {
      let best = 1e9;
      for (const e of Game.world.enemies) {
        if (e.dead) continue;
        const to = new THREE.Vector3(e.pos.x - origin.x, (e.pos.y + 1.1) - origin.y, e.pos.z - origin.z);
        const d = to.length();
        if (d > 34) continue;
        const dot = to.normalize().dot(dir);
        if (dot > 0.985 && d < best && !segmentBlocked(p.pos.x, p.pos.z, e.pos.x, e.pos.z, this.world.colliders)) { best = d; aimE = e; }
      }
      if (aimE) {
        dir.set(aimE.pos.x - origin.x, aimE.pos.y + 1.1 - origin.y, aimE.pos.z - origin.z).normalize();
      }
    }

    const wallT = worldRay(origin, dir, W.range, this.world.colliders);
    let hitE = null, hitT = wallT, hitPoint = null;
    for (const e of this.world.enemies) {
      if (e.dead) continue;
      const c = new THREE.Vector3(e.pos.x, e.pos.y + (e.type === 'drone' ? 0 : 1.15), e.pos.z);
      const tt = raySphere(origin, dir, c, e.type === 'drone' ? 0.95 : e.type === 'dummy' ? 1.05 : 0.62);
      if (tt > 0.5 && tt < hitT) { hitT = tt; hitE = e; }
    }
    hitPoint = origin.clone().addScaledVector(dir, Math.min(hitT, W.range));

    // tracer from the gun
    const gunPos = new THREE.Vector3();
    if (p.mesh.userData.parts && p.mesh.userData.parts.gun) p.mesh.userData.parts.gun.getWorldPosition(gunPos);
    else gunPos.copy(p.pos).setY(1.2);
    gunPos.add(new THREE.Vector3(-Math.sin(p.camYaw) * 0.4, 0.1, -Math.cos(p.camYaw) * 0.4));
    FX.tracer(gunPos, hitPoint, p.weapon === 'pulse' ? 0x37e6ff : 0xffd08a);
    if (window.FX2) { FX2.muzzle(gunPos.clone().addScaledVector(dir, 0.5), dir, p.weapon === 'pulse' ? 1.35 : 1.15); FX2.shell(gunPos, dir); }
    if (hitT >= W.range || hitT === wallT) { FX.spark(hitPoint, 3); if (window.FX2) FX2.impact(hitPoint, false); }
    else if (window.FX2) FX2.impact(hitPoint, !!hitE);
    if (Sfx.shotWeapon) Sfx.shotWeapon(p.weapon); else Sfx.play(W.sfx);
    p.ammo--;
    updateAmmo();
    p.camYaw += rnd(-0.004, 0.004);
    if (hitE) damageEnemy(hitE, W.dmg * rnd(0.9, 1.1), hitPoint);
    this.onShot && this.onShot(hitPoint, hitE);
    if (p.ammo === 0) this.startReload();
  },

  tryUse() {
    const p = this.player;
    if (p.inCar) { this.exitCar(); return; }
    let best = null, bd = 4.2;
    for (const v of this.world.vehicles) {
      const d = v.pos.distanceTo(p.pos);
      if (d < bd) { bd = d; best = v; }
    }
    if (best) this.enterCar(best);
    else this.onUse && this.onUse();
  },

  enterCar(v) {
    const p = this.player;
    p.inCar = v; v.driver = p;
    p.mesh.visible = false;
    Sfx.play('engine');
    if (Sfx.engine) Sfx.engine(true);
    this.toast('العربية بتاعتك · العصا للسواقة · استخدم عشان تنزل', 2600);
  },
  exitCar() {
    const p = this.player, v = p.inCar;
    if (Sfx.engine) Sfx.engine(false);
    if (!v) return;
    p.pos.set(v.pos.x + Math.cos(v.angle) * 2.2, 0, v.pos.z - Math.sin(v.angle) * 2.2);
    circleVsBoxes(p.pos, 0.5, this.world.colliders);
    v.driver = null; v.speed = 0;
    p.inCar = null;
    p.mesh.visible = true;
    p.mesh.position.copy(p.pos);
  },

  updateCarDrive(dt, t) {
    const p = this.player, car = p.inCar, W = this.world;
    const ax = Input.axis();
    const throttle = -ax.y;
    const steer = ax.x;
    const maxF = 26, maxR = -9;
    if (throttle > 0.05) car.speed = lerp(car.speed, maxF * throttle, damp(dt, 1.1));
    else if (throttle < -0.05) car.speed = lerp(car.speed, maxR * -throttle, damp(dt, 1.4));
    else car.speed = lerp(car.speed, 0, damp(dt, 0.9));
    if (car.speed !== 0) {
      const turn = steer * 1.9 * clamp(Math.abs(car.speed) / 10, 0.15, 1) * Math.sign(car.speed);
      car.angle += turn * dt;
      const nx = car.pos.x - Math.sin(car.angle) * car.speed * dt;
      const nz = car.pos.z - Math.cos(car.angle) * car.speed * dt;
      const old = car.pos.clone();
      car.pos.set(nx, 0, nz);
      circleVsBoxes(car.pos, 1.5, W.colliders);
      if (old.distanceTo(car.pos) > 0.05) {
        if (Math.abs(car.speed) > 12) { Sfx.play('crash'); this.shake = 0.35; }
        car.speed *= 0.25;
      }
      const lim = W.bounds || 250;
      car.pos.x = clamp(car.pos.x, -lim, lim);
      car.pos.z = clamp(car.pos.z, -lim, lim);
    }
    p.pos.copy(car.pos);
    car.mesh.position.set(car.pos.x, 0, car.pos.z);
    car.mesh.rotation.y = car.angle;
    // running over enemies
    for (const e of W.enemies) {
      if (e.dead) continue;
      if (Math.abs(e.pos.x - car.pos.x) < 1.9 && Math.abs(e.pos.z - car.pos.z) < 2.6 && Math.abs(car.speed) > 6) {
        damageEnemy(e, 200, e.pos.clone().setY(1));
      }
    }
  },

  onPlayerDead() {
    this.dead = true;
    $('damage').style.opacity = '0.6';
    this.toast('مت. بترجع لآخر نقطة…', 2600);
    setTimeout(() => {
      const p = this.player;
      p.alive = true; p.hp = p.maxHp; p.deadT = 0; p.mesh.rotation.x = 0;
      p.pos.set(this.checkpoint.x, 0, this.checkpoint.z);
      p.mesh.position.copy(p.pos);
      p.inCar = null; p.mesh.visible = true;
      this.dead = false; $('damage').style.opacity = '0';
      this.updateHUD(true);
    }, 2200);
  },

  /* ------------------------------ HUD ------------------------------- */
  updateHUD(force) {
    const p = this.player; if (!p) return;
    $('hp-fill').style.width = clamp(p.hp / p.maxHp * 100, 0, 100) + '%';
    $('ar-fill').style.width = clamp(p.armor, 0, 100) + '%';
    $('money').textContent = fmtMoney(this.money) + ' ج.م';
    $('wanted').textContent = this.wanted > 0 ? '★'.repeat(this.wanted) : '';
    updateAmmo();
  },

  drawMinimap() {
    const c = $('minimap'); if (!c) return;
    const x = c.getContext('2d');
    const S = 220, cx = S / 2, cy = S / 2, scale = 2.6;
    const p = this.player;
    x.clearRect(0, 0, S, S);
    x.save();
    x.beginPath(); x.arc(cx, cy, S / 2, 0, TAU); x.clip();
    x.fillStyle = 'rgba(6,10,14,.9)'; x.fillRect(0, 0, S, S);
    x.translate(cx, cy);
    x.rotate(p.camYaw);
    x.translate(-p.pos.x * scale, -p.pos.z * scale);
    const W = this.world;
    // buildings
    x.fillStyle = 'rgba(90,120,140,.55)';
    for (let i = 0; i < W.colliders.length; i++) {
      const b = W.colliders[i];
      const w = (b.x2 - b.x1) * scale, h = (b.z2 - b.z1) * scale;
      if (w < 3 && h < 3) continue;
      if (Math.abs((b.x1 + b.x2) / 2 - p.pos.x) > 90 || Math.abs((b.z1 + b.z2) / 2 - p.pos.z) > 90) continue;
      x.fillRect(b.x1 * scale, b.z1 * scale, w, h);
    }
    // waypoint
    if (this.mission && this.mission.marker) {
      const m = this.mission.marker;
      x.fillStyle = '#37e6ff';
      x.beginPath();
      x.arc(m.x * scale, m.z * scale, 7, 0, TAU);
      x.fill();
    }
    // enemies
    x.fillStyle = '#ff3b4e';
    for (const e of W.enemies) {
      if (e.dead) continue;
      x.beginPath(); x.arc(e.pos.x * scale, e.pos.z * scale, 4, 0, TAU); x.fill();
    }
    // vehicles
    x.fillStyle = '#ffb02e';
    for (const v of W.vehicles) {
      if (v === p.inCar) continue;
      x.fillRect(v.pos.x * scale - 2, v.pos.z * scale - 2, 4, 4);
    }
    x.restore();
    // player arrow
    x.save(); x.translate(cx, cy); x.rotate(-0); x.fillStyle = '#fff';
    x.beginPath(); x.moveTo(0, -9); x.lineTo(7, 7); x.lineTo(0, 3); x.lineTo(-7, 7); x.closePath(); x.fill();
    x.restore();
    // ring
    x.strokeStyle = 'rgba(55,230,255,.35)'; x.lineWidth = 3;
    x.beginPath(); x.arc(cx, cy, S / 2 - 2, 0, TAU); x.stroke();
  },

  /* --------------------------- damage / death ----------------------- */
  hurt(amount, from) {
    const p = this.player;
    if (!p.alive || p.godMode) return;
    let dmg = amount;
    if (p.armor > 0) {
      const abs = Math.min(p.armor, dmg * 0.6);
      p.armor -= abs; dmg -= abs;
    }
    p.hp -= dmg;
    p.hurtT = 0.45;
    Sfx.play('hurt');
    if (p.hp <= 0) {
      p.hp = 0; p.alive = false; p.deadT = 0;
      Sfx.play('collapse');
    }
    this.updateHUD();
  },

  /* --------------------------- subtitles ---------------------------- */
  say(name, text, dur) {
    const box = $('subtitles');
    $('sub-name').textContent = name || '';
    $('sub-text').textContent = text || '';
    box.classList.toggle('hidden', !text);
    if (text) {
      clearTimeout(this._subT);
      this._subT = setTimeout(() => { box.classList.add('hidden'); }, (dur || 3) * 1000);
    }
  },

  cine(lines, cb) {
    this.state = 'cinematic';
    Input.fire = false;
    document.body.classList.add('cinema');
    let i = 0;
    const step = () => {
      if (i >= lines.length) {
        document.body.classList.remove('cinema');
        $('subtitles').classList.add('hidden');
        this.state = 'playing';
        if (cb) cb();
        return;
      }
      const L = lines[i++];
      this.say(L[0], L[1], L[2] || 3.2);
      setTimeout(step, (L[2] || 3.2) * 1000 + 250);
    };
    setTimeout(step, 300);
  },

  /* --------------------------- mission ------------------------------ */
  startMission(n) {
    this.mission = { act: n, i: -1, steps: [], marker: null, data: {} };
    this.setupAct(n);
    this.gotoStep(0);
  },

  gotoStep(i) {
    const m = this.mission;
    if (!m) return;
    m.i = i;
    if (i >= m.steps.length) { this.endAct(); return; }
    const s = m.steps[i];
    m.current = s;
    m.marker = s.marker || null;
    $('objective-text').textContent = s.text;
    if (s.start) s.start.call(this);
  },

  nextStep() {
    const m = this.mission;
    if (!m) return;
    this.gotoStep(m.i + 1);
  },

  stepAt(x, z, r) {
    const p = this.player;
    return hypot(p.pos.x - x, p.pos.z - z) < (r || 6);
  },

  updateMission(dt) {
    const m = this.mission;
    if (!m || this.state !== 'playing') return;
    const s = m.current;
    if (!s) return;
    if (s.update) s.update.call(this, dt);
    if (m.marker) {
      const p = this.player;
      const d = hypot(p.pos.x - m.marker.x, p.pos.z - m.marker.z);
      if (d < (m.marker.r || 6) && s.onEnter && !s._entered) { s._entered = true; s.onEnter.call(this); }
    }
    if (s.check && s.check.call(this)) this.nextStep();
  },

  setMarker(x, z, r) {
    if (this.mission) this.mission.marker = { x: x, z: z, r: r || 6 };
  },

  spawnWave(list) {
    list.forEach((it) => spawnEnemy(it[0], it[1], it[2], it[3]));
    this.combat = true;
  },

  enemiesLeft() {
    return this.world.enemies.filter((e) => !e.dead).length;
  },

  addMoney(n) {
    this.money += n;
    Save.d.money = this.money; Save.write();
    this.updateHUD();
  },

  /* ---------------------------- act end ----------------------------- */
  endAct() {
    const n = this.act;
    Save.d.act = Math.max(Save.d.act || 1, Math.min(4, n + 1));
    Save.d.seen = true; Save.d.money = this.money; Save.write();
    this.state = 'actend';
    Input.fire = false;
    if (n < 4) {
      const nextNames = ['', 'المدينة', 'التلج', '٢٠٧٧', ''];
      const lines = {
        1: [['', 'خلصت الفصل الأول: الجيش.', 3], ['', 'الجيش رماه. المدينة مستنياه. الفصل التاني: المدينة.', 4]],
        2: [['', 'خلصت الفصل التاني: المدينة.', 3], ['', 'خانوه. جري في الجبل. الفصل التالت: التلج.', 4]],
        3: [['', 'خلص الفصل التالت: التلج.', 3], ['', 'فتح عينه في ٢٠٧٧. الفصل الرابع والأخير.', 4]]
      }[n];
      this.cine(lines, () => {
        this.state = 'actend';
        $('end-t').textContent = 'خلص الفصل ' + n;
        $('end-d').textContent = 'الفصل الجاي: ' + nextNames[n + 1] + ' — اضغط عشان تكمّل.';
        $('endcard').classList.remove('hidden');
        $('btn-end-menu').textContent = 'الفصل الجاي';
        $('btn-end-menu').onclick = () => { $('endcard').classList.add('hidden'); this.startAct(n + 1, true); };
        $('btn-end-credits').classList.remove('hidden');
      });
    } else {
      this.cine([
        ['سراج', 'وصلت للبرج. المدينة كلها تحت رجليك… وأنا لسه فاكر التلج.', 4],
        ['', 'خلصت القصة. من جندي مجهول لمجرم كبير لواحد صحى في ٢٠٧٧.', 4]
      ], () => {
        this.state = 'end';
        $('end-t').textContent = 'خلصت القصة';
        $('end-d').textContent = 'من الجيش للمدينة للتلج لـ٢٠٧٧. شكراً إنك لعبت ' + CFG.NAME + '. من صناعة ' + CFG.DEV + ' — ' + CFG.STUDIO;
        $('endcard').classList.remove('hidden');
        $('btn-end-menu').textContent = 'القائمة الرئيسية';
        $('btn-end-menu').onclick = () => { $('endcard').classList.add('hidden'); this.showMenu(); };
        $('btn-end-credits').classList.remove('hidden');
      });
    }
  }
};

/* ============================ ACT 3: SNOW =========================== */
function buildSnow(scene) {
  const W = new World(scene, { bounds: 150, kind: 'snow' });
  const snowMat = new THREE.MeshLambertMaterial({ map: TEX.ground('snow') });
  const st = snowMat.map.clone(); st.needsUpdate = true; st.repeat.set(30, 30); snowMat.map = st;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), snowMat);
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x3a2f26 });
  const leafMat = new THREE.MeshLambertMaterial({ color: 0x1e3a2e });
  const rockMat = new THREE.MeshLambertMaterial({ color: 0x8a9299 });
  const snowCap = new THREE.MeshLambertMaterial({ color: 0xe8f2f8 });

  const trunkGeo = new THREE.CylinderGeometry(0.28, 0.4, 1, 6);
  const coneGeo = new THREE.ConeGeometry(1, 1, 7);
  const trees = [];
  for (let i = 0; i < 95; i++) {
    let x = 0, z = 0, tries = 0;
    do {
      const ang = rnd(0, TAU), dd = rnd(22, 145);
      x = Math.cos(ang) * dd; z = Math.sin(ang) * dd;
      tries++;
    } while (hypot(x, z - 20) < 20 && tries < 12);
    const h = rnd(7, 15);
    trees.push({ x: x, z: z, h: h, r: rnd(0, TAU) });
    W.collide(x, z, 1.4, 1.4);
  }
  const trunkIM = new THREE.InstancedMesh(trunkGeo, trunkMat, trees.length);
  const leaf1 = new THREE.InstancedMesh(coneGeo, leafMat, trees.length);
  const leaf2 = new THREE.InstancedMesh(coneGeo, leafMat, trees.length);
  const leaf3 = new THREE.InstancedMesh(coneGeo, leafMat, trees.length);
  const cap1 = new THREE.InstancedMesh(coneGeo, snowCap, trees.length);
  const cap2 = new THREE.InstancedMesh(coneGeo, snowCap, trees.length);
  const cap3 = new THREE.InstancedMesh(coneGeo, snowCap, trees.length);
  const mm = new THREE.Matrix4(), qq = new THREE.Quaternion(), vv = new THREE.Vector3(), ss = new THREE.Vector3();
  trees.forEach((tr, i) => {
    const h = tr.h;
    qq.setFromEuler(new THREE.Euler(0, tr.r, 0));
    vv.set(tr.x, h * 0.25, tr.z); ss.set(1, h * 0.5, 1); mm.compose(vv, qq, ss); trunkIM.setMatrixAt(i, mm);
    const lv = [[2.9, h * 0.5, h * 0.42], [2.2, h * 0.44, h * 0.62], [1.5, h * 0.38, h * 0.8]];
    const capv = [[2.95, h * 0.2, h * 0.52], [2.25, h * 0.17, h * 0.7], [1.55, h * 0.15, h * 0.86]];
    const meshes = [leaf1, leaf2, leaf3], caps = [cap1, cap2, cap3];
    for (let k = 0; k < 3; k++) {
      vv.set(tr.x, lv[k][2], tr.z); ss.set(lv[k][0], lv[k][1], lv[k][0]); mm.compose(vv, qq, ss); meshes[k].setMatrixAt(i, mm);
      vv.set(tr.x, capv[k][2], tr.z); ss.set(capv[k][0], capv[k][1], capv[k][0]); mm.compose(vv, qq, ss); caps[k].setMatrixAt(i, mm);
    }
  });
  [trunkIM, leaf1, leaf2, leaf3, cap1, cap2, cap3].forEach((im) => { im.instanceMatrix.needsUpdate = true; W.group.add(im); });

  const rockGeo = new THREE.DodecahedronGeometry(1, 0);
  const rockIM = new THREE.InstancedMesh(rockGeo, rockMat, 30);
  const rm = new THREE.Matrix4(), rq = new THREE.Quaternion(), rv = new THREE.Vector3(), rs = new THREE.Vector3();
  for (let i = 0; i < 30; i++) {
    const ang = rnd(0, TAU), dd = rnd(14, 130);
    const sc = rnd(0.8, 2.6);
    rv.set(Math.cos(ang) * dd, rnd(0.1, 0.5), Math.sin(ang) * dd);
    rq.setFromEuler(new THREE.Euler(rnd(0, 3), rnd(0, 3), rnd(0, 3)));
    rs.set(sc, sc * 0.8, sc);
    rm.compose(rv, rq, rs);
    rockIM.setMatrixAt(i, rm);
    W.collide(rv.x, rv.z, sc * 1.6, sc * 1.6);
  }
  rockIM.instanceMatrix.needsUpdate = true;
  W.group.add(rockIM);
  // wrecked truck
  const truck = makeCarMesh(0x556070, 'sedan');
  truck.position.set(6, 0, -18);
  truck.rotation.y = 0.8;
  truck.rotation.z = 0.16;
  W.group.add(truck);
  W.collide(6, -18, 4, 4);
  // the light
  const lightPos = new THREE.Vector3(-10, 2.2, -95);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 10), new THREE.MeshBasicMaterial({ color: 0xfff0c0 }));
  bulb.position.copy(lightPos);
  W.group.add(bulb);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.scale.set(9, 9, 1);
  glow.position.copy(lightPos);
  W.group.add(glow);
  const pl = new THREE.PointLight(0xffd9a0, 1.4, 60, 2);
  pl.position.copy(lightPos);
  scene.add(pl);

  scene.fog = new THREE.Fog(0xdbe7ef, 12, 95);
  scene.background = new THREE.Color(0xdbe7ef);
  addSky(scene, '#8fa8bd', '#cfdde8', '#e8f1f6');
  scene.add(new THREE.HemisphereLight(0xdfeef8, 0xc8d8e2, 1.05));
  const sun = new THREE.DirectionalLight(0xe8f4ff, 0.55);
  sun.position.set(30, 60, 20);
  scene.add(sun);
  ground.receiveShadow = true;

  W.spawn = new THREE.Vector3(0, 0, 20);
  W.lightPos = lightPos;
  return W;
}

/* ============================== missions ============================= */
Game.setupAct = function (n) {
  const self = this, W = this.world;
  const S = [];

  if (n === 1) {
    (W.rangeTargets || []).forEach((t) => spawnEnemy('dummy', t.x, t.z, {}));
    S.push({
      text: 'اتجمع في الساحة قدام القائد',
      marker: { x: 0, z: 16, r: 6 },
      start() { self.say('القائد', 'جندي! النهارده أول يوم ليك في الميدان. اسمع الأمر ونفذه، ومفيش كلام.', 3.6); },
      onEnter() { self.nextStep(); }
    });
    S.push({
      text: 'ميدان التدريب: صوّب على 5 أهداف',
      marker: { x: 0, z: -14, r: 9 },
      start() {
        self.mission.data.hits = self.world.enemies.filter((e) => e.type === 'dummy' && e.dead).length;
        self.say('القائد', 'خمس أهداف قدامك. اضرب زرار "ضرب" وانت مصوّب عليهم.', 3.4);
      },
      check() { return self.world.enemies.filter((e) => e.type === 'dummy' && e.dead).length >= 5; }
    });
    S.push({
      text: 'اتقدم للمخزن — في حاجة غلط',
      marker: { x: W.compound.x, z: W.compound.z + 6, r: 8 },
      start() { self.say('الراديو', 'كل الوحدات… في حركة غريبة حوالين المخزن. خد حذرك.', 3.2); },
      onEnter() {
        self.say('القائد', 'اتعرضنا! اقضي عليهم!', 2.6);
        self.spawnWave([
          ['soldier', W.compound.x - 8, W.compound.z + 10],
          ['soldier', W.compound.x + 6, W.compound.z + 12],
          ['soldier', W.compound.x + 12, W.compound.z - 2],
          ['soldier', W.compound.x - 14, W.compound.z - 2],
          ['soldier', W.compound.x, W.compound.z - 8],
          ['soldier', W.compound.x + 30, W.compound.z + 16]
        ]);
        self.checkpoint = { x: W.compound.x, z: W.compound.z + 14 };
        self.nextStep();
      }
    });
    S.push({
      text: 'اقضي على الأعداء في المخزن',
      start() { self.combat = true; },
      check() { return self.enemiesLeft() <= 0; }
    });
    S.push({
      text: 'ارجع للقائد',
      marker: { x: 0, z: 30, r: 7 },
      start() { self.combat = false; },
      onEnter() {
        self.cine([
          ['القائد', 'الراجل اللي كان معانا… كان بيبيع سلاح للمخزن. وإنت شفت وشه.', 3.4],
          ['سراج', 'أنا نفذت الأمر. بس مفيش حد هيدفع التمن غيري.', 3.2],
          ['', 'بعد شهر، الجيش خرج من حياته. المدينة كانت مستنية.', 3.6]
        ], () => { self.endAct(); });
      }
    });
  }

  if (n === 2) {
    const car = spawnCar(W.spawn.x, W.spawn.z - 9, 0, 0x8a2f2f, 'sedan');
    S.push({
      text: 'اسرق عربية: اقرب منها واضغط "استخدم"',
      marker: { x: W.spawn.x, z: W.spawn.z - 9, r: 4.5 },
      start() { self.say('', 'مفيش شغل من غير عربية. خد اللي قدامك.', 2.8); },
      check() { return !!self.player.inCar; }
    });
    const drop = { x: -94.5, z: -94.5 };
    S.push({
      text: 'وصّل الشحنة للعلامة على الخريطة',
      marker: { x: drop.x, z: drop.z, r: 9 },
      start() { self.say('', 'الشحنة في الشنطة. العلامة على الخريطة — سوق وانزل عندها.', 3.2); },
      onEnter() {
        self.addMoney(1200);
        Sfx.play('pickup');
        self.nextStep();
      }
    });
    S.push({
      text: 'روح للتاجر وخد السلاح',
      marker: { x: 31.5, z: -94.5, r: 6 },
      onEnter() {
        self.player.setWeapon('rifle');
        self.say('التاجر', 'خد دي. بندقية تشتغل. لو عايز تبقى حد كبير، هتحتاج أكتر من كده.', 3.4);
        self.nextStep();
      }
    });
    S.push({
      text: 'اقضي على أفراد العصابة في المخزن',
      marker: { x: -94.5, z: 31.5, r: 9 },
      onEnter() {
        self.spawnWave([
          ['gang', -94.5, 24], ['gang', -88, 31], ['gang', -100, 31],
          ['gang', -94.5, 38], ['gang', -86, 40], ['gang', -102, 24]
        ]);
        self.checkpoint = { x: -94.5, z: 45 };
        self.nextStep();
      },
      check() { return self.enemiesLeft() <= 0; }
    });
    S.push({
      text: 'الشرطة جت — اهرب للعلامة',
      start() {
        self.wanted = 3;
        self.say('', 'الشرطة! اهرب ومتخليش حد يلحقك.', 3);
        for (let i = 0; i < 3; i++) {
          const v = spawnCar(-94.5 + i * 6, 50, 0, 0xffffff, 'police');
          v.speed = 8;
        }
        self.setMarker(94.5, 94.5, 10);
        self.nextStep();
      }
    });
    S.push({
      text: 'اوصل لنقطة الاختفاء',
      marker: { x: 94.5, z: 94.5, r: 10 },
      onEnter() {
        self.wanted = 0;
        self.addMoney(2500);
        Sfx.play('ok');
        self.say('', 'خلصت منهم. بقيت معروف في المدينة.', 3);
        self.nextStep();
      }
    });
    S.push({
      text: 'الليلة الكبيرة: خد الخزنة من البنك',
      marker: { x: 0, z: 0, r: 8 },
      start() { self.wanted = 0; self.combat = false; },
      onEnter() {
        self.cine([
          ['الشريك', 'الخزنة فتحت. خد نصيبك وامشي.', 3],
          ['سراج', 'نصيبي؟ أنا اللي عملت كل حاجة.', 2.8],
          ['الشريك', 'ومين قال إن الشريك بيسيب شريكه يعيش؟', 3],
          ['', 'ضربة على دماغه. الدنيا ضلمت. التلج بدأ ينزل.', 3.6]
        ], () => { self.endAct(); });
      }
    });
  }

  if (n === 3) {
    this.player.hp = 62;
    this.player.armor = 0;
    S.push({
      text: 'امشي… الجبل قدامك',
      marker: { x: 0, z: -35, r: 9 },
      start() {
        self.say('', 'مفيش إحساس في رجليه. التلج بيغطي كل حاجة.', 3.4);
        self.weather && Sfx.play('wind', { dur: 3 });
      },
      onEnter() {
        self.say('سراج', 'أنا لسه سامع صوتها… صوت المدينة.', 3);
        self.nextStep();
      }
    });
    S.push({
      text: 'كمّل… في نور بعيد',
      marker: { x: -10, z: -70, r: 10 },
      start() {
        for (let i = 0; i < 3; i++) {
          const e = spawnEnemy('gang', rnd(-14, 14), -55 - i * 8, {});
          e.hp = 1; e.maxHp = 1; e.ghost = true; e.mesh.children.forEach((c) => { if (c.material) { c.material = c.material.clone(); c.material.transparent = true; c.material.opacity = 0.55; } });
          setTimeout(() => { if (!e.dead) { e.dead = true; e.mesh.visible = false; } }, 4200);
        }
      },
      onEnter() { self.nextStep(); }
    });
    S.push({
      text: 'اقترب من النور',
      marker: { x: W.lightPos.x, z: W.lightPos.z, r: 7 },
      onEnter() {
        self.player.alive = false;
        Sfx.play('collapse');
        self.cine([
          ['سراج', 'أنا… مش خايف.', 3],
          ['', 'راح على الأرض. التلج غطاه. مفيش حد جاي.', 3.4],
          ['', 'وفجأة… نور.', 2.4]
        ], () => { self.player.alive = true; self.endAct(); });
      }
    });
  }

  if (n === 4) {
    this.player.setWeapon('pulse');
    this.player.armor = 60;
    S.push({
      text: 'افتح عينيك',
      start() {
        Sfx.play('wake');
        self.cine([
          ['', '٢٠٧٧. المدينة اللي سابها مبقتش زي ما هي.', 3.4],
          ['مجهول', 'انت صحيت؟ متتحركش كتير. جسمك لسه بارد.', 3.2]
        ], () => { self.nextStep(); });
      }
    });
    S.push({
      text: 'جرّب القدرة الجديدة: زرار "قفز" للاندفاع',
      start() { self.say('', 'في حاجة في دمك بتتحرك. اضغط "قفز" وانت ماشي.', 3.4); },
      check() { return (self.mission.data.dashes || 0) >= 2; }
    });
    S.push({
      text: 'اقضي على الدرونز',
      marker: { x: 31.5, z: 31.5, r: 12 },
      onEnter() {
        self.spawnWave([
          ['drone', 14, -6], ['drone', -14, -10], ['drone', 4, -22], ['drone', -6, 16]
        ]);
        self.say('', 'الدرونز شافتك. متسيبهاش تحاصرك.', 3);
        self.nextStep();
      },
      check() { return self.enemiesLeft() <= 0; }
    });
    S.push({
      text: 'اوصل للبرج في نص المدينة',
      marker: { x: 0, z: 0, r: 12 },
      start() {
        self.spawnWave([['drone', 20, -30], ['drone', -20, -34], ['drone', 0, -44]]);
        self.say('', 'البرج قدامك. متوقفش.', 3);
      },
      onEnter() { self.nextStep(); }
    });
    S.push({
      text: 'ادخل البرج',
      marker: { x: 0, z: 0, r: 6 },
      onEnter() { self.endAct(); }
    });
  }

  this.mission.steps = S;
};

/* =============================== loop =============================== */
Game.updateLights = function (dt) {
  const p = this.player, W = this.world;
  if (!W || !p) return;
  if (W.sun) {
    const off = W.sunOffset || new THREE.Vector3(-60, 90, 40);
    W.sun.position.set(p.pos.x + off.x, off.y, p.pos.z + off.z);
    if (W.sun.target) { W.sun.target.position.set(p.pos.x, 0, p.pos.z); W.sun.target.updateMatrixWorld(); }
  }
  if (W.neon) {
    const t = this.clock;
    for (let i = 0; i < W.neon.length; i++) {
      const a = p.camYaw + (i / W.neon.length) * Math.PI * 2;
      const L = W.neon[i];
      L.position.set(p.pos.x + Math.cos(a) * 11, 5.5, p.pos.z + Math.sin(a) * 11);
      L.intensity = 1.5 + Math.sin(t * 2.4 + i * 1.7) * 0.4;
    }
  }
};

Game.loop = function () {
  const self = this;
  let last = performance.now();
  const frame = (ms) => {
    requestAnimationFrame(frame);
    const dtRaw = (ms - last) / 1000;
    last = ms;
    const dt = Math.min(0.05, dtRaw);
    self.clock += dt;
    self._frames++;
    self._fpsT += dtRaw;
    if (self._fpsT > 0.5) {
      self.fps = self._frames / self._fpsT;
      self._frames = 0; self._fpsT = 0;
      if (self.state === 'playing' || self.state === 'cinematic') {
        $('fps').textContent = Math.round(self.fps) + ' fps · ' + self.quality;
        if (Save.d.settings.quality === 'auto' && self.fps < 28 && self.quality !== 'low') { self.applyQuality(); }
      }
    }
    self.tick(dt, self.clock);
    self.updateLights(dt);
    self.renderer.render(self.scene, self.camera);
  };
  requestAnimationFrame(frame);
};

Game.tick = function (dt, t) {
  if (this.state === 'menu') {
    const a = t * 0.06;
    this.camera.position.set(Math.sin(a) * 70, 24 + Math.sin(t * 0.2) * 4, Math.cos(a) * 70);
    this.camera.lookAt(0, 6, 0);
    if (this.world) {
      for (const an of this.world.animated) {
        if (an.kind === 'spin') an.mesh.rotation.z += dt * an.speed;
        if (an.kind === 'flicker') an.mesh.material.opacity = 0.55 + Math.sin(t * 6 + an.seed) * 0.3;
      }
    }
    return;
  }
  if (this.state === 'card' || this.paused) {
    this.updateCamera(dt);
    return;
  }
  if (!this.player) return;

  const playing = (this.state === 'playing');
  if (playing) {
    this.updatePlayer(dt, t);
    this.updateMission(dt);
    if (this.wanted > 0) {
      this.wantedT = (this.wantedT || 0) + dt;
      if (this.wantedT > 16) { this.wantedT = 0; this.wanted = Math.max(0, this.wanted - 1); this.updateHUD(); }
    }
  } else {
    this.updateCamera(dt);
  }
  updateEnemies(dt, t);
  updateVehicles(dt, t);
  updateCivilians(dt, t);
  if (this.weather) this.weather.update(dt, this.player);
  for (const an of this.world.animated) {
    if (an.kind === 'spin') an.mesh.rotation.z += dt * an.speed;
    if (an.kind === 'flicker') an.mesh.material.opacity = 0.55 + Math.sin(t * 6 + an.seed) * 0.3;
  }
  this.updateCamera(dt);
  if (this.world && this.world.clouds) {
    for (const c of this.world.clouds) { c.sp.position.x += c.speed * dt; if (c.sp.position.x > 260) c.sp.position.x = -260; }
  }
  if (this.world && this.world.sun && this.renderer.shadowMap.enabled) {
    const sun = this.world.sun, p = this.player;
    sun.position.set(p.pos.x + 50, 90, p.pos.z + 40);
    sun.target.position.set(p.pos.x, 0, p.pos.z);
    sun.target.updateMatrixWorld();
  }
  FX.update(dt);
  this.hitmarkT -= dt;
  $('hitmark').style.opacity = this.hitmarkT > 0 ? '1' : '0';
  if (this.act === 3) {
    const p = this.player;
    const dLight = hypot(p.pos.x - this.world.lightPos.x, p.pos.z - this.world.lightPos.z);
    p.frost = clamp(1 - dLight / 120, 0.15, 0.95);
    $('frost').style.opacity = String(p.frost * 0.8);
  } else {
    $('frost').style.opacity = '0';
  }
  if (this._hudT === undefined) this._hudT = 0;
  this._hudT += dt;
  if (this._hudT > 0.1) { this._hudT = 0; this.updateHUD(); this.drawMinimap(); }
};

function showHitmark() {
  Game.hitmarkT = 0.12;
}

/* hooks used by player/enemy code */
Game.onEnemyKilled = function (e) {
  if (e.type === 'dummy') {
    this.mission.data.hits = (this.mission.data.hits || 0) + 1;
    Sfx.play('ok');
    return;
  }
  if (this.act === 2) this.addMoney(180);
  this.mission.data.kills = (this.mission.data.kills || 0) + 1;
};

Game.onUse = function () {};

function damagePlayer(amount, from) { Game.hurt(amount, from); }

/* =============================== boot =============================== */
function boot() {
  const start = () => {
    try {
      Models.load().then(() => Game.init()).catch(() => Game.init());
    } catch (err) {
      $('boottext').textContent = 'حصل خطأ: ' + err.message;
      console.error(err);
    }
  };
  if (document.readyState === 'complete' || document.readyState === 'interactive') setTimeout(start, 30);
  else addEventListener('DOMContentLoaded', start);
  window.__SIRAJ = Game;
  window.Game = Game;
  window.Sfx = Sfx;
  window.FX = FX;
  window.Models = Models;
}

/* act 4 dash: patch jump handler */
const _origUpdatePlayer = Game.updatePlayer;
Game.updatePlayer = function (dt, t) {
  if (this.act === 4 && this.state === 'playing' && this.player && this.player.alive && !this.player.inCar) {
    if (Input.jumpPressed) {
      const p = this.player;
      Input.jumpPressed = false;
      const fwd = new THREE.Vector3(-Math.sin(p.camYaw), 0, -Math.cos(p.camYaw));
      p.pos.x += fwd.x * 7.5; p.pos.z += fwd.z * 7.5;
      circleVsBoxes(p.pos, 0.42, this.world.colliders);
      p.dashT = 0.22;
      Sfx.play('wake');
      this.mission && (this.mission.data.dashes = (this.mission.data.dashes || 0) + 1);
      FX.spark(p.pos.clone().setY(1), 8, 0x37e6ff);
      this.toast('اندفاع!', 700);
      if (p.dashT > 0) setTimeout(() => { p.dashT = 0; }, 220);
    }
  }
  _origUpdatePlayer.call(this, dt, t);
};

boot();
})();
