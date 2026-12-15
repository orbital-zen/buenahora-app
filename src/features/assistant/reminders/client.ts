import {parseReminderCommand,matchReminderPeople} from '@/features/assistant/reminders/command';
import {calendarInstant} from '@/features/appointments/calendar/model';
const escape=(v:unknown)=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
/** Deterministic reminder preparation; no provider call or write before exact review. */
export async function prepareReminderCommand(text:string,timezone:string):Promise<boolean>{
 const draft=parseReminderCommand(text);if(!draft)return false;
 const api=async(path:string,init:RequestInit={})=>{const r=await fetch('/api/saas/'+path,{...init,headers:{'Content-Type':'application/json',...init.headers}});const b=await r.json();if(!r.ok)throw Error(b.error||'No pudimos consultar los recordatorios.');return b;};
 const dialog=document.querySelector<HTMLDialogElement>('#detail-dialog')!;const content=document.querySelector<HTMLElement>('#detail-content')!;
 document.querySelector('#detail-title')!.textContent='Preparar recordatorio';content.textContent='Consultando destinatarios…';if(!dialog.open)dialog.showModal();
 try{const [{user},directory]=await Promise.all([api('profile'),api('team?directory=notifications')]);const matched=matchReminderPeople(draft.mentions,directory.docs);const recipients=new Set([...matched.ids,...(draft.includeSelf?[String(user.id)]:[])]);
 const parts=draft.at?new Intl.DateTimeFormat('sv-SE',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(draft.at)).replace(' ','T'):'';
 content.innerHTML=`<form class="booking-form" id="assistant-reminder-form"><label>Qué necesitas recordar<input name="title" value="${escape(draft.title)}" required maxlength="180"/></label><label>Fecha y hora (${escape(timezone)})<input type="datetime-local" name="at" value="${escape(parts)}" required/></label><fieldset><legend>Destinatarios</legend>${directory.docs.map((p:any)=>`<label><input type="checkbox" name="recipient" value="${escape(p.id)}" ${recipients.has(String(p.id))?'checked':''}/> ${escape(p.name)}</label>`).join('')}</fieldset><p data-review role="status"></p><button class="button primary">Revisar recordatorio</button></form>`;
 const f=content.querySelector<HTMLFormElement>('form')!;let review='',id=crypto.randomUUID();
 f.addEventListener('submit',async event=>{event.preventDefault();const button=f.querySelector<HTMLButtonElement>('button')!;const status=f.querySelector<HTMLElement>('[data-review]')!;button.disabled=true;
 try{const data=new FormData(f),[day,time]=String(data.get('at')).split('T');const at=calendarInstant(day,time,timezone);const title=String(data.get('title')).trim();const selected=data.getAll('recipient').map(String);if(!title||!selected.length||+at<=Date.now())throw Error('Revisa el título, fecha futura y destinatarios.');const reminder={id,title,at:new Date(at).toISOString(),recipients:selected};const exact=JSON.stringify(reminder);if(review!==exact){review=exact;status.textContent=`Se creará «${title}» para ${new Date(reminder.at).toLocaleString('es-CL',{timeZone:timezone})}, ${selected.length} destinatario(s).`;button.textContent='Confirmar recordatorio';return;}
 const docs=await api('documents');const previous=docs.docs.find((d:any)=>d.key==='focus:'+user.id)?.value||{};await api('documents',{method:'PUT',body:JSON.stringify({key:'focus:'+user.id,value:{...previous,reminders:[...(previous.reminders||[]).filter((r:any)=>r.id!==id),reminder]}})});content.innerHTML='<p role="status">Recordatorio guardado.</p><a class="text-button" href="/app/recordatorios">Ver recordatorios</a>';
 }catch(error){status.textContent=(error as Error).message;}finally{button.disabled=false;}});
 }catch(error){content.textContent=(error as Error).message;}
 return true;
}
