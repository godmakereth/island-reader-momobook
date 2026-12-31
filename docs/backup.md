# momoBOOK 7 吋彩色版的本機備份與離線核對

**先保留書籍、筆記和閱讀進度。** 這組工具只讀取指定的系統分區，不能將書籍、筆記或帳號一併還原。原始碼庫不附韌體、Loader、裝置備份、ADB 或預先編譯的工具。合成資料測試無法證明實機可讀、可開機或可救援。

如果只想核對現有備份，完成下方的預設建置後直接使用 03 或 04，全程不需接閱讀器。只看桌面設計則無須建置這些工具。

## 在 Mac 建置

建議使用 Apple Silicon Mac、Xcode Command Line Tools 和近期穩定版 Rust。已在 Rust 1.100.0 上測過預設建置。請把專案放在不會同步至雲端的私人位置，在專案根目錄開啟終端機。保留 `preparation/` 與 `verifier/` 兩個同層目錄，前者會引用後者的 GPT 解析器和測試資料產生器。

第一次使用若缺少 Cargo 相依套件，可先在有網路的環境依兩份鎖檔取得。已經快取可跳過。

```sh
cargo fetch --locked --manifest-path verifier/Cargo.toml
cargo fetch --locked --manifest-path preparation/Cargo.toml
```

預設建置全程離線，不啟動 USB 工具。

```sh
sh tools/build-local.sh
```

腳本先編譯 `momo-verify`，計算這次產物的 SHA-256，再把摘要編入 `momo-prep`。兩者放在 `tools/bin/`，重新建置會更新該處的程式。02、03、04 在呼叫驗證器前檢查檔案及摘要。單獨執行 Cargo 建置 `momo-prep` 不會自動設定摘要，缺少或比對失敗時會停止。請從可信任的原始碼重新建置整組工具。這項檢查只能辨識建置後的檔案變動，不能驗證作者身分。

## 選用入口

Finder 雙擊對應的 `.command`。需要指定資料夾時，將整個目錄拖入終端機，按 Return 確認。保留目錄原名。

| 入口 | 前提與範圍 |
| --- | --- |
| `01-檢查閱讀器.command` | 自備下方指定的 ADB，閱讀器已授權此 Mac，且只連一台。初篩型號、韌體、Android、開機槽、電量及可見的修改跡象。通過後才會建立私人目錄 `原廠備份/` 和本次 `device.txt`。這不保證原廠狀態。 |
| `02-讀取原廠分區.command` | 另需選用 Rockchip 建置、同一台原機已處於可完整讀取的 Loader 模式，以及 01 在一小時內建立的全新目錄。低階模式無法自動驗明原機，請先核對裝置、韌體和開機槽。工具無法自動切換或載入 Loader。 |
| `03-核對備份與副本.command` | 離線選擇含 `device.txt` 和 `雙讀核對/` 的目錄。原件與加密外接硬碟上的副本各跑一次，兩者都應符合另行保存的清單識別碼。 |
| `04-核對還原讀回檔.command` | 離線先選 03 所用的備份目錄，再選復原後自原機另行讀回的獨立目錄。比對 `prefix.img`、`waveform.img`、`boot_a.img`、`boot_b.img`。工具無法證明讀回來源，仍須另測開機與功能。 |

01 僅評估彩色 ME0701-C-N、EPD108_A06、Android 11。韌體初篩接受 `MOMO_EPD108_A06_T111_V05` 的 `_b` 槽，或 `MOMO_EPD108_A06_T114_V06` 的 `_a`、`_b` 槽。電量須在 80% 以上。不符合時請停止，勿為通過檢查切槽、更新或重置。

02 每輪依主要 GPT 讀取磁碟前 4 MiB、兩槽的 `boot`、`uboot`、`vbmeta`、`dtbo`、`trust` 及 `security`、`waveform`、`misc`、`baseparameter`、`super`，共 16 份。需有兩輪容量加 2 GiB 的空間。完成時 `雙讀核對/` 內會有 `A/`、`B/` 和 `SHA256SUMS`，清單涵蓋 32 份映像與一份裝置紀錄。範圍不含 `userdata`、尾端 GPT 或其他未列分區。

**若看到「未完成」、讀回不符或任何錯誤，保留原始資料和紀錄，停止後續操作。** 這四個入口都沒有刷入或自動復原功能。請勿公開備份、裝置紀錄、連線日誌、讀回檔及相關清單。Git 忽略規則無法防止雲端同步或手動打包。

## 選用外部工具

### 01 使用的 ADB

自行向 [Google Android SDK Platform-Tools](https://developer.android.com/tools/releases/platform-tools) 取得 macOS 37.0.4，依上游條款使用。將官方套件中的 `adb` 放在 `tools/android/platform-tools/adb`。01 只接受此版預先記錄的執行檔摘要。官方最新版本若已不同，請保留離線功能，等來源與相容性重新確認，勿略過檢查。

### 02 使用的 Rockchip 工具

僅支援 macOS arm64。上游程式具備讀寫能力，專案 02 僅使用列舉和讀取。它和其他同名程式的參數可能不同，請勿混用。

1. 從 [Pine64 rkdeveloptool](https://gitlab.com/pine64-org/quartz-bsp/rkdeveloptool) 取得 Git 原始儲存庫。將下方範例中的路徑換成該儲存庫位置，於本專案根目錄用指定 commit 產生無額外目錄前綴的 tar。
2. 取得 [libusb 1.0.30 官方發行包](https://github.com/libusb/libusb/releases/tag/v1.0.30) 的 `libusb-1.0.30.tar.bz2`，放入 `tools/rockchip/src/`。選用發行包，避免代碼平台另外生成的封存檔。
3. 在兩份來源都備妥後，以 `--with-rockchip` 重新建置整組工具。

```sh
mkdir -p tools/rockchip/src
git -C "/path/to/rkdeveloptool" archive --format=tar \
  17823e99898131a234ccdb39ad114dbaeebb7fc3 > tools/rockchip/src/rkdeveloptool.tar
# 放入上述 libusb 發行包後再執行下一行
sh tools/build-local.sh --with-rockchip
```

[建置腳本](../tools/rockchip/build.sh) 在解壓縮前核對兩份來源的 SHA-256 和 Git archive 的 commit。不同封存方式可能產生不同摘要。若不符請停止並確認來源。編譯採用 Apple Clang 與靜態連結的 libusb，不會執行新產生的 USB 程式。建置完成後，`momo-prep` 同時綁定這次建置的驗證器及 `tools/rockchip/bin/rkdeveloptool` 摘要。再次執行預設建置將停用 02，即使目錄內仍留有先前的 Rockchip 工具。

上游授權文字見 [GPL-2.0](../tools/rockchip/GPL-2.0.txt) 和 [LGPL-2.1](../tools/rockchip/LGPL-2.1.txt)。這些檔案只說明相關第三方工具的授權。

## 重跑離線測試

完成預設建置後執行。最後一項會將剛建好的兩個 Rust 執行檔複製至獨立暫存目錄，產生兩輪合成檔案，驗證 03、04 的核心流程及變動拒絕行為。一般的 `cargo test` 預設略過該項。

```sh
cargo test --release --locked --offline --manifest-path verifier/Cargo.toml
cargo test --release --locked --offline --manifest-path preparation/Cargo.toml
cargo test --release --locked --offline --manifest-path preparation/Cargo.toml --test verify -- --ignored
```

另見[獨立驗證器的檢查範圍](../verifier/README.md)與[合成資料測試](../preparation/tests/README.md)。測試不會啟動 ADB、Rockchip 工具或操作實體閱讀器。
