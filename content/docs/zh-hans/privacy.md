<!-- title: 隐私 | summary: 哪些数据留在 Mac 上，更新请求会发给谁。 | order: 4 -->

DuoUpdater 未集成数据分析 SDK，也不发送遥测数据。它直接向开发者以及 Apple、GitHub、Homebrew 和 xcodereleases.com 等服务检查更新。接收方可能从请求中得知你使用的应用及其版本。

## DuoUpdater 自身的更新

`updates.duoupdater.app` 提供更新和发布说明。只有检查 DuoUpdater 自身更新的请求会用于估算每日活跃安装量。这些请求包含 DuoUpdater 的版本号，不含账号、设备标识符或已安装应用列表。

[开源更新服务](https://github.com/jizhi0v0/duo-updater/blob/main/workers/appcast/src/index.ts)在内存中根据你的 IP 地址，将请求归入 65,536 个分组之一，分组规则每天更换。服务按版本保留每日估算结果，随后丢弃分组数据，不记录你的 IP 地址。Cloudflare 负责处理连接，并保留自己的请求日志。

## 应用和账号数据

- **TestFlight** — 开启检查并授予完全磁盘访问权限后，DuoUpdater 会读取可用的构建版本，并查看本地账号记录以确认 App Store 登录状态。登录状态仅保留在你的 Mac 上。如果有更新的 iPhone 或 iPad 测试版，DuoUpdater 可以将 TestFlight 缓存的账号和会话信息以及对应的请求头读入内存。这些信息只会发送到 `testflight.apple.com`，用于检查该构建版本的兼容性。
- **GitHub** — DuoUpdater 优先使用你保存的令牌。如果未保存令牌，且开启了**设置 → GitHub → 使用 GitHub CLI 的登录**，DuoUpdater 会依次尝试 `GITHUB_TOKEN`、`GH_TOKEN` 和 `gh auth token`。令牌只会发送到 `api.github.com`。
- **CleanShot X** — 激活密钥只会发送到 `legit.maketheweb.io`，用于检查你的许可证适用的更新渠道。DuoUpdater 不会将密钥写入日志或 HTTP 磁盘缓存。
- **TablePlus** — DuoUpdater 会读取测试版偏好设置。如果存在许可证文件，还会在应用本地缓存的临时副本中查询许可证涵盖的更新截止日期。这些信息仅保留在你的 Mac 上。
- **Xcode** — 如果你要登录以下载 Xcode，DuoUpdater 会在应用内打开 Apple 的登录页面。密码和验证码直接发送给 Apple。DuoUpdater 将会话 Cookie 保存在钥匙串和自身的网页数据存储中，用于向 Apple 发出请求。它每小时检查一次会话，并可尝试在后台续期。你可以在**设置 → Xcode**中关闭**在后台续期会话**，或选择**退出登录并清除**。

DuoUpdater 将你保存的 GitHub 令牌和 Alcove 许可证存放在本地钥匙串中，不通过 iCloud 同步。如果你已配置 Alcove 许可证，DuoUpdater 会在请求 Alcove 更新服务时使用许可证和激活信息。

显示开发者网站上的发布说明时，DuoUpdater 使用临时网页数据存储。Homebrew 工具图标可能来自项目网站或 GitHub 组织头像。获取图标时，接收方可能得知你安装了哪个工具。

安装失败记录保存在本机，默认保留 30 天。你可以在**设置 → 诊断**中查看报告，自行决定是否分享。

## 远程主机

添加 Linux 主机后，DuoUpdater 会通过 SSH 检查 APT 或 DNF5 软件包。本地偏好设置会保存主机地址、端口，以及你选填的 SSH 密钥文件路径。SSH 通过该路径读取密钥。你可以为每台主机单独关闭后台检查。复制 Linux CLI 前，DuoUpdater 会先征得你的同意。检查软件包时不会安装或升级系统软件包。

## 本网站

[Vercel Web Analytics](https://vercel.com/docs/analytics/privacy-policy) 使用网址、来源页面、大致位置、浏览器和设备等数据统计访问情况。访客标识符会在 24 小时后丢弃。

[Vercel Speed Insights](https://vercel.com/docs/speed-insights/privacy-policy) 用于衡量页面性能，收集的数据包括网址、受影响的页面元素、设备、连接类型和所在国家或地区。这两个脚本均无需第三方 Cookie。即使屏蔽两个脚本，网站仍可正常使用。
