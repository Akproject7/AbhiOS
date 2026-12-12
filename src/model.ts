export type Duty='day'|'night'|'overtime'|'off'|'unspecified';
export type DayMode='normal'|'minimum'|'recovery';
export type Task={id:string;title:string;date:string;done:boolean;minutes?:number;previousDates?:string[]};
export type DayPlan={date:string;duty:Duty;mode:DayMode;commitment:number;rest:number;buffer:number};
export type Idea={id:string;text:string;plan?:{outcome:string;strategy:string;milestone:string;actionId:string}};
export type JournalEntry={id:string;date:string;createdAt:string;mood:'unspecified'|'calm'|'happy'|'tired'|'difficult'|'mixed';note:string;wentWell:string;lesson:string;nextStep:string};
export type State={version:4;tasks:Task[];plans:DayPlan[];ideas:Idea[];journal:JournalEntry[]};
export const empty=():State=>({version:4,tasks:[],plans:[],ideas:[],journal:[]});
export function localDay(d=new Date()):string{return [String(d.getFullYear()).padStart(4,'0'),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
export function validDay(s:unknown):s is string{if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s)||s<'1900-01-01'||s>'9999-12-31')return false;const d=new Date(s+'T00:00:00Z');return Number.isFinite(d.valueOf())&&d.toISOString().slice(0,10)===s;}
const minutes=(x:unknown):x is number=>typeof x==='number'&&Number.isInteger(x)&&x>=0&&x<=1440;
export function validate(x:unknown):State{
 if(!x||typeof x!=='object')throw Error('Invalid vault data');
 const v=x as {version:number;tasks:Task[];plans?:DayPlan[];ideas?:Idea[];journal?:JournalEntry[]};
 if(![1,2,3,4].includes(v.version)||!Array.isArray(v.tasks)||v.tasks.length>20000||(v.version>=2&&!Array.isArray(v.plans))||(v.version>=3&&!Array.isArray(v.ideas))||(v.version===4&&!Array.isArray(v.journal)))throw Error('Unsupported vault data');
 const ids=new Set<string>();const tasks:Task[]=[];
 for(const t of v.tasks){
  if(!t||typeof t.id!=='string'||!/^[0-9a-f-]{36}$/.test(t.id)||ids.has(t.id)||typeof t.title!=='string'||!t.title.trim()||t.title.length>500||!validDay(t.date)||typeof t.done!=='boolean')throw Error('Invalid action');
  if(t.minutes!==undefined&&!minutes(t.minutes))throw Error('Invalid duration');
  if(t.previousDates!==undefined&&(!Array.isArray(t.previousDates)||t.previousDates.length>1000||!t.previousDates.every(validDay)))throw Error('Invalid action history');
  ids.add(t.id);tasks.push({id:t.id,title:t.title,date:t.date,done:t.done,...(t.minutes!==undefined?{minutes:t.minutes}:{}),...(t.previousDates?{previousDates:[...t.previousDates]}:{})});
 }
 const plans:DayPlan[]=[];const dates=new Set<string>();const source=v.version===1?[]:v.plans!;
 if(source.length>20000)throw Error('Too many day plans');
 for(const p of source){if(!p||!validDay(p.date)||dates.has(p.date)||!['day','night','overtime','off','unspecified'].includes(p.duty)||!['normal','minimum','recovery'].includes(p.mode)||![p.commitment,p.rest,p.buffer].every(minutes))throw Error('Invalid day plan');dates.add(p.date);plans.push({date:p.date,duty:p.duty,mode:p.mode,commitment:p.commitment,rest:p.rest,buffer:p.buffer});}
 const ideas:Idea[]=[];const ideaIds=new Set<string>();const actionIds=new Set<string>();const rawIdeas=v.version>=3?v.ideas!:[];
 if(rawIdeas.length>10000)throw Error('Too many ideas');
 for(const i of rawIdeas){if(!i||typeof i.id!=='string'||!/^[0-9a-f-]{36}$/.test(i.id)||ideaIds.has(i.id)||typeof i.text!=='string'||!i.text.trim()||i.text.length>2000)throw Error('Invalid captured idea');ideaIds.add(i.id);if(i.plan!==undefined){const p=i.plan;if(!p||![p.outcome,p.strategy,p.milestone].every(x=>typeof x==='string'&&!!x.trim()&&x.length<=1000)||typeof p.actionId!=='string'||!ids.has(p.actionId)||actionIds.has(p.actionId))throw Error('Invalid growth plan');actionIds.add(p.actionId);ideas.push({id:i.id,text:i.text,plan:{outcome:p.outcome,strategy:p.strategy,milestone:p.milestone,actionId:p.actionId}});}else ideas.push({id:i.id,text:i.text});}
 const journal:JournalEntry[]=[];const journalIds=new Set<string>();const entries=v.version===4?v.journal!:[];
 if(entries.length>20000)throw Error('Too many journal entries');
 for(const j of entries){if(!j||typeof j.id!=='string'||!/^[0-9a-f-]{36}$/.test(j.id)||journalIds.has(j.id)||!validDay(j.date)||typeof j.createdAt!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(j.createdAt)||!Number.isFinite(Date.parse(j.createdAt))||!['unspecified','calm','happy','tired','difficult','mixed'].includes(j.mood)||![j.note,j.wentWell,j.lesson,j.nextStep].every(t=>typeof t==='string'&&t.length<=4000)||![j.note,j.wentWell,j.lesson,j.nextStep].some(t=>t.trim())&&j.mood==='unspecified')throw Error('Invalid journal entry');journalIds.add(j.id);journal.push({id:j.id,date:j.date,createdAt:j.createdAt,mood:j.mood,note:j.note,wentWell:j.wentWell,lesson:j.lesson,nextStep:j.nextStep});}
 return {version:4,tasks,plans,ideas,journal};
}
export function addTask(s:State,title:string,date:string,duration?:number):State{return validate({...s,tasks:[...s.tasks,{id:crypto.randomUUID(),title:title.trim(),date,done:false,...(duration===undefined?{}:{minutes:duration})}]});}
export function toggle(s:State,id:string):State{return {...s,tasks:s.tasks.map(t=>t.id===id?{...t,done:!t.done}:t)};}
export function setPlan(s:State,p:DayPlan):State{return validate({...s,plans:[...s.plans.filter(x=>x.date!==p.date),p]});}
export function reschedule(s:State,id:string,date:string):State{if(!validDay(date))throw Error('Invalid date');const task=s.tasks.find(t=>t.id===id);if(!task||task.done)throw Error('Only unfinished actions can be moved');if(task.date===date)return s;return validate({...s,tasks:s.tasks.map(t=>t.id===id?{...t,date,previousDates:[...(t.previousDates??[]),t.date]}:t)});}
export function monthDays(year:number,month:number):string[]{const count=new Date(year,month+1,0).getDate();return Array.from({length:count},(_,i)=>localDay(new Date(year,month,i+1)));}
