"""Rebuild the documentation artifacts; does not write application files.
Dependencies installed for this task in C:/tmp/spacium-doc-tools.
Native Word PDF export is performed separately on Windows.
"""
import sys, re, json, hashlib, math, html
from pathlib import Path
sys.path.insert(0, 'C:/tmp/spacium-doc-tools')
from docx import Document
from docx.shared import Cm, Pt, RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
import pymupdf

OUT=Path(__file__).resolve().parent
ROOT=OUT.parent.parent
TMP=Path('C:/tmp/spacium-cdc-qa'); TMP.mkdir(parents=True,exist_ok=True)
NAVY='#142E4A'; BLUE='#236389'; TEAL='#008C95'; PALE='#EEF5F8'; GRAY='#627388'
for name,file in [('A','arial.ttf'),('AB','arialbd.ttf')]:
    pdfmetrics.registerFont(TTFont(name, 'C:/Windows/Fonts/'+file))

def snapshot():
    files=[]
    for folder in ['backend/src','frontend/src','docs','scripts','samples']:
        for p in sorted((ROOT/folder).rglob('*')):
            if not p.is_file() or OUT in p.parents: continue
            if p.suffix.lower() not in ['.java','.ts','.tsx','.css','.sql','.yml','.md','.mjs','.ps1','.json']:continue
            b=p.read_bytes(); s=b.decode('utf-8-sig',errors='replace')
            files.append({'path':p.relative_to(ROOT).as_posix(),'sha256':hashlib.sha256(b).hexdigest(),'lines':len(s.splitlines()),
                'symbols':re.findall(r'\b(?:class|interface|record|enum|function)\s+([A-Za-z_]\w*)',s),
                'test':('.test.' in p.name or '/test/' in p.as_posix())})
    for name in ['README.md','backend/pom.xml','frontend/package.json','frontend/package-lock.json','docker-compose.yml','compose.validation.yml','frontend/vite.config.ts']:
        p=ROOT/name
        if p.exists():
            b=p.read_bytes();files.append({'path':name,'sha256':hashlib.sha256(b).hexdigest(),'lines':len(b.splitlines())})
    dest=OUT/'audit-inventory.json'
    if not dest.exists():dest.write_text(json.dumps({'date':'2026-11-04','scope':'Sources, tests, documentation and configuration; excludes secrets, private data, binaries, generated outputs and Git internals','files':files},ensure_ascii=False,indent=2),encoding='utf-8')
    else:
        old={e['path']:e['sha256'] for e in json.loads(dest.read_text(encoding='utf-8'))['files']}
        changed=[f['path'] for f in files if f['path'] in old and old[f['path']]!=f['sha256']]
        if changed: raise RuntimeError('Source changes outside documentation output: '+str(changed))
    return len(files)

def diagrams():
    """Deterministic vector layouts matching the editable diagram specifications."""
    for i in range(1,11):
        stem=next((OUT/'diagrams').glob(f'{i:02d}-*.m*'),None) or next((OUT/'diagrams').glob(f'{i:02d}-*.puml'))
        W,H=1000,400
        if i in [4,5]:H=440
        if i==10:H=340
        pdf=TMP/(stem.stem+'.pdf'); c=canvas.Canvas(str(pdf),pagesize=(W,H))
        c.setFillColorRGB(1,1,1); c.rect(0,0,W,H,fill=1,stroke=0)
        def text(x,y,label,size=13,color=NAVY,bold=False):
            c.setFillColor(color);size=size*1.12;c.setFont('AB' if bold else 'A',size)
            for j,line in enumerate(label.split('\n')):c.drawCentredString(x,y-j*(size+4),line)
        def box(x,y,w,h,label,fill=PALE,edge=BLUE,size=14):
            c.setFillColor(fill);c.setStrokeColor(edge);c.setLineWidth(1.3);c.roundRect(x,y,w,h,7,fill=1,stroke=1)
            lines=label.split('\n');text(x+w/2,y+h/2+(len(lines)-1)*(size+4)/2-4,label,size)
        def arrow(x,y,xx,yy,label='',bend=None):
            c.setStrokeColor(GRAY);c.setFillColor(GRAY);c.setLineWidth(1.2)
            if bend:
                pts=[(x,y),*bend,(xx,yy)]
                p=c.beginPath();p.moveTo(x,y)
                for px,py in pts[1:]:p.lineTo(px,py)
                c.drawPath(p);dx=xx-pts[-2][0];dy=yy-pts[-2][1]
            else:c.line(x,y,xx,yy);dx=xx-x;dy=yy-y
            a=math.atan2(dy,dx);p=c.beginPath();p.moveTo(xx,yy);p.lineTo(xx-8*math.cos(a-.4),yy-8*math.sin(a-.4));p.lineTo(xx-8*math.cos(a+.4),yy-8*math.sin(a+.4));p.close();c.drawPath(p,fill=1,stroke=0)
            if label:text((x+xx)/2,(y+yy)/2+9,label,11,GRAY)
        if i==1:
            box(25,280,195,65,"Membre actif\nd'une organisation")
            box(285,280,245,65,'Navigateur React\nStudio et import local')
            box(600,280,330,65,'SPACIUM\nMonolithe Spring Boot')
            box(290,100,235,65,'Fichiers GLB / glTF\napportés localement')
            box(600,100,165,65,'PostgreSQL\nDonnées et sessions')
            box(790,100,180,65,'Actifs locaux\nSources et variantes')
            arrow(220,312,285,312);arrow(530,312,600,312,'/api');arrow(407,165,407,280)
            arrow(680,280,680,165);arrow(865,280,865,165)
            text(500,35,'Opérateur : provisionnement, migrations et sauvegardes coordonnées',13,GRAY)
        elif i==2:
            def actor(x,y,label):
                c.setStrokeColor(BLUE);c.circle(x,y+22,9,fill=0);c.line(x,y+13,x,y-16);c.line(x-18,y+4,x+18,y+4);c.line(x,y-16,x-16,y-34);c.line(x,y-16,x+16,y-34);text(x,y-53,label,12)
            for x,y,l in [(95,325,'Visiteur'),(95,175,'Membre'),(560,325,'Éditeur¹'),(560,175,'Admin²'),(605,95,'OWNER')]:actor(x,y,l)
            for x,y,w,l in [(190,310,280,"S'inscrire / se connecter"),(190,160,280,'Consulter projets et objets'),(650,320,325,'Éditer, importer, sauvegarder'),(650,245,325,'Prévisualiser une optimisation'),(650,160,325,'Gérer les membres ordinaires'),(650,85,325,'Gérer les propriétaires : OWNER')]:
                c.setStrokeColor(TEAL);c.setFillColor(PALE);c.ellipse(x,y,x+w,y+48,fill=1,stroke=1);text(x+w/2,y+19,l,12)
            arrow(120,330,190,334);arrow(120,180,190,184);arrow(585,330,650,344);arrow(585,317,650,269);arrow(585,180,650,184);arrow(630,100,650,109)
            text(500,20,'¹ EDITOR, ADMIN, OWNER  •  ² ADMIN, OWNER  •  Gestion des propriétaires réservée à OWNER',12,GRAY)
        elif i==3:
            box(25,295,210,65,'Pages et Studio React');box(305,295,220,65,'TanStack Query\nCache serveur');box(590,295,170,65,'HTTP, session\nCSRF, tenant');box(800,295,175,65,'Services Spring\ntransactionnels')
            box(25,135,210,65,'Zustand\nBrouillon et historique');box(305,135,220,65,'R3F / Three.js\nTop View SVG');box(590,135,170,65,'Domaine\nGéométrie / Packer');box(800,135,175,65,'JPA / JDBC\nPostgreSQL + RLS')
            arrow(235,327,305,327);arrow(525,327,590,327);arrow(760,327,800,327);arrow(130,295,130,200);arrow(235,168,305,168);arrow(875,295,875,200);arrow(800,295,760,200)
            text(500,55,'Workers locaux : packaging et variantes  •  FurnitureAssets : fichiers privés  •  Flyway : migrations',13,GRAY)
        elif i==4:
            box(35,320,200,65,'users\nid, email, password_hash');box(400,320,230,65,'organization_memberships\nuser_id, tenant_id, role, active');box(765,320,200,65,'organizations\nid, created_by')
            arrow(235,352,400,352,'1 → 0..n');arrow(765,352,630,352,'1 → 0..n')
            for x,label in [(20,'projects\ngeometry JSONB, version'),(270,'library_items\nitem JSONB'),(520,'shape_templates\ndefinition JSONB'),(770,'furniture_assets\ndefinition JSONB')]:box(x,170,210,65,label)
            for x in [125,375,625,875]:arrow(865,320,x,235,bend=[(865,275),(x,275)])
            box(25,45,300,65,'spring_session → attributes\nInfrastructure globale de session')
            box(635,45,330,65,'audit_events\ntenant_id ; actor_id sans FK utilisateur')
            arrow(965,320,965,110,bend=[(985,320),(985,110)])
            text(480,128,'Les objets placés sont dans projects.geometry ; pas de table SQL d’instances.',12,GRAY)
        elif i==5:
            box(20,260,250,130,'ProjectEntity\nid, tenantId, scenario\ngeometry JSONB\nversion',size=15)
            box(360,290,280,90,'GeometryDocument\nSpace space ; List<Box> objects')
            box(740,300,230,80,'Space\nSize, maxWeightGrams\nDefinition optionnelle')
            box(360,100,280,145,'Geometry.Box\nid, name, sku\nposition, orientation, yaw\nlocked, unplaced, métadonnées')
            box(740,150,230,70,'ShapeGeometry.Definition\nSource géométrique')
            box(740,45,230,70,'Furniture.Reference\nassetId, dimensions')
            arrow(270,335,360,335,'JSON');arrow(640,335,740,335);arrow(500,290,500,245,'composition');arrow(640,185,740,185);arrow(640,125,740,80)
            text(500,22,'Box est le nom historique du record multi-géométrie ; les instantanés ne sont pas des lignes SQL.',12,GRAY)
        elif i==6:
            box(20,280,210,65,'Ouvrir un projet\nautorisé');box(290,280,220,65,'Configurer l’espace\net les objets');box(570,280,190,65,'Manipuler\n3D / Top / Split');box(800,280,180,65,'Valider\nlocalement')
            arrow(230,312,290,312);arrow(510,312,570,312);arrow(760,312,800,312)
            box(570,115,190,65,'Prévisualiser\nl’optimisation');box(800,115,180,65,'Valider serveur\net sauvegarder');box(290,115,220,65,'Nouvelle base\npersistée')
            arrow(890,280,890,180,'Save');arrow(800,280,665,180,'Optimiser');arrow(760,147,800,147,'Accepter');arrow(800,147,510,147,bend=[(790,65),(530,65),(530,147)])
            text(410,225,'Conflit, refus ou annulation → retour au brouillon',13,TEAL)
            text(500,25,'Aucun calcul de preview ne remplace implicitement l’arrangement sauvegardé.',13,GRAY)
        elif i in [7,8]:
            labels=(['Éditeur / React','Session / tenant','ProjectService','Géométrie / actifs','PostgreSQL'] if i==7 else ['Éditeur / React','Controller','Packer','Validator','Projet versionné'])
            xs=[105,300,500,700,900]
            for x,l in zip(xs,labels):
                box(x-87,340,174,42,l,size=12);c.setStrokeColor('#CCD6DF');c.setDash(3,3);c.line(x,55,x,335);c.setDash()
            if i==7:
                steps=[(0,1,'PUT /api/projects/{id} + version + CSRF'),(1,2,'Adhésion et rôle vérifiés'),(2,3,'Geometry.validate et validateInstances'),(2,4,'Lecture tenant et contrôle de version'),(2,4,'Verrous vérifiés : saveAndFlush + audit'),(4,0,'View versionnée ; cache et brouillon actualisés')]
            else:
                steps=[(0,1,'POST /api/optimizations/preview'),(1,2,'Contrôles puis expand / pack'),(2,3,'Vérifier géométrie et conservation des objets'),(3,2,'Résultat de validation indépendante'),(2,0,'Placements, non-placés, métriques, limites'),(0,4,'Si acceptation : PUT /api/projects/{id}')]
            for j,(a,b,l) in enumerate(steps):
                y=300-j*40;arrow(xs[a],y,xs[b],y);text((xs[a]+xs[b])/2,y+9,l,10.5)
            text(500,22,'Refus : aucune écriture  •  Save et audit partagent la transaction' if i==7 else 'Annuler la preview restitue le brouillon ; le calcul ne persiste pas de run.',12,TEAL)
        elif i==9:
            box(30,270,160,65,'Repos');box(300,270,230,65,'Geste en aperçu\nValidation à chaque pose');box(680,270,270,65,'Action locale validée\nUne entrée Undo')
            arrow(190,302,300,302,'Début autorisé');arrow(530,302,680,302,'Relâchement valide')
            box(300,95,230,65,'Retour à la pose initiale\nPas d’action créée');box(680,95,270,65,'Save explicite\nValidation et version serveur')
            arrow(415,270,415,160,'Invalide / Escape');arrow(815,270,815,160)
            text(500,38,'Édition numérique : brouillon invalide possible, sauvegarde bloquée jusqu’à correction.',13,GRAY)
        else:
            rows=[('Analyse',1,2),('Architecture',2,3),('Backend / données',3,5),('Sécurité / isolation',4,6),('Frontend / Studio',4,7),('Géométrie / optimisation',6,9),('Formes / espaces',8,10),('Mobilier / imports',9,12),('Ergonomie / performance',11,13),('Régression',13,15),('Documentation / soutenance',14,16)]
            left=270;col=42
            for w in range(1,17):text(left+(w-.5)*col,315,str(w),11)
            for j,(l,a,b) in enumerate(rows):
                y=283-j*23;c.setFillColor(NAVY);c.setFont('A',11);c.drawRightString(left-15,y+2,l)
                c.setFillColor(PALE);c.rect(left,y-2,16*col,15,fill=1,stroke=0)
                c.setFillColor(TEAL if j%2 else BLUE);c.roundRect(left+(a-1)*col,y-2,(b-a+1)*col,15,3,fill=1,stroke=0)
            text(610,12,'Semaines relatives proposées — pas de dates réelles reconstituées',12,GRAY)
        c.save()
        pd=pymupdf.open(pdf);pix=pd[0].get_pixmap(matrix=pymupdf.Matrix(1.7,1.7),alpha=False);pix.save(str(OUT/'diagrams'/(stem.stem+'.png')));pd.close()

def inline(p,s):
    for part in re.split(r'(\*\*.*?\*\*|`[^`]+`)',s):
        if not part:continue
        r=p.add_run(part[2:-2] if part.startswith('**') else part[1:-1] if part.startswith('`') else part)
        if part.startswith('**'):r.bold=True
        if part.startswith('`'):r.font.name='Consolas';r.font.size=Pt(8.5)

def build():
    doc=Document();sec=doc.sections[0]
    sec.page_width=Cm(21);sec.page_height=Cm(29.7)
    sec.top_margin=Cm(1.85);sec.bottom_margin=Cm(1.75);sec.left_margin=Cm(2);sec.right_margin=Cm(2)
    sec.header_distance=Cm(.75);sec.footer_distance=Cm(.75);sec.different_first_page_header_footer=True
    styles=doc.styles
    for name in ['Normal','Body Text']:
        st=styles[name];st.font.name='Calibri';st.font.size=Pt(10.5);st.font.color.rgb=RGBColor.from_string('233449');st.paragraph_format.space_after=Pt(5);st.paragraph_format.line_spacing=1.07
    for name,size in [('Title',32),('Subtitle',15),('Heading 1',19),('Heading 2',13),('Heading 3',11)]:
        st=styles[name];st.font.name='Calibri';st.font.size=Pt(size);st.font.color.rgb=RGBColor.from_string('142E4A');st.font.bold=name!='Subtitle'
        st.paragraph_format.space_before=Pt(11 if name!='Heading 1' else 14);st.paragraph_format.space_after=Pt(6);st.paragraph_format.keep_with_next=True
    styles['Heading 3'].font.color.rgb=RGBColor.from_string('008C95')
    styles['Caption'].font.size=Pt(9);styles['Caption'].font.color.rgb=RGBColor.from_string('52677B')
    styles['Caption'].paragraph_format.space_after=Pt(7)
    # Header/footer with a real PAGE field.
    h=sec.header.paragraphs[0];h.add_run('SPACIUM').bold=True;h.add_run('   |   Cahier des charges • PFA EMSI').font.size=Pt(8)
    h.paragraph_format.space_after=Pt(0)
    f=sec.footer.paragraphs[0];f.alignment=WD_ALIGN_PARAGRAPH.RIGHT
    f.add_run('Version 1.0   •   04.11.2026     |     ').font.size=Pt(8)
    field=OxmlElement('w:fldSimple');field.set(qn('w:instr'),'PAGE');f._p.append(field)
    doc.core_properties.title='SPACIUM — Cahier des charges'
    doc.core_properties.subject='Plateforme de planification, d’aménagement et d’optimisation d’espaces tridimensionnels'
    doc.core_properties.author='Équipe projet SPACIUM'
    doc.core_properties.keywords='EMSI, PFA, exigences, géométrie, planification 3D'
    lines=(OUT/'SPACIUM_Cahier_des_Charges.md').read_text(encoding='utf-8').splitlines()
    # Academic cover, using only source text.
    p=doc.add_paragraph();p.paragraph_format.space_after=Pt(43);r=p.add_run('ÉCOLE MAROCAINE DES SCIENCES DE L’INGÉNIEUR');r.font.size=Pt(10);r.font.color.rgb=RGBColor.from_string('236389')
    p=doc.add_paragraph('CAHIER DES CHARGES','Title');p.paragraph_format.space_after=Pt(8)
    p=doc.add_paragraph();r=p.add_run('SPACIUM');r.font.size=Pt(44);r.bold=True;r.font.color.rgb=RGBColor.from_string('142E4A');p.paragraph_format.space_after=Pt(14)
    p=doc.add_paragraph(lines[4],'Subtitle');p.paragraph_format.space_after=Pt(45)
    for line in lines[6:15]:
        if not line.strip():continue
        p=doc.add_paragraph();inline(p,line.rstrip());p.paragraph_format.space_after=Pt(7)
    p=doc.add_paragraph('Document de spécification soumis à validation pédagogique');p.paragraph_format.space_before=Pt(35);p.runs[0].italic=True;p.runs[0].font.color.rgb=RGBColor.from_string('008C95')
    start=lines.index('<!-- PAGE -->'); i=start
    bookmark=0;breaks=0
    while i<len(lines):
        s=lines[i].strip();i+=1
        if not s:continue
        if s=='<!-- PAGE -->':
            breaks+=1
            upcoming=next((v.strip() for v in lines[i:] if v.strip()),'')
            force=breaks<=2 or upcoming.startswith('# 1. ') or upcoming.startswith('# 11.') or any(upcoming.startswith('## 11.'+k) for k in ['2','3','4'])
            if force:doc.add_page_break()
            continue
        if s=='<!-- TOC -->':
            doc.add_heading('Sommaire',1)
            future=bookmark
            active=False
            for line in lines[i:]:
                if line.startswith('# 1. '):active=True
                if not active:continue
                hm=re.match(r'^(#{1,3}) (.+)',line.strip())
                if not hm:continue
                future+=1
                if len(hm[1])>2:continue
                p=doc.add_paragraph();p.paragraph_format.space_after=Pt(2);p.paragraph_format.line_spacing=1
                p.paragraph_format.left_indent=Cm(.4 if len(hm[1])==2 else 0)
                link=OxmlElement('w:hyperlink');link.set(qn('w:anchor'),f'section_{future}')
                run=OxmlElement('w:r');rp=OxmlElement('w:rPr');color=OxmlElement('w:color');color.set(qn('w:val'),'236389');rp.append(color)
                size=OxmlElement('w:sz');size.set(qn('w:val'),'18');rp.append(size);run.append(rp)
                txt=OxmlElement('w:t');txt.text=hm[2];run.append(txt);link.append(run);p._p.append(link)
            if '<!-- /TOC -->' in lines[i:]:
                while i<len(lines) and lines[i]!='<!-- /TOC -->':i+=1
                i+=1
            continue
        m=re.match(r'^(#{1,3}) (.+)',s)
        if m:
            p=doc.add_heading(m[2],len(m[1]));bookmark+=1
            b=OxmlElement('w:bookmarkStart');b.set(qn('w:id'),str(bookmark));b.set(qn('w:name'),f'section_{bookmark}');p._p.insert(0,b)
            e=OxmlElement('w:bookmarkEnd');e.set(qn('w:id'),str(bookmark));p._p.append(e)
            continue
        im=re.match(r'!\[(.*?)\]\((.*?)\)',s)
        if im:
            p=doc.add_paragraph();p.paragraph_format.keep_with_next=True;p.alignment=WD_ALIGN_PARAGRAPH.CENTER
            p.add_run().add_picture(str(OUT/im[2]),width=Cm(16.5))
            doc.add_paragraph(im[1],'Caption');continue
        if s.startswith('|'):
            rows=[s]
            while i<len(lines) and lines[i].strip().startswith('|'):rows.append(lines[i].strip());i+=1
            cells=[[x.strip() for x in row.strip('|').split('|')] for row in rows]
            cells=[x for x in cells if not all(re.match(r'^:?-+:?$',v) for v in x)]
            t=doc.add_table(rows=0,cols=len(cells[0]));t.alignment=WD_TABLE_ALIGNMENT.CENTER;t.autofit=False
            # Allocate widths from content length with a floor for short ID columns.
            n=len(cells[0]);scores=[]
            for j in range(n):
                vals=[len(r[j]) for r in cells if j<len(r)];scores.append(max(8,min(65,sum(vals)/len(vals)))**.65)
            widths=[17*x/sum(scores) for x in scores]
            if n==2:widths=[3.1,13.9]
            for j,w in enumerate(widths):t.columns[j].width=Cm(w)
            for ri,row in enumerate(cells):
                cs=t.add_row().cells
                trPr=cs[0]._tc.getparent().get_or_add_trPr();cant=OxmlElement('w:cantSplit');trPr.append(cant)
                if ri==0:
                    repeat=OxmlElement('w:tblHeader');trPr.append(repeat)
                for j,value in enumerate(row):
                    cell=cs[j];cell.width=Cm(widths[j]);cell.vertical_alignment=WD_CELL_VERTICAL_ALIGNMENT.CENTER
                    pr=cell._tc.get_or_add_tcPr();sh=OxmlElement('w:shd');sh.set(qn('w:fill'),'142E4A' if ri==0 else 'EEF5F8' if ri%2 else 'FFFFFF');pr.append(sh)
                    margins=OxmlElement('w:tcMar')
                    for side,v in [('top','65'),('bottom','65'),('left','85'),('right','85')]:
                        el=OxmlElement('w:'+side);el.set(qn('w:w'),v);el.set(qn('w:type'),'dxa');margins.append(el)
                    pr.append(margins)
                    borders=OxmlElement('w:tcBorders')
                    for side in ['top','bottom','left','right']:
                        el=OxmlElement('w:'+side);el.set(qn('w:val'),'single');el.set(qn('w:sz'),'4');el.set(qn('w:color'),'D9D9D9');borders.append(el)
                    pr.append(borders)
                    p=cell.paragraphs[0];p.paragraph_format.space_after=Pt(1);p.paragraph_format.line_spacing=1.02
                    # Permit Word line wrapping in long repository paths.
                    value=value.replace('/', '/\u200b') if 'src/' in value or 'diagrams/' in value else value
                    inline(p,value)
                    for r in p.runs:r.font.size=Pt(8.3);r.font.color.rgb=RGBColor.from_string('FFFFFF' if ri==0 else '233449');r.bold=ri==0
            doc.add_paragraph().paragraph_format.space_after=Pt(1)
            continue
        p=doc.add_paragraph()
        if re.match(r'^\d+\. ',s):
            p.paragraph_format.left_indent=Cm(.35);p.paragraph_format.first_line_indent=Cm(-.35)
        inline(p,s)
    settings=doc.settings.element;u=OxmlElement('w:updateFields');u.set(qn('w:val'),'true');settings.append(u)
    # French proofing and language metadata.
    for st in [styles['Normal'],styles['Heading 1'],styles['Heading 2'],styles['Heading 3']]:
        rp=st.element.get_or_add_rPr();lang=OxmlElement('w:lang');lang.set(qn('w:val'),'fr-FR');rp.append(lang)
    doc.save(OUT/'SPACIUM_Cahier_des_Charges.docx')
    print(json.dumps({'inventoried_files':snapshot(),'docx':str(OUT/'SPACIUM_Cahier_des_Charges.docx'),'headings':bookmark},ensure_ascii=False))

if __name__=='__main__':
    snapshot();diagrams();build()
