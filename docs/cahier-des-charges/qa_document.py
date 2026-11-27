"""Render and structurally verify the final files; write QA images outside the repo."""
import sys,re,json,hashlib,zipfile,unicodedata
from pathlib import Path
sys.path.insert(0,'C:/tmp/spacium-doc-tools')
import pymupdf
from PIL import Image,ImageOps,ImageDraw
from docx import Document
OUT=Path(__file__).resolve().parent
TMP=Path('C:/tmp/spacium-cdc-qa');TMP.mkdir(exist_ok=True,parents=True)
md=(OUT/'SPACIUM_Cahier_des_Charges.md').read_text(encoding='utf-8')
def slug(s):
    return ''.join(ch for ch in s.lower() if ch.isalnum() or ch in ' _-').replace(' ','-')
if '<!-- /TOC -->' not in md:
    entries=[]
    after=False
    for line in md.splitlines():
        if line.startswith('# 1. '):after=True
        if after and (m:=re.match(r'^(#{1,2}) (.+)',line)):
            entries.append('  '*(len(m[1])-1)+'- ['+m[2]+'](#'+slug(m[2])+')')
    md=md.replace('<!-- TOC -->','<!-- TOC -->\n\n## Sommaire\n\n'+'\n'.join(entries)+'\n\n<!-- /TOC -->')
    (OUT/'SPACIUM_Cahier_des_Charges.md').write_text(md,encoding='utf-8')
pdf_path=OUT/'SPACIUM_Cahier_des_Charges.pdf'
if not pdf_path.exists():
    print('Markdown TOC materialized; PDF not yet available.');sys.exit(0)
pdf=pymupdf.open(pdf_path)
pages=[];texts=[];suspects=[]
for i,p in enumerate(pdf):
    text=p.get_text();texts.append(text)
    path=TMP/f'page-{i+1:02d}.png'
    p.get_pixmap(matrix=pymupdf.Matrix(1.4,1.4),alpha=False).save(str(path));pages.append(path)
    for b in p.get_text('blocks'):
        if b[0]<25 or b[2]>p.rect.width-25 or b[1]<15 or b[3]>p.rect.height-15:suspects.append({'page':i+1,'bounds':list(b[:4]),'text':b[4][:80]})
    if len(text.strip())<80:suspects.append({'page':i+1,'sparse_text':len(text.strip())})
full='\n'.join(texts)
body_pdf=''.join(''.join(b[4] for b in p.get_text('blocks') if b[1]>40 and b[3]<795) for p in pdf)
requirements=sorted(set(re.findall(r'### (EF-\d{3})',md)))
for base in range(0,len(pages),9):
    sheet=Image.new('RGB',(930,1350),'#CED6DF');draw=ImageDraw.Draw(sheet)
    for k,path in enumerate(pages[base:base+9]):
        im=Image.open(path);im.thumbnail((300,415));x=(k%3)*310+(300-im.width)//2;y=(k//3)*450+24
        sheet.paste(im,(x,y));draw.text((x,y-18),f'Page {base+k+1}',fill='black')
    sheet.save(TMP/f'contact-{base//9+1}.png')
doc=Document(OUT/'SPACIUM_Cahier_des_Charges.docx')
doc_text='\n'.join(p.text for p in doc.paragraphs)+'\n'+'\n'.join(c.text for t in doc.tables for row in t.rows for c in row.cells)
missing_pdf=[r for r in requirements if r not in full]
missing_docx=[r for r in requirements if r not in doc_text]
chapters=[f'{n}. ' for n in range(1,20)]
with zipfile.ZipFile(OUT/'SPACIUM_Cahier_des_Charges.docx') as z:
    broken=z.testzip();xml=z.read('word/document.xml').decode()
result={'pdf_pages':len(pdf),'pdf_bookmarks':len(pdf.get_toc()),'requirements':len(requirements),'nonfunctional_requirements':len(set(re.findall(r'ENF-\d{2}',md))),
    'use_cases':len(set(re.findall(r'## (CU-\d{3})',md))),'figures':len(list((OUT/'diagrams').glob('*.png'))),'docx_tables':len(doc.tables),'docx_inline_figures':len(doc.inline_shapes),
    'docx_zip_corruption':broken,'toc_field_present':'TOC ' in xml,'hyperlinks_present':'hyperlink' in xml,'missing_pdf_requirements':missing_pdf,'missing_docx_requirements':missing_docx,
    'missing_chapters_pdf':[s for s in chapters if s not in full],'suspicious_layout_blocks':suspects,'pdf_page_text_lengths':[len(t) for t in texts],
    'files':{p.name:{'bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()} for p in [OUT/'SPACIUM_Cahier_des_Charges.md',OUT/'SPACIUM_Cahier_des_Charges.docx',pdf_path]}}
def norm(s):return ''.join(c for c in s.lower() if c.isalnum())
npdf=norm(body_pdf);ndoc=norm(doc_text);in_toc=False;paragraphs=[]
for line in md.splitlines():
    if line=='<!-- TOC -->':in_toc=True;continue
    if line=='<!-- /TOC -->':in_toc=False;continue
    if in_toc or not line.strip() or line.startswith(('#','|','<!--','![')):continue
    line=re.sub(r'\*\*|`','',line)
    if len(line)>70:paragraphs.append(line)
result['body_paragraphs_checked']=len(paragraphs)
result['paragraphs_not_found_pdf']=[s[:110] for s in paragraphs if norm(s) not in npdf]
result['paragraphs_not_found_docx']=[s[:110] for s in paragraphs if norm(s) not in ndoc]
with zipfile.ZipFile(OUT/'SPACIUM_Cahier_des_Charges.docx') as z:
    from lxml import etree
    root=etree.fromstring(z.read('word/document.xml'))
    ns={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
    anchors=root.xpath('//w:hyperlink/@w:anchor',namespaces=ns)
    targets=set(root.xpath('//w:bookmarkStart/@w:name',namespaces=ns))
    result['docx_toc_links']=len(anchors)
    result['docx_broken_toc_targets']=[a for a in anchors if a not in targets]
result['pdf_missing_headers']=[i+1 for i,t in enumerate(texts) if i>0 and 'Cahier des charges' not in t]
result['pdf_null_glyphs']=sum(t.count('\x00') for t in texts)
(OUT/'quality-check.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
(TMP/'extracted.txt').write_text(full,encoding='utf-8')
print(json.dumps(result,ensure_ascii=True,indent=2))
