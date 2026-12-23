// Race simulation: grid start, countdown, player physics with drifting,
// seven AI rivals with rubber-banding and item use, item boxes, hazards,
// homing acorns, lap/position accounting and the finish.
(function () {
  var C = KR.CONFIG;
  var R = KR.race = {
    state: "menu",           // menu | countdown | racing | paused | finished
    track: null,
    racers: [],
    bananas: [],
    acorns: [],
    time: 0,
    countdown: 0,
    message: "",
    messageT: 0,
    shake: 0,
    demoZ: 0
  };

  function makeRacer(i, gridSlot) {
    return {
      idx: i,
      def: KR.RACERS[i],
      isPlayer: i === 0,
      total: -gridSlot * 620,          // staggered grid behind the line
      offset: (gridSlot % 2 === 0 ? -0.45 : 0.45),
      speed: 0,
      lap: 1,
      item: null,
      itemRollT: 0,
      boostT: 0, spinT: 0, starT: 0, shield: false,
      finished: false, finishTime: 0,
      place: gridSlot + 1,
      lane: (gridSlot % 2 === 0 ? -0.45 : 0.45),
      phase: Math.random() * Math.PI * 2,
      itemTimer: 4 + Math.random() * 7,
      steerVis: 0, driftCharge: 0, drifting: false, offroad: false,
      bestLap: 0, lapStart: 0
    };
  }

  R.setup = function (trackDef) {
    R.track = KR.buildTrack(trackDef);
    R.racers = [];
    // Player starts at the back of the grid for a proper comeback race.
    var order = [1, 2, 3, 4, 5, 6, 7, 0];
    order.forEach(function (racerIdx, slot) {
      R.racers[racerIdx] = makeRacer(racerIdx, slot);
    });
    R.bananas = [];
    R.acorns = [];
    R.time = 0;
    R.message = "";
    R.messageT = 0;
    R.shake = 0;
    R.player = R.racers[0];
    updatePlaces();
  };

  R.startCountdown = function () {
    R.state = "countdown";
    R.countdown = 3.6;
    R.countStep = 4;
  };

  function segmentAt(total) {
    return KR.findSegment(R.track, ((total % R.track.length) + R.track.length) % R.track.length);
  }
  R.segmentAt = segmentAt;

  function updatePlaces() {
    var sorted = R.racers.slice().sort(function (a, b) {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.total - a.total;
    });
    sorted.forEach(function (r, i) { r.place = i + 1; });
    R.standings = sorted;
  }

  function say(text, dur) {
    R.message = text;
    R.messageT = dur || 2.2;
  }
  R.say = say;
  R.refreshPlaces = updatePlaces;

  // Weighted item draw: leaders defend, tail-enders get comebacks.
  function drawItem(place) {
    var table;
    if (place <= 2) table = ["banana", "banana", "shield", "chili", "acorn"];
    else if (place <= 5) table = ["chili", "acorn", "banana", "shield", "chili"];
    else table = ["chili", "comet", "acorn", "chili", "comet"];
    return table[Math.floor(Math.random() * table.length)];
  }

  function spinOut(r, byStar) {
    if (r.spinT > 0 || r.finished) return;
    if (r.shield && !byStar) {
      r.shield = false;
      if (r.isPlayer) { KR.audio.shieldPop(); say("Bubble Shield popped!", 1.6); }
      return;
    }
    if (r.starT > 0 && !byStar) return;
    r.spinT = 1.15;
    r.boostT = 0;
    if (r.isPlayer) {
      KR.audio.spin();
      R.shake = 0.55;
      say("Spun out!", 1.6);
    }
  }
  R.spinOut = spinOut;

  R.useItem = function (r) {
    if (!r.item || R.state !== "racing" || r.spinT > 0) return;
    var item = r.item;
    r.item = null;
    if (item === "chili") {
      r.boostT = Math.max(r.boostT, 2.4);
      if (r.isPlayer) KR.audio.boost();
    } else if (item === "comet") {
      r.starT = 4.2;
      r.boostT = Math.max(r.boostT, 4.2);
      if (r.isPlayer) { KR.audio.boost(); say("COMET STAR!", 1.8); }
    } else if (item === "shield") {
      r.shield = true;
      if (r.isPlayer) KR.audio.shieldPop();
    } else if (item === "banana") {
      R.bananas.push({ total: r.total - 500, offset: r.offset, owner: r.idx, life: 45 });
      if (r.isPlayer) KR.audio.throwItem();
    } else if (item === "acorn") {
      // Target the nearest racer ahead of the thrower.
      var target = null, best = 1e12;
      R.racers.forEach(function (o) {
        if (o === r || o.finished) return;
        var gap = o.total - r.total;
        if (gap > 200 && gap < best) { best = gap; target = o; }
      });
      R.acorns.push({
        total: r.total + 600, offset: r.offset,
        target: target ? target.idx : -1, owner: r.idx, life: 6
      });
      if (r.isPlayer) KR.audio.throwItem();
    }
  };

  function pickupCheck(r) {
    if (r.item || r.itemRollT > 0) return;
    var seg = segmentAt(r.total);
    for (var i = 0; i < seg.items.length; i++) {
      var box = seg.items[i];
      if (box.taken > 0) continue;
      if (Math.abs(r.offset - box.offset) < 0.34) {
        box.taken = 6;               // respawn after 6 seconds
        r.itemRollT = 0.85;          // roulette spin before it settles
        r.pendingItem = drawItem(r.place);
        if (r.isPlayer) KR.audio.pickup();
        return;
      }
    }
  }

  function hazardCheck(r) {
    for (var i = R.bananas.length - 1; i >= 0; i--) {
      var b = R.bananas[i];
      if (Math.abs(b.total - r.total) < 260 && Math.abs(b.offset - r.offset) < 0.3) {
        R.bananas.splice(i, 1);
        spinOut(r, false);
        return;
      }
    }
  }

  function updatePlayer(dt) {
    var p = R.player;
    var seg = segmentAt(p.total);
    var speedRatio = p.speed / C.maxSpeed;
    var steerInput = (KR.input.right ? 1 : 0) - (KR.input.left ? 1 : 0) + KR.input.dragSteer;
    steerInput = KR.clamp(steerInput, -1, 1);
    p.steerVis = KR.lerp(p.steerVis, steerInput, Math.min(1, dt * 9));

    var dx = dt * 2.35 * Math.min(1, speedRatio + 0.12);
    var startX = p.offset;
    p.offset += dx * steerInput;
    // Centrifugal push on bends; drifting grips through it.
    var grip = p.drifting ? 0.45 : 1;
    p.offset -= dx * speedRatio * seg.curve * C.centrifugal * grip;

    // Drift: hold Shift/C while steering at speed to charge a boost.
    var wantDrift = KR.input.drift && Math.abs(steerInput) > 0.25 && p.speed > C.maxSpeed * 0.42;
    if (wantDrift && p.spinT <= 0) {
      if (!p.drifting) { p.drifting = true; p.driftCharge = 0; p.driftDir = Math.sign(steerInput); }
      p.driftCharge = Math.min(1.6, p.driftCharge + dt);
      p.offset += dx * p.driftDir * 0.55;
      if (KR.fx) KR.fx.driftSparks(p.driftCharge);
    } else if (p.drifting) {
      p.drifting = false;
      if (p.driftCharge > 0.55) {
        p.boostT = Math.max(p.boostT, 0.7 + p.driftCharge * 0.9);
        KR.audio.boost();
        say(p.driftCharge > 1.15 ? "MEGA DRIFT BOOST!" : "Drift boost!", 1.4);
      }
      p.driftCharge = 0;
    }

    p.offroad = Math.abs(p.offset) > 1.02;
    var topSpeed = p.boostT > 0 ? C.boostSpeed : C.maxSpeed;
    if (p.spinT > 0) {
      p.speed = Math.max(0, p.speed - 7000 * dt);
    } else if (KR.input.up) {
      p.speed += C.accel * dt * (p.boostT > 0 ? 1.5 : 1);
    } else if (KR.input.down) {
      p.speed += C.braking * dt;
    } else {
      p.speed += C.decel * dt;
    }
    if (p.offroad && p.speed > C.offRoadLimit && p.boostT <= 0) {
      p.speed += C.offRoadDecel * dt;
      if (KR.fx && p.speed > 1200) KR.fx.dust();
    }
    p.speed = KR.clamp(p.speed, 0, topSpeed);
    p.offset = KR.clamp(p.offset, -2.6, 2.6);
    if (Math.abs(p.offset) >= 2.6) p.speed *= (1 - 0.6 * dt);

    // Boost pads painted on corner exits.
    if (seg.pad && Math.abs(p.offset) < 0.75 && p.boostT < 0.4) {
      p.boostT = 1.1;
      KR.audio.boost();
    }
    p.total += p.speed * dt;
    p.lean = p.steerVis * 0.8 + (p.drifting ? p.driftDir * 0.7 : 0);
    if (startX !== p.offset && KR.fx && p.speed > C.maxSpeed * 0.7 && !p.drifting) {
      // faint speed streaks handled by renderer
    }
    KR.audio.engine(p.speed / C.boostSpeed, p.boostT > 0, p.drifting);
  }

  function updateAI(r, dt) {
    var seg = segmentAt(r.total);
    var curveLoad = Math.abs(seg.curve);
    var target = C.maxSpeed * 0.885 * r.def.skill;
    target *= 1 - Math.min(0.4, curveLoad * 0.06 * (1.3 - r.def.brave));
    // Rubber-banding keeps the pack honest but beatable.
    var gap = r.total - R.player.total;
    if (gap > 9000) target *= 0.94;
    else if (gap < -9000) target *= 1.045;
    if (r.boostT > 0) target = C.boostSpeed * 0.97;
    if (r.spinT > 0) target = 0;
    var rate = r.speed < target ? 3400 : 6200;
    r.speed += KR.clamp(target - r.speed, -rate * dt, rate * dt);
    r.speed = Math.max(0, r.speed);

    // Steering: wander between lanes, lean into bends, dodge bananas.
    r.phase += dt * 0.35;
    var wantLane = Math.sin(r.phase + r.idx * 1.7) * 0.55;
    for (var i = 0; i < R.bananas.length; i++) {
      var b = R.bananas[i];
      var ahead = b.total - r.total;
      if (ahead > 0 && ahead < 2600 && Math.abs(b.offset - r.offset) < 0.45) {
        wantLane = b.offset + (r.offset >= b.offset ? 0.75 : -0.75);
      }
    }
    r.lane = KR.lerp(r.lane, KR.clamp(wantLane, -0.85, 0.85), Math.min(1, dt * 0.8));
    r.offset = KR.lerp(r.offset, r.lane, Math.min(1, dt * 1.6));
    r.steerVis = KR.clamp((r.lane - r.offset) * 2, -1, 1);
    r.lean = r.steerVis * 0.6 - seg.curve * 0.05;

    // Item use on a timer when holding something useful.
    r.itemTimer -= dt;
    if (r.item && r.itemTimer <= 0 && r.spinT <= 0) {
      R.useItem(r);
      r.itemTimer = 5 + Math.random() * 8;
    }
    r.total += r.speed * dt;
  }

  function collisions() {
    var p = R.player;
    R.racers.forEach(function (r) {
      if (r.isPlayer) return;
      var dz = r.total - p.total;
      if (Math.abs(dz) < 430 && KR.overlap(p.offset, 0.62, r.offset, 0.62, 0.85)) {
        if (p.starT > 0) { spinOut(r, true); return; }
        if (r.starT > 0) { spinOut(p, true); return; }
        // Side-by-side shove; rear-ending scrubs speed.
        var push = p.offset < r.offset ? -1 : 1;
        p.offset += push * 0.012;
        r.offset -= push * 0.01;
        if (dz > 0 && p.speed > r.speed) {
          p.speed = Math.min(p.speed, r.speed + 900);
          KR.audio.bump();
          R.shake = Math.max(R.shake, 0.22);
        }
      }
    });
  }

  function updateAcorns(dt) {
    for (var i = R.acorns.length - 1; i >= 0; i--) {
      var a = R.acorns[i];
      a.life -= dt;
      var target = a.target >= 0 ? R.racers[a.target] : null;
      a.total += (C.maxSpeed * 1.28) * dt;
      if (target) {
        a.offset = KR.lerp(a.offset, target.offset, Math.min(1, dt * 3.2));
        if (a.total >= target.total - 200) {
          spinOut(target, false);
          if (target.isPlayer) say("Homing Acorn hit you!", 1.8);
          else if (a.owner === 0) say("Acorn hit " + target.def.name + "!", 1.8);
          R.acorns.splice(i, 1);
          continue;
        }
      }
      if (a.life <= 0) R.acorns.splice(i, 1);
    }
    for (var j = R.bananas.length - 1; j >= 0; j--) {
      R.bananas[j].life -= dt;
      if (R.bananas[j].life <= 0) R.bananas.splice(j, 1);
    }
  }

  function lapAndFinish(r) {
    var lapNow = Math.floor(Math.max(0, r.total) / R.track.length) + 1;
    if (lapNow > r.lap && !r.finished) {
      r.lap = lapNow;
      if (r.isPlayer) {
        var lapTime = R.time - r.lapStart;
        if (!r.bestLap || lapTime < r.bestLap) r.bestLap = lapTime;
        r.lapStart = R.time;
        if (r.lap === C.totalLaps) { say("FINAL LAP!", 2.4); KR.audio.lap(); }
        else if (r.lap <= C.totalLaps) { say("Lap " + r.lap + " / " + C.totalLaps, 1.8); KR.audio.lap(); }
      }
    }
    if (!r.finished && r.total >= C.totalLaps * R.track.length) {
      r.finished = true;
      r.finishTime = R.time;
      if (r.isPlayer) {
        R.state = "finished";
        KR.audio.fanfare();
        KR.audio.engineOff();
        if (KR.fx) KR.fx.confetti();
        if (R.onPlayerFinish) R.onPlayerFinish();
      }
    }
  }

  R.update = function (dt) {
    if (R.messageT > 0) R.messageT -= dt;
    if (R.shake > 0) R.shake = Math.max(0, R.shake - dt * 1.4);

    if (R.state === "menu") {
      // Attract mode: camera cruises the circuit behind the menu card.
      R.demoZ = (R.demoZ + dt * 5200) % R.track.length;
      R.racers.forEach(function (r, i) {
        r.total = R.demoZ + (i - 3) * 900 - 2000;
        r.offset = Math.sin(R.time * 0.7 + i * 1.9) * 0.55;
        r.speed = 5200;
      });
      R.time += dt;
      return;
    }
    if (R.state === "paused") return;

    if (R.state === "countdown") {
      R.countdown -= dt;
      var step = Math.ceil(R.countdown);
      if (step !== R.countStep && step >= 0) {
        R.countStep = step;
        KR.audio.countBeep(step === 0);
      }
      // Revving on the grid: tiny shake, no movement.
      R.racers.forEach(function (r) { r.speed = 0; });
      if (R.countdown <= 0) {
        R.state = "racing";
        R.time = 0;
        R.racers.forEach(function (r) { r.lapStart = 0; });
        say("GO!", 1.2);
      }
      return;
    }

    // racing or finished (AI keeps circulating behind the results)
    R.time += dt;
    R.track.segments.forEach(function (seg) {
      seg.items.forEach(function (box) { if (box.taken > 0) box.taken -= dt; });
    });
    R.racers.forEach(function (r) {
      if (r.boostT > 0) r.boostT -= dt;
      if (r.starT > 0) r.starT -= dt;
      if (r.spinT > 0) r.spinT -= dt;
      if (r.itemRollT > 0) {
        r.itemRollT -= dt;
        if (r.itemRollT <= 0 && r.pendingItem) {
          r.item = r.pendingItem;
          r.pendingItem = null;
          if (r.isPlayer) say(KR.ITEMS[r.item].name + "!", 1.5);
        }
      }
    });
    if (R.state === "racing") updatePlayer(dt);
    else { R.player.speed = Math.max(0, R.player.speed - 2600 * dt); R.player.total += R.player.speed * dt; }
    R.racers.forEach(function (r) { if (!r.isPlayer) updateAI(r, dt); });
    collisions();
    R.racers.forEach(function (r) {
      pickupCheck(r);
      hazardCheck(r);
      lapAndFinish(r);
    });
    updateAcorns(dt);
    updatePlaces();
  };

  // Camera anchor: where the view sits along the track right now.
  R.cameraTotal = function () {
    if (R.state === "menu") return R.demoZ;
    return R.player.total;
  };
})();
