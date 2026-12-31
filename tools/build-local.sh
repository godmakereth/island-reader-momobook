#!/bin/sh
# Build pinned local tools without opening a USB connection or fetching data.
set -eu
umask 077
cd "$(dirname "$0")/.."
root=$(pwd -P)
case "$#:${1-}" in
  0:) with_rk=0 ;;
  1:--with-rockchip) with_rk=1 ;;
  *) echo 'Usage: sh tools/build-local.sh [--with-rockchip]' >&2; exit 2 ;;
esac

# Never accept a prebuilt binary or a checksum inherited from the parent shell.
unset MOMO_VERIFY_SHA256 MOMO_RK_SHA256
export CARGO_NET_OFFLINE=true
ensure_dir() {
  if [ -L "$1" ]; then
    echo "Refusing linked directory $1" >&2
    exit 1
  fi
  mkdir -p "$1"
}
checksum() {
  sum=$(/usr/bin/shasum -a 256 < "$1")
  sum=${sum%% *}
  [ "${#sum}" -eq 64 ] || exit 1
  printf '%s\n' "$sum"
}
install_tool() {
  if [ -L "$2" ] || { [ -e "$2" ] && [ ! -f "$2" ]; }; then
    echo "Refusing non-regular file $2" >&2
    exit 1
  fi
  chmod 700 "$1"
  mv -f "$1" "$2"
}
build_crate() {
  cargo build --locked --offline --release \
    --manifest-path "$1/Cargo.toml" --target-dir "$1/target"
  cp "$1/target/release/$2" "$stage/$2"
}
ensure_dir tools/bin
stage=$(mktemp -d "$root/tools/bin/.stage.XXXXXXXX")
trap 'rm -rf -- "$stage"' EXIT
trap 'exit 1' HUP INT TERM
build_crate verifier momo-verify
MOMO_VERIFY_SHA256=$(checksum "$stage/momo-verify")
export MOMO_VERIFY_SHA256
if [ "$with_rk" = 1 ]; then
  ensure_dir tools/rockchip/bin
  sh tools/rockchip/build.sh "$stage/rkdeveloptool"
  MOMO_RK_SHA256=$(checksum "$stage/rkdeveloptool")
  export MOMO_RK_SHA256
fi
build_crate preparation momo-prep

if [ "$with_rk" = 1 ]; then
  install_tool "$stage/rkdeveloptool" tools/rockchip/bin/rkdeveloptool
fi
install_tool "$stage/momo-verify" tools/bin/momo-verify
install_tool "$stage/momo-prep" tools/bin/momo-prep
printf '%s\n' "已建置 tools/bin/momo-verify 和 tools/bin/momo-prep。"
if [ "$with_rk" = 0 ]; then
  printf '%s\n' "預設建置未啟用 02。離線核對 03 和 04 不需要 USB 工具。"
fi
