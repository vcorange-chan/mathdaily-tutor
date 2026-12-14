import os, sys, math
os.environ["MPLCONFIGDIR"]="/tmp/mpl_cliff_handout"
import matplotlib as mpl
mpl.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import Circle, FancyBboxPatch, FancyArrowPatch, Rectangle
from matplotlib.path import Path
from matplotlib.font_manager import FontProperties,findfont
import numpy as np
from itertools import combinations
from check7308 import knight, moves, P, D
mpl.rcParams.update({'font.family':'Noto Sans CJK JP','axes.unicode_minus':False,'figure.facecolor':'white','savefig.dpi':180})
for w in ['bold','normal']:
 assert FontProperties(fname=findfont(FontProperties(family="Noto Sans CJK JP",weight=w))).get_name()=='Noto Sans CJK JP'
K='#152B41'; G='#61768B'; GR='#8798A9'; L='#BDCBD6'; S='#F2F6FA'
T='#00796F'; T0='#E1F5F0'; B='#255BB7'; B0='#EAF1FE'
R='#BC4825'; R0='#FFEFE6'; W='white'; M='#E0E8F0'; Y='#F2BA49'
def canvas(h):
 global f,ax,H
 H=h;f=plt.figure(figsize=(10,h/10))
 ax=f.add_axes([0,0,1,1]);ax.set(xlim=(0,100),ylim=(h,0));ax.axis('off')
def save(name):
 f.savefig(name+'.png',facecolor=W)
 plt.close(f)
def box(x,y,w,h,fc=S,r=1.4,ec='none',lw=1,z=0):
 ax.add_patch(FancyBboxPatch((x,y),w,h,boxstyle=f'round,pad=0,rounding_size={r}',facecolor=fc,edgecolor=ec,lw=lw,zorder=z))
def txt(x,y,t,c=K,s=14,b=False,a='center',z=8,**kw):
 return ax.text(x,y,str(t),ha=a,va='center',color=c,fontsize=s,weight='bold' if b else 'normal',zorder=z,linespacing=1.38,**kw)
def line(a,b,c=G,lw=2.3,ls='-',z=2,alpha=1):
 ax.plot([a[0],b[0]],[a[1],b[1]],color=c,lw=lw,ls=ls,solid_capstyle='round',zorder=z,alpha=alpha)
def curve(pts,c=G,lw=2.0,ls='-',z=2,arrow=False):
 path=Path(pts,[1,4,4,4])
 if arrow: ax.add_patch(FancyArrowPatch(path=path,arrowstyle='-|>',color=c,lw=lw,linestyle=ls,mutation_scale=16,zorder=z))
 else: ax.add_patch(mpl.patches.PathPatch(path,facecolor='none',edgecolor=c,lw=lw,ls=ls,capstyle='round',zorder=z))
def dot(x,y,label='',col=G,r=1.95,fill=W,s=12.5,lc=None,lw=1.7,z=5):
 ax.add_patch(Circle((x,y),radius=r,edgecolor=col,facecolor=fill,lw=lw,zorder=z))
 if label!='':txt(x,y-.09,label,lc or (col if fill==W else W),s,True,z=z+1)
def pt(pt,label='',c=G,r=1.95,solid=False,s=12):
 dot(*pt,label,c,r,c if solid else W,s)
def arrow(a,b,c=G,lw=2,sh=0,scale=15,z=4,style='-|>'):
 ax.add_patch(FancyArrowPatch(a,b,arrowstyle=style,mutation_scale=scale,shrinkA=sh,shrinkB=sh,color=c,lw=lw,zorder=z))
def ring(x,y,r,n,rot=0):
 return [(x+r*math.sin(2*math.pi*i/n+rot),y-r*math.cos(2*math.pi*i/n+rot)) for i in range(n)]
def chain(seq):
 return list(zip(seq,seq[1:]))
def cyc(seq):
 return chain(seq+seq[:1])
def edges(pos,E,c=G,lw=2.2,ls='-',z=2):
 for u,v in E:line(pos[u],pos[v],c,lw,ls,z)
def nodes(pos,c=G,r=1.9,s=12,solid=(),colors={},labels=None):
 for v,p in pos.items(): pt(p, labels[v] if labels is not None else v,colors.get(v,c),r,v in solid,s)
def simple(pos,E,c=G,r=0.9,lw=2,fc=None):
 edges(pos,E,c,lw)
 for x,y in pos: dot(x,y,'',fc or c,r,fc or c,lw=1)
def panel(xs,y,h):
 for a,b in xs: box(a,y,b-a,h)
def bow(x,y,dx=10,dy=7):
 return {'a':(x-dx,y-dy),'b':(x-dx,y+dy),'x':(x,y),'c':(x+dx,y-dy),'d':(x+dx,y+dy)}
BT=cyc('axb')+cyc('xcd')
def head(x,y,num,title,c=T,s=15):
 dot(x,y,str(num),c,1.75,c,11)
 txt(x+3,y,title,c,s,True,'left')
def steps(pos,seq,c=T,nums=(),r=1.9,off=2.1):
 for j,(u,v) in enumerate(chain(seq)):
  a,b=np.array(pos[u]),np.array(pos[v]); vec=b-a
  vec=vec/np.linalg.norm(vec)
  line(a,b,c,2.6,z=3)
  mid=(a+b)/2
  arrow(mid-vec*1.75,mid+vec*1.35,c,1.9,scale=15)
  if nums:
   normal=np.array([vec[1],-vec[0]])
   x,y=mid+off*normal
   txt(x,y,nums[j],c,12,True)
def example_graph(x,y):
 return {'a':(x-9,y+5),'b':(x-4,y-6),'c':(x+2,y+5),'d':(x+10,y-3),'e':(x+11,y+6)}
EX=['ab','ac','bc','cd']

# 01
canvas(53)
box(1,1,98,51,'#F8FAFD',2)
for y,c,lw in [(6.8,L,1.75),(19,T,4.5),(35,B,4.5),(46.5,L,1.75)]:
 curve([(17.5,26.5),(24,26.5),(22,y),(29,y)],c,lw)
for y1,y2,c in [(19,15,T),(19,23,T),(35,31.3,R),(35,39.3,B)]:
 curve([(51,y1),(57,y1),(54,y2),(60,y2)],c,2.9)
box(3,19.4,17.7,14.2,K,2,z=3)
txt(11.9,23.9,'一趟走完',W,18,True)
txt(11.9,29.2,'要走完什么？','#D8E3F0',13)
for y,h1,h2,c in [(19,'每条边恰好一次','欧拉与半欧拉   ·   26.81',T),(35,'每个点恰好一次','哈密顿圈   ·   26.83',B)]:
 box(27,y-5.5,25,11,c,1.4,z=3);txt(39.5,y-1.8,h1,W,15.6,True);txt(39.5,y+2.3,h2,W,12.6)
for y,t in [(6.8,'§25   看图    →    邻域和度数    →    握手定理、度序列'),(46.7,'§26   走图    →    路与圈    →    连通分支、桥、割点')]:
 box(27,y-2.6,69,5.2,'#ECF1F6',1,z=3)
 txt(29,y,t,G,13,False,'left')
for y,t,c,fc in [(15,'26.82    闭迹    ⇔    0 个奇点',T,T0),(23,'26.82    开迹    ⇔    2 个奇点',T,T0),(31.3,'26.85    删点后分支过多  ⇒  无解',R,R0),(39.3,'26.86    最小度够大  ⇒  有解',B,B0)]:
 box(58,y-3.1,38,6.2,fc,1,z=3);txt(77,y,t,c,13.3,True)
txt(39.5,26.6,'先检查连通性',T,12,True)
txt(39.5,42.2,'26.84   骑士巡游',B,11.7,True)
save('01_overview')

canvas(32)
panel([(1,49),(51,99)],1,30)
txt(25,4.5,'每条边都要走一次',T,16,True)
txt(75,4.5,'每个顶点都要到一次，再回起点',B,16,True)
for j,x in enumerate((25,75)):
 pos=bow(x,16.3,12,7)
 edges(pos,BT,L,2.5)
 if j==0:
  steps(pos,'axba',T);steps(pos,'xcdx',B)
  nodes(pos,K,2,13,'x')
  txt(25,27.3,'a → x → c → d → x → b → a',K,14,True)
 else:
  edges(pos,['ab','cd'],B,3)
  nodes(pos,B,2,13,'x',{'x':R})
  txt(x,27.3,'从左边去右边，回来还得经过 x 吗？',K,13.2)
save('02_bowtie')

canvas(34)
for k,(h,desc) in enumerate([('相邻  adjacent','a 与 b 相邻'),('关联  incident','边 bc 的端点是 b 和 c'),('邻域与度数  degree','N(c) = {a, b, d}   ·   d(c) = 3')]):
 x=17+33*k
 box(x-15.8,1,31.6,32,S)
 txt(x,4.5,h,G if k<2 else K,14.3,k==2)
 pos=example_graph(x,15.2)
 edges(pos,EX,L,2.2)
 edges(pos,[['ab'],['bc'],['ac','bc','cd']][k],T,3.0,z=3)
 co={'a':T,'b':T} if k==0 else {'b':B,'c':B} if k==1 else {'c':T,'a':B,'b':B,'d':B}
 nodes(pos,GR,1.85,12,['ab','bc','c'][k],co)
 txt(x,26.1,desc,K if k==2 else G,13.2,k==2)
 txt(x,30.1,['ab、bc 共用 b，也相邻','b、c 都与 bc 关联','e 是孤立点，d(e) = 0'][k],G,12.5)
save('03_terms')

# Spanning subgraphs
canvas(29)
for j,(h,c,es,bottom) in enumerate([('原图  K4',K,['ab','ad','bc','cd','ac','bd'],'4 个点，6 条边'),('子图',G,['ab','bc','ac'],'删去 d 和关联边'),('生成子图',B,['ab','bc','cd','da'],'保留全部点，连通'),('生成子图',R,['ab','cd'],'保留全部点，断开')]):
 x=12.5+25*j
 box(x-11.7,1,23.4,27,S);txt(x,4,h,c,14.5,True)
 pos=dict(zip('abcd',[(x-6,9),(x+6,9),(x+6,20),(x-6,20)]))
 if j==1: del pos['d']
 edges(pos,es,c,2.2)
 nodes(pos,c,1.8,11.8)
 txt(x,25,bottom,G,12.2)
save('04_subgraph')
# 05
canvas(50)
for j,(en,zh,seq,caption,c) in enumerate([
 ('walk','游走','axaxb','ax 走了三次',R),
 ('trail','迹','axcdxb','边都不同，x 出现两次',T),
 ('path','路','axb','起终点不同，点都不同',B),
 ('cycle','圈','xcdx','只有首尾的 x 重合',B)]):
 row,col=divmod(j,2);x=1+col*50;y=1+row*25
 box(x,y,48,23,S)
 pos=bow(x+12,y+11.5,7.7,6.6)
 edges(pos,BT,L,2)
 if not j:
  edges(pos,['ax'],R,3.2);steps(pos,'xb',K)
  txt(x+9.8,y+5.4,'×3',R,13,True)
 else: steps(pos,seq,c)
 nodes(pos,K,1.7,11.3,'x' if j==1 else '',{'x':c})
 txt(x+34.5,y+6.2,en+'  '+zh,c,15.5,True)
 txt(x+34.5,y+11.5,' – '.join(seq),K,13.3,True)
 txt(x+34.5,y+16.9,caption,G,12.1)
save('05_walks')
canvas(27)
for j,(seq,desc) in enumerate([('axcdxb','从 a 出发，两次遇到 x'),('axb','接着第二个 x 后面的 b 走')]):
 x=21+57*j
 box(x-20,1,40,25,S)
 for i,t in enumerate(seq):
  xx=x+(i-(len(seq)-1)/2)*6.3
  if not j and i==2:box(xx-2.8,9,18,7,R0,1)
  if i:arrow((xx-4.1,12.5),(xx-2.05,12.5),R if not j and i in (2,3,4) else B,1.5,scale=11)
  pt((xx,12.5),t, R if not j and i in (2,3,4) else B,2,t=='x',13)
 if j==0:
  curve([(x-9.45,10.1),(x-9.4,4.4),(x+9.4,4.4),(x+9.45,10.1)],R,1.8)
  txt(x,4.6,'同一个点',R,12.5,True)
 else:txt(x,5.7,'得到一条路',B,14.8,True)
 txt(x,21,desc,G,13)
txt(49.5,8,'删去',R,14,True)
arrow((43,12.5),(56,12.5),K,2.2,scale=19)
txt(49.5,17.3,'c, d, x',R,13,True)
save('06_shorten')

canvas(29)
for i,(title,es,cc) in enumerate([('还没加边',[],5),('加入 ab、bc',['ab','bc'],3),('再加入 ac',['ab','bc','ac'],3),('再加入 cd',EX,2)]):
 x=12.5+25*i
 box(x-11.7,1,23.4,27,S)
 pos=example_graph(0,0)
 pos={v:(x+u*.83,14.5+y*.9) for v,(u,y) in pos.items()}
 txt(x,4,title,G,13,True)
 edges(pos,es,G,2)
 if i:edges(pos,es[-(2 if i==1 else 1):],R if i==2 else T,3,z=3)
 colors={v:GR for v in pos}
 if i: colors.update({v:T for v in ('abcd' if i==3 else 'abc')})
 nodes(pos,G,1.64,11,'',colors)
 txt(x,24.9,f'{cc} 个分支',R if i==2 else K,14.2,True)
save('07_components')

canvas(32)
for j,(h,b,c) in enumerate([('删除前','连通，分支数为 1',K),('删边 ab  ·  有绕路','a → c → b，仍然连通',T),('删边 cd  ·  没有绕路','d 单独成分支，cd 是桥',R)]):
 x=17+33*j
 box(x-15.8,1,31.6,30,S)
 txt(x,4.6,h,c,14.5,True)
 pos=example_graph(x,15.5)
 del pos['e']
 edges(pos,EX,L,2.4)
 if j==0:
  edges(pos,['ab','ac','bc'],T,2.5)
  edges(pos,['cd'],R,2.5)
 if j==1:steps(pos,'acb',T)
 if j==2:edges(pos,EX[:3],K,2.3)
 if j:
  u,v='ab' if j==1 else 'cd'
  a,b1=pos[u],pos[v]
  line(a,b1,S,3,z=3)
  line(a,b1,GR,1.65,'--',3)
  mid=np.mean([a,b1],axis=0)
  dot(*mid,'×',R,1.46,R,12.8)
 nodes(pos,K,1.95,12.5,'d' if j==2 else '',{'d':R if j==2 else K})
 txt(x,27,b,G,12.8)
save('08_bridge')

for op in (False,True):
 canvas(35)
 for j in range(3):
  x=17+33*j
  box(x-15.8,1,31.6,33,S)
  head(x-12,5,j+1,['走到走不动','只看剩下的边','在 x 处插入蓝段'][j],[T,B,K][j],14.2)
  pos=bow(x,17,9.7,6.65)
  E=BT if not op else [e for e in BT if set(e)!=set('ab')]
  first='axb' if op else 'axba'
  if j!=1: edges(pos,E,L,2,ls='--')
  if j!=1: steps(pos,first,T)
  if j!=0: steps(pos,'xcdx',B)
  nodes(pos,K,1.8,12,'x' if j else 'a',{'x':B if j else K,'b':GR if j==1 else T,'a':GR if j==1 else T,'c':B if j else GR,'d':B if j else GR})
  if j==2:
   seq='axcdxb' if op else 'axcdxba'
  else:seq=first if j==0 else 'xcdx'
  txt(x,28,' → '.join(seq),[T,B,K][j],13.1 if j!=2 else 12.1,True)
  txt(x,31.5,[('停在 b' if op else '停在 a'),'从 x 出发，回到 x',('端点仍为 a 和 b' if op else '仍从 a 回到 a')][j],G,11.5)
 save('10_euler_open' if op else '09_euler_closed')

canvas(53)
for r in range(8):
 for j in range(8):
  n=knight[r][j];x=7.8+5.19*j;y=8.15+5.19*r
  fc=(K if n==1 else R if n==64 else T if n in [2,3,4] else (S if (r+j)%2 else M))
  box(x-2.55,y-2.55,5.1,5.1,fc,.35)
  txt(x,y,n,W if n<=4 or n==64 else K,14, n<=4 or n==64)
  if j==0:txt(2.7,y,r+1,GR,11)
  if r==0:txt(x,3,j+1,GR,11)
txt(26,50.3,'按访问顺序编号，左上角是第 1 行第 1 列',G,12)
box(50,2,49,49,S)
txt(74.5,6.8,'最后一跳也要合法',K,17,True)
for i in range(5):
 for j in range(5):
  x=61.5+j*6.5;y=13.3+i*6.5
  n=knight[i+2][j+1]
  box(x-3.17,y-3.17,6.34,6.34,W if (i+j)%2 else M,.46)
  if n not in [64,1,2,9,60,8,57]:txt(x,y,n,GR,11.5)
def sq(n):
 i,j=moves[n]
 return np.array([61.5+(j-2)*6.5,13.3+(i-3)*6.5])
for n,c in [(64,R),(1,T)]:
 a,b=sq(n),sq(n%64+1)
 via=np.array([a[0],b[1]])
 line(a,via,c,2.6)
 arrow(via,b+(via-b)*.375,c,2.0,sh=0,scale=13)
for n,c in [(64,R),(1,K),(2,T)]:
 dot(*sq(n),n,c,2.27,c,13)
txt(74.5,46.1,'64 → 1    下两格、右一格',R,13.7,True)
save('11_knight')
canvas(38)
for j,(h,b) in enumerate([('圈 H 经过 8 个点','橙色的两点组成 S'),('只看 H − S','剩两段，每段原有一进一出'),('看原图的 G − S','若原图还有边 37，就只剩一块')]):
 x=17+j*33;box(x-15.8,1,31.6,36,S)
 head(x-12.2,4.9,j+1,h,[K,B,T][j],14.2)
 pos=dict(zip('12345678',ring(x,19.8,10.2,8)))
 if j==2:edges(pos,['37'],T,3.4)
 edges(pos,['23','34'],B,2.8)
 edges(pos,['67','78'],B if j==0 else T,2.8)
 edges(pos,['12','45','56','81'],R if j==0 else L,2.25 if not j else 1.6,'--' if j else '-')
 co={v:(B if j==0 or v in '234' else T) for v in pos}
 co.update({'1':R if not j else GR,'5':R if not j else GR})
 nodes(pos,K,1.72,11.6,'15' if j==0 else '',co,{v:'×' if j and v in '15' else v for v in pos})
 if j==1:txt(x,19.8,'2 段',K,13,True)
 txt(x,34,b,G,12.1)
save('12_delete_cycle')
canvas(41)
for j,(h,cap) in enumerate([('蝴蝶结图','2 > 1   ⇒   无哈密顿圈'),('完全二部图 K2,3','3 > 2   ⇒   无哈密顿圈'),('四边形 K2,2','2 = 2   ⇒   这次不能排除')]):
 x=17+33*j;box(x-15.8,1,31.6,39,S)
 txt(x,4.7,h,K,14.3,True)
 if not j:
  pos=bow(x,14.7,9,5.7)
  E=BT;deleted='x'
  edges(pos,['ab','cd'],T,2.75)
  edges(pos,[e for e in E if 'x' in e],R,2.3)
 else:
  deleted='uv'
  pos={'u':(x-6,9.5),'v':(x+6,9.5)}
  pos.update({v:(x+dx,20.4) for v,dx in zip('abc',[-9,0,9] if j==1 else [-7,7])})
  edges(pos,[(a,b) for a in deleted for b in pos if b not in deleted],R,2.25)
 nodes(pos,T,1.76,12,deleted,{a:R for a in deleted})
 line((x-13,24.1),(x+13,24.1),M,1.2)
 txt(x,25.7,'删去 '+('x' if not j else 'u 和 v'),G,11.3)
 pos2={v:(a,30.7) for v,(a,b) in pos.items() if v not in deleted}
 if not j:
  pos2={v:(x+dx,30.7) for v,dx in zip('abcd',[-11,-4,4,11])};edges(pos2,['ab','cd'],T,2.4)
 nodes(pos2,T,1.7,11.7)
 txt(x,36.6,cap,R if j!=2 else K,13,True)
save('13_cuts')

canvas(43)
for j,title in enumerate(['Petersen 图','只用两条辐条？','用四条辐条？']):
 x=17+33*j
 box(x-15.8,1,31.6,41,S)
 txt(x,4.7,title,K,15,True)
 pos={f'{p}{i}':xy for p,r in [('u',12.55),('v',6.85)] for i,xy in enumerate(ring(x,20.7,r,5))}
 edges(pos,P,L,1.65)
 if j==0:
  edges(pos,P[:5],B,2.2);edges(pos,P[5:10],T,2.2);edges(pos,P[10:],G,1.85)
  co={v:B if v[0]=='u' else T for v in pos}
 elif j==1:
  edges(pos,P[1:5],B,2.65);edges(pos,P[10:12],R,3);edges(pos,[P[0]],GR,1.7,'--')
  co={v:R if v[1] in '01' else G for v in pos}
 else:
  s1=['u0','u1','v1','v4','u4'];s2=['v0','v2','u2','u3','v3']
  edges(pos,cyc(s1),B,3.1);edges(pos,cyc(s2),T,3.1)
  co={v:B if v in s1 else T for v in pos}
 nodes(pos,K,1.82,10.3,'',co)
 txt(x,35.3,['外层下标差 1，内层差 2','外层若留下 u0 到 u1 的路','略去 u0 与 v0 之间的辐条'][j],G,11.7)
 txt(x,39,['同下标之间连一条辐条','内层却没有边 v0 v1','被迫得到两个分开的五圈'][j],R if j==1 else K,12.1,True)
save('14_petersen')

canvas(32)
box(1,1,43,30,S);box(46,1,53,30,S)
txt(22.5,3.1,'8 个点，最小度为 4',K,14.6,True)
pos={i:(6.8+10.4*((i-1)%4),11.2 if i<5 else 20.6) for i in range(1,9)}
for u,v in D:
 a,b=pos[u],pos[v]
 if abs(u-v)==1:
  line(a,b,T,2.75,z=3)
 elif abs(u-v)==4:
  line(a,b,G,1.9)
 else:
  dy=(4 if v-u==2 else 7.55) * (-1 if u<=4 else 1)
  if u%4==2: dy=dy*1.14
  curve([a,(a[0]+2,a[1]+dy),(b[0]-2,b[1]+dy),b],G,1.6,z=1)
nodes(pos,T,1.89,11.9,[1,8],{}, {v:'v'+str(v) for v in pos})
txt(22.5,28.7,'绿色是一条最长路 P',T,13.3,True)
txt(72.5,4.4,'把 P 拉直，只画端点的邻边',K,14.5,True)
pos={i:(50.7+(i-1)*6.25,16.3) for i in range(1,9)}
for u,v in [(1,3),(1,4),(1,5),(4,8),(5,8),(6,8)]:
 a,b=pos[u],pos[v];d=(v-u)*2.85*(1 if u==1 else -1)
 curve([a,(a[0]+2,a[1]+d),(b[0]-2,b[1]+d),b],T if u==1 else B,2.2)
edges(pos,chain(list(pos)),G,2.3)
edges(pos,[(1,2)],T,2.9);edges(pos,[(7,8)],B,2.9)
nodes(pos,K,1.98,11.9,[1,8],{1:T,8:B},{v:'v'+str(v) for v in pos})
txt(60,9,'v8 的邻点在路上',B,12,True)
txt(84,23.6,'v1 的邻点也在路上',T,12,True)
txt(72.5,28,'v1 与 v8 没有直接相连',G,12.3)
save('15_dirac_path')

canvas(40)
box(1,1,98,38,'#F6F9FC')
for i in range(1,8):
 x=17.8+i*10.05
 if i==4:box(x-4.77,3,9.54,29.3,'#FFEBCC',1)
 txt(x,6,'i = '+str(i),R if i==4 else G,13,True)
 txt(x,11.3,'v'+str(i)+' | v'+str(i+1),R if i==4 else K,12.5,True)
 for row,success,val,c in [(0,i>=4,i,B),(1,i<=4,i+1,T)]:
  y=18.7+row*8.1
  if success:
   box(x-4.15,y-2.85,8.3,5.7,c,1)
   txt(x,y,'√  v'+str(val),W,13.2,True)
  else:txt(x,y,'×',GR,18,True)
for y,t,c in [(6,'切口编号',G),(11.3,'左点 | 右点',K),(18.7,'A   v8 连左点？',B),(26.8,'B   v1 连右点？',T)]:
 txt(3.6,y,t,c,13.1,True,'left')
line((3.6,14.7),(96.5,14.7),M,1.1)
txt(50,35.2,'第 4 列同时打 √      →      v8 连 v4，v1 连 v5',R,15,True)
save('16_dirac_slots')

canvas(43)
box(1,1,98,41,S)
head(5,5,1,'断开 v4 与 v5，接上两条跨过去的边',K,14.5)
pos={i:(10.3+(i-1)*11.3,15.9) for i in range(1,9)}
edges(pos,chain(list(pos)[:4])+chain(list(pos)[4:]),K,2.6)
edges(pos,[(4,5)],GR,1.8,'--')
for u,v,c,d in [(1,5,T,8.8),(4,8,B,-10.6)]:
 a,b=pos[u],pos[v]
 curve([a,(a[0]+1,a[1]+d),(b[0]-1,b[1]+d),b],c,2.8)
txt(68.5,5.1,'v4  →  v8',B,13,True)
txt(33.3,25.5,'v5  →  v1',T,13,True)
dot(49.85,15.9,'×',R,1.7,R,13)
nodes(pos,K,2.2,13,[1,4,5,8],{4:B,8:B,1:T,5:T},{v:'v'+str(v) for v in pos})
head(5,30,2,'沿前半段正走，沿后半段倒走，最后回到 v1',K,14.4)
order=[1,2,3,4,8,7,6,5,1]
for j,v in enumerate(order):
 x=8.1+10.5*j
 c=B if j in (3,4) else (T if j in (0,7,8) else K)
 if j:arrow((x-8,36.8),(x-2.6,36.8),B if j==4 else T if j==8 else K,2.4,scale=14)
 pt((x,36.8),'v'+str(v),c,2.16,c!=K,12.6)
save('17_dirac_cycle')

canvas(35)
for j,h in enumerate(['若圈外的 x 能接到 v1','若 x 接不到圈上任何点']):
 x=25+j*50
 box(x-24,1,48,33,S)
 txt(x,4.6,h,K,15,True)
 pos=dict(enumerate(ring(x+6.9,17.3,9.3,6,-math.pi/2),1))
 xp=(x-16,17.3)
 if not j:
  edges(pos,[(1,6)],GR,1.6,'--')
  steps(pos,[1,2,3,4,5,6],B)
  pos[0]=xp
  steps(pos,[0,1],R)
  nodes(pos,B,1.97,11.7,[0,1],{0:R},{v:('v'+str(v) if v else 'x') for v in pos})
  txt(x-12.5,24.7,'从 x 开始',R,12.3,True)
 else:
  box(x-22.6,8,18.3,18.5,R0,2)
  edges(pos,cyc(list(pos)),B,2.4)
  nodes(pos,B,1.95,11.8,[],{},{v:'v'+str(v) for v in pos})
  xp=(x-13.4,17.25)
  outer=ring(*xp,6.3,4,math.pi/4)
  for a in outer:line(a,xp,R,2.1);pt(a,'',R,1,True)
  pt(xp,'x',R,1.97,True,13)
  line((x-4.0,8),(x-4.0,26.5),GR,1.5,'--')
  txt(xp[0],xp[1]+4.5,'…',R,16,True)
 txt(x,30.3,['x 加上圈内全部点，就有 n + 1 个点','圈外至少 p/2 + 1 个点，圈内也一样'][j],R,13,True)
save('18_dirac_outside')
canvas(26)
for j,(title,caption) in enumerate([('路过 x 两次','两进、两出，度数 4'),('从 u 出发，又路过一次','多一次出发，度数 3'),('路过 v 一次，最后停下','多一次到达，度数 3')]):
 x=17+33*j;box(x-15.8,1,31.6,24,S);txt(x,4,title,K,13.6,True)
 for k,(left,right,c) in enumerate([(True,True,T),(j!=1,j!=2,B if not j else R)]):
  y=9+7*k
  if left:
   arrow((x-11,y),(x-1.7,12.5+(-.55 if k==0 else .55)),c,2.7,scale=15);pt((x-11,y),'',c,.9,True)
  if right:
   arrow((x,12.5),(x+10.4,y),c,2.7,scale=15);pt((x+11,y),'',c,.9,True)
 pt((x,12.5),'xuv'[j],K,2.14,True,13)
 txt(x,21.4,caption,T if not j else R,13.3,True)
save('09a_pairs')

# degree sum and HH example
canvas(34)
for j,(title,desc,sub) in enumerate([('先数接口','4 + 3 + 2 + 2 + 1 = 12','每条线占两个接口，共需 6 条'),('先接满 e','d、b、c、a 还缺 2、1、1、0','剩下 2 条线'),('再接满 d','补上 db、dc，所有接口用完','逐点验算，恰为 4、3、2、2、1')]):
 x=17+j*33
 box(x-15.8,1,31.6,32,S)
 head(x-12.2,4.7,j+1,title,K,14.3)
 pos={'e':(x,14),'a':(x,8.6),'d':(x,21.3),'b':(x-10,16.9),'c':(x+10,16.9)}
 if j==0:
  for i,(v,n) in enumerate(zip('edbca',[4,3,2,2,1])):
   xx=x-11.2+i*5.6
   pt((xx,20),v,K,1.85,False,12)
   for k in range(n):pt((xx,15.9-k*2.65),'',T,0.84,True)
 else:
  edges(pos,['e'+v for v in 'adbc'],T,2.2)
  if j==2:edges(pos,['db','dc'],B,2.7)
  nodes(pos,K,1.85,12,'e' if j==1 else 'ed',{'e':T,'d':B})
 txt(x,26.3,desc,K,12.5,True)
 txt(x,30.3,sub,G,11.6)
save('19_degrees')

canvas(34)
for j,(title,es,cap,c) in enumerate([('换边前',['uy','xz'],'移去 uy 和 xz',R),('换边后',['ux','yz'],'加入 ux 和 yz',T),('最后删去 u', ['yz'],'x 的度数减 1，y 不变',B)]):
 x=17+j*33
 box(x-15.8,1,31.6,32,S)
 txt(x,4.5,title,c,15,True)
 pos={'u':(x-8,10),'x':(x+8,10),'y':(x-8,22.2),'z':(x+8,22.2)}
 if j==2:del pos['u']
 edges(pos,es,c,2.8)
 if j<2:
  edges(pos,[['ux','yz'],['uy','xz']][j],L,1.7,'--')
 nodes(pos,K,1.98,13,'ux',{'x':B,'u':K})
 txt(x,28.5,cap,K,13,True)
save('20_switch')

canvas(35)
for j,(title,desc,c) in enumerate([('五边形 G','0 → 1 → 2 → 3 → 4 → 0',T),('补图 Gc','0 → 2 → 4 → 1 → 3 → 0',B),('两者合起来是 K5','每对不同的点恰好连一次',K)]):
 x=17+j*33
 box(x-15.8,1,31.6,33,S)
 txt(x,4.4,title,c,14.4,True)
 pos=dict(enumerate(ring(x,17.7,10.35,5)))
 if j!=1:edges(pos,cyc([0,1,2,3,4]),T,2.45)
 if j!=0:edges(pos,cyc([0,2,4,1,3]),B,2.45)
 nodes(pos,c,1.85,12)
 txt(x,30.4,desc,c,12.1,True)
save('21_complement')

canvas(48)
for j,(h,caption) in enumerate([('完全图 K4','每对点都有边'),('路图 P4','4 个点，3 条边'),('圈图 C5','各点的度数都为 2'),('二部图','每条边都跨过两侧'),('完全二部图 K2,3','跨侧的点对全部相连'),('星图 K1,4','一侧只有一个点')]):
 i,k=divmod(j,3);x=17+k*33;y=1+i*24
 box(x-15.8,y,31.6,22.2,S)
 txt(x,y+3.3,h,K,13.5,True)
 if j==0:simple(ring(x,y+11.5,6.2,4,math.pi/4),list(combinations(range(4),2)),B)
 elif j==1:simple([(x-10+6.67*i,y+11.5+(1.8 if i%2 else -1.8)) for i in range(4)],chain(list(range(4))),B)
 elif j==2:simple(ring(x,y+11.5,5.6,5),cyc(list(range(5))),B)
 else:
  a=[(x-6,y+7.4),(x+6,y+7.4)] if j!=5 else [(x,y+7.4)]
  b=[(x-9,y+15.1),(x,y+15.1),(x+9,y+15.1)] if j!=5 else [(x+v,y+15.1) for v in [-10,-3.3,3.3,10]]
  for u in a:
   for v in b:
    if j!=3 or abs(u[0]-v[0])<12:line(u,v,G,2.1)
  for row,c in [(a,B),(b,T)]:
   for v in row:pt(v,'',c,1.1,True)
 txt(x,y+19.3,caption,G,12.2)
save('22_families')
canvas(30)
for j,(h,n,r) in enumerate([('正四面体',4,3),('立方体',8,3),('正八面体',6,4),('正十二面体',20,3),('正二十面体',12,5)]):
 x=10+20*j; y=15.3
 box(x-9.65,1,19.3,28,S)
 txt(x,4.1,h,K,13.4,True)
 if j==0:
  pos=ring(x,y+1,8.6,3)+[(x,y+1)];es=list(combinations(range(4),2))
 if j==1:
  pos=ring(x,y,9.6,4,math.pi/4)+ring(x,y,4.7,4,math.pi/4)
  es=cyc([0,1,2,3])+cyc([4,5,6,7])+[(i,i+4) for i in range(4)]
 if j==2:
  pos=ring(x,y+1.8,9.7,3)+ring(x,y+1.8,3.5,3,math.pi/3)
  es=cyc([0,1,2])+cyc([3,4,5])+[((i+k)%3,3+i) for i in range(3) for k in [0,1]]
 if j==3:
  pos=ring(x,y,8.4,5)+ring(x,y,5.25,10)+ring(x,y,2.85,5,math.pi/5)
  es=cyc(list(range(5)))+cyc(list(range(5,15)))+cyc(list(range(15,20)))+[(i,5+2*i) for i in range(5)]+[(6+2*i,15+i) for i in range(5)]
 if j==4:
  pos=ring(x,y+1.8,9.8,3)
  for i in range(6):
   pos.append(ring(x,y+1.8,5.35 if not i%2 else 3.75,6)[i])
  pos+=ring(x,y+1.8,1.6,3,math.pi/3)
  es=cyc([0,1,2])+cyc(list(range(3,9)))+cyc([9,10,11])+[(i,3+(2*i+t)%6) for i in range(3) for t in [-1,0,1]]+[(9+i,3+(2*i+t)%6) for i in range(3) for t in [0,1,2]]
 assert len(pos)==n and all(sum(v in e for e in es)==r for v in range(n))
 simple(pos,es,B,0.52 if j>=3 else .76,1.45 if j>=3 else 1.85)
 txt(x,26.1,f'{n} 点   ·   {r} 正则',G,11.7)
save('23_solids')

canvas(33)
for j,(x,w) in enumerate([(6.5,11.5),(22,17.5),(46.2,29),(80.5,37.6)]):
 box(x-w/2,1,w,31,S)
 txt(x,4.3,'Q'+str(j+1),K,14.8,True)
 if j==0:pos={'0':(x,10),'1':(x,23)}
 elif j==1:pos={str(a)+str(b):(x-4.6+9.2*b,11.9+9.2*a) for a in [0,1] for b in [0,1]}
 else:
  pos={}
  for h in range(2 if j==3 else 1):
   cx=x if j==2 else x-9+18*h
   for k in [0,1]:
    for a in [0,1]:
     for b in [0,1]:
      v=(str(h) if j==3 else '')+str(k)+str(a)+str(b)
      if j==2:pos[v]=(x-9+18*b+(1-2*b)*5*k,7.6+17.7*a+(1-2*a)*5.1*k)
      else:pos[v]=(cx-5.9+11.8*b+(1-2*b)*3.45*k,10.4+12.2*a+(1-2*a)*3.6*k)
 es=[(u,v) for u,v in combinations(pos,2) if sum(a!=b for a,b in zip(u,v))==1]
 assert len(es)==(j+1)*2**j
 if j!=3:
  edges(pos,es,B,1.95)
  nodes(pos,B,2.1 if j==2 else 1.97,10 if j==2 else 11.5)
 else:
  for u,v in es:
   if u[0]==v[0]:line(pos[u],pos[v],B,1.8,z=4)
   else:
    a,b=pos[u],pos[v]
    d=(-1 if u[-2]=='0' else 1)*(3.9+1.7*int(u[-1]))
    if u[1]=="1": d=-1*d*.42
    curve([a,(a[0]+5,a[1]+d),(b[0]-5,b[1]+d),b],T,1.35)
  for a in pos.values():pt(a,'',B,.64,True)
 txt(x,29,'二进制 '+str(j+1)+' 位' if j<3 else '两个 Q3 的对应点相连',G,10.5 if j==0 else 12.3)
save('24_cubes')
