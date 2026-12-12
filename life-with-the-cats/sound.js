// Sound, all made in the browser with no audio files: cat and dog sounds, muffled voices, a phone ding,
// a quiet background for each place, and a few notes of music that speed up when the day gets tight.
// Every call is safe to make before the first click and when sound is off.
let ac = null, out = null, mus = null, fx = null, nbuf = null, on = true, place = '', mood = 'calm', amb = [], eng = null, tick = 0, step = 0, nextNote = 0, chirpAt = 0;
try { on = localStorage.getItem('room.sound') !== 'off'; } catch (e) {}
// three volumes, each 0 to 1: everything, the music and background of each place, and the effects. The defaults sound as the game always has.
const VOL = { all: 0.8, music: 0.7, fx: 0.9 }; try { const v = JSON.parse(localStorage.getItem('room.vol') || 'null'); if (v) for (const k of Object.keys(VOL)) if (typeof v[k] === 'number' && v[k] >= 0 && v[k] <= 1) VOL[k] = v[k]; } catch (e) {}
const setGains = () => { if (!out) return; out.gain.value = on ? 0.6875 * VOL.all : 0; mus.gain.value = VOL.music / 0.7; fx.gain.value = VOL.fx / 0.9; };
export const vol = () => Object.assign({}, VOL);
export function setVol(k, v) { if (!(k in VOL)) return; VOL[k] = Math.max(0, Math.min(1, +v || 0)); try { localStorage.setItem('room.vol', JSON.stringify(VOL)); } catch (e) {} setGains(); }
function ctx() { if (!on) return null; try { if (!ac) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; ac = new AC(); out = ac.createGain(); mus = ac.createGain(); fx = ac.createGain(); mus.connect(out); fx.connect(out); out.connect(ac.destination); setGains(); nbuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (ac.state === 'suspended') ac.resume().catch(() => {}); return ac.state === 'running' ? ac : null; } catch (e) { return null; } }
// one note: wave, start and end pitch, length, loudness, delay, and an optional low-pass to muffle it
function tone(type, f0, f1, dur, vol, at = 0, lp = 0, dest = fx) { const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.03, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); let n = o; if (lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; o.connect(f); n = f; } n.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.05); }
function hiss(type, freq, q, dur, vol, at = 0, f1 = 0) { const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nbuf; s.loop = true; f.type = type; f.frequency.setValueAtTime(freq, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur); f.Q.value = q;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.04, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); g.connect(fx); s.start(t, Math.random()); s.stop(t + dur + 0.05); return g; }
const rnd = (a, b) => a + Math.random() * (b - a);
function mumble(base, n, at = 0) { for (let i = 0; i < n; i++) { const f = base * rnd(0.85, 1.25); tone('sawtooth', f, f * rnd(0.85, 1.1), rnd(0.07, 0.13), 0.09, at + i * rnd(0.12, 0.16), 380); } }
const SFX = {
  meow: () => { const p = rnd(0.9, 1.15); tone('sawtooth', 520 * p, 820 * p, 0.16, 0.07, 0, 1500); tone('sawtooth', 820 * p, 480 * p, 0.32, 0.07, 0.15, 1300); },
  purr: () => { for (let i = 0; i < 22; i++) hiss('lowpass', 160, 1, 0.045, 0.16, i * 0.055); },
  hiss: () => hiss('highpass', 3200, 0.7, 0.5, 0.08),
  bark: () => { for (const at of [0, 0.22]) { tone('square', 240, 110, 0.13, 0.11, at, 900); hiss('lowpass', 900, 1, 0.1, 0.12, at); } },
  woof: () => { tone('square', 200, 120, 0.12, 0.06, 0, 600); },
  him: () => mumble(115, 6), her: () => mumble(215, 5), talk: () => { mumble(115, 5); mumble(215, 4, 0.9); }, npc: () => { mumble(170, 5); mumble(215, 3, 0.85); },
  ding: () => { tone('sine', 1320, 1320, 0.14, 0.09); tone('sine', 1760, 1760, 0.3, 0.09, 0.12); }, tap: () => hiss('highpass', 2500, 1, 0.03, 0.06),
  door: () => { tone('sine', 95, 50, 0.18, 0.2); hiss('lowpass', 500, 1, 0.12, 0.08); }, thud: () => { tone('sine', 70, 40, 0.25, 0.3); hiss('lowpass', 700, 1, 0.2, 0.15); },
  till: () => { tone('square', 1900, 1900, 0.06, 0.03); tone('square', 1900, 1900, 0.06, 0.03, 0.11); }, pour: () => hiss('bandpass', 700, 3, 0.9, 0.07, 0, 1700),
  good: () => { tone('sine', 660, 660, 0.12, 0.07); tone('sine', 880, 880, 0.2, 0.07, 0.1); }, bad: () => tone('sawtooth', 210, 120, 0.3, 0.06, 0, 700),
  water: () => hiss('bandpass', 1500, 2, 0.7, 0.05, 0, 900), page: () => hiss('highpass', 1800, 1, 0.12, 0.04) };
export function sfx(name) { try { if (ctx() && SFX[name]) SFX[name](); } catch (e) {} }
function stopAmb() { for (const n of amb) { try { n.stop(); } catch (e) {} try { n.disconnect(); } catch (e) {} } amb = []; if (eng) { try { eng.o.stop(); } catch (e) {} eng = null; } }
function bed(type, freq, q, vol) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nbuf; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol; s.connect(f); f.connect(g); g.connect(mus); s.start(); amb.push(s, g); }
const BEDS = { home: ['lowpass', 220, 0.5, 0.012], town: ['bandpass', 420, 0.6, 0.03], garden: ['bandpass', 900, 0.5, 0.012], grocery: ['bandpass', 120, 6, 0.05], cafe: ['bandpass', 650, 0.8, 0.04], rest: ['bandpass', 600, 0.8, 0.045], vet: ['lowpass', 250, 0.5, 0.015], work: ['lowpass', 300, 0.5, 0.02], clothes: ['lowpass', 260, 0.5, 0.012], tanmay: ['lowpass', 220, 0.5, 0.012] };
// call when she moves to another place
export function scene(p) { place = p; try { if (!ctx()) return; stopAmb(); const b = BEDS[p] || BEDS.home; bed(...b);
    if (p === 'town') { const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = 50; f.type = 'lowpass'; f.frequency.value = 240; g.gain.value = 0.03; o.connect(f); f.connect(g); g.connect(fx); o.start(); eng = { o, g }; } } catch (e) {} }
export function car(v) { try { if (eng && ac) { eng.o.frequency.setTargetAtTime(48 + Math.abs(v) * 7, ac.currentTime, 0.15); eng.g.gain.setTargetAtTime(0.025 + Math.abs(v) * 0.004, ac.currentTime, 0.2); } } catch (e) {} }
const SCALE = { calm: [262, 294, 330, 392, 440, 523], busy: [294, 330, 370, 440, 494, 587, 659], urgent: [220, 262, 294, 330, 392, 440] }, GAP = { calm: 0.95, busy: 0.5, urgent: 0.3 }, PAT = [0, 2, 4, 2, 3, 5, 4, 1, 0, 3, 2, 4];
// call a few times a second: keeps the music and the small background sounds going
export function pulse(m, hour) { mood = m; try { if (!ctx()) return; if (!amb.length) scene(place); const t = ac.currentTime;
    while (nextNote < t + 0.3) { if (nextNote < t) nextNote = t + 0.05; const sc = SCALE[mood], f = sc[PAT[step % PAT.length] % sc.length] * (step % 8 === 7 ? 0.5 : 1); if (step % 4 !== 3 || mood !== 'calm') tone('triangle', f, f, mood === 'calm' ? 0.9 : 0.4, mood === 'urgent' ? 0.05 : 0.035, nextNote - t, 1800, mus); if (mood === 'urgent' && step % 2 === 0) tone('sine', 55, 55, 0.25, 0.09, nextNote - t, 0, mus); step++; nextNote += GAP[mood]; }
    if (t > chirpAt) { chirpAt = t + rnd(1.2, 4); const day = hour >= 6 && hour < 19;
      if (place === 'town' || place === 'garden') { if (day) { const f = rnd(2400, 3600); tone('sine', f, f * 1.25, 0.07, 0.03); tone('sine', f * 1.2, f, 0.07, 0.03, 0.1); } else for (let i = 0; i < 4; i++) tone('sine', 4300, 4300, 0.03, 0.02, i * 0.07); }
      if (place === 'cafe' || place === 'rest') tone('sine', rnd(2600, 3400), 2600, 0.05, 0.025); if (place === 'grocery') tone('square', 1900, 1900, 0.05, 0.012); if (place === 'vet') tone('sine', 990, 990, 0.08, 0.02); } } catch (e) {} }
export const isOn = () => on;
export function toggle() { on = !on; try { localStorage.setItem('room.sound', on ? 'on' : 'off'); } catch (e) {} if (!on) { try { stopAmb(); setGains(); } catch (e) {} } else { try { setGains(); if (ctx()) scene(place); } catch (e) {} } return on; }
export const _test = { SFX, ctx, raw: () => ac };
