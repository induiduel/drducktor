import json, re, sys
H=18
def bos(W):
    return [['#']*W] + [['.']*W for _ in range(14)] + [['#']*W for _ in range(3)]
def put(g,x,y,ch): g[y][x]=ch
def blok(g,x0,x1,y0,y1,ch='#'):
    for y in range(y0,y1+1):
        for x in range(x0,x1+1): g[y][x]=ch

# her parça: (W, ızgara, ekler(ox)->dict, betik(ox, pi)->list)
def segStart():
    g=bos(4); put(g,1,14,'K'); put(g,2,14,'D')
    return 4,g,{},lambda o,P:[]
def segA():
    g=bos(12); put(g,2,15,'L'); put(g,5,15,'S'); put(g,8,15,'Z'); put(g,9,15,'Z'); put(g,3,14,'r'); put(g,6,14,'b')
    def s(o,P): return [{'k':['git',o+1],'d':['git',o+0.6]},{'k':['atla',o+3.5],'d':['atla',o+3.4]},{'k':['atla',o+6.6],'d':['atla',o+6.5]},{'k':['atla',o+10.8],'d':['atla',o+10.6]},{'k':['git',o+11.6],'d':['git',o+11]}]
    return 12,g,{},s
def segB():
    g=bos(12); blok(g,4,8,10,10); blok(g,6,6,11,14,'F'); put(g,10,11,'u'); put(g,1,11,'t'); blok(g,9,9,13,14); put(g,9,12,'C')
    # sandık önemli ödül: kıyıdan uzak, iki karelik kaide üstünde (zıplamadan alınmaz)
    def s(o,P): return [{'k':['git',o+0.6],'d':['git',o+1.3]},{'d':['at',1,10]},{'d':['dur',30]},{'k':['git',o+7.6],'d':['git',o+8.0]},{'k':['atla',o+9.4]},{'d':['atla',o+9.5]},{'k':['atla',o+11.4],'d':['atla',o+11.8]}]
    return 12,g,{},s
def segC():
    g=bos(12); put(g,3,14,'B')
    def e(o,P): return {'plakalar':[{'x':o+7,'y':14,'grup':1}],'platformlar':[{'x':o+10,'y':11,'w':1,'h':4,'bx':o+10,'by':7,'grup':1,'tur':'gecit'}]}
    def s(o,P): return [{'k':['git',o+1.3],'d':['git',o+0.4]},{'k':['git',o+6.69]},{'k':['dur',80],'d':['git',o+5.6]},{'k':['atla',o+9.3]},{'d':['atla',o+9]},{'k':['git',o+11.6],'d':['git',o+11]}]
    return 12,g,e,s
def segD():
    g=bos(16); blok(g,6,15,10,14); put(g,9,9,'6')
    def e(o,P): return {'platformlar':[{'x':o+4,'y':14.5,'w':2,'h':0.5,'bx':o+4,'by':10,'grup':0,'salinim':True,'hiz':80},{'x':o+12,'y':6,'w':1,'h':4,'bx':o+12,'by':2,'grup':2,'tur':'gecit'}]}
    def s(o,P):
        i=P[0]
        return [{'k':['git',o+3.4],'d':['git',o+2.6]},{'k':['plat',i,14.5],'d':['plat',i,14.5]},{'k':['atla',o+5.3],'d':['atla',o+4.7]},{'k':['plat',i,10],'d':['plat',i,10]},{'k':['git',o+7.5],'d':['git',o+6.8]},{'k':['git',o+11],'d':['git',o+10.4]},{'k':['dur',100]},{'k':['git',o+15.4],'d':['git',o+14.8]},{'k':['git',o+16.8],'d':['git',o+16.3]}]
    return 16,g,e,s
def segE():
    g=bos(16); put(g,1,14,'V'); blok(g,2,15,10,14)
    def e(o,P): return {'carklar':[{'x':o+6,'y':9,'gecit':{'x':o+10,'y':6,'w':1,'h':4,'bx':o+10,'by':2}}]}
    def s(o,P): return [{'k':['git',o+1.5],'d':['git',o+0.4]},{'k':['dur',70]},{'k':['git',o+4]},{'d':['git',o+1.5]},{'d':['dur',70]},{'d':['git',o+3.2]},{'k':['git',o+6.5]},{'k':['bas',125,1]},{'k':['git',o+12.5]},{'d':['git',o+13.2]},{'k':['git',o+15.4],'d':['git',o+14.8]},{'k':['git',o+16.8],'d':['git',o+16.3]}]
    return 16,g,e,s
def segF():
    # halat bölümünün 4..34. sütunları, solda 3 sütun yaklaşma payı
    D=3; W=31+D; g=bos(W)
    def bl(x0,x1,y0,y1,ch='#'): blok(g,x0+D,x1+D,y0,y1,ch)
    bl(-D,W-1-D,15,17)
    bl(4,9,15,15,'L')
    bl(1,2,12,14)
    bl(12,12,12,14); bl(13,13,10,14); bl(14,16,8,14)
    put(g,15+D,7,'B')
    bl(23,30,8,8)
    put(g,6+D,12,'r'); put(g,7+D,12,'b'); put(g,11+D,13,'r'); put(g,21+D,13,'b')
    put(g,0+D,10,'t')
    def e(o,P): return {'halatlar':[{'ax':o+D+6,'ay':1,'x':o+D+4,'y':10,'w':6}],'makaralar':[{'ax':o+D+17,'ay':11,'bx':o+D+21,'by':11,'w':2,'menzil':3,'ustY':2}]}
    def s(o,P):
        r=lambda v:o+D+v-4
        return [{'k':['git',r(3.7)],'d':['git',r(2.6)]},
          {'k':['atla',r(5.6)]},{'d':['git',r(3.7)]},{'d':['atla',r(5.3)]},
          {'k':['at',1,30]},{'k':['dur',100]},
          {'k':['git',r(7.5)],'d':['git',r(7.5)]},{'k':['git',r(14.5)],'d':['git',r(14.8)]},
          {'k':['atla',r(16.5)],'d':['atla',r(16.5)]},{'k':['atla',r(17.5)],'d':['atla',r(17.5)]},{'k':['atla',r(18.4)],'d':['atla',r(18.3)]},
          {'k':['git',r(20.95)]},{'k':['dur',90]},{'k':['atla',r(25.8)],'d':['git',r(20.3)]},{'k':['atla',r(28.5)]},
          {'d':['git',r(20.55)]},{'d':['atla',r(25.9)]},{'d':['atla',r(27.8)]},
          {'k':['git',o+W-0.6],'d':['git',o+W-1.2]},{'k':['git',o+W+0.8],'d':['git',o+W+0.3]}]
    return W,g,e,s
def segG():
    g=bos(12); put(g,2,14,'B'); put(g,4,14,'3'); blok(g,6,10,15,15,'Z')
    def e(o,P): return {'kopruler':[{'x':o+6,'y':15,'uz':5,'yon':1,'grup':3}]}
    def s(o,P): return [{'k':['git',o+1.2],'d':['git',o+0.4]},{'k':['git',o+3.69]},{'k':['dur',90],'d':['git',o+2.8]},{'k':['atla',o+7.2]},{'d':['atla',o+6.8]},{'k':['git',o+11.6],'d':['git',o+11]}]
    return 12,g,e,s
def segH():
    g=bos(12); blok(g,5,7,12,14); put(g,6,11,'M')
    def s(o,P): return [{'k':['git',o+1.5],'d':['git',o+0.6]},{'k':['at',1,'ATIS']},{'k':['dur',60]},{'k':['git',o+3.7]},{'k':['atla',o+6.2]},{'d':['git',o+3.7]},{'d':['atla',o+5.6]},{'k':['atla',o+9.5],'d':['atla',o+9]},{'k':['git',o+11.6],'d':['git',o+11]}]
    return 12,g,{},s
def segI():
    g=bos(12); put(g,2,14,'T'); put(g,5,15,'Z'); put(g,8,15,'S'); put(g,9,15,'S'); put(g,8,13,'k')
    def s(o,P): return [{'k':['git',o+1.2],'d':['git',o+0.4]},{'k':['git',o+4.75]},{'d':['git',o+3.5]},{'k':['atla',o+7.1]},{'d':['atla',o+7]},{'k':['atla',o+11],'d':['atla',o+10.6]},{'k':['git',o+11.6],'d':['git',o+11]}]
    return 12,g,{},s
def segZ():
    g=bos(8); put(g,3,14,'f'); put(g,5,14,'d'); put(g,1,11,'t'); put(g,6,11,'t')
    def s(o,P): return [{'k':['git',o+3.5],'d':['git',o+5.5]}]
    return 8,g,{},s

SEG={'A':segA,'B':segB,'C':segC,'D':segD,'E':segE,'F':segF,'G':segG,'H':segH,'I':segI}
def uret(id_,ad,tema,sira,karanlik,hikaye,atis):
    parcalar=[segStart()]+[SEG[c]() for c in sira]+[segZ()]
    W=sum(p[0] for p in parcalar)+2
    g=[['#']*W for _ in range(H)]
    ek={'platformlar':[],'plakalar':[],'kopruler':[],'halatlar':[],'makaralar':[],'carklar':[]}
    betik=[]; o=1
    for (w,pg,e,s) in parcalar:
        for y in range(H):
            for x in range(w): g[y][o+x]=pg[y][x]
        P=[]
        if e:
            d=e(o,None)
            for k,v in d.items():
                if k=='platformlar': P=list(range(len(ek['platformlar']),len(ek['platformlar'])+len(v)))
                ek[k]+=v
        for st in s(o,P):
            for kk in ('k','d'):
                if kk in st and st[kk][0]=='at' and st[kk][2]=='ATIS': st[kk][2]=atis
            betik.append(st)
        o+=w
    harita=[''.join(r) for r in g]
    return {'id':id_,'ad':ad,'tema':tema,'karanlik':karanlik,'hikaye':hikaye,'harita':harita,**{k:v for k,v in ek.items() if v}},betik

atis=int(sys.argv[1]) if len(sys.argv)>1 else 12
B=[uret('sinama1','Sınama I: Orman Yolu','orman','ABCDEFGHI',False,'Sınama yolu: bütün maddeler ve düzenekler sırayla. Sıvılar, ateş perdesi, plaka, asansör, buhar, halat, köprü, canavar, taş ve kütük.',atis),
   uret('sinama2','Sınama II: Tapınak','tapinak','CGAIBHDEF',False,'Tapınakta aynı sınavlar başka sırayla: önce düzenekler, sonra maddeler.',atis),
   uret('sinama3','Sınama III: Kuru Vadi','kuru','EFHAGCIBD',False,'Kuru vadide buhar ve halat önde; canavar seni bekliyor.',atis),
   uret('sinama4','Sınama IV: Zifiri Karanlık','karanlik','IHGFEDCBA',True,'Hepsi bir arada, ters sırayla ve karanlıkta. Meşaleleri yak!',atis)]
def ts(v,ind=0):
    return json.dumps(v,ensure_ascii=False)
out="/** Sınama bölümleri: her biri bütün madde ve düzenekleri farklı sırada içerir (üreteç: python3 scripts/atessu2-sinama-uret.py 37). */\nimport type { BolumTanim } from './levels';\nimport type { Adim } from './senaryo';\n\nexport const SINAMA_BOLUMLERI: BolumTanim[] = [\n"
for b,_ in B:
    out+="  {\n"
    for k in ['id','ad','tema','karanlik','hikaye']:
        out+=f"    {k}: {json.dumps(b[k],ensure_ascii=False)},\n".replace('"',"'") if k!='karanlik' else f"    karanlik: {'true' if b[k] else 'false'},\n"
    out+="    harita: [\n"+''.join(f"      '{r}',\n" for r in b['harita'])+"    ],\n"
    for k in ['platformlar','plakalar','kopruler','halatlar','makaralar','carklar']:
        if k in b: out+=f"    {k}: {json.dumps(b[k])},\n"
    out+="  },\n"
out+="];\n\nexport const SINAMA_COZUMLERI: Record<string, Adim[]> = {\n"
for b,s in B:
    out+=f"  {b['id']}: [\n"+''.join("    "+json.dumps(x,ensure_ascii=False)+",\n" for x in s)+"  ],\n"
out+="};\n"
out=re.sub(r'"(\w+)":',r'\1: ',out)
out=out.replace('"',"'").replace('true','true')
open(__import__('os').path.join(__import__('os').path.dirname(__file__),'..','src','atessu2','sinamaBolumleri.ts'),'w').write(out)
print('ok', [len(b['harita'][0]) for b,_ in B])
