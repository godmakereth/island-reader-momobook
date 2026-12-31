#!/bin/sh
# Rebuild the pinned Pine64 CLI offline on Apple Silicon. No device operations.
set -eu
export PATH=/usr/bin:/bin:/usr/sbin:/sbin
export LC_ALL=C
umask 077
cd "$(dirname "$0")"
here=$(pwd -P)
if [ "$(uname -sm)" != "Darwin arm64" ] || [ "$#" -gt 1 ]; then
  echo 'Requires macOS arm64. Usage: sh build.sh [new-output-path]' >&2
  exit 2
fi
target=${1:-"$here/bin/rkdeveloptool"}
case "$target" in
  /*) ;;
  *) target="$here/$target" ;;
esac
if [ -e "$target" ] || [ -L "$target" ]; then
  echo 'Output already exists. Choose a fresh path to avoid replacing the verified binary.' >&2
  exit 2
fi
shasum -a 256 -c <<'EXPECTED'
fea36f34f9156400209595e300840767ab1a385ede1dc7ee893015aea9c6dbaf  src/libusb-1.0.30.tar.bz2
a159fcce3e21d38703c4f4eb6f57829bf83ecde436b38215189f6f55cb1fa63c  src/rkdeveloptool.tar
EXPECTED
[ "$(git get-tar-commit-id < src/rkdeveloptool.tar)" = 17823e99898131a234ccdb39ad114dbaeebb7fc3 ]
work=$(mktemp -d /private/tmp/rockchip-build.XXXXXXXX)
trap 'cd "$here" && rm -rf -- "$work"' EXIT
trap 'exit 1' HUP INT TERM
cd "$work"
mkdir source
tar -xf "$here/src/rkdeveloptool.tar" -C source
tar -xjf "$here/src/libusb-1.0.30.tar.bz2"
(
  cd libusb-1.0.30
  # The libtool configure check can fail to query kern.argmax in a sandbox.
  lt_cv_sys_max_cmd_len=32768 CFLAGS="-O2 -arch arm64" CC=clang \
    ./configure --quiet --disable-shared --enable-static --prefix="$work/local"
  make -s -C libusb -j4
)
# CMakeLists.txt uses C++11, all root *.cpp, libusb, iconv and one generated header.
grep -Fq 'project (${PROJECT_NAME} VERSION 1.0.0)' source/CMakeLists.txt
sed 's/@PROJECT_VERSION@/1.0.0/g' source/config.h.in > config.h
clang++ -arch arm64 -std=c++11 -O3 -DNDEBUG -I. -Isource -Ilibusb-1.0.30/libusb \
  source/*.cpp libusb-1.0.30/libusb/.libs/libusb-1.0.a -liconv -lobjc \
  -framework IOKit -framework CoreFoundation -framework Security -o rkdeveloptool
# Even --version and --help initialize USB. Do not run the upstream CLI here.
mkdir -p "$here/bin"
cp -n rkdeveloptool "$target"
cmp rkdeveloptool "$target"
shasum -a 256 "$target"
