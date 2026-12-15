<!-- title: 隱私 | summary: 瞭解哪些資料會留在 Mac 上，以及誰會收到更新請求。 | order: 4 -->

DuoUpdater 未整合分析 SDK，也不傳送遙測資料。它會直接向開發者以及 Apple、GitHub、Homebrew 和 xcodereleases.com 等服務檢查更新。對方可能從請求得知你使用的 App 和版本。

## DuoUpdater 本身的更新

`updates.duoupdater.app` 提供更新和版本說明。每日活躍安裝數只根據 DuoUpdater 本身的更新檢查來估算。這些請求包含 DuoUpdater 的版本，不含帳號、裝置識別碼或已安裝的 App 清單。

[開放原始碼的更新服務](https://github.com/jizhi0v0/duo-updater/blob/main/workers/appcast/src/index.ts) 會在記憶體中根據你的 IP 位址，從每天變動的 65,536 個群組中選出一個。服務會保留各版本的每日估計值，並捨棄分組資料，不會記錄你的 IP 位址。Cloudflare 負責處理連線，並保留自己的請求記錄。

## App 與帳號資料

- **TestFlight。** 開啟檢查並授予「完全取用磁碟」權限後，DuoUpdater 會讀取可用的建置版本，並查閱本機帳號記錄以確認 App Store 登入狀態。登入狀態只會留在你的 Mac 上。如果有較新的 iPhone 或 iPad Beta 版，DuoUpdater 可將 TestFlight 快取中的帳號和工作階段資訊，以及相對應的請求標頭讀入記憶體。這些資料只會傳送至 `testflight.apple.com`，用來檢查該建置版本的相容性。
- **GitHub。** DuoUpdater 會優先使用你儲存的權杖。如果你未儲存權杖，且已在「設定」中開啟備用方式，DuoUpdater 會依序嘗試 `GITHUB_TOKEN`、`GH_TOKEN` 和 `gh auth token`。權杖只會傳送至 `api.github.com`。
- **CleanShot X。** 啟用金鑰只會傳送至 `legit.maketheweb.io`，用來確認你的授權適用的更新管道。DuoUpdater 不會將金鑰寫入記錄或 HTTP 磁碟快取。
- **TablePlus。** DuoUpdater 會讀取 Beta 版偏好設定。如果有授權檔案，還會從 App 本機快取的暫存副本中查詢更新資格的有效日期。這些資料只會留在你的 Mac 上。
- **Xcode。** 如果你為了下載 Xcode 而登入，DuoUpdater 會在 App 內開啟 Apple 的登入頁面。你的密碼和驗證碼會直接傳送給 Apple。DuoUpdater 會將工作階段 Cookie 儲存在「鑰匙圈」和自身的網站資料儲存區，供向 Apple 發出請求時使用。DuoUpdater 每小時會檢查一次工作階段，並可嘗試在背景續期。你可以在 **設定 → Xcode** 關閉「在背景續期工作階段」，或選擇 **登出並清除**。

DuoUpdater 會將你儲存的 GitHub 權杖和 Alcove 授權存放在本機「鑰匙圈」，不會透過 iCloud 同步。如果你已設定 Alcove 授權，DuoUpdater 會使用授權和啟用資訊向 Alcove 的更新服務查詢更新。顯示廠商網頁作為版本說明時，會使用暫時的網站資料儲存區。Homebrew 圖像可能來自專案網站或 GitHub 組織的頭像。下載圖像時，對方可能得知你安裝了哪個工具。

安裝失敗的記錄儲存在本機，預設保留 30 天。 你可以在 **設定 → 診斷** 檢視報告，再決定是否分享。

## 遠端主機

如果你加入 Linux 主機，DuoUpdater 會透過 SSH 檢查 APT 或 DNF5 套件更新。主機、連接埠，以及選填的身分識別檔案路徑會儲存在本機偏好設定中。SSH 會依照這個路徑尋找金鑰。你可以為各台主機個別關閉背景檢查。複製 Linux CLI 前，DuoUpdater 會先詢問你。檢查套件時不會安裝或升級系統套件。

## 本網站

[Vercel Web Analytics](https://vercel.com/docs/analytics/privacy-policy) 使用網址、來源網頁、大致位置、瀏覽器和裝置等資料統計造訪情形。訪客識別碼會在 24 小時後捨棄。

[Vercel Speed Insights](https://vercel.com/docs/speed-insights/privacy-policy) 會衡量網頁效能，收集的資料包括網址、受影響的網頁元素、裝置、連線類型和國家。這兩個指令碼都不需要第三方 Cookie。即使兩者都遭到封鎖，網站仍可正常使用。
