<!-- title: 工作原理 | summary: 如何查找版本、选择更新方式。 | order: 1 -->

DuoUpdater 会扫描“应用程序”、“实用工具”和输入法文件夹，涵盖系统和当前用户的安装位置。你可以在**设置 → 文件夹**中添加其他位置。

## 查找更新

同一个应用可以安装多份。DuoUpdater 会根据每一份的安装来源和发布渠道分别检查更新。

- **App Store** — 如果安装的是 iPhone 或 iPad 应用，DuoUpdater 会检查 iOS 版本及其与 Mac 的兼容性。如果安装的是单独发布的 Mac 版，则从 Mac 产品页查询版本。
- **Homebrew** — DuoUpdater 通过 Homebrew 检查官方和第三方 cask，包括标记为 `auto_updates` 的 cask。如果 Homebrew 没有新版本，你可以为每个应用单独选择是否继续检查其他来源。
- **由其他工具管理的应用** — Setapp、TestFlight 和 JetBrains Toolbox 通常各自负责更新。对于 Xcode 测试版和候选发布版（RC），DuoUpdater 会按已安装版本的发布渠道检查更新。
- **直接下载** — DuoUpdater 会检查 Sparkle、MyGo、GitHub Releases、开发者网站和 Electron 更新清单等来源。部分来源只能提供版本信息，无法直接安装更新。

## 安装更新

对于支持直接安装的应用，默认使用**始终替换**，即使应用自带更新程序也一样。如果你希望正在运行的应用自行更新，请选择**设置 → 通用 → 自更新应用 → 运行时延后**。有些升级必须通过应用自带的更新程序完成。

从 App Store 下载完整应用需要后台助理。如果尚未授权，请启用助理后重试。部分应用会在 App Store 中打开。如果应用所属的商店地区与当前账号不同，DuoUpdater 需要“辅助功能”权限才能在 App Store 的“更新”列表中操作。

通过 cask 安装的应用通常由 Homebrew 更新。支持的安装包可由后台助理安装，也可交给 macOS 的“安装器”。

## 工具和远程主机

工作台按安装方式对 Homebrew 软件包和其他命令行工具分组。在**设置 → 远程主机**中添加 Linux 主机后，你可以通过 SSH 检查 APT 或 DNF5 更新。检查不会更改系统软件包。
