# Builds one standalone preview HTML (sample data, no backend). Run from the project root: python3 scripts/build-preview.py out.html
import base64,io,json,re,sys,os
from PIL import Image
os.chdir('public')
def b64(p,m):return f"data:{m};base64,"+base64.b64encode(open(p,'rb').read()).decode()
def img(p,w=480):
    im=Image.open(p).convert('RGB');im.thumbnail((w,w*2));b=io.BytesIO();im.save(b,'JPEG',quality=74);return "data:image/jpeg;base64,"+base64.b64encode(b.getvalue()).decode()
M='media/products/'
bg=img('media/background/site-background.jpg',1000);hp=img('media/background/hero-poster.jpg',540);hero=b64('media/background/hero.mp4','video/mp4')
def P(s,n,pr,col,d,po):return dict(id=s,slug=s,name=n,category='livestock',price=pr,unit='each',bg_color=col,description=d,available=True,image=img(M+s+'/image.jpg'),video=b64(M+s+'/video.mp4','video/mp4') if s!='cow' else '__HERO__',poster=img(M+s+'/'+po))
pr=[P('pig','Pigs',1800,'#10291d','Weaners and finishers from healthy herds.','poster-piglets.png'),P('cow','Cows',14000,'#0d1a14','Beef and dairy cattle from local farms.','poster.jpg'),P('chicken','Chickens',150,'#13291c','Layers and broilers, live birds.','poster.jpg'),
P('goat','Goats',2200,'#0f2619','Boer and indigenous goats.','poster.jpg'),P('sheep','Sheep',2400,'#122418','Woolled and meat sheep.','poster.jpg'),P('rabbit','Rabbits',600,'#0c2016','Breeding and meat rabbits.','poster.jpg')]
for s,n,p,u in [('boerewors','Boerewors',95,'kg'),('biltong','Biltong',320,'kg'),('farmers-meal','Farmers meal',280,'50 kg bag')]:
    pr.append(dict(id=s,slug=s,name=n,category='processed' if s!='farmers-meal' else 'finished',price=p,unit=u,bg_color='#14261a',description='Picture and video coming soon.',available=True,image=None,video=None,poster=None))
cfg=dict(banks=['Absa','Capitec','FNB','Nedbank','Standard Bank','TymeBank'],hero=hero,heroPoster=hp)
posts=[dict(id=1,body='Weaner pigs ready for collection from the Vhembe district next week.',created_at='2026-11-28T08:00:00Z',businesses=dict(name='Sample Farm Co'))]
shim="""const __c=%s,__p=%s,__o=%s;__p.forEach(x=>{if(x.video==='__HERO__')x.video=__c.hero});const __J=(o,s=200)=>Promise.resolve(new Response(JSON.stringify(o),{status:s,headers:{'Content-Type':'application/json'}}));const __f=window.fetch.bind(window);
window.fetch=(u,o={})=>{if(typeof u!=='string'||!u.startsWith('/api'))return __f(u,o);const p=u.slice(4),b=o.body?JSON.parse(o.body):{};
if(p==='/config')return __J(__c);if(p==='/products')return __J(__p);if(p==='/posts')return __J(__o);
if(p==='/checkout')return __J({id:'o1',total:(b.items||[]).reduce((a,i)=>a+i.qty*((__p.find(x=>x.id===i.id)||{}).price||0),0)});
if(p==='/pay/start')return __J({ref:'SBX-DEMO01',message:'Approval request sent to '+b.bank+'. Approve it in your banking app.'});
if(p==='/pay/approve')return __J({status:b.decision==='decline'?'failed':'paid'});if(p==='/support')return __J({ok:true});
if(p==='/track')return __J({status:'paid',total:600,created_at:new Date().toISOString()});
if(p==='/signup')return __J({token:'d',user:{name:b.name||'Demo',role:b.role}});if(p==='/login')return __J({token:'d',user:{name:'Demo',role:'customer'}});return __J({error:'Not available in preview'},404)};
"""%(json.dumps(cfg),json.dumps(pr),json.dumps(posts))
css=open('css/styles.css').read().replace('url(/media/background/site-background.jpg)','url('+bg+')')
html=open('index.html').read();logo=b64('media/brand/logo.svg','image/svg+xml')
html=re.sub(r'<link rel="stylesheet"[^>]*>','<style>'+css+'</style>',html).replace('<script src="/js/app.js"></script>','<script>'+shim+open('js/app.js').read()+'</script>')
html=html.replace('src="/media/brand/logo.svg"','src="'+logo+'"').replace('href="/favicon.svg"','href="'+logo+'"').replace('<link rel="apple-touch-icon" href="/media/brand/logo.svg">','')
html=html.replace('href="/terms.html"','href="#/support"').replace('href="/privacy.html"','href="#/support"').replace('<a href="/admin.html">Admin</a>','')
open(sys.argv[1],'w').write(html);print(len(html)//1024,'KB')
