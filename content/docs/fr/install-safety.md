<!-- title: Sécurité de l’installation | summary: Découvrez les vérifications effectuées, quand une app peut se fermer et comment conserver une copie. | order: 2 -->

## Conserver une copie avant la mise à jour

**Les sauvegardes sont désactivées par défaut pour les nouveaux utilisateurs.** Activez-les dans **Réglages → Sauvegardes** avant la mise à jour. Certaines mises à niveau proposent aussi une sauvegarde ponctuelle. La sauvegarde couvre uniquement l’app. Vos documents, réglages et bases de données doivent être sauvegardés séparément.

Retrouvez les copies enregistrées dans l’app ou avec `duo backups`.

Sans sauvegarde classique, les mises à jour de l’App Store et de Homebrew tentent de créer une copie temporaire pour restaurer l’app en cas d’interruption. Elle est supprimée une fois la mise à jour réussie. La protection est activée par défaut. Survolez la progression de la sauvegarde pour voir le type de copie. Pour éviter les copies temporaires, désactivez **Réglages → Sauvegardes → Protection de l’installation**.

## Vérifications effectuées par DuoUpdater

DuoUpdater vérifie à nouveau la mise à jour avant l’installation. Lors du remplacement direct d’une app, il vérifie son identité. S’il peut déterminer l’architecture de l’exécutable principal, il vérifie que ce Mac la prend en charge.

- **Signatures des développeurs.** DuoUpdater vérifie normalement la signature du code, l’identifiant signé de l’app et l’équipe de développement. En cas de changement d’équipe, le transfert doit faire l’objet d’une vérification spécifique.
- **Clés de mise à jour et empreintes.** Certaines apps utilisent une clé de mise à jour de confiance, par exemple une clé EdDSA de Sparkle. Pour certaines apps sans signature de développeur, vous pouvez autoriser les mises à jour en un clic. L’empreinte SHA-256 du fichier doit alors correspondre à celle publiée par GitHub. Cette correspondance confirme l’intégrité du fichier, mais ne permet pas d’établir qui l’a créé.
- **Paquets d’installation.** DuoUpdater vérifie la signature du paquet PKG et sa destination. Il ne vérifie pas l’architecture processeur des exécutables du paquet.

DuoUpdater peut vous demander de confirmer une mise à niveau susceptible de nécessiter une nouvelle licence. Cette décision dépend du flux de mises à jour et du système de numérotation des versions de l’app.

## Fermeture des apps

Après une mise à jour manuelle, DuoUpdater demande par défaut à l’app en cours d’exécution de se fermer et de se rouvrir. Il ne force jamais l’app à quitter. Vous pouvez désactiver la réouverture automatique dans **Réglages → Général** et relancer l’app vous-même plus tard.

Les **mises à jour automatiques** sont désactivées par défaut. Une fois activées, elles attendent normalement que l’app soit fermée. Si vous autorisez aussi la mise à jour d’une app précise pendant son exécution, DuoUpdater peut télécharger et vérifier la mise à jour, demander à l’app de quitter **avant** de la remplacer, puis la rouvrir. Cela peut arriver pendant que vous travaillez. Si l’app refuse de quitter, la mise à jour est reportée.
