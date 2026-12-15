<!-- title: Datenschutz | summary: Was auf deinem Mac bleibt und wer Updateanfragen erhält. | order: 4 -->

DuoUpdater enthält kein Analyse-SDK und sendet keine Telemetriedaten. Die App fragt direkt bei Entwicklern und Diensten wie Apple, GitHub, Homebrew und xcodereleases.com nach Updates. Eine Anfrage kann erkennen lassen, welche App und Version du verwendest.

## Updates für DuoUpdater

`updates.duoupdater.app` stellt Updates und Versionshinweise bereit. In die tägliche Schätzung der Zahl aktiver Installationen fließen ausschließlich Anfragen nach Updates für DuoUpdater selbst ein. Sie enthalten die App-Version, aber weder Accountdaten noch eine Gerätekennung oder eine Liste installierter Apps.

Der [quelloffene Update-Dienst](https://github.com/jizhi0v0/duo-updater/blob/main/workers/appcast/src/index.ts) verarbeitet deine IP-Adresse im Arbeitsspeicher, um dich einer von 65.536 täglich wechselnden Gruppen zuzuordnen. Er speichert die täglichen Schätzwerte pro Version und verwirft die Gruppen. Deine IP-Adresse protokolliert er nicht. Cloudflare stellt die Verbindung her und führt eigene Anfrageprotokolle.

## App- und Accountdaten

- **TestFlight.** Wenn die Prüfung aktiviert ist und du Festplattenvollzugriff erteilt hast, liest DuoUpdater die verfügbaren Builds aus und prüft anhand lokaler Accountdaten, ob du im App Store angemeldet bist. Dieser Status bleibt auf deinem Mac. Bei einer neueren iPhone- oder iPad-Betaversion kann DuoUpdater die von TestFlight zwischengespeicherten Account- und Sitzungsdaten sowie die zugehörigen HTTP-Anfrageheader in den Arbeitsspeicher einlesen. DuoUpdater sendet diese Daten ausschließlich an `testflight.apple.com`, um die Kompatibilität des Builds zu prüfen.
- **GitHub.** Ein von dir gespeichertes Token hat Vorrang. Wenn du keines gespeichert hast und die Ausweichoption in den Einstellungen aktiviert ist, versucht DuoUpdater der Reihe nach, ein Token über `GITHUB_TOKEN`, `GH_TOKEN` und `gh auth token` abzurufen. Das Token wird ausschließlich an `api.github.com` gesendet.
- **CleanShot X.** DuoUpdater sendet den Aktivierungsschlüssel ausschließlich an `legit.maketheweb.io`, um den durch deine Lizenz abgedeckten Updatekanal zu prüfen. Der Schlüssel wird weder in Protokollen noch im HTTP-Cache auf der Festplatte gespeichert.
- **TablePlus.** DuoUpdater liest die Einstellung für Betaversionen aus. Ist die Lizenzdatei vorhanden, ermittelt DuoUpdater in einer temporären Kopie des lokalen App-Caches das Datum, bis zu dem deine Lizenz Updates abdeckt. Diese Angaben bleiben auf deinem Mac.
- **Xcode.** Wenn du dich für Xcode anmeldest, öffnet sich die Anmeldeseite von Apple in DuoUpdater. Apple erhält dein Passwort und deinen Bestätigungscode direkt. Für Anfragen an Apple speichert DuoUpdater Sitzungscookies im Schlüsselbund und im eigenen Webdatenspeicher. DuoUpdater prüft die Sitzung stündlich und kann versuchen, sie im Hintergrund zu erneuern. Unter **Einstellungen → Xcode** kannst du **Sitzung im Hintergrund erneuern** deaktivieren oder **Abmelden und löschen** wählen.

DuoUpdater speichert dein hinterlegtes GitHub-Token und deine Alcove-Lizenz im lokalen Schlüsselbund ohne iCloud-Synchronisierung. Bei entsprechender Konfiguration verwendet DuoUpdater deine Alcove-Lizenz und Aktivierungsdaten für Anfragen an den Update-Dienst von Alcove. Für Anbieterseiten, die als Versionshinweise angezeigt werden, verwendet DuoUpdater einen temporären Webdatenspeicher. Homebrew-Symbole können von Projektwebsites stammen oder die Profilbilder von GitHub-Organisationen sein. Beim Abruf kann erkennbar werden, welches Tool installiert ist.

Fehlgeschlagene Installationen werden auf deinem Mac protokolliert. Die Aufbewahrungsdauer beträgt standardmäßig 30 Tage. Unter **Einstellungen → Diagnose** kannst du einen Bericht einsehen und entscheiden, ob du ihn teilen möchtest.

## Remote-Hosts

Wenn du einen Linux-Host hinzufügst, prüft DuoUpdater über SSH, ob Updates für APT- oder DNF5-Pakete verfügbar sind. In den lokalen Einstellungen speichert DuoUpdater den Host, den Port und optional den Pfad zur Identitätsdatei. Über diesen Pfad findet SSH die Schlüsseldatei. Du kannst Hintergrundprüfungen für jeden Host einzeln deaktivieren. Vor dem Kopieren der Linux-CLI fragt die App nach deiner Zustimmung. Bei der Paketprüfung werden keine Systempakete installiert oder aktualisiert.

## Diese Website

[Vercel Web Analytics](https://vercel.com/docs/analytics/privacy-policy) erfasst Besuche anhand von Daten wie der URL, der verweisenden Seite, dem ungefähren Standort, dem Browser und dem Gerät. Die Besucherkennung wird nach 24 Stunden verworfen.

[Vercel Speed Insights](https://vercel.com/docs/speed-insights/privacy-policy) misst die Leistung der Website und erfasst dabei unter anderem die URL, das betroffene Seitenelement, das Gerät, die Verbindungsart und das Land. Beide Skripte kommen ohne Cookies von Drittanbietern aus. Die Website funktioniert auch, wenn du beide Skripte blockierst.
