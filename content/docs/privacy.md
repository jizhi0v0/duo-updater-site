<!-- title: Privacy | summary: What stays on your Mac and who receives update requests. | order: 4 -->

DuoUpdater has no analytics SDK and sends no telemetry. It checks for updates directly with developers and services such as Apple, GitHub, Homebrew and xcodereleases.com. A request can reveal which app and version you use.

## DuoUpdater’s own updates

`updates.duoupdater.app` serves updates and release notes. Only checks for DuoUpdater updates contribute to the daily estimate of active installations. They include the app version, with no account, device ID or list of installed apps.

The [open-source update service](https://github.com/jizhi0v0/duo-updater/blob/main/workers/appcast/src/index.ts) uses your IP address in memory to select one of 65,536 groups that change daily. It keeps daily estimates by version and discards the groups. It doesn’t log your IP address. Cloudflare handles the connection and keeps its own request logs.

## App and account data

- **TestFlight.** When checks are on and Full Disk Access is granted, DuoUpdater reads available builds and checks local account records for App Store sign-in status. That status stays on your Mac. For a newer iPhone or iPad beta, it can read TestFlight’s cached account and session details and matching request headers into memory. It sends them only to `testflight.apple.com` to check that build’s compatibility.
- **GitHub.** A token you save takes priority. If you haven’t saved one and the fallback is on in Settings, DuoUpdater tries `GITHUB_TOKEN`, `GH_TOKEN` and `gh auth token`. It sends the token only to `api.github.com`.
- **CleanShot X.** Its activation key goes only to `legit.maketheweb.io` to check your licensed channel. DuoUpdater excludes it from logs and the HTTP disk cache.
- **TablePlus.** DuoUpdater reads the beta preference. If the licence file exists, it looks up the update eligibility date in a temporary copy of the app’s local cache. These details stay on your Mac.
- **Xcode.** If you sign in for Xcode, Apple’s sign-in page opens inside DuoUpdater. Apple receives your password and verification code directly. DuoUpdater keeps session cookies in the Keychain and its web data store for Apple requests. It checks the session hourly and can try to renew it in the background. In **Settings → Xcode** you can disable background renewal or choose **Sign Out and Clear**.

DuoUpdater keeps your saved GitHub token and Alcove licence in the local Keychain without iCloud sync. If configured, it uses your Alcove licence and activation details with Alcove’s update service. Vendor pages shown as release notes use a temporary web data store. Homebrew icons can come from project websites or GitHub organisation avatars. Fetching one can reveal which tool is installed.

Install failures are logged on your Mac. The default retention period is 30 days. You can review a report in **Settings → Diagnostics** and decide whether to share it.

## Remote hosts

If you add a Linux host, DuoUpdater uses SSH to check APT or DNF5 packages. It saves the host, port and optional identity file path in local preferences. The path tells SSH where to find the key. You can turn off background checks per host. The app asks before copying the Linux CLI. Package checks don’t install or upgrade system packages.

## This website

[Vercel Web Analytics](https://vercel.com/docs/analytics/privacy-policy) measures visits using data such as the URL, referrer, approximate location, browser and device. It discards the visitor identifier after 24 hours.

[Vercel Speed Insights](https://vercel.com/docs/speed-insights/privacy-policy) measures page performance, including the URL, affected page element, device, connection type and country. Neither script needs third-party cookies. The site works with both blocked.
