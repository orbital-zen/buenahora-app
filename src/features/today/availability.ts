import {offeredSlots} from '@/lib/api/availability';
import {businessDay,shiftDay} from '@/lib/api/contracts';

export function selectedAvailability(summary:any) {
  const result=summary.lastAvailability;
  const data=summary.availabilityView?.data ?? result?.data ?? summary.schedule?.availabilityPreview;
  if(!data)return null;
  const day=data.day ?? result?.period ?? (data.slots?.[0]?.start && businessDay(new Date(data.slots[0].start),summary.timezone)) ?? summary.today;
  return {...data,day,slots:offeredSlots(data.slots || [],Number(data.durationMinutes))};
}

/** Query the existing availability tool one day at a time, preserving the service selection. */
export async function changeAvailabilityDay(day:string,summary:any,query:(input:any)=>Promise<any>,render:(phase:'loading'|'ready')=>void|Promise<void>) {
  const selection=selectedAvailability(summary);
  if(!selection?.serviceId || !/^\d{4}-\d{2}-\d{2}$/.test(day) || day<summary.today)return;
  const state={day,data:selection,loading:true,error:false};
  summary.availabilityView=state;
  render('loading');
  try {
    const result=await query({day,serviceId:Number(selection.serviceId),
      ...(selection.professionalId?{professionalId:Number(selection.professionalId)}:{}),
      ...(selection.locationId?{locationId:Number(selection.locationId)}:{})});
    if(summary.availabilityView!==state)return;
    if(!Array.isArray(result?.data?.slots))throw new Error('Disponibilidad no válida');
    state.data={...selection,...result.data,day};
  }catch {
    if(summary.availabilityView!==state)return;
    state.data={...selection,day,slots:[]};
    state.error=true;
  }
  state.loading=false;
  await render('ready');
}

/** Keep the card and its controls mounted while replacing only the new day's slots. */
export async function updateAvailabilitySlots(markup?:string) {
  const list=document.querySelector<HTMLElement>('#availability-times');
  if(!list)return;
  const card=list.closest<HTMLElement>('[data-widget="availability"]')!;
  if(markup===undefined){
    list.setAttribute('aria-busy','true');
    for(const button of card.querySelectorAll<HTMLButtonElement>('.slot,.availability-day-nav button'))button.disabled=true;
    return;
  }
  const template=document.createElement('template');
  template.innerHTML=markup;
  const next=template.content.querySelector<HTMLElement>('#availability-times');
  if(!next)return;
  const oldHeight=list.getBoundingClientRect().height;
  for(const animation of list.getAnimations({subtree:true}))animation.cancel();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!reduced && list.children.length){
    const exit=list.animate([{opacity:getComputedStyle(list).opacity},{opacity:0}],{duration:110,easing:'ease-out',fill:'forwards'});
    await exit.finished.catch(()=>{});
    exit.cancel();
    if(!list.isConnected)return;
  }
  list.replaceChildren(...Array.from(next.childNodes));
  list.setAttribute('aria-busy','false');
  const navigation=card.querySelector('.availability-day-nav');
  const nextButtons=template.content.querySelectorAll<HTMLButtonElement>('.availability-day-nav button');
  navigation?.querySelectorAll<HTMLButtonElement>('button').forEach((button,index)=>{
    const replacement=nextButtons[index];
    if(replacement){button.dataset.availabilityDay=replacement.dataset.availabilityDay;button.disabled=replacement.disabled;}
  });
  if(reduced)return;
  const easing='cubic-bezier(.22,1,.36,1)';
  const height=list.getBoundingClientRect().height;
  if(Math.abs(oldHeight-height)>1)list.animate([{height:`${oldHeight}px`},{height:`${height}px`}],{duration:320,easing});
  const slots=list.querySelectorAll<HTMLElement>('.slot');
  const entries=slots.length?slots:list.children;
  Array.from(entries).forEach((element,index)=>{
    const animation=element.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],{
      duration:320,delay:Math.min(index,11)*30,easing,fill:'both',
    });
    void animation.finished.then(()=>animation.cancel(),()=>{});
  });
}

export function availabilityDayNavigation(summary:any) {
  const selection=selectedAvailability(summary);
  if(!selection)return '';
  const busy=summary.availabilityView?.loading;
  return `<div class="widget-pager availability-day-nav">
    <button type="button" data-availability-day="${shiftDay(selection.day,-1)}" aria-label="Día anterior de disponibilidad" aria-controls="availability-times" ${busy||selection.day<=summary.today?'disabled':''}>‹</button>
    <button type="button" data-availability-day="${shiftDay(selection.day,1)}" aria-label="Día siguiente de disponibilidad" aria-controls="availability-times" ${busy?'disabled':''}>›</button>
  </div>`;
}
