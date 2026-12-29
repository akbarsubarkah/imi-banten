const fs = require("fs");
const path = require("path");
const { createServer } = require("http");
const next = require("next");

const logFile = path.join(__dirname, "startup-error.log");
const logErr = (label, err) => {
  try {
    const msg = `[${new Date().toISOString()}] ${label}: ${err && err.stack ? err.stack : String(err)}\n`;
    fs.appendFileSync(logFile, msg);
  } catch {}
};

process.on("uncaughtException", (err) => logErr("uncaughtException", err));
process.on("unhandledRejection", (err) => logErr("unhandledRejection", err));

// Pastikan permission folder (0755) dan file (0644 / 0755 untuk .node) valid setelah ekstrak zip Windows
function fixPermissions(dir) {
  try {
    if (!fs.existsSync(dir)) return;
    fs.chmodSync(dir, 0o755);
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        fixPermissions(full);
      } else {
        try {
          fs.chmodSync(full, entry.name.endsWith(".node") ? 0o755 : 0o644);
        } catch {}
      }
    }
  } catch {}
}

fixPermissions(path.join(__dirname, ".next"));
fixPermissions(path.join(__dirname, "node_modules", ".prisma"));

const dev = false;
const port = parseInt(process.env.PORT || "3000", 10);

const app = next({ dev, dir: __dirname });
const handle = app.getRequestHandler();

app
  .prepare()
  .then(() => {
    createServer((req, res) => {
      handle(req, res).catch((err) => {
        logErr("requestError", err);
        res.statusCode = 500;
        res.end("Internal Server Error");
      });
    }).listen(port, () => {
      console.log(`> Ready on port ${port}`);
    });
  })
  .catch((err) => {
    logErr("prepareError", err);
    process.exit(1);
  });
