#!/bin/sh
# Esegue un comando nel container Playwright (rete host → raggiunge l'istanza di sviluppo su localhost).
# Impostazioni dell'istanza locale (URL, credenziali, album di riferimento) in tools/local.env, non versionato.
cd "$(dirname "$0")/.." || exit 1
[ -f tools/local.env ] && . tools/local.env
exec docker run --rm --network host -u 1000:1000 -e HOME=/tmp \
  -e THEME="${THEME:-}" -e ND_URL="${ND_URL:-}" -e ND_PROD_URL="${ND_PROD_URL:-}" \
  -e ND_USER="${ND_USER:-}" -e ND_PASS="${ND_PASS:-}" -e ND_TEST_ALBUM="${ND_TEST_ALBUM:-}" \
  -v "$PWD":/t -w /t mcr.microsoft.com/playwright:v1.57.0-noble "$@"
