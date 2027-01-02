const el = (id) => document.getElementById(id);

let initializedInputs = false;

function renderState(state) {
  const { settings, localQueue, history, runtime } = state;

  el("appStatus").textContent = runtime.appStatus || "Aktif";
  el("webDot").className = `dot ${runtime.websiteConnected ? "ok" : "err"}`;
  el("webStatus").textContent = runtime.websiteMessage || "Terputus";

  const activePrt = runtime.activePrinter;
  if (!settings.printerName) {
    el("prtDot").className = "dot warn";
    el("prtStatus").textContent = "Belum dipilih";
  } else if (!activePrt) {
    el("prtDot").className = "dot err";
    el("prtStatus").textContent = `${settings.printerName} (Tidak ditemukan)`;
  } else if (activePrt.workOffline) {
    el("prtDot").className = "dot err";
    el("prtStatus").textContent = `${activePrt.name} (Offline)`;
  } else {
    el("prtDot").className = "dot ok";
    el("prtStatus").textContent = `${activePrt.name} (${activePrt.statusLabel})`;
  }

  el("queueCount").textContent = String((runtime.queuedCount || 0) + (localQueue?.length || 0));

  const sel = el("printerSelect");
  const prev = settings.printerName || "";
  sel.innerHTML = `<option value="">-- Pilih Printer --</option>` +
    (runtime.printers || [])
      .map(
        (p) =>
          `<option value="${p.name}" ${p.name === prev ? "selected" : ""}>${p.name} (${p.statusLabel}${
            p.isPointman ? " · Pointman" : ""
          })</option>`
      )
      .join("");

  if (!initializedInputs) {
    el("websiteUrl").value = settings.websiteUrl || "https://imibanten.com";
    el("deviceToken").value = settings.deviceToken || "";
    el("pvcSideMode").value = settings.pvcSideMode || "duplex";
    el("autoStart").checked = Boolean(settings.autoStart);
    initializedInputs = true;
  }

  const combined = [...(localQueue || []).map((j) => ({ ...j, status: "processing" })), ...(runtime.serverHistory || []), ...(history || [])];
  const seen = new Set();
  const rows = [];
  for (const item of combined) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    rows.push(item);
  }

  const tbody = el("historyBody");
  if (rows.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" style="color: var(--muted)">Belum ada riwayat cetak.</td></tr>`;
  } else {
    tbody.innerHTML = rows
      .slice(0, 25)
      .map((r) => {
        const cls = r.status === "printed" ? "b-printed" : r.status === "failed" ? "b-failed" : "b-queued";
        const time = new Date(r.printedAt || r.createdAt).toLocaleString("id-ID");
        return `<tr>
          <td><code>${String(r.id).slice(-6).toUpperCase()}</code></td>
          <td><strong>${r.kisNumber || "-"}</strong></td>
          <td>${r.participantName || "-"}</td>
          <td>${String(r.mode || "pvc").toUpperCase()}${r.isReprint ? " (Ulang)" : ""}</td>
          <td>${r.officerName || "-"}</td>
          <td>${r.printerName || "-"}</td>
          <td>${time}</td>
          <td><span class="badge ${cls}">${r.status}</span>${r.errorMessage ? `<div style="color:var(--err);font-size:10.5px">${r.errorMessage}</div>` : ""}</td>
        </tr>`;
      })
      .join("");
  }
}

el("btnRefreshPrinters").addEventListener("click", async () => {
  el("printerMsg").textContent = "Memindai printer Windows…";
  const st = await window.printService.refreshPrinters();
  renderState(st);
  el("printerMsg").textContent = `Ditemukan ${st.runtime.printers.length} printer.`;
});

el("btnSavePrinter").addEventListener("click", async () => {
  const st = await window.printService.saveSettings({
    printerName: el("printerSelect").value,
    pvcSideMode: el("pvcSideMode").value,
  });
  renderState(st);
  el("printerMsg").textContent = "Pengaturan printer disimpan.";
});

el("btnSaveConn").addEventListener("click", async () => {
  const st = await window.printService.saveSettings({
    websiteUrl: el("websiteUrl").value.trim(),
    deviceToken: el("deviceToken").value.trim(),
    autoStart: el("autoStart").checked,
  });
  renderState(st);
  el("connMsg").textContent = "Pengaturan koneksi disimpan.";
});

el("btnTestConn").addEventListener("click", async () => {
  el("connMsg").textContent = "Menguji koneksi…";
  await window.printService.saveSettings({
    websiteUrl: el("websiteUrl").value.trim(),
    deviceToken: el("deviceToken").value.trim(),
    autoStart: el("autoStart").checked,
  });
  const res = await window.printService.testConnection();
  el("connMsg").textContent = res.ok
    ? `Berhasil terhubung sebagai "${res.data.deviceName}" (${res.data.queuedCount} antrean).`
    : `Gagal: ${res.error}`;
});

el("btnTestPrint").addEventListener("click", async () => {
  el("printerMsg").textContent = "Mengirim halaman tes ke Windows Print Spooler…";
  const res = await window.printService.testPrint();
  el("printerMsg").textContent = res.ok ? "Halaman tes berhasil dikirim ke printer." : `Gagal tes printer: ${res.error}`;
});

el("btnPoll").addEventListener("click", async () => {
  const st = await window.printService.pollNow();
  renderState(st);
});

window.printService.onStateUpdated(renderState);
window.printService.getState().then(renderState);
