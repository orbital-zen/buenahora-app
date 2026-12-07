export type ReminderDraft={title:string;at?:string;mentions:string[];includeSelf:boolean;issue?:string;dayHint?:string;needsRecipients?:boolean;people?:{mention:string;id:string}[]};
const plain=(text:string)=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export function parseReminderCommand(text:string,now=new Date()):ReminderDraft|null {
  if(!/(?:@recordatorios?\b|^(?:crear?|agregar?|nuevo)\s+recordatorio\b|^recu[eé]rdame\b|^av[ií]same\b|^recordatorios?\b)/i.test(text.trim()))return null;
  let title=/@recordatorios?\b/i.test(text)?text.slice(text.search(/@recordatorios?\b/i)).replace(/^@recordatorios?\s*/i,''):text.trim().replace(/^(?:(?:crear?|agregar?|nuevo)\s+@?recordatorio|@recordatorio|recu[eé]rdame|av[ií]same|recordatorios?)\s*/i,'');
  title=title.replace(/^(?:agrega(?:r)?|crea(?:r)?)\s+/i,'');
  const recipientClause=/[,;]?\s*(?:y\s+)?notifica(?:r|me|mente)?\s+(.*)$/i.exec(title);
  const mentions=recipientClause?[...recipientClause[1].matchAll(/@([\p{L}\p{N}_.-]+)/gu)].map(m=>m[1]):[];
  const includeSelf=!recipientClause||/(?:\ba\s+mi\b|\byo\b)/.test(plain(recipientClause[1]));
  if(recipientClause)title=title.slice(0,recipientClause.index).trim();
  const lower=plain(title),date=new Date(now);let found=false,issue:string|undefined;const dayHint=/\bmanana\b/.test(lower)?'mañana':/\bhoy\b/.test(lower)?'hoy':undefined;
  const relative=/\ben\s+(\d+)\s*(minutos?|min|horas?|h)\b/i.exec(title);
  if(relative){date.setTime(now.getTime()+Number(relative[1])*(/^h/i.test(relative[2])?3600000:60000));found=true;title=title.replace(relative[0],'').trim();}
  else {
    const tomorrow=/\bmanana\b/.test(lower),today=/\bhoy\b/.test(lower);
    const time=/\ba las?\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.?\s*m\.?|p\.?\s*m\.?)?/i.exec(title);
    if(time){let hour=Number(time[1]);const minute=Number(time[2]||0),period=plain(time[3]||'').replace(/[^apm]/g,'');if(minute>59||hour>23||(period&&(hour<1||hour>12)))issue='Revisa la hora del recordatorio.';
      else{if(period)hour=hour%12+(period.startsWith('p')?12:0);if(tomorrow)date.setDate(date.getDate()+1);date.setHours(hour,minute,0,0);found=true;}
      title=title.replace(time[0],'').trim();
    }
    title=title.replace(/\s*(?:de\s+)?(?:ma[nñ]ana|hoy)\b/i,'').trim();
  }
  title=title.replace(/[,;\s]+$/,'');
  if(found&&date.getTime()<=now.getTime())issue='Esa fecha ya pasó. Elige una fecha futura.';
  return {title,at:found&&!issue?date.toISOString():undefined,mentions:[...new Set(mentions)],includeSelf,issue,dayHint,needsRecipients:!!recipientClause&&!mentions.length&&!includeSelf};
}
export function matchReminderPeople(mentions:string[],people:{id:string;name:string}[]){
  const ids:string[]=[],unresolved:string[]=[];
  for(const mention of mentions){const query=plain(mention).replace(/[_.-]/g,' ');const matches=people.filter(p=>plain(p.name)===query||plain(p.name).split(/\s+/).includes(query));if(matches.length===1)ids.push(matches[0].id);else unresolved.push(mention);}
  return {ids:[...new Set(ids)],unresolved};
}

export function reminderQuestion(draft:ReminderDraft){
  if(!draft.title.trim())return '¿Qué necesitas recordar?';
  if(!draft.at)return draft.issue|| (draft.dayHint?'¿A qué hora '+draft.dayHint+' quieres que te avise?':'¿Cuándo quieres que te avise? Por ejemplo: mañana a las 10am o en 30 minutos.');
  if(draft.needsRecipients)return '¿A quién quieres notificar? Escribe @ y su nombre, o «a mí».';
  return undefined;
}
export function answerReminder(draft:ReminderDraft,answer:string,now=new Date()):ReminderDraft {
  if(!draft.title.trim()){const parsed=parseReminderCommand('crear @recordatorio '+answer,now)!;return {...draft,...parsed,at:parsed.at||draft.at,dayHint:parsed.dayHint||draft.dayHint,mentions:parsed.mentions.length?parsed.mentions:draft.mentions,includeSelf:parsed.mentions.length||parsed.needsRecipients?parsed.includeSelf:draft.includeSelf,needsRecipients:parsed.mentions.length?false:draft.needsRecipients,people:draft.people};}
  if(!draft.at){const time=/^\s*\d{1,2}(?::\d{2})?\s*(?:am|pm)?\s*$/i.test(answer)?'a las '+answer:answer;const parsed=parseReminderCommand('crear @recordatorio '+draft.title+' '+time+' '+(/(?:ma[nñ]ana|hoy)/i.test(answer)?'':draft.dayHint||''),now)!;return {...draft,at:parsed.at,dayHint:parsed.dayHint||draft.dayHint,issue:parsed.issue,mentions:parsed.mentions.length?parsed.mentions:draft.mentions,includeSelf:parsed.mentions.length||parsed.needsRecipients?parsed.includeSelf:draft.includeSelf};}
  if(draft.needsRecipients){const parsed=parseReminderCommand('crear @recordatorio '+draft.title+' notifica '+answer,now)!;return {...draft,mentions:parsed.mentions,includeSelf:parsed.includeSelf,needsRecipients:parsed.needsRecipients};}
  return draft;
}
