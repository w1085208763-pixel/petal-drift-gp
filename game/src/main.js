// Entry point: wires the menu card to the race, runs the frame loop,
// handles pause/restart/results, and provides deterministic ?shot=N
// scenes used to capture the entry screenshots from the real game.
(function () {
  var R = KR.race;
  var overlay = document.getElementById("overlay");
  var title = document.getElementById("overlay-title");
  var sub = document.getElementById("overlay-sub");
  var stats = document.getElementById("overlay-stats");
  var startBtn = document.getElementById("start-btn");
  var hint = document.getElementById("overlay-hint");
  var trackBtns = Array.prototype.slice.call(document.querySelectorAll(".track-btn"));
  var selectedTrack = 0;
  var lastTs = 0;

  KR.renderInit(document.getElementById("game"));
  KR.bindTouchControls();
  window.addEventListener("resize", KR.resize);

  function selectTrack(i, silent) {
    selectedTrack = i;
    trackBtns.forEach(function (btn, j) {
      btn.classList.toggle("active", j === i);
      btn.setAttribute("aria-pressed", j === i ? "true" : "false");
    });
    R.setup(KR.TRACKS[i]);
    R.state = "menu";
    if (!silent) KR.audio.click();
  }
  trackBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      KR.audio.unlock();
      selectTrack(Number(btn.dataset.track));
    });
  });

  function showMenu() {
    title.textContent = "PETAL DRIFT GP";
    sub.textContent = "Eight racers, rainbow item crates and corners made for drifting. Cross the line first — the acorns have other plans.";
    stats.hidden = true;
    startBtn.innerHTML = "🏁&ensp;Start race";
    hint.innerHTML = "Press <kbd>Enter</kbd> to race · <kbd>1</kbd><kbd>2</kbd> pick a circuit";
    overlay.hidden = false;
  }
  function startRace() {
    KR.audio.unlock();
    R.setup(KR.TRACKS[selectedTrack]);
    overlay.hidden = true;
    R.startCountdown();
  }
  startBtn.addEventListener("click", startRace);

  R.onPlayerFinish = function () {
    var place = R.player.place;
    var trophy = place === 1 ? "🏆" : place === 2 ? "🥈" : place === 3 ? "🥉" : "🏁";
    title.textContent = place === 1 ? "YOU WIN!" : KR.ordinal(place) + " place";
    sub.textContent = R.track.def.name + " · your time " + KR.fmtTime(R.player.finishTime) +
      (R.player.bestLap ? " · best lap " + KR.fmtTime(R.player.bestLap) : "");
    var rows = R.standings.map(function (r, i) {
      var time = r.finished ? KR.fmtTime(r.finishTime) : "racing…";
      return "<tr" + (r.isPlayer ? " class=\"me\"" : "") + "><td>" + KR.ordinal(i + 1) +
        "</td><td><span class=\"dot\" style=\"background:" + r.def.kart + "\"></span>" +
        r.def.name + (r.isPlayer ? " (you)" : "") + "</td><td class=\"time\">" + time + "</td></tr>";
    }).join("");
    stats.innerHTML = "<span class=\"trophy\">" + trophy + "</span><table>" + rows + "</table>";
    stats.hidden = false;
    startBtn.innerHTML = "↻&ensp;Race again";
    hint.innerHTML = "Press <kbd>Enter</kbd> to race again · <kbd>1</kbd><kbd>2</kbd> switch circuit";
    // Let the confetti and the finish-line moment breathe first.
    setTimeout(function () { overlay.hidden = false; }, 1600);
  };

  KR.input.onItem = function () {
    if (R.state === "racing") R.useItem(R.player);
    else if (R.state === "menu" || R.state === "finished") {
      if (!overlay.hidden) startRace();
    }
  };
  KR.input.onPause = function () {
    if (R.state === "racing" || R.state === "countdown") {
      R.prevState = R.state;
      R.state = "paused";
      title.textContent = "Paused";
      sub.textContent = R.track.def.name + " · lap " + Math.min(R.player.lap, 3) + "/3 · " +
        KR.ordinal(R.player.place) + " of 8";
      stats.hidden = true;
      startBtn.innerHTML = "▶&ensp;Resume";
      hint.innerHTML = "Press <kbd>P</kbd> to resume · <kbd>R</kbd> to restart";
      overlay.hidden = false;
      KR.audio.engineOff();
    } else if (R.state === "paused") {
      resume();
    }
  };
  function resume() {
    R.state = R.prevState || "racing";
    overlay.hidden = true;
  }
  var baseStart = startRace;
  startBtn.addEventListener("click", function () {
    if (R.state === "paused") resume();
  });
  void baseStart;
  KR.input.onRestart = function () {
    if (R.state !== "menu") startRace();
  };
  KR.input.onMute = function () {
    KR.audio.setMuted(!KR.muted);
    toast(KR.muted ? "🔇 Sound off" : "🔊 Sound on");
  };
  KR.input.onAny = function () { KR.audio.unlock(); };

  var toastEl = document.getElementById("toast");
  var toastTimer = 0;
  function toast(text) {
    toastEl.textContent = text;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.hidden = true; }, 1600);
  }

  window.addEventListener("keydown", function (e) {
    if (e.code === "Digit1" && R.state === "menu") selectTrack(0);
    if (e.code === "Digit2" && R.state === "menu") selectTrack(1);
  });

  // ---- screenshot scenes (?shot=1..4) ------------------------------------
  // Each scene drives the real simulation into a photogenic moment:
  // grid start, mid-pack item chaos, sunset drift, finish-line win.
  function shotScene(n) {
    overlay.hidden = true;
    if (n === 1) {
      selectTrack(0, true);
      R.setup(KR.TRACKS[0]);
      R.state = "countdown";
      R.countdown = 2.4; R.countStep = 3;
      R.racers.forEach(function (r) { r.speed = 0; });
    } else if (n === 2) {
      selectTrack(0, true);
      R.setup(KR.TRACKS[0]);
      R.state = "racing";
      R.time = 38.4;
      var base = (90 + 52 * 5 - 20) * 200;
      R.player.total = base; R.player.offset = -0.25;
      R.player.speed = KR.CONFIG.maxSpeed * 0.96;
      R.player.boostT = 1.6; R.player.item = "acorn"; R.player.lap = 2;
      R.player.lapStart = 4;
      var gaps = [3800, 2700, 1750, -1900, -2900, -4100, -5600];
      var offs = [0.5, -0.55, 0.3, 0.62, -0.6, 0.15, -0.35];
      R.racers.slice(1).forEach(function (r, i) {
        r.total = base + gaps[i]; r.offset = offs[i]; r.lane = offs[i];
        r.speed = KR.CONFIG.maxSpeed * 0.94; r.lap = 2;
      });
      R.bananas.push({ total: base + 5200, offset: 0.1, owner: 3, life: 30 });
      R.acorns.push({ total: base + 1350, offset: 0.05, target: 3, owner: 0, life: 5 });
      R.say("Lap 2 / 3", 2);
    } else if (n === 3) {
      selectTrack(1, true);
      R.setup(KR.TRACKS[1]);
      R.state = "racing";
      R.time = 71.2;
      var base3 = R.track.length * 0.58;
      R.player.total = base3; R.player.offset = 0.34;
      R.player.speed = KR.CONFIG.maxSpeed * 0.9;
      R.player.drifting = true; R.player.driftDir = -1;
      R.player.driftCharge = 1.3; R.player.steerVis = -0.9; R.player.lean = -0.8;
      R.player.item = "chili"; R.player.lap = 3; R.player.lapStart = 30;
      var gaps3 = [3300, 2100, -2000, -3100, -4400, -6000, -8000];
      var offs3 = [-0.4, 0.55, -0.62, 0.3, -0.2, 0.6, -0.5];
      R.racers.slice(1).forEach(function (r, i) {
        r.total = base3 + gaps3[i]; r.offset = offs3[i]; r.lane = offs3[i];
        r.speed = KR.CONFIG.maxSpeed * 0.92; r.lap = 3;
      });
      R.say("FINAL LAP!", 2.4);
    } else {
      selectTrack(0, true);
      R.setup(KR.TRACKS[0]);
      R.state = "racing";
      R.time = 96.8;
      var finish = KR.CONFIG.totalLaps * R.track.length;
      R.player.total = finish - 1500; R.player.offset = 0.05;
      R.player.speed = KR.CONFIG.boostSpeed * 0.94;
      R.player.boostT = 2; R.player.lap = 3; R.player.lapStart = 62;
      R.player.bestLap = 31.4;
      var gaps4 = [-1950, -3200, -4700, -6500, -8600, -11000, -13800];
      var offs4 = [-0.5, 0.45, -0.25, 0.6, -0.6, 0.2, -0.4];
      R.racers.slice(1).forEach(function (r, i) {
        r.total = R.player.total + gaps4[i]; r.offset = offs4[i]; r.lane = offs4[i];
        r.speed = KR.CONFIG.maxSpeed * 0.93; r.lap = 3;
      });
      R.say("GO FOR THE WIN!", 2.2);
    }
    R.refreshPlaces();
    // Settle places and pre-roll particles so the still feels alive.
    for (var i = 0; i < 26; i++) {
      if (R.player.drifting) KR.fx.driftSparks(R.player.driftCharge);
      KR.fx.update(1 / 30);
    }
  }

  var shotParam = /[?&]shot=(\d)/.exec(window.location.search);
  selectTrack(0, true);
  showMenu();
  if (shotParam) shotScene(Number(shotParam[1]));

  function frame(ts) {
    requestAnimationFrame(frame);
    if (!lastTs) lastTs = ts;
    var dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    if (shotParam) {
      // Hold the composed moment: render and HUD only, tiny idle motion.
      R.time += dt * 0.25;
      KR.render(dt * 0.25);
      KR.drawHUD();
      return;
    }
    R.update(dt);
    KR.render(dt);
    KR.drawHUD();
  }
  requestAnimationFrame(frame);
})();
