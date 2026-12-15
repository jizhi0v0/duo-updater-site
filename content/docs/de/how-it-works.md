<!-- title: So funktioniert es | summary: Woher die Versionsangaben stammen und was beim Aktualisieren passiert. | order: 1 -->

DuoUpdater durchsucht die Ordner „Programme“ des Systems und deines Benutzeraccounts, den Ordner „Dienstprogramme“ und beide Ordner für Eingabemethoden. Weitere Speicherorte kannst du unter **Einstellungen → Ordner** hinzufügen.

## Updates finden

DuoUpdater prüft die installierte Kopie und ihren Updatekanal. Für zwei Kopien derselben App können unterschiedliche Updates verfügbar sein.

- **App Store.** Bei installierten iPhone- und iPad-Apps prüft DuoUpdater die iOS-Version und die Kompatibilität mit deinem Mac. Hat eine Mac-App eine von iOS getrennte Versionslinie, ruft DuoUpdater die Mac-Version auf der Produktseite ab.
- **Homebrew.** DuoUpdater prüft offizielle Casks und Casks von Drittanbietern über Homebrew, auch solche mit der Kennzeichnung `auto_updates`. Wenn Homebrew keine neuere Version anbietet, kann DuoUpdater weitere Quellen prüfen. Das kannst du für jede App einzeln festlegen.
- **Verwaltete Apps.** Setapp, TestFlight und JetBrains Toolbox kümmern sich in der Regel selbst um Updates. Bei Betaversionen und Release Candidates von Xcode richtet sich DuoUpdater nach dem Kanal der installierten Version.
- **Direktdownloads.** DuoUpdater prüft Quellen wie Sparkle, MyGo, GitHub Releases, Websites der Entwickler und Update-Manifeste von Electron. Manche Quellen liefern Versionsangaben, bieten aber keine direkte Installation an.

## Updates installieren

Für unterstützte Direktdownloads ist **Immer ersetzen** voreingestellt, auch wenn die App eine eigene Updatefunktion hat. Damit eine geöffnete App ihr Update selbst durchführt, wähle **Einstellungen → Allgemein → Selbstaktualisierende Apps → Zurückstellen, solange geöffnet**. Manche Upgrades erfordern die Updatefunktion der App.

Für vollständige Downloads aus dem App Store ist der Hintergrunddienst erforderlich. Fehlt die Genehmigung, aktiviere den Dienst und versuche es erneut. Bei manchen Apps öffnet sich der App Store. Gehört eine App zu einer anderen Store-Region, benötigt DuoUpdater Zugriff auf die Bedienungshilfen, um die Update-Liste im App Store zu verwenden.

Über Casks installierte Apps aktualisiert in der Regel Homebrew. Unterstützte Pakete lassen sich über den Hintergrunddienst installieren oder im macOS-Installationsprogramm öffnen.

## Tools und Remote-Hosts

Der Arbeitsbereich gruppiert Homebrew-Pakete und andere Befehlszeilentools nach Installationsart. Unter **Einstellungen → Remote-Hosts** kannst du einen Linux-Host hinzufügen, um über SSH nach Updates für APT oder DNF5 zu suchen. Die Systempakete bleiben dabei unverändert.
