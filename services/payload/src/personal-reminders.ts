export type PersonalReminder = {id:string;title:string;at:string;recipients?:string[];done?:boolean;deliveredAt?:string};
export function validReminders(value:unknown): value is PersonalReminder[] | undefined {
  if(value===undefined)return true;
  return Array.isArray(value) && value.length<=200 && new Set(value.map(r=>r?.id)).size===value.length && value.every(r=>
    r && typeof r.id==='string' && /^[a-zA-Z0-9_-]{1,100}$/.test(r.id) &&
    typeof r.title==='string' && r.title.trim().length>0 && r.title.length<=180 &&
    typeof r.at==='string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(r.at) && Number.isFinite(Date.parse(r.at)) && new Date(r.at).toISOString()===r.at &&
    (r.recipients===undefined||(Array.isArray(r.recipients)&&r.recipients.length>0&&r.recipients.length<=20&&new Set(r.recipients).size===r.recipients.length&&r.recipients.every((id:unknown)=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(id)))) &&
    (r.done===undefined || typeof r.done==='boolean') &&
    (r.deliveredAt===undefined || (typeof r.deliveredAt==='string' && Number.isFinite(Date.parse(r.deliveredAt)))));
}
export function dueReminders(value:unknown,now=Date.now()):PersonalReminder[] {
  return validReminders(value) ? (value||[]).filter(r=>!r.done && Date.parse(r.at)<=now) : [];
}
export const reminderKey=(workspace:string,owner:string,r:PersonalReminder)=>'reminder:'+workspace+':'+owner+':'+r.id+':'+r.at;

export async function validReminderPeople(payload:any,workspace:string|number,reminders:PersonalReminder[],previous:PersonalReminder[]=[],req?:any){
  const changed=reminders.filter(r=>!r.done&&!previous.some(p=>p.id===r.id&&JSON.stringify(p.recipients)===JSON.stringify(r.recipients)));
  const ids=[...new Set(changed.flatMap(r=>r.recipients||[]))];if(!ids.length)return true;if(ids.length>1000)return false;
  const result=await payload.find({collection:'users',where:{and:[{workspace:{equals:workspace}},{id:{in:ids}},{disabled:{not_equals:true}},{deletedAt:{exists:false}}]},limit:1000,depth:0,overrideAccess:true,req});
  return ids.every(id=>result.docs.some((u:any)=>String(u.id)===id&&String(typeof u.workspace==='object'?u.workspace.id:u.workspace)===String(workspace)&&!u.disabled&&!u.deletedAt));
}
