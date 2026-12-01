(()=>{
const $=(s,r=document)=>r.querySelector(s),M=$('#main');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const R=n=>'R'+Number(n).toLocaleString('en-ZA',{minimumFractionDigits:2,maximumFractionDigits:2});
const store={get:(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}},del:k=>{try{localStorage.removeItem(k)}catch{}}};
const api=async(p,o={})=>{const t=store.get('fm_token');const r=await fetch('/api'+p,{...o,headers:{'Content-Type':'application/json',...(t?{Authorization:'Bearer '+t}:{}),...(o.headers||{})},body:o.body?JSON.stringify(o.body):undefined});
 const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||'Request failed');return j};
let cfg={},products=[],timer=null;
const user=()=>store.get('fm_user');const isBiz=()=>user()&&user().role==='business';
const cart=()=>store.get('fm_cart',[]);const setCart=c=>{store.set('fm_cart',c);$('#cartCount').textContent=c.reduce((a,i)=>a+i.qty,0)};
const CATS={livestock:'Livestock',processed:'Processed meat',make:'Make',finished:'Finished products'};
const pic=(p,cls='im',lazy=true)=>p.image?`<img class="${cls}" src="${esc(p.image)}" alt="${esc(p.name)}" ${lazy?'loading="lazy"':''} width="400" height="500">`:`<div class="ph">${esc(p.name)}<br>Picture coming soon</div>`;
const price=p=>p.price==null?'Price on request':R(p.price);
const card=p=>`<a class="card" href="#/p/${esc(p.slug)}">${pic(p)}<div class="b"><h3>${esc(p.name)}</h3><span class="price">${price(p)}</span></div></a>`;

function nav(){const u=user();$('#navAcct').textContent=u?'Sign out':'Sign in';$('#navAcct').href=u?'#/signout':'#/account';$('#navDash').hidden=!isBiz();setCart(cart())}
const V={};
V.home=()=>{const slow=navigator.connection&&navigator.connection.saveData;
 M.innerHTML=`<section class="hero"><img class="poster" src="${esc(cfg.heroPoster||'')}" alt="" width="576" height="1024">${slow?'':`<video id="hv" muted loop playsinline preload="metadata" poster="${esc(cfg.heroPoster||'')}" aria-hidden="true"></video>`}
 <div class="in"><h1>Buy livestock and farm products direct from the farmer</h1><p>Pigs, cows, chickens, goats, sheep and rabbits, plus processed meat and farm supplies from businesses across South Africa. Browse without an account.</p><a class="btn big" href="#/shop">Browse the shop</a> <a class="btn alt" href="#/account/business">Open a free stall</a></div></section>
 <section class="wrap"><h2>Livestock</h2><div class="grid" id="hg"></div></section>`;
 $('#hg').innerHTML=products.filter(p=>p.category==='livestock').map(card).join('');
 const v=$('#hv');if(v&&cfg.hero){const io=new IntersectionObserver(e=>{if(e[0].isIntersecting){v.src=cfg.hero;v.play().catch(()=>{});io.disconnect()}});io.observe(v)}};
V.shop=(arg)=>{let cat=arg||'all';const draw=()=>{$('#sg').innerHTML=products.filter(p=>cat==='all'||p.category===cat).map(card).join('')||'<p>Nothing listed in this category yet.</p>';
  document.querySelectorAll('.cats button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===cat))};
 M.innerHTML=`<section class="wrap"><h2>Shop</h2><div class="cats">${['all',...Object.keys(CATS)].map(c=>`<button data-c="${c}">${c==='all'?'All':CATS[c]}</button>`).join('')}</div><div class="grid" id="sg"></div></section>`;
 draw();$('.cats').onclick=e=>{if(e.target.dataset.c){cat=e.target.dataset.c;draw()}}};
V.p=slug=>{const p=products.find(x=>x.slug===slug);if(!p){M.innerHTML='<div class="wrap"><h2>Product not found</h2></div>';return}
 document.body.classList.add('pdp');document.body.style.setProperty('--pc',p.bg_color||'#2f4a2a');
 M.innerHTML=`${p.image?`<div class="pdp-bg" style="background-image:url('${esc(p.image)}')"></div>`:''}<section class="pdp"><div class="stage" id="stage">${pic(p,'',false)}</div>
 <div class="panel"><h1>${esc(p.name)}</h1><p>${esc(p.description||'')}</p><p class="price" style="font-size:1.5rem">${price(p)}${p.price!=null?' <small>/ '+esc(p.unit||'each')+'</small>':''}</p>
 <label class="field"><span>Quantity</span><input id="q" type="number" min="1" max="500" value="1" inputmode="numeric"></label>
 ${p.price==null?'<a class="btn big" href="#/support">Request a quote</a>':'<button class="btn big" id="add" style="width:100%">Add to cart</button>'}<p id="msg" class="ok" role="status"></p></div></section>`;
 const add=$('#add');if(add)add.onclick=()=>{const c=cart(),q=Math.max(1,Math.min(500,parseInt($('#q').value)||1)),i=c.find(x=>x.id===p.id);i?i.qty+=q:c.push({id:p.id,qty:q});setCart(c);$('#msg').textContent='Added to cart. '+'Go to cart to check out.'};
 if(p.video){timer=setTimeout(()=>{const v=document.createElement('video');Object.assign(v,{muted:true,loop:true,playsInline:true,preload:'auto',poster:p.poster||p.image||''});v.setAttribute('muted','');v.setAttribute('playsinline','');
  v.src=p.video;$('#stage').appendChild(v);v.addEventListener('playing',()=>v.classList.add('on'),{once:true});v.play().catch(()=>v.remove())},3000)}};
V.cart=()=>{const c=cart().map(i=>({...i,p:products.find(p=>p.id===i.id)})).filter(i=>i.p);const t=c.reduce((a,i)=>a+i.qty*(i.p.price||0),0);
 M.innerHTML=`<section class="wrap"><h2>Your cart</h2>${c.length?`<table><tr><th>Item</th><th class="n">Qty</th><th class="n">Total</th><th></th></tr>${c.map(i=>`<tr><td>${esc(i.p.name)}</td><td class="n">${i.qty}</td><td class="n">${R(i.qty*(i.p.price||0))}</td><td><button class="btn alt" data-rm="${i.id}">Remove</button></td></tr>`).join('')}</table><p class="price" style="font-size:1.3rem">Total ${R(t)}</p><a class="btn big" href="#/checkout">Checkout</a>`:'<p>Your cart is empty.</p><a class="btn" href="#/shop">Browse the shop</a>'}</section>`;
 M.onclick=e=>{const id=e.target.dataset.rm;if(id){setCart(cart().filter(i=>i.id!==id));V.cart()}}};
V.checkout=()=>{if(!cart().length)return location.hash='#/cart';const u=user()||{};
 M.innerHTML=`<section class="wrap" style="max-width:560px"><h2>Checkout</h2><div class="panel" id="co"><div id="s1"><label class="field"><span>Full name</span><input id="n" value="${esc(u.name||'')}" autocomplete="name"></label>
 <label class="field"><span>Phone number</span><input id="ph" type="tel" autocomplete="tel"></label><label class="field"><span>Email (used for order tracking)</span><input id="em" type="email" autocomplete="email"></label>
 <label class="field"><span>Choose your bank (debit or credit card)</span><select id="bk">${(cfg.banks||[]).map(b=>`<option>${esc(b)}</option>`).join('')}</select></label>
 <button class="btn big" id="go" style="width:100%">Pay with bank</button><p class="err" id="e"></p><p><small>Card details are entered with your bank, never on this site.</small></p></div></div></section>`;
 $('#go').onclick=async()=>{const b=$('#go');b.disabled=true;$('#e').textContent='';try{
  const o=await api('/checkout',{method:'POST',body:{items:cart(),buyer:{name:$('#n').value,phone:$('#ph').value,email:$('#em').value}}});
  const s=await api('/pay/start',{method:'POST',body:{orderId:o.id,bank:$('#bk').value}});
  $('#co').innerHTML=`<h3>Waiting for ${esc($('#bk')?.value||'your bank')}</h3><p>${esc(s.message)}</p><p>Order total ${R(o.total)}. Reference ${esc(s.ref)}.</p>
  <p class="ok"><strong>Sandbox bank approval.</strong> No real money moves in test mode.</p><button class="btn" id="ap">Approve payment</button> <button class="btn alt" id="dc">Decline</button><p id="r" role="status"></p>`;
  const fin=async d=>{try{const r=await api('/pay/approve',{method:'POST',body:{orderId:o.id,ref:s.ref,decision:d}});
   if(r.status==='paid'){setCart([]);$('#co').innerHTML=`<h3>Payment approved</h3><p>Your order is confirmed. Reference ${esc(s.ref)}. We will contact you by phone and email about delivery or collection.</p><a class="btn" href="#/shop">Keep shopping</a>`}else $('#r').textContent='Payment was declined. Your cart is saved.'}catch(x){$('#r').textContent=x.message}};
  $('#ap').onclick=()=>fin('approve');$('#dc').onclick=()=>fin('decline');
 }catch(x){$('#e').textContent=x.message;b.disabled=false}}};
V.account=(mode)=>{let role=mode==='business'?'business':'customer';const draw=()=>{M.innerHTML=`<section class="wrap" style="max-width:640px"><h2>${role==='business'?'Open your stall':'Create your account'}</h2>
 <div class="seg"><button class="btn ${role==='customer'?'':'alt'}" data-r="customer">Customer</button><button class="btn ${role==='business'?'':'alt'}" data-r="business">Business or farm</button></div><div class="panel">
 <label class="field"><span>Full name</span><input id="n" autocomplete="name"></label><label class="field"><span>Phone number</span><input id="p" type="tel" autocomplete="tel"></label>
 <label class="field"><span>Email (used for tracking)</span><input id="e" type="email" autocomplete="email"></label><label class="field"><span>Password (8 characters or more)</span><input id="w" type="password" autocomplete="new-password"></label>
 ${role==='business'?`<div class="setup"><label class="field"><span>Business or farm name</span><input id="bn"></label><label class="field"><span>Type of operation</span><select id="bk"><option>Livestock farm</option><option>Butchery or processor</option><option>Feed supplier</option><option>Mixed farm</option></select></label>
 <label class="field"><span>Town or district</span><input id="bl"></label><label class="field"><span>What will you sell?</span><input id="bp" placeholder="e.g. goats, boerewors"></label>
 <label class="field"><span>Years of experience</span><input id="bx" inputmode="numeric"></label><label class="field"><span>Typical stock available</span><input id="bs"></label>
 <label class="field"><span>Delivery or collection</span><select id="bd"><option>Collection only</option><option>Local delivery</option><option>Nationwide delivery</option></select></label><label class="field"><span>Registered business?</span><select id="br"><option value="">No</option><option value="1">Yes</option></select></label></div>`:''}
 <button class="btn big" id="su" style="width:100%">Create account</button><p class="err" id="er"></p></div><p>Already registered? <a href="#/login">Sign in</a></p></section>`;
 $('.seg').onclick=e=>{if(e.target.dataset.r){role=e.target.dataset.r;draw()}};
 $('#su').onclick=async()=>{try{const v=i=>($(i)||{}).value;const body={role,name:v('#n'),phone:v('#p'),email:v('#e'),password:v('#w')};
  if(role==='business')body.business={name:v('#bn'),kind:v('#bk'),location:v('#bl'),products_sold:v('#bp'),experience:v('#bx'),stock:v('#bs'),delivery:v('#bd'),registered:!!v('#br')};
  const r=await api('/signup',{method:'POST',body});store.set('fm_token',r.token);store.set('fm_user',r.user);nav();location.hash=role==='business'?'#/dashboard':'#/shop'}catch(x){$('#er').textContent=x.message}}};draw()};
V.login=()=>{M.innerHTML=`<section class="wrap" style="max-width:460px"><h2>Sign in</h2><div class="panel"><label class="field"><span>Email</span><input id="e" type="email" autocomplete="email"></label><label class="field"><span>Password</span><input id="w" type="password" autocomplete="current-password"></label><button class="btn big" id="li" style="width:100%">Sign in</button><p class="err" id="er"></p></div><p>New here? <a href="#/account">Create an account</a></p></section>`;
 $('#li').onclick=async()=>{try{const r=await api('/login',{method:'POST',body:{email:$('#e').value,password:$('#w').value}});store.set('fm_token',r.token);store.set('fm_user',r.user);nav();location.hash=r.user.role==='business'?'#/dashboard':'#/shop'}catch(x){$('#er').textContent=x.message}}};
V.signout=()=>{store.del('fm_token');store.del('fm_user');nav();location.hash='#/'};
V.dashboard=async()=>{if(!isBiz()){M.innerHTML='<div class="wrap"><h2>This section is for business accounts</h2><a class="btn" href="#/account/business">Open a free stall</a></div>';return}
 const [b,rs]=await Promise.all([api('/business/me'),api('/receipts')]);const now=new Date().toISOString().slice(0,7);
 M.innerHTML=`<section class="wrap"><h2>${esc(b.name)}</h2><p>${esc(b.kind||'')}${b.location?', '+esc(b.location):''}</p><div class="panel noprint"><h3>Monthly receipts</h3><p>Receipts are made from paid orders. Each has a verification code anyone can check.</p>
 <label class="field" style="max-width:220px"><span>Month</span><input id="mo" type="month" value="${now}"></label><button class="btn" id="gen">Generate receipt</button><p class="err" id="er"></p></div><div id="rl">${rs.map(r=>`<p><a href="#/receipt/${esc(r.code)}">${esc(r.period)}</a> net ${R(r.net)}</p>`).join('')||'<p>No receipts yet.</p>'}</div></section>`;
 $('#gen').onclick=async()=>{try{const r=await api('/receipts/generate',{method:'POST',body:{period:$('#mo').value}});location.hash='#/receipt/'+r.code}catch(x){$('#er').textContent=x.message}}};
V.receipt=async code=>{const [v,mine]=await Promise.all([api('/receipts/verify/'+encodeURIComponent(code)),isBiz()?api('/receipts').catch(()=>[]):[]]);
 if(!v.valid){M.innerHTML='<div class="wrap"><h2>Receipt not valid</h2><p>No receipt matches this code.</p></div>';return}
 const full=mine.find(r=>r.code===code),url=location.origin+'/#/receipt/'+code;
 M.innerHTML=`<section class="wrap"><div class="receipt"><h2>Sales receipt, ${esc(v.period)}</h2><p><strong>${esc(v.businesses?.name||'')}</strong><br>Issued ${new Date(v.created_at).toLocaleDateString('en-ZA')}<br>Verification code ${esc(code)}</p>
 ${full?`<table><tr><th>Date</th><th>Item</th><th class="n">Qty</th><th class="n">Total</th></tr>${full.lines.map(l=>`<tr><td>${new Date(l.date).toLocaleDateString('en-ZA')}</td><td>${esc(l.name)}</td><td class="n">${l.qty}</td><td class="n">${R(l.total)}</td></tr>`).join('')}</table>`:''}
 <p>Gross sales ${R(v.gross)}<br>Platform fee ${R(v.fee)}<br><strong>Net payout ${R(v.net)}</strong></p><p><small>Verify at ${esc(url)}</small></p></div>${full?'<p class="noprint"><button class="btn" id="pr">Print or save as PDF</button></p>':''}</section>`;
 const pr=$('#pr');if(pr)pr.onclick=()=>window.print()};
V.feed=async()=>{const posts=await api('/posts').catch(()=>[]);
 M.innerHTML=`<section class="wrap" style="max-width:700px"><h2>Farm feed</h2><p>Updates from farms and agricultural businesses. Only business accounts can post.</p>${isBiz()?`<div class="panel"><label class="field"><span>Share an update</span><textarea id="pb" rows="3" maxlength="1500"></textarea></label><button class="btn" id="pp">Post</button><p class="err" id="er"></p></div>`:''}
 <div>${posts.map(p=>`<article class="post"><strong>${esc(p.businesses?.name||'Business')}</strong> <small>${new Date(p.created_at).toLocaleDateString('en-ZA')}</small><p>${esc(p.body)}</p></article>`).join('')||'<p>No posts yet.</p>'}</div></section>`;
 const b=$('#pp');if(b)b.onclick=async()=>{try{await api('/posts',{method:'POST',body:{body:$('#pb').value}});V.feed()}catch(x){$('#er').textContent=x.message}}};
V.support=()=>{M.innerHTML=`<section class="wrap" style="max-width:560px"><h2>Customer support</h2><p>Ask about an order, a quote or your stall. We reply by email.</p><div class="panel"><label class="field"><span>Name</span><input id="n"></label><label class="field"><span>Email</span><input id="e" type="email"></label><label class="field"><span>Message</span><textarea id="m" rows="5"></textarea></label><button class="btn" id="sd">Send message</button><p id="r" role="status"></p></div></section>`;
 $('#sd').onclick=async()=>{try{await api('/support',{method:'POST',body:{name:$('#n').value,email:$('#e').value,message:$('#m').value}});$('#r').className='ok';$('#r').textContent='Message sent.'}catch(x){$('#r').className='err';$('#r').textContent=x.message}}};


const toast=m=>{let t=$('#toast');if(!t){t=document.createElement('div');t.id='toast';t.setAttribute('role','status');document.body.appendChild(t)}t.textContent=m;t.className='show';clearTimeout(t._t);t._t=setTimeout(()=>t.className='',2400)};
const crumbs=(...a)=>`<nav class="crumbs" aria-label="Breadcrumb">${a.map(([h,l])=>h?`<a href="${h}">${l}</a>`:`<span>${l}</span>`).join(' / ')}</nav>`;
const oh=V.home;V.home=()=>{oh();$('.hero').insertAdjacentHTML('afterend',`<section class="wrap"><h2>How it works</h2><div class="steps"><div><h3>Browse freely</h3><p>No account is needed to look around or add items to your cart.</p></div><div><h3>Pay through your bank</h3><p>Choose your bank, approve the request in your banking app, and your order is confirmed. We never see your card.</p></div><div><h3>Collect or receive delivery</h3><p>The seller contacts you to arrange collection or delivery. Track your order with your email and reference.</p></div></div></section>`)};
V.shop=arg=>{let cat=CATS[arg]?arg:'all',q='',sort='default';
 M.innerHTML=`<section class="wrap">${crumbs(['#/','Home'],[null,'Shop'])}<h2>Shop</h2><div class="tools"><label class="field"><span>Search</span><input id="sq" type="search" placeholder="Search products"></label><label class="field"><span>Sort by</span><select id="ss"><option value="default">Featured</option><option value="pa">Price, low to high</option><option value="pd">Price, high to low</option><option value="n">Name</option></select></label></div>
 <div class="cats">${['all',...Object.keys(CATS)].map(c=>`<button data-c="${c}">${c==='all'?'All':CATS[c]}</button>`).join('')}</div><p id="cnt" role="status"></p><div class="grid" id="sg"></div></section>`;
 const draw=()=>{let l=products.filter(p=>(cat==='all'||p.category===cat)&&p.name.toLowerCase().includes(q));
  if(sort==='pa')l.sort((a,b)=>(a.price??1e12)-(b.price??1e12));if(sort==='pd')l.sort((a,b)=>(b.price??-1)-(a.price??-1));if(sort==='n')l.sort((a,b)=>a.name.localeCompare(b.name));
  $('#sg').innerHTML=l.map(card).join('')||'<p>No matches. Try another search or category.</p>';$('#cnt').textContent=l.length+(l.length===1?' item':' items');
  document.querySelectorAll('.cats button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===cat))};
 $('.cats').onclick=e=>{if(e.target.dataset.c){cat=e.target.dataset.c;draw()}};$('#sq').oninput=e=>{q=e.target.value.trim().toLowerCase();draw()};$('#ss').onchange=e=>{sort=e.target.value;draw()};draw()};
V.p=slug=>{const p=products.find(x=>x.slug===slug);if(!p){M.innerHTML='<div class="wrap"><h2>Product not found</h2><a class="btn" href="#/shop">Back to the shop</a></div>';return}
 document.body.classList.add('pdp');document.body.style.setProperty('--pc',p.bg_color||'#1f5a34');const rel=products.filter(x=>x.category===p.category&&x.id!==p.id).slice(0,4);
 M.innerHTML=`${p.image?`<div class="pdp-bg" style="background-image:url('${esc(p.image)}')"></div>`:''}<div style="max-width:1000px;margin:0 auto;padding:12px 16px 0">${crumbs(['#/','Home'],['#/shop','Shop'],[null,esc(p.name)])}</div><section class="pdp"><div class="stage" id="stage">${pic(p,'',false)}</div>
 <div class="panel"><h1>${esc(p.name)}</h1><p>${esc(p.description||'')}</p><p class="price" style="font-size:1.5rem">${price(p)}${p.price!=null?' <small>/ '+esc(p.unit||'each')+'</small>':''}</p>
 <table class="det"><tr><td>Category</td><td>${esc(CATS[p.category]||p.category)}</td></tr><tr><td>Availability</td><td>${p.available?'Available':'Out of stock'}</td></tr><tr><td>Payment</td><td>Bank approval, no card details stored</td></tr><tr><td>Delivery</td><td>Arranged with the seller</td></tr></table>
 <label class="field"><span>Quantity</span><input id="q" type="number" min="1" max="500" value="1" inputmode="numeric"></label>
 ${p.price==null?'<a class="btn big" href="#/support">Request a quote</a>':'<button class="btn big" id="add" style="width:100%">Add to cart</button>'}</div></section>
 ${rel.length?`<section class="wrap"><h2>More ${esc((CATS[p.category]||'').toLowerCase())}</h2><div class="grid">${rel.map(card).join('')}</div></section>`:''}`;
 const add=$('#add');if(add)add.onclick=()=>{const c=cart(),q=Math.max(1,Math.min(500,parseInt($('#q').value)||1)),i=c.find(x=>x.id===p.id);i?i.qty+=q:c.push({id:p.id,qty:q});setCart(c);toast(p.name+' added to cart')};
 if(p.video&&!(navigator.connection&&navigator.connection.saveData)){const v=document.createElement('video');Object.assign(v,{muted:true,loop:true,playsInline:true,preload:'auto',poster:p.poster||p.image||''});v.setAttribute('muted','');v.setAttribute('playsinline','');
  v.src=p.video;$('#stage').appendChild(v);v.addEventListener('playing',()=>v.classList.add('on'),{once:true});v.play().catch(()=>v.remove())}};
V.cart=()=>{const c=cart().map(i=>({...i,p:products.find(p=>p.id===i.id)})).filter(i=>i.p);const t=c.reduce((a,i)=>a+i.qty*(i.p.price||0),0);
 M.innerHTML=`<section class="wrap">${crumbs(['#/','Home'],[null,'Cart'])}<h2>Your cart</h2>${c.length?`<table><tr><th>Item</th><th>Qty</th><th class="n">Total</th><th></th></tr>${c.map(i=>`<tr><td>${esc(i.p.name)}</td><td><span class="qty"><button data-d="${i.id}" aria-label="Decrease">-</button>${i.qty}<button data-i="${i.id}" aria-label="Increase">+</button></span></td><td class="n">${R(i.qty*(i.p.price||0))}</td><td><button class="btn alt" data-rm="${i.id}">Remove</button></td></tr>`).join('')}</table><p class="price" style="font-size:1.3rem">Total ${R(t)}</p><a class="btn big" href="#/checkout">Checkout</a> <a class="btn alt" href="#/shop">Keep shopping</a>`:'<p>Your cart is empty.</p><a class="btn" href="#/shop">Browse the shop</a>'}</section>`;
 M.onclick=e=>{const d=e.target.dataset,c=cart();if(d.rm)setCart(c.filter(i=>i.id!==d.rm));else if(d.i||d.d){const it=c.find(i=>i.id===(d.i||d.d));it.qty=Math.max(1,Math.min(500,it.qty+(d.i?1:-1)));setCart(c)}else return;V.cart()}};
V.track=()=>{M.innerHTML=`<section class="wrap" style="max-width:520px"><h2>Track your order</h2><div class="panel"><label class="field"><span>Email used at checkout</span><input id="e" type="email"></label><label class="field"><span>Order reference (starts with SBX or PAY)</span><input id="r"></label><button class="btn" id="tk">Check status</button><p id="o" role="status"></p></div></section>`;
 $('#tk').onclick=async()=>{try{const o=await api('/track',{method:'POST',body:{email:$('#e').value,ref:$('#r').value}});$('#o').className='ok';$('#o').innerHTML=`Status: <strong>${esc(o.status.replace('_',' '))}</strong><br>Total ${R(o.total)}<br>Placed ${new Date(o.created_at).toLocaleDateString('en-ZA')}`}catch(x){$('#o').className='err';$('#o').textContent=x.message}}};
const os=V.support;V.support=()=>{os();M.querySelector('.wrap').insertAdjacentHTML('beforeend',`<div class="panel" style="margin-top:18px"><h3>Contact us directly</h3><p><a class="btn" href="https://wa.me/27788735548" rel="noopener">Chat on WhatsApp</a></p><p>Phone 078 873 5548<br>Email <a href="mailto:26041886@mvula.univen.ac.za">26041886@mvula.univen.ac.za</a></p></div><h3 style="margin-top:28px">Common questions</h3><details><summary>Do I need an account to buy?</summary><p>No. You can browse and check out with your name, phone and email.</p></details><details><summary>How do I pay?</summary><p>Choose your bank at checkout and approve the request in your banking app. We never store card details.</p></details><details><summary>How much does it cost to sell?</summary><p>Setting up a stall is free. A fee applies only when you make a sale.</p></details><details><summary>When will I get my animals or products?</summary><p>The seller contacts you after payment to arrange collection or delivery.</p></details>`)};
if(!store.get('fm_ok'))document.body.insertAdjacentHTML('beforeend','<div class="cookie" id="ck"><p>This site keeps your cart and sign-in on your device. We use no advertising trackers. <a href="/privacy.html">Privacy policy</a></p><button class="btn" id="ckb">Got it</button></div>'),$('#ckb').onclick=()=>{store.set('fm_ok',1);$('#ck').remove()};

/* ---- Hero slider, cart pictures, parallax, nav state ---- */
V.home=()=>{const live=products.filter(p=>p.image&&p.category==='livestock');
 const slides=[`<div class="slide on"><img class="bgimg" src="${esc(cfg.heroPoster||'')}" alt=""><video muted loop playsinline preload="none" aria-hidden="true"></video><div class="cap glass"><h1>Livestock and farm produce, direct from the farmer</h1><p>Pigs, cows, chickens, goats, sheep and rabbits, plus processed meat and farm supplies. Browse without an account.</p><a class="btn big" href="#/shop">Browse the shop</a> <a class="btn alt" href="#/account/business">Open a free stall</a></div></div>`,
  ...live.map(p=>`<div class="slide" aria-hidden="true"><img class="bgimg" src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy"><div class="cap glass"><h2>${esc(p.name)}</h2><p>${esc(p.description||'')}</p><p class="price" style="font-size:1.25rem">${price(p)}</p><a class="btn" href="#/p/${esc(p.slug)}">View ${esc(p.name)}</a></div></div>`)];
 M.innerHTML=`<section class="slider" id="sl" role="region" aria-roledescription="carousel" aria-label="Featured livestock">${slides.join('')}<button class="arrow prev" aria-label="Previous slide">&lsaquo;</button><button class="arrow next" aria-label="Next slide">&rsaquo;</button><div class="dots">${slides.map((s,k)=>`<button aria-label="Go to slide ${k+1}"></button>`).join('')}</div></section>
 <section class="wrap"><h2>How it works</h2><div class="steps"><div><h3>Browse freely</h3><p>No account is needed to look around or add items to your cart.</p></div><div><h3>Pay through your bank</h3><p>Choose your bank, approve the request in your banking app, and your order is confirmed. We never see your card.</p></div><div><h3>Collect or receive delivery</h3><p>The seller contacts you to arrange collection or delivery. Track your order with your email and reference.</p></div></div></section>
 <section class="wrap"><h2>Livestock</h2><div class="grid">${products.filter(p=>p.category==='livestock').map(card).join('')}</div></section>
 <section class="wrap"><h2>Processed meat and farm supplies</h2><div class="grid">${products.filter(p=>p.category!=='livestock').map(card).join('')}</div></section>`;
 const root=$('#sl'),els=[...root.querySelectorAll('.slide')],dots=[...root.querySelectorAll('.dots button')],hv=els[0].querySelector('video');let i=0,hold=false;
 const go=n=>{i=(n+els.length)%els.length;els.forEach((e,k)=>{e.classList.toggle('on',k===i);e.setAttribute('aria-hidden',k!==i)});dots.forEach((d,k)=>d.setAttribute('aria-current',k===i));
  if(i===0&&cfg.hero&&!(navigator.connection&&navigator.connection.saveData)){if(!hv.src)hv.src=cfg.hero;hv.addEventListener('playing',()=>hv.classList.add('on'),{once:true});hv.play().catch(()=>{})}else hv.pause()};
 root.querySelector('.prev').onclick=()=>go(i-1);root.querySelector('.next').onclick=()=>go(i+1);dots.forEach((d,k)=>d.onclick=()=>go(k));
 root.onmouseenter=root.onfocusin=()=>hold=true;root.onmouseleave=root.onfocusout=()=>hold=false;
 let x0=null;root.addEventListener('touchstart',e=>{x0=e.touches[0].clientX},{passive:true});root.addEventListener('touchend',e=>{if(x0==null)return;const d=e.changedTouches[0].clientX-x0;if(Math.abs(d)>45)go(i+(d<0?1:-1));x0=null});
 root.addEventListener('keydown',e=>{if(e.key==='ArrowRight')go(i+1);if(e.key==='ArrowLeft')go(i-1)});
 go(0);if(!matchMedia('(prefers-reduced-motion: reduce)').matches)timer=setInterval(()=>{if(!hold&&!document.hidden)go(i+1)},6500)};
V.cart=()=>{const c=cart().map(i=>({...i,p:products.find(p=>p.id===i.id)})).filter(i=>i.p);const t=c.reduce((a,i)=>a+i.qty*(i.p.price||0),0);
 const th=p=>`<span class="thumb">${p.image?`<img src="${esc(p.image)}" alt="${esc(p.name)}" width="60" height="60" loading="lazy">`:`<span class="ph">No picture</span>`}</span>`;
 M.innerHTML=`<section class="wrap">${crumbs(['#/','Home'],[null,'Cart'])}<h2>Your cart</h2>${c.length?`<div class="panel"><table><tr><th>Item</th><th>Qty</th><th class="n">Total</th></tr>${c.map(i=>`<tr><td><span class="line">${th(i.p)}<span><strong>${esc(i.p.name)}</strong><br><small>${R(i.p.price||0)} / ${esc(i.p.unit||'each')}</small><br><button class="btn alt" style="min-height:34px;padding:4px 12px;font-size:.85rem;margin-top:4px" data-rm="${i.id}">Remove</button></span></span></td><td><span class="qty"><button data-d="${i.id}" aria-label="Decrease quantity">-</button>${i.qty}<button data-i="${i.id}" aria-label="Increase quantity">+</button></span></td><td class="n">${R(i.qty*(i.p.price||0))}</td></tr>`).join('')}</table>
 <p class="price" style="font-size:1.35rem;text-align:right">Total ${R(t)}</p><a class="btn big" href="#/checkout">Checkout</a> <a class="btn alt" href="#/shop">Keep shopping</a></div>`:'<div class="panel"><p>Your cart is empty.</p><a class="btn" href="#/shop">Browse the shop</a></div>'}</section>`;
 M.onclick=e=>{const d=e.target.dataset,c=cart();if(d.rm)setCart(c.filter(i=>i.id!==d.rm));else if(d.i||d.d){const it=c.find(i=>i.id===(d.i||d.d));it.qty=Math.max(1,Math.min(500,it.qty+(d.i?1:-1)));setCart(c)}else return;V.cart()}};
{let tick=false;const top=$('#top'),onS=()=>{if(tick)return;tick=true;requestAnimationFrame(()=>{const y=window.scrollY;document.documentElement.style.setProperty('--py',y);top.classList.toggle('scrolled',y>24);tick=false})};
 addEventListener('scroll',onS,{passive:true});onS();
 const mark=()=>{const h=location.hash||'#/';document.querySelectorAll('#nav a').forEach(a=>a.getAttribute('href')===h?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'))};addEventListener('hashchange',mark);mark()}

async function route(){clearTimeout(timer);document.body.classList.remove('pdp');document.body.style.removeProperty('--pc');M.onclick=null;
 const [name,arg]=(location.hash.replace(/^#\/?/,'')||'home').split('/');$('#nav').classList.remove('open');window.scrollTo(0,0);
 try{await (V[name]||V.home)(arg)}catch(x){M.innerHTML=`<div class="wrap"><h2>Something went wrong</h2><p>${esc(x.message)}</p></div>`}M.focus({preventScroll:true})}
$('#menuBtn').onclick=e=>{const o=$('#nav').classList.toggle('open');e.target.setAttribute('aria-expanded',o)};
(async()=>{nav();try{[cfg,products]=await Promise.all([api('/config'),api('/products')])}catch{}window.addEventListener('hashchange',route);route()})();
})();
