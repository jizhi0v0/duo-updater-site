<!-- title: La commande duo | summary: Affichez vos apps, recherchez les mises à jour et installez-les depuis Terminal. | order: 5 -->

La commande `duo` utilise le même moteur de mise à jour que l’app Mac et partage ses listes d’apps ignorées et de versions à passer. Pour la compiler avec `make cli` depuis le dépôt du code source, vous devez disposer de Xcode et d’une signature Developer ID.

## Vérifier ce Mac

```sh
duo list
duo check --source sparkle
duo check --json
```

`duo list` répertorie les apps et outils installés sans connexion réseau. Pour les vérifications locales, seule la commande `duo check` accepte `--source`. Séparez les sources par des virgules, comme dans `sparkle,github`. Les deux commandes acceptent `--include-hidden`.

La sortie de `duo check --json` commence par la version du schéma et la commande. Chaque ligne suivante décrit une app ou un outil. Certaines lignes signalent une vérification incomplète.

## Installer et résoudre les problèmes

```sh
duo install Cursor
duo doctor
duo backups
```

Remplacez `Cursor` par le nom d’une app ou d’un outil. Pour les mises à jour de l’App Store, utilisez l’app Mac. Si une autre installation détient le verrou, attendez qu’elle se termine. `duo doctor` vérifie les conditions requises pour l’installation et `duo backups` répertorie les copies enregistrées.

## Vérifier un hôte Linux

`duo remote check` consulte les mises à jour de paquets via SSH. Indiquez `--host`, puis soit `--existing` avec le chemin absolu de l’outil en ligne de commande sur l’hôte distant, soit `--manifest` avec le fichier manifeste local. Choisissez `--source apt` ou `--source dnf5` pour sélectionner le gestionnaire de paquets.

`duo remote sync` nécessite `--host` et `--manifest` pour copier et vérifier séparément l’outil en ligne de commande. Aucune de ces deux commandes ne met à niveau les paquets système. Exécutez `duo help` pour consulter la syntaxe complète.
