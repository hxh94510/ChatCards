"""Build a small playable shell and immutable on-demand data shards from the public nickname pool."""
from pathlib import Path
import json,hashlib,base64,datetime,gzip,sys
root=Path(__file__).resolve().parent
source=Path(sys.argv[1]) if len(sys.argv)>1 else root/'pool.js'
raw=source.read_bytes()
db=json.loads(raw.decode('utf-8-sig').strip()[9:-1])
from rerate import rerate
rerate(db)
cards,line=db['cards'],db['line']
def read(n):return (root/n).read_text(encoding='utf-8-sig')
def compact(x):return json.dumps(x,ensure_ascii=False,separators=(',',':'))
def digest(b):return hashlib.sha256(b).hexdigest()[:16]
version='v2-'+digest(raw+(root/'rerate.py').read_bytes().replace(b'\r\n',b'\n'))
out=root/'data'/version
out.mkdir(parents=True,exist_ok=True)
B=128;W=1024
buckets=[[] for _ in range(B)]
counts={};occ=[[] for _ in cards];years=[set() for _ in cards]
for pos,(idx,m) in enumerate(line):
 occ[idx].append([pos,m]);years[idx].add((datetime.datetime(2020,1,1)+datetime.timedelta(minutes=m)).year)
def write(name,obj):
 b=compact(obj).encode()
 (out/name).write_bytes(b)
 return len(gzip.compress(b,compresslevel=6))
sizes=[]
for idx,c in enumerate(cards):
 k,n,t,at,num,r,v,tags,first,mask=c
 b=int(k[:2],16)%B
 labels=['base','p'+str(n)]+['y'+str(y) for y in sorted(years[idx])]
 labels+=['t'+str(j) for j in range(4) if mask>>j&1]
 if int(at[11:13])<5:labels.append('t4')
 labels+=['t'+str(j+5) for j,x in enumerate(v) if x>=55]
 if r>=3:labels.append('t11')
 for l in labels:
  if l not in counts:counts[l]=[[0]*B for _ in range(5)]
  counts[l][r][b]+=1
 assert occ[idx][0][0]==first and len(occ[idx])==num
 buckets[b].append([idx,c,labels[2:],occ[idx] if num>1 else None])
for b,rows in enumerate(buckets):sizes.append(write('c%d.json'%b,rows))
for pos in range(0,len(line),W):
 lo=max(0,pos-5)
 write('l%d.json'%(pos//W),[[m,cards[i][1],cards[i][2]] for i,m in line[lo:pos+W+5]])
meta=dict(names=db['names'],stats=db['stats'],version=version,buckets=B,window=W,counts=counts)
# The small UR catalogue can be browsed without downloading every common card.
write('ur.json',[row for rows in buckets for row in rows if row[1][5]==4])
script='const DB='+compact(meta)+';\n'+';\n'.join(read(n) for n in ['pack.js','reveal.js','play.js'])
assert '</script' not in script.lower()
sha=base64.b64encode(hashlib.sha256(script.encode()).digest()).decode()
html=read('shell.html').replace("connect-src 'none';","connect-src 'self'; script-src 'sha256-"+sha+"';")
html=html.replace('<link rel="stylesheet" href="style.css?v=2" />','<style>'+read('style.css')+'</style>')
html=html[:html.index('<script src="pool.js"')]+'<script>'+script+'</script>\n  </body>\n</html>\n'
(root/'index.html').write_bytes(html.encode())
print('shell gzip',len(gzip.compress(html.encode(),compresslevel=6)),'card shard gzip min/avg/max',min(sizes),sum(sizes)//B,max(sizes),'version',version)


