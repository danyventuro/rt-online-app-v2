# syntax=docker/dockerfile:1.7

# ───── Stage 1: Build ─────
FROM node:22-alpine AS build
WORKDIR /app

# Manifest first — lets Docker reuse the install layer when only source changes
COPY package.json yarn.lock ./

# Cache baru terpisah dari cache lama yang korup; sharing=locked mencegah build
# Jenkins paralel mengekstrak paket yang sama secara bersamaan.
RUN --mount=type=cache,id=rtonline-app-yarn-v2,target=/usr/local/share/.cache/yarn,sharing=locked \
    yarn install --frozen-lockfile --network-timeout 300000

COPY . .

# Vite inlines env at build time. `.env.prod` never existed in this repo, so the
# image build failed here — `.env.staging` is the file that is actually kept.
COPY .env.production .env

# Prefiks subpath produksi (rtonline.id/info/*). Dibaca vite.config.ts sebagai
# `base` lewat process.env — lihat komentar di sana soal kenapa bukan file .env.
# Dockerfile.staging sengaja tidak men-set ini: staging tetap dilayani di root.
ENV VITE_BASE_PATH=/info/

RUN yarn build

# ───── Stage 2: Serve ─────
FROM nginx:1.27-alpine AS runtime

RUN rm /etc/nginx/conf.d/default.conf
# Tetap template (bukan conf statis) supaya entrypoint nginx tinggal meng-envsubst
# kalau nanti ada nilai per-environment lagi; sekarang isinya sudah statis karena
# BE dipanggil langsung dari browser lewat domain publiknya.
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
# Dipakai template buat melempar crawler ke prerender OG (lihat nginx.conf.template).
# Harus sama dengan VITE_REPORT_SERVER_URL di .env.production.
ENV OG_API_BASE=https://api-rtonline.venturo.id
COPY --from=build /app/dist /usr/share/nginx/html

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1/ >/dev/null 2>&1 || exit 1

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
