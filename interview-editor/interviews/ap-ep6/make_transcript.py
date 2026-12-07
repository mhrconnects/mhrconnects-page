import json
D='/home/user/mhrconnects-page/interview-editor/interviews/ap-ep6/'
lines=json.load(open('/tmp/claude-0/s/432386567936/scratchpad/lines2.json'))
def R(a,b):return list(range(a,b+1))
HOST=set([183,1,3,5,7,13,16,22,23,32,33,40,41,49,53,58,80,81,85,94,95,96,97,98,99,106,107,116,119,126,141,142,143,153,154,162,163,173,174,190,198,199,200,201,202,203]+R(236,241))
KEEP=R(1,61)+R(80,114)+R(116,209)+R(236,260)
FIX={2:"AP Lumberjack.",15:"Yeah, I don't really analyse them, I go to them all the time.",25:"I have a good, long eight-week camp.",26:"Strength and conditioning,",
32:"So a lot of future boxers out there, yeah?",45:"So yeah, just in and around boxing in a more media capacity, but you",46:"know, I keep saying, Derek Chisora says this is Rocky 1, this is",
105:"people close to you might criticise, but f*** the criticism and go for it.",133:"Anyway, I'm going to have a double smash burger.",134:"I'm going to have a 12-inch pizza.",
135:"I'm going to have a koobideh kebab and naan.",137:"I'm going to have a full f***ing feast by myself, bro.",149:"I had my family watching right next to the stage.",
159:"He ended up quitting. He says, 'Oh, my face, my face,' but that was",160:"He just quit. He had no heart, man.",162:"I thought in boxing, all the press conferences and all,",163:"it was all fake beef, right?",
164:"Most of it is",165:"genuine, man. You know, he called me out.",170:"A lot of people are invested in this fight, man.",206:"For some people, it might hit.",118:"Yeah, you quit, man. That's my shortest fight, can I say.",121:"Yeah, you go… though.",131:"That's the real question.",178:"Good job. That's a real question.",181:"We're licking off shots around here, man.",184:"I work for a company, I work for a corporate company.",
244:"Make you feel like a failure? Because the small-minded",245:"people... the thing is, people don't like seeing other",246:"people succeed. Rarely you find someone",247:"who wants other people to succeed.",
251:"And at the end of the day, all success comes from Allah.",252:"You know, if Allah wanted to do something, or to harm,",253:"then He'd be able to do it.",254:"There's a thousand people that want to save you from that, they won't",255:"be able to save you.",257:"If a thousand people wanted to hurt you or do something, and",258:"Allah wanted to save you, Allah would be able to save you.",259:"End of story. Forget the haters, man, forget about the background noise, do what"}
def fmt(t):
    ms=int(round(t*1000));return f"{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02},{ms%1000:03}"
out=[]
for i,l in enumerate(lines,1):
    txt=FIX.get(i,' '.join(w[0] for w in l))
    txt=txt[0].upper()+txt[1:]
    who='MHRCONNECTS' if i in HOST else 'AP'
    out.append(f"{i}\n{fmt(l[0][1])} --> {fmt(l[-1][2])}\n{who}: {txt}\n")
open(D+'transcript.srt','w').write('\n'.join(out))
def ranges(xs):
    xs=sorted(xs);r=[];s=p=xs[0]
    for x in xs[1:]:
        if x==p+1:p=x;continue
        r.append(f"{s}-{p}" if s!=p else str(s));s=p=x
    r.append(f"{s}-{p}" if s!=p else str(s));return ', '.join(r)
cfg={"title":"AP — before and after his last fight","keep":ranges(KEEP),"source":"ap-ep6","host":"MHRCONNECTS","hostLabel":"MHRCONNECTS",
"guest":{"name":"AP","role":"Boxer"},"motto":"Real people, real talk","teaser":124,"hook":["He called it.","Round 2 stoppage"],
"chapters":{"1":"Meet AP","7":"Why he started boxing","22":"Fight camp","32":"Starting boxing at 33","41":"Five years from now","80":"Fight-day prediction","85":"Fight nerves","95":"Scared of failing?","116":"After the fight","141":"What if he'd lost?","153":"Trash talk in the ring","173":"Retiring from boxing","190":"Message to the young lads","198":"Do interviews help?","236":"Comparing yourself to others"},
"quotes":{"82":["Outbox him,","outclass him"],"113":["Treat them like","diamonds"],"245":["People don't like","seeing others succeed"]},
"stickers":{"34":{"text":"Started boxing at 33","sub":"Overweight · bucket list","side":"left"},"50":{"text":"16+ fights","sub":"Started at 33","side":"left"},"175":{"text":"Retired","sub":"After 16 fights","side":"right"}},
"maxGap":999,"stickerStyle":"glass","hookPosition":"bottom","quotePunchIn":True,"nameTagLine":9,
"sections":{"5":["Before the fight","Fight day · his last ever bout"],"116":["After the fight","Straight after the final bell"]},
"callback":{"line":124,"said":"I'm going to outclass him","result":"Round 2 stoppage","side":"left"},
"subscribeAt":[90,300],"thumbnail":None,"captionFixes":{}}
json.dump(cfg,open(D+'config.json','w'),indent=1,ensure_ascii=False)
print(cfg['keep'])

json.dump({str(i):[[w[0],w[1],w[2]] for w in l] for i,l in enumerate(lines,1)},open(D+'words.json','w'))
