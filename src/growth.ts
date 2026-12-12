import {addTask,validate,type State,validDay} from './model.js';
export function captureIdea(s:State,text:string):State{
 const clean=text.trim();if(!clean||clean.length>2000)throw Error('Enter an idea of 1–2000 characters');
 if(s.ideas.some(i=>i.text===clean&&!i.plan))throw Error('This idea is already in your inbox');
 return validate({...s,ideas:[...s.ideas,{id:crypto.randomUUID(),text:clean}]});
}
export type GuidedPlan={outcome:string;strategy:string;milestone:string;action:string;date:string;minutes:number};
export function approvePlan(s:State,id:string,p:GuidedPlan):State{
 const idea=s.ideas.find(i=>i.id===id);if(!idea||idea.plan)throw Error('Choose an unplanned idea');
 if(![p.outcome,p.strategy,p.milestone].every(x=>typeof x==='string'&&!!x.trim()&&x.length<=1000)||typeof p.action!=='string'||!p.action.trim()||p.action.length>500||!validDay(p.date)||!Number.isInteger(p.minutes)||p.minutes<1||p.minutes>1440)throw Error('Complete the guided plan with a valid date and duration');
 const daily=s.plans.find(x=>x.date===p.date);if(daily&&daily.commitment+daily.rest+daily.buffer+s.tasks.filter(t=>t.date===p.date).reduce((a,t)=>a+(t.minutes??0),0)+p.minutes>1440)throw Error('Not enough planned time on this date. Choose another date or a smaller action.');
 const next=addTask(s,p.action,p.date,p.minutes),actionId=next.tasks[next.tasks.length-1].id;
 return validate({...next,ideas:next.ideas.map(i=>i.id===id?{...i,plan:{outcome:p.outcome.trim(),strategy:p.strategy.trim(),milestone:p.milestone.trim(),actionId}}:i)});
}
