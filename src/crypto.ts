import {validate,type State} from './model.js';
export type Envelope={format:'abhiVault';version:1;kdf:'PBKDF2-SHA256';iterations:600000;cipher:'AES-256-GCM';salt:string;iv:string;data:string};
const enc=new TextEncoder(), dec=new TextDecoder('utf-8',{fatal:true});
const AAD=enc.encode('AbhiOS|abhiVault|1|PBKDF2-SHA256|600000|AES-256-GCM');
const b64=(bytes:Uint8Array)=>{let s=''; for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s);};
const bytes=(s:string)=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function key(pass:string,salt:Uint8Array){
  if(!pass || pass.length>1024) throw Error('Invalid passphrase');
  const base=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
export async function seal(state:State,pass:string):Promise<Envelope>{
  if(pass.length<14)throw Error('Use at least 14 characters; prefer several random words.');
  const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
  const payload=enc.encode(JSON.stringify(validate(state)));if(payload.length+16>18000000)throw Error('Vault size limit reached. Keep an encrypted backup and reduce new data before saving.');
  const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:AAD,tagLength:128},await key(pass,salt),payload);
  return {format:'abhiVault',version:1,kdf:'PBKDF2-SHA256',iterations:600000,cipher:'AES-256-GCM',salt:b64(salt),iv:b64(iv),data:b64(new Uint8Array(ciphertext))};
}
export async function openVault(raw:unknown,pass:string):Promise<State>{
  const e=raw as Envelope;
  if(!e || e.format!=='abhiVault'||e.version!==1||e.kdf!=='PBKDF2-SHA256'||e.iterations!==600000||e.cipher!=='AES-256-GCM'||typeof e.salt!=='string'||e.salt.length!==24||typeof e.iv!=='string'||e.iv.length!==16||typeof e.data!=='string'||e.data.length>24000000) throw Error('Invalid or unsupported backup');
  const salt=bytes(e.salt),iv=bytes(e.iv),data=bytes(e.data);
  if(salt.length!==16||iv.length!==12||data.length<16)throw Error('Invalid backup');
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:AAD,tagLength:128},await key(pass,salt),data);
  return validate(JSON.parse(dec.decode(plain)));
}
