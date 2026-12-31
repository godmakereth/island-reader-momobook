#!/bin/zsh
cd -- "${0:A:h}" || exit 1
umask 077
if [[ ! -x ./tools/bin/momo-prep ]]; then
  print -u2 '尚未建置本機工具。請在專案根目錄執行 sh tools/build-local.sh，詳見 docs/backup.md。'
  exit 1
fi
print '僅供同一台閱讀器已在可讀 Loader 模式時使用。這個工具不切換模式、不刷寫。'
print '請將「原廠備份」下剛建立的檢查資料夾拖到這裡，再按 Return。直接按 Return 會取消。'
if [[ -n "$1" ]]; then folder="$1"; else IFS= read -r input || exit 1; folder="${(Q)input}"; fi
[[ -n "$folder" ]] || exit 1
exec /usr/bin/caffeinate -i ./tools/bin/momo-prep capture "${folder% }"
