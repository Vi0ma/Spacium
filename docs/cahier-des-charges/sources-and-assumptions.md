# Sources, hypothèses et rapport de contrôle

Date de référence : 4 novembre 2026. Livrable : cahier des charges SPACIUM, version 1.0, soumis à validation pédagogique.

## 1. Méthode et périmètre de l'audit

Le dépôt local est la source principale. L'audit combine un inventaire structurel des sources, une lecture directe des composants déterminants, la lecture de la documentation technique et des rapports, puis une vérification frontend sans accès aux données de travail. Il ne s'agit ni d'un audit de sécurité certifié ni d'une réexécution complète des recettes applicatives.

L'inventaire `audit-inventory.json` contient 251 entrées avec chemin, nombre de lignes, empreinte SHA-256 et, lorsque pertinent, symboles Java/TypeScript détectés. Il couvre backend/src, frontend/src, scripts, samples, documentation existante et manifestes/configurations sélectionnés. L'inventaire est une preuve de couverture structurelle ; il ne signifie pas que chaque ligne de chaque fichier a reçu une revue sémantique exhaustive. Les principaux flux ont fait l'objet d'une analyse directe plus approfondie.

Les secrets `.env`, les identifiants privés de test, les données de base, les sauvegardes et le contenu de `.git` n'ont pas été lus. Les chemins de preuves privées mentionnés dans les rapports n'ont pas été transformés en données publiées. Le manifeste public des actifs fournis et la configuration de refus d'accès Vite ont été consultés séparément de l'inventaire initial.

### Composants déterminants examinés

| Domaine | Fichiers et mécanismes de preuve |
| --- | --- |
| Scénarios | `ScenarioRegistry.java` : quatre scénarios disponibles ; trois spécialisations indisponibles |
| Projet | `ProjectController.java`, `ProjectDtos.java`, `ProjectService.java`, `ProjectEntity.java`, `ProjectRepository.java` : validation, JSONB, verrous, copie et version |
| Identité | `AuthController.java`, `IdentityService.java`, `OrganizationController.java`, `SecurityConfiguration.java` : inscription, session, CSRF, rôles et dernier OWNER |
| Isolation | `TenantFilter.java`, `TenantContext.java`, `TenantTransactionManager.java`, `RuntimeDatabaseGuard.java`, migrations V3 à V6 et politiques V7/V9 |
| Géométrie | `Geometry.java`, `Footprints.java`, `ShapeGeometry.java`, `SpaceGeometry.java` et contreparties frontend |
| Calcul | `ExtremePointPacker.java`, `ShapeCandidates.java`, `SolutionValidator.java`, `PackingModel.java`, `OptimizationController.java` |
| Éditeur | `store.ts`, `Studio.tsx`, `Viewport.tsx`, `TopView.tsx`, placement, interaction, rotation, historique et outils |
| Espaces et formes | `frontend/src/spaces/`, `frontend/src/shapes/`, module backend shapes, migrations V7/V8 |
| Mobilier | `FurnitureAssets.java`, `Furniture.java`, `GlbInspector.java`, `FurnitureController.java`, entité/repository, migration V9 |
| Import et adaptation | `packageImport.ts`, `glb.ts`, `processModel.ts`, `processing.ts`, `asset.worker.ts`, `performance.ts`, `cache.ts`, `FurnitureVisual.tsx`, `SceneBudget.tsx` |
| Interfaces | `main.tsx`, `App.tsx`, `auth.tsx`, pages, bibliothèques et gestion d'organisation |
| Exploitation | README, Compose principal/de validation, pom.xml, package.json, configuration applicative et Vite |
| Qualité | Tests Java/frontend, scripts validate/benchmark et rapports verification*.md |

Les références [R01] à [R18] de l'annexe B désignent les chemins complets. Les tableaux de traçabilité relient chacune des 34 exigences fonctionnelles à une source, un test existant ou une validation future.

## 2. Arbitrages entre sources

| Point | Source ancienne ou ambiguïté | Base retenue |
| --- | --- | --- |
| Packing mixte | Ancien jalon de formes limité aux boîtes | Moteur actuel `EXTREME_POINT_MIXED_FOOTPRINT_V2` et tests MixedPackingTest |
| Pièces | ROOM affiché indisponible | Aménagement réalisable par CUSTOM ; spécialisation ROOM non active |
| Import | Roadmap annonce encore GLB/glTF comme futur | Contrôleurs et importeurs actuels : GLB, dossier/ZIP glTF statique |
| Rotation | Ancien mobilier limité à 0/90° | Champ optionnel rotationYDegrees et gestes précis ; calcul conservant le lacet explicite |
| Plein écran | verification-milestone-54 décrit un viewport isolé | Correction ultérieure et code actuel conservant panneaux et barre |
| Dimensions mobilier | Anciens textes avec plafond d'un million de mm | Calibration 32 bits positive ; limite d'espace conservée séparément |
| Complexité des imports | Anciens budgets seulement de rendu | Inspection de source distincte, dérivés sûrs, original 25 Mio par défaut et requête multipart 105 MB |
| Simplification | Cibles de triangles susceptibles d'être prises pour garanties | Cibles bornées ; variante rejetée si enveloppe trop modifiée ; plante historique non simplifiée en triangles |
| Historique | Undo/Redo peut suggérer archivage métier | Historique local borné ; runs et arrangements multiples non persistés |

Les messages de validation de certaines formes conservent des libellés historiques de limites, alors que les prédicats ont été élargis pour le mobilier. Le cahier cite les règles effectives et recommande une harmonisation future des messages ; aucun correctif applicatif n'a été réalisé.

## 3. Vérification du logiciel

**Réexécuté pendant cette tâche :** `npm.cmd test`, depuis frontend. Vitest 3.2.7 : 22 fichiers et 127 tests réussis. Le passage couvre notamment géométrie, scènes, empreintes, placement, historique, rotation, packaging, traitement et cycle de plein écran. Ce résultat est une campagne unitaire frontend ; il ne valide pas à lui seul les gestes réels, le moteur Java ou PostgreSQL.

**Présent mais non réexécuté :** tests backend de géométrie, packing, API, sessions et RLS ; scripts authentifiés de navigateur ; tests de redémarrage et benchmarks. Leur lancement peut ajouter des comptes/projets de recette ou solliciter une base dédiée : il a été exclu de cet audit documentaire afin de ne pas intervenir sur les données.

**Résultats historiques cités avec attribution :** `docs/verification-fullscreen-correction.md` annonce 142 tests backend réussis ; `docs/verification-adaptive-furniture.md` décrit ses propres mesures Chrome/SwiftShader et leurs limites. Aucune de ces valeurs n'est annoncée comme nouvellement mesurée ici. Aucun benchmark, test de restauration, test de charge ou déploiement public n'a été exécuté dans cette tâche.

## 4. Fabrication des livrables

La source rédactionnelle est `SPACIUM_Cahier_des_Charges.md`. Elle comprend la couverture, le contrôle documentaire, un sommaire interne, les 19 chapitres, la conclusion et les annexes. Les deux documents générés reprennent cette source complète.

- DOCX : génération avec python-docx, styles de titres, tables à en-têtes répétés, 10 figures intégrées, en-tête/pied de page, champ PAGE et 103 liens internes de sommaire. Le sommaire Word est une navigation statique par titres, sans numéros de page précalculés ; la pagination dépend du moteur Word local.
- PDF : composition ReportLab de 40 pages A4, polices incorporées, sommaire cliquable avec pages, 138 signets, pieds de page et 10 figures.
- Figures : neuf sources Mermaid et une source PlantUML, avec dix PNG de mise en page éditoriale produits localement. Les PNG sont des représentations composées des mêmes mécanismes, et non des captures d'application ni une sortie revendiquée du moteur PlantUML.
- Planification : barres de semaines relatives dans la figure 10 ; son fichier Mermaid représente les dépendances des mêmes lots. Aucune date réelle d'exécution n'est reconstituée.

Les outils de documents distribués avec cette session supposent un environnement de dépendances qui n'était pas disponible sur cet hôte Windows. Les bibliothèques manquantes ont été installées, avec autorisation, uniquement dans `C:/tmp/spacium-doc-tools`. ReportLab et Pillow étaient déjà présents. Mermaid/jsdom ont été installés dans un second dossier temporaire. Aucune dépendance du projet SPACIUM n'a été ajoutée ou changée.

Le renderer prescrit `render_docx.py` a été tenté ; il échoue sur l'absence de pdf2image. Un export natif par une nouvelle instance Word masquée a ensuite été tenté mais est resté bloqué. Seule cette instance, identifiée par son heure de création, a été arrêtée ; les instances Word préexistantes n'ont pas été fermées. Le PDF final a donc été composé indépendamment depuis le même Markdown.

**Limite importante : le DOCX est validé structurellement et par comparaison de contenu, mais sa mise en page native dans Word n'a pas pu être vérifiée visuellement. Le PDF ne constitue pas un rendu du DOCX. Les deux fichiers peuvent avoir une pagination différente.** Une ouverture locale du DOCX avant remise académique reste recommandée.

## 5. Contrôles documentaires

Le fichier `quality-check.json` consigne les empreintes des trois livrables et les contrôles automatisés. Les 201 paragraphes rédactionnels de plus de 70 caractères sont retrouvés dans le DOCX et le PDF après normalisation des espaces et de la mise en forme. Les 34 identifiants EF et les 19 chapitres sont présents. Le package OOXML s'ouvre avec python-docx, son ZIP est intègre, il contient 16 tables et 10 images ; aucun lien interne du sommaire n'a une cible absente.

Le PDF a été ouvert par PyMuPDF et toutes ses pages ont été rasterisées. Une revue d'ensemble des 40 pages et une inspection agrandie des pages de sommaire, tableaux et figures ont été réalisées. Un défaut de glyphe dans une formule a été détecté puis corrigé dans la source ; les fichiers ont été régénérés. Aucun bloc de texte n'est détecté hors des marges de sécurité et aucune page blanche n'est identifiée. Les tableaux continués répètent leurs en-têtes. Cette revue n'est pas une certification typographique automatique exhaustive ni une inspection native du DOCX.

`diagrams/syntax-validation.json` contient les résultats du parseur Mermaid : les neuf fichiers .mmd sont acceptés. La source PlantUML a fait l'objet d'une vérification structurelle et d'une relecture ; aucun exécutable PlantUML n'était disponible pour une validation native. Son statut ne doit pas être confondu avec les neuf validations par parseur.

La revue éditoriale a contrôlé : étendue multidomaine, distinction édition/validation/optimisation, absence d'IA revendiquée, rôles réels, instantanés JSONB, absence de microservices inventés, statut des évolutions, cohérence des numéros, unités, exceptions et critères d'acceptation. Aucune capture privée ni donnée d'identification de compte de recette n'est publiée.

## 6. Hypothèses encore ouvertes

- Année universitaire, noms de l'équipe, effectif, encadrant et signatures.
- Durée officielle du PFA et approbation du plan relatif de 16 semaines.
- Validation des priorités MoSCoW et des seuils de recette non fonctionnels proposés.
- Poste de référence, navigateurs effectivement retenus, accessibilité et charge multiutilisateur.
- Périmètre d'exploitation publique, sauvegarde/restauration, politique de données personnelles et engagements de disponibilité.
- Captures de soutenance à préparer avec une organisation de démonstration contrôlée.

Ces points sont signalés dans le cahier et ne sont pas remplacés par des valeurs inventées.

## 7. Conservation du projet et reproductibilité

Tous les nouveaux fichiers de travail livrés sont dans `docs/cahier-des-charges/`. Les images de contrôle et les dépendances temporaires sont dans C:/tmp. Aucun backend, frontend, schéma, Compose, actif 3D existant ou document antérieur n'a été réécrit. Les empreintes des fichiers inventoriés sont revérifiées par le générateur ; aucun écart applicatif n'a été constaté pendant la production. Aucun accès de mutation à la base n'a été effectué ; aucun commit, push, reset ou changement de l'historique Git n'a été réalisé.

Les scripts `build_document.py`, `build_pdf.py`, `qa_document.py` et `validate_diagrams.mjs` rendent la fabrication et les contrôles explicites. Ils contiennent les chemins temporaires propres à cette session ; une reconstruction sur un autre poste doit adapter ces chemins et fournir les dépendances et polices. `export_word.ps1` conserve la tentative d'export natif ; il n'est pas requis pour reconstruire le PDF final.

La source Markdown doit être modifiée avant toute régénération. Le sommaire PDF est recalculé par le moteur. Le sommaire Markdown doit être régénéré si des titres changent. Les sources de diagrammes et leurs mises en page doivent évoluer ensemble ; le parseur valide la syntaxe, pas la vérité métier.
