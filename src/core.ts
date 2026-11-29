export type Event = {id:string;title:string;start:string;end?:string;allDay?:boolean};
export type Reminder = {id:string;title:string;due?:string;completed:boolean};
export type Sync = {version:1;events:Event[];reminders:Reminder[];syncedAt:string};
const date=(v:unknown):v is string=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(v)&&Number.isFinite(Date.parse(v));
export function validateSync(raw:unknown):Sync {
 const x=raw as Record<string,unknown>;
 if(!x||x.version!==1||!Array.isArray(x.events)||!Array.isArray(x.reminders)||x.events.length>2000||x.reminders.length>2000)throw Error('Expected version 1 with events and reminders arrays (maximum 2,000 each).');
 const base=(v:any)=>v&&typeof v.id==='string'&&v.id.length>0&&v.id.length<300&&typeof v.title==='string'&&v.title.length>0&&v.title.length<=1000;
 const events=x.events.map((v:any)=>{if(!base(v)||!date(v.start)||(v.end!==undefined&&(!date(v.end)||Date.parse(v.end)<Date.parse(v.start)))||(v.allDay!==undefined&&typeof v.allDay!=='boolean'))throw Error('Invalid calendar event. Use ISO 8601 dates with a timezone.');return {id:v.id,title:v.title,start:v.start,...(v.end?{end:v.end}:{}),allDay:!!v.allDay}});
 const reminders=x.reminders.map((v:any)=>{if(!base(v)||typeof v.completed!=='boolean'||(v.due!==undefined&&!date(v.due)))throw Error('Invalid reminder. Include a boolean completed field.');return {id:v.id,title:v.title,completed:v.completed,...(v.due?{due:v.due}:{})}});
 if(new Set(events.map(v=>v.id)).size!==events.length||new Set(reminders.map(v=>v.id)).size!==reminders.length)throw Error('IDs must be unique within each array.');
 return {version:1,events,reminders,syncedAt:new Date().toISOString()};
}
export function parseImport(text:string){if(text.length>1000000)throw Error('Import exceeds 1 MB.');return validateSync(JSON.parse(text))}
export function isNight(now:Date,start:string,end:string){const m=now.getHours()*60+now.getMinutes();const toM=(s:string)=>{const [h,m]=s.split(':').map(Number);return h*60+m};const a=toM(start),b=toM(end);return a===b|| (a<b?m>=a&&m<b:m>=a||m<b)}
export const clamp=(n:number,min:number,max:number)=>Math.min(max,Math.max(min,n));
export async function db<T>(key:string,value?:T):Promise<T|undefined>{return new Promise((resolve,reject)=>{const req=indexedDB.open('night',1);req.onupgradeneeded=()=>req.result.createObjectStore('data');req.onerror=()=>reject(req.error);req.onsuccess=()=>{const d=req.result;const tx=d.transaction('data',value===undefined?'readonly':'readwrite');const r=value===undefined?tx.objectStore('data').get(key):tx.objectStore('data').put(value,key);tx.oncomplete=()=>{resolve(value===undefined?r.result:value);d.close()};tx.onerror=()=>{reject(tx.error);d.close()}}})}
