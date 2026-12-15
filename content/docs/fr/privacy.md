<!-- title: Confidentialité | summary: Découvrez quelles données restent sur votre Mac et qui reçoit les demandes de mise à jour. | order: 4 -->

DuoUpdater n’intègre aucun SDK d’analyse et n’envoie aucune donnée de télémétrie. Il recherche les mises à jour directement auprès des développeurs et de services comme Apple, GitHub, Homebrew et xcodereleases.com. Une requête peut révéler l’app que vous utilisez et sa version.

## Mises à jour de DuoUpdater

`updates.duoupdater.app` fournit les mises à jour et les notes de version. Seules les recherches de mises à jour de DuoUpdater servent à estimer chaque jour le nombre d’installations actives. Les requêtes indiquent la version de l’app, sans inclure de compte, d’identifiant d’appareil ni de liste des apps installées.

Le [service de mise à jour open source](https://github.com/jizhi0v0/duo-updater/blob/main/workers/appcast/src/index.ts) utilise votre adresse IP en mémoire pour sélectionner l’un des 65 536 groupes qui changent chaque jour. Il conserve les estimations quotidiennes par version, puis supprime les groupes. Il n’enregistre pas votre adresse IP dans ses journaux. Cloudflare gère la connexion et conserve ses propres journaux de requêtes.

## Données des apps et des comptes

- **TestFlight.** Lorsque la recherche est activée et que l’accès complet au disque est accordé, DuoUpdater lit les builds disponibles et consulte les données de compte locales pour vérifier si vous êtes connecté à l’App Store. Cette information reste sur votre Mac. Pour une version bêta plus récente destinée à l’iPhone ou à l’iPad, DuoUpdater peut charger en mémoire les données de compte et de session mises en cache par TestFlight ainsi que les en-têtes de requête correspondants. Il les envoie uniquement à `testflight.apple.com` pour vérifier la compatibilité de ce build.
- **GitHub.** Le jeton que vous enregistrez est prioritaire. Si vous n’en avez enregistré aucun et que l’option de secours est activée dans Réglages, DuoUpdater essaie successivement `GITHUB_TOKEN`, `GH_TOKEN` et `gh auth token`. Il envoie le jeton uniquement à `api.github.com`.
- **CleanShot X.** La clé d’activation est envoyée uniquement à `legit.maketheweb.io` pour vérifier le canal de mise à jour couvert par votre licence. DuoUpdater l’exclut des journaux et du cache HTTP sur disque.
- **TablePlus.** DuoUpdater lit votre préférence concernant les versions bêta. Si le fichier de licence existe, il recherche la date d’admissibilité aux mises à jour dans une copie temporaire du cache local de l’app. Ces informations restent sur votre Mac.
- **Xcode.** Si vous vous connectez pour télécharger Xcode, la page de connexion d’Apple s’ouvre dans DuoUpdater. Apple reçoit directement votre mot de passe et votre code de validation. DuoUpdater conserve les cookies de session dans le trousseau et dans son espace de stockage de données web pour les requêtes adressées à Apple. Il vérifie la session toutes les heures et peut tenter de la renouveler en arrière-plan. Dans **Réglages → Xcode**, vous pouvez désactiver le renouvellement en arrière-plan ou choisir **Se déconnecter et effacer**.

DuoUpdater conserve le jeton GitHub que vous avez enregistré et votre licence Alcove dans le trousseau local, sans synchronisation iCloud. Si vous avez configuré votre licence Alcove, DuoUpdater l’utilise avec vos données d’activation pour interroger le service de mise à jour d’Alcove. Les pages des éditeurs affichées en guise de notes de version utilisent un espace de stockage temporaire pour les données web. Les icônes Homebrew peuvent provenir des sites des projets ou des avatars d’organisations sur GitHub. Le téléchargement d’une icône peut révéler quel outil est installé.

Les échecs d’installation sont consignés sur votre Mac. La durée de conservation par défaut est de 30 jours. Vous pouvez consulter un rapport dans **Réglages → Diagnostic** et décider de le partager ou non.

## Hôtes distants

Si vous ajoutez un hôte Linux, DuoUpdater utilise SSH pour rechercher les mises à jour des paquets APT ou DNF5. Il enregistre dans les préférences locales l’hôte, le port et, le cas échéant, le chemin du fichier d’identité. Ce chemin indique à SSH où trouver la clé. Vous pouvez désactiver les vérifications en arrière-plan pour chaque hôte. L’app vous demande votre accord avant de copier l’outil en ligne de commande pour Linux. La recherche de mises à jour n’installe aucun paquet système et n’en met aucun à niveau.

## Ce site web

[Vercel Web Analytics](https://vercel.com/docs/analytics/privacy-policy) mesure la fréquentation du site à partir de données telles que l’URL, la page d’origine, la position géographique approximative, le navigateur et l’appareil. Le service supprime l’identifiant du visiteur au bout de 24 heures.

[Vercel Speed Insights](https://vercel.com/docs/speed-insights/privacy-policy) mesure les performances des pages en prenant notamment en compte l’URL, l’élément de page concerné, l’appareil, le type de connexion et le pays. Aucun des deux scripts ne nécessite de cookies tiers. Le site fonctionne même si vous bloquez les deux.
