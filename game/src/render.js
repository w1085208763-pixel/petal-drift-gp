// Pseudo-3D renderer: projects road segments from the camera, paints
// sky, parallax mountains and balloons, then draws asphalt, rumble
// strips, dressing, item crates, rival karts and the player back-to-
// front with fog. Also owns the particle system (drift sparks, dust,
// confetti, speed streaks).
(function () {
  var C = KR.CONFIG;
  var canvas, ctx, W = 1280, H = 720;
  var skyOffset = 0, hillOffset = 0;
  var particles = [];
  var playerScreen = { x: 640, y: 620, w: 300 };

  KR.renderInit = function (cv) {
    canvas = cv;
    ctx = canvas.getContext("2d");
    KR.resize();
  };
  KR.resize = function () {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  KR.viewSize = function () { return { w: W, h: H }; };
  KR.ctx = function () { return ctx; };

  // ---- particles ---------------------------------------------------------
  function spawn(p) { if (particles.length < 420) particles.push(p); }
  KR.fx = {
    driftSparks: function (charge) {
      var col = charge > 1.15 ? "#ff9e2c" : charge > 0.55 ? "#4cc9f0" : "#ffe8c2";
      for (var i = 0; i < 3; i++) {
        spawn({
          x: playerScreen.x + (Math.random() - 0.5) * playerScreen.w * 0.8,
          y: playerScreen.y - 6,
          vx: (Math.random() - 0.5) * 260, vy: -Math.random() * 190 - 40,
          g: 620, life: 0.45, maxLife: 0.45, size: 2.6 + Math.random() * 2.6,
          color: col, shape: "spark"
        });
      }
    },
    dust: function () {
      spawn({
        x: playerScreen.x + (Math.random() - 0.5) * playerScreen.w * 0.9,
        y: playerScreen.y - 4,
        vx: (Math.random() - 0.5) * 120, vy: -40 - Math.random() * 70,
        g: -60, life: 0.7, maxLife: 0.7, size: 7 + Math.random() * 10,
        color: "rgba(214,190,150,0.5)", shape: "puff"
      });
    },
    confetti: function () {
      var cols = ["#e63946", "#ffd166", "#4361ee", "#2a9d8f", "#ff70a6", "#ffffff"];
      for (var i = 0; i < 170; i++) {
        spawn({
          x: Math.random() * W, y: -30 - Math.random() * H * 0.4,
          vx: (Math.random() - 0.5) * 130, vy: 90 + Math.random() * 170,
          g: 60, life: 3.4, maxLife: 3.4, size: 5 + Math.random() * 6,
          color: cols[i % cols.length], shape: "confetti",
          rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 9
        });
      }
    },
    update: function (dt) {
      for (var i = particles.length - 1; i >= 0; i--) {
        var p = particles[i];
        p.life -= dt;
        if (p.life <= 0) { particles.splice(i, 1); continue; }
        p.vy += p.g * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.vr) p.rot += p.vr * dt;
      }
    },
    draw: function () {
      particles.forEach(function (p) {
        var a = KR.clamp(p.life / p.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        if (p.shape === "confetti") {
          ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        } else if (p.shape === "puff") {
          ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1.6 - a * 0.6), 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      });
    }
  };

  // ---- scenery -----------------------------------------------------------
  function drawSky(theme, curveShift) {
    var g = ctx.createLinearGradient(0, 0, 0, H * 0.62);
    g.addColorStop(0, theme.sky[0]);
    g.addColorStop(0.55, theme.sky[1]);
    g.addColorStop(1, theme.sky[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Sun with a soft halo, drifting slowly against steering.
    var sunX = W * 0.78 - skyOffset * 0.25, sunY = H * (theme.theme === "dusk" ? 0.3 : 0.17);
    var halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, H * 0.34);
    halo.addColorStop(0, theme.theme === "dusk" ? "rgba(255,170,90,0.75)" : "rgba(255,246,190,0.8)");
    halo.addColorStop(1, "rgba(255,200,120,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, W, H * 0.7);
    ctx.fillStyle = theme.sun;
    ctx.beginPath(); ctx.arc(sunX, sunY, H * (theme.theme === "dusk" ? 0.075 : 0.052), 0, Math.PI * 2); ctx.fill();

    // Clouds: soft clustered ellipses, two parallax layers.
    ctx.fillStyle = theme.theme === "dusk" ? "rgba(255,190,170,0.55)" : "rgba(255,255,255,0.88)";
    for (var i = 0; i < 9; i++) {
      var cx = ((i * 331 - skyOffset * (0.35 + (i % 3) * 0.16)) % (W + 420) + W + 420) % (W + 420) - 210;
      var cy = H * (0.07 + (i % 4) * 0.055);
      var s = 0.7 + (i % 3) * 0.35;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 74 * s, 20 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - 44 * s, cy + 7 * s, 48 * s, 15 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 48 * s, cy + 6 * s, 54 * s, 16 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Mountain ridges, far then near, wrapping seamlessly.
    ridge(theme.mountainsFar, H * 0.5, H * 0.16, hillOffset * 0.45, 190);
    ridge(theme.mountains, H * 0.545, H * 0.13, hillOffset, 130);
    void curveShift;
  }
  function ridge(color, baseY, amp, offset, step) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, baseY + amp);
    for (var x = 0; x <= W; x += 14) {
      var t = (x + offset) * 0.0042;
      var peak = baseY - amp * (0.55 + 0.28 * Math.sin(t * 2.7) + 0.17 * Math.sin(t * 6.1 + 1.3));
      ctx.lineTo(x, peak);
    }
    ctx.lineTo(W, baseY + amp);
    ctx.closePath();
    ctx.fill();
  }

  function polygon(x1, y1, x2, y2, x3, y3, x4, y4, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
    ctx.closePath(); ctx.fill();
  }

  function project(p, cameraX, cameraY, cameraZ) {
    p.camera.x = (p.world.x || 0) - cameraX;
    p.camera.y = p.world.y - cameraY;
    p.camera.z = p.world.z - cameraZ;
    p.screen.scale = C.cameraDepth / Math.max(1, p.camera.z);
    p.screen.x = Math.round(W / 2 + p.screen.scale * p.camera.x * W / 2);
    p.screen.y = Math.round(H / 2 - p.screen.scale * p.camera.y * H / 2);
    p.screen.w = Math.round(p.screen.scale * C.roadWidth * W / 2);
  }

  function renderSegment(seg, theme) {
    var p1 = seg.p1.screen, p2 = seg.p2.screen;
    var light = seg.color === "light";
    // Ground band with a sandy shoulder on the coast theme.
    ctx.fillStyle = light ? theme.groundLight : theme.groundDark;
    ctx.fillRect(0, p2.y, W, p1.y - p2.y);
    if (theme.theme === "day") {
      ctx.fillStyle = theme.sand;
      var sh1 = p1.w * 1.32, sh2 = p2.w * 1.32;
      polygon(p1.x - sh1, p1.y, p1.x + sh1, p1.y, p2.x + sh2, p2.y, p2.x - sh2, p2.y, theme.sand);
    }
    // Rumble strips then asphalt.
    var r1 = p1.w / 7.5, r2 = p2.w / 7.5;
    var rumble = light ? theme.rumbleA : theme.rumbleB;
    polygon(p1.x - p1.w - r1, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - r2, p2.y, rumble);
    polygon(p1.x + p1.w + r1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w + r2, p2.y, rumble);
    polygon(p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y,
      light ? theme.roadLight : theme.roadDark);
    // Edge lines.
    var e1 = Math.max(1, p1.w / 55), e2 = Math.max(1, p2.w / 55);
    polygon(p1.x - p1.w, p1.y, p1.x - p1.w + e1 * 2, p1.y, p2.x - p2.w + e2 * 2, p2.y, p2.x - p2.w, p2.y, "#ffffff");
    polygon(p1.x + p1.w - e1 * 2, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w - e2 * 2, p2.y, "#ffffff");
    // Lane dashes.
    if (light) {
      var lw1 = Math.max(1, p1.w / 46), lw2 = Math.max(1, p2.w / 46);
      for (var lane = 1; lane < C.lanes; lane++) {
        var lx1 = p1.x - p1.w + (2 * p1.w * lane) / C.lanes;
        var lx2 = p2.x - p2.w + (2 * p2.w * lane) / C.lanes;
        polygon(lx1 - lw1, p1.y, lx1 + lw1, p1.y, lx2 + lw2, p2.y, lx2 - lw2, p2.y, theme.lane);
      }
    }
    // Chequered start/finish band.
    if (seg.startLine) {
      var cols = 10;
      for (var c = 0; c < cols; c++) {
        var cx1 = p1.x - p1.w + (2 * p1.w * c) / cols;
        var cx2 = p2.x - p2.w + (2 * p2.w * c) / cols;
        var cw1 = (2 * p1.w) / cols, cw2 = (2 * p2.w) / cols;
        polygon(cx1, p1.y, cx1 + cw1, p1.y, cx2 + cw2, p2.y, cx2, p2.y,
          (c + seg.index) % 2 ? "#22242a" : "#ffffff");
      }
    }
    // Boost pad: glowing chevrons.
    if (seg.pad) {
      var pulse = 0.65 + 0.35 * Math.sin(KR.race.time * 7);
      ctx.fillStyle = "rgba(76,201,240," + pulse + ")";
      var pw1 = p1.w * 0.72, pw2 = p2.w * 0.72;
      polygon(p1.x - pw1, p1.y, p1.x, p1.y - (p1.y - p2.y) * 0.9, p1.x + pw1, p1.y,
        p1.x, p1.y - (p1.y - p2.y) * 0.35, ctx.fillStyle);
      void pw2;
    }
    // Fog veil for depth.
    if (seg.fog > 0.01) {
      ctx.globalAlpha = seg.fog;
      ctx.fillStyle = theme.fog;
      ctx.fillRect(0, p2.y, W, p1.y - p2.y);
      ctx.globalAlpha = 1;
    }
  }

  function drawWorldObjects(seg, theme) {
    var scale = seg.p1.screen.scale;
    var destX = seg.p1.screen.x, destY = seg.p1.screen.y;
    var clipH = seg.clip ? Math.max(0, destY - seg.clip) : 0;
    void clipH;
    // Roadside dressing
    seg.sprites.forEach(function (spr) {
      var w = (KR.SPRITE_SIZE[spr.type] || 100) * spr.scale * scale * W / 2 * (C.roadWidth / 2150) * 3.6;
      if (w < 3) return;
      var x = destX + scale * spr.offset * C.roadWidth * W / 2;
      if (x < -w || x > W + w) return;
      KR.drawSprite(ctx, spr.type, x, destY, w, spr.flip);
    });
    // Item crates
    seg.items.forEach(function (box) {
      if (box.taken > 0) return;
      var w = 84 * scale * W / 2 * 2.7;
      if (w < 4) return;
      var x = destX + scale * box.offset * C.roadWidth * W / 2;
      KR.drawItemBox(ctx, x, destY - w * 0.55, w, KR.race.time);
    });
    void theme;
  }

  function drawRacerOnSegment(r, seg) {
    var scale = seg.p1.screen.scale;
    var w = 134 * scale * W / 2 * 2.7;
    if (w < 5) return;
    var x = seg.p1.screen.x + scale * r.offset * C.roadWidth * W / 2;
    var y = seg.p1.screen.y;
    KR.drawKart(ctx, x, y, w, r.def, {
      lean: r.lean || 0,
      steer: r.steerVis || 0,
      boost: r.boostT > 0,
      spin: r.spinT > 0 ? (1.15 - r.spinT) * Math.PI * 2.2 : 0,
      star: r.starT > 0,
      shield: r.shield,
      number: r.idx + 1
    });
    // Name tag when close enough to read.
    if (w > 46 && !r.isPlayer) {
      ctx.font = "700 " + Math.min(17, w * 0.13) + "px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(20,16,40,0.55)";
      var label = r.def.name;
      var tw = ctx.measureText(label).width + 14;
      ctx.beginPath();
      ctx.roundRect(x - tw / 2, y - w * 1.12, tw, Math.min(24, w * 0.2), 8);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.fillText(label, x, y - w * 1.12 + Math.min(17, w * 0.145));
    }
  }

  KR.render = function (dt) {
    var R = KR.race;
    var track = R.track, theme = track.def;
    var segments = track.segments;
    var baseTotal = R.cameraTotal();
    var position = ((baseTotal % track.length) + track.length) % track.length;
    var playerSegment = KR.findSegment(track, position + C.playerZ);
    var playerPercent = ((position + C.playerZ) % C.segmentLength) / C.segmentLength;
    var playerY = KR.lerp(playerSegment.p1.world.y, playerSegment.p2.world.y, playerPercent);
    var maxY = H;
    var x = 0, dx = -(playerSegment.curve * playerPercent);
    var playerX = R.state === "menu" ? Math.sin(R.time * 0.6) * 0.3 : R.player.offset;

    skyOffset += playerSegment.curve * (R.player ? R.player.speed : 5200) * dt * 0.000012 * W;
    hillOffset += playerSegment.curve * (R.player ? R.player.speed : 5200) * dt * 0.00003 * W;

    ctx.save();
    if (R.shake > 0) {
      ctx.translate((Math.random() - 0.5) * R.shake * 22, (Math.random() - 0.5) * R.shake * 16);
    }
    drawSky(theme, playerSegment.curve);

    // Place rival karts, bananas and acorns onto segments for this frame.
    segments.forEach(function (s) { s.cars.length = 0; });
    R.racers.forEach(function (r) {
      if (r.isPlayer && R.state !== "menu") return;
      var seg = KR.findSegment(track, ((r.total % track.length) + track.length) % track.length);
      seg.cars.push({ kind: "kart", racer: r });
    });
    R.bananas.forEach(function (b) {
      var seg = KR.findSegment(track, ((b.total % track.length) + track.length) % track.length);
      seg.cars.push({ kind: "banana", offset: b.offset });
    });
    R.acorns.forEach(function (a) {
      var seg = KR.findSegment(track, ((a.total % track.length) + track.length) % track.length);
      seg.cars.push({ kind: "acorn", offset: a.offset });
    });

    var drawn = [];
    for (var n = 0; n < C.drawDistance; n++) {
      var seg = segments[(playerSegment.index + n) % segments.length];
      seg.looped = seg.index < playerSegment.index;
      seg.fog = 1 - Math.exp(-(n / C.drawDistance) * (n / C.drawDistance) * C.fogDensity);
      seg.clip = maxY;
      var camZ = position - (seg.looped ? track.length : 0);
      project(seg.p1, playerX * C.roadWidth - x, playerY + C.cameraHeight, camZ);
      project(seg.p2, playerX * C.roadWidth - x - dx, playerY + C.cameraHeight, camZ);
      x += dx;
      dx += seg.curve;
      if (seg.p1.camera.z <= C.cameraDepth || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxY) {
        // Near segments below the screen still carry grid rivals and
        // dressing worth drawing; keep them for the object pass only.
        if (n < 16 && seg.p1.camera.z > C.cameraDepth) drawn.push(seg);
        continue;
      }
      renderSegment(seg, theme);
      drawn.push(seg);
      maxY = seg.p1.screen.y;
    }
    // Sprites and karts far-to-near so nearer ones overlap correctly.
    for (var i = drawn.length - 1; i >= 0; i--) {
      var s2 = drawn[i];
      drawWorldObjects(s2, theme);
      s2.cars.forEach(function (car) {
        if (car.kind === "kart") drawRacerOnSegment(car.racer, s2);
        else {
          var scale = s2.p1.screen.scale;
          var w = (car.kind === "banana" ? 62 : 72) * scale * W / 2 * 2.7;
          if (w < 4) return;
          var cx = s2.p1.screen.x + scale * car.offset * C.roadWidth * W / 2;
          if (car.kind === "banana") KR.drawBanana(ctx, cx, s2.p1.screen.y, w);
          else KR.drawAcorn(ctx, cx, s2.p1.screen.y - w * 0.5, w, R.time);
        }
      });
    }

    // Player kart, large at the bottom with bounce, lean and drift angle.
    if (R.state !== "menu") {
      var p = R.player;
      var speedRatio = p.speed / C.maxSpeed;
      var bounce = Math.sin(R.time * 31) * speedRatio * H * 0.0035;
      var pw = Math.min(W, H * 1.9) * 0.255;
      var px = W / 2 - (p.steerVis || 0) * W * 0.012;
      var py = H * 0.985 + bounce;
      playerScreen = { x: px, y: py, w: pw };
      // Tyre smoke while drifting or spinning.
      if ((p.drifting || p.spinT > 0) && p.speed > 1500) {
        spawn({
          x: px + (Math.random() - 0.5) * pw * 0.85, y: py - 8,
          vx: (Math.random() - 0.5) * 90, vy: -30 - Math.random() * 50,
          g: -40, life: 0.65, maxLife: 0.65, size: 9 + Math.random() * 13,
          color: "rgba(240,240,245,0.5)", shape: "puff"
        });
      }
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate((p.drifting ? p.driftDir * 0.16 : 0) + (p.steerVis || 0) * 0.035);
      ctx.translate(-px, -py);
      KR.drawKart(ctx, px, py, pw, p.def, {
        lean: p.lean || 0,
        steer: p.steerVis || 0,
        boost: p.boostT > 0,
        spin: p.spinT > 0 ? (1.15 - p.spinT) * Math.PI * 2.2 : 0,
        star: p.starT > 0,
        shield: p.shield,
        number: 1
      });
      ctx.restore();
      // Speed streaks at the screen edges under boost.
      if (p.boostT > 0) {
        ctx.strokeStyle = "rgba(255,255,255,0.5)";
        ctx.lineWidth = 3;
        for (var k = 0; k < 14; k++) {
          var side = k % 2 ? 1 : -1;
          var sy = (k * 173 + R.time * 2600) % H;
          var sx = side > 0 ? W - Math.random() * W * 0.16 : Math.random() * W * 0.16;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + side * -46, sy + 26);
          ctx.stroke();
        }
      }
    }

    KR.fx.update(dt);
    KR.fx.draw();
    ctx.restore();
  };
})();
