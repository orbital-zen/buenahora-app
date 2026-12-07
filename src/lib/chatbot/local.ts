export type LocalContext = {
  date:string;
  commerce?:{sales:number;orders:number;currency:string;period:string;demo:boolean;showMoney?:boolean;salesChange?:number|null;from?:string;to?:string;series:{label:string;value:number}[]};
  tasks:{title:string;status:string;due?:string}[];
  notes:{title:string;excerpt:string}[];
  spaces:{name:string}[];
  events:{title:string;date:string;time?:string}[];
};
export type ResultList={kind:"nota"|"tarea"|"evento"|"espacio";title:string;total:number;items:{title:string;detail?:string;date?:string;status?:string}[]};
export type LocalResult = {text:string;list?:ResultList;metrics?:NonNullable<LocalContext["commerce"]>;briefing?:{date:string;overdue:LocalContext["tasks"];today:LocalContext["tasks"];events:LocalContext["events"]};action?:string;title?:string;view?:string;command?:{kind:"nota"|"tarea"|"espacio"|"evento";operation:"abrir"|"modificar"|"eliminar";query:string}};
const normalize=(text:string)=>text.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
const help="Puedo preparar notas, tareas, tableros, espacios y eventos; abrir secciones; mostrar pendientes y eventos de hoy; y buscar en tus notas. Prueba «crear tarea Revisar stock», «mis pendientes», «eventos de hoy» o «buscar nota campaña».";
export function localReply(text:string,context:LocalContext):LocalResult|null {
  text=text.trim().replace(/^(?:por favor[, ]+)?(?:quiero|necesito|puedes|podrias|ayudame a)\s+/i,"").replace(/\s+por favor[.!]?$/i,"");
  const query=normalize(text);
  if(/^(resumen del dia|mi dia|que tengo hoy|resumen de hoy)[?.!]*$/.test(query)) {
    const pending=context.tasks.filter(t=>t.status!=="done");
    const overdue=pending.filter(t=>t.due&&t.due<context.date);
    const today=pending.filter(t=>t.due===context.date);
    const events=context.events.filter(e=>e.date===context.date).sort((a,b)=>(a.time||"").localeCompare(b.time||""));
    return {briefing:{date:context.date,overdue,today,events},text:"Tu día · "+context.date+"\n"+overdue.length+" tareas vencidas · "+today.length+" para hoy · "+events.length+" eventos\n"+[...overdue.slice(0,4).map(t=>"• Vencida: "+t.title),...today.slice(0,4).map(t=>"• Hoy: "+t.title),...events.slice(0,6).map(e=>"• "+(e.time||"Todo el día")+" · "+e.title)].join("\n")};
  }
  if(/ventas?|vendido|facturad[oa]|ingresos|cuantos pedidos|cuantas ordenes/.test(query)) {
    if(!context.commerce)return {text:"No hay métricas de ventas disponibles para tu cuenta en este momento. Abre Ventas para revisar la conexión y el período.",view:"analytics"};
    return {text:"Ventas · "+context.commerce.period,metrics:context.commerce};
  }
  const entity=/^(abrir|abre|ver|buscar|busca|seleccionar|selecciona|elige|elegir|muestra|muestrame|editar|edita|modificar|modifica|eliminar|elimina|borrar|borra)\s+(?:(?:la|el|una|un|mis|mi)\s+)?(notas?|tareas?|espacios?|eventos?)\b\s*(.*)$/i.exec(text);
  if(entity) {
    const kind=entity[2].toLowerCase().replace(/s$/,"") as "nota"|"tarea"|"espacio"|"evento";
    const verb=normalize(entity[1]);
    return {text:"Elige "+(kind==="nota"?"la nota":kind==="tarea"?"la tarea":kind==="evento"?"el evento":"el espacio")+" que necesitas.",command:{kind,operation:/^(editar|edita|modificar|modifica)$/.test(verb)?"modificar":/^(eliminar|elimina|borrar|borra)$/.test(verb)?"eliminar":"abrir",query:entity[3].trim().replace(/^["«]+|["»]+$/g,"")}};
  }
  const shortcut=/^@(nota|tarea|espacio|evento)\s*(crear|abrir|ver|modificar|editar|eliminar|borrar)?\s*(.*)$/i.exec(text.trim());
  if(shortcut) {
    const kind=shortcut[1].toLowerCase() as "nota"|"tarea"|"espacio"|"evento",operation=(shortcut[2]||"").toLowerCase();
    const name=shortcut[3].trim().replace(/^["«]+|["»]+$/g,"");
    if(!operation) return {text:"Elige un elemento o crea uno nuevo.",command:{kind,operation:"abrir",query:name}};
    if(operation==="crear") return {text:"Revisa los datos antes de guardar.",action:{"nota":"new-page","tarea":"new-task","espacio":"new-space","evento":"new-event"}[kind],title:name.slice(0,120)};
    return {text:name?"Selecciona el elemento exacto.":"Elige el elemento que quieres "+operation+".",command:{kind,operation:operation==="ver"?"abrir":operation==="editar"?"modificar":operation==="borrar"?"eliminar":operation as "abrir"|"modificar"|"eliminar",query:name}};
  }

  const create=/^(?:crea(?:r|me)?|agrega(?:r|me)?|nuev[oa])\s+(?:(?:un|una)\s+)?(nota|tarea|tablero|espacio|evento)\b\s*(.*)$/i.exec(text.trim());
  if(create) {
    const names:Record<string,string>={nota:"new-page",tarea:"new-task",tablero:"new-board",espacio:"new-space",evento:"new-event"};
    const type=normalize(create[1]),title=create[2].replace(/^(?:llamad[oa]|titulad[oa]|con (?:el )?(?:nombre|titulo))\s*/i,"").replace(/^[:\s"'«]+|["'»]+$/g,"").slice(0,120);
    return {text:"Abre el formulario para revisar los datos y guardar tu "+type+".",action:names[type],title};
  }
  const open=/^(?:abre|abrir|ir a|muestra|mostrar)\s+(?:mis?\s+|las?\s+|los?\s+)?(.+)$/.exec(query);
  const views:Record<string,string>={inicio:"overview",espacios:"canvas",tareas:"tasks",notas:"pages",calendario:"calendar",archivos:"files",pedidos:"orders",documentos:"documents",agendamiento:"reservations",contabilidad:"accounting",configuracion:"settings"};
  if(open && views[open[1]]) return {text:"Puedes abrir "+open[1]+" desde aquí.",view:views[open[1]]};
  if(/pendientes|tareas.*(?:hoy|vencid)|(?:hoy|vencid).*tareas/.test(query)) {
    let tasks=context.tasks.filter(task=>task.status!=="done");
    if(/vencid/.test(query))tasks=tasks.filter(task=>task.due && task.due<context.date);
    else if(/hoy/.test(query))tasks=tasks.filter(task=>task.due===context.date);
    return {list:{kind:"tarea",title:/vencid/.test(query)?"Tareas vencidas":/hoy/.test(query)?"Tareas de hoy":"Tus pendientes",total:tasks.length,items:tasks.slice(0,10).map(t=>({title:t.title,date:t.due,status:t.due&&t.due<context.date?"Vencida":t.due===context.date?"Hoy":"Pendiente"}))},text:tasks.length?"Tareas disponibles que coinciden:\n"+tasks.slice(0,10).map(t=>"• "+t.title+(t.due?" · "+t.due:"")).join("\n")+(tasks.length>10?"\nAbre Tareas para ver las demás.":""):"No encontré tareas que coincidan entre los datos a los que tienes acceso."};
  }
  if(/eventos|reuniones|mi agenda/.test(query)) {
    const events=context.events.filter(event=>/hoy/.test(query)?event.date===context.date:event.date>=context.date).sort((a,b)=>(a.date+(a.time||"")).localeCompare(b.date+(b.time||"")));
    return {list:{kind:"evento",title:/hoy/.test(query)?"Eventos de hoy":"Próximos eventos",total:events.length,items:events.slice(0,10).map(e=>({title:e.title,date:e.date,detail:e.time||"Todo el día"}))},text:events.length?"Eventos disponibles:\n"+events.slice(0,10).map(e=>"• "+e.title+" · "+e.date+(e.time?" "+e.time:"")).join("\n"):"No encontré eventos para ese período entre los datos disponibles."};
  }
  const search=/^(?:busca(?:r)?|encuentra)\s+(?:notas?\s+)?(.+)$/.exec(query);
  if(search) {
    const notes=context.notes.filter(note=>normalize(note.title+" "+note.excerpt).includes(search[1]));
    return {list:{kind:"nota",title:"Notas que coinciden",total:notes.length,items:notes.slice(0,8).map(n=>({title:n.title,detail:n.excerpt.slice(0,140)}))},text:notes.length?"Notas que coinciden:\n"+notes.slice(0,8).map(note=>"• "+note.title+(note.excerpt?"\n"+note.excerpt.slice(0,140):"")).join("\n"):"No encontré notas que coincidan con «"+search[1]+"»."};
  }
  if(/^(hola|buenas|ayuda|que puedes hacer|gracias)[!?.\s]*$/.test(query)) return {text:help};
  return null;
}
