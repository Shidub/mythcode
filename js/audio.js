'use strict';
// Chiptune music and sound effects, synthesized with WebAudio.
const Sound = (() => {
  const S = { ctx: null, muted: false, want: null, cur: null };
  try { S.muted = localStorage.getItem('mythcode-mute') === '1'; } catch (e) {}
  const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const freq = m => 440 * Math.pow(2, (m - 69) / 12);
  function midi(n) { const r = /^([A-G])(#|b)?(-?\d)$/.exec(n); if (!r) return null; return (+r[3] + 1) * 12 + NOTE[r[1]] + (r[2] === '#' ? 1 : r[2] === 'b' ? -1 : 0); }
  function parse(tr) {
    return { bpm: tr.bpm, hat: tr.hat, voices: tr.voices.map(v => {
      const tok = v.notes.trim().split(/\s+/), ev = new Array(tok.length).fill(null); let last = null;
      tok.forEach((t, i) => { if (t === '~') { if (last) last.l++; } else if (t === '.') last = null; else { last = { m: midi(t), l: 1 }; ev[i] = last; } });
      return { wave: v.wave, vol: v.vol, ev, len: tok.length };
    }) };
  }
  // the settings screen's 10 is the original mix; the curve makes each step sound even
  S.volumes = function () { if (S.mg) { S.mg.gain.value = 0.55 * Math.pow(Settings.music / 10, 1.6); S.sg.gain.value = 0.7 * Math.pow(Settings.sfx / 10, 1.6); } };
  S.unlock = function () {
    if (!S.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext; S.ctx = new AC();
        S.master = S.ctx.createGain(); S.master.gain.value = S.muted ? 0 : 0.55; S.master.connect(S.ctx.destination);
        S.mg = S.ctx.createGain(); S.mg.connect(S.master);
        S.sg = S.ctx.createGain(); S.sg.connect(S.master); S.volumes();
        const len = S.ctx.sampleRate * 0.5; S.noiseBuf = S.ctx.createBuffer(1, len, S.ctx.sampleRate);
        const d = S.noiseBuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        setInterval(tick, 50);
        if (S.want) { const w = S.want; S.cur = null; S.music(w); }
      } catch (e) { S.ctx = null; }
    }
    if (S.ctx && S.ctx.state === 'suspended') S.ctx.resume();
  };
  S.toggle = function () {
    S.muted = !S.muted;
    if (S.master) S.master.gain.value = S.muted ? 0 : 0.55;
    try { localStorage.setItem('mythcode-mute', S.muted ? '1' : '0'); } catch (e) {}
    document.dispatchEvent(new Event('mutechange'));
  };
  function tone(f, t, dur, type = 'square', vol = 0.2, slide, dest = S.sg) {
    const o = S.ctx.createOscillator(), g = S.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.setValueAtTime(vol, t + dur * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.03);
  }
  function noise(t, dur, vol, dest = S.sg, hp = 0) {
    const s = S.ctx.createBufferSource(), g = S.ctx.createGain(); s.buffer = S.noiseBuf;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    if (hp) { const f = S.ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; s.connect(f); f.connect(g); } else s.connect(g);
    g.connect(dest); s.start(t); s.stop(t + dur + 0.02);
  }
  const arp = (t, notes, step, type = 'square', vol = 0.16, len) => notes.forEach((n, i) => tone(freq(midi(n)), t + i * step, len || step * 0.95, type, vol));
  S.sfx = function (name) {
    if (!S.ctx || S.muted) return;
    const t = S.ctx.currentTime + 0.01;
    switch (name) {
      case 'move': tone(880, t, 0.035, 'square', 0.08); break;
      case 'select': tone(660, t, 0.045, 'square', 0.12); tone(990, t + 0.045, 0.06, 'square', 0.12); break;
      case 'back': tone(440, t, 0.07, 'square', 0.1, 300); break;
      case 'bump': tone(120, t, 0.07, 'square', 0.12); break;
      case 'talk': tone(500 + Math.random() * 120, t, 0.025, 'square', 0.04); break;
      case 'hit': noise(t, 0.14, 0.35); tone(240, t, 0.1, 'square', 0.15, 70); break;
      case 'superhit': noise(t, 0.28, 0.5); tone(360, t, 0.22, 'sawtooth', 0.18, 50); break;
      case 'weakhit': noise(t, 0.08, 0.2, S.sg, 2000); tone(180, t, 0.08, 'triangle', 0.15, 140); break;
      case 'miss': tone(700, t, 0.15, 'triangle', 0.12, 1400); break;
      case 'faint': tone(620, t, 0.55, 'square', 0.13, 70); break;
      case 'up': tone(400, t, 0.18, 'square', 0.1, 900); tone(600, t + 0.12, 0.18, 'square', 0.1, 1200); break;
      case 'down': tone(900, t, 0.25, 'square', 0.1, 300); break;
      case 'heal': arp(t, ['C5', 'E5', 'G5', 'E5', 'G5', 'C6'], 0.11, 'triangle', 0.22); break;
      case 'levelup': arp(t, ['C5', 'E5', 'G5', 'C6', 'G5', 'C6'], 0.07, 'square', 0.13); break;
      case 'throw': tone(260, t, 0.3, 'triangle', 0.22, 900); break;
      case 'shake': tone(170, t, 0.05, 'square', 0.15); tone(130, t + 0.07, 0.05, 'square', 0.15); break;
      case 'caught': arp(t, ['G5', 'B5', 'D6', 'G6'], 0.09, 'square', 0.14); tone(freq(midi('G6')), t + 0.36, 0.4, 'triangle', 0.2); break;
      case 'free': noise(t, 0.2, 0.3); tone(300, t, 0.2, 'square', 0.12, 900); break;
      case 'run': tone(400, t, 0.25, 'square', 0.1, 1500); break;
      case 'encounter': for (let i = 0; i < 8; i++) tone(200 + Math.random() * 900, t + i * 0.045, 0.04, 'square', 0.1); noise(t + 0.36, 0.2, 0.2, S.sg, 3000); break;
      case 'evolve': tone(200, t, 1.6, 'triangle', 0.2, 1600); arp(t + 1.6, ['C5', 'G5', 'C6', 'E6', 'G6'], 0.09, 'square', 0.13); break;
      case 'victory': arp(t, ['C5', 'E5', 'G5', 'C6'], 0.1, 'square', 0.14); tone(freq(midi('G5')), t + 0.4, 0.15, 'square', 0.14); tone(freq(midi('C6')), t + 0.55, 0.5, 'square', 0.14); break;
      case 'buy': tone(988, t, 0.06, 'square', 0.12); tone(1319, t + 0.06, 0.18, 'square', 0.12); break;
      case 'warp': tone(300, t, 0.3, 'sine', 0.2, 1200); break;
      case 'save': arp(t, ['E5', 'A5', 'E6'], 0.07, 'triangle', 0.2); break;
    }
  };
  S.music = function (name) {
    S.want = name;
    if (!S.ctx || S.cur === name) return;
    S.cur = name; S.track = TRACKS[name] ? parse(TRACKS[name]) : null; S.step = 0; S.nextT = S.ctx.currentTime + 0.12;
  };
  function tick() {
    if (!S.ctx || !S.track) return;
    const tr = S.track, spb = 60 / tr.bpm / 2;
    if (S.nextT < S.ctx.currentTime - 0.5) S.nextT = S.ctx.currentTime + 0.05;
    while (S.nextT < S.ctx.currentTime + 0.3) {
      if (!S.muted) {
        for (const v of tr.voices) { const e = v.ev[S.step % v.len]; if (e && e.m) tone(freq(e.m), S.nextT, e.l * spb * 0.92, v.wave, v.vol, null, S.mg); }
        if (tr.hat && S.step % 2 === 1) noise(S.nextT, 0.03, 0.06, S.mg, 6000);
      }
      S.step++; S.nextT += spb;
    }
  }
  return S;
})();
