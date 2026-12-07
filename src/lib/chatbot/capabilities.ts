export const assistantRoutes=[
 {id:'overview',label:'Inicio',section:'overview',aliases:['inicio','vista general','home']},
 {id:'tasks',label:'Tareas y tableros',section:'tasks',aliases:['tareas','tableros','proyectos']},
 {id:'pages',label:'Notas',section:'pages',aliases:['notas']},
 {id:'canvas',label:'Espacios',section:'canvas',aliases:['espacios','lienzo']},
 {id:'calendar',label:'Calendario',section:'calendar',aliases:['calendario','eventos']},
 {id:'files',label:'Archivos',section:'files',aliases:['archivos','adjuntos']},
 {id:'analytics',label:'Ventas y métricas',section:'analytics',aliases:['ventas','metricas','estadisticas','tienda']},
 {id:'orders',label:'Pedidos',section:'orders',aliases:['pedidos','ordenes']},
 {id:'customers',label:'Clientes de la tienda',section:'customers',aliases:['clientes de la tienda','clientes']},
 {id:'documents',label:'Documentos de empresa',section:'documents',aliases:['documentos','documentos de empresa']},
 {id:'team',label:'Equipo',section:'team',aliases:['equipo','colaboradores','miembros']},
 {id:'polls',label:'Encuestas',section:'team',aliases:['encuestas','votaciones']},
 {id:'vault',label:'Accesos',section:'vault',aliases:['accesos','boveda']},
 {id:'settings',label:'Ajustes del negocio',section:'settings',aliases:['ajustes','configuracion','ajustes del negocio']},
 {id:'integrations',label:'Integraciones',section:'integrations',aliases:['integraciones','conexiones']},
 {id:'profile',label:'Mi perfil',section:'profile',aliases:['perfil','mi perfil','mi cuenta']},
 {id:'reservations',label:'Agendamiento',section:'calendar',aliases:['agendamiento','reservas','agenda de atencion']},
 ...[['agenda','Agenda'],['service','Servicios'],['package','Paquetes'],['extra','Extras'],['category','Categorías'],['professional','Profesionales'],['location','Sucursales'],['resource','Recursos'],['customer','Clientes de agenda'],['settings','Configuración de agenda']].map(([key,label])=>({id:'schedule:'+key,label,section:'calendar',aliases:[label.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()]})),
] as const;
export const assistantCreateActions=['new-page','new-task','new-board','new-space','new-event','new-member','new-access','new-booking'] as const;
export const normalizeIntent=(text:string)=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
export function navigationIntent(text:string):{question:string}|{route:string;label:string}|null{
 const q=normalizeIntent(text).replace(/^(?:por favor\s+)?(?:quiero|necesito|puedes)\s+/,'');
 if(/\b(?:contabilidad|tributari\w*|facturas?|boletas?)\b/.test(q))return {question:'Contabilidad todavía no está disponible en Órbita. ¿Quieres trabajar con ventas, proyectos, empresa o agendamiento?'};
 const match=/^(?:abre|abrir|muestra|mostrar|ver|ve a|ir a|entra a|gestiona|gestionar|administra|administrar|configura|configurar)\s+(?:el |la |los |las |mis? |seccion de )?(.+?)[.!?]*$/.exec(q);
 if(!match)return null;
 const name=match[1].trim();
 const route=assistantRoutes.find(route=>route.aliases.some(alias=>alias===name));
 return route?{route:route.id,label:route.label}:null;
}
export function extraCreateIntent(text:string){
 const match=/^(?:invita(?:r)?|agrega(?:r)?|crea(?:r)?|nuev[oa]|agenda(?:r)?)\s+(?:(?:a\s+)?(?:un|una)\s+|a\s+)?(miembro|colaborador|persona|acceso|reserva|hora|cita)\b\s*(.*)$/i.exec(text.trim());
 if(!match)return null;
 return {action:({miembro:'new-member',colaborador:'new-member',persona:'new-member',acceso:'new-access',reserva:'new-booking',hora:'new-booking',cita:'new-booking'} as const)[normalizeIntent(match[1]) as 'miembro'],title:match[2].slice(0,120)};
}
export type AssistantOperation={type:'sales';query:string}|{type:'navigate';route:string}|{type:'create';action:string;title:string}|{type:'search';kind:'nota'|'tarea'|'espacio'|'evento';query:string;operation:'abrir'|'modificar'|'eliminar'};
export function validAssistantOperation(value:unknown):value is AssistantOperation{
 if(!value||typeof value!=='object')return false;
 const op=value as Record<string,unknown>,short=(v:unknown,max:number)=>typeof v==='string'&&v.length<=max;
 if(op.type==='sales')return short(op.query,400);
 if(op.type==='navigate')return assistantRoutes.some(route=>route.id===op.route);
 if(op.type==='create')return assistantCreateActions.some(action=>action===op.action)&&short(op.title,120);
 return op.type==='search'&&['nota','tarea','espacio','evento'].includes(String(op.kind))&&['abrir','modificar','eliminar'].includes(String(op.operation))&&short(op.query,120);
}

export type TaskChange={status?:'todo'|'doing'|'done';due?:string};
export function taskChangeIntent(text:string,today:string):{query:string;patch:TaskChange}|null{
 const q=normalizeIntent(text),original=text.trim();
 let status:TaskChange['status'];
 if(/^(?:completa(?:r)?|termina(?:r)?)\b|^marca(?:r)?.*(?:completad|hecha)/.test(q))status='done';
 else if(/^(?:pon|poner|mueve|mover|marca|marcar).*en progreso/.test(q))status='doing';
 else if(/^(?:reabre|reabrir|pon|poner|marca|marcar).*pendiente/.test(q))status='todo';
 const schedule=/^(?:reprograma(?:r)?|pospone(?:r)?|mueve|mover)\b/.test(q)&&/\bpara\b/.test(q);
 if(!status&&!schedule)return null;
 const patch:TaskChange={};if(status)patch.status=status;
 if(schedule){
  if(/pasado manana/.test(q))patch.due=new Date(Date.parse(today+'T12:00:00Z')+2*86400000).toISOString().slice(0,10);
  else if(/manana/.test(q))patch.due=new Date(Date.parse(today+'T12:00:00Z')+86400000).toISOString().slice(0,10);
  else if(/hoy/.test(q))patch.due=today;
  else {const date=q.match(/\d{4}-\d{2}-\d{2}/)?.[0];if(!date||!Number.isFinite(Date.parse(date+'T12:00:00Z'))||new Date(date+'T12:00:00Z').toISOString().slice(0,10)!==date)return null;patch.due=date;}
 }
 const query=original.replace(/^(?:completar?|terminar?|marcar?|pon(?:er)?|mover?|mueve|reabre|reabrir|reprogramar?|posponer?)\s*/i,'').replace(/^(?:la |esta |esa )?(?:tarea\s+)?/i,'').replace(/\s+(?:como completada|como hecha|en progreso|como pendiente|para\s+.+)$/i,'').replace(/^["«]+|["».!?]+$/g,'').trim();
 return {query:/^(?:esta|esa|tarea|la tarea|esta tarea|esa tarea)$/i.test(query)?'':query,patch};
}
export function isNewAssistantRequest(text:string){
 const q=normalizeIntent(text);
 return /^(?:mis?\b|que\b|cuant\w*\b|como\b|donde\b|ver\b|muestra\w*\b|consulta\w*\b|ventas?\b|ingresos\b|eventos?\s+de\b|tareas?\s+(?:de|vencidas|pendientes)\b|resumen\b|crea\w*\b|agrega\w*\b|edita\w*\b|modifica\w*\b|elimina\w*\b|borra\w*\b|abre\b|abrir\b|invita\w*\b|agenda\w*\b)/.test(q);
}
