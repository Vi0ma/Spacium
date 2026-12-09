# Intégrer les propositions P1.1 dans le Studio

Le Studio demande les propositions au moteur via `POST /api/optimizations/previews`. La collection suit l'ordre du serveur et la référence est sélectionnée par défaut. Le sélecteur présente le nombre trouvé et affiche seulement les choix reçus. Les vues 2D et 3D utilisent la même configuration sélectionnée et leurs moteurs de rendu actuels.

## Points de raccordement pour le binôme

| Fichier | Responsabilité et éléments à réutiliser |
| --- | --- |
| `frontend/src/types.ts` | `OptimizationPreviewsRequest`, `OptimizationPreviewsResponse`, `OptimizationProposal`, `OptimizationPreviewSearch`, `OptimizationBatch` et `ProposalCount`, autour du type `OptimizationResult` existant |
| `frontend/src/api.ts` | `api.optimizePreviews` envoie le même brouillon que `api.optimize`, avec la limite et les lots facultatifs. Il réutilise les cookies, le CSRF, l'organisation et le traitement HTTP existants |
| `frontend/src/optimization.ts` | `previewProject` reconstruit le projet par UUID. L'ordre du brouillon et ses définitions sont conservés. Les instances dépliées par le serveur sont ajoutées par UUID. Les verrous, les rotations manuelles, l'identité, le modèle et sa calibration sont vérifiés |
| `frontend/src/studio/optimizationPreviewState.ts` | `createOptimizationPreviewState`, `buildPreview`, `selectedProposal`, `Preview`, `PreviewContext` et `ReconstructedProposal`. La logique fonctionne indépendamment des composants React |
| `frontend/src/studio/useOptimizationPreview.ts` | Relie l'état transitoire aux stores d'édition et de session. Expose l'aperçu, la proposition sélectionnée, le chargement, l'erreur, `optimize`, `select`, `clear` et `acceptance` |
| `frontend/src/studio/ProposalSelector.tsx` | Présentation remplaçable. Reçoit la collection, la sélection, le nombre demandé et `onSelect` |
| `frontend/src/studio/OptimizationPanel.tsx` et `Studio.tsx` | Affichage des métriques et limites, passage de `selected.proposed` aux deux vues, appel de la sauvegarde existante avec `acceptance()` |
| `frontend/src/auth.tsx` | Le changement d'organisation reste en cours jusqu'à la navigation. Le Studio suspend le chargement de projet pendant cette transition |

### État et règles de sauvegarde

L'état local du hook passe par quatre états, repos, requête en cours, aperçu disponible et erreur. Un aperçu contient un clone indépendant du brouillon source, l'ID du projet, l'organisation active, la version source, un ID de requête local, les propositions reconstruites, la sélection et les budgets du serveur. Les IDs de proposition restent propres à cette collection.

Les réponses sont acceptées seulement si le numéro de requête, la référence du brouillon, la portée et le droit d'édition sont toujours valides. Fermer le Studio, changer de projet ou d'organisation, modifier le brouillon ou relancer la recherche invalide la requête précédente. Le rendu de prévisualisation ne remplace pas le brouillon dans le store d'édition. Annuler réaffiche ce brouillon et conserve ses modifications et son historique. Les choix de caméra et de vue relèvent de la session du Studio.

Le bouton d'acceptation récupère la configuration sélectionnée et sa version source, puis envoie le `PUT` projet existant. Un succès recharge le projet enregistré et établit sa nouvelle base d'historique. Une erreur conserve l'aperçu et la sélection. Avec un `409`, l'interface invite à annuler puis à recharger la version courante avant une nouvelle sauvegarde.

### Raccordement à la refonte

Garder le hook, l'adaptateur et les fonctions de reconstruction, puis reconnecter leurs sorties aux composants de la nouvelle interface. Réutiliser le modèle sélectionné comme entrée du rendu et déclencher la sauvegarde uniquement via `acceptance()`. Les recouvrements les plus probables avec la refonte sont `Studio.tsx`, `OptimizationPanel.tsx`, `types.ts`, `api.ts` et la séquence de navigation dans `auth.tsx`. Le travail UI/UX local de Zainab peut aussi concerner les emplacements des vues et les contrôles de session.

Pour P1.2, la collection donne accès aux métriques et à l'instantané de chaque proposition. Pour P1.3, le brouillon source et le projet sélectionné fournissent les deux états. Le contrat REST et ses exemples sont décrits dans [la référence API](api.md#multiple-optimization-previews-p11).

## Valider manuellement

Utiliser la procédure de démarrage du [README](../README.md#getting-started-on-windows) avec une base de test dédiée, puis ouvrir le Studio avec un compte autorisé à éditer. Cliquer sur **Optimize Space**, changer de proposition, passer entre **2D Top View**, **3D Perspective** et **Split View**, puis annuler. Vérifier que les modifications non sauvegardées subsistent. Relancer, sélectionner une disposition, cliquer sur **Accept & save arrangement** et rouvrir le projet.

Depuis la racine, `node scripts/validate-optimization-proposals.mjs` lance la validation réelle dans Edge avec Playwright installé sous `.local/browser`. Définir `BASE_URL` pour utiliser une autre adresse de validation. Le script crée ses comptes et projets dans la base de test. Les captures et diagnostics sont enregistrés dans `.local/p1.1/frontend-evidence`. Le scénario de régression [Excel/CSV](../scripts/validate-bulk-import.mjs) valide le même parcours avec les fichiers d'import du dépôt.
