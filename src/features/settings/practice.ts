import {escape} from '@/components/ui/html';
type API=(path:string,init?:RequestInit)=>Promise<any>;
export async function installPracticeSettings(root:HTMLElement,api:API){
 const data=await api('reservations');const settings=data.settings;
 const weekdays=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
 const timeField=(day:number,index:number,part:string,value:string)=>`<label><span class="sr-only">${part==='start'?'Inicio':'Término'} del bloque ${index+1}, ${weekdays[day]}</span><input type="time" name="period-${day}-${index}-${part}" value="${escape(value)}"/></label>`;
 const periodRow = (day:number, i:number, start:string, end:string) =>
   `<div class="practice-period" data-period="${day}">${timeField(day,i,'start',start)}<span aria-hidden="true">—</span>${timeField(day,i,'end',end)}${i ? '<button class="text-button" type="button" data-remove-period aria-label="Quitar bloque">×</button>' : ''}</div>`;
 const periods = (day:number) => {
   const rows = settings.schedule.filter((p:any)=>p.weekday===day);
   return (rows.length ? rows : [{start:'09:00',end:'18:00'}])
     .map((p:any,i:number)=>periodRow(day,i,p.start,p.end)).join('');
 };
 root.innerHTML=`<form id="practice-settings-form"><div class="practice-settings-layout"><section class="widget"><h2>Horario de atención</h2><p class="widget-description">Define los días y las horas en que pueden reservar contigo.</p><div class="practice-week">${[1,2,3,4,5,6,0].map(day=>`<fieldset class="practice-day"><legend class="sr-only">${weekdays[day]}</legend><label class="practice-day-label"><input type="checkbox" name="day-${day}" ${settings.schedule.some((p:any)=>p.weekday===day)?'checked':''}/>${weekdays[day]}</label><div class="practice-periods" data-periods="${day}">${periods(day)}</div><button class="text-button" type="button" data-add-period="${day}" aria-label="Añadir bloque el ${weekdays[day]}">+</button></fieldset>`).join('')}</div><p class="widget-source">Zona horaria: ${escape(settings.timezone)}.</p><a class="text-button" href="/app/agendamiento/configuracion">Configurar pausas y días libres</a></section><div class="practice-settings-aside"><section class="widget"><h2>Reservas de pacientes</h2><label>Hasta cuántos días hacia adelante pueden reservar<input type="number" name="horizonDays" min="1" max="730" value="${settings.horizonDays}" required/></label><label>Anticipación mínima para reservar (minutos)<input type="number" name="advanceMinutes" min="0" max="525600" value="${settings.advanceMinutes}" required/></label><a class="text-button" href="/app/agendamiento/reservas-publicas">Configurar mi página de reservas</a></section><section class="widget"><h2>Confirmación de reservas</h2><label class="inline-check"><input type="checkbox" name="allowPayLater" ${settings.allowPayLater?'checked':''}/>Permitir confirmar sin pago previo</label><p class="widget-description">Los pagos sólo se registran cuando existe una fuente de pago conectada y verificada.</p></section><section class="widget"><h2>Servicios que ofreces</h2><p class="widget-description">${data.catalog.filter((r:any)=>r.kind==='service'&&r.active).length} servicios activos.</p><a class="text-button" href="/app/agendamiento/servicios">Editar servicios, duración y precios</a></section></div></div><div class="practice-save"><p role="status" id="practice-settings-status"></p><button class="button primary" type="submit">Guardar cambios</button></div></form>`;
 const form=root.querySelector<HTMLFormElement>('form')!;
 const status = form.querySelector<HTMLElement>('#practice-settings-status')!;
 const save = form.querySelector<HTMLButtonElement>('[type=submit]')!;
 let revision = 0;
 function syncDays() {
   form.querySelectorAll<HTMLButtonElement>('[data-add-period]').forEach(add => {
     const day = Number(add.dataset.addPeriod);
     const active = form.querySelector<HTMLInputElement>(`[name="day-${day}"]`)!.checked;
     const blocks = form.querySelectorAll<HTMLElement>(`[data-period="${day}"]`);
     add.disabled = !active || blocks.length >= 4;
     blocks.forEach((block, index) => {
       block.querySelectorAll('input').forEach((field, j) => {
         field.disabled = !active;
         field.name = `period-${day}-${index}-${j ? 'end' : 'start'}`;
         field.previousElementSibling!.textContent = `${j ? 'Término' : 'Inicio'} del bloque ${index+1}, ${weekdays[day]}`;
       });
       const remove = block.querySelector('button');
       if (remove) {
         remove.disabled = !active;
         remove.setAttribute('aria-label', `Quitar bloque ${index+1} del ${weekdays[day]}`);
       }
     });
   });
 }
 syncDays();
 function dirty() {
   revision++;
   status.dataset.state = 'dirty';
   status.textContent = 'Cambios sin guardar';
   form.querySelectorAll('[aria-invalid]').forEach(field=>field.removeAttribute('aria-invalid'));
 }
 form.addEventListener('input', dirty);
 form.addEventListener('change', event => {
   if ((event.target as HTMLInputElement).name.startsWith('day-')) syncDays();
 });
 form.addEventListener('click', event => {
   const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-add-period],[data-remove-period]');
   if (!button) return;
   const group = button.closest('fieldset')!;
   const host = group.querySelector<HTMLElement>('[data-periods]')!;
   const day = Number(host.dataset.periods);
   if (button.hasAttribute('data-remove-period')) {
     button.closest('[data-period]')!.remove();
     syncDays();
     group.querySelector<HTMLButtonElement>('[data-add-period]')!.focus();
   } else {
     host.insertAdjacentHTML('beforeend',periodRow(day,host.children.length,'',''));
     syncDays();
     host.lastElementChild!.querySelector('input')!.focus();
   }
   dirty();
 });
 form.addEventListener('submit',async event=>{
   event.preventDefault();
   if (save.disabled) return;
   const submitted = revision;
   save.disabled = true;
   try {
     const fields = new FormData(form);
     const schedule: {weekday:number,start:string,end:string}[] = [];
     for (const day of [1,2,3,4,5,6,0]) {
       if (!fields.has('day-'+day)) continue;
       for (const period of form.querySelectorAll<HTMLElement>(`[data-period="${day}"]`)) {
         const [from,to] = period.querySelectorAll('input');
         const start = from.value, end = to.value;
         const issue = !start || !end ? 'Completa las dos horas del bloque.'
           : start >= end ? 'La hora de término debe ser posterior al inicio.'
           : schedule.some(row=>row.weekday===day && start<row.end && end>row.start)
             ? 'Este horario coincide con otro bloque.' : '';
         if (issue) {
           const field = !start || (end && start < end) ? from : to;
           field.setAttribute('aria-invalid','true');
           field.focus();
           field.setCustomValidity(weekdays[day] + ' · ' + issue);
           field.reportValidity();
           field.setCustomValidity('');
           throw Error(weekdays[day] + ' · ' + issue);
         }
         schedule.push({weekday:day,start,end});
       }
     }
     status.dataset.state = 'saving';
     status.textContent = 'Guardando…';
 const value={...settings,schedule,horizonDays:Number(fields.get('horizonDays')),advanceMinutes:Number(fields.get('advanceMinutes')),allowPayLater:fields.has('allowPayLater')};
 const result=await api('reservations',{method:'POST',body:JSON.stringify({action:'save-settings',version:settings.version,value})});Object.assign(settings,value,{version:result.settings.version});if (submitted === revision) {
       status.dataset.state = 'saved';
       status.textContent = 'Horario y preferencias guardados.';
     }
 } catch(error) {
     status.dataset.state = 'error';
     status.textContent = (error as Error).message;
   } finally { save.disabled = false; }
 });
}
