export type Task = { id: string; title: string; date: string; done: boolean };
export type State = { version: 1; tasks: Task[] };
export const empty = (): State => ({version:1,tasks:[]});
export function localDay(d = new Date()): string {
  return `${String(d.getFullYear()).padStart(4,'0')}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
export function validDay(s: unknown): s is string {
  if(typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s) || s < '1900-01-01' || s > '9999-12-31') return false;
  const d=new Date(s+'T00:00:00Z'); return Number.isFinite(d.valueOf()) && d.toISOString().slice(0,10)===s;
}
export function validate(x: unknown): State {
  if(!x || typeof x!=='object') throw Error('Invalid vault data');
  const v=x as State;
  if(v.version!==1 || !Array.isArray(v.tasks) || v.tasks.length>20000) throw Error('Unsupported vault data');
  const ids=new Set<string>();
  for(const t of v.tasks){
    if(!t || typeof t.id!=='string' || !/^[0-9a-f-]{36}$/.test(t.id) || ids.has(t.id) || typeof t.title!=='string' || !t.title.trim() || t.title.length>500 || !validDay(t.date) || typeof t.done!=='boolean') throw Error('Invalid action');
    ids.add(t.id);
  }
  return {version:1,tasks:v.tasks.map(({id,title,date,done})=>({id,title,date,done}))};
}
export function addTask(s:State,title:string,date:string):State {
  return validate({...s,tasks:[...s.tasks,{id:crypto.randomUUID(),title:title.trim(),date,done:false}]});
}
export function toggle(s:State,id:string):State {return {...s,tasks:s.tasks.map(t=>t.id===id?{...t,done:!t.done}:t)};}
export function monthDays(year:number,month:number):string[]{
  const count=new Date(year,month+1,0).getDate();
  return Array.from({length:count},(_,i)=>localDay(new Date(year,month,i+1)));
}
