import {validate,validDay,type State,type JournalEntry} from './model.js';
export type Reflection=Pick<JournalEntry,'date'|'mood'|'note'|'wentWell'|'lesson'|'nextStep'>;
export function addReflection(s:State,entry:Reflection):State{
 if(!validDay(entry.date))throw Error('Choose a valid journal date');
 const clean={date:entry.date,mood:entry.mood,note:entry.note.trim(),wentWell:entry.wentWell.trim(),lesson:entry.lesson.trim(),nextStep:entry.nextStep.trim()};
 if(s.journal.some(j=>j.date===clean.date&&j.mood===clean.mood&&j.note===clean.note&&j.wentWell===clean.wentWell&&j.lesson===clean.lesson&&j.nextStep===clean.nextStep))throw Error('This reflection is already saved for that date');
 return validate({...s,journal:[...s.journal,{...clean,id:crypto.randomUUID(),createdAt:new Date().toISOString()}]});
}
export function reflectionsFor(s:State,date:string){if(!validDay(date))throw Error('Invalid date');return s.journal.filter(j=>j.date===date).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));}
