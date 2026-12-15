<!-- title: How it works | summary: Where versions come from and what happens when you choose Update. | order: 1 -->

DuoUpdater scans the system and user Applications folders, Utilities and both input method folders. Add other locations in **Settings → Folders**.

## Finding an update

DuoUpdater checks the copy you installed and its release channel. Two copies of the same app can have different updates.

- **App Store.** For an installed iPhone or iPad app, DuoUpdater checks the iOS version and Mac compatibility. For a Mac app with its own release track, it looks up the Mac version on the product page.
- **Homebrew.** Official and third-party casks are checked with Homebrew, including casks marked `auto_updates`. When Homebrew has no newer version, other sources may be checked too. You can choose this per app.
- **Managed apps.** Setapp, TestFlight and JetBrains Toolbox generally handle their own updates. DuoUpdater follows the installed Xcode channel for betas and release candidates.
- **Direct downloads.** DuoUpdater checks sources such as Sparkle, MyGo, GitHub Releases, developer websites and Electron update manifests. Some sources can report a version but offer no direct install.

## Installing an update

For supported direct downloads, **Always replace** is the default, even when the app has its own updater. To let a running app handle its update, choose **Settings → General → Self-updating apps → Defer while running**. Some upgrades require the app’s own updater.

Full App Store downloads need the background helper. If approval is missing, enable the helper and retry. Some apps open in the App Store. If the app’s store region differs from your account’s, DuoUpdater needs Accessibility access to use the App Store’s Updates list.

Homebrew normally updates apps installed as casks. Supported packages can use the helper or open in macOS Installer.

## Tools and remote hosts

The workbench groups Homebrew packages and other command-line tools by how they were installed. In **Settings → Remote Hosts**, add a Linux host to check APT or DNF5 updates over SSH. These checks leave system packages unchanged.
