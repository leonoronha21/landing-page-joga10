'use strict';
const key='joga10-demo-v1';
const getState=()=>{try{const v=JSON.parse(localStorage.getItem(key));if(v&&Array.isArray(v.posts)&&Array.isArray(v.joined))return v;}catch{}return{posts:[],joined:[]};};
let state=getState(), timer;
const save=()=>{try{localStorage.setItem(key,JSON.stringify(state));return true;}catch{return false;}};
const demoDay=(days,hour)=>{const d=new Date();d.setDate(d.getDate()+days);d.setHours(hour,0,0,0);return d.toISOString();};
const examples=[
{id:'sample-society',title:'Society depois do trabalho',city:'Canoas',venue:'Centro',sport:'Society',spots:3,when:demoDay(1,19)},
{id:'sample-futsal',title:'Futsal aberto da turma',city:'Porto Alegre',venue:'Zona Norte',sport:'Futsal',spots:2,when:demoDay(3,20)},
{id:'sample-campo',title:'Pelada de campo',city:'Canoas',venue:'Marechal Rondon',sport:'Campo',spots:5,when:demoDay(5,10)},
];
const filters=document.querySelector('#filters'), cards=document.querySelector('#cards'), count=document.querySelector('#count');
const dialog=document.querySelector('#publish-dialog'), publication=document.querySelector('#publication'), error=document.querySelector('#form-error');
const normalize=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const formatter=new Intl.DateTimeFormat('pt-BR',{weekday:'short',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
const label=(n,s,p)=>n===1?s:p;
const allGames=()=>[...state.posts.map(g=>({...g,owned:true})),...examples];
function notify(message){const t=document.querySelector('#toast');clearTimeout(timer);t.textContent=message;t.hidden=false;timer=setTimeout(()=>t.hidden=true,4200);}
function updateCities(){const select=filters.elements.city;const current=select.value;const cities=[...new Set(allGames().map(g=>g.city))].sort((a,b)=>a.localeCompare(b,'pt-BR'));select.replaceChildren(new Option('Todas',''),...cities.map(c=>new Option(c,c)));select.value=cities.includes(current)?current:'';}
async function share(g){const text='[DEMONSTRAÇÃO JOGA 10] '+g.title+' · '+formatter.format(new Date(g.when))+' · '+g.venue+', '+g.city+' · '+g.spots+' '+label(g.spots,'vaga','vagas')+'. Não é uma partida real.';
try{if(typeof navigator.share==='function'){await navigator.share({title:'Joga 10',text});return;}await navigator.clipboard.writeText(text);notify('Convite de teste copiado.');}catch(e){if(e.name!=='AbortError'){const box=document.createElement('dialog');const close=document.createElement('button');close.type='button';close.className='outline';close.textContent='Fechar';const content=document.createElement('textarea');content.rows=5;content.readOnly=true;content.value=text;content.setAttribute('aria-label','Texto do convite');content.style.width='100%';const title=document.createElement('h2');title.textContent='Copie o convite';box.append(title,content,close);document.body.append(box);close.addEventListener('click',()=>box.close());box.addEventListener('close',()=>box.remove(),{once:true});box.showModal();content.select();}}}
function render(){
const q=normalize(filters.elements.q.value), sport=filters.elements.sport.value, city=filters.elements.city.value;
const list=allGames().filter(g=>new Date(g.when).getTime()>Date.now()&&(!q||normalize([g.title,g.city,g.venue].join(' ')).includes(q))&&(!sport||sport===g.sport)&&(!city||city===g.city)).sort((a,b)=>Date.parse(a.when)-Date.parse(b.when));
cards.replaceChildren();count.textContent=list.length+' '+label(list.length,'partida encontrada','partidas encontradas')+'.';
if(!list.length){const p=document.createElement('p');p.className='empty';p.textContent='Nenhuma partida com esses filtros. Tente outra cidade ou modalidade, ou anuncie teu próprio jogo.';cards.append(p);return;}
for(const g of list){const card=document.querySelector('#card').content.firstElementChild.cloneNode(true);const joined=state.joined.includes(g.id);const available=Math.max(0,g.spots-Number(joined));card.querySelector('.sport').textContent=g.sport;card.querySelector('.spots').textContent=available?available+' '+label(available,'vaga','vagas'):'Lotada';card.querySelector('h3').textContent=g.title;card.querySelector('.game-date').textContent=formatter.format(new Date(g.when));card.querySelector('.game-place').textContent=g.venue+' · '+g.city;
const primary=card.querySelector('.primary');primary.textContent=g.owned?'Retirar anúncio':joined?'Desfazer inscrição':'Entrar nesta partida';primary.disabled=!g.owned&&!joined&&!available;
primary.addEventListener('click',()=>{if(g.owned){state.posts=state.posts.filter(x=>x.id!==g.id);updateCities();notify(save()?'Anúncio removido deste navegador.':'Anúncio removido nesta sessão.');}else{state.joined=joined?state.joined.filter(id=>id!==g.id):[...state.joined,g.id];const saved=save();notify((joined?'Inscrição de teste desfeita.':'Inscrição de teste confirmada.')+(saved?'':' Não foi possível salvar no navegador.'));}render();});
card.querySelector('.share').addEventListener('click',()=>share(g));cards.append(card);}
}
for(const b of document.querySelectorAll('.publish'))b.addEventListener('click',()=>{error.textContent='';dialog.showModal();});
document.querySelector('[data-close]').addEventListener('click',()=>dialog.close());
filters.addEventListener('input',render);filters.addEventListener('submit',e=>e.preventDefault());filters.addEventListener('reset',()=>queueMicrotask(render));
publication.addEventListener('submit',e=>{e.preventDefault();error.textContent='';const v=Object.fromEntries(new FormData(publication));const d=new Date(v.when);const n=Number(v.spots);for(const f of ['title','city','venue'])v[f]=v[f].trim();
if(!v.title||!v.city||!v.venue){error.textContent='Preencha nome, cidade e local.';return;}
if(!Number.isFinite(d.getTime())||d.getTime()<=Date.now()){error.textContent='Escolha uma data e um horário no futuro.';return;}
if(!Number.isInteger(n)||n<1||n>30){error.textContent='Informe de 1 a 30 vagas.';return;}
v.id=globalThis.crypto?.randomUUID?.()??('demo-'+Date.now()+'-'+Math.random().toString(16).slice(2));v.when=d.toISOString();v.spots=n;state.posts.push(v);
const saved=save();dialog.close();publication.reset();filters.reset();updateCities();render();document.querySelector('#partidas').scrollIntoView();notify(saved?'Anúncio salvo neste navegador.':'Anúncio criado nesta sessão, sem persistência.');});
window.addEventListener('storage',e=>{if(e.key===key){state=getState();updateCities();render();}});updateCities();render();
