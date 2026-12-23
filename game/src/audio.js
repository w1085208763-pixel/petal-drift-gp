// Synthesised sound: engine hum that tracks speed, countdown beeps,
// item jingles, drift screech, boost whoosh and a little finish fanfare.
// WebAudio only — no audio files, nothing fetched.
(function () {
  var ctx = null, master = null, engine = null, engineGain = null;
  var driftNode = null, driftGain = null;
  KR.muted = false;

  function ensure() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return true; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = KR.muted ? 0 : 0.5;
    master.connect(ctx.destination);
    // Engine: two detuned saws through a lowpass, pitch set per frame.
    engine = ctx.createOscillator();
    engine.type = "sawtooth";
    var sub = ctx.createOscillator();
    sub.type = "square";
    var filter = ctx.createBiquadFilter();
    filter.type = "lowpass"; filter.frequency.value = 900; filter.Q.value = 2;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engine.connect(filter); sub.connect(filter);
    filter.connect(engineGain); engineGain.connect(master);
    engine.start(); sub.start();
    engine._sub = sub; engine._filter = filter;
    // Drift screech: filtered noise, gain opened while sliding.
    var len = ctx.sampleRate;
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    driftNode = ctx.createBufferSource();
    driftNode.buffer = buf; driftNode.loop = true;
    var bp = ctx.createBiquadFilter();
    bp.type = "bandpass"; bp.frequency.value = 1400; bp.Q.value = 6;
    driftGain = ctx.createGain(); driftGain.gain.value = 0;
    driftNode.connect(bp); bp.connect(driftGain); driftGain.connect(master);
    driftNode.start();
    return true;
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!ensure()) return;
    var t0 = ctx.currentTime + (delay || 0);
    var osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(vol || 0.22, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g); g.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }
  function noise(dur, vol, freqFrom, freqTo) {
    if (!ensure()) return;
    var t0 = ctx.currentTime;
    var len = Math.floor(ctx.sampleRate * dur);
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ctx.createBufferSource(); src.buffer = buf;
    var f = ctx.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 1.1;
    f.frequency.setValueAtTime(freqFrom, t0);
    f.frequency.exponentialRampToValueAtTime(freqTo, t0 + dur);
    var g = ctx.createGain(); g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0);
  }

  KR.audio = {
    unlock: function () { ensure(); },
    setMuted: function (m) {
      KR.muted = m;
      if (master) master.gain.value = m ? 0 : 0.5;
    },
    engine: function (speedRatio, boosting, drifting) {
      if (!ctx || !engine) return;
      var t = ctx.currentTime;
      var base = 55 + speedRatio * 165 + (boosting ? 38 : 0);
      engine.frequency.setTargetAtTime(base, t, 0.05);
      engine._sub.frequency.setTargetAtTime(base * 0.5 + 2, t, 0.05);
      engine._filter.frequency.setTargetAtTime(500 + speedRatio * 1600, t, 0.08);
      engineGain.gain.setTargetAtTime(0.035 + speedRatio * 0.05, t, 0.1);
      driftGain.gain.setTargetAtTime(drifting ? 0.05 : 0, t, 0.06);
    },
    engineOff: function () {
      if (!ctx || !engine) return;
      engineGain.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
      driftGain.gain.setTargetAtTime(0, ctx.currentTime, 0.1);
    },
    countBeep: function (go) {
      tone(go ? 880 : 440, go ? 0.55 : 0.22, "square", 0.16);
      if (go) tone(1320, 0.5, "sine", 0.14, null, 0.02);
    },
    pickup: function () {
      tone(784, 0.12, "triangle", 0.2);
      tone(1047, 0.14, "triangle", 0.2, null, 0.09);
      tone(1568, 0.22, "triangle", 0.18, null, 0.18);
    },
    boost: function () { noise(0.7, 0.32, 500, 2600); tone(300, 0.6, "sawtooth", 0.06, 900); },
    throwItem: function () { tone(600, 0.3, "sine", 0.16, 1400); },
    spin: function () { tone(900, 0.7, "square", 0.12, 180); noise(0.4, 0.16, 1800, 500); },
    bump: function () { tone(120, 0.18, "sine", 0.3, 60); noise(0.15, 0.2, 400, 160); },
    shieldPop: function () { tone(1200, 0.25, "sine", 0.18, 2400); },
    lap: function () {
      tone(659, 0.16, "triangle", 0.2);
      tone(880, 0.16, "triangle", 0.2, null, 0.13);
      tone(1109, 0.3, "triangle", 0.2, null, 0.26);
    },
    fanfare: function () {
      var notes = [523, 659, 784, 1047, 784, 1047];
      notes.forEach(function (f, i) {
        tone(f, 0.34, "triangle", 0.22, null, i * 0.16);
        tone(f / 2, 0.34, "sine", 0.12, null, i * 0.16);
      });
    },
    click: function () { tone(700, 0.07, "triangle", 0.14); }
  };
})();
