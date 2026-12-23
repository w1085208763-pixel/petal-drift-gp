// Heads-up display drawn over the race: lap and clock, big position,
// speedometer, minimap with live racer dots, item slot with roulette,
// countdown lights, centre messages and the drift-charge bar.
(function () {
  function panel(ctx, x, y, w, h, r) {
    ctx.fillStyle = "rgba(18,14,38,0.58)";
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill(); ctx.stroke();
  }
  function fmtTime(t) {
    if (!t || t < 0) return "--:--.-";
    var m = Math.floor(t / 60), s = t - m * 60;
    return m + ":" + (s < 10 ? "0" : "") + s.toFixed(1);
  }
  KR.fmtTime = fmtTime;

  function drawMinimap(ctx, R, x, y, size) {
    panel(ctx, x, y, size, size, 16);
    var pts = R.track.minimap;
    ctx.strokeStyle = "rgba(255,255,255,0.92)";
    ctx.lineWidth = size * 0.045;
    ctx.lineJoin = "round";
    ctx.beginPath();
    pts.forEach(function (p, i) {
      var px = x + p.x * size, py = y + p.y * size;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.closePath(); ctx.stroke();
    ctx.strokeStyle = "rgba(20,16,40,0.85)";
    ctx.lineWidth = size * 0.02;
    ctx.stroke();
    // Start tick
    var s0 = pts[0];
    ctx.fillStyle = "#ffd166";
    ctx.beginPath(); ctx.arc(x + s0.x * size, y + s0.y * size, size * 0.032, 0, Math.PI * 2); ctx.fill();
    // Racer dots, player ringed in white and drawn last.
    var sorted = R.racers.slice().sort(function (a, b) { return a.isPlayer - b.isPlayer; });
    sorted.forEach(function (r) {
      var frac = (((r.total % R.track.length) + R.track.length) % R.track.length) / R.track.length;
      var idx = Math.floor(frac * pts.length) % pts.length;
      var p = pts[idx];
      ctx.fillStyle = r.def.kart;
      ctx.beginPath();
      ctx.arc(x + p.x * size, y + p.y * size, size * (r.isPlayer ? 0.045 : 0.034), 0, Math.PI * 2);
      ctx.fill();
      if (r.isPlayer) {
        ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.4; ctx.stroke();
      }
    });
  }

  function drawSpeedo(ctx, R, cx, cy, r) {
    var p = R.player;
    var ratio = KR.clamp(p.speed / KR.CONFIG.boostSpeed, 0, 1);
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(18,14,38,0.58)"; ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 1.5; ctx.stroke();
    var a0 = Math.PI * 0.78, a1 = Math.PI * 2.22;
    ctx.lineWidth = r * 0.13; ctx.lineCap = "round";
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.8, a0, a1); ctx.stroke();
    var grad = ctx.createLinearGradient(cx - r, cy, cx + r, cy);
    grad.addColorStop(0, "#4cc9f0"); grad.addColorStop(0.6, "#ffd166"); grad.addColorStop(1, "#e63946");
    ctx.strokeStyle = grad;
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.8, a0, a0 + (a1 - a0) * ratio); ctx.stroke();
    var kmh = Math.round(p.speed / KR.CONFIG.maxSpeed * 168);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 " + r * 0.52 + "px system-ui, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(String(kmh), cx, cy - r * 0.08);
    ctx.font = "700 " + r * 0.2 + "px system-ui, sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.fillText("km/h", cx, cy + r * 0.34);
    ctx.restore();
  }

  function drawItemSlot(ctx, R, x, y, size) {
    var p = R.player;
    panel(ctx, x, y, size, size, 16);
    var ids = Object.keys(KR.ITEMS);
    if (p.itemRollT > 0) {
      var spinId = ids[Math.floor(R.time * 14) % ids.length];
      KR.drawItemIcon(ctx, spinId, x + size / 2, y + size / 2, size * 0.72, R.time);
    } else if (p.item) {
      var pulse = 1 + Math.sin(R.time * 6) * 0.05;
      KR.drawItemIcon(ctx, p.item, x + size / 2, y + size / 2, size * 0.74 * pulse, R.time);
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 " + size * 0.17 + "px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(KR.ITEMS[p.item].name, x + size / 2, y + size + size * 0.24);
      ctx.font = "600 " + size * 0.14 + "px system-ui, sans-serif";
      ctx.fillStyle = "rgba(255,255,255,0.8)";
      ctx.fillText("SPACE to use", x + size / 2, y + size + size * 0.46);
    } else {
      ctx.fillStyle = "rgba(255,255,255,0.4)";
      ctx.font = "900 " + size * 0.5 + "px system-ui, sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("?", x + size / 2, y + size / 2 + 2);
      ctx.font = "600 " + size * 0.14 + "px system-ui, sans-serif";
      ctx.fillStyle = "rgba(255,255,255,0.65)";
      ctx.fillText("grab a crate", x + size / 2, y + size + size * 0.24);
    }
  }

  KR.drawHUD = function () {
    var R = KR.race;
    if (R.state === "menu") return;
    var ctx = KR.ctx();
    var size = KR.viewSize(), W = size.w, H = size.h;
    var p = R.player;
    var u = Math.min(W, H) / 720;

    // Lap + clock, top-left
    panel(ctx, 18 * u, 16 * u, 218 * u, 84 * u, 16 * u);
    ctx.fillStyle = "#ffd166";
    ctx.font = "900 " + 30 * u + "px system-ui, sans-serif";
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    ctx.fillText("LAP " + Math.min(p.lap, KR.CONFIG.totalLaps) + "/" + KR.CONFIG.totalLaps, 34 * u, 54 * u);
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 " + 22 * u + "px system-ui, sans-serif";
    ctx.fillText(fmtTime(R.time), 34 * u, 86 * u);
    if (p.bestLap) {
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      ctx.font = "600 " + 17 * u + "px system-ui, sans-serif";
      ctx.fillText("best " + fmtTime(p.bestLap), 128 * u, 86 * u);
    }

    // Position, top-right, big and proud
    panel(ctx, W - 196 * u, 16 * u, 178 * u, 96 * u, 16 * u);
    ctx.textAlign = "center";
    ctx.fillStyle = p.place === 1 ? "#ffd166" : "#ffffff";
    ctx.font = "900 " + 56 * u + "px system-ui, sans-serif";
    ctx.fillText(KR.ordinal(p.place), W - 107 * u, 74 * u);
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.font = "700 " + 18 * u + "px system-ui, sans-serif";
    ctx.fillText("of " + KR.CONFIG.racerCount + " racers", W - 107 * u, 100 * u);

    drawMinimap(ctx, R, 18 * u, H - 196 * u, 178 * u);
    drawSpeedo(ctx, R, W - 104 * u, H - 104 * u, 86 * u);
    drawItemSlot(ctx, R, W - 308 * u, H - 196 * u, 96 * u);

    // Drift charge bar under the kart
    if (p.drifting || p.driftCharge > 0) {
      var bw = 240 * u, bx = W / 2 - bw / 2, by = H - 42 * u;
      panel(ctx, bx, by, bw, 18 * u, 9 * u);
      var frac = KR.clamp(p.driftCharge / 1.15, 0, 1);
      ctx.fillStyle = p.driftCharge > 1.15 ? "#ff9e2c" : p.driftCharge > 0.55 ? "#4cc9f0" : "#ffe8c2";
      ctx.beginPath();
      ctx.roundRect(bx + 3 * u, by + 3 * u, (bw - 6 * u) * frac, 12 * u, 6 * u);
      ctx.fill();
      ctx.fillStyle = p.driftCharge > 1.15 ? "#ff9e2c" : "#ffffff";
      ctx.font = "800 " + 15 * u + "px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(p.driftCharge > 1.15 ? "BOOST READY — RELEASE!" : "DRIFT", W / 2, by - 8 * u);
    }

    // Centre message with a pop
    if (R.messageT > 0 && R.message) {
      var pop = 1 + Math.max(0, R.messageT - 1.9) * 0.7;
      ctx.save();
      ctx.translate(W / 2, H * 0.24);
      ctx.scale(pop, pop);
      ctx.font = "900 " + 54 * u + "px system-ui, sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.lineWidth = 9 * u;
      ctx.strokeStyle = "rgba(24,16,52,0.85)";
      ctx.strokeText(R.message, 0, 0);
      ctx.fillStyle = "#ffd166";
      ctx.fillText(R.message, 0, 0);
      ctx.restore();
    }

    // Countdown: three lights, then green
    if (R.state === "countdown") {
      var step = Math.ceil(R.countdown);
      ctx.fillStyle = "rgba(10,8,26,0.16)";
      ctx.fillRect(0, 0, W, H);
      for (var i = 0; i < 3; i++) {
        var lit = step <= 3 - i;
        var cx = W / 2 + (i - 1) * 118 * u, cy = H * 0.34;
        ctx.beginPath(); ctx.arc(cx, cy, 44 * u, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(18,14,38,0.8)"; ctx.fill();
        ctx.beginPath(); ctx.arc(cx, cy, 34 * u, 0, Math.PI * 2);
        ctx.fillStyle = lit ? "#e63946" : "rgba(255,255,255,0.16)";
        ctx.fill();
        if (lit) {
          ctx.beginPath(); ctx.arc(cx - 10 * u, cy - 12 * u, 11 * u, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.fill();
        }
      }
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 " + 92 * u + "px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.lineWidth = 12 * u;
      ctx.strokeStyle = "rgba(24,16,52,0.9)";
      var label = step > 0 ? String(step) : "GO!";
      ctx.strokeText(label, W / 2, H * 0.56);
      ctx.fillStyle = step > 0 ? "#ffffff" : "#70e000";
      ctx.fillText(label, W / 2, H * 0.56);
      ctx.font = "700 " + 24 * u + "px system-ui, sans-serif";
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.fillText(R.track.def.name + " · " + KR.CONFIG.totalLaps + " laps · hold ↑ to launch", W / 2, H * 0.64);
    }
  };
})();
