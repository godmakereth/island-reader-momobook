# momoBOOK 7 吋彩色版｜改機前查核與相容性筆記

以下為社群紀錄摘要。此專案的裝置流程未經實機驗收，操作前請核對來源版本。

**收貨當天先驗機、留版本，看到更新提示先拍照。** 只要外盒型號、目前完整版本、更新提示的目標版本即可。照片請遮住序號、條碼、登入 QR Code 和帳號。

## 1　開箱先做這幾件事

- [ ] 核對盒標。下列案例是彩色機 `ME0701-C-N`，韌體含 `EPD108_A06`。若是 `A03` 黑白版或其他型號，停止套用本指南。
- [ ] 充到 80% 以上，準備能傳資料的 USB-C 線。先檢查螢幕壓痕、亮暗點、冷暖前光、四角觸控、兩個翻頁鍵、充電及傳輸。有瑕疵先處理退換或維修。
- [ ] 若可進主畫面，到 **設定 → 關於** 記下完整系統版本。若首次設定要求連 Wi-Fi 並先更新，記錄提示中的**目標版本**，先停在確認畫面。已經開始安裝就讓它完成，不要強制斷電。[首次開機實拍紀錄](https://www.readwithpro.com/blog/momobook-7-color-999-unboxing)
- [ ] 先不要大量匯書或登入其他書城。若已有本機文件、筆記、閱讀進度，先備份並確認可讀或已同步。**社群常用的「系統重置」會清除本機資料。**

| 收貨紀錄 | 實機結果 |
| --- | --- |
| 外盒型號、目前完整版本 | 待確認 |
| 更新提示的目標版本（若有） | 待確認 |
| 硬體檢查、有無需要保留的資料 | 待確認 |
| Android 版本、目前開機槽、備份驗證 | 待確認 |

## 2　用完整版本選路線

| 彩色機韌體 | 公開實測與建議 |
| --- | --- |
| `MOMO_EPD108_A06_T58_V02` | [LZ 的案例](https://github.com/LZ-cpu326/momobook-open)進得了工程模式，但 Mac 或 PC 所需的 ADB 偵錯連線沒開。作者用原廠更新到 V05 後才成功。先核對原廠現在提供哪版，不能假設仍可選 V05。 |
| `MOMO_EPD108_A06_T111_V05` | [q0821 的 Apple Silicon 實測](https://github.com/q0821/momobook-v05-open)限定目前開機槽為 `_b`。若相符，可留在這版評估。若是 `_a`，不要切槽遷就工具。 |
| `MOMO_EPD108_A06_T114_V06` | [winstonjoe 的 Windows 案例](https://github.com/winstonjoe-prog/momobook-color-v06-open)明列 T114、`_a`。[YCH81 的 Mac 紀錄](https://github.com/YCH81/momobook-autokit/blob/main/AI-RUNBOOK.md)自述在 Apple Silicon 上完成彩色 V06，檢查條件接受多種 T 編號和兩個槽位，未逐一證實所有組合。按本機結果複核，不必為了套 V05 工具降版。 |
| 其他 T 編號、其他版本、看不清楚 | 先保留現況。這次未找到足以直接套用到這些組合的實測。 |

**V05 工具要先檢查的地方**　[備份程式](https://github.com/q0821/momobook-v05-open/blob/509bdacbee6a3384a4ca8a93778f974f2f350799/備份14分區.command#L82)每次建立新目錄，但[刷機程式第 33–34 行](https://github.com/q0821/momobook-v05-open/blob/509bdacbee6a3384a4ca8a93778f974f2f350799/1_解鎖與Root.command#L33-L34)和[還原程式第 26–27 行](https://github.com/q0821/momobook-v05-open/blob/509bdacbee6a3384a4ca8a93778f974f2f350799/還原原廠boot_b.command#L26-L27)指定了作者的備份目錄和固定 SHA-256。先確認兩者指向本機已驗證的原始備份。校驗不符先找原因，不要刪除檢查或下載別人的映像來湊。

## 3　Mac 如何辨識閱讀器

公開版僅提供原始碼。外部工具與來源核對方式見[備份說明](backup.md)。實機連線和完整分區讀取尚待驗證。

請在自己擁有的裝置上使用已獲授權的 ADB 連線。不要為查版本而重置系統。請確認只接一台閱讀器，辨識到的裝置必須與實機相符。

下列查詢僅讀取資訊。兩套文件使用的韌體欄位不同，兩個都查。若資訊空白或衝突，先對照機身畫面，別猜開機槽。

```sh
adb shell getprop ro.product.model
adb shell getprop ro.fota.version
adb shell getprop ro.fota.display.version
adb shell getprop ro.build.version.release
adb shell getprop ro.boot.slot_suffix
adb shell dumpsys battery
```

## 4　從備份到改完，分階段檢查

1. **備份原廠系統。** 確認 Android 11、完整版本和當前開機槽。依對應版本的 Rockchip 流程，讀取分區表（GPT）、兩槽開機映像、驗證資料、電子紙顯示波形 `waveform` 等關鍵分區。讀兩次，核對大小、檔案結構和 SHA-256，再另存一份到外接硬碟。這些分區備份無法取代個人檔案備份。
2. **先驗證能否還原。** 有案例兩次都讀到整片 `0xCC`，雜湊仍完全相同。也要檢查開機映像的 `ANDROID!` 標頭及內容。若無法確認本機原檔、槽位、工具可辨識裝置和復原方式，停在備份階段。另一槽可能仍是舊系統，不能當作保證可用的備援。
3. **核對裝置與開機槽。** 此專案沒有提供寫入工具。切勿混用其他裝置或不同槽的映像。若不確定是否能復原，請停止並參考[故障處理](recovery.md)與 [Magisk 官方警告](https://topjohnwu.github.io/Magisk/install.html)。
4. **先裝一個桌面與 KOReader。** 測試重開機、回首頁、休眠喚醒、翻頁鍵和原廠書城。用自己的一本 EPUB、一本 PDF 試讀，檢查直排、注音、圖片縮放與進度。再依需求逐一加讀墨、HyRead 3 或 Kobo，實測登入、下載與離線開書。[V05 曾有兩個第三方桌面造成重啟的回報](https://github.com/LZ-cpu326/momobook-open/issues/1)，[各 App 相容紀錄](https://github.com/ilshang2/momobook-tune/blob/main/docs/COMPAT.md)也有版本差異。
5. **最後再調校。** 只有 2 GB RAM，建議先省略整套 Google 服務、雲端帳號和額外常駐工具。需要再評估 [momotune](https://github.com/ilshang2/momobook-tune) 的刷新與殘影設定。部分功能可免 Root 操作，但原廠機能否安裝仍未確認。

## 5　風險與替代做法

- 具體保固條件請參閱[原廠公告](https://www.momoshop.com.tw/edm/cmmedm.jsp?npn=1vEIkvHyxq26)。重置會清除資料，系統修改可能使裝置無法啟動。
- 部分方案給 USB 偵錯連線很高的權限。只連可信任的電腦，不開網路偵錯，不把金融帳號放在改機閱讀器上。改完後先確認復原管道，再檢查偵錯及 App 授權。原廠更新可能切換開機槽，更新前先確認相容性及復原方式。
- 如果只想看自己製作的無 DRM EPUB、PDF，[原廠已支援 USB 和 Wi-Fi 匯入](https://momobook.momoshop.com.tw/)。可先用副本驗證排版，再決定是否需要 KOReader 等第三方 App。
