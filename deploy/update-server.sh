#!/usr/bin/env bash
set -euo pipefail

# Skrip deploy/update produksi IMI Banten pada aaPanel / VPS
# Lokasi standar: /www/wwwroot/imibanten.brfx.my.id

export PATH="/www/server/nodejs/v24.18.0/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:$PATH"
APP_DIR="${APP_DIR:-/www/wwwroot/imibanten.brfx.my.id}"
cd "$APP_DIR"

echo "==> [1/6] Memastikan direktori uploads & backups tersedia..."
mkdir -p public/uploads backups

if [ -f "prisma/prod.db" ]; then
  STAMP=$(date +"%Y%m%d-%H%M%S")
  cp "prisma/prod.db" "backups/prod-${STAMP}.db"
  echo "    Backup database disimpan: backups/prod-${STAMP}.db"
fi

echo "==> [2/6] Memeriksa berkas .env..."
if [ ! -f ".env" ]; then
  echo "ERROR: Berkas .env belum ada! Salin dari deploy/.env.production.example lalu isi SESSION_SECRET."
  exit 1
fi

echo "==> [3/6] Menginstal dependensi..."
if command -v pnpm >/dev/null 2>&1; then
  pnpm install --frozen-lockfile || pnpm install
  PKG_RUN="pnpm"
else
  npm ci || npm install
  PKG_RUN="npm run"
fi

echo "==> [4/6] Sinkronisasi skema Prisma ke SQLite (tanpa menghapus data lama)..."
npx prisma generate
npx prisma db push

echo "==> [5/6] Membangun aplikasi Next.js produksi..."
$PKG_RUN build

echo "==> [6/6] Me-restart proses PM2 (imi-banten di port 8200)..."
if pm2 describe imi-banten >/dev/null 2>&1; then
  pm2 restart imi-banten --update-env
else
  pm2 start deploy/ecosystem.config.js
fi
pm2 save

sleep 2
echo "==> Pengecekan kesehatan lokal (127.0.0.1:8200):"
curl -sI http://127.0.0.1:8200 | head -n 5 || true
echo "==> Deploy selesai! Buka https://imibanten.brfx.my.id"
