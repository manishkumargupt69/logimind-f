#!/bin/sh
set -eu

PROXY_INC="/tmp/api-proxy.inc"
UPSTREAM="${API_UPSTREAM:-}"

# Always initialize empty include so nginx starts cleanly without API_UPSTREAM
: > "$PROXY_INC"

if [ -n "$UPSTREAM" ]; then
    # Strip trailing slash to avoid double slashes in proxy_pass
    UPSTREAM="${UPSTREAM%/}"

    cat > "$PROXY_INC" <<EOF
location ^~ /api/ {
    proxy_pass ${UPSTREAM}/api/;
    proxy_http_version 1.1;
    proxy_set_header Host \$proxy_host;
    proxy_set_header X-Real-IP \$remote_addr;
    proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto \$scheme;
    proxy_set_header Connection "";
    proxy_ssl_server_name on;
    proxy_buffering off;
    proxy_read_timeout 3600s;
    proxy_send_timeout 3600s;
}
EOF
    echo "[entrypoint] Configured /api/ reverse proxy -> ${UPSTREAM}/api/"
else
    echo "[entrypoint] API_UPSTREAM not set; serving static SPA only."
fi
