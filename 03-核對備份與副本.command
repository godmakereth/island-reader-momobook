#!/bin/zsh
cd -- "${0:A:h}" || exit 1
umask 077
if [[ ! -x ./tools/bin/momo-prep ]]; then
  print -u2 '尚未建置本機工具。請在專案根目錄執行 sh tools/build-local.sh，詳見 docs/backup.md。'
  exit 1
fi
print '不連接閱讀器。請將包含 device.txt 和「雙讀核對」的整個資料夾拖到這裡，再按 Return。'
if [[ -n "$1" ]]; then folder="$1"; else IFS= read -r input || exit 1; folder="${(Q)input}"; fi
[[ -n "$folder" ]] || exit 1
exec ./tools/bin/momo-prep verify "${folder% }"
