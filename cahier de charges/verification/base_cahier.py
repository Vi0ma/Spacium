import sys
sys.path.insert(0,'C:/tmp/spacium-doc-tools')
from pathlib import Path
from docx import Document
from docx.shared import Cm,Pt,RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT

ROOT=Path('C:/Users/ZainabCore/Desktop/spacium')
OUT=ROOT/'cahier de charges'
d=Document(); s=d.sections[0]
s.page_height=Cm(29.7);s.page_width=Cm(21)
s.top_margin=Cm(1.8);s.bottom_margin=Cm(1.7);s.left_margin=Cm(2);s.right_margin=Cm(2)
s.header_distance=Cm(.7);s.footer_distance=Cm(.7)
normal=d.styles['Normal'];normal.font.name='Calibri';normal.font.size=Pt(11)
normal.paragraph_format.space_after=Pt(6);normal.paragraph_format.line_spacing=1.02
for name,size in [('Title',30),('Heading 1',15),('Heading 2',11.5)]:
 st=d.styles[name];st.font.name='Calibri';st.font.size=Pt(size);st.font.color.rgb=RGBColor.from_string('142E4A');st.paragraph_format.space_before=Pt(12);st.paragraph_format.space_after=Pt(7)
s.different_first_page_header_footer=True
h=s.header.paragraphs[0];h.text='SPACIUM  /  PFA · DDSI';h.runs[0].font.size=Pt(8);h.runs[0].font.color.rgb=RGBColor.from_string('607080')
f=s.footer.paragraphs[0];f.alignment=2
f.add_run('EMSI · Cahier des charges préliminaire     |     ').font.size=Pt(8)
fld=OxmlElement('w:fldSimple');fld.set(qn('w:instr'),'PAGE');f._p.append(fld)
def p(t,bold=False):
 x=d.add_paragraph();r=x.add_run(t);r.bold=bold;return x
def title(n,t):d.add_heading(f'{n}. {t}',1)
def sub(t):d.add_heading(t,2)
def page():d.add_page_break()
def table(headers,rows,widths):
 t=d.add_table(rows=1,cols=len(headers));t.autofit=False
 for c,w in zip(t.columns,widths):c.width=Cm(w)
 for c,txt in zip(t.rows[0].cells,headers):c.text=txt
 for row in rows:
  for c,txt in zip(t.add_row().cells,row):c.text=txt
 for i,row in enumerate(t.rows):
  pr=row._tr.get_or_add_trPr();pr.append(OxmlElement('w:cantSplit'))
  if i==0:pr.append(OxmlElement('w:tblHeader'))
  for j,c in enumerate(row.cells):
   c.width=Cm(widths[j]);c.vertical_alignment=WD_CELL_VERTICAL_ALIGNMENT.CENTER
   cp=c._tc.get_or_add_tcPr();sh=OxmlElement('w:shd');sh.set(qn('w:fill'),'142E4A' if i==0 else ('EFF5F7' if i%2 else 'FFFFFF'));cp.append(sh)
   mar=OxmlElement('w:tcMar')
   for side in ['top','left','bottom','right']:
    z=OxmlElement('w:'+side);z.set(qn('w:w'),'85');z.set(qn('w:type'),'dxa');mar.append(z)
   cp.append(mar)
   borders=OxmlElement('w:tcBorders')
   for side in ['top','left','bottom','right']:
    z=OxmlElement('w:'+side);z.set(qn('w:val'),'single');z.set(qn('w:sz'),'4');z.set(qn('w:color'),'D9D9D9');borders.append(z)
   cp.append(borders)
   for para in c.paragraphs:
    para.paragraph_format.space_after=Pt(1);para.paragraph_format.line_spacing=1.02
    for r in para.runs:r.font.size=Pt(10);r.bold=i==0;r.font.color.rgb=RGBColor.from_string('FFFFFF' if i==0 else '203040')
 d.add_paragraph().paragraph_format.space_after=Pt(0)
 return t

p('ÉCOLE MAROCAINE DES SCIENCES DE L’INGÉNIEUR',True)
p('EMSI · Génie Informatique · 5e année')
d.add_paragraph().paragraph_format.space_after=Pt(24)
d.add_paragraph('CAHIER DES CHARGES','Title')
x=d.add_paragraph('SPACIUM');x.runs[0].font.size=Pt(38);x.runs[0].bold=True;x.runs[0].font.color.rgb=RGBColor.from_string('008C95')
x=p('Plateforme de planification et d’optimisation d’espaces en 3D');x.runs[0].font.size=Pt(17);x.runs[0].italic=True
p('Projet de Fin d’Année (PFA) · Version préliminaire')
d.add_paragraph().paragraph_format.space_after=Pt(15)
for a,b in [('Établissement','EMSI'),('Filière','Génie Informatique'),('Spécialisation','Développement Digital et Systèmes d’Information (DDSI)'),('Réalisé par','Membre du binôme 1 : [Nom et prénom]\nMembre du binôme 2 : [Nom et prénom]'),('Encadrante pédagogique','[Nom et prénom]'),('Année universitaire','[À compléter]')]:
 x=d.add_paragraph();x.add_run(a+' : ').bold=True;x.add_run(b);x.paragraph_format.space_after=Pt(12)
p('Document de cadrage destiné à la séance d’encadrement pédagogique.').runs[0].italic=True
page()
sub('Sommaire')
for text in ['1. Présentation générale du projet · 2   |   2. Contexte et problématique · 2','3. Objectifs · 3   |   4. Public cible · 3   |   5. Périmètre · 3','6. Besoins fonctionnels · 4','7. Besoins non fonctionnels · 5   |   8. Technologies envisagées · 5','9. Organisation et planning · 6   |   10. Livrables et critères de réussite · 6']:
 x=p(text);x.paragraph_format.space_after=Pt(4);x.runs[0].font.size=Pt(10)
title(1,'Présentation générale du projet')
p('SPACIUM est une plateforme web de planification, de visualisation et d’optimisation d’espaces en trois dimensions. Elle permet de représenter un espace, d’y ajouter des objets et d’étudier leur disposition avant une mise en place réelle. Le projet est développé en binôme dans le cadre du PFA de 5e année à l’EMSI, en spécialisation DDSI.')
p('L’utilisateur choisit un scénario, définit les dimensions utiles, puis compose son aménagement dans un éditeur 3D interactif. Il déplace les objets, ajuste leurs propriétés et vérifie les contraintes spatiales. Il peut ensuite demander une proposition de placement, l’examiner et décider de la sauvegarder.')
p('Les applications envisagées couvrent le chargement de camions, l’organisation de palettes et de conteneurs, la création d’espaces personnalisés ainsi que l’aménagement de pièces avec du mobilier et des modèles 3D. La finalité est de mieux exploiter un volume disponible grâce à une représentation commune et à des outils de placement adaptés à plusieurs usages.')
title(2,'Contexte et problématique')
p('Organiser des objets dans un espace limité exige de tenir compte simultanément de leur taille, de leur orientation et des zones disponibles. Une disposition réalisée à l’intuition peut laisser des volumes inutilisés, provoquer des chevauchements ou rendre certains objets impossibles à placer.')
p('Les croquis et les essais manuels donnent une vision partielle de l’ensemble. Ils deviennent difficiles à réviser lorsque le nombre d’objets augmente ou que l’espace comporte des obstacles. Sans visualisation préalable, les erreurs de dimensions et de positionnement sont souvent découvertes au moment de l’installation.')
p('Une solution interactive doit donc rendre les contraintes visibles, permettre des ajustements rapides et proposer des arrangements vérifiables. Elle doit aussi expliquer les limites de ses suggestions pour aider l’utilisateur à prendre sa décision.')
p('Comment concevoir une plateforme web polyvalente permettant de visualiser, d’organiser et d’optimiser des objets dans différents espaces 3D, tout en respectant leurs principales contraintes spatiales ?',True)
page()
title(3,'Objectifs du projet')
sub('Objectif général')
p('Concevoir une plateforme web interactive permettant de modéliser, visualiser, aménager et optimiser différents types d’espaces en 3D.')
sub('Objectifs spécifiques')
for t in ['Créer et configurer des espaces tridimensionnels adaptés aux scénarios retenus.','Ajouter et organiser des objets, puis modifier leurs dimensions, positions et orientations autorisées.','Visualiser les aménagements en temps réel et signaler les collisions, dépassements et autres contraintes prises en charge.','Proposer des dispositions calculées, afficher les objets non placés et faciliter l’analyse des indicateurs avant acceptation.','Sauvegarder les configurations et les retrouver pour poursuivre leur modification.']:
 d.add_paragraph(t,style='List Bullet')
title(4,'Public cible')
p('La plateforme s’adresse aux professionnels de la logistique et aux responsables d’entrepôts ou de stockage qui souhaitent préparer une disposition. Elle concerne aussi les personnes souhaitant aménager un intérieur et, plus largement, les utilisateurs ayant besoin de visualiser et d’organiser un espace en 3D. Le PFA vise à démontrer ces usages sur des scénarios représentatifs.')
title(5,'Périmètre du projet')
sub('Socle déjà réalisé et inclus dans le PFA')
p('Le socle existant comprend les comptes et projets privés, les scénarios camion, palette, conteneur et espace personnalisé, l’éditeur 3D, les formes géométriques, le mobilier et l’import de modèles statiques GLB ou glTF. Il permet le placement manuel, la validation spatiale, la prévisualisation d’une optimisation, son acceptation explicite et la sauvegarde avec réouverture.')
sub('Travaux prévus pour la livraison')
p('La finalisation portera sur la consolidation de ce parcours, la lisibilité des erreurs et des résultats, les vérifications sur les scénarios retenus, la documentation et la démonstration. La comparaison restera centrée sur l’état courant et la proposition visualisée ; un historique complet de plusieurs solutions ne constitue pas un engagement du PFA.')
sub('Limites et perspectives')
p('L’optimisation utilise une heuristique déterministe : elle recherche une disposition admissible sans garantir le meilleur résultat possible. Le mobilier est contrôlé par des volumes de collision simplifiés. Le calcul de stabilité physique, la résistance des charges et les charges par essieu sont exclus. La réalité virtuelle ou augmentée, la collaboration en temps réel, les rapports exportables et les optimisations avancées restent des perspectives. La livraison vise une démonstration locale, avec une configuration enregistrée par projet.')
page()
title(6,'Besoins fonctionnels')
p('Les besoins suivants définissent le parcours principal attendu à la livraison. Les possibilités de placement et d’optimisation dépendent des règles du scénario et du type d’objet.')
table(['Référence','Fonctionnalité','Description'],[
('BF01','Comptes et accès','Créer un compte, se connecter et accéder aux données de son organisation selon ses droits.'),
('BF02','Gestion des projets','Créer, consulter, modifier, dupliquer et supprimer un projet dans son espace de travail.'),
('BF03','Création d’espaces 3D','Choisir un camion, une palette, un conteneur ou un espace personnalisé.'),
('BF04','Configuration de l’espace','Définir les dimensions et, selon le scénario, la charge utile, le contour, les obstacles et les zones interdites.'),
('BF05','Objets et mobilier','Ajouter des objets issus des bibliothèques, créer des formes et adapter leurs dimensions et propriétés.'),
('BF06','Import de modèles 3D','Importer des modèles statiques GLB ou glTF compatibles, les prévisualiser et calibrer leur représentation de collision.'),
('BF07','Manipulation des objets','Déplacer et orienter les objets à la souris ou par saisie ; verrouiller les placements à conserver.'),
('BF08','Visualisation interactive','Explorer la scène en 3D, en vue de dessus ou en vue partagée ; sélectionner et inspecter les objets.'),
('BF09','Validation spatiale','Signaler les collisions, sorties de l’espace et violations des règles de charge, d’orientation ou de support applicables.'),
('BF10','Optimisation spatiale','Calculer une proposition de disposition en respectant les contraintes prises en charge et les objets verrouillés.'),
('BF11','Analyse et décision','Visualiser la proposition, les indicateurs et les objets non placés, puis accepter ou annuler la prévisualisation.'),
('BF12','Sauvegarde et réouverture','Enregistrer une configuration validée et la retrouver avec ses objets, leurs propriétés et leurs positions.')
],[2.1,4.3,10.6])
sub('Parcours de référence')
p('Créer un projet → définir l’espace → ajouter les objets → ajuster ou optimiser → examiner les résultats → accepter et sauvegarder → rouvrir le projet.')
p('La proposition calculée reste une aide à la décision. L’utilisateur garde la maîtrise de son acceptation ; les objets non placés restent identifiés dans le projet.')
page()
title(7,'Besoins non fonctionnels')
table(['Exigence','Description'],[
('Ergonomie','Proposer un parcours lisible, des commandes cohérentes et des messages compréhensibles.'),
('Fluidité 3D','Préserver une navigation et des manipulations réactives sur les scènes représentatives du PFA.'),
('Performance','Encadrer le coût des imports et des calculs, et informer l’utilisateur des traitements en cours.'),
('Sécurité des données','Authentifier les utilisateurs, contrôler leurs droits et isoler les projets et ressources de chaque organisation.'),
('Fiabilité','Vérifier les configurations sauvegardées et les propositions calculées, en indiquant clairement les limites du modèle.'),
('Compatibilité','Permettre l’utilisation dans les navigateurs modernes compatibles avec la 3D web, sur ordinateur.'),
('Maintenabilité','Séparer les responsabilités de l’interface, des règles métier et du stockage pour faciliter les évolutions.')
],[4,13])
title(8,'Technologies envisagées')
p('Les choix ci-dessous sont déjà employés dans le projet. Ils associent une interface web interactive, des règles de validation centralisées et un stockage persistant.')
table(['Couche','Technologies','Justification'],[
('Interface web','React, TypeScript, Vite','Construire une interface modulaire et fiabiliser les échanges de données.'),
('Visualisation 3D','Three.js, React Three Fiber','Afficher et manipuler les espaces, formes et modèles 3D dans le navigateur.'),
('Serveur applicatif','Java 21, Spring Boot','Structurer la gestion des projets, la validation et le moteur heuristique.'),
('Géométrie','JTS','Vérifier les contours et intersections des empreintes spatiales.'),
('Persistance','PostgreSQL, JPA, Flyway','Conserver les projets et faire évoluer leur stockage de façon maîtrisée.'),
('Sécurité','Spring Security','Gérer les sessions et les autorisations d’accès.'),
('Outils de travail','Docker, Git, GitHub','Reproduire l’environnement et suivre le travail du binôme.')
],[3.2,5.1,8.7])
p('Le navigateur assure l’interaction et l’affichage ; le serveur applique les règles et enregistre les données. Cette organisation permet de faire évoluer les scénarios tout en conservant un parcours commun. Aucun recours à l’intelligence artificielle n’est revendiqué pour l’optimisation.')
page()
title(9,'Organisation et planning prévisionnel')
p('Les deux membres participent au cadrage, aux revues et aux tests. Une répartition par dominante est proposée : interface et expérience 3D d’une part ; services, données et optimisation d’autre part. L’attribution nominative reste à confirmer ensemble. L’intégration, la documentation et la démonstration sont partagées.')
p('Le planning ci-dessous donne un ordre de travail et des jalons, sans fixer de dates. Les phases déjà engagées seront consolidées à partir du socle existant ; les durées seront ajustées avec l’encadrante selon le calendrier du PFA.')
table(['Phase','Travail principal','Jalon'],[
('1 · Cadrage','Confirmer les besoins et le périmètre.','Cahier des charges validé'),
('2 · Conception générale','Vérifier les parcours et les règles retenues.','Scénarios de référence définis'),
('3 · Socle applicatif','Consolider comptes, projets et persistance.','Projet sauvegardé et rouvert'),
('4 · Éditeur 3D','Consolider espaces, objets, mobilier et import.','Aménagement manipulable'),
('5 · Validation et optimisation','Intégrer les contrôles et l’analyse de la proposition.','Disposition vérifiée et acceptée'),
('6 · Finalisation','Tester les parcours et corriger les défauts prioritaires.','Version de démonstration stable'),
('7 · Présentation','Finaliser le rapport et répéter la démonstration.','Livrables prêts à présenter')
],[3.5,8.3,5.2])
title(10,'Livrables attendus et critères de réussite')
p('Les livrables comprennent une application web fonctionnelle, un environnement 3D interactif, un mécanisme de validation spatiale, un moteur d’optimisation et une base de données persistante. Le code source, la documentation technique, le rapport final et une démonstration fonctionnelle complètent la livraison.')
sub('Critères de réussite')
for t in ['Créer un espace, y ajouter des objets et modifier leur disposition dans la vue interactive.','Détecter les collisions et les violations des contraintes prises en charge.','Exécuter une optimisation sur les scénarios retenus et visualiser ses résultats ainsi que les objets non placés.','Accepter une proposition, sauvegarder la configuration et la retrouver après réouverture du projet.']:
 x=d.add_paragraph(t,style='List Bullet');x.paragraph_format.space_after=Pt(3)
sub('Conclusion')
p('SPACIUM vise à rendre la planification d’espaces 3D plus accessible et vérifiable. Le PFA privilégie un parcours complet, de la modélisation à la sauvegarde d’une disposition validée. Ce périmètre permet de démontrer la polyvalence de la plateforme tout en gardant des objectifs réalisables et des limites explicites.')
d.core_properties.title='SPACIUM — Cahier des charges préliminaire'
d.core_properties.subject='Projet de Fin d’Année · EMSI · DDSI'
d.core_properties.author='Binôme SPACIUM'
for st in d.styles:
 if st.type==1:
  pp=st.element.find(qn('w:pPr'))
  if pp is not None:
   for z in list(pp.findall(qn('w:pBdr'))):pp.remove(z)
for para in d.paragraphs:
 pp=para._p.get_or_add_pPr()
 for z in list(pp.findall(qn('w:pBdr'))):pp.remove(z)
d.save(OUT/'SPACIUM_Cahier_des_Charges.docx')
print('DOCX créé')
