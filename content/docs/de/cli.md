<!-- title: Der Befehl „duo“ | summary: Apps auflisten, nach Updates suchen und sie im Terminal installieren. | order: 5 -->

Der Befehl `duo` verwendet dieselbe Updatefunktion wie die Mac-App und dieselben Listen für ignorierte Apps und übersprungene Versionen. Um ihn mit `make cli` aus dem Quellcode-Repository zu erstellen, brauchst du Xcode und eine Signierung mit einer Developer ID.

## Diesen Mac prüfen

```sh
duo list
duo check --source sparkle
duo check --json
```

`duo list` listet installierte Apps und Tools offline auf. Bei lokalen Prüfungen unterstützt nur `duo check` die Option `--source`. Trenne mehrere Quellen durch Kommas, etwa `sparkle,github`. Beide Befehle unterstützen `--include-hidden`.

Die Ausgabe von `duo check --json` beginnt mit der Schemaversion und dem Befehl. Jede weitere Zeile beschreibt eine App oder ein Tool. Einzelne Zeilen können auf eine unvollständige Prüfung hinweisen.

## Installieren und Probleme beheben

```sh
duo install Cursor
duo doctor
duo backups
```

Ersetze `Cursor` durch den Namen einer App oder eines Tools. Verwende für Updates aus dem App Store die Mac-App. Falls eine andere Installation die Sperre hält, warte, bis sie abgeschlossen ist. `duo doctor` prüft die Installationsvoraussetzungen und `duo backups` listet gesicherte Kopien auf.

## Einen Linux-Host prüfen

`duo remote check` fragt verfügbare Paketupdates über SSH ab. Gib `--host` an und zusätzlich entweder `--existing` mit dem absoluten Pfad zur CLI auf dem Remote-Host oder `--manifest` mit der lokalen Manifestdatei. Mit `--source apt` oder `--source dnf5` wählst du die Paketverwaltung aus.

Mit `duo remote sync` kannst du die CLI in einem eigenen Schritt kopieren und prüfen. Dafür sind `--host` und `--manifest` erforderlich. Beide Befehle lassen die Systempakete unverändert. Die vollständige Syntax erhältst du mit `duo help`.
