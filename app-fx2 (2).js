/* FX2 — muzzle flash, casings, impact dust/blood, explosions, smoke, debris, screen shake */
(function () {
  const R = { quads: [], shells: [], chunks: [], lights: [], active: 0 };
  let scene = null, cam = null, ready = false;
  let texFlash, texSmoke, texRing, texBlood, texDust;

  function radial(stops) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    stops.forEach(function (s) { g.addColorStop(s[0], s[1]); });
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.needsUpdate = true; return t;
  }
  function ringTex() {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d');
    x.strokeStyle = 'rgba(255,190,120,0.95)'; x.lineWidth = 9;
    x.beginPath(); x.arc(64, 64, 52, 0, Math.PI * 2); x.stroke();
    x.strokeStyle = 'rgba(255,255,255,0.55)'; x.lineWidth = 3;
    x.beginPath(); x.arc(64, 64, 40, 0, Math.PI * 2); x.stroke();
    const t = new THREE.CanvasTexture(c); t.needsUpdate = true; return t;
  }

  const QMAX = 90;
  function initQuads() {
    texFlash = radial([[0, 'rgba(255,255,240,1)'], [0.25, 'rgba(255,206,120,0.95)'], [0.6, 'rgba(255,120,30,0.35)'], [1, 'rgba(0,0,0,0)']]);
    texSmoke = radial([[0, 'rgba(200,205,210,0.55)'], [0.5, 'rgba(150,155,160,0.3)'], [1, 'rgba(0,0,0,0)']]);
    texDust = radial([[0, 'rgba(190,175,150,0.6)'], [0.55, 'rgba(150,140,125,0.28)'], [1, 'rgba(0,0,0,0)']]);
    texBlood = radial([[0, 'rgba(150,12,12,0.95)'], [0.5, 'rgba(110,6,6,0.6)'], [1, 'rgba(0,0,0,0)']]);
    texRing = ringTex();
    for (let i = 0; i < QMAX; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
        map: texSmoke, transparent: true, opacity: 0, depthWrite: false, fog: false,
        blending: THREE.AdditiveBlending, side: THREE.DoubleSide
      }));
      m.visible = false; m.frustumCulled = false; scene.add(m);
      R.quads.push({ mesh: m, life: 0, max: 1, v: new THREE.Vector3(), s0: 1, s1: 1, a: 1, g: 0, spin: 0, kind: 'smoke', flat: false });
    }
  }
  function initSolids() {
    const shellGeo = new THREE.BoxGeometry(0.035, 0.035, 0.075);
    const shellMat = new THREE.MeshLambertMaterial({ color: 0xc8a24a });
    for (let i = 0; i < 30; i++) {
      const m = new THREE.Mesh(shellGeo, shellMat);
      m.visible = false; m.frustumCulled = false; scene.add(m);
      R.shells.push({ mesh: m, life: 0, v: new THREE.Vector3(), rot: new THREE.Vector3() });
    }
    const chunkGeo = new THREE.BoxGeometry(1, 1, 1);
    const chunkMat = new THREE.MeshLambertMaterial({ color: 0x3a3a3e });
    const hotMat = new THREE.MeshBasicMaterial({ color: 0xff8a2a });
    for (let i = 0; i < 40; i++) {
      const hot = i % 3 === 0;
      const m = new THREE.Mesh(chunkGeo, hot ? hotMat : chunkMat);
      m.visible = false; m.frustumCulled = false; scene.add(m);
      R.chunks.push({ mesh: m, life: 0, v: new THREE.Vector3(), rot: new THREE.Vector3(), size: 0.1 });
    }
    for (let i = 0; i < 3; i++) {
      const L = new THREE.PointLight(0xffb060, 0, 26, 2);
      L.visible = false; scene.add(L);
      R.lights.push({ light: L, life: 0, max: 0.2, peak: 0 });
    }
  }

  function takeQuad(kind, tex, blend) {
    let best = null, oldest = null, oldAge = -1;
    for (let i = 0; i < R.quads.length; i++) {
      const q = R.quads[i];
      if (q.life <= 0) { best = q; break; }
      const age = q.max - q.life;
      if (age > oldAge) { oldAge = age; oldest = q; }
    }
    const q = best || oldest;
    if (!q) return null;
    q.mesh.material.map = tex;
    q.mesh.material.blending = blend;
    q.mesh.material.needsUpdate = true;
    q.kind = kind;
    return q;
  }
  function spawnQuad(o) {
    const q = takeQuad(o.kind, o.tex, o.blend);
    if (!q) return;
    q.mesh.visible = true;
    q.mesh.position.copy(o.pos);
    q.mesh.scale.setScalar(o.s0);
    q.mesh.rotation.set(o.flat ? -Math.PI / 2 : 0, o.rot || 0, 0);
    q.mesh.material.opacity = o.a;
    q.mesh.renderOrder = o.kind === 'flash' ? 40 : o.kind === 'ring' ? 35 : o.kind === 'smoke' ? 12 : 20;
    q.life = o.max; q.max = o.max; q.s0 = o.s0; q.s1 = o.s1; q.a = o.a; q.g = o.g || 0;
    q.flat = !!o.flat; q.spin = o.spin || 0;
    q.v.copy(o.v || new THREE.Vector3());
  }

  const FX2 = {
    init(s) {
      scene = s;
      R.quads.length = 0; R.shells.length = 0; R.chunks.length = 0; R.lights.length = 0;
      initQuads(); initSolids(); ready = true;
    },
    muzzle(pos, dir, scale) {
      if (!ready) return;
      const k = scale || 1;
      spawnQuad({ kind: 'flash', tex: texFlash, blend: THREE.AdditiveBlending, pos: pos, s0: 0.7 * k, s1: 1.9 * k, a: 1, max: 0.09 });
      spawnQuad({ kind: 'flash', tex: texFlash, blend: THREE.AdditiveBlending, pos: pos, s0: 0.35 * k, s1: 0.9 * k, a: 1, max: 0.16 });
      if (Math.random() < 0.5) {
        spawnQuad({ kind: 'smoke', tex: texSmoke, blend: THREE.NormalBlending, pos: pos.clone(), s0: 0.2 * k, s1: 0.8 * k, a: 0.22, max: 0.5, v: new THREE.Vector3((Math.random() - 0.5) * 0.5, 0.7, (Math.random() - 0.5) * 0.5) });
      }
      for (let i = 0; i < R.lights.length; i++) {
        const L = R.lights[i];
        if (L.life <= 0) { L.life = 0.07; L.max = 0.07; L.peak = 5.5 * k; L.light.position.copy(pos); L.light.visible = true; L.light.color.setHex(0xffc070); break; }
      }
      if (window.Game) Game.shake = Math.max(Game.shake || 0, 0.05 * k);
    },
    shell(pos, dir) {
      if (!ready) return;
      let s = null;
      for (let i = 0; i < R.shells.length; i++) if (R.shells[i].life <= 0) { s = R.shells[i]; break; }
      if (!s) return;
      s.mesh.visible = true; s.mesh.position.copy(pos);
      s.mesh.scale.setScalar(1);
      const side = new THREE.Vector3(-Math.sin(0.9), 0.35, -Math.cos(0.9));
      s.v.set(side.x * 2.6 + (Math.random() - 0.5), 2.2 + Math.random(), side.z * 2.6 + (Math.random() - 0.5));
      s.rot.set(Math.random() * 12, Math.random() * 12, Math.random() * 12);
      s.life = 2.4;
    },
    impact(pos, flesh) {
      if (!ready) return;
      if (flesh) {
        for (let i = 0; i < 5; i++) {
          spawnQuad({ kind: 'blood', tex: texBlood, blend: THREE.NormalBlending, pos: pos.clone(), s0: 0.12, s1: 0.55, a: 0.85, max: 0.35 + Math.random() * 0.2, g: 6, v: new THREE.Vector3((Math.random() - 0.5) * 3.2, Math.random() * 2.2, (Math.random() - 0.5) * 3.2) });
        }
        FX.spark(pos, 4, 0xff3b3b);
      } else {
        for (let i = 0; i < 3; i++) {
          spawnQuad({ kind: 'dust', tex: texDust, blend: THREE.NormalBlending, pos: pos.clone(), s0: 0.14, s1: 0.7, a: 0.5, max: 0.55, v: new THREE.Vector3((Math.random() - 0.5) * 1.4, 0.5 + Math.random() * 0.6, (Math.random() - 0.5) * 1.4) });
        }
        FX.spark(pos, 7, 0xffd08a);
      }
    },
    boom(pos, scale) {
      if (!ready) return;
      const k = scale || 1;
      spawnQuad({ kind: 'flash', tex: texFlash, blend: THREE.AdditiveBlending, pos: pos.clone(), s0: 3.5 * k, s1: 11 * k, a: 1, max: 0.34 });
      spawnQuad({ kind: 'flash', tex: texFlash, blend: THREE.AdditiveBlending, pos: pos.clone().setY(pos.y + 0.6 * k), s0: 1.6 * k, s1: 4.5 * k, a: 1, max: 0.55 });
      spawnQuad({ kind: 'ring', tex: texRing, blend: THREE.AdditiveBlending, pos: new THREE.Vector3(pos.x, 0.15, pos.z), s0: 1.5 * k, s1: 16 * k, a: 0.9, max: 0.5, flat: true });
      for (let i = 0; i < 16; i++) {
        spawnQuad({ kind: 'smoke', tex: texSmoke, blend: THREE.NormalBlending, pos: new THREE.Vector3(pos.x + (Math.random() - 0.5) * 1.6 * k, pos.y + Math.random() * 1.2 * k, pos.z + (Math.random() - 0.5) * 1.6 * k), s0: 0.9 * k, s1: 6.5 * k, a: 0.62, max: 1.8 + Math.random() * 1.6, v: new THREE.Vector3((Math.random() - 0.5) * 2.4, 1.2 + Math.random() * 2, (Math.random() - 0.5) * 2.4), spin: (Math.random() - 0.5) * 1.5 });
      }
      for (let i = 0; i < 16; i++) {
        let c = null;
        for (let j = 0; j < R.chunks.length; j++) if (R.chunks[j].life <= 0) { c = R.chunks[j]; break; }
        if (!c) break;
        c.mesh.visible = true;
        c.mesh.position.copy(pos);
        c.size = 0.08 + Math.random() * 0.22;
        c.mesh.scale.setScalar(c.size);
        c.v.set((Math.random() - 0.5) * 12 * k, 4 + Math.random() * 9 * k, (Math.random() - 0.5) * 12 * k);
        c.rot.set(Math.random() * 14, Math.random() * 14, Math.random() * 14);
        c.life = 2.2 + Math.random() * 1.2;
      }
      FX.spark(pos, 26, 0xffb060);
      for (let i = 0; i < R.lights.length; i++) {
        const L = R.lights[i];
        if (L.life <= 0) { L.life = 0.3; L.max = 0.3; L.peak = 26 * k; L.light.position.copy(pos); L.light.visible = true; L.light.color.setHex(0xff8a3a); break; }
      }
      if (window.Game) Game.shake = Math.max(Game.shake || 0, 0.55 * Math.min(k, 2.2));
    },
    smokePuff(pos, n, scale) {
      if (!ready) return;
      for (let i = 0; i < (n || 1); i++) {
        spawnQuad({ kind: 'smoke', tex: texSmoke, blend: THREE.NormalBlending, pos: pos.clone(), s0: 0.3 * (scale || 1), s1: 1.6 * (scale || 1), a: 0.35, max: 1.2 + Math.random(), v: new THREE.Vector3((Math.random() - 0.5) * 0.8, 0.8 + Math.random(), (Math.random() - 0.5) * 0.8) });
      }
    },
    update(dt) {
      if (!ready) return;
      cam = (window.Game && Game.camera) || cam;
      for (let i = 0; i < R.quads.length; i++) {
        const q = R.quads[i];
        if (q.life <= 0) continue;
        q.life -= dt;
        const t = 1 - Math.max(q.life, 0) / q.max;
        const m = q.mesh;
        if (q.life <= 0) { m.visible = false; m.material.opacity = 0; continue; }
        q.v.y -= q.g * dt;
        m.position.addScaledVector(q.v, dt);
        if (m.position.y < 0.05) { m.position.y = 0.05; q.v.y = 0; q.v.multiplyScalar(0.6); }
        const s = q.s0 + (q.s1 - q.s0) * t;
        m.scale.setScalar(s);
        let a = q.a * (1 - t);
        if (t < 0.15) a = q.a * (t / 0.15);
        m.material.opacity = Math.max(0, a);
        if (q.flat) m.rotation.z += q.spin * dt * 0.2;
        else if (cam) { m.quaternion.copy(cam.quaternion); if (q.spin) m.rotateZ(q.spin * t * 3.14); }
      }
      for (let i = 0; i < R.shells.length; i++) {
        const s = R.shells[i];
        if (s.life <= 0) continue;
        s.life -= dt;
        if (s.life <= 0) { s.mesh.visible = false; continue; }
        s.v.y -= 18 * dt;
        s.mesh.position.addScaledVector(s.v, dt);
        if (s.mesh.position.y < 0.03) { s.mesh.position.y = 0.03; s.v.y *= -0.32; s.v.x *= 0.55; s.v.z *= 0.55; s.rot.multiplyScalar(0.6); }
        s.mesh.rotation.x += s.rot.x * dt; s.mesh.rotation.y += s.rot.y * dt; s.mesh.rotation.z += s.rot.z * dt;
        if (s.life < 0.5) s.mesh.visible = Math.random() > 0.4;
      }
      for (let i = 0; i < R.chunks.length; i++) {
        const c = R.chunks[i];
        if (c.life <= 0) continue;
        c.life -= dt;
        if (c.life <= 0) { c.mesh.visible = false; continue; }
        c.v.y -= 22 * dt;
        c.mesh.position.addScaledVector(c.v, dt);
        if (c.mesh.position.y < c.size / 2) { c.mesh.position.y = c.size / 2; c.v.y *= -0.3; c.v.x *= 0.7; c.v.z *= 0.7; c.rot.multiplyScalar(0.5); }
        c.mesh.rotation.x += c.rot.x * dt; c.mesh.rotation.y += c.rot.y * dt; c.mesh.rotation.z += c.rot.z * dt;
      }
      for (let i = 0; i < R.lights.length; i++) {
        const L = R.lights[i];
        if (L.life <= 0) { if (L.light.visible) { L.light.visible = false; L.light.intensity = 0; } continue; }
        L.life -= dt;
        const k = Math.max(0, L.life / L.max);
        L.light.intensity = L.peak * k * k;
        if (L.life <= 0) { L.light.visible = false; L.light.intensity = 0; }
      }
    }
  };

  // hook into the existing FX module without touching its code
  if (window.FX) {
    const _init = FX.init.bind(FX);
    FX.init = function (scene) { _init(scene); FX2.init(scene); };
    const _upd = FX.update.bind(FX);
    FX.update = function (dt) { _upd(dt); FX2.update(dt); };
  }
  if (window.FX && FX.scene) { try { FX2.init(FX.scene); } catch (e) { } }
  window.FX2 = FX2;
})();
