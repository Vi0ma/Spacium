"""Sources modifiables des cinq figures. Coordonnées en points, origine en haut à gauche.
Exécution : python generer_diagrammes.py (ReportLab et PyMuPDF requis).
"""
import sys, math
sys.path.insert(0,'C:/tmp/spacium-doc-tools')
from pathlib import Path
from reportlab.graphics.shapes import Drawing,Rect,Line,String,Ellipse,Circle,Polygon,PolyLine
from reportlab.graphics import renderPDF,renderSVG
from reportlab.lib.colors import HexColor
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
import pymupdf
O=Path(__file__).resolve().parent
for n,f in [('Arial','arial.ttf'),('ArialBold','arialbd.ttf')]:pdfmetrics.registerFont(TTFont(n,'C:/Windows/Fonts/'+f))
N='#142E4A';T='#008C95';P='#EFF5F7';G='#607080'
class Figure:
 def __init__(self,w,h):self.w=w;self.h=h;self.d=Drawing(w,h);self.d.add(Rect(0,0,w,h,fillColor=HexColor('#FFFFFF'),strokeColor=None))
 def text(self,x,y,t,size=19,bold=False,color=N,anchor='middle'):
  for i,l in enumerate(t.split('\n')):self.d.add(String(x,self.h-y-i*(size*1.25),l,fontName='ArialBold' if bold else 'Arial',fontSize=size,fillColor=HexColor(color),textAnchor=anchor))
 def rect(self,x,y,w,h,fill=P,round=0):self.d.add(Rect(x,self.h-y-h,w,h,rx=round,ry=round,fillColor=HexColor(fill),strokeColor=HexColor(N),strokeWidth=1.5))
 def line(self,pts,arrow=False,dash=False,color=N,diamond=False):
  self.d.add(PolyLine([(x,self.h-y) for x,y in pts],strokeColor=HexColor(color),strokeWidth=1.7,strokeDashArray=[6,4] if dash else None))
  if arrow:
   x,y=pts[-1];a,b=pts[-2];ang=math.atan2(y-b,x-a);sz=11
   for delta in [-.45,.45]:
    xx=x-sz*math.cos(ang+delta);yy=y-sz*math.sin(ang+delta)
    self.d.add(Line(x,self.h-y,xx,self.h-yy,strokeColor=HexColor(color),strokeWidth=1.7))
  if diamond:
   x,y=pts[0];a,b=pts[1];ang=math.atan2(b-y,a-x);dx,dy=math.cos(ang),math.sin(ang)
   self.d.add(Polygon([x,self.h-y,x+9*dx-5*dy,self.h-(y+9*dy+5*dx),x+18*dx,self.h-(y+18*dy),x+9*dx+5*dy,self.h-(y+9*dy-5*dx)],fillColor=HexColor(N),strokeColor=HexColor(N)))
 def box(self,x,y,w,h,t,size=19):self.rect(x,y,w,h,round=12);self.text(x+w/2,y+h/2-(t.count('\n'))*size*.55+6,t,size)
 def oval(self,x,y,w,h,t):self.d.add(Ellipse(x+w/2,self.h-y-h/2,w/2,h/2,fillColor=HexColor(P),strokeColor=HexColor(N),strokeWidth=1.5));self.text(x+w/2,y+h/2-t.count('\n')*10+5,t,18)
 def diamond(self,x,y,t):self.d.add(Polygon([x,self.h-y-28,x+75,self.h-y,x,self.h-y+28,x-75,self.h-y],fillColor=HexColor('#FFFFFF'),strokeColor=HexColor(T),strokeWidth=2));self.text(x,y+5,t,17)
 def actor(self,x,y,t):
  self.d.add(Circle(x,self.h-y,12,fillColor=None,strokeColor=HexColor(N),strokeWidth=2))
  self.line([(x,y+12),(x,y+57)]);self.line([(x-22,y+30),(x+22,y+30)]);self.line([(x-22,y+84),(x,y+57),(x+22,y+84)]);self.text(x,y+112,t,17)
 def save(self,name):
  renderSVG.drawToFile(self.d,str(O/(name+'.svg')))
  pdf=renderPDF.drawToString(self.d);doc=pymupdf.open(stream=pdf,filetype='pdf');doc[0].get_pixmap(matrix=pymupdf.Matrix(2,2)).save(O/(name+'.png'))

def cas():
 f=Figure(1000,870);f.rect(255,40,710,755,fill='#FFFFFF');f.text(610,75,'SPACIUM',24,True)
 f.actor(112,130,'Membre');f.actor(112,405,'Éditeur');f.actor(112,665,'Administrateur')
 # Généralisation UML : l'éditeur est un membre ; l'administrateur est un éditeur.
 for y1,y2 in [(395,255),(655,530)]:
  f.line([(112,y1),(112,y2+18)])
  f.d.add(Polygon([112,f.h-y2,104,f.h-y2-18,120,f.h-y2-18],fillColor=HexColor('#FFFFFF'),strokeColor=HexColor(N),strokeWidth=1.7))
 ys=[115,195,285,365,445,525,605,705]
 labels=['S’authentifier','Consulter un projet\net visualiser l’espace','Gérer les projets et\nconfigurer l’espace','Ajouter objets et mobilier ;\nimporter un modèle 3D','Déplacer et orienter\nles objets','Lancer une optimisation','Sauvegarder le projet','Gérer les membres\nde l’organisation']
 for y,t in zip(ys,labels):f.oval(405,y,350,62,t)
 for y in ys[:2]:f.line([(135,160),(280,160),(280,y+31),(405,y+31)])
 for y in ys[2:7]:f.line([(135,435),(310,435),(310,y+31),(405,y+31)])
 f.line([(135,695),(350,695),(350,736),(405,736)])
 f.oval(805,535,145,75,'Valider les\ncontraintes')
 f.line([(755,556),(805,556)],arrow=True,dash=True);f.text(872,515,'« include »',15)
 f.line([(755,636),(875,636),(875,610)],arrow=True,dash=True);f.text(880,666,'« include »',15)
 f.text(500,835,'Membre : consultation • Éditeur : modification • Administrateur : membres',17)
 f.save('01_cas_utilisation')

def classes():
 f=Figure(1000,1000)
 def cls(x,y,w,name,attrs):
  h=145;f.rect(x,y,w,h);f.text(x+w/2,y+28,name,19,True);f.line([(x,y+43),(x+w,y+43)])
  f.text(x+12,y+72,'\n'.join(attrs),17,anchor='start')
 cls(25,35,280,'Organization',['id : UUID','name : String'])
 cls(365,35,280,'ProjectEntity',['id : UUID','name : String','scenario : String'])
 cls(710,35,265,'Scenario',['id : String','name : String','available : boolean'])
 cls(365,320,280,'GeometryDocument',['space : Space','objects : List<Box>'])
 cls(25,600,280,'Space',['size : Size','maxWeightGrams : long','definition : Definition [0..1]'])
 cls(365,600,280,'Box',['id : UUID','name : String','position : Position','orientation : Orientation'])
 cls(710,600,265,'Furniture.Reference',['assetId : UUID','dimensions : Size'])
 cls(365,830,280,'ShapeGeometry.Definition',['« interface scellée »'])
 f.line([(305,108),(365,108)]);f.text(320,93,'1',17);f.text(343,135,'0..*',17)
 f.line([(645,108),(710,108)]);f.text(660,93,'0..*',17);f.text(695,135,'1',17)
 f.line([(505,180),(505,320)],diamond=True);f.text(525,216,'1',17);f.text(525,299,'1',17);f.text(495,257,'géométrie sérialisée',16,anchor='end')
 f.line([(400,465),(400,525),(165,525),(165,600)],diamond=True);f.text(420,492,'1',17);f.text(185,585,'1',17)
 f.line([(550,465),(550,600)],diamond=True);f.text(570,493,'1',17);f.text(578,584,'0..*',17)
 f.line([(645,675),(710,675)],diamond=True);f.text(660,657,'1',17);f.text(682,705,'0..1',17)
 f.line([(505,745),(505,830)],diamond=True);f.text(525,772,'1',17);f.text(525,815,'1',17)
 f.text(500,997,'Trait : association • Losange plein : composition • Noms issus du code Java',17)
 f.save('02_classes')

def activite():
 f=Figure(1000,1320)
 f.d.add(Circle(500,f.h-25,10,fillColor=HexColor(N),strokeColor=HexColor(N)))
 nodes=[(60,'Se connecter et sélectionner l’organisation'),(140,'Créer un projet ; choisir un scénario disponible'),(210,'Configurer les dimensions et l’espace'),(300,'Ajouter les objets et ajuster leur disposition')]
 last=35
 for y,t in nodes:
  if y==300:
   f.line([(500,last),(500,270)],arrow=True)
   f.d.add(Polygon([500,f.h-270,510,f.h-280,500,f.h-290,490,f.h-280],fillColor=HexColor('#FFFFFF'),strokeColor=HexColor(T),strokeWidth=1.5))
   last=290
  f.line([(500,last),(500,y)],arrow=True);f.box(195,y,610,50,t);last=y+50
 f.line([(500,350),(500,400)],arrow=True);f.diamond(500,430,'Optimiser ?')
 f.text(610,410,'[oui]',17);f.line([(575,430),(825,430),(825,500)],arrow=True)
 f.box(670,500,310,80,'Vérifier les définitions\net les objets verrouillés',17)
 f.line([(825,580),(825,625)],arrow=True);f.diamond(825,655,'Entrée OK ?')
 f.line([(900,655),(990,655),(990,280),(510,280)],arrow=True);f.text(943,620,'[non]',17)
 f.line([(825,683),(825,720)],arrow=True);f.text(870,705,'[oui]',17)
 f.box(670,720,310,85,'Calculer et valider\nune proposition ; afficher\nles objets non placés',17)
 f.line([(825,805),(825,845)],arrow=True);f.box(670,845,310,55,'Examiner la proposition',18)
 f.line([(825,900),(825,940)],arrow=True);f.diamond(825,968,'Accepter ?')
 f.line([(750,968),(560,968),(560,1025),(510,1025)],arrow=True);f.text(645,950,'[oui]',17)
 f.line([(900,968),(990,968),(990,1010),(355,1010),(355,1025),(490,1025)],arrow=True);f.text(932,995,'[non]',17)
 f.text(350,414,'[non]',17);f.line([(425,430),(300,430),(300,500)],arrow=True)
 f.box(100,500,400,75,'Vérifier le placement courant\net afficher les erreurs',18)
 f.line([(300,575),(300,625)],arrow=True);f.diamond(300,655,'Valide ?')
 f.line([(225,655),(45,655),(45,280),(490,280)],arrow=True);f.text(130,635,'[non : corriger]',17)
 f.line([(300,683),(300,1025),(490,1025)],arrow=True);f.text(350,720,'[oui]',17)
 # Fusion UML des alternatives avant la sauvegarde.
 f.d.add(Polygon([500,f.h-1015,510,f.h-1025,500,f.h-1035,490,f.h-1025],fillColor=HexColor('#FFFFFF'),strokeColor=HexColor(T),strokeWidth=1.5))
 f.line([(500,1035),(500,1050)],arrow=True)
 f.box(150,1050,650,80,'Valider et sauvegarder la configuration retenue\nAcceptation : proposition ; refus : brouillon initial',18)
 f.line([(500,1130),(500,1170)],arrow=True);f.diamond(500,1198,'Enregistré ?')
 f.line([(425,1198),(45,1198),(45,280),(490,280)],arrow=True);f.text(225,1180,'[non : corriger / actualiser]',16)
 f.line([(500,1226),(500,1265)],arrow=True);f.text(560,1250,'[oui]',17)
 f.d.add(Circle(500,f.h-1280,15,fillColor=None,strokeColor=HexColor(N),strokeWidth=2));f.d.add(Circle(500,f.h-1280,9,fillColor=HexColor(N),strokeColor=HexColor(N)))
 f.save('03_activite')

def gantt():
 f=Figure(1100,770);left=410;cw=49
 f.text(550,30,'Cycle relatif de consolidation et de finalisation proposé',24,True)
 for s in range(12):f.text(left+cw*(s+.5),86,'S'+str(s+1),17);f.line([(left+cw*s,105),(left+cw*s,613)],color='#CCD7DF')
 tasks=[('Analyse et cahier des charges',0,2,'Socle existant · revue',False),('Conception générale',1,3,'Socle existant · revue',False),('Serveur et base de données',2,5,'Réalisé · consolidation',False),('Interface et éditeur 3D',2,6,'Réalisé · consolidation',False),('Objets et espaces personnalisés',3,7,'Réalisé · consolidation',False),('Validation et optimisation',4,8,'Réalisé · consolidation',False),('Intégration et tests',7,11,'Reste à finaliser',True),('Documentation et soutenance',8,12,'Reste à finaliser',True)]
 for i,(t,a,b,state,future) in enumerate(tasks):
  y=115+i*61;f.text(15,y+20,t,18,anchor='start');f.text(15,y+42,state,15,color=G,anchor='start')
  f.rect(left+cw*a,y+5,cw*(b-a)-4,36,fill=T if future else '#D8E4ED')
 for s,label in [(2,'Cadrage'),(8,'Parcours intégré'),(12,'Démonstration')]:
  x=left+cw*s-5;f.d.add(Polygon([x,f.h-626,x+8,f.h-634,x,f.h-642,x-8,f.h-634],fillColor=HexColor(T),strokeColor=HexColor(T)));f.text(x,666,label,16,anchor='end' if s==12 else 'middle')
 f.text(550,708,'Bleu clair : revue / consolidation du socle • Turquoise : finalisation à mener',18)
 f.text(550,741,'Binôme : deux dominantes en parallèle ; tests et documentation en commun.',17)
 f.save('04_gantt')

def architecture():
 f=Figure(1000,1010)
 f.box(275,25,450,65,'Utilisateur · navigateur web',22)
 f.rect(95,140,810,185);f.text(500,175,'INTERFACE WEB',24,True)
 f.text(500,215,'React · TypeScript',23);f.text(500,253,'Éditeur et visualisation 3D',21);f.text(500,287,'Three.js · React Three Fiber',21)
 f.line([(460,90),(460,140)],arrow=True);f.line([(540,140),(540,90)],arrow=True)
 f.line([(460,325),(460,430)],arrow=True);f.line([(540,430),(540,325)],arrow=True)
 f.text(575,371,'Requêtes / réponses HTTP',18,anchor='start');f.text(575,400,'API REST · JSON et fichiers',18,anchor='start')
 f.rect(95,430,810,245);f.text(500,470,'SERVEUR APPLICATIF UNIQUE',24,True);f.text(500,507,'Java 21 · Spring Boot · API REST',22)
 f.text(500,550,'Sécurité et utilisateurs · Gestion des projets',20)
 f.text(500,586,'Validation géométrique (JTS) · Optimisation heuristique',20)
 f.text(500,626,'Spring Security · JPA · Migrations Flyway',20)
 f.line([(320,675),(320,795)],arrow=True);f.line([(390,795),(390,675)],arrow=True)
 f.text(345,723,'SQL / JDBC',17)
 f.line([(745,675),(745,795)],arrow=True);f.line([(815,795),(815,675)],arrow=True)
 f.text(780,723,'Lecture / écriture',17)
 f.box(95,795,510,110,'PostgreSQL\nProjets, comptes, bibliothèques et sessions\nBase locale exécutée avec Docker',20)
 f.box(660,795,275,110,'Fichiers locaux\nModèles 3D\net aperçus',20)
 f.text(500,964,'Flyway fait évoluer le schéma ; les fichiers 3D sont servis par le serveur authentifié.',17)
 f.save('05_architecture')

if __name__=='__main__':
 for fn in [cas,classes,activite,gantt,architecture]:fn()
 print('Cinq figures SVG et PNG générées.')
