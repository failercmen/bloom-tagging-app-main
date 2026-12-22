# Bloom Tagging UI — static SPA for Coolify / any Docker host.
# Build arg VITE_POCKETBASE_URL is baked in at build time (Vite).

FROM node:22-alpine AS build
WORKDIR /app

ARG VITE_POCKETBASE_URL=https://api.mcq.alessioferrato.it
ENV VITE_POCKETBASE_URL=$VITE_POCKETBASE_URL

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/build/client /usr/share/nginx/html
# Coolify "Ports Exposes" must match this:
EXPOSE 3000
