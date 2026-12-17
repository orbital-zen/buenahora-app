import {escape} from '@/components/ui/html';
import {businessDay,currency} from '@/lib/api/contracts';

export type BookingSelection={serviceId:number;professionalId?:number;locationId?:number;startAt:string;quantity:number};
type Options={
  host:HTMLElement;dialog:HTMLDialogElement;timezone:()=>string;profession?:()=>string;
  prepare:(input:BookingSelection&{customerName:string;customerEmail:string})=>Promise<any>;
  confirm:(id:string)=>Promise<any>;dismiss:(id:string)=>Promise<unknown>;
  completed:()=>void|Promise<unknown>;
};

/** Keep the existing server preparation and exact confirmation inside one dialog. */
export function installBookingWizard(options:Options){
  const {host,dialog}=options;
  const schedule=document.createElement('section');
  schedule.className='booking-wizard-schedule';
  schedule.append(...Array.from(host.childNodes));
  const root=document.createElement('div');root.className='booking-wizard';
  root.innerHTML='<nav aria-label="Pasos de la reserva"><p class="booking-wizard-progress" aria-live="polite"></p><ol class="booking-wizard-steps"></ol></nav><div class="booking-wizard-main"><div class="booking-wizard-body"></div><div class="booking-wizard-footer"></div></div>';
  host.replaceChildren(root);
  const body=root.querySelector<HTMLElement>('.booking-wizard-body')!;
  const footer=root.querySelector<HTMLElement>('.booking-wizard-footer')!;
  body.append(schedule);
  const stage=document.createElement('section');stage.className='booking-wizard-stage';body.append(stage);
  const steps=root.querySelector<HTMLOListElement>('ol')!;
  let step=0,busy=false,closed=false,version=0,selection:BookingSelection|undefined;
  let customerName='',customerEmail='',snapshot:any,serviceName='';
  let renderedStep=-1,motion:Animation|undefined;
  dialog.classList.add('booking-flow-dialog');
  const date=(start:string)=>new Date(start).toLocaleString('es-CL',{timeZone:options.timezone(),dateStyle:'long',timeStyle:'short',hourCycle:'h23'});
  const valid=()=>!closed&&root.isConnected;
  let sizeFrame=0,lastHeight=0;
  const px=(value:string)=>parseFloat(value)||0;
  const resize=()=>{
    sizeFrame=0;
    if(!valid()||!dialog.open)return;
    const heading=dialog.querySelector<HTMLElement>('.dialog-heading')!;
    const nav=root.querySelector<HTMLElement>('nav')!;
    const active=step===0?schedule:stage;
    const dialogStyle=getComputedStyle(dialog),headingStyle=getComputedStyle(heading);
    const bodyStyle=getComputedStyle(body),mainStyle=getComputedStyle(body.parentElement!);
    const content=active.getBoundingClientRect().height+px(bodyStyle.paddingTop)+px(bodyStyle.paddingBottom);
    const footerHeight=footer.getBoundingClientRect().height;
    const mainHeight=content+footerHeight+(footerHeight?px(mainStyle.rowGap):0);
    const navigation=nav.getBoundingClientRect().height;
    const stacked=getComputedStyle(root).gridTemplateColumns.split(' ').length===1;
    const wizardHeight=stacked?navigation+px(getComputedStyle(root).rowGap)+mainHeight:Math.max(navigation,mainHeight);
    const chrome=heading.getBoundingClientRect().height+px(headingStyle.marginBottom)+px(dialogStyle.paddingTop)+px(dialogStyle.paddingBottom)+px(dialogStyle.borderTopWidth)+px(dialogStyle.borderBottomWidth);
    const target=Math.min(Math.ceil(chrome+wizardHeight),Math.max(1,window.innerHeight-80));
    if(Math.abs(target-lastHeight)<1)return;
    dialog.style.height=`${target}px`;lastHeight=target;
  };
  const scheduleResize=()=>{if(!sizeFrame&&valid())sizeFrame=requestAnimationFrame(resize);};
  const observer=new ResizeObserver(scheduleResize);
  for(const element of [schedule,stage,root.querySelector<HTMLElement>('nav')!,footer,dialog.querySelector<HTMLElement>('.dialog-heading')!])observer.observe(element);
  window.addEventListener('resize',scheduleResize);

  const discard=()=>{
    const id=snapshot?.data?.id;snapshot=undefined;
    if(id)void options.dismiss(id).catch(()=>{});
  };
  const error=(message:string)=>{
    const target=stage.querySelector<HTMLElement>('[data-wizard-error]');
    if(target)target.textContent=message;
    scheduleResize();
  };
  const transition=()=>{
    scheduleResize();
    if(renderedStep===step)return;
    const previous=renderedStep;renderedStep=step;
    motion?.cancel();body.scrollTop=0;
    if(previous>=0&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
      motion=(step===0?schedule:stage).animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],{duration:300,easing:'cubic-bezier(.22,1,.36,1)'});
  };
  const render=()=>{
    root.dataset.step=String(step+1);
    steps.innerHTML=['Horario','Datos','Confirmar'].map((label,index)=>`<li><button type="button" data-wizard-step="${index}" ${index===step?'aria-current="step"':''} ${index<step?'data-completed="true"':''} ${busy||step===3||index>=step?'disabled':''}><span aria-hidden="true">${index<step?'✓':index+1}</span>${label}</button></li>`).join('');
    root.querySelector<HTMLElement>('.booking-wizard-progress')!.textContent=step===3?'Reserva creada':`Paso ${step+1} de 3`;
    footer.replaceChildren();
    schedule.hidden=step!==0;stage.hidden=step===0;
    if(step===0){transition();return;}
    const summary=`<div class="booking-wizard-selection"><strong>${escape(serviceName||'Reserva')}</strong><span>${escape(date(selection!.startAt))}</span></div>`;
    if(step===1){
      stage.innerHTML=`<h3 tabindex="-1">Datos de la persona</h3>${summary}<form id="booking-form" class="booking-form"><label>Nombre del cliente<input name="customerName" autocomplete="name" maxlength="120" required value="${escape(customerName)}"/></label><label>Correo del cliente<input name="customerEmail" type="email" autocomplete="email" required value="${escape(customerEmail)}"/></label><p class="error-message" data-wizard-error role="alert"></p><div class="booking-wizard-actions"><button type="button" class="button" data-wizard-step="0">Volver</button><button type="submit" class="button primary">Revisar reserva</button></div></form>`;
    }else if(step===2){
      const preview=snapshot.data.preview,parameters=snapshot.data.parameters;
      const profession=preview.profession||options.profession?.();
      const facts={Servicio:preview.service||serviceName,Nombre:preview.customer||parameters.customerName,Correo:parameters.customerEmail,'Fecha y hora':date(preview.startAt||parameters.startAt),...(preview.professional?{Profesional:preview.professional}:{}),...(preview.amount!==undefined?{Total:currency(preview.amount,preview.currency)}:{})};
      stage.innerHTML=`<h3 tabindex="-1">Revisa y confirma</h3><dl class="booking-wizard-review">${Object.entries(facts).map(([label,value])=>`<div><dt>${escape(label)}</dt><dd>${escape(value)}${label==='Profesional'&&profession?` <span class="profession-pill">${escape(profession)}</span>`:''}</dd></div>`).join('')}</dl><p class="error-message" data-wizard-error role="alert"></p><div class="booking-wizard-actions"><button type="button" class="button" data-wizard-step="1">Volver</button><button type="button" class="button primary" data-wizard-confirm>Confirmar reserva</button></div>`;
    }else{
      stage.innerHTML=`<div class="booking-wizard-success"><span aria-hidden="true">✓</span><h3 tabindex="-1">Reserva creada</h3><p>${escape(customerName)}</p>${summary}<div class="booking-wizard-actions"><button type="button" class="button" data-wizard-close>Cerrar</button><a class="button primary" href="/app/agendamiento?fecha=${businessDay(new Date(selection!.startAt),options.timezone())}">Ver en Agenda</a></div></div>`;
    }
    const actions=stage.querySelector<HTMLElement>('.booking-wizard-actions');
    if(actions){
      const submit=actions.querySelector<HTMLButtonElement>('[type="submit"]');
      if(submit)submit.setAttribute('form','booking-form');
      footer.append(actions);
    }
    transition();
    if(dialog.open)stage.querySelector<HTMLElement>('h3')?.focus({preventScroll:true});
  };
  const setBusy=(value:boolean)=>{
    busy=value;
    root.querySelectorAll<HTMLButtonElement>('button[data-wizard-step],button[data-wizard-confirm],#booking-form button,button[form="booking-form"]').forEach(button=>button.disabled=value||step===3||(button.hasAttribute('data-wizard-step')&&Number(button.dataset.wizardStep)>=step&&!!button.closest('nav')));
    stage.setAttribute('aria-busy',String(value));
  };
  root.addEventListener('input',event=>{
    const input=event.target as HTMLInputElement;
    if(input.name==='customerName')customerName=input.value;
    if(input.name==='customerEmail')customerEmail=input.value;
  });
  root.addEventListener('submit',async event=>{
    if(!(event.target instanceof HTMLFormElement)||event.target.id!=='booking-form')return;
    event.preventDefault();event.stopPropagation();
    if(busy||!selection||!event.target.reportValidity())return;
    const fields=new FormData(event.target);
    customerName=String(fields.get('customerName')||'');customerEmail=String(fields.get('customerEmail')||'');
    const current=++version;error('');setBusy(true);
    const submit=footer.querySelector<HTMLButtonElement>('[type="submit"]')!;submit.textContent='Preparando revisión…';
    try{
      const result=await options.prepare({...selection,customerName,customerEmail});
      if(!valid()||current!==version){if(result?.data?.id)void options.dismiss(result.data.id).catch(()=>{});return;}
      if(result?.type!=='ConfirmationCard'||!result.data?.id||!result.data?.preview||!result.data?.parameters)throw new Error('No pudimos preparar la revisión. Inténtalo de nuevo.');
      snapshot=result;step=2;render();
    }catch(failure){if(valid())error((failure as Error).message);}
    finally{if(valid()){setBusy(false);if(submit.isConnected)submit.textContent='Revisar reserva';}}
  });
  root.addEventListener('click',async event=>{
    const button=(event.target as Element).closest<HTMLButtonElement>('[data-wizard-step],[data-wizard-confirm],[data-wizard-close]');
    if(!button)return;
    event.preventDefault();event.stopPropagation();
    if(busy)return;
    if(button.hasAttribute('data-wizard-close')){dialog.close();return;}
    if(button.hasAttribute('data-wizard-step')){
      const next=Number(button.dataset.wizardStep);
      if(next>=step)return;
      discard();step=next;render();
      if(next===0)schedule.querySelector<HTMLElement>('select')?.focus({preventScroll:true});
      return;
    }
    if(!snapshot||step!==2)return;
    setBusy(true);error('');button.textContent='Confirmando…';
    try{
      const result=await options.confirm(snapshot.data.id);
      if(result?.type!=='ActionResult'||result.data?.ok!==true)throw new Error(result?.data?.message||'No pudimos confirmar la reserva.');
      snapshot=undefined;
      if(valid()){step=3;render();}
      void Promise.resolve(options.completed()).catch(()=>{});
    }catch(failure){if(valid()){error((failure as Error).message);button.textContent='Reintentar confirmación';}}
    finally{if(valid())setBusy(false);}
  });
  dialog.addEventListener('close',()=>{closed=true;version++;motion?.cancel();dialog.classList.remove('booking-flow-dialog');observer.disconnect();window.removeEventListener('resize',scheduleResize);cancelAnimationFrame(sizeFrame);dialog.style.removeProperty('height');dialog.removeAttribute('data-wizard-sized');if(!busy)discard();},{once:true});
  render();
  return {
    get connected(){return valid();},
    reveal(){
      if(!valid()||!dialog.open)return;
      resize();
      // Commit the measured initial geometry before enabling later transitions.
      dialog.getBoundingClientRect();
      dialog.setAttribute('data-wizard-sized','');
    },
    selectSlot(params:BookingSelection){
      if(busy||!valid())return;
      discard();selection=params;
      const select=schedule.querySelector<HTMLSelectElement>('select[name="serviceId"]');
      if(select){select.value=String(params.serviceId);serviceName=select.selectedOptions[0]?.textContent||'';}
      const field=schedule.querySelector<HTMLInputElement>('[name="day"]');
      if(field){field.value=businessDay(new Date(params.startAt),options.timezone());field.dispatchEvent(new Event('change',{bubbles:true}));}
      step=1;render();
    },
  };
}
