// Petal Drift GP — shared constants, track themes, racer roster and items.
// Classic script: everything hangs off the KR namespace so the game also
// runs straight from a local file with no module loader and no network.
var KR = window.KR || (window.KR = {});

KR.CONFIG = {
  segmentLength: 200,        // world units per road segment
  rumbleLength: 3,           // segments per red/white rumble stripe
  roadWidth: 2150,           // half-width of the asphalt in world units
  lanes: 3,
  cameraHeight: 1180,
  cameraDepth: 0.84,         // 1 / tan(fov / 2)
  drawDistance: 150,         // segments drawn ahead of the camera
  fogDensity: 3.1,
  maxSpeed: 9200,            // world units per second
  boostSpeed: 12400,
  accel: 5500,
  braking: -9800,
  decel: -1700,
  offRoadDecel: -6400,
  offRoadLimit: 3100,
  centrifugal: 0.315,        // how hard curves push the kart outward
  totalLaps: 3,
  racerCount: 8
};
KR.CONFIG.playerZ = KR.CONFIG.cameraHeight * KR.CONFIG.cameraDepth;

// Two hand-built circuits. `road` is a recipe of [enter, hold, leave,
// curve, hill] pieces that track.js expands into segments; the palette
// drives sky, ground, asphalt and roadside dressing for day or dusk.
KR.TRACKS = [
  {
    id: "coral",
    name: "Coral Coast Circuit",
    tagline: "Palm shade, sea breeze and a lighthouse hairpin",
    theme: "day",
    sky: ["#2e9be6", "#7fd0f7", "#dff6ff"],
    sun: "#fff3b0",
    mountains: "#5b8fbf",
    mountainsFar: "#93bede",
    groundLight: "#5fbf6e",
    groundDark: "#46a356",
    sand: "#f2ddae",
    roadLight: "#5b5f6b",
    roadDark: "#545864",
    rumbleA: "#e63946",
    rumbleB: "#ffffff",
    lane: "#f8f9fa",
    fog: "#cfeeff",
    dressing: ["palm", "palm", "sign", "tires", "balloon", "rock"],
    road: [
      [25, 25, 25, 0, 0], [30, 30, 30, 2, 6], [25, 25, 25, -3, -4],
      [35, 35, 35, 4, 10], [20, 20, 20, 0, -8], [30, 30, 30, -5, 4],
      [25, 25, 25, 3, 12], [40, 40, 40, 6, -6], [25, 25, 25, 0, 0],
      [30, 30, 30, -4, 8], [35, 35, 35, 5, -10], [25, 25, 25, -2, 0]
    ]
  },
  {
    id: "ember",
    name: "Ember Canyon GP",
    tagline: "Golden-hour switchbacks under a violet sky",
    theme: "dusk",
    sky: ["#3b2a6d", "#b23a6d", "#ff9e5e"],
    sun: "#ffd166",
    mountains: "#6d3b5e",
    mountainsFar: "#9c5a78",
    groundLight: "#d1834e",
    groundDark: "#b26134",
    sand: "#e8b07d",
    roadLight: "#4e4a5a",
    roadDark: "#474354",
    rumbleA: "#ffd166",
    rumbleB: "#7b2d8b",
    lane: "#ffe8c2",
    fog: "#e8907c",
    dressing: ["cactus", "rock", "sign", "tires", "cactus", "balloon"],
    road: [
      [25, 25, 25, 0, 4], [35, 35, 35, -4, 12], [25, 25, 25, 5, -6],
      [30, 30, 30, -6, 8], [20, 20, 20, 0, -12], [40, 40, 40, 6, 14],
      [25, 25, 25, -3, -4], [35, 35, 35, -5, 6], [25, 25, 25, 2, 0],
      [30, 30, 30, 4, -8], [30, 30, 30, -6, 10], [25, 25, 25, 0, -6]
    ]
  }
];

// The eight racers. The player is always Petal in coral red; rivals get
// distinct kart colours, helmets and personalities (top speed, cornering
// bravery, how often they reach for an item).
KR.RACERS = [
  { name: "Petal",  kart: "#e63946", trim: "#ffd166", helmet: "#ffffff", suit: "#c1121f", skill: 1.00, brave: 0.8 },
  { name: "Biscuit",kart: "#f4a261", trim: "#264653", helmet: "#ffe8c2", suit: "#9c6644", skill: 0.985, brave: 0.6 },
  { name: "Miso",   kart: "#2a9d8f", trim: "#ffffff", helmet: "#caf0f8", suit: "#1d6f65", skill: 0.995, brave: 0.9 },
  { name: "Pepper", kart: "#4361ee", trim: "#f72585", helmet: "#ffd6ff", suit: "#3a0ca3", skill: 1.005, brave: 1.0 },
  { name: "Waffle", kart: "#ffb703", trim: "#fb8500", helmet: "#ffffff", suit: "#e07b00", skill: 0.975, brave: 0.5 },
  { name: "Sprout", kart: "#70e000", trim: "#004b23", helmet: "#e9ffdb", suit: "#386641", skill: 0.99, brave: 0.7 },
  { name: "Bubble", kart: "#ff70a6", trim: "#70d6ff", helmet: "#ffffff", suit: "#c9184a", skill: 0.98, brave: 0.65 },
  { name: "Comet",  kart: "#7209b7", trim: "#4cc9f0", helmet: "#e0aaff", suit: "#3c096c", skill: 1.01, brave: 0.95 }
];

// Original item set. Weighted by race position in race.js so trailing
// racers draw stronger comebacks, leaders mostly get defence.
KR.ITEMS = {
  chili:  { name: "Turbo Chili",  hint: "SPACE — fiery boost",      color: "#e63946" },
  banana: { name: "Banana Peel",  hint: "SPACE — drop behind you",   color: "#ffd60a" },
  acorn:  { name: "Homing Acorn", hint: "SPACE — hunts the kart ahead", color: "#b07d4f" },
  comet:  { name: "Comet Star",   hint: "SPACE — invincible rush",   color: "#ffd166" },
  shield: { name: "Bubble Shield",hint: "SPACE — blocks one hit",    color: "#70d6ff" }
};

KR.ordinal = function (n) {
  var s = ["th", "st", "nd", "rd"], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};
KR.clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };
KR.lerp = function (a, b, t) { return a + (b - a) * t; };
KR.easeIn = function (a, b, t) { return a + (b - a) * t * t; };
KR.easeInOut = function (a, b, t) {
  return a + (b - a) * (-Math.cos(t * Math.PI) / 2 + 0.5);
};
KR.overlap = function (x1, w1, x2, w2, pct) {
  var half = ((pct || 1) * (w1 + w2)) / 2;
  return Math.abs(x1 - x2) < half;
};
