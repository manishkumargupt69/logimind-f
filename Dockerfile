# syntax=docker/dockerfile:1

# ==============================================================================
# Stage 1: Build Angular Application
# ==============================================================================
FROM node:22-alpine AS builder

WORKDIR /app

ARG BUILD_CONFIGURATION=production
ARG NODE_OPTIONS=--max-old-space-size=4096

ENV NODE_OPTIONS=${NODE_OPTIONS} \
    NG_CLI_ANALYTICS=false

# Install dependencies first for optimal layer caching.
# Supports both lockfile-pinned builds (npm ci) and clean checkouts where
# package-lock.json is gitignored (npm install).
COPY package.json package-lock.json* ./
RUN --mount=type=cache,target=/root/.npm \
    if [ -f package-lock.json ]; then \
        npm ci --no-audit --no-fund; \
    else \
        npm install --no-audit --no-fund; \
    fi

# Copy application source (filtered by .dockerignore)
COPY . .

# Build Angular bundle into dist/tms/browser
RUN npx ng build --configuration=${BUILD_CONFIGURATION}

# ==============================================================================
# Stage 2: Unprivileged Nginx Runtime
# ==============================================================================
FROM nginxinc/nginx-unprivileged:1.27-alpine AS runner

ARG BUILD_VERSION=0.0.0
ARG VCS_REF=unknown
ARG BUILD_DATE=unknown

LABEL org.opencontainers.image.title="tms-frontend" \
      org.opencontainers.image.description="Jivonex TMS Angular 19 Frontend" \
      org.opencontainers.image.version="${BUILD_VERSION}" \
      org.opencontainers.image.revision="${VCS_REF}" \
      org.opencontainers.image.created="${BUILD_DATE}"

ENV API_UPSTREAM=""

USER root

# Copy Nginx configuration and startup hook (strip any CRLF from Windows checkouts)
COPY docker/nginx/nginx.conf /etc/nginx/nginx.conf
COPY docker/nginx/default.conf /etc/nginx/conf.d/default.conf
COPY docker/nginx/40-api-proxy.sh /docker-entrypoint.d/40-api-proxy.sh
RUN sed -i 's/\r$//' /docker-entrypoint.d/40-api-proxy.sh \
    && chmod 0755 /docker-entrypoint.d/40-api-proxy.sh

# Copy compiled Angular browser bundle
COPY --from=builder --chown=101:0 /app/dist/tms/browser /usr/share/nginx/html

USER 101

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD wget -qO- http://127.0.0.1:8080/healthz >/dev/null 2>&1 || exit 1

CMD ["nginx", "-g", "daemon off;"]
