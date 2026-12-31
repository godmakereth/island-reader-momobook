#!/bin/zsh
cd -- "${0:A:h}" || exit 1
umask 077
if [[ ! -x ./tools/bin/momo-prep ]]; then
  print -u2 '尚未建置本機工具。請在專案根目錄執行 sh tools/build-local.sh，詳見 docs/backup.md。'
  exit 1
fi
print '純離線核對，不執行刷寫。先拖入備份目錄，應包含 device.txt 和「雙讀核對」。'
if [[ -n "$1" ]]; then folder="$1"; else IFS= read -r input || exit 1; folder="${(Q)input}"; fi
[[ -n "$folder" ]] || exit 1
print '再拖入復原後從原機讀出的獨立目錄，含 prefix、waveform、boot_a 和 boot_b 四份 .img。'
if [[ -n "$2" ]]; then after="$2"; else IFS= read -r input || exit 1; after="${(Q)input}"; fi
[[ -n "$after" ]] || exit 1
exec ./tools/bin/momo-prep readback "${folder% }" "${after% }"
