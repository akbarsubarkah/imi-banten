const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("printService", {
  getState: () => ipcRenderer.invoke("get-state"),
  saveSettings: (settings) => ipcRenderer.invoke("save-settings", settings),
  refreshPrinters: () => ipcRenderer.invoke("refresh-printers"),
  testConnection: () => ipcRenderer.invoke("test-connection"),
  testPrint: () => ipcRenderer.invoke("test-print"),
  pollNow: () => ipcRenderer.invoke("poll-now"),
  retryLocalJob: (jobId) => ipcRenderer.invoke("retry-local-job", jobId),
  onStateUpdated: (cb) => {
    ipcRenderer.on("state-updated", (_event, state) => cb(state));
  },
});
