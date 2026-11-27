"""Version courte destinée à la séance d'encadrement du PFA."""
import sys
from pathlib import Path
sys.path.insert(0, 'C:/tmp/spacium-doc-tools')
from docx import Document
from docx.shared import Cm, Pt, RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

OUT = Path(__file__).resolve().parent
d = Document()
s = d.sections[0]
s.page_width, s.page_height = Cm(21), Cm(29.7)
s.top_margin, s.bottom_margin = Cm(2.1), Cm(1.9)
s.left_margin = s.right_margin = Cm(2.2)
for name in ['Normal', 'Title', 'Subtitle', 'Heading 1', 'Heading 2']:
    st = d.styles[name]
    st.font.name = 'Calibri'
    st.font.color.rgb = RGBColor(0, 0, 0)
normal = d.styles['Normal']
normal.font.size = Pt(11)
normal.paragraph_format.space_after = Pt(8)
normal.paragraph_format.line_spacing = 1.12
for name, size in [('Title', 25), ('Heading 1', 18), ('Heading 2', 12)]:
    d.styles[name].font.size = Pt(size)
    d.styles[name].paragraph_format.space_after = Pt(10)
    d.styles[name].paragraph_format.space_before = Pt(9)
footer = s.footer.paragraphs[0]
footer.alignment = 2
footer.add_run('SPACIUM  •  PFA DDSI  |  ')
field = OxmlElement('w:fldSimple'); field.set(qn('w:instr'), 'PAGE'); footer._p.append(field)
for r in footer.runs: r.font.size = Pt(9)
source = []
def p(t):
    d.add_paragraph(t); source.append(t+'\n')
def h(t, level=2):
    d.add_heading(t, level); source.append('#'*(level+1)+' '+t+'\n')
def page(t):
    d.add_page_break(); h(t, 1)
def table(headers, rows, widths):
    t=d.add_table(rows=1, cols=len(headers)); t.autofit=False
    for c, text, w in zip(t.rows[0].cells, headers, widths):
        c.width=Cm(w); c.text=text
        pr=c._tc.get_or_add_tcPr(); fill=OxmlElement('w:shd'); fill.set(qn('w:fill'),'E8EDF2'); pr.append(fill)
        for r in c.paragraphs[0].runs: r.bold=True
    for row in rows:
        for c, text, w in zip(t.add_row().cells, row, widths): c.width=Cm(w); c.text=text
    for row in t.rows:
        trpr=row._tr.get_or_add_trPr(); trpr.append(OxmlElement('w:cantSplit'))
        for c in row.cells:
            pr=c._tc.get_or_add_tcPr(); borders=OxmlElement('w:tcBorders')
            for edge in ['top','left','bottom','right']:
                el=OxmlElement('w:'+edge); el.set(qn('w:val'),'single'); el.set(qn('w:sz'),'4'); el.set(qn('w:color'),'D9D9D9'); borders.append(el)
            pr.append(borders)
            for pp in c.paragraphs:
                pp.paragraph_format.space_after=Pt(5); pp.paragraph_format.space_before=Pt(5)
                for r in pp.runs:r.font.size=Pt(10)
    source.append('| '+' | '.join(headers)+' |\n'+'| '+' | '.join(['---']*len(headers))+' |\n')
    source.extend('| '+' | '.join(row)+' |\n' for row in rows)

d.add_paragraph('SPACIUM', 'Title')
d.add_paragraph('Cahier des charges préliminaire', 'Subtitle')
p('Application web de planification et d’aide au placement dans un espace en trois dimensions')
h('Cadre académique')
p('Projet de Fin d’Année réalisé en binôme\n5e année — Développement Digital et Systèmes d’Information\nÉcole Marocaine des Sciences de l’Ingénieur')
p('Réalisé par : [Nom et prénom du membre 1] et [Nom et prénom du membre 2]\nEncadrante pédagogique : [Nom et prénom]\nAnnée universitaire : [À compléter]')
h('Objet du document')
p('Nous proposons SPACIUM comme outil permettant de représenter un espace, d’y placer des objets et d’examiner une proposition automatique de disposition. Ce cahier des charges présente le besoin, le périmètre fonctionnel et la démarche de réalisation à discuter avec notre encadrante.')
p('Le PFA s’appuie sur un prototype existant. Notre priorité est de consolider un parcours complet et démontrable, depuis la définition de l’espace jusqu’à la sauvegarde d’un placement validé.')
h('Repères de lecture')
p('2  Contexte et problématique\n3  Solution et périmètre\n4  Fonctionnalités attendues\n5  Démarche technique\n6  Organisation et planning\n7  Validation et livrables')
p('Version préliminaire du 9 novembre 2026')

page('1 Contexte et problématique')
h('Le besoin auquel répond le projet')
p('Préparer le chargement d’un camion ou d’un conteneur, organiser des objets sur une palette ou étudier l’aménagement d’une pièce demande de tenir compte des dimensions disponibles et des contraintes de placement. Une liste d’objets et un plan statique rendent difficile l’évaluation de leur disposition dans les trois dimensions.')
p('Une disposition peut sembler acceptable à l’écran tout en comportant des chevauchements, un dépassement de l’espace disponible ou une charge excessive. Les modifications successives imposent aussi de vérifier que les objets déjà placés restent compatibles avec la nouvelle organisation.')
h('Problématique du PFA')
p('Comment concevoir une application web permettant de définir un espace, d’y manipuler des objets en 3D et de proposer un placement respectant des contraintes explicites, tout en laissant la décision finale à l’utilisateur ?')
h('Utilisateurs visés')
p('Les utilisateurs visés sont les personnes qui préparent un chargement ou un aménagement : opérateur logistique, responsable d’espace ou utilisateur souhaitant étudier une disposition de mobilier. Ces profils constituent des cibles de conception ; leur besoin devra être précisé par des échanges et des essais utilisateurs.')
p('Un responsable d’organisation gère les accès. Un utilisateur autorisé crée et modifie les projets. Un lecteur consulte les dispositions sauvegardées. Ces niveaux d’accès permettent de partager un espace de travail sans autoriser toutes les modifications à tous les membres.')
h('Objectifs et intérêt pédagogique')
p('SPACIUM doit rendre les volumes et les positions compréhensibles, signaler les placements incompatibles et fournir une proposition automatique que l’utilisateur peut accepter ou annuler. Le bénéfice recherché est une préparation plus lisible et mieux contrôlée ; aucun gain chiffré de temps ou de remplissage n’est présumé.')
p('Sur le plan académique, le projet mobilise la conception d’une application complète, la modélisation géométrique, la visualisation interactive, la persistance des données et la gestion des droits. L’évaluation portera sur la cohérence de leur intégration et sur les résultats observés dans des scénarios reproductibles.')

page('2 Solution proposée et périmètre')
h('Présentation de SPACIUM')
p('SPACIUM est une application web de planification spatiale. L’utilisateur crée un projet, choisit ou dessine son espace, ajoute des objets depuis des bibliothèques et ajuste leur position dans un studio proposant une vue 3D et une vue de dessus. Il peut ensuite demander une proposition de placement et sauvegarder la disposition retenue.')
p('Les cas logistiques et l’aménagement de pièces partagent le même éditeur et les mêmes contrôles géométriques. Pour maîtriser le périmètre du PFA, nous proposons un scénario logistique comme démonstration principale et un espace personnalisé avec mobilier comme démonstration complémentaire.')
h('Socle déjà présent dans le prototype')
table(['Domaine', 'Éléments disponibles dans le code'],[
('Espaces et projets', 'Camion, palette, conteneur et espace personnalisé ; création, modification, duplication et réouverture des projets.'),
('Édition spatiale', 'Vues 3D et de dessus, déplacement, orientation, mesures, inspection et annulation des modifications.'),
('Catalogues', 'Objets réutilisables, formes paramétriques et mobilier ; import encadré de modèles GLB ou glTF.'),
('Aide au placement', 'Proposition automatique, contrôles géométriques, aperçu, annulation et acceptation explicite.'),
('Accès et stockage', 'Comptes, organisations, rôles et sauvegarde en base de données.')],[3.2,13.4])
h('Priorité de la version PFA')
p('La version à présenter doit assurer un parcours fiable de bout en bout : ouvrir une session, préparer un projet, placer des objets, comprendre les erreurs, examiner une proposition et retrouver la disposition après réouverture. La présence d’une fonction dans le prototype ne remplace pas sa validation dans la version finale.')
h('Limites et évolutions')
p('Un seul arrangement est sauvegardé par projet. L’historique de variantes, les rapports et les exports restent des évolutions possibles, à retenir seulement après stabilisation du socle. Le calcul ne garantit pas un optimum global et ne constitue pas une étude de stabilité physique, de résistance des matériaux ou de répartition des charges par essieu.')

page('3 Fonctionnalités attendues')
h('Parcours principal')
p('L’utilisateur se connecte et sélectionne son organisation. Il crée un projet, règle les dimensions et la charge maximale, puis ajoute les objets à disposer. Il ajuste leur placement ou lance le calcul automatique. Il consulte les erreurs et les indicateurs, accepte la proposition si elle convient, puis sauvegarde et rouvre le projet.')
table(['Fonction', 'Comportement attendu'],[
('Gérer les projets', 'Créer, consulter, modifier, dupliquer et supprimer un projet selon les droits du membre.'),
('Définir un espace', 'Choisir un volume logistique ou un contour personnalisé ; définir dimensions, obstacles et zones interdites au placement.'),
('Préparer les objets', 'Utiliser une bibliothèque ; préciser dimensions, poids, quantité et contraintes ; identifier individuellement les instances.'),
('Manipuler la disposition', 'Sélectionner, déplacer et orienter les objets ; examiner les vues 2D et 3D ; mesurer et annuler ou rétablir des actions.'),
('Contrôler le placement', 'Signaler collisions, sorties de l’espace, charge excessive et contraintes de support applicables.'),
('Proposer un arrangement', 'Calculer un placement, conserver les objets non placés dans l’inventaire et présenter les résultats avant toute acceptation.'),
('Sauvegarder et partager', 'Enregistrer la disposition validée, la retrouver et appliquer les droits propres à chaque organisation.')],[3.5,13.1])
h('Règles métier essentielles')
p('Les objets placés doivent rester dans l’espace autorisé, sans chevauchement ni dépassement de charge. Les positions verrouillées sont conservées lors du calcul. Les règles de support et de fragilité limitent l’empilement ; les formes personnalisées et le mobilier restent soumis à leurs contraintes propres.')
p('Le modèle visuel du mobilier est distinct du volume simplifié utilisé pour les collisions. La fidélité visuelle ne doit donc pas être interprétée comme un contrôle physique exact. Les objets non placés restent visibles dans l’inventaire et ne sont pas comptés dans la charge effectivement placée.')
p('Le lancement du calcul ne remplace pas immédiatement le travail de l’utilisateur. L’annulation conserve la disposition précédente ; l’acceptation déclenche une sauvegarde contrôlée. Un lecteur ne peut pas modifier le projet ni lancer une optimisation.')

page('4 Démarche technique et faisabilité')
h('Architecture envisagée')
p('Nous retenons l’architecture déjà utilisée par le prototype : une interface web communique avec un serveur applicatif, qui applique les règles métier et accède à la base de données. Cette organisation limite la complexité d’exploitation pour un binôme tout en séparant les responsabilités.')
table(['Composant', 'Technologies et rôle'],[
('Interface web', 'React et TypeScript pour les écrans et les interactions ; Three.js avec React Three Fiber pour la scène 3D.'),
('Serveur applicatif', 'Java 21 et Spring Boot pour les services REST, la validation des placements et la gestion des accès.'),
('Stockage', 'PostgreSQL pour les comptes, organisations, projets et bibliothèques ; stockage des fichiers de mobilier côté serveur.'),
('Environnement', 'Docker pour les services nécessaires au développement ; outils de test du frontend, du backend et des parcours navigateur.')],[3.5,13.1])
h('Principe de la proposition automatique')
p('Le moteur utilise une heuristique déterministe : il explore un ensemble limité de positions et d’orientations candidates, puis retient des placements compatibles avec les contraintes. Une vérification du résultat contrôle sa validité avant de le proposer à l’utilisateur. Il s’agit d’une aide à la décision dont les résultats devront être mesurés sur les scénarios retenus.')
p('Les indicateurs utiles sont le nombre d’objets placés, les objets restants, le volume occupé, le poids placé et le temps de calcul. Un échec de placement ne prouve pas qu’aucune disposition n’existe. Nous présenterons cette limite pendant la démonstration.')
h('Exigences de qualité')
p('Les unités doivent être explicites, les erreurs compréhensibles et les données conservées après réouverture. Le serveur vérifie les modifications avant enregistrement. Les organisations disposent de données séparées et les rôles limitent les opérations autorisées. Une modification concurrente doit être signalée plutôt qu’écrasée silencieusement.')
h('Conditions de faisabilité')
p('Le prototype, les tests existants et la documentation offrent une base concrète. Nous privilégions la consolidation de ce socle plutôt que l’ajout de nombreux modules. La démonstration sera préparée sur un environnement local maîtrisé. Une mise en ligne publique nécessiterait un travail supplémentaire de sécurisation et d’exploitation.')

page('5 Organisation et planning prévisionnel')
h('Travail en binôme')
p('Nous proposons une responsabilité principale par domaine, avec relecture et intégration communes. Le membre 1 suit principalement l’interface, l’éditeur et les parcours utilisateurs. Le membre 2 suit principalement les services, la persistance, les règles géométriques et le calcul. Les choix de conception, les tests de bout en bout, la rédaction et la préparation de la soutenance sont partagés.')
p('Cette répartition reste à ajuster selon les compétences et la disponibilité de chacun. Chaque membre doit pouvoir expliquer l’architecture globale et reproduire la démonstration. Le suivi repose sur une liste de tâches priorisées, des versions identifiables et un point régulier en binôme.')
h('Jalons proposés')
p('Le calendrier ci-dessous constitue une proposition de travail. Il reprend l’échéance cible du 31 janvier 2027 figurant dans la feuille de route du projet et reste à confirmer avec l’encadrante.')
table(['Période', 'Travaux prioritaires', 'Résultat attendu'],[
('Novembre 2026', 'Valider le besoin, le périmètre et les deux scénarios ; examiner le prototype et les anomalies.', 'Périmètre validé et liste de corrections priorisées.'),
('Décembre 2026', 'Consolider le parcours principal, les contrôles, la sauvegarde et les droits ; intégrer les corrections.', 'Version intégrée utilisable sur les scénarios retenus.'),
('Début janvier 2027', 'Exécuter les essais fonctionnels, vérifier la réouverture et mesurer les limites de calcul et d’affichage.', 'Résultats de validation et limites documentées.'),
('Fin janvier 2027', 'Stabiliser la version, finaliser les livrables et répéter la démonstration.', 'Version de présentation et supports de soutenance.')],[3.0,8.2,5.4])
h('Maîtrise du périmètre')
p('À chaque jalon, nous vérifions un parcours observable plutôt que le seul nombre de fonctionnalités ajoutées. Une difficulté sur la sauvegarde, les droits ou la validité des placements est prioritaire sur une fonction complémentaire. Les rapports, les variantes persistantes et la mise en production ne seront engagés que si le socle est stabilisé et après validation de leur intérêt pédagogique.')

page('6 Validation et livrables')
h('Critères de réussite proposés')
table(['Essai', 'Résultat attendu'],[
('Projet et réouverture', 'Une disposition sauvegardée retrouve son espace, ses objets et leurs positions après rechargement et redémarrage du serveur.'),
('Placement incorrect', 'Une collision, une sortie de l’espace ou une surcharge est signalée et empêche l’enregistrement d’une disposition invalide.'),
('Calcul et décision', 'Le résultat respecte les contraintes contrôlées ; les objets restants sont identifiés ; annuler préserve le travail précédent et accepter sauvegarde la proposition.'),
('Droits et confidentialité', 'Un lecteur ne peut pas modifier les données ; un utilisateur extérieur à une organisation ne peut pas consulter ses projets.'),
('Espace personnalisé', 'Les obstacles et les zones interdites sont pris en compte dans l’édition et la proposition de placement.'),
('Interaction et performance', 'Les parcours 2D et 3D sont exécutés sur des jeux représentatifs ; temps de calcul, réactivité et limites observées sont consignés.')],[3.7,12.9])
p('Nous réutiliserons les tests automatisés existants et compléterons les essais nécessaires aux corrections retenues. La recette comprendra un chargement logistique et un aménagement simple avec mobilier. Les volumes de données, le matériel d’essai et les seuils de performance acceptables seront fixés avant la recette avec l’encadrante.')
h('Livrables du PFA')
p('Les livrables prévus sont le code source de la version retenue, un guide d’installation et d’utilisation court, un jeu de démonstration, une synthèse des tests et des limites, ainsi que les supports académiques demandés pour le PFA. Le présent document sert de base à la validation du périmètre.')
h('Points à valider en séance')
p('Nous sollicitons l’avis de l’encadrante sur le scénario principal, la place du mobilier dans la démonstration complémentaire, la répartition du travail et le calendrier. L’objectif est de retenir un périmètre démontrable et des critères d’évaluation partagés avant de poursuivre les évolutions.')
h('Références internes du projet')
p('README.md ; docs/architecture.md ; docs/optimization.md ; docs/editor.md ; docs/spaces.md ; docs/furniture.md ; docs/gltf-import.md ; docs/adaptive-furniture.md ; docs/security.md ; docs/roadmap.md. Les modules frontend/src et backend/src/main/java ont été consultés pour vérifier le périmètre décrit.')

d.core_properties.title='SPACIUM Cahier des charges préliminaire'
d.core_properties.subject='PFA EMSI DDSI — cadrage du projet'
d.core_properties.author='Binôme SPACIUM'
d.save(OUT/'SPACIUM_Cahier_des_Charges_Preliminaire.docx')
(OUT/'SPACIUM_Cahier_des_Charges_Preliminaire.md').write_text('\n'.join(source),encoding='utf-8')
print('Document créé')
