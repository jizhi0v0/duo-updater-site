<!-- title: Berechtigungen | summary: Welche macOS-Berechtigungen du für die einzelnen Funktionen brauchst. | order: 3 -->

Du kannst deine Apps durchsehen und die meisten Versionen prüfen, ohne zusätzliche Zugriffsrechte zu erteilen. Den Status der Berechtigungen siehst du unter **Einstellungen → Diagnose**.

## Festplattenvollzugriff

Wenn du die folgenden Prüfungen benötigst, erteile DuoUpdater unter **Systemeinstellungen → Datenschutz & Sicherheit → Festplattenvollzugriff** die Berechtigung.

- **TestFlight.** Unter **Einstellungen → Allgemein** legst du fest, wann DuoUpdater nach Betaversionen sucht. Ist die Prüfung deaktiviert, überspringt DuoUpdater sie. Ist sie aktiviert, fehlt aber der Zugriff, kann DuoUpdater die verfügbaren Builds nicht auslesen. Für einen inkompatiblen Build erscheint eine eigene Warnung. Um die Ergebnisse aktuell zu halten, kann DuoUpdater TestFlight im Hintergrund starten.
- **Clash Mi, CotEditor und Open Screen Sharing.** Mit dieser Berechtigung kann DuoUpdater den gespeicherten Updatekanal auslesen. Ohne Zugriff richtet sich die Suche in der Regel nach stabilen Versionen. Eine installierte Vorabversion von CotEditor kann DuoUpdater weiterhin an der Versionsnummer erkennen.

## Apps installieren

- **App-Verwaltung** erlaubt DuoUpdater, Apps zu ersetzen, die außerhalb des App Store installiert wurden. Falls macOS das Ersetzen blockiert, erteile unter „Datenschutz & Sicherheit“ die Berechtigung und versuche es erneut.
- **Hintergrunddienst.** Genehmige ihn unter **Systemeinstellungen → Allgemein → Anmeldeobjekte & Erweiterungen** für vollständige Downloads aus dem App Store. Der Dienst kann auch unterstützte PKG-Dateien installieren. Andernfalls öffnet sich ein Paket möglicherweise im Installationsprogramm.
- **Bedienungshilfen** erlauben DuoUpdater, für regional eingeschränkte Apps die Liste „Updates“ im App Store zu verwenden und Fenster des Installationsprogramms zu schließen. Für gewöhnliche vollständige Downloads ist diese Berechtigung nicht erforderlich. Auch das experimentelle Verfahren für inkrementelle Updates nutzt sie. Dieses Verfahren ist standardmäßig ausgeblendet.

DuoUpdater kann Apps ohne die Berechtigung „Automation“ beenden und wieder öffnen. Wenn ein Cask das Beenden einer App anfordert, kann Homebrew gesondert um Erlaubnis bitten, die App zu steuern.

## Mitteilungen

Mitteilungen sind optional. Sie können dich über verfügbare Updates und Ergebnisse informieren oder dich auffordern, eine App zu beenden oder wieder zu öffnen. Wenn du die Anzahl am Dock-Symbol sehen möchtest, aktiviere in den macOS-Mitteilungseinstellungen die Kennzeichen.
