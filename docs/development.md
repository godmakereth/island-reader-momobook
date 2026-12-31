# 本機建置與測試

請從儲存庫根目錄執行指令。三套介面共用一份 `package-lock.json`，使用 Node.js 20 以上與 npm。建置只會產生離線 HTML，無須連接閱讀器或登入書城。

## 建置

```sh
npm ci --ignore-scripts
npm run build
```

`npm run build` 先執行 `npm run check`，以 TypeScript 嚴格模式檢查三套原始碼，再打包程式、樣書與圖片。只檢查型別時可單獨執行 `npm run check`。

| 原始碼 | 產生的檔案 | 用途 |
| --- | --- | --- |
| `island/` | `島讀・虎爺閱讀桌面.html` | 島讀主畫面與操作預覽 |
| `island/` | `island/預覽/晨光虎爺手帳.html` | 同一份島讀頁面，供圖集連結 |
| `island/` | `island/預覽/定案總覽.html` | 12 張定案截圖，可放大及翻閱 |
| `tide/` | `汐頁・閱讀桌面.html` | 汐頁海線版 |
| `studies/` | `閱讀桌面・四款比較.html` | 墨嶺、冊間、方寸、日和的並排比較 |

直接用瀏覽器開啟 HTML 即可。若要保留頁面間的連結，圖集與 `晨光虎爺手帳.html` 要放在同一層，四款比較與汐頁也要放在同一層。瀏覽器可能按本機檔案路徑分開儲存設定及進度。

島讀沿用 `studies/` 的閱讀元件、樣書、圖示、書封和版面樣式。三套介面會從根目錄讀取 `順遂・TAIWAN.png`、`順遂・TAIWAN待機.png` 或 `汐頁首頁.png`。圖集由 `island/預覽/定案/` 的 `01.png` 至 `12.png` 組成。上述圖片都是建置輸入，請保留檔名與相對位置。

## 執行測試

曆法測試可在安裝 npm 套件後直接執行，無須開啟瀏覽器。

```sh
npm run test:calendar
```

完整測試會重新建置，再依序執行曆法與三套介面的測試。首次執行前，若未使用本機 Chrome，請安裝對應的 Playwright Chromium。

```sh
npx playwright install chromium
npm test
```

也可以將環境變數 `CHROME_BIN` 設為本機 Chrome 或 Chromium 執行檔的完整路徑，再執行 `npm test`。Linux 需要瀏覽器的系統相依套件和繁體中文字型，例如 Noto Sans CJK TC、Noto Serif CJK TC。不同瀏覽器版本與字型可能影響換行和截圖。

若已完成建置，可分組執行瀏覽器測試。修改程式或素材後，請先重跑 `npm run build`。

| 指令 | 檢查內容 |
| --- | --- |
| `npm run test:tide` | 汐頁的書櫃、閱讀、書籤、待機切換、設定保存與視窗尺寸 |
| `npm run test:studies` | 四款並排及單獨操作、收藏、灰階、橫直排與共用待機畫面 |
| `npm run test:island` | 島讀的滑鼠及觸控操作、跨年換日、控制中心、書櫃、書籤、書城、五款待機和圖集 |

所有測試截圖寫入 `test-results/` 下的 `tide/`、`studies/` 或 `island/`。島讀重新擷取的 12 張畫面存放在 `test-results/island/定案/`，可與原圖並排檢查。測試不會替換原圖或圖集素材。瀏覽器測試使用離線環境，涵蓋 HTML 預覽的操作，實機刷新、傳書及書城登入仍需另行驗證。
