import {uiIcon} from '@/lib/saas/icons';
/** Calendar scoped to the priority form; the hidden field remains its submitted value. */
export function installPriorityCalendar(input:HTMLInputElement) {
  const initial=input.value;
  let month=new Date(initial+'T12:00:00');
  month.setDate(1);
  input.type='hidden';input.required=false;
  const field=document.createElement('div');field.className='priority-date-field';input.after(field);field.append(input);
  const trigger=document.createElement('button');trigger.type='button';trigger.className='priority-date-trigger';trigger.setAttribute('aria-haspopup','dialog');trigger.setAttribute('aria-expanded','false');
  const panel=document.createElement('div');panel.className='priority-calendar';panel.hidden=true;panel.role='dialog';panel.setAttribute('aria-label','Elegir vencimiento');panel.id='priority-calendar';trigger.setAttribute('aria-controls',panel.id);field.append(trigger,panel);
  const stamp=(d:Date)=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const label=(value:string)=>new Intl.DateTimeFormat('es-CL',{day:'numeric',month:'long',year:'numeric'}).format(new Date(value+'T12:00:00'));
  const update=()=>{trigger.textContent=label(input.value);trigger.insertAdjacentHTML('beforeend',uiIcon('calendar',18));trigger.setAttribute('aria-label','Vencimiento: '+label(input.value));};
  const close=()=>{panel.hidden=true;trigger.setAttribute('aria-expanded','false');};
  const choose=(value:string)=>{input.value=value;input.dispatchEvent(new Event('change',{bubbles:true}));update();close();trigger.focus();};
  const draw=()=>{
    panel.replaceChildren();
    const header=document.createElement('header'),title=document.createElement('strong');title.textContent=new Intl.DateTimeFormat('es-CL',{month:'long',year:'numeric'}).format(month);title.setAttribute('aria-live','polite');
    for(const [step,name,icon] of [[-1,'Mes anterior','left'],[1,'Mes siguiente','arrowRight']] as const){const b=document.createElement('button');b.type='button';b.className='priority-month-nav';b.setAttribute('aria-label',name);b.innerHTML=uiIcon(icon,16);b.onclick=()=>{month.setMonth(month.getMonth()+step);draw();panel.querySelector<HTMLButtonElement>(`[aria-label="${name}"]`)?.focus();};if(step===-1)header.append(b,title);else header.append(b);}panel.append(header);
    const grid=document.createElement('div');grid.className='priority-calendar-grid';
    for(const day of ['L','M','M','J','V','S','D']){const l=document.createElement('span');l.className='priority-weekday';l.textContent=day;grid.append(l);}
    const offset=(month.getDay()+6)%7,days=new Date(month.getFullYear(),month.getMonth()+1,0).getDate();
    for(let i=0;i<offset;i++)grid.append(document.createElement('span'));
    for(let day=1;day<=days;day++){const date=new Date(month.getFullYear(),month.getMonth(),day,12),value=stamp(date),b=document.createElement('button');b.type='button';b.textContent=String(day);b.dataset.date=value;b.setAttribute('aria-label',label(value));b.setAttribute('aria-pressed',String(value===input.value));if(value===initial)b.setAttribute('aria-current','date');b.onclick=()=>choose(value);b.onkeydown=e=>{const delta=({ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7} as Record<string,number>)[e.key];if(!delta)return;e.preventDefault();const next=new Date(date);next.setDate(next.getDate()+delta);if(next.getMonth()!==month.getMonth()||next.getFullYear()!==month.getFullYear()){month=new Date(next);month.setDate(1);draw();}panel.querySelector<HTMLButtonElement>(`[data-date="${stamp(next)}"]`)?.focus();};grid.append(b);}panel.append(grid);
    const today=document.createElement('button');today.type='button';today.className='priority-calendar-today';today.textContent='Hoy';today.onclick=()=>choose(initial);panel.append(today);
  };
  trigger.onclick=()=>{if(!panel.hidden){close();return;}month=new Date(input.value+'T12:00:00');month.setDate(1);draw();panel.hidden=false;trigger.setAttribute('aria-expanded','true');panel.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();};
  const controller=new AbortController();
  document.addEventListener('pointerdown',e=>{if(!field.contains(e.target as Node))close();},{signal:controller.signal});
  panel.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();trigger.focus();}};
  input.closest('dialog')?.addEventListener('close',()=>controller.abort(),{once:true});update();
}
