<!-- title: Comment ça marche | summary: Découvrez comment DuoUpdater recherche et installe les mises à jour. | order: 1 -->

DuoUpdater analyse les dossiers Applications du système et de votre compte utilisateur, le dossier Utilitaires et les deux dossiers de méthodes de saisie. Vous pouvez ajouter d’autres emplacements dans **Réglages → Dossiers**.

## Recherche des mises à jour

DuoUpdater vérifie l’exemplaire installé et son canal de distribution. Les mises à jour proposées peuvent varier d’un exemplaire à l’autre d’une même app.

- **App Store.** Pour une app iPhone ou iPad installée sur votre Mac, DuoUpdater vérifie la version iOS et sa compatibilité avec le Mac. Si vous avez installé une édition Mac qui suit son propre cycle de mises à jour, DuoUpdater consulte sa fiche Mac.
- **Homebrew.** DuoUpdater utilise Homebrew pour vérifier les casks officiels et tiers, y compris ceux qui portent la mention `auto_updates`. Si Homebrew ne propose aucune version plus récente, DuoUpdater peut aussi consulter d’autres sources. Vous pouvez régler cette option pour chaque app.
- **Apps gérées.** Setapp, TestFlight et JetBrains Toolbox gèrent généralement leurs propres mises à jour. Pour les versions bêta et les versions candidates (RC) de Xcode, DuoUpdater suit le canal de distribution de la version installée.
- **Téléchargements directs.** DuoUpdater consulte notamment Sparkle, MyGo, GitHub Releases, les sites des développeurs et les manifestes de mise à jour Electron. Certaines sources indiquent la version disponible sans proposer d’installation directe.

## Installation des mises à jour

Pour les téléchargements directs pris en charge, l’option **Toujours remplacer** est sélectionnée par défaut, même si l’app dispose de son propre outil de mise à jour. Pour laisser une app ouverte gérer sa mise à jour, choisissez **Réglages → Général → Applications à mise à jour automatique → Différer pendant l'exécution**. Certaines mises à niveau nécessitent l’outil de mise à jour de l’app.

Les téléchargements complets depuis l’App Store nécessitent l’assistant en arrière-plan. Si vous ne l’avez pas encore autorisé, activez-le et réessayez. Certaines apps s’ouvrent dans l’App Store. Si la région d’origine de l’app diffère de celle de votre compte, DuoUpdater a besoin de l’autorisation Accessibilité pour utiliser la liste des mises à jour de l’App Store.

Homebrew met généralement à jour les apps installées via un cask. Les paquets pris en charge peuvent être installés par l’assistant ou s’ouvrir dans le programme d’installation de macOS.

## Outils et hôtes distants

L’espace de travail regroupe les paquets Homebrew et les autres outils en ligne de commande selon leur mode d’installation. Dans **Réglages → Hôtes distants**, ajoutez un hôte Linux pour rechercher les mises à jour APT ou DNF5 via SSH. Ces vérifications ne modifient pas les paquets système.
