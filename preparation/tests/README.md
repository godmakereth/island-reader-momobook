# 本機工具整合測試

這項測試執行 `momo-prep verify`、`momo-prep readback` 和它叫用的 `momo-verify`。請依[建置說明](../../docs/backup.md)備妥 Cargo 相依套件，再從專案根目錄執行。

```sh
sh tools/build-local.sh
cargo test --offline --locked --release --manifest-path preparation/Cargo.toml --test verify -- --ignored
```

因為要測已放入 `tools/bin/` 的版本，一般測試會略過此項，需明確加上 `--ignored`。測試會把兩個執行檔複製到本機暫存目錄，並在該處建立與清除合成資料。不讀寫「原廠備份」，不啟動 ADB 或 Rockchip 工具。

- 兩輪各模擬 4 MiB 前段、14 個關鍵分區和 128 MiB 的 super。每槽開機映像為 96 MiB。使用稀疏檔，兩輪邏輯長度合計約 652 MiB。
- 對照獨立產生的 33 行清單和清單識別碼，檢查正常檔案可以通過。
- 只改一輪 super 最後一個位元組時，兩輪摘要必須不一致。若兩輪同時改成相同內容，仍須和原本的清單核對並拒絕。
- 裝置紀錄內容改變、清單截斷或遺失波形檔也必須拒絕。
- 若驗證器已經被替換，即使在執行時傳入替換後檔案的摘要，程式仍須拒絕。

這些都是程式行為測試。開機映像與 super 只有模擬的結構，無法在真機開機或刷回，沒有從裝置讀取過任何資料。

讀回檢查以合成檔案測試。拒絕拿原始 A 目錄當讀回檔，接受內容相符的獨立檔案，並確認讀回 boot_a 有一個位元組不同就會失敗。程式無法鑑別獨立檔案的來源，仍要保留實機讀取紀錄。
