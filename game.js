/* Classroom Screen: sticker packs and Pictionary. Loaded after the main script in index.html and shares its functions. */
'use strict';
const nk=s=>String(s||'').trim().toLowerCase().replace(/\s+/g,' ');
/* the student on the class list who matches a name typed on the drawing page */
function findSt(c,name){const a=c?allSt(c):[],n=nk(name),f=n.split(' ')[0];const x=a.find(s=>nk(s.n)===n);if(x)return x;const y=a.filter(s=>nk(s.n).split(' ')[0]===f);return y.length===1?y[0]:null}
const chan='BroadcastChannel' in window?new BroadcastChannel('classroom-screen'):{postMessage(){}};

/* ================= sticker packs ================= */
const KIND={all:'Everyone can use it',reward:'Reward: locked until won',secret:'Hidden reward: a surprise'};
const sentPics=new Set(),sentWon={};let sentRoom=null;
const readURL=b=>new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b)});
async function sendPacks(){const room=S.room;if(!room||!DR.L)return;if(sentRoom!==room){sentRoom=room;sentPics.clear();for(const k in sentWon)delete sentWon[k]}
  try{const out={};for(const p of S.packs){if(!p.items.length)continue;out[p.id]={n:p.name,k:p.kind,i:p.items.join(',')};for(const id of p.items)if(!sentPics.has(id)){sentPics.add(id);const b=await get('blobs',id);if(b&&S.room===room)await DR.L.put(room,'stk/'+id,await readURL(b))}}
    if(S.room===room)await DR.L.put(room,'packs',Object.keys(out).length?out:null)}catch(e){console.warn(e);toast('The stickers could not be sent to the students.')}}
/* tell each student which packs they have won; packs are only ever added while the room is open */
function sendWon(c,fresh,who=[]){const D=DR.D;if(!D||!S.room||!DR.L||!c)return;if(sentRoom!==S.room)return;for(const p of D.players){const st=findSt(c,p.name),mine=[...(c.won[nk(st?st.n:p.name)]||[]),...(c.won[nk(p.name)]||[])].filter(id=>S.packs.some(k=>k.id===id));const old=sentWon[p.id]||{},now={...old},isNew=who.includes(nk(st?st.n:p.name));
    for(const id of mine)if(!now[id]||(isNew&&fresh===id))now[id]=isNew&&fresh===id?DR.L.now():1;if(Object.keys(now).length&&JSON.stringify(now)!==JSON.stringify(old)){sentWon[p.id]=now;DR.L.put(S.room,'won/'+p.id,now).catch(()=>{delete sentWon[p.id]})}}}
function givePack(names,pid,label){const c=C(),p=S.packs.find(x=>x.id===pid);if(!c||!p)return;const add=names.map(nk).filter(n=>n&&!(c.won[n]||[]).includes(pid));
  for(const n of add)c.won[n]=[...(c.won[n]||[]),pid];save();sendWon(c,pid,add);if(!add.length)return toast('They already have this pack.');play('pick');confetti();
  toast(`‘${p.name}’ given to ${label}.`,()=>{for(const n of add){c.won[n]=(c.won[n]||[]).filter(x=>x!==pid);if(!c.won[n].length)delete c.won[n]}save();for(const k in sentWon){const pl=DR.D&&DR.D.players.find(x=>x.id===k);const s=pl&&findSt(c,pl.name);if(pl&&add.includes(nk(s?s.n:pl.name))){delete sentWon[k][pid];DR.L.put(S.room,'won/'+k,Object.keys(sentWon[k]).length?sentWon[k]:null).catch(()=>{})}}})}
function dlgGive(gid){const c=C(),g=c.groups.find(x=>x.id===gid),list=g?g.members:allSt(c),ps=S.packs.filter(p=>p.kind!=='all'&&p.items.length);
  if(!ps.length)return dlg('Give a sticker pack',h('p',{},'There is no reward pack yet. Make one with your own pictures first, and set it to ‘Reward’ or ‘Hidden reward’.'),h('div',{class:'rowf'},h('button',{class:'btn p',onclick:()=>dlgStickers()},'Make a reward pack')));
  if(!list.length)return toast('There are no students in this group.');
  let pid=ps[0].id;const box=list.map(s=>[s,h('input',{type:'checkbox',checked:!!g})]);
  dlg('Give a sticker pack'+(g?': '+g.name:''),h('p',{},'They keep it for good. It opens again whenever they join the drawing board with the same name.'),h('div',{class:'packs'},ps.map((p,i)=>h('label',{class:'pc'},h('input',{type:'radio',name:'pk',checked:!i,onchange(){pid=p.id}}),h('b',{},p.name),h('span',{class:'th'},p.items.slice(0,5).map(thumb))))),
    h('h3',{},'Who gets it?'),h('div',{class:'ticks'},box.map(([s,i])=>h('label',{},i,' '+s.n))),h('div',{class:'rowf'},h('button',{class:'btn p',onclick(){const y=box.filter(b=>b[1].checked).map(b=>b[0].n);if(!y.length)return toast('Tick at least one student.');shut();givePack(y,pid,g&&y.length===list.length?g.name:y.length>2?y.length+' students':y.join(' and '))}},'Give the pack')))}
const thumb=id=>{const i=h('img',{alt:'',draggable:false});url(id).then(u=>i.src=u);return i};
/* keep uploads small, and give plain photos rounded corners and a white edge so that they look like stickers */
async function toSticker(f){const im=new Image(),u=URL.createObjectURL(f);im.src=u;try{await im.decode()}finally{URL.revokeObjectURL(u)}const k=Math.min(1,240/Math.max(im.naturalWidth,im.naturalHeight)),w=Math.max(1,Math.round(im.naturalWidth*k)),hh=Math.max(1,Math.round(im.naturalHeight*k));const cv=h('canvas',{width:w,height:hh}),x=cv.getContext('2d');x.drawImage(im,0,0,w,hh);
  const d=x.getImageData(0,0,w,hh).data;let clear=false;for(let i=3;i<d.length;i+=4)if(d[i]<200){clear=true;break}
  if(!clear){const c2=h('canvas',{width:w,height:hh}),y=c2.getContext('2d'),e=Math.min(w,hh)*.035;y.fillStyle='#fff';y.beginPath();y.roundRect(0,0,w,hh,e*4);y.fill();y.beginPath();y.roundRect(e,e,w-2*e,hh-2*e,e*3);y.clip();y.drawImage(cv,0,0);return new Promise(r=>c2.toBlob(r,'image/webp',.9))}return new Promise(r=>cv.toBlob(r,'image/webp',.92))}
function dlgStickers(){const c=C(),again=()=>{const y=$('#dlg').scrollTop;dlgStickers();$('#dlg').scrollTop=y},done=()=>{save();sendPacks();again()};
  dlg('Stickers',h('p',{},'Students use these on the drawing board. Everyone always has the basic set (12 Kiki faces and 12 pictures). Add your own packs here.'),h('img',{src:'stickers.png',alt:'Basic sticker set',class:'sheet'}),
    S.packs.map(p=>{const has=c?Object.keys(c.won).filter(n=>c.won[n].includes(p.id)):[];return h('section',{class:'pk1'},h('div',{class:'rowf',style:'margin:0;flex-wrap:nowrap'},h('input',{type:'text',value:p.name,maxLength:30,'aria-label':'Pack name',onchange(){p.name=this.value.trim()||p.name;save();sendPacks()}}),
      h('select',{'aria-label':'Who can use this pack',class:'sel',onchange(){p.kind=this.value;done()}},Object.entries(KIND).map(([k,l])=>h('option',{value:k,selected:k===p.kind},l))),tb('bin','Remove this pack',()=>{undoable(`‘${p.name}’ removed.`,()=>{S.packs=S.packs.filter(x=>x.id!==p.id);S.classes.forEach(k=>{for(const n in k.won){k.won[n]=k.won[n].filter(x=>x!==p.id);if(!k.won[n].length)delete k.won[n]}})});sendPacks();again()},{iconOnly:1})),
      h('div',{class:'stks'},p.items.map(id=>h('div',{},thumb(id),h('button',{title:'Remove this sticker','aria-label':'Remove this sticker',onclick(){p.items=p.items.filter(x=>x!==id);done()}},'×'))),h('button',{class:'addp',async onclick(){let bad=0;for(const f of await pick('image/*',true))try{const id=await putBlob(await toSticker(f));p.items.push(id)}catch(e){bad++}if(bad)toast('Some files could not be opened as pictures.');done()}},'+ Add pictures')),
      p.kind==='all'?null:h('p',{class:'has'},has.length?['Won by: ',has.map(n=>h('button',{class:'nmx',title:'Take the pack back from '+n,onclick(){undoable('Pack taken back.',()=>{const k=C();k.won[n]=k.won[n].filter(x=>x!==p.id);if(!k.won[n].length)delete k.won[n]});again()}},(c&&findSt(c,n)||{n}).n+' ×'))]:'Nobody in this class has won it yet. ',c&&p.items.length&&allSt(c).length?h('button',{class:'btn sm',onclick:()=>dlgGive()},'Give to students'):null))}),
    h('div',{class:'rowf'},h('button',{class:'btn p',onclick(){S.packs.push({id:uid(),name:'My pack '+(S.packs.length+1),kind:'reward',items:[]});save();again()}},'New pack')))}

/* ================= Pictionary ================= */
let G=null,spun=false;const seenSig={};
const saveG=()=>put('kv','game',G?clone(G):null).catch(()=>{});
const gCls=()=>G&&S.classes.find(c=>c.id===G.cls);
const alts=w=>w.split('/').map(x=>x.trim()).filter(Boolean);
const plain=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’]/g,'').replace(/[^\p{L}\p{N} ]+/gu,' ').replace(/\s+/g,' ').trim().replace(/^(a|an|the|to) (?=.)/,'');
function dist(a,b){const d=[...Array(a.length+1)].map((_,i)=>[i]);for(let j=0;j<=b.length;j++)d[0][j]=j;for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]!==b[j-1]));if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1)}return d[a.length][b.length]}
/* letters of the answer that the guess has in the right order; the others show as blanks */
function gaps(g,w){const n=g.length,m=w.length,t=[...Array(n+1)].map(()=>Array(m+1).fill(0));for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)t[i][j]=g[i]===w[j]?t[i+1][j+1]+1:Math.max(t[i+1][j],t[i][j+1]);let i=0,j=0,o='';while(j<m){if(i<n&&g[i]===w[j]&&t[i][j]===t[i+1][j+1]+1){o+=w[j];i++;j++}else if(i<n&&t[i+1][j]>=t[i][j+1])i++;else{o+=w[j]===' '?' ':'_';j++}}return o}
function check(guess,word){const g=plain(guess);if(!g)return{r:'no'};let best=null;for(const a of alts(word)){const w=plain(a);if(!w)continue;if(g===w)return{r:'ok'};if(g.replace(/ /g,'')===w.replace(/ /g,''))best={r:'space'};else{const d=dist(g,w);if(!best&&w.length>=4&&d<=(w.length<6?1:2)){const p=gaps(g,w);best=p.includes('_')?{r:'close',h:p}:{r:'extra'}}}}return best||{r:'no'}}
const hintOf=w=>w?alts(w)[0].replace(/[\p{L}\p{N}]/gu,'_'):'';
const player=id=>DR.D&&DR.D.players.find(p=>p.id===id);
const parseWords=t=>[...new Map(String(t||'').split(/[\n,;]+/).map(x=>x.replace(/^\s*\d+[.)]\s+/,'').trim().slice(0,40)).filter(x=>plain(x)).map(x=>[nk(x),x])).values()];

function nextWord(t){const c=gCls();let i=G.deck.findIndex(w=>!t.had.includes(w)),w=null;if(i>=0)w=G.deck.splice(i,1)[0];
  else{const busy=Object.values(G.T).map(x=>x.word),a=G.all.filter(x=>!t.had.includes(x)&&!busy.includes(x));if(a.length)w=a[Math.floor(Math.random()*a.length)]}
  t.word=w;t.q++;t.guess='';if(w){t.had.push(w);if(c&&!c.used.includes(nk(w)))c.used.push(nk(w));save()}
  if(t.artist)DR.L.put(G.room,`players/${t.artist}/p`,null).catch(()=>{})}
function pubG(){if(!G)return;const T={},W={};for(const id of G.order){const t=G.T[id],a=player(t.artist);T[id]={n:t.name,c:t.color,a:t.artist||'',an:a?a.name:t.an||'',q:t.q,s:t.n,hint:G.hint?hintOf(t.word):'',hide:!!t.hide,out:!t.word,last:t.last||null};if(t.artist&&t.word&&G.ph==='play')W[t.artist]=t.q+'|'+t.word}
  DR.L.patch(G.room,{game:{id:G.id,mode:G.mode,ph:G.ph,end:G.end,typed:G.typed,T,who:G.who,rev:G.rev||null},word:Object.keys(W).length?W:null}).catch(e=>{console.warn(e);toast('The game could not reach the students. Please check your internet.')});
  saveG();renderGame();ctx()}
function startGame(o){const c=C(),all=parseWords(o.words);if(!DR.D||!S.room||!c||!all.length)return;c.words=o.words;let deck=all.filter(w=>!c.used.includes(nk(w)));if(!deck.length){c.used=c.used.filter(u=>!all.some(w=>nk(w)===u));deck=[...all]}
  for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
  G={id:uid(),room:S.room,cls:c.id,mode:o.mode,typed:!!o.typed,hint:!!o.hint,secs:o.secs,end:0,ph:'play',T:{},order:[],who:{},grp:o.who||{},deck,all,seen:{},near:{},rev:null};
  const mk=(id,name,color,a)=>{G.order.push(id);G.T[id]={name,color,artist:a,an:(player(a)||{}).name||'',n:0,q:0,word:null,had:[],hide:false,last:null,guess:''}};
  if(G.mode==='class')mk('all',c.name,'#F6C9A8',o.artists.all);else for(const g of c.groups)if(o.artists[g.id])mk(g.id,g.name,g.color,o.artists[g.id]);
  for(const p of DR.D.players){if(p.g)G.seen[p.id]=G.seen['s'+p.id]=p.g.n;join_(p)}for(const id of G.order){markDrawn(G.T[id].artist);nextWord(G.T[id])}
  G.end=DR.L.now()+G.secs*1000;select(null);save();pubG()}
/* which team a student guesses for; a student who joins late is matched by name */
function join_(p){if(G.mode==='class'){G.who[p.id]='all';return}const c=gCls(),pick=G.grp[p.id],s=findSt(c,p.name),g=pick||(s&&(c.groups.find(x=>x.members.includes(s))||{}).id);if(g&&G.T[g])G.who[p.id]=g}
function groupOf(id){const c=gCls(),p=player(id);if(!c||!p)return{};const s=findSt(c,p.name),g=c.groups.find(x=>x.id===G.grp[id])||(s&&c.groups.find(x=>x.members.includes(s)));return{g,s}}
function addScore(c,ids){let won=null;for(const id of ids){const o=c.scores[id]||0;c.scores[id]=o+1;if(o<c.target&&o+1>=c.target)won=won||(c.groups.find(g=>g.id===id)||allSt(c).find(s=>s.id===id)||{});if(C()===c)document.querySelectorAll(`[data-pts="${id}"]`).forEach(e=>setPts(e,id))}save();if(won)celebrate(won.name||won.n||'Team',c.target);else play('plus')}
function correct(tid,by,gid){const t=G&&G.T[tid],c=gCls();if(!t||G.ph!=='play'||!t.word||!c)return;const nm=by&&player(by)?player(by).name:'';
  if(G.mode==='teams'){t.n++;t.last={w:t.word,by:nm,q:t.q};nextWord(t);addScore(c,[tid])}
  else{const {g,s}=by?groupOf(by):{g:c.groups.find(x=>x.id===gid),s:allSt(c).find(x=>x.id===gid)};t.n++;G.ph='reveal';G.rev={w:t.word,by:nm||(s||{}).n||'',g:(g||{}).name||''};confetti();const ids=[g&&g.id,s&&s.id].filter(Boolean);if(ids.length)addScore(c,ids);else play('plus')}
  pubG()}
function skipWord(tid){const t=G&&G.T[tid];if(!t||G.ph!=='play'||!t.word)return;const w=t.word,c=gCls();G.deck.push(w);if(c)c.used=c.used.filter(x=>x!==nk(w));t.last=null;nextWord(t);pubG()}
function timeUp(){if(!G||G.ph!=='play')return;play('timer');if(G.mode==='class'){G.ph='reveal';G.rev={w:G.T.all.word||'',by:'',g:''}}else{G.ph='over';G.rev=null}pubG()}
function again(a){const t=G.T.all;if(!player(a))return;t.artist=a;t.an=player(a).name;t.hide=false;t.last=null;markDrawn(a);nextWord(t);if(!t.word){endGame();return toast('All the words have been used.')}G.ph='play';G.rev=null;G.end=DR.L.now()+G.secs*1000;pubG()}
function endGame(){if(!G)return;const r=G.room;G=null;saveG();renderGame();ctx();if(S.room===r&&DR.L)DR.L.patch(r,{game:null,word:null,res:null}).catch(()=>{})}
function guesses(D){if(!G)return;if(G.typed)for(const p of D.players){const g=p.g;if(!g||typeof g.t!=='string'||G.seen[p.id]===g.n)continue;G.seen[p.id]=g.n;const tid=G.who[p.id],t=G.T[tid];if(!t||t.artist===p.id)continue;let a;
    if(G.ph!=='play'||g.q!==t.q||!t.word)a={r:'late'};else{a=check(g.t.slice(0,60),t.word);t.guess=p.name+': '+g.t.slice(0,40);if(a.r==='close'){const k=p.id+t.q;G.near[k]=(G.near[k]||0)+1;if(G.near[k]<2)delete a.h}}
    DR.L.put(G.room,'res/'+p.id,{n:g.n,...a}).catch(()=>{});if(a.r==='ok')correct(tid,p.id);else ctx()}
  if(G)for(const p of D.players)if(p.g&&p.g.skip&&G.T[G.who[p.id]]&&G.T[G.who[p.id]].artist===p.id&&G.seen['s'+p.id]!==p.g.n){G.seen['s'+p.id]=p.g.n;if(p.g.q===G.T[G.who[p.id]].q)skipWord(G.who[p.id])}}

/* ---------- choose an artist with the lucky wheel effect ---------- */
function markDrawn(id){const c=gCls()||C(),p=player(id);if(c&&p&&!c.drawn.includes(nk(p.name)))c.drawn.push(nk(p.name));save()}
function spinArtist(ids,title,cb){if(spun)return;const c=C(),ps=ids.map(player).filter(Boolean);if(!ps.length)return toast('Nobody has joined yet.');let cand=ps.filter(p=>!c.drawn.includes(nk(p.name)));if(!cand.length){c.drawn=c.drawn.filter(n=>!ps.some(p=>nk(p.name)===n));cand=ps}
  const win=cand[Math.floor(Math.random()*cand.length)],at=ps.indexOf(win);let steps=at+1;if(ps.length>1)while(steps<18)steps+=ps.length;const chips=ps.map(p=>h('span',{},p.name)),o=h('div',{id:'spin'},h('div',{},h('h2',{},title),h('div',{class:'chips'},chips)));document.body.append(o);spun=true;let i=0;const off=steps-1-at;
  const go=()=>{chips.forEach(x=>x.className='');if(i<steps){chips[(((i-off)%ps.length)+ps.length)%ps.length].className='run1';tick();i++;return setTimeout(go,45+360*Math.pow(i/steps,3.2))}chips[at].className='got';play('pick');setTimeout(()=>{o.remove();spun=false;cb(win.id)},1500)};go()}
const spinNext=()=>spinArtist(DR.D.players.filter(p=>p.on).map(p=>p.id),'Who is the next artist?',again);

/* ---------- what the class sees ---------- */
const mmss=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
const leftS=()=>G?Math.max(0,Math.ceil((G.end-DR.L.now())/1000)):0;
let views={},gameKey='';
function renderGame(){let e=$('#game');if(!G||!DR.L){if(e)e.remove();gameKey='';return}if(!e){e=h('div',{id:'game'});document.body.append(e)}const c=gCls()||C(),names=!DR.D||DR.D.state.names!==false;
  let fresh=false;const key=[G.id,G.ph,G.order.join(),JSON.stringify(G.rev),c.groups.map(g=>g.id+g.name).join(),names].join('~');
  if(key!==gameKey){gameKey=key;views={};const cl=h('b',{class:'gclk',role:'timer'}),btn=(l,f,p)=>h('button',{class:'btn'+(p?' p':''),onclick:f},l);
    const head=h('header',{},h('h2',{},'Pictionary'),cl,btn('End game',()=>G&&G.ph==='play'?dlg('End this game?',h('p',{},'Points already won stay on the scoreboard.'),h('div',{class:'rowf'},btn('End game',()=>{shut();endGame()},1),btn('Cancel',shut))):endGame()));views.clk=cl;
    if(G.ph==='over'){const r=G.order.map(id=>G.T[id]).sort((a,b)=>b.n-a.n);e.replaceChildren(head,h('div',{class:'gres'},h('h1',{},'Time’s up!'),h('ol',{},r.map(t=>{const k=r.filter(x=>x.n>t.n).length;return h('li',{style:'--c:'+t.color},h('span',{},['🥇','🥈','🥉'][k]||k+1),h('b',{},t.name),h('i',{},t.n+(t.n===1?' word':' words')))})),h('div',{class:'rowf',style:'justify-content:center'},btn('New round',()=>{teacherWin('#game')},1),btn('Give a sticker pack',()=>{const top=G.order.find(id=>G.T[id].n===r[0].n);dlgGive(top)}),btn('Close',endGame))))}
    else{const box=h('div',{class:'gps'});for(const id of G.order){const t=G.T[id],cv=h('canvas',{width:1000,height:800}),v=views[id]={cv,sub:h('span',{class:'ga'}),n:h('b',{class:'gn'}),hint:h('span',{class:'gh'}),veil:h('div',{class:'gv'}),flash:h('div',{class:'gf'}),hide:btn('Hide',()=>{t.hide=!t.hide;pubG()})};seenSig[id]=null;
        const team=G.mode==='teams';box.append(h('section',{class:'gp',style:'--c:'+t.color},h('div',{class:'gt'},team?h('b',{},t.name):null,v.sub,team?v.n:null),h('div',{class:'gc'},cv,v.veil,v.flash),h('div',{class:'gb1'},v.hint,G.ph==='play'?[team?btn('✓ Correct',()=>correct(id),1):null,btn('Skip',()=>skipWord(id)),v.hide]:null)))}
      let foot=null;if(G.mode==='class'&&G.ph==='play'){const rows=c.groups.length?c.groups.map(g=>[g.id,g.name]):allSt(c).map(s=>[s.id,s.n]);foot=h('footer',{},h('span',{},'Who got it?'),(rows.length?rows:[[null,'Correct']]).map(([id,n])=>btn(n,()=>correct('all',null,id))))}
      if(G.ph==='reveal')foot=h('footer',{class:'rev'},h('h1',{},G.rev.by||G.rev.g?`🎉 ${names||!G.rev.by?[G.rev.by,G.rev.g&&G.rev.by?`(${G.rev.g})`:G.rev.g].filter(Boolean).join(' '):G.rev.g||'Correct'}! `:'Time’s up! ',h('span',{},'The answer is ',h('b',{},G.rev.w),'.')),h('div',{class:'rowf',style:'margin:0;justify-content:center'},btn('Spin for the next artist',spinNext,1),btn('Same artist, new word',()=>again(G.T.all.artist)),btn('Choose the artist',()=>teacherWin('#game')),btn('Finish',endGame)));
      e.replaceChildren(...[head,box,foot].filter(Boolean))}fresh=true}
  for(const id of G.order){const t=G.T[id],v=views[id];if(!v)continue;v.n.textContent=t.n;v.sub.textContent=names&&t.an?t.an+(G.order.length>3?'':' is drawing'):'';v.hint.textContent=G.ph==='play'?(t.word?(G.hint?hintOf(t.word):''):'All words done!'):'';v.veil.style.display=t.hide?'grid':'none';v.veil.textContent='Hidden by the teacher';v.hide.textContent=t.hide?'Show':'Hide';
    if(t.last&&v.lq!==t.last.q){if(v.lq!==undefined||t.last.q===t.q-1){v.flash.textContent='✓ '+t.last.w;v.flash.classList.remove('go');void v.flash.offsetWidth;v.flash.classList.add('go')}v.lq=t.last.q}else if(!t.last)v.lq=0}
  paintGame();tickGame();if(fresh)layGame()}
function layGame(){const b=$('.gps');if(!b)return;const n=b.children.length,r=b.getBoundingClientRect(),gap=10;let best=[1,0];for(let c=1;c<=n;c++){const rows=Math.ceil(n/c),w=(r.width-gap*(c-1))/c,hh=(r.height-gap*(rows-1))/rows-92,k=Math.min(w-8,hh*1.25);if(k>best[1])best=[c,k]}b.style.gridTemplateColumns=`repeat(${best[0]},${Math.floor(best[1]+8)}px)`}
addEventListener('resize',layGame);
function paintGame(){if(!G||!DR.D||!DR.L)return;for(const id of G.order){const v=views[id],p=player(G.T[id].artist);if(!v||!v.cv)continue;const a=p?p.p:[],s=(p?p.id:'')+DR.L.sigOf(a);if(seenSig[id]!==s){seenSig[id]=s;DR.L.paint(v.cv,a.map(DR.L.unpack).filter(Boolean))}}}
function tickGame(){if(!G||!DR.L)return;const l=leftS();if(views.clk){views.clk.textContent=G.ph==='play'?mmss(l):'';views.clk.classList.toggle('low',G.ph==='play'&&l<=10)}if(G.ph==='play'&&l<=0)timeUp()}
setInterval(tickGame,250);

/* ---------- called by the drawing board, and by the teacher window ---------- */
function roomTick(D){if(sentRoom!==S.room)sendPacks().then(()=>sendWon(C()));else sendWon(C());
  if(G&&G.room===S.room){let add=false;for(const p of D.players)if(!G.who[p.id]){join_(p);add=add||!!G.who[p.id]}if(add)pubG();guesses(D);if(!$('#game'))renderGame();paintGame()}ctx()}
function roomGone(){if(G){G=null;saveG();renderGame()}ctx()}
let ctxT;function ctx(){clearTimeout(ctxT);ctxT=setTimeout(()=>{const c=C();chan.postMessage({type:'ctx',room:S.room,cls:c&&c.name,groups:c?c.groups.map(g=>({id:g.id,name:g.name,color:g.color,m:g.members.map(s=>s.id)})):[],hits:c?c.hits:[],words:c?c.words:'',used:c?c.used:[],match:c&&DR.D?Object.fromEntries(DR.D.players.map(p=>[p.id,(findSt(c,p.name)||{}).id||''])):{},packs:S.packs.filter(p=>p.kind!=='all'&&p.items.length).map(p=>({id:p.id,name:p.name})),
    game:G&&{id:G.id,mode:G.mode,ph:G.ph,end:G.end,rev:G.rev,T:G.order.map(id=>{const t=G.T[id];return{id,name:t.name,color:t.color,artist:t.artist,an:t.an,n:t.n,word:t.word,hide:t.hide,guess:t.guess}})}})},60)}
function fromTeacher(d){if(d.type==='hello')return ctx();if(d.room!==S.room)return;const c=C();
  if(d.type==='words'&&c){c.words=d.words;save()}
  if(d.type==='fresh'&&c){c.used=[];save();ctx()}
  if(d.type==='gift'&&c){const s=findSt(c,d.name);givePack([s?s.n:d.name],d.pack,d.name)}
  if(d.type==='spin'){const g=c.groups.find(x=>x.id===d.tid);spinArtist(d.ids,g?`${g.name}: who will draw?`:'Who will draw?',u=>chan.postMessage({type:'spun',tid:d.tid,uid:u}))}
  if(d.type==='start')startGame(d);
  if(!G)return;if(d.type==='correct')correct(d.tid,null,d.gid);if(d.type==='skip')skipWord(d.tid);if(d.type==='hide'&&G.T[d.tid]){G.T[d.tid].hide=!G.T[d.tid].hide;pubG()}
  if(d.type==='next')d.uid==='spin'?spinNext():again(d.uid);if(d.type==='end')endGame()}
chan.onmessage=e=>e.data&&fromTeacher(e.data);
booted.then(()=>get('kv','game')).then(g=>{if(g&&S.room===g.room){G=g;if(DR.D)renderGame()}}).catch(()=>{});
