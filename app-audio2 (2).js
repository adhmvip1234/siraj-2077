/* audio2 — real recorded samples layered over the synth fallback */
(function () {
  const A = window.Sfx;
  if (!A) return;
  const NAMES = ['gun_pistol', 'gun_rifle', 'gun_shotgun', 'gun_sniper', 'gun_ak', 'gun_loud',
    'hit_flesh', 'hit_metal', 'explosion', 'steps_snow', 'steps_stone',
    'engine_loop', 'engine_start', 'amb_traffic', 'amb_crowd', 'amb_wind',
    'music_menu', 'music_load', 'ui_click', 'ui_hover'];

  A.bank = {};
  A.loaded = 0;

  A.loadBank = function (cb) {
    if (!A.ctx) A.init();
    if (!A.ready) { if (cb) cb(); return; }
    let left = NAMES.length;
    function b64ToBuf(s) {
      const bin = atob(s);
      const u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      return u8.buffer;
    }
    NAMES.forEach(function (n) {
      const packed = window.__AUDIO_DATA && window.__AUDIO_DATA[n];
      const got = packed
        ? Promise.resolve(b64ToBuf(packed))
        : fetch('sfx-' + n + '.mp3').then(function (r) { if (!r.ok) throw new Error('x'); return r.arrayBuffer(); });
      got.then(function (b) {
        return new Promise(function (res) {
          A.ctx.decodeAudioData(b, function (buf) { A.bank[n] = buf; A.loaded++; res(); }, function () { res(); });
        });
      }).catch(function () { }).then(function () { if (--left === 0 && cb) cb(); });
    });
  };

  A.sample = function (name, o) {
    o = o || {};
    if (!A.ready) return null;
    const b = A.bank[name];
    if (!b) return null;
    const c = A.ctx, t = c.currentTime + (o.delay || 0);
    const s = c.createBufferSource();
    s.buffer = b;
    s.playbackRate.value = o.rate || 1;
    if (o.loop) { s.loop = true; }
    const g = c.createGain();
    const vol = (o.gain == null ? 1 : o.gain);
    g.gain.setValueAtTime(Math.max(0.0001, vol), t);
    if (o.fadeIn) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + o.fadeIn); }
    s.connect(g);
    let tail = g;
    if (o.lowpass) {
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lowpass;
      g.connect(f); tail = f;
    }
    tail.connect(o.bus === 'music' ? A.musBus : A.sfxBus);
    s._gain = g;
    s.start(t, o.offset || 0);
    return s;
  };

  A.shotWeapon = function (weapon) {
    const map = { pistol: 'gun_pistol', rifle: 'gun_rifle', smg: 'gun_ak', shotgun: 'gun_shotgun', sniper: 'gun_sniper', pulse: 'gun_ak' };
    const n = map[weapon] || 'gun_pistol';
    const main = A.sample(n, { gain: 0.8, rate: 0.96 + Math.random() * 0.09 });
    A.sample('gun_loud', { gain: 0.26, rate: 0.86 + Math.random() * 0.1, lowpass: 3200 });
    if (weapon === 'pulse') A.tone(1400, 0.1, 0.07, 'sawtooth', 320);
    if (!main) { A.play('shot'); }
  };

  A.step = function () {
    const act = (window.Game && Game.act) || 1;
    const n = act === 3 ? 'steps_snow' : 'steps_stone';
    const off = act === 3 ? Math.random() * 6.5 : Math.random() * 3.2;
    if (!A.sample(n, { gain: 0.35, rate: 0.92 + Math.random() * 0.16, offset: off })) A.noise(0.05, 420, 1.5, 0.09);
  };

  A.reloadSfx = function () {
    const a = A.sample('hit_metal', { gain: 0.35, rate: 1.5 });
    A.sample('hit_metal', { gain: 0.3, rate: 1.1, delay: 0.17 });
    if (!a) A.play('reload');
  };

  /* ---- ambience loops ---- */
  A.amb = {};
  A.setAmb = function (kind) {
    const want = { city: [['amb_traffic', 0.16], ['amb_crowd', 0.1]], snow: [['amb_wind', 0.28]], cyber: [['amb_traffic', 0.2], ['amb_wind', 0.1]], none: [] }[kind || 'none'] || [];
    const names = want.map(function (w) { return w[0]; });
    Object.keys(A.amb).forEach(function (k) {
      if (names.indexOf(k) < 0) {
        const e = A.amb[k];
        try { e.gain.gain.cancelScheduledValues(A.ctx.currentTime); e.gain.gain.linearRampToValueAtTime(0.0001, A.ctx.currentTime + 0.6); e.src.stop(A.ctx.currentTime + 0.7); } catch (er) { }
        delete A.amb[k];
      }
    });
    want.forEach(function (w) {
      if (A.amb[w[0]] || !A.bank[w[0]]) return;
      const src = A.sample(w[0], { gain: 0.0001, loop: true });
      if (!src) return;
      const c = A.ctx;
      src._gain.gain.cancelScheduledValues(c.currentTime);
      src._gain.gain.setValueAtTime(0.0001, c.currentTime);
      src._gain.gain.linearRampToValueAtTime(w[1], c.currentTime + 1.5);
      A.amb[w[0]] = { src: src, gain: src._gain };
    });
  };

  /* ---- music bed ---- */
  A.musicSrc = null;
  A.music = function (name, o) {
    o = o || {};
    if (A.musicSrc) { try { A.musicSrc.stop(); } catch (e) { } A.musicSrc = null; }
    A.musicName = name;
    if (!name || !A.bank[name] || !A.ready) return;
    const c = A.ctx;
    const s = c.createBufferSource();
    s.buffer = A.bank[name];
    s.loop = o.loop !== false;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, c.currentTime);
    g.gain.linearRampToValueAtTime(o.gain == null ? 0.55 : o.gain, c.currentTime + 1.4);
    s.connect(g); g.connect(A.musBus);
    s.start();
    A.musicSrc = s; A.musicGain = g;
  };

  /* ---- route the old names onto samples ---- */
  const _play = A.play.bind(A);
  A.play = function (name, opt) {
    opt = opt || {};
    switch (name) {
      case 'shot': A.shotWeapon('rifle'); return;
      case 'shot2': A.shotWeapon('pistol'); return;
      case 'laser': if (!A.sample('gun_ak', { gain: 0.22, rate: 1.45 })) _play(name, opt); A.tone(1500, 0.12, 0.05, 'sawtooth', 300); return;
      case 'hit': if (!A.sample('hit_metal', { gain: 0.45, rate: 0.9 + Math.random() * 0.2 })) _play(name, opt); return;
      case 'hurt': if (!A.sample('hit_flesh', { gain: 0.6, rate: 0.9 })) _play(name, opt); return;
      case 'step': A.step(); return;
      case 'reload': A.reloadSfx(); return;
      case 'ui': if (!A.sample('ui_click', { gain: 0.4 })) _play(name, opt); return;
      case 'ok': if (!A.sample('ui_click', { gain: 0.45, rate: 1.3 })) _play(name, opt); return;
      case 'pickup': if (!A.sample('ui_click', { gain: 0.5, rate: 1.6 })) _play(name, opt); return;
      case 'empty': if (!A.sample('hit_metal', { gain: 0.3, rate: 2.1 })) _play(name, opt); return;
      case 'crash': if (!A.sample('hit_metal', { gain: 0.85, rate: 0.55, lowpass: 2400 })) _play(name, opt); A.noise(0.3, 900, 0.7, 0.35); return;
      case 'collapse': if (!A.sample('explosion', { gain: 0.75, rate: 0.8, lowpass: 2600 })) _play(name, opt); return;
      case 'engine': if (A.engineLoop === false) return; return;
      case 'wind': if (!A.bank['amb_wind']) _play(name, opt); return;
      case 'wake': A.sample('hit_metal', { gain: 0.25, rate: 0.7 }); _play(name, opt); return;
      default: _play(name, opt); return;
    }
  };

  A.engine = function (on) {
    if (on) {
      if (A.engSrc || !A.bank['engine_loop']) return;
      A.engSrc = A.sample('engine_loop', { gain: 0.32, loop: true, lowpass: 1600 });
      A.sample('engine_start', { gain: 0.5 });
    } else if (A.engSrc) {
      try { A.engSrc.stop(); } catch (e) { } A.engSrc = null;
    }
  };

  /* ---- hook game states for ambience and music ---- */
  function hookGame() {
    if (!window.Game) return;
    if (Game._audioHooked) return;
    Game._audioHooked = true;
    const _menu = Game.showMenu ? Game.showMenu.bind(Game) : null;
    if (_menu) Game.showMenu = function () {
      _menu.apply(null, arguments);
      A.setAmb('none');
      A.engine(false);
      if (!A.musicSrc || A.musicName !== 'music_menu') A.music('music_menu', { gain: 0.45 });
    };
    const _begin = Game.beginPlay ? Game.beginPlay.bind(Game) : null;
    if (_begin) Game.beginPlay = function () {
      _begin.apply(null, arguments);
      A.music(null);
      A.setAmb(Game.act === 3 ? 'snow' : Game.act === 1 ? 'none' : Game.act === 2 ? 'city' : 'cyber');
    };
    const _act = Game.startAct ? Game.startAct.bind(Game) : null;
    if (_act) Game.startAct = function (n) {
      _act.apply(null, arguments);
      A.music('music_load', { gain: 0.4 });
    };
  }

  A.loadBank(function () {
    hookGame();
    if (window.Game && Game.state === 'menu') A.music('music_menu', { gain: 0.45 });
  });
  setTimeout(hookGame, 800);
  setTimeout(hookGame, 2500);
  window.addEventListener('pointerdown', function () {
    if (A.ctx && A.ctx.state === 'suspended') A.ctx.resume();
    if (!A.bank['gun_pistol']) A.loadBank(hookGame);
  }, { once: true });
})();
