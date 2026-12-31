#!/bin/zsh
cd -- "${0:A:h}" || exit 1
umask 077
if [[ ! -x ./tools/bin/momo-prep ]]; then
  print -u2 '尚未建置本機工具。請在專案根目錄執行 sh tools/build-local.sh，詳見 docs/backup.md。'
  exit 1
fi
exec ./tools/bin/momo-prep probe
