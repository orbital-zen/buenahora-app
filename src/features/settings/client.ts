import {schedulingSection,schedulingPath} from '@/features/appointments/catalog/navigation';
import {installAccount} from './account-client';
const root=document.querySelector<HTMLElement>('[data-management]');
async function initialize(){
if(root && root.dataset.allowed==='true') {
 const dialog=root.querySelector<HTMLDialogElement>('#editor-dialog')!;
 let restore:HTMLElement|null=null;
 const close=()=>{dialog.close();restore?.focus();};
 const modal=(html:string)=>{restore=document.activeElement as HTMLElement;root.querySelector('#dialog-content')!.innerHTML=html;if(!dialog.open)dialog.showModal();};
 const notify=(text:string)=>{root.querySelector('#management-notice')!.textContent=text;};
 root.querySelector('[data-management-close]')?.addEventListener('click',close);
 dialog.addEventListener('click',event=>{if(event.target===dialog)close();});
 const api=async(path:string,init:RequestInit={})=>{const response=await fetch('/api/saas/'+path,{...init,headers:{'Content-Type':'application/json',...init.headers}});const body=await response.json();if(!response.ok)throw Error(body.error||'No pudimos completar la solicitud.');return body;};
 const actor=JSON.parse(root.dataset.user||'null');
 const area=root.dataset.management;
 if(area==='clinical-records')return;
 if(area==='cash-flow'){const {installCashFlow}=await import('../../../modules/cash-flow/client');installCashFlow({modal,close,notify});return;}
 if(area==='reservations') {const {installReservations}=await import('@/features/appointments/catalog/client');const panel=root.querySelector<HTMLElement>('[data-panel=reservations]')!;panel.hidden=false;const reservations=installReservations({modal,close,notify,navigate:()=>{history.pushState({},'',schedulingPath(reservations.section()));}});const select=()=>{reservations.setSection(schedulingSection(location.pathname)||"dashboard");reservations.render();};select();window.addEventListener('popstate',select);}
 else if(area==='patients'){const {installPatients}=await import('../../../modules/patients/client');root.querySelector<HTMLElement>('[data-panel=reservations]')!.hidden=false;installPatients({modal,close,notify,navigate:()=>{}});}
 else if(area==='billing'){const {installBilling}=await import('@/features/billing/client');const billing=installBilling({cloud:()=>true,identity:()=>actor.workspace+':'+actor.id});billing.render();}
 else if(area==='files'){const {installWorkspaceFiles}=await import('@/features/documents/client');const files=installWorkspaceFiles({actor:()=>actor,cloud:()=>true,api,modal,close,notify});files.render('files');}
 else void installAccount(area!,api,notify);
}

}
void initialize();
