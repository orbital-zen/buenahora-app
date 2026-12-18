import {escape} from '@/components/ui/html';
import {businessDay,time,type LayoutItem} from '@/lib/api/contracts';

export type ScheduleTab = 'today' | 'upcoming';

export function groupedReservationLayout(items:LayoutItem[]) {
  const today=items.find(item=>item.id==='appointments'),upcoming=items.find(item=>item.id==='upcoming');
  if(!today || !upcoming)return items;
  const first=items.findIndex(item=>item===today||item===upcoming);
  const result=items.filter(item=>item!==today&&item!==upcoming);
  result.splice(first,0,today,upcoming);
  return result;
}

/** Place the same visible cards in both modes, using their saved sequence. */
export function arrangeScheduleCards(grid:HTMLElement) {
  const cards=Array.from(grid.children).filter((node):node is HTMLElement=>node instanceof HTMLElement);
  for(const card of cards)card.dataset.orderId=card.classList.contains('schedule-panel')?'appointments':card.dataset.widget;
  if(!grid.classList.contains('schedule-layout'))return;
  if(!matchMedia('(min-width: 880px)').matches){
    cards.forEach(card=>{card.style.gridColumn='1 / -1';card.style.gridRow='auto';});return;
  }
  const full=(card:HTMLElement)=>card.dataset.orderId==='insight';
  let row=1,index=0;
  const place=(card:HTMLElement,column:string,line:string)=>{card.style.gridColumn=column;card.style.gridRow=line;};
  while(index<cards.length){
    const card=cards[index];
    if(card.classList.contains('schedule-panel')){
      place(card,'1 / 9',`${row} / span 2`);
      index++;
      for(let side=0;side<2&&index<cards.length&&!full(cards[index]);side++,index++)place(cards[index],'9 / 13',String(row+side));
      row+=2;
    }else if(full(card)){
      place(card,'1 / -1',String(row++));index++;
    }else{
      const next=cards[index+1];
      if(next&&!full(next)&&!next.classList.contains('schedule-panel')){
        place(card,'1 / 7',String(row));place(next,'7 / 13',String(row));index+=2;
      }else{place(card,'1 / -1',String(row));index++;}
      row++;
    }
  }
}

const tabTransitions=new WeakMap<HTMLElement,{animations:Animation[]}>();

/** Switch the mounted views; sidebar cards and focus controls remain in place. */
export async function switchScheduleTab(grid:HTMLElement,active:ScheduleTab) {
  const panel=grid.querySelector<HTMLElement>('.schedule-panel');
  if(!panel)return;
  const previous=tabTransitions.get(panel);
  previous?.animations.forEach(animation=>animation.cancel());
  const transition={animations:[] as Animation[]};
  tabTransitions.set(panel,transition);
  const views=Array.from(panel.querySelectorAll<HTMLElement>(':scope > [role="tabpanel"]'));
  views.forEach(view=>{view.inert=false;});
  if(panel.dataset.scheduleTab===active)return;
  const outgoing=views.find(view=>!view.hidden);
  const incoming=panel.querySelector<HTMLElement>(`#schedule-${active}`)!;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const height=panel.getBoundingClientRect().height;
  const direction=active==='upcoming'?1:-1;
  if(!reduced && outgoing){
    outgoing.inert=true;
    const exit=outgoing.animate([{opacity:1},{opacity:0}],{duration:110,easing:'ease-out',fill:'forwards'});
    transition.animations.push(exit);
    await exit.finished.catch(()=>{});
    if(!panel.isConnected || tabTransitions.get(panel)!==transition)return;
  }
  views.forEach(view=>{view.hidden=view!==incoming;view.inert=false;});
  panel.dataset.scheduleTab=active;
  panel.querySelectorAll<HTMLButtonElement>('[data-schedule-tab]').forEach(button=>{
    const selected=button.dataset.scheduleTab===active;
    button.setAttribute('aria-selected',String(selected));button.tabIndex=selected?0:-1;
  });
  transition.animations.forEach(animation=>animation.cancel());
  transition.animations=[];
  if(reduced)return;
  const easing='cubic-bezier(.22,1,.36,1)';
  const targetHeight=panel.getBoundingClientRect().height;
  if(Math.abs(height-targetHeight)>1)transition.animations.push(panel.animate([{height:`${height}px`},{height:`${targetHeight}px`}],{duration:320,easing}));
  const enter=incoming.animate([{opacity:0,transform:`translateX(${direction*8}px)`},{opacity:1,transform:'translateX(0)'}],{duration:320,easing,fill:'both'});
  transition.animations.push(enter);
  void enter.finished.then(()=>enter.cancel(),()=>{});
}

/** Compose the existing reservation modules without replacing their data or controls. */
export function composeSchedulePanel(grid:HTMLElement,summary:any,active:ScheduleTab) {
  const today=grid.querySelector<HTMLElement>(':scope > [data-widget="appointments"]');
  const upcoming=grid.querySelector<HTMLElement>(':scope > [data-widget="upcoming"]');
  if(!today || !upcoming)return;
  const panel=document.createElement('section');
  panel.className='widget schedule-panel';
  panel.dataset.scheduleTab=active;
  panel.setAttribute('aria-label','Reservas');
  panel.innerHTML=`<div class="schedule-panel-header"><div class="schedule-tabs" role="tablist" aria-label="Vista de reservas">
    <button type="button" role="tab" id="schedule-tab-today" aria-controls="schedule-today" aria-selected="${active==='today'}" tabindex="${active==='today'?0:-1}" data-schedule-tab="today">Hoy</button>
    <button type="button" role="tab" id="schedule-tab-upcoming" aria-controls="schedule-upcoming" aria-selected="${active==='upcoming'}" tabindex="${active==='upcoming'?0:-1}" data-schedule-tab="upcoming">Próximas</button>
  </div><a class="button widget-button-white" href="/app/agendamiento">Ver agenda</a></div>`;
  grid.insertBefore(panel,today);
  for(const [card,key] of [[today,'today'],[upcoming,'upcoming']] as const){
    card.id=`schedule-${key}`;
    card.setAttribute('role','tabpanel');
    card.setAttribute('aria-labelledby',`schedule-tab-${key}`);
    card.hidden=key!==active;
    panel.append(card);
  }
  today.querySelector('.widget-top > a[href="/app/agendamiento"]')?.remove();
  upcoming.querySelector('.widget-actions > a[href="/app/agendamiento"]')?.remove();
  const reset=upcoming.querySelector('.agenda-reset');
  if(reset)upcoming.querySelector('.day-week-nav')?.append(reset);
  const dateLabel=upcoming.querySelector('.day-agenda-heading > p');
  const upcomingTitle=upcoming.querySelector('.widget-top > div');
  if(dateLabel && upcomingTitle){
    const day=summary.upcomingView.day;
    const date=new Date(day+'T12:00:00Z');
    const parts=new Intl.DateTimeFormat('es-CL',{day:'numeric',month:'short',year:'2-digit',timeZone:'UTC'}).formatToParts(date);
    const pill=document.createElement('time');
    pill.className='agenda-date-pill';
    pill.dateTime=day;
    pill.setAttribute('aria-label',dateLabel.textContent || '');
    pill.textContent=['day','month','year'].map(type=>parts.find(part=>part.type===type)?.value.replaceAll('.','')).join(' ');
    upcomingTitle.classList.add('schedule-title-group');
    upcomingTitle.append(pill);
    dateLabel.parentElement?.remove();
  }

  const rows=(summary.schedule?.upcoming || []).filter((row:any)=>businessDay(new Date(row.startAt),summary.timezone)>summary.today)
    .sort((a:any,b:any)=>Date.parse(a.startAt)-Date.parse(b.startAt)).slice(0,2);
  const preview=document.createElement('div');
  preview.className='schedule-preview';
  preview.innerHTML=`<div class="schedule-preview-heading"><h3>Próximas reservas</h3><p>Desde mañana</p></div>
    <div class="schedule-preview-people">${rows.map((row:any)=>{
      const date=new Date(row.startAt).toLocaleDateString('es-CL',{weekday:'short',day:'numeric',month:'short',timeZone:summary.timezone}).replaceAll('.','');
      return `<button type="button" class="schedule-preview-person" data-booking="${Number(row.id)}"><span>${escape(date)} · ${escape(time(row.startAt,summary.timezone))}</span><strong>${escape(row.customerName || 'Paciente')}</strong></button>`;
    }).join('') || `<p class="widget-subtitle">${summary.schedule?'Sin próximas reservas':summary.sources?.reservations==='error'?'No pudimos consultar las reservas':'Consultando reservas…'}</p>`}</div>
    <div class="schedule-preview-actions"><button type="button" class="button primary" data-action="booking-form">Nueva reserva</button></div>`;
  const previewFooter=document.createElement('div');
  previewFooter.className='schedule-preview-footer';
  previewFooter.append(preview);
  today.append(previewFooter);
  const todayNavigation=today.querySelector('.upcoming-nav');
  if(todayNavigation)preview.querySelector('.schedule-preview-actions')?.prepend(todayNavigation);
  grid.classList.add('schedule-layout');
}

/** Fit whole reservation rows to the viewport, reserving room for the panel controls. */
export function installScheduleSizing(root:HTMLElement,onResize:(list:HTMLElement)=>void) {
  let frame=0;
  const resize=()=>{
    frame=0;
    const panel=root.querySelector<HTMLElement>('.schedule-panel');
    if(!panel)return;
    for(const list of panel.querySelectorAll<HTMLElement>('.day-appointments')){
      if(!list.getClientRects().length)continue;
      const view=list.closest<HTMLElement>('[role="tabpanel"]')!;
      const footer=view.querySelector<HTMLElement>(':scope > .schedule-preview-footer, :scope > .widget-actions:not(:empty)');
      const footerStyle=footer&&getComputedStyle(footer);
      const footerHeight=footer?footer.getBoundingClientRect().height+(parseFloat(footerStyle!.marginBottom)||0):0;
      const rowHeight=parseFloat(getComputedStyle(list).getPropertyValue('--row-height'));
      const chrome=list.getBoundingClientRect().top-panel.getBoundingClientRect().top+footerHeight+parseFloat(getComputedStyle(panel).paddingBottom);
      const rows=Math.max(1,Math.min(8,Math.floor((window.innerHeight-48-chrome)/rowHeight)));
      const value=String(rows);
      if(list.style.getPropertyValue('--visible-bookings')!==value)list.style.setProperty('--visible-bookings',value);
      onResize(list);
    }
  };
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(resize);};
  new ResizeObserver(schedule).observe(root);
  new MutationObserver(schedule).observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','data-schedule-tab']});
  window.addEventListener('resize',schedule);
  window.visualViewport?.addEventListener('resize',schedule);
  schedule();
}
