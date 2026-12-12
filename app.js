import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,GoogleAuthProvider,signInWithPopup,signOut,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {getFirestore,collection,doc,setDoc,deleteDoc,addDoc,onSnapshot,query,where} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {firebaseConfig,ADMIN_EMAIL} from "./firebase-config.js";
const auth=getAuth(initializeApp(firebaseConfig)),db=getFirestore();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ITEMS=[
{id:'a1',t:'av',v:'🦊',n:'Лисица',c:30},{id:'a2',t:'av',v:'🐼',n:'Панда',c:30},{id:'a6',t:'av',v:'🤖',n:'Робот',c:50},
{id:'a3',t:'av',v:'🦄',n:'Еднорог',c:60},{id:'a5',t:'av',v:'🚀',n:'Ракета',c:80},{id:'a4',t:'av',v:'🐉',n:'Дракон',c:100},
{id:'f2',t:'fr',v:'#2b8aef',n:'Синя рамка',c:25},{id:'f3',t:'fr',v:'#e0457b',n:'Розова рамка',c:25},
{id:'f4',t:'fr',v:'#8a4fff',n:'Лилава рамка',c:40},{id:'f1',t:'fr',v:'#e0a800',n:'Златна рамка',c:40},
{id:'b1',t:'bd',v:'Мислител',n:'Значка Мислител',c:20},{id:'b3',t:'bd',v:'Бърза мисъл',n:'Значка Бърза мисъл',c:35},{id:'b2',t:'bd',v:'Шампион',n:'Значка Шампион',c:75}];
const IT=Object.fromEntries(ITEMS.map(i=>[i.id,i]));
const S={user:null,admin:false,ready:0,schools:{},members:{},profiles:{},tasks:{},att:{}};
const V={tab:'tasks',school:null,metric:'cur',fb:{},draft:null,pend:false},W={};
const norm=s=>String(s).toLowerCase().replace(/\s+/g,' ').trim().replace(/,/g,'.');
const isOpen=t=>!t.closed&&(!t.deadline||Date.now()<t.deadline);
const fmt=ms=>new Date(ms).toLocaleString('bg-BG',{dateStyle:'short',timeStyle:'short'});
const toLocalInput=ms=>new Date(ms-new Date(ms).getTimezoneOffset()*60000).toISOString().slice(0,16);
const uid=()=>S.user.uid,me=()=>S.profiles[uid()];
const tot=u=>Object.values(S.att).filter(a=>a.uid===u).reduce((s,a)=>s+(a.pts||0),0);
const cur=u=>tot(u)-((S.profiles[u]||{}).spent||0);
const mySchools=()=>S.admin?Object.keys(S.schools):Object.values(S.members).filter(m=>m.uid===uid()&&S.schools[m.sid]).map(m=>m.sid);
const members=sid=>Object.values(S.members).filter(m=>m.sid===sid&&S.profiles[m.uid]).map(m=>[m.uid,S.profiles[m.uid]]);
function parse(txt){
 txt=txt.replace(/\r/g,'');
 let parts=txt.split(/^[ \t]*(?:Задача\s*)?№?\s*\d+\s*[.):]\s*/mi).map(s=>s.trim()).filter(Boolean);
 if(parts.length<=1)parts=txt.split(/\n{2,}/).map(s=>s.trim()).filter(Boolean);
 return parts.map(b=>{
  const a=b.match(/^[ \t]*Отговор\s*:\s*(.+)$/mi),p=b.match(/^[ \t]*Точки\s*:\s*(\d+)(?:\s*[\/,;]\s*(\d+))?/mi);
  const text=b.replace(/^[ \t]*(Отговор|Точки)\s*:.*$/gmi,'').trim(),p1=p?+p[1]:10,p2=p&&p[2]?+p[2]:Math.floor(p1/2);
  return{text,title:text.split('\n')[0].slice(0,60),ans:a?a[1].trim():'',p1,p2};
 }).filter(t=>t.text);
}
const avatar=p=>{const e=p.eq||{};return `<span class="av" style="border-color:${e.fr&&IT[e.fr]?IT[e.fr].v:'var(--bd)'}">${e.av&&IT[e.av]?IT[e.av].v:'🙂'}</span>${esc(p.name)}${e.bd&&IT[e.bd]?`<span class="bd">${esc(IT[e.bd].v)}</span>`:''}`};
const saveP=p=>setDoc(doc(db,'profiles',uid()),p);
const sel=(id,o,v)=>`<select data-ch="${id}">${o.map(([a,l])=>`<option value="${esc(a)}"${a===v?' selected':''}>${esc(l)}</option>`).join('')}</select>`;
const schoolSel=()=>{const m=mySchools();if(!m.includes(V.school))V.school=m[0]||null;return m.length>1?`<div class="row" style="margin-bottom:10px">Школа: ${sel('school',m.map(i=>[i,S.schools[i].name]),V.school)}</div>`:m.length?`<div class="mu" style="margin-bottom:10px">Школа: ${esc(S.schools[m[0]].name)}</div>`:''};

function render(force){
 const a=document.activeElement,app=document.getElementById('app');
 if(!force&&a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)){V.pend=true;return}
 V.pend=false;
 if(!S.user)return;
 if(S.ready<3){app.innerHTML='<div class="card">Зареждане…</div>';return}
 const p=me();
 if(!p&&!S.admin){app.innerHTML=`<div class="card"><h1>Регистрация</h1><p class="mu">Влязъл си като ${esc(S.user.email)}. Избери име за класирането.</p><div class="row"><input type="text" id="nm" maxlength="30" value="${esc(S.user.displayName||'')}"><button class="p" data-a="reg">Запази</button></div></div>`;return}
 const tabs=[['tasks','Задачи'],['rank','Класиране'],['shop','Магазин']];if(S.admin)tabs.push(['admin','Админ']);
 let h=`<header class="top"><div>${p?avatar(p):esc(S.user.email)}${S.admin?'<span class="bd">админ</span>':''}</div><div class="bal">${p?`<span class="mu">общо ${tot(uid())}</span><span class="mark" title="Налични точки">${cur(uid())} т.</span>`:''}<button class="ghost" data-a="out">Изход</button></div></header>`;
 h+='<nav>'+tabs.map(([k,l])=>`<button class="${V.tab===k?'on':''}" data-a="tab" data-v="${k}">${l}</button>`).join('')+'</nav>';
 app.innerHTML=h+({tasks:vTasks,rank:vRank,shop:vShop,admin:vAdmin}[V.tab]||vTasks)();
}
function vTasks(){
 let h=schoolSel();
 if(!V.school)return h+'<div class="card">Учителят още не те е добавил в школа. Помоли го да те добави с имейла, с който си влязъл.</div>';
 const ts=Object.entries(S.tasks).filter(([,t])=>t.sid===V.school).sort((a,b)=>a[1].order-b[1].order);
 if(!ts.length)return h+'<div class="card mu">Задачите ще се появят тук, когато учителят ги добави.</div>';
 ts.forEach(([id,t],i)=>{
  const a1=S.att[uid()+'_'+id+'_1'],a2=S.att[uid()+'_'+id+'_2'],r=a2||a1,f=V.fb[id]||'';let st;
  if(S.admin)st='<span class="mu">Администраторът не решава задачи.</span>';
  else if(r&&r.correct)st=`<div class="stat"><span class="mark">+${r.pts}</span><span class="ok">Решена от ${r.n}. опит</span></div>`;
  else if(a2)st='<div class="stat"><span class="mark zero">0</span><span class="bad">Опитите са изчерпани</span></div>';
  else if(!isOpen(t))st=`<div class="stat"><span class="mark zero">—</span><span class="bad">${t.closed?'Задачата е затворена: вече не дава точки.':'Срокът изтече: вече не дава точки.'}</span></div>`;
  else st=`<div class="row"><input type="text" id="in-${id}" placeholder="Отговор" autocomplete="off"><button class="p" data-a="ans" data-v="${id}">Изпрати</button></div><div class="mu">${a1?'Втори и последен опит':'Първи опит'}${f?` · <span class="bad">${esc(f)}</span>`:''}</div>`;
  h+=`<article class="task"><div class="pts">1. опит ${t.p1} т. · 2. опит ${t.p2} т.${t.deadline?`<br>Срок: ${fmt(t.deadline)}`:''}</div><h2>Задача ${i+1}</h2><div class="tx">${esc(t.text)}</div>${st}</article>`;
 });
 return h;
}
function vRank(){
 let h=schoolSel();if(!V.school)return h+'<div class="card">Няма школа.</div>';
 const f=V.metric==='cur'?cur:tot,m=members(V.school).sort((a,b)=>f(b[0])-f(a[0])||a[1].name.localeCompare(b[1].name));
 h+=`<div class="row" style="margin-bottom:10px"><button class="${V.metric==='cur'?'on':''}" data-a="met" data-v="cur">Текущо</button><button class="${V.metric==='tot'?'on':''}" data-a="met" data-v="tot">Общо</button><span class="mu">Текущо = общо − похарчено в магазина</span></div>`;
 return h+'<div class="card wrap"><table><tr><th>#</th><th>Участник</th><th>Общо</th><th>Текущо</th></tr>'+(m.map(([u,p],i)=>`<tr class="${S.user&&u===uid()?'me':''}"><td><span class="rk r${i+1}">${i+1}</span></td><td>${avatar(p)}</td><td>${tot(u)}</td><td>${cur(u)}</td></tr>`).join('')||'<tr><td colspan="4" class="mu">Още няма участници.</td></tr>')+'</table></div>';
}
function vShop(){
 const p=me();if(!p)return '<div class="card mu">Магазинът е за регистрирани участници.</div>';
 const N={av:'Аватари',fr:'Рамки',bd:'Значки'},c=cur(uid());
 let h=`<div class="card"><b>Налични точки: ${c}</b></div>`;
 for(const t of ['av','fr','bd'])h+=`<h2>${N[t]}</h2><div class="grid" style="margin-bottom:14px">`+ITEMS.filter(i=>i.t===t).map(i=>{
  const own=(p.items||[]).includes(i.id),on=(p.eq||{})[t]===i.id;
  const pv=t==='av'?`<div class="big">${i.v}</div>`:t==='fr'?`<div class="big"><span class="av" style="border-color:${i.v};margin:0">🙂</span></div>`:`<div class="big"><span class="bd" style="margin:0">${esc(i.v)}</span></div>`;
  return `<div class="it">${pv}<div class="mu">${esc(i.n)}</div>${own?`<button data-a="eq" data-v="${i.id}">${on?'Свали':'Сложи'}</button>`:`<button class="p" data-a="buy" data-v="${i.id}"${c<i.c?' disabled':''}>Купи · ${i.c} т.</button>`}</div>`}).join('')+'</div>';
 return h;
}
function vAdmin(){
 const ids=Object.keys(S.schools);
 let h=`<div class="card"><h2>Школи</h2><div class="row"><input type="text" id="sn" placeholder="Име на нова школа"><button class="p" data-a="addSchool">Добави</button></div>`+ids.map(i=>`<div class="row" style="margin-top:6px"><span style="flex:1">${esc(S.schools[i].name)}</span><button data-a="delSchool" data-v="${i}">Изтрий</button></div>`).join('')+'</div>';
 const ps=Object.entries(S.profiles).sort((a,b)=>a[1].name.localeCompare(b[1].name));
 h+=`<div class="card wrap"><h2>Регистрирани участници (${ps.length})</h2>`+(ids.length?'<table>'+ps.map(([u,p])=>`<tr><td>${esc(p.name)}</td><td>${ids.map(i=>`<label style="margin-right:10px"><input type="checkbox" data-ch="enr" data-u="${u}" data-s="${i}"${S.members[i+'_'+u]?' checked':''}> ${esc(S.schools[i].name)}</label>`).join('')}</td></tr>`).join('')+'</table>':'<span class="mu">Първо създай школа.</span>')+'</div>';
 if(!ids.length)return h;
 if(!ids.includes(V.school))V.school=ids[0];
 h+=`<div class="card"><h2>Качване на задачи</h2><div class="row drop" style="margin-bottom:10px">Школа: ${sel('school',ids.map(i=>[i,S.schools[i].name]),V.school)}<input type="file" accept=".txt,.md,text/plain" data-ch="file"></div><div class="row" style="margin-bottom:10px">Краен срок (по желание): <input type="datetime-local" id="dlnew"></div><div class="mu">Текстов файл. Всяка задача започва с номер („1.“, „Задача 2:“). В края ѝ: <code>Отговор: …</code> и по желание <code>Точки: 10/5</code> (първи/втори опит; по подразбиране 10/5).</div>`;
 if(V.draft){const d=V.draft,ok=d.filter(t=>t.ans);h+=`<p><b>Намерени: ${d.length}</b>${ok.length<d.length?` · <span class="bad">${d.length-ok.length} без „Отговор:“ няма да се добавят</span>`:''}</p>`+d.map((t,i)=>`<div class="mu">${i+1}. ${esc(t.title)} — ${t.p1}/${t.p2} т.${t.ans?'':' ⚠'}</div>`).join('')+`<p><button class="p" data-a="pub"${ok.length?'':' disabled'}>Добави ${ok.length} задачи</button></p>`}
 h+='</div>';
 const ts=Object.entries(S.tasks).filter(([,t])=>t.sid===V.school).sort((a,b)=>a[1].order-b[1].order),m=members(V.school);
 return h+`<div class="card"><h2>Кой какво е решил — ${esc(S.schools[V.school].name)}</h2>${ts.length?`<div class="row" style="margin-bottom:12px"><button data-a="closeAll">Затвори всички</button><button data-a="openAll">Отвори всички</button></div>`:''}`+(ts.map(([id,t],i)=>{
  const g=(u,n)=>S.att[u+'_'+id+'_'+n];
  const sol=m.filter(([u])=>[1,2].some(n=>g(u,n)&&g(u,n).correct)).map(([u,p])=>`${esc(p.name)} (${g(u,1)&&g(u,1).correct?1:2}. опит)`);
  const fail=m.filter(([u])=>g(u,2)&&!g(u,2).correct).map(([,p])=>esc(p.name));
  const no=m.filter(([u])=>!(g(u,2)||(g(u,1)&&g(u,1).correct))).map(([u,p])=>esc(p.name)+(g(u,1)?' (1 грешен)':''));
  return `<div style="margin-bottom:12px"><div class="row" style="justify-content:space-between"><b>${i+1}. ${esc(t.title)}</b><span class="${isOpen(t)?'ok':'bad'}">${t.closed?'Затворена':isOpen(t)?'Отворена':'Срокът изтекъл'}${t.deadline?' · до '+fmt(t.deadline):''}</span></div><div class="row" style="margin:6px 0"><button data-a="toggle" data-v="${id}">${t.closed?'Отвори':'Затвори'}</button><input type="datetime-local" id="dl-${id}" value="${t.deadline?toLocalInput(t.deadline):''}"><button data-a="setdl" data-v="${id}">Задай срок</button>${t.deadline?`<button data-a="cleardl" data-v="${id}">Махни срока</button>`:''}<button data-a="delTask" data-v="${id}">Изтрий</button></div><div class="ok">✓ Решили: ${sol.join(', ')||'—'}</div><div class="bad">✗ Изчерпали опитите: ${fail.join(', ')||'—'}</div><div class="mu">… Не са решили: ${no.join(', ')||'—'}</div></div>`}).join('')||'<span class="mu">Няма задачи.</span>')+'</div>';
}
async function act(a,v){
 const p=me();
 if(a==='tab')V.tab=v;
 else if(a==='met')V.metric=v;
 else if(a==='out'){await signOut(auth);return}
 else if(a==='reg'){const n=document.getElementById('nm').value.trim();if(!n)return;await saveP({name:n.slice(0,30),spent:0,items:[],eq:{}});return}
 else if(a==='ans'){
  const el=document.getElementById('in-'+v),val=norm(el.value),t=S.tasks[v];if(!val)return;
  if(!isOpen(t))return toast('Задачата е затворена: вече не дава точки.',1);
  const n=S.att[uid()+'_'+v+'_1']?2:1,ref=doc(db,'attempts',uid()+'_'+v+'_'+(n===1?'1':'2')),base={uid:uid(),taskId:v,sid:t.sid,n,answer:val};
  try{await setDoc(ref,{...base,correct:true,pts:n===1?t.p1:t.p2});V.fb[v]='';toast('Верен отговор: +'+(n===1?t.p1:t.p2)+' т.')}
  catch{try{await setDoc(ref,{...base,correct:false,pts:0});V.fb[el.id.slice(3)]=n===1?'Грешно. Остава още един опит.':'Грешно. Опитите са изчерпани.'}catch{toast('Отговорът не е изпратен: задачата вероятно току-що е затворена.',1)}}
 }
 else if(a==='buy'){const i=IT[v];if(!i||cur(uid())<i.c||(p.items||[]).includes(v))return;await saveP({...p,items:[...(p.items||[]),v],spent:(p.spent||0)+i.c,eq:{...p.eq,[i.t]:v}})}
 else if(a==='eq'){const i=IT[v],eq={...p.eq};if(eq[i.t]===v)delete eq[i.t];else eq[i.t]=v;await saveP({...p,eq})}
 else if(a==='addSchool'){const n=document.getElementById('sn').value.trim();if(n)await addDoc(collection(db,'schools'),{name:n.slice(0,60)})}
 else if(a==='delSchool'){if(confirm('Да изтрия ли школата?'))await deleteDoc(doc(db,'schools',v))}
 else if(a==='delTask'){if(confirm('Да изтрия ли задачата? Вече спечелените точки остават.')){await deleteDoc(doc(db,'tasks',v));await deleteDoc(doc(db,'answers',v))}}
 else if(a==='toggle'){const c=!S.tasks[v].closed;await setDoc(doc(db,'tasks',v),{closed:c},{merge:true});toast(c?'Задачата е затворена':'Задачата е отворена')}
 else if(a==='setdl'){const x=document.getElementById('dl-'+v).value;if(!x)return toast('Избери дата и час',1);await setDoc(doc(db,'tasks',v),{deadline:new Date(x).getTime()},{merge:true});toast('Срокът е зададен')}
 else if(a==='cleardl'){await setDoc(doc(db,'tasks',v),{deadline:0},{merge:true})}
 else if(a==='closeAll'||a==='openAll'){for(const [id,t] of Object.entries(S.tasks))if(t.sid===V.school)await setDoc(doc(db,'tasks',id),{closed:a==='closeAll'},{merge:true});toast(a==='closeAll'?'Всички задачи са затворени':'Всички задачи са отворени')}
 else if(a==='pub'){
  const base=Date.now(),dv=document.getElementById('dlnew')?document.getElementById('dlnew').value:'',dl=dv?new Date(dv).getTime():0;let i=0;
  for(const t of V.draft.filter(t=>t.ans)){const id='t'+base+'_'+(i++);await setDoc(doc(db,'tasks',id),{sid:V.school,title:t.title,text:t.text,p1:t.p1,p2:t.p2,order:base+i,closed:false,deadline:dl});await setDoc(doc(db,'answers',id),{a:norm(t.ans)})}
  V.draft=null;
 }
 render(true);
}
const toast=(m,err)=>{const t=document.getElementById('toast');t.textContent=m;t.className='show'+(err?' err':'');clearTimeout(toast.h);toast.h=setTimeout(()=>t.className='',3200)};
const fail=x=>toast('Нещо се обърка: '+(x&&x.message||x),1);
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled)act(b.dataset.a,b.dataset.v).catch(fail)});
document.addEventListener('change',async e=>{
 const t=e.target,k=t.dataset.ch;if(!k)return;
 try{
  if(k==='school'){V.school=t.value;V.draft=null;render(true)}
  else if(k==='file'&&t.files[0]){V.draft=parse(await t.files[0].text());render(true)}
  else if(k==='enr'){const r=doc(db,'members',t.dataset.s+'_'+t.dataset.u);t.checked?await setDoc(r,{sid:t.dataset.s,uid:t.dataset.u}):await deleteDoc(r)}
 }catch(x){fail(x)}
});
document.addEventListener('focusout',()=>setTimeout(()=>{if(V.pend)render()},50));
function watchSchools(){
 for(const sid of mySchools()){
  if(W[sid])continue;
  const put=(name,store)=>onSnapshot(query(collection(db,name),where('sid','==',sid)),s=>{
   for(const k in store)if(store[k].sid===sid)delete store[k];
   s.docs.forEach(d=>store[d.id]=d.data());render()},console.error);
  W[sid]=[put('tasks',S.tasks),put('attempts',S.att)];
 }
}
function sub(name,store){
 let first=true;
 onSnapshot(collection(db,name),s=>{
  for(const k in store)delete store[k];
  s.docs.forEach(d=>store[d.id]=d.data());
  if(first){first=false;S.ready++}
  watchSchools();render();
 },console.error);
}
const app=document.getElementById('app');
onAuthStateChanged(auth,u=>{
 S.user=u;
 if(!u){
  app.innerHTML=`<div class="hero"><span class="mark" aria-hidden="true">+10</span><h1>Школа по задачи</h1><p>Решавай задачите на твоята школа, печели точки и следи класирането. С точките купуваш аксесоари за профила си.</p><button class="p" id="gl">Влез с Google</button></div>`;
  document.getElementById('gl').onclick=()=>signInWithPopup(auth,new GoogleAuthProvider()).catch(fail);
  return;
 }
 S.admin=u.email===ADMIN_EMAIL;
 if(!W.started){W.started=1;sub('schools',S.schools);sub('members',S.members);sub('profiles',S.profiles)}
 render(true);
});
