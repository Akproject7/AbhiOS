import {validDay,validate,type State} from './model.js';
import {shiftDay} from './chronos.js';
export function weeklyReview(s:State,end:string){
 if(!validDay(end))throw Error('Choose a valid review date');
 let start:string;try{start=shiftDay(end,-6);}catch{start='1900-01-01';}
 const within=(d:string)=>d>=start&&d<=end;
 const tasks=s.tasks.filter(t=>within(t.date)),plans=s.plans.filter(p=>within(p.date)),journal=s.journal.filter(j=>within(j.date)),money=s.money.filter(m=>within(m.date));
 const completed=tasks.filter(t=>t.done).length;
 const days=Array.from(new Set(journal.map(j=>j.date))).length;
 const estimated=tasks.filter(t=>t.minutes!==undefined);
 const overloaded=plans.filter(p=>p.commitment+p.rest+p.buffer+tasks.filter(t=>t.date===p.date).reduce((a,t)=>a+(t.minutes??0),0)>1440).length;
 const income=money.filter(m=>m.kind==='income').reduce((a,m)=>a+m.paise,0),expense=money.filter(m=>m.kind==='expense').reduce((a,m)=>a+m.paise,0);
 return {start,end,scheduled:tasks.length,completed,pending:tasks.length-completed,daysPlanned:plans.length,reflectionDays:days,overloaded,estimatedActions:estimated.length,estimatedMinutes:estimated.reduce((a,t)=>a+(t.minutes??0),0),income,expense};
}
const sections=['tasks','plans','ideas','journal','library','money','belongings','responsibilities'] as const;
export function compareSnapshots(local:State,other:State){
 const a=validate(local),b=validate(other);
 const differences=sections.map(section=>{const x=new Map(a[section].map(r=>['id' in r?r.id:r.date,JSON.stringify(r)])),y=new Map(b[section].map(r=>['id' in r?r.id:r.date,JSON.stringify(r)]));let localOnly=0,backupOnly=0,changed=0;for(const [id,value] of x){if(!y.has(id))localOnly++;else if(y.get(id)!==value)changed++;}for(const id of y.keys())if(!x.has(id))backupOnly++;return {section,localOnly,backupOnly,changed};});
 return {identical:differences.every(d=>!d.localOnly&&!d.backupOnly&&!d.changed),differences};
}
