/** Shared contract for the cash-flow module. Pure functions only: used by the web panel and the Payload API. */
export type CashFlowKind='income'|'expense';
export type CashFlowEntryInput={kind:CashFlowKind;category:string;occurredOn:string;amountMinor:number;description:string};
export type CashFlowEntry=CashFlowEntryInput&{id:number;version:number;createdAt:string;updatedAt:string};
export type CashFlowMonth={month:string;incomeMinor:number;bookingsMinor:number;expenseMinor:number};
export type CashFlowSummary={
  from:string;to:string;months:number;currency:'CLP';timezone:string;bookingsIncluded:boolean;
  monthly:CashFlowMonth[];
  expenseCategories:{category:string;amountMinor:number}[];
  incomeCategories:{category:string;amountMinor:number}[];
  entries:CashFlowEntry[];
};
export const cashFlowCategories={
  income:[
    {id:'atenciones',label:'Atenciones fuera de la agenda'},
    {id:'talleres',label:'Talleres y charlas'},
    {id:'supervision-dada',label:'Supervisión a colegas'},
    {id:'otros-ingresos',label:'Otros ingresos'},
  ],
  expense:[
    {id:'arriendo',label:'Arriendo de consulta'},
    {id:'servicios-basicos',label:'Servicios básicos e internet'},
    {id:'software',label:'Software y suscripciones'},
    {id:'formacion',label:'Supervisión y formación'},
    {id:'marketing',label:'Difusión y marketing'},
    {id:'impuestos',label:'Impuestos y retenciones'},
    {id:'comisiones',label:'Comisiones y gastos bancarios'},
    {id:'otros-egresos',label:'Otros egresos'},
  ],
} as const satisfies Record<CashFlowKind,readonly {id:string;label:string}[]>;
/** Income from paid bookings is computed from the agenda; it is never stored as a manual entry. */
export const bookingsCategory={id:'agenda',label:'Atenciones pagadas (Agenda)'} as const;
export const MAX_AMOUNT_MINOR=1_000_000_000;
export function categoryLabel(kind:CashFlowKind,id:string){
  if(kind==='income'&&id===bookingsCategory.id)return bookingsCategory.label;
  return cashFlowCategories[kind].find(category=>category.id===id)?.label||'Sin categoría';
}
export function validDate(value:unknown):value is string{
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  const date=new Date(value+'T12:00:00Z');
  return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value&&value>='2000-01-01'&&value<='2100-12-31';
}
export class CashFlowInputError extends Error{}
/** Validates a manual entry. CLP has no decimals, so amountMinor is whole pesos. */
export function validateCashFlowEntry(body:unknown):CashFlowEntryInput{
  if(!body||typeof body!=='object'||Array.isArray(body))throw new CashFlowInputError('Solicitud no válida.');
  const value=body as Record<string,unknown>;
  if(value.kind!=='income'&&value.kind!=='expense')throw new CashFlowInputError('Indica si es ingreso o egreso.');
  const kind=value.kind;
  if(typeof value.category!=='string'||!cashFlowCategories[kind].some(category=>category.id===value.category))throw new CashFlowInputError('Selecciona una categoría válida.');
  if(!validDate(value.occurredOn))throw new CashFlowInputError('Revisa la fecha del movimiento.');
  const amount=value.amountMinor;
  if(typeof amount!=='number'||!Number.isSafeInteger(amount)||amount<1||amount>MAX_AMOUNT_MINOR)throw new CashFlowInputError('El monto debe ser un número entero de pesos mayor que cero.');
  const description=typeof value.description==='string'?value.description.trim():'';
  if(description.length>200)throw new CashFlowInputError('La descripción admite hasta 200 caracteres.');
  return {kind,category:value.category,occurredOn:value.occurredOn,amountMinor:amount,description};
}
/** Parses "$ 45.000", "45000" or "45.000" into whole pesos; returns NaN when the text is not a peso amount. */
export function parsePesos(text:string){
  const clean=text.replace(/[\s$]/g,'');
  if(!/^\d{1,3}(\.\d{3})*$|^\d+$/.test(clean))return Number.NaN;
  return Number(clean.replaceAll('.',''));
}
export function monthTotals(month:CashFlowMonth){
  const income=month.incomeMinor+month.bookingsMinor;
  return {income,expense:month.expenseMinor,net:income-month.expenseMinor};
}
/** Running balance from the first month shown; it does not include balances before the period. */
export function cumulativeNet(monthly:readonly CashFlowMonth[]){
  let total=0;
  return monthly.map(month=>(total+=monthTotals(month).net));
}
export function periodTotals(monthly:readonly CashFlowMonth[]){
  return monthly.reduce((sum,month)=>{const totals=monthTotals(month);return {income:sum.income+totals.income,expense:sum.expense+totals.expense,net:sum.net+totals.net,bookings:sum.bookings+month.bookingsMinor};},{income:0,expense:0,net:0,bookings:0});
}
