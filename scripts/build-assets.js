/* eslint-disable @typescript-eslint/no-require-imports */
// Membangun aset gambar produksi dari kurasi foto (crop + kompresi).
const sharp = require("sharp");
const fs = require("fs");
const path = require("path");

const SRC = "C:/Users/fembi/AppData/Local/hermes/cache/scratch/imi/cw";
const OUT = path.join(__dirname, "..", "public", "img");
fs.mkdirSync(OUT, { recursive: true });

// name, source, width, height, position
const jobs = [
  ["hero-main", "motogp_race-5", 2400, 1100, "centre"],
  ["hero-org", "circuit_race_s-0", 2000, 1100, "centre"],
  ["hero-event", "motogp_race-1", 2000, 1000, "centre"],
  ["hero-news", "circuit_race_s-2", 2000, 1000, "centre"],
  ["hero-gallery", "rally_car-7", 2000, 1000, "centre"],
  ["og-default", "motogp_race-5", 1200, 630, "centre"],

  ["disc-balap-motor", "motogp_race-1", 900, 1150, "centre"],
  ["disc-balap-mobil", "circuit_race_s-0", 900, 1150, "centre"],
  ["disc-karting", "karting_race-2", 900, 1150, "centre"],
  ["disc-drag", "drag_race_car-0", 900, 1150, "centre"],
  ["disc-offroad", "rally_car-7", 900, 1150, "centre"],
  ["disc-motocross", "motocross_race-10", 900, 1150, "centre"],

  ["news-1", "circuit_race_s-4", 1400, 875, "centre"],
  ["news-2", "motocross_race-12", 1400, 875, "centre"],
  ["news-3", "trophy_podium_-10", 1400, 875, "centre"],
  ["news-4", "drag_race_car-2", 1400, 875, "centre"],
  ["news-5", "formula_one_ca-13", 1400, 875, "centre"],
  ["news-6", "rally_car-2", 1400, 875, "centre"],
  ["news-7", "karting_race-6", 1400, 875, "centre"],
  ["news-8", "racing_helmet-4", 1400, 875, "centre"],

  ["event-1", "motogp_race-6", 1200, 800, "centre"],
  ["event-2", "circuit_race_s-2", 1200, 800, "centre"],
  ["event-3", "motocross_race-9", 1200, 800, "centre"],
  ["event-4", "karting_race-6", 1200, 800, "centre"],
  ["event-5", "rally_car-2", 1200, 800, "centre"],

  ["athlete-1", "motogp_race-0", 900, 1150, "centre"],
  ["athlete-2", "racing_helmet-4", 900, 1150, "centre"],
  ["athlete-3", "racing_helmet-9", 900, 1150, "centre"],
  ["athlete-4", "trophy_podium_-9", 900, 1150, "centre"],
  ["athlete-5", "trophy_podium_-2", 900, 1150, "centre"],
  ["athlete-6", "motocross_race-0", 900, 1150, "centre"],

  ["gallery-1", "race_track_aer-3", 1400, 950, "centre"],
  ["gallery-2", "trophy_podium_-3", 1400, 950, "centre"],
  ["gallery-3", "rally_car-5", 1400, 950, "centre"],
  ["gallery-4", "drag_race_car-7", 1400, 950, "centre"],
  ["gallery-5", "formula_one_ca-11", 1400, 950, "centre"],
  ["gallery-6", "motocross_race-12", 1400, 950, "centre"],
  ["gallery-7", "circuit_race_s-4", 1400, 950, "centre"],
  ["gallery-8", "trophy_podium_-10", 1400, 950, "centre"],
  ["gallery-9", "formula_one_ca-0", 1400, 950, "centre"],
  ["gallery-10", "race_track_aer-0", 1400, 950, "centre"],
  ["gallery-11", "motogp_race-5", 1400, 950, "centre"],
  ["gallery-12", "drag_race_car-3", 1400, 950, "centre"],

  ["result-1", "circuit_race_s-4", 1400, 875, "centre"],
  ["result-2", "motocross_race-9", 1400, 875, "centre"],
  ["result-3", "karting_race-2", 1400, 875, "centre"],

  ["profile-visi", "circuit_race_s-2", 1200, 1400, "centre"],
  ["profile-sejarah", "formula_one_ca-0", 1200, 1500, "centre"],
];

(async () => {
  let ok = 0, fail = [];
  for (const [name, src, w, h, pos] of jobs) {
    const p = path.join(SRC, src + ".jpg");
    if (!fs.existsSync(p)) { fail.push(src); continue; }
    try {
      await sharp(p)
        .resize(w, h, { fit: "cover", position: pos })
        .modulate({ saturation: 0.96, brightness: 0.99 })
        .jpeg({ quality: 84, progressive: true, mozjpeg: true })
        .toFile(path.join(OUT, name + ".jpg"));
      ok++;
    } catch (e) { fail.push(src + ":" + e.message); }
  }
  console.log("generated", ok, "failed", fail);
})();
