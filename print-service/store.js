const fs = require("node:fs");
const path = require("node:path");

function getStorePath(userDataDir) {
  return path.join(userDataDir, "imi-print-service-store.json");
}

const DEFAULT_STATE = {
  settings: {
    websiteUrl: "https://imibanten.com",
    deviceToken: "",
    printerName: "",
    pvcSideMode: "duplex", // duplex | front-only | back-only
    pollIntervalMs: 3000,
    autoStart: true,
  },
  pendingReports: [], // jobs printed/failed locally whose completion hasn't synced to server yet
  localQueue: [], // jobs claimed but not yet sent to spooler (survives crash/disconnect)
  history: [], // local print history (most recent first, max 200)
};

function loadStore(userDataDir) {
  const file = getStorePath(userDataDir);
  try {
    if (!fs.existsSync(file)) {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, JSON.stringify(DEFAULT_STATE, null, 2), "utf8");
      return structuredClone(DEFAULT_STATE);
    }
    const raw = JSON.parse(fs.readFileSync(file, "utf8"));
    return {
      settings: { ...DEFAULT_STATE.settings, ...(raw.settings || {}) },
      pendingReports: Array.isArray(raw.pendingReports) ? raw.pendingReports : [],
      localQueue: Array.isArray(raw.localQueue) ? raw.localQueue : [],
      history: Array.isArray(raw.history) ? raw.history : [],
    };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

function saveStore(userDataDir, state) {
  const file = getStorePath(userDataDir);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const trimmed = {
    ...state,
    history: (state.history || []).slice(0, 200),
  };
  fs.writeFileSync(file, JSON.stringify(trimmed, null, 2), "utf8");
}

module.exports = { loadStore, saveStore, DEFAULT_STATE };
