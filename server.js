require('dotenv').config();
const express=require('express'),path=require('path'),crypto=require('crypto'),helmet=require('helmet'),cors=require('cors'),compression=require('compression');
const rateLimit=require('express-rate-limit'),bcrypt=require('bcryptjs'),jwt=require('jsonwebtoken'),multer=require('multer');
const {createClient}=require('@supabase/supabase-js');
const E=process.env,sb=createClient(E.SUPABASE_URL,E.SUPABASE_SERVICE_KEY),BUCKET=E.SUPABASE_BUCKET||'media';
const FEE=Number(E.PLATFORM_FEE_PERCENT||5)/100,SECRET=E.JWT_SECRET;
if(!SECRET||!E.SUPABASE_URL||!E.SUPABASE_SERVICE_KEY)console.warn('Missing SUPABASE_URL, SUPABASE_SERVICE_KEY or JWT_SECRET');
const app=express();app.set('trust proxy',1);
app.use(helmet({contentSecurityPolicy:{directives:{defaultSrc:["'self'"],imgSrc:["'self'","data:","https:"],mediaSrc:["'self'","https:"],styleSrc:["'self'","'unsafe-inline'"],scriptSrc:["'self'"],connectSrc:["'self'"]}}}));
app.use(compression(),cors(),express.json({limit:'100kb'}));
app.use('/media',express.static(path.join(__dirname,'public/media'),{maxAge:'30d',immutable:true}));
app.use(express.static(path.join(__dirname,'public'),{extensions:['html']}));
app.use('/api',rateLimit({windowMs:60000,max:120}));
const strict=rateLimit({windowMs:15*60000,max:20});
const ah=f=>(q,s,n)=>Promise.resolve(f(q,s,n)).catch(e=>{console.error(e);s.status(500).json({error:'Something went wrong. Try again.'})});
const sign=(p,exp='7d')=>jwt.sign(p,SECRET,{expiresIn:exp});
const auth=(roles)=>(q,s,n)=>{try{const t=(q.headers.authorization||'').replace('Bearer ','');const u=jwt.verify(t,SECRET);
  if(roles&&!roles.includes(u.role))return s.status(403).json({error:'Not allowed'});q.user=u;n();}catch{s.status(401).json({error:'Sign in required'})}};
const clean=(v,n=200)=>String(v||'').trim().slice(0,n);
const mediaUrl=p=>p?(/^https?:/.test(p)?p:`${E.SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${p}`):null;
const shape=p=>({...p,image:mediaUrl(p.image_path),video:mediaUrl(p.video_path),poster:mediaUrl(p.poster_path)});
const BANKS=['Absa','Capitec','FNB','Nedbank','Standard Bank','TymeBank'];

// ---- Public
app.get('/api/config',(q,s)=>s.json({banks:BANKS,mode:E.PAYMENT_MODE||'sandbox',background:mediaUrl('background/site-background.jpg'),hero:mediaUrl('background/hero.mp4'),heroPoster:mediaUrl('background/hero-poster.jpg')}));
app.get('/api/products',ah(async(q,s)=>{const {data,error}=await sb.from('products').select('*').eq('available',true).order('created_at');if(error)throw error;s.json(data.map(shape))}));
app.get('/api/posts',ah(async(q,s)=>{const {data,error}=await sb.from('posts').select('id,body,created_at,businesses(name)').order('created_at',{ascending:false}).limit(50);if(error)throw error;s.json(data)}));
app.post('/api/support',ah(async(q,s)=>{const m=clean(q.body.message,2000);if(!m)return s.status(400).json({error:'Write a message first.'});
  await sb.from('support_tickets').insert({name:clean(q.body.name),email:clean(q.body.email),message:m});s.json({ok:true})}));
app.get('/api/receipts/verify/:code',ah(async(q,s)=>{const {data}=await sb.from('receipts').select('period,gross,fee,net,created_at,businesses(name)').eq('code',clean(q.params.code,64)).maybeSingle();
  s.json(data?{valid:true,...data}:{valid:false})}));

// ---- Accounts
app.post('/api/signup',strict,ah(async(q,s)=>{const b=q.body,role=b.role==='business'?'business':'customer';
  const name=clean(b.name),phone=clean(b.phone,20),email=clean(b.email).toLowerCase(),pw=String(b.password||'');
  if(!name||!/^[+\d][\d\s-]{8,17}$/.test(phone)||!/^\S+@\S+\.\S+$/.test(email)||pw.length<8)return s.status(400).json({error:'Check your name, phone, email and a password of at least 8 characters.'});
  if(role==='business'&&!clean(b.business&&b.business.name))return s.status(400).json({error:'Enter your business name.'});
  const {data:u,error}=await sb.from('users').insert({name,phone,email,role,password_hash:await bcrypt.hash(pw,11)}).select().single();
  if(error)return s.status(409).json({error:'That email is already registered.'});
  if(role==='business'){const x=b.business;await sb.from('businesses').insert({owner_id:u.id,name:clean(x.name),kind:clean(x.kind),location:clean(x.location),products_sold:clean(x.products_sold,500),setup:{experience:clean(x.experience),stock:clean(x.stock),delivery:clean(x.delivery),registered:!!x.registered}})}
  s.json({token:sign({id:u.id,role,name}),user:{name,role}})}));
app.post('/api/login',strict,ah(async(q,s)=>{const {data:u}=await sb.from('users').select('*').eq('email',clean(q.body.email).toLowerCase()).maybeSingle();
  if(!u||!(await bcrypt.compare(String(q.body.password||''),u.password_hash)))return s.status(401).json({error:'Wrong email or password.'});
  s.json({token:sign({id:u.id,role:u.role,name:u.name}),user:{name:u.name,role:u.role}})}));

// ---- Checkout and sandbox payment (card details never touch this server)
app.post('/api/checkout',ah(async(q,s)=>{let uid=null;try{uid=jwt.verify((q.headers.authorization||'').replace('Bearer ',''),SECRET).id}catch{}
  const req=Array.isArray(q.body.items)?q.body.items.slice(0,50):[];const ids=req.map(i=>i.id);
  const {data:ps}=await sb.from('products').select('id,name,price,business_id,available').in('id',ids);
  const items=[];let total=0;for(const i of req){const p=(ps||[]).find(x=>x.id===i.id),n=Math.min(Math.max(parseInt(i.qty)||1,1),500);
    if(!p||!p.available||p.price==null)return s.status(400).json({error:'An item in your cart has no price yet. Request a quote from support.'});
    items.push({id:p.id,name:p.name,price:Number(p.price),qty:n,business_id:p.business_id});total+=p.price*n}
  if(!items.length)return s.status(400).json({error:'Your cart is empty.'});
  const b=q.body.buyer||{};if(!clean(b.name)||!clean(b.phone)||!clean(b.email))return s.status(400).json({error:'Enter name, phone and email for tracking.'});
  const {data:o}=await sb.from('orders').insert({buyer_id:uid,buyer_name:clean(b.name),buyer_phone:clean(b.phone,20),buyer_email:clean(b.email).toLowerCase(),items,total}).select('id,total').single();
  s.json(o)}));
app.post('/api/pay/start',ah(async(q,s)=>{const bank=clean(q.body.bank);if(!BANKS.includes(bank))return s.status(400).json({error:'Choose a bank.'});
  const ref='SBX-'+crypto.randomBytes(5).toString('hex').toUpperCase();
  const {data}=await sb.from('orders').update({bank,status:'awaiting_bank',gateway_ref:ref}).eq('id',q.body.orderId).eq('status','pending').select('id').maybeSingle();
  if(!data)return s.status(400).json({error:'Order not found or already processed.'});
  // Production: create a session with PayFast/Ozow/Stripe here and return their redirect URL instead.
  s.json({ref,message:`Approval request sent to ${bank}. Approve it in your banking app.`})}));
app.post('/api/pay/approve',ah(async(q,s)=>{if((E.PAYMENT_MODE||'sandbox')!=='sandbox')return s.status(403).json({error:'Sandbox only'});
  const ok=q.body.decision!=='decline';
  const {data}=await sb.from('orders').update({status:ok?'paid':'failed'}).eq('id',q.body.orderId).eq('gateway_ref',q.body.ref).eq('status','awaiting_bank').select('id,status').maybeSingle();
  if(!data)return s.status(400).json({error:'Nothing to approve.'});s.json({status:data.status})}));
app.post('/api/track',strict,ah(async(q,s)=>{const {data}=await sb.from('orders').select('status,total,created_at').eq('buyer_email',clean(q.body.email).toLowerCase()).eq('gateway_ref',clean(q.body.ref,40)).maybeSingle();
  if(!data)return s.status(404).json({error:'No order matches that email and reference.'});s.json(data)}));
app.get('/api/orders/:id',ah(async(q,s)=>{const {data}=await sb.from('orders').select('id,status,total,bank,items,created_at').eq('id',q.params.id).maybeSingle();s.json(data||{})}));

// ---- Business only: feed and receipts
const biz=async u=>(await sb.from('businesses').select('*').eq('owner_id',u.id).maybeSingle()).data;
app.get('/api/business/me',auth(['business']),ah(async(q,s)=>s.json(await biz(q.user))));
app.post('/api/posts',auth(['business']),ah(async(q,s)=>{const b=await biz(q.user),body=clean(q.body.body,1500);if(!b||!body)return s.status(400).json({error:'Write something to post.'});
  await sb.from('posts').insert({business_id:b.id,body});s.json({ok:true})}));
app.get('/api/receipts',auth(['business']),ah(async(q,s)=>{const b=await biz(q.user);const {data}=await sb.from('receipts').select('*').eq('business_id',b.id).order('period',{ascending:false});s.json(data||[])}));
app.post('/api/receipts/generate',auth(['business']),ah(async(q,s)=>{const b=await biz(q.user),period=clean(q.body.period,7);
  if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(period))return s.status(400).json({error:'Use YYYY-MM.'});
  const [y,m]=period.split('-').map(Number),from=new Date(Date.UTC(y,m-1,1)).toISOString(),to=new Date(Date.UTC(y,m,1)).toISOString();
  const {data:os}=await sb.from('orders').select('id,items,created_at').eq('status','paid').gte('created_at',from).lt('created_at',to);
  const lines=[];for(const o of os||[])for(const i of o.items)if(i.business_id===b.id)lines.push({order:o.id,date:o.created_at,name:i.name,qty:i.qty,price:i.price,total:i.qty*i.price});
  const gross=lines.reduce((a,l)=>a+l.total,0);if(!lines.length)return s.status(400).json({error:'No paid sales in that month.'});
  const fee=Math.round(gross*FEE*100)/100,net=gross-fee,code=crypto.randomBytes(8).toString('hex').toUpperCase();
  const {data,error}=await sb.from('receipts').upsert({business_id:b.id,period,gross,fee,net,lines,code},{onConflict:'business_id,period'}).select().single();if(error)throw error;s.json(data)}));

// ---- Admin (credentials only in environment variables)
const eq=(a,b)=>{const x=crypto.createHash('sha256').update(String(a)).digest(),y=crypto.createHash('sha256').update(String(b)).digest();return crypto.timingSafeEqual(x,y)};
app.post('/api/admin/login',strict,(q,s)=>{if(!E.ADMIN_USERNAME||!E.ADMIN_PASSWORD)return s.status(503).json({error:'Admin is not configured.'});
  if(eq(q.body.username,E.ADMIN_USERNAME)&&eq(q.body.password,E.ADMIN_PASSWORD))return s.json({token:sign({role:'admin'},'4h')});s.status(401).json({error:'Wrong credentials.'})});
const admin=auth(['admin']);
app.get('/api/admin/products',admin,ah(async(q,s)=>{const {data}=await sb.from('products').select('*').order('created_at');s.json(data.map(shape))}));
const FIELDS=['name','category','description','price','unit','bg_color','available'];
app.post('/api/admin/products',admin,ah(async(q,s)=>{const r={slug:clean(q.body.slug||q.body.name).toLowerCase().replace(/[^a-z0-9]+/g,'-')};FIELDS.forEach(f=>{if(f in q.body)r[f]=q.body[f]});
  const {data,error}=await sb.from('products').insert(r).select().single();if(error)return s.status(400).json({error:error.message});s.json(shape(data))}));
app.put('/api/admin/products/:id',admin,ah(async(q,s)=>{const r={};FIELDS.forEach(f=>{if(f in q.body)r[f]=f==='price'&&q.body[f]===''?null:q.body[f]});
  const {data,error}=await sb.from('products').update(r).eq('id',q.params.id).select().single();if(error)return s.status(400).json({error:error.message});s.json(shape(data))}));
const up=multer({storage:multer.memoryStorage(),limits:{fileSize:60*1024*1024}});
app.post('/api/admin/products/:id/media',admin,up.single('file'),ah(async(q,s)=>{const kind=q.body.kind;const col={image:'image_path',video:'video_path',poster:'poster_path'}[kind];
  if(!col||!q.file)return s.status(400).json({error:'Choose image, video or poster and a file.'});
  const ok=kind==='video'?/^video\/mp4$/:/^image\/(jpeg|png|webp)$/;if(!ok.test(q.file.mimetype))return s.status(400).json({error:kind==='video'?'Videos must be MP4.':'Use JPG, PNG or WebP.'});
  const {data:p}=await sb.from('products').select('slug').eq('id',q.params.id).single();const ext=q.file.mimetype.split('/')[1].replace('jpeg','jpg');
  const key=`products/${p.slug}/${kind}-${Date.now()}.${ext}`;
  const {error}=await sb.storage.from(BUCKET).upload(key,q.file.buffer,{contentType:q.file.mimetype,cacheControl:'31536000'});if(error)throw error;
  await sb.from('media').insert({path:key,kind});const {data}=await sb.from('products').update({[col]:key}).eq('id',q.params.id).select().single();s.json(shape(data))}));

app.listen(E.PORT||3000,()=>console.log('Veldhaven on '+(E.PORT||3000)));
