# CAHIER DES CHARGES

## SPACIUM

Plateforme de planification, d'aménagement et d'optimisation d'espaces tridimensionnels

École : École Marocaine des Sciences de l'Ingénieur (EMSI)  
Filière : Génie Informatique  
Spécialisation : Développement Digital et Systèmes d'Information  
Nature du projet : Projet de Fin d'Année (PFA)  
Année universitaire : [à confirmer par l'établissement]  
Étudiante(s) / membres de l'équipe : [à renseigner]  
Encadrant pédagogique : [à renseigner]  
Version : 1.0 — Date de référence : 4 novembre 2026

Document de spécification soumis à validation pédagogique

<!-- PAGE -->

# Contrôle du document

Le présent cahier définit les exigences du produit SPACIUM et les rapproche d'une base d'implémentation examinée dans le dépôt. Il sert de référence à l'équipe, à l'encadrant et au jury pour apprécier le périmètre, les choix techniques et la recette. La présence de code ne vaut pas certification de fonctionnement dans tous les environnements.

| Version | Date | Objet | Statut |
| --- | --- | --- | --- |
| 1.0 | 04/11/2026 | Spécification initiale fondée sur l'audit du dépôt | Soumise à validation |

| Responsabilité | Titulaire | Validation attendue |
| --- | --- | --- |
| Maîtrise du périmètre et réalisation | Équipe PFA [à renseigner] | Nom, date, signature |
| Supervision pédagogique | Encadrant EMSI [à renseigner] | Avis et approbation du périmètre |
| Relecture technique | [à désigner] | Cohérence architecture, sécurité et recette |
| Approbation finale | [à renseigner] | Version acceptée et réserves |

**Convention de preuve.** « Implémenté » signifie qu'un chemin de code correspondant a été identifié ; « Partiel » indique un périmètre limité ; « Prévu » exprime une évolution proposée, non une promesse existante ; « Non vérifié » désigne un résultat opérationnel ou une propriété qui reste à démontrer. Ces statuts sont indépendants de la priorité MoSCoW : M = indispensable, S = souhaitable, C = optionnel, W = hors périmètre actuel.

**Référentiel.** Le code actuel prime sur les documents historiques. Les références [R01] à [R18], définies en annexe, désignent des fichiers du dépôt. Les rapports de vérification constituent des preuves historiques attribuées ; leurs chiffres ne sont pas présentés comme des mesures de cet audit. La seule suite applicative réexécutée ici est la suite frontend : 127 tests réussis dans 22 fichiers. Aucun test nécessitant une écriture en base n'a été lancé pour ce travail documentaire.

**Informations à confirmer.** Les noms, l'année universitaire, la durée officielle du PFA, les signatures et les engagements de service demeurent à valider. La date cible figurant dans l'ancienne feuille de route ne constitue pas une date académique approuvée.

<!-- TOC -->

## Sommaire

- [1. Introduction générale](#1-introduction-générale)
  - [1.1 Objet du projet](#11-objet-du-projet)
  - [1.2 Motivations et enjeux](#12-motivations-et-enjeux)
  - [1.3 Bénéfices attendus et lecture du document](#13-bénéfices-attendus-et-lecture-du-document)
- [2. Contexte et problématique](#2-contexte-et-problématique)
  - [2.1 Une difficulté commune à plusieurs domaines](#21-une-difficulté-commune-à-plusieurs-domaines)
  - [2.2 Scénarios représentatifs](#22-scénarios-représentatifs)
  - [2.3 Question centrale d'ingénierie](#23-question-centrale-dingénierie)
- [3. Présentation de la solution SPACIUM](#3-présentation-de-la-solution-spacium)
  - [3.1 Vision et objectifs](#31-vision-et-objectifs)
  - [3.2 Parcours principal](#32-parcours-principal)
  - [3.3 Capacité existante et extension métier](#33-capacité-existante-et-extension-métier)
- [4. Étude des besoins](#4-étude-des-besoins)
  - [4.1 Acteurs et responsabilités](#41-acteurs-et-responsabilités)
  - [4.2 Attentes des parties prenantes](#42-attentes-des-parties-prenantes)
  - [4.3 Histoires utilisateur](#43-histoires-utilisateur)
- [5. Périmètre fonctionnel](#5-périmètre-fonctionnel)
  - [5.1 Comptes et organisations](#51-comptes-et-organisations)
  - [5.2 Gestion des projets](#52-gestion-des-projets)
  - [5.3 Scénarios spatiaux](#53-scénarios-spatiaux)
  - [5.4 Création et configuration d'espaces](#54-création-et-configuration-despaces)
  - [5.5 Éditeur spatial 3D](#55-éditeur-spatial-3d)
  - [5.6 Modes de visualisation](#56-modes-de-visualisation)
  - [5.7 Bibliothèques d'objets et de mobilier](#57-bibliothèques-dobjets-et-de-mobilier)
  - [5.8 Importation de modèles 3D](#58-importation-de-modèles-3d)
  - [5.9 Studio de formes personnalisées](#59-studio-de-formes-personnalisées)
  - [5.10 Validation spatiale](#510-validation-spatiale)
  - [5.11 Optimisation](#511-optimisation)
  - [5.12 Historique et sauvegarde](#512-historique-et-sauvegarde)
  - [5.13 Performance et qualité visuelle](#513-performance-et-qualité-visuelle)
  - [5.14 Exploration, mesure et tableau de bord](#514-exploration-mesure-et-tableau-de-bord)
- [6. Exigences fonctionnelles détaillées](#6-exigences-fonctionnelles-détaillées)
  - [6.1 Identité et accès](#61-identité-et-accès)
  - [6.2 Projets et espaces](#62-projets-et-espaces)
  - [6.3 Manipulation et représentation](#63-manipulation-et-représentation)
  - [6.4 Validation et proposition automatique](#64-validation-et-proposition-automatique)
  - [6.5 Ressources et évolutions](#65-ressources-et-évolutions)
- [7. Exigences non fonctionnelles](#7-exigences-non-fonctionnelles)
  - [7.1 Limites existantes et performance observée](#71-limites-existantes-et-performance-observée)
  - [7.2 Qualification de l'exploitation](#72-qualification-de-lexploitation)
- [8. Règles métier et contraintes](#8-règles-métier-et-contraintes)
  - [8.1 Référentiel spatial commun](#81-référentiel-spatial-commun)
  - [8.2 Orientations et familles d'objets](#82-orientations-et-familles-dobjets)
  - [8.3 Espaces, actifs et droits](#83-espaces-actifs-et-droits)
- [9. Cas d'utilisation](#9-cas-dutilisation)
  - [CU-001 — Créer et ouvrir un projet](#cu-001--créer-et-ouvrir-un-projet)
  - [CU-002 — Construire une pièce personnalisée](#cu-002--construire-une-pièce-personnalisée)
  - [CU-003 — Importer un meuble](#cu-003--importer-un-meuble)
  - [CU-004 — Placer et orienter une chaise](#cu-004--placer-et-orienter-une-chaise)
  - [CU-005 — Diagnostiquer un conflit](#cu-005--diagnostiquer-un-conflit)
  - [CU-006 — Obtenir puis décider d'une optimisation](#cu-006--obtenir-puis-décider-dune-optimisation)
  - [CU-007 — Sauvegarder et rouvrir](#cu-007--sauvegarder-et-rouvrir)
  - [CU-008 — Gérer un accès d'organisation](#cu-008--gérer-un-accès-dorganisation)
- [10. Conception et architecture technique](#10-conception-et-architecture-technique)
  - [10.1 Architecture générale](#101-architecture-générale)
  - [10.2 Choix technologiques constatés](#102-choix-technologiques-constatés)
  - [10.3 Données et flux](#103-données-et-flux)
  - [10.4 Développement et déploiement](#104-développement-et-déploiement)
- [11. Modélisation UML et diagrammes](#11-modélisation-uml-et-diagrammes)
  - [11.1 Contexte et cas d'utilisation](#111-contexte-et-cas-dutilisation)
  - [11.2 Composants et modèle de données](#112-composants-et-modèle-de-données)
  - [11.3 Types du domaine et activité d'édition](#113-types-du-domaine-et-activité-dédition)
  - [11.4 Séquences de persistance et d'optimisation](#114-séquences-de-persistance-et-doptimisation)
  - [11.5 Cycle des interactions spatiales](#115-cycle-des-interactions-spatiales)
- [12. Interfaces et expérience utilisateur](#12-interfaces-et-expérience-utilisateur)
  - [12.1 Navigation et écrans](#121-navigation-et-écrans)
  - [12.2 Organisation du Studio](#122-organisation-du-studio)
  - [12.3 Objectifs ergonomiques et captures](#123-objectifs-ergonomiques-et-captures)
- [13. Stratégie d'optimisation et validation géométrique](#13-stratégie-doptimisation-et-validation-géométrique)
  - [13.1 Représentation et problème traité](#131-représentation-et-problème-traité)
  - [13.2 Préparation et ordre de traitement](#132-préparation-et-ordre-de-traitement)
  - [13.3 Génération et évaluation des candidats](#133-génération-et-évaluation-des-candidats)
  - [13.4 Politique de collision](#134-politique-de-collision)
  - [13.5 Validation indépendante du résultat](#135-validation-indépendante-du-résultat)
  - [13.6 Coût, bornes et limites](#136-coût-bornes-et-limites)
- [14. Sécurité et gestion des données](#14-sécurité-et-gestion-des-données)
  - [14.1 Identité et session](#141-identité-et-session)
  - [14.2 Autorisation et isolation](#142-autorisation-et-isolation)
  - [14.3 Persistance, imports et accès aux actifs](#143-persistance-imports-et-accès-aux-actifs)
  - [14.4 Intégrité et exploitation](#144-intégrité-et-exploitation)
- [15. Plan de tests et critères d'acceptation](#15-plan-de-tests-et-critères-dacceptation)
  - [15.1 Niveaux et preuves](#151-niveaux-et-preuves)
  - [15.2 Matrice de recette](#152-matrice-de-recette)
  - [15.3 Protocole de recette finale](#153-protocole-de-recette-finale)
- [16. Planification et organisation du projet](#16-planification-et-organisation-du-projet)
  - [16.1 Base et hypothèses de planification](#161-base-et-hypothèses-de-planification)
  - [16.2 Organisation du travail](#162-organisation-du-travail)
- [17. Risques et mesures d'atténuation](#17-risques-et-mesures-datténuation)
- [18. Livrables et critères de réussite](#18-livrables-et-critères-de-réussite)
  - [18.1 Ensemble attendu](#181-ensemble-attendu)
  - [18.2 Critères de succès du socle](#182-critères-de-succès-du-socle)
- [19. Limites et perspectives d'évolution](#19-limites-et-perspectives-dévolution)
  - [19.1 Limites actuelles](#191-limites-actuelles)
  - [19.2 Évolutions proposées](#192-évolutions-proposées)
- [Conclusion générale](#conclusion-générale)
- [Annexes](#annexes)
  - [A. Glossaire et acronymes](#a-glossaire-et-acronymes)
  - [B. Références du dépôt](#b-références-du-dépôt)
  - [C. Matrice de traçabilité des exigences](#c-matrice-de-traçabilité-des-exigences)
  - [D. Matrice synthétique d'implémentation](#d-matrice-synthétique-dimplémentation)
  - [E. Dépendances et index des diagrammes](#e-dépendances-et-index-des-diagrammes)
  - [F. Hypothèses et points soumis à confirmation](#f-hypothèses-et-points-soumis-à-confirmation)
  - [G. Contrôle final de cohérence](#g-contrôle-final-de-cohérence)

<!-- /TOC -->

<!-- PAGE -->

# 1. Introduction générale

## 1.1 Objet du projet

SPACIUM traite une difficulté commune au chargement et à l'aménagement : utiliser un volume disponible tout en respectant les dimensions, les obstacles et les règles de placement des objets. Le produit associe un éditeur tridimensionnel, une vue de dessus interactive, une validation géométrique et une proposition automatique d'arrangement. Le projet conservé en base rassemble la configuration de l'espace et les objets individualisés qui y sont disposés.

Le champ d'application comprend les enveloppes de camion, de palette et de conteneur, mais également les pièces et autres espaces personnalisés. Un même atelier permet de manipuler des cartons, des formes extrudées et du mobilier issu de véritables modèles 3D. Une pièce est actuellement réalisée avec le scénario CUSTOM ; le scénario nommé ROOM reste indisponible dans le registre. Cette distinction évite de confondre une capacité effective d'aménagement avec une spécialisation métier encore à développer [R01, R03].

## 1.2 Motivations et enjeux

Un plan dessiné ou une liste de dimensions ne suffit pas toujours à déterminer si plusieurs objets peuvent coexister dans un espace. Une orientation modifie l'emprise ; une structure réduit les possibilités ; un objet élevé peut manquer de support. Le besoin est donc double : rendre les décisions compréhensibles et empêcher l'enregistrement d'un état géométriquement incohérent.

Le projet présente un intérêt pédagogique par l'articulation de plusieurs disciplines : modélisation du domaine, géométrie algorithmique, interaction graphique, transactions, contrôle d'accès et validation expérimentale. La difficulté ne se résume pas au rendu d'une scène : les représentations visuelle, géométrique et persistée doivent rester cohérentes, y compris après optimisation, annulation, rotation, changement d'organisation ou réouverture.

## 1.3 Bénéfices attendus et lecture du document

Les bénéfices attendus sont une préparation plus explicite des arrangements, une détection précoce des conflits et une comparaison contrôlée entre une disposition manuelle et une proposition heuristique. Aucune réduction chiffrée de coût, aucun gain industriel et aucune certification physique ne sont établis par le dépôt.

Les chapitres 2 à 9 définissent le problème, les acteurs et les exigences. Les chapitres 10 à 14 exposent les mécanismes techniques et leurs limites. Les chapitres 15 à 19 organisent la recette, la réalisation et les évolutions. Les annexes assurent la traçabilité jusqu'au code et distinguent les preuves réexécutées des comptes rendus antérieurs.

# 2. Contexte et problématique

## 2.1 Une difficulté commune à plusieurs domaines

Dans un chargement, l'utilisateur cherche à exploiter l'enveloppe disponible sans dépasser la charge ni créer d'intersection ou d'empilement invalide. Dans une pièce, il doit tenir compte d'un contour parfois concave, des colonnes, des murs intérieurs et des zones qu'il souhaite laisser libres. Le mobilier ajoute un décalage entre la richesse du maillage visible et la géométrie simplifiée utilisable pour la validation.

Une organisation manuelle par essais successifs peut oublier une contrainte située hors du point de vue courant. Une vue perspective aide à comprendre les hauteurs ; une vue de dessus facilite l'alignement et l'analyse des emprises. Les deux doivent représenter les mêmes objets et les mêmes positions. Une image convaincante ne démontre cependant pas l'absence de collision : une vérification indépendante reste nécessaire.

## 2.2 Scénarios représentatifs

**Chargement de matériel.** Un préparateur dispose des caisses de tailles différentes sur une palette. Une caisse fragile doit rester au sol ; une autre ne peut être empilée que si toute son emprise repose sur un support autorisé. Une proposition automatique doit identifier les caisses non placées plutôt que les faire disparaître.

**Aménagement d'une pièce.** Une utilisatrice dessine une salle en L, ajoute un poteau et réserve une zone de passage. Elle place un bureau et plusieurs chaises importées. Une rotation de 37° peut libérer une zone, mais aussi provoquer une collision avec une structure. La géométrie du proxy de collision détermine la validité ; le détail des pieds de chaise ne constitue pas une simulation de contact.

**Préparation d'un espace polyvalent.** Une équipe conserve plusieurs projets dans une organisation privée. Un membre consulte l'arrangement sans pouvoir l'altérer ; un éditeur prépare une variante. Deux sauvegardes concurrentes doivent produire un conflit explicite plutôt qu'écraser silencieusement le travail le plus récent.

## 2.3 Question centrale d'ingénierie

**Comment concevoir une plateforme cohérente de planification tridimensionnelle, utilisable pour plusieurs familles d'espaces et d'objets, qui combine manipulation interactive, validation explicable, optimisation bornée et persistance isolée par organisation ?**

La réponse doit concilier exactitude et réactivité. Tester tous les arrangements possibles n'est pas réaliste dans le périmètre du projet ; une heuristique bornée peut produire une solution réalisable sans prouver qu'elle est la meilleure. De même, vérifier des proxies extrudés est moins coûteux qu'une simulation de maillages complets, mais impose d'expliquer l'approximation à l'utilisateur.

<!-- PAGE -->

# 3. Présentation de la solution SPACIUM

## 3.1 Vision et objectifs

SPACIUM propose un atelier de préparation d'espaces où chaque objet conserve une identité, une définition géométrique, des propriétés de manipulation et une pose. L'utilisateur construit un arrangement, reçoit une information sur sa validité, puis choisit de le sauvegarder ou de demander une proposition automatique. La validation serveur demeure la décision finale avant persistance [R03, R04].

L'objectif général est de fournir un environnement reproductible pour organiser un espace tridimensionnel sous contraintes explicites. Les objectifs spécifiques sont de représenter plusieurs scénarios avec un contrat commun, d'offrir des manipulations précises, de conserver les métadonnées des instances, d'expliquer les refus de placement et de séparer les données des organisations. L'optimisation soutient le travail de l'utilisateur ; elle ne remplace ni la décision métier ni une étude de sécurité physique.

## 3.2 Parcours principal

Après authentification, l'utilisateur sélectionne son organisation, crée un projet et choisit un scénario disponible. Il configure l'enveloppe ou dessine un espace personnalisé. Il ajoute des objets depuis les bibliothèques, règle leurs poses dans le Studio, traite les conflits, puis sauvegarde. Il peut aussi générer une prévisualisation optimisée, en examiner les métriques et les objets non placés, l'annuler ou l'accepter explicitement avec sauvegarde.

Le produit se distingue techniquement par l'utilisation d'une définition commune dans la vue 3D, la vue de dessus, la validation et le moteur de placement. L'identité d'une instance ne dépend pas du SKU. La bibliothèque fournit un instantané de définition ; modifier un modèle ne modifie pas rétroactivement les objets déjà enregistrés dans un projet.

## 3.3 Capacité existante et extension métier

| Capacité | Base vérifiée | Réserve |
| --- | --- | --- |
| Camion, palette, conteneur | Scénarios actifs, enveloppes rectangulaires | Pas de calcul d'essieux ni de stabilité |
| Pièce ou espace libre | CUSTOM, contour simple concave accepté | Pas d'ouvertures ni de contour troué |
| Mobilier réel | Catalogue local, import, calibration, rotation Y | Collision par proxy, pas par maillage détaillé |
| Formes sur mesure | Primitives et polygones extrudés | Debout, au sol, sans inclinaison arbitraire |
| Optimisation mixte | Heuristique déterministe validée | Recherche bornée, pas d'optimalité garantie |
| Travail en organisation | Sessions, rôles, isolation et versions | Pas de coédition simultanée |

Les scénarios WAREHOUSE, ROOM et SHELF existent dans le registre avec `available=false`. Ils ne doivent pas être proposés comme des fonctions spécialisées actives. CUSTOM permet déjà certains usages de pièce ou d'entrepôt générique, sans fournir les règles spécialisées de ces futurs scénarios [R01].

# 4. Étude des besoins

## 4.1 Acteurs et responsabilités

Le visiteur non authentifié accède à l'inscription et à la connexion. Un compte authentifié peut créer une organisation et sélectionner une adhésion active. Il n'existe pas de rôle applicatif global « super-administrateur » identifié : les droits OWNER, ADMIN, EDITOR et VIEWER sont définis par organisation [R02]. L'opérateur de base est un rôle d'exploitation externe à l'interface métier.

| Action | OWNER | ADMIN | EDITOR | VIEWER |
| --- | --- | --- | --- | --- |
| Consulter projets et bibliothèques autorisés | Oui | Oui | Oui | Oui |
| Modifier, enregistrer, importer, optimiser | Oui | Oui | Oui | Non |
| Renommer l'organisation, gérer membres ordinaires | Oui | Oui | Non | Non |
| Attribuer ou gérer un OWNER | Oui | Non | Non | Non |
| Consulter les événements d'audit | Oui | Oui | Non | Non |

Le dernier propriétaire actif est protégé contre une rétrogradation ou une désactivation. Les adhésions désactivées n'accordent plus d'accès. L'ajout d'un membre utilise l'adresse d'un compte déjà inscrit ; il n'envoie pas d'invitation par courriel.

## 4.2 Attentes des parties prenantes

L'éditeur attend une manipulation précise, une explication des conflits et la conservation de ses brouillons pendant les changements de vue. Le lecteur attend une consultation sans pouvoir enregistrer d'altérations. Le propriétaire attend la maîtrise des accès et l'absence de visibilité sur les données d'autres organisations. L'encadrant attend une correspondance explicite entre exigences, code et preuves de validation. L'équipe de développement attend des limites de domaine stables pour éviter une confusion entre rendu, placement et simulation physique.

## 4.3 Histoires utilisateur

| ID | Histoire | Exigences associées |
| --- | --- | --- |
| HU-01 | Comme éditeur, créer un projet adapté à une palette ou une pièce pour préparer un arrangement réel. | EF-005 à EF-009 |
| HU-02 | Comme aménageur, dessiner une salle concave et réserver un passage pour éviter les occupations interdites. | EF-010 à EF-012 |
| HU-03 | Comme éditeur, importer une chaise, calibrer son emprise et la faire pivoter précisément. | EF-016 à EF-019 |
| HU-04 | Comme préparateur, obtenir une proposition et les raisons des objets non placés avant de décider. | EF-023 à EF-025 |
| HU-05 | Comme membre, sauvegarder puis rouvrir les mêmes poses et références. | EF-007, EF-026 |
| HU-06 | Comme propriétaire, attribuer un rôle de lecture et empêcher les écritures de ce membre. | EF-003, EF-004 |
| HU-07 | Comme éditeur, annuler une manipulation sans modifier la version serveur. | EF-027 |

<!-- PAGE -->

# 5. Périmètre fonctionnel

Chaque module est décrit par son objectif, ses interactions et ses règles. Les critères ci-dessous constituent une recette observable ; ils ne signifient pas qu'une campagne complète a été réexécutée lors de cet audit.

## 5.1 Comptes et organisations

**Objectif et interaction.** Inscrire un compte, établir une session, sélectionner une organisation et gérer ses adhésions. Entrées : adresse, nom affiché, mot de passe ou modification de rôle. Sorties : profil, organisation active, annuaire et audit. L'inscription crée atomiquement une organisation privée. Les mutations exigent CSRF et droits adaptés. Dépendances : Spring Security, Spring Session JDBC, IdentityService, contexte locataire et RLS. **Statut : implémenté. Recette :** un VIEWER ne peut pas enregistrer ; un ADMIN ne peut pas promouvoir un OWNER ; une adhésion étrangère est refusée [R02, R12].

## 5.2 Gestion des projets

**Objectif et interaction.** Créer, lister, ouvrir, dupliquer, modifier et supprimer un projet. Entrées : nom, scénario, espace, inventaire et version. Sortie : agrégat horodaté et versionné. La sauvegarde valide la géométrie et les références de mobilier avant transaction. Dépendances : ProjectController, ProjectService et JPA. **Statut : implémenté. Recette :** une version périmée reçoit 409, une géométrie invalide n'altère pas le projet conservé [R03].

## 5.3 Scénarios spatiaux

**Objectif et interaction.** Choisir TRUCK, PALLET, CONTAINER ou CUSTOM et adapter les valeurs initiales. Entrée : identifiant du registre ; sortie : configuration initiale modifiable. Les scénarios indisponibles sont refusés côté serveur. La palette utilise une enveloppe de chargement, pas une simulation de structure de palette. **Statut : implémenté pour quatre scénarios, prévu pour les trois autres. Recette :** CUSTOM sans définition de plan est refusé [R01].

## 5.4 Création et configuration d'espaces

**Objectif et interaction.** Dessiner un contour simple, choisir une hauteur et ajouter colonnes, blocs, murs intérieurs et zones. Entrées : sommets X/Z, dimensions et propriétés des structures ; sortie : définition d'espace version 1 dans le projet. Le contour doit être fermé, sans auto-intersection ; ses bornes déterminent l'enveloppe. Une zone NO_PLACEMENT s'applique sur toute la hauteur ; VISUAL_ZONE n'interdit pas le placement. L'épaisseur des murs périphériques est visuelle. Les structures restent distinctes de l'inventaire. **Statut : implémenté avec limites. Recette :** appliquer les modifications forme une seule action annulable ; sauvegarder refuse un objet hors du contour [R06].

## 5.5 Éditeur spatial 3D

**Objectif et interaction.** Manipuler les instances par sélection, déplacement direct, gizmo XYZ et champs numériques. Entrées : gestes ou valeurs en millimètres ; sorties : brouillon, sélection et validation. Une manipulation directe invalide est rejetée au relâchement ; une édition numérique invalide peut rester visible et bloquer la sauvegarde. Verrous, visibilité, focus, duplication, presse-papiers local et suppression concernent l'instance identifiée par UUID. Dépendances : Zustand, modèle de placement, R3F. **Statut : implémenté ; multisélection différée. Recette :** un geste validé génère une seule entrée d'historique [R07].

## 5.6 Modes de visualisation

**Objectif et interaction.** Passer entre perspective 3D, Top View SVG et Split, filtrer les hauteurs et utiliser le plein écran. Entrées : commandes de vue, navigation et focus ; sorties : représentations synchronisées du brouillon. Les deux panneaux latéraux et la barre restent accessibles en plein écran actuel ; un repli dans la page gère le refus de l'API native. **Statut : implémenté. Recette :** entrer et sortir ne sauvegarde pas, ne perd pas l'historique et ne crée pas un second Studio [R07, R10].

## 5.7 Bibliothèques d'objets et de mobilier

**Objectif et interaction.** Créer un type d'objet réutilisable et placer des instantanés indépendants ; consulter un catalogue de mobilier avec aperçus. Entrées : définition de bibliothèque ou fiche de mobilier ; sortie : nouvelle instance avec UUID. Le catalogue fourni comprend dix modèles réels dont la provenance est enregistrée dans le manifeste. Les modèles privés sont rattachés à l'organisation. **Statut : implémenté ; la bibliothèque de cartons dispose de création et lecture, pas d'un CRUD complet supposé. Recette :** deux ajouts d'une même référence restent deux instances distinctes [R08, R13].

<!-- PAGE -->

## 5.8 Importation de modèles 3D

**Objectif et interaction.** Importer un GLB statique autonome ou un dossier/ZIP glTF 2.0, prévisualiser, calibrer et confirmer les droits d'utilisation. Entrées : fichiers locaux, métadonnées et proxy ; sorties : source conservée, variantes validées et fiche privée. Le navigateur assemble les dépendances locales sans accès distant ni extraction serveur. Un traitement borné en worker produit des représentations adaptées si possible. OBJ, Blender, animations et compressions non prises en charge sont refusés. Dépendances : packageImport, processModel, GlbInspector, FurnitureAssets. **Statut : implémenté avec restrictions. Recette :** une texture absente ou une URL distante provoque un message explicite ; les octets du GLB original sont conservés [R08, R09].

## 5.9 Studio de formes personnalisées

**Objectif et interaction.** Définir BOX, CYLINDER, PRISM ou EXTRUDED_POLYGON et enregistrer un modèle privé. Entrées : dimensions, contour et apparence ; sorties : modèle versionné et maillage d'aperçu. Les formes non cubiques restent debout, au sol et non empilables ; le polygone simple comporte de 3 à 128 sommets, sans trou. Les instances embarquent la définition. **Statut : implémenté avec limites. Recette :** modifier ou supprimer un modèle ne modifie pas un projet déjà enregistré [R05].

## 5.10 Validation spatiale

**Objectif et interaction.** Signaler les conflits pendant l'édition et refuser une sauvegarde incorrecte. Entrées : espace et instances ; sorties : erreurs attribuables et état de validité. Contrôles : définitions, bornes, orientations, collisions, poids, support, obstacles et zones. La visibilité ne change pas l'occupation. Les objets non placés restent inventoriés sans occuper l'espace. Dépendances : Geometry, Footprints et SpaceGeometry, avec contreparties frontend. **Statut : implémenté selon le modèle géométrique. Recette :** un contact de face est accepté ; une intersection volumique est rejetée [R04, R06].

## 5.11 Optimisation

**Objectif et interaction.** Calculer une proposition pour l'inventaire courant, y compris un brouillon dont les objets déverrouillés se chevauchent. Entrées : scénario, espace, objets et lots éventuels ; sorties : placements, non-placés motivés, métriques et limites de recherche. Le calcul ne persiste rien. L'utilisateur compare, annule ou accepte via la sauvegarde versionnée. Le mobilier avec angle explicite conserve cet angle. **Statut : implémenté, heuristique bornée. Recette :** la partition des résultats conserve chaque UUID exactement une fois et les verrous à l'identique [R11].

## 5.12 Historique et sauvegarde

**Objectif et interaction.** Annuler/rétablir les actions du brouillon, puis enregistrer explicitement un état valide. Entrées : action, raccourci ou sauvegarde ; sorties : nouvel état local ou agrégat serveur. L'historique est borné, volatil, réinitialisé lors des frontières de sauvegarde, chargement, acceptation et changement d'organisation. Ce n'est pas un historique métier persistant. **Statut : implémenté localement ; versions historiques consultables prévues. Recette :** Undo ne restaure pas une ancienne version serveur ; rouvrir restitue le dernier arrangement sauvegardé [R03, R07].

## 5.13 Performance et qualité visuelle

**Objectif et interaction.** Limiter les ressources de rendu sans altérer les poses ni les proxies. Entrées : modes Performance, Balanced et Quality, distance, taille apparente et budgets ; sorties : détail choisi, admission et avertissements. Balanced est le défaut. Caches par organisation, partage de ressources, élimination des ressources inactives et traitement en worker limitent les coûts. Une admission refusée conserve l'objet dans le brouillon avec explication. **Statut : implémenté ; fluidité universelle non vérifiée. Recette :** changer de mode laisse le JSON métier identique [R09].

## 5.14 Exploration, mesure et tableau de bord

L'explorateur filtre l'inventaire, affiche les statuts et une hiérarchie de support ; le focus cadre la sélection. Les étiquettes projetées sont une surcouche d'affichage. La mesure utilise des coordonnées réelles avec unités, et X-Ray modifie les matériaux. Le tableau de bord résume les projets enregistrés ; Analytics et Reports restent indisponibles et Optimization Lab mène au Studio existant. **Statut : implémenté pour ces outils, prévu pour les rapports. Recette :** masquer un objet ne le retire ni des métriques ni de la validation [R07, R14].

<!-- PAGE -->

# 6. Exigences fonctionnelles détaillées

Le catalogue ci-dessous contient 34 exigences. Chaque fiche distingue le comportement attendu et son état dans la base actuelle. La priorité concerne la recette PFA proposée ; les évolutions W n'entrent pas dans la recette du socle. Les références compactes sont résolues en annexe.

## 6.1 Identité et accès

### EF-001 — Inscription atomique

**M · Visiteur · Implémenté [R02].** Précondition : adresse non enregistrée et jeton CSRF obtenu. Le système doit créer le compte et son organisation privée dans une transaction, puis établir la session. Exception : adresse déjà utilisée, données invalides ou mot de passe hors politique ; aucun compte partiellement créé ne doit subsister. **Acceptation :** le compte inscrit accède à sa seule nouvelle organisation et ne reçoit aucun accès implicite à l'espace historique.

### EF-002 — Session authentifiée

**M · Utilisateur · Implémenté [R02].** Après saisie d'identifiants valides, le serveur doit authentifier la session et renouveler son identifiant. La déconnexion doit invalider cette session. Les erreurs d'identifiants n'ouvrent aucun accès. **Acceptation :** un appel protégé anonyme retourne 401 ; après déconnexion, la session précédente ne permet plus de lire un projet.

### EF-003 — Administration des adhésions

**M · OWNER/ADMIN · Implémenté [R02].** Précondition : organisation active. L'administrateur doit ajouter un compte inscrit et ajuster rôle/activation selon ses droits. Le système refuse les doublons, l'utilisateur inconnu, la gestion d'un OWNER par ADMIN et la suppression du dernier propriétaire actif. **Acceptation :** rétrograder le dernier OWNER retourne un conflit et conserve son adhésion.

### EF-004 — Changement de contexte organisationnel

**M · Membre actif · Implémenté [R02, R07].** Le système doit vérifier l'adhésion avant sélection et vider le brouillon, les caches privés et l'historique après confirmation des changements non enregistrés. Le refus ou l'annulation conserve le contexte précédent. **Acceptation :** aucun objet privé de l'organisation précédente ne demeure accessible dans le nouvel atelier.

## 6.2 Projets et espaces

### EF-005 — Création de projet

**M · Éditeur · Implémenté [R01, R03].** Précondition : droit d'écriture. À partir d'un nom, scénario disponible et espace valide, le serveur doit créer un UUID et retourner l'agrégat. Un scénario indisponible ou une configuration invalide est rejeté. **Acceptation :** le projet apparaît dans la liste de l'organisation avec les dimensions saisies.

### EF-006 — Consultation du portefeuille

**M · Membre · Implémenté [R03, R14].** Le système doit lister les projets accessibles par date de mise à jour et permettre leur ouverture. Un identifiant absent ou étranger retourne 404. **Acceptation :** le VIEWER ouvre un arrangement enregistré sans commandes d'écriture actives ; le tableau de bord utilise les données réellement sauvegardées.

### EF-007 — Sauvegarde versionnée

**M · Éditeur · Implémenté [R03].** Préconditions : version courante, géométrie valide et modèles autorisés. Le système doit sauvegarder l'agrégat complet dans une transaction. En cas de version périmée, il doit retourner 409 ; en cas d'erreur géométrique, ne rien enregistrer. **Acceptation :** deux modifications issues d'une même version ne s'écrasent pas silencieusement.

### EF-008 — Duplication et suppression de projet

**S · Éditeur · Implémenté [R03].** Le système doit créer une copie dotée d'un nouvel UUID de projet et permettre la suppression autorisée d'un projet existant. Les UUID d'objets sont conservés dans la copie, leur unicité étant locale à l'agrégat. L'absence d'accès doit produire 404. **Acceptation :** modifier la copie ne modifie pas le projet source.

### EF-009 — Configuration de scénario

**M · Éditeur · Implémenté [R01, R04].** Le système doit exposer les disponibilités et valeurs initiales du registre, puis accepter des dimensions et une charge compatibles. CUSTOM exige une définition de plan. **Acceptation :** les quatre scénarios actifs sont utilisables ; ROOM, SHELF et WAREHOUSE sont refusés comme scénarios actifs.

### EF-010 — Construction du plan personnalisé

**M · Éditeur · Implémenté [R06].** Le constructeur doit accepter un contour simple fermé, éventuellement concave, une hauteur et une épaisseur de mur visuelle. Il doit refuser un contour auto-intersecté, ouvert ou incohérent avec l'enveloppe. **Acceptation :** une salle en L s'affiche dans les deux vues et un placement dans son renfoncement extérieur est refusé.

### EF-011 — Structures fixes

**M · Éditeur · Implémenté [R06].** Le système doit permettre colonnes rectangulaires/circulaires, blocs et murs internes, avec pose et verrou. Une structure hors espace ou incompatible avec son type est refusée. **Acceptation :** déplacer un objet contre un bloc autorise le contact mais rejette une intersection ; retirer une structure verrouillée exige un déverrouillage sauvegardé préalable.

### EF-012 — Zones d'usage

**M · Éditeur · Implémenté [R06].** Le système doit distinguer NO_PLACEMENT et VISUAL_ZONE. La première interdit l'intersection sur toute la hauteur, la seconde sert de repère sans réduire la capacité. Un contour de zone invalide est refusé. **Acceptation :** un objet dans une zone visuelle reste acceptable ; le même objet dans une zone interdite bloque la sauvegarde.

<!-- PAGE -->

## 6.3 Manipulation et représentation

### EF-013 — Sélection et inspection

**M · Membre · Implémenté [R07].** Un clic sur le maillage ou l'explorateur doit désigner la même instance. Le système affiche son nom, SKU, référence individuelle, description et propriétés. Une sélection absente doit être nettoyée après suppression. **Acceptation :** deux instances de même SKU restent distinguables ; masquer l'une n'efface pas son occupation.

### EF-014 — Déplacement et accrochage

**M · Éditeur · Implémenté [R07].** Précondition : objet déverrouillé. Le système doit proposer déplacement direct, gizmo XYZ, coordonnées numériques et accrochage partagé. Une pose directe invalide est annulée au relâchement ; une pose numérique invalide reste signalée et non sauvegardable. **Acceptation :** Escape annule un geste ; une translation valide actualise 3D, Top et inspecteur avec les mêmes millimètres.

### EF-015 — Vues synchronisées

**M · Membre · Implémenté [R07].** Le système doit afficher Perspective, Top ou Split à partir du même brouillon. Panoramique, zoom, focus et filtres de hauteur sont des états de présentation. Un échec WebGL doit produire une erreur explicite. **Acceptation :** passer d'une vue à l'autre ne change ni UUID, ni pose, ni validité.

### EF-016 — Ajout depuis les bibliothèques

**M · Éditeur · Implémenté [R05, R08, R13].** À partir d'une fiche ou d'un dépôt valide, le système doit créer un instantané indépendant avec nouvel UUID. Un dépôt invalide ne doit pas créer une instance placée incohérente. **Acceptation :** modifier ensuite le modèle source ne modifie pas les instances existantes ; un ajout en conflit doit être traité avant sauvegarde ou conservé non placé selon le parcours.

### EF-017 — Import local de modèles

**M · Éditeur · Implémenté avec restrictions [R08].** Le système doit accepter les formats statiques autorisés, résoudre les dépendances locales d'un glTF et demander le fichier principal si plusieurs modèles existent. Dépendance manquante, chemin ambigu, URL distante ou archive corrompue doivent être refusés. **Acceptation :** un dossier et son ZIP équivalent produisent une représentation cohérente ; aucune ressource distante n'est téléchargée par l'importeur.

### EF-018 — Calibration et proxy de mobilier

**M · Éditeur · Implémenté [R08, R09].** Après aperçu, l'utilisateur doit régler les dimensions de planification, le poids configuré et un proxy rectangulaire, circulaire ou polygonal. Les valeurs non finies ou non entières sont rejetées. **Acceptation :** un modèle trop grand pour la pièce peut rester au catalogue ; son placement dans une pièce trop petite est refusé sans altérer la source.

### EF-019 — Rotation du mobilier

**M · Éditeur · Implémenté [R10].** Précondition : mobilier déverrouillé. Le système doit accepter un angle Y précis, des pas ±90° et un geste avec accrochage angulaire configurable. Les gestes invalides reviennent à la pose précédente ; une valeur numérique invalide bloque la sauvegarde. **Acceptation :** 37,5° est conservé après sauvegarde et réouverture avec le proxy tourné autour du même pivot que le maillage.

### EF-020 — Création de formes

**M · Éditeur · Implémenté [R05].** Le système doit fournir les quatre types géométriques et un croquis polygonal borné, puis enregistrer un modèle privé versionné. Un contour non simple ou un volume nul est refusé. **Acceptation :** une extrusion concave valide conserve sa source et son volume après duplication et ajout au projet.

### EF-021 — Plein écran du Studio

**S · Membre · Implémenté [R10].** Le système doit agrandir le Studio complet avec panneaux et barre, traiter Escape, refus et indisponibilité de l'API native, puis restaurer le contexte. **Acceptation :** entrée/sortie conserve sélection, caméra, brouillon et historique sans sauvegarde implicite ni nouveau moteur de rendu du Studio.

### EF-022 — Mesure et aides visuelles

**S · Membre · Implémenté [R07].** Le système doit proposer mesure en coordonnées de scène, grille, axes, étiquettes, focus et X-Ray. Les points de mesure sont transitoires. **Acceptation :** activer ces aides ne change pas le document de géométrie envoyé au serveur.

<!-- PAGE -->

## 6.4 Validation et proposition automatique

### EF-023 — Validation spatiale cohérente

**M · Éditeur et serveur · Implémenté [R04, R06].** Le système doit vérifier bornes, intersections, poids, support, orientations et exclusions selon les règles du chapitre 8. Le serveur répète les contrôles avant écriture. **Acceptation :** une scène invalide forgée hors interface est refusée ; masquer l'objet conflictuel ne rend pas la scène valide.

### EF-024 — Calcul heuristique explicable

**M · Éditeur · Implémenté [R11].** À partir de définitions valides, le système doit produire placements et non-placés motivés, préserver les verrous et vérifier le résultat indépendamment. Un verrou invalide bloque le calcul. **Acceptation :** un résultat contient chaque objet exactement une fois, ses métadonnées intactes, et indique SEARCH_BUDGET lorsque la limite d'évaluations est atteinte.

### EF-025 — Décision sur la prévisualisation

**M · Éditeur · Implémenté [R11, R03].** Le système doit conserver séparément le brouillon initial et la proposition. Annuler doit restituer le premier ; accepter doit passer par la sauvegarde versionnée habituelle. Un conflit de version doit être présenté sans forcer l'écriture. **Acceptation :** calculer puis annuler n'envoie aucune modification persistante du projet.

### EF-026 — Réouverture fidèle

**M · Membre · Implémenté ; redémarrage non réexécuté ici [R03, R15].** Le système doit recharger le dernier agrégat enregistré avec poses, géométries, références et non-placés. Une ressource de mobilier absente doit provoquer un signalement, pas un remplacement fictif. **Acceptation :** comparer par UUID les objets avant fermeture et après réouverture ne révèle aucune perte de définition.

### EF-027 — Historique local des actions

**M · Éditeur · Implémenté [R07].** Le système doit fournir Undo/Redo borné, grouper un geste en une action et vider l'historique aux frontières de persistance et de contexte. Une nouvelle action après Undo invalide la branche Redo. **Acceptation :** annuler un déplacement rétablit sa pose sans revenir à une version serveur antérieure.

## 6.5 Ressources et évolutions

### EF-028 — Conservation des originaux

**M · Éditeur et membre lecteur · Implémenté [R09].** L'import doit conserver le GLB source exact séparément des dérivés et fournir un téléchargement autorisé. Pour un dossier/ZIP, la source conservée est le GLB assemblé, pas l'archive originale. Un original corrompu ne doit pas être conservé comme modèle fiable. **Acceptation :** les empreintes SHA-256 avant/après conservation coïncident pour le GLB importé.

### EF-029 — Admission et détail adaptatifs

**M · Membre · Implémenté avec limites [R09].** Le système doit choisir un niveau de rendu dans les budgets et expliquer une suspension sans retirer l'objet du projet. Les modes ne doivent pas modifier les proxies ni les poses. **Acceptation :** une scène dépassant le budget conserve son inventaire et montre les ressources non admises ; changer de mode laisse les données métier inchangées.

### EF-030 — Audit des opérations sensibles

**S · OWNER/ADMIN · Implémenté sur les opérations instrumentées [R02].** Le système doit exposer les derniers événements de l'organisation et enregistrer les actions prévues dans les services. Une consultation non autorisée est refusée. **Acceptation :** une sauvegarde de projet produit son événement dans la même transaction ; ce journal ne doit pas être présenté comme un audit exhaustif de sécurité.

### EF-031 — Historique métier persistant

**W · Éditeur · Prévu [R16].** Le produit pourrait conserver et comparer plusieurs arrangements et exécutions d'optimisation. Précondition future : définir stockage, rétention et droits. Un échec d'enregistrement ne doit pas créer de version partielle. **Acceptation future :** deux arrangements nommés sont retrouvés après redémarrage. Aucune table de runs ou API de comparaison n'est revendiquée actuellement.

### EF-032 — Coédition simultanée

**W · Plusieurs éditeurs · Prévu.** Une évolution pourrait synchroniser des brouillons concurrents avec stratégie explicite de conflits et de présence. Aujourd'hui, seul le conflit de version à la sauvegarde est établi. **Acceptation future :** deux sessions concurrentes convergent selon une politique documentée sans perte silencieuse d'action.

### EF-033 — Accessibilité de bout en bout

**S · Tous utilisateurs · Partiel [R07, R10].** Les contrôles clavier et les libellés existants doivent être complétés par une recette navigation/focus/contraste et des alternatives aux gestes 3D. Aucun audit de conformité n'est établi. **Acceptation proposée :** les parcours connexion, projet, sélection, édition numérique et sauvegarde sont réalisables au clavier, avec focus visible et messages lisibles par technologie d'assistance.

### EF-034 — Exploitation de production

**W · Opérateur · Non vérifié [R12, R17].** Avant exposition publique, l'équipe devra établir HTTPS, secrets, sauvegarde/restauration, limitation d'abus et surveillance. Le profil production seul ne prouve pas un déploiement sécurisé. **Acceptation proposée :** un environnement séparé démontre connexion HTTPS, rôle runtime non privilégié et restauration coordonnée de la base et des fichiers.

<!-- PAGE -->

# 7. Exigences non fonctionnelles

Les valeurs chiffrées de recette ci-dessous sont des **cibles proposées**, sauf lorsqu'une limite de code est expressément citée. Elles doivent être approuvées et mesurées sur un poste de référence dont CPU, RAM, GPU, navigateur, résolution et mode de rendu sont consignés. Un événement RAF n'est pas une mesure garantie du débit GPU.

| ID | Exigence | Justification | Vérification | Priorité |
| --- | --- | --- | --- | --- |
| ENF-01 | Mesurer le p95 des gestes ; cible proposée ≤ 200 ms sur 25 objets simples, 30 gestes après chauffe | Édition réactive | Trace navigateur, même poste et scène, geste jusqu'au rendu final | M |
| ENF-02 | Conserver les budgets de recherche et signaler leur atteinte | Coût borné de l'heuristique | Tests à petit budget, compteurs et searchLimited | M |
| ENF-03 | Refuser toute lecture/écriture sans identité et adhésion valides | Confidentialité | Tests API et SQL sous rôle runtime | M |
| ENF-04 | Appliquer l'isolation dans services et RLS forcée | Défense en profondeur | Deux organisations, accès croisés et réutilisation de connexions | M |
| ENF-05 | Sauvegarder atomiquement et détecter les versions périmées | Intégrité | Deux clients, conflit 409 et comparaison avant/après refus | M |
| ENF-06 | Restaurer base et fichiers d'actifs de façon cohérente | Fiabilité | Exercice isolé, références et empreintes binaires | M |
| ENF-07 | Garder géométrie, optimisation et HTTP découplés | Maintenabilité | Revue dépendances et tests Java purs | S |
| ENF-08 | Valider imports, tailles, chemins, indices et images avant usage | Robustesse | Corpus malformé et tests de budgets, client puis serveur | M |
| ENF-09 | Préserver le brouillon et afficher une erreur après refus réseau | Utilisabilité | Simulation d'échec de sauvegarde et nouvelle tentative | M |
| ENF-10 | Tester Chrome et Edge actuels sur Windows ; autres navigateurs à qualifier | Portabilité | Parcours import, WebGL, Top, clavier et repli plein écran | S |
| ENF-11 | Fournir alternatives numériques et focus visible | Accessibilité | Audit clavier et contraste, puis lecteur d'écran | S |
| ENF-12 | Rendre les erreurs exploitables sans données sensibles | Observabilité | Revue ProblemDetail et journaux, pas de secret ni fichier privé | M |
| ENF-13 | Ne pas altérer la géométrie lors d'un changement de qualité | Cohérence | Comparaison du JSON métier avant/après trois modes | M |
| ENF-14 | Qualifier charge multiutilisateur avant engagement de capacité | Évolutivité | Charge en environnement dédié, latence, DB et mémoire | S |
| ENF-15 | Définir disponibilité et délais de reprise avant production | Continuité | Convention d'exploitation et exercice de panne | S |

## 7.1 Limites existantes et performance observée

Le code limite l'inventaire à 500 instances ; les dimensions de l'espace restent plafonnées à 1 000 000 mm par axe. Les limites des actifs et du rendu sont distinctes de ces limites géométriques. Le budget ne constitue ni un objectif de fluidité sur toutes les machines ni une preuve de capacité simultanée [R04, R09].

Le rapport d'adaptation décrit, pour son protocole Windows/Chrome/SwiftShader, une latence médiane de geste à six événements de 1 472 ms sur 100 instances réelles. Ce chiffre historique inclut le transport Playwright et ne peut être comparé directement à ENF-01. Il révèle un risque à traiter plutôt qu'une promesse de fluidité. Le même rapport indique que le traitement de la plante conserve ses triangles après rejet d'une simplification trop déformante ; une réduction de textures ne doit pas être présentée comme une réduction identique de maillage [R15].

## 7.2 Qualification de l'exploitation

Aucun engagement de disponibilité, de nombre d'utilisateurs simultanés, de temps de reprise ou de conformité d'accessibilité n'est établi dans le dépôt. Ces propriétés requièrent un environnement et un protocole distincts. Le cahier impose de les qualifier avant toute annonce publique, sans transformer une absence de mesure en défaut démontré.

<!-- PAGE -->

# 8. Règles métier et contraintes

## 8.1 Référentiel spatial commun

**RM-01 — Unités.** Les coordonnées et dimensions persistées utilisent des millimètres entiers ; les poids utilisent des grammes entiers. X désigne la largeur, Y la verticale et Z la profondeur. Le sol est Y = 0. Le rendu convertit les millimètres en mètres. Une conversion d'affichage ne doit pas modifier la valeur métier [R04, R07].

**RM-02 — Bornes et géométrie.** Les objets placés doivent rester dans l'espace utile, pas seulement dans le rectangle englobant d'une pièce concave. Les dimensions doivent correspondre à l'enveloppe dérivée de la définition source. L'inventaire accepte au plus 500 instances ; l'espace accepte des axes de 1 à 1 000 000 mm, et une charge de 1 à 10¹² g. Un objet pèse de 1 à 10⁹ g [R04].

**RM-03 — Identité.** L'UUID distingue l'instance ; le SKU est une référence de type réutilisable. Nom, référence individuelle et description suivent l'objet lors de la sauvegarde et du calcul. Une duplication de projet conserve les UUID internes dans un nouvel agrégat ; une duplication d'objet génère une nouvelle identité [R03, R07].

**RM-04 — Contact.** Deux solides peuvent se toucher par face ou arête. Une collision requiert un recouvrement vertical strict et, pour les formes concernées, une intersection positive des empreintes au-delà de 0,000001 mm². Les boîtes sans rotation continue utilisent un chemin AABB entier. Les erreurs de topologie ne doivent pas être traitées comme une absence de collision [R04].

## 8.2 Orientations et familles d'objets

**RM-05 — Orientations discrètes.** XYZ, XZY, YXZ, YZX, ZXY et ZYX désignent des permutations de dimensions, pas des angles d'Euler. Les boîtes utilisent leurs orientations autorisées ; les formes personnalisées et le mobilier restent debout avec XYZ/ZYX. Aucun basculement arbitraire des formes ou meubles n'est établi [R04, R05].

**RM-06 — Rotation continue du mobilier.** `rotationYDegrees` est un décalage de lacet fini, normalisé dans [0,360[, réservé au mobilier. L'angle affiché ajoute 90° pour l'orientation historique ZYX. Le pivot se situe au centre de l'enveloppe calibrée au sol. La position conserve son ancrage avant ce décalage ; elle ne devient pas le coin minimal de la nouvelle AABB. Le maillage et le proxy suivent la même transformation [R10].

**RM-07 — Support.** Seules les boîtes ordinaires peuvent être élevées et supporter d'autres boîtes selon les règles établies. L'emprise supérieure doit reposer intégralement sur un unique objet stackable non fragile, à la même cote de contact. Un objet fragile doit rester au sol. Mobilier et formes personnalisées ne sont ni empilables ni supports. Aucun pont entre plusieurs supports, calcul de résistance ou centre de gravité n'est validé [R04].

**RM-08 — Non-placés et verrous.** Les objets non placés restent dans l'inventaire mais sont exclus de l'occupation et du poids chargé. Ils ne peuvent être verrouillés. Un objet verrouillé doit conserver sa pose dans le résultat optimisé. Sa suppression exige déverrouillage puis sauvegarde préalable ; les structures ont une protection analogue [R03, R11].

## 8.3 Espaces, actifs et droits

**RM-09 — Espace personnalisé.** Le contour simple et fermé comporte de 3 à 128 sommets, sans trou. Au plus 100 structures et 100 zones sont acceptées. L'épaisseur périphérique, entre 1 et 1 000 mm, est une propriété visuelle ; les murs internes sont des obstacles explicites. Les zones interdites couvrent toute la hauteur [R06].

**RM-10 — Capacité.** La surface utile soustrait l'union des emprises d'obstacles et zones interdites, sans double comptage. Le volume utile approximatif extrude cette surface sur toute la hauteur : il peut sous-estimer le volume libre au-dessus d'un obstacle bas. Le taux d'occupation utilise le volume brut réel de l'espace ; les structures ne sont pas des objets d'inventaire [R06].

**RM-11 — Mobilier.** Le proxy, et non les triangles visuels, est l'occupation faisant autorité. Son volume est un volume de planification ; le poids fourni est configuré, pas mesuré par le fournisseur. Les calibrations positives entières peuvent atteindre la représentation signée 32 bits, contrairement aux limites de pièce. Certains libellés historiques de validation de forme restent plus restrictifs que leurs prédicats : une harmonisation des messages est recommandée, sans modifier ici le code [R04, R09].

**RM-12 — Actifs et sauvegarde.** Une instance conserve sa source de mobilier, ses dimensions et sa géométrie. Changer la fiche du catalogue n'altère pas cet instantané ; une instance existante ne peut changer d'assetId. Archiver une fiche ne détruit pas le binaire requis par les projets. Les droits serveur, les contraintes et la version sont revérifiés à l'écriture [R03, R08].

**RM-13 — Organisation.** Une adhésion active est exigée. OWNER/ADMIN/EDITOR écrivent dans les limites de leur rôle ; VIEWER consulte. Les données d'un tenant ne deviennent pas publiques parce qu'elles portent un UUID. Une requête sans contexte valide échoue ; le dernier propriétaire actif est protégé [R02, R12].

<!-- PAGE -->

# 9. Cas d'utilisation

## CU-001 — Créer et ouvrir un projet

**Acteur :** éditeur. **Objectif :** initialiser un espace de travail. **Préconditions :** session et organisation actives, droit d'édition. **Déclencheur :** commande de création dans Projects.

1. L'utilisateur saisit un nom et choisit un scénario disponible.
2. Il ajuste dimensions et charge, ou initialise un espace personnalisé.
3. Le frontend transmet la définition au serveur avec session et CSRF.
4. Le serveur contrôle scénario, définitions et géométrie, puis crée l'agrégat.
5. Le projet créé peut être ouvert dans le Studio.

**Alternatives :** choisir des valeurs initiales puis les modifier ultérieurement ; dupliquer un projet existant via EF-008. **Exceptions :** droits retirés, session expirée ou définition invalide ; le système affiche le refus et ne crée pas de projet partiel. **Postcondition :** un seul nouveau projet appartient à l'organisation active. **Exigences :** EF-005, EF-009.

## CU-002 — Construire une pièce personnalisée

**Acteur :** éditeur. **Objectif :** représenter un espace non rectangulaire. **Préconditions :** projet CUSTOM ouvert et non verrouillé par les droits. **Déclencheur :** ouverture de Space Builder.

1. L'utilisateur dessine un contour en L et ferme le croquis.
2. Il renseigne la hauteur et examine l'aperçu.
3. Il ajoute un poteau et ajuste ses propriétés numériques.
4. Il trace une zone NO_PLACEMENT destinée au passage.
5. Il applique les modifications au brouillon comme une action unique.
6. Il traite les objets devenus invalides, puis sauvegarde explicitement.

**Alternatives :** annuler les modifications préparées ; utiliser un rectangle ; déclarer une zone seulement visuelle. **Exceptions :** auto-intersection, structure hors plan, déplacement d'une structure encore verrouillée ou objet dans la zone interdite. **Postcondition :** définition d'espace et inventaire cohérents sont conservés ensemble, ou le brouillon reste non sauvegardé. **Exigences :** EF-010 à EF-012, EF-023.

## CU-003 — Importer un meuble

**Acteur :** éditeur. **Objectif :** enrichir le catalogue privé. **Préconditions :** fichiers locaux autorisés et droits d'import. **Déclencheur :** Import 3D Model.

1. L'utilisateur choisit un GLB, un dossier complet glTF ou un ZIP.
2. S'il existe plusieurs fichiers principaux, il sélectionne le modèle voulu.
3. Le navigateur vérifie les chemins et dépendances, assemble le GLB puis traite la source dans les budgets.
4. L'utilisateur examine le véritable aperçu, calibre les dimensions et choisit le proxy.
5. Il renseigne les métadonnées et confirme ses droits d'utilisation.
6. Le serveur inspecte indépendamment les données et conserve source et variantes admissibles.
7. La fiche est disponible pour un ajout ultérieur au projet.

**Alternatives :** annuler sans persistance ; conserver explicitement un original valide sans représentation sûre lorsque le parcours le propose, avec impossibilité de placement tant qu'elle manque. **Exceptions :** texture absente, compression non prise en charge, quota, modèle animé, corruption ou dépassement de budget. **Postcondition :** fiche et fichiers cohérents, ou aucun actif fiable enregistré après échec. **Exigences :** EF-017, EF-018, EF-028.

## CU-004 — Placer et orienter une chaise

**Acteur :** éditeur. **Objectif :** aménager la pièce avec précision. **Préconditions :** modèle autorisé, représentation sûre et place au sol. **Déclencheur :** ajout depuis Furniture Library.

1. L'utilisateur dépose la fiche sur un emplacement valide.
2. Il sélectionne l'instance créée et la déplace dans Top ou Perspective.
3. Il active Rotate ou saisit un angle de 37° dans l'inspecteur.
4. Le système transforme maillage et proxy et affiche les conflits éventuels.
5. L'utilisateur valide le geste et sauvegarde l'arrangement.

**Alternatives :** utiliser ±90°, annuler le geste par Escape, annuler l'action par Undo, passer en Split. **Exceptions :** intersection, sortie de plan ou verrou ; un geste invalide est rétabli, une saisie numérique invalide reste à corriger. **Postcondition :** pose valide persistée uniquement après sauvegarde ; identité et calibration conservées. **Exigences :** EF-014, EF-016, EF-019, EF-027.

<!-- PAGE -->

## CU-005 — Diagnostiquer un conflit

**Acteur :** éditeur. **Objectif :** rendre une scène enregistrable. **Préconditions :** projet ouvert avec inventaire. **Déclencheur :** erreur de placement ou indicateur de validation.

1. Le système vérifie le brouillon et identifie les objets concernés.
2. L'utilisateur sélectionne l'objet dans l'explorateur et demande le focus.
3. Il examine hauteur, empreinte et propriétés dans les vues synchronisées.
4. Il corrige la pose ou conserve l'objet non placé selon le parcours.
5. Le frontend réévalue la scène ; le serveur répète les contrôles à la sauvegarde.

**Alternatives :** masquer visuellement un objet pour inspecter un voisin ; utiliser X-Ray ou la mesure. **Exceptions :** une erreur de topologie ou de modèle empêche de conclure à la validité et doit rester explicite. **Postcondition :** aucune collision n'est ignorée par un simple changement d'affichage. **Exigences :** EF-013, EF-022, EF-023.

## CU-006 — Obtenir puis décider d'une optimisation

**Acteur :** éditeur. **Objectif :** proposer un arrangement réalisable. **Préconditions :** définitions valides, verrous déjà cohérents et ressources autorisées. **Déclencheur :** Optimize Space.

1. Le frontend transmet l'espace et l'inventaire du brouillon à l'API de preview.
2. Le serveur vérifie rôle, scénario, définitions, actifs et verrous.
3. Le moteur trie les objets mobiles et cherche des positions admissibles.
4. Le validateur indépendant contrôle géométrie, conservation et verrous.
5. L'interface présente placements, métriques, non-placés et limites.
6. L'utilisateur annule, ou accepte explicitement et sauvegarde avec la version courante.

**Alternatives :** une réussite partielle conserve les objets non placés et leurs motifs ; un angle de mobilier explicitement défini reste inchangé. **Exceptions :** verrou invalide, erreur de validation interne, session expirée, conflit 409 à l'acceptation. **Postcondition :** aucune écriture du projet pendant le calcul ; seule l'acceptation sauvegardée remplace l'arrangement. **Exigences :** EF-024, EF-025.

## CU-007 — Sauvegarder et rouvrir

**Acteur :** éditeur, puis membre lecteur. **Objectif :** retrouver un arrangement fiable. **Préconditions :** version courante et brouillon valide. **Déclencheur :** Save.

1. Le frontend transmet le projet complet et sa version.
2. Le serveur valide la scène et les sources de mobilier.
3. Le service contrôle les verrous, écrit l'agrégat et l'événement d'audit dans la transaction.
4. La réponse devient la nouvelle base du cache et du brouillon ; l'historique local est remis à zéro.
5. Après fermeture ou rafraîchissement, l'utilisateur ouvre le projet enregistré.

**Alternatives :** un lecteur ouvre directement le projet sans pouvoir sauvegarder. **Exceptions :** conflit de version, refus métier, indisponibilité réseau ou binaire manquant ; signaler le problème, ne pas affirmer une sauvegarde réussie. **Postcondition :** le dernier état accepté est restitué ; les changements non sauvegardés ne sont pas promis après fermeture. **Exigences :** EF-007, EF-026, EF-027.

## CU-008 — Gérer un accès d'organisation

**Acteur :** OWNER ou ADMIN. **Objectif :** donner un droit de consultation. **Préconditions :** compte destinataire déjà inscrit. **Déclencheur :** formulaire de membres.

1. L'administrateur saisit l'adresse du compte et choisit VIEWER.
2. Le serveur vérifie ses droits et l'absence de doublon.
3. Il crée l'adhésion et journalise l'action.
4. Le membre sélectionne l'organisation et consulte ses projets.
5. Une tentative d'écriture de ce membre est refusée par le serveur.

**Alternatives :** changer le rôle ou désactiver l'adhésion ; seul OWNER gère un propriétaire. **Exceptions :** compte inconnu, dernier OWNER, adhésion étrangère ou droits révoqués. **Postcondition :** l'accès correspond au rôle actif, sans courriel d'invitation ni accès à une autre organisation. **Exigences :** EF-003, EF-004, EF-030.

<!-- PAGE -->

# 10. Conception et architecture technique

## 10.1 Architecture générale

Le backend est un **monolithe modulaire** Spring Boot, et non un ensemble de microservices. Les modules project, identity, tenant, geometry, optimization, scenario, shapes, library et furniture séparent les responsabilités sans déployer des services indépendants. Le module projet distingue API, application et persistance. La géométrie et le packer sont des composants Java de domaine utilisables sans contrôleur HTTP [R03, R04, R11].

Le frontend React/TypeScript utilise React Router pour les parcours, TanStack Query pour les données serveur et Zustand pour le brouillon et les états d'interaction. Les copies de travail ne doivent pas être remplacées par un refetch pendant une modification. R3F et Drei pilotent Three.js ; Top View utilise SVG et les mêmes données de placement. Les composants lourds du Studio et des bibliothèques sont chargés à la demande [R07, R14].

## 10.2 Choix technologiques constatés

| Couche | Technologie déclarée | Rôle et justification |
| --- | --- | --- |
| Interface | React 19, TypeScript 5.9, Vite 7 | Composants et contrats typés, compilation et développement local |
| État et navigation | Zustand 5, TanStack Query 5, Router 7 | Séparation brouillon/cache/navigation |
| Rendu | Three.js 0.179, R3F 9, Drei 10 | Scène WebGL et interactions dans React |
| API et domaine | Java 21, Spring Boot 3.5.16 | API validée, transactions et modules de domaine |
| Géométrie | JTS 1.20.0 | Polygones, intersections, inclusion et union |
| Persistance | JPA/Hibernate, PostgreSQL 17 | Agrégats versionnés JSONB, relations et RLS |
| Migrations | Flyway | Évolution explicite du schéma V1 à V9 |
| Identité | Spring Security et Session JDBC | Sessions serveur, CSRF, rôles et stockage durable |
| Traitement 3D | glTF Transform 4.3, meshoptimizer 0.25 | Variantes séparées et travail en worker |
| Qualité | Vitest, JUnit/Spring Test, scripts navigateur | Tests unitaires, API, géométrie et parcours |

Les versions frontend sont des plages déclarées dans package.json, pas une affirmation sur chaque version résolue. Le lancement observé de Vitest utilise 3.2.7. Les fichiers de verrouillage déterminent les résolutions exactes. Les choix sont cohérents avec un projet PFA : ils permettent de traiter la complexité de domaine dans un seul backend tout en isolant le rendu et les interactions.

## 10.3 Données et flux

ProjectEntity constitue la frontière de l'agrégat. Sa colonne geometry contient un instantané JSONB de l'espace et des objets ; ces derniers ne forment pas une table SQL séparée. Les bibliothèques ont des tables distinctes, mais les objets placés embarquent leurs définitions. Le champ JPA de version et le contrôle applicatif détectent les modifications concurrentes [R03].

Une requête passe par la session, le filtre de tenant et les contrôles de rôle, puis par le service transactionnel. TenantTransactionManager applique `app.user_id` et `app.tenant_id` en portée locale sur la connexion réellement utilisée par Hibernate. Les repositories filtrent le tenant ; les politiques PostgreSQL complètent ces prédicats. Le packer de preview reçoit le brouillon sans lire ni écrire un arrangement enregistré.

## 10.4 Développement et déploiement

Le Compose principal démarre PostgreSQL 17 avec volume persistant et port lié à localhost. Il ne déploie pas à lui seul le frontend et le backend de production. Le README décrit Spring lancé nativement avec Java 21 et Vite sur 127.0.0.1:5173, proxy `/api` vers 8080. Le Compose de validation fournit des tâches de provisioning, Maven et outillage navigateur [R17].

Le profil production active les cookies Secure et désactive Flyway au démarrage : les migrations doivent être exécutées séparément. Une exposition publique exige encore HTTPS, gestion de secrets, surveillance, politique de sauvegarde et tests de reprise. Aucun cluster, orchestrateur cloud ou pipeline de déploiement continu complet n'est revendiqué.

<!-- PAGE -->

# 11. Modélisation UML et diagrammes

Les diagrammes synthétisent les contrats observés ; ils n'ajoutent pas de composant métier. Les sources Mermaid et PlantUML sont conservées dans `diagrams/`. Les représentations de contexte et de composants ne prétendent pas être des diagrammes UML formels. La figure de classes représente les types Java clés, tandis que la figure de données distingue relations SQL et contenu JSONB.

## 11.1 Contexte et cas d'utilisation

La figure 1 situe l'utilisateur, le navigateur, le backend, la base et les fichiers d'actifs. Le fournisseur de modèles n'est pas une dépendance réseau au runtime : les actifs fournis sont locaux, et l'utilisateur apporte ses fichiers d'import. La figure 2 décrit les responsabilités selon les rôles réels ; l'opérateur reste externe à la gestion applicative.

![Figure 1 — Contexte du système](diagrams/01-contexte.png)

![Figure 2 — Cas d'utilisation principaux](diagrams/02-cas-utilisation.png)

<!-- PAGE -->

## 11.2 Composants et modèle de données

La figure 3 sépare cache serveur, brouillon, rendu et domaine. La figure 4 représente les relations explicites des migrations : adhésions entre utilisateurs et organisations, données possédées par organisation et attributs de sessions. L'instance est un contenu d'agrégat JSONB, pas une nouvelle entité relationnelle. Aucun lien SQL direct projet–modèle de forme n'est inventé.

![Figure 3 — Architecture des composants](diagrams/03-composants.png)

![Figure 4 — Modèle conceptuel et relations de persistance](diagrams/04-donnees.png)

<!-- PAGE -->

## 11.3 Types du domaine et activité d'édition

La figure 5 met en relation l'agrégat JPA, le document géométrique, Space, Box et leurs définitions. « Box » est le nom historique du record Java ; ce record représente maintenant plusieurs familles d'objets. La figure 6 souligne le choix entre correction, sauvegarde et optimisation et le retour au brouillon en cas de refus.

![Figure 5 — Classes et records principaux](diagrams/05-classes.png)

![Figure 6 — Activité de construction d'un arrangement](diagrams/06-activite.png)

<!-- PAGE -->

## 11.4 Séquences de persistance et d'optimisation

La figure 7 représente `PUT /api/projects/{id}`. Les vérifications de tenant précèdent le service ; la géométrie, la version, les verrous et les actifs conditionnent l'écriture. La figure 8 représente `POST /api/optimizations/preview` puis une éventuelle acceptation via l'API projet. La réponse de preview n'est pas une sauvegarde.

![Figure 7 — Séquence de validation et sauvegarde](diagrams/07-sauvegarde.png)

![Figure 8 — Séquence d'optimisation et décision](diagrams/08-optimisation.png)

<!-- PAGE -->

## 11.5 Cycle des interactions spatiales

La figure 9 explicite les états transitoires d'un geste. Le relâchement valide crée une seule action d'historique ; une annulation ne doit pas modifier la scène enregistrée. Les champs numériques disposent d'un parcours distinct où une valeur invalide peut rester visible, avec sauvegarde bloquée [R07, R10].

![Figure 9 — Cycle d'un geste spatial](diagrams/09-interaction.png)

# 12. Interfaces et expérience utilisateur

## 12.1 Navigation et écrans

La porte d'entrée SessionGate gère connexion et inscription. Le shell fournit sélecteur d'organisation et navigation : Dashboard, Projects, Studio, Scenarios, Object Library, Shape Studio, Furniture Library et Organization. Settings décrit la configuration et les conventions locales ; ce n'est pas un panneau d'administration complet. Analytics et Reports sont affichés comme indisponibles. Le libellé Optimization Lab renvoie au Studio, sans module analytique autonome [R14].

Le tableau de bord résume les projets conservés. Projects permet création, consultation, copie et suppression. Le choix de scénario expose les disponibilités du registre. Shape Studio fournit champs géométriques, croquis et aperçu. Furniture Library présente des fiches avec provenance, modèle, calibration et import. Organization gère membres et rôles suivant les autorisations.

## 12.2 Organisation du Studio

Le centre héberge Perspective, Top ou Split ; le panneau de catalogue et d'exploration permet l'accès aux objets ; l'inspecteur expose les propriétés de l'instance choisie. La barre offre outils de déplacement/rotation, vues, Undo/Redo, accrochage, aides d'affichage et qualité de rendu. Les commandes de sauvegarde et d'optimisation suivent les droits du rôle. Le plein écran actuel agrandit l'ensemble de cet atelier et conserve les panneaux visibles.

La vue de dessus aide à lire les emprises et aligner les objets ; le filtre de hauteur évite de confondre les niveaux d'empilement. Les libellés individuels et le focus rendent les doublons de modèle distinguables. Les messages doivent différencier un objet non placé, un objet caché et une ressource non admise au rendu : ces états n'ont pas la même signification métier.

## 12.3 Objectifs ergonomiques et captures

Les unités restent explicites et les propriétés numériques offrent une alternative aux gestes. Une prévisualisation doit rendre visible un refus sans le masquer derrière le modèle. Escape annule le geste en cours ; les raccourcis d'édition sont neutralisés dans les champs de texte selon les mécanismes existants. L'accessibilité reste à qualifier au-delà des contrôles déjà présents.

**Emplacements de captures à valider par l'équipe.** Les rapports historiques disposent de captures locales, mais aucune n'est republiée ici sans contrôle du contenu privé. La version de soutenance pourra insérer : C-01 authentification sans identifiant prérempli ; C-02 projets d'une organisation de démonstration ; C-03 Space Builder sur salle en L ; C-04 import d'un modèle libre ; C-05 Studio Split avec inspecteur ; C-06 preview avec non-placés ; C-07 plein écran complet. Il s'agit d'emplacements explicitement réservés, pas de captures fabriquées. Les figures du chapitre 11 sont des diagrammes techniques, jamais des photographies de l'application.

<!-- PAGE -->

# 13. Stratégie d'optimisation et validation géométrique

## 13.1 Représentation et problème traité

L'entrée du moteur contient un espace et une liste d'instances, éventuellement complétée par des lots à développer. Chaque instance comporte géométrie source, dimensions dérivées, poids, orientations permises, position, statut et métadonnées. Le calcul doit placer autant d'objets qu'il en trouve réalisables dans son parcours tout en respectant contraintes et verrous. Il ne résout pas un problème d'ameublement ergonomique ou esthétique.

Trois opérations restent distinctes : **l'édition manuelle** modifie le brouillon sous contrôle de l'utilisateur ; **la validation** décide si un état satisfait les règles modélisées ; **l'optimisation** génère un nouvel état par recherche heuristique. La validation d'une solution ne démontre pas son optimalité.

Pour un espace extrudé de hauteur H et de contour F, le volume brut vaut V = aire(F) × H. Le volume utilisé est la somme des volumes sources des objets placés ; pour un cylindre, πr²h, et pour une extrusion, aire(P) × h. Pour un meuble, il s'agit du volume de son proxy, non du volume de matière réel. Le taux présenté est U = 100 × V_utilisé / V_brut. Ces expressions correspondent aux métriques de ShapeGeometry et SpaceGeometry [R04, R06, R11].

## 13.2 Préparation et ordre de traitement

Le moteur `EXTREME_POINT_MIXED_FOOTPRINT_V2` est implémenté dans ExtremePointPacker. Il valide les définitions, développe les lots et valide l'arrangement des objets verrouillés. Un lot verrouillé ne peut contenir qu'une instance ; les objets supplémentaires obtiennent des UUID déterministes. Un objet verrouillé élevé doit déjà disposer d'un support verrouillé puisque le moteur ne reconstruit pas librement son environnement [R11].

Les objets mobiles sont triés par volume source décroissant puis par UUID textuel croissant. Les points sont ordonnés par Y, puis Z, puis X : le sol est exploré en premier. Les orientations de boîtes sont dédupliquées par dimensions puis triées par hauteur, profondeur, largeur et ordre de l'énumération. Les formes non cubiques conservent leurs orientations autorisées distinctes ; le mobilier avec rotation explicite ne recherche qu'une orientation, en conservant le décalage Y.

## 13.3 Génération et évaluation des candidats

Le jeu initial contient l'origine et des ancrages dérivés des objets verrouillés. Après un placement, les faces positives X/Y/Z fournissent de nouveaux points ainsi que leurs projections sur les plans de coordonnées. Les points situés hors espace ou dans une boîte pleine sont retirés ; une enveloppe de forme concave ne suffit pas à supprimer ses renfoncements.

ShapeCandidates ajoute des contacts d'enveloppes, de sommets et de limites pour les formes mixtes. Les contacts courbes sont arrondis dans les deux directions compatibles avec les millimètres entiers. Des ancrages du contour de pièce et des zones interdites complètent la recherche. Les détails de contact ont un budget propre afin de ne pas évincer tous les ancrages grossiers.

Pour chaque point et orientation, le moteur contrôle l'enveloppe, le support, les collisions avec les objets déjà placés et les restrictions de l'espace. La première combinaison valide est retenue ; il n'existe pas de fonction globale multiobjectif avec retour arrière dans ce chemin. Une charge résiduelle insuffisante produit WEIGHT_CAPACITY ; l'absence d'orientation dimensionnellement admissible peut produire OVERSIZED ; sinon, les motifs sont NO_VALID_CANDIDATE ou SEARCH_BUDGET.

<!-- PAGE -->

## 13.4 Politique de collision

Les boîtes sans lacet continu utilisent des intervalles entiers et des AABB strictes. Les formes et proxies utilisent un test vertical puis les empreintes X/Z. JTS calcule l'intersection positive et l'inclusion dans les contours, y compris concaves. Le cylindre est représenté pour l'occupation par un polygone circonscrit conservateur de 64 côtés, indépendamment de la tessellation d'affichage ; son volume reste analytique.

Pour deux intervalles verticaux [y1, y1+h1] et [y2, y2+h2], un recouvrement volumique exige y1 < y2+h2 et y2 < y1+h1, puis une intersection des empreintes supérieure à la tolérance. L'égalité au contact n'est donc pas une collision. Le mobilier tourné utilise son polygone réellement transformé, pas seulement une permutation d'enveloppe [R04, R10].

Le frontend utilise les définitions correspondantes pour un retour immédiat, notamment des empreintes triangulées et intersections de triangles. Ce retour n'autorise pas le client à transmettre une attestation de validité qui remplacerait les calculs serveur. Les limites numériques et les opérations de topologie doivent échouer de façon explicite.

## 13.5 Validation indépendante du résultat

SolutionValidator applique la validation géométrique au résultat et contrôle la conservation des identifiants, l'absence de doublon, l'identité des définitions et le maintien des objets verrouillés. Placés et non-placés doivent former une partition complète de l'entrée. Un résultat incohérent provoque une erreur serveur ; il ne doit pas être présenté comme une proposition valide.

Les métriques incluent nombres placés/non placés, volumes, poids, temps calculé par System.nanoTime, candidats évalués, taille cumulée des pools et sondes de collision. Le compteur de collisions compte des sondes de paires avec l'inventaire, pas tous les calculs de structures ou de JTS. Le temps couvre le placement et la validation du moteur, sans prétendre mesurer toute la latence navigateur.

## 13.6 Coût, bornes et limites

Les valeurs par défaut sont 4 096 points candidats et 2 000 000 évaluations ; des garde-fous supplémentaires bornent la génération des contacts. En notant n le nombre d'objets, C le nombre de candidats et o le nombre d'orientations, une lecture du parcours donne jusqu'à environ n × C × o × n sondes de paires avant budgets, hors coût variable des polygones et de leur génération. C'est une analyse du chemin, pas une preuve de complexité exhaustive ni un temps d'exécution garanti.

Le choix glouton, l'ordre des objets, les contacts échantillonnés et la troncature des points peuvent manquer une solution. Un objet non placé n'est donc pas nécessairement impossible à placer. L'optimiseur ne recherche pas des angles continus, ne gère pas l'inclinaison, les charges par essieu, les déformations, le centre de gravité ou l'ordre de déchargement. Le proxy constant en hauteur ignore les vides sous une table et entre des pieds. Ces compromis rendent le système testable et borné, tout en limitant la portée physique de ses résultats.

<!-- PAGE -->

# 14. Sécurité et gestion des données

## 14.1 Identité et session

Spring Security utilise BCrypt avec facteur 12 et une authentification par session serveur. Spring Session JDBC conserve les sessions en PostgreSQL. Le cookie SPACIUM_SESSION est HttpOnly, SameSite=Lax ; Secure dépend du profil et vaut vrai en production. Le délai d'inactivité configuré est de 30 minutes. L'authentification change l'identifiant de session ; la déconnexion invalide celle-ci. Les mutations, y compris inscription et connexion, sont protégées par CSRF [R02, R12].

Le frontend ne stocke pas de mot de passe, de jeton d'authentification ou de données de projet dans localStorage. Cela ne dispense pas de protéger le navigateur, les journaux ou les fichiers d'exploitation. Réinitialisation de mot de passe, MFA, invitations par courriel et limitation publique d'abus ne sont pas établies comme fonctions actives.

## 14.2 Autorisation et isolation

TenantFilter déduit ou reçoit le contexte demandé, vérifie l'adhésion active et alimente le contexte serveur. L'en-tête X-Organization-ID n'est pas une preuve de droit. Les services vérifient les capacités d'écriture/administration ; les repositories filtrent l'organisation. Les migrations appliquent ENABLE et FORCE ROW LEVEL SECURITY aux données concernées, avec politiques fondées sur la portée et l'adhésion [R12].

Le gestionnaire de transactions initialise les paramètres `app.user_id` et `app.tenant_id` avec `set_config(..., true)` sur la connexion JDBC liée à la transaction Hibernate. La portée locale évite qu'une identité reste un défaut de session du pool. Les tests de sécurité doivent néanmoins couvrir les connexions réutilisées et les changements d'adhésion.

Les utilisateurs et les sessions sont des infrastructures d'identité globales ; ils ne doivent pas être décrits comme des projets possédés par tenant. Les organisations, adhésions et données métier disposent de politiques adaptées. Les rôles de base sont distincts : runtime sans superuser/BYPASSRLS/propriété des tables, et migrateur pour Flyway. RuntimeDatabaseGuard contrôle les privilèges au démarrage. Les scripts de provisioning et politiques doivent être examinés ensemble avant déploiement.

## 14.3 Persistance, imports et accès aux actifs

Les migrations V1 à V9 établissent projets, bibliothèque, identité, sessions, audit, modèles de formes et métadonnées de mobilier. Les binaires sont conservés hors du JSONB, dans des chemins générés à partir des UUID d'organisation et d'actif. Les noms de fichiers apportés par l'utilisateur ne pilotent pas les chemins serveur. Les routes de modèle, original, variante et miniature passent par l'autorisation ; les réponses privées utilisent une politique de cache restrictive [R08, R09, R12].

Le packaging glTF résout seulement des dépendances locales. ZIP32 stocké ou DEFLATE est accepté dans les bornes prévues ; archives chiffrées, symlinks, ZIP64, chemins dangereux et incohérences CRC sont refusés. Les limites documentées incluent 256 entrées, 64 Mio de contenu de paquet et 2 Mo de JSON glTF. Les originaux restent limités par défaut à 25 Mio ; la requête multipart admet 105 MB pour la source, les variantes et la miniature. Le quota d'organisation est de 512 Mio. Le pipeline récent distingue les budgets de complexité de source des budgets de représentation sûre ; la configuration et GlbInspector font autorité [R08, R09].

Le serveur inspecte indépendamment sources et dérivés : structure GLB, accès aux buffers, indices, sommets finis, transformations, images et budgets. Le binaire original est séparé des transformations avec empreinte. Une transaction échouée doit nettoyer ses fichiers de travail. L'archivage de catalogue conserve les binaires référencés.

## 14.4 Intégrité et exploitation

La sauvegarde de projet refait la validation géométrique, les contrôles d'actifs, les verrous et le contrôle de version. Les événements instrumentés sont enregistrés transactionnellement. Le stockage de fichiers et la base doivent être sauvegardés et restaurés ensemble, dans une destination isolée avant toute reprise réelle. Le dépôt documente des exercices historiques ; cet audit n'a ni manipulé la base ni réexécuté une restauration.

Aucune clé, aucun mot de passe, aucun identifiant personnel de test ni aucune valeur locale de configuration privée ne figure dans ce cahier. La conformité juridique et une politique de conservation des données personnelles restent à définir pour une exploitation effective ; la présence de RLS ne vaut pas certification réglementaire.

<!-- PAGE -->

# 15. Plan de tests et critères d'acceptation

## 15.1 Niveaux et preuves

Les tests Java présents couvrent Geometry, Footprints, SpaceGeometry, rotations, géométrie de mobilier, formes, Packing et MixedPacking, ainsi que les API et la sécurité SaaS. Les tests d'intégration de tenant utilisent PostgreSQL et ses vrais rôles, et non H2 comme substitut de RLS. Les tests frontend couvrent géométrie, état, historique, rotation, snapping, placement, packaging, traitement et cycle plein écran. Les scripts navigateur vérifient des parcours authentifiés, dont glTF, espaces personnalisés, gestes, optimisation et réouverture [R18].

**Exécuté pour ce cahier :** `npm.cmd test` dans frontend, le 4 novembre 2026 : 22 fichiers et 127 tests réussis, zéro échec annoncé. Le temps total de ce passage ne constitue pas un benchmark produit. **Documenté antérieurement :** le rapport de correction plein écran annonce 142 tests backend réussis et des parcours Chrome natifs ; ces résultats n'ont pas été réexécutés ici. **Recommandé :** recette multi-navigateurs, accessibilité, charge, reprise et déploiement public.

## 15.2 Matrice de recette

| Test | Exigence | Scénario et résultat attendu | Type / preuve |
| --- | --- | --- | --- |
| T-01 | EF-001, 002 | Inscrire puis déconnecter ; organisation privée et session invalidée | API, SaasSecurityTest présent |
| T-02 | EF-003 | ADMIN tente de gérer OWNER ; refus ; dernier OWNER conservé | Sécurité, SaasSecurityTest présent |
| T-03 | EF-004 | Changer de tenant avec brouillon ; confirmation et cache vidé | Navigateur, validate-saas présent |
| T-04 | EF-005, 009 | Créer chaque scénario actif ; scénario indisponible refusé | API, ProjectWorkflowTest présent |
| T-05 | EF-007 | Deux PUT d'une même version ; second à 409 sans écrasement | Intégration, ProjectWorkflowTest présent |
| T-06 | EF-010 à 012 | Salle concave, poteau et zone ; placements exclus refusés | CustomSpaceTest et validate-spaces présents |
| T-07 | EF-013 à 016 | Sélection, déplacement, drop, synchronisation et annulation | Unitaire frontend exécuté ; script 4C présent |
| T-08 | EF-017 | Dossier/ZIP, dépendance absente, chemin dangereux et CRC | packageImport.test exécuté ; script glTF présent |
| T-09 | EF-018, 028 | Grande calibration et source inchangée ; placement hors pièce refusé | FurnitureApiTest présent ; tests frontend exécutés |
| T-10 | EF-019 | Angle précis, collision, Undo, réouverture | RotationTest présent ; tests frontend exécutés ; script présent |
| T-11 | EF-020 | Polygone concave, volume et instantané indépendants | ShapeGeometryTest/ShapeApiTest présents |
| T-12 | EF-021 | Plein écran natif/refus, panneaux et brouillon conservés | fullscreenSession.test exécuté ; rapport historique |
| T-13 | EF-023 | Contact autorisé, intersection refusée, support insuffisant | GeometryTest/FootprintsTest présents |
| T-14 | EF-024, 025 | Verrous, inventaire mixte, preview/cancel/accept | PackingTest/MixedPackingTest et scripts présents |
| T-15 | EF-026 | Rouvrir après redémarrage ; même inventaire et modèles | Scripts --reopen présents, non relancés ici |
| T-16 | EF-027 | Geste unique, Undo/Redo et frontière de version | history.test/editing.test exécutés |
| T-17 | EF-029 | Dépasser budget ; objets conservés et mode sans effet métier | performance.test exécuté ; benchmark présent |
| T-18 | EF-030 | Événement visible seulement aux administrateurs du tenant | API/sécurité à inclure dans recette finale |
| T-19 | EF-033 | Parcours clavier et lecteur d'écran | Recette complémentaire recommandée |
| T-20 | EF-034 | HTTPS, rôle runtime et restauration base + actifs | Recette d'exploitation recommandée |

<!-- PAGE -->

## 15.3 Protocole de recette finale

La recette s'effectue dans une organisation de test identifiable et une base dédiée pour l'intégration, jamais par remise à zéro des données de travail. Chaque exécution conserve version du code, configuration non sensible, navigateur, matériel, entrée, résultat attendu et résultat observé. Les fichiers de preuve contenant des données privées restent hors diffusion académique.

La campagne suit les dépendances : unités géométriques ; contrats API et transactions ; séparation des organisations ; interaction dans les deux vues ; import ; preview et acceptation ; sauvegarde et réouverture ; enfin performance et exploitation. Les erreurs 400 de structure, 422 de règle métier, 409 de version, 401 d'authentification et 403 d'autorisation doivent être distinguées. Une consultation d'UUID étranger utilise 404 selon les ressources concernées [R03, R12].

Pour EF-024, le test doit comparer les ensembles d'UUID et les définitions, et pas uniquement une image finale ou un pourcentage d'occupation. Pour EF-028, il doit comparer les octets ou SHA-256, pas le nom de fichier. Pour ENF-04, il doit exécuter des accès SQL avec le rôle runtime et sans contexte valide, en complément du parcours UI. Pour EF-026, un rafraîchissement navigateur et un redémarrage backend sont deux essais distincts.

La recette du socle est acceptable lorsque toutes les exigences M applicables passent, qu'aucun défaut bloquant de persistance/isolation n'est ouvert et que les écarts S sont documentés. Les exigences W ne bloquent pas la livraison du périmètre actuel. Toute réserve restante reçoit une conséquence utilisateur et une décision de l'encadrant.

# 16. Planification et organisation du projet

## 16.1 Base et hypothèses de planification

La feuille de route et les rapports décrivent M1 projets/édition, M2 heuristique, M3 sécurité, M4A exploration, M4B formes, M4B.2 optimisation mixte, M4C interactions, M5 espaces, M5.1 mobilier, puis imports, rotation, adaptation et plein écran. Ces réalisations sont confirmées par le code, avec validation opérationnelle historique. La roadmap est partiellement ancienne : elle classe encore certains imports comme futurs alors que le code et les rapports récents les établissent [R15, R16].

Le plan ci-dessous propose une organisation PFA de 16 semaines relatives, à adapter avec l'encadrant. Il représente un cycle de réalisation et de consolidation ; ce n'est pas une reconstitution de dates réellement travaillées. Les lots déjà codés doivent être réévalués et démontrés plutôt que réputés entièrement à refaire.

| Lot | Semaines proposées | Dépendance | Livrable / état du socle |
| --- | --- | --- | --- |
| Analyse et cadrage multidomaine | S1–S2 | Validation pédagogique | Périmètre et exigences ; présent cahier |
| Architecture, unités et modèle | S2–S3 | Cadrage | Contrats, UML, schéma ; implémentés à relire |
| Fondation backend et persistance | S3–S5 | Modèle | API, migrations et versioning ; présents |
| Identité et isolation | S4–S6 | Base et transactions | Sessions, rôles, RLS ; présents à recetter |
| Fondation frontend et Studio | S4–S7 | Contrats | Navigation, cache, brouillon, rendu ; présents |
| Géométrie et optimisation | S6–S9 | Domaine et tests | Validation et heuristique mixte ; présentes |
| Formes et espaces personnalisés | S8–S10 | Géométrie, Studio | Croquis, structures et zones ; présents |
| Mobilier, import et calibration | S9–S12 | Actifs et Studio | Sources, proxies, variantes ; présents |
| Ergonomie, vues et performance | S11–S13 | Ensemble intégré | Rotation, Top/Split, plein écran ; présents |
| Régression et consolidation | S13–S15 | Lots intégrés | Preuves reproductibles et réserves |
| Documentation et soutenance | S14–S16 | Recette | Manuel, cahier approuvé et démonstration |

![Figure 10 — Planification indicative en semaines relatives](diagrams/10-planning.png)

## 16.2 Organisation du travail

L'équipe assure analyse, réalisation et preuves ; l'encadrant arbitre les priorités et le niveau attendu ; le rôle de relecteur technique peut être tournant. En l'absence de noms et d'effectif confirmés, aucune attribution individuelle n'est inventée. Une revue de fin de lot vérifie code, tests, écarts et mise à jour de la traçabilité. La démonstration finale doit suivre une pièce meublée et un scénario de chargement afin de montrer le socle commun sans réduire le produit au packing.

<!-- PAGE -->

# 17. Risques et mesures d'atténuation

| Risque | Probabilité | Impact | Atténuation | Vérification |
| --- | --- | --- | --- | --- |
| Saturation GPU ou longues interactions | Élevée sur scènes denses | Élevé | Budgets, détail adaptatif, partage et mesures ciblées | Benchmark reproductible 25/100 instances |
| Actif lourd ou malformé | Élevée | Élevé | Worker borné, inspection serveur, originaux séparés | Corpus corrompu, quotas et annulation |
| Proxy trop conservateur ou imprécis | Moyenne | Élevé | Calibration visible, overlay et limites expliquées | Comparaison mesh/proxy et cas de contact |
| Heuristique manque une solution | Élevée selon inventaire | Moyen | Motifs explicites, searchLimited, édition manuelle | Cas déterministes et petits cas de référence |
| Divergence frontend/serveur | Moyenne | Élevé | Contrats et fixtures géométriques communs | Tests de parité sur limites et rotations |
| Perte ou incohérence base/fichiers | Moyenne | Critique | Transactions, versioning, sauvegarde coordonnée | Restauration dans destination séparée |
| Fuite entre organisations | Faible à moyenne | Critique | Adhésions, RBAC, RLS forcée et rôle runtime réduit | Tests croisés UI/API/SQL |
| Sauvegardes concurrentes | Moyenne | Élevé | Version optimiste et message de conflit | Deux sessions, refus du second PUT |
| Incompatibilité navigateur | Moyenne | Moyen | Qualification WebGL, dossier, ZIP et plein écran | Chrome/Edge, replis et erreurs explicites |
| Dérive du périmètre PFA | Élevée | Élevé | MoSCoW, exclusions et jalons de validation | Revue hebdomadaire avec encadrant |
| Documentation historique obsolète | Élevée, constatée | Moyen | Code prioritaire, références et date de base | Audit des écarts avant soutenance |
| Production insuffisamment durcie | Moyenne | Critique si publique | HTTPS, secrets, anti-abus et revue avant exposition | Recette d'exploitation dédiée |

Les probabilités sont des appréciations de projet, non des statistiques d'incident. Un risque critique d'isolation ou de perte de données bloque la livraison jusqu'à qualification. Une limite heuristique annoncée n'est pas en soi une anomalie : elle le devient si l'interface prétend prouver une impossibilité ou une optimalité.

# 18. Livrables et critères de réussite

## 18.1 Ensemble attendu

| Livrable | Contenu | Condition de réception |
| --- | --- | --- |
| Code source | Frontend, backend, scripts et versions de dépendances | Construction reproductible et absence de secrets diffusés |
| API et données | DTO, erreurs, migrations et configuration documentée | CRUD, conflits et isolation vérifiés |
| Studio interactif | 3D/Top/Split, propriétés, historique et plein écran | Parcours CU-001 à CU-007 démontrés |
| Géométrie et optimisation | Règles, moteur, résultats et limites | Conservation des objets et validateur indépendant |
| Bibliothèques et actifs | Formes, mobilier, imports, provenance | Source préservée et accès privé contrôlé |
| Qualité | Tests, protocoles et preuves datées | Exigences M satisfaites, réserves explicites |
| Documentation | Cahier, architecture, usages et lancement | Cohérence entre source, DOCX et PDF |
| Soutenance | Démonstration et analyse critique | Deux domaines montrés et limites expliquées |

## 18.2 Critères de succès du socle

La réussite exige un projet de chargement et un projet CUSTOM sauvegardés puis rouverts sans perte d'identité ni de pose ; un meuble réel importé et tourné ; une zone interdite effectivement respectée ; un objet non placé expliqué ; une proposition annulée sans écriture puis une autre acceptée par la sauvegarde versionnée. Le jury doit pouvoir observer le refus d'une écriture VIEWER et d'un accès entre organisations.

Les métriques affichées doivent provenir du calcul réel, avec leur unité et leur dénominateur. Les budgets et approximations doivent rester visibles dans la documentation. La validation académique ne dépend pas d'une promesse de performance non mesurée ni d'un module futur de rapports. Les pièces de réception indiquent protocole, preuve et éventuelles réserves approuvées.

<!-- PAGE -->

# 19. Limites et perspectives d'évolution

## 19.1 Limites actuelles

Le projet conserve un arrangement courant par projet ; l'historique Undo/Redo n'est pas une archive persistante des décisions. Les calculs d'optimisation ne sont pas stockés comme runs métier consultables. L'édition simultanée n'est pas synchronisée : les conflits sont détectés lors de la sauvegarde. Analytics et Reports restent des entrées indisponibles.

Les pièces sont des extrusions de contour simple sans trous, portes, fenêtres ni niveaux multiples. L'épaisseur des murs périphériques est visuelle, tandis que les obstacles intérieurs doivent être déclarés. Les zones interdites couvrent toute la hauteur. Les structures ne sont pas manipulées comme l'inventaire avec tous ses gestes ; le constructeur utilise notamment leurs propriétés numériques.

Les modèles 3D admis sont statiques et bornés ; tous les formats glTF possibles ne sont pas supportés. Les sources ne deviennent pas une simulation de maillage physique. Une simplification peut être refusée pour préserver l'enveloppe ; les cibles de triangles ne sont donc pas garanties. Les gros modèles, le décodage de textures et l'initialisation WebGL peuvent encore provoquer des pauses.

Le placement automatique est déterministe, glouton et discret. Il ne recherche pas les angles continus, ne prouve pas l'impossibilité d'un non-placement et ne garantit pas l'optimum global. Le support géométrique complet ne démontre ni résistance, ni sécurité du chargement, ni respect d'une réglementation de transport ou d'accessibilité d'un local.

## 19.2 Évolutions proposées

Une première évolution cohérente serait de persister des arrangements et des exécutions avec comparaisons explicitement définies. Une seconde porterait sur la qualification de performance, de navigateur et d'accessibilité, en ciblant les gestes denses et les imports. Une troisième consoliderait l'exploitation : invitations, récupération de compte, MFA selon besoin, limitations d'abus et reprise documentée.

Des extensions métier pourraient introduire passages dimensionnés, ouvertures, rayonnages et contraintes d'accès, après définition des règles et tests appropriés. L'optimisation pourrait explorer plusieurs ordres ou variantes et mieux expliquer ses compromis ; toute amélioration devrait être comparée sur un corpus stable et avec les mêmes budgets. Une collaboration simultanée exigerait une politique de résolution de conflits distincte du simple versioning actuel.

Ces pistes ne constituent pas des fonctionnalités livrées. Leur priorité doit résulter d'un besoin confirmé et d'une estimation, sans ajouter un vocabulaire d'intelligence artificielle à un moteur qui n'en utilise pas.

# Conclusion générale

SPACIUM fournit une base de planification tridimensionnelle applicable au chargement comme à l'aménagement. Son intérêt d'ingénierie tient à la cohérence entre interaction, géométrie, proposition automatique et données privées persistées. Le socle permet de travailler sur des espaces et des objets variés tout en exposant des règles vérifiables.

Le cahier fixe une frontière claire entre capacités présentes, restrictions de représentation et évolutions. La recette doit démontrer la conservation des données, l'absence de placements invalides selon le modèle et l'isolation des organisations avant d'élargir le périmètre. Cette démarche rend la soutenance techniquement défendable : chaque capacité annoncée peut être reliée à un mécanisme, à une preuve et à une limite explicite.

<!-- PAGE -->

# Annexes

## A. Glossaire et acronymes

| Terme | Définition dans SPACIUM |
| --- | --- |
| Agrégat | Projet conservé comme unité transactionnelle : espace et inventaire |
| AABB | Boîte englobante alignée sur les axes ; filtre rapide de recouvrement |
| API / DTO | Interface HTTP / objet explicite de transfert entre couches |
| Brouillon | Copie de travail locale, distincte du dernier état enregistré |
| CSRF | Protection contre une requête de mutation initiée hors du contexte autorisé |
| Empreinte | Polygone d'occupation de l'objet dans le plan X/Z |
| EF / ENF / CU | Exigence fonctionnelle / non fonctionnelle / cas d'utilisation |
| GLB / glTF | Conteneur binaire / format de transmission de scènes et modèles 3D |
| Heuristique | Procédure de recherche pratique sans garantie d'optimum global |
| JSONB | Représentation JSON structurée stockée dans PostgreSQL |
| JPA / JTS | Persistance Java / bibliothèque d'opérations géométriques |
| LOD | Niveau de détail de représentation, indépendant de la géométrie métier |
| MoSCoW | Must, Should, Could, Won't pour le périmètre de recette |
| PFA / EMSI | Projet de Fin d'Année / École Marocaine des Sciences de l'Ingénieur |
| Proxy | Solide simplifié utilisé comme occupation faisant autorité |
| R3F / RAF | React Three Fiber / rappel d'animation du navigateur |
| RBAC / RLS | Droits fondés sur les rôles / politiques SQL par ligne |
| SKU / UUID | Référence de type / identifiant unique d'instance ou de ressource |
| Tenant | Organisation constituant le périmètre d'accès aux données |

## B. Références du dépôt

Les chemins ci-dessous sont relatifs à la racine du dépôt. Les références sont internes au projet ; aucune documentation externe n'est nécessaire pour établir la base décrite. L'inventaire détaillé avec empreintes et la méthode sont conservés dans `sources-and-assumptions.md` et `audit-inventory.json`.

| Réf. | Sources faisant autorité |
| --- | --- |
| R01 | backend/src/main/java/com/spacium/scenario/ScenarioRegistry.java |
| R02 | backend/src/main/java/com/spacium/identity/{AuthController,IdentityService,OrganizationController}.java ; frontend/src/auth.tsx |
| R03 | backend/src/main/java/com/spacium/project/{api,application,persistence}/ ; frontend/src/api.ts |
| R04 | backend/src/main/java/com/spacium/geometry/{Geometry,Footprints,ShapeGeometry}.java ; frontend/src/geometry.ts |
| R05 | backend/src/main/java/com/spacium/shapes/ ; frontend/src/shapes/ ; migration V7 |
| R06 | backend/src/main/java/com/spacium/geometry/SpaceGeometry.java ; frontend/src/spaces/ ; docs/spaces.md |
| R07 | frontend/src/store.ts ; frontend/src/studio/ ; docs/editor.md |
| R08 | backend/src/main/java/com/spacium/furniture/ ; frontend/src/furniture/{ImportFurniture,packageImport,glb}.* ; docs/gltf-import.md |
| R09 | frontend/src/furniture/{processModel,processing,performance,cache,asset.worker}.* ; docs/adaptive-furniture.md |
| R10 | frontend/src/studio/{rotation,RotationGizmo,useStudioImmersion,fullscreenSession}.* ; docs/furniture-rotation.md ; docs/fullscreen-studio.md |
| R11 | backend/src/main/java/com/spacium/optimization/{api,domain}/ ; frontend/src/studio/useOptimizationPreview.ts ; docs/optimization.md |
| R12 | backend/src/main/java/com/spacium/{security,tenant}/ ; migrations V3–V6 ; docs/security.md |
| R13 | backend/src/main/java/com/spacium/library/LibraryController.java ; backend/assets/bundled/manifest.json ; docs/furniture.md |
| R14 | frontend/src/{main,App}.tsx ; frontend/src/pages/ ; frontend/src/session.ts |
| R15 | docs/verification-adaptive-furniture.md ; docs/verification-fullscreen-correction.md ; autres docs/verification*.md |
| R16 | docs/roadmap.md ; docs/architecture.md ; docs/api.md |
| R17 | docker-compose.yml ; compose.validation.yml ; backend/pom.xml ; frontend/package.json ; backend/src/main/resources/application*.yml ; README.md |
| R18 | backend/src/test/java/com/spacium/ ; frontend/src/**/*.test.ts ; scripts/validate-*.mjs et scripts/benchmark-*.mjs |

<!-- PAGE -->

## C. Matrice de traçabilité des exigences

Les tests « présents » sont des points d'ancrage dans le dépôt, pas une affirmation d'exécution. « FE exécuté » renvoie à la campagne de 127 tests de cet audit. La vérification complémentaire reste nécessaire pour les parcours UI, SQL et redémarrage.

| Exigences | Sources | Vérification principale | État |
| --- | --- | --- | --- |
| EF-001, 002 | R02, R12 | SaasSecurityTest ; T-01 | Implémenté |
| EF-003, 004 | R02, R07 | SaasSecurityTest ; session.test FE exécuté ; T-02/03 | Implémenté |
| EF-005, 006 | R01, R03, R14 | ProjectWorkflowTest ; T-04 | Implémenté |
| EF-007, 008 | R03 | ProjectWorkflowTest ; T-05 ; copie à recetter | Implémenté |
| EF-009 | R01, R03 | Scénarios actifs/inactifs ; T-04 | Implémenté |
| EF-010 à 012 | R06 | CustomSpaceTest ; model.test FE exécuté ; T-06 | Implémenté, modèle limité |
| EF-013, 014 | R07 | scene/placementModel/snapping FE exécutés ; T-07 | Implémenté |
| EF-015, 016 | R07, R08, R13 | validate-editor-4c ; T-07 | Implémenté |
| EF-017 | R08 | packageImport.test FE exécuté ; T-08 | Implémenté, formats limités |
| EF-018 | R08, R09 | FurnitureApiTest ; model.test FE exécuté ; T-09 | Implémenté |
| EF-019 | R04, R10 | RotationTest ; rotation.test FE exécuté ; T-10 | Implémenté |
| EF-020 | R05 | ShapeApiTest ; geometry.test FE exécuté ; T-11 | Implémenté, au sol |
| EF-021 | R10 | fullscreenSession.test FE exécuté ; T-12 | Implémenté |
| EF-022 | R07 | measurement/labels FE exécutés ; T-07 | Implémenté |
| EF-023 | R04, R06 | GeometryTest/FootprintsTest ; T-13 | Implémenté selon proxies |
| EF-024, 025 | R11 | PackingTest/MixedPackingTest ; optimization FE exécuté ; T-14 | Implémenté, heuristique |
| EF-026 | R03, R15 | Scripts --reopen et rapports ; T-15 | Implémenté, non relancé |
| EF-027 | R07 | history/editing FE exécutés ; T-16 | Implémenté localement |
| EF-028 | R08, R09 | FurnitureApiTest/processModel FE exécuté ; T-09 | Implémenté |
| EF-029 | R09 | performance.test FE exécuté ; T-17 | Implémenté avec budgets |
| EF-030 | R02 | Revue IdentityService et T-18 | Implémenté, audit ciblé |
| EF-031 | R16 | T-21 futur : deux versions persistées | Prévu, hors socle |
| EF-032 | R03, R16 | T-22 futur : convergence de sessions | Prévu, hors socle |
| EF-033 | R07, R10 | T-19 proposé | Partiel |
| EF-034 | R12, R17 | T-20 proposé | Non vérifié en production |

## D. Matrice synthétique d'implémentation

| Domaine | Confirmé dans le code | Limite ou extension |
| --- | --- | --- |
| Identité | Sessions, CSRF, rôles par organisation | Pas de MFA/récupération/invitation courriel |
| Projet | CRUD, copie, version, instantané JSONB | Un arrangement courant |
| Espaces | Quatre scénarios actifs, plan CUSTOM et zones | ROOM/WAREHOUSE/SHELF spécialisés inactifs |
| Objets | Boîtes, formes et mobilier réel | Pas de simulation de résistance |
| Interaction | Gestes, numérique, rotation mobilier, vues, historique | Pas de multisélection ni coédition synchronisée |
| Import | GLB, dossier/ZIP glTF, source et variantes | Statique, formats/extensions bornés |
| Validation | Empreintes, support, obstacles, poids | Proxy extrudé conservateur |
| Optimisation | Points extrêmes mixtes et validation indépendante | Discrète, sans optimum garanti |
| Performance | Workers, caches, qualité et admission | Latence dense encore notable |
| Exploitation | PostgreSQL Compose et profil production | Service public complet non qualifié |

<!-- PAGE -->

## E. Dépendances et index des diagrammes

Les manifestes de dépendances sont backend/pom.xml et frontend/package.json, complétés par le fichier de verrouillage frontend. Le catalogue local dispose d'un manifeste et d'une licence ; sa provenance doit accompagner toute redistribution. Aucun service externe d'IA, aucune intégration de transporteur et aucun moteur physique externe ne sont identifiés dans le socle décrit.

| Figure | Fichier source | Objet |
| --- | --- | --- |
| 1 | diagrams/01-contexte.mmd | Acteurs et frontières du système |
| 2 | diagrams/02-cas-utilisation.puml | Cas d'utilisation UML par rôle |
| 3 | diagrams/03-composants.mmd | Composants et communications |
| 4 | diagrams/04-donnees.mmd | Relations de données |
| 5 | diagrams/05-classes.mmd | Types Java et composition JSON |
| 6 | diagrams/06-activite.mmd | Activité d'édition |
| 7 | diagrams/07-sauvegarde.mmd | Validation et sauvegarde |
| 8 | diagrams/08-optimisation.mmd | Preview et acceptation |
| 9 | diagrams/09-interaction.mmd | États d'un geste |
| 10 | diagrams/10-planning.mmd | Planning relatif de consolidation |

## F. Hypothèses et points soumis à confirmation

Les informations académiques de couverture doivent être complétées par l'équipe. Les 16 semaines sont une hypothèse d'organisation et les priorités MoSCoW une proposition de recette. Le matériel de référence et les seuils non fonctionnels doivent être approuvés avant mesure. Les catégories d'utilisateurs décrivent des besoins ; seules les quatre valeurs de rôle du code définissent les autorisations actuelles.

Les usages d'intérieur passent actuellement par CUSTOM ; aucune spécialisation ROOM active n'est supposée. L'optimisation optimise le placement géométrique selon son ordre heuristique, sans prétendre à l'ergonomie, à l'évacuation réglementaire ou à la sécurité mécanique. Les fonctions W demandent une décision de périmètre séparée.

La documentation historique contient des états dépassés : import glTF parfois annoncé futur, rotation de mobilier décrite à 0/90°, ancien plein écran limité au viewport et ancien packing limité aux boîtes. Le cahier retient les mécanismes actuels confirmés, sans réécrire les rapports existants. L'annexe de sources consigne ces arbitrages et les limites de la vérification documentaire.

## G. Contrôle final de cohérence

Le catalogue comprend 34 EF et 15 ENF ; les 8 CU couvrent création, construction, import, manipulation, diagnostic, optimisation, réouverture et accès. Les critères futurs de EF-031 et EF-032 sont identifiés comme futurs. Les 10 figures disposent de sources éditables et de rendus. La source Markdown constitue la référence rédactionnelle ; les versions Word et PDF doivent reprendre l'ensemble des chapitres et annexes.

La validation finale de mise en page et ses éventuelles limites sont consignées dans `sources-and-assumptions.md`. La qualité du document ne doit pas être confondue avec une requalification complète du logiciel : les campagnes backend, navigateur, charge et exploitation qui n'ont pas été relancées sont explicitement distinguées du passage frontend réalisé pour cet audit.
