const c=require('crypto');
const hash=(pin,salt=c.randomBytes(16).toString('hex'))=>({salt,h:c.scryptSync(pin,salt,32).toString('hex')});
const check=(pin,p)=>!!p&&hash(String(pin),p.salt).h===p.h;
function videoId(s){try{const u=new URL(s.trim());const h=u.hostname.replace(/^(www|m)\./,'');
 const id=h==='youtu.be'?u.pathname.slice(1):h==='youtube.com'?(u.searchParams.get('v')||(u.pathname.match(/^\/(shorts|embed)\/([^/]+)/)||[])[2]):null;
 return /^[\w-]{11}$/.test(id||'')?id:null}catch{return null}}
const mins=t=>{const[h,m]=t.split(':').map(Number);return h*60+m};
function blocked(k,now){const day=now.toDateString();if(k.day!==day){k.day=day;k.used=0;k.extra=0;k.since=0}
 if(k.paused)return 'paused';
 if(k.bed&&k.wake){const n=now.getHours()*60+now.getMinutes(),b=mins(k.bed),w=mins(k.wake);
  if(b>w?(n>=b||n<w):(n>=b&&n<w))return 'bedtime'}
 const lim=now.getDay()%6===0?(k.wlimit??k.limit):k.limit;
 if(lim&&k.used>=(lim+k.extra)*60)return 'limit';
 if(k.brk&&k.since>=k.brk*60){k.since=0;k.rest=+now+300000}
 return k.rest>+now?'break':null}
const text=s=>s.replace(/&(amp|lt|gt|quot|#39);/g,(m,e)=>({amp:'&',lt:'<',gt:'>',quot:'"','#39':"'"})[e]);
function feed(xml){const name=text((xml.match(/<title>([^<]*)/)||[])[1]||'Channel');
 return{name,videos:[...xml.matchAll(/<entry>[\s\S]*?<\/entry>/g)].map(([e])=>({id:e.match(/<yt:videoId>([\w-]{11})</)[1],title:text(e.match(/<title>([^<]*)/)[1]),channel:name}))}}
function library(k){const seen=new Set(k.blockedIds);return[...k.videos,...(k.channels||[]).flatMap(c=>c.videos)].filter(v=>!seen.has(v.id)&&seen.add(v.id))}
const fs=require('fs'),path=require('path');
function applyUpdate(json,dir){const ok=['main.js','lib.js','preload.js','ui.js','index.html'],files=Object.entries(JSON.parse(json).files||{});
 if(!files.length||files.some(([n,s])=>!ok.includes(n)||typeof s!=='string'))throw Error('bad update');
 for(const[n,s]of files)if(n.endsWith('.js'))new(require('vm').Script)(s,{filename:n});
 for(const[n,s]of files){const f=path.join(dir,n);if(fs.existsSync(f))fs.copyFileSync(f,f+'.bak');fs.writeFileSync(f,s)}}
module.exports={applyUpdate,hash,check,videoId,blocked,feed,library};
