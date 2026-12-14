from pathlib import Path
import re, markdown, html
from PIL import Image
from bs4 import BeautifulSoup
from check7308 import *
s=Path('handout.md').read_text()
for i in range(72,87):
 assert ('25.' if i<=77 else '26.')+str(i) in s
assert not re.search('[₀₁₂₃₄₅₆₇₈₉✓✔❌✗✘✅]',s+Path('/tmp/plot7308.py').read_text())
refs=re.findall(r'!\[[^\]]*\]\(([^)]*)\)',s)
assert len(refs)==len(set(refs))==25 and set(refs)=={p.name for p in Path('.').glob('*.png')}
for f in refs:
 with Image.open(f) as im:
  assert im.size[0]==1800 and im.format=='PNG'
  im.verify()
 with Image.open(f) as im:
  assert im.convert("L").getextrema()[0]<90
ids=re.findall('<a id="(.*?)">',s)
anchors=re.findall(r'\]\(#(.*?)\)',s)
assert len(ids)==len(set(ids)) and set(anchors)==set(ids)
assert len(ham(V,P))==0
assert all(comps(V-set(S),P)<=i for i in range(1,10) for S in combinations(V,i))
def edgepath(seq):
 return [frozenset((a,b)) for a,b in zip(seq,seq[1:])]
for seq,expected in [('axcdxba','ax xc cd dx xb ba'),('axcdxb','ax xc cd dx xb'),('abc dac'.replace(' ',''),'ab bc cd da ac'),('dbecdea','ed eb ec ea db dc')]:
 assert Counter(edgepath(seq))==Counter(frozenset(x) for x in expected.split())
Dset=set(map(frozenset,D))
A={i for i in range(1,8) if frozenset((8,i)) in Dset}
B={i for i in range(1,8) if frozenset((1,i+1)) in Dset}
assert A=={4,5,6,7} and B=={1,2,3,4} and A&B=={4}
assert set(edgepath([1,2,3,4,8,7,6,5,1]))<=Dset
print('All tour, cut, degree and path checks passed.')
buf=[]
def hold(m):
 st=m[0]
 if st.startswith('$$'): assert st.endswith('$$')
 assert st.count('{')==st.count('}'),st
 buf.append(st)
 return 'MATHHOLDBLOCK%dX'%len(buf)
tmp=re.sub(r'\$\$.*?\$\$|\$[^\n$]+?\$',hold,s,flags=re.S)
assert '$' not in tmp
out=markdown.markdown(tmp,extensions=['extra'])
for i,st in enumerate(buf,1):
 out=out.replace('MATHHOLDBLOCK%dX'%i,'<span class="math">'+html.escape(st)+'</span>')
soup=BeautifulSoup(out,'html.parser')
assert len(soup.select('img'))==25
assert len(soup.select('a[href^="#"]'))==len(anchors)
assert len(soup.select('details summary'))==3
assert len(soup.select('td'))>75
print(len(buf),'math blocks',len(soup.select('table')),'tables',len(anchors),'links',len(soup.select('strong')),'bold sections')
print('unparsed marker counts',soup.get_text().count('**'),soup.get_text().count(']('))
for line in soup.get_text().splitlines():
 if '**' in line:print(line)
from zipfile import ZipFile,ZIP_DEFLATED
from io import BytesIO
assert [i.get('src') for i in soup.select("img")]==refs
assert not any(x in soup.get_text() for x in ['**',']('])
for a in soup.select('a[href^="#"]'):
 assert soup.find(id=a['href'][1:]),a
for t in soup.select('table'):
 assert all(len(r.select("td,th"))==len(t.select("thead th")) for r in t.select("tr"))
for img in soup.select('img'):
 h=img.find_previous(['h2','h3']).get_text().split()[0]
 print(h,img['src'])
with ZipFile('MATH7308_handout.zip','w',compression=ZIP_DEFLATED,compresslevel=9) as z:
 for name in ['handout.md']+refs:z.write(name)
with ZipFile('MATH7308_handout.zip','r') as z:
 assert z.testzip() is None
 assert set(z.namelist())==set(refs+['handout.md'])
 for name in z.namelist():
  assert z.read(name)==Path(name).read_bytes()
  if name.endswith(".png"):
   img=Image.open(BytesIO(z.read(name)))
   img.load()
print("Verified all 26 files in archive.")
