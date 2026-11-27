"""Recompose le cahier existant sans modifier les originaux."""
from pathlib import Path
import sys
sys.path.insert(0,'C:/tmp/spacium-doc-tools')
ROOT=Path('C:/Users/ZainabCore/Desktop/spacium')
BASE=ROOT/'cahier de charges'
source=(BASE/'verification/base_cahier.py').read_text(encoding='utf-8')
source=source.replace("d.save(OUT/'SPACIUM_Cahier_des_Charges.docx')","d.save(OUT/'SPACIUM_Cahier_des_Charges_Avec_Diagrammes.docx')")
helper='''
def figure(heading,intro,filename,caption,width=17):
 d.add_heading(heading,2)
 p(intro)
 para=d.add_paragraph();para.alignment=1
 para.add_run().add_picture(str(OUT/'diagrammes'/filename),width=Cm(width))
 para.paragraph_format.space_after=Pt(5)
 cap=p(caption);cap.paragraph_format.space_after=Pt(8)
 for run in cap.runs:run.font.size=Pt(9);run.italic=True
'''
source=source.replace("p('ÉCOLE MAROCAINE",helper+"\np('ÉCOLE MAROCAINE",1)
start=source.index("for text in ['1. Présentation")
end=source.index("title(1,",start)
source=source[:start]+'''for text in [
 '1. Présentation générale · 2   |   2. Contexte et problématique · 2',
 '3. Objectifs · 3   |   4. Public cible · 3   |   5. Périmètre · 3',
 'Conception générale : modèle métier · 4   |   Fonctionnement · 5',
 '6. Besoins fonctionnels · 6   |   Cas d’utilisation · 7',
 '7. Besoins non fonctionnels · 8   |   8. Technologies · 8',
 'Architecture globale · 9   |   9. Organisation et planning · 10',
 '10. Livrables et critères de réussite · 11']:
 x=p(text);x.paragraph_format.space_after=Pt(3);x.runs[0].font.size=Pt(9.5)
'''+source[end:]
source=source.replace("page()\ntitle(6",'''page()
figure('Conception générale et modèle métier',
 'Ce modèle simplifié présente huit types réellement présents dans le serveur. Il met en évidence le projet, son contenu spatial et les références de mobilier, sans détailler les mécanismes techniques.',
 '02_classes.png',
 'Figure 1 — Modèle métier simplifié. Les multiplicités décrivent les données d’un projet valide.',16.5)
p('GeometryDocument représente le contenu spatial sérialisé du projet. Le scénario est identifié par son code ; l’organisation possède les projets. Box est le modèle commun des objets, y compris le mobilier : aucune sous-classe artificielle n’est ajoutée. La définition géométrique sert aussi de représentation de collision pour le mobilier.')
p('Les comptes et leurs appartenances aux organisations sont gérés séparément. Ils ne sont pas développés dans ce diagramme centré sur la planification spatiale.')
page()
figure('Fonctionnement général de la plateforme',
 'Le parcours couvre la création, le placement manuel et l’optimisation facultative. Un brouillon peut être optimisé malgré des chevauchements entre objets mobiles ; les définitions et les objets verrouillés doivent être valides.',
 '03_activite.png',
 'Figure 2 — Activité de création, d’aménagement et d’optimisation. Le serveur contrôle toute sauvegarde.',15.4)
page()
title(6''')
source=source.replace("page()\ntitle(7",'''page()
figure('Cas d’utilisation de SPACIUM',
 'Les rôles sont définis dans chaque organisation. Un membre peut consulter ; l’éditeur peut modifier et optimiser ; l’administrateur dispose aussi de la gestion des membres. Le propriétaire possède des droits supplémentaires sur les propriétaires.',
 '01_cas_utilisation.png',
 'Figure 3 — Cas d’utilisation principaux. Les triangles indiquent l’héritage des droits entre acteurs.',17)
p('Les contrôles de contraintes sont inclus dans le calcul d’une proposition et dans la sauvegarde. Ils produisent aussi un retour immédiat pendant les manipulations. L’ajout d’un membre concerne un compte déjà inscrit ; aucune invitation par courriel n’est représentée.')
p('La consultation couvre la réouverture d’un projet sauvegardé. L’import concerne les modèles statiques GLB ou glTF acceptés par le système, avec calibration de leur représentation de collision.')
page()
title(7''')
source=source.replace("page()\ntitle(9",'''page()
figure('Architecture globale du système',
 'SPACIUM associe une interface web à un serveur applicatif unique. Les traitements métier, la sécurité et l’optimisation sont regroupés dans ce serveur, qui accède à PostgreSQL et aux fichiers des modèles 3D.',
 '05_architecture.png',
 'Figure 4 — Architecture générale existante. Les flèches matérialisent les échanges entre les couches.',17)
p('Dans l’environnement local, Docker exécute PostgreSQL ; le navigateur et le serveur Java sont lancés séparément. Flyway gère les migrations du schéma. Les ressources de mobilier sont stockées sous forme de fichiers et délivrées par le serveur après vérification des droits.')
page()
title(9''')
a=source.index("table(['Phase','Travail principal','Jalon']")
b=source.index("title(10,",a)
source=source[:a]+'''figure('Planning relatif de consolidation',
 'Le cycle proposé couvre douze semaines à compter d’un démarrage à confirmer. Les fonctions du socle existent déjà : les barres claires désignent leur revue et leur consolidation, et non leur développement initial.',
 '04_gantt.png',
 'Figure 5 — Gantt prévisionnel. Jalons : cadrage en S2, parcours intégré en S8 et démonstration en S12.',17)
p('Les dominantes interface 3D et serveur / données peuvent avancer en parallèle, sans attribution nominative à ce stade. Les revues de fin de phase, les tests d’intégration et la préparation de la présentation mobilisent les deux membres. Ce planning relatif reste à ajuster avec l’encadrante.')
page()
'''+source[b:]
# Conclusion des critères : une page finale concise et autonome.
source=source.replace("sub('Conclusion')", "p('La démonstration s’appuiera sur un scénario logistique et un espace personnalisé avec mobilier. Elle montrera également un placement invalide, son signalement, une proposition d’optimisation et la réouverture du projet sauvegardé. Les indicateurs seront commentés en tenant compte des limites de l’heuristique et des volumes de collision simplifiés.')\nsub('Conclusion')")
exec(compile(source,str(BASE/'verification/construire_version.py'),'exec'))
