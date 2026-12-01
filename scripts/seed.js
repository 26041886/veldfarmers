// Uploads public/media to Supabase Storage and creates the products. Run once: npm run seed
require('dotenv').config();
const fs=require('fs'),path=require('path'),{createClient}=require('@supabase/supabase-js');
const sb=createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SERVICE_KEY),B=process.env.SUPABASE_BUCKET||'media';
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
const mime={'.jpg':'image/jpeg','.png':'image/png','.mp4':'video/mp4','.svg':'image/svg+xml'};
const P=(a,b,c,d,f,g)=>({slug:a,name:b,category:'livestock',price:c,unit:'each',bg_color:d,image_path:`products/${a}/image.jpg`,video_path:`products/${a}/video.mp4`,poster_path:f,description:g});
// Prices are placeholder estimates in rand. Change them any time in the admin page.
const products=[
 P('pig','Pigs',1800,'#10291d','products/pig/poster-piglets.png','Weaners and finishers from healthy herds.'),
 P('cow','Cows',14000,'#0d1a14','products/cow/poster.jpg','Beef and dairy cattle from local farms.'),
 P('chicken','Chickens',150,'#13291c','products/chicken/poster.jpg','Layers and broilers, live birds.'),
 P('goat','Goats',2200,'#0f2619','products/goat/poster.jpg','Boer and indigenous goats.'),
 P('sheep','Sheep',2400,'#122418','products/sheep/poster.jpg','Woolled and meat sheep.'),
 P('rabbit','Rabbits',600,'#0c2016','products/rabbit/poster.jpg','Breeding and meat rabbits.'),
 {slug:'boerewors',name:'Boerewors',category:'processed',price:95,unit:'kg',bg_color:'#1a2a1c',image_path:null,description:'Processed meat. Picture and video coming soon.'},
 {slug:'biltong',name:'Biltong',category:'processed',price:320,unit:'kg',bg_color:'#14261a',image_path:null,description:'Processed meat. Picture and video coming soon.'},
 {slug:'farmers-meal',name:'Farmers meal',category:'finished',price:280,unit:'50 kg bag',bg_color:'#18281c',image_path:null,description:'Farm feed. Picture and video coming soon.'}];
(async()=>{
 for(const f of walk('public/media')){const k=path.relative('public/media',f).split(path.sep).join('/');
  const {error}=await sb.storage.from(B).upload(k,fs.readFileSync(f),{contentType:mime[path.extname(f)],upsert:true,cacheControl:'31536000'});
  console.log(error?'FAIL '+k+' '+error.message:'ok   '+k);}
 const {error}=await sb.from('products').upsert(products,{onConflict:'slug'});console.log(error||'products seeded');
})();
