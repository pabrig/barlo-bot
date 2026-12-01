#!/usr/bin/env bash
set -euo pipefail

min_major=6
min_minor=0
min_patch=1

if [[ -z "${IDF_PATH:-}" ]]; then
  echo "❌ IDF_PATH no está definido. Ejecutá: source \$IDF_PATH/export.sh (o instala ESP-IDF 6.0.1+)."
  exit 2
fi

idf_py="${IDF_PATH}/tools/idf.py"
if [[ ! -f "$idf_py" ]]; then
  echo "❌ No se encontró $idf_py"
  exit 2
fi

version_line="$(python3 "$idf_py" --version 2>/dev/null | head -n1)"
if [[ -z "$version_line" ]]; then
  echo "❌ No se pudo leer la versión de idf.py"
  exit 2
fi

if [[ ! "$version_line" =~ ([0-9]+)\.([0-9]+)\.([0-9]+) ]]; then
  echo "❌ Versión IDF no reconocida: $version_line"
  exit 2
fi

major="${BASH_REMATCH[1]}"
minor="${BASH_REMATCH[2]}"
patch="${BASH_REMATCH[3]}"

ok=0
if (( major > min_major )); then ok=1; fi
if (( major == min_major && minor > min_minor )); then ok=1; fi
if (( major == min_major && minor == min_minor && patch >= min_patch )); then ok=1; fi

if (( ok != 1 )); then
  echo "❌ ESP-IDF ${major}.${minor}.${patch} < requerido ${min_major}.${min_minor}.${min_patch}"
  exit 1
fi

echo "✅ ESP-IDF ${major}.${minor}.${patch} (IDF_PATH=${IDF_PATH})"
exit 0