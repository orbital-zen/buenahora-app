import {escape} from '@/components/ui/html';
import {businessDay,shiftDay,time,statusLabels} from '@/lib/api/contracts';
import {appointmentInitials} from '@/features/appointments/components/rows';

type DayView = {day:string; rows:any[]; loading:boolean; error:boolean; loaded:boolean};
function view(summary:any):DayView {
  if (!summary.upcomingView) {
    const rows=summary.schedule?.upcoming || [];
    const day=shiftDay(summary.today,1);
    summary.upcomingView={day,rows:rows.filter((r:any)=>businessDay(new Date(r.startAt),summary.timezone)===day),loading:false,error:false,loaded:false};
  }
  return summary.upcomingView;
}
export function renderDayAgenda(summary:any) {
  const state=view(summary), date=new Date(state.day+'T12:00:00Z');
  const tomorrow=shiftDay(summary.today,1);
  const offset=Math.max(0,Math.round((Date.parse(state.day)-Date.parse(tomorrow))/86400000));
  const firstDay=shiftDay(tomorrow,Math.floor(offset/7)*7);
  const firstWeek=Math.max(0,Math.floor(offset/7)-1);
  const shortDate=(day:string)=>new Date(day+'T12:00:00Z').toLocaleDateString('es-CL',{day:'numeric',month:'short',timeZone:'UTC'}).replaceAll('.','');
  const weeks=Array.from({length:4},(_,index)=>{
    const start=shiftDay(tomorrow,(firstWeek+index)*7),end=shiftDay(start,6);
    return `<button type="button" data-agenda-day="${start}" aria-pressed="${state.day>=start&&state.day<=end}" aria-label="Semana ${firstWeek+index+1}, ${escape(shortDate(start))} a ${escape(shortDate(end))}">${escape(shortDate(start))}–${escape(shortDate(end))}</button>`;
  }).join('');
  const known=[...(summary.schedule?.today || []),...(summary.schedule?.upcoming || []),...state.rows];
  const label=date.toLocaleDateString('es-CL',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
  const days=Array.from({length:7},(_,i)=>{
    const day=shiftDay(firstDay,i),d=new Date(day+'T12:00:00Z');
    const full=d.toLocaleDateString('es-CL',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'});
    const hasBookings=known.some((r:any)=>businessDay(new Date(r.startAt),summary.timezone)===day);
    return `<button type="button" data-agenda-day="${day}" aria-pressed="${day===state.day}" aria-label="${escape(full)}"><span>${d.toLocaleDateString('es-CL',{weekday:'short',timeZone:'UTC'}).replace('.','')}</span><strong>${d.getUTCDate()}</strong><i aria-hidden="true" class="${hasBookings?'has-bookings':''}"></i></button>`;
  }).join('');
  const rows=dayAgendaRows(state.rows,summary.timezone);
  return `<div class="day-agenda" aria-busy="${state.loading}"><div class="day-agenda-heading"><p>${escape(label)}</p><div class="day-week-nav"><button type="button" data-agenda-step="-1" aria-label="Día anterior" ${state.day<=tomorrow?"disabled":""}>‹</button><button type="button" data-agenda-step="1" aria-label="Día siguiente">›</button></div></div><div class="day-week-picker" role="group" aria-label="Elegir semana">${weeks}</div><div class="day-strip" role="group" aria-label="Elegir día">${days}</div>
  <div class="timeline booking-preview-list upcoming-list day-appointments" data-lenis-prevent role="region" tabindex="0" aria-label="Lista de próximas reservas" aria-live="polite">${state.loading?'<p class="day-empty">Cargando reservas…</p>':state.error?'<div class="day-empty"><p>No pudimos cargar este día.</p><button type="button" class="text-button" data-agenda-day="'+state.day+'">Reintentar</button></div>':rows || '<p class="day-empty">No hay reservas para este día.</p>'}</div></div>`;
}
let request:AbortController | undefined;
export async function changeAgendaDay(day:string,summary:any,authenticated:boolean,render:()=>void) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day < shiftDay(summary.today,1)) return;
  request?.abort();
  request=new AbortController();
  const controller=request;
  const state=view(summary);
  const restoreFocus=!!document.activeElement?.closest('[data-agenda-day],[data-agenda-step]');
  const direction=day>=state.day?1:-1;
  const changed=day!==state.day;
  const update=()=>{
    render();
    if(changed && !state.loading && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.querySelector('.day-agenda')?.animate([
        {opacity:0.35,transform:`translateX(${direction*20}px)`},
        {opacity:1,transform:'translateX(0)'},
      ],{duration:450,easing:'cubic-bezier(.22,1,.36,1)'});
    }
    if(restoreFocus)document.querySelector<HTMLButtonElement>('.day-strip [aria-pressed="true"]')?.focus({preventScroll:true});
  };
  state.day=day;state.error=false;state.loaded=true;
  if(!authenticated) {
    state.rows=[...(summary.schedule?.today || []),...(summary.schedule?.upcoming || [])]
      .filter((r:any,i:number,all:any[])=>all.findIndex(b=>b.id===r.id&&b.startAt===r.startAt)===i&&businessDay(new Date(r.startAt),summary.timezone)===day);
    state.loading=false;update();return;
  }
  state.loading=true;state.rows=[];update();
  try {
    const rows:any[]=[];
    let page=1,total=0;
    do {
      const query=new URLSearchParams({day,page:String(page)});
      const response=await fetch('/api/saas/reservations?'+query,{cache:'no-store',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(15000)])});
      if(!response.ok)throw new Error();
      const data=await response.json();
      if(!Array.isArray(data.bookings))throw new Error();
      rows.push(...data.bookings.map((r:any)=>({id:r.id,startAt:r.start_at,customerName:r.customer_name,serviceName:r.details?.serviceName,status:r.status})));
      total=Number(data.total ?? rows.length);
      if(!data.bookings.length)break;
      page++;
    }while(rows.length<total);
    if(controller.signal.aborted)return;
    state.rows=rows.sort((a,b)=>Date.parse(a.startAt)-Date.parse(b.startAt));
  }catch {
    if(controller.signal.aborted)return;
    state.error=true;
  }
  state.loading=false;update();
}
export function stepAgendaDate(step:number,summary:any,authenticated:boolean,render:()=>void) {
  return changeAgendaDay(shiftDay(view(summary).day,step),summary,authenticated,render);
}

export function ensureAgendaDay(summary:any,authenticated:boolean,render:()=>void) {
  if(authenticated && !view(summary).loaded) void changeAgendaDay(view(summary).day,summary,authenticated,render);
}

export function dayAgendaRows(rows:any[],timezone:string) {
  return rows.map((r:any)=>`<button type="button" class="list-button appointment-card day-appointment" data-booking="${Number(r.id)}"><time class="day-time" datetime="${escape(r.startAt)}">${escape(time(r.startAt,timezone))}</time><div class="day-appointment-content"><span class="appointment-avatar" aria-hidden="true">${escape(appointmentInitials(r.customerName || 'Paciente'))}</span><div class="appointment-copy"><p class="appointment-name">${escape(r.customerName || 'Paciente')}</p><p class="appointment-meta">${escape(r.serviceName || 'Sesión')}</p></div><span class="status-label" data-status="${escape(r.status)}">${escape(statusLabels[r.status] || r.status)}</span></div></button>`).join('');
}

/** Horizontal gestures change one date; vertical gestures stay native for the time list. */
export function installDayAgendaGestures(root:HTMLElement, options:()=>{summary:any;authenticated:boolean;render:()=>void}) {
  let pointer:{id:number;x:number;y:number} | undefined;
  let suppressClickUntil=0, wheelDistance=0, wheelLast=0, wheelLock=0;
  const inAgenda=(target:EventTarget | null)=>target instanceof Element && !!target.closest('[data-widget="upcoming"] .day-agenda');
  const step=(offset:number)=>{
    suppressClickUntil=performance.now()+350;
    const current=options();
    void stepAgendaDate(offset,current.summary,current.authenticated,current.render);
  };
  root.addEventListener('pointerdown',event=>{
    if(event.pointerType==='mouse'||!event.isPrimary||!inAgenda(event.target))return;
    pointer={id:event.pointerId,x:event.clientX,y:event.clientY};
  },{passive:true});
  root.addEventListener('pointercancel',()=>{pointer=undefined;},{passive:true});
  root.addEventListener('pointerup',event=>{
    const start=pointer;pointer=undefined;
    if(!start||event.pointerId!==start.id)return;
    const x=event.clientX-start.x,y=event.clientY-start.y;
    if(Math.abs(x)>=48 && Math.abs(x)>Math.abs(y)*1.4)step(x<0?1:-1);
  },{passive:true});
  root.addEventListener('click',event=>{
    if(performance.now()<suppressClickUntil){event.preventDefault();event.stopImmediatePropagation();}
  },true);
  root.addEventListener('wheel',event=>{
    if(event.ctrlKey||!inAgenda(event.target)||Math.abs(event.deltaX)<=Math.abs(event.deltaY)*1.4)return;
    event.preventDefault();
    const now=performance.now();
    if(now<wheelLock)return;
    if(now-wheelLast>180)wheelDistance=0;
    wheelLast=now;
    wheelDistance+=event.deltaX*(event.deltaMode===1?16:event.deltaMode===2?root.clientWidth:1);
    if(Math.abs(wheelDistance)>=64){
      step(wheelDistance>0?1:-1);wheelDistance=0;wheelLock=now+500;
    }
  },{passive:false});
}


export function installAgendaScroll(root:HTMLElement) {
  const scrolling=new WeakMap<HTMLElement,{target:number;frame:number}>();
  root.addEventListener('wheel',event=>{
    if(event.ctrlKey||Math.abs(event.deltaX)>=Math.abs(event.deltaY)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const list=(event.target as Element)?.closest<HTMLElement>('.day-appointments');
    if(!list||list.scrollHeight<=list.clientHeight)return;
    const prior=scrolling.get(list);
    const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?list.clientHeight:1);
    const target=Math.max(0,Math.min(list.scrollHeight-list.clientHeight,(prior?.target ?? list.scrollTop)+delta));
    if(!prior && Math.abs(target-list.scrollTop)<1)return;
    event.preventDefault();
    if(prior)cancelAnimationFrame(prior.frame);
    const start=list.scrollTop,started=performance.now();
    const motion={target,frame:0};
    const tick=(now:number)=>{
      if(!list.isConnected){scrolling.delete(list);return;}
      const t=Math.min(1,(now-started)/450);
      list.scrollTo({top:start+(target-start)*(1-Math.pow(1-t,3)),behavior:'instant'});
      if(t<1)motion.frame=requestAnimationFrame(tick);
      else scrolling.delete(list);
    };
    scrolling.set(list,motion);
    motion.frame=requestAnimationFrame(tick);
  },{passive:false});
  root.addEventListener('pointerdown',event=>{
    const list=(event.target as Element)?.closest<HTMLElement>('.day-appointments');
    const prior=list&&scrolling.get(list);
    if(list&&prior){cancelAnimationFrame(prior.frame);scrolling.delete(list);}
  },{passive:true});
}
