# Comparateur de propositions P1.2

Dans le Studio, **Optimize Space**, puis **Compare arrangements**, ouvre le comparateur de la collection active. Les cartes suivent l'ordre du moteur et la sélection est partagée avec le sélecteur de P1.1. **Inspect selected in 3D** referme le comparateur et rend le focus à la scène du Studio. **Back to Studio** et Échap conservent la sélection. La sauvegarde continue via **Accept & save arrangement** et le PUT versionné. Un changement de projet ou d'organisation invalide la collection par le mécanisme de P1.1.

## Modules et raccordement

| Module | Rôle |
| --- | --- |
| `frontend/src/studio/comparison/comparisonModel.ts` | `buildComparison(proposals)` reçoit les `ReconstructedProposal` P1.1. Il fournit `Comparison`, avec `ComparisonPlanFrame`, `ComparisonCard`, `ComparedFootprint`, les niveaux et les `ComparisonRow` formatées. La géométrie et les indicateurs sont construits à l'ouverture pour la collection entière. |
| `ComparisonPlan.tsx` | SVG statique accessible à partir d'un cadre, des empreintes du niveau et d'un libellé. |
| `ProposalComparison.tsx` | Dialogue et états de présentation. Reçoit les propositions, l'ID sélectionné, le drapeau d'épuisement global et les callbacks `onSelect`, `onClose` et `onInspect`. |
| `comparison.css` | Styles limités au dialogue. Les cartes et le tableau défilent horizontalement sur les petits écrans pour conserver une échelle comparable. |
| `OptimizationPanel.tsx`, `Studio.tsx` et `useStudioImmersion.ts` | Points de raccordement à la collection, à la scène et au plein écran. Le comparateur reste dans le DOM du Studio en plein écran. |

La refonte peut utiliser uniquement `buildComparison` et ses types, ou embarquer le dialogue. La sélection doit toujours passer par le callback du [hook P1.1](p1-1-frontend-integration.md). Les recouvrements probables concernent le panneau d'optimisation, l'emplacement du viewport et la gestion du plein écran. La présentation peut changer indépendamment de la logique métier.

## Plans et lecture des chiffres

Chaque collection utilise un seul cadre SVG, le contour réel du sol et la même orientation X vers la droite et Z vers le bas. Les plans réutilisent `footprint` et `obstacleBox` pour projeter les formes, les rotations et les obstacles. Un même UUID reçoit la même couleur dans tous les plans. Les titres SVG identifient les objets, les verrous ont un contour distinct et les zones interdites sont marquées. L'inventaire non placé est compté dans les indicateurs.

Les plans représentent un niveau de **base Y** à la fois. Un choix commun de niveau évite de superposer visuellement des objets empilés. Les projections d'obstacles donnent un repère sur tous les niveaux. La scène 3D permet d'inspecter les piles, les volumes et les hauteurs. Le comparateur emploie les empreintes des proxies calibrés pour le mobilier.

Le tableau lit les résultats du moteur et convertit les unités pour l'affichage. Il montre l'utilisation du volume brut, les deux décomptes d'objets, le volume placé et restant, la charge utilisée et restante, la validation et la limite par proposition. CUSTOM affiche en plus le volume brut et le volume utilisable estimé. Le drapeau de budget partagé s'affiche à l'échelle du comparateur. Une valeur absente affiche **Unavailable**. Le volume restant est un indicateur agrégé. Des dispositions différentes peuvent avoir exactement les mêmes chiffres.

## Vérification manuelle

1. Démarrer le backend et le frontend avec une base de test dédiée selon le [README](../README.md#getting-started-on-windows).
2. Ouvrir un projet modifiable, cliquer sur **Optimize Space**, puis sur **Compare arrangements**.
3. Comparer les plans et les chiffres. Choisir une autre disposition avec les radios ou les flèches du clavier. Si des objets sont empilés, changer le niveau.
4. Utiliser **Back to Studio** ou **Inspect selected in 3D**, puis vérifier la sélection dans le panneau d'optimisation. Tester l'annulation, puis relancer et sauvegarder une sélection.
5. Vérifier le défilement sur écran étroit et le dialogue avec **Fullscreen**.

La validation instrumentée utilise `node scripts/validate-optimization-proposals.mjs --compare` avec `BASE_URL` pointant vers l'environnement de test. Les captures et mesures sont sous `.local/p1.2/evidence`. Les durées de rendu mesurent l'interaction Playwright et l'attente de deux images du navigateur après ouverture ou sélection. La durée du moteur est mesurée séparément.

Sur Edge en rendu logiciel, l'ouverture a pris 158 à 199 ms pour trois petits plans, 175 ms pour trois plans de 100 objets et 377 ms pour le plan de 500 objets. La sélection à 100 objets par proposition a pris 172 ms. Ces mesures ponctuelles incluent Playwright et le rendu sur le poste de validation. Le plan de 500 objets correspond à une proposition unique après épuisement du budget partagé. Il ne représente pas trois scènes de 500 formes mixtes.
