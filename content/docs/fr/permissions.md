<!-- title: Autorisations | summary: Consultez les autorisations macOS nécessaires aux fonctionnalités que vous utilisez. | order: 3 -->

Vous pouvez parcourir vos apps et vérifier la plupart des versions sans accorder d’autorisation supplémentaire. Consultez l’état des autorisations dans **Réglages → Diagnostic**.

## Accès complet au disque

Accordez cette autorisation dans **Réglages Système → Confidentialité et sécurité → Accès complet au disque** si vous avez besoin des vérifications suivantes.

- **TestFlight.** Dans **Réglages → Général**, choisissez quand rechercher les versions bêta. Si la recherche est désactivée, DuoUpdater l’ignore. Si elle est activée sans accès complet au disque, DuoUpdater ne peut pas lire les builds disponibles. Les builds incompatibles font l’objet d’un avertissement distinct. Pour actualiser les résultats, DuoUpdater peut lancer TestFlight en arrière-plan.
- **Clash Mi, CotEditor et Open Screen Sharing.** Cette autorisation permet à DuoUpdater de lire le canal de mise à jour enregistré. Sans elle, la recherche porte généralement sur les versions stables. DuoUpdater peut tout de même reconnaître une préversion de CotEditor installée grâce à son numéro de version.

## Installation des apps

- **Gestion des apps** permet à DuoUpdater de remplacer les apps installées en dehors de l’App Store. Si macOS bloque un remplacement, accordez cette autorisation dans Confidentialité et sécurité, puis réessayez.
- **Assistant en arrière-plan.** Pour les téléchargements complets depuis l’App Store, autorisez l’assistant dans **Réglages Système → Général → Ouverture et extensions**. Il peut aussi installer les fichiers PKG pris en charge. À défaut, un paquet peut s’ouvrir dans le programme d’installation.
- **Accessibilité** permet à DuoUpdater d’utiliser la liste des mises à jour de l’App Store pour les apps soumises à des restrictions géographiques et de fermer les fenêtres du programme d’installation. Les téléchargements complets ordinaires ne nécessitent pas cette autorisation. La méthode expérimentale de mise à jour incrémentielle l’utilise également et reste masquée par défaut.

DuoUpdater peut quitter et rouvrir des apps sans l’autorisation Automatisation. Homebrew peut demander séparément l’autorisation de contrôler une app lorsqu’un cask exige sa fermeture.

## Notifications

Les notifications sont facultatives. Elles peuvent signaler les mises à jour disponibles, vous informer des résultats et vous inviter à quitter ou à rouvrir une app. Pour afficher un compteur sur l’icône du Dock, activez les pastilles dans les réglages de notifications de macOS.
