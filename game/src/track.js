// Track building: expands a circuit recipe into road segments, plants
// roadside dressing, item-box rows and boost pads, and precomputes the
// minimap outline by integrating the curve of every segment.
(function () {
  var C = KR.CONFIG;

  function lastY(segments) {
    return segments.length === 0 ? 0 : segments[segments.length - 1].p2.world.y;
  }

  function addSegment(segments, curve, y) {
    var n = segments.length;
    segments.push({
      index: n,
      curve: curve,
      p1: { world: { y: lastY(segments), z: n * C.segmentLength }, camera: {}, screen: {} },
      p2: { world: { y: y, z: (n + 1) * C.segmentLength }, camera: {}, screen: {} },
      sprites: [],
      cars: [],
      items: [],
      pad: false,
      startLine: false,
      fog: 0,
      clip: 0,
      looped: false,
      color: Math.floor(n / C.rumbleLength) % 2 === 0 ? "light" : "dark"
    });
  }

  function addRoad(segments, enter, hold, leave, curve, hill) {
    var startY = lastY(segments);
    var endY = startY + hill * C.segmentLength;
    var total = enter + hold + leave;
    var n;
    for (n = 0; n < enter; n++) {
      addSegment(segments, KR.easeIn(0, curve, n / enter),
        KR.easeInOut(startY, endY, n / total));
    }
    for (n = 0; n < hold; n++) {
      addSegment(segments, curve,
        KR.easeInOut(startY, endY, (enter + n) / total));
    }
    for (n = 0; n < leave; n++) {
      addSegment(segments, KR.easeInOut(curve, 0, n / leave),
        KR.easeInOut(startY, endY, (enter + hold + n) / total));
    }
  }

  // Deterministic pseudo-random from a seed, so dressing is identical
  // every lap and every visit.
  function seeded(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function decorate(segments, track) {
    var rnd = seeded(track.id === "coral" ? 1234567 : 7654321);
    var i, seg, side;
    for (i = 0; i < segments.length; i++) {
      seg = segments[i];
      // Grandstands and bunting flank the start/finish straight.
      if (i < 14 || i > segments.length - 10) {
        if (i % 4 === 0) {
          seg.sprites.push({ type: "grandstand", offset: -2.35, scale: 0.92 });
          seg.sprites.push({ type: "grandstand", offset: 2.35, scale: 0.92 });
        }
        if (i % 3 === 0) seg.sprites.push({ type: "flag", offset: i % 2 ? -1.35 : 1.35, scale: 1 });
        continue;
      }
      // Regular dressing on both verges, denser on the outside of bends.
      for (side = -1; side <= 1; side += 2) {
        var outside = (seg.curve > 1 && side < 0) || (seg.curve < -1 && side > 0);
        if (rnd() < (outside ? 0.42 : 0.26)) {
          var type = track.dressing[Math.floor(rnd() * track.dressing.length)];
          seg.sprites.push({
            type: type,
            offset: side * (1.7 + rnd() * 2.6),
            scale: 0.8 + rnd() * 0.7,
            flip: rnd() < 0.5
          });
        }
      }
      if (i % 47 === 0) seg.sprites.push({ type: "billboard", offset: -2.2, scale: 1 });
      if (i % 61 === 0) seg.sprites.push({ type: "balloon", offset: 3.4, scale: 1.3 });
    }
    // Item-box rows: three floating crates across the road.
    for (i = 90; i < segments.length - 30; i += 52) {
      [-0.62, 0, 0.62].forEach(function (off) {
        segments[i].items.push({ offset: off, taken: 0 });
      });
    }
    // Boost pads on the exits of the biggest bends.
    for (i = 30; i < segments.length - 5; i++) {
      if (Math.abs(segments[i].curve) > 4.4 && Math.abs(segments[i + 4].curve) < 1.5) {
        segments[i + 4].pad = true;
        i += 40;
      }
    }
    // Start/finish: chequered band plus gantry flags.
    for (i = 0; i < 3; i++) segments[i].startLine = true;
  }

  function minimapOutline(segments) {
    // Integrate heading from segment curves to sketch the circuit shape.
    var pts = [], x = 0, y = 0, heading = -Math.PI / 2, i;
    for (i = 0; i < segments.length; i += 4) {
      pts.push({ x: x, y: y, seg: i });
      heading += segments[i].curve * 0.0115;
      x += Math.cos(heading) * 4;
      y += Math.sin(heading) * 4;
    }
    // Normalise into a 0..1 box for the HUD.
    var minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    pts.forEach(function (p) {
      minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
      minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
    });
    var w = Math.max(1, maxX - minX), h = Math.max(1, maxY - minY);
    pts.forEach(function (p) {
      p.x = 0.08 + 0.84 * (p.x - minX) / w;
      p.y = 0.08 + 0.84 * (p.y - minY) / h;
    });
    return pts;
  }

  KR.buildTrack = function (track) {
    var segments = [];
    track.road.forEach(function (piece) {
      addRoad(segments, piece[0], piece[1], piece[2], piece[3], piece[4]);
    });
    // Flatten the seam so the loop joins smoothly.
    var firstY = segments[0].p1.world.y;
    var last = segments[segments.length - 1];
    last.p2.world.y = firstY;
    decorate(segments, track);
    return {
      def: track,
      segments: segments,
      length: segments.length * C.segmentLength,
      minimap: minimapOutline(segments)
    };
  };

  KR.findSegment = function (track, z) {
    var n = track.segments.length;
    var idx = Math.floor(z / C.segmentLength) % n;
    if (idx < 0) idx += n;
    return track.segments[idx];
  };
})();
