<!-- title: 運作方式 | summary: 瞭解版本資訊的來源，以及選擇「更新」後的安裝流程。 | order: 1 -->

DuoUpdater 會掃描系統和使用者的「應用程式」資料夾、「工具程式」資料夾，以及兩個輸入法資料夾。你可以在 **設定 → 資料夾** 加入其他位置。

## 尋找更新

DuoUpdater 會檢查你安裝的 App 及其發行管道。同一個 App 如果安裝了兩份，兩者可用的更新可能不同。

- **App Store。** 如果安裝的是 iPhone 或 iPad App，DuoUpdater 會檢查 iOS 版本及其與 Mac 的相容性。如果安裝的是單獨發行的 Mac 版，則會到 Mac 產品頁面查詢版本。
- **Homebrew。** DuoUpdater 會透過 Homebrew 檢查官方和第三方的 cask，包括標示為 `auto_updates` 的 cask。如果 Homebrew 沒有較新的版本，DuoUpdater 也可能查詢其他來源。你可以為每個 App 個別設定是否查詢其他來源。
- **由其他工具管理的 App。** Setapp、TestFlight 和 JetBrains Toolbox 通常會自行處理更新。至於 Xcode 的 Beta 版和發行候選版（RC），DuoUpdater 會依照已安裝版本的發行管道檢查更新。
- **直接下載。** DuoUpdater 會查詢 Sparkle、MyGo、GitHub Releases、開發者網站和 Electron 更新資訊清單等來源。部分來源只提供版本資訊，無法直接安裝。

## 安裝更新

對於支援直接下載安裝的 App，預設為 **一律替換**，即使 App 內建更新程式也一樣。如果你希望執行中的 App 自行處理更新，請選擇 **設定 → 一般 → 自行更新的 App → 執行中時延後**。部分升級必須使用 App 內建的更新程式。

從 App Store 下載完整版本需要背景輔助程式。如果尚未核准，請啟用輔助程式後再試一次。部分 App 會在 App Store 中開啟。如果 App 所屬的商店地區與目前帳號不同，DuoUpdater 需要「輔助使用」權限才能操作 App Store 的「更新」列表。

透過 cask 安裝的 App 通常由 Homebrew 更新。支援的安裝套件可透過輔助程式安裝，也可以用 macOS「安裝程式」開啟。

## 工具與遠端主機

工作台會依安裝方式將 Homebrew 套件和其他命令列工具分組。你可以在 **設定 → 遠端主機** 加入 Linux 主機，透過 SSH 檢查 APT 或 DNF5 更新。檢查過程不會變更系統套件。
