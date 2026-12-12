import {validDay,type State,type Task} from './model.js';
export type Energy='low'|'steady'|'high';
export function guidance(s:State,date:string,freeMinutes:number,energy:Energy){
 if(!validDay(date)||!Number.isInteger(freeMinutes)||freeMinutes<0||freeMinutes>1440||!['low','steady','high'].includes(energy))throw Error('Enter a valid time window and energy level');
 const plan=s.plans.find(p=>p.date===date),mode=plan?.mode??'normal',today=s.tasks.filter(t=>t.date===date),pending=today.filter(t=>!t.done),overdue=s.tasks.filter(t=>!t.done&&t.date<date);
 const personal=plan?Math.max(0,1440-plan.commitment-plan.rest-plan.buffer):null;
 const completed=today.filter(t=>t.done).reduce((a,t)=>a+(t.minutes??0),0);
 const cap=Math.min(freeMinutes,personal===null?freeMinutes:Math.max(0,personal-completed),mode==='recovery'?10:mode==='minimum'||energy==='low'?15:1440);
 const overloaded=personal!==null&&(plan!.commitment+plan!.rest+plan!.buffer>1440||today.reduce((a,t)=>a+(t.minutes??0),0)>personal);
 const candidates:Task[]=overloaded?[]:pending.filter(t=>t.minutes!==undefined&&t.minutes>0&&t.minutes<=cap).sort((a,b)=>a.minutes!-b.minutes!||a.id.localeCompare(b.id)).slice(0,3);
 const message=overloaded?'Your day is overbooked. Review commitments before adding work.':mode==='recovery'?'Rest is a valid choice. If useful, choose one small action.':mode==='minimum'||energy==='low'?'One manageable action is enough. You can also rest.':'Choose one action that fits your actual free time, or take a break.';
 return {mode,cap,candidates,overdue,unknown:pending.filter(t=>t.minutes===undefined).length,hasPlan:!!plan,overloaded,message};
}
export function recoveryText(trigger:string,response:string){const a=trigger.trim(),b=response.trim();if(!a||!b||a.length>500||b.length>500)throw Error('Enter a trigger and a small response (up to 500 characters each)');return 'If '+a+', then I will '+b+'.';}
