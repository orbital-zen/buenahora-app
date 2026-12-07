import {navigationIntent,extraCreateIntent,taskChangeIntent,isNewAssistantRequest,validAssistantOperation,assistantCreateActions,type TaskChange,type AssistantOperation} from "@/lib/chatbot/capabilities";
import {salesRequest,type SalesRequest} from "@/lib/chatbot/sales-request";
import {contentIcon,personAvatar,resultCard} from "./workspace-chat-cards";
import {entitySuggestions} from "@/lib/chatbot/entity-suggestions";
import {uiIcon} from "@/lib/saas/icons";
import {parseReminderCommand,reminderQuestion,answerReminder,type ReminderDraft} from "@/lib/chatbot/reminder-command";
import {installChatSwipe} from "./chat-swipe";
import {installChatReminders,type ReminderContext} from "./workspace-chat-reminders";
import {localReply,type LocalContext,type LocalResult} from "@/lib/chatbot/local";
type Command=NonNullable<LocalResult["command"]>;
type Kind=Command["kind"];
type Choice={id:string;title:string;scope:string;writable?:boolean};
type Proposal={action:string;title:string};
type ChatContext={
  context:()=>LocalContext;
  commerce:(request:SalesRequest)=>Promise<NonNullable<LocalContext["commerce"]>>;
  showMoney:()=>boolean;
  capabilities:()=>readonly {id:string;label:string}[];
  navigate:(route:string)=>void;
  updateTask:(id:string,patch:TaskChange)=>void;
  open:(view:string)=>void;
  resolve:(command:Command)=>Choice[];
  manage:(command:Command,id:string)=>void;
  prepare:(proposal:Proposal)=>void|Promise<void>;
  canCreate:(kind:Kind)=>boolean;
  owner:boolean;
  demo:boolean;
  reminders:ReminderContext;
};
const labels:Record<Kind,string>={nota:"Notas",tarea:"Tareas",espacio:"Espacios",evento:"Eventos"};
const createActions:Record<Kind,string>={nota:"new-page",tarea:"new-task",espacio:"new-space",evento:"new-event"};
export function installWorkspaceChat(ctx:ChatContext) {
  const host=document.createElement("aside");
  host.className="workspace-chat";
  host.innerHTML=`
    <button class="chat-launcher" aria-label="Abrir Órbita" aria-expanded="false">✳ <span>Órbita</span></button>
    <section class="chat-panel" aria-label="Asistente Órbita" hidden>
      <header><div><span class="chat-brand-symbol" aria-hidden="true">✳</span><strong>Órbita</strong></div><button type="button" class="chat-close" aria-label="Cerrar Órbita">×</button></header>
      <div class="chat-messages" role="log" aria-live="polite"></div>
      <section class="chat-picker" aria-label="Seleccionar elemento" hidden>
        <div class="chat-picker-heading"><button type="button" class="chat-back" aria-label="Volver a la conversación">←</button><strong></strong></div>
        <input type="search" aria-label="Buscar elementos" placeholder="Buscar por nombre…" autocomplete="off">
        <div class="chat-picker-results"></div>
        <button type="button" class="chat-picker-create">Crear nuevo</button>
      </section>
      <form>
        <div class="chat-composer">
        <section class="chat-selected" aria-label="Elemento seleccionado" hidden></section>
        <section class="chat-people-selected" aria-label="Personas mencionadas" hidden></section>
        <textarea id="pixi-message" aria-label="Tu consulta" maxlength="4000" rows="2" placeholder="Usa @ para ver las opciones" required></textarea>
        <footer><div class="chat-quick-carousel"><div class="chat-quick" role="group" aria-label="Accesos del asistente"></div><button type="button" class="chat-quick-next" aria-label="Más accesos">›</button></div><button type="submit" class="chat-send" aria-label="Enviar consulta"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 19 0-14m-6 6 6-6 6 6"/></svg></button></footer><span class="chat-status" role="status"></span>
        </div>
        <div class="chat-completions" role="listbox" aria-label="Opciones y personas" hidden></div>
        <details class="chat-settings"><summary>Opciones de IA</summary>
          <label class="chat-context"><input type="checkbox" id="pixi-use-ai"> Usar IA para consultas elaboradas</label>
          <label class="chat-context"><input type="checkbox" id="pixi-context"> Compartir títulos y extractos del negocio</label>
          <small class="chat-privacy">Las acciones y búsquedas se resuelven aquí. Al activar IA, tu consulta y el contexto que autorices se envían al proveedor configurado.</small>
        </details>
      </form>
    </section>`;
  if(!ctx.owner) host.querySelector(".chat-settings")?.remove();
  document.body.append(host);
  const get=<T extends HTMLElement>(selector:string)=>host.querySelector<T>(selector)!;
  const launcher=get<HTMLButtonElement>(".chat-launcher"),panel=get<HTMLElement>(".chat-panel");
  const input=get<HTMLTextAreaElement>("textarea"),form=get<HTMLFormElement>("form"),log=get<HTMLElement>(".chat-messages");
  const send=get<HTMLButtonElement>('button[type="submit"]'),status=get<HTMLElement>(".chat-status");
  const picker=get<HTMLElement>(".chat-picker"),search=get<HTMLInputElement>(".chat-picker input");
  const results=get<HTMLElement>(".chat-picker-results"),selectedBox=get<HTMLElement>(".chat-selected");
  const completions=get<HTMLElement>(".chat-completions");
  const messages:{role:string;content:string}[]=[];
  let selection:{kind:Kind;item:Choice}|undefined;
  let pickerCommand:Command={kind:"nota",operation:"abrir",query:""};
  let completionIndex=-1;
  let controller:AbortController|undefined;
  let pendingReminder:ReminderDraft|undefined;
  let pendingCreate:{action:string}|undefined;
  const mentionedPeople=new Map<string,string>();
  let suggestionRequest=0;
  let welcomeOnly=true;
  let lastTopic="";
  let aiStatusChecked=false,aiReady=false;
  const checkAI=async()=>{
    if(aiStatusChecked||!ctx.owner)return;aiStatusChecked=true;
    try{
      const response=await fetch("/api/workspace/chat",{headers:{Accept:"application/json"}});
      const data=await response.json();aiReady=!!data.available;
      const toggle=host.querySelector<HTMLInputElement>("#pixi-use-ai");
      if(toggle){toggle.disabled=!aiReady;if(!toggle.dataset.userChoice)toggle.checked=aiReady;}
      const help=host.querySelector<HTMLElement>(".chat-privacy");
      if(help)help.textContent=aiReady?"OpenAI está conectado. Las consultas elaboradas usan este modelo; compartir títulos y extractos es opcional. Las operaciones siguen sujetas a tus permisos.":"Conecta OpenAI en Integraciones para habilitar razonamiento generativo. Las consultas y acciones locales siguen disponibles.";
    }catch{aiStatusChecked=false;}
  };
  host.querySelector<HTMLInputElement>("#pixi-use-ai")?.addEventListener("change",event=>{(event.target as HTMLInputElement).dataset.userChoice="true";});
  document.addEventListener("orbita:ai-connection",()=>{aiStatusChecked=false;void checkAI();});
  let pendingTaskChange:TaskChange|undefined;
  let pendingTaskApply:(()=>void)|undefined;
  const metricCards=new Map<HTMLElement,LocalResult>();
  const selectedPeople=new Map<string,{id:string;name:string;avatarData?:string}>();
  const peopleBox=get<HTMLElement>(".chat-people-selected");
  let peopleCache:ReturnType<ReminderContext["members"]>|undefined,peopleLoadedAt=0;
  const getPeople=()=>{
    if(!peopleCache||Date.now()-peopleLoadedAt>30000){peopleLoadedAt=Date.now();peopleCache=ctx.reminders.members().catch(error=>{peopleCache=undefined;throw error;});}
    return peopleCache;
  };
  const renderPeople=()=>{
    const atBottom=log.scrollHeight-log.scrollTop-log.clientHeight<24;
    peopleBox.replaceChildren();peopleBox.hidden=!selectedPeople.size;
    for(const [token,person] of selectedPeople){
      const chip=document.createElement("div");chip.className="chat-person-chip";
      const name=document.createElement("span");name.textContent=person.name;
      const remove=button("",()=>{selectedPeople.delete(token);renderPeople();input.focus();},"chat-person-remove");remove.setAttribute("aria-label","Quitar mención de "+person.name);
      remove.innerHTML='<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';
      chip.append(personAvatar(person),name,remove);peopleBox.append(chip);
    }
    if(atBottom)log.scrollTop=log.scrollHeight;
  };
  const setOpen=(open:boolean)=>{
    panel.hidden=!open;
    launcher.setAttribute("aria-expanded",String(open));
    if(!open){suggestionRequest++;hideCompletions();}
    if(open)void checkAI();
    if(open&&welcomeOnly){
      const briefing=localReply("mi dia",ctx.context())?.briefing;
      if(briefing){log.replaceChildren();renderBriefing(briefing);log.scrollTop=0;}
    }
    if(open) (panel.querySelector<HTMLInputElement>(".chat-picker:not([hidden]) input,.chat-reminders:not([hidden]) input")||input).focus();else launcher.focus();
  };
  const append=(text:string,role="assistant")=>{
    const p=document.createElement("p");p.className="chat-message "+role;p.textContent=ctx.showMoney()?text:text.replace(/(?:[$€£]\s?[\d.,]+(?:\s?(?:CLP|USD|EUR))?|[\d.,]+\s(?:CLP|USD|EUR))/g,"Monto oculto");log.append(p);if(role==="user"||role==="assistant"){messages.push({role,content:p.textContent||""});if(messages.length>50)messages.splice(0,messages.length-50);}log.scrollTop=log.scrollHeight;
  };
  const makeResult=(local:LocalResult)=>{
    const result=local.metrics?{...local,metrics:{...local.metrics,showMoney:ctx.showMoney()}}:local;
    if(local.list)messages.push({role:"assistant",content:local.list.title+": "+local.list.items.map(item=>item.title).join(", ")});
    const card=resultCard(result,(kind,title)=>{
      const choices=ctx.resolve({kind,operation:"abrir",query:title}).filter(item=>item.title===title);
      if(choices.length===1)select(kind,choices[0]);else openPicker(kind,"abrir",title);
    },view=>{setOpen(false);ctx.open(view);});
    if(local.metrics)metricCards.set(card,local);
    return card;
  };
  document.addEventListener("orbita:money-visibility",()=>{
    for(const [card,result] of [...metricCards]){
      metricCards.delete(card);if(card.isConnected){const length=messages.length;card.replaceWith(makeResult(result));messages.length=length;}
    }
  });
  const safeContext=()=>{
    const context={...ctx.context(),selected:selection?{kind:selection.kind,id:selection.item.id,title:selection.item.title}:undefined,capabilities:ctx.capabilities()};
    if(context.commerce&&!ctx.showMoney()){
      const {sales,currency,series,...rest}=context.commerce;
      const max=Math.max(1,...series.map(p=>Math.abs(p.value)));
      return {...context,commerce:{...rest,showMoney:false,series:series.map(p=>({label:p.label,value:Math.round(p.value/max*100)}))}};
    }
    return context;
  };
  const renderBriefing=(briefing:NonNullable<LocalResult["briefing"]>)=>{
    const card=document.createElement("article");card.className="chat-briefing";
    const header=document.createElement("header"),title=document.createElement("strong"),date=document.createElement("small");title.textContent="Tu día";date.textContent=new Intl.DateTimeFormat("es-CL",{day:"numeric",month:"short"}).format(new Date(briefing.date+"T12:00:00"));const symbol=document.createElement("span");symbol.className="chat-day-symbol";symbol.innerHTML=uiIcon("sun",18);symbol.setAttribute("aria-hidden","true");header.append(symbol,title,date);card.append(header);
    const overview=document.createElement("p");overview.className="chat-day-overview";
    overview.textContent=briefing.overdue.length?`${briefing.overdue.length} ${briefing.overdue.length===1?"pendiente de días anteriores":"pendientes de días anteriores"}`:"Tus pendientes están al día";
    const agenda=document.createElement("p");agenda.className="chat-day-agenda";agenda.textContent=briefing.today.length||briefing.events.length?`Hoy: ${briefing.today.length} ${briefing.today.length===1?"tarea":"tareas"} y ${briefing.events.length} ${briefing.events.length===1?"evento":"eventos"}.`:"No hay tareas ni eventos programados para hoy.";card.append(overview,agenda);
    for(const [heading,items,kind] of [["Necesitan atención",briefing.overdue,"tarea"],["Para hoy",briefing.today,"tarea"],["En tu calendario",briefing.events,"evento"]] as const){
      if(!items.length)continue;const section=document.createElement("section"),h=document.createElement("h4");h.textContent=heading;section.append(h);
      for(const item of items.slice(0,2)){const row=button("",()=>{const choices=ctx.resolve({kind,operation:"abrir",query:item.title}).filter(choice=>choice.title===item.title);if(choices.length===1)select(kind,choices[0]);else openPicker(kind,"abrir",item.title);},"chat-briefing-item");const name=document.createElement("span");name.textContent=item.title;if("due" in item&&item.due){const due=document.createElement("small");due.className="chat-day-due";due.textContent=(heading==="Necesitan atención"?"Venció el ":"Para el ")+new Intl.DateTimeFormat("es-CL",{day:"numeric",month:"short"}).format(new Date(item.due+"T12:00:00"));name.append(due);}row.append(contentIcon(kind),name);if("time" in item&&item.time){const time=document.createElement("small");time.textContent=item.time;row.append(time);}section.append(row);}card.append(section);
    }
    if(!briefing.overdue.length&&!briefing.today.length&&!briefing.events.length){const empty=document.createElement("p");empty.textContent="Puedes crear una tarea o revisar tu calendario desde aquí.";card.append(empty);}
    card.append(button("Ver todas mis tareas",()=>{setOpen(false);ctx.open("tasks");},"chat-briefing-more"));log.append(card);log.scrollTop+=card.getBoundingClientRect().top-log.getBoundingClientRect().top-12;
  };
  const button=(label:string,action:()=>void,className="chat-proposal")=>{
    const el=document.createElement("button");el.type="button";el.className=className;el.textContent=label;el.onclick=action;return el;
  };
  const hideCompletions=()=>{suggestionRequest++;completions.hidden=true;input.setAttribute("aria-expanded","false");input.removeAttribute("aria-activedescendant");completionIndex=-1;};
  input.setAttribute("aria-controls","pixi-completions");
  input.setAttribute("aria-autocomplete","list");
  completions.id="pixi-completions";
  const execute=(command:Command,item:Choice)=>{
    setOpen(false);
    ctx.manage(command,item.id);
  };
  const select=(kind:Kind,item:Choice)=>{
    selection={kind,item};
    closePicker();hideCompletions();if(/^@(?:nota|tarea|espacio|evento)?(?:\s|$)/.test(input.value.trim()))input.value="";
    selectedBox.replaceChildren();
    const title=document.createElement("strong");title.textContent=item.title;
    const meta=document.createElement("small");meta.textContent=labels[kind];meta.className="chat-kind-pill";
    const copy=document.createElement("div");copy.className="chat-selected-copy";copy.append(contentIcon(kind),meta,title);copy.title=item.scope;
    const remove=button("",()=>{
      selection=undefined;selectedBox.hidden=true;input.placeholder="Usa @ para ver las opciones";input.focus();
    },"chat-remove-selection");
    remove.setAttribute("aria-label","Quitar selección");
    remove.innerHTML='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';
    selectedBox.append(copy,remove);
    const menu=document.createElement("details");menu.className="chat-context-actions";
    const summary=document.createElement("summary");summary.textContent="⋯";summary.setAttribute("aria-label","Acciones del elemento");menu.append(summary);
    const actions=document.createElement("div");actions.className="chat-selection-actions";
    actions.append(button("Abrir",()=>execute({kind,operation:"abrir",query:""},item)),button("Recordarme",()=>reminders.open(item.title)));
    if(item.writable!==false) actions.append(
      button("Editar",()=>execute({kind,operation:"modificar",query:""},item)),
      button(kind==="evento"?"Eliminar":"Enviar a papelera",()=>execute({kind,operation:"eliminar",query:""},item),"chat-trash-action")
    );
    menu.append(actions);selectedBox.append(menu);selectedBox.hidden=false;
    input.placeholder="Usa @ para ver las opciones";
    input.focus();
  };
  const renderPicker=()=>{
    pickerCommand.query=search.value;
    const choices=ctx.resolve(pickerCommand);
    get<HTMLButtonElement>(".chat-picker-create").hidden=!ctx.canCreate(pickerCommand.kind);
    results.replaceChildren();
    for(const choice of choices.slice(0,30)) {
      const row=button("",()=>{
        select(pickerCommand.kind,choice);
        if(pickerCommand.operation!=="abrir") execute({...pickerCommand},choice);
      },"chat-item");
      const name=document.createElement("span");name.textContent=choice.title;
      const scope=document.createElement("small");scope.textContent=choice.scope+(choice.writable===false?" · Solo lectura":"");
      row.disabled=pickerCommand.operation!=="abrir"&&choice.writable===false;
      const icon=document.createElement("span");icon.className="chat-item-icon";icon.innerHTML=uiIcon(({nota:"note",tarea:"tasks",espacio:"grid",evento:"calendar"} as const)[pickerCommand.kind],18);icon.setAttribute("aria-hidden","true");
      const copy=document.createElement("span");copy.className="chat-item-copy";copy.append(name,scope);const arrow=document.createElement("span");arrow.className="chat-item-arrow";arrow.textContent="›";arrow.setAttribute("aria-hidden","true");
      row.append(icon,copy,arrow);results.append(row);
    }
    if(!choices.length) {
      const empty=document.createElement("p");empty.textContent="No hay coincidencias. Prueba otro nombre o crea un elemento.";results.append(empty);
    }
    if(choices.length>30) {
      const more=document.createElement("small");more.textContent="Hay más resultados. Escribe para acotar la búsqueda.";results.append(more);
    }
  };
  const drawerState=(open:boolean)=>{
    panel.classList.toggle("chat-drawer-open",open);form.inert=open;log.inert=open;
    form.setAttribute("aria-hidden",String(open));log.setAttribute("aria-hidden",String(open));
  };
  const closePicker=()=>{picker.hidden=true;drawerState(false);selectedBox.hidden=!selection;input.focus();};
  const reminders=installChatReminders(host,ctx.reminders,()=>{picker.hidden=true;drawerState(true);},()=>{drawerState(false);selectedBox.hidden=!selection;input.focus();});
  const openPicker=(kind:Kind,operation:Command["operation"]="abrir",query="")=>{
    reminders.hide();log.hidden=false;
    pickerCommand={kind,operation,query};search.value=query;
    get<HTMLElement>(".chat-picker-heading strong").textContent=labels[kind]+(operation==="abrir"?"":operation==="modificar"?" · Editar":" · Eliminar");
    picker.hidden=false;drawerState(true);hideCompletions();renderPicker();search.focus();
  };
  get<HTMLButtonElement>(".chat-picker-heading button").onclick=closePicker;
  installChatSwipe(picker,closePicker);
  search.oninput=renderPicker;
  search.onkeydown=event=>{
    if(event.key==="ArrowDown") {event.preventDefault();results.querySelector<HTMLButtonElement>("button")?.focus();}
    if(event.key==="Escape") {event.stopPropagation();closePicker();}
  };
  results.onkeydown=event=>{
    const items=[...results.querySelectorAll<HTMLButtonElement>("button")];
    const index=items.indexOf(document.activeElement as HTMLButtonElement);
    if(event.key==="ArrowDown"||event.key==="ArrowUp") {
      event.preventDefault();items[Math.max(0,Math.min(items.length-1,index+(event.key==="ArrowDown"?1:-1)))]?.focus();
    }
  };
  get<HTMLButtonElement>(".chat-picker-create").onclick=()=>{
    closePicker();setOpen(false);
    ctx.prepare({action:createActions[pickerCommand.kind],title:search.value.trim().slice(0,120)});
  };
  const quick=get<HTMLElement>(".chat-quick");
  get<HTMLButtonElement>(".chat-quick-next").onclick=()=>{quick.scrollBy({left:quick.scrollLeft+quick.clientWidth>=quick.scrollWidth-2?-quick.scrollWidth:180,behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"instant":"smooth"});};
  const updateQuick=()=>{const carousel=quick.parentElement!;carousel.classList.toggle("has-more-right",quick.scrollLeft+quick.clientWidth<quick.scrollWidth-2);carousel.classList.toggle("has-more-left",quick.scrollLeft>2);};
  quick.addEventListener("scroll",updateQuick,{passive:true});new ResizeObserver(updateQuick).observe(quick);
  for(const kind of ["nota","tarea","espacio","evento"] as Kind[]) quick.append(button(labels[kind],()=>openPicker(kind),"chat-quick-button"));
  quick.append(button("Recordatorios",()=>reminders.open(),"chat-quick-button"));
  quick.append(button("Mi día",()=>{const draft=input.value;input.value="resumen del dia";form.requestSubmit();input.value=draft;},"chat-quick-button"));
  quick.append(button("Pendientes",()=>{const draft=input.value;input.value="mis pendientes";form.requestSubmit();input.value=draft;},"chat-quick-button"));
  const suggest=async()=>{
    const caret=input.selectionStart,prefix=input.value.slice(0,caret),match=/@([\p{L}\p{N}_.-]+)$/u.exec(prefix);
    const request=++suggestionRequest;
    if(!match){hideCompletions();return;}
    let entities=entitySuggestions(match[1]);
    if(entities.length&&!entitySuggestions(match[1],false).length){
      completions.hidden=true;input.setAttribute("aria-expanded","false");
      // An exact person name takes precedence over a guessed content type.
      const people=await getPeople().catch(()=>[]);
      if(request!==suggestionRequest)return;
      const nameKey=(value:string)=>value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[_.-]/g," ");
      const token=nameKey(match[1]);
      if(people.some(person=>nameKey(person.name)===token||nameKey(person.name).split(/\s+/)[0]===token))entities=[];
    }
    completions.replaceChildren();
    const publish=()=>{
      [...completions.children].forEach((el,index)=>{el.id="pixi-option-"+index;el.setAttribute("role","option");el.setAttribute("aria-selected","false");});
      completions.hidden=false;completionIndex=-1;input.setAttribute("aria-expanded","true");
    };
    for(const entity of entities){
      const consumeMention=()=>{
        const start=caret-match[0].length;
        input.value=input.value.slice(0,start)+input.value.slice(caret);
        hideCompletions();
      };
      if(entity.kind==="recordatorio"){
        const row=button("",()=>{consumeMention();reminders.open();},"chat-completion chat-person-result");
        const icon=document.createElement("span");icon.className="chat-item-icon";icon.innerHTML=uiIcon("clock",16);icon.setAttribute("aria-hidden","true");row.append(icon,"Nuevo recordatorio");completions.append(row);
        continue;
      }
      const kind=entity.kind;
      const choices=ctx.resolve({kind,operation:"abrir",query:""});
      for(const choice of choices.slice(0,12)){
        const row=button("",()=>{consumeMention();select(kind,choice);},"chat-completion chat-entity-result");
        const icon=document.createElement("span");icon.className="chat-item-icon";icon.innerHTML=uiIcon(({nota:"note",tarea:"tasks",espacio:"grid",evento:"calendar"} as const)[kind],16);icon.setAttribute("aria-hidden","true");
        const copy=document.createElement("span");copy.className="chat-item-copy";
        const title=document.createElement("span");title.textContent=choice.title;
        const scope=document.createElement("small");scope.textContent=entity.label+" · "+choice.scope;
        copy.append(title,scope);row.append(icon,copy);completions.append(row);
      }
      if(!choices.length){
        const empty=button("No hay "+entity.label.toLowerCase()+" disponibles",()=>{},"chat-completion");empty.disabled=true;completions.append(empty);
      }
    }
    if(entities.length){publish();return;}
    const normalize=(text:string)=>text.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[_.-]/g," ");
    void getPeople().then(people=>{
      if(request!==suggestionRequest)return;
      const choices=people.filter(p=>normalize(p.name).includes(normalize(match[1]))).slice(0,8);
      if(!choices.length){if(!entities.length)hideCompletions();return;}
      for(const person of choices){
        const row=button("",()=>{
          let token=person.name.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,".").replace(/^\.|\.$/g,"");
          const base=token;let suffix=2;while(mentionedPeople.has(token)&&mentionedPeople.get(token)!==person.id)token=base+suffix++;
          mentionedPeople.set(token,person.id);
          const start=caret-match[0].length;input.value=input.value.slice(0,start)+input.value.slice(caret);selectedPeople.set(token,person);renderPeople();input.focus();input.setSelectionRange(start,start);hideCompletions();suggestionRequest++;
        },"chat-completion chat-person-result");const name=document.createElement("span");name.textContent=person.name;row.append(personAvatar(person),name);completions.append(row);
      }
      [...completions.children].forEach((el,index)=>{el.id="pixi-option-"+index;el.setAttribute("role","option");el.setAttribute("aria-selected","false");});
      completions.hidden=false;completionIndex=-1;input.setAttribute("aria-expanded","true");
    }).catch(()=>{if(request===suggestionRequest&&!entities.length)hideCompletions();});
  };
  input.oninput=suggest;
  input.addEventListener("keydown",event=>{
    if(event.isComposing)return;
    const options=[...completions.querySelectorAll<HTMLButtonElement>("button")];
    if(!completions.hidden && (event.key==="ArrowDown"||event.key==="ArrowUp")) {
      event.preventDefault();completionIndex=Math.max(0,Math.min(options.length-1,completionIndex+(event.key==="ArrowDown"?1:-1)));
      options.forEach((el,index)=>el.setAttribute("aria-selected",String(index===completionIndex)));
      input.setAttribute("aria-activedescendant",options[completionIndex].id);options[completionIndex].scrollIntoView({block:"nearest"});return;
    }
    if(event.key==="Enter"&&!event.shiftKey) {
      event.preventDefault();
      if(!completions.hidden&&completionIndex>=0) options[completionIndex]?.click();
      else if(!send.disabled)form.requestSubmit();
    }
  });
  launcher.onclick=()=>setOpen(panel.hasAttribute("hidden"));
  get<HTMLButtonElement>(".chat-close").onclick=()=>setOpen(false);
  panel.addEventListener("keydown",event=>{
    if(event.key!=="Escape")return;
    event.stopPropagation();
    if(!completions.hidden)hideCompletions();
    else if(!picker.hidden){closePicker();}
    else setOpen(false);
  });
  const prepareProposal=(proposal:Proposal)=>{
    setOpen(false);void Promise.resolve(ctx.prepare(proposal)).catch(error=>{setOpen(true);append(error instanceof Error?error.message:"No pude abrir esta acción.","error");});
  };
  const runOperation=(op:AssistantOperation)=>{
    if(op.type==="sales"){input.value=op.query;form.requestSubmit();}
    else if(op.type==="navigate"){try{ctx.navigate(op.route);setOpen(false);}catch(error){append((error as Error).message,"error");}}
    else if(op.type==="create")prepareProposal({action:op.action,title:op.title});
    else openPicker(op.kind,op.operation,op.query);
  };
  const reviewTask=(choice:Choice,patch:TaskChange)=>{
    const review=document.createElement("article");review.className="chat-result-card";review.dataset.chatTaskReview="true";
    const title=document.createElement("strong");title.textContent=choice.title;
    const detail=document.createElement("p");detail.textContent=[patch.status?"Estado: "+({todo:"Pendiente",doing:"En progreso",done:"Completada"}[patch.status]):"",patch.due?"Vencimiento: "+patch.due:""].filter(Boolean).join(" · ");
    const confirm=button("Aplicar cambio",()=>apply(),"chat-result-more"),cancel=button("Cancelar",()=>{pendingTaskApply=undefined;confirm.disabled=true;cancel.disabled=true;append("Cambio cancelado.");});
    const apply=()=>{try{ctx.updateTask(choice.id,patch);pendingTaskApply=undefined;confirm.disabled=true;cancel.disabled=true;append("Cambio aplicado a «"+choice.title+"». Se guarda mediante la sincronización habitual del espacio.");}catch(error){append((error as Error).message,"error");}};
    pendingTaskApply=apply;review.append(title,detail,confirm,cancel);log.append(review);log.scrollTop=log.scrollHeight;
  };
  const chooseTask=(query:string,patch:TaskChange)=>{
    const choices=ctx.resolve({kind:"tarea",operation:"abrir",query}).filter(item=>item.writable!==false);
    if(!choices.length){pendingTaskChange=patch;append("No encontré una tarea editable con ese nombre. ¿Cómo se llama?");return;}
    if(choices.length===1){pendingTaskChange=undefined;reviewTask(choices[0],patch);return;}
    pendingTaskChange=patch;append("Hay varias tareas posibles. ¿Cuál quieres cambiar?");
    for(const choice of choices.slice(0,8))log.append(button(choice.title,()=>{pendingTaskChange=undefined;reviewTask(choice,patch);}));
    log.scrollTop=log.scrollHeight;
  };
  form.onsubmit=async event=>{
    event.preventDefault();
    const draftText=input.value.trim();
    if(!draftText||send.disabled)return;
    const text=draftText+(selectedPeople.size?" "+[...selectedPeople.keys()].map(token=>"@"+token).join(" "):"");
    selectedPeople.clear();renderPeople();welcomeOnly=false;
    suggestionRequest++;hideCompletions();picker.hidden=true;drawerState(false);
    log.querySelectorAll("[data-reminder-followup]").forEach(el=>el.remove());
    const normalize=(value:string)=>value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
    const follow=normalize(text);
    if(selection && /^(abrir|abre|ver|editar|edita|modificar|modifica|eliminar|elimina|borrar|borra)(lo|la)?[.!]?$/.test(follow)) {
      const operation=/^(editar|edita|modificar|modifica)/.test(follow)?"modificar":/^(eliminar|elimina|borrar|borra)/.test(follow)?"eliminar":"abrir";
      append(text,"user");input.value="";execute({kind:selection.kind,operation,query:""},selection.item);return;
    }
    if(/^(?:cancelar|cancela|olvidalo|olvídalo)$/i.test(text)&& (pendingReminder||pendingCreate||pendingTaskChange||pendingTaskApply)){
      pendingReminder=undefined;pendingCreate=undefined;pendingTaskChange=undefined;pendingTaskApply=undefined;log.querySelectorAll<HTMLButtonElement>("[data-chat-task-review] button").forEach(button=>button.disabled=true);append(text,"user");input.value="";append("Listo, cancelé la acción pendiente.");return;
    }
    if(pendingTaskApply&&/^(?:si|sí|confirmo|hazlo|aplica|aplicar)[.!]?$/i.test(text)){append(text,"user");input.value="";pendingTaskApply();return;}
    if(pendingTaskApply){pendingTaskApply=undefined;log.querySelectorAll<HTMLButtonElement>("[data-chat-task-review] button").forEach(button=>button.disabled=true);}
    const turnContext=ctx.context(),localIntent=localReply(text,turnContext);
    const navigation=navigationIntent(text),extraCreate=extraCreateIntent(text);
    if(navigation){
      append(text,"user");input.value="";pendingTaskChange=undefined;pendingReminder=undefined;pendingCreate=undefined;lastTopic="";
      if("question" in navigation){append(navigation.question);return;}
      if(!ctx.capabilities().some(route=>route.id===navigation.route)){append("Tu acceso actual no permite abrir esa sección.");return;}
      append("Puedes abrir «"+navigation.label+"» desde aquí.");log.append(button("Abrir "+navigation.label,()=>runOperation({type:"navigate",route:navigation.route})));return;
    }
    if(extraCreate){
      pendingTaskChange=undefined;pendingReminder=undefined;pendingCreate=undefined;lastTopic="";
      append(text,"user");input.value="";
      const route=extraCreate.action==="new-member"?"team":extraCreate.action==="new-access"?"vault":"reservations";
      if(!ctx.capabilities().some(item=>item.id===route)){append("Tu acceso actual no permite esta operación.");return;}
      if(!extraCreate.title){pendingCreate={action:extraCreate.action};append(extraCreate.action==="new-member"?"¿Cómo se llama la persona que quieres invitar?":"¿Qué nombre quieres darle? Escribe el nombre y después revisamos los demás datos.");return;}
      append("Preparé el acceso al formulario. Ahí podrás revisar los datos que faltan antes de guardar.");log.append(button("Revisar datos",()=>prepareProposal(extraCreate)));return;
    }
    const taskChange=taskChangeIntent(text,turnContext.date);
    const exactTaskReply=pendingTaskChange&&ctx.resolve({kind:"tarea",operation:"abrir",query:text}).some(choice=>normalize(choice.title)===follow);
    if(taskChange||(pendingTaskChange&&(exactTaskReply||!isNewAssistantRequest(text)))){
      pendingReminder=undefined;pendingCreate=undefined;lastTopic="";
      const patch=taskChange?.patch||pendingTaskChange!;
      const query=taskChange?taskChange.query:text;
      append(text,"user");input.value="";
      if(!query&&selection?.kind==="tarea"){reviewTask(selection.item,patch);return;}
      if(!query){pendingTaskChange=patch;append("¿Qué tarea quieres cambiar? Escribe su nombre o selecciónala con @tarea.");return;}
      chooseTask(query,patch);return;
    }
    pendingTaskChange=undefined;
    const sales=salesRequest(text,turnContext.date,lastTopic==="sales");
    if(sales){
      pendingReminder=undefined;pendingCreate=undefined;lastTopic="sales";append(text,"user");input.value="";
      if("question" in sales){append(sales.question);input.focus();return;}
      send.disabled=true;status.textContent="Consultando "+sales.label.toLowerCase()+"…";
      try{
        const metrics=await ctx.commerce(sales);log.append(makeResult({text:"Ventas · "+sales.label,metrics}));log.scrollTop=log.scrollHeight;
      }catch(error){append(error instanceof Error?error.message:"No pude consultar este período. Inténtalo nuevamente.","error");}
      finally{send.disabled=false;status.textContent="";input.focus();}
      return;
    }
    lastTopic="";
    const freshReminder=parseReminderCommand(text),freshLocal=localIntent;
    if(freshReminder||freshLocal?.action||freshLocal?.command||freshLocal?.briefing||freshLocal?.list||freshLocal?.metrics||freshLocal?.view){pendingReminder=undefined;pendingCreate=undefined;}
    if(pendingCreate){
      append(text,"user");input.value="";const action=pendingCreate.action;pendingCreate=undefined;
      append("Preparé el formulario para que puedas revisar y guardar.");log.append(button("Revisar datos",()=>prepareProposal({action,title:text.slice(0,120)})));return;
    }
    const reminderDraft=pendingReminder?answerReminder(pendingReminder,text):freshReminder;
    if(reminderDraft){
      append(text,"user");input.value="";
      reminderDraft.people=(reminderDraft.mentions||[]).flatMap(mention=>mentionedPeople.has(mention)?[{mention,id:mentionedPeople.get(mention)!}]:[]);
      const question=reminderQuestion(reminderDraft);
      if(question){pendingReminder=reminderDraft;append(question);const complete=button("Completar en formulario",()=>{pendingReminder=undefined;const date=reminderDraft.at?new Date(reminderDraft.at):undefined;const at=date?new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,16):"";reminders.open(reminderDraft.title,at,reminderDraft);});complete.dataset.reminderFollowup="true";log.append(complete);log.scrollTop=log.scrollHeight;input.focus();return;}
      pendingReminder=undefined;
      const date=new Date(reminderDraft.at!);const localAt=new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,16);
      append("Ya tengo los datos. Revisa el horario y los destinatarios para guardar el recordatorio.");reminders.open(reminderDraft.title,localAt,reminderDraft);return;
    }
    reminders.hide();log.hidden=false;
    const local=localIntent;
    const useAI=ctx.owner && !!host.querySelector<HTMLInputElement>("#pixi-use-ai")?.checked;
    if(local || !useAI) {
      append(text,"user");input.value="";
      if(!local) {
        append("Necesito precisar la operación para darte un resultado correcto. ¿Quieres consultar datos, crear algo, cambiar una tarea o abrir una sección? Puedes indicar el período, por ejemplo «ventas de la semana pasada», o decir «completa la tarea Revisar pedidos».");
        if(!aiReady)append("Para interpretar consultas abiertas con razonamiento generativo, conecta OpenAI en Integraciones.");
        const sections=ctx.capabilities().filter(route=>!route.id.startsWith("schedule:"));
        for(const route of sections)log.append(button(route.label,()=>runOperation({type:"navigate",route:route.id}),"chat-quick-button"));
        quick.querySelector<HTMLButtonElement>("button")?.focus();return;
      }
      if(local.action&&!local.title?.trim()){
        pendingCreate={action:local.action};append("¿Qué nombre quieres darle? Puedes escribirlo aquí o cancelar.");input.focus();return;
      }
      if(local.briefing)renderBriefing(local.briefing);
      else if(local.list||local.metrics){
        log.append(makeResult(local));
      }else append(local.text);
      if(local.command)openPicker(local.command.kind,local.command.operation,local.command.query);
      if(local.action)log.append(button("Preparar"+(local.title?" · "+local.title:""),()=>prepareProposal({action:local.action!,title:local.title||""})));
      if(local.view)log.append(button("Abrir sección",()=>{setOpen(false);ctx.open(local.view!);}));
      if(local.list||local.metrics){
        const card=log.lastElementChild as HTMLElement;
        log.scrollTop+=card.getBoundingClientRect().top-log.getBoundingClientRect().top-12;
      }else if(!local.briefing)log.scrollTop=log.scrollHeight;
      if(!local.command)input.focus();return;
    }
    append(text,"user");input.value="";send.disabled=true;status.textContent="Revisando tu consulta…";
    controller=new AbortController();
    const timer=setTimeout(()=>controller?.abort(),50000);
    const cancel=button("Cancelar",()=>controller?.abort(),"chat-cancel");
    form.querySelector("footer")!.append(cancel);
    try {
      const response=await fetch("/api/workspace/chat"+(ctx.demo?"?demo=1":""),{method:"POST",signal:controller.signal,headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:messages.slice(-12).map(turn=>ctx.showMoney()?turn:{...turn,content:turn.content.replace(/(?:[$€£]\s?[\d.,]+(?:\s?(?:CLP|USD|EUR))?|[\d.,]+\s(?:CLP|USD|EUR))/g,"Monto oculto")}),context:ctx.owner && host.querySelector<HTMLInputElement>("#pixi-context")?.checked?safeContext():{}})});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||"No pude responder.");
      append(result.text);
      for(const operation of (result.operations||[]))if(validAssistantOperation(operation)){
        const label=operation.type==="sales"?"Consultar período":operation.type==="navigate"?"Abrir sección":operation.type==="search"?"Seleccionar elemento":"Revisar creación";
        log.append(button(label,()=>runOperation(operation)));
      }
      for(const proposal of (result.actions||[]) as Proposal[]) {
        if(!assistantCreateActions.some(action=>action===proposal.action))continue;
        log.append(button("Preparar"+(proposal.title?" · "+proposal.title:""),()=>prepareProposal(proposal)));
      }
    } catch(error) {
      messages.pop();append(controller.signal.aborted?"La consulta se canceló. Tu texto está listo para volver a intentarlo.":error instanceof Error?error.message:"No pude conectar con Órbita.","error");input.value=text;
      log.append(button("Ver acciones disponibles",()=>openPicker(selection?.kind||"nota")));
    } finally {clearTimeout(timer);cancel.remove();controller=undefined;send.disabled=false;status.textContent="";if(!panel.hidden)input.focus();log.scrollTop=log.scrollHeight;}
  };
}
