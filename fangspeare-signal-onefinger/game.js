/* FANGSPEARE: THE SIGNAL BELOW. Rendering, audio and scenes (Phaser 3.90). Rules live in logic.js. */
(function () {
  'use strict';
  const F = window.FL;
  const W = 720, H = 1280;
  let RM = false;
  try { RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { RM = false; }
  const FD = "'Shippori Mincho B1', Georgia, serif";
  const FM = "'IBM Plex Mono', Menlo, monospace";
  const FB = "Archivo, system-ui, sans-serif";
  const C = { ink: '#ECE2CC', ice: '#CFE3EC', teal: '#3ff2d0', violet: '#b08cff', ember: '#E8743B', red: '#C4412F', dim: '#8fa8b3', gold: '#ffd36b' };
  const HEX = { teal: 0x3ff2d0, violet: 0x9b6bff, ice: 0xcfe3ec, ember: 0xe8743b, navy: 0x0b1220, deep: 0x05080f, red: 0xc4412f, gold: 0xffd36b };
  const fmt = (n) => Math.round(n).toLocaleString('en-US');
  const fmtRes = (r) => (Math.round(r * 100) / 100).toString();

  // ---------------- storage (per viewer convenience only) ----------------
  const KEY = 'fangspeare-signal-below-v1';
  function loadSave() { try { return JSON.parse(window.localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  const SAVE = Object.assign({ best: { depth: 0, score: 0, drop: 0 }, codex: ['sage', 'signal', 'cymatics'], wins: 0, deeper: 0, runs: 0, story: false, seen: {} }, loadSave());
  function persist() { try { window.localStorage.setItem(KEY, JSON.stringify(SAVE)); } catch (e) { /* private mode: fine */ } }
  function unlock(id) { if (SAVE.codex.indexOf(id) < 0) { SAVE.codex.push(id); persist(); return true; } return false; }

  // ---------------- audio: Foster's own tracks + ElevenLabs SFX ----------------
  const TRACKS = {
    old: { file: 'assets/music/old-ones.mp3', drops: [34.299, 123.442], title: 'Old Ones' },
    tek: { file: 'assets/music/tekeli-li.mp3', drops: [41.015, 137.015], title: 'Tekeli-li' },
  };
  const SFX = ['rune', 'hum', 'ice', 'freeze', 'roar', 'relic', 'tekeli', 'fail'];
  const BEAT = 60 / 140, DROP_DUR = 8 * BEAT; // two bars at 140 BPM
  const AU = {
    ctx: null, buf: {}, master: null, ambSrc: null, ambGain: null, ambFilter: null, want: null, full: null, muted: false,
    boot() {
      try { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; this.ctx = new AC(); } catch (e) { this.ctx = null; return; }
      this.master = this.ctx.createGain(); this.master.gain.value = 0.9; this.master.connect(this.ctx.destination);
      const jobs = SFX.map((k) => [k, 'assets/sfx/' + k + '.mp3']).concat([['old', TRACKS.old.file], ['tek', TRACKS.tek.file]]);
      jobs.forEach(([k, url]) => {
        fetch(url).then((r) => r.arrayBuffer()).then((ab) => this.decode(ab)).then((b) => {
          this.buf[k] = b;
          if (this.want && this.want === k) this.ambient(k);
        }).catch(() => { /* audio is optional */ });
      });
    },
    decode(ab) { return new Promise((res, rej) => { try { const p = this.ctx.decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); } catch (e) { rej(e); } }); },
    resume() { if (this.ctx && this.ctx.state !== 'running') { try { this.ctx.resume(); } catch (e) { /* */ } } },
    sfx(k, vol, rate) {
      if (!this.ctx || !this.buf[k] || this.muted) return;
      const s = this.ctx.createBufferSource(); s.buffer = this.buf[k]; s.playbackRate.value = rate || 1;
      const g = this.ctx.createGain(); g.gain.value = vol == null ? 0.8 : vol; s.connect(g); g.connect(this.master); s.start();
    },
    stopAmbient() {
      if (this.ambSrc) { try { const t = this.ctx.currentTime; this.ambGain.gain.setTargetAtTime(0, t, 0.15); this.ambSrc.stop(t + 0.6); } catch (e) { /* */ } }
      this.ambSrc = null;
    },
    ambient(k) {
      this.want = k;
      if (!this.ctx || !this.buf[k]) return;
      this.stopAmbient();
      const T = TRACKS[k];
      const s = this.ctx.createBufferSource(); s.buffer = this.buf[k]; s.loop = true; s.loopStart = 1.0; s.loopEnd = T.drops[0] - 0.4;
      const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 560; f.Q.value = 3;
      const g = this.ctx.createGain(); g.gain.value = 0;
      s.connect(f); f.connect(g); g.connect(this.master);
      s.start(0, 1.0); g.gain.setTargetAtTime(this.muted ? 0 : 0.55, this.ctx.currentTime, 0.4);
      this.ambSrc = s; this.ambGain = g; this.ambFilter = f;
    },
    drop(k, which, bar) {
      if (!this.ctx || !this.buf[k] || this.muted) return;
      const T = TRACKS[k];
      const start = T.drops[which] + (bar % 12) * DROP_DUR;
      const s = this.ctx.createBufferSource(); s.buffer = this.buf[k];
      const g = this.ctx.createGain(); const t0 = this.ctx.currentTime + 0.02;
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(1, t0 + 0.01);
      g.gain.setValueAtTime(1, t0 + DROP_DUR - 0.12); g.gain.linearRampToValueAtTime(0, t0 + DROP_DUR + 0.25);
      s.connect(g); g.connect(this.master); s.start(t0, start); s.stop(t0 + DROP_DUR + 0.3);
      if (this.ambGain) { this.ambGain.gain.setTargetAtTime(0.03, t0, 0.05); this.ambGain.gain.setTargetAtTime(0.55, t0 + DROP_DUR, 0.5); }
    },
    listen(k) { // the listening room: whole track, open filter
      if (!this.ctx) return false;
      if (this.full) { try { this.full.stop(); } catch (e) { /* */ } const was = this.full.k; this.full = null; if (was === k) { if (this.ambGain) this.ambGain.gain.setTargetAtTime(0.55, this.ctx.currentTime, 0.3); return false; } }
      if (!this.buf[k]) return false;
      const s = this.ctx.createBufferSource(); s.buffer = this.buf[k]; s.connect(this.master); s.start(); s.k = k; this.full = s;
      if (this.ambGain) this.ambGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2);
      s.onended = () => { if (this.full === s) this.full = null; };
      return true;
    },
    stopListen() { if (this.full) { try { this.full.stop(); } catch (e) { /* */ } this.full = null; } },
    // ---- ONE FINGER synth voices (live, they follow the finger, so no fixed sample can) ----
    fgInit() {
      if (!this.ctx || this.fg) return;
      const c = this.ctx, out = c.createGain(); out.gain.value = 1; out.connect(this.master);
      const hum = c.createGain(); hum.gain.value = 0; hum.connect(out);
      [60, 120, 180].forEach((f, k) => { const o = c.createOscillator(); o.type = k ? 'triangle' : 'sine'; o.frequency.value = f; const g = c.createGain(); g.gain.value = [1, 0.35, 0.15][k]; o.connect(g); g.connect(hum); o.start(); });
      const rum = c.createGain(); rum.gain.value = 0; rum.connect(out);
      const ro = c.createOscillator(); ro.type = 'sawtooth'; ro.frequency.value = 30;
      const rf = c.createBiquadFilter(); rf.type = 'lowpass'; rf.frequency.value = 140; rf.Q.value = 6;
      ro.connect(rf); rf.connect(rum); ro.start();
      const nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const ns = c.createBufferSource(); ns.buffer = nb; ns.loop = true; const nf = c.createBiquadFilter(); nf.type = 'lowpass'; nf.frequency.value = 220; const ng = c.createGain(); ng.gain.value = 0.5; ns.connect(nf); nf.connect(ng); ng.connect(rum); ns.start();
      this.fg = { out, hum, rum, ro, rf, noise: nb };
    },
    fgHum(v) { if (!this.fg) return; this.fg.hum.gain.setTargetAtTime(this.muted ? 0 : v, this.ctx.currentTime, 0.06); },
    fgRumble(p) {
      if (!this.fg) return; const t = this.ctx.currentTime;
      this.fg.rum.gain.setTargetAtTime(this.muted ? 0 : 0.32 * p, t, 0.05);
      this.fg.ro.frequency.setTargetAtTime(30 + 30 * p, t, 0.05); this.fg.rf.frequency.setTargetAtTime(140 + 260 * p, t, 0.05);
    },
    tone(freq, dur, vol, type) {
      if (!this.ctx || this.muted) return; const c = this.ctx, t = c.currentTime;
      const o = c.createOscillator(); o.type = type || 'triangle'; o.frequency.value = freq;
      const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol || 0.2, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.05);
    },
    swell(dur, vol, f0, f1) { // filtered noise breath
      if (!this.ctx || this.muted || !this.fg) return; const c = this.ctx, t = c.currentTime;
      const s = c.createBufferSource(); s.buffer = this.fg.noise; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
      f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
      const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.7); g.gain.linearRampToValueAtTime(0, t + dur);
      s.connect(f); f.connect(g); g.connect(this.master); s.start(t); s.stop(t + dur + 0.05);
    },
    tekeli() { // te-ke-li-li: a piped two-note cry with vibrato
      if (!this.ctx || this.muted) return; const c = this.ctx, t0 = c.currentTime + 0.05;
      [[1568, 0], [1175, 0.16], [1568, 0.32], [1568, 0.46]].forEach(([f, dt]) => {
        const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f; const lfo = c.createOscillator(); lfo.frequency.value = 11; const lg = c.createGain(); lg.gain.value = 28; lfo.connect(lg); lg.connect(o.frequency);
        const g = c.createGain(); const t = t0 + dt; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09, t + 0.02); g.gain.linearRampToValueAtTime(0, t + 0.13);
        o.connect(g); g.connect(this.master); o.start(t); lfo.start(t); o.stop(t + 0.16); lfo.stop(t + 0.16);
      });
    },
    setMuted(m) { this.muted = m; if (this.ambGain && this.ctx) this.ambGain.gain.setTargetAtTime(m ? 0 : 0.55, this.ctx.currentTime, 0.1); if (m) this.stopListen(); },
  };

  // ---------------- lore codex (only what the sources support) ----------------
  const CODEX = [
    { id: 'sage', t: 'The Sage', x: "The frog sage of FANGSPEARE: basket hat, robe, a didgeridoo for a staff. In Foster's world the sage is the traveler, and the stories are the places he plays. Here he plays his way down, one drop at a time." },
    { id: 'signal', t: 'The Signal Below', x: "FANGSPEARE is Foster Birch's dark, grimy, Lovecraft-themed bass project, from his label, Ghost Voltage Records. \"The Signal Below\" is the line the bass voice shouts in The Freeze, the toad sage video cut to Old Ones." },
    { id: 'cymatics', t: 'Cymatics at 60 Hz', x: "In 1787 Ernst Chladni bowed sand-covered plates and watched the sand gather on the nodal lines, the places where the plate stays still. Foster makes cymatics as a hobby, and 60 Hz is his favorite frequency. The plate in this game hums at 60 Hz. Its patterns are simulated, not measured." },
    { id: 'runes', t: 'Lemurian Runes', x: "No script survives from Lemuria, so these glyphs are drawn new: ancient and extremely advanced, Foster's own brief for the look. Ancient alien dubstep, carved in basalt." },
    { id: 'oldones', t: 'Old Ones (the track)', x: 'FANGSPEARE, "Old Ones." 140 BPM. The drop lands at 34.3 seconds, and the Freeze video was cut so the ice hits right on it. Every drop you play in the Ice chambers is a real slice of that drop.' },
    { id: 'tekeli', t: 'Tekeli-li (the track)', x: 'FANGSPEARE, "Tekeli-li." 140 BPM, the drop at 41.0 seconds. The title is the cry in Poe\'s Arthur Gordon Pym (1838) that Lovecraft gave to the shoggoths.' },
    { id: 'atmom', t: 'At the Mountains of Madness', x: 'H. P. Lovecraft wrote it in 1931; Astounding Stories ran it in 1936. A Miskatonic University expedition finds black peaks beyond the known Antarctic ranges and, behind them, a dead city.' },
    { id: 'elder', t: 'The Old Ones', x: 'Barrel-bodied, star-headed, winged, with five-part symmetry in everything they built. They came from the stars, raised the Antarctic city, and made the shoggoths to serve them. In the novella some of them are only sleeping in the ice.' },
    { id: 'shoggoth', t: 'Shoggoths', x: 'Living protoplasm the Old Ones bred as servants, able to form eyes and limbs at will. In time they rebelled. They still pipe the cry they learned from their makers: Tekeli-li.' },
    { id: 'penguins', t: 'The Pale Penguins', x: 'Deep under the ice the explorers meet giant blind albino penguins, pale and harmless, waddling through the dark tunnels toward a black underground sea.' },
    { id: 'mound', t: 'The Mound', x: "Ghostwritten by Lovecraft for Zealia Bishop around 1929 to 1930 and published in Weird Tales in 1940. Under an Oklahoma mound lies blue-lit K'n-yan, below it red-lit Yoth, below that black N'kai. Foster wants this story told as a serial." },
    { id: 'knyan', t: "K'n-yan and Yoth", x: "K'n-yan found toad-shaped images of Tsathoggua in the ruins of Yoth and raised shrines to him. Then explorers went down to N'kai and saw what still tended him there, and K'n-yan shut the shrines." },
    { id: 'tsath', t: 'Tsathoggua', x: 'Created by Clark Ashton Smith ("The Tale of Satampra Zeiros," Weird Tales, 1931) and shared with Lovecraft. Squat, furry, toad-like, a little like a bat and a sloth, endlessly drowsy, at home in Hyperborea and in N\'kai. Foster loves the Tsathoggua mask.' },
    { id: 'tiwanaku', t: 'The Tiwanaku Cramp', x: 'At Pumapunku in the Bolivian Andes, the Tiwanaku builders keyed stone blocks together with I-shaped bronze cramps so each stone locked into its neighbors. Masterful human engineering, and the idea behind the Cramp relic.' },
    { id: 'freeze', t: 'The Freeze', x: "Foster's toad sage music video to Old Ones: staff dance, the slam, and an eight-count ice freeze right on the drop. The Frost runes and the Freeze relic are a nod to it." },
  ];
  const CODEX_FOR = { ice: 'atmom', peaks: 'atmom', city: 'elder', tunnel: 'shoggoth', grotto: 'penguins', shog: 'shoggoth', knyan: 'knyan', yoth: 'mound', nkai: 'tsath' };
  const FLAVOR = {
    ice: 'Polar night on the ice shelf. Something under the white is listening for a signal.',
    peaks: 'Black peaks taller than any map allows, and five-pointed stars carved into the stone.',
    city: 'A dead city of the Old Ones, sealed in ice for ages. One of them is not dead.',
    tunnel: 'Perfectly round tunnels, polished smooth by something that flowed through them.',
    grotto: 'A black sea under the ice. Giant blind penguins, pale as bone, hum in the dark.',
    shog: 'Tekeli-li! Tekeli-li! The cry the shoggoths learned from their makers.',
    knyan: "Below the mound, a blue-lit world. K'n-yan once raised shrines to Tsathoggua, then sealed them.",
    yoth: 'Red-litten Yoth, older still. Toad-shaped statues watch the plain.',
    nkai: "Black N'kai, without light. Something vast and drowsy waits on a basalt shrine.",
  };

  // ---------------- ONE FINGER mode (Gordon 12/16) ----------------
  function urlFinger() { try { const v = new URLSearchParams(location.search).get('finger'); return v === '1' ? true : v === '0' ? false : null; } catch (e) { return null; } }
  const IS_TOUCH = (('ontouchstart' in window) || (navigator.maxTouchPoints || 0) > 0);
  let ONEF = urlFinger(); if (ONEF === null) ONEF = SAVE.finger == null ? IS_TOUCH : !!SAVE.finger;
  window.__ONEF = () => ONEF;

  // ---------------- run state ----------------
  let RUN = null, CH = null;
  function todaySeed() {
    const d = new Date(); let s;
    try { s = d.toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' }); } catch (e) { s = d.toISOString().slice(0, 10); }
    return { label: s, seed: F.hashStr('fangspeare-' + s) };
  }
  function startRun(kind) {
    let seed, label;
    if (kind === 'daily') { const t = todaySeed(); seed = t.seed; label = "Tonight's Descent " + t.label; }
    else { seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0; label = 'Seed ' + seed.toString(36).toUpperCase(); }
    RUN = F.newRun({ seed, story: SAVE.story, deeper: kind === 'daily' ? 0 : Math.min(SAVE.deeper, SAVE.deeperPick || 0) });
    RUN.label = label; RUN.kind = kind;
    SAVE.runs++; persist();
  }

  // ---------------- shared drawing helpers ----------------
  function txt(scene, x, y, s, size, color, opts) {
    const sz = size <= 16 ? size + 6 : size <= 22 ? size + 5 : size;
    const o = Object.assign({ fontFamily: FB, fontSize: sz + 'px', color: color || C.ink }, opts || {});
    return scene.add.text(x, y, s, o);
  }
  function button(scene, x, y, w, h, label, onTap, opts) {
    opts = opts || {};
    const g = scene.add.graphics();
    const draw = (hot) => {
      g.clear();
      g.fillStyle(opts.fill || 0x07101c, opts.alpha == null ? 0.88 : opts.alpha); g.fillRect(x - w / 2, y - h / 2, w, h);
      g.lineStyle(2, opts.line || HEX.teal, hot ? 1 : 0.7); g.strokeRect(x - w / 2, y - h / 2, w, h);
      g.lineStyle(1, opts.line || HEX.teal, 0.25); g.strokeRect(x - w / 2 + 5, y - h / 2 + 5, w - 10, h - 10);
    };
    draw(false);
    const t = txt(scene, x, y, label, opts.size || 26, opts.color || C.ice, { fontFamily: opts.font || FD, align: 'center' }).setOrigin(0.5);
    if (opts.spacing) t.setLetterSpacing(opts.spacing);
    const z = scene.add.zone(x, y, w, h).setInteractive({ useHandCursor: true });
    z.on('pointerover', () => draw(true)); z.on('pointerout', () => draw(false));
    // a button fires only when the press also began on it (a swipe that ends on DROP must not drop)
    z.on('pointerup', (p) => { if (p && p.downX != null && (Math.abs(p.downX - x) > w / 2 || Math.abs(p.downY - y) > h / 2)) return; AU.resume(); onTap(); });
    return { g, t, z, draw, setLabel: (s) => t.setText(s), setVisible(v) { g.setVisible(v); t.setVisible(v); z.setVisible(v); if (v) z.setInteractive(); else z.disableInteractive(); return this; }, destroy() { g.destroy(); t.destroy(); z.destroy(); } };
  }

  // rune glyphs: carved basalt tile (Blender) + new Lemurian strokes, glow drawn with canvas shadow
  function makeRuneTextures(scene) {
    const tileImg = scene.textures.get('tile').getSourceImage();
    const S = 112;
    Object.keys(F.RUNES).forEach((t) => {
      const ct = scene.textures.createCanvas('rune_' + t, S, S); const g = ct.getContext();
      g.drawImage(tileImg, 0, 0, S, S);
      const col = '#' + F.RUNES[t].color.toString(16).padStart(6, '0');
      g.save(); g.translate(S / 2, S / 2);
      g.strokeStyle = col; g.fillStyle = col; g.lineCap = 'round'; g.lineJoin = 'round';
      const pass = (blur, lw, alpha) => { g.shadowColor = col; g.shadowBlur = blur; g.lineWidth = lw; g.globalAlpha = alpha; glyph(g, t); };
      pass(16, 7, 0.45); pass(6, 3.4, 1);
      g.restore(); ct.refresh();
    });
    function glyph(g, t) {
      const L = (pts) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke(); };
      const A = (r, a0, a1) => { g.beginPath(); g.arc(0, 0, r, a0, a1); g.stroke(); };
      const D = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
      switch (t) {
        case 'sub': A(9, 0, 7); A(20, 0.4, 2.7); A(20, 3.5, 5.9); L([0, -30, 0, -12]); L([0, 12, 0, 30]); break;
        case 'pulse': L([-26, 10, -13, -4, 0, 10, 13, -4, 26, 10]); L([-26, -6, -13, -20, 0, -6, 13, -20, 26, -6]); L([-18, 24, 18, 24]); break;
        case 'node': A(22, 0, 7); D(0, -22, 4.5); D(0, 22, 4.5); D(-22, 0, 4.5); D(22, 0, 4.5); L([-8, -8, 8, 8]); L([8, -8, -8, 8]); break;
        case 'echo': A(18, -2.2, -0.9); A(18, 0.9, 2.2); A(28, -2.4, -0.7); A(28, 0.7, 2.4); L([0, -26, 0, 26]); break;
        case 'frost': for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; const x = Math.cos(a) * 28, y = Math.sin(a) * 28; L([0, 0, x, y]); const mx = Math.cos(a) * 16, my = Math.sin(a) * 16; L([mx, my, mx + Math.cos(a + 0.9) * 8, my + Math.sin(a + 0.9) * 8]); L([mx, my, mx + Math.cos(a - 0.9) * 8, my + Math.sin(a - 0.9) * 8]); } break;
        case 'ember': L([0, -28, 25, 18, -25, 18, 0, -28]); D(0, 6, 6); L([0, -12, 0, -2]); break;
        case 'elder': { const p = []; for (let k = 0; k <= 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5; const r = k % 2 ? 12 : 30; p.push(Math.cos(a) * r, Math.sin(a) * r); } L(p); D(0, 0, 4); break; }
      }
    }
    // ice overlay
    const ice = scene.textures.createCanvas('icecell', S, S); const g = ice.getContext();
    const gr = g.createLinearGradient(0, 0, S, S); gr.addColorStop(0, 'rgba(207,227,236,0.80)'); gr.addColorStop(1, 'rgba(120,190,230,0.55)');
    g.fillStyle = gr; g.fillRect(4, 4, S - 8, S - 8);
    g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 2;
    const r = F.rng(42);
    for (let k = 0; k < 7; k++) { g.beginPath(); let x = S * r(), y = S * r(); g.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (r() - 0.5) * 44; y += (r() - 0.5) * 44; g.lineTo(x, y); } g.stroke(); }
    g.strokeStyle = 'rgba(159,232,255,1)'; g.lineWidth = 3; g.strokeRect(5, 5, S - 10, S - 10);
    ice.refresh();
    // soft glow dot for particles and halos
    const dot = scene.textures.createCanvas('halo', 128, 128); const d = dot.getContext();
    const rg = d.createRadialGradient(64, 64, 0, 64, 64, 64); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.35, 'rgba(255,255,255,0.35)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
    d.fillStyle = rg; d.fillRect(0, 0, 128, 128); dot.refresh();
  }

  // ======================= BOOT =======================
  class Boot extends Phaser.Scene {
    constructor() { super('boot'); }
    preload() {
      const bar = this.add.graphics();
      const t = txt(this, W / 2, H / 2 - 40, 'carving the plate', 22, C.dim, { fontFamily: FM }).setOrigin(0.5);
      this.load.on('progress', (p) => { bar.clear(); bar.fillStyle(HEX.teal, 0.8); bar.fillRect(W / 2 - 150, H / 2, 300 * p, 3); });
      ['title', 'ice', 'peaks', 'city', 'tunnel', 'grotto', 'shogarena', 'knyan', 'yoth', 'nkai'].forEach((k) => this.load.image('bg_' + k, 'assets/img/bg_' + k + '.jpg'));
      this.load.image('plate', 'assets/img/plate.jpg');
      ['sage_idle', 'sage_cast', 'sage_rest', 'boss_elder', 'boss_shoggoth', 'boss_tsath', 'tile'].forEach((k) => this.load.image(k, 'assets/sprites/' + k + '.png'));
      this.load.once('complete', () => t.destroy());
    }
    create() {
      makeRuneTextures(this);
      const fb = document.getElementById('fallback'); if (fb) fb.classList.add('hide');
      this.scene.start('title');
    }
  }

  // ======================= TITLE =======================
  class Title extends Phaser.Scene {
    constructor() { super('title'); }
    create() {
      AU.ambient('old');
      this.add.image(W / 2, H / 2, 'bg_title').setDisplaySize(W, H);
      const shade = this.add.graphics(); shade.fillStyle(HEX.deep, 0.35); shade.fillRect(0, 0, W, H);
      shade.fillStyle(HEX.deep, 0.55); shade.fillRect(0, 760, W, 520);
      const t1 = txt(this, W / 2, 120, 'FANGSPEARE', 66, C.ice, { fontFamily: FD }).setOrigin(0.5).setLetterSpacing(10);
      t1.setShadow(0, 0, '#3ff2d0', 18, false, true);
      txt(this, W / 2, 196, 'THE SIGNAL BELOW', 26, C.teal, { fontFamily: FM }).setOrigin(0.5).setLetterSpacing(9);
      txt(this, W / 2, 238, 'a bass ritual descent, scored to "Old Ones" and "Tekeli-li"', 19, C.dim).setOrigin(0.5);
      const sage = this.add.image(W / 2, 560, 'sage_idle').setScale(0.9);
      const halo = this.add.image(W / 2, 760, 'halo').setTint(HEX.teal).setScale(5, 1.2).setAlpha(0.35).setBlendMode('ADD');
      if (!RM) this.tweens.add({ targets: sage, y: 550, duration: BEAT * 4000, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      if (!RM) this.tweens.add({ targets: halo, alpha: 0.6, duration: BEAT * 1000, yoyo: true, repeat: -1 });

      const b = SAVE.best;
      const bestLine = b.depth ? 'Deepest ' + b.depth + '/9   Best drop ' + fmt(b.drop) + '   Wins ' + SAVE.wins : 'Nine chambers under the ice. Carve runes, hit the drop.';
      txt(this, W / 2, 806, bestLine, 18, C.dim, { fontFamily: FM, align: 'center', wordWrap: { width: 660 } }).setOrigin(0.5);

      button(this, W / 2, 878, 520, 86, 'DESCEND', () => { if (!SAVE.rulesSeen) { this.scene.start('rules', { from: 'title', next: 'run' }); return; } startRun('run'); this.scene.start('play'); }, { size: 36, spacing: 8 });
      button(this, W / 2, 978, 520, 72, "TONIGHT'S DESCENT", () => { if (!SAVE.rulesSeen) { this.scene.start('rules', { from: 'title', next: 'daily' }); return; } startRun('daily'); this.scene.start('play'); }, { size: 24, spacing: 4, line: HEX.violet });
      txt(this, W / 2, 1024, 'same seed for everyone tonight: compare runs with Gordon', 16, C.dim).setOrigin(0.5);

      const modeBtn = button(this, W / 2 - 132, 1100, 252, 64, '', () => { SAVE.story = !SAVE.story; persist(); paintMode(); }, { size: 19, font: FM, line: HEX.ice });
      const paintMode = () => modeBtn.setLabel(SAVE.story ? 'STORY MODE: ON' : 'STORY MODE: OFF');
      paintMode();
      button(this, W / 2 + 132, 1100, 252, 64, 'CODEX + MUSIC', () => this.scene.start('codex', { from: 'title' }), { size: 19, font: FM, line: HEX.ice });
      if (SAVE.deeper > 0) {
        const dBtn = button(this, W / 2, 1176, 520, 56, '', () => { SAVE.deeperPick = ((SAVE.deeperPick || 0) + 1) % (SAVE.deeper + 1); persist(); paintD(); }, { size: 18, font: FM, line: HEX.gold, color: C.gold });
        const paintD = () => dBtn.setLabel('DEEPER: ' + (SAVE.deeperPick || 0) + ' of ' + SAVE.deeper + '  (tap to change)');
        paintD();
      } else {
        txt(this, W / 2, 1176, 'Story mode: half the Dread, and you keep descending even if a chamber holds.', 15, C.dim, { wordWrap: { width: 600 }, align: 'center' }).setOrigin(0.5);
      }
      const fgT = txt(this, 24, 24, '', 16, C.teal, { fontFamily: FM, backgroundColor: '#07101cdd', padding: { x: 8, y: 6 } }).setInteractive({ useHandCursor: true });
      const paintFg = () => fgT.setText(ONEF ? 'ONE FINGER: ON' : 'ONE FINGER: OFF').setColor(ONEF ? C.teal : C.dim);
      paintFg(); fgT.on('pointerup', () => { ONEF = !ONEF; SAVE.finger = ONEF; persist(); paintFg(); AU.resume(); AU.tone(ONEF ? 180 : 120, 0.25, 0.2); });
      const how = txt(this, W / 2, 24, 'HOW TO PLAY', 16, C.gold, { fontFamily: FM, backgroundColor: '#07101cdd', padding: { x: 8, y: 6 } }).setOrigin(0.5, 0).setInteractive({ useHandCursor: true });
      how.on('pointerup', () => { AU.resume(); this.scene.start('rules', { from: 'title' }); });
      const mute = txt(this, W - 24, 24, AU.muted ? 'SOUND OFF' : 'SOUND ON', 16, C.dim, { fontFamily: FM }).setOrigin(1, 0).setInteractive({ useHandCursor: true });
      mute.on('pointerup', () => { AU.resume(); AU.setMuted(!AU.muted); mute.setText(AU.muted ? 'SOUND OFF' : 'SOUND ON'); });
      txt(this, W / 2, 1250, 'Music: FANGSPEARE. Made for Foster.', 14, '#5f7a86', { fontFamily: FM }).setOrigin(0.5);
      this.input.once('pointerdown', () => AU.resume());
      window.__FS = { scene: 'title' };
    }
  }

  // ======================= PLAY =======================
  const CELL = 108, PX = W / 2 - CELL * 2.5, PY = 414; // plate origin
  const HAND_Y = 1072, HAND_X0 = 76, HAND_DX = 113.6;
  class Play extends Phaser.Scene {
    constructor() { super('play'); }
    create() {
      CH = F.newChamber(RUN);
      const Cc = CH.C;
      this.busy = false; this.sel = -1; this.cellSpr = {}; this.iceSpr = {}; this.handSpr = [];
      unlock(CODEX_FOR[Cc.id]);
      if (Cc.track === 'old') unlock('oldones'); else unlock('tekeli');
      unlock('runes');
      AU.ambient(Cc.track);

      // backdrop
      this.add.image(W / 2, H / 2, 'bg_' + Cc.bg).setDisplaySize(W, H);
      const sh = this.add.graphics();
      sh.fillStyle(HEX.deep, 0.30); sh.fillRect(0, 0, W, H);
      sh.fillStyle(HEX.deep, 0.62); sh.fillRect(0, 0, W, 88);
      sh.fillStyle(HEX.deep, 0.70); sh.fillRect(0, PY - 74, W, H - PY + 74);

      // header
      txt(this, 22, 16, 'CHAMBER ' + (CH.idx + 1) + ' / 9' + (RUN.story ? '   STORY' : '') + (RUN.deeper ? '   DEEPER ' + RUN.deeper : ''), 15, C.dim, { fontFamily: FM }).setLetterSpacing(2);
      txt(this, 22, 36, Cc.name.toUpperCase(), 30, C.ice, { fontFamily: FD }).setLetterSpacing(3);
      this.scoreT = txt(this, W - 22, 16, '', 15, C.dim, { fontFamily: FM, align: 'right' }).setOrigin(1, 0);
      this.relicRow();

      // sage + thing
      this.sage = this.add.image(108, 288, 'sage_idle').setScale(0.48);
      this.thingX = 600; this.thingY = 262;
      if (Cc.boss) {
        this.thing = this.add.image(this.thingX, this.thingY, 'boss_' + Cc.boss).setScale(Cc.boss === 'shoggoth' ? 0.62 : 0.52);
      } else {
        this.thing = this.add.container(this.thingX, this.thingY);
        this.sigil = this.add.graphics(); this.thing.add(this.sigil); this.drawSigil(0);
      }
      if (!RM) this.tweens.add({ targets: this.thing, y: this.thingY - 8, duration: BEAT * 2000, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      txt(this, W / 2 + 8, 112, Cc.thing, 24, Cc.boss ? C.gold : C.ice, { fontFamily: FD, align: 'center' }).setOrigin(0.5, 0);
      this.dreadG = this.add.graphics();
      this.dreadT = txt(this, W / 2 + 8, 176, '', 17, C.ink, { fontFamily: FM }).setOrigin(0.5, 0);
      this.ruleT = txt(this, W / 2 + 8, 206, Cc.rule, 15, '#b9cbd3', { wordWrap: { width: 300 }, align: 'center', lineSpacing: 2 }).setOrigin(0.5, 0);
      this.drawDread();

      // math line
      this.mathG = this.add.graphics();
      this.mathG.fillStyle(0x03060c, 0.85); this.mathG.fillRect(20, PY - 70, W - 40, 58);
      this.mathG.lineStyle(1, HEX.teal, 0.4); this.mathG.strokeRect(20, PY - 70, W - 40, 58);
      this.bassL = txt(this, 44, PY - 64, 'BASS', 12, C.dim, { fontFamily: FM });
      this.bassT = txt(this, 44, PY - 50, '0', 30, C.teal, { fontFamily: FM, fontStyle: '700' });
      this.xT = txt(this, 236, PY - 48, 'x', 26, C.dim, { fontFamily: FM });
      this.resL = txt(this, 274, PY - 64, 'RES', 12, C.dim, { fontFamily: FM });
      this.resT = txt(this, 274, PY - 50, '1', 30, C.violet, { fontFamily: FM, fontStyle: '700' });
      this.eqT = txt(this, 424, PY - 48, '=', 26, C.dim, { fontFamily: FM });
      this.totL = txt(this, W - 44, PY - 64, 'DROP', 12, C.dim, { fontFamily: FM }).setOrigin(1, 0);
      this.totT = txt(this, W - 44, PY - 50, '0', 30, C.ink, { fontFamily: FM, fontStyle: '700' }).setOrigin(1, 0);

      // plate
      const plate = this.add.image(W / 2, PY + CELL * 2.5, 'plate').setDisplaySize(CELL * 5 + 16, CELL * 5 + 16).setAlpha(0.42);
      this.plate = plate;
      this.gridG = this.add.graphics();
      this.sandG = this.add.graphics();
      this.partG = this.add.graphics();
      this.layerTiles = this.add.container(0, 0);
      this.layerIce = this.add.container(0, 0);
      this.fxLayer = this.add.container(0, 0);
      this.drawGrid();
      this.initSand();
      for (let i = 0; i < 25; i++) {
        const z = this.add.zone(this.cx(i), this.cy(i), CELL - 4, CELL - 4).setInteractive();
        z.on('pointerup', () => this.tapCell(i));
      }

      // hand + info
      this.infoT = txt(this, W / 2, 976, '', 17, C.ice, { align: 'center', wordWrap: { width: 660 } }).setOrigin(0.5);
      this.carveT = txt(this, W / 2, 1000, '', 14, C.dim, { fontFamily: FM }).setOrigin(0.5, 0);
      this.handLayer = this.add.container(0, 0);
      this.ghost = this.add.image(0, 0, 'rune_sub').setVisible(false).setAlpha(0.85).setDepth(50);

      // buttons
      this.breathB = button(this, 112, 1218, 196, 74, '', () => this.doBreath(), { size: 18, font: FM, line: HEX.ice });
      this.dropB = button(this, W / 2 + 34, 1218, 268, 82, 'DROP', () => this.doDrop(), { size: 34, spacing: 8, fill: 0x0a2a2a });
      this.menuB = button(this, W - 74, 1218, 116, 74, 'CODEX', () => this.openCodex(), { size: 16, font: FM, line: HEX.violet });
      this.helpB = button(this, 558, 1218, 48, 74, '?', () => this.openRules(), { size: 30, font: FD, line: HEX.gold, color: C.gold });

      this.input.on('pointermove', (p) => { if (this.dragging) { this.ghost.setPosition(p.x, p.y - 30); if (Math.hypot(p.x - this.dragFrom.x, p.y - this.dragFrom.y) > 24) this.ghost.setVisible(true); } });
      this.input.on('pointerup', (p) => this.endDrag(p));

      this.refreshAll();
      if (ONEF) this.fgCreate();
      this.stakesInit();
      this.intro();
      window.__FS = { scene: 'play', run: RUN, ch: CH, play: this };
    }

    // ---------- geometry ----------
    cx(i) { return PX + (i % 5) * CELL + CELL / 2; }
    cy(i) { return PY + Math.floor(i / 5) * CELL + CELL / 2; }
    cellAt(x, y) { const c = Math.floor((x - PX) / CELL), r = Math.floor((y - PY) / CELL); return c >= 0 && c < 5 && r >= 0 && r < 5 ? r * 5 + c : -1; }

    relicRow() {
      if (this.relicObjs) this.relicObjs.forEach((o) => o.destroy());
      this.relicObjs = [];
      let x = W - 22;
      const y = 44;
      if (!RUN.relics.length) { this.relicObjs.push(txt(this, x, y, 'no relics yet', 14, '#5f7a86', { fontFamily: FM }).setOrigin(1, 0)); return; }
      for (let k = RUN.relics.length - 1; k >= 0; k--) {
        const id = RUN.relics[k], R = F.RELICS[id];
        const label = R.name.split(' ').map((w) => w[0]).join('');
        const t = txt(this, x, y, label, 15, R.tier === 2 ? C.gold : C.teal, { fontFamily: FM, backgroundColor: '#07101cdd', padding: { x: 7, y: 4 } }).setOrigin(1, 0).setInteractive({ useHandCursor: true });
        t.on('pointerup', () => this.info(R.name + ': ' + R.text, R.tier === 2 ? C.gold : C.teal));
        this.relicObjs.push(t); x -= t.width + 6;
      }
    }

    drawSigil(phase) {
      const g = this.sigil; g.clear();
      const col = { ice: HEX.ice, peaks: HEX.teal, tunnel: 0x7dff9a, grotto: 0x8fd9ff, knyan: 0x4aa8ff, yoth: HEX.red }[CH.C.id] || HEX.teal;
      for (let k = 0; k < 3; k++) { g.lineStyle(2, col, 0.25 + 0.2 * k); g.strokeCircle(0, 0, 70 - k * 18 + Math.sin(phase + k) * 3); }
      g.lineStyle(3, col, 0.9);
      for (let k = 0; k < 5; k++) { const a = phase * 0.3 + k * Math.PI * 2 / 5; g.lineBetween(Math.cos(a) * 34, Math.sin(a) * 34, Math.cos(a) * 78, Math.sin(a) * 78); }
      g.fillStyle(0x000000, 0.9); g.fillEllipse(0, 0, 58, 30); g.fillStyle(col, 1); g.fillEllipse(0, 0, 14, 26 + Math.sin(phase * 2) * 2);
    }

    drawDread() {
      const g = this.dreadG; g.clear();
      const x = W / 2 + 8 - 150, y = 156, w = 300, h = 14;
      g.fillStyle(0x000000, 0.7); g.fillRect(x, y, w, h);
      const p = Math.max(0, CH.dread / CH.maxDread);
      g.fillStyle(CH.C.boss ? HEX.gold : HEX.violet, 0.95); g.fillRect(x, y, w * p, h);
      g.lineStyle(1, HEX.ice, 0.6); g.strokeRect(x, y, w, h);
      this.dreadT.setText('DREAD ' + fmt(CH.dread) + ' / ' + fmt(CH.maxDread));
      if (!CH.done && CH.drop < F.dropsFor(CH)) { const tx = x + w * (1 - this.paceFrac(CH.drop + 1)); g.fillStyle(HEX.gold, 1); g.fillRect(tx - 2, y - 7, 4, h + 14); g.fillTriangle(tx - 7, y - 12, tx + 7, y - 12, tx, y - 4); }
    }

    drawGrid() {
      const g = this.gridG; g.clear();
      g.lineStyle(1, HEX.ice, 0.16);
      for (let k = 0; k <= 5; k++) { g.lineBetween(PX + k * CELL, PY, PX + k * CELL, PY + 5 * CELL); g.lineBetween(PX, PY + k * CELL, PX + 5 * CELL, PY + k * CELL); }
      g.lineStyle(2, HEX.teal, 0.5); g.strokeRect(PX - 6, PY - 6, CELL * 5 + 12, CELL * 5 + 12);
      // corner ticks
      g.lineStyle(3, HEX.ice, 0.8);
      [[PX - 6, PY - 6, 1, 1], [PX + CELL * 5 + 6, PY - 6, -1, 1], [PX - 6, PY + CELL * 5 + 6, 1, -1], [PX + CELL * 5 + 6, PY + CELL * 5 + 6, -1, -1]].forEach(([x, y, sx, sy]) => { g.lineBetween(x, y, x + 26 * sx, y); g.lineBetween(x, y, x, y + 26 * sy); });
      this.drawSandCells();
    }
    drawSandCells() {
      const g = this.sandG; g.clear();
      const sand = F.sandCells(CH);
      sand.forEach((i) => {
        g.fillStyle(0xe9dcc0, 0.10); g.fillRect(this.cx(i) - CELL / 2 + 3, this.cy(i) - CELL / 2 + 3, CELL - 6, CELL - 6);
        g.lineStyle(1, 0xe9dcc0, 0.35); g.strokeRect(this.cx(i) - CELL / 2 + 6, this.cy(i) - CELL / 2 + 6, CELL - 12, CELL - 12);
      });
    }

    // ---------- cymatic sand: grains drift to the nodal (sand line) cells ----------
    initSand() {
      const n = RM ? 160 : 420;
      this.grains = [];
      for (let k = 0; k < n; k++) this.grains.push({ x: PX + Math.random() * CELL * 5, y: PY + Math.random() * CELL * 5, tx: 0, ty: 0, v: 0 });
      this.retargetSand();
      this.kick = 0;
    }
    retargetSand() {
      const sand = F.sandCells(CH);
      this.grains.forEach((p, k) => {
        const i = sand[k % sand.length];
        // gather along a curved nodal line inside the cell (Chladni-ish), not a blob
        const u = Math.random() * 2 - 1, mode = (k >> 3) % 3;
        let dx, dy;
        if (mode === 0) { dx = u * CELL * 0.48; dy = Math.sin(u * 3.14) * CELL * 0.18; }
        else if (mode === 1) { dy = u * CELL * 0.48; dx = Math.sin(u * 3.14) * CELL * 0.18; }
        else { const a = u * Math.PI; dx = Math.cos(a) * CELL * 0.3; dy = Math.sin(a) * CELL * 0.3; }
        p.tx = this.cx(i) + dx; p.ty = this.cy(i) + dy;
      });
    }
    sandKick(cell, amt) {
      this.grains.forEach((p) => {
        if (cell == null || Math.abs(p.x - this.cx(cell)) < CELL && Math.abs(p.y - this.cy(cell)) < CELL) {
          p.x += (Math.random() - 0.5) * amt; p.y += (Math.random() - 0.5) * amt;
        }
      });
    }
    update(time, dt) {
      if (!this.grains) return;
      const g = this.partG; g.clear();
      const k = Math.min(1, dt / 1000 * (RM ? 1.2 : 2.6));
      const t = time / 1000;
      g.fillStyle(0xeee2c6, 0.85);
      const bow = this.fg && this.fg.down && this.fg.onPlate ? this.fg : null;
      for (const p of this.grains) {
        if (bow) {
          const dx = p.x - bow.x, dy = p.y - bow.y, d = Math.hypot(dx, dy);
          if (d < 190) { const a = Math.atan2(dy, dx), m = bow.charge > 0 ? 6 : 4, rr = (bow.charge > 0 ? 70 - 40 * bow.charge : 58) + 14 * Math.cos(m * a + time / 400);
            const w = 1 - d / 190; p.x += (bow.x + Math.cos(a) * rr - p.x) * k * 1.4 * w; p.y += (bow.y + Math.sin(a) * rr - p.y) * k * 1.4 * w; continue; }
        }
        p.x += (p.tx - p.x) * k * 0.6; p.y += (p.ty - p.y) * k * 0.6;
        const j = RM ? 0 : 0.6;
        g.fillRect(p.x + Math.sin(t * 60 + p.tx) * j, p.y + Math.cos(t * 60 + p.ty) * j, 2, 2);
      }
      if (this.sigil && !RM) this.drawSigil(t);
      if (this.fg) this.fgUpdate(time, dt);
      if (this.stk) this.stakesUpdate(time, dt);
    }

    // ---------- refresh ----------
    refreshAll() { this.refreshBoard(); this.refreshHand(); this.refreshUI(); }
    refreshBoard() {
      this.layerTiles.removeAll(true); this.layerIce.removeAll(true); this.cellSpr = {}; this.iceSpr = {};
      let order = 0;
      for (let i = 0; i < 25; i++) {
        const b = CH.board[i];
        if (b && !CH.frozen[i]) {
          order++;
          const n = txt(this, this.cx(i) - CELL / 2 + 8, this.cy(i) - CELL / 2 + 5, String(order), 11, '#9fb3bb', { fontFamily: FM }).setDepth(5);
          this.layerIce.add(n);
        }
        if (b) {
          const s = this.add.image(this.cx(i), this.cy(i), 'rune_' + b.t).setDisplaySize(CELL - 10, CELL - 10);
          if (CH.placedThisBar.indexOf(i) >= 0) { const ring = this.add.image(this.cx(i), this.cy(i), 'halo').setTint(HEX.teal).setScale(1.25).setAlpha(0.35).setBlendMode('ADD'); this.layerTiles.add(ring); }
          this.layerTiles.add(s); this.cellSpr[i] = s;
        }
        if (CH.frozen[i]) {
          const ic = this.add.image(this.cx(i), this.cy(i), 'icecell').setDisplaySize(CELL - 6, CELL - 6).setAlpha(CH.frozen[i] === 1 ? 0.55 : 0.85);
          this.layerIce.add(ic); this.iceSpr[i] = ic;
        }
      }
    }
    refreshHand() {
      this.handLayer.removeAll(true); this.handSpr = [];
      CH.hand.forEach((t, h) => {
        const x = HAND_X0 + h * HAND_DX, y = HAND_Y;
        const s = this.add.image(x, y, 'rune_' + t).setDisplaySize(100, 100).setInteractive({ useHandCursor: true });
        if (h === this.sel) { s.y -= 14; const hl = this.add.image(x, y - 14, 'halo').setTint(HEX.teal).setScale(1.3).setAlpha(0.6).setBlendMode('ADD'); this.handLayer.add(hl); }
        s.on('pointerdown', (p) => this.startDrag(h, p));
        this.handLayer.add(s); this.handSpr.push(s);
        const lab = txt(this, x, y + 50, F.RUNES[t].name.toUpperCase(), 12, C.dim, { fontFamily: FM }).setOrigin(0.5, 0);
        this.handLayer.add(lab);
      });
    }
    refreshUI() {
      const left = F.carveLimit(RUN) - CH.placedThisBar.length;
      const drops = F.dropsFor(CH);
      this.carveT.setText('CARVE ' + left + ' MORE   BAR ' + Math.min(CH.drop + 1, drops) + ' OF ' + drops + '   DECK ' + (CH.draw.length) + '   SHARDS ' + RUN.shards);
      this.breathB.setLabel('BREATH x' + CH.breaths);
      this.dropB.setLabel(CH.drop === drops - 1 ? 'FINAL DROP' : 'DROP');
      this.scoreT.setText(RUN.label + '   TOTAL ' + fmt(RUN.score));
      this.preview();
    }
    preview() {
      if (this.busy) return;
      // simulate without touching the live chamber
      const clone = Object.assign({}, CH, { board: CH.board.slice(), frozen: CH.frozen.slice() });
      const any = clone.board.some((b, i) => b && !clone.frozen[i]);
      if (!any) { this.setMath(0, 1, 0, true); return; }
      const r = F.scoreDrop(RUN, clone);
      this.setMath(r.bass, r.res, r.total, true);
      if (this.stk) { const need = F.dropsFor(CH) - CH.drop <= 1 ? CH.dread : this.paceNeed(); this.totT.setColor(r.total >= need ? C.teal : r.total >= 0.6 * need ? C.gold : C.red); this.totL.setText('IF YOU DROP  NEED ' + fmt(need)); }
      if (r.bass === 0 && r.res > 1) this.info('Res multiplies Bass. With no Bass on the plate, the drop is silent: add a Sub or Pulse.', C.ember);
    }
    setMath(b, r, t, isPreview) {
      this.bassT.setText(fmt(b)); this.resT.setText(fmtRes(r)); this.totT.setText(fmt(t));
      this.totL.setText(isPreview ? 'IF YOU DROP NOW' : 'DROP');
      this.totT.setColor(isPreview ? '#9fb3bb' : C.ink);
    }
    info(s, color) { this.infoT.setText(s).setColor(color || C.ice); }

    // ---------- intro banner ----------
    intro() {
      const Cc = CH.C;
      this.busy = true;
      const o = this.add.container(0, 0).setDepth(80);
      const g = this.add.graphics(); g.fillStyle(HEX.deep, 0.86); g.fillRect(0, 0, W, H); o.add(g);
      o.add(txt(this, W / 2, 360, 'CHAMBER ' + (CH.idx + 1), 18, C.dim, { fontFamily: FM }).setOrigin(0.5).setLetterSpacing(6));
      o.add(txt(this, W / 2, 420, Cc.name.toUpperCase(), Cc.name.length > 18 ? 34 : 44, Cc.boss ? C.gold : C.ice, { fontFamily: FD, align: 'center', wordWrap: { width: 640 } }).setOrigin(0.5).setLetterSpacing(4));
      o.add(txt(this, W / 2, 520, FLAVOR[Cc.id], 22, C.ink, { align: 'center', wordWrap: { width: 600 }, lineSpacing: 6 }).setOrigin(0.5, 0));
      o.add(txt(this, W / 2, 700, Cc.rule, 18, Cc.boss ? C.gold : C.teal, { fontFamily: FM, align: 'center', wordWrap: { width: 600 }, lineSpacing: 4 }).setOrigin(0.5, 0));
      o.add(txt(this, W / 2, 860, 'Silence ' + Cc.thing + ': ' + fmt(CH.maxDread) + ' Dread in ' + F.dropsFor(CH) + ' drops', 18, C.ice, { fontFamily: FM, align: 'center', wordWrap: { width: 620 } }).setOrigin(0.5));
      if (CH.idx === 0) o.add(txt(this, W / 2, 960, 'Tap a rune, then tap the plate. Runes on sand lines add Resonance. When you DROP, every rune on the plate fires in reading order: Bass x Res.', 17, C.dim, { align: 'center', wordWrap: { width: 600 }, lineSpacing: 4 }).setOrigin(0.5, 0));
      const tap = txt(this, W / 2, 1150, 'TAP TO BEGIN', 18, C.teal, { fontFamily: FM }).setOrigin(0.5).setLetterSpacing(6);
      o.add(tap);
      if (Cc.boss) { AU.sfx('roar', 0.9); if (Cc.boss === 'shoggoth') this.time.delayedCall(900, () => AU.sfx('tekeli', 0.7)); if (!RM) this.cameras.main.shake(500, 0.006); }
      const close = () => {
        if (!o.active) return;
        this.tweens.add({ targets: o, alpha: 0, duration: RM ? 1 : 300, onComplete: () => { o.destroy(); this.busy = false; this.info(this.firstHint(), C.ice); this.guideStart(); } });
      };
      const z = this.add.zone(W / 2, H / 2, W, H).setInteractive().setDepth(81);
      z.once('pointerup', () => { AU.resume(); z.destroy(); close(); });
      this.introClose = () => { if (z.active) z.destroy(); close(); };
    }
    firstHint() {
      if (ONEF && CH.idx === 0 && CH.drop === 0) return 'Flick a rune up onto the plate. Then hold the plate to charge the DROP.';
      if (ONEF) return 'Flick up to carve. Hold the plate, let go to DROP. Swipe down twice to Breathe.';
      if (CH.idx === 0 && CH.drop === 0) return 'Carve 3 runes. Try a Node on a sand line, and Pulses touching each other.';
      return 'Carve up to ' + F.carveLimit(RUN) + ' runes, then DROP.';
    }

    // ---------- pace + stakes (Gordon 12/16: "clearer audiovisual feedback that you are succeeding or failing", "the stakes need to be more horrific") ----------
    // pace follows an accumulating board: by drop k of n you should have dealt (k/n)^2.3 of the Dread (bot sim, ch1: 12% / 65% / clear by drop 3)
    paceFrac(k) { const n = F.dropsFor(CH); return Math.min(1, Math.pow(Math.max(0, k) / n, 2.3)); }
    paceNeed() { const dealt = CH.maxDread - CH.dread; return Math.max(1, Math.ceil(CH.maxDread * this.paceFrac(CH.drop + 1) - dealt)); }
    stakesInit() {
      this.stk = { lvl: 0, shown: 0, g: this.add.graphics().setDepth(62), beatT: 0, pulse: 0, eyes: [[40, 470], [680, 540], [34, 700], [686, 770], [40, 900], [680, 930], [150, 330], [570, 320]].map((p, i) => ({ x: p[0], y: p[1], open: 0, blinkT: 0, seed: i })) };
      this.thingBase = this.thing.scaleX || 1;
      window.__STAKES = { verdicts: [], lvl: 0 };
    }
    stakesSet(lvl) {
      const s = this.stk; s.lvl = lvl; window.__STAKES.lvl = lvl;
      if (this.thing) this.tweens.add({ targets: this.thing, scaleX: this.thingBase * (1 + 0.09 * lvl), scaleY: this.thingBase * (1 + 0.09 * lvl), duration: RM ? 1 : 900, ease: 'Cubic.inOut' });
    }
    chord(freqs, type, vol, gap) { freqs.forEach((f, i) => this.time.delayedCall(i * (gap || 0), () => AU.tone(f, 1.1, vol || 0.12, type || 'triangle'))); }
    flash(col, a) { if (RM) return; const fl = this.add.rectangle(W / 2, H / 2, W, H, col, a).setDepth(64).setBlendMode('ADD'); this.tweens.add({ targets: fl, alpha: 0, duration: 420, onComplete: () => fl.destroy() }); }
    recoil(k) { if (!this.thing || RM) return; this.tweens.add({ targets: this.thing, alpha: 0.35, duration: 70, yoyo: true, repeat: 2 }); this.tweens.add({ targets: this.thing, x: this.thingX + 24 * k, duration: 90, yoyo: true, ease: 'Quad.out', onComplete: () => this.thing.setX(this.thingX) }); }
    stakesVerdict(res) {
      if (CH.done) return;
      const dealt = CH.maxDread - CH.dread, target = CH.maxDread * this.paceFrac(CH.drop), r = target > 0 ? dealt / target : 1;
      const left = F.dropsFor(CH) - CH.drop, was = this.stk.lvl;
      let v;
      if (r >= 1.5) { v = 'CRUSHING'; this.banner('CRUSHING IT', C.teal); this.chord([523, 659, 784, 1047], 'triangle', 0.13, 70); this.flash(HEX.teal, 0.28); this.recoil(1.6); this.stakesSet(0); }
      else if (r >= 1) { v = 'ON PACE'; this.banner('ON PACE', C.gold); this.chord([392, 494, 587], 'triangle', 0.12, 80); this.flash(HEX.gold, 0.18); this.recoil(1); this.stakesSet(0); }
      else if (r >= 0.5) { v = 'SLIPPING'; this.banner('SLIPPING BEHIND', C.ember); this.chord([110, 116.5], 'sawtooth', 0.07, 0); this.stakesSet(left <= 1 ? 3 : 1); }
      else { v = 'BEHIND'; this.banner('FALLING BEHIND', C.red); this.chord([98, 104, 147], 'sawtooth', 0.08, 0); AU.sfx('roar', 0.5, 0.8); this.flash(HEX.red, 0.22); if (!RM) this.cameras.main.shake(260, 0.006); this.stakesSet(left <= 1 ? 3 : 2); }
      const L = this.stk.lvl;
      if (L === 3) this.time.delayedCall(700, () => { AU.sfx('tekeli', 0.75); this.banner('LAST DROP. IT IS COMING.', C.red); });
      const need = left <= 1 ? CH.dread : this.paceNeed();
      this.time.delayedCall(L === 3 ? 1400 : 700, () => this.info((was > 0 && L === 0 ? 'The eyes close. ' : L > 0 ? 'The eyes are open. ' : '') + (left <= 1 ? 'Final drop: you need ' + fmt(CH.dread) + '.' : 'Next drop needs ' + fmt(need) + ' to stay ahead of the gold tick.'), L > 0 ? C.red : C.teal));
      window.__STAKES.verdicts.push({ drop: CH.drop, r: Math.round(r * 100) / 100, v, lvl: L });
    }
    stakesUpdate(time, dt) {
      const s = this.stk, g = s.g; g.clear();
      s.shown += (s.lvl - s.shown) * Math.min(1, dt / 700);
      const lv = s.shown; if (lv < 0.02 && s.pulse < 0.02) return;
      // the dark closes in from the edges
      const a = Math.min(0.85, 0.16 * lv + s.pulse * 0.25);
      for (let i = 0; i < 9; i++) { g.lineStyle(16, 0x14000a, a * (1 - i / 9)); g.strokeRect(i * 15 + 8, i * 15 + 8, W - (i * 15 + 8) * 2, H - (i * 15 + 8) * 2); }
      s.pulse = Math.max(0, s.pulse - dt / 400);
      // heartbeat from level 2
      if (s.lvl >= 2 && !AU.muted && time > s.beatT) { s.beatT = time + (s.lvl >= 3 ? 640 : 980); AU.tone(55, 0.28, 0.34, 'sine'); this.time.delayedCall(170, () => AU.tone(47, 0.3, 0.26, 'sine')); s.pulse = 1; }
      // shoggoth eyes open around the edges: 3 per level
      const want = Math.round(lv * 3), fx = this.fg && this.fg.down ? this.fg.x : W / 2, fy = this.fg && this.fg.down ? this.fg.y : PY + CELL * 2.5;
      s.eyes.forEach((e, i) => {
        e.open += ((i < want ? 1 : 0) - e.open) * Math.min(1, dt / 500); if (e.open < 0.03) return;
        let blink = 1; if (!RM && time > e.blinkT) { const bt = time - e.blinkT; blink = bt < 140 ? Math.abs(1 - bt / 70) : 1; if (bt >= 140) e.blinkT = time + 1600 + ((e.seed * 977) % 2400); }
        const o = e.open * blink, la = Math.atan2(fy - e.y, fx - e.x), Z = 1.1;
        g.fillStyle(0x0b1a14, 0.85 * e.open); g.fillCircle(e.x, e.y, 46);
        g.fillStyle(0x05100c, 0.92 * e.open); g.fillEllipse(e.x, e.y, 58 * Z, (32 * o + 2) * Z);
        g.fillStyle(0x9fe8c8, 0.92 * e.open); g.fillEllipse(e.x, e.y, 46 * Z, (24 * o + 1) * Z);
        if (o > 0.2) { const ix = e.x + Math.cos(la) * 9, iy = e.y + Math.sin(la) * 4; g.fillStyle(0x3ff2a0, 1); g.fillCircle(ix, iy, 13 * Math.min(1, o)); g.fillStyle(0x000000, 1); g.fillEllipse(ix, iy, 4, 22 * Math.min(1, o)); }
      });
    }
    stakesSwallow() { // the chamber is lost: the shoggoth takes the screen
      const g = this.add.graphics().setDepth(90), blobs = [];
      for (let i = 0; i < 16; i++) { const side = i % 4; blobs.push({ x: side === 0 ? 0 : side === 1 ? W : Math.random() * W, y: side === 2 ? 0 : side === 3 ? H : Math.random() * H, r: 0, to: 260 + Math.random() * 260 }); }
      const eyes = []; for (let i = 0; i < 9; i++) eyes.push({ x: 80 + Math.random() * (W - 160), y: 140 + Math.random() * (H - 280), at: 500 + i * 130 });
      AU.sfx('roar', 0.8, 0.7); this.time.delayedCall(450, () => AU.sfx('tekeli', 0.9)); if (!RM) this.cameras.main.shake(900, 0.008);
      const t0 = this.time.now;
      const ev = this.time.addEvent({ delay: 16, loop: true, callback: () => {
        const t = this.time.now - t0, p = RM ? 1 : Math.min(1, t / 1500); g.clear();
        g.fillStyle(0x040a07, RM ? Math.min(0.92, t / 600) : 0.96); blobs.forEach((b) => g.fillCircle(b.x, b.y, b.to * p * (1 + 0.04 * Math.sin(t / 90 + b.to))));
        if (RM) g.fillRect(0, 0, W, H);
        eyes.forEach((e) => { if (t < e.at) return; const o = Math.min(1, (t - e.at) / 220); g.fillStyle(0x9fe8c8, 0.9); g.fillEllipse(e.x, e.y, 50, 26 * o + 1); g.fillStyle(0x000000, 1); g.fillEllipse(e.x, e.y, 4, 22 * o); });
        if (t > 2600) ev.remove();
      } });
      this.time.delayedCall(1300, () => { const t = txt(this, W / 2, H / 2, 'TEKELI-LI', 54, '#9fe8c8', { fontFamily: FD, stroke: '#000000', strokeThickness: 6 }).setOrigin(0.5).setDepth(96).setLetterSpacing(8); t.setAlpha(0); this.tweens.add({ targets: t, alpha: 1, duration: 300 }); });
    }

    // ---------- guided first turn (Gordon 12/16: "i don't understand the game") ----------
    guideWanted() {
      let force = null; try { const v = new URLSearchParams(location.search).get('guide'); force = v === '1' ? true : v === '0' ? false : null; } catch (e) { /* */ }
      if (force !== null) return force;
      return !SAVE.guided && CH.idx === 0 && CH.drop === 0 && !RUN.deeper;
    }
    guideStart() {
      if (!this.guideWanted()) return;
      this.gd = { step: 0, layer: this.add.container(0, 0).setDepth(76) };
      window.__GUIDE = { steps: [] };
      this.guideShow(1);
    }
    guideCard(step, total, text) {
      const L = this.gd.layer; L.removeAll(true);
      const x = 20, y = 204, w = W - 40, h = 134;
      const g = this.add.graphics();
      g.fillStyle(0x03060c, 0.93); g.fillRect(x, y, w, h);
      g.lineStyle(2, HEX.teal, 0.95); g.strokeRect(x, y, w, h);
      L.add(g);
      L.add(txt(this, x + 16, y + 10, 'HOW TO PLAY  ' + step + ' / ' + total, 13, C.teal, { fontFamily: FM }).setLetterSpacing(3));
      L.add(txt(this, x + 14, y + 34, text, 26, C.ink, { wordWrap: { width: w - 28 }, lineSpacing: 0 }));
      if (!RM) { L.setAlpha(0); this.tweens.add({ targets: L, alpha: 1, duration: 220 }); }
    }
    guideFocus(rects) {
      const L = this.gd.layer;
      rects.forEach((r) => {
        const g = this.add.graphics();
        g.lineStyle(4, HEX.gold, 1); g.strokeRoundedRect(r[0], r[1], r[2], r[3], 10);
        L.add(g);
        if (!RM) this.tweens.add({ targets: g, alpha: 0.25, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      });
    }
    guideShow(n, extra) {
      const gd = this.gd; if (!gd) return;
      gd.step = n; window.__GUIDE.steps.push(n);
      if (gd.timer) { gd.timer.remove(); gd.timer = null; }
      const T = 5, left = F.carveLimit(RUN) - CH.placedThisBar.length;
      const sand = F.sandCells(CH).filter((c) => !CH.board[c] && !CH.frozen[c]);
      const handRect = [HAND_X0 - 60, HAND_Y - 62, HAND_DX * (CH.hand.length - 1) + 120, 140];
      const dreadRect = [W / 2 + 8 - 162, 140, 324, 62];
      const mathRect = [16, PY - 74, W - 32, 66];
      const dropRect = [W / 2 + 34 - 142, 1218 - 49, 284, 98];
      if (n === 1) {
        this.guideCard(1, T, 'Something is waking. Silence ' + CH.C.thing + ': drain its DREAD bar to zero in ' + F.dropsFor(CH) + ' drops.');
        this.guideFocus([dreadRect]);
        gd.timer = this.time.delayedCall(4200, () => this.guideShow(2));
      } else if (n === 2) {
        this.guideCard(2, T, (ONEF ? 'FLICK a rune up from your hand onto the plate (or tap it, then tap a cell).' : 'Tap a rune in your hand, then tap a cell on the plate.') + ' Gold cells sit on the sand lines and score more.');
        this.guideFocus([handRect].concat(sand.map((c) => [this.cx(c) - CELL / 2 + 4, this.cy(c) - CELL / 2 + 4, CELL - 8, CELL - 8])));
      } else if (n === 3) {
        this.guideCard(3, T, (extra ? 'On a sand line: it adds RES. ' : 'Carved. Sand cells add RES. ') + 'Your hit is BASS x RES, shown here. Carve ' + left + ' more.');
        this.guideFocus([mathRect, handRect]);
      } else if (n === 4) {
        this.guideCard(4, T, 'Now DROP. Every rune on the plate fires, in order, and the total hits ' + CH.C.thing + '.' + (ONEF ? ' (Or hold the plate and let go.)' : ''));
        this.guideFocus([dropRect, mathRect]);
      } else if (n === 5) {
        const d = F.dropsFor(CH) - CH.drop;
        this.guideCard(5, T, '-' + fmt(extra) + ' Dread. ' + d + (d === 1 ? ' drop' : ' drops') + ' left. Stay ahead of the GOLD TICK on the Dread bar. Fall behind and the eyes open.');
        this.guideFocus([dreadRect]);
        SAVE.guided = 1; persist();
        gd.timer = this.time.delayedCall(6500, () => this.guideEnd());
      }
    }
    guideOnCarve(i) {
      const gd = this.gd; if (!gd || gd.step >= 5) return;
      if (CH.placedThisBar.length >= F.carveLimit(RUN)) return this.guideShow(4);
      this.guideShow(3, F.isSand(CH, i));
    }
    guideOnDrop() { const gd = this.gd; if (!gd) return; if (gd.timer) { gd.timer.remove(); gd.timer = null; } gd.layer.removeAll(true); }
    guideAfterDrop(res) { const gd = this.gd; if (!gd || gd.step >= 5) return; this.guideShow(5, res.total); }
    guideEnd() { const gd = this.gd; if (!gd) return; if (gd.timer) gd.timer.remove(); gd.layer.destroy(); this.gd = null; if (window.__GUIDE) window.__GUIDE.done = true; }

    // ---------- input ----------
    startDrag(h, p) {
      if (this.busy) return;
      AU.resume();
      this.sel = h; this.dragging = true; this.dragFrom = { x: p.x, y: p.y };
      this.ghost.setTexture('rune_' + CH.hand[h]).setDisplaySize(96, 96).setPosition(p.x, p.y - 30).setVisible(false);
      const R = F.RUNES[CH.hand[h]];
      this.info(R.name + ': ' + R.text, '#' + R.color.toString(16).padStart(6, '0'));
      this.refreshHand();
    }
    endDrag(p) {
      if (!this.dragging) return;
      this.dragging = false; this.ghost.setVisible(false);
      if (ONEF && this.fgFlickCarve(p)) return;
      const moved = Math.hypot(p.x - this.dragFrom.x, p.y - this.dragFrom.y) > 24;
      if (moved) { const c = this.cellAt(p.x, p.y - 30); if (c >= 0) this.tryPlace(c); }
    }
    tapCell(i) {
      if (this.busy || this.dragging) return;
      if (this.fg && this.fg.consumed) return;   // ONE FINGER: that touch was a hold or a stroke, not a tap
      if (this.sel >= 0) { this.tryPlace(i); return; }
      const b = CH.board[i];
      if (b && CH.placedThisBar.indexOf(i) >= 0) { F.unplace(RUN, CH, i); AU.sfx('rune', 0.4, 0.8); this.info('Returned to your hand.'); this.refreshAll(); return; }
      if (b) { const R = F.RUNES[b.t]; this.info(R.name + ': ' + R.text + (CH.frozen[i] ? ' (frozen: it will not fire)' : ''), '#' + R.color.toString(16).padStart(6, '0')); return; }
      if (CH.frozen[i]) { this.info('Ice. Nothing fires here until it melts, or an Ember thaws it.'); return; }
      this.info(F.isSand(CH, i) ? 'A sand line: runes here add +1 Res.' : 'Pick a rune from your hand first.');
    }
    tryPlace(i) {
      if (this.sel < 0) return;
      if (CH.frozen[i]) { this.info('That cell is frozen.', C.red); return; }
      if (CH.board[i]) { this.info('A rune is already carved there.', C.red); return; }
      if (CH.placedThisBar.length >= F.carveLimit(RUN)) { this.info('No carves left this bar. Hit DROP.', C.ember); return; }
      const t = CH.hand[this.sel];
      if (F.place(RUN, CH, this.sel, i)) {
        AU.sfx('rune', 0.8, 0.9 + Math.random() * 0.2);
        if (F.isSand(CH, i)) AU.sfx('hum', 0.25, 1);
        this.sel = -1; this.sandKick(i, 30);
        this.refreshAll();
        const s = this.cellSpr[i];
        if (s && !RM) { const sx = s.scaleX; s.setScale(sx * 1.25); this.tweens.add({ targets: s, scaleX: sx, scaleY: sx, duration: 180, ease: 'Back.out' }); }
        if (ONEF) this.fgOnCarve(i);
        const R = F.RUNES[t];
        this.info(R.name + ' carved' + (F.isSand(CH, i) ? ' on a sand line.' : '.') + ' ' + (F.carveLimit(RUN) - CH.placedThisBar.length) + ' carves left.');
        this.guideOnCarve(i);
      }
    }
    doBreath() {
      if (this.busy) return;
      if (!F.breathe(RUN, CH)) { this.info('No breaths left in this chamber.', C.ember); return; }
      AU.sfx('hum', 0.5, 0.7); this.sel = -1; this.info('A deep breath. New runes in hand.'); this.refreshAll();
    }
    openRules() { if (this.busy) return; this.scene.pause(); this.scene.launch('rules', { from: 'play' }); }
    openCodex() { if (this.busy) return; this.scene.pause(); this.scene.launch('codex', { from: 'play' }); }

    // ======================= ONE FINGER (Gordon 12/16) =======================
    // The finger is the bow on the 60 Hz plate. Gestures: tap, drag, flick a rune up to carve, hold the plate
    // to charge the DROP, swipe down twice on the hand to Breathe, long press to read. Everything answers the finger.
    fgCreate() {
      const now = this.time.now;
      this.fg = { down: false, x: W / 2, y: H / 2, sx: 0, sy: 0, st: 0, lt: now, speed: 0, onPlate: false, startZone: 'other', startCell: -1,
        consumed: false, inspected: false, charging: false, charge: 0, full: false, chargeT: 0, stillSince: 0, stillX: 0, stillY: 0,
        eyes: [], lastEye: 0, cracks: [], lastCrack: 0, veins: [], trail: [], trailLife: 0, curl: 0, tent: { p: 0, x: W / 2, seed: Math.random() * 9 },
        lastInput: now, breathArm: 0, tekeli: false };
      for (let k = 0; k < 14; k++) this.fg.trail.push({ x: W / 2, y: H / 2 });
      this.fgVig = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0).setDepth(54);
      this.fgG = this.add.graphics().setDepth(56);
      window.__FG = window.__FG || { flick: 0, carveFlick: 0, hold: 0, drop: 0, cancel: 0, inspect: 0, eye: 0, breathArm: 0, breath: 0, undo: 0, crack: 0, tent: 0, tekeli: 0, vein: 0 };
      this.input.on('pointerdown', (p) => this.fgDown(p));
      this.input.on('pointermove', (p) => this.fgMove(p));
      this.input.on('pointerup', (p) => this.fgUp(p));
      this.events.once('shutdown', () => { AU.fgHum(0); AU.fgRumble(0); });
    }
    fgZone(x, y) { if (x >= PX - 6 && x <= PX + CELL * 5 + 6 && y >= PY - 6 && y <= PY + CELL * 5 + 6) return 'plate'; if (y >= 1010 && y <= 1150) return 'hand'; return 'other'; }
    fgDown(p) {
      const f = this.fg, now = this.time.now;
      AU.fgInit();
      Object.assign(f, { down: true, x: p.x, y: p.y, sx: p.x, sy: p.y, st: now, lt: now, speed: 0, consumed: false, stroked: false, inspected: false, charging: false, charge: 0, full: false,
        stillSince: now, stillX: p.x, stillY: p.y, lastInput: now, tekeli: false, trailLife: 1, curl: 0 });
      f.startZone = this.fgZone(p.x, p.y); f.onPlate = f.startZone === 'plate'; f.startCell = this.cellAt(p.x, p.y);
      f.trail.forEach((q) => { q.x = p.x; q.y = p.y; });
      if (f.tent.p > 0.05) { window.__FG.tent++; AU.sfx('rune', 0.25, 0.5); }
    }
    fgMove(p) {
      const f = this.fg; if (!f.down) return;
      const now = this.time.now, dt = Math.max(8, now - f.lt), d = Math.hypot(p.x - f.x, p.y - f.y);
      f.speed = f.speed * 0.6 + (d / dt * 1000) * 0.4; f.x = p.x; f.y = p.y; f.lt = now; f.onPlate = this.fgZone(p.x, p.y) === 'plate';
      if (Math.hypot(p.x - f.stillX, p.y - f.stillY) > 28) { f.stillSince = now; f.stillX = p.x; f.stillY = p.y; }
      if (Math.hypot(p.x - f.sx, p.y - f.sy) > 28) { f.stroked = true; if (!f.charging && f.startZone === 'plate') f.consumed = true; }
      const c = this.cellAt(p.x, p.y);
      if (c >= 0 && CH.frozen[c] && now - f.lastCrack > 90) { // ice cracks under the finger (audiovisual only: the ice still holds)
        f.lastCrack = now; window.__FG.crack++;
        let x = p.x, y = p.y; const a0 = Math.random() * 6.28;
        for (let k = 0; k < 4; k++) { const a = a0 + (Math.random() - 0.5) * 1.6, l = 10 + Math.random() * 22; const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; f.cracks.push({ x1: x, y1: y, x2, y2, life: 1 }); x = x2; y = y2; }
        if (f.cracks.length > 140) f.cracks.splice(0, f.cracks.length - 140);
        if (Math.random() < 0.35) AU.sfx('ice', 0.18, 0.55 + Math.random() * 0.2);
      }
    }
    fgUp(p) {
      const f = this.fg; if (!f.down) return;
      const now = this.time.now, dur = now - f.st, dx = p.x - f.sx, dy = p.y - f.sy, dist = Math.hypot(dx, dy);
      f.down = false; AU.fgHum(0); AU.fgRumble(0); f.lastInput = now;
      (window.__FGLOG = window.__FGLOG || []).push({ zone: f.startZone, dur: Math.round(dur), dx: Math.round(dx), dy: Math.round(dy), busy: !!this.busy, charging: f.charging, sel: this.sel });
      if (f.charging) {
        if (f.full) this.fgDrop();
        else { window.__FG.cancel++; this.sandKick(null, 16); AU.tone(73, 0.35, 0.12, 'sine'); }
        f.charging = false; f.charge = 0; return;
      }
      if (f.startZone === 'plate' && f.startCell >= 0 && dist > 28 && this.cellAt(p.x, p.y) < 0 && !this.busy
          && CH.board[f.startCell] && CH.placedThisBar.indexOf(f.startCell) >= 0) { // drag a fresh carve off the plate: back to hand
        F.unplace(RUN, CH, f.startCell); window.__FG.undo++; AU.sfx('rune', 0.4, 0.7); this.info('Returned to your hand.'); this.refreshAll(); return;
      }
      if ((f.startZone === 'hand' || f.sy > 1000) && dy >= 150 && dur <= 600 && Math.abs(dx) < 0.6 * dy && !this.busy) { // swipe down: breathe (twice to confirm)
        this.dragging = false; this.ghost.setVisible(false);
        if (now < f.breathArm) { f.breathArm = 0; window.__FG.breath++; const before = CH.breaths; this.doBreath(); if (CH.breaths !== before) this.fgFog(); }
        else { f.breathArm = now + 2000; window.__FG.breathArm++; this.sel = -1; this.refreshHand(); this.info('Breath? Swipe down again.', C.ice); AU.swell(0.5, 0.08, 400, 900); }
      }
    }
    fgFlickCarve(p) {
      const f = this.fg; if (!f || f.startZone !== 'hand') return false;
      const now = this.time.now, dur = Math.max(1, now - f.st), dx = p.x - f.sx, dy = p.y - f.sy, dist = Math.hypot(dx, dy);
      (window.__FGLOG = window.__FGLOG || []).push({ flickTry: 1, dur: Math.round(dur), dist: Math.round(dist), dy: Math.round(dy), v: Math.round(dist / dur * 1000) });
      if (!(dur <= 420 && dist >= 70 && dy < -0.5 * dist && dist / dur * 1000 >= 700)) return false;
      window.__FG.flick++;
      if (this.sel < 0) return true;
      // ride the flick's line up into the plate; the rune lands on the first free cell it crosses (it stacks up the plate like a column)
      const ux = dx / dist, uy = dy / dist; const seen = [];
      for (let t = 0; t < 2400; t += 8) { const x = f.sx + ux * t, y = f.sy + uy * t; if (y < PY - 10) break; const c = this.cellAt(x, y); if (c >= 0 && seen.indexOf(c) < 0) seen.push(c); }
      let cell = seen.find((c) => !CH.board[c] && !CH.frozen[c]);
      if (cell == null) { // nearest free cell to where the line left the plate
        const ex = Phaser.Math.Clamp(f.sx + ux * ((PY + CELL * 2.5 - f.sy) / uy), PX, PX + CELL * 5); let best = 1e9;
        for (let c = 0; c < 25; c++) if (!CH.board[c] && !CH.frozen[c]) { const d = Math.hypot(this.cx(c) - ex, this.cy(c) - (PY + CELL * 2.5)); if (d < best) { best = d; cell = c; } }
      }
      if (cell == null) { this.info('No open cell on the plate.', C.ember); return true; }
      const before = CH.placedThisBar.length;
      this.tryPlace(cell);
      if (CH.placedThisBar.length > before) {
        window.__FG.carveFlick++;
        const s = this.cellSpr[cell];
        if (s && !RM) {
          const tx = s.x, ty = s.y; s.setPosition(p.x, p.y - 30);
          this.tweens.add({ targets: s, x: tx, y: ty, duration: 170, ease: 'Cubic.in', onUpdate: () => {
            const h = this.add.image(s.x, s.y, 'halo').setTint(F.RUNES[CH.board[cell].t].color).setBlendMode('ADD').setScale(0.5).setAlpha(0.5).setDepth(49);
            this.tweens.add({ targets: h, alpha: 0, scale: 0.15, duration: 260, onComplete: () => h.destroy() });
          }, onComplete: () => { this.sandKick(cell, 60); this.fgRing(tx, ty, F.RUNES[CH.board[cell] ? CH.board[cell].t : 'sub'].color); } });
        }
      }
      return true;
    }
    fgRing(x, y, col) {
      const r = this.add.circle(x, y, 20).setStrokeStyle(3, col, 0.9).setDepth(48);
      this.tweens.add({ targets: r, radius: 80, alpha: 0, duration: RM ? 150 : 420, ease: 'Cubic.out', onUpdate: () => r.setRadius(r.radius), onComplete: () => r.destroy() });
    }
    fgOnCarve(i) {
      const f = this.fg; if (!f) return;
      const col = i % 5, row = Math.floor(i / 5), penta = [1, 1.125, 1.25, 1.5, 1.667];
      AU.tone(196 * penta[col] * (1 + row * 0.25), 0.5, 0.14, 'triangle');
      [i - 5, i + 5, (i % 5) ? i - 1 : -1, (i % 5) < 4 ? i + 1 : -1].forEach((n) => {
        if (n >= 0 && n < 25 && CH.board[n]) { f.veins.push({ a: i, b: n, t: this.time.now, seed: Math.random() * 9 }); window.__FG.vein++; }
      });
    }
    fgDrop() {
      window.__FG.drop++;
      const live = CH.board.some((b, i) => b && !CH.frozen[i]);
      if (live && !RM) Object.keys(this.cellSpr).forEach((k) => { const s = this.cellSpr[k]; if (s && s.setTintFill) { s.setTintFill(0xffffff); this.time.delayedCall(70, () => s.active && s.clearTint()); } });
      AU.tone(49, 0.6, 0.3, 'sine'); this.sandKick(null, 40);
      this.time.delayedCall(live ? 60 : 0, () => this.doDrop());
    }
    fgFog() {
      AU.swell(1.1, 0.16, 300, 1600);
      for (let k = 0; k < 12; k++) {
        const h = this.add.image(60 + Math.random() * (W - 120), 1000 + Math.random() * 40, 'halo').setTint(HEX.ice).setAlpha(0.35).setScale(1.4 + Math.random()).setBlendMode('ADD').setDepth(57);
        this.tweens.add({ targets: h, y: h.y + 160, alpha: 0, duration: RM ? 200 : 900 + Math.random() * 400, onComplete: () => h.destroy() });
      }
    }
    fgInspect(x, y) {
      window.__FG.inspect++;
      const i = this.cellAt(x, y); if (i < 0) return;
      const b = CH.board[i];
      if (b) { const R = F.RUNES[b.t]; this.info(R.name + ': ' + R.text + (CH.frozen[i] ? ' (frozen: it will not fire)' : '') + (CH.placedThisBar.indexOf(i) >= 0 ? ' Drag it off the plate to take it back.' : ''), '#' + R.color.toString(16).padStart(6, '0')); }
      else if (CH.frozen[i]) this.info('Ice. Nothing fires here until it melts, or an Ember thaws it.');
      else this.info(F.isSand(CH, i) ? 'A sand line: runes here add +1 Res. Keep holding to charge the DROP.' : 'Keep holding to charge the DROP.');
    }
    fgUpdate(time, dt) {
      const f = this.fg, now = this.time.now, g = this.fgG; g.clear();
      // --- holds: read, eyes, drop charge ---
      if (f.down) {
        const still = now - f.stillSince;
        if (!f.inspected && still >= 380 && f.startZone === 'plate' && this.sel < 0 && !this.dragging) { f.inspected = true; f.consumed = true; this.fgInspect(f.x, f.y); }
        if (still >= 600 && f.y < 1000 && f.eyes.length < 4 && now - f.lastEye > 700) { // something opens an eye where you linger
          f.lastEye = now; window.__FG.eye++;
          const a = Math.random() * 6.28, r = 70 + Math.random() * 60;
          f.eyes.push({ x: Phaser.Math.Clamp(f.x + Math.cos(a) * r, 40, W - 40), y: Phaser.Math.Clamp(f.y + Math.sin(a) * r, 100, 980), open: 0, want: 1, blinkT: now + 900 + Math.random() * 1600, seed: Math.random() * 9 });
          AU.tone(90 + Math.random() * 30, 0.18, 0.06, 'square');
        }
        if (!f.charging && f.startZone === 'plate' && this.sel < 0 && !this.busy && !this.dragging && still >= 300 && !f.stroked && Math.hypot(f.x - f.sx, f.y - f.sy) <= 28) {
          (window.__FGLOG = window.__FGLOG || []).push({ chargeStart: 1, sx: Math.round(f.sx), x: Math.round(f.x) });
          f.charging = true; f.consumed = true; f.chargeT = now; window.__FG.hold++;
          if (['tunnel', 'shog'].indexOf(CH.C.id) >= 0 && Math.random() < 0.1) { f.tekeli = true; window.__FG.tekeli++; AU.tekeli(); }
        }
        if (f.charging) {
          f.charge = Math.min(1, (now - f.chargeT) / 800); AU.fgRumble(f.charge);
          if (f.charge >= 1 && !f.full) { f.full = true; AU.swell(0.6, 0.12, 200, 700); AU.tone(98, 0.4, 0.1, 'sine'); if (!RM) this.cameras.main.shake(140, 0.002); }
        }
        AU.fgHum(f.onPlate ? Math.min(0.16, 0.02 + f.speed / 12000) : 0);
        f.speed *= 0.9;
      }
      this.fgVig.setAlpha(RM ? 0 : (f.charging ? 0.32 * f.charge : 0));
      // --- tendril: a soft chain that follows the fingertip ---
      if (f.down) { f.trail[0].x = f.x; f.trail[0].y = f.y; }
      else if (f.trailLife > 0) { f.trailLife = Math.max(0, f.trailLife - dt / 700); f.curl += dt / 120; f.trail[0].x += Math.cos(f.curl) * 3; f.trail[0].y += Math.sin(f.curl) * 3 - 1; }
      for (let k = 1; k < f.trail.length; k++) { const a = f.trail[k], b = f.trail[k - 1]; const w = RM ? 1 : 0.42; a.x += (b.x - a.x) * w + (RM ? 0 : Math.sin(time / 180 + k) * 0.7); a.y += (b.y - a.y) * w + (RM ? 0 : Math.cos(time / 210 + k) * 0.7); }
      const life = f.down ? 1 : f.trailLife;
      if (life > 0) {
        if (RM) { g.fillStyle(HEX.teal, 0.5 * life); g.fillCircle(f.trail[0].x, f.trail[0].y, 14); }
        else {
          const heads = f.tekeli ? [0, 1] : [0];
          heads.forEach((hd) => {
            for (let k = f.trail.length - 1; k > 0; k--) {
              const a = f.trail[k], b = f.trail[k - 1], u = k / f.trail.length;
              const off = hd ? Math.sin(time / 90 + k) * 10 * u : 0;
              const col = Phaser.Display.Color.Interpolate.ColorWithColor(Phaser.Display.Color.ValueToColor(HEX.teal), Phaser.Display.Color.ValueToColor(HEX.violet), 100, u * 100);
              g.lineStyle(16 * (1 - u) + 2, Phaser.Display.Color.GetColor(col.r, col.g, col.b), 0.75 * life);
              g.lineBetween(a.x + off, a.y - off, b.x + off, b.y - off);
              if (k % 3 === 0) { g.fillStyle(0xe8f6ff, 0.55 * life); g.fillCircle(a.x + off, a.y - off, 2.5 * (1 - u) + 1); }
            }
          });
        }
      }
      // --- the bow: a 60 Hz mode ring under the fingertip ---
      if (f.down && f.onPlate && !RM) { g.lineStyle(2, 0xeee2c6, 0.35); g.beginPath(); for (let k = 0; k <= 48; k++) { const a = k / 48 * Math.PI * 2, rr = (f.charging ? 70 - 40 * f.charge : 58) + 14 * Math.cos(6 * a + time / 400); const x = f.x + Math.cos(a) * rr, y = f.y + Math.sin(a) * rr; if (k) g.lineTo(x, y); else g.moveTo(x, y); } g.strokePath(); }
      // --- drop charge ring ---
      if (f.charging) {
        g.lineStyle(4, HEX.ice, 0.25); g.strokeCircle(f.x, f.y, 92);
        g.lineStyle(7, f.full ? HEX.gold : HEX.teal, f.full ? 0.6 + 0.4 * Math.sin(time / 60) : 0.95);
        g.beginPath(); g.arc(f.x, f.y, 92, -Math.PI / 2, -Math.PI / 2 + f.charge * Math.PI * 2); g.strokePath();
        if (f.full) { const t = txt; if (!this.fgFullT) this.fgFullT = t(this, 0, 0, 'LET GO', 20, C.gold, { fontFamily: FM, fontStyle: '700', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5).setDepth(58); this.fgFullT.setPosition(f.x, f.y - 120).setVisible(true); }
      }
      if (this.fgFullT && !(f.charging && f.full)) this.fgFullT.setVisible(false);
      // --- eyes ---
      for (let k = f.eyes.length - 1; k >= 0; k--) {
        const e = f.eyes[k];
        e.want = f.down ? 1 : 0; e.open += (e.want - e.open) * Math.min(1, dt / 120);
        if (!f.down && e.open < 0.03) { f.eyes.splice(k, 1); continue; }
        let blink = 1; if (!RM && now > e.blinkT) { const bt = now - e.blinkT; blink = bt < 140 ? Math.abs(1 - bt / 70) : 1; if (bt >= 140) e.blinkT = now + 1400 + Math.random() * 2200; }
        const o = e.open * blink, lx = f.charging ? this.thingX : f.x, ly = f.charging ? this.thingY : f.y, la = Math.atan2(ly - e.y, lx - e.x);
        const Z = 1.6, sw = 1 + 0.25 * Math.max(0, 1 - e.open * 1.4); // shoggoth eyes: a protoplasm bubble swells, then an eye forms in it
        g.fillStyle(0x0b1a14, 0.85 * e.open); g.fillCircle(e.x, e.y, 52 * sw); g.fillStyle(0x3ff2d0, 0.14 * e.open); g.fillCircle(e.x - 14, e.y - 16, 16 * sw); g.fillStyle(0xb08cff, 0.12 * e.open); g.fillCircle(e.x + 18, e.y + 12, 12 * sw);
        g.fillStyle(0x05100c, 0.92 * e.open); g.fillEllipse(e.x, e.y, 58 * Z, (32 * o + 2) * Z);
        g.fillStyle(0x9fe8c8, 0.92 * e.open); g.fillEllipse(e.x, e.y, 46 * Z, (24 * o + 1) * Z);
        if (o > 0.2) { const ix = e.x + Math.cos(la) * 10, iy = e.y + Math.sin(la) * 5; g.fillStyle(0x3ff2a0, 1); g.fillCircle(ix, iy, 16 * Math.min(1, o)); g.fillStyle(0x000000, 1); g.fillEllipse(ix, iy, 5, 28 * Math.min(1, o)); g.fillStyle(0xffffff, 0.8); g.fillCircle(ix - 5, iy - 6, 2.5); }
        g.lineStyle(3, 0x1d3a30, e.open); g.strokeEllipse(e.x, e.y, 58 * Z, (32 * o + 2) * Z);
      }
      // --- ice cracks ---
      for (let k = f.cracks.length - 1; k >= 0; k--) { const c = f.cracks[k]; c.life -= dt / 2200; if (c.life <= 0) { f.cracks.splice(k, 1); continue; } g.lineStyle(2, 0xffffff, 0.85 * c.life); g.lineBetween(c.x1, c.y1, c.x2, c.y2); }
      // --- veins between touching runes ---
      for (let k = f.veins.length - 1; k >= 0; k--) {
        const v = f.veins[k]; if (!CH.board[v.a] || !CH.board[v.b]) { f.veins.splice(k, 1); continue; }
        const age = (now - v.t) / 1000, al = age < 0.5 ? 1 : Math.max(0.22, 1 - (age - 0.5) * 0.8);
        const x1 = this.cx(v.a), y1 = this.cy(v.a), x2 = this.cx(v.b), y2 = this.cy(v.b), nx = -(y2 - y1) / CELL, ny = (x2 - x1) / CELL;
        g.lineStyle(age < 0.5 ? 5 : 3, HEX.violet, al); g.beginPath(); g.moveTo(x1, y1);
        for (let s = 1; s <= 8; s++) { const u = s / 8, w = RM ? 0 : Math.sin(u * Math.PI) * Math.sin(time / 300 + v.seed + u * 6) * 9; g.lineTo(x1 + (x2 - x1) * u + nx * w, y1 + (y2 - y1) * u + ny * w); }
        g.strokePath();
      }
      // --- something far down: a shoggoth pseudopod feels its way up over the plate's lower edge ---
      const T = f.tent, idle = !f.down && !this.busy && now - f.lastInput > 8000 && !RM;
      if (idle && T.p < 0.02) T.x = PX + 40 + Math.random() * (CELL * 5 - 80);
      T.p += ((idle ? 1 : 0) - T.p) * Math.min(1, dt / (idle ? 1400 : 90));
      if (T.p > 0.01) {
        const by = PY + CELL * 5 + 40, len = 230 * T.p;
        for (let s = 0; s <= 16; s++) {
          const u = s / 16, x = T.x + Math.sin(time / 500 + T.seed + u * 4) * 22 * u, y = by - len * u, r = 24 * (1 - u) + 4;
          g.fillStyle(s % 2 ? 0x0d1a16 : 0x12101e, 0.96); g.fillCircle(x, y, r); if (s % 4 === 1) { g.fillStyle(s % 8 === 1 ? 0x3ff2d0 : 0xb08cff, 0.35); g.fillCircle(x - r * 0.35, y - r * 0.2, r * 0.4); }
          if (s === 16 && T.p > 0.6) { const eo = (T.p - 0.6) / 0.4; g.fillStyle(0x9fe8c8, eo); g.fillEllipse(x, y, 14, 9 * eo); g.fillStyle(0x000000, eo); g.fillEllipse(x, y, 2.5, 8 * eo); }
        }
      }
    }

    // ---------- the drop ----------
    doDrop() {
      if (this.busy) return;
      const anyLive = CH.board.some((b, i) => b && !CH.frozen[i]);
      if (!anyLive) { this.info('Carve at least one rune first.', C.ember); return; }
      this.busy = true; this.sel = -1; this.refreshHand();
      this.guideOnDrop();
      const Cc = CH.C;
      const res = F.scoreDrop(RUN, CH);
      AU.drop(Cc.track, Cc.drop, CH.drop);
      this.sage.setTexture('sage_cast');
      const steps = res.steps;
      const step = Math.min(BEAT / 4, (DROP_DUR - 1.1) / Math.max(1, steps.length));
      this.setMath(0, 1, 0, false); this.totT.setText('...');
      if (!RM) this.cameras.main.shake(120, 0.004);
      this.sandKick(null, 60);
      const T0 = 120;
      steps.forEach((s, k) => {
        this.time.delayedCall(T0 + k * step * 1000, () => this.fireStep(s));
      });
      const tEnd = T0 + steps.length * step * 1000 + 120;
      res.extra.forEach((e, k) => this.time.delayedCall(tEnd + k * 260, () => { this.banner(e.name + '  ' + e.text, e.name === '60 Hz LOCK' ? C.teal : C.gold); if (e.name === '60 Hz LOCK') { AU.sfx('hum', 0.9, 1); this.sandKick(null, 90); } this.resT.setText(fmtRes(res.res)); }));
      const tTot = tEnd + res.extra.length * 260 + 160;
      this.time.delayedCall(tTot, () => {
        this.bassT.setText(fmt(res.bass)); this.resT.setText(fmtRes(res.res)); this.totT.setText(fmt(res.total));
        (window.__DROPS = window.__DROPS || []).push({ chamber: CH.idx + 1, bar: CH.drop + 1, bass: res.bass, res: res.res, total: res.total, fired: res.fired, dreadBefore: CH.dread, shown: [this.bassT.text, this.resT.text, this.totT.text], extra: res.extra.map((e) => e.name) });
        if (!RM) { this.tweens.add({ targets: this.totT, scale: { from: 1.5, to: 1 }, duration: 260, ease: 'Back.out' }); const fl = this.add.rectangle(W / 2, H / 2, W, H, HEX.teal, 0.22).setDepth(65).setBlendMode('ADD'); this.tweens.add({ targets: fl, alpha: 0, duration: 260, onComplete: () => fl.destroy() }); }
        this.popAt(this.thingX, this.thingY - 40, '-' + fmt(res.total), C.ember, 34);
        if (this.thing && !RM) this.tweens.add({ targets: this.thing, x: this.thingX + 10, duration: 40, yoyo: true, repeat: 3, onComplete: () => this.thing.setX(this.thingX) });
        const events = F.resolveDrop(RUN, CH, res);
        this.lastEvents = events; this.lastResult = res;
        this.drawDread();
        this.time.delayedCall(Math.max(500, DROP_DUR * 1000 - tTot + 150), () => this.afterDrop(events, res));
      });
    }
    fireStep(s) {
      const x = this.cx(s.cell), y = this.cy(s.cell);
      const spr = this.cellSpr[s.echoOf != null ? s.echoOf : s.cell];
      const h = this.add.image(x, y, 'halo').setTint(F.RUNES[s.t].color).setBlendMode('ADD').setScale(0.6).setAlpha(0.9);
      this.fxLayer.add(h);
      this.tweens.add({ targets: h, scale: 1.6, alpha: 0, duration: RM ? 120 : 380, onComplete: () => h.destroy() });
      if (spr && !RM) { const sx = spr.scaleX; this.tweens.add({ targets: spr, scaleX: sx * 1.15, scaleY: sx * 1.15, duration: 70, yoyo: true }); }
      let label = '';
      if (s.bass) label += '+' + s.bass;
      if (s.res) label += (label ? ' ' : '') + '+' + s.res + ' Res';
      if (s.mult !== 1) label += (label ? ' ' : '') + 'x' + s.mult + ' Res';
      if (!label) label = s.note || '0';
      this.popAt(x, y - 20, label, s.mult !== 1 ? C.gold : s.res ? C.violet : C.teal, 20);
      this.bassT.setText(fmt(s.bassTotal)); this.resT.setText(fmtRes(s.resTotal));
      this.sandKick(s.cell, 26);
      AU.sfx('rune', 0.22, 1.4 + Math.min(1, s.resTotal / 20));
    }
    popAt(x, y, s, color, size) {
      const t = txt(this, x, y, s, size || 20, color || C.ice, { fontFamily: FM, fontStyle: '700', stroke: '#000000', strokeThickness: 4 }).setOrigin(0.5).setDepth(60);
      this.tweens.add({ targets: t, y: y - 44, alpha: 0, duration: RM ? 500 : 900, ease: 'Cubic.out', onComplete: () => t.destroy() });
    }
    banner(s, color) {
      const t = txt(this, W / 2, PY + CELL * 2.5, s, 34, color || C.gold, { fontFamily: FD, stroke: '#000000', strokeThickness: 6, align: 'center' }).setOrigin(0.5).setDepth(70);
      this.tweens.add({ targets: t, alpha: 0, y: t.y - 60, delay: 650, duration: 600, onComplete: () => t.destroy() });
    }
    afterDrop(events, res) {
      this.sage.setTexture('sage_idle');
      this.refreshBoard();
      let delay = 0;
      events.forEach((e) => {
        if (e.k === 'frost') { this.time.delayedCall(delay, () => { AU.sfx('freeze', 0.6); this.info(CH.C.thing + ' frosts ' + e.cells.length + (e.cells.length === 1 ? ' cell.' : ' cells.') + ' Ice holds two bars.', '#9fe8ff'); if (RUN.relics.indexOf('mask') < 0) unlock('freeze'); }); delay += 300; }
        if (e.k === 'frostblocked') { this.info('Your Frost rune held the cold back this bar.', '#9fe8ff'); }
        if (e.k === 'swallow') { this.time.delayedCall(delay, () => { AU.sfx('tekeli', 0.8); this.banner('Tekeli-li! It swallowed your ' + F.RUNES[e.t].name, C.red); }); delay += 600; }
        if (e.k === 'rotate') { this.time.delayedCall(delay, () => { AU.sfx('hum', 0.7, 0.8); this.drawSandCells(); this.retargetSand(); this.info('The star-head turns. The sand lines rotate.', C.gold); }); delay += 300; }
        if (e.k === 'regrow') { this.info('The red heat feeds it: +' + fmt(e.n) + ' Dread.', C.red); this.drawDread(); }
      });
      this.time.delayedCall(delay + 50, () => {
        this.refreshBoard();
        if (CH.done) return this.chamberOver();
        if (!events.some((e) => ['frost', 'frostblocked', 'swallow', 'rotate', 'regrow'].indexOf(e.k) >= 0)) this.info('Bar ' + (CH.drop + 1) + '. Your runes stay on the plate and fire again. Carve up to ' + F.carveLimit(RUN) + ' more.');
        this.busy = false; this.refreshAll();
        this.stakesVerdict(res);
        this.guideAfterDrop(res);
      });
    }
    chamberOver() {
      const last = CH.idx === 8;
      SAVE.best.depth = Math.max(SAVE.best.depth, CH.idx + 1);
      SAVE.best.drop = Math.max(SAVE.best.drop, RUN.bestDrop);
      SAVE.best.score = Math.max(SAVE.best.score, RUN.score);
      persist();
      if (CH.won) {
        AU.sfx('ice', 1); AU.sfx('fail', 0.25, 1.6); this.chord([523, 659, 784, 1047, 1319], 'triangle', 0.13, 90); this.flash(HEX.teal, 0.35); if (this.stk) this.stakesSet(0);
        this.banner(CH.C.thing + ' is silent', C.teal);
        if (this.thing) this.tweens.add({ targets: this.thing, alpha: 0.15, scale: (this.thing.scale || 1) * 0.9, duration: RM ? 1 : 700 });
        this.time.delayedCall(1300, () => {
          if (last) { RUN.won = true; SAVE.wins++; SAVE.deeper = Math.min(5, Math.max(SAVE.deeper, (RUN.deeper || 0) + 1)); unlock('tsath'); persist(); this.scene.start('end'); }
          else this.scene.start('reward');
        });
      } else {
        AU.sfx('fail', 0.9);
        if (RUN.story) {
          this.banner('The sage breathes and walks on', C.ice);
          this.time.delayedCall(1500, () => { if (last) { this.scene.start('end'); } else this.scene.start('reward'); });
        } else {
          this.stakesSwallow();
          this.time.delayedCall(2900, () => { RUN.over = true; this.scene.start('end'); });
        }
      }
    }
  }

  // ======================= REWARD =======================
  class Reward extends Phaser.Scene {
    constructor() { super('reward'); }
    create() {
      this.add.image(W / 2, H / 2, 'bg_' + F.CHAMBERS[RUN.chamber].bg).setDisplaySize(W, H).setAlpha(0.5);
      const g = this.add.graphics(); g.fillStyle(HEX.deep, 0.82); g.fillRect(0, 0, W, H);
      txt(this, W / 2, 92, 'SILENCED', 18, C.teal, { fontFamily: FM }).setOrigin(0.5).setLetterSpacing(8);
      txt(this, W / 2, 140, 'Choose one to carry down', 34, C.ice, { fontFamily: FD }).setOrigin(0.5);
      txt(this, W / 2, 190, 'Total ' + fmt(RUN.score) + '   Best drop ' + fmt(RUN.bestDrop) + '   Shards ' + RUN.shards, 17, C.dim, { fontFamily: FM }).setOrigin(0.5);
      this.sage = this.add.image(W / 2, 1080, 'sage_rest').setScale(0.42).setAlpha(0.9);
      this.cards = [];
      this.offers = F.offers(RUN);
      this.drawCards();
      this.reroll = button(this, W / 2, 940, 360, 64, '', () => {
        if (RUN.shards < 1) return;
        RUN.shards--; AU.sfx('hum', 0.5, 1.3); this.offers = F.offers(RUN); this.drawCards(); this.paintReroll();
      }, { size: 18, font: FM, line: HEX.violet });
      this.paintReroll();
      txt(this, W / 2, 1230, 'Relics: up to 5. A sixth replaces the oldest.', 15, C.dim).setOrigin(0.5);
      window.__FS = { scene: 'reward', run: RUN, offers: this.offers, pick: (k) => this.pick(k) };
    }
    paintReroll() { this.reroll.setLabel(RUN.shards >= 1 ? 'REROLL (1 SHARD, ' + RUN.shards + ' LEFT)' : 'NO SHARDS TO REROLL'); }
    drawCards() {
      this.cards.forEach((c) => c.forEach((o) => o.destroy())); this.cards = [];
      this.offers.forEach((o, k) => {
        const y = 300 + k * 196, x = W / 2, w = 620, h = 172;
        const objs = [];
        const gg = this.add.graphics();
        const isRelic = o.kind === 'relic';
        const R = isRelic ? F.RELICS[o.id] : F.RUNES[o.id];
        const col = isRelic ? (R.tier === 2 ? HEX.gold : HEX.teal) : R.color;
        gg.fillStyle(0x07101c, 0.94); gg.fillRect(x - w / 2, y, w, h);
        gg.lineStyle(2, col, 0.85); gg.strokeRect(x - w / 2, y, w, h);
        objs.push(gg);
        if (isRelic) {
          objs.push(txt(this, x - w / 2 + 24, y + 18, R.tier === 2 ? 'RELIC  x  MULTIPLY' : 'RELIC  +  ADD', 14, R.tier === 2 ? C.gold : C.teal, { fontFamily: FM }).setLetterSpacing(2));
          objs.push(txt(this, x - w / 2 + 24, y + 44, R.name, 30, C.ice, { fontFamily: FD }));
          objs.push(txt(this, x - w / 2 + 24, y + 96, R.text, 19, C.ink, { wordWrap: { width: w - 48 } }));
        } else {
          objs.push(this.add.image(x - w / 2 + 80, y + h / 2, 'rune_' + o.id).setDisplaySize(112, 112));
          objs.push(txt(this, x - w / 2 + 160, y + 18, 'NEW RUNE FOR YOUR DECK', 14, C.violet, { fontFamily: FM }).setLetterSpacing(2));
          objs.push(txt(this, x - w / 2 + 160, y + 44, R.name, 30, C.ice, { fontFamily: FD }));
          objs.push(txt(this, x - w / 2 + 160, y + 96, R.text, 19, C.ink, { wordWrap: { width: w - 190 } }));
        }
        const z = this.add.zone(x, y + h / 2, w, h).setInteractive({ useHandCursor: true });
        z.on('pointerup', () => this.pick(k));
        objs.push(z);
        this.cards.push(objs);
      });
      if (window.__FS) window.__FS.offers = this.offers;
    }
    pick(k) {
      const o = this.offers[k]; if (!o) return;
      F.take(RUN, o); AU.sfx('relic', 1);
      if (o.kind === 'relic') { if (o.id === 'cramp') unlock('tiwanaku'); if (o.id === 'freeze') unlock('freeze'); }
      RUN.chamber++;
      this.cameras.main.fadeOut(RM ? 1 : 350, 5, 8, 15);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('play'));
    }
  }

  // ======================= END =======================
  class End extends Phaser.Scene {
    constructor() { super('end'); }
    create() {
      const won = RUN.won;
      this.add.image(W / 2, H / 2, won ? 'bg_nkai' : 'bg_' + F.CHAMBERS[RUN.chamber].bg).setDisplaySize(W, H).setAlpha(0.6);
      const g = this.add.graphics(); g.fillStyle(HEX.deep, 0.78); g.fillRect(0, 0, W, H);
      const reached = RUN.chamber + 1;
      txt(this, W / 2, 110, won ? 'THE SIGNAL GOES QUIET' : 'THE SIGNAL FADES', 34, won ? C.gold : C.ice, { fontFamily: FD, align: 'center' }).setOrigin(0.5).setLetterSpacing(3);
      const line = won ? 'Tsathoggua turns over in his sleep. The sage plays one more low note and climbs back toward the ice.'
        : 'The sage reached ' + F.CHAMBERS[RUN.chamber].name + ', chamber ' + reached + ' of 9.';
      txt(this, W / 2, 170, line, 21, C.ink, { align: 'center', wordWrap: { width: 600 }, lineSpacing: 6 }).setOrigin(0.5, 0);
      this.add.image(W / 2 - (won ? 120 : 0), 520, won ? 'sage_cast' : 'sage_rest').setScale(0.7);
      if (won) this.add.image(W / 2 + 160, 540, 'boss_tsath').setScale(0.55).setAlpha(0.85);
      const stats = [
        ['TOTAL BASS', fmt(RUN.score)], ['BEST DROP', fmt(RUN.bestDrop)], ['DEPTH', reached + ' / 9'], ['RELICS', RUN.relics.map((r) => F.RELICS[r].name).join(', ') || 'none'],
      ];
      stats.forEach(([a, b], k) => {
        txt(this, 90, 760 + k * 44, a, 15, C.dim, { fontFamily: FM });
        txt(this, 260, 756 + k * 44, b, 20, C.ice, { fontFamily: FM, wordWrap: { width: 380 } });
      });
      // a reason to go again
      const unseen = Object.keys(F.RELICS).filter((r) => !(SAVE.seen && SAVE.seen[r]));
      RUN.relics.forEach((r) => { SAVE.seen[r] = 1; }); persist();
      const nextRelic = unseen.find((r) => RUN.relics.indexOf(r) < 0);
      const lockedLore = CODEX.filter((c) => SAVE.codex.indexOf(c.id) < 0).length;
      let hook = won ? 'You unlocked DEEPER ' + SAVE.deeper + ': the Dread runs 35% higher per level.' : '';
      if (!hook) hook = nextRelic ? 'Still waiting below: the ' + F.RELICS[nextRelic].name + '. ' + F.RELICS[nextRelic].text : 'Try ordering an Elder rune last: it multiplies everything before it.';
      if (lockedLore) hook += '  ' + lockedLore + ' codex pages still dark.';
      txt(this, W / 2, 960, hook, 17, C.teal, { align: 'center', wordWrap: { width: 600 }, lineSpacing: 4 }).setOrigin(0.5, 0);
      button(this, W / 2, 1090, 520, 80, 'DESCEND AGAIN', () => { startRun(RUN.kind === 'daily' ? 'daily' : 'run'); this.scene.start('play'); }, { size: 30, spacing: 6 });
      const share = button(this, W / 2 - 132, 1186, 252, 60, 'COPY RESULT', () => {
        const s = 'FANGSPEARE: The Signal Below. ' + RUN.label + '. ' + (won ? 'Silenced Tsathoggua' : 'Reached ' + F.CHAMBERS[RUN.chamber].name) + ', ' + fmt(RUN.score) + ' Bass, best drop ' + fmt(RUN.bestDrop) + '.';
        try { navigator.clipboard.writeText(s).then(() => share.setLabel('COPIED'), () => share.setLabel('COPY FAILED')); } catch (e) { share.setLabel('COPY FAILED'); }
      }, { size: 17, font: FM, line: HEX.violet });
      button(this, W / 2 + 132, 1186, 252, 60, 'TITLE', () => this.scene.start('title'), { size: 17, font: FM, line: HEX.ice });
      window.__FS = { scene: 'end', run: RUN };
    }
  }

  // ======================= CODEX + LISTENING ROOM =======================
  class Codex extends Phaser.Scene {
    constructor() { super('codex'); }
    init(d) { this.from = d && d.from; }
    create() {
      const g = this.add.graphics(); g.fillStyle(HEX.deep, 0.97); g.fillRect(0, 0, W, H);
      txt(this, W / 2, 50, 'CODEX', 34, C.ice, { fontFamily: FD }).setOrigin(0.5).setLetterSpacing(10);
      const open = (c) => SAVE.story || SAVE.codex.indexOf(c.id) >= 0;
      txt(this, W / 2, 92, CODEX.filter(open).length + ' of ' + CODEX.length + ' pages lit' + (SAVE.story ? ' (story mode shows all)' : ''), 15, C.dim, { fontFamily: FM }).setOrigin(0.5);
      // listening room
      const lb = (k, x) => {
        const b = button(this, x, 158, 300, 64, '', () => { AU.resume(); const on = AU.listen(k); paint(); if (!on && !AU.buf[k]) b.setLabel('STILL LOADING'); }, { size: 17, font: FM, line: HEX.teal });
        const paint = () => { lb.all.forEach((o) => o.b.setLabel((AU.full && AU.full.k === o.k ? 'STOP ' : 'PLAY ') + TRACKS[o.k].title.toUpperCase())); };
        lb.all.push({ k, b }); return paint;
      };
      lb.all = [];
      const p1 = lb('old', W / 2 - 160); lb('tek', W / 2 + 160); p1();
      txt(this, W / 2, 200, 'LISTENING ROOM: the full FANGSPEARE tracks', 13, C.dim, { fontFamily: FM }).setOrigin(0.5);
      // list
      this.listY = 236; this.cont = this.add.container(0, 0);
      let y = 0; this.detail = null;
      CODEX.forEach((c) => {
        const ok = open(c);
        const t = txt(this, 40, this.listY + y, (ok ? '' : 'DARK: ') + (ok ? c.t : '?'.repeat(Math.min(12, c.t.length))), 21, ok ? C.ice : '#4b6470', { fontFamily: ok ? FD : FM });
        if (ok) { const z = this.add.zone(W / 2, this.listY + y + 18, W - 40, 42).setInteractive({ useHandCursor: true }); z.on('pointerup', () => { this.show(c); t.setColor(C.teal); }); }
        this.cont.add(t); y += 44;
      });
      this.detailBox = txt(this, 40, this.listY + y + 14, 'Tap a lit page.', 18, '#c9d6dc', { wordWrap: { width: 640 }, lineSpacing: 6 });
      button(this, W / 2, 1220, 300, 70, 'BACK', () => {
        AU.stopListen();
        if (this.from === 'play') { this.scene.stop(); this.scene.resume('play'); AU.ambient(CH.C.track); }
        else this.scene.start('title');
      }, { size: 24, spacing: 6 });
      window.__FS = { scene: 'codex' };
    }
    show(c) { this.detailBox.setText(c.t.toUpperCase() + '\n' + c.x); }
  }

  // ======================= HOW TO PLAY (Foster 12/19: "not clear the objective or how it works") =======================
  function rulesSections() {
    const one = ONEF;
    return [
      ['GOAL', 'Something is waking in each chamber. Drain its DREAD bar to zero before your drops run out: 4 drops, or 5 in a boss chamber. Silence all 9 chambers to win.'],
      ['EACH TURN', '1. Carve up to 3 of your 6 runes onto the 5 x 5 plate. ' + (one ? 'Flick a rune up, or tap it, then tap a cell.' : 'Tap a rune, then tap a cell.') + ' Tap a fresh carve to take it back.\n2. DROP: ' + (one ? 'hold the plate until the ring fills, then let go (or tap DROP).' : 'tap DROP.') + ' Every rune on the plate fires, left to right, top to bottom.\n3. Runes stay carved, so your plate builds from drop to drop.'],
      ['SCORING: HIT = BASS x RES', 'BASS is power: Sub +30, Pulse +10 plus 15 for each touching rune.\nRES multiplies it and starts at 1. A rune on a gold sand cell adds +1 Res, Node adds more, Elder doubles it (fire it late). Fill every gold cell for a 60 Hz LOCK: x2 Res.'],
      ['TROUBLE', 'The Thing freezes cells. You cannot carve on ice, and frozen runes do not fire. A Frost rune stops the freeze for a bar; Ember thaws ice.\nBREATH: ' + (one ? 'swipe down twice on your hand' : 'tap BREATH') + ' to swap the runes left in your hand. 2 per chamber.'],
      ['WIN OR LOSE', 'Hit zero and it is silenced: pick a new rune or relic and go deeper. Unused drops pay Shards for rerolls. Run out of drops and the run ends (Story Mode lets you walk on).' + (one ? '\nLong press anything to read what it does.' : '')],
    ];
  }
  class Rules extends Phaser.Scene {
    constructor() { super('rules'); }
    init(d) { this.from = (d && d.from) || 'title'; this.next = d && d.next; }
    create() {
      const g = this.add.graphics(); g.fillStyle(HEX.deep, 0.97); g.fillRect(0, 0, W, H);
      g.lineStyle(2, HEX.teal, 0.8); g.strokeRect(16, 16, W - 32, H - 32);
      const cont = this.add.container(0, 0);
      let y = 40;
      const head = txt(this, W / 2, y, 'HOW TO PLAY', 36, C.ice, { fontFamily: FD }).setOrigin(0.5, 0).setLetterSpacing(8);
      cont.add(head); y += head.height + 18;
      rulesSections().forEach(([h, body]) => {
        const ht = txt(this, 44, y, h, 16, C.teal, { fontFamily: FM }).setLetterSpacing(3);
        cont.add(ht); y += ht.height + 6;
        const bt = txt(this, 44, y, body, 18, C.ink, { wordWrap: { width: W - 88 }, lineSpacing: 4 });
        cont.add(bt); y += bt.height + 22;
      });
      const room = 1120 - 40;
      if (y - 40 > room) { const k = room / (y - 40); cont.setScale(k); cont.x = (W - W * k) / 2; cont.y = 40 - 40 * k; }
      const label = this.next ? 'GOT IT. DESCEND' : 'GOT IT';
      button(this, W / 2, 1196, 420, 84, label, () => {
        SAVE.rulesSeen = 1; persist();
        if (this.from === 'play') { this.scene.stop(); this.scene.resume('play'); window.__FS = { scene: 'play', run: RUN, ch: CH, play: this.scene.get('play') }; }
        else if (this.next) { startRun(this.next); this.scene.start('play'); }
        else this.scene.start('title');
      }, { size: 28, spacing: 6, fill: 0x0a2a2a });
      window.__FS = { scene: 'rules', from: this.from, next: this.next || null };
    }
  }

  // ======================= start =======================
  function start() {
    AU.boot();
    const game = new Phaser.Game({
      type: Phaser.AUTO, parent: 'game', width: W, height: H, backgroundColor: '#05080f',
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      render: { antialias: true, roundPixels: false },
      scene: [Boot, Title, Play, Reward, End, Codex, Rules],
    });
    window.__GAME = game;
    document.addEventListener('visibilitychange', () => { if (AU.ctx) { if (document.hidden) AU.ctx.suspend(); else AU.ctx.resume(); } });
  }
  const fontsReady = (document.fonts && document.fonts.load) ? Promise.all([
    document.fonts.load('800 40px "Shippori Mincho B1"'), document.fonts.load('700 20px "IBM Plex Mono"'), document.fonts.load('500 20px "IBM Plex Mono"'), document.fonts.load('400 20px Archivo'),
  ]).catch(() => null) : Promise.resolve();
  Promise.race([fontsReady, new Promise((r) => setTimeout(r, 2500))]).then(start);
  window.__AU = AU;
})();
