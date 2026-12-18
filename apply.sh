#!/bin/sh
# Copia i temi (theme/) nei sorgenti di Navidrome, li registra in themes/index.js e applica le patch (patches/).
# Idempotente.
# Uso: ./apply.sh [percorso-sorgenti-navidrome]
set -eu
HERE=$(cd "$(dirname "$0")" && pwd)
ND=${1:-"$HERE/../.local/src/navidrome"}
T="$ND/ui/src/themes"
[ -f "$T/index.js" ] || { echo "themes/index.js non trovato in $T" >&2; exit 1; }
rm -rf "$T/byloth"
cp -r "$HERE/theme/src/byloth" "$T/byloth"
# Famiglia di temi: file → chiave in themes/index.js (la chiave è ciò che il browser salva come preferenza)
for pair in bylothTheme:BylothTheme bylothLightTheme:BylothLightTheme frangagDarkTheme:FrangagDarkTheme frangagLightTheme:FrangagLightTheme; do
  file=${pair%%:*}; key=${pair##*:}
  cp "$HERE/theme/src/$file.js" "$T/$file.js"
  if ! grep -q "^import $key " "$T/index.js"; then
    sed -i "/^import SolarizedLightTheme/a import $key from './$file'" "$T/index.js"
  fi
  if ! grep -q "^  $key,$" "$T/index.js"; then
    # voci dopo i due temi classici, nell'ordine della famiglia
    if grep -q "^  // Byloth (tema personale" "$T/index.js"; then
      last=$(grep -n "^  \(BylothTheme\|BylothLightTheme\|FrangagDarkTheme\|FrangagLightTheme\),$" "$T/index.js" | tail -1 | cut -d: -f1)
      sed -i "${last}a \  $key," "$T/index.js"
    else
      sed -i "s/^  DarkTheme,$/  DarkTheme,\n\n  \/\/ Byloth (tema personale, vedi theme\/ nel progetto)\n  $key,/" "$T/index.js"
    fi
  fi
done
# Patch ai sorgenti di Navidrome (menu: gruppi Artisti/Tracce, apertura esclusiva, divisori, copertine playlist).
# Idempotente: se è già applicata non fa nulla; se non si applica (nuova versione di Navidrome) si ferma.
for P in "$HERE"/patches/*.patch; do
  [ -f "$P" ] || continue
  if git -C "$ND" apply --reverse --check "$P" 2>/dev/null; then
    echo "patch già applicata: $(basename "$P")"
  else
    git -C "$ND" apply "$P" && echo "patch applicata: $(basename "$P")"
  fi
done
grep -n "Byloth" "$T/index.js"
