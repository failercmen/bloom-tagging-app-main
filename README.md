# Bloom Tagging App

React Router v7 SPA for multi-user Bloom tagging, backed by PocketBase.

## Local

```bash
cp .env.example .env   # VITE_POCKETBASE_URL=http://127.0.0.1:8092
npm install
npm run dev            # http://localhost:5175
```

## Coolify deploy

This folder is the deploy root (`Dockerfile` + nginx SPA).

1. Push this `app/` directory to a GitHub repo (GitHub Desktop → add local repository → publish).
2. In Coolify → **New Resource** → **GitHub** → select the repo.
3. Settings:
   - **Build Pack**: Dockerfile
   - **Base Directory**: `/` (if the repo is only this app)
   - **Ports Exposes**: `3000` (must match the container listen port)
   - **Build Argument**:
     - `VITE_POCKETBASE_URL` = `https://api.mcq.alessioferrato.it`
4. Domains: e.g. `tagging.alessioferrato.it`

If you see **Bad Gateway**, Coolify is almost always proxying the wrong port — set **Ports Exposes** to `3000`, then Redeploy.

### PocketBase CORS (required)

In [PocketBase settings](https://api.mcq.alessioferrato.it/_/#/settings) → Application → **Allowed origins**, add the UI origin, e.g.:

```
https://mcq.alessioferrato.it
```

Without that, the browser will block API calls from the UI.

### Local Docker smoke test

```bash
docker build -t bloom-ui --build-arg VITE_POCKETBASE_URL=https://api.mcq.alessioferrato.it .
docker run --rm -p 8080:3000 bloom-ui
# open http://localhost:8080
```
