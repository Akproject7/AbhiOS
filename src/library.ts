import {addTask,validate,validDay,type State,type Knowledge} from './model.js';
export type KnowledgeDraft=Omit<Knowledge,'id'|'actionIds'>;
export function addKnowledge(s:State,d:KnowledgeDraft):State{
 const k={kind:d.kind,title:d.title.trim(),source:d.source.trim(),topic:d.topic.trim(),lesson:d.lesson.trim(),practice:d.practice.trim()};
 if(s.library.some(x=>x.kind===k.kind&&x.title===k.title&&x.source===k.source&&x.lesson===k.lesson))throw Error('This knowledge entry is already saved');
 return validate({...s,library:[...s.library,{...k,id:crypto.randomUUID(),actionIds:[]}]});
}
export function searchKnowledge(s:State,query:string,kind:string='all'){const q=query.trim().toLocaleLowerCase();return s.library.filter(k=>(kind==='all'||k.kind===kind)&&[k.title,k.topic,k.source,k.lesson,k.practice].some(t=>t.toLocaleLowerCase().includes(q)));}
export function applyKnowledge(s:State,id:string,date:string,minutes:number):State{
 const k=s.library.find(x=>x.id===id);if(!k||!k.practice.trim()||!validDay(date)||!Number.isInteger(minutes)||minutes<1||minutes>1440)throw Error('Choose a saved practice, date and valid duration');
 if(k.actionIds.some(a=>s.tasks.some(t=>t.id===a&&t.date===date)))throw Error('This practice is already scheduled for that date');
 const plan=s.plans.find(x=>x.date===date);if(plan&&plan.commitment+plan.rest+plan.buffer+s.tasks.filter(t=>t.date===date).reduce((a,t)=>a+(t.minutes??0),0)+minutes>1440)throw Error('Not enough planned time. Choose another date or a smaller duration.');
 const next=addTask(s,k.practice,date,minutes),actionId=next.tasks[next.tasks.length-1].id;
 return validate({...next,library:next.library.map(x=>x.id===id?{...x,actionIds:[...x.actionIds,actionId]}:x)});
}
