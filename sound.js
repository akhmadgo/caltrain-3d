// Platform sound, synthesised with Web Audio. Nothing is created until enable() is called from a click.
(() => {
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), VOICES = 3;
  const make = (ctx, out = ctx.destination) => {
    const G = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
    const F = (type, f, q, to) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
    const O = (type, f, to) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(); return o; };
    const glide = (p, v, t = .12) => p.setTargetAtTime(v, ctx.currentTime, t);

    // out through a limiter, then a soft ceiling that cannot pass 0.9
    const ceil = ctx.createWaveShaper(), curve = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1; curve[i] = .9 * Math.tanh(x / .9 * 1.05); } ceil.curve = curve; ceil.connect(out);
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -14; lim.knee.value = 8; lim.ratio.value = 20; lim.attack.value = .003; lim.release.value = .25; lim.connect(ceil);
    const master = G(.62, lim);

    // looped noise, cross-faded at the seam
    const noise = (sec, kind) => {
      const sr = ctx.sampleRate, n = sec * sr | 0, x = sr * .4 | 0, b = ctx.createBuffer(2, n, sr);
      for (let c = 0; c < 2; c++) { const d = new Float32Array(n + x); let a = 0, p = [0, 0, 0], pk = 0;
        for (let i = 0; i < n + x; i++) { const w = Math.random() * 2 - 1; if (kind === 'brown') d[i] = a = a * .995 + w * .1; else { p[0] = .99765 * p[0] + w * .099; p[1] = .963 * p[1] + w * .2965; p[2] = .57 * p[2] + w * 1.0527; d[i] = p[0] + p[1] + p[2] + w * .1848; } pk = Math.max(pk, Math.abs(d[i])); }
        const o = b.getChannelData(c); for (let i = 0; i < n; i++) { const f = i < x ? i / x : 1; o[i] = (d[i] * Math.sqrt(f) + (i < x ? d[n + i] * Math.sqrt(1 - f) : 0)) / pk; } }
      return b;
    };
    const pink = noise(5, 'pink'), brown = noise(7, 'brown'), loop = (b, to, rate = 1) => { const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(0, Math.random() * b.duration); return s; };

    // outdoors: distant roads, moving air, crickets after dark
    const air = G(.045, master), town = G(.08, master); loop(pink, F('lowpass', 520, .3, air)); loop(brown, F('lowpass', 210, .3, town), .8);
    O('sine', .07, G(.016, air.gain)); O('sine', .113, G(.01, air.gain));
    const night = G(0, master), chirp = G(0, night); O('sine', 4350, chirp); O('sine', 4410, chirp); { const trill = G(.5, chirp.gain); O('square', 17, trill); const burst = G(.5, trill.gain); O('square', .9, burst); }

    // one voice per nearby train
    const voices = Array.from({ length: VOICES }, () => {
      const bus = G(0, master), tone = F('lowpass', 9000, .3, bus), rg = G(0, tone), rf = F('lowpass', 90, .6, rg), wg = G(0, tone), wf = F('bandpass', 700, .5, wg), hg = G(0, tone), hf = F('lowpass', 900, .8, hg), sg = G(0, tone);
      loop(brown, rf); loop(pink, wf, .9);
      const clack = G(.0, rg.gain), ck = O('sine', 2, clack); // weight passing over the track
      const hum = [O('triangle', 60, hf), O('sawtooth', 90, G(.16, hf)), O('sine', 120, G(.4, hf))];
      const sq = F('bandpass', 2750, 45, G(1.6, sg)); loop(pink, sq); const s1 = O('sine', 2710, G(.05, sg)), s2 = O('sine', 3390, G(.022, sg)); const wob = G(26, s1.frequency); O('sine', 5.3, wob); wob.connect(s2.frequency);
      return { id: null, bus, tone, rg, rf, wg, wf, hg, hf, sg, hum, ck, clack, v: 0, acc: 0 };
    });

    const ping = (f, t, len, level, to) => { const g = G(0, to); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + .012); g.gain.exponentialRampToValueAtTime(1e-4, t + len);
      for (const [m, a] of [[1, 1], [2, .28], [3.01, .08]]) { const o = ctx.createOscillator(); o.frequency.value = f * m; o.connect(G(a, g)); o.start(t); o.stop(t + len + .05); } };
    const chime = near => { const t = ctx.currentTime + .7, g = G(.34 * near, master); ping(784, t, 1.1, .5, g); ping(659, t + .42, 1.1, .5, g); ping(523, t + .84, 1.7, .5, g);
      const h = G(0, g), s = loop(pink, F('highpass', 1500, .4, h)); h.gain.setValueAtTime(0, t + 1.2); h.gain.linearRampToValueAtTime(.4, t + 1.3); h.gain.exponentialRampToValueAtTime(1e-4, t + 2.5); s.stop(t + 2.6); }; // doors slide
    const horn = near => { const g = G(.3 * near, master), f = F('lowpass', 1500, .5, g), wet = G(.22, g), dl = ctx.createDelay(1); dl.delayTime.value = .33; const back = G(.35, dl); dl.connect(back); dl.connect(wet); f.connect(dl); const t0 = ctx.currentTime + .05;
      for (const [at, len] of [[0, 1.25], [1.6, .8]]) for (const hz of [311, 370]) { const e = G(0, f), t = t0 + at; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(.3, t + .09); e.gain.setValueAtTime(.3, t + len); e.gain.linearRampToValueAtTime(0, t + len + .16);
        for (const d of [-3, 3]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.detune.value = d; o.frequency.setValueAtTime(hz * .97, t); o.frequency.linearRampToValueAtTime(hz, t + .12); o.connect(e); o.start(t); o.stop(t + len + .2); } }
      setTimeout(() => g.disconnect(), 8000); };

    const seen = new Map(); let last = -1, lastHorn = -1e9, lastChime = -1e9;
    let rung = 0; const update = ({ bell = null, night: nf = 0, trains = [], atPlatform = false }) => {
      const now = ctx.currentTime, dt = now - last; if (dt < .05) return; last = now;
      if (bell !== null && bell < 700 && now - rung > .3) { rung = now; const g = G(.16 / (1 + (bell / 45) ** 1.5), master); ping(1180, now + .01, .42, .6, g); ping(1570, now + .01, .25, .25, g); setTimeout(() => g.disconnect(), 900); }
      glide(night.gain, .012 * nf, .8); glide(town.gain, .08 - .03 * nf, 1);
      const near = trains.filter(t => t.distance < 900).sort((a, b) => a.distance - b.distance).slice(0, VOICES);
      for (const v of voices) if (v.id !== null && !near.some(t => t.id === v.id)) { v.id = null; glide(v.bus.gain, 0, .3); }
      for (const t of near) {
        let v = voices.find(v => v.id === t.id); const s = cl(t.stopped ? 0 : t.speed || 0, 0, 40), was = seen.get(t.id);
        if (!v) { v = voices.find(v => v.id === null); v.id = t.id; v.v = s; v.acc = 0; }
        const a = cl((s - v.v) / Math.max(dt, .02), -3, 3); v.acc += (a - v.acc) * cl(dt * 4); v.v = s;
        const k = s / 35, d = t.distance, close = 1 / (1 + (d / 38) ** 1.6), braking = cl(-v.acc / .5), pull = cl(v.acc / .5);
        glide(v.bus.gain, close * cl((900 - d) / 200)); glide(v.tone.frequency, 700 + 9000 * Math.exp(-d / 140));
        glide(v.rg.gain, .95 * cl(k * 1.5) ** .8); glide(v.rf.frequency, 75 + 190 * k); glide(v.clack.gain, .16 * k); glide(v.ck.frequency, .4 + s / 12.5);
        glide(v.wg.gain, .75 * k ** 1.3); glide(v.wf.frequency, 450 + 1100 * k);
        const f = 48 + s * 17; glide(v.hum[0].frequency, f); glide(v.hum[1].frequency, f * 2.02); glide(v.hum[2].frequency, s < .3 ? 120 : f * 3.5); glide(v.hf.frequency, 350 + 1300 * k + 500 * pull);
        glide(v.hg.gain, .025 + (s > .3 ? .05 + .1 * pull + .05 * braking : 0)); // the last .025 is the parked train's fans and converters
        glide(v.sg.gain, s > .25 && s < 7 ? .3 * braking * Math.sin(Math.PI * cl(s / 7)) ** .7 * cl(s / 1.5) : 0, .1);
        if (was) {
          if (t.stopped && !was.stopped && d < 130 && now - lastChime > 4) { lastChime = now; chime(cl(1.15 - d / 150, .25)); }
          if (atPlatform && !was.horn && !t.stopped && s > 6 && d < was.d && d < 480 && d > 160 && now - lastHorn > 25) { lastHorn = now; was.horn = true; horn(cl(1.2 - d / 600, .3)); }
        }
        seen.set(t.id, { stopped: !!t.stopped, d, horn: was ? was.horn : false });
      }
      for (const id of seen.keys()) if (!near.some(t => t.id === id)) seen.delete(id); // out of earshot: may sound its horn on the next approach
    };
    return { update, master };
  };

  let ctx = null, eng = null, timer = 0;
  window.Sound = {
    enabled: false, make,
    enable() {
      const S = this, AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false; clearTimeout(timer);
      if (navigator.audioSession) navigator.audioSession.type = 'playback'; // or an iPhone on silent plays nothing
      if (!ctx) { ctx = new AC({ latencyHint: 'playback' }); eng = make(ctx); eng.master.gain.value = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) ctx.suspend(); else if (S.enabled) ctx.resume(); }); addEventListener('pointerup', () => { if (S.enabled && ctx.state !== 'running') ctx.resume(); }); } // a call or a locked screen pauses sound until the next touch
      ctx.resume(); eng.master.gain.cancelScheduledValues(ctx.currentTime); eng.master.gain.setTargetAtTime(.62, ctx.currentTime, .4); return S.enabled = true;
    },
    disable() { this.enabled = false; if (navigator.audioSession) navigator.audioSession.type = 'auto'; if (!ctx) return; eng.master.gain.cancelScheduledValues(ctx.currentTime); eng.master.gain.setTargetAtTime(0, ctx.currentTime, .08); timer = setTimeout(() => ctx.suspend(), 500); },
    update(state) { if (this.enabled && ctx.state === 'running') eng.update(state); },
  };
})();
