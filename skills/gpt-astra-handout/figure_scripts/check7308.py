from itertools import combinations
from collections import Counter
knight = [
[50,11,24,63,14,37,26,35],
[23,62,51,12,25,34,15,38],
[10,49,64,21,40,13,36,27],
[61,22,9,52,33,28,39,16],
[48,7,60,1,20,41,54,29],
[59,4,45,8,53,32,17,42],
[6,47,2,57,44,19,30,55],
[3,58,5,46,31,56,43,18]]
moves={n:(i+1,j+1) for i,r in enumerate(knight) for j,n in enumerate(r)}
assert sorted(moves)==list(range(1,65))
for n in moves:
 a,b=moves[n],moves[n%64+1]
 assert sorted(abs(x-y) for x,y in zip(a,b))==[1,2],(n,a,b)
print('knight tour verified')
P=[(f'u{i}',f'u{(i+1)%5}') for i in range(5)]+[(f'v{i}',f'v{(i+2)%5}') for i in range(5)]+[(f'u{i}',f'v{i}') for i in range(5)]
V=set(sum((list(e) for e in P),[]))
def comps(V,E):
 v=set(V); c=0
 while v:
  c+=1
  seen={v.pop()}
  while seen:
   x=seen.pop()
   for e in E:
    if x in e:
     for y in e:
      if y in v:
       v.remove(y)
       seen.add(y)
 return c
def ham(V,E):
 nei={u:{v for v in V if (u,v) in E or (v,u) in E} for u in V}
 def rec(path):
  if len(path)==len(V):
   if path[-1] in nei[path[0]]:
    yield path
  for v in nei[path[-1]]-set(path): yield from rec(path+[v])
 return list(rec([min(V)]))
print('Petersen',len(ham(V,P)))
print('max c(G-S)',[max(comps(V-set(S),P) for S in combinations(V,i)) for i in range(1,len(V))])
D=list(combinations(range(1,5),2))+list(combinations(range(5,9),2))+[(1,5),(2,6),(3,7),(4,8),(4,5)]
print('Dirac',Counter(sum((list(e) for e in D),[])))
print('cycles',len(ham(range(1,9),D)))
