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
for n in soup.select('img'): n['src']=Path(n['src']).absolute().as_uri()
Path('/tmp/handout-check.html').write_text("""<!DOCTYPE html><html><meta charset="UTF-8"><style>body{max-width:850px;margin:auto;font:17px/1.72 "Noto Sans CJK JP"}img{max-width:100%;display:block} table{border-collapse:collapse}td,th{border:1px solid #ccc;padding:6px 12px}.math{font-family:monospace;overflow-wrap:anywhere}a{color:#1552a8}</style>"""+str(soup)+'</html>')
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 browser=pw.chromium.launch(headless=True,channel='chrome',args=['--disable-dev-shm-usage'])
 page=browser.new_page(viewport={'width':950,'height':900})
 page.goto('file:///tmp/handout-check.html')
 res=page.evaluate("""async () => {await Promise.all(Array.from(document.images).map(x=>x.decode()));return [document.images.length,Array.from(document.images).filter(i=>!i.complete||!i.naturalWidth||i.width>850).map(i=>i.src),document.documentElement.scrollWidth,document.body.scrollHeight]}""")
 print("Browser image verification",res)
 assert res[0:2]==[25,[]]
 page.screenshot(path='/tmp/handout-first-screen.png')
 browser.close()
