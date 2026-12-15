import {escape} from '@/components/ui/html';
const panel=document.querySelector<HTMLElement>('#notifications-panel');
if(panel){
 const trigger=document.querySelector<HTMLButtonElement>('#notifications-trigger')!;
 const content=document.querySelector<HTMLElement>('#notifications-content')!;
 const badge=document.querySelector<HTMLElement>('#notifications-count')!;
 let pending=false;
 async function refresh(){if(pending)return;pending=true;try{
 const response=await fetch('/api/saas/notifications');const data=await response.json();if(!response.ok)throw Error(data.error||'No pudimos consultar las notificaciones.');
 const unread=Number(data.unread??data.docs.filter((n:any)=>!n.readAt).length);badge.hidden=!unread;badge.textContent=unread>99?'99+':String(unread);trigger.setAttribute('aria-label',unread?`Notificaciones: ${unread} sin leer`:'Notificaciones');
 content.innerHTML=data.docs.length?`<ul class="notification-list">${data.docs.map((n:any)=>`<li class="${n.readAt?'':'notification-unread'}"><p>${escape(n.text)}</p><time>${escape(new Date(n.createdAt).toLocaleString('es-CL',{dateStyle:'short',timeStyle:'short'}))}</time>${n.readAt?'<span class="notification-read">Leída</span>':`<button class="text-button" data-read-notification="${escape(n.id)}">Marcar como leída</button>`}</li>`).join('')}</ul>`:'<div class="notification-empty"><strong>No tienes notificaciones</strong><p>Los avisos sobre tu agenda aparecerán aquí.</p></div>';
 }catch(error){content.innerHTML=`<p role="alert">${escape((error as Error).message)}</p><button class="text-button" data-notification-retry>Reintentar</button>`;}finally{pending=false;}}
 panel.addEventListener('toggle',event=>{if((event as ToggleEvent).newState==='open')void refresh();});
 panel.addEventListener('click',async event=>{const button=(event.target as HTMLElement).closest<HTMLButtonElement>('button');if(button?.hasAttribute('data-notification-retry'))void refresh();if(!button?.dataset.readNotification)return;button.disabled=true;try{const response=await fetch('/api/saas/notifications',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:button.dataset.readNotification})});if(!response.ok)throw Error('No pudimos actualizar la notificación.');await refresh();}catch(error){button.disabled=false;button.textContent=(error as Error).message;}});
 void refresh();
 if(new URLSearchParams(location.search).get('notificaciones')==='1'){panel.showPopover();const url=new URL(location.href);url.searchParams.delete('notificaciones');history.replaceState(history.state,'',url);}
}
