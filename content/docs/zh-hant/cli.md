<!-- title: duo 指令 | summary: 在「終端機」列出 App、檢查並安裝更新。 | order: 5 -->

`duo` 指令與 Mac 版 App 共用更新引擎、忽略清單和略過清單。若要從原始碼儲存庫使用 `make cli` 建置，需要 Xcode 和 Developer ID 簽章。

## 檢查這部 Mac

```sh
duo list
duo check --source sparkle
duo check --json
```

`duo list` 可離線列出已安裝的 App 和工具。檢查本機時，只有 `duo check` 支援 `--source`。多個來源請用逗號分隔，例如 `sparkle,github`。兩個指令都支援 `--include-hidden`。

`duo check --json` 的輸出開頭會列出資料結構版本和指令，之後每行列出一個 App 或工具的資訊。部分列會指出檢查尚未完成。

## 安裝與疑難排解

```sh
duo install Cursor
duo doctor
duo backups
```

請將 `Cursor` 換成 App 或工具的名稱。App Store 更新請使用 Mac 版 App。如果其他安裝作業已取得安裝鎖定，請等待該作業完成。`duo doctor` 會檢查是否符合安裝需求，`duo backups` 會列出已儲存的備份。

## 檢查 Linux 主機

`duo remote check` 會透過 SSH 讀取套件更新資訊。請提供 `--host`，並選擇用 `--existing` 指定遠端 CLI 的絕對路徑，或用 `--manifest` 指定本機的資訊清單檔案。使用 `--source apt` 或 `--source dnf5` 選擇套件管理工具。

如要單獨複製並驗證 CLI，請使用 `duo remote sync`，並提供 `--host` 和 `--manifest`。這兩個指令都不會升級系統套件。執行 `duo help` 可查看完整語法。
