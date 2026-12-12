import {validDay,type State} from './model.js';
export type Duty='day'|'night'|'overtime'|'off'|'unspecified';
export type DayMode='normal'|'minimum'|'recovery';
export function shiftDay(day:string,offset:number):string {
 if(!validDay(day)||!Number.isSafeInteger(offset)||Math.abs(offset)>36600)throw Error('Invalid calendar date or offset');
 const d=new Date(day+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+offset);
 const next=d.toISOString().slice(0,10);if(!validDay(next))throw Error('Calendar boundary');return next;
}
export function weekDays(day:string):string[]{
 if(!validDay(day))throw Error('Invalid date');
 const weekday=(new Date(day+'T00:00:00Z').getUTCDay()+6)%7;
 return Array.from({length:7},(_,i)=>{try{return shiftDay(day,i-weekday);}catch{return '';}}).filter(Boolean);
}
export function agenda(s:State,day:string){
 if(!validDay(day))throw Error('Invalid date');
 const tasks=s.tasks.filter(t=>t.date===day);return {day,tasks,completed:tasks.filter(t=>t.done).length,pending:tasks.filter(t=>!t.done).length};
}
// User supplies actual commitments and desired rest. No assumed duty length.
export function timeBudget(commitmentMinutes:number,restMinutes:number,bufferMinutes:number,plannedMinutes:number){
 const values=[commitmentMinutes,restMinutes,bufferMinutes,plannedMinutes];
 if(values.some(v=>!Number.isInteger(v)||v<0||v>1440))throw Error('Invalid minute budget');
 const available=Math.max(0,1440-commitmentMinutes-restMinutes-bufferMinutes);
 return {available,remaining:Math.max(0,available-plannedMinutes),overbooked:Math.max(0,commitmentMinutes+restMinutes+bufferMinutes+plannedMinutes-1440)};
}
