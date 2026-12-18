import './style.css';
// Wall Street CTH — vitrine (/) e painel do dono (/admin), ligados à API em /api (Neon Postgres).
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const brl=n=>(+n||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const num=v=>parseFloat(String(v).replace(/\./g,'').replace(',','.'))||0;
const ADMIN=location.pathname==='/admin'||location.pathname.startsWith('/admin/');
const SCALE={calcado:['34','35','36','37','38','39','40','41','42','43','44'],roupa:['PP','P','M','G','GG','XG'],calca:['36','38','40','42','44','46','48']};
const DAYS=['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];

/* estado carregado da API: cats, products, promos (faixas), cfg (dados da loja) */
const DEF={card:10,cardNote:'',pix:'',wa:'',wa2:'',ig:'wallstreet.cth',mail:'',addr:'Pato Branco',city:'Pato Branco · PR',hours:[[null,null],[null,null],[null,null],[null,null],[null,null],[null,null],[null,null]]};
let DB={cats:[],products:[],promos:[],cfg:{...DEF}};
let ME=null,LOCKED=false,SEC={fails:0};

async function api(path,{method='GET',body}={}){
 let r;
 try{r=await fetch('/api/'+path,{method,headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined,credentials:'same-origin'})}
 catch(e){throw new Error('Sem conexão. Confira a internet e tente de novo.')}
 let d=null;try{d=await r.json()}catch(e){}
 if(r.status===401&&ADMIN&&path!=='login'){ME=null;showLogin();throw new Error((d&&d.error)||'Faça login novamente.')}
 if(!r.ok)throw new Error((d&&d.error)||'Algo deu errado. Tente de novo.');
 return d;
}
/* roda uma ação no servidor; se falhar, mostra o erro e devolve null */
async function run(fn,okMsg,undo){try{const r=await fn();if(okMsg)toast(okMsg,undo);return r??true}catch(e){toast(e.message);return null}}
const putP=(p,patch)=>api('products?id='+p.id,{method:'PUT',body:patch}).then(r=>{Object.assign(p,r);return r});

const cat=id=>DB.cats.find(c=>c.id==id)||{name:'Sem categoria',type:'unico',icon:'bag'};
const typ=p=>cat(p.cat).type;
const hasSz=p=>typ(p)!=='unico';
const scaleOf=p=>SCALE[typ(p)]||[];
const sortSz=a=>{const all=[...SCALE.roupa,...Array.from({length:21},(_,i)=>String(30+i))];return a.sort((x,y)=>{const i=all.indexOf(x),j=all.indexOf(y);return (i<0?999:i)-(j<0?999:j)||x.localeCompare(y)})};
const tot=p=>hasSz(p)?Object.values(p.sizes||{}).reduce((s,n)=>s+(+n||0),0):(+p.stock||0);
const avail=p=>hasSz(p)?sortSz(Object.keys(p.sizes||{}).filter(k=>p.sizes[k]>0)):[];
const fin=p=>p.promo>0&&p.promo<p.price?p.promo:p.price;
const off=p=>p.promo>0&&p.promo<p.price?Math.round((1-p.promo/p.price)*100):0;

/* arte padrão quando o produto ainda não tem foto */
const HUE={'preto':'#2c2a28','branco':'#ece7e1','cinza':'#8b8783','marrom':'#7a5236','rosa':'#e8b3c1','verde':'#7fb894','verde-água':'#8fd3c3','azul':'#5a7aa3','vermelho':'#c0443c','laranja':'#f5913a','bege':'#d8c3a2','wheat':'#c79a5c'};
let artN=0;
function art(p){
 const c=HUE[(p.color||'').toLowerCase().split(' ')[0]]||'#f5913a',k=cat(p.cat).icon,g='g'+(++artN);
 let body='';
 if(k==='shoe')body=`<g transform="rotate(-8 100 110)"><path d="M34 128c0-22 6-40 14-50 10 2 20 10 30 22l26 12c18 6 40 8 54 16 8 5 10 12 10 18v8H34Z" fill="url(#${g})"/><path d="M34 146h134v10c0 4-3 6-6 6H40c-4 0-6-3-6-6Z" fill="#f2eee9"/><path d="M78 100l10 18M90 104l8 16M102 110l6 12" stroke="rgba(0,0,0,.35)" stroke-width="3" stroke-linecap="round"/><path d="M60 132c22-4 52-2 78 6" stroke="rgba(255,255,255,.5)" stroke-width="5" fill="none" stroke-linecap="round"/></g>`;
 else if(k==='tee')body=`<path d="M70 44l-34 20 12 26 16-8v84h72V82l16 8 12-26-34-20c-4 10-16 16-30 16s-26-6-30-16Z" fill="url(#${g})"/><path d="M70 44c4 10 16 16 30 16s26-6 30-16" stroke="rgba(255,255,255,.25)" stroke-width="3" fill="none"/><text x="100" y="124" fill="#f5913a" font-size="18" font-family="Anton,Impact" text-anchor="middle" letter-spacing="1">WALL ST.</text>`;
 else if(k==='hoodie')body=`<path d="M76 42c4-8 44-8 48 0l34 24-12 34-14-6v78H68V94l-14 6-12-34Z" fill="url(#${g})"/><path d="M80 42c0 18 8 30 20 30s20-12 20-30" stroke="rgba(0,0,0,.3)" stroke-width="3" fill="rgba(0,0,0,.15)"/><path d="M78 134h44l-6 22H84Z" fill="rgba(0,0,0,.18)"/><path d="M94 72v22M106 72v22" stroke="#eee" stroke-width="2"/>`;
 else if(k==='cap')body=`<path d="M48 120c0-34 22-56 52-56s52 22 52 56Z" fill="url(#${g})"/><path d="M40 120h120c6 0 14 6 14 14H50c-6 0-10-6-10-14Z" fill="url(#${g})" opacity=".85"/><circle cx="100" cy="64" r="5" fill="rgba(0,0,0,.25)"/>`;
 else body=`<rect x="56" y="84" width="88" height="68" rx="16" fill="url(#${g})"/><path d="M66 84c0-30 68-30 68 0" stroke="url(#${g})" stroke-width="7" fill="none"/><rect x="88" y="104" width="24" height="14" rx="4" fill="rgba(0,0,0,.25)"/>`;
 return `<svg viewBox="0 0 200 200" role="img" aria-label="${esc(p.name)}"><defs><radialGradient id="r${g}" cx=".7" cy=".2" r=".9"><stop offset="0" stop-color="#3a2416"/><stop offset="1" stop-color="#151210"/></radialGradient><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity=".66"/></linearGradient></defs><rect width="200" height="200" fill="url(#r${g})"/><ellipse cx="100" cy="182" rx="62" ry="7" fill="rgba(0,0,0,.45)"/>${body}</svg>`;
}
const pic=p=>p.img?`<img class="${p.cut?'cut':''}" src="${esc(p.img)}" alt="${esc(p.name)}" loading="lazy">`:art(p);

/* ---------- toast / modal ---------- */
let tt;function toast(m,undo){const t=$('#toast');t.innerHTML=`<span>${esc(m)}</span>`+(undo?'<button>Desfazer</button>':'');if(undo)t.querySelector('button').onclick=()=>{undo();t.classList.remove('on')};t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),undo?6000:3200)}
function openSheet(html,onReady){$('#sheet').innerHTML=html;$('#ov').classList.add('on');document.body.style.overflow='hidden';$('#sheet').querySelectorAll('[data-close]').forEach(b=>b.onclick=closeSheet);onReady&&onReady($('#sheet'))}
function closeSheet(){$('#ov').classList.remove('on');document.body.style.overflow=$('#stage')&&$('#stage').classList.contains('on')||($('#porta')&&$('#porta').style.display!=='none'&&!porOpen)?'hidden':''}
$('#ov').addEventListener('click',e=>{if(e.target.id==='ov')closeSheet()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet()});
function confirmBox(msg,ok,label='Excluir'){openSheet(`<div class="sh-h"><b>Confirmar</b><button class="x" data-close aria-label="Fechar"><svg class="ic"><use href="#i-x"/></svg></button></div><div class="sh-b"><p style="margin:0 0 18px">${esc(msg)}</p><div style="display:flex;gap:10px"><button class="btn" data-close style="flex:1">Cancelar</button><button class="btn danger" id="cOk" style="flex:1">${esc(label)}</button></div></div>`,s=>s.querySelector('#cOk').onclick=()=>{closeSheet();ok()})}


/* ---------- contato: WhatsApp da loja (1 ou 2 números); sem número, direct do Instagram ---------- */
const fmtTel=t=>{const d=String(t).replace(/\D/g,'');return d.length===11?`(${d.slice(0,2)}) ${d.slice(2,7)}-${d.slice(7)}`:d.length===10?`(${d.slice(0,2)}) ${d.slice(2,6)}-${d.slice(6)}`:t};
const nums=()=>[DB.cfg.wa,DB.cfg.wa2].map(x=>String(x||'').replace(/\D/g,'')).filter(x=>x.length>=10);
const hasWa=()=>nums().length>0;
const waUrl=(n,msg)=>`https://wa.me/55${n}?text=${encodeURIComponent(msg)}`;
/* links reais (<a href>): no WhatsApp a mensagem vai pronta; no direct ela é copiada para colar */
const link=msg=>hasWa()?waUrl(nums()[0],msg):`https://ig.me/m/${encodeURIComponent(DB.cfg.ig||'')}`;
function copied(msg){if(hasWa())return;try{navigator.clipboard.writeText(msg).then(()=>toast('Mensagem copiada. É só colar no direct da Wall Street.'),()=>{})}catch(e){}}
const cta=(msg,cls,inner)=>`<a class="${cls}" href="${esc(link(msg))}" target="_blank" rel="noopener" data-msg="${esc(msg)}">${inner}</a>`;
const chanIcon=()=>hasWa()?'i-wa':'i-ig';
const chanName=()=>hasWa()?'WhatsApp':'direct';
function pickWa(msg){const N=nums();
 openSheet(`<div class="sh-h"><b>Escolha o atendimento</b><button class="x" data-close aria-label="Fechar"><svg class="ic"><use href="#i-x"/></svg></button></div><div class="sh-b"><div style="display:grid;gap:8px">${N.map((n,i)=>`<a class="btn" style="justify-content:space-between;min-height:62px;text-align:left" href="${esc(waUrl(n,msg))}" target="_blank" rel="noopener"><span><b>Atendimento ${i+1}</b><small style="display:block;color:var(--mut);font-weight:500">${esc(fmtTel(n))}</small></span><svg class="ic" style="color:var(--or)"><use href="#i-wa"/></svg></a>`).join('')}</div><p class="note">Abre o WhatsApp da loja com a mensagem pronta.</p></div>`);
}
document.addEventListener('click',e=>{const b=e.target.closest('a[data-msg]');if(!b)return;if(nums().length>1){e.preventDefault();pickWa(b.dataset.msg)}else copied(b.dataset.msg)});

/* =================== VITRINE =================== */
let fCat='';const BKEY='ws_bag';
let BAG=[];try{BAG=JSON.parse(localStorage.getItem(BKEY))||[]}catch(e){}
const saveBag=()=>{if(DB.products.length)BAG=BAG.filter(b=>DB.products.some(p=>p.id==b.id));try{localStorage.setItem(BKEY,JSON.stringify(BAG))}catch(e){}$$('[data-bag] em').forEach(e=>{e.textContent=BAG.length;e.hidden=!BAG.length})};
function statusNow(){
 const h=DB.cfg.hours,d=new Date(),w=d.getDay(),m=d.getHours()*60+d.getMinutes(),toM=s=>{const[a,b]=s.split(':');return +a*60+ +b},hh=s=>s.replace(':00','h').replace(':','h');
 const t=h[w];if(t[0]&&m>=toM(t[0])&&m<toM(t[1]))return{open:true,txt:`Aberta agora · fecha às ${hh(t[1])}`};
 for(let i=0;i<8;i++){const dd=(w+i)%7,x=h[dd];if(!x[0])continue;if(i===0&&m<toM(x[0]))return{open:false,txt:`Fechada · abre hoje às ${hh(x[0])}`};if(i>0)return{open:false,txt:`Fechada · abre ${i===1?'amanhã':DAYS[dd].toLowerCase()} às ${hh(x[0])}`}}
 return{open:false,txt:'Fechada'};
}
const isRack=p=>['roupa','calca'].includes(typ(p));
const sortL=L=>{const so=$('#sort').value;return L.sort((a,b)=>(tot(b)>0)-(tot(a)>0)||(so==='low'?fin(a)-fin(b):so==='high'?fin(b)-fin(a):so==='promo'?off(b)-off(a):(b.featured-a.featured)||off(b)-off(a)))};
const wallItems=()=>{const q=$('#q').value.trim().toLowerCase(),sz=$('#fSize').value;return sortL(DB.products.filter(p=>p.visible&&!isRack(p)&&(!fCat||p.cat==fCat)&&(!sz||avail(p).includes(sz))&&(!q||[p.name,p.brand,p.color,cat(p.cat).name].join(' ').toLowerCase().includes(q))))};
let rCat='';const rackItems=()=>DB.products.filter(p=>p.visible&&isRack(p)&&(!rCat||p.cat==rCat)).sort((a,b)=>(tot(b)>0)-(tot(a)>0)||(b.featured-a.featured));
const tilt=i=>(((i*37)%5)-2)*.7+'deg';
const tagHtml=p=>{const o=off(p),av=avail(p);return `<span class="etq"><span class="br">${esc(p.brand||cat(p.cat).name)}</span><b>${esc(p.name)}</b><span class="pr"><span class="now">${brl(fin(p))}</span>${o?`<span class="old">${brl(p.price)}</span>`:''}</span>${av.length?`<span class="szs">${av.slice(0,6).map(s=>`<i>${esc(s)}</i>`).join('')}${av.length>6?`<i>+${av.length-6}</i>`:''}</span>`:''}</span>`};

function renderLoja(){
 const c=DB.cfg;
 $('#pCard').textContent=c.card+'x';$('#pCardNote').textContent=c.cardNote;$('#pPix').textContent=c.pix;
 $('#heroLine').textContent=`Toque num par para ver de perto e escolher o tamanho. Separe na sacola e mande pro ${chanName()} — em até ${c.card}x no cartão.`;
 $('#fab').innerHTML=`<svg class="ic"><use href="#${chanIcon()}"/></svg>`;$('#fab').href=link($('#fab').dataset.msg);
 const pr=DB.promos.filter(p=>p.active).map(p=>`<span>${esc(p.title)}</span>`).join('');
 $('#strip').style.display=pr?'':'none';faixa($('#run'),pr,38);try{localStorage.setItem('ws_faixa',pr)}catch{}
 const live=DB.products.filter(p=>p.visible&&!isRack(p));
 if(fCat&&!live.some(p=>p.cat==fCat))fCat='';
 $('#chips').innerHTML=`<button class="chip ${fCat?'':'on'}" data-c="">Tudo <em>${live.length}</em></button>`+DB.cats.map(k=>{const n=live.filter(p=>p.cat==k.id).length;return n?`<button class="chip ${fCat==k.id?'on':''}" data-c="${esc(k.id)}">${esc(k.name)} <em>${n}</em></button>`:''}).join('');
 const cur=$('#fSize').value,all=sortSz([...new Set(live.filter(p=>!fCat||p.cat==fCat).flatMap(avail))]);
 $('#fSize').innerHTML=`<option value="">Tamanho</option>`+all.map(s=>`<option ${s===cur?'selected':''}>${esc(s)}</option>`).join('');
 wall();rack();
 $('#shopTitle').textContent=c.addr.split('·')[0].trim();$('#shopCity').textContent=c.city;
 $('#shopAddr').innerHTML=`${esc(c.addr)}<br>${esc(c.city)}`;
 const s=statusNow();[$('#openNow'),$('#pSt')].forEach(e=>{e.classList.toggle('cl',!s.open);e.querySelector('span').textContent=s.txt});
 const w=new Date().getDay();
 $('#hours').innerHTML=[1,2,3,4,5,6,0].map(i=>`<li class="${i===w?'td':''}"><span>${DAYS[i]}</span><span>${c.hours[i][0]?c.hours[i][0].replace(':','h')+' – '+c.hours[i][1].replace(':','h'):'Fechada'}</span></li>`).join('');
 $('#shopActs').innerHTML=`<a class="btn sm pri" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.addr.split('·')[0]+' '+c.city.replace('·',''))}" target="_blank" rel="noopener"><svg class="ic"><use href="#i-pin"/></svg><span>Como chegar</span></a>${cta('Olá! Vim pelo site da Wall Street e quero atendimento.','btn sm',`<svg class="ic"><use href="#${chanIcon()}"/></svg>${hasWa()?esc(fmtTel(c.wa)):'Chamar no direct'}`)}`;
 $('#ftIg').innerHTML=`<svg class="ic"><use href="#i-ig"/></svg>@${esc(c.ig)}`;$('#ftIg').href='https://instagram.com/'+c.ig;$('#ftMail').textContent=c.mail;
 poster();saveBag();
}
function wall(){
 const L=wallItems();$('#vCount').textContent=L.length+(L.length===1?' item':' itens');
 $('#wall').innerHTML=L.length?L.map((p,i)=>{const o=off(p),t=tot(p);return `<button class="nicho ${p.cut?'cut':''} ${t>0?'':'out'}" data-p="${esc(p.id)}" style="--i:${i};--r:${tilt(i)}"><span class="box">${pic(p)}</span><span class="lip"></span>${tagHtml(p)}${o&&t?`<span class="offb">-${o}%</span>`:''}${t===1?`<span class="lastb">${hasSz(p)?'Último par':'Última unid.'}</span>`:''}${t?'':'<span class="tape">ESGOTADO</span>'}</button>`}).join(''):`<div class="empty">Nada nessa parede com esses filtros.<br><button class="btn sm" style="margin-top:14px" id="clr">Limpar filtros</button></div>`;
 const clr=$('#clr');if(clr)clr.onclick=()=>{fCat='';$('#q').value='';$('#fSize').value='';renderLoja()};
}
function rack(){
 const all=DB.products.filter(p=>p.visible&&isRack(p));if(rCat&&!all.some(p=>p.cat==rCat))rCat='';const R=rackItems();$('#arara').style.display=all.length?'':'none';
 $('#rchips').innerHTML=`<button class="chip ${rCat?'':'on'}" data-rc="">Tudo <em>${all.length}</em></button>`+DB.cats.map(k=>{const n=all.filter(p=>p.cat==k.id).length;return n?`<button class="chip ${rCat==k.id?'on':''}" data-rc="${esc(k.id)}">${esc(k.name)} <em>${n}</em></button>`:''}).join('');
 $('#hangers').innerHTML=R.map((p,i)=>`<button class="hg ${tot(p)?'':'out'}" data-p="${esc(p.id)}" style="--i:${i};--r:${tilt(i+2)}"><svg class="hook" viewBox="0 0 120 46" aria-hidden="true"><path d="M60 3c7 0 9 9 3 12l-3 3v6L6 44h108L60 24" stroke="#b9bcc0" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="cl">${pic(p)}${p.more&&p.more.length?`<span class="nf">+${p.more.length} foto${p.more.length>1?'s':''}</span>`:''}</span>${tagHtml(p)}</button>`).join('');
}
function poster(){
 const F=DB.products.filter(p=>p.visible&&p.featured&&tot(p)>0).slice(0,4),c=DB.cfg,d=new Date().getDay(),h=c.hours[d];
 $('#poster').innerHTML=`<div class="k">Wall Street · na parede</div><h3>Drop da semana</h3><ul>${F.map(p=>`<li>${esc(p.name)}<span>${brl(fin(p))}</span></li>`).join('')||'<li>Novidades toda semana</li>'}</ul><div class="hr">${esc(c.addr.split('·')[0].trim())} · ${h[0]?'hoje '+h[0].replace(':','h')+'–'+h[1].replace(':','h'):'hoje fechado'}</div>`;
}

/* ---------- entrada: puxar a porta ---------- */
let rainRAF=0,porOpen=false;
function rainStart(){
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
 const c=$('#rain'),x=c.getContext('2d');c.width=c.clientWidth;c.height=c.clientHeight;
 const D=Array.from({length:Math.round(c.width/5)},()=>({x:Math.random()*c.width,y:Math.random()*c.height,v:7+Math.random()*7,l:9+Math.random()*16}));
 cancelAnimationFrame(rainRAF);
 const step=()=>{x.clearRect(0,0,c.width,c.height);x.strokeStyle='rgba(210,215,235,.26)';x.lineWidth=1;x.beginPath();D.forEach(d=>{x.moveTo(d.x,d.y);x.lineTo(d.x-1.6,d.y+d.l);d.y+=d.v;d.x-=.5;if(d.y>c.height){d.y=-24;d.x=Math.random()*c.width}});x.stroke();rainRAF=requestAnimationFrame(step)};step();
}
function showPorta(){const el=$('#porta');porOpen=false;el.style.display='';el.classList.remove('open');$('#shutter').style.transform='';$('#store').classList.remove('lit');document.body.style.overflow='hidden';scrollTo(0,0);poster();requestAnimationFrame(rainStart)}
function hidePorta(){$('#porta').style.display='none';document.body.style.overflow='';cancelAnimationFrame(rainRAF);$('#store').classList.add('lit')}
function openPorta(){
 if(porOpen)return;porOpen=true;const sh=$('#shutter');sh.classList.remove('drag');sh.style.transform='';$('#porta').classList.add('open');
 try{sessionStorage.setItem('ws_open','1')}catch(e){}
 setTimeout(()=>{document.body.style.overflow='';$('#store').classList.add('lit')},650);
 setTimeout(()=>{$('#porta').style.display='none';cancelAnimationFrame(rainRAF)},1750);
}
{let y0=null,dy=0;const P=$('#porta'),sh=$('#shutter');
 P.addEventListener('pointerdown',e=>{if(porOpen||e.target.closest('button'))return;y0=e.clientY;dy=0;sh.classList.add('drag');try{P.setPointerCapture(e.pointerId)}catch(x){}});
 P.addEventListener('pointermove',e=>{if(y0===null)return;dy=Math.min(0,e.clientY-y0);sh.style.transform=`translateY(${dy}px)`});
 const end=()=>{if(y0===null)return;y0=null;sh.classList.remove('drag');if(dy<-70)openPorta();else sh.style.transform=''};
 P.addEventListener('pointerup',end);P.addEventListener('pointercancel',end);
 P.addEventListener('wheel',e=>{if(e.deltaY>8)openPorta()},{passive:true});
 $('#pull').onclick=openPorta;
 addEventListener('keydown',e=>{if(!porOpen&&$('#porta').style.display!=='none'&&!ADMIN&&['ArrowUp','PageDown','ArrowDown',' '].includes(e.key)){e.preventDefault();openPorta()}});
 $('#again').onclick=showPorta;
}

/* ---------- palco: o produto sai da parede ---------- */
let SG=[],sgI=0;const pickOf={};
function openStage(list,id){
 SG=list;sgI=Math.max(0,list.findIndex(p=>p.id==id));
 $('#sgTrack').innerHTML=SG.map(p=>`<div class="slide"><div class="ped"><div class="show ${p.cut?'cut':''} ${isRack(p)?'tall':''} ${tot(p)?'':'out'}">${pic(p)}</div><div class="plinth"></div></div></div>`).join('');
 $('#stage').classList.add('on');document.body.style.overflow='hidden';
 requestAnimationFrame(()=>{const t=$('#sgTrack');t.scrollLeft=sgI*t.clientWidth;stagePanel()});
}
function closeStage(){if(!$('#stage').classList.contains('on'))return;$('#stage').classList.remove('on');document.body.style.overflow=''}
$('#sgTrack').addEventListener('scroll',()=>{const t=$('#sgTrack'),i=Math.round(t.scrollLeft/Math.max(1,t.clientWidth));if(i!==sgI&&SG[i]){sgI=i;stagePanel()}},{passive:true});
const sgGo=d=>{const t=$('#sgTrack'),i=Math.max(0,Math.min(SG.length-1,sgI+d));t.scrollTo({left:i*t.clientWidth,behavior:'smooth'})};
$('#sgPrev').onclick=()=>sgGo(-1);$('#sgNext').onclick=()=>sgGo(1);$('#sgX').onclick=closeStage;
addEventListener('keydown',e=>{if(!$('#stage').classList.contains('on')||$('#ov').classList.contains('on'))return;if(e.key==='ArrowRight')sgGo(1);if(e.key==='ArrowLeft')sgGo(-1);if(e.key==='Escape')closeStage()});
addEventListener('resize',()=>{if($('#stage').classList.contains('on')){const t=$('#sgTrack');t.scrollLeft=sgI*t.clientWidth}});
function stagePanel(){
 const p=SG[sgI];if(!p)return;const o=off(p),t=tot(p),sz=hasSz(p),k=cat(p.cat);
 $$('#sgTrack .slide').forEach((s,i)=>s.classList.toggle('cur',i===sgI));
 $('#sgCat').textContent=k.name+(SG.length>1?` · ${sgI+1} de ${SG.length}`:'');
 const keys=sz?sortSz(Object.keys(p.sizes||{})):[],av=avail(p);
 if(pickOf[p.id]===undefined)pickOf[p.id]=av.length===1?av[0]:($('#fSize').value&&av.includes($('#fSize').value)?$('#fSize').value:'');
 const pick=pickOf[p.id],need=sz&&keys.length&&!pick;
 const msg=t>0?`Olá! Vi no site da Wall Street: ${p.name}${p.color?' ('+p.color+')':''}${pick?' tamanho '+pick:''} por ${brl(fin(p))}. Ainda tem?`:`Olá! Quero ser avisado quando chegar: ${p.name}${p.color?' ('+p.color+')':''}.`;
 $('#sgPanel').innerHTML=`${SG.length>1?`<div class="sg-dots">${SG.map((_,i)=>`<i class="${i===sgI?'on':''}"></i>`).join('')}</div>`:''}<h2>${esc(p.name)}</h2><div class="mt">${[p.brand,p.color].filter(Boolean).map(esc).join(' · ')}</div><div class="pz"><span class="now">${brl(fin(p))}</span>${o?`<span class="old">${brl(p.price)}</span><span class="offb" style="position:static">-${o}%</span>`:''}</div><div class="inst">em até ${DB.cfg.card}x no cartão · PIX à vista</div>${p.more&&p.more.length&&p.img?`<div class="gal" id="gal">${[p.img,...p.more].map((s,i)=>`<button type="button" data-g="${i}" class="${i?'':'on'}" aria-label="Foto ${i+1}"><img src="${esc(s)}" alt=""></button>`).join('')}</div>`:''}${p.desc?`<p class="d">${esc(p.desc)}</p>`:''}
 ${sz&&keys.length?`<div class="szh"><span>${typ(p)==='calcado'?'Numeração':'Tamanho'}</span><span class="mono lbl">${t?'riscado = esgotado':'esgotado'}</span></div><div class="szp" id="szp">${keys.map(s=>{const n=+p.sizes[s]||0;return `<button type="button" data-s="${esc(s)}" ${n?'':'disabled'} class="${s===pick?'on':''}">${esc(s)}${n===1?'<small>último</small>':''}</button>`}).join('')}</div>`:''}
 <div class="sg-acts">${t>0?`<button class="btn pri" id="sgAdd" ${need?'disabled':''}><svg class="ic"><use href="#i-bag"/></svg><span>${need?'Escolha o tamanho':'Separar'+(pick?' o '+esc(pick):'')}</span></button>${need?`<span class="btn" style="opacity:.4" aria-disabled="true"><svg class="ic"><use href="#${chanIcon()}"/></svg></span>`:cta(msg,'btn',`<svg class="ic"><use href="#${chanIcon()}"/></svg><span class="hideS">Chamar</span>`)}`:cta(msg,'btn pri',`<svg class="ic"><use href="#${chanIcon()}"/></svg><span>Avise-me quando chegar</span>`)}</div>`;
 $$('#szp button').forEach(b=>b.onclick=()=>{pickOf[p.id]=b.dataset.s;stagePanel()});
 $$('#gal button').forEach(b=>b.onclick=()=>{const src=[p.img,...p.more][+b.dataset.g],im=$$('#sgTrack .slide')[sgI].querySelector('img');if(im)im.src=src;$$('#gal button').forEach(x=>x.classList.toggle('on',x===b))});
 const add=$('#sgAdd');if(add)add.onclick=()=>{if(BAG.some(b=>b.id===p.id&&b.size===pick)){toast('Já está na sacola.');return}BAG.push({id:p.id,size:pick});saveBag();$$('[data-bag]').forEach(b=>{b.classList.remove('bump');void b.offsetWidth;b.classList.add('bump')});toast(`Separado: ${p.name}${pick?' ('+pick+')':''}.`,()=>{BAG=BAG.filter(b=>!(b.id===p.id&&b.size===pick));saveBag()})};
}

/* ---------- sacola: junta tudo numa mensagem só ---------- */
function bagSheet(){
 const I=BAG.map(b=>({...b,p:DB.products.find(x=>x.id==b.id)})).filter(x=>x.p),sum=I.reduce((s,x)=>s+fin(x.p),0);
 const msg=`Olá! Vim pelo site da Wall Street e quero separar:\n${I.map(x=>`• ${x.p.name}${x.size?' — tam. '+x.size:''} — ${brl(fin(x.p))}`).join('\n')}\nTotal: ${brl(sum)}. Passo na loja para retirar.`;
 openSheet(`<div class="sh-h"><b>Sacola · separar na loja</b><button class="x" data-close aria-label="Fechar"><svg class="ic"><use href="#i-x"/></svg></button></div><div class="sh-b">${I.length?`<p class="help" style="margin:0 0 6px">Nada é cobrado aqui. A loja recebe o pedido, separa as peças e você paga na retirada.</p>${I.map((x,i)=>`<div class="li"><div class="th">${pic(x.p)}</div><div class="t"><b>${esc(x.p.name)}</b><small>${x.size?'Tamanho '+esc(x.size)+' · ':''}${brl(fin(x.p))}</small></div><button class="icb r" data-rm="${i}" aria-label="Tirar da sacola"><svg class="ic"><use href="#i-trash"/></svg></button></div>`).join('')}<div class="pv" style="justify-content:space-between;margin:12px 0"><span>${I.length} ${I.length===1?'item':'itens'}</span><b style="font-size:18px">${brl(sum)}</b></div>${cta(msg,'btn pri" style="width:100%',`<svg class="ic"><use href="#${chanIcon()}"/></svg><span>Pedir para separar no ${chanName()}</span>`)}<button class="btn ghost" style="width:100%;margin-top:8px" id="bagClr">Esvaziar sacola</button><p class="note">${hasWa()?'Abre o WhatsApp da loja com a lista pronta.':'Abre o direct do Instagram da loja; a lista já fica copiada para colar.'}</p>`:`<div class="empty" style="border:0">Sacola vazia.<br>Toque num tênis da parede e em <b>Separar</b>.</div>`}</div>`,s=>{
  s.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{BAG.splice(+b.dataset.rm,1);saveBag();bagSheet()});
  const c=s.querySelector('#bagClr');if(c)c.onclick=()=>{const old=BAG.slice();BAG=[];saveBag();bagSheet();toast('Sacola esvaziada.',()=>{BAG=old;saveBag()})}});
}
document.addEventListener('click',e=>{if(e.target.closest('[data-bag]'))bagSheet()});

$('#rchips').addEventListener('click',e=>{const b=e.target.closest('[data-rc]');if(b){rCat=b.dataset.rc;rack();$('#rail').scrollLeft=0}});
$('#chips').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(b){fCat=b.dataset.c;renderLoja()}});
$('#q').addEventListener('input',wall);$('#sort').addEventListener('input',wall);$('#fSize').addEventListener('input',wall);
document.addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(!b||ADMIN)return;const p=DB.products.find(x=>x.id==b.dataset.p);if(p)openStage(isRack(p)?rackItems():wallItems(),p.id)});
$('#burger').onclick=()=>{$('#burger').classList.toggle('x');$('#menu').classList.toggle('on')};
$('#menu').onclick=e=>{if(e.target.closest('a')){$('#burger').classList.remove('x');$('#menu').classList.remove('on')}};

/* =================== LOGIN =================== */
function showLogin(){
 $$('.view').forEach(v=>v.classList.toggle('on',v.id==='v-login'));document.title='Wall Street · Entrar';closeSheet();
 setTimeout(()=>$('#lu').focus(),50);
}
$('#lpeye').onclick=()=>{const i=$('#lp'),sh=i.type==='password';i.type=sh?'text':'password';$('#lpeye').innerHTML=`<svg class="ic"><use href="#i-${sh?'eyeoff':'eye'}"/></svg>`};
$('#lform').onsubmit=async e=>{e.preventDefault();const btn=$('#lform .btn.pri');if(btn.disabled)return;
 btn.disabled=true;btn.querySelector('span').textContent='Entrando…';
 try{const r=await api('login',{method:'POST',body:{email:$('#lu').value.trim(),pass:$('#lp').value,remember:$('#lrem').checked}});
  ME=r.email;$('#lerr').classList.remove('on');$('#lp').value='';await openPainel();
 }catch(err){$('#lerr span').textContent=err.message;$('#lerr').classList.add('on');const f=$('#lform');f.classList.remove('shake');void f.offsetWidth;f.classList.add('shake')}
 finally{btn.disabled=false;btn.querySelector('span').textContent='Entrar no painel'}};

/* =================== PAINEL =================== */
let tab='inicio',aq='',acat='';
async function openPainel(){
 $$('.view').forEach(v=>v.classList.toggle('on',v.id==='v-painel'));document.title='Wall Street · Painel';scrollTo(0,0);
 $('#amain').innerHTML='<p class="note">Carregando…</p>';
 try{
  const [products,cats,promos,s]=await Promise.all([api('products'),api('categories'),api('banners'),api('settings')]);
  DB={products,cats,promos,cfg:{...DEF,...s.store}};ME=s.email;LOCKED=!!s.accountLocked;SEC=s.security||{fails:0};renderPainel();
 }catch(e){if(ME)$('#amain').innerHTML=`<div class="empty">${esc(e.message)}<br><button class="btn sm" style="margin-top:14px" id="retry">Tentar de novo</button></div>`;const r=$('#retry');if(r)r.onclick=openPainel}
}
$('#tabs').onclick=e=>{const b=e.target.closest('[data-t]');if(b){tab=b.dataset.t;renderPainel();scrollTo(0,0)}};
$('#logout').onclick=async()=>{await run(()=>api('session',{method:'DELETE'}));ME=null;showLogin();toast('Você saiu do painel.')};
function renderPainel(){
 $('#aWho').textContent=ME||'';
 $$('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===tab));
 ({inicio:pInicio,produtos:pProdutos,promos:pPromos,cats:pCats,loja:pLoja})[tab]();
}
const lowL=()=>DB.products.filter(p=>tot(p)<=p.min);
const szLine=p=>hasSz(p)?`<div class="szl">${sortSz(Object.keys(p.sizes||{})).map(s=>`<i class="${p.sizes[s]>0?'':'z'}">${esc(s)}<b>${+p.sizes[s]||0}</b></i>`).join('')||'<i class="z">Sem tamanhos</i>'}</div>`:'';
function pInicio(){
 const P=DB.products,vis=P.filter(p=>p.visible&&tot(p)>0).length,pr=P.filter(off).length,low=lowL(),pairs=P.filter(p=>typ(p)==='calcado').reduce((s,p)=>s+tot(p),0);
 $('#amain').innerHTML=`<div class="ttl"><div><h1>Fala, Wall Street.</h1><p>Tudo o que você muda aqui aparece na vitrine na hora.</p></div><button class="btn pri" id="newP"><svg class="ic"><use href="#i-plus"/></svg><span>Novo produto</span></button></div>
 ${SEC.fails?`<div class="err on" style="margin-bottom:14px"><svg class="ic"><use href="#i-alert"/></svg><span>${SEC.fails} ${SEC.fails===1?'tentativa':'tentativas'} de login com senha errada nas últimas 24h${SEC.last?' (última às '+new Date(SEC.last).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})+')':''}. Se não foi você, fale com o suporte.</span></div>`:''}
 <div class="stats"><button class="st hl" data-go="produtos"><span class="n">${vis}</span><span class="k">Na vitrine agora</span></button><button class="st" data-go="produtos"><span class="n">${pairs}</span><span class="k">Pares de tênis no estoque</span></button><button class="st ${low.length?'w':''}" data-go="produtos" data-f="low"><span class="n">${low.length}</span><span class="k">Estoque baixo</span></button><button class="st" data-go="promos"><span class="n">${pr}</span><span class="k">Em promoção</span></button></div>
 <div class="two"><section class="panel"><h2>Repor estoque <span class="pill w">${low.length}</span></h2>${low.length?low.map(p=>`<div class="li"><div class="th">${pic(p)}</div><div class="t"><b>${esc(p.name)}</b><small>${tot(p)} ${hasSz(p)?'no total':'em estoque'} · alerta em ${p.min}${avail(p).length?' · tem '+avail(p).join(', '):''}</small></div><span class="pill ${tot(p)?'w':'r'}">${tot(p)?'Baixo':'Zerado'}</span></div>`).join(''):'<p class="note" style="margin:0">Nenhum produto abaixo do mínimo.</p>'}</section>
 <section class="panel"><h2>Em destaque no topo do site</h2>${P.filter(p=>p.featured).map(p=>`<div class="li"><div class="th">${pic(p)}</div><div class="t"><b>${esc(p.name)}</b><small>${brl(fin(p))}${off(p)?' · -'+off(p)+'%':''}</small></div><span class="pill ${p.visible&&tot(p)?'g':''}">${p.visible&&tot(p)?'No ar':'Fora'}</span></div>`).join('')||'<p class="note" style="margin:0">Marque produtos como destaque no cadastro.</p>'}</section></div>`;
 $('#newP').onclick=()=>form();
 $$('[data-go]').forEach(b=>b.onclick=()=>{tab=b.dataset.go;aq=b.dataset.f==='low'?'@baixo':'';renderPainel()});
}
function pProdutos(){
 $('#amain').innerHTML=`<div class="ttl"><div><h1>Produtos</h1><p>${DB.products.length} cadastrados · estoque por tamanho ligado direto à vitrine</p></div><button class="btn pri" id="newP"><svg class="ic"><use href="#i-plus"/></svg><span>Novo produto</span></button></div>
 <div class="tools"><label class="search"><svg class="ic"><use href="#i-search"/></svg><input id="aq" type="search" placeholder="Buscar produto ou marca" value="${esc(aq.startsWith('@')?'':aq)}"></label><select class="sel" id="acat"><option value="">Todas as categorias</option>${DB.cats.map(c=>`<option value="${esc(c.id)}" ${acat==c.id?'selected':''}>${esc(c.name)}</option>`).join('')}</select></div>
 <div class="chips" id="aflt">${[['','Todos'],['@baixo','Estoque baixo'],['@oculto','Ocultos'],['@promo','Em promoção']].map(([v,l])=>`<button class="chip ${aq===v||(!aq.startsWith('@')&&!v)?'on':''}" data-f="${v}">${l}</button>`).join('')}</div>
 <div id="plist"></div>`;
 $('#newP').onclick=()=>form();
 $('#aq').oninput=e=>{aq=e.target.value;plist()};$('#acat').onchange=e=>{acat=e.target.value;plist()};
 $('#aflt').onclick=e=>{const b=e.target.closest('[data-f]');if(b){aq=b.dataset.f;$('#aq').value='';$$('#aflt .chip').forEach(c=>c.classList.toggle('on',c===b));plist()}};
 plist();
}
function plist(){
 const el=$('#plist');if(!el)return;const q=aq.toLowerCase();
 const L=DB.products.filter(p=>(!acat||p.cat==acat)&&(q==='@baixo'?tot(p)<=p.min:q==='@oculto'?!p.visible:q==='@promo'?off(p):!q||(p.name+' '+(p.brand||'')+' '+(p.color||'')).toLowerCase().includes(q)));
 el.innerHTML=L.length?L.map(p=>{const o=off(p),t=tot(p);return `<article class="prow" data-id="${esc(p.id)}"><div class="th">${pic(p)}</div><div><h3>${esc(p.name)} ${p.featured?'<svg class="ic" style="width:14px;height:14px;color:var(--or);vertical-align:-2px"><use href="#i-star"/></svg>':''}</h3><div class="m">${esc(cat(p.cat).name)}${p.brand?' · '+esc(p.brand):''}${p.color?' · '+esc(p.color):''}</div><div class="pr">${o?`<span class="old">${brl(p.price)}</span>`:''}<b>${brl(fin(p))}</b>${o?`<span class="pill g">-${o}%</span>`:''}<span class="pill ${t<=p.min?(t?'w':'r'):''}">${t} ${hasSz(p)?(typ(p)==='calcado'?(t===1?'par':'pares'):(t===1?'peça':'peças')):'un.'}</span></div></div>
 ${szLine(p)}
 <div class="ctl">${hasSz(p)?`<button class="btn sm" data-a="s"><svg class="ic"><use href="#i-ruler"/></svg>Estoque por tamanho</button>`:`<div class="stp"><button data-a="m" aria-label="Diminuir">−</button><span>${t}</span><button data-a="p" aria-label="Aumentar">+</button></div>`}<label class="tg"><input type="checkbox" data-a="v" ${p.visible?'checked':''}><span>Vitrine</span></label><div class="ra"><button class="icb" data-a="e" aria-label="Editar"><svg class="ic"><use href="#i-edit"/></svg></button><button class="icb r" data-a="d" aria-label="Excluir"><svg class="ic"><use href="#i-trash"/></svg></button></div></div></article>`}).join(''):'<div class="empty">Nenhum produto aqui.</div>';
}
/* estoque: junta cliques rápidos numa só gravação */
const saveT={};
function later(p,field){
 if(!saveT[p.id])saveT[p.id]={old:JSON.parse(JSON.stringify(p[field]))};
 clearTimeout(saveT[p.id].t);
 saveT[p.id].t=setTimeout(async()=>{const old=saveT[p.id].old;delete saveT[p.id];
  if(!await run(()=>putP(p,{[field]:p[field]}))){p[field]=old}plist();if($('#sq'))$('#sq').dispatchEvent(new Event('redraw'))},600);
}
/* folha rápida: ajustar a quantidade de cada tamanho (vendeu um 42? toca no − do 42) */
function sizeSheet(p){
 const sc=scaleOf(p),extra=Object.keys(p.sizes||{}).filter(k=>!sc.includes(k)),keys=sortSz([...sc,...extra]);
 const draw=s=>{s.querySelector('#sq').innerHTML=keys.map(k=>{const n=+p.sizes[k]||0;return `<div class="sc ${n?'has':''}"><b>${esc(k)}</b><div class="stp"><button data-k="${esc(k)}" data-d="-1" aria-label="Menos ${esc(k)}">−</button><span>${n}</span><button data-k="${esc(k)}" data-d="1" aria-label="Mais ${esc(k)}">+</button></div></div>`}).join('');s.querySelector('#stot').textContent=tot(p)};
 openSheet(`<div class="sh-h"><b>${esc(p.name)}</b><button class="x" data-close aria-label="Fechar"><svg class="ic"><use href="#i-x"/></svg></button></div><div class="sh-b"><p class="help">Vendeu um par? Toque no <b>−</b> do tamanho. Chegou reposição? Toque no <b>+</b>. Tamanho zerado aparece riscado na vitrine. Salva sozinho.</p><div class="sgrid" id="sq"></div><div class="pv" style="margin-top:14px"><svg class="ic" style="color:var(--or)"><use href="#i-box"/></svg><span>Total em estoque: <b id="stot"></b></span></div></div><div class="foot"><button class="btn pri" data-close><span>Pronto</span></button></div>`,s=>{
  draw(s);s.querySelector('#sq').addEventListener('redraw',()=>draw(s));
  s.querySelector('#sq').onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;later(p,'sizes');p.sizes={...(p.sizes||{})};const k=b.dataset.k;p.sizes[k]=Math.max(0,(+p.sizes[k]||0)+ +b.dataset.d);if(!p.sizes[k]&&!sc.includes(k))delete p.sizes[k];draw(s);plist()}});
}
document.addEventListener('click',e=>{
 const a=e.target.closest('#plist [data-a]');if(!a||a.dataset.a==='v')return;
 const p=DB.products.find(x=>x.id==a.closest('[data-id]').dataset.id);if(!p)return;
 if(a.dataset.a==='p'||a.dataset.a==='m'){later(p,'stock');p.stock=Math.max(0,(+p.stock||0)+(a.dataset.a==='p'?1:-1));plist()}
 if(a.dataset.a==='s')sizeSheet(p);
 if(a.dataset.a==='e')form(p);
 if(a.dataset.a==='d')confirmBox(`Excluir "${p.name}"? Ele sai da vitrine.`,async()=>{
  if(!await run(()=>api('products?id='+p.id,{method:'DELETE'})))return;
  DB.products=DB.products.filter(x=>x!==p);plist();
  toast('Produto excluído.',()=>run(async()=>{const r=await api('products',{method:'POST',body:p});DB.products.unshift(r);plist()},'Produto restaurado.'))});
});
document.addEventListener('change',async e=>{const a=e.target.closest('#plist [data-a="v"]');if(!a)return;const p=DB.products.find(x=>x.id==a.closest('[data-id]').dataset.id);
 const v=a.checked;if(!await run(()=>putP(p,{visible:v}),v?'Agora aparece na vitrine.':'Escondido da vitrine.'))a.checked=!v});

/* reduz a foto no próprio celular antes de enviar (máx. 1000px). PNG sem fundo continua PNG (aparece flutuando). */
function shrink(file,keepAlpha){return new Promise((ok,no)=>{const r=new FileReader();r.onerror=()=>no(new Error('Não consegui ler a foto.'));r.onload=()=>{const im=new Image();im.onerror=()=>no(new Error('Arquivo de imagem inválido.'));im.onload=()=>{const m=1000,sc=Math.min(1,m/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*sc);c.height=Math.round(im.height*sc);const x=c.getContext('2d');x.drawImage(im,0,0,c.width,c.height);
 const cut=keepAlpha&&file.type==='image/png'&&x.getImageData(0,0,1,1).data[3]<20&&x.getImageData(c.width-1,c.height-1,1,1).data[3]<20;
 ok({data:cut?c.toDataURL('image/png'):c.toDataURL('image/jpeg',.82),cut})};im.src=r.result};r.readAsDataURL(file)})}
const upload=async data=>(await api('upload',{method:'POST',body:{data}})).url;

function form(src){
 const isNew=!src;const p=src?{...src,sizes:{...(src.sizes||{})},more:[...(src.more||[])]}:{name:'',brand:'',cat:acat||DB.cats[0]?.id,color:'',price:'',promo:'',sizes:{},stock:1,min:2,visible:true,featured:false,desc:'',img:'',more:[],cut:false};
 let newImg=null;
 const brands=[...new Set(['Nike','Jordan','Adidas','New Balance','Puma','Vans','Mr Bunny','The Hopers','Totanka','Denim&Co',...DB.products.map(x=>x.brand).filter(Boolean)])];
 openSheet(`<div class="sh-h"><b>${isNew?'Novo produto':'Editar produto'}</b><button class="x" data-close aria-label="Fechar"><svg class="ic"><use href="#i-x"/></svg></button></div>
 <form class="sh-b" id="pf" novalidate><div class="fgrid">
 <div class="fld full up"><div class="th" id="fimg">${pic(p)}</div><div style="display:grid;gap:8px"><label class="btn sm"><svg class="ic"><use href="#i-cam"/></svg><span id="fimgl">${p.img?'Trocar foto':'Enviar foto'}</span><input type="file" accept="image/*" id="ffile" hidden></label>${p.img?'<button type="button" class="btn sm ghost" id="frm">Remover foto</button>':''}<span class="hint" style="font-size:11.5px;color:var(--mut)">Foto normal vai para o nicho iluminado. PNG sem fundo aparece flutuando na prateleira.</span></div></div>
 <div class="fld full"><span class="lb">Mais fotos (costas, detalhes) · até 4</span><div class="gl" id="fmore"></div></div>
 <div class="fld full"><label for="fn">Nome do produto *</label><input class="inp" id="fn" value="${esc(p.name)}" maxlength="120" placeholder="Ex.: Nike SB Dunk Low"></div>
 <div class="fld"><label for="fb">Marca</label><input class="inp" id="fb" value="${esc(p.brand)}" maxlength="60" placeholder="Nike, Adidas…" list="bl"><datalist id="bl">${brands.map(b=>`<option>${esc(b)}`).join('')}</datalist></div>
 <div class="fld"><label for="fc">Categoria</label><select class="inp sel" id="fc">${DB.cats.map(c=>`<option value="${esc(c.id)}" ${c.id==p.cat?'selected':''}>${esc(c.name)}</option>`).join('')}</select></div>
 <div class="fld"><label for="fco">Cor</label><input class="inp" id="fco" value="${esc(p.color)}" maxlength="60" placeholder="Branco e vermelho…"></div>
 <div class="fld"><label for="fpr">Preço (R$) *</label><input class="inp" id="fpr" inputmode="decimal" value="${p.price?esc(String(p.price).replace('.',',')):''}" placeholder="0,00"></div>
 <div class="fld"><label for="fpp">Preço promocional (R$)</label><input class="inp" id="fpp" inputmode="decimal" value="${p.promo?esc(String(p.promo).replace('.',',')):''}" placeholder="Deixe vazio se não tiver"></div>
 <div class="fld"><label for="fm">Avisar quando o total chegar em</label><input class="inp" id="fm" type="number" min="0" inputmode="numeric" value="${esc(p.min)}"><span class="hint">Alerta de estoque baixo no painel.</span></div>
 <div class="fld full" id="dyn"></div>
 <div class="fld full"><label for="fd">Descrição na vitrine</label><textarea class="inp" id="fd" maxlength="1000" placeholder="Original, com caixa, detalhes do modelo…">${esc(p.desc)}</textarea></div>
 <div class="full" style="display:flex;flex-wrap:wrap;gap:18px"><label class="tg"><input type="checkbox" id="fv" ${p.visible?'checked':''}>Mostrar na vitrine</label><label class="tg"><input type="checkbox" id="ff" ${p.featured?'checked':''}>Destaque no topo do site</label></div>
 <div class="full pv" id="fpv"></div>
 <div class="err full" id="ferr"><svg class="ic"><use href="#i-alert"/></svg><span></span></div>
 </div></form><div class="foot"><button class="btn" data-close>Cancelar</button><button class="btn pri" id="fsave"><span>${isNew?'Publicar na vitrine':'Salvar alterações'}</span></button></div>`,s=>{
  const dyn=()=>{
   if(!hasSz(p)){$('#dyn').innerHTML=`<label for="fs">Quantidade em estoque</label><input class="inp" id="fs" type="number" min="0" inputmode="numeric" value="${esc(p.stock)}" style="max-width:200px">`;$('#fs').oninput=sync;return}
   const sc=scaleOf(p),keys=sortSz([...sc,...Object.keys(p.sizes).filter(k=>!sc.includes(k))]);
   $('#dyn').innerHTML=`<span class="lb">Estoque por ${typ(p)==='calcado'?'numeração':'tamanho'}</span><span class="hint">Deixe em 0 o que não tem. Só os tamanhos com estoque aparecem para o cliente.</span><div class="sgrid">${keys.map(k=>{const n=+p.sizes[k]||0;return `<div class="sc ${n?'has':''}"><b>${esc(k)}</b><div class="stp"><button type="button" data-k="${esc(k)}" data-d="-1" aria-label="Menos ${esc(k)}">−</button><span>${n}</span><button type="button" data-k="${esc(k)}" data-d="1" aria-label="Mais ${esc(k)}">+</button></div></div>`}).join('')}</div>`;
   $('#dyn .sgrid').onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;p.sizes[b.dataset.k]=Math.max(0,(+p.sizes[b.dataset.k]||0)+ +b.dataset.d);dyn();sync()}};
  const sync=()=>{p.name=$('#fn').value;p.brand=$('#fb').value;p.cat=+$('#fc').value;p.color=$('#fco').value;p.price=num($('#fpr').value);p.promo=num($('#fpp').value);p.min=Math.max(0,parseInt($('#fm').value)||0);p.desc=$('#fd').value;p.visible=$('#fv').checked;p.featured=$('#ff').checked;
   if($('#fs'))p.stock=Math.max(0,parseInt($('#fs').value)||0);
   const o=off(p),av=avail(p);$('#fpv').innerHTML=`<svg class="ic" style="color:var(--or)"><use href="#i-eye"/></svg><span>Na vitrine: <b>${brl(fin(p))}</b>${o?` <span class="old">${brl(p.price)}</span> <span class="pill g">-${o}%</span>`:''}${p.promo&&p.promo>=p.price?' <span class="pill w">Promo maior que o preço</span>':''} · ${tot(p)} em estoque${av.length?' ('+av.join(', ')+')':''}</span>`;
   if(!p.img&&!newImg)$('#fimg').innerHTML=art(p)};
  $('#fc').onchange=()=>{sync();dyn();sync()};
  s.querySelectorAll('#pf input,#pf textarea').forEach(i=>i.addEventListener('input',sync));
  $('#ffile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{newImg=await shrink(f,true);$('#fimg').innerHTML=`<img class="${newImg.cut?'cut':''}" src="${newImg.data}" alt="">`;$('#fimgl').textContent='Trocar foto'}catch(er){toast(er.message)}};
  const drawMore=()=>{$('#fmore').innerHTML=p.more.map((u,i)=>`<span class="th"><img src="${esc(u)}" alt=""><button type="button" data-mx="${i}" aria-label="Remover foto">×</button></span>`).join('')+(p.more.length<4?`<label class="th add" aria-label="Adicionar fotos"><svg class="ic"><use href="#i-plus"/></svg><input type="file" accept="image/*" multiple id="fmf" hidden></label>`:'');
   $$('#fmore [data-mx]').forEach(b=>b.onclick=()=>{p.more.splice(+b.dataset.mx,1);drawMore()});
   const fi=$('#fmf');if(fi)fi.onchange=async e=>{for(const f of [...e.target.files].slice(0,4-p.more.length)){try{p.more.push((await shrink(f,false)).data)}catch(er){toast(er.message)}}drawMore()}};
  drawMore();
  const rm=$('#frm');if(rm)rm.onclick=()=>{p.img='';p.cut=false;newImg=null;rm.remove();sync()};
  $('#pf').onsubmit=e=>e.preventDefault();
  const err=m=>{$('#ferr span').textContent=m;$('#ferr').classList.add('on');$('#ferr').scrollIntoView({block:'center'})};
  $('#fsave').onclick=async()=>{sync();const btn=$('#fsave');if(btn.disabled)return;
   const er=!p.name.trim()?'Dê um nome ao produto.':!p.price?'Informe o preço.':p.promo&&p.promo>=p.price?'O preço promocional precisa ser menor que o preço normal.':!DB.cats.length?'Crie uma categoria primeiro.':'';
   if(er)return err(er);
   btn.disabled=true;const lbl=btn.querySelector('span'),old=lbl.textContent;
   try{
    if(newImg){lbl.textContent='Enviando foto…';p.img=await upload(newImg.data);p.cut=newImg.cut;newImg=null}
    for(let i=0;i<p.more.length;i++)if(p.more[i].startsWith('data:')){lbl.textContent=`Enviando fotos (${i+1}/${p.more.length})…`;p.more[i]=await upload(p.more[i])}
    lbl.textContent='Salvando…';
    const body={name:p.name.trim(),brand:p.brand.trim(),cat:p.cat,color:p.color||'',price:p.price,promo:p.promo||0,sizes:hasSz(p)?p.sizes:{},stock:hasSz(p)?0:p.stock,min:p.min,visible:p.visible,featured:p.featured,desc:p.desc,img:p.img||'',more:p.more,cut:!!p.img&&!!p.cut};
    const r=isNew?await api('products',{method:'POST',body}):await api('products?id='+src.id,{method:'PUT',body});
    if(isNew)DB.products.unshift(r);else Object.assign(src,r);
    closeSheet();renderPainel();toast(isNew?'Publicado na vitrine.':'Alterações salvas.');
   }catch(e){err(e.message)}finally{btn.disabled=false;lbl.textContent=old}};
  dyn();sync();
 });
}

let ptab='prod',pq='',pcat='';
function pPromos(){
 const T=[['prod','Por produto','Um par de cada vez'],['massa','Em massa','Mesmo % em vários'],['faixa','Faixa do site','Avisos que rolam no topo']];
 $('#amain').innerHTML=`<div class="ttl"><div><h1>Promoções</h1><p>${DB.products.filter(off).length} produtos em promoção agora. Escolha como quer criar:</p></div></div>
 <div class="ptabs">${T.map(([k,l,d])=>`<button class="${ptab===k?'on':''}" data-pt="${k}"><b>${l}</b><small>${d}</small></button>`).join('')}</div><div id="pbody"></div>`;
 $$('.ptabs button').forEach(b=>b.onclick=()=>{ptab=b.dataset.pt;pPromos()});
 ({prod:promoProd,massa:promoMassa,faixa:promoFaixa})[ptab]();
}
function promoProd(){
 $('#pbody').innerHTML=`<p class="help">Toque num desconto rápido ou digite o preço promocional. O preço normal aparece riscado na vitrine na hora.</p>
 <div class="tools"><label class="search"><svg class="ic"><use href="#i-search"/></svg><input id="pq" type="search" placeholder="Buscar produto" value="${esc(pq)}"></label><select class="sel" id="pcat"><option value="">Todas as categorias</option>${DB.cats.map(c=>`<option value="${esc(c.id)}" ${pcat==c.id?'selected':''}>${esc(c.name)}</option>`).join('')}</select></div><div id="pp"></div>`;
 $('#pq').oninput=e=>{pq=e.target.value;list()};$('#pcat').onchange=e=>{pcat=e.target.value;list()};
 const list=()=>{const q=pq.toLowerCase(),L=DB.products.filter(p=>(!pcat||p.cat==pcat)&&(!q||(p.name+' '+(p.brand||'')).toLowerCase().includes(q)));
  $('#pp').innerHTML=L.map(p=>{const o=off(p);return `<article class="prm ${o?'is':''}" data-id="${esc(p.id)}"><div class="th">${pic(p)}</div><div class="t"><b>${esc(p.name)}</b><small>Preço normal ${brl(p.price)}</small><div class="st2">${o?`<span class="pill g">Em promoção · -${o}%</span> <b>${brl(fin(p))}</b>`:'<span class="pill">Sem promoção</span>'}</div></div>
  <div class="pc"><div class="q">${[5,10,15,20].map(n=>`<button data-pc="${n}">-${n}%</button>`).join('')}</div><div class="pin"><label>R$<input inputmode="decimal" data-pv placeholder="Preço promocional" value="${o?String(p.promo).replace('.',','):''}" aria-label="Preço promocional de ${esc(p.name)}"></label>${o?'<button class="btn sm danger" data-rm>Tirar</button>':''}</div></div></article>`}).join('')||'<div class="empty">Nenhum produto encontrado.</div>';
 };
 const set=async(p,v)=>{const old=p.promo;if(await run(()=>putP(p,{promo:v}),v?`${p.name}: ${brl(v)} na vitrine.`:`Promoção de ${p.name} removida.`,()=>run(()=>putP(p,{promo:old})).then(list)))list()};
 $('#pp').onclick=e=>{const r=e.target.closest('[data-id]');if(!r)return;const p=DB.products.find(x=>x.id==r.dataset.id);
  const b=e.target.closest('[data-pc]');if(b)set(p,Math.round(p.price*(1-b.dataset.pc/100)*100)/100);
  if(e.target.closest('[data-rm]'))set(p,0)};
 $('#pp').onchange=e=>{const i=e.target.closest('[data-pv]');if(!i)return;const p=DB.products.find(x=>x.id==i.closest('[data-id]').dataset.id);
  const v=num(i.value);
  if(v&&v>=p.price){toast('O preço promocional precisa ser menor que '+brl(p.price)+'.');i.value='';return}set(p,v)};
 list();
}
function promoMassa(){
 $('#pbody').innerHTML=`<section class="panel"><p class="help" style="margin-top:0">Para campanhas como a Black Friday: aplica o mesmo desconto numa categoria inteira ou na loja toda. Para mudar um produto só, use <button class="lnk" data-pt2="prod">Por produto</button>.</p><div class="disc"><div class="fld" style="margin:0"><label for="dc">Aplicar em</label><select class="inp sel" id="dc"><option value="">Todos os produtos</option>${DB.cats.map(c=>`<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select></div><div class="fld" style="margin:0"><label for="dp">Desconto %</label><input class="inp" id="dp" type="number" min="1" max="90" value="10" inputmode="numeric"></div><button class="btn pri" id="dapl"><span>Aplicar desconto</span></button><button class="btn danger" id="drm">Tirar promoções</button></div><p class="note" id="dinfo"></p></section>`;
 $('[data-pt2]').onclick=()=>{ptab='prod';pPromos()};
 const info=()=>{const c=$('#dc').value,L=DB.products.filter(p=>!c||p.cat==c),pc=Math.min(90,Math.max(1,+$('#dp').value||0));$('#dinfo').textContent=`Vai mudar ${L.length} ${L.length===1?'produto':'produtos'}. ${L[0]?'Ex.: '+L[0].name+' de '+brl(L[0].price)+' por '+brl(Math.round(L[0].price*(1-pc/100)*100)/100):''}`};
 $('#dc').onchange=info;$('#dp').oninput=info;info();
 const go=async percent=>{const c=$('#dc').value,snap=DB.products.map(p=>({id:p.id,promo:p.promo}));
  const r=await run(()=>api('bulk-promo',{method:'POST',body:{cat:c||null,percent}}),percent?`Desconto de ${percent}% aplicado.`:'Promoções removidas.',
   ()=>run(async()=>{DB.products=await api('bulk-promo',{method:'POST',body:{restore:snap}});pPromos()}));
  if(r){DB.products=r;pPromos()}};
 $('#dapl').onclick=()=>go(Math.min(90,Math.max(1,+$('#dp').value||0)));
 $('#drm').onclick=()=>confirmBox('Tirar a promoção de todos os produtos selecionados?',()=>go(0),'Tirar promoções');
}
function promoFaixa(){
 $('#pbody').innerHTML=`<section class="panel"><h2>Faixa laranja do site <button class="btn sm" id="pnew"><svg class="ic"><use href="#i-plus"/></svg>Nova</button></h2><p class="help" style="margin-top:0">Textos curtos que passam rolando no topo da loja (ex.: "Chegou Dunk novo"). Não mudam preço.</p><div id="plst"></div></section>`;
 const draw=()=>{$('#plst').innerHTML=DB.promos.map(p=>`<div class="li" data-id="${esc(p.id)}"><input class="inp" value="${esc(p.title)}" data-k="t" maxlength="80" aria-label="Texto da faixa" style="min-height:44px"><label class="tg"><input type="checkbox" data-k="a" ${p.active?'checked':''} aria-label="Mostrar no site"></label><button class="icb r" data-k="d" aria-label="Excluir faixa"><svg class="ic"><use href="#i-trash"/></svg></button></div>`).join('')||'<p class="note">Nenhuma faixa.</p>';
  $$('#plst [data-k]').forEach(el=>{const p=DB.promos.find(x=>x.id==el.closest('[data-id]').dataset.id);
   if(el.dataset.k==='t')el.onchange=async()=>{const t=el.value.trim();if(!t){el.value=p.title;return}const r=await run(()=>api('banners?id='+p.id,{method:'PUT',body:{title:t}}),'Faixa atualizada.');if(r)Object.assign(p,r)};
   if(el.dataset.k==='a')el.onchange=async()=>{const v=el.checked;const r=await run(()=>api('banners?id='+p.id,{method:'PUT',body:{active:v}}),v?'Aparecendo no site.':'Escondida do site.');if(r)Object.assign(p,r);else el.checked=!v};
   if(el.dataset.k==='d')el.onclick=async()=>{if(!await run(()=>api('banners?id='+p.id,{method:'DELETE'})))return;DB.promos=DB.promos.filter(x=>x!==p);draw();
    toast('Faixa excluída.',()=>run(async()=>{DB.promos.unshift(await api('banners',{method:'POST',body:{title:p.title,active:p.active}}));draw()}))}})};
 $('#pnew').onclick=async()=>{const r=await run(()=>api('banners',{method:'POST',body:{title:'Nova chamada',active:true}}));if(r){DB.promos.unshift(r);draw();const i=$('#plst input');i.focus();i.select()}};
 draw();
}
const TYPES=[['calcado','Calçado (34–44)'],['roupa','Roupa (PP–XG)'],['calca','Calça (36–48)'],['unico','Tamanho único']];
function pCats(){
 $('#amain').innerHTML=`<div class="ttl"><div><h1>Categorias</h1><p>Crie quantas quiser. O tipo define a grade de tamanhos no cadastro. Calçado e tamanho único vão para a parede; roupa e calça, para a arara.</p></div></div>
 <section class="panel"><h2>Nova categoria</h2><div class="newcat"><input class="inp" id="cn" maxlength="60" placeholder="Ex.: Bermudas, Meias, Chinelos"><div class="segs" id="ct">${TYPES.map(([v,l],i)=>`<button type="button" class="${i?'':'on'}" data-v="${v}">${l.split(' (')[0]}</button>`).join('')}</div><button class="btn pri" id="cadd"><span>Criar</span></button></div></section>
 <section class="panel"><h2>Suas categorias</h2>${DB.cats.map(c=>{const n=DB.products.filter(p=>p.cat==c.id).length;return `<div class="catrow" data-id="${esc(c.id)}"><input class="inp" value="${esc(c.name)}" maxlength="60" aria-label="Nome da categoria"><span class="pill">${n} ${n===1?'item':'itens'}</span><select class="sel" style="min-height:44px" aria-label="Tipo">${TYPES.map(([v,l])=>`<option value="${v}" ${c.type===v?'selected':''}>${l}</option>`).join('')}</select><button class="icb r" aria-label="Excluir"><svg class="ic"><use href="#i-trash"/></svg></button></div>`}).join('')||'<p class="note">Nenhuma categoria ainda.</p>'}</section>`;
 let ty='calcado';$$('#ct button').forEach(b=>b.onclick=()=>{ty=b.dataset.v;$$('#ct button').forEach(x=>x.classList.toggle('on',x===b))});
 $('#cadd').onclick=async()=>{const n=$('#cn').value.trim();if(!n){$('#cn').focus();return}const r=await run(()=>api('categories',{method:'POST',body:{name:n,type:ty}}),'Categoria criada.');if(r){DB.cats.push(r);pCats()}};
 $$('#amain .catrow').forEach(r=>{const c=DB.cats.find(x=>x.id==r.dataset.id);
  const upd=async(patch,msg)=>{const x=await run(()=>api('categories?id='+c.id,{method:'PUT',body:{name:c.name,type:c.type,...patch}}),msg);if(x)Object.assign(c,x);pCats()};
  r.querySelector('input').onchange=e=>{const v=e.target.value.trim();if(!v){e.target.value=c.name;return}upd({name:v},'Categoria renomeada.')};
  r.querySelector('select').onchange=e=>upd({type:e.target.value},'Tipo alterado.');
  r.querySelector('button').onclick=()=>{const n=DB.products.filter(p=>p.cat==c.id).length;if(n){toast(`Mova ou exclua os ${n} produtos dessa categoria antes.`);return}
   confirmBox(`Excluir a categoria "${c.name}"?`,async()=>{if(await run(()=>api('categories?id='+c.id,{method:'DELETE'}),'Categoria excluída.')){DB.cats=DB.cats.filter(x=>x!==c);pCats()}})}});
}
function pLoja(){
 const c=DB.cfg;
 $('#amain').innerHTML=`<div class="ttl"><div><h1>Loja</h1><p>Contato, endereço, horários e acesso ao painel.</p></div></div>
 <form id="cf" novalidate>
 <section class="panel"><h2>Contato</h2><div class="fgrid"><div class="fld"><label for="cw">WhatsApp 1 (com DDD)</label><input class="inp" id="cw" inputmode="tel" value="${esc(fmtTel(c.wa||''))}" placeholder="(46) 9 9999-9999"></div><div class="fld"><label for="cw2">WhatsApp 2 (opcional)</label><input class="inp" id="cw2" inputmode="tel" value="${esc(fmtTel(c.wa2||''))}" placeholder="(46) 9 9999-9999"><span class="hint">Com dois números, o cliente escolhe qual chamar. Sem nenhum, os botões abrem o direct do Instagram.</span></div><div class="fld"><label for="ci">Instagram</label><input class="inp" id="ci" value="${esc(c.ig)}"></div><div class="fld"><label for="cm">E-mail da loja</label><input class="inp" id="cm" type="email" value="${esc(c.mail)}"></div></div></section>
 <section class="panel"><h2>Endereço</h2><div class="fgrid"><div class="fld"><label for="ca">Rua e número</label><input class="inp" id="ca" value="${esc(c.addr)}" maxlength="120"></div><div class="fld"><label for="cy">Cidade</label><input class="inp" id="cy" value="${esc(c.city)}" maxlength="60"></div></div></section>
 <section class="panel"><h2>Horário de funcionamento</h2>${[1,2,3,4,5,6,0].map(i=>{const h=c.hours[i]||[null,null];return `<div class="hrow ${h[0]?'':'cl'}" data-d="${i}"><b>${DAYS[i]}</b><label class="tg"><input type="checkbox" data-o ${h[0]?'checked':''}><span>Aberta</span></label><div class="tm"><input class="inp" type="time" data-a value="${esc(h[0]||'09:00')}" aria-label="Abre ${DAYS[i]}"><span>às</span><input class="inp" type="time" data-b value="${esc(h[1]||'18:00')}" aria-label="Fecha ${DAYS[i]}"></div></div>`}).join('')}</section>
 <section class="panel"><h2>Pagamento</h2><div class="fgrid"><div class="fld"><label for="cc">Máximo de parcelas no cartão</label><input class="inp" id="cc" type="number" min="1" max="24" value="${c.card}"></div><div class="fld"><label for="cn2">Texto do cartão</label><input class="inp" id="cn2" value="${esc(c.cardNote)}" maxlength="160"></div><div class="fld full"><label for="cpx">Texto do à vista</label><input class="inp" id="cpx" value="${esc(c.pix)}" maxlength="160"></div></div></section>
 <div style="display:flex;flex-wrap:wrap;gap:10px;margin-bottom:18px"><button class="btn pri" id="csave"><span>Salvar dados da loja</span></button></div></form>
 <section class="panel"><h2>Acesso ao painel</h2>${LOCKED?`<p class="help" style="margin:0">Você entra com <b>${esc(ME)}</b>. A troca de e-mail e senha fica liberada depois do período de teste.</p>`:`<form id="af" novalidate><div class="fgrid"><div class="fld"><label for="cu">E-mail de login</label><input class="inp" id="cu" type="email" value="${esc(ME)}" autocomplete="username"></div><div class="fld"><label for="cp">Nova senha</label><input class="inp" id="cp" type="password" placeholder="Deixe vazio para manter" autocomplete="new-password"><span class="hint">Mínimo de 8 caracteres.</span></div><div class="fld full"><label for="cpa">Senha atual *</label><input class="inp" id="cpa" type="password" autocomplete="current-password" style="max-width:320px"></div></div><button class="btn" id="asave">Salvar acesso</button></form>`}</section>`;
 $$('#cf .hrow [data-o]').forEach(t=>t.onchange=()=>t.closest('.hrow').classList.toggle('cl',!t.checked));
 $('#cf').onsubmit=async e=>{e.preventDefault();
  const store={card:Math.max(1,+$('#cc').value||1),cardNote:$('#cn2').value.trim(),pix:$('#cpx').value.trim(),wa:$('#cw').value,wa2:$('#cw2').value,ig:$('#ci').value.trim().replace(/^@/,''),mail:$('#cm').value.trim(),addr:$('#ca').value.trim(),city:$('#cy').value.trim(),
   hours:Array.from({length:7},(_,d)=>{const r=$(`#cf .hrow[data-d="${d}"]`);return r.querySelector('[data-o]').checked?[r.querySelector('[data-a]').value,r.querySelector('[data-b]').value]:[null,null]})};
  const r=await run(()=>api('settings',{method:'PUT',body:{store}}),'Dados da loja salvos.');if(r){DB.cfg={...DEF,...r.store};pLoja()}};
 const af=$('#af');if(af)af.onsubmit=async e=>{e.preventDefault();
  const pw=$('#cp').value;if(pw&&pw.length<8){toast('A senha precisa de 8 caracteres ou mais.');return}
  const r=await run(()=>api('settings',{method:'POST',body:{email:$('#cu').value.trim(),newPass:pw,currentPass:$('#cpa').value}}),'Acesso atualizado.');if(r){ME=r.email;renderPainel()}};
}

/* =================== INÍCIO =================== */
(async()=>{
 if(ADMIN){
  try{const s=await api('session');ME=s.email}catch(e){}
  if(ME)openPainel();else showLogin();
  return;
 }
 $$('.view').forEach(v=>v.classList.toggle('on',v.id==='v-loja'));
 let seen=null;try{seen=sessionStorage.getItem('ws_open')}catch(e){}
 if(!seen&&!location.hash)showPorta();else hidePorta();
 try{const c=localStorage.getItem('ws_faixa');if(c)faixa($('#run'),c,38)}catch{}
 try{const d=await api('public');DB={cats:d.cats,products:d.products,promos:d.banners.map(b=>({...b,active:true})),cfg:{...DEF,...d.store}}}
 catch(e){toast('Não consegui carregar os produtos. Confira a internet e atualize a página.')}
 renderLoja();
 if(location.hash){const t=document.getElementById(location.hash.slice(1));if(t)setTimeout(()=>t.scrollIntoView(),60)}
})();

/* Faixa rolante: só começa a andar quando o texto e a fonte estão prontos,
   repete o suficiente para cobrir a tela e anda sempre na mesma velocidade. */
function faixa(run,html,vel){
 if(!run||!html||run.dataset.h===html)return;run.dataset.h=html;
 run.classList.remove('on');run.innerHTML=html;
 const go=()=>{const w=run.scrollWidth;if(!w)return;
  const n=Math.max(1,Math.ceil(innerWidth*1.25/w));
  run.innerHTML=html.repeat(n*2);run.style.setProperty('--dur',(w*n/vel).toFixed(2)+'s');
  void run.offsetWidth;run.classList.add('on')};
 (document.fonts&&document.fonts.ready||Promise.resolve()).then(()=>requestAnimationFrame(go));
 if(!run._obs&&'IntersectionObserver'in window){run._obs=new IntersectionObserver(e=>run.classList.toggle('pausa',!e[0].isIntersecting));run._obs.observe(run)}
 if(!run._rs){let t;run._rs=1;addEventListener('resize',()=>{clearTimeout(t);t=setTimeout(()=>{const h=run.dataset.h;run.dataset.h='';faixa(run,h,vel)},300)})}
}
