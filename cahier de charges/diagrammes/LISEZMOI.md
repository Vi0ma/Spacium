# Sources des diagrammes SPACIUM

Les cinq figures existent en SVG vectoriel modifiable et en PNG haute définition. Le fichier `generer_diagrammes.py` contient leurs sources de dessin, réparties entre cinq fonctions : `cas`, `classes`, `activite`, `gantt` et `architecture`.

La régénération utilise Python, ReportLab et PyMuPDF. Les textes, positions, couleurs et connecteurs sont modifiables dans ce fichier. Les SVG peuvent également être édités dans un logiciel de dessin vectoriel.

## Correspondance avec le projet

- Cas d’utilisation : rôles de `TenantContext`, accès de `IdentityService`, parcours de `frontend/src/App.tsx` et du studio. Administrateur regroupe ici ADMIN et OWNER ; seuls les propriétaires peuvent gérer les propriétaires.
- Classes : `IdentityService.Organization`, `ProjectEntity`, `ScenarioRegistry.Scenario`, `ProjectService.GeometryDocument`, `Geometry.Space`, `Geometry.Box`, `ShapeGeometry.Definition` et `Furniture.Reference`. Le lien projet/contenu décrit la géométrie sérialisée, pas une nouvelle entité persistante. Les compositions sont celles des instantanés du projet. La géométrie de Box est normalisée dans son constructeur et contrôlée avant sauvegarde. Les formes concrètes ne sont pas développées.
- Activité : contrôles de `Geometry`, parcours `useOptimizationPreview` et sauvegarde versionnée de `ProjectService`. Un refus restitue le brouillon ; sa sauvegarde reste soumise à validation. Les losanges sans texte fusionnent les chemins alternatifs.
- Gantt : proposition de consolidation relative, sans dates contractuelles. Le socle est déjà réalisé selon le README et les vérifications récentes ; les barres ne prétendent pas reconstituer le calendrier historique. Les mentions anciennes de la feuille de route sont recoupées avec les modules actuels.
- Architecture : serveur Spring Boot unique, interface React, PostgreSQL via Docker, JPA, Flyway, JTS et fichiers de mobilier délivrés après authentification. Aucun microservice n’est ajouté.

## Régénérer le document enrichi

Depuis la racine du projet, exécuter les scripts `verification/construire_version.py`, puis `verification/exporter_version.ps1` (Microsoft Word requis pour cet export), puis `verification/verifier_version.py`. Le fichier `verification/base_cahier.py` sert de base de contenu ; utiliser `construire_version.py` pour produire la version enrichie sans réécrire les originaux.

Les figures sont numérotées dans leur ordre d’apparition dans le document : modèle métier, activité, cas d’utilisation, architecture et Gantt.
