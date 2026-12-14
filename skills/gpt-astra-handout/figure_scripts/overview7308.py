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
for y1,y2,c in [(19,15,T),(19,23,T),(35,31.3,R),(35,40.15,B)]:
 curve([(51,y1),(57,y1),(54,y2),(60,y2)],c,2.9)
box(3,19.4,17.7,14.2,K,2,z=3)
txt(11.9,23.9,'一趟走完',W,18,True)
txt(11.9,29.2,'要走完什么？','#D8E3F0',13)
for y,h1,h2,c in [(19,'每条边恰好一次','欧拉与半欧拉   ·   26.81',T),(35,'每个点恰好一次','哈密顿圈   ·   26.83',B)]:
 box(27,y-5.5,25,11,c,1.4,z=3);txt(39.5,y-1.8,h1,W,15.6,True);txt(39.5,y+2.3,h2,W,12.6)
for y,t in [(6.8,'§25   看图    →    邻域和度数    →    握手定理、度序列'),(48.2,'§26   走图    →    路与圈    →    连通分支、桥、割点')]:
 box(27,y-2.6,69,5.2,'#ECF1F6',1,z=3)
 txt(29,y,t,G,13,False,'left')
for y,t,c,fc in [(15,'26.82    闭迹    ⇔    0 个奇点',T,T0),(23,'26.82    开迹    ⇔    2 个奇点',T,T0),(31.3,'26.85   分支数 > 删点数  ⇒  无解',R,R0),(40.15,'26.86   最小度 ≥ p/2  ⇒  有解',B,B0)]:
 if y<30:
  box(58,y-3.1,38,6.2,fc,1,z=3);txt(77,y,t,c,13.3,True)
 else:
  box(58,y-3.95,38,7.9,fc,1,z=3);txt(77,y-1.52,t,c,13.3,True)
txt(77,33.05,'至少删一个点，也至少留一个点',R,10.8,False)
txt(77,41.95,'p 是全图点数，p ≥ 3',B,10.8,False)
txt(39.5,26.6,'先检查连通性',T,12,True)
txt(39.5,42.9,'26.84   骑士巡游',B,11.7,True)
save('01_overview')
