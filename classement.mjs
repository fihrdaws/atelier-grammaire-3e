import {getStore} from '@netlify/blobs';
import {createHash} from 'node:crypto';
const key='classement-v1';
const headers={'Cache-Control':'no-store','Content-Type':'application/json; charset=utf-8'};
const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
const words=['Plume','Brume','Étoile','Rime','Aube','Lune','Vague','Encre','Nuage','Page','Rose','Perle'];
function profile(token) {
 const id=createHash('sha256').update(token).digest('hex');
 return {id,alias:words[parseInt(id.slice(0,4),16)%words.length]+' '+id.slice(4,9).toUpperCase()};
}
function rows(all){
 return Object.values(all).map(({alias,classe,answers})=>({alias,classe,points:answers.filter(x=>x===0).length,progress:answers.length})).sort((a,b)=>b.points-a.points||a.alias.localeCompare(b.alias));
}
export default async function handler(req){
 const store=getStore({name:'atelier-liens',consistency:'strong'});
 if(req.method==='GET')return reply({rows:rows(await store.get(key,{type:'json'})||{})});
 if(req.method!=='POST')return reply({},405);
 let data;
 try {data=await req.json()} catch {return reply({},400)}
 if(!data||!['3A','3F'].includes(data.classe)||typeof data.token!=='string'||!/^[0-9a-f-]{36}$/i.test(data.token)||!Array.isArray(data.answers)||data.answers.length>40||!data.answers.every(x=>[0,1,2].includes(x)))return reply({},400);
 const {id,alias}=profile(data.token);
 for(let i=0;i<8;i++){
  const previous=await store.getWithMetadata(key,{type:'json'});
  const all=previous?.data??{};
  const old=all[id];
  if(old && (old.classe!==data.classe || old.answers.some((x,j)=>j<data.answers.length && x!==data.answers[j])))return reply({error:'Réponses incompatibles avec la session enregistrée.'},409);
  if(old && old.answers.length>=data.answers.length)return reply({alias,rows:rows(all)});
  all[id]={alias,classe:data.classe,answers:data.answers};
  const result=await store.setJSON(key,all,previous?{onlyIfMatch:previous.etag}:{onlyIfNew:true});
  if(result.modified)return reply({alias,rows:rows(all)});
  await new Promise(resolve=>setTimeout(resolve,25+Math.random()*80));
 }
 return reply({error:'Synchronisation en attente.'},503);
}
