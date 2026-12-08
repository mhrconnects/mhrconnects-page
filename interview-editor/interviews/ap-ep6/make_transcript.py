import json,re
S='/tmp/claude-0/s/432386567936/scratchpad/'
D='/home/user/mhrconnects-page/interview-editor/interviews/ap-ep6/'
old=json.load(open(S+'lines2.json'))
def R(a,b):return list(range(a,b+1))
OLD_HOST=set([183,1,3,5,7,13,16,22,23,32,33,40,41,49,53,58,80,81,85,94,95,96,97,98,99,106,107,116,119,126,141,142,143,153,154,162,163,173,174,190,198,199,200,201,202,203]+R(236,241))
NW=[]
for n,o in (('ap-before',0),('ap-after',323.74)):
    for t,a,b in json.load(open(S+f'{n}.words3.json')): NW.append([t,round(a+o,2),round(b+o,2)])
ost=[l[0][1] for l in old]; oend=[l[-1][2] for l in old]
def oldidx(t):
    k=0
    for i,s in enumerate(ost):
        if s-0.2<=t: k=i
    return k+1
# keep ranges in seconds (from the approved cut)
KR=[(0,oend[60]+0.1),(ost[79]-0.1,oend[113]-0.15),(ost[115]-0.2,oend[208]+0.1),(ost[235]-0.2,744.5)]
def inkeep(t):return any(a<=t<b for a,b in KR)
BOUND=[b for r in KR for b in r]
for w in NW:
    m=(w[1]+w[2])/2
    w.append('h' if oldidx(m) in OLD_HOST else 'g')
lines=[];cur=[]
def flush():
    global cur
    if cur: lines.append(cur); cur=[]
for i,w in enumerate(NW):
    if cur:
        p=cur[-1]; gap=w[1]-p[2]
        crossb=any(p[1]<b<=w[1] for b in BOUND)
        spk=w[3]!=p[3] and len(cur)>=2
        end=p[0][-1] in '.?!' and len(cur)>=2
        if crossb or gap>0.6 or end or spk or len(cur)>=12 or (len(cur)>=8 and gap>0.25): flush()
    cur.append(w)
flush()
# speaker per line = majority
BAD=re.compile(r'^(fuck|fucking|shit)$',re.I)
BLEEPS=[];out=[];keep=[]
def fmt(t):
    ms=int(round(t*1000));return f"{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02},{ms%1000:03}"
words={}
for i,l in enumerate(lines,1):
    h=sum(1 for w in l if w[3]=='h'); spk='MHRCONNECTS' if h*2>len(l) else 'AP'
    ws=[]
    for w in l:
        t=w[0]; core=re.sub(r'[^A-Za-z]','',t)
        if BAD.match(core):
            if inkeep(w[1]): BLEEPS.append((round(w[1]-0.05,2),round(w[2]+0.05,2)))
            t=t.replace(core,core[0]+'*'*(len(core)-1))
        ws.append([t,w[1],w[2]])
    txt=' '.join(w[0] for w in ws).replace(' -','-').replace('out -','out-')
    for a,b in (('a prepared kebab in Naan','a koobideh kebab and naan'),('Fans you had','Fantz, you had'),('You know, fans, he','You know, Fantz, he'),('a one-trick track suit','a Montirex tracksuit')):
        txt=txt.replace(a,b)
    txt=txt[0].upper()+txt[1:]
    out.append(f"{i}\n{fmt(l[0][1])} --> {fmt(l[-1][2])}\n{spk}: {txt}\n")
    words[str(i)]=ws
    if inkeep((l[0][1]+l[-1][2])/2): keep.append(i)
open(D+'transcript.srt','w').write('\n'.join(out))
json.dump(words,open(D+'words.json','w'))
def nidx(k):  # old line index -> new line index starting at/after it
    t=ost[k-1]-0.3
    for i,l in enumerate(lines,1):
        if l[-1][2]>t+0.3: return i
def ranges(xs):
    xs=sorted(xs);r=[];s=p=xs[0]
    for x in xs[1:]:
        if x==p+1:p=x;continue
        r.append(f"{s}-{p}" if s!=p else str(s));s=p=x
    r.append(f"{s}-{p}" if s!=p else str(s));return ', '.join(r)
cfg=json.load(open(D+'config.json'))
cfg['keep']=ranges(keep)
cfg['teaser']=nidx(124)
cfg['nameTagLine']=nidx(9)
cfg['chapters']={str(nidx(int(k))):v for k,v in cfg['chapters'].items()}
cfg['quotes']={str(nidx(int(k))):v for k,v in cfg['quotes'].items()}
cfg['stickers']={str(nidx(int(k))):v for k,v in cfg['stickers'].items()}
cfg['sections']={str(nidx(int(k))):v for k,v in cfg['sections'].items()}
cfg['callback']['line']=nidx(124)
json.dump(cfg,open(D+'config.json','w'),indent=1,ensure_ascii=False)
json.dump(BLEEPS,open(S+'bleeps.json','w'))
print(cfg['keep']);print('BLEEPS',BLEEPS)
for k in ['teaser','nameTagLine']:print(k,cfg[k])
print(cfg['quotes'],cfg['stickers'],cfg['sections'],cfg['callback'])
