<!-- title: Install safety | summary: What gets verified, when an app may close and how to keep a rollback copy. | order: 2 -->

## Keep a copy before updating

**Backups are off by default for new users.** Turn them on in **Settings → Backups** before updating. Some upgrades also offer a one-time backup. A backup covers the app itself. Your documents, settings and databases need their own backups.

Find saved copies in the app or with `duo backups`.

Without a regular backup, App Store and Homebrew updates try to create a temporary copy for recovery if interrupted. It’s deleted after a successful update. Install protection is on by default. Hover over the backup progress to see which copy is being made. To skip temporary copies, turn off **Settings → Backups → Install protection**.

## What DuoUpdater checks

DuoUpdater rechecks the update before installing. For direct replacements, it verifies the app’s identity. If it can read the main executable’s processor architecture, it checks that this Mac supports it.

- **Developer signatures.** DuoUpdater normally checks the code signature, signed app identifier and developer team. A change of team needs a specifically verified handover.
- **Update keys and hashes.** Some apps use a trusted update key, such as a Sparkle EdDSA key. For some apps without a developer signature, you can allow one-click updates. These require a match with the SHA-256 hash published by GitHub. A match confirms the file’s integrity but cannot prove who built it.
- **Installer packages.** DuoUpdater checks the PKG signature and installation destination. It does not check the processor architecture of the executables inside the package.

An upgrade that may need a new licence can prompt for confirmation. The decision depends on the release feed and the app’s versioning scheme.

## When apps quit

After a manual update, DuoUpdater normally asks a running app to quit, then reopens it. If the app refuses to quit, it stays open. You can turn off automatic relaunch in **Settings → General** and restart the app later.

**Automatic updates** are off by default. When enabled, they normally wait until the app is closed. If you also allow a specific running app to update, DuoUpdater can download and verify the update, ask the app to quit **before** replacing it, then reopen it. This can happen while you’re working. If the app refuses to quit, the update waits.
