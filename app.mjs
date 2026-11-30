import {series,pauses,titres} from './contenu.mjs';
const $=s=>document.querySelector(s), work=$('#work'), endpoint='/.netlify/functions/classement', cache='atelier-liens-1';
const fresh=()=>({token:crypto.randomUUID(),classe:'',alias:'',i:0,answers:[],texts:['','','',''],done:[false,false,false,false],ack:-1});
let state;
try {state=JSON.parse(localStorage.getItem(cache))||fresh()} catch {state=fresh()}
let sending=false, statusText='',pendingSwitch=false;
function save(){try{localStorage.setItem(cache,JSON.stringify(state))}catch{setStatus('Stockage du navigateur indisponible. Téléchargez vos écrits avant de quitter.')} }
function setStatus(s){statusText=s;$('#status').textContent=s}
const map=`<div class="node"><b>La proposition subordonnée circonstancielle</b></div><div class="stem"></div><p class="legend">Elle dépend d’une proposition principale. Elle contient un verbe conjugué et précise une circonstance. Voici trois liens possibles.</p><div class="map">
<section><h3>La cause</h3><b>Pourquoi ?</b><p>Elle donne la raison d’un fait.</p><p>Parce que, puisque, comme…</p><em>Je ralentis <strong>parce que le chemin est étroit.</strong></em></section>
<section><h3>La conséquence</h3><b>Avec quel résultat ?</b><p>Elle indique ce que le fait entraîne.</p><p>Si bien que, si… que…</p><em>Le chemin est si étroit <strong>que je ralentis.</strong></em></section>
<section><h3>La concession</h3><b>Malgré quel obstacle ?</b><p>Le fait se produit malgré une difficulté.</p><p>Bien que, quoique + subjonctif.</p><em><strong>Bien que le chemin soit étroit</strong>, j’avance.</em></section></div>
<p class="legend"><b>Repère de conjugaison</b> · que je sois, que tu sois, qu’il soit, que nous soyons, que vous soyez, qu’ils soient.</p>`;
function drawRows(rows){
 const list=$('#ranks');list.replaceChildren();
 if(!rows.length){const li=document.createElement('li');li.textContent='Le premier parcours apparaîtra ici.';list.append(li)}
 let rank=0,last=-1;
 rows.forEach((r,i)=>{if(r.points!==last)rank=i+1;last=r.points;const li=document.createElement('li');
 li.textContent=rank+'. '+r.alias+' · '+r.classe+' · '+r.points+'/40';
 if(r.alias===state.alias){li.className='me';li.textContent+=' · vous'}list.append(li)});
}
async function sync(){
 if(sending)return;sending=true;const current=state;
 try{
  const post=!!current.classe && current.answers.length!==current.ack;
  const n=current.answers.length;
  const res=await fetch(endpoint,post?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:current.token,classe:current.classe,answers:current.answers}),signal:AbortSignal.timeout(12000)}:{cache:'no-store',signal:AbortSignal.timeout(12000)});
  if(!res.ok)throw Error();
  const data=await res.json();if(!Array.isArray(data.rows))throw Error();if(current!==state)return;
  if(post){current.ack=n;current.alias=data.alias;save()}
  drawRows(data.rows);
  setStatus((current.alias?'Vous : '+current.alias+' · ':'')+'Actualisé à '+new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}));
 }catch{if(current===state)setStatus('Classement indisponible pour le moment. Nouvelle tentative automatique.')}
 finally{sending=false;if(current!==state||current.classe&&current.ack>=0&&current.ack<current.answers.length&&statusText.includes('Actualisé'))setTimeout(sync,100)}
}
setInterval(()=>{if(!document.hidden)sync()},20000);window.addEventListener('online',sync);
function download(){const text=['Les liens de la phrase',state.classe+' · '+(state.alias||'Mon parcours'),'QCM : '+state.answers.filter(x=>x===0).length+' / 40','',...pauses.flatMap(([title],i)=>[title,state.texts[i]||'(à rédiger)',''])].join('\n');
 const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='Mon-carnet-de-grammaire.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
function showMap(){
 $('#mapCopy').innerHTML='<h2>La carte à copier</h2>'+map;$('#dialog').showModal()
}
$('#close').onclick=()=>$('#dialog').close();$('#mapBtn').onclick=showMap;$('#saveBtn').onclick=download;
$('#newBtn').onclick=()=>{if(!state.classe || !confirm('Changer d’élève sur ce poste ? Téléchargez d’abord les écrits à conserver.'))return;
 if(state.ack<state.answers.length){setStatus('Attendez la synchronisation avant de changer d’élève.');sync();return}
 state=fresh();save();render();sync()};
const order=[[1,0,2],[2,1,0],[0,2,1],[1,2,0],[0,1,2],[2,0,1],[2,1,0]];
function render(){
 $('#newBtn').hidden=!state.classe;$('#saveBtn').hidden=!state.classe;$('#mapBtn').hidden=!state.classe;
 if(!state.classe){work.innerHTML=`<article class="card"><div class="eyebrow">Leçon à copier · environ 10 min</div><h1>Les liens de la phrase</h1><p><b>3A</b> · Découvrez la leçon et copiez la carte dans votre cahier.<br><b>3F</b> · Recopiez la carte dans votre cahier, puis vérifiez vos trois exemples.</p>${map}<p>Ensuite, 4 séries de 10 questions et 4 pauses d’écriture. Vos textes restent sur ce poste et peuvent être téléchargés.</p><div class="row"><label>Ma classe <select id="classe"><option value="">Choisir</option><option>3A</option><option>3F</option></select></label><button class="primary" id="start" disabled>Carte copiée · Commencer</button></div></article>`;
 $('#classe').onchange=e=>$('#start').disabled=!e.target.value;$('#start').onclick=()=>{state.classe=$('#classe').value;save();render();sync()};return}
 const pause=state.i>0 && state.i%10===0 && !state.done[state.i/10-1];
 const top=`<div class="eyebrow">${state.classe} · ${state.answers.length}/40 questions</div><progress max="40" value="${state.answers.length}"></progress>`;
 if(pause){const k=state.i/10-1,[title,prompt,check]=pauses[k];work.innerHTML=`<article class="card">${top}<h1>${title}</h1><p class="eyebrow">Pause d’écriture ${k+1}/4 · environ 4 min</p><p>${prompt}</p><label for="draft"><b>Mon texte</b></label><textarea id="draft"></textarea><p>${check}</p><small>Vos écrits sont enregistrés sur ce navigateur. Seuls les résultats du QCM entrent dans le classement.</small><div class="row"><button class="primary" id="go">J’ai relu mon texte · Continuer</button></div></article>`;
 const input=$('#draft');input.value=state.texts[k];const btn=$('#go');btn.disabled=!input.value.trim();input.oninput=()=>{state.texts[k]=input.value;save();btn.disabled=!input.value.trim()};
 btn.onclick=()=>{state.done[k]=true;save();render()};return}
 if(state.i===40){work.innerHTML=`<article class="card">${top}<h1>Votre carnet est prêt.</h1><p>Vous avez obtenu <b>${state.answers.filter(x=>x===0).length} points sur 40</b> et rédigé quatre textes.</p><p>Téléchargez votre carnet pour conserver vos écrits ou les remettre à votre professeur.</p><button class="primary" id="export">Télécharger mon carnet</button></article>`;$('#export').onclick=download;return}
 const i=state.i,k=Math.floor(i/10),q=series[k][i%10],answered=state.answers.length>i;
 work.innerHTML=`<article class="card">${top}<h1>${titres[k]}</h1><p class="eyebrow">Série ${k+1}/4 · question ${i%10+1}/10</p><blockquote>${q[0]}</blockquote><h2 id="ask">${q[1]}</h2><div class="options" aria-labelledby="ask"></div><div id="feedback" aria-live="polite"></div></article>`;
 order[i%order.length].forEach(n=>{const btn=document.createElement('button');btn.textContent=q[2+n];btn.disabled=answered;
 if(answered){if(n===0)btn.className='right';else if(n===state.answers[i])btn.className='wrong'}
 btn.onclick=()=>{if(state.answers.length!==i)return;state.answers.push(n);save();render();sync()};$('.options').append(btn)});
 if(answered){$('#feedback').innerHTML=`<p class="feedback"><b>${state.answers[i]===0?'Bonne réponse.':'Réponse attendue : '+q[2]}</b> ${q[5]}</p><button class="primary" id="next">${i%10===9?'Passer à l’écriture':'Question suivante'}</button>`;$('#next').onclick=()=>{state.i++;save();render()}}
}
render();sync();
