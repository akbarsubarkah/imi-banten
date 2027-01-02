const { app, BrowserWindow, Tray, Menu, ipcMain, Notification, nativeImage } = require("electron");
const path = require("node:path");
const { loadStore, saveStore } = require("./store");
const { listPrinters, printKisJob, printTestPage } = require("./win-spooler");

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
}

let mainWindow = null;
let tray = null;
let isQuitting = false;
let pollTimer = null;
let isPolling = false;

let runtime = {
  appStatus: "Aktif di Latar Belakang",
  websiteConnected: false,
  websiteMessage: "Belum diuji",
  queuedCount: 0,
  printers: [],
  activePrinter: null,
  lastPollAt: null,
  lastError: null,
  serverHistory: [],
};

function getUserData() {
  return app.getPath("userData");
}

function getFullState() {
  const store = loadStore(getUserData());
  return {
    settings: store.settings,
    localQueue: store.localQueue,
    pendingReports: store.pendingReports,
    history: store.history,
    runtime,
  };
}

function broadcastState() {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send("state-updated", getFullState());
  }
}

async function refreshPrinters() {
  try {
    const printers = await listPrinters();
    runtime.printers = printers;

    const store = loadStore(getUserData());
    if (!store.settings.printerName) {
      const pointman = printers.find((p) => p.isPointman);
      const def = printers.find((p) => p.isDefault);
      if (pointman) {
        store.settings.printerName = pointman.name;
        saveStore(getUserData(), store);
      } else if (def) {
        store.settings.printerName = def.name;
        saveStore(getUserData(), store);
      }
    }
    runtime.activePrinter = printers.find((p) => p.name === store.settings.printerName) || null;
  } catch (err) {
    runtime.lastError = `Gagal membaca printer Windows: ${err.message}`;
  }
  broadcastState();
  return runtime.printers;
}

async function apiFetch(websiteUrl, token, endpoint, options = {}) {
  const base = websiteUrl.replace(/\/+$/, "");
  const res = await fetch(`${base}${endpoint}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return { ok: res.ok, status: res.status, json, text };
}

async function flushPendingReports(store) {
  if (!store.pendingReports.length || !store.settings.deviceToken) return;
  const remaining = [];
  for (const rep of store.pendingReports) {
    try {
      const res = await apiFetch(
        store.settings.websiteUrl,
        store.settings.deviceToken,
        `/api/print-jobs/${encodeURIComponent(rep.jobId)}/complete`,
        {
          method: "POST",
          body: JSON.stringify({
            status: rep.status,
            printerName: rep.printerName,
            errorMessage: rep.errorMessage,
          }),
        }
      );
      if (!res.ok) remaining.push(rep);
    } catch {
      remaining.push(rep);
    }
  }
  store.pendingReports = remaining;
  saveStore(getUserData(), store);
}

async function processJob(job) {
  const store = loadStore(getUserData());
  const printerName = store.settings.printerName;

  // Save to localQueue first so job is never lost if power/connection drops
  if (!store.localQueue.some((j) => j.id === job.id)) {
    store.localQueue.push(job);
    saveStore(getUserData(), store);
    broadcastState();
  }

  let status = "printed";
  let errorMessage = null;
  try {
    await printKisJob({
      printerName,
      mode: job.mode,
      cropMarks: job.cropMarks,
      frontPngBase64: job.frontPngBase64,
      backPngBase64: job.backPngBase64,
      pvcSideMode: store.settings.pvcSideMode,
    });
  } catch (err) {
    status = "failed";
    errorMessage = err.message;
    runtime.lastError = err.message;
    if (Notification.isSupported()) {
      new Notification({
        title: "Gagal Mencetak KIS",
        body: `${job.kisNumber} (${job.participantName}): ${err.message}`,
      }).show();
    }
  }

  // Move from localQueue to local history (strip heavy base64 for history)
  const fresh = loadStore(getUserData());
  fresh.localQueue = fresh.localQueue.filter((j) => j.id !== job.id);
  fresh.history.unshift({
    id: job.id,
    registrationCode: job.registrationCode,
    kisNumber: job.kisNumber,
    participantName: job.participantName,
    mode: job.mode,
    status,
    isReprint: job.isReprint,
    officerName: job.officerName,
    printerName: printerName || null,
    errorMessage,
    printedAt: status === "printed" ? new Date().toISOString() : null,
    createdAt: job.createdAt,
  });

  // Report completion to website (or queue report if offline)
  try {
    const res = await apiFetch(
      fresh.settings.websiteUrl,
      fresh.settings.deviceToken,
      `/api/print-jobs/${encodeURIComponent(job.id)}/complete`,
      {
        method: "POST",
        body: JSON.stringify({ status, printerName, errorMessage }),
      }
    );
    if (!res.ok) {
      fresh.pendingReports.push({ jobId: job.id, status, printerName, errorMessage });
    }
  } catch {
    fresh.pendingReports.push({ jobId: job.id, status, printerName, errorMessage });
  }

  saveStore(getUserData(), fresh);
  broadcastState();
}

async function pollWebsite() {
  if (isPolling) return;
  const store = loadStore(getUserData());
  if (!store.settings.websiteUrl || !store.settings.deviceToken) {
    runtime.websiteConnected = false;
    runtime.websiteMessage = "Token perangkat belum diisi";
    broadcastState();
    return;
  }

  isPolling = true;
  try {
    await refreshPrinters();
    await flushPendingReports(loadStore(getUserData()));

    // First process any locally saved queued jobs
    const current = loadStore(getUserData());
    if (current.localQueue.length > 0) {
      await processJob(current.localQueue[0]);
    }

    const printerParam = encodeURIComponent(current.settings.printerName || "");
    const res = await apiFetch(
      current.settings.websiteUrl,
      current.settings.deviceToken,
      `/api/print-jobs/poll?printer=${printerParam}`
    );

    runtime.lastPollAt = new Date().toISOString();
    if (!res.ok) {
      runtime.websiteConnected = false;
      runtime.websiteMessage = res.status === 401 ? "Token perangkat tidak valid" : `HTTP ${res.status}`;
      broadcastState();
      return;
    }

    runtime.websiteConnected = true;
    runtime.websiteMessage = `Terhubung (${res.json?.device?.name || "Print Service"})`;
    runtime.queuedCount = res.json?.queuedCount ?? 0;
    runtime.serverHistory = res.json?.recentJobs ?? [];
    runtime.lastError = null;
    broadcastState();

    if (res.json?.job) {
      await processJob(res.json.job);
    }
  } catch (err) {
    runtime.websiteConnected = false;
    runtime.websiteMessage = `Terputus: ${err.message}`;
    broadcastState();
  } finally {
    isPolling = false;
  }
}

function startPollingLoop() {
  if (pollTimer) clearInterval(pollTimer);
  const store = loadStore(getUserData());
  const interval = Math.max(2000, Number(store.settings.pollIntervalMs) || 3000);
  pollTimer = setInterval(() => void pollWebsite(), interval);
  void pollWebsite();
}

function createWindow() {
  const iconPath = path.join(__dirname, "assets", "icon.png");
  mainWindow = new BrowserWindow({
    width: 1080,
    height: 760,
    minWidth: 900,
    minHeight: 620,
    title: "IMI BANTEN PRINT SERVICE",
    icon: iconPath,
    backgroundColor: "#0a0b0d",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.setMenuBarVisibility(false);
  mainWindow.loadFile(path.join(__dirname, "renderer", "index.html"));

  mainWindow.on("close", (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });
}

function createTray() {
  const iconPath = path.join(__dirname, "assets", "icon.png");
  const img = nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 });
  tray = new Tray(img);
  tray.setToolTip("IMI BANTEN PRINT SERVICE");
  const contextMenu = Menu.buildFromTemplate([
    {
      label: "Buka Dashboard",
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
        }
      },
    },
    {
      label: "Periksa Antrean Sekarang",
      click: () => void pollWebsite(),
    },
    { type: "separator" },
    {
      label: "Keluar",
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);
  tray.setContextMenu(contextMenu);
  tray.on("double-click", () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

app.on("second-instance", () => {
  if (mainWindow) {
    if (!mainWindow.isVisible()) mainWindow.show();
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

app.whenReady().then(async () => {
  const store = loadStore(getUserData());
  app.setLoginItemSettings({ openAtLogin: Boolean(store.settings.autoStart) });

  createWindow();
  createTray();
  await refreshPrinters();
  startPollingLoop();

  ipcMain.handle("get-state", () => getFullState());

  ipcMain.handle("save-settings", async (_event, nextSettings) => {
    const current = loadStore(getUserData());
    current.settings = { ...current.settings, ...nextSettings };
    saveStore(getUserData(), current);
    app.setLoginItemSettings({ openAtLogin: Boolean(current.settings.autoStart) });
    await refreshPrinters();
    startPollingLoop();
    return getFullState();
  });

  ipcMain.handle("refresh-printers", async () => {
    await refreshPrinters();
    return getFullState();
  });

  ipcMain.handle("test-connection", async () => {
    const current = loadStore(getUserData());
    if (!current.settings.websiteUrl || !current.settings.deviceToken) {
      return { ok: false, error: "URL Website dan Token Perangkat wajib diisi." };
    }
    try {
      const res = await apiFetch(
        current.settings.websiteUrl,
        current.settings.deviceToken,
        "/api/print-jobs/health"
      );
      if (!res.ok) {
        return { ok: false, error: res.json?.error || `HTTP ${res.status}` };
      }
      runtime.websiteConnected = true;
      runtime.websiteMessage = `Terhubung (${res.json.deviceName})`;
      runtime.queuedCount = res.json.queuedCount ?? 0;
      broadcastState();
      return { ok: true, data: res.json };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle("test-print", async () => {
    const current = loadStore(getUserData());
    try {
      await printTestPage(current.settings.printerName);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle("poll-now", async () => {
    await pollWebsite();
    return getFullState();
  });
});

app.on("before-quit", () => {
  isQuitting = true;
});
