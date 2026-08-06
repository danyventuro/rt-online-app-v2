# syntax=docker/dockerfile:1.7

# ───── Stage 1: Build ─────
FROM node:22-alpine AS build
WORKDIR /app

# Manifest first — lets Docker reuse the install layer when only source changes
COPY package.json yarn.lock ./

# BuildKit cache mount keeps the yarn cache across builds
RUN --mount=type=cache,target=/usr/local/share/.cache/yarn \
    yarn install --frozen-lockfile --network-timeout 300000

COPY . .

# Vite inlines env at build time. `.env.prod` never existed in this repo, so the
# image build failed here — `.env.staging` is the file that is actually kept.
COPY .env.staging .env

RUN yarn build

# ───── Stage 2: Serve ─────
FROM nginx:1.27-alpine AS runtime

RUN rm /etc/nginx/conf.d/default.conf
# Template, bukan conf statis: entrypoint nginx meng-envsubst isi
# /etc/nginx/templates/*.template ke /etc/nginx/conf.d saat start, sehingga host
# BE bisa diganti per environment tanpa rebuild image.
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html

# Nama service BE di docker-compose. Override saat deploy kalau BE di host lain.
ENV REPORT_API=http://rtonline-api:3001

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1/ >/dev/null 2>&1 || exit 1

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
