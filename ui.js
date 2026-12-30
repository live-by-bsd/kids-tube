let S,playing=null,msg='',q='',page='launcher',post=null;
const h=(t,p={},...c)=>{const e=Object.assign(document.createElement(t),p);e.append(...c.filter(x=>x!=null));return e};
const btn=(t,f)=>h('button',{textContent:t,onclick:f});
async function call(...a){const r=await kt(...a);if(r.error)msg=r.error;else{S=r;msg=''}render()}
function pinBox(){const i=h('input',{type:'password',inputMode:'numeric',maxLength:8,placeholder:'PIN',onkeydown:e=>{if(e.key==='Enter')call('unlock',i.value)}});
 main.replaceChildren(h('h2',{textContent:S.hasPin?'Parent PIN':'Create a parent PIN'}),i,' ',btn('Unlock',()=>call('unlock',i.value)),' ',btn('Back',render),h('p',{textContent:msg}));i.focus()}
function go(p,v=null){page=p;playing=v;render()}
const link=(n,tag='span')=>h(tag,{textContent:n,role:'link',tabIndex:0,style:'cursor:pointer;text-decoration:underline',onclick:e=>{e.stopPropagation();go('ch:'+n)},onkeydown:e=>{if(e.key==='Enter'){e.stopPropagation();e.preventDefault();go('ch:'+n)}}});
const card=(v,i)=>h('button',{className:'card',onclick:async()=>{await call('play','videos',v.id);if(!S.blocked)go(page,v)}},h('img',{src:`https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`,alt:''}),h('div',{},h('strong',{textContent:v.title}),v.channel?link(v.channel):null));
const grid=a=>a.length?h('div',{className:'grid'},...a.map(card)):h('p',{textContent:'No videos here yet.'});
function watch(k,v){const f=h('iframe',{src:`https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&controls=0&disablekb=1&fs=0&rel=0&enablejsapi=1&origin=${location.origin}`,allow:'autoplay; encrypted-media',sandbox:'allow-scripts allow-same-origin allow-presentation'});
 const send=o=>f.contentWindow?.postMessage(JSON.stringify(o),'*'),cmd=(func,...args)=>send({event:'command',func,args});
 let state=1,ready=false;const toggle=()=>cmd(state===1?'pauseVideo':'playVideo');
 const pp=btn('⏯',toggle),seek=h('input',{type:'range',min:0,value:0,onchange:()=>cmd('seekTo',+seek.value,true)});
 const shield=h('div',{className:'shield',onclick:toggle}),box=h('div',{className:'player'},f,shield);
 f.onload=()=>send({event:'listening',id:1});
 post=e=>{if(e.source!==f.contentWindow)return;const i=JSON.parse(e.data).info;if(!i)return;if(!ready){ready=true;cmd('setVolume',k.vol??80)}
  if(i.duration)seek.max=i.duration;if(i.currentTime!=null)seek.value=i.currentTime;if(i.playerState!=null){state=i.playerState;if(state===0)box.replaceChildren(btn('Watch again',render))}};
 const rest=k.library.filter(x=>x.id!==v.id).sort((a,b)=>(b.channel===v.channel)-(a.channel===v.channel)).slice(0,12);
 return h('div',{className:'watch'},h('div',{className:'left'},box,h('div',{className:'bar'},pp,seek,btn('⛶',()=>box.parentNode.requestFullscreen())),h('h2',{textContent:v.title}),v.channel?h('p',{},h('span',{className:'av',textContent:v.channel[0]}),link(v.channel)):null),h('div',{className:'next'},...rest.map(card)))}
addEventListener('message',e=>{try{post?.(e)}catch{}});
const APPS={home:['▶️','KidsTube'],music:['🎵','Music'],ttt:['❌','Tic-tac-toe'],memory:['🧠','Memory match'],paint:['🎨','Paint']};
const tile=(icon,name,f)=>h('button',{className:'card tile',onclick:f},h('div',{textContent:icon,style:'font-size:56px;text-align:center;background:#f2f2f2;border-radius:12px;padding:24px'}),h('strong',{textContent:name,style:'text-align:center;padding:6px'}));
function music(k){const a=h('audio',{controls:true,volume:(k.vol??80)/100,style:'width:100%'}),now=h('h3',{textContent:'Pick a song'}),t=k.music||[];let n=0;
 const go_=i=>{n=i;a.src='/music/'+i;a.play();now.textContent=t[i].name};a.onended=()=>n+1<t.length&&go_(n+1);
 return[h('h2',{textContent:'Music'}),now,a,h('ul',{},...t.map((x,i)=>h('li',{},btn(x.name,()=>go_(i))))),t.length?null:h('p',{textContent:'Ask a grown-up to add songs.'})]}
function ttt(){const b=Array(9).fill(''),msg_=h('h3',{textContent:'You are X'}),cells=b.map((_,i)=>btn(' ',()=>move(i))),lines=['012','345','678','036','147','258','048','246'];
 const win=p=>lines.some(l=>[...l].every(i=>b[i]===p)),put=(i,p)=>{b[i]=p;cells[i].textContent=p};let done=false;
 const end=t=>{done=true;msg_.textContent=t};
 function move(i){if(done||b[i])return;put(i,'X');if(win('X'))return end('You win!');const free=b.map((v,j)=>v?null:j).filter(j=>j!==null);if(!free.length)return end('A tie!');
  const smart=p=>free.find(j=>{b[j]=p;const w=win(p);b[j]='';return w});put(smart('O')??smart('X')??free[Math.random()*free.length|0],'O');if(win('O'))end('Computer wins!')}
 cells.forEach(c=>c.style.cssText='height:90px;font-size:40px;border-radius:12px');
 return[h('h2',{textContent:'Tic-tac-toe'}),msg_,h('div',{style:'display:grid;grid-template-columns:repeat(3,90px);gap:8px'},...cells),h('p',{},btn('New game',render))]}
function memory(){const d=[...'🐶🐱🦊🐸🐵🦁🐼🐙'].flatMap(x=>[x,x]).sort(()=>Math.random()-.5);let up=[],wait=false;
 const cells=d.map(x=>{const c=btn('?',()=>{if(wait||c.textContent!=='?')return;c.textContent=x;up.push(c);if(up.length<2)return;
  if(up[0].textContent===x){up=[];return}wait=true;setTimeout(()=>{up.forEach(e=>e.textContent='?');up=[];wait=false},800)});c.style.cssText='height:80px;font-size:34px;border-radius:12px';return c});
 return[h('h2',{textContent:'Memory match'}),h('div',{style:'display:grid;grid-template-columns:repeat(4,80px);gap:8px'},...cells),h('p',{},btn('New game',render))]}
function paint(){const c=h('canvas',{width:800,height:500,style:'border:1px solid #ccc;border-radius:12px;max-width:100%;touch-action:none'}),x=c.getContext('2d'),col=h('input',{type:'color',value:'#ff0000'}),size=h('input',{type:'range',min:2,max:40,value:8});
 const at=e=>{const r=c.getBoundingClientRect();return[(e.clientX-r.left)*800/r.width,(e.clientY-r.top)*500/r.height]};
 c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);x.beginPath();x.moveTo(...at(e));c.onpointermove=m=>{x.strokeStyle=col.value;x.lineWidth=size.value;x.lineCap='round';x.lineTo(...at(m));x.stroke()}};
 c.onpointerup=()=>c.onpointermove=null;return[h('h2',{textContent:'Paint'}),h('p',{},col,size,btn('Clear',()=>x.clearRect(0,0,800,500))),c]}
function launcher(k){const off=k.off||[];return[h('h2',{textContent:`Hi, ${k.name}!`}),h('div',{className:'grid'},...Object.entries(APPS).filter(([id])=>!off.includes(id)).map(([id,[i,n]])=>tile(i,n,()=>go(id))),
 ...k.apps.map((a,i)=>tile(a.url?'🌐':'🚀',a.name,()=>call('play','apps',i))))]}
function render(){const k=S.kids[S.current],kid=!S.open&&k&&S.hasPin;post=null;
 nav.replaceChildren(...S.kids.map((x,i)=>btn(x.name,()=>{page='launcher';playing=null;call('pick',i)})),' ',S.open?btn('Done, lock',()=>call('lock')):btn('🔒 Parents',()=>{playing=null;msg='';pinBox()}));
 if(kid&&(k.off||[]).includes(page.startsWith('ch:')?'home':page)){page='launcher';playing=null}
 const tube=page==='home'||page.startsWith('ch:');
 search.hidden=!kid||!tube||k.search===false||!!S.blocked;side.hidden=!kid||!tube||!!S.blocked;
 if(!S.hasPin)return pinBox();if(S.open)return parentView(k);if(msg)return pinBox();
 if(!k)return main.replaceChildren(h('h2',{textContent:'Ask a grown-up to add you.'}));
 if(S.blocked){playing=null;return main.replaceChildren(h('h2',{textContent:{bedtime:'It’s bedtime. See you tomorrow!',limit:'Time’s up for today!',break:'Break time! Come back in 5 minutes.',paused:'A grown-up paused KidsTube.'}[S.blocked]}))}
 side.replaceChildren(btn('🏠 Home',()=>go('home')),btn('▦ All apps',()=>go('launcher')),h('h4',{textContent:'Channels'}),...(k.channels||[]).map(c=>btn(c.name,()=>go('ch:'+c.name))));
 if(playing)return main.replaceChildren(watch(k,playing));
 const views={launcher:()=>launcher(k),music:()=>music(k),ttt,memory,paint};
 if(views[page])return main.replaceChildren(...(page==='launcher'?[]:[btn('▦ All apps',()=>go('launcher'))]),...views[page]().filter(Boolean));
 const c=page.startsWith('ch:')?{name:page.slice(3)}:null,match=v=>(v.title+v.channel).toLowerCase().includes(k.search===false?'':q);
 const list=k.library.filter(v=>(!c||v.channel===c.name)&&match(v));
 main.replaceChildren(...(c?[h('div',{className:'banner'}),h('h1',{},h('span',{className:'av',textContent:c.name[0]}),c.name)]:[]),grid(list))}
search.oninput=()=>{q=search.value.toLowerCase();page='home';playing=null;render()};
function parentView(k){const name=h('input',{placeholder:'Child’s name'});
 const ch=h('input',{placeholder:'Channel link or @name',size:36}),pin=h('input',{type:'password',placeholder:'New PIN (4–8 digits)'});
 const site=h('input',{placeholder:'Website, e.g. pbskids.org'});
 const out=[h('h2',{textContent:'Parent settings'}),name,btn('Add child',()=>name.value.trim()&&call('addKid',name.value.trim()))];
 if(k){const url=h('input',{placeholder:'YouTube video link',size:36});
  const lim=h('input',{type:'number',min:0,value:k.limit}),bed=h('input',{type:'time',value:k.bed}),wake=h('input',{type:'time',value:k.wake}),kio=h('input',{type:'checkbox',checked:S.kiosk});
  const num=(v,max)=>h('input',{type:'number',min:0,max,value:v}),wl=num(k.wlimit??k.limit),brk=num(k.brk||0),vol=num(k.vol??80,100),sea=h('input',{type:'checkbox',checked:k.search!==false}),pau=h('input',{type:'checkbox',checked:!!k.paused});
  const list=(type,arr)=>h('ul',{},...arr.map((x,i)=>h('li',{},x.title||x.name,' ',btn('Remove',()=>call('remove',type,i)))));
  out.push(h('h3',{textContent:'Allowed channels'}),ch,btn('Allow channel',()=>call('addChannel',ch.value)),btn('Check for new videos',()=>call('refresh')),list('channels',k.channels||[]),
   h('details',{},h('summary',{textContent:'Block single videos'}),h('ul',{},...k.library.map(v=>h('li',{},v.title,' ',btn('Block',()=>call('block',v.id))))),btn('Unblock all',()=>call('unblock'))),
   h('h3',{textContent:`Approved videos for ${k.name}`}),url,btn('Add video',()=>call('addVideo',url.value)),list('videos',k.videos),
   h('h3',{textContent:`Apps for ${k.name}`}),...Object.entries(APPS).map(([id,[i,n]])=>h('label',{style:'display:block'},h('input',{type:'checkbox',checked:!(k.off||[]).includes(id),onchange:()=>call('toggle',id)}),` ${i} ${n}`)),
   h('h4',{textContent:'Custom apps'}),btn('Add a program',()=>call('addApp')),site,btn('Add website',()=>call('addSite',site.value)),h('ul',{},...k.apps.map((a,i)=>h('li',{},h('input',{value:a.name,onchange:e=>call('rename',i,e.target.value)}),btn('Remove',()=>call('remove','apps',i))))),
   h('h4',{textContent:'Music'}),btn('Add songs',()=>call('addMusic')),list('music',k.music||[]),
   h('h3',{textContent:'Limits'}),h('p',{},'Minutes a day (0 = no limit) ',lim),h('p',{},'Bedtime ',bed,' until ',wake),h('p',{},'Weekend minutes ',wl),h('p',{},'Break every (minutes, 0 = never) ',brk),h('p',{},'Volume ',vol),h('p',{},sea,' Allow search'),h('p',{},pau,' Pause access now'),h('p',{},kio,' Full-screen lock in child mode'),
   btn('Save limits',()=>call('settings',{limit:lim.value,bed:bed.value,wake:wake.value,kiosk:kio.checked,wlimit:wl.value,brk:brk.value,vol:vol.value,search:sea.checked,paused:pau.checked})),' ',btn('Give 15 more minutes',()=>call('extra')),' ',btn(`Delete ${k.name}`,e=>{if(e.target.dataset.sure)call('remove','kid',S.current);else{e.target.dataset.sure=1;e.target.textContent='Click again to delete'}}),
   h('h3',{textContent:'Updates'}),btn('Install update',()=>call('update')),
   h('h3',{textContent:'Parent PIN'}),pin,btn('Change PIN',()=>call('newPin',pin.value)),
   h('h3',{textContent:'Recently opened'}),h('ul',{},...k.history.map(x=>h('li',{textContent:`${x.name} (${new Date(x.at).toLocaleString()})`}))))}
 main.replaceChildren(...out,h('p',{textContent:msg}))}
kt('state').then(s=>{S=s;render()});
setInterval(async()=>{if(S&&!S.open&&!document.querySelector('[type=password]')){const s=await kt('state');const changed=s.blocked!==S.blocked;S=s;if(changed)render()}},5000);
