import {uiIcon} from '@/lib/saas/icons';
import type {LocalResult,ResultList} from '@/lib/chatbot/local';
const iconNames={nota:'note',tarea:'tasks',espacio:'grid',evento:'calendar'} as const;
export function contentIcon(kind:keyof typeof iconNames){
  const icon=document.createElement('span');icon.className='chat-item-icon';icon.innerHTML=uiIcon(iconNames[kind],16);icon.setAttribute('aria-hidden','true');return icon;
}
export function personAvatar(person:{name:string;avatarData?:string}){
  const avatar=document.createElement('span');avatar.className='chat-person-avatar';avatar.setAttribute('aria-hidden','true');
  avatar.textContent=person.name.trim().split(/\s+/).slice(0,2).map(part=>part[0]).join('').toUpperCase();
  if(person.avatarData&&/^data:image\/(?:png|jpeg|webp);base64,/.test(person.avatarData)){
    const image=document.createElement('img');image.src=person.avatarData;image.alt='';image.onerror=()=>image.remove();avatar.append(image);
  }
  return avatar;
}
export function resultCard(result:LocalResult,onSelect:(kind:ResultList['kind'],title:string)=>void,onView:(view:string)=>void){
  const card=document.createElement('article');card.className='chat-result-card';
  const heading=document.createElement('header'),title=document.createElement('strong'),meta=document.createElement('small');
  const list=result.list,metrics=result.metrics;
  title.textContent=list?.title||'Ventas de tu tienda';meta.textContent=list?String(list.total):metrics?.period||'';heading.append(title,meta);card.append(heading);
  if(list){
    if(!list.total){const empty=document.createElement('p');empty.className='chat-result-empty';empty.textContent='No hay elementos para esta consulta.';card.append(empty);}
    const rows=document.createElement('ul');rows.className='chat-result-list';
    for(const item of list.items.slice(0,5)){
      const li=document.createElement('li'),row=document.createElement('button');row.type='button';row.onclick=()=>onSelect(list.kind,item.title);
      const copy=document.createElement('span');copy.className='chat-result-copy';const name=document.createElement('span');name.textContent=item.title;copy.append(name);
      const detail=document.createElement('small');
      const date=item.date&&/^\d{4}-\d{2}-\d{2}$/.test(item.date)?new Intl.DateTimeFormat('es-CL',{day:'numeric',month:'short'}).format(new Date(item.date+'T12:00:00')):item.date;
      detail.textContent=[item.status,date,item.detail].filter(Boolean).join(' · ');if(detail.textContent)copy.append(detail);
      const arrow=document.createElement('span');arrow.textContent='›';arrow.className='chat-result-arrow';arrow.setAttribute('aria-hidden','true');row.append(contentIcon(list.kind),copy,arrow);li.append(row);rows.append(li);
    }
    card.append(rows);
    if(list.total>Math.min(5,list.items.length)){const more=document.createElement('small');more.textContent=`Mostrando ${Math.min(5,list.items.length)} de ${list.total}`;card.append(more);}
    const all=document.createElement('button');all.type='button';all.className='chat-result-more';all.textContent='Ver '+({tarea:'todas mis tareas',nota:'todas las notas',evento:'el calendario',espacio:'todos los espacios'}[list.kind]);all.onclick=()=>onView({tarea:'tasks',nota:'pages',evento:'calendar',espacio:'canvas'}[list.kind]);card.append(all);
  }
  if(metrics){
    const source=document.createElement('small');source.className='chat-result-source';source.textContent=metrics.demo?'Datos de ejemplo':'WooCommerce · Datos del panel';card.append(source);
    const range=document.createElement('small');range.className='chat-result-source';range.textContent=metrics.from&&metrics.to?metrics.from+' al '+metrics.to:'';card.append(range);
    const stats=document.createElement('dl');stats.className='chat-metric-stats';
    const showMoney=metrics.showMoney!==false;
    const change=metrics.salesChange;
    const salesValue=showMoney?new Intl.NumberFormat('es-CL',{style:'currency',currency:metrics.currency}).format(metrics.sales):typeof change==='number'&&Number.isFinite(change)?new Intl.NumberFormat('es-CL',{maximumFractionDigits:1,signDisplay:'exceptZero'}).format(change)+' %':'Sin comparación';
    for(const [label,value] of [['Ventas',salesValue],['Pedidos',new Intl.NumberFormat('es-CL').format(metrics.orders)]]){
      const cell=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=value;cell.append(dt,dd);
      if(label==='Ventas'){
        const series=metrics.series.filter(point=>Number.isFinite(point.value));
        if(series.length){
          const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 80 32');svg.setAttribute('role','img');svg.setAttribute('aria-label','Evolución relativa de las ventas');svg.classList.add('chat-metric-spark');
          const max=Math.max(...series.map(p=>p.value)),min=Math.min(...series.map(p=>p.value));
          if(series.length>1){
            const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',series.map((p,i)=>`${i?'L':'M'}${3+i*74/(series.length-1)} ${max===min?16:29-(p.value-min)/(max-min)*26}`).join(' '));path.setAttribute('fill','none');path.setAttribute('stroke','currentColor');path.setAttribute('stroke-width','2');svg.append(path);
          }else{const point=document.createElementNS(svg.namespaceURI,'circle');point.setAttribute('cx','40');point.setAttribute('cy','16');point.setAttribute('r','3');point.setAttribute('fill','currentColor');svg.append(point);}
          cell.append(svg);
        }
        const hint=document.createElement('small');hint.textContent=showMoney?'Total del período':'Variación vs. período anterior';cell.append(hint);
      }
      stats.append(cell);
    }card.append(stats);
    const more=document.createElement('button');more.type='button';more.className='chat-result-more';more.textContent='Ver detalle de ventas';more.onclick=()=>onView('analytics');card.append(more);
  }
  return card;
}
