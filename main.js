const {app,BrowserWindow,ipcMain,dialog,shell}=require('electron');
const fs=require('fs'),path=require('path'),http=require('http'),L=require('./lib');
let win,file,db={pin:null,kids:[],kiosk:false},open=false,fails=0,wait=0,current=0;
const save=()=>{fs.writeFileSync(file+'.tmp',JSON.stringify(db));fs.renameSync(file+'.tmp',file)};
const state=()=>{const k=db.kids[current];return{hasPin:!!db.pin,open,current,kiosk:db.kiosk,kids:db.kids.map(x=>({...x,library:L.library(x)})),blocked:k?L.blocked(k,new Date()):null}};
const parent=fn=>(e,...a)=>{if(!open)throw Error('locked');fn(...a);save();return state()};
ipcMain.handle('state',state);
ipcMain.handle('unlock',(e,pin)=>{if(Date.now()<wait)return{error:'Too many tries. Wait a minute.'};
 if(!db.pin){if(!/^\d{4,8}$/.test(pin))return{error:'Use 4 to 8 digits.'};db.pin=L.hash(pin);save()}
 else if(!L.check(pin,db.pin)){if(++fails>=5){wait=Date.now()+60000;fails=0}return{error:'Wrong PIN.'}}
 fails=0;open=true;closeSites();win.setKiosk(false);return state()});
ipcMain.handle('lock',()=>{open=false;win.setKiosk(db.kiosk);return state()});
ipcMain.handle('pick',(e,i)=>{if(db.kids[i]){closeSites();current=i}return state()});
ipcMain.handle('addKid',parent(name=>{db.kids.push({name,videos:[],channels:[],blockedIds:[],search:true,vol:80,brk:0,apps:[],history:[],limit:60,bed:'20:00',wake:'07:00',used:0,extra:0})}));
ipcMain.handle('settings',parent((s)=>{const k=db.kids[current];db.kiosk=!!s.kiosk;k.limit=Math.max(0,+s.limit||0);k.bed=s.bed;k.wlimit=Math.max(0,+s.wlimit||0);k.brk=Math.max(0,+s.brk||0);k.vol=Math.min(100,Math.max(0,+s.vol||0));k.search=!!s.search;k.paused=!!s.paused;k.wake=s.wake}));
ipcMain.handle('extra',parent(()=>{db.kids[current].extra+=15}));
ipcMain.handle('remove',parent((type,i)=>{if(type==='kid'){db.kids.splice(i,1);current=0}else db.kids[current][type].splice(i,1)}));
ipcMain.handle('addVideo',async(e,url)=>{if(!open)throw Error('locked');const id=L.videoId(url);if(!id)return{error:'Paste a YouTube video link.'};
 let title='Video '+id,channel='';try{const r=await fetch('https://www.youtube.com/oembed?format=json&url=https://youtu.be/'+id);if(r.ok){const j=await r.json();title=j.title;channel=j.author_name}}catch{}
 const v=db.kids[current].videos;if(!v.some(x=>x.id===id))v.push({id,title,channel});save();return state()});
async function pull(id){const r=await fetch('https://www.youtube.com/feeds/videos.xml?channel_id='+id);if(!r.ok)throw Error();return L.feed(await r.text())}
async function refresh(k){for(const c of k.channels||[])try{const f=await pull(c.id),have=new Set(f.videos.map(v=>v.id));c.videos=[...f.videos,...c.videos.filter(v=>!have.has(v.id))].slice(0,300)}catch{}
 for(const v of k.videos)if(!v.channel)try{const r=await fetch('https://www.youtube.com/oembed?format=json&url=https://youtu.be/'+v.id);if(r.ok)v.channel=(await r.json()).author_name}catch{}save()}
ipcMain.handle('addChannel',async(e,input)=>{if(!open)throw Error('locked');try{let id=(input.match(/UC[\w-]{22}/)||[])[0];
 if(!id){const u=new URL(input.trim().startsWith('@')?'https://www.youtube.com/'+input.trim():input.trim());if(!/^(www\.|m\.)?youtube\.com$/.test(u.hostname))throw Error();
  const page=await(await fetch(u,{headers:{cookie:'SOCS=CAI'}})).text();id=(page.match(/"externalId":"(UC[\w-]{22})"/)||page.match(/channel_id=(UC[\w-]{22})/))[1]}
 const k=db.kids[current],f=await pull(id);k.channels??=[];if(!k.channels.some(c=>c.id===id))k.channels.push({id,...f});save();return state()}
 catch{return{error:'Could not load that channel. Paste its youtube.com link or @name.'}}});
ipcMain.handle('refresh',async()=>{if(!open)throw Error('locked');await refresh(db.kids[current]);return state()});
ipcMain.handle('block',parent(id=>{(db.kids[current].blockedIds??=[]).push(id)}));
ipcMain.handle('unblock',parent(()=>{db.kids[current].blockedIds=[]}));
ipcMain.handle('newPin',parent(p=>{if(/^\d{4,8}$/.test(p))db.pin=L.hash(p);else throw Error('pin')}));
ipcMain.handle('update',async()=>{if(!open)throw Error('locked');const r=await dialog.showOpenDialog(win,{properties:['openFile'],filters:[{name:'KidsTube update',extensions:['ktupdate']}]});
 if(r.canceled)return state();try{L.applyUpdate(fs.readFileSync(r.filePaths[0],'utf8'),__dirname)}catch{return{error:'That update could not be installed.'}}
 app.relaunch();app.exit();return state()});
ipcMain.handle('toggle',parent(id=>{const k=db.kids[current];k.off??=[];k.off=k.off.includes(id)?k.off.filter(x=>x!==id):[...k.off,id]}));
ipcMain.handle('rename',parent((i,n)=>{const a=db.kids[current].apps[i];if(a&&n.trim())a.name=n.trim()}));
ipcMain.handle('addSite',async(e,input)=>{if(!open)throw Error('locked');try{const u=new URL(/^https?:/.test(input)?input:'https://'+input);if(u.protocol!=='https:'||!u.hostname.includes('.'))throw 0;
 db.kids[current].apps.push({url:u.href,name:u.hostname.replace(/^www\./,'')});save();return state()}catch{return{error:'Enter a website address, like pbskids.org'}}});
ipcMain.handle('addMusic',async()=>{if(!open)throw Error('locked');const r=await dialog.showOpenDialog(win,{properties:['openFile','multiSelections'],filters:[{name:'Music',extensions:['mp3','m4a','wav','ogg','flac']}]});
 if(!r.canceled){const k=db.kids[current];(k.music??=[]).push(...r.filePaths.map(p=>({path:p,name:path.parse(p).name})));save()}return state()});
let sites=[];const closeSites=()=>{sites.forEach(w=>w.isDestroyed()||w.destroy());sites=[]};
function openSite(url){const host=new URL(url).hostname.replace(/^www\./,''),ok=x=>{const h=new URL(x).hostname;return h===host||h.endsWith('.'+host)};
 const w=new BrowserWindow({width:1000,height:720,parent:win,autoHideMenuBar:true,webPreferences:{partition:'persist:sites'}});
 for(const n of['will-navigate','will-redirect'])w.webContents.on(n,(e,x)=>{if(!ok(x))e.preventDefault()});
 w.webContents.setWindowOpenHandler(()=>({action:'deny'}));w.loadURL(url);sites.push(w)}
ipcMain.handle('addApp',async()=>{if(!open)throw Error('locked');const r=await dialog.showOpenDialog(win,{properties:['openFile'],defaultPath:process.platform==='darwin'?'/Applications':undefined});
 if(!r.canceled){const p=r.filePaths[0];db.kids[current].apps.push({path:p,name:path.parse(p).name});save()}return state()});
ipcMain.handle('play',(e,type,i)=>{const k=db.kids[current];if(open||L.blocked(k,new Date()))return state();
 const item=type==='apps'?k.apps[i]:L.library(k).find(v=>v.id===i);if(!item)return state();k.history.unshift({name:item.title||item.name,at:Date.now()});k.history.length=Math.min(k.history.length,30);save();
 if(type==='apps'){if(item.url)openSite(item.url);else shell.openPath(item.path)}return state()});
app.whenReady().then(()=>{file=path.join(app.getPath('userData'),'data.json');try{db=JSON.parse(fs.readFileSync(file))}catch{}
 // Served over localhost because YouTube embeds refuse file:// pages
 const srv=http.createServer((q,r)=>{const n=(q.url.match(/^\/music\/(\d+)$/)||[])[1];
  if(n!==undefined){const k=db.kids[current],t=k?.music?.[n];if(!t||open||L.blocked(k,new Date())||!fs.existsSync(t.path)){r.writeHead(404);return r.end()}
   const size=fs.statSync(t.path).size,g=(q.headers.range||'').match(/bytes=(\d+)-(\d*)/),a=g?+g[1]:0,b=g&&g[2]?Math.min(+g[2],size-1):size-1;
   if(a>b){r.writeHead(416);return r.end()}
   r.writeHead(g?206:200,{'Accept-Ranges':'bytes','Content-Length':b-a+1,...(g&&{'Content-Range':`bytes ${a}-${b}/${size}`})});return fs.createReadStream(t.path,{start:a,end:b}).pipe(r)}
const f={'/':'index.html','/ui.js':'ui.js'}[q.url];if(!f){r.writeHead(404);return r.end()}
  r.writeHead(200,{'Content-Type':f.endsWith('js')?'text/javascript':'text/html; charset=utf-8'});r.end(fs.readFileSync(path.join(__dirname,f)))});
 srv.listen(0,'127.0.0.1',()=>{const url=`http://127.0.0.1:${srv.address().port}/`;
  win=new BrowserWindow({width:1100,height:760,autoHideMenuBar:true,webPreferences:{preload:path.join(__dirname,'preload.js')}});
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  win.webContents.on('will-navigate',e=>e.preventDefault());
  win.on('close',e=>{if(db.kiosk&&!open)e.preventDefault()});
  win.loadURL(url);db.kids.forEach(refresh);win.setKiosk(db.kiosk)});
 setInterval(()=>{const k=db.kids[current];if(k&&L.blocked(k,new Date()))closeSites();if(!open&&k&&!L.blocked(k,new Date())){k.used+=5;k.since=(k.since||0)+5;save()}},5000)});
app.on('window-all-closed',()=>app.quit());
