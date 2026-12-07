import {matchReminderPeople,type ReminderDraft} from "@/lib/chatbot/reminder-command";
import type {PersonalReminder} from "../../services/payload/src/personal-reminders.ts";
import {installChatSwipe} from "./chat-swipe";
export type ReminderContext={list:()=>PersonalReminder[];save:(reminder:PersonalReminder)=>void;remove:(id:string)=>void;cloud:boolean;self:{id:string;name:string};members:()=>Promise<{id:string;name:string;avatarData?:string}[]>};
export function installChatReminders(host:HTMLElement,ctx:ReminderContext,onOpen:()=>void,onClose:()=>void) {
  const pane=document.createElement('section');pane.className='chat-reminders';pane.hidden=true;pane.setAttribute('aria-label','Recordatorios personales');
  host.querySelector('.chat-panel > form')!.before(pane);
  const back=()=>{pane.hidden=true;onClose();};installChatSwipe(pane,back);
  let editing:string|undefined;
  let people=[ctx.self],chosen=new Set([ctx.self.id]),unresolved:string[]=[],loading=false,generation=0;
  const localDate=(date:Date)=>new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,16);
  const makeButton=(label:string,run:()=>void,className='')=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.className=className;b.onclick=run;return b;};
  const draw=(title='',at='',notice='')=>{
    pane.replaceChildren();
    const heading=document.createElement('div');heading.className='chat-picker-heading';
    const name=document.createElement('strong');name.textContent=editing?'Reprogramar':'Recordatorios';
    const goBack=makeButton('←',back,'chat-back');goBack.setAttribute('aria-label','Volver a la conversación');heading.append(goBack,name);pane.append(heading);
    const content=document.createElement('div');content.className='chat-drawer-content';pane.append(content);
    const form=document.createElement('form');form.className='chat-reminder-form';
    form.innerHTML='<label>¿Qué necesitas recordar?<input name="title" required maxlength="180" placeholder="Ej. Revisar la propuesta" autocomplete="off"></label><div class="chat-time-shortcuts" role="group" aria-label="Cuándo recordar"></div><label>Fecha y hora<input name="at" type="datetime-local" required></label><small class="chat-reminder-zone"></small><p role="status"></p><button type="submit" class="chat-reminder-save">Crear recordatorio</button>';
    const titleField=form.elements.namedItem('title') as HTMLInputElement,timeField=form.elements.namedItem('at') as HTMLInputElement;
    const feedback=form.querySelector('p')!;feedback.textContent=notice;
    titleField.value=title;timeField.value=at||localDate(new Date(Math.ceil((Date.now()+3600000)/60000)*60000));timeField.min=localDate(new Date());
    form.querySelector('small')!.textContent=Intl.DateTimeFormat().resolvedOptions().timeZone.replaceAll('_',' ')+' · Aviso en la campana';
    const shortcuts=form.querySelector('.chat-time-shortcuts')!;
    const selectTime=(date:Date,pressed:HTMLButtonElement)=>{timeField.value=localDate(date);shortcuts.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===pressed)));};
    for(const [label,when] of [['En 10 min',()=>new Date(Math.ceil((Date.now()+600000)/60000)*60000)],['En 1 hora',()=>new Date(Math.ceil((Date.now()+3600000)/60000)*60000)],['Mañana',()=>{const date=new Date();date.setDate(date.getDate()+1);date.setHours(9,0,0,0);return date;}]] as const){const b=makeButton(label,()=>selectTime(when(),b));b.setAttribute('aria-pressed','false');shortcuts.append(b);}
    timeField.oninput=()=>shortcuts.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed','false'));
    form.querySelector('button[type=submit]')!.textContent=editing?'Guardar nueva fecha':'Crear recordatorio';
    const recipients=document.createElement('fieldset');recipients.className='chat-reminder-people';const legend=document.createElement('legend');legend.textContent='A quién notificar';recipients.append(legend);
    const recipientsStatus=document.createElement('small');recipientsStatus.textContent=loading?'Cargando equipo…':'Selecciona hasta 20 personas de tu equipo.';recipients.append(recipientsStatus);
    for(const person of people){const label=document.createElement('label'),check=document.createElement('input'),name=document.createElement('span');check.type='checkbox';check.checked=chosen.has(person.id);check.disabled=loading;name.textContent=person.id===ctx.self.id?'A mí':person.name;check.onchange=()=>{if(check.checked)chosen.add(person.id);else chosen.delete(person.id);};label.append(check,name);recipients.append(label);}
    for(const mention of unresolved){const label=document.createElement('label'),name=document.createElement('span'),select=document.createElement('select');name.textContent='¿Quién es @'+mention+'?';select.required=true;const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent='Elige una persona';select.append(placeholder);for(const person of people){const option=document.createElement('option');option.value=person.id;option.textContent=person.name;select.append(option);}const skip=document.createElement('option');skip.value='__skip';skip.textContent='No notificar a esta mención';select.append(skip);select.onchange=()=>{if(!select.value)return;unresolved=unresolved.filter(m=>m!==mention);if(select.value!=='__skip')chosen.add(select.value);draw(titleField.value,timeField.value);};label.append(name,select);recipients.append(label);}
    const submit=form.querySelector<HTMLButtonElement>('button[type=submit]')!;submit.before(recipients);submit.disabled=loading;
    form.onsubmit=event=>{
      event.preventDefault();const date=new Date(timeField.value);
      if(!titleField.value.trim()||!Number.isFinite(date.getTime())||date.getTime()<=Date.now()){feedback.textContent='Elige un título y una fecha futura.';return;}
      if(loading||unresolved.length){feedback.textContent='Resuelve las menciones antes de guardar.';return;}
      if(!chosen.size||chosen.size>20){feedback.textContent='Selecciona entre 1 y 20 personas.';return;}
      if(!editing&&ctx.list().length>=200){feedback.textContent='Elimina un recordatorio antes de agregar otro. Límite: 200.';return;}
      try{ctx.save({id:editing||crypto.randomUUID(),title:titleField.value.trim(),at:date.toISOString(),recipients:[...chosen]});editing=undefined;chosen=new Set([ctx.self.id]);draw('','','Listo. Te avisaremos a la hora elegida.');}catch{feedback.textContent='No se pudo guardar. Revisa tus permisos e inténtalo otra vez.';}
    };content.append(form);
    const rows=ctx.list().slice().sort((a,b)=>Number(!!a.done)-Number(!!b.done)||a.at.localeCompare(b.at));
    if(rows.length){const heading=document.createElement('h4');heading.textContent='Tus recordatorios';content.append(heading);}
    const list=document.createElement('div');list.className='chat-reminder-list';list.setAttribute('aria-label','Recordatorios guardados');content.append(list);
    for(const row of rows){
      const card=document.createElement('article');card.className='chat-reminder-row';card.classList.toggle('is-done',!!row.done);
      const label=document.createElement('strong');label.textContent=row.title;const time=document.createElement('small');time.textContent=new Intl.DateTimeFormat('es-CL',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}).format(new Date(row.at))+(row.done?' · Completado':Date.parse(row.at)<=Date.now()?' · Vencido':'');card.append(label,time);const recipients=document.createElement('small');recipients.textContent=(row.recipients||[ctx.self.id]).map(id=>id===ctx.self.id?'Tú':people.find(p=>p.id===id)?.name||'Integrante').join(' · ');card.append(recipients);
      const actions=document.createElement('div');actions.className='chat-reminder-actions';
      if(!row.done){actions.append(makeButton('Completar',()=>{ctx.save({...row,done:true});draw();}),makeButton('Cambiar fecha',()=>{editing=row.id;chosen=new Set(row.recipients||[ctx.self.id]);draw(row.title,localDate(new Date(Math.max(Date.now()+3600000,Date.parse(row.at)))));pane.querySelector<HTMLInputElement>("input[name=at]")?.focus();}));}
      actions.append(makeButton('Eliminar',()=>{if(confirm('¿Eliminar este recordatorio?')){ctx.remove(row.id);draw();}}));card.append(actions);list.append(card);
    }
    const info=document.createElement('details');info.className='chat-reminder-info';const summary=document.createElement('summary');summary.textContent='Cómo recibir los avisos';info.append(summary);
    const note=document.createElement('p');note.textContent=ctx.cloud?'Recibirás el aviso en tu campana. Los avisos del navegador requieren que Orbital esté abierto.':'En la demo se guardan en este dispositivo. Avisan mientras Orbital está abierto; al volver verás los vencidos.';info.append(note);
    if('Notification' in window){const permission=makeButton(Notification.permission==='granted'?'Avisos del navegador activados':Notification.permission==='denied'?'Avisos bloqueados en el navegador':'Activar avisos del navegador',async()=>{try{await Notification.requestPermission();draw(titleField.value,timeField.value);}catch{feedback.textContent='La campana seguirá mostrando tus avisos.';}},'chat-notification-permission');permission.disabled=Notification.permission!=='default';info.append(permission);}content.append(info);
  };
  return {hide:()=>{pane.hidden=true;generation++;},open:(title='',at='',draft?:ReminderDraft)=>{
    editing=undefined;chosen=new Set(draft?.includeSelf===false?[]:[ctx.self.id]);unresolved=[];loading=true;const request=++generation;onOpen();pane.hidden=false;draw(title,at,draft?.issue||'');pane.querySelector<HTMLInputElement>('input[name=title]')!.focus();
    void ctx.members().then(members=>{
      if(request!==generation)return;
      people=[ctx.self,...members.filter(p=>p.id!==ctx.self.id)];const selected=(draft?.people||[]).filter(p=>people.some(member=>member.id===p.id));selected.forEach(p=>chosen.add(p.id));const matches=matchReminderPeople((draft?.mentions||[]).filter(mention=>!selected.some(p=>p.mention===mention)),people);matches.ids.forEach(id=>chosen.add(id));unresolved=matches.unresolved;loading=false;
      const focused=document.activeElement instanceof HTMLInputElement&&pane.contains(document.activeElement)?document.activeElement.name:undefined;
      const currentTitle=pane.querySelector<HTMLInputElement>('input[name=title]')?.value||title,currentAt=pane.querySelector<HTMLInputElement>('input[name=at]')?.value||at;draw(currentTitle,currentAt,draft?.issue||'');if(focused&&!pane.hidden)pane.querySelector<HTMLInputElement>('input[name='+focused+']')?.focus();
    }).catch(()=>{if(request!==generation)return;loading=false;unresolved=draft?.mentions||[];draw(title,at,'No se pudo cargar el equipo. Vuelve a abrir Recordatorios para intentarlo otra vez.');});
  }};
}
