# SPACIUM

## Cahier des charges logiciel

**Plateforme de planification spatiale tridimensionnelle, d’agencement interactif, de validation géométrique et d’optimisation sous contraintes**

Projet de fin d’année en ingénierie — EMSI, Maroc  
Version 1.0 — Référentiel technique du 4 novembre 2026

| Identification | Valeur |
| --- | --- |
| Référence documentaire | SPACIUM CDC 1.0 |
| Établissement | École Marocaine des Sciences de l’Ingénieur |
| Cadre académique | Projet de fin d’année — PFA |
| Filière, campus et niveau | À renseigner par l’équipe pédagogique |
| Étudiants et encadrant | À renseigner avant validation académique |
| Année universitaire | À confirmer par l’établissement |
| Destinataires | Équipe projet, encadrant, jury et collaborateurs autorisés |
| État du document | Proposition de référence soumise à validation académique |
| Révision du dépôt examinée | `e3dd1e80a193c2ba7ec6aac982938bbe96a2df2c` |

Ce document définit le besoin, le périmètre et les exigences vérifiables de SPACIUM. Il décrit un produit déjà développé et précise les travaux qui restent à envisager. Il associe les exigences aux composants réels du dépôt et à des critères de recette, afin de soutenir aussi bien la conduite du projet que son évaluation académique.

La proposition centrale est un atelier spatial commun : définir un espace, y disposer des objets, comprendre les contraintes, examiner une proposition automatique et enregistrer explicitement un arrangement valide. Le chargement logistique, l’aménagement d’une pièce et le placement de mobilier sont des applications de ce même problème. Leur vocabulaire et leurs modèles physiques diffèrent ; leur besoin commun est l’utilisation efficace, contrôlée et vérifiable d’un volume tridimensionnel.

## 1 Maîtrise du document et méthode d’analyse

### 1.1 Portée et autorité des informations

La spécification repose d’abord sur les implémentations Java et TypeScript, les migrations SQL, les configurations, les tests et les scripts du dépôt. Les documents techniques sont des éléments complémentaires, datés par leurs jalons. Lorsqu’une description ancienne diverge du comportement actuel, le code prévaut. Les références `[S01]` à `[S32]`, détaillées en annexe, permettent de retrouver les sources de chaque domaine.

Le présent cahier des charges distingue la **vision du produit**, les **exigences du périmètre de référence**, les **réalisations observables** et les **évolutions proposées**. L’expression « doit » formule une exigence de référence ; elle ne suffit jamais à affirmer qu’une fonction a passé une recette. Le statut et le niveau de preuve indiquent séparément ce qui est démontré.

| Statut | Signification dans ce document |
| --- | --- |
| I — Implémenté | Comportement retrouvé dans le code et associé à des vérifications identifiables ; ne signifie pas recette rejouée intégralement aujourd’hui |
| L — Limité ou partiel | Mécanisme présent, avec restriction de couverture ou besoin non entièrement satisfait |
| P — Prévu ou proposé | Évolution indiquée dans le dépôt ou recommandée ici ; non incluse dans les fonctions acquises |
| NV — Non vérifié | Propriété pour laquelle les éléments disponibles ne permettent pas de conclure |

Les niveaux de preuve sont **C**, lecture du code ; **T**, tests automatisés présents ; **H**, compte rendu ou résultat historique inspecté ; **E**, commande exécutée pendant cette analyse. Ils ne constituent pas des niveaux de certification. Une preuve H reste attachée à son contexte historique et ne vaut pas une mesure nouvelle.

### 1.2 Démarche d’inspection

L’analyse couvre les frontières du produit : navigation et parcours React, cache serveur, brouillon Zustand, interactions du Studio, calculs frontend, API et DTO, services transactionnels, domaine géométrique, heuristique d’optimisation, stockage JPA/JSONB, migrations Flyway, identité, filtrage organisationnel, politiques PostgreSQL, modèles et fichiers 3D, tests et exploitation locale. Les fichiers générés, secrets et identifiants privés de recette ne sont pas des sources à publier.

Le registre technique joint conserve l’inventaire et les empreintes SHA-256 des fichiers de référence. Il permet de dater les preuves sans prétendre que chaque ligne a fait l’objet d’une revue formelle de sécurité. Aucun changement fonctionnel de l’application n’entre dans cette mission documentaire.

### 1.3 Points de divergence résolus

| Description ancienne | État retenu et justification |
| --- | --- |
| Imports GLB/glTF présentés comme futurs dans certains paragraphes du README ou de la roadmap | Import GLB, dossier glTF et ZIP implémenté ; emballage local en GLB puis contrôles serveur [S18–S20] |
| Mobilier limité à 0 et 90 degrés | Rotation manuelle continue autour de Y implémentée ; recherche automatique continue absente [S15] |
| Ancien plein écran centré sur la seule vue | Le plein écran actuel conserve l’atelier complet, les deux panneaux et les commandes d’enregistrement [S16] |
| Room Arrangement désactivé dans le registre | L’identifiant ROOM demeure indisponible, mais le parcours CUSTOM permet déjà les pièces et le mobilier [S02, S12] |
| Toutes les dimensions limitées à un million de millimètres | Limite maintenue pour les espaces et objets non mobiliers via le domaine ; calibration du mobilier élargie à la représentation entière signée 32 bits [S03, S17] |
| Requête multipart ancienne à 27 MB | Configuration actuelle à 105 MB par défaut, avec fichier original limité à 25 MiB [S25] |

## 2 Contexte et problématique

### 2.1 Contexte académique et métier

L’organisation d’un espace combine une décision visuelle et des contraintes mesurables. Une disposition peut paraître plausible dans une scène 3D tout en dépassant un mur, en occupant une zone interdite ou en reposant sur un support inadéquat. À l’inverse, une simple somme de volumes ne dit pas si les objets peuvent effectivement être placés. Le projet rapproche donc représentation interactive, données persistantes et validation géométrique.

Dans le cadre du PFA, SPACIUM mobilise des compétences complémentaires : modélisation du domaine, géométrie algorithmique, développement web et 3D, conception d’API, transactions, sécurité organisationnelle, tests et évaluation expérimentale. L’intérêt académique réside dans la cohérence de ces couches et dans l’explicitation des limites du modèle, davantage que dans une promesse d’optimalité universelle.

### 2.2 Problème à résoudre

Étant donné un espace utile, un inventaire d’objets, des poses autorisées et des restrictions d’occupation, comment aider un utilisateur à construire et conserver un arrangement compréhensible et valide, puis à explorer automatiquement une autre disposition sans perdre son travail ?

La difficulté comprend quatre dimensions liées : exprimer correctement les objets et l’espace ; manipuler leurs positions avec précision ; vérifier les collisions et règles de manutention ; préserver l’identité des données et leurs droits d’accès tout au long du parcours.

### 2.3 Situations représentatives

| Situation | Besoin spatial | Couverture réelle |
| --- | --- | --- |
| Chargement d’un camion | Respecter le volume intérieur, la masse, les orientations et l’empilement | Scénario TRUCK actif ; aucune vérification d’essieux ni homologation transport |
| Chargement d’une palette | Organiser des objets dans une enveloppe de chargement configurée | Scénario PALLET actif ; pas de stabilité mécanique ni filmage |
| Chargement d’un conteneur | Exploiter une enveloppe rectangulaire et conserver les non-placés | Scénario CONTAINER actif ; pas de parcours d’entrée par la porte |
| Pièce et aménagement intérieur | Dessiner un plan, réserver des zones et placer du mobilier | CUSTOM actif, avec mobilier réel et proxies calibrés ; pas d’analyse ergonomique |
| Espace libre ou zone de travail | Traiter un contour concave et des structures fixes | CUSTOM actif ; pas de stratégies métier complètes d’entrepôt |
| Objets fabriqués ou formes spécifiques | Dessiner une empreinte et vérifier son occupation | Shape Studio actif pour quatre familles géométriques |

### 2.4 Objectifs et indicateurs d’atteinte

L’objectif fonctionnel est de relier conception, manipulation, vérification et sauvegarde dans un parcours unique. Son indicateur principal est une recette complète démontrant qu’un projet valide se rouvre avec les mêmes objets, géométries, poses et références.

L’objectif technique est de maintenir une politique géométrique cohérente entre édition manuelle et optimisation. Il se vérifie par des cas de contact, pénétration, support, contour concave, obstacle et rotation. L’objectif de protection est l’isolation des organisations et l’application des rôles, vérifiables par des accès autorisés et refusés à l’API comme à PostgreSQL.

L’objectif de performance est de garder des interactions exploitables dans des scènes bornées, avec un profil expérimental explicite. Aucun objectif commercial de taux de remplissage, de gain économique ou de cadence d’utilisation n’est fixé sans étude métier et campagne de mesure.

## 3 Périmètre du produit

### 3.1 Socle de référence

Le périmètre comprend les comptes et organisations ; les rôles ; les projets versionnés ; les scénarios TRUCK, PALLET, CONTAINER et CUSTOM ; les bibliothèques d’objets, de formes et de mobilier ; l’édition spatiale 3D et 2D ; les contraintes géométriques ; l’optimisation heuristique mixte ; les aperçus réversibles ; la sauvegarde explicite ; les imports 3D pris en charge ; le rendu adaptatif ; et le plein écran de l’atelier.

L’agrégat Projet contient **un seul arrangement enregistré**. Les variantes ne sont pas des entités persistantes séparées. Dupliquer un projet permet une comparaison manuelle entre copies, sans fournir une gestion structurée d’expériences ou d’exécutions.

### 3.2 Limites de service et exclusions

La plateforme fournit une validation d’occupation selon un modèle géométrique. Elle n’établit ni résistance des objets, ni équilibre, ni stabilité, ni centre de gravité, ni charge sur essieux. Elle ne simule pas la trajectoire d’introduction d’un objet dans l’espace. Une position finale valide ne garantit donc pas un chargement réalisable par un chemin physique.

Le socle exclut les trous et contours multiples, l’inclinaison libre des formes, le placement sur des surfaces de mobilier, la sélection multiple et les transformations de groupe, les ouvertures architecturales, l’analyse d’accessibilité ou d’évacuation, les exports de rapports, les historiques persistants d’optimisation et la collaboration simultanée en temps réel. L’accès partagé à des projets par rôles existe ; la coédition synchrone n’existe pas.

Les entrées Analytics et Reports sont désactivées. Optimization Lab redirige vers le Studio ; ce libellé n’implique pas un laboratoire indépendant. WAREHOUSE, ROOM et SHELF sont des identifiants annoncés mais indisponibles dans le registre actuel [S02, S28].

### 3.3 Priorisation des exigences

**M** désigne un élément obligatoire du socle à défendre ; **S** un élément important du périmètre étendu ; **C** une amélioration souhaitable ; **F** un besoin futur hors socle. Cette priorité décrit l’importance académique proposée, et non un engagement budgétaire déjà signé. Les fonctions existantes étendues restent décrites même lorsqu’elles ne sont pas nécessaires à une démonstration minimale.

## 4 Parties prenantes et responsabilités

| Partie prenante | Responsabilité ou attente |
| --- | --- |
| Équipe étudiante | Maintenir les sources, justifier les choix, produire les preuves et préparer la soutenance |
| Encadrant pédagogique | Valider le cadrage, suivre les risques et apprécier la démarche d’ingénierie |
| Jury | Évaluer la cohérence entre besoin, réalisation, validation et limites annoncées |
| Planificateur ou concepteur | Construire un arrangement, examiner ses contraintes et enregistrer une solution |
| Responsable d’organisation | Administrer les adhésions et les droits dans son espace privé |
| Lecteur autorisé | Consulter et inspecter sans modifier les données |
| Opérateur technique | Configurer PostgreSQL et les rôles, gérer les secrets et restaurer données et assets |

Les rôles applicatifs sont propres à chaque organisation. Un compte peut être OWNER dans une organisation et VIEWER dans une autre. L’encadrant et le jury n’ont aucun rôle logiciel implicite : l’accès à une démonstration doit être préparé explicitement.

### 4.1 Matrice des autorisations constatées

| Opération | OWNER | ADMIN | EDITOR | VIEWER |
| --- | --- | --- | --- | --- |
| Lire projets, catalogues et modèles accessibles | Oui | Oui | Oui | Oui |
| Inspecter, filtrer, changer de vue et mesurer localement | Oui | Oui | Oui | Oui |
| Créer, modifier, dupliquer et supprimer un projet | Oui | Oui | Oui | Non |
| Déclencher une optimisation | Oui | Oui | Oui | Non |
| Créer un objet de bibliothèque | Oui | Oui | Oui | Non |
| Gérer les formes et importer ou calibrer du mobilier | Oui | Oui | Oui | Non |
| Renommer l’organisation, gérer les membres ordinaires | Oui | Oui | Non | Non |
| Consulter les événements d’audit | Oui | Oui | Non | Non |
| Attribuer OWNER ou gérer un membre OWNER | Oui | Non | Non | Non |

Le dernier propriétaire actif ne peut être rétrogradé ou désactivé. Le service verrouille la ligne d’organisation pendant cette vérification. Le workflow d’ajout cible un compte déjà inscrit par son adresse électronique ; il n’envoie pas d’invitation [S21].

## 5 Modèle conceptuel et vocabulaire métier

### 5.1 Concepts structurants

Un **espace** définit une enveloppe et éventuellement un plan utile, des obstacles et des zones. Un **objet de catalogue** décrit une référence réutilisable. Une **instance** est un objet individuel du projet, avec son UUID, son nom, son SKU, sa référence descriptive, ses notes, sa géométrie et sa pose. Modifier une instance ne modifie ni ses voisines ni le catalogue.

Une **géométrie source** définit une boîte, un cylindre, un prisme ou un polygone extrudé. Une **apparence** définit la couleur et la finition. Une **pose** associe une position et une orientation ; le mobilier peut ajouter un angle autour de Y. Un **asset mobilier** désigne un modèle 3D partagé, immuable quant à ses octets, distinct du proxy qui sert aux collisions.

Un **objet non placé** appartient toujours à l’inventaire. Il ne compte ni dans l’occupation ni dans la masse chargée. Un **objet masqué** est seulement invisible dans l’éditeur : ses contraintes, sa masse et sa participation à l’optimisation restent inchangées. Confondre ces états produirait des résultats trompeurs.

### 5.2 Repère et unités

Le repère adopte X pour la largeur, Y pour la hauteur verticale et Z pour la profondeur ; le sol est Y = 0. Les positions et dimensions sont en millimètres entiers ; les masses en grammes entiers. Le rendu Three.js convertit les distances en mètres. Les unités d’affichage d’une mesure ne changent pas le contrat de stockage.

Pour les objets ordinaires, la position désigne le coin minimal de l’enveloppe orientée. Pour un mobilier doté d’un décalage de rotation continue, cette ancre reste celle de l’enveloppe avant le décalage ; elle ne devient pas le coin minimal de la nouvelle AABB tournée. Le pivot est le centre horizontal de l’enveloppe calibrée, au niveau du sol [S03, S15].

### 5.3 Familles géométriques et contraintes

| Type | Définition du volume | Placement autorisé |
| --- | --- | --- |
| BOX | Largeur × hauteur × profondeur | Permutations autorisées parmi XYZ, XZY, YXZ, YZX, ZXY, ZYX ; empilement sous conditions |
| CYLINDER | π × rayon² × hauteur | Vertical, au sol, non empilable ; proxy circulaire conservateur |
| PRISM | Aire du polygone × hauteur | Contour simple convexe ou concave, vertical, au sol |
| EXTRUDED_POLYGON | Aire du polygone × hauteur | Même principe, notamment formes en L ; aucun trou |
| Mobilier réel | Volume du proxy, distinct du maillage visible | Au sol, non empilable ; rotation autour de Y |

Les six valeurs d’orientation des boîtes sont des permutations de dimensions. Elles ne codent pas toutes les rotations d’un objet portant des faces marquées. Pour une forme non rectangulaire, ZYX correspond à une rotation réelle de 90 degrés autour de Y, sans réflexion du contour.

### 5.4 Principales bornes du modèle

| Donnée | Borne constatée | Portée |
| --- | --- | --- |
| Inventaire total | 500 instances | Inclut les non-placés |
| Dimensions d’espace et d’objet non mobilier | 1 à 1 000 000 mm | Contrôle domaine ; catalogue de formes validé dans une enveloppe maximale |
| Positions | Entiers non négatifs, limite déclarée à 1 000 000 mm dans le DTO | Placement restant contraint par l’espace |
| Masse individuelle | 1 à 1 000 000 000 g | Valeur de planification |
| Capacité de masse | 1 à 1 000 000 000 000 g | Espace |
| Polygone | 3 à 128 sommets distincts | Un contour simple, fermé, normalisé pour les sources locales |
| Tessellation visuelle du cylindre | 8 à 128 segments | Indépendante de son proxy de collision |
| Structures et zones | 100 obstacles et 100 zones | Par définition d’espace |
| Nom, SKU, référence, notes | 120, 80, 80 et 2 000 caractères | Référence descriptive sans unicité imposée |
| Dimensions calibrées du mobilier | Entiers positifs représentables sur 32 bits signés | Ce n’est pas une garantie de précision graphique à très grande échelle |
| Historique local | 100 entrées et budget estimé de 8 MiB | État sérialisé ; pas mémoire totale du navigateur |

Les limites de calibration du mobilier ne doivent pas être étendues par analogie aux plans de pièces. Certains messages de validation de forme conservent d’anciennes bornes textuelles ; la taille effective est vérifiée par le contexte d’utilisation et l’enveloppe dérivée. Le cahier des charges décrit la politique effective sans transformer ces messages en garantie générale [S03–S05, S17].

## 6 Exigences fonctionnelles du socle

Les identifiants EF sont stables dans cette version. Chaque exigence renvoie à une recette R décrite au chapitre 15. Le statut décrit la couverture du dépôt au moment de l’analyse.

### 6.1 Identité et organisations

| ID | Priorité et statut | Exigence et critère observable | Sources et recette |
| --- | --- | --- | --- |
| EF01 | M · I | Le système doit permettre l’inscription, la connexion, la consultation de session et la déconnexion. Une inscription valide crée atomiquement une organisation privée appartenant au nouveau compte. | S21–S23 · R01 |
| EF02 | M · I | Un utilisateur doit pouvoir créer et sélectionner ses organisations accessibles. Un changement de contexte ne doit exposer aucun ancien brouillon ou résultat privé de requête. | S21–S23, S10 · R02 |
| EF03 | M · I | Les rôles doivent être appliqués côté serveur pour chaque organisation ; masquer un bouton ne suffit pas. Le dernier OWNER actif doit être conservé. | S21–S24 · R03 |
| EF04 | S · L | Les responsables doivent pouvoir ajouter un compte déjà inscrit, changer son rôle et son activation, et consulter les 100 événements d’audit les plus récents. Les invitations par courrier sont hors couverture. | S21 · R03 |

### 6.2 Projets et bibliothèques

| ID | Priorité et statut | Exigence et critère observable | Sources et recette |
| --- | --- | --- | --- |
| EF05 | M · I | Le système doit créer, lister, lire, renommer, dupliquer et supprimer les projets du contexte courant. Une copie doit conserver le contenu spatial dans un nouvel agrégat. | S01 · R04 |
| EF06 | M · I | La mise à jour doit présenter la version courante. Une écriture périmée doit être rejetée avec 409 et laisser le projet courant intact. | S01 · R05 |
| EF07 | M · I | Les quatre scénarios actifs doivent fournir leurs paramètres initiaux modifiables ; les identifiants indisponibles doivent être refusés. | S02 · R04 |
| EF08 | M · L | Object Library doit permettre de lister et créer des types de boîtes privés puis d’en ajouter des quantités au projet. L’API actuelle ne fournit pas leur modification ou suppression. | S26 · R06 |
| EF09 | M · I | Les instances doivent conserver des UUID distincts dans un projet, un nom, une référence facultative et des notes indépendantes du SKU et du catalogue. | S03, S10–S11 · R06 |
| EF10 | S · I | Shape Studio doit créer, lire, modifier, dupliquer et supprimer des modèles versionnés, puis en copier la source dans des instances indépendantes. | S04, S13 · R07 |

La duplication d’un projet conserve actuellement les UUID des instances à l’intérieur du nouvel agrégat. La duplication d’une instance produit en revanche un nouvel UUID et efface sa référence individuelle. Cette différence est intentionnellement explicitée pour les futurs échanges de données : l’UUID d’instance ne doit pas être considéré comme unique entre tous les projets copiés.

### 6.3 Atelier spatial et productivité

| ID | Priorité et statut | Exigence et critère observable | Sources et recette |
| --- | --- | --- | --- |
| EF11 | M · I | Le Studio doit afficher l’espace et ses objets dans une scène 3D avec sélection, orbite, zoom, cadrage et retour à la vue globale. | S09, S11 · R08 |
| EF12 | M · I | L’utilisateur autorisé doit pouvoir déplacer un objet par coordonnées, poignées XYZ et glissement direct. Échap doit annuler le geste actif. | S09–S10 · R08 |
| EF13 | M · I | Les modes 3D, Top et Split doivent présenter un même brouillon. La vue de dessus doit sélectionner, déplacer à Y conservé, filtrer les niveaux, zoomer et se déplacer. | S09 · R09 |
| EF14 | S · I | Les cartes des catalogues doivent produire un aperçu de dépôt et créer une instance uniquement après un relâchement valide ; un dépôt invalide doit être expliqué et refusé. | S09–S10 · R10 |
| EF15 | S · I | Le snapping doit proposer grille, sol et alignement d’enveloppes, avec incrément entier configurable. L’accrochage ne doit jamais contourner le validateur. | S09 · R10 |
| EF16 | M · I | Scene Explorer et l’inspecteur doivent permettre recherche, filtres, sélection, détails, hiérarchie de supports, masquage et cadrage par identité stable. | S11 · R11 |
| EF17 | S · I | Les labels doivent afficher nom et référence sans intercepter la souris. Un objet masqué doit rester soumis aux contraintes. | S11 · R11 |
| EF18 | M · I | Undo et Redo doivent restaurer les modifications locales, avec une entrée par geste abouti et sans restaurer une ancienne version serveur. | S10 · R12 |
| EF19 | S · I | Copier, coller, dupliquer et supprimer doivent respecter les champs texte, les verrous, le contexte d’organisation et les plafonds d’inventaire. | S10 · R12 |
| EF20 | S · I | X-Ray et la mesure entre points du monde doivent rester des outils de consultation et ne pas modifier la géométrie enregistrée. | S09 · R13 |
| EF21 | S · I | Le plein écran doit englober l’atelier complet, conserver les panneaux et Save/Optimize, préserver le brouillon et proposer un repli dans la page si nécessaire. | S16 · R14 |

Les saisies numériques et les poignées XYZ peuvent laisser un brouillon invalide, visible mais non enregistrable. Les glissements directs, rotations à la souris et dépôts refusent une pose finale invalide. Cette distinction est un contrat d’interaction existant, et non une différence dans la validité exigée par le serveur.

### 6.4 Formes et espaces personnalisés

| ID | Priorité et statut | Exigence et critère observable | Sources et recette |
| --- | --- | --- | --- |
| EF22 | M · I | Le dessin doit créer un contour simple fermé, permettre l’édition et le déplacement des sommets et fournir un aperçu réel extrudé. Les contours dégénérés doivent être refusés. | S04, S13 · R07 |
| EF23 | M · I | Custom Space Builder doit définir un plan rectangulaire ou concave, sa hauteur et ses métadonnées, et appliquer les modifications préparées en une action annulable. | S05, S12 · R15 |
| EF24 | M · I | L’espace doit intégrer des colonnes rectangulaires ou circulaires, blocs et murs épais, distincts de l’inventaire et fixes pour l’optimiseur. | S05, S12 · R15 |
| EF25 | M · I | Une zone NO_PLACEMENT doit interdire toute occupation sur la hauteur utile ; une VISUAL_ZONE doit rester sans effet physique. | S05 · R16 |
| EF26 | S · L | Les structures doivent être sélectionnables et éditables par propriétés numériques avec duplication, suppression et verrouillage. Leur déplacement direct à la souris reste hors couverture. | S05, S12 · R15 |

Les murs de bord dessinés vers l’extérieur du contour sont visuels. Ils ne réduisent pas une seconde fois le plan utile. Un mur intérieur contraignant est un obstacle WALL explicite. Les épaisseurs visuelles ne représentent ni une maquette BIM ni une construction architecturale certifiée.

### 6.5 Mobilier et ressources 3D

| ID | Priorité et statut | Exigence et critère observable | Sources et recette |
| --- | --- | --- | --- |
| EF27 | S · I | Furniture Library doit présenter les dix modèles locaux du catalogue fourni et les imports privés accessibles, avec de véritables maillages et textures. | S17, S20 · R17 |
| EF28 | S · I | L’import doit accepter un GLB statique autonome ou un dossier/ZIP glTF pris en charge, résoudre seulement les dépendances locales, puis transmettre un GLB validable au serveur. | S18–S19 · R18 |
| EF29 | S · L | L’utilisateur doit calibrer dimensions visuelles, proxy et masse de planification. Le contrôle d’enveloppe doit être présent ; aucune conformité géométrique exacte du proxy à chaque triangle visible n’est garantie. | S17 · R19 |
| EF30 | S · I | Le mobilier doit se déplacer et tourner autour de Y par anneau ou angle numérique, conserver son pivot et respecter murs, objets et zones. | S15 · R20 |
| EF31 | S · I | Les octets sources doivent être préservés séparément des dérivés et téléchargeables avec autorisation. L’archivage doit préserver les assets référencés par les projets. | S17–S20 · R21 |
| EF32 | S · L | Les modes Performance, Balanced et Quality doivent adapter le rendu et signaler la mise en pause d’instances trop coûteuses, sans les retirer de la validation ni du projet. La fluidité universelle reste non garantie. | S20 · R22 |

Les modèles fournis sont identifiés dans le manifeste comme des assets Poly Haven sous CC0-1.0. Cette provenance est enregistrée dans le dépôt ; aucune nouvelle vérification juridique externe n’est revendiquée ici. Les dimensions mesurées et la masse initiale de 1 000 g sont des paramètres de départ à contrôler, pas des caractéristiques physiques certifiées. Aucun appel au fournisseur n’est requis pour le rendu courant.

### 6.6 Validation et optimisation

| ID | Priorité et statut | Exigence et critère observable | Sources et recette |
| --- | --- | --- | --- |
| EF33 | M · I | Chaque sauvegarde doit contrôler définitions, bornes, collisions, masse, orientations, support, espace utile, structures et références de mobilier. | S01, S03–S05, S17 · R23 |
| EF34 | M · I | Les verrous doivent empêcher le déplacement automatique et les modifications interdites de pose. La suppression doit nécessiter le déverrouillage enregistré. | S01, S06 · R23 |
| EF35 | M · I | Optimize Space doit accepter l’inventaire courant, y compris un brouillon libre en chevauchement, conserver les verrous valides et rechercher des placements mixtes sous contraintes. | S06–S08 · R24 |
| EF36 | M · I | Un validateur de résultat doit vérifier la conservation exacte de l’inventaire, des définitions et des objets verrouillés, indépendamment du choix des candidats. | S08 · R24 |
| EF37 | M · I | L’aperçu doit rester distinct du brouillon. Annuler ne doit pas écrire ; accepter doit passer par le PUT versionné habituel et ne réussir qu’après réponse serveur valide. | S07, S14 · R25 |
| EF38 | M · I | Chaque objet non placé doit être conservé et associé à une raison explicite ; son absence de placement ne doit pas être interprétée automatiquement comme impossibilité mathématique. | S06, S08 · R24 |
| EF39 | M · I | Les métriques doivent être calculées à partir des objets placés et de l’espace réel, avec durée et compteurs mesurés, sans fabriquer de valeurs de comparaison pour un brouillon invalide. | S06, S14 · R25 |
| EF40 | S · L | Le tableau de bord doit afficher projets et objets réellement enregistrés. L’utilisation issue d’historiques d’exécution reste indisponible tant que ces exécutions ne sont pas persistées. | S28 · R04 |

## 7 Règles géométriques et invariants

### 7.1 Validité des définitions

RG01 — Une instance doit avoir un identifiant non nul et unique dans son projet, une définition cohérente, une masse autorisée et une orientation permise. La taille annoncée doit correspondre à l’enveloppe dérivée ; elle ne peut pas être réduite pour dissimuler une collision.

RG02 — Un contour doit être simple, non dégénéré et sans répétition du sommet initial en fin de liste. Les sommets répétés, segments nuls ou collinéaires, auto-intersections et auto-contacts sont rejetés. Les sources locales sont normalisées à X minimum et Z minimum nuls. Les zones, exprimées dans le plan global, conservent leur position.

RG03 — Une instance non placée ne peut pas être verrouillée. Ses propriétés restent valides et son identité reste conservée, même si elle ne participe pas aux contrôles d’occupation.

### 7.2 Collision, contact et confinement

RG04 — Deux solides entrent en collision si leurs intervalles verticaux se recouvrent positivement et si leurs empreintes occupées se recouvrent selon la politique applicable. Le contact de faces, d’arêtes ou de points reste autorisé.

Les boîtes non tournées librement utilisent un test AABB strict sur entiers. Pour les autres empreintes, JTS calcule l’intersection polygonale ; une aire supérieure à **10⁻⁶ mm²** constitue un chevauchement. Cette tolérance gère des résidus numériques ; elle ne correspond ni à une résolution physique du matériel ni à une exactitude symbolique. Les exceptions topologiques entraînent un refus, sans réparation silencieuse des sources [S03–S05].

RG05 — Le cylindre utilise un polygone régulier circonscrit de 64 côtés, indépendant du nombre de segments d’affichage. L’approximation peut refuser certains contacts très proches pourtant valides pour un cercle parfait. Le volume reste πr²h. Les objets concaves gardent leurs évidements ; leur AABB n’est pas leur volume occupé.

RG06 — Dans un espace CUSTOM, l’empreinte doit appartenir au contour utile. L’intersection avec une zone interdite ou avec un obstacle dont l’intervalle vertical est occupé doit être refusée au-delà de la tolérance. Les obstacles peuvent se recouvrir entre eux ; ils ne sont ni des objets chargés ni des supports.

### 7.3 Support, fragilité et verrouillage

RG07 — Au-dessus de Y = 0, seule une boîte admissible peut être placée. Toute son empreinte doit reposer sur **un** objet BOX empilable et non fragile, dont la face supérieure coïncide exactement avec son niveau inférieur. Les ponts entre plusieurs supports et le support par mobilier sont exclus.

RG08 — Un objet fragile doit rester au sol. Une boîte non empilable peut être posée sur un support admissible si les autres règles le permettent ; elle ne peut pas en supporter une autre. Mobilier et formes non BOX restent au sol et non empilables.

RG09 — Un objet verrouillé conserve sa pose pendant l’optimisation. Une sauvegarde ne peut le déplacer tant qu’il reste verrouillé. Pour le supprimer, le serveur exige une étape de déverrouillage sauvegardée. Les verrous ne sont pas une gestion de réservation entre utilisateurs.

### 7.4 Rotation du mobilier

L’angle effectif est `normaliser((orientation = ZYX ? 90 : 0) + rotationYDegrees)`. Le décalage est un réel fini normalisé dans [0, 360[. Une absence du champ conserve la compatibilité des anciens projets. Les proxies polygonaux et le maillage visible tournent autour du même pivot ; les dimensions, fichiers et ressources partagées ne sont pas réécrits.

RG10 — L’optimisation conserve un angle explicitement saisi. Elle peut rechercher une autre position, mais elle ne recherche pas un angle continu alternatif. Une instance héritée sans ce champ conserve la recherche discrète XYZ/ZYX autorisée. Un objet verrouillé conserve l’ensemble de sa pose [S15].

## 8 Spécification de l’optimisation

### 8.1 Nature de l’approche

Le moteur est une **heuristique déterministe de points extrêmes**, identifiée dans le code par `EXTREME_POINT_MIXED_FOOTPRINT_V2`. Il n’utilise ni apprentissage automatique ni réseau neuronal. Il cherche rapidement une disposition admissible dans un ensemble borné de candidats, sans preuve d’optimalité globale et sans garantie de maximisation du nombre ou de la valeur des objets placés.

Le classement par volume décroissant favorise d’abord les grands objets ; il peut laisser de côté de nombreux petits objets ou une meilleure combinaison. Le premier candidat admissible est choisi suivant l’ordre de recherche : il n’existe pas de solveur exhaustif ou de fonction multicritère cachée.

### 8.2 Traitement réellement implémenté

1. Valider les définitions et développer, si présents dans la requête API, les lots en instances bornées et identifiables. Le Studio transmet actuellement sa liste d’instances, sans exiger ce mécanisme de lots.
2. Préparer le contour et les restrictions statiques ; placer d’abord les objets verrouillés, triés par UUID, puis vérifier leur arrangement.
3. Trier les objets libres par volume source décroissant, puis UUID. Pour le mobilier, le volume source considéré est celui du proxy.
4. Maintenir des candidats de position ordonnés par Y, Z puis X. Les faces, projections et contacts d’empreintes apportent des points supplémentaires ; les sommets du contour et des zones complètent les ancres dans CUSTOM.
5. Parcourir les orientations admises et retenir le premier candidat satisfaisant confinement, support, collisions, structures et restrictions de masse.
6. Enregistrer un motif pour les non-placés, contrôler intégralement la partition du résultat et calculer les métriques.

Pour les boîtes, les permutations donnant la même taille sont dédupliquées puis favorisent une faible hauteur et une faible profondeur. Pour les empreintes asymétriques et le mobilier, une même enveloppe ne suffit pas à dédupliquer une orientation. La génération complémentaire de contacts est bornée ; les contre-exemples hors recherche sont donc attendus et doivent être expliqués.

### 8.3 Budgets et motifs de non-placement

| Paramètre ou raison | Valeur ou sens |
| --- | --- |
| Candidats de points | 4 096 par défaut ; configuration dédiée |
| Évaluations de pose | 2 000 000 par défaut pour une exécution |
| Contacts de bord de plan | Plafond de 65 536 paires dans la génération correspondante |
| `WEIGHT_CAPACITY` | Masse restante insuffisante pour l’objet |
| `OVERSIZED` | Aucune orientation discrète examinée ne satisfait l’enveloppe dimensionnelle |
| `NO_VALID_CANDIDATE` | Aucun candidat admissible trouvé par cette heuristique |
| `SEARCH_BUDGET` | Budget global d’évaluations atteint |
| `searchLimited` | Au moins une limitation de recherche a été rencontrée |

Un plafond d’évaluations n’est pas un délai d’exécution garanti. Les opérations polygonales, le nombre de sommets et les exclusions influencent la durée. Le libellé de non-placement doit rester fidèle à cette distinction.

### 8.4 Contrôle indépendant et sécurité de l’acceptation

Le validateur de solution réutilise la politique géométrique mais contrôle séparément la sortie de l’heuristique : chaque UUID d’entrée doit apparaître une seule fois dans la partition placés/non-placés ; aucune définition ni métadonnée ne doit être altérée ; aucun verrou ne doit changer. Cette indépendance concerne la vérification du résultat, pas une seconde implémentation complète du moteur géométrique.

L’endpoint d’aperçu ne lit ni n’écrit un arrangement enregistré. Le frontend rejette un résultat devenu obsolète si le brouillon a changé pendant le calcul. L’acceptation utilise la sauvegarde normale, donc conserve RBAC, CSRF, contrôle des assets et versionnement. Un conflit ou un refus de validation n’est jamais une acceptation réussie [S07–S08, S14].

### 8.5 Interprétation des métriques

Le taux d’utilisation est `100 × somme des volumes placés / volume brut de l’espace`. Pour un espace polygonal, le volume brut vaut aire réelle du plan × hauteur. Pour un mobilier, le volume occupé communiqué est celui de son proxy, pas la somme des triangles ni le volume physique des matériaux.

L’aire utile soustrait l’union des empreintes d’obstacles et de zones interdites : les recouvrements ne sont pas déduits plusieurs fois. Le volume utile approximatif extrude cette aire sur toute la hauteur, même pour un bloc bas ; il est donc conservateur. Un volume restant n’est pas nécessairement exploitable par les objets restants.

La durée est mesurée côté moteur. Le compteur de collisions compte les sondages entre objets d’inventaire ; il ne mesure pas à lui seul le travail de confinement ou d’exclusion structurelle. La comparaison « avant » reste indisponible si le brouillon initial est invalide. Aucun gain réel n’est déduit d’une base de comparaison fictive.

## 9 Parcours et cas d’utilisation détaillés

### 9.1 CU01 Construire et sauvegarder un arrangement

**Acteur principal :** utilisateur EDITOR, ADMIN ou OWNER dans l’organisation courante. **Préconditions :** session valide, organisation sélectionnée, service et base disponibles.

L’acteur crée un projet, choisit un scénario actif, configure l’espace et ajoute des instances. Il sélectionne les objets dans la scène ou l’explorateur, ajuste les coordonnées et orientations, puis consulte les erreurs. Une saisie invalide reste dans le brouillon avec sauvegarde bloquée. Lorsque les règles sont satisfaites, Save transmet le contenu et sa version ; le serveur valide, contrôle l’organisation et les assets, puis enregistre l’agrégat.

**Postcondition :** la réponse contient la version et les données enregistrées ; une réouverture restitue le même arrangement. **Variantes :** en cas de 409, le brouillon n’est pas déclaré sauvegardé et un rechargement ou une réconciliation manuelle est nécessaire ; aucune fusion automatique n’est fournie. Une sortie avec modifications avertit l’utilisateur, mais un arrêt brutal ne dispose pas d’une sauvegarde locale de secours.

### 9.2 CU02 Explorer une proposition automatique

**Préconditions :** inventaire défini, verrous valides, définitions et budgets admissibles. Les positions des objets libres peuvent être invalides au départ.

L’acteur lance Optimize Space. Le système calcule une proposition sans modifier le projet persistant. L’aperçu présente placements, non-placés, raisons, compteurs, métriques et limites. Pendant cet examen, les modifications concurrentes de l’éditeur sont désactivées. Cancel abandonne l’aperçu ; Accept & save arrangement déclenche une écriture versionnée.

**Postconditions alternatives :** annulation conservant le brouillon source ; acceptation persistée et nouvelle base d’historique ; ou erreur explicite sans fausse confirmation. Le projet peut contenir des non-placés enregistrés, dès lors que leurs définitions restent valides.

### 9.3 CU03 Aménager une pièce personnalisée

L’acteur crée CUSTOM, dessine un contour en L et ferme le polygone. Il ajoute un mur intérieur, une colonne et une zone de passage NO_PLACEMENT. Le Builder prépare les changements avant Apply space edits ; Apply crée une seule modification d’historique et ne déplace pas silencieusement l’inventaire existant.

L’acteur glisse un mobilier réel dans une zone libre, le tourne en Top View et inspecte son proxy. Les deux vues montrent la même pose. Une traversée du mur ou de la zone réservée est refusée par le glissement ou empêche la sauvegarde après une saisie numérique. La validation établit uniquement l’occupation décrite ; le passage n’est ni optimisé automatiquement ni certifié au regard d’une réglementation.

### 9.4 CU04 Importer et réutiliser un modèle 3D

L’acteur choisit un GLB ou un package glTF local, sélectionne le modèle principal si nécessaire et attend les contrôles. Les dépendances sont emballées sans accès distant. Le traitement produit, lorsque possible, des dérivés séparés ; l’aperçu utilise une représentation autorisée et bornée. L’acteur calibre les dimensions, renseigne la masse et le proxy, confirme les droits d’utilisation puis importe.

Le serveur inspecte les octets, vérifie les quotas et enregistre métadonnées et fichiers sous des chemins générés. Le modèle devient réutilisable dans le catalogue privé. Un asset archivé reste accessible aux projets déjà référencés. Un original valide mais trop complexe peut être conservé sans représentation rendable ; il ne doit pas être proposé comme mobilier plaçable tant qu’aucun rendu sûr n’est disponible.

### 9.5 CU05 Consulter un projet et changer d’organisation

Un VIEWER ouvre un projet, inspecte les propriétés, masque localement un objet, mesure et passe en plein écran. Les commandes d’édition sont indisponibles ; des appels directs de mutation restent refusés. À la sélection d’une autre organisation, les états privés et caches du contexte précédent sont purgés et les réponses tardives sont écartées. Les modifications en cours déclenchent la confirmation de navigation prévue par l’application.

## 10 Architecture logicielle

### 10.1 Vue d’ensemble

SPACIUM suit une architecture de **monolithe modulaire** pour le backend, avec un client web distinct. La modularité est logique : les modules métier restent dans un seul processus Spring Boot et partagent une base PostgreSQL. Le projet ne prétend pas fournir des microservices, un bus d’événements ou une infrastructure distribuée.

```text
Navigateur
  React et routes ── TanStack Query ── API REST Spring Boot
       │                                  │
  Brouillon Zustand                 Filtres identité et organisation
       │                                  │
  Studio 3D et SVG Top              Services transactionnels
       │                             │              │
  Validation immédiate         Géométrie et      JPA et JDBC
                               heuristique           │
                                                 PostgreSQL
                                                 FORCE RLS

Imports locaux ── workers ── GLB validé ── métadonnées en base
                                           et fichiers privés
```

Ce diagramme représente les responsabilités réellement présentes ; il ne signifie pas que les contrôles côté navigateur remplacent ceux du serveur. Les dépendances de stockage et les services Spring sont séparés du cœur algorithmique de placement.

### 10.2 Technologies vérifiées

| Couche | Technologies déclarées | Usage |
| --- | --- | --- |
| Backend | Java 21, Spring Boot 3.5.16, Spring Web, Validation | HTTP, DTO et validation d’entrée |
| Domaine et stockage | JTS 1.20.0, Spring Data JPA, Hibernate, JDBC | Géométrie polygonale, agrégats et identité |
| Sécurité | Spring Security, BCrypt, Spring Session JDBC | Authentification, CSRF, sessions persistantes |
| Base | PostgreSQL 17, Flyway | JSONB, transactions, migrations et RLS |
| Client | React 19, TypeScript 5.9, React Router 7, Vite 7 | Navigation et construction du client |
| État | Zustand 5, TanStack Query 5 | Brouillon interactif et cache des données serveur |
| Visualisation | Three.js 0.179, React Three Fiber 9, Drei 10, SVG | Atelier 3D et plan interactif |
| Traitement d’assets | glTF Transform 4.3, meshoptimizer 0.25, Web Workers | Préparation des modèles et dérivés |
| Vérification | JUnit via Spring Boot Test, MockMvc, Vitest, Playwright | Domaine, API, sécurité, client et parcours navigateur |

Les numéros frontend décrivent principalement les familles déclarées dans `package.json`, pas une promesse sur toutes les résolutions transitives. L’exécution Vitest de cette analyse utilise la version 3.2.7 installée. Les fichiers de verrouillage font autorité pour une installation reproductible [S25, S27].

### 10.3 Frontières backend

`project/api` définit les DTO et routes, `project/application` porte les opérations transactionnelles, `project/persistence` les entités et repositories. `geometry` concentre la validation du domaine ; `optimization/domain` le placement et sa vérification ; `scenario` le registre d’environnements. `identity`, `security` et `tenant` protègent les opérations. `shapes`, `library` et `furniture` gèrent les modèles réutilisables et leurs adaptations de stockage.

Le découpage n’est pas uniformément hexagonal : le petit module Library regroupe encore contrôleur et persistance. Cette réalité ne remet pas en cause le monolithe modulaire mais constitue une limite de séparation à reconnaître. Les DTO frontend sont synchronisés manuellement avec Java ; aucune génération OpenAPI n’a été retrouvée.

### 10.4 Frontières frontend et états

Le cache TanStack Query contient les enregistrements serveur et utilise des clés incluant l’organisation. Le store Zustand contient une copie modifiable du projet, la sélection, les états temporaires, l’historique et la pose de geste. Les outils, ghosts de catalogue, mesures, caméra et filtres restent des états de session ; ils ne sont pas ajoutés arbitrairement au JSON persistant.

L’édition utilise un overlay temporaire pour les gestes ; le relâchement validé produit une seule modification. Les échantillons de mouvement sont regroupés par animation frame. Le cache de validation sépare les paires fixes de l’objet déplacé, sans supprimer le contrôle final. Les scènes 3D et SVG lisent un même modèle affiché.

Les frontières save/load, acceptation d’optimisation et changement d’organisation réinitialisent l’historique. Les poses enregistrées ne sont pas remplacées par une préférence de rendu. L’application ne sauvegarde pas les mots de passe, tokens ou projets privés dans localStorage [S09–S10, S22].

## 11 Données et persistance

### 11.1 Modèle physique réellement présent

| Table | Rôle et données principales | Protection ou particularité |
| --- | --- | --- |
| `users` | UUID, email normalisé unique, nom, hash de mot de passe | Identité globale ; pas une table métier par tenant |
| `organizations` | UUID, nom, créateur, date | RLS forcée et politiques de découverte |
| `organization_memberships` | Organisation, compte, rôle, activité | Unicité tenant/compte ; RLS forcée |
| `projects` | UUID, tenant, nom, scénario, JSONB géométrique, version, dates | RLS forcée ; `@Version` |
| `library_items` | UUID, tenant, document JSONB d’objet | RLS forcée ; pas de version métier déclarée |
| `shape_templates` | UUID, tenant, définition JSONB, version, dates | RLS forcée ; versions optimistes |
| `furniture_assets` | UUID, tenant, métadonnées JSONB, version, dates | RLS forcée ; binaires hors base |
| `audit_events` | Tenant, acteur, action, sujet, date | Lecture admin ; insertion autorisée ; UPDATE/DELETE refusés au runtime |
| `spring_session` | Identifiant et échéances de session | Infrastructure globale Spring Session |
| `spring_session_attributes` | Attributs sérialisés de session | Clé composite et cascade de suppression |

Les relations organisation–projets, organisation–modèles et organisation–événements sont des relations un à plusieurs. Le lien utilisateurs–organisations passe par les adhésions. Les instances, obstacles et zones sont dans le JSONB du projet : il n’existe pas de tables `objects`, `arrangements` ou `optimization_runs` dans les migrations observées [S24].

### 11.2 Agrégat Projet et snapshots

Le document `geometry` contient l’espace et les instances. Chaque instance embarque ses caractéristiques : changer ou supprimer un modèle de forme ne modifie pas rétroactivement les projets. Les références mobilier identifient un asset et ses dimensions calibrées ; son identité source ne peut pas être remplacée sous le même UUID d’instance lors d’une sauvegarde.

Le choix JSONB réduit le nombre de tables pour un arrangement unique et préserve des snapshots cohérents. En contrepartie, il ne fournit pas spontanément requêtes analytiques détaillées, versions historiques ou fusion au niveau de chaque objet. Une extension vers des arrangements persistants devra introduire ses propres migrations et politiques RLS.

### 11.3 Historique des migrations

| Migration | Évolution essentielle |
| --- | --- |
| V1 | Fondation projets et bibliothèque |
| V2 | Données de démonstration historiques |
| V3 | Comptes, organisations, adhésions, audit, sessions et rattachement des données historiques |
| V4 | Activation et forçage de RLS avec contexte transactionnel |
| V5 | Politiques tenant intégrant adhésion active et rôle |
| V6 | Réduction des privilèges de mise à jour des colonnes d’identité |
| V7 | Modèles de formes privés |
| V8 | Ajout de CUSTOM au contrôle de scénario |
| V9 | Métadonnées des assets mobilier |

Hibernate valide le schéma ; Flyway gère son évolution. Les ajouts de métadonnées d’instance, dérivés d’assets et angles utilisent la compatibilité du JSONB sans migration SQL supplémentaire. Les enregistrements historiques sont conservés dans une organisation de démonstration privée, dont l’attribution initiale au propriétaire est une opération explicite d’opérateur.

### 11.4 Cohérence, suppression et restauration

Les mises à jour de projets, formes et mobilier sont versionnées. La suppression de projet ne présente pas de version dans son contrat HTTP actuel ; une protection contre la suppression concurrente d’une révision plus récente constitue donc une amélioration possible. L’historique Undo n’est ni une archive ni un mécanisme de restauration après panne.

Les modèles importés sont archivés sans destruction des binaires référencés. Le stockage combine base et arborescence privée : une sauvegarde exploitable doit couvrir les deux. Les imports prévoient le nettoyage de fichiers après rollback, mais cela ne remplace pas une transaction distribuée résistante à toute interruption du système. Une procédure de rapprochement et de restauration doit faire partie du durcissement d’exploitation.

## 12 Contrat des interfaces

### 12.1 API REST confirmée

| Domaine | Routes observées | Comportement essentiel |
| --- | --- | --- |
| Authentification | GET `/api/auth/csrf`, GET `/api/auth/me`, POST `/api/auth/register`, `/login`, `/logout` | Session serveur et CSRF ; logout géré par Spring Security |
| Organisations | GET/POST `/api/organizations`, POST `/api/organizations/{id}/select` | Découverte autorisée, création et sélection |
| Administration | PATCH `/api/organizations/current`, GET/POST `…/current/members`, PATCH `…/current/members/{userId}`, GET `…/current/audit` | Nom, adhésions, rôles et journal |
| Projets | GET/POST `/api/projects`, GET/PUT/DELETE `/api/projects/{id}`, POST `/api/projects/{id}/duplicate` | Agrégat versionné pour l’édition |
| Scénarios | GET `/api/scenarios` | Registre et disponibilités |
| Bibliothèque simple | GET/POST `/api/library` | Liste et création uniquement |
| Formes | GET/POST `/api/shapes`, GET/PUT/DELETE `/api/shapes/{id}`, POST `/api/shapes/{id}/duplicate` | Suppression avec paramètre `version` |
| Optimisation | POST `/api/optimizations/preview` | Aperçu stateless ; aucun run enregistré |
| Mobilier | GET/POST `/api/furniture`, GET `/api/furniture/limits`, GET/PUT/DELETE `/api/furniture/{id}` | Import multipart, calibration, archivage avec version |
| Fichiers mobilier | GET `/api/furniture/{id}/model`, `/thumbnail`, `/original`, `/variants/{level}` | Livraison autorisée ; level parmi quality, balanced, performance |

Les imports dossier et ZIP ne créent pas un endpoint d’archive : le navigateur les emballe en GLB avant l’appel multipart existant. Les chemins de navigation React ne sont pas des routes d’API.

### 12.2 Échanges et erreurs

Le contexte organisationnel provient de `X-Organization-ID` ou de la sélection en session ; il est vérifié contre l’adhésion du compte authentifié. Le `tenantId` n’est pas une propriété libre du DTO de projet. Les mutations exigent le token CSRF ; le client l’obtient avant de transmettre les requêtes concernées.

| Statut HTTP | Sens attendu dans les parcours concernés |
| --- | --- |
| 400 | JSON ou champs invalides, propriété inconnue ou identifiant mal formé |
| 401 | Absence d’authentification ou identifiants invalides |
| 403 | Absence d’adhésion, rôle insuffisant ou CSRF manquant |
| 404 | Ressource introuvable dans le contexte autorisé |
| 409 | Version dépassée, doublon ou protection du dernier propriétaire |
| 413 | Limite de fichier ou de requête multipart dépassée |
| 422 | Définitions ou arrangement refusés par le domaine |
| 429 | Sémaphore des deux imports simultanés occupé |

Les erreurs métier utilisent `ProblemDetail`. Le 429 ciblé des imports ne constitue pas une protection générale contre les tentatives répétées de connexion. Aucun webhook, service de courrier, moteur IA distant ou connecteur ERP n’est confirmé dans ce périmètre.

## 13 Sécurité et exigences non fonctionnelles

### 13.1 Authentification et défense en profondeur

Le serveur utilise BCrypt avec facteur 12. Les mots de passe d’inscription ont au moins 12 caractères et au plus 72 octets UTF-8. Spring Session conserve les sessions dans PostgreSQL, avec expiration après 30 minutes d’inactivité. Le cookie SPACIUM_SESSION est HttpOnly et SameSite=Lax ; Secure est activé dans le profil production. La fixation de session est traitée par changement d’identifiant lors de l’authentification [S21–S23, S25].

L’isolation comprend plusieurs contrôles complémentaires : authentification Spring ; validation de l’adhésion dans le filtre ; RBAC des services ; prédicats tenant des repositories ; politiques PostgreSQL forcées. Le contexte `app.user_id` et `app.tenant_id` est appliqué avec `set_config(..., true)` sur la connexion JDBC de la transaction Hibernate. Il n’est pas conservé comme défaut global du pool.

Le compte runtime ne doit être ni superutilisateur, ni BYPASSRLS, ni propriétaire des tables, ni membre du rôle de migration. Flyway utilise un compte séparé. Les politiques tenant ne protègent pas contre un administrateur de base volontairement malveillant ; elles protègent les accès du rôle runtime selon le contexte authentifié et les politiques définies.

### 13.2 Exigences qualité et critères

| ID | Priorité et statut | Exigence mesurable ou mode d’évaluation | Preuves et recette |
| --- | --- | --- | --- |
| ENF01 | M · I | Une requête anonyme ou étrangère doit être refusée selon le contrat ; un identifiant UUID connu ne doit pas donner un accès interorganisation. | S21–S24, S29 · R02–R03 |
| ENF02 | M · I | Les mutations doivent exiger rôle et CSRF. L’import VIEWER doit être refusé avant le parsing multipart coûteux. | S17, S23, S29 · R03, R18 |
| ENF03 | M · I | Les données validées et leur version doivent survivre à une réouverture ; le mécanisme de session doit permettre la reprise après redémarrage avant expiration. | S01, S24–S25 · R26 |
| ENF04 | M · I | Les définitions invalides doivent être refusées sans arrangement partiellement enregistré ; les erreurs géométriques doivent rester explicites. | S01, S03–S05 · R23 |
| ENF05 | M · I | À inventaire, paramètres et budgets égaux, le placement doit être déterministe ; la durée mesurée n’est pas incluse dans cette égalité. | S06, S30 · R24 |
| ENF06 | S · L | Les coûts de recherche, imports et scènes doivent être bornés ; les charges dépassées doivent être refusées ou signalées. Aucune borne universelle de latence n’est démontrée. | S06, S17–S20 · R22, R24 |
| ENF07 | M · I | Une annulation de geste, un changement de vue ou de contexte doivent libérer l’interaction active et éviter les actions fantômes. | S09–S10, S15–S16 · R08, R14 |
| ENF08 | S · L | Les outils doivent rester lisibles sur les largeurs desktop évaluées ; l’accès complet au clavier et une conformité d’accessibilité restent à auditer. | S16, S31 · R14 |
| ENF09 | M · I | Les migrations doivent être explicites, les tests RLS utiliser PostgreSQL et les tests ne pas réinitialiser la base applicative. | S24–S25, S29 · R27 |
| ENF10 | S · L | Les sources et dérivés privés doivent être livrés avec autorisation, chemins générés et protections de cache appropriées. La reprise après incident doit être formalisée. | S17–S20 · R21, R27 |
| ENF11 | S · NV | Disponibilité de service public, nombre d’utilisateurs simultanés et objectifs RPO/RTO ne peuvent être garantis sans environnement cible et essais d’exploitation. | Décision attendue au chapitre 18 |
| ENF12 | S · P | Avant une ouverture publique, mettre en place HTTPS, gestion des secrets, limites d’usage globales, monitoring, récupération de compte et revue de sécurité. | S25, S32 · Hors recette du socle |

### 13.3 Protection des imports

Les modèles acceptés sont statiques, non compressés au format pris en charge, avec textures PNG/JPEG intégrées. Les ressources distantes, chemins absolus ou échappant au package, dépendances ambiguës et archives corrompues sont refusés. Les contenus Draco ou Meshopt compressés, animations, skins, morphs, sparse accessors et extensions non autorisées ne sont pas acceptés. L’utilisation de meshoptimizer pour simplifier ne signifie pas que les entrées compressées Meshopt sont décodées.

Les contrôles client bornent et préparent le traitement ; le serveur inspecte de nouveau le GLB source et ses dérivés, leurs indices, valeurs finies, dimensions et images. Les noms des fichiers utilisateur ne déterminent pas les chemins de stockage. Vite refuse explicitement l’accès filesystem à `.env`, `.git`, `.local` et aux assets backend [S18–S20, S27].

### 13.4 Confidentialité et limites opérationnelles

Le dépôt confirme un contrôle d’accès, mais ne démontre pas chiffrement au repos, certification de sécurité, conformité réglementaire marocaine ou politique de conservation des données personnelles. Ces sujets nécessitent un cadrage d’exploitation distinct. Le document ne doit pas être présenté comme un audit juridique ou une attestation de conformité.

Les limites actuelles comprennent absence de MFA, de réinitialisation de mot de passe et d’invitation par courrier, absence de limitation globale des tentatives publiques et absence de garantie de suppression complète du compte. Les événements d’audit applicatifs ne constituent pas une journalisation exhaustive de toutes les lectures ou une preuve d’inviolabilité pour un administrateur de base.

## 14 Performance et gestion des assets

### 14.1 Séparation des trois dimensions du problème

La taille physique calibrée, la complexité du fichier source et le coût du rendu sont trois paramètres distincts. Un meuble de grandes dimensions peut avoir peu de triangles ; une petite plante peut être coûteuse. L’admission dans une pièce relève de la géométrie, l’acceptation d’un fichier relève de l’inspection et des quotas, et sa présence effective à l’écran relève du budget de rendu.

Les nouvelles sources sont conservées dans `original.glb`, accompagnées d’empreintes et statistiques serveur. Pour un dossier/ZIP, l’original conservé est le GLB emballé sans simplification, pas l’archive et chacun de ses noms de fichiers. Les anciens assets restent compatibles avec `model.glb`.

### 14.2 Traitement et budgets constatés

| Ressource | Valeur par défaut ou borne | Interprétation |
| --- | --- | --- |
| GLB original envoyé | 25 MiB | Limite configurée de fichier, distincte des bornes internes de complexité |
| Requête multipart | 105 MB dans la configuration Spring | Original, dérivés et vignette |
| Quota d’une organisation | 512 MiB | Inclut sources, dérivés, vignettes et archives conservées |
| Import serveur simultané | 2 | Sémaphore au niveau du service dans le processus |
| Assets importés | 200 par organisation | Archives incluses |
| Package local | 256 fichiers, 64 MiB décompressés | Contrôles de chemins, ratios et CRC |
| Worker | Durée maximale de 90 secondes | Annulable ; ne constitue pas une durée d’import garantie |
| Source inspectée | Jusqu’à 2 millions de triangles et 64 millions de pixels | Avec plafonds supplémentaires de primitives, sommets, attributs et profondeur |
| Représentation rendable | Jusqu’à 250 000 triangles et 16 777 216 pixels par modèle | Autres plafonds d’inspection également applicables |
| Scène mobilier | 100 instances, 24 modèles distincts, 2 millions de triangles | Contrôles serveur pour save/preview et admission de rendu côté client |
| Autres budgets de scène | 2 000 draw calls estimés, 64 millions de pixels uniques, 256 MiB estimés, 128 MiB de GLB uniques | Les estimations ne représentent pas la RAM totale du navigateur |
| Chargements client | 2 modèles simultanément | Cache de ressources partagé et isolé par organisation |

Les quotas d’organisation, les plafonds internes et les budgets de scène ont des finalités différentes et ne doivent pas être additionnés comme une unique capacité garantie. Le serveur contrôle aussi les objets non placés contenant du mobilier lors de l’admission de l’inventaire : un catalogue accepté ne garantit pas qu’une combinaison arbitraire sera sauvegardable.

Les variantes visent 250 000 triangles et 2 048 px en Quality, 150 000 et 1 024 px en Balanced, 50 000 et 512 px en Performance. Ce sont des cibles conditionnées par les protections de maillage et de bornes, pas des réductions assurées. Une différence de bornes dépassant la tolérance conservatrice de 1 % fait abandonner la simplification concernée.

### 14.3 Rendu adaptatif et conservation de l’état

Balanced est le mode par défaut. La distance et la taille visible influencent le détail ; les ombres et le DPR dépendent du mode. Les instances réutilisent géométries et textures de source ; les matériaux sont clonés lorsque l’état individuel le nécessite. Le cache évince les ressources inactives selon le nombre et une estimation mémoire, sans éliminer arbitrairement les ressources actives.

En dépassement de budget, le rendu choisit un mode plus léger puis peut mettre des instances en pause, avec un message. Scene Explorer reste utilisable pour les sélectionner. Cette pause ne supprime ni l’occupation, ni la masse, ni le proxy, ni les références enregistrées. Le serveur peut refuser une sauvegarde dépassant son budget d’inventaire même si le client a rendu une partie de la scène.

### 14.4 Résultats historiques à interpréter avec prudence

Le rapport de rotation du 31 octobre 2026 présente les mesures ci-dessous dans Chrome headless/SwiftShader, à 1 800 × 1 200, en mode Balanced, sur scènes réelles de mobilier. Chaque médiane de déplacement porte sur trois gestes de six événements et inclut le transport Playwright et les travaux de l’inspecteur [S31]. Ces mesures n’ont pas été rejouées pendant cette analyse.

| Instances | Modèles prêts en ms | Médiane du geste en ms | RAF médiane et p95 en ms |
| --- | --- | --- | --- |
| 10 | 3 922 | 594 | 6,1 et 12,0 |
| 25 | 3 607 | 778 | 6,1 et 12,2 |
| 50 | 3 711 | 983 | 6,3 et 18,2 |
| 100 | 4 511 | 1 555 | 12,2 et 18,4 |

RAF ne mesure pas directement des images GPU rendues et ces valeurs ne doivent pas être converties en promesse de FPS. Les scènes denses gardent une latence perceptible. Les temps de chargement dépendent également des caches et du matériel ; les mesures ne constituent pas une courbe de capacité générale.

Le rapport adaptatif constate, pour une plante réelle, une réduction de 75 % des pixels de textures en Performance, sans réduction de ses 176 226 triangles. Un test synthétique de sphère démontre séparément la simplification réelle d’un maillage dense ; cette sphère n’est pas du mobilier et ne figure pas au catalogue [S31].

## 15 Stratégie de vérification et recette

### 15.1 Séparer présence, exécution et acceptation

La recette doit réunir tests de domaine, tests d’API avec PostgreSQL, tests frontend et parcours réels dans le navigateur. Les tests unitaires ne démontrent pas à eux seuls la bonne interaction d’une poignée 3D ; une capture d’écran ne démontre pas l’isolation RLS. Le rapprochement de ces preuves rend l’évaluation crédible.

| Vérification | Résultat et origine | Portée et réserve |
| --- | --- | --- |
| Tests frontend | **127 tests réussis, 22 fichiers**, commande `npm.cmd test` exécutée pendant cette analyse | Géométrie, import, historique, rotation, plein écran, cache et contrats frontend ; pas tous les parcours navigateur |
| Backend | **142 tests, zéro échec, erreur ou saut**, 15 rapports XML Surefire présents, datés du 31 octobre 2026 | Résultats historiques lus ; pas une nouvelle exécution backend |
| Parcours navigateur | Rapports des jalons examinés, dont rotation et correction plein écran | Témoignages historiques ; aucune nouvelle session métier authentifiée revendiquée |
| Base et services pendant l’analyse | La sonde Docker n’a pas pu joindre le moteur local | La recette PostgreSQL et le redémarrage réel ne sont pas rejoués ici |
| Build frontend | **TypeScript et Vite réussis**, exécutés pendant cette analyse ; avertissement de bundle > 500 kB | Un build réussi ne certifie ni le déploiement ni la performance |

Les nombres des anciens jalons ne s’additionnent pas : il s’agit de versions successives des suites. Le total backend a été recalculé à partir des rapports présents. Les dossiers privés de résultats ne doivent pas être joints intégralement au mémoire s’ils contiennent des comptes ou sessions.

### 15.2 Jeux de recette proposés

Les cas ci-dessous constituent le protocole de recette du cahier des charges. Leurs résultats doivent être consignés à chaque campagne ; l’existence d’un script ne permet pas de les marquer automatiquement comme passés.

| Cas | Conditions et action | Résultat attendu et exigences couvertes |
| --- | --- | --- |
| R01 | Inscrire un compte neuf, se connecter, consulter la session, se déconnecter | Organisation privée créée ; session valide puis invalidée ; aucune donnée héritée attribuée implicitement. EF01 |
| R02 | Deux organisations A/B, adhésions différentes ; tenter lecture étrangère puis changer de contexte pendant une requête | 403 sans adhésion ou 404 pour ressource hors contexte autorisé ; aucun brouillon/cache A affiché en B. EF02, ENF01 |
| R03 | VIEWER tente save, import et optimisation ; ADMIN tente de gérer OWNER ; dernier OWNER tente sa désactivation ; mutation sans CSRF | Refus des opérations interdites ; propriétaire actif conservé ; événements administratifs consultables seulement par rôles autorisés. EF03–EF04, ENF02 |
| R04 | Créer et dupliquer un projet pour chaque scénario actif ; soumettre ROOM ; consulter le dashboard | Quatre scénarios utilisables, ROOM refusé, copie indépendante et compteurs issus des projets sauvegardés. EF05, EF07, EF40 |
| R05 | Charger une même version dans deux clients ; sauvegarder A puis B | Écriture A acceptée ; B reçoit 409 sans écraser A ; aucune fusion annoncée. EF06 |
| R06 | Créer un type de boîte, ajouter une quantité, éditer références et notes d’une instance, dupliquer projet et instance | Identités distinctes dans le projet ; siblings et catalogue inchangés ; référence effacée seulement pour la nouvelle copie individuelle. EF08–EF09 |
| R07 | Dessiner un L, éditer un sommet, sauver un modèle, créer une instance puis modifier/supprimer le modèle ; soumettre un contour croisé | Maillage et évidement réels ; snapshot d’instance inchangé ; contour invalide refusé ; versions vérifiées. EF10, EF22 |
| R08 | Sélectionner un maillage réel, déplacer par glissement et XYZ ; annuler par Échap et blur | Pose cohérente, orbite restaurée, glissement invalide rejeté ; saisie invalide visible et save bloqué. EF11–EF12, ENF07 |
| R09 | Déplacer en Top puis observer Split ; filtrer un niveau et cadrer une pile | Même UUID et pose dans les deux vues ; Y conservé ; filtre sans effet sur la géométrie enregistrée. EF13 |
| R10 | Déposer une carte sur sol libre puis dans une collision, avec grille et alignement | Une instance sur relâchement valide ; aucune sur dépôt invalide ; guides et unités cohérents. EF14–EF15 |
| R11 | Masquer une boîte support, rechercher une référence, afficher labels et hiérarchie | Objet toujours validé et compté ; labels non interactifs ; erreurs et support associés au bon UUID. EF16–EF17 |
| R12 | Réaliser un geste, undo/redo, copier/coller, sauvegarder puis undo ; changer d’organisation | Une entrée par geste ; nouveaux UUID et non-placés ; aucune restauration de version serveur ; historique purgé aux frontières. EF18–EF19 |
| R13 | Mesurer deux coordonnées connues, changer d’unité, activer X-Ray | Distance calculée dans le monde ; aucune écriture projet ; coordonnées cohérentes 2D/3D. EF20 |
| R14 | Entrer en plein écran depuis 3D/Top/Split, ouvrir un dialogue, modifier sans sauvegarder, sortir ; simuler refus API | Panneaux et commandes accessibles ; même brouillon/caméra/sélection ; repli complet et explicite. EF21, ENF08 |
| R15 | Dessiner une pièce concave, ajouter structures, Apply puis Undo, modifier et verrouiller un obstacle | Mise à jour synchronisée en une action ; pas de mouvement implicite d’inventaire ; contraintes et verrous préservés. EF23–EF24, EF26 |
| R16 | Comparer NO_PLACEMENT et VISUAL_ZONE ; faire chevaucher deux exclusions | Interdiction seulement pour la première ; union déduite une fois ; toute hauteur concernée par NO_PLACEMENT. EF25 |
| R17 | Ouvrir les dix modèles fournis et une source privée ; inspecter plusieurs instances | Modèles et textures réels, provenance disponible, instances indépendantes ; aucun faux cube en cas d’erreur. EF27 |
| R18 | Importer GLB, dossier et ZIP valides puis dépendance absente, URL distante, chemin dangereux et fichier corrompu | Sources supportées acceptées ; variantes dangereuses refusées avec message ; aucun accès distant arbitraire. EF28, ENF02 |
| R19 | Calibrer dimensions/proxy/masse ; modifier ensuite le catalogue | Contrôle d’enveloppe ; snapshot existant inchangé ; volume affiché comme proxy et masse comme configuration. EF29 |
| R20 | Tourner un vrai meuble à 37,5 degrés, puis près d’un mur ; undo, save/reopen, optimiser | Pivot stable, collision détectée, angle conservé et contrôlé ; pas de recherche automatique d’angles continus. EF30 |
| R21 | Comparer empreinte originale, télécharger sous droits autorisés, archiver, rouvrir un projet puis tester accès étranger | Octets préservés ; source archivée encore disponible aux références ; accès étranger refusé. EF31, ENF10 |
| R22 | Charger des scènes de 10/25/50/100 meubles, changer de mode, dépasser le budget, mesurer avec protocole | État persistant inchangé ; avertissement et admission bornée ; statistiques contextualisées, aucune promesse arbitraire de FPS. EF32, ENF06 |
| R23 | Contacts exacts, pénétration de 1 mm, objet flottant, fragile élevé, perte d’un support, dépassement de masse et objet verrouillé | Contacts acceptés, violations refusées au serveur ; unlock/save requis avant suppression verrouillée. EF33–EF34, ENF04 |
| R24 | Optimiser un inventaire mixte avec L verrouillé, cylindres, prisme et boîtes ; relancer à entrée égale et budgets réduits | Résultat valide et déterministe hors durée ; inventaire conservé ; non-placés expliqués et budgets signalés. EF35–EF36, EF38, ENF05–ENF06 |
| R25 | Prévisualiser depuis un brouillon invalide, annuler, relancer et accepter ; provoquer un 409 | Source conservée à l’annulation ; pas de métrique avant inventée ; acceptation uniquement après save réussi. EF37, EF39 |
| R26 | Sauvegarder puis recharger ; redémarrer le backend avant expiration de session | Snapshot et références identiques ; session JDBC réutilisable selon son échéance ; historique local non restauré. ENF03 |
| R27 | Exécuter sur base de test dédiée, inspecter rôles/RLS, restaurer un backup dans une base séparée avec ses assets | Tests isolés ; runtime non privilégié ; données et fichiers cohérents après restauration ; aucune réinitialisation applicative. ENF09–ENF10 |

### 15.3 Traçabilité vers les suites existantes

| Domaine et recettes | Tests et scripts représentatifs présents |
| --- | --- |
| Identité et isolation R01–R03, R27 | `SaasSecurityTest`, `session.test.ts`, `validate-saas.mjs`, SQL de provisioning |
| Projets et concurrence R04–R06 | `ProjectWorkflowTest`, `ObjectIdentityTest`, `api.test.ts`, `validate-browser.mjs`, `validate-identity.mjs` |
| Géométrie et formes R07, R23 | `GeometryTest`, `FootprintsTest`, `ShapeGeometryTest`, `ShapeApiTest`, `validate-shapes.mjs` |
| Studio R08–R13 | Tests `editing`, `snapping`, `history`, `placementModel`, `measurement`, `scene`, `labels`, `gestureFrame` ; `validate-editor-4c.mjs`, `validate-dragging.mjs` |
| Espaces R15–R16 | `CustomSpaceTest`, `spaces/model.test.ts`, `validate-spaces.mjs`, `benchmark-spaces.mjs` |
| Mobilier et imports R17–R22 | `FurnitureApiTest`, `FurnitureGeometryTest`, `BundledFurnitureTest`, tests `packageImport`, `processModel`, `performance` ; scripts furniture/gltf/adaptive |
| Rotation et plein écran R14, R20 | `RotationTest`, `rotation.test.ts`, `fullscreenSession.test.ts`, `validate-rotation.mjs`, `validate-fullscreen-workspace.mjs` |
| Optimisation et reprise R24–R26 | `PackingTest`, `MixedPackingTest`, `OptimizationApiTest`, `optimization.test.ts`, `validate-mixed-optimization.mjs`, `validate-optimization.mjs --reopen` |

### 15.4 Conditions d’acceptation du socle

Le socle est recevable si toutes les exigences M ont une preuve de recette positive sur la version remise, si les refus de sécurité et de géométrie sont démontrés, si une réouverture conserve réellement les données et si les limites sont annoncées dans la soutenance. Un incident de fuite interorganisation, de corruption de snapshot ou d’enregistrement d’une collision non conforme est bloquant.

Les exigences S doivent disposer soit d’une recette positive, soit d’une restriction explicitement acceptée par l’encadrant. Une dégradation de latence documentée peut être traitée comme limite ; elle ne doit pas être masquée par une métrique synthétique. Les fonctions P et les propriétés NV n’entrent pas dans les acquis défendus.

## 16 Installation et exploitation

### 16.1 Configuration locale confirmée

Le parcours documenté utilise Windows, Java 21 et Node à partir de 22.12 ; Docker Desktop avec conteneurs Linux fournit PostgreSQL 17 et les outils Maven de test. L’application Spring est lancée nativement depuis son JAR, et Vite depuis le frontend. Compose ne décrit pas un déploiement complet frontend/backend en production.

| Service | Adresse locale par défaut | Responsabilité |
| --- | --- | --- |
| Frontend Vite | `127.0.0.1:5173` | Client et proxy `/api` |
| Backend Spring | `127.0.0.1:8080` | API et livraison d’assets autorisés |
| PostgreSQL | `127.0.0.1:5432` | Base persistante dans un volume Docker |
| Base de test | `spacium_test` | Recette backend dédiée |
| Assets privés | `.local/assets/furniture` par défaut | Sources et dérivés à sauvegarder |

Les trois comptes opérateur, migration et runtime utilisent des secrets distincts. Le fichier d’environnement existant doit être préservé. Les commandes de provisioning prévues sont réexécutables avec les mêmes paramètres ; elles ne justifient pas de reconstruire ou d’effacer la base de travail.

### 16.2 Procédure reproductible de vérification

La configuration détaillée reste celle du README et de `compose.validation.yml`. Les commandes de référence suivantes sont documentées ; elles ne sont pas toutes exécutées pendant cette analyse.

```powershell
# Depuis frontend
npm.cmd ci
npm.cmd test
npm.cmd run build

# Depuis la racine, après préparation de la base de test et des rôles
docker compose -f docker-compose.yml -f compose.validation.yml run --rm maven

# Avec frontend et backend déjà disponibles
node scripts/validate-saas.mjs
node scripts/validate-mixed-optimization.mjs
node scripts/validate-spaces.mjs
node scripts/validate-editor-4c.mjs --drops --snap --history --top --tools --full
```

Les tests de mobilier, rotation et plein écran peuvent dépendre de fixtures privées issues de recettes précédentes. Leur préparation doit être contrôlée et leurs secrets exclus du mémoire. Les parcours `--reopen` exigent un redémarrage effectif du backend ; les lancer sans redémarrage ne démontrerait pas la même propriété.

### 16.3 Passage éventuel en production

Le profil production impose les cookies Secure et désactive Flyway au démarrage applicatif. Les migrations doivent alors être exécutées séparément et le processus applicatif ne recevoir que les identifiants runtime. L’environnement public nécessite un reverse proxy HTTPS, une gestion des secrets et des origines, des limites d’usage, une politique de sauvegarde/restauration, une supervision et une revue des dépendances.

Aucun pipeline CI/CD, SLA, hébergement cloud opérationnel, reprise automatisée ou validation de charge multiutilisateur n’est considéré comme acquis sur la seule présence de Docker Compose. Le fonctionnement local vérifié dans les rapports ne certifie pas un service public prêt à l’exploitation.

## 17 Organisation du travail et risques

### 17.1 Jalons et calendrier proposé

La roadmap mentionne le **31 janvier 2027** comme cible de livraison ; cette date appartient au dépôt et ne vaut pas validation du calendrier EMSI. Les jalons historiques M1 à M5.4 documentent une progression technique, mais les libellés anciens ne constituent pas à eux seuls un état de recette actuel.

| Phase | Situation ou livrable | Fenêtre proposée après validation du cahier des charges |
| --- | --- | --- |
| Cadrage | Validation du périmètre, acteurs, limites et critères | Semaine 1 |
| Consolidation des preuves | Réexécution contrôlée des tests et recettes M, correction des écarts documentaires | Semaines 2 et 3 |
| Qualité du périmètre étendu | Vérifications S, analyse des scènes denses, accessibilité ciblée | Semaines 4 et 5 |
| Exploitation de démonstration | Installation reproductible et restauration d’essai en environnement séparé | Semaine 6 |
| Mémoire et soutenance | Figures, démonstration équilibrée logistique/intérieur, analyse critique | Semaines 7 et 8 |
| Réserve | Corrections et répétition de soutenance | À positionner avant l’échéance académique confirmée |

Ce calendrier est une proposition de consolidation d’un produit existant, pas une reconstitution artificielle des heures de développement. Les charges, disponibilités de l’équipe et dates exactes doivent être confirmées ; aucun budget financier ou effort en jours-homme n’est inventé.

### 17.2 Registre des risques

L’évaluation qualitative suivante relève de l’analyse de projet. Elle n’est pas une fréquence de panne mesurée.

| Risque | Probabilité estimée et impact | Réponse et responsable proposé |
| --- | --- | --- |
| Présenter une roadmap ancienne comme état réel | Élevée ; crédibilité académique forte | Geler la version et relier chaque affirmation aux sources ; équipe documentation |
| Assimiler proxy ou volume restant à une faisabilité physique | Élevée ; erreur d’interprétation forte | Expliquer approximation, support simplifié et absence de trajectoire ; équipe domaine |
| Lenteur des scènes denses sur un poste de soutenance | Moyenne ; perturbation forte | Tester le poste, préparer une scène représentative et une scène limite ; équipe frontend |
| Changement concurrent écrasant ou supprimant un travail | Moyenne ; perte de données forte | Démontrer 409, documenter absence de fusion et limite de version à la suppression ; équipe backend |
| Sauvegarde de base sans fichiers 3D | Moyenne ; restauration incomplète forte | Sauvegarde appariée et test de restauration séparé ; opérateur |
| Ressources importées malformées ou trop coûteuses | Moyenne ; disponibilité et sécurité fortes | Bornes client/serveur, quotas et cas malveillants ; équipes assets et sécurité |
| Fuite d’état à un changement d’organisation | Faible à moyenne ; confidentialité critique | Recettes négatives, purge des états et RLS réelle ; équipe sécurité |
| Publication prématurée sans durcissement | Moyenne ; exposition critique | Maintenir démonstration locale jusqu’aux prérequis ENF12 ; responsable de déploiement |
| Dépendance aux fixtures privées historiques | Moyenne ; reproductibilité moyenne | Documenter préparation et isoler comptes de test ; équipe validation |
| Extension tardive vers BIM, physique ou IA | Moyenne ; dérive de périmètre forte | Reclasser hors socle et soumettre une modification de référence ; encadrant et équipe |

### 17.3 Gestion des changements

Toute modification de périmètre doit préciser le besoin, les exigences affectées, les données, les tests et les limites introduites. Une évolution de table organisationnelle doit prévoir clés tenant et FORCE RLS avant ouverture de son API. Une nouvelle famille géométrique exige ensemble cohérent DTO, domaine, rendu, collision, sauvegarde et optimisation ; une carte de navigation ne constitue pas une fonctionnalité.

La référence est mise à jour par version du document et révision du code. Les exigences supprimées conservent leur identifiant dans le journal d’évolution. Les critères de recette sont modifiés avant de déclarer la fonction acceptée.

## 18 Évolutions et décisions ouvertes

### 18.1 Backlog explicitement hors acquis

| ID | Statut | Évolution et distinction avec l’existant |
| --- | --- | --- |
| EV01 | P | Arrangements multiples et exécutions d’optimisation persistantes ; aujourd’hui un seul snapshot par projet |
| EV02 | P | Comparaisons et analyses appuyées sur ces exécutions ; les compteurs existants ne constituent pas cet historique |
| EV03 | P | Rapports et exports ; les entrées de navigation correspondantes restent indisponibles |
| EV04 | P | Invitations, récupération de compte, MFA et limitation générale d’usage avant exposition publique |
| EV05 | P | Audit d’accessibilité et campagne de performance sur matériel cible ; aucune conformité ou latence universelle acquise |
| EV06 | P | Sélection multiple et transformations de groupe ; le modèle courant reste individuel |
| EV07 | P | Ouvertures, trous et contraintes architecturales enrichies ; pas de promesse BIM ou réglementaire |
| EV08 | P | Stratégies dédiées entrepôt/rayonnage et scénarios ROOM/SHELF ; CUSTOM couvre déjà des usages spatiaux génériques |
| EV09 | P | Recherche continue d’angles et objectifs métier configurables ; le moteur courant conserve les angles édités |
| EV10 | P | Contrat API généré et protection versionnée de suppression de projet ; recommandations de consolidation issues de cette analyse |
| EV11 | NV | Capacité en utilisateurs simultanés, haute disponibilité, conformité réglementaire et RPO/RTO en production |

Les calculs de résistance, de stabilité et de trajectoire restent des domaines de recherche distincts. Ils nécessiteraient des données physiques et des critères de validation propres ; ils ne sont pas une simple option à activer dans le moteur existant.

### 18.2 Décisions attendues de l’encadrement

Avant approbation, compléter l’identité de l’équipe, la filière, le campus, l’année et les signataires ; confirmer la date de soutenance ; choisir le poste et les navigateurs cibles de recette ; définir si une ouverture publique est prévue ; et fixer le niveau de preuve exigé pour les exigences S. Pour une exploitation durable, décider également de la conservation des comptes, des quotas, de la sauvegarde et des objectifs de reprise.

Ces éléments ouverts n’empêchent pas la spécification technique du socle. Ils empêchent en revanche de présenter le document comme déjà approuvé ou le service comme assorti d’engagements d’exploitation inexistants.

## 19 Livrables et usage en soutenance

Le dossier de référence comprend ce cahier des charges, sa version de lecture imprimable, le registre des sources et l’état des vérifications. Le dossier logiciel à remettre selon les règles pédagogiques devrait inclure une révision reproductible des sources, les migrations, les instructions d’installation, les tests et une sélection de preuves expurgées de secrets.

Une démonstration équilibrée doit montrer un cas logistique et un cas d’espace personnalisé avec mobilier réel. Le premier rend visibles support, masse, inventaire et non-placés ; le second montre contour concave, structures, rotation et synchronisation Top/Split. Les deux doivent illustrer l’annulation d’un aperçu puis une sauvegarde et une réouverture réelles.

Le jury doit pouvoir distinguer la décision utilisateur du placement automatique, la géométrie occupée du maillage visible, la version serveur de l’historique local, et l’isolation des organisations de la simple présentation des écrans. Une scène limite et un refus de validation sont utiles pour défendre la rigueur du modèle.

## 20 Glossaire

| Terme | Définition utilisée |
| --- | --- |
| AABB | Boîte englobante alignée sur les axes ; filtre rapide, pas représentation exacte d’un objet concave |
| Agrégat | Ensemble cohérent enregistré comme unité ; ici le projet et son snapshot spatial |
| Asset | Ressource 3D et métadonnées associées, distinctes d’une instance placée |
| Brouillon | État local modifié, pas nécessairement valide ni enregistré |
| CSRF | Protection contre les requêtes de mutation forgées via une session de navigateur |
| Empreinte | Région occupée dans le plan X/Z |
| FORCE RLS | Application forcée des politiques de lignes PostgreSQL, avec compte runtime non privilégié |
| GLB et glTF | Formats de scène 3D ; GLB contient ici buffers et images dans un binaire autonome |
| Heuristique | Procédure de recherche pratique sans garantie d’optimum global |
| JSONB | Représentation JSON binaire de PostgreSQL, utilisée pour les snapshots |
| LOD | Niveau de détail du rendu ; ne change pas les dimensions ou collisions physiques configurées |
| Non placé | Objet conservé dans l’inventaire sans occupation ni masse chargée |
| Proxy | Géométrie simplifiée et calibrée utilisée pour les collisions du mobilier |
| RBAC | Contrôle des opérations par rôle |
| RLS | Contrôle d’accès aux lignes dans PostgreSQL |
| Snapshot | Copie des données de définition conservée dans un agrégat |
| Tenant | Organisation délimitant les données et les rôles |
| Version optimiste | Compteur permettant de rejeter une mise à jour fondée sur un état dépassé |
| Yaw | Rotation horizontale autour de l’axe vertical Y |

## 21 Références techniques et traçabilité des sources

Les références suivantes sont des sources internes du dépôt. Elles établissent la provenance des descriptions ; elles ne sont pas une bibliographie inventée de travaux externes. Les chemins et repères de ligne vérifiés figurent dans le registre lisible joint. Pour les bibliothèques et leurs licences, les métadonnées et déclarations du dépôt doivent être complétées par les vérifications institutionnelles requises avant publication.

| Réf. | Domaine et sources principales |
| --- | --- |
| S01 | **Projets et transactions**<br>[backend/src/main/java/com/spacium/project/api/ProjectDtos.java](../backend/src/main/java/com/spacium/project/api/ProjectDtos.java) · ligne 8<br>[backend/src/main/java/com/spacium/project/api/ProjectController.java](../backend/src/main/java/com/spacium/project/api/ProjectController.java) · ligne 11<br>[backend/src/main/java/com/spacium/project/application/ProjectService.java](../backend/src/main/java/com/spacium/project/application/ProjectService.java) · ligne 19<br>[backend/src/main/java/com/spacium/project/persistence/ProjectEntity.java](../backend/src/main/java/com/spacium/project/persistence/ProjectEntity.java) · ligne 8 |
| S02 | **Registre de scénarios**<br>[backend/src/main/java/com/spacium/scenario/ScenarioRegistry.java](../backend/src/main/java/com/spacium/scenario/ScenarioRegistry.java) · ligne 6 |
| S03 | **Contrat des objets et validation**<br>[backend/src/main/java/com/spacium/geometry/Geometry.java](../backend/src/main/java/com/spacium/geometry/Geometry.java) · ligne 8 |
| S04 | **Géométrie source et empreintes**<br>[backend/src/main/java/com/spacium/geometry/ShapeGeometry.java](../backend/src/main/java/com/spacium/geometry/ShapeGeometry.java) · ligne 9<br>[backend/src/main/java/com/spacium/geometry/Footprints.java](../backend/src/main/java/com/spacium/geometry/Footprints.java) · ligne 8<br>[frontend/src/shapes/geometry.ts](../frontend/src/shapes/geometry.ts) · ligne 7<br>[frontend/src/shapes/footprints.ts](../frontend/src/shapes/footprints.ts) · ligne 6 |
| S05 | **Géométrie des espaces**<br>[backend/src/main/java/com/spacium/geometry/SpaceGeometry.java](../backend/src/main/java/com/spacium/geometry/SpaceGeometry.java) · ligne 10<br>[frontend/src/spaces/model.ts](../frontend/src/spaces/model.ts) · ligne 7 |
| S06 | **Heuristique et candidats**<br>[backend/src/main/java/com/spacium/optimization/domain/ExtremePointPacker.java](../backend/src/main/java/com/spacium/optimization/domain/ExtremePointPacker.java) · ligne 12<br>[backend/src/main/java/com/spacium/optimization/domain/ShapeCandidates.java](../backend/src/main/java/com/spacium/optimization/domain/ShapeCandidates.java) · ligne 1 |
| S07 | **Endpoint de prévisualisation**<br>[backend/src/main/java/com/spacium/optimization/api/OptimizationController.java](../backend/src/main/java/com/spacium/optimization/api/OptimizationController.java) · ligne 17 |
| S08 | **Contrat et contrôle des solutions**<br>[backend/src/main/java/com/spacium/optimization/domain/PackingModel.java](../backend/src/main/java/com/spacium/optimization/domain/PackingModel.java) · ligne 7<br>[backend/src/main/java/com/spacium/optimization/domain/SolutionValidator.java](../backend/src/main/java/com/spacium/optimization/domain/SolutionValidator.java) · ligne 9 |
| S09 | **Interactions et vues du Studio**<br>[frontend/src/studio/Studio.tsx](../frontend/src/studio/Studio.tsx) · ligne 36<br>[frontend/src/studio/Viewport.tsx](../frontend/src/studio/Viewport.tsx) · ligne 83<br>[frontend/src/studio/TopView.tsx](../frontend/src/studio/TopView.tsx) · ligne 20<br>[frontend/src/studio/snapping.ts](../frontend/src/studio/snapping.ts) · ligne 7<br>[frontend/src/studio/measurement.ts](../frontend/src/studio/measurement.ts) · ligne 4<br>[frontend/src/studio/useDirectDrag.ts](../frontend/src/studio/useDirectDrag.ts) · ligne 13<br>[frontend/src/studio/CatalogDrop.tsx](../frontend/src/studio/CatalogDrop.tsx) · ligne 15<br>[frontend/src/studio/placementModel.ts](../frontend/src/studio/placementModel.ts) · ligne 7 |
| S10 | **Brouillon et historique**<br>[frontend/src/store.ts](../frontend/src/store.ts) · ligne 23<br>[frontend/src/studio/EditorShortcuts.tsx](../frontend/src/studio/EditorShortcuts.tsx) · ligne 7<br>[frontend/src/studio/gestureFrame.ts](../frontend/src/studio/gestureFrame.ts) · ligne 2<br>[frontend/src/studio/interaction.ts](../frontend/src/studio/interaction.ts) · ligne 3 |
| S11 | **Identité et inspection**<br>[frontend/src/studio/SceneExplorer.tsx](../frontend/src/studio/SceneExplorer.tsx) · ligne 7<br>[frontend/src/studio/BoxInspector.tsx](../frontend/src/studio/BoxInspector.tsx) · ligne 12<br>[frontend/src/studio/ObjectLabels.tsx](../frontend/src/studio/ObjectLabels.tsx) · ligne 9<br>[frontend/src/studio/labels.ts](../frontend/src/studio/labels.ts) · ligne 4<br>[frontend/src/studio/scene.ts](../frontend/src/studio/scene.ts) · ligne 6 |
| S12 | **Construction des espaces**<br>[frontend/src/spaces/SpaceBuilder.tsx](../frontend/src/spaces/SpaceBuilder.tsx) · ligne 7<br>[frontend/src/spaces/StudioSpace.tsx](../frontend/src/spaces/StudioSpace.tsx) · ligne 7<br>[frontend/src/spaces/SpaceScene.tsx](../frontend/src/spaces/SpaceScene.tsx) · ligne 21<br>[docs/spaces.md](spaces.md) · ligne 1 |
| S13 | **Modèles de formes et dessin**<br>[backend/src/main/java/com/spacium/shapes/ShapeTemplates.java](../backend/src/main/java/com/spacium/shapes/ShapeTemplates.java) · ligne 18<br>[backend/src/main/java/com/spacium/shapes/ShapeController.java](../backend/src/main/java/com/spacium/shapes/ShapeController.java) · ligne 7<br>[frontend/src/shapes/ShapeStudio.tsx](../frontend/src/shapes/ShapeStudio.tsx) · ligne 31<br>[frontend/src/shapes/Sketcher.tsx](../frontend/src/shapes/Sketcher.tsx) · ligne 7<br>[frontend/src/shapes/mesh.ts](../frontend/src/shapes/mesh.ts) · ligne 5 |
| S14 | **Aperçu et métriques frontend**<br>[frontend/src/studio/useOptimizationPreview.ts](../frontend/src/studio/useOptimizationPreview.ts) · ligne 9<br>[frontend/src/studio/OptimizationPanel.tsx](../frontend/src/studio/OptimizationPanel.tsx) · ligne 6<br>[frontend/src/optimization.ts](../frontend/src/optimization.ts) · ligne 7 |
| S15 | **Rotation autour de Y**<br>[frontend/src/studio/rotation.ts](../frontend/src/studio/rotation.ts) · ligne 2<br>[frontend/src/studio/RotationGizmo.tsx](../frontend/src/studio/RotationGizmo.tsx) · ligne 13<br>[frontend/src/studio/OrientationControls.tsx](../frontend/src/studio/OrientationControls.tsx) · ligne 6<br>[docs/furniture-rotation.md](furniture-rotation.md) · ligne 1 |
| S16 | **Plein écran de l’atelier**<br>[frontend/src/studio/useStudioImmersion.ts](../frontend/src/studio/useStudioImmersion.ts) · ligne 8<br>[frontend/src/studio/fullscreenSession.ts](../frontend/src/studio/fullscreenSession.ts) · ligne 5<br>[frontend/src/studio/fullscreen.css](../frontend/src/studio/fullscreen.css) · ligne 1<br>[docs/fullscreen-studio.md](fullscreen-studio.md) · ligne 1 |
| S17 | **Contrats et stockage du mobilier**<br>[backend/src/main/java/com/spacium/furniture/Furniture.java](../backend/src/main/java/com/spacium/furniture/Furniture.java) · ligne 6<br>[backend/src/main/java/com/spacium/furniture/FurnitureAssets.java](../backend/src/main/java/com/spacium/furniture/FurnitureAssets.java) · ligne 24<br>[backend/src/main/java/com/spacium/furniture/FurnitureController.java](../backend/src/main/java/com/spacium/furniture/FurnitureController.java) · ligne 9<br>[frontend/src/furniture/CalibrationFields.tsx](../frontend/src/furniture/CalibrationFields.tsx) · ligne 6<br>[frontend/src/furniture/model.ts](../frontend/src/furniture/model.ts) · ligne 8 |
| S18 | **Import et inspection binaire**<br>[backend/src/main/java/com/spacium/furniture/GlbInspector.java](../backend/src/main/java/com/spacium/furniture/GlbInspector.java) · ligne 11<br>[frontend/src/furniture/ImportFurniture.tsx](../frontend/src/furniture/ImportFurniture.tsx) · ligne 11<br>[frontend/src/furniture/glb.ts](../frontend/src/furniture/glb.ts) · ligne 2 |
| S19 | **Packaging glTF et ZIP**<br>[frontend/src/furniture/packageImport.ts](../frontend/src/furniture/packageImport.ts) · ligne 4<br>[frontend/src/furniture/asset.worker.ts](../frontend/src/furniture/asset.worker.ts) · ligne 1<br>[docs/gltf-import.md](gltf-import.md) · ligne 1 |
| S20 | **Sources et rendu adaptatif**<br>[frontend/src/furniture/processModel.ts](../frontend/src/furniture/processModel.ts) · ligne 1<br>[frontend/src/furniture/processing.ts](../frontend/src/furniture/processing.ts) · ligne 3<br>[frontend/src/furniture/FurnitureVisual.tsx](../frontend/src/furniture/FurnitureVisual.tsx) · ligne 13<br>[frontend/src/furniture/SceneBudget.tsx](../frontend/src/furniture/SceneBudget.tsx) · ligne 8<br>[frontend/src/furniture/cache.ts](../frontend/src/furniture/cache.ts) · ligne 10<br>[frontend/src/furniture/performance.ts](../frontend/src/furniture/performance.ts) · ligne 5<br>[backend/assets/bundled/manifest.json](../backend/assets/bundled/manifest.json) · ligne 1<br>[docs/adaptive-furniture.md](adaptive-furniture.md) · ligne 1 |
| S21 | **Identité et administration**<br>[backend/src/main/java/com/spacium/identity/IdentityService.java](../backend/src/main/java/com/spacium/identity/IdentityService.java) · ligne 14<br>[backend/src/main/java/com/spacium/identity/AuthController.java](../backend/src/main/java/com/spacium/identity/AuthController.java) · ligne 17<br>[backend/src/main/java/com/spacium/identity/OrganizationController.java](../backend/src/main/java/com/spacium/identity/OrganizationController.java) · ligne 12 |
| S22 | **Session et échanges du client**<br>[frontend/src/auth.tsx](../frontend/src/auth.tsx) · ligne 11<br>[frontend/src/session.ts](../frontend/src/session.ts) · ligne 5<br>[frontend/src/http.ts](../frontend/src/http.ts) · ligne 3<br>[frontend/src/api.ts](../frontend/src/api.ts) · ligne 6 |
| S23 | **Sécurité et contexte transactionnel**<br>[backend/src/main/java/com/spacium/security/SecurityConfiguration.java](../backend/src/main/java/com/spacium/security/SecurityConfiguration.java) · ligne 23<br>[backend/src/main/java/com/spacium/security/RuntimeDatabaseGuard.java](../backend/src/main/java/com/spacium/security/RuntimeDatabaseGuard.java) · ligne 7<br>[backend/src/main/java/com/spacium/tenant/TenantFilter.java](../backend/src/main/java/com/spacium/tenant/TenantFilter.java) · ligne 12<br>[backend/src/main/java/com/spacium/tenant/TenantTransactionManager.java](../backend/src/main/java/com/spacium/tenant/TenantTransactionManager.java) · ligne 9<br>[backend/src/main/java/com/spacium/tenant/TenantContext.java](../backend/src/main/java/com/spacium/tenant/TenantContext.java) · ligne 6 |
| S24 | **Schéma et politiques PostgreSQL**<br>[backend/src/main/resources/db/migration/V1__foundation.sql](../backend/src/main/resources/db/migration/V1__foundation.sql) · ligne 1<br>[backend/src/main/resources/db/migration/V3__identity_and_legacy_ownership.sql](../backend/src/main/resources/db/migration/V3__identity_and_legacy_ownership.sql) · ligne 1<br>[backend/src/main/resources/db/migration/V4__force_tenant_row_security.sql](../backend/src/main/resources/db/migration/V4__force_tenant_row_security.sql) · ligne 1<br>[backend/src/main/resources/db/migration/V5__membership_aware_rls.sql](../backend/src/main/resources/db/migration/V5__membership_aware_rls.sql) · ligne 1<br>[backend/src/main/resources/db/migration/V6__identity_column_privileges.sql](../backend/src/main/resources/db/migration/V6__identity_column_privileges.sql) · ligne 1<br>[backend/src/main/resources/db/migration/V7__shape_templates.sql](../backend/src/main/resources/db/migration/V7__shape_templates.sql) · ligne 1<br>[backend/src/main/resources/db/migration/V8__custom_space_scenario.sql](../backend/src/main/resources/db/migration/V8__custom_space_scenario.sql) · ligne 1<br>[backend/src/main/resources/db/migration/V9__furniture_assets.sql](../backend/src/main/resources/db/migration/V9__furniture_assets.sql) · ligne 1 |
| S25 | **Dépendances backend et exploitation**<br>[backend/pom.xml](../backend/pom.xml) · ligne 1<br>[backend/src/main/resources/application.yml](../backend/src/main/resources/application.yml) · ligne 1<br>[backend/src/main/resources/application-production.yml](../backend/src/main/resources/application-production.yml) · ligne 1<br>[docker-compose.yml](../docker-compose.yml) · ligne 1<br>[compose.validation.yml](../compose.validation.yml) · ligne 1<br>[scripts/db/provision-roles.sql](../scripts/db/provision-roles.sql) · ligne 1 |
| S26 | **Bibliothèque simple**<br>[backend/src/main/java/com/spacium/library/LibraryController.java](../backend/src/main/java/com/spacium/library/LibraryController.java) · ligne 23<br>[frontend/src/pages/Library.tsx](../frontend/src/pages/Library.tsx) · ligne 9 |
| S27 | **Dépendances et construction frontend**<br>[frontend/package.json](../frontend/package.json) · ligne 6<br>[frontend/package-lock.json](../frontend/package-lock.json) · ligne 1<br>[frontend/vite.config.ts](../frontend/vite.config.ts) · ligne 1 |
| S28 | **Navigation et tableau de bord**<br>[frontend/src/App.tsx](../frontend/src/App.tsx) · ligne 8<br>[frontend/src/main.tsx](../frontend/src/main.tsx) · ligne 1<br>[frontend/src/pages/Dashboard.tsx](../frontend/src/pages/Dashboard.tsx) · ligne 6<br>[frontend/src/pages/Projects.tsx](../frontend/src/pages/Projects.tsx) · ligne 12 |
| S29 | **Tests de sécurité et de workflow**<br>[backend/src/test/java/com/spacium/SaasSecurityTest.java](../backend/src/test/java/com/spacium/SaasSecurityTest.java) · ligne 1<br>[backend/src/test/java/com/spacium/ProjectWorkflowTest.java](../backend/src/test/java/com/spacium/ProjectWorkflowTest.java) · ligne 1<br>[backend/src/test/java/com/spacium/FurnitureApiTest.java](../backend/src/test/java/com/spacium/FurnitureApiTest.java) · ligne 1<br>[backend/src/test/resources/application-test.yml](../backend/src/test/resources/application-test.yml) · ligne 1<br>[scripts/validate-saas.mjs](../scripts/validate-saas.mjs) · ligne 1 |
| S30 | **Tests géométriques et heuristiques**<br>[backend/src/test/java/com/spacium/optimization/PackingTest.java](../backend/src/test/java/com/spacium/optimization/PackingTest.java) · ligne 1<br>[backend/src/test/java/com/spacium/optimization/MixedPackingTest.java](../backend/src/test/java/com/spacium/optimization/MixedPackingTest.java) · ligne 1<br>[backend/src/test/java/com/spacium/geometry/RotationTest.java](../backend/src/test/java/com/spacium/geometry/RotationTest.java) · ligne 1<br>[backend/src/test/java/com/spacium/geometry/CustomSpaceTest.java](../backend/src/test/java/com/spacium/geometry/CustomSpaceTest.java) · ligne 1<br>[scripts/validate-mixed-optimization.mjs](../scripts/validate-mixed-optimization.mjs) · ligne 1 |
| S31 | **Rapports historiques de vérification**<br>[docs/verification-fullscreen-correction.md](verification-fullscreen-correction.md) · ligne 1<br>[docs/verification-milestone-53.md](verification-milestone-53.md) · ligne 1<br>[docs/verification-adaptive-furniture.md](verification-adaptive-furniture.md) · ligne 1<br>[docs/verification-milestone-4b2.md](verification-milestone-4b2.md) · ligne 1<br>[docs/verification-milestone-5.md](verification-milestone-5.md) · ligne 1<br>[docs/verification-milestone-4c.md](verification-milestone-4c.md) · ligne 1 |
| S32 | **Cadrage et documentation générale**<br>[README.md](../README.md) · ligne 1<br>[docs/architecture.md](architecture.md) · ligne 1<br>[docs/security.md](security.md) · ligne 1<br>[docs/api.md](api.md) · ligne 1<br>[docs/roadmap.md](roadmap.md) · ligne 1 |

## 22 Visa de validation académique

| Responsable | Nom et qualité | Date | Avis ou signature |
| --- | --- | --- | --- |
| Représentant de l’équipe projet | À renseigner | À renseigner | À renseigner |
| Encadrant pédagogique | À renseigner | À renseigner | À renseigner |
| Responsable de filière si requis | À renseigner | À renseigner | À renseigner |

L’approbation porte sur le périmètre, les exigences, leurs limites et le protocole d’acceptation de cette version. La recette finale reste un acte distinct, appuyé sur des résultats datés et sur la version du logiciel effectivement remise.
