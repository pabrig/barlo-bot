#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
XIAOZHI="${ROOT}/firmware/xiaozhi-esp32"
PROFILE_ID="xiao-esp32s3-plus"
CHECK_ONLY=0

usage() {
  echo "Uso: $0 [--check-only] [profile-id]"
  echo "  profile-id por defecto: xiao-esp32s3-plus"
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --check-only)
      CHECK_ONLY=1
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      PROFILE_ID="$1"
      shift
      ;;
  esac
done

PROFILE="${ROOT}/firmware/barlo/board-profiles/${PROFILE_ID}.json"
if [[ ! -f "$PROFILE" ]]; then
  echo "❌ Perfil no encontrado: $PROFILE" >&2
  exit 1
fi

board_type="$(python3 -c "import json,sys; d=json.load(open(sys.argv[1])); print(d['xiaozhi']['boardType'])" "$PROFILE")"
build_name="$(python3 -c "import json,sys; d=json.load(open(sys.argv[1])); print(d['xiaozhi']['buildName'])" "$PROFILE")"
transport="$(python3 -c "import json,sys; d=json.load(open(sys.argv[1])); print(d['transport'])" "$PROFILE")"

if [[ "$transport" != "websocket" ]]; then
  echo "❌ transport debe ser websocket, recibido: $transport" >&2
  exit 1
fi

list_out="$(cd "$XIAOZHI" && python3 scripts/build.py --list-boards 2>/dev/null)"
if ! echo "$list_out" | grep -q "^${board_type}$"; then
  echo "❌ boardType ${board_type} no está en build.py --list-boards" >&2
  exit 1
fi
if ! echo "$list_out" | grep -q "^  - ${build_name}$"; then
  echo "❌ buildName ${build_name} no listado bajo ${board_type}" >&2
  exit 1
fi

echo "✔ Perfil ${PROFILE_ID}: ${board_type} / ${build_name} (${transport})"
echo "  Surrogate: ver campo surrogateNote en el perfil JSON"

if (( CHECK_ONLY == 1 )); then
  exit 0
fi

"${ROOT}/scripts/idf-env-check.sh"

overlay_src="${ROOT}/firmware/barlo/overlays/bread-compact-wifi-xiao-plus.config.json"
board_dir="${XIAOZHI}/main/boards/${board_type}"
overlay_name="barlo-xiao-plus.config.json"
overlay_dst="${board_dir}/${overlay_name}"

if [[ ! -f "$overlay_src" ]]; then
  echo "❌ Overlay no encontrado: $overlay_src" >&2
  exit 1
fi

cleanup_overlay() {
  rm -f "$overlay_dst"
}
trap cleanup_overlay EXIT

cp "$overlay_src" "$overlay_dst"

echo "🔨 build.py --board ${board_type} --name ${build_name} -c ${overlay_name}"
cd "$XIAOZHI"
python3 scripts/build.py --board "${board_type}" --name "${build_name}" -c "${overlay_name}"
echo "✅ Build finalizado. Artefactos en firmware/xiaozhi-esp32/build/"