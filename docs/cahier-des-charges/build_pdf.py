"""Compose the complete authoritative Markdown as a paginated PDF."""
import re,sys,html
from pathlib import Path
from reportlab.platypus import BaseDocTemplate,PageTemplate,Frame,Paragraph,Spacer,PageBreak,CondPageBreak,Table,TableStyle,Image,KeepTogether
from reportlab.platypus.tableofcontents import TableOfContents
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.colors import HexColor,white
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.enums import TA_LEFT,TA_CENTER
OUT=Path(__file__).resolve().parent
for name,file in [('A','arial.ttf'),('AB','arialbd.ttf'),('AI','ariali.ttf'),('ABI','arialbi.ttf')]:pdfmetrics.registerFont(TTFont(name,'C:/Windows/Fonts/'+file))
pdfmetrics.registerFontFamily('A',normal='A',bold='AB',italic='AI',boldItalic='ABI')
NAVY=HexColor('#142E4A');TEAL=HexColor('#008C95');BLUE=HexColor('#236389');PALE=HexColor('#EEF5F8')
W,H=595.276,841.89; LEFT=53;RIGHT=53;TOP=52;BOTTOM=48;CW=W-LEFT-RIGHT
styles={
 'body':ParagraphStyle('body',fontName='A',fontSize=10,leading=13.4,textColor=NAVY,spaceAfter=6,allowWidows=0,allowOrphans=0),
 'h1':ParagraphStyle('h1',fontName='AB',fontSize=18,leading=22,textColor=NAVY,spaceBefore=14,spaceAfter=9,keepWithNext=True),
 'h2':ParagraphStyle('h2',fontName='AB',fontSize=12.3,leading=16,textColor=BLUE,spaceBefore=11,spaceAfter=6,keepWithNext=True),
 'h3':ParagraphStyle('h3',fontName='AB',fontSize=10.4,leading=14,textColor=TEAL,spaceBefore=9,spaceAfter=5,keepWithNext=True),
 'cell':ParagraphStyle('cell',fontName='A',fontSize=8.2,leading=10.7,textColor=NAVY,spaceAfter=0,wordWrap='CJK'),
 'th':ParagraphStyle('th',fontName='AB',fontSize=8.2,leading=10.7,textColor=white,wordWrap='CJK'),
 'caption':ParagraphStyle('caption',fontName='AI',fontSize=8.5,leading=11,textColor=HexColor('#52677B'),spaceAfter=10),
 'cover':ParagraphStyle('cover',fontName='AB',fontSize=29,leading=35,textColor=NAVY,spaceAfter=10),
 'brand':ParagraphStyle('brand',fontName='AB',fontSize=47,leading=56,textColor=NAVY,spaceAfter=17),
 'subtitle':ParagraphStyle('subtitle',fontName='A',fontSize=16,leading=22,textColor=BLUE,spaceAfter=40),
}
def inline(s):
    s=html.escape(s)
    s=re.sub(r'\*\*(.*?)\*\*',r'<b>\1</b>',s)
    s=re.sub(r'`([^`]+)`',r'<font size="9">\1</font>',s)
    return s
def slug(s):return ''.join(c for c in s.lower() if c.isalnum() or c in ' _-').replace(' ','-')
class Doc(BaseDocTemplate):
    def __init__(self,path):
        super().__init__(str(path),pagesize=(W,H),leftMargin=LEFT,rightMargin=RIGHT,topMargin=TOP,bottomMargin=BOTTOM,
            title='SPACIUM — Cahier des charges',author='Équipe projet SPACIUM',pageCompression=1)
        self.addPageTemplates(PageTemplate(id='academic',frames=[Frame(LEFT,BOTTOM,CW,H-TOP-BOTTOM,id='main',leftPadding=0,rightPadding=0,topPadding=0,bottomPadding=0)],onPage=self.page_decoration))
    def page_decoration(self,c,doc):
        if doc.page==1:return
        c.saveState();c.setFillColor(BLUE);c.setFont('AB',8);c.drawString(LEFT,H-27,'SPACIUM')
        c.setFont('A',8);c.drawString(LEFT+55,H-27,'Cahier des charges  •  PFA EMSI')
        c.setFillColor(TEAL);c.setFont('A',8);c.drawString(LEFT,25,'Version 1.0  •  04.11.2026');c.drawRightString(W-RIGHT,25,str(doc.page));c.restoreState()
    def afterFlowable(self,f):
        if hasattr(f,'heading_level'):
            key=f.anchor;self.canv.bookmarkPage(key);self.canv.addOutlineEntry(f.getPlainText(),key,level=f.heading_level-1,closed=f.heading_level>1)
            if f.heading_level<=2:self.notify('TOCEntry',(f.heading_level-1,f.getPlainText(),self.page,key))

def build():
    lines=(OUT/'SPACIUM_Cahier_des_Charges.md').read_text(encoding='utf-8').splitlines();story=[]
    story.extend([Spacer(1,33),Paragraph('ÉCOLE MAROCAINE DES SCIENCES DE L’INGÉNIEUR',ParagraphStyle('school',parent=styles['body'],fontSize=9,textColor=BLUE)),Spacer(1,44),Paragraph('CAHIER DES CHARGES',styles['cover']),Paragraph('SPACIUM',styles['brand']),Paragraph(inline(lines[4]),styles['subtitle'])])
    for s in lines[6:15]:
        if s.strip():story.append(Paragraph(inline(s.strip()),styles['body']))
    story.extend([Spacer(1,28),Paragraph('Document de spécification soumis à validation pédagogique',ParagraphStyle('status',parent=styles['body'],textColor=TEAL,fontName='AI'))])
    i=lines.index('<!-- PAGE -->');counter=0;breaks=0
    while i<len(lines):
        s=lines[i].strip();i+=1
        if not s:continue
        if s=='<!-- PAGE -->':
            breaks+=1
            upcoming=next((v.strip() for v in lines[i:] if v.strip()),'')
            force=breaks<=2 or upcoming.startswith('# 1. ') or upcoming.startswith('# 11.') or any(upcoming.startswith('## 11.'+k) for k in ['2','3','4'])
            story.append(PageBreak() if force else CondPageBreak(160));continue
        if s=='<!-- TOC -->':
            story.append(Paragraph('Sommaire',styles['h1']))
            toc=TableOfContents();toc.levelStyles=[ParagraphStyle('toc1',fontName='AB',fontSize=9,leading=12,textColor=NAVY,spaceBefore=0),ParagraphStyle('toc2',fontName='A',fontSize=8.5,leading=11,leftIndent=12,textColor=BLUE,spaceBefore=0)]
            toc.dotsMinLevel=0;toc.tableStyle=TableStyle([('LEFTPADDING',(0,0),(-1,-1),0),('RIGHTPADDING',(0,0),(-1,-1),0),('TOPPADDING',(0,0),(-1,-1),0),('BOTTOMPADDING',(0,0),(-1,-1),1)])
            story.append(toc)
            while i<len(lines) and lines[i]!='<!-- /TOC -->':i+=1
            i+=1;continue
        hm=re.match(r'^(#{1,3}) (.+)',s)
        if hm:
            counter+=1;level=len(hm[1]);key='h-'+str(counter)
            p=Paragraph('<a name="'+key+'"/>'+inline(hm[2]),styles['h'+str(level)]);p.heading_level=level;p.anchor=key;story.append(p);continue
        im=re.match(r'!\[(.*?)\]\((.*?)\)',s)
        if im:
            from PIL import Image as PILImage
            image=OUT/im[2];pw,ph=PILImage.open(image).size;scale=CW/pw
            story.append(KeepTogether([Image(str(image),width=CW,height=ph*scale),Spacer(1,5),Paragraph(inline(im[1]),styles['caption'])]));continue
        if s.startswith('|'):
            raw=[s]
            while i<len(lines) and lines[i].strip().startswith('|'):raw.append(lines[i].strip());i+=1
            rows=[[v.strip() for v in row.strip('|').split('|')] for row in raw]
            rows=[r for r in rows if not all(re.match(r'^:?-+:?$',v) for v in r)]
            n=len(rows[0]);scores=[]
            for j in range(n):scores.append(max(8,min(65,sum(len(r[j]) for r in rows)/len(rows)))**.65)
            widths=[CW*x/sum(scores) for x in scores]
            if n==2:widths=[CW*.20,CW*.80]
            data=[[Paragraph(inline(v),styles['th'] if ri==0 else styles['cell']) for v in row] for ri,row in enumerate(rows)]
            t=Table(data,colWidths=widths,repeatRows=1,hAlign='LEFT')
            t.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),NAVY),('ROWBACKGROUNDS',(0,1),(-1,-1),[PALE,white]),('GRID',(0,0),(-1,-1),.35,HexColor('#D9D9D9')),('VALIGN',(0,0),(-1,-1),'MIDDLE'),('LEFTPADDING',(0,0),(-1,-1),6),('RIGHTPADDING',(0,0),(-1,-1),6),('TOPPADDING',(0,0),(-1,-1),5),('BOTTOMPADDING',(0,0),(-1,-1),5)]))
            story.extend([t,Spacer(1,9)]);continue
        story.append(Paragraph(inline(s),styles['body']))
    doc=Doc(OUT/'SPACIUM_Cahier_des_Charges.pdf');doc.multiBuild(story)
    print('PDF complete:',doc.page,'pages')
if __name__=='__main__':build()
