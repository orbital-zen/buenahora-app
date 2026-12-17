import {escape} from '@/components/ui/html';
import {shiftDay} from '@/lib/api/contracts';

/** A page of dates advances by exactly the number of buttons that fit. */
export function installAvailabilityDates(form:HTMLFormElement,today:string) {
  const field=form.querySelector<HTMLInputElement>('[name="day"]')!;
  const picker=form.querySelector<HTMLElement>('.availability-date-picker')!;
  const strip=picker.querySelector<HTMLElement>('.availability-date-strip')!;
  const previous=picker.querySelector<HTMLButtonElement>('[data-date-page="-1"]')!;
  let first=today,count=5,gesture:{x:number;y:number;pointer:number}|undefined;
  let suppressClick=0,wheelLock=0,wheelTotal=0,lastWheel=0;
  const format=(day:string,options:Intl.DateTimeFormatOptions)=>new Intl.DateTimeFormat('es-CL',{timeZone:'UTC',...options}).format(new Date(day+'T12:00:00Z')).replaceAll('.','');
  const render=()=>{
    const focused=(document.activeElement as HTMLElement)?.dataset.availabilityDay;
    const days=Array.from({length:count},(_,index)=>shiftDay(first,index));
    const tabDay=days.includes(field.value)?field.value:days[0];
    strip.style.gridTemplateColumns=`repeat(${count},minmax(0,1fr))`;
    strip.innerHTML=days.map(day=>`<button type="button" tabindex="${day===tabDay?0:-1}" data-availability-day="${day}" aria-pressed="${day===field.value}" aria-label="${escape(format(day,{weekday:'long',day:'numeric',month:'long',year:'numeric'}))}"><span>${escape(format(day,{weekday:'short'}))}</span><strong>${Number(day.slice(-2))}</strong><i aria-hidden="true"></i></button>`).join('');
    if(focused)strip.querySelector<HTMLButtonElement>(`[data-availability-day="${focused}"]`)?.focus({preventScroll:true});
    previous.disabled=first<=today;
    picker.dataset.hasPrevious=String(first>today);
  };
  const page=(direction:number)=>{
    const next=shiftDay(first,direction*count);
    first=next<today?today:next;
    render();
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      strip.getAnimations().forEach(animation=>animation.cancel());
      strip.animate([{opacity:.45,transform:`translateX(${direction*8}px)`},{opacity:1,transform:'translateX(0)'}],{duration:220,easing:'cubic-bezier(.22,1,.36,1)'});
    }
  };
  picker.addEventListener('click',event=>{
    const target=(event.target as Element).closest<HTMLButtonElement>('button');
    if(!target)return;
    if(performance.now()<suppressClick){event.preventDefault();return;}
    if(target.dataset.datePage){page(Number(target.dataset.datePage));return;}
    if(target.dataset.availabilityDay){
      field.value=target.dataset.availabilityDay;
      field.dispatchEvent(new Event('change',{bubbles:true}));
    }
  });
  field.min=today;
  field.addEventListener('change',()=>{
    if(!field.value||!field.validity.valid)return;
    if(field.value<first||field.value>shiftDay(first,count-1))first=field.value;
    render();
  });
  strip.addEventListener('keydown',event=>{
    const button=(event.target as Element).closest<HTMLButtonElement>('[data-availability-day]');
    if(!button)return;
    const steps:Record<string,number>={ArrowLeft:-1,ArrowRight:1,ArrowUp:-count,ArrowDown:count,PageUp:-count,PageDown:count};
    if(!(event.key in steps)&&!['Home','End'].includes(event.key))return;
    event.preventDefault();
    let day=event.key==='Home'?first:event.key==='End'?shiftDay(first,count-1):shiftDay(button.dataset.availabilityDay!,steps[event.key]);
    if(day<today)day=today;
    if(day<first)page(-1);
    else if(day>shiftDay(first,count-1))page(1);
    field.value=day;
    field.dispatchEvent(new Event('change',{bubbles:true}));
    strip.querySelector<HTMLButtonElement>(`[data-availability-day="${day}"]`)?.focus({preventScroll:true});
  });
  strip.addEventListener('pointerdown',event=>{if(event.isPrimary&&event.button===0)gesture={x:event.clientX,y:event.clientY,pointer:event.pointerId};});
  strip.addEventListener('pointermove',event=>{
    if(!gesture||gesture.pointer!==event.pointerId)return;
    if(Math.abs(event.clientX-gesture.x)>12&&Math.abs(event.clientX-gesture.x)>Math.abs(event.clientY-gesture.y)){
      strip.setPointerCapture(event.pointerId);
      suppressClick=performance.now()+400;
    }
  });
  strip.addEventListener('pointerup',event=>{
    if(!gesture||gesture.pointer!==event.pointerId)return;
    const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y;
    gesture=undefined;
    if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.3){suppressClick=performance.now()+400;page(dx<0?1:-1);}
  });
  strip.addEventListener('pointercancel',()=>{gesture=undefined;});
  strip.addEventListener('wheel',event=>{
    if(event.ctrlKey||Math.abs(event.deltaX)<=Math.abs(event.deltaY))return;
    event.preventDefault();
    const now=performance.now();if(now<wheelLock)return;
    if(now-lastWheel>180)wheelTotal=0;lastWheel=now;
    wheelTotal+=event.deltaX*(event.deltaMode===1?16:event.deltaMode===2?strip.clientWidth:1);
    if(Math.abs(wheelTotal)>=48){page(wheelTotal>0?1:-1);wheelTotal=0;wheelLock=now+300;}
  },{passive:false});
  const resize=()=>{
    const style=getComputedStyle(strip);
    const width=strip.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight);
    if(width<=0)return;
    const next=Math.max(1,Math.min(5,Math.floor((width+8)/64)));
    if(next!==count){count=next;render();}
  };
  const observer=new ResizeObserver(resize);observer.observe(strip);
  const dialog=form.closest('dialog');
  dialog?.addEventListener('close',()=>observer.disconnect(),{once:true});
  render();resize();
}

/** Keep the result metadata; only the slot buttons use the home availability style. */
export function styleAvailabilityChoices(result:HTMLElement,timezone:string) {
  const slots=result.querySelector<HTMLElement>('.slots');
  if(!slots)return;
  slots.classList.add('availability-preview','availability-modal-slots');
  for(const button of slots.querySelectorAll<HTMLButtonElement>('button[data-slot]')){
    const date=new Date(button.dataset.slot!);
    const day=date.toLocaleDateString('es-CL',{day:'2-digit',month:'short',timeZone:timezone}).replaceAll('.','').replaceAll('-',' ');
    const time=button.textContent||'';
    button.type='button';
    button.setAttribute('aria-label',`${day} a las ${time}`);
    button.innerHTML=`<span class="slot-date">${escape(day)}</span><span class="slot-hour">${escape(time)}</span>`;
  }
}
