<!-- title: Permissions | summary: Which macOS permissions you need for the features you use. | order: 3 -->

You can browse your apps and check most versions without granting extra access. See permission status in **Settings → Diagnostics**.

## Full Disk Access

Grant this in **System Settings → Privacy & Security → Full Disk Access** if you need these checks.

- **TestFlight.** Choose when to check betas in **Settings → General**. With checking off, DuoUpdater skips the check. With checking on but no access, it can’t read available builds. An incompatible build has a separate warning. Keeping results fresh can launch TestFlight in the background.
- **Clash Mi, CotEditor and Open Screen Sharing.** Access lets DuoUpdater read the saved update channel. Without it, checks generally follow stable releases. An installed CotEditor prerelease can still be recognised by its version.

## Installing apps

- **App Management** lets DuoUpdater replace apps installed outside the App Store. If macOS blocks a replacement, grant access in Privacy & Security and retry.
- **Background helper.** Approve it in **System Settings → General → Login Items & Extensions** for full App Store downloads. It can also install supported PKG files. Otherwise a package may open in Installer.
- **Accessibility** lets DuoUpdater use the App Store’s Updates list for region-restricted apps and close Installer windows. Ordinary full downloads don’t require it. The experimental incremental method also uses it and is hidden by default.

DuoUpdater can quit and reopen apps without Automation access. Homebrew may separately ask to control an app when a cask requests that it quit.

## Notifications

Notifications are optional. They can announce updates, report results and ask you to quit or reopen an app. Enable badges in macOS notification settings if you want a count on the Dock icon.
