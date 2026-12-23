// Vector sprite painters: karts with drivers, roadside dressing, item
// crates and hazards. Everything is drawn with canvas paths at render
// time — no image files — so colours stay crisp at any scale and each
// racer's livery comes straight from the roster in config.js.
(function () {
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function ellipse(ctx, x, y, rx, ry, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  function shade(hex, amt) {
    var n = parseInt(hex.slice(1), 16);
    var r = KR.clamp((n >> 16) + amt, 0, 255);
    var g = KR.clamp(((n >> 8) & 255) + amt, 0, 255);
    var b = KR.clamp((n & 255) + amt, 0, 255);
    return "rgb(" + r + "," + g + "," + b + ")";
  }

  // A kart seen from behind-three-quarter: fat rear tyres, nose cone,
  // side pods, seat, driver with helmet and arms on the wheel, spoiler,
  // exhausts that spit flame under boost. `w` is the on-screen width;
  // the kart is anchored by its ground contact point (x, y).
  KR.drawKart = function (ctx, x, y, w, racer, opts) {
    opts = opts || {};
    var u = w / 100;                       // one design unit
    var lean = opts.lean || 0;             // -1..1 body roll
    var spin = opts.spin || 0;             // radians while spun out
    ctx.save();
    ctx.translate(x, y);
    if (spin) ctx.rotate(spin);
    ctx.transform(1, 0, lean * 0.12, 1, 0, 0);

    // Ground shadow
    ellipse(ctx, 0, -2 * u, 52 * u, 9 * u, "rgba(0,0,0,0.32)");

    // Boost flames behind the exhausts
    if (opts.boost) {
      [-16, 16].forEach(function (ex) {
        var fl = (26 + Math.random() * 22) * u;
        var grad = ctx.createLinearGradient(0, -14 * u, 0, -14 * u + fl);
        grad.addColorStop(0, "rgba(255,240,180,0.95)");
        grad.addColorStop(0.4, "rgba(255,140,40,0.9)");
        grad.addColorStop(1, "rgba(230,57,70,0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo((ex - 7) * u, -14 * u);
        ctx.lineTo(ex * u, -14 * u + fl);
        ctx.lineTo((ex + 7) * u, -14 * u);
        ctx.closePath();
        ctx.fill();
      });
    }

    // Rear tyres (big) and front tyres (small, turned by steering)
    var steer = (opts.steer || 0) * 6 * u;
    [[-44, -17, 18, 23], [44, -17, 18, 23]].forEach(function (t) {
      rr(ctx, (t[0] - t[2] / 2) * u, (t[1] - t[3] / 2) * u, t[2] * u, t[3] * u, 6 * u);
      ctx.fillStyle = "#22242a"; ctx.fill();
      rr(ctx, (t[0] - t[2] / 2 + 3) * u, (t[1] - t[3] / 2 + 3) * u, (t[2] - 6) * u, (t[3] - 6) * u, 4 * u);
      ctx.fillStyle = "#34373f"; ctx.fill();
      ellipse(ctx, t[0] * u, t[1] * u, 4.5 * u, 5.5 * u, "#c9ced6");
    });
    [[-34, -34], [34, -34]].forEach(function (t) {
      rr(ctx, t[0] * u - 6 * u + steer * 0.4, t[1] * u - 8 * u, 12 * u, 16 * u, 5 * u);
      ctx.fillStyle = "#26282f"; ctx.fill();
      ellipse(ctx, t[0] * u + steer * 0.4, t[1] * u, 3.4 * u, 4.4 * u, "#aab0ba");
    });

    // Chassis floor and side pods
    rr(ctx, -40 * u, -30 * u, 80 * u, 16 * u, 7 * u);
    ctx.fillStyle = shade(racer.kart, -46); ctx.fill();
    [-1, 1].forEach(function (s) {
      rr(ctx, (s * 26 - 13) * u, -40 * u, 26 * u, 18 * u, 8 * u);
      ctx.fillStyle = racer.kart; ctx.fill();
      rr(ctx, (s * 26 - 13) * u, -40 * u, 26 * u, 7 * u, 6 * u);
      ctx.fillStyle = shade(racer.kart, 34); ctx.fill();
    });

    // Nose cone sweeping to the front
    ctx.beginPath();
    ctx.moveTo(-17 * u, -38 * u);
    ctx.quadraticCurveTo(0, -58 * u, 17 * u, -38 * u);
    ctx.quadraticCurveTo(0, -30 * u, -17 * u, -38 * u);
    ctx.fillStyle = racer.kart; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-6 * u, -44 * u);
    ctx.quadraticCurveTo(0, -56 * u, 6 * u, -44 * u);
    ctx.quadraticCurveTo(0, -40 * u, -6 * u, -44 * u);
    ctx.fillStyle = racer.trim; ctx.fill();

    // Seat back and driver torso
    rr(ctx, -15 * u, -58 * u, 30 * u, 26 * u, 9 * u);
    ctx.fillStyle = "#2b2e36"; ctx.fill();
    rr(ctx, -12 * u, -64 * u, 24 * u, 28 * u, 9 * u);
    ctx.fillStyle = racer.suit; ctx.fill();
    rr(ctx, -12 * u, -64 * u, 24 * u, 8 * u, 7 * u);
    ctx.fillStyle = shade(racer.suit, 36); ctx.fill();
    // Racing stripe down the suit
    rr(ctx, -3 * u, -64 * u, 6 * u, 26 * u, 3 * u);
    ctx.fillStyle = racer.trim; ctx.fill();

    // Arms reaching to the steering wheel
    ctx.strokeStyle = racer.suit;
    ctx.lineWidth = 8 * u;
    ctx.lineCap = "round";
    [-1, 1].forEach(function (s) {
      ctx.beginPath();
      ctx.moveTo(s * 12 * u, -58 * u);
      ctx.quadraticCurveTo(s * 20 * u, -50 * u, s * 11 * u + steer, -46 * u);
      ctx.stroke();
      ellipse(ctx, s * 11 * u + steer, -46 * u, 4 * u, 4 * u, "#f2c49b");
    });
    // Steering wheel
    ctx.save();
    ctx.translate(steer, -47 * u);
    ctx.rotate((opts.steer || 0) * 0.7);
    ctx.strokeStyle = "#1d1f26";
    ctx.lineWidth = 4.5 * u;
    ctx.beginPath(); ctx.ellipse(0, 0, 13 * u, 9 * u, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-13 * u, 0); ctx.lineTo(13 * u, 0); ctx.stroke();
    ctx.restore();

    // Helmet: shell, stripe, visor hint at the sides, chin bar
    ellipse(ctx, 0, -76 * u, 12.5 * u, 13.5 * u, racer.helmet);
    ctx.save();
    ctx.beginPath(); ctx.ellipse(0, -76 * u, 12.5 * u, 13.5 * u, 0, 0, Math.PI * 2); ctx.clip();
    rr(ctx, -4 * u, -92 * u, 8 * u, 34 * u, 4 * u);
    ctx.fillStyle = racer.kart; ctx.fill();
    ellipse(ctx, -6 * u, -83 * u, 5.5 * u, 7.5 * u, "rgba(255,255,255,0.55)");
    ctx.restore();
    rr(ctx, -11 * u, -66 * u, 22 * u, 5.5 * u, 3 * u);
    ctx.fillStyle = shade(racer.helmet === "#ffffff" ? "#d8dde6" : racer.helmet, -30); ctx.fill();

    // Rear spoiler on two struts, with endplates
    [-14, 14].forEach(function (sx) {
      rr(ctx, (sx - 2.5) * u, -50 * u, 5 * u, 14 * u, 2 * u);
      ctx.fillStyle = "#26282f"; ctx.fill();
    });
    rr(ctx, -30 * u, -57 * u, 60 * u, 8.5 * u, 4 * u);
    ctx.fillStyle = racer.kart; ctx.fill();
    rr(ctx, -30 * u, -57 * u, 60 * u, 4 * u, 3 * u);
    ctx.fillStyle = shade(racer.kart, 40); ctx.fill();
    [-30, 26].forEach(function (sx) {
      rr(ctx, sx * u, -61 * u, 4 * u, 15 * u, 2 * u);
      ctx.fillStyle = racer.trim; ctx.fill();
    });
    // Number roundel on the spoiler
    ellipse(ctx, 0, -52.8 * u, 7 * u, 4.4 * u, "#ffffff");
    ctx.fillStyle = "#22242a";
    ctx.font = "bold " + Math.max(6, 8 * u) + "px system-ui, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(String(opts.number || 1), 0, -52.3 * u);

    // Rear bumper, stripe and glowing tail lights
    rr(ctx, -38 * u, -26 * u, 76 * u, 13 * u, 6 * u);
    ctx.fillStyle = shade(racer.kart, -30); ctx.fill();
    rr(ctx, -38 * u, -22 * u, 76 * u, 4.5 * u, 2.2 * u);
    ctx.fillStyle = racer.trim; ctx.fill();
    [-27, 27].forEach(function (lx) {
      rr(ctx, (lx - 7) * u, -25 * u, 14 * u, 6.5 * u, 3 * u);
      ctx.fillStyle = "#ff2233"; ctx.fill();
      rr(ctx, (lx - 7) * u, -25 * u, 14 * u, 2.6 * u, 1.6 * u);
      ctx.fillStyle = "rgba(255,255,255,0.65)"; ctx.fill();
    });

    // Exhaust pipes
    [-16, 16].forEach(function (ex) {
      ellipse(ctx, ex * u, -15 * u, 5.5 * u, 4.5 * u, "#8d939e");
      ellipse(ctx, ex * u, -15 * u, 3.4 * u, 2.8 * u, "#3a3e47");
    });

    // Comet-star aura / bubble shield
    if (opts.star) {
      ctx.strokeStyle = "rgba(255,209,102,0.9)";
      ctx.lineWidth = 3 * u;
      ctx.beginPath(); ctx.ellipse(0, -48 * u, 56 * u, 52 * u, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "rgba(255,240,180,0.55)";
      ctx.beginPath(); ctx.ellipse(0, -48 * u, 63 * u, 58 * u, 0, 0, Math.PI * 2); ctx.stroke();
    }
    if (opts.shield) {
      var g = ctx.createRadialGradient(-18 * u, -80 * u, 6 * u, 0, -48 * u, 62 * u);
      g.addColorStop(0, "rgba(255,255,255,0.5)");
      g.addColorStop(0.5, "rgba(112,214,255,0.18)");
      g.addColorStop(1, "rgba(112,214,255,0.42)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(0, -48 * u, 58 * u, 54 * u, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  };

  // ---- Roadside dressing -------------------------------------------------
  function palm(ctx, u, flip) {
    ctx.save(); if (flip) ctx.scale(-1, 1);
    ctx.strokeStyle = "#8a5a33"; ctx.lineWidth = 7 * u; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(8 * u, -55 * u, 20 * u, -95 * u); ctx.stroke();
    ctx.strokeStyle = "#2e9e4f"; ctx.lineWidth = 6 * u;
    for (var i = 0; i < 7; i++) {
      var a = -0.3 - i * 0.42;
      ctx.beginPath();
      ctx.moveTo(20 * u, -95 * u);
      ctx.quadraticCurveTo(20 * u + Math.cos(a) * 34 * u, -95 * u + Math.sin(a) * 26 * u - 12 * u,
        20 * u + Math.cos(a) * 52 * u, -95 * u + Math.sin(a) * 40 * u + 14 * u);
      ctx.stroke();
    }
    ellipse(ctx, 16 * u, -90 * u, 6 * u, 6 * u, "#6f4a26");
    ellipse(ctx, 25 * u, -88 * u, 5 * u, 5 * u, "#7d552c");
    ctx.restore();
  }
  function cactus(ctx, u) {
    ctx.fillStyle = "#2f8f5b";
    rr(ctx, -9 * u, -95 * u, 18 * u, 95 * u, 9 * u); ctx.fill();
    rr(ctx, -30 * u, -70 * u, 12 * u, 34 * u, 6 * u); ctx.fill();
    rr(ctx, -30 * u, -44 * u, 24 * u, 11 * u, 5 * u); ctx.fill();
    rr(ctx, 18 * u, -82 * u, 12 * u, 40 * u, 6 * u); ctx.fill();
    rr(ctx, 6 * u, -52 * u, 24 * u, 11 * u, 5 * u); ctx.fill();
    ctx.fillStyle = "#ff70a6";
    ellipse(ctx, 0, -98 * u, 7 * u, 5 * u, "#ff70a6");
    ellipse(ctx, 0, -98 * u, 3 * u, 2.4 * u, "#ffd166");
  }
  function rock(ctx, u, flip) {
    ctx.save(); if (flip) ctx.scale(-1, 1);
    ctx.fillStyle = "#8d8fa3";
    ctx.beginPath();
    ctx.moveTo(-38 * u, 0); ctx.lineTo(-22 * u, -34 * u); ctx.lineTo(2 * u, -48 * u);
    ctx.lineTo(28 * u, -30 * u); ctx.lineTo(40 * u, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#a7a9bc";
    ctx.beginPath();
    ctx.moveTo(-22 * u, -34 * u); ctx.lineTo(2 * u, -48 * u); ctx.lineTo(10 * u, -18 * u);
    ctx.lineTo(-8 * u, -6 * u); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function tires(ctx, u) {
    var cols = ["#e63946", "#ffffff", "#4361ee", "#ffffff"];
    for (var i = 0; i < 4; i++) {
      rr(ctx, -20 * u, (-14 - i * 13) * u, 40 * u, 14 * u, 6 * u);
      ctx.fillStyle = cols[i]; ctx.fill();
      rr(ctx, -20 * u, (-14 - i * 13) * u, 40 * u, 5 * u, 4 * u);
      ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.fill();
    }
  }
  function sign(ctx, u, flip) {
    ctx.fillStyle = "#6b4a2a";
    rr(ctx, -3 * u, -52 * u, 6 * u, 52 * u, 2 * u); ctx.fill();
    ctx.save(); if (flip) ctx.scale(-1, 1);
    rr(ctx, -26 * u, -88 * u, 52 * u, 38 * u, 6 * u);
    ctx.fillStyle = "#ffb703"; ctx.fill();
    ctx.strokeStyle = "#22242a"; ctx.lineWidth = 3 * u; ctx.stroke();
    ctx.fillStyle = "#22242a";
    ctx.beginPath();
    ctx.moveTo(-12 * u, -78 * u); ctx.lineTo(8 * u, -78 * u); ctx.lineTo(8 * u, -86 * u);
    ctx.lineTo(20 * u, -69 * u); ctx.lineTo(8 * u, -52 * u); ctx.lineTo(8 * u, -60 * u);
    ctx.lineTo(-12 * u, -60 * u); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function flag(ctx, u, flip) {
    ctx.strokeStyle = "#e8e8e8"; ctx.lineWidth = 3.5 * u;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -105 * u); ctx.stroke();
    ctx.save(); if (flip) ctx.scale(-1, 1);
    for (var r = 0; r < 3; r++) for (var c = 0; c < 4; c++) {
      ctx.fillStyle = (r + c) % 2 ? "#22242a" : "#ffffff";
      ctx.fillRect(c * 9 * u, (-105 + r * 9) * u, 9 * u, 9 * u);
    }
    ctx.restore();
  }
  function grandstand(ctx, u) {
    // Tiered stand with a striped roof and a crowd of coloured dots.
    ctx.fillStyle = "#dfe3ea";
    ctx.beginPath();
    ctx.moveTo(-95 * u, 0); ctx.lineTo(-80 * u, -62 * u); ctx.lineTo(80 * u, -62 * u);
    ctx.lineTo(95 * u, 0); ctx.closePath(); ctx.fill();
    var cols = ["#e63946", "#ffd166", "#4361ee", "#2a9d8f", "#ff70a6", "#ffffff"];
    for (var row = 0; row < 5; row++) {
      for (var i = 0; i < 26; i++) {
        var px = (-72 + i * 5.8 + (row % 2) * 2.6) * u;
        var py = (-14 - row * 10) * u;
        ellipse(ctx, px, py, 2.5 * u, 2.9 * u, cols[(i * 7 + row * 3) % cols.length]);
      }
    }
    [-78, 78].forEach(function (sx) {
      rr(ctx, (sx - 3) * u, -108 * u, 6 * u, 48 * u, 2 * u);
      ctx.fillStyle = "#9aa1ad"; ctx.fill();
    });
    for (var s = 0; s < 8; s++) {
      ctx.fillStyle = s % 2 ? "#ffffff" : "#e63946";
      ctx.beginPath();
      ctx.moveTo((-92 + s * 23) * u, -104 * u);
      ctx.lineTo((-69 + s * 23) * u, -104 * u);
      ctx.lineTo((-76 + s * 23) * u, -88 * u);
      ctx.lineTo((-99 + s * 23) * u, -88 * u);
      ctx.closePath(); ctx.fill();
    }
  }
  function billboard(ctx, u) {
    [-34, 34].forEach(function (sx) {
      rr(ctx, (sx - 3) * u, -46 * u, 6 * u, 46 * u, 2 * u);
      ctx.fillStyle = "#6b4a2a"; ctx.fill();
    });
    rr(ctx, -58 * u, -104 * u, 116 * u, 60 * u, 8 * u);
    ctx.fillStyle = "#7209b7"; ctx.fill();
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 4 * u; ctx.stroke();
    ctx.fillStyle = "#ffd166";
    ctx.font = "900 " + 25 * u + "px system-ui, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("PETAL", 0, -86 * u);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 " + 21 * u + "px system-ui, sans-serif";
    ctx.fillText("DRIFT GP", 0, -60 * u);
  }
  function balloon(ctx, u, flip) {
    ctx.save(); if (flip) ctx.scale(-1, 1);
    var cols = ["#e63946", "#ffd166", "#4361ee", "#ffffff"];
    for (var i = 0; i < 4; i++) {
      ctx.fillStyle = cols[i];
      ctx.beginPath();
      ctx.ellipse(0, -150 * u, (34 - i * 2) * u, 42 * u, 0, Math.PI * (0.5 + i * 0.5), Math.PI * (1 + i * 0.5));
      ctx.fill();
    }
    ellipse(ctx, -12 * u, -168 * u, 10 * u, 16 * u, "rgba(255,255,255,0.5)");
    ctx.strokeStyle = "rgba(40,30,20,0.7)"; ctx.lineWidth = 2 * u;
    [-14, 14].forEach(function (sx) {
      ctx.beginPath(); ctx.moveTo(sx * 0.5 * u, -112 * u); ctx.lineTo(sx * u, -92 * u); ctx.stroke();
    });
    rr(ctx, -13 * u, -92 * u, 26 * u, 18 * u, 3 * u);
    ctx.fillStyle = "#8a5a33"; ctx.fill();
    ctx.restore();
  }

  var PAINTERS = {
    palm: palm, cactus: cactus, rock: rock, tires: tires, sign: sign,
    flag: flag, grandstand: grandstand, billboard: billboard, balloon: balloon
  };
  // Design height of each sprite in the same units drawKart uses (w=100).
  KR.SPRITE_SIZE = {
    palm: 150, cactus: 105, rock: 85, tires: 55, sign: 95, flag: 115,
    grandstand: 210, billboard: 125, balloon: 90
  };
  KR.drawSprite = function (ctx, type, x, y, w, flip) {
    var paint = PAINTERS[type];
    if (!paint) return;
    ctx.save();
    ctx.translate(x, y);
    ellipse(ctx, 0, -2 * (w / 100), w * 0.34, w * 0.055, "rgba(0,0,0,0.22)");
    paint(ctx, w / 100, flip);
    ctx.restore();
  };

  // Floating item crate: translucent rainbow cube with a "?" face,
  // bobbing and spinning slowly. `t` is seconds for the animation.
  KR.drawItemBox = function (ctx, x, y, w, t) {
    var u = w / 100;
    var bob = Math.sin(t * 3.2 + x * 0.01) * 6 * u;
    ctx.save();
    ctx.translate(x, y + bob);
    ellipse(ctx, 0, 26 * u - bob, 30 * u, 6 * u, "rgba(0,0,0,0.25)");
    var hue = (t * 140 + x) % 360;
    var g = ctx.createLinearGradient(-30 * u, -30 * u, 30 * u, 30 * u);
    g.addColorStop(0, "hsla(" + hue + ",95%,72%,0.92)");
    g.addColorStop(1, "hsla(" + ((hue + 90) % 360) + ",95%,58%,0.92)");
    rr(ctx, -30 * u, -30 * u, 60 * u, 60 * u, 12 * u);
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 4 * u; ctx.stroke();
    rr(ctx, -30 * u, -30 * u, 60 * u, 24 * u, 12 * u);
    ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 " + 44 * u + "px system-ui, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(0,0,0,0.35)"; ctx.shadowBlur = 4 * u; ctx.shadowOffsetY = 3 * u;
    ctx.fillText("?", 0, 3 * u);
    ctx.restore();
  };

  KR.drawBanana = function (ctx, x, y, w) {
    var u = w / 100;
    ctx.save(); ctx.translate(x, y);
    ellipse(ctx, 0, -2 * u, 26 * u, 5 * u, "rgba(0,0,0,0.28)");
    ctx.fillStyle = "#ffd60a";
    [-0.7, 0, 0.7].forEach(function (a) {
      ctx.save(); ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, -6 * u);
      ctx.quadraticCurveTo(20 * u, -26 * u, 30 * u, -44 * u);
      ctx.quadraticCurveTo(12 * u, -30 * u, -4 * u, -14 * u);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    });
    ellipse(ctx, 0, -8 * u, 8 * u, 7 * u, "#e0aa00");
    ctx.restore();
  };

  KR.drawAcorn = function (ctx, x, y, w, t) {
    var u = w / 100;
    ctx.save(); ctx.translate(x, y);
    ellipse(ctx, 0, 16 * u, 20 * u, 4.5 * u, "rgba(0,0,0,0.25)");
    // Motion streaks
    ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = 3 * u; ctx.lineCap = "round";
    for (var i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 12 * u, 22 * u);
      ctx.lineTo(i * 12 * u, (40 + (i === 0 ? 12 : 0)) * u);
      ctx.stroke();
    }
    // Acorn body and cap
    ctx.fillStyle = "#c98a4b";
    ctx.beginPath();
    ctx.moveTo(-17 * u, -8 * u);
    ctx.quadraticCurveTo(-17 * u, 14 * u, 0, 24 * u);
    ctx.quadraticCurveTo(17 * u, 14 * u, 17 * u, -8 * u);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#7d552c";
    ctx.beginPath(); ctx.ellipse(0, -10 * u, 20 * u, 11 * u, 0, Math.PI, 0); ctx.fill();
    rr(ctx, -20 * u, -13 * u, 40 * u, 7 * u, 3.5 * u); ctx.fill();
    ctx.strokeStyle = "#5e4020"; ctx.lineWidth = 4 * u;
    ctx.beginPath(); ctx.moveTo(0, -20 * u); ctx.quadraticCurveTo(4 * u, -28 * u, 10 * u, -30 * u); ctx.stroke();
    // Angry eyes so it reads as a threat
    ellipse(ctx, -7 * u, 2 * u, 3.4 * u, 4.4 * u, "#ffffff");
    ellipse(ctx, 7 * u, 2 * u, 3.4 * u, 4.4 * u, "#ffffff");
    ellipse(ctx, -7 * u, 3 * u, 1.8 * u, 2.4 * u, "#22242a");
    ellipse(ctx, 7 * u, 3 * u, 1.8 * u, 2.4 * u, "#22242a");
    ctx.restore();
  };

  // Small item icons for the HUD slot and results.
  KR.drawItemIcon = function (ctx, itemId, x, y, size, t) {
    var u = size / 100;
    ctx.save(); ctx.translate(x, y);
    if (itemId === "chili") {
      ctx.rotate(-0.5);
      ctx.fillStyle = "#e63946";
      ctx.beginPath();
      ctx.moveTo(0, -34 * u);
      ctx.quadraticCurveTo(30 * u, -6 * u, 12 * u, 30 * u);
      ctx.quadraticCurveTo(2 * u, 44 * u, -10 * u, 34 * u);
      ctx.quadraticCurveTo(-26 * u, 2 * u, 0, -34 * u);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.5)";
      ctx.beginPath(); ctx.ellipse(-8 * u, -6 * u, 6 * u, 16 * u, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#2e9e4f"; ctx.lineWidth = 7 * u; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(0, -34 * u); ctx.quadraticCurveTo(6 * u, -46 * u, 16 * u, -48 * u); ctx.stroke();
    } else if (itemId === "banana") {
      ctx.scale(1.15, 1.15);
      KR.drawBanana(ctx, 0, 30 * u, size);
    } else if (itemId === "acorn") {
      KR.drawAcorn(ctx, 0, 0, size * 1.15, t || 0);
    } else if (itemId === "comet") {
      ctx.fillStyle = "#ffd166";
      ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 4 * u;
      ctx.beginPath();
      for (var i = 0; i < 10; i++) {
        var a = -Math.PI / 2 + i * Math.PI / 5;
        var r = (i % 2 ? 20 : 42) * u;
        var px = Math.cos(a) * r, py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ellipse(ctx, -9 * u, -4 * u, 4 * u, 6 * u, "#22242a");
      ellipse(ctx, 9 * u, -4 * u, 4 * u, 6 * u, "#22242a");
      ctx.strokeStyle = "#22242a"; ctx.lineWidth = 3.5 * u;
      ctx.beginPath(); ctx.arc(0, 6 * u, 9 * u, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    } else if (itemId === "shield") {
      var g = ctx.createRadialGradient(-14 * u, -18 * u, 6 * u, 0, 0, 46 * u);
      g.addColorStop(0, "rgba(255,255,255,0.85)");
      g.addColorStop(0.55, "rgba(112,214,255,0.35)");
      g.addColorStop(1, "rgba(112,214,255,0.75)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, 42 * u, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 3.5 * u; ctx.stroke();
      ellipse(ctx, -15 * u, -18 * u, 11 * u, 7 * u, "rgba(255,255,255,0.8)");
    }
    ctx.restore();
  };
})();
