<!-- title: duo 命令 | summary: 在“终端”中列出应用、检查并安装更新。 | order: 5 -->

`duo` 命令与 Mac 应用共用更新引擎、忽略列表和跳过列表。在源码仓库中使用 `make cli` 构建命令行工具需要 Xcode 和 Developer ID 签名。

## 检查这台 Mac

```sh
duo list
duo check --source sparkle
duo check --json
```

`duo list` 可以离线列出已安装的应用和工具。在这两个本机命令中，只有 `duo check` 支持 `--source`。指定多个来源时用英文逗号分隔，例如 `sparkle,github`。这两个命令都支持 `--include-hidden`。

`duo check --json` 的输出首行包含数据结构版本和命令。之后每行对应一个应用或工具，部分行会注明检查未完成。

## 安装更新和排查问题

```sh
duo install Cursor
duo doctor
duo backups
```

将 `Cursor` 替换为应用或工具的名称。App Store 更新请使用 Mac 应用安装。如果已有安装任务正在进行，请等它完成。`duo doctor` 用于检查安装条件，`duo backups` 用于列出已保存的副本。

## 检查 Linux 主机

`duo remote check` 通过 SSH 读取软件包更新信息。使用 `--host` 指定主机，再用 `--existing` 指定远程 CLI 的绝对路径，或用 `--manifest` 指定本地清单文件。使用 `--source apt` 或 `--source dnf5` 选择软件包管理器。

要单独复制并验证 CLI，请运行 `duo remote sync`，同时指定 `--host` 和 `--manifest`。这两个远程命令都不会升级系统软件包。运行 `duo help` 查看完整语法。
