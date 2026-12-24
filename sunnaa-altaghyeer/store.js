/* تخزين محلي في المتصفح؛ يُشفَّر بعد إعداد كلمة مرور الإدارة */
const Store=(()=>{
const P='snc_r_',K='snc_keys',F='snc_star';
const enc=new TextEncoder(),dec=new TextDecoder();
const b64=b=>{let s='';new Uint8Array(b).forEach(c=>s+=String.fromCharCode(c));return btoa(s)};
const un=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const RSA={name:'RSA-OAEP',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'};
const keys=()=>JSON.parse(localStorage.getItem(K)||'null');
const ids=()=>Object.keys(localStorage).filter(k=>k.startsWith(P));
async function seal(rec){
  const k=keys(); if(!k) return JSON.stringify(rec);
  const pub=await crypto.subtle.importKey('spki',un(k.pub),RSA,false,['encrypt']);
  const aes=crypto.getRandomValues(new Uint8Array(32)),iv=crypto.getRandomValues(new Uint8Array(12));
  const ak=await crypto.subtle.importKey('raw',aes,'AES-GCM',false,['encrypt']);
  return JSON.stringify({e:1,k:b64(await crypto.subtle.encrypt(RSA,pub,aes)),iv:b64(iv),d:b64(await crypto.subtle.encrypt({name:'AES-GCM',iv},ak,enc.encode(JSON.stringify(rec))))});
}
async function open(raw,priv){
  const o=JSON.parse(raw); if(!o.e) return o;
  const aes=await crypto.subtle.decrypt(RSA,priv,un(o.k));
  const ak=await crypto.subtle.importKey('raw',aes,'AES-GCM',false,['decrypt']);
  return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:un(o.iv)},ak,un(o.d))));
}
async function derive(pass,salt){
  const base=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:200000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
async function save(rec){rec.updatedAt=new Date().toISOString();localStorage.setItem(P+rec.id,await seal(rec))}
async function setup(pass){
  const pair=await crypto.subtle.generateKey(RSA,true,['encrypt','decrypt']);
  const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
  const wrapped=await crypto.subtle.encrypt({name:'AES-GCM',iv},await derive(pass,salt),await crypto.subtle.exportKey('pkcs8',pair.privateKey));
  localStorage.setItem(K,JSON.stringify({pub:b64(await crypto.subtle.exportKey('spki',pair.publicKey)),priv:b64(wrapped),salt:b64(salt),iv:b64(iv)}));
  for(const id of ids()) localStorage.setItem(id,await seal(JSON.parse(localStorage.getItem(id))));
}
async function unlock(pass){
  const k=keys();
  const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:un(k.iv)},await derive(pass,un(k.salt)),un(k.priv));
  return crypto.subtle.importKey('pkcs8',raw,RSA,false,['decrypt']);
}
async function all(priv){
  const out=[];for(const id of ids()){try{out.push(await open(localStorage.getItem(id),priv))}catch(e){}}
  return out.sort((a,b)=>String(b.createdAt).localeCompare(a.createdAt));
}
const stars=()=>new Set(JSON.parse(localStorage.getItem(F)||'[]'));
const star=key=>{const s=stars();s.has(key)?s.delete(key):s.add(key);localStorage.setItem(F,JSON.stringify([...s]))};
const clear=()=>{ids().forEach(k=>localStorage.removeItem(k));localStorage.removeItem(F)};
return{save,setup,unlock,all,isSetup:()=>!!keys(),stars,star,clear};
})();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
