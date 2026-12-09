# Bilan technique et guide de raccordement P1

| Étape | Fonction livrée | Points de raccordement |
| --- | --- | --- |
| P1.1 | Jusqu'à trois configurations déterministes, référence historique en première position, géométrie et verrouillage validés indépendamment, déduplication par signature et budgets bornés. Le Studio sélectionne un résultat et le sauvegarde explicitement. | ExtremePointPacker, OptimizationController, api.optimizePreviews, useOptimizationPreview, optimizationPreviewState, ProposalSelector. |
| P1.2 | Comparaison simultanée des propositions par plans SVG, cadre et couleurs partagés, niveaux de base, tableau des résultats et inspection 3D de la sélection. | comparisonModel, ComparisonPlan, ComparisonDialog, ProposalComparison. |
| P1.3 | Comparaison du brouillon capturé avec la proposition active, différences signées, signalement des brouillons invalides et inspection des deux côtés dans le même viewport. | beforeAfterModel, BeforeAfterComparison et le côté d'inspection du Studio. |

## Contrats utiles à la refonte

1. Garder la génération dans le backend. La route `POST /api/optimizations/previews` renvoie de une à trois propositions, leurs métriques et la recherche. La route historique `/preview` reste disponible. Les variantes de l'heuristique, les budgets et la validation sont détaillés dans [le contrat API](api.md#multiple-optimization-previews-p11) et [les décisions moteur](optimization.md#multiple-proposals-p11).
2. Monter une instance du hook P1.1 par Studio. Sa collection appartient à un projet, une organisation, une version et une requête. La refonte peut rendre le sélecteur autrement en réutilisant select(id). Un ID de proposition est local à la collection. La génération, la sélection et l'inspection sont temporaires.
3. Passer les configurations reconstruites à comparisonPlans ou réutiliser les dialogues. Les primitives SVG suivent les empreintes du moteur géométrique actuel, avec coordonnées du projet, niveau Y commun et couleur stable par UUID. Le tableau utilise les métriques existantes.
4. Garder un seul viewport. Pour Avant / Après, changer le modèle visible avec inspectionProject tout en conservant l'identité du Canvas. Pour enregistrer, utiliser exclusivement acceptance() puis le PUT versionné existant.

Les risques de recouvrement avec la refonte concernent le Studio, le panneau d'optimisation, le viewport, le plein écran, les types, l'adaptateur API et la navigation après changement d'organisation. Les modèles de comparaison et la machine d'état se raccordent indépendamment de la nouvelle présentation. Les modifications locales de Zainab sont à examiner avec elle lors du raccordement.

## Éléments pour le rapport PFA

- **Algorithme et contrat** — moteur Extreme Point, variantes déterministes, validation indépendante, signature de configuration et budgets. Exemples d'API réels dans samples/optimization/previews-*.json.
- **Intégrité et sécurité** — instantané indépendant du brouillon, filtrage des réponses obsolètes, droits d'édition, isolation des organisations et sauvegarde optimiste versionnée.
- **Validation** — les suivis locaux .local/p1.1/verification.md, .local/p1.2/verification.md et .local/p1.3/verification.md regroupent les tests, les parcours Edge et les mesures par charge. Les preuves se trouvent respectivement sous .local/p1.1/frontend-evidence, .local/p1.2/evidence et .local/p1.3/evidence.
- **Limites** — l'heuristique peut rendre une seule proposition ou un placement partiel. Les projections 2D dépendent du niveau de base. Les proxies du mobilier et le volume utilisable estimé ont des limites documentées. Les essais de 500 instances utilisent des charges spécifiques sur un seul poste, sans mesure de concurrence.

| Référence | Vérifications | Mesures exploitables |
| --- | --- | --- |
| P1.1 | 187 tests backend et 164 frontend au moment de la validation initiale | MockMvc, trois objets à 10,70 ms pour la route plurielle et rangée de 500 objets à 290,92 ms. |
| P1.2 | 171 tests frontend et Edge | Ouverture de trois plans de 100 objets en 175 ms et ouverture d'un plan de 500 objets en 377 ms. |
| P1.3 | 177 tests frontend, nouvelle exécution de 187 tests backend et Edge | Ouverture Avant / Après de 500 instances en 289 ms. Basculement 3D du petit TRUCK en 147 ms avec Canvas réutilisé. |

Les temps MockMvc mesurent le traitement du serveur. Les mesures Edge incluent l'interaction d'automatisation et le rendu. Elles utilisent des charges différentes et ne se comparent pas directement.

Les étapes de raccordement et de test manuel sont détaillées dans les guides [P1.1](p1-1-frontend-integration.md), [P1.2](p1-2-comparison-integration.md) et [P1.3](p1-3-before-after-integration.md).
