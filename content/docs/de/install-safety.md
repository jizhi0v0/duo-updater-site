<!-- title: Sicher installieren | summary: Was DuoUpdater prüft, wann Apps beendet werden und wie du eine Kopie sicherst. | order: 2 -->

## Vor dem Update eine Kopie sichern

**Wenn du DuoUpdater zum ersten Mal verwendest, sind Backups standardmäßig deaktiviert.** Aktiviere sie vor dem Update unter **Einstellungen → Backups**. Bei manchen Upgrades kannst du auch ein einmaliges Backup erstellen. Ein Backup umfasst die App selbst. Für deine Dokumente, Einstellungen und Datenbanken brauchst du eigene Backups.

Gesicherte Kopien findest du in der App oder mit `duo backups`.

Ohne reguläres Backup versucht DuoUpdater bei Updates über den App Store oder Homebrew, eine temporäre Kopie zur Wiederherstellung bei Abbruch anzulegen. Nach erfolgreichem Update wird sie gelöscht. Der Installationsschutz ist standardmäßig aktiv. Bewege den Zeiger über den Sicherungsfortschritt, um die Art der Kopie zu sehen. Für Updates ohne temporäre Kopien deaktiviere **Einstellungen → Backups → Installationsschutz**.

## Was DuoUpdater prüft

DuoUpdater prüft das Update vor der Installation erneut. Beim direkten Ersetzen überprüft DuoUpdater die Identität der App. Lässt sich die Prozessorarchitektur der ausführbaren Hauptdatei ermitteln, prüft DuoUpdater, ob dieser Mac sie unterstützt.

- **Entwicklersignaturen.** DuoUpdater prüft normalerweise die Codesignatur, die signierte App-Kennung und das Entwicklerteam. Bei einem Teamwechsel muss die Übergabe gesondert verifiziert sein.
- **Update-Schlüssel und Hashwerte.** Manche Apps verwenden einen vertrauenswürdigen Update-Schlüssel, etwa einen EdDSA-Schlüssel für Sparkle. Für einige Apps ohne Entwicklersignatur kannst du Updates mit einem Klick erlauben. Dazu muss der SHA-256-Hash der Datei mit dem von GitHub veröffentlichten Hash übereinstimmen. Eine Übereinstimmung bestätigt die Integrität der Datei, belegt aber nicht, wer sie erstellt hat.
- **Installationspakete.** DuoUpdater prüft die Signatur und das Installationsziel der PKG-Datei. Die Prozessorarchitektur der darin enthaltenen ausführbaren Dateien wird nicht geprüft.

Wenn ein Upgrade möglicherweise eine neue Lizenz erfordert, kann DuoUpdater dich um Bestätigung bitten. Ob die Rückfrage erscheint, hängt vom Update-Feed und der Versionsnummerierung der App ab.

## Wann Apps beendet werden

Nach einem manuellen Update fordert DuoUpdater eine geöffnete App standardmäßig auf, sich zu beenden und erneut zu öffnen. DuoUpdater erzwingt das Beenden nie. Du kannst das automatische Wiederöffnen unter **Einstellungen → Allgemein** deaktivieren und die App später selbst neu starten.

**Automatische Updates** sind standardmäßig deaktiviert. Wenn du sie aktivierst, warten sie normalerweise, bis die App geschlossen ist. Erlaubst du zusätzlich für eine bestimmte App Updates, während sie geöffnet ist, kann DuoUpdater das Update laden und prüfen, die App **vor** dem Ersetzen zum Beenden auffordern und sie anschließend wieder öffnen. Das kann passieren, während du arbeitest. Lehnt die App das Beenden ab, wartet das Update.
