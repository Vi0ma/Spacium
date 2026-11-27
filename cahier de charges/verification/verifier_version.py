import sys,json,hashlib
sys.path.insert(0,'C:/tmp/spacium-doc-tools')
from pathlib import Path
from docx import Document
import pymupdf
root=Path(__file__).resolve().parent.parent
base=root/'SPACIUM_Cahier_des_Charges_Avec_Diagrammes'
doc=Document(str(base)+'.docx');pdf=pymupdf.open(str(base)+'.pdf')
assert 10<=len(pdf)<=12
assert len(doc.inline_shapes)==5
print('Pages',len(pdf),'Figures',len(doc.inline_shapes))
for i,page in enumerate(pdf):
 page.get_pixmap(matrix=pymupdf.Matrix(1.3,1.3)).save(root/'verification'/f'page-{i+1:02}.png')
 text=page.get_text()
 print(i+1,text[:140].replace('\n',' | '))
 (root/'verification'/f'page-{i+1:02}.txt').write_text(text,encoding='utf-8')
for ext in ['docx','pdf']:
 old=root/('SPACIUM_Cahier_des_Charges.'+ext);backup=root/'sauvegarde'/old.name
 assert hashlib.sha256(old.read_bytes()).digest()==hashlib.sha256(backup.read_bytes()).digest()
print('Originaux et sauvegardes identiques.')
