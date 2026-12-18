import {cashFlowHTML,entryFormHTML,categoryOptions} from './view.ts';
import {parsePesos,type CashFlowKind,type CashFlowSummary} from './domain.ts';
type Context={modal:(html:string)=>void;close:()=>void;notify:(message:string)=>void};
/** Web adapter for the cash-flow module. All amounts and permissions are validated again by Payload. */
export function installCashFlow(ctx:Context){
  const root=document.querySelector<HTMLElement>('[data-panel=cash-flow]')!;
  const host=root.querySelector<HTMLElement>('#cash-flow-content')!;
  const message=root.querySelector<HTMLElement>('#cash-flow-message')!;
  let months=6,visible=10,filter:'all'|CashFlowKind='all',data:CashFlowSummary|null=null,busy=false;
  const api=async(init:RequestInit={})=>{
    const response=await fetch('/api/saas/cash-flow'+(init.method==='POST'?'':'?months='+months),{...init,headers:{'Content-Type':'application/json'}});
    const body=await response.json().catch(()=>({}));
    if(!response.ok)throw Error(body.error||'No pudimos completar la solicitud.');
    return body;
  };
  const show=(text:string)=>{message.textContent=text;message.hidden=!text;};
  async function load(){
    if(!data)host.innerHTML='<div class="cf-card cf-loading" role="status">Cargando tu flujo de caja…</div>';
    try{data=await api();show('');draw();}
    catch(error){show((error as Error).message);if(!data)host.innerHTML='';}
  }
  function draw(){
    if(!data)return;
    const selectedTab=host.querySelector('[role="tab"][aria-selected="true"]')?.id;
    host.innerHTML=cashFlowHTML(data,filter,visible);
    const tabs=[...host.querySelectorAll<HTMLButtonElement>('.cf-main [role="tab"]')];
    const select=(selected:HTMLButtonElement)=>{for(const tab of tabs){const active=tab===selected;tab.setAttribute('aria-selected',String(active));tab.setAttribute('aria-pressed',String(active));tab.tabIndex=active?0:-1;document.getElementById(tab.getAttribute('aria-controls')!)!.hidden=!active;}};
    for(const [index,tab] of tabs.entries()){
      tab.onclick=()=>select(tab);
      tab.onkeydown=event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const next=tabs[event.key==='Home'?0:event.key==='End'?tabs.length-1:(index+1)%tabs.length];select(next);next.focus();};
    }
    select(tabs.find(tab=>tab.id===selectedTab)||tabs[0]);
    host.querySelector<HTMLSelectElement>('#cash-flow-period')!.onchange=event=>{months=Number((event.target as HTMLSelectElement).value)===12?12:6;void load();};
    host.querySelectorAll<HTMLButtonElement>('[data-cash-flow-filter]').forEach(button=>button.onclick=()=>{filter=button.dataset.cashFlowFilter as typeof filter;visible=10;draw();host.querySelector<HTMLButtonElement>(`[data-cash-flow-filter="${filter}"]`)?.focus();});
    const more=host.querySelector<HTMLButtonElement>('[data-cash-flow-more]');if(more)more.onclick=()=>{const first=visible;visible+=20;draw();host.querySelectorAll<HTMLButtonElement>('[data-cash-flow-edit]')[first]?.focus();};
    host.querySelectorAll<HTMLButtonElement>('[data-cash-flow-edit]').forEach(button=>button.onclick=()=>edit(Number(button.dataset.cashFlowEdit)));
  }
  const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:data?.timezone||'America/Santiago'}).format(new Date());
  function edit(id:number|null){
    const entry=id?data?.entries.find(item=>item.id===id)||null:null;
    ctx.modal(entryFormHTML(entry,today()));
    const form=document.querySelector<HTMLFormElement>('#cash-flow-form')!;
    const error=form.querySelector<HTMLElement>('.cash-flow-error')!;
    const fail=(text:string)=>{error.textContent=text;error.hidden=false;};
    form.querySelectorAll<HTMLInputElement>('input[name=kind]').forEach(input=>input.onchange=()=>{form.querySelector<HTMLSelectElement>('select[name=category]')!.innerHTML=categoryOptions(input.value as CashFlowKind);});
    form.onsubmit=async event=>{
      event.preventDefault();if(busy)return;
      const values=new FormData(form);
      const amountMinor=parsePesos(String(values.get('amount')||''));
      if(!Number.isSafeInteger(amountMinor)||amountMinor<1)return fail('Escribe el monto en pesos, sin decimales. Ej.: 45.000');
      const payload={kind:values.get('kind'),category:values.get('category'),occurredOn:values.get('occurredOn'),amountMinor,description:String(values.get('description')||'')};
      busy=true;
      try{
        await api({method:'POST',body:JSON.stringify(entry?{action:'update',id:entry.id,version:entry.version,entry:payload}:{action:'create',entry:payload})});
        ctx.close();ctx.notify(entry?'Movimiento actualizado.':'Movimiento guardado.');await load();
      }catch(problem){fail((problem as Error).message);}
      finally{busy=false;}
    };
    form.querySelector<HTMLButtonElement>('[data-cash-flow-void]')?.addEventListener('click',event=>{
      const button=event.currentTarget as HTMLButtonElement;
      if(button.dataset.confirm!=='1'){button.dataset.confirm='1';button.textContent='Confirmar anulación';fail('El movimiento dejará de contarse en el flujo. Queda registrado en el historial.');return;}
      void (async()=>{if(busy||!entry)return;busy=true;
        try{await api({method:'POST',body:JSON.stringify({action:'void',id:entry.id,version:entry.version})});ctx.close();ctx.notify('Movimiento anulado.');await load();}
        catch(problem){fail((problem as Error).message);}
        finally{busy=false;}})();
    });
    form.querySelector<HTMLInputElement|HTMLSelectElement>(entry?'input[name=amount]':'select[name=category]')?.focus();
  }
  root.querySelector<HTMLButtonElement>('#cash-flow-new')!.onclick=()=>edit(null);
  root.querySelector<HTMLButtonElement>('#cash-flow-refresh')!.onclick=()=>void load();
  void load();
  return {reload:load};
}
