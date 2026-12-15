<!-- title: The duo command | summary: List apps, check for updates and install from Terminal. | order: 5 -->

The `duo` command shares the Mac app’s update engine and its ignore and skip lists. Building it with `make cli` from the source repository requires Xcode and Developer ID signing.

## Check this Mac

```sh
duo list
duo check --source sparkle
duo check --json
```

`duo list` lists installed apps and tools offline. For local checks, only `duo check` accepts `--source`. Separate multiple sources with commas, as in `sparkle,github`. Both commands accept `--include-hidden`.

The output of `duo check --json` starts with the schema version and command. Each subsequent line describes an app or tool. Some rows report an incomplete check.

## Install and troubleshoot

```sh
duo install Cursor
duo doctor
duo backups
```

Replace `Cursor` with an app or tool name. Use the Mac app for App Store updates. If another install holds the lock, wait for it to finish. `duo doctor` checks installation requirements and `duo backups` lists saved copies.

## Check a Linux host

`duo remote check` reads package updates over SSH. Supply `--host` and either `--existing` with the absolute path to the remote CLI or `--manifest` with the local manifest file. Choose `--source apt` or `--source dnf5` to select the package manager.

`duo remote sync` requires `--host` and `--manifest` to copy and verify the CLI separately. Neither command upgrades system packages. Run `duo help` for the full syntax.
