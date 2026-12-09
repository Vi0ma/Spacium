# Avant / Après dans le Studio

**Before / After** est accessible depuis le panneau d'optimisation ou depuis **Compare arrangements**. Le mode affiche le brouillon capturé lors de la requête et la proposition sélectionnée. Changer **Arrangement proposal** actualise seulement l'état Après. Le cadre commun inclut l'espace et, le cas échéant, les empreintes du brouillon hors des limites. Le niveau de base Y est commun aux deux plans.

## Modules et raccordement

| Fichier | Responsabilité |
| --- | --- |
| beforeAfterModel.ts | prepareBefore valide le brouillon avec les contrôles locaux existants et prépare les métriques s'il est valide. buildBeforeAfter travaille sur la collection active de P1.1 et refuse une source préparée à partir d'un autre instantané. |
| comparisonModel.ts | comparisonPlans, comparisonRows et resultColumn sont partagés avec P1.2. Ils construisent les empreintes, les niveaux, les unités d'affichage et les lignes d'indicateurs. |
| ComparisonDialog.tsx et ComparisonPlan.tsx | Dialogue natif, cadrage SVG, légende, choix commun du niveau et tableau responsive pour les deux modes. |
| BeforeAfterComparison.tsx | Branche le sélecteur P1.1, les erreurs du brouillon et les actions d'inspection sur le dialogue partagé. |
| Studio.tsx et Viewport.tsx | inspectionProject choisit les données visibles. Le Canvas et sa caméra restent montés. La cible d'orbite est stable tant que les dimensions de la pièce restent identiques. |

L'inspection possède un côté actif, lié à la référence de l'instantané P1.1. Le changement de projet, d'organisation ou de collection invalide cette référence. Le viewport est en lecture seule pendant l'aperçu. **Show Before** et **Show After** changent les données visibles. **End inspection** retrouve la disposition optimisée sélectionnée. Les actions explicites de focus, de réinitialisation ou de redimensionnement du viewport gardent leur comportement habituel.

Le flux de sauvegarde lit toujours la sélection P1.1 et sa version source. Le bouton indique **Accept & save optimized arrangement** pendant l'inspection Avant. Une erreur de sauvegarde conserve l'aperçu.

## Métriques et cas particuliers

- Les métriques Avant viennent de beforeMetrics après validation locale. Un brouillon invalide reste visible, avec les erreurs de placement disponibles. Ses métriques de placement et les écarts associés s'affichent **Unavailable**. Les métriques statiques de la pièce restent partageables puisque la configuration de l'espace est la même.
- Les métriques Après et les drapeaux de recherche viennent de l'[API](api.md#multiple-optimization-previews-p11). L'écart est Après moins Avant, en valeurs absolues. Pour le taux d'utilisation, l'écart est en points de pourcentage. Le volume brut, le volume utilisable estimé et le volume des proxies de collision conservent les conventions de P1.2.
- poseChanges associe les instances par UUID. Un déplacement compte lorsque la position d'ancrage change pour un objet placé dans les deux états. Une réorientation compare l'empreinte orientée et la hauteur, ou le yaw du mobilier. Une empreinte symétrique et une variation inférieure à un millionième de millimètre ou de degré ne créent pas d'écart. Les changements de placement et les nouveaux UUID ont leurs propres décomptes.
- Des arrangements différents peuvent avoir les mêmes chiffres. La vue par niveau et la scène 3D donnent la lecture spatiale. Les volumes et les nombres d'objets restent des indicateurs agrégés.

## Vérifier et raccorder

Démarrer le [projet sur la base de test](../README.md#getting-started-on-windows), ouvrir le Studio avec un rôle d'édition, puis utiliser **Optimize Space → Before / After**. Changer la proposition Après, inspecter les deux côtés, annuler, relancer et sauvegarder une disposition. Tester aussi un brouillon contenant un chevauchement et un objet empilé.

Avec Playwright et BASE_URL configurés, lancer `node scripts/validate-optimization-proposals.mjs --before-after`. Le script utilise l'application réelle, conserve les preuves sous `.local/p1.3/evidence` et rejoue les contrôles P1.1 et P1.2. Le guide [global](p1-integration-guide.md) décrit le raccordement à la future interface.

Sur Edge avec rendu logiciel, l'ouverture du comparateur a pris environ 148 ms pour trois objets, 121 ms pour la scène CUSTOM avec mobilier et 289 ms pour 500 instances dans Après. Le basculement 3D du petit TRUCK a pris 147 ms. Ces observations incluent l'action Playwright et deux images du navigateur, hors calcul de l'optimisation. La vérification caméra a constaté le même Canvas et le même rendu au retour à Avant après une orbite.
