# Docker & Containerization Guide

This project uses a hardened, multi-stage Docker build (`Node 22 Alpine` -> unprivileged `Nginx 1.27 Alpine`) to package and serve the Angular 19 SPA (`dist/tms/browser`).

## Architecture Overview

- **`Dockerfile`**:
  - **Builder stage (`node:22-alpine`)**: Installs dependencies (`npm ci` when `package-lock.json` is present, otherwise `npm install`) and builds the Angular bundle with `BUILD_CONFIGURATION` (default `production`).
  - **Runner stage (`nginxinc/nginx-unprivileged:1.27-alpine`)**: Runs as non-root UID `101` on port `8080`, serves static assets, includes `/healthz` readiness/liveness probe, and supports optional `/api/` reverse proxying via `API_UPSTREAM`.
- **`docker/nginx/nginx.conf` & `docker/nginx/default.conf`**:
  - Disables `server_tokens`, enables gzip compression, sets security headers, caches fingerprinted static assets for 1 year (`immutable`), disables caching on `index.html`, service worker, and config JSON files, and falls back unknown paths to `/index.html` for Angular routing.
- **`docker/nginx/40-api-proxy.sh`**:
  - Startup entrypoint hook that configures `location ^~ /api/` when `API_UPSTREAM` is set (including SSE support for `/api/auth/events`).
- **`docker-compose.yml`**:
  - Runs the container with read-only root filesystem, `tmpfs` mounts for `/tmp` and `/var/cache/nginx`, dropped Linux capabilities (`cap_drop: ALL`), `no-new-privileges`, and an integrated healthcheck.

---

## First Steps (Prerequisites)

1. Install **Docker Desktop for Windows** (with WSL 2 backend enabled) and start it.
2. Verify installation in PowerShell:
   ```powershell
   docker --version
   docker compose version
   ```
3. *(Optional)* Copy `.env.example` to `.env` if you want to customize the host port, build configuration, or proxy `/api/` to a backend:
   ```powershell
   Copy-Item .env.example .env
   ```

---

## Generating the Image & Running the Container

### Option A: Using Docker Compose (Recommended)

- **Build image & start container:**
  ```powershell
  docker compose up -d --build
  # or: npm run docker:up
  ```
- **Check container health & logs:**
  ```powershell
  docker compose ps
  docker compose logs -f tms-frontend
  ```
- **Verify endpoints:**
  - App: `http://localhost:8080`
  - Health probe: `http://localhost:8080/healthz` (returns `ok`)
- **Stop & remove container:**
  ```powershell
  docker compose down
  # or: npm run docker:down
  ```

### Option B: Using Docker CLI Directly

- **Build image (production):**
  ```powershell
  docker build -t tms-frontend:latest .
  ```
- **Build image for staging or development:**
  ```powershell
  docker build --build-arg BUILD_CONFIGURATION=staging -t tms-frontend:staging .
  ```
- **Run container:**
  ```powershell
  docker run -d --name tms-frontend -p 8080:8080 tms-frontend:latest
  ```
- **Run container with `/api/` proxied to a backend:**
  ```powershell
  docker run -d --name tms-frontend -p 8080:8080 -e API_UPSTREAM=https://dev.jivonex.com tms-frontend:latest
  ```

---

## Production Roadmap

1. **Local Verification**: Build and test the container locally via `docker compose up -d --build` with `API_UPSTREAM` pointing to your dev/staging API.
2. **CI/CD Integration**: Add a GitHub Actions workflow under `.github/workflows/` to build and push tagged images (`tms-frontend:<sha>` / `<semver>`) with `BUILD_VERSION`, `VCS_REF`, and `BUILD_DATE` build args.
3. **Environment Promotion**: Promote immutable images behind an Ingress / ALB / API Gateway (leaving `API_UPSTREAM` unset so the gateway routes `/api/*` directly to backend services).
4. **Monitoring & Probes**: Point Kubernetes/ECS liveness & readiness probes to `GET /healthz` on port `8080`.
