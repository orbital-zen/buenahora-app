import {uiIcon} from '../../src/components/ui/icons.ts';
import {balanceChart,comparisonBars} from './chart.ts';
import {bookingsCategory,cashFlowCategories,categoryLabel,cumulativeNet,monthTotals,periodTotals,type CashFlowEntry,type CashFlowKind,type CashFlowSummary} from './domain.ts';

export const esc=(value:unknown)=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]!);
const pesos=new Intl.NumberFormat('es-CL',{style:'currency',currency:'CLP',maximumFractionDigits:0});
export const money=(value:number)=>(value<0?'−':'')+pesos.format(Math.abs(value));
/** Short axis labels: $1,2 M, $450 mil. */
export function compactMoney(value:number){
  const abs=Math.abs(value),sign=value<0?'-':'';
  if(abs>=1_000_000)return `${sign}$${(abs/1_000_000).toLocaleString('es-CL',{maximumFractionDigits:1})} M`;
  if(abs>=1_000)return `${sign}$${Math.round(abs/1_000).toLocaleString('es-CL')} mil`;
  return `${sign}$${abs}`;
}
export const monthLabel=(month:string,long=false)=>new Date(month+'-15T12:00:00Z').toLocaleDateString('es-CL',{month:long?'long':'short',year:long?'numeric':undefined,timeZone:'UTC'}).replace('.','');
const dayLabel=(day:string)=>new Date(day+'T12:00:00Z').toLocaleDateString('es-CL',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});

function comparison(data:CashFlowSummary){
  const pairs=data.monthly.map(month=>{const totals=monthTotals(month);return {income:totals.income,expense:totals.expense};});
  const chart=comparisonBars(pairs);
  return `<figure class="cf-chart">
    <div class="cf-legend" aria-hidden="true"><span data-series="income">Ingresos</span><span data-series="expense">Egresos</span></div>
    <svg viewBox="0 0 640 230" role="group" aria-label="Ingresos y egresos por mes">
      ${chart.ticks.map(value=>{const y=chart.baseline-chart.height(value);return `<line class="cf-gridline" x1="${chart.left}" x2="${chart.right}" y1="${y}" y2="${y}"/><text x="${chart.left-7}" y="${y+4}" text-anchor="end">${esc(compactMoney(value))}</text>`;}).join('')}
      ${data.monthly.map((month,index)=>{
        const x=chart.left+index*chart.slot,center=x+chart.slot/2,label=monthLabel(month.month);
        const values=`Ingresos ${money(pairs[index].income)} · Egresos ${money(pairs[index].expense)}`;
        const bar=(amount:number,offset:number,series:string)=>{
          const height=chart.height(amount),bx=center+offset,y=chart.baseline-height,r=Math.min(8,chart.barWidth/2,height);
          return height>0?`<path class="cf-bar" data-series="${series}" d="M ${bx} ${chart.baseline} V ${y+r} Q ${bx} ${y} ${bx+r} ${y} H ${bx+chart.barWidth-r} Q ${bx+chart.barWidth} ${y} ${bx+chart.barWidth} ${y+r} V ${chart.baseline} Z"/>`:'';
        };
        return `<g>${bar(pairs[index].income,-chart.barWidth-1,'income')}${bar(pairs[index].expense,1,'expense')}
          <text x="${center}" y="${chart.baseline+22}" text-anchor="middle">${esc(label)}</text>
          <rect class="cf-sample" x="${x}" y="${chart.top}" width="${chart.slot}" height="${chart.baseline-chart.top+5}" tabindex="0" role="img" aria-label="${esc(monthLabel(month.month,true)+': '+values)}"><title>${esc(monthLabel(month.month,true)+': '+values)}</title></rect></g>`;
      }).join('')}
    </svg>
    <figcaption>Pasa el cursor o selecciona un mes para ver sus cifras.</figcaption>
  </figure>`;
}
function balance(data:CashFlowSummary){
  const running=cumulativeNet(data.monthly);
  const plot=balanceChart(running);
  return `<figure class="cf-chart"><svg viewBox="0 0 ${plot.width} ${plot.height}" role="group" aria-label="Saldo acumulado por mes">
    <defs><linearGradient id="cf-area-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#7460b9" stop-opacity=".28"/><stop offset="100%" stop-color="#7460b9" stop-opacity="0"/></linearGradient></defs>
    ${plot.ticks.map(tick=>`<line x1="${plot.left}" x2="${plot.right}" y1="${tick.y}" y2="${tick.y}" class="cf-gridline${tick.value===0?' cf-zero':''}"/><text x="${plot.left-10}" y="${tick.y+4}" text-anchor="end">${esc(compactMoney(tick.value))}</text>`).join('')}
    <path d="${plot.area}" fill="url(#cf-area-fill)"/><path class="cf-line" d="${plot.path}" fill="none" stroke-width="2.5" vector-effect="non-scaling-stroke"/>
    ${data.monthly.map((month,index)=>`<text x="${plot.points[index][0]}" y="203" text-anchor="${index===0&&data.monthly.length>1?'start':index===data.monthly.length-1&&data.monthly.length>1?'end':'middle'}">${esc(monthLabel(month.month))}</text>`).join('')}
    ${plot.points.map(([x,y],index)=>{const text=`${monthLabel(data.monthly[index].month,true)}: saldo acumulado ${money(running[index])} · neto del mes ${money(monthTotals(data.monthly[index]).net)}`;return `<circle class="cf-point" cx="${x}" cy="${y}" r="4"/><circle class="cf-sample" cx="${x}" cy="${y}" r="12" tabindex="0" role="img" aria-label="${esc(text)}"><title>${esc(text)}</title></circle>`;}).join('')}
  </svg>
  <figcaption>Ingresos menos egresos acumulados desde ${esc(monthLabel(data.monthly[0]?.month||data.from.slice(0,7),true))}. No incluye saldos anteriores al período.</figcaption></figure>`;
}
function ranking(items:{label:string;amountMinor:number}[],empty:string,total:number){
  const max=Math.max(1,...items.map(item=>item.amountMinor));
  return items.length?`<ol class="cf-ranking">${items.map(item=>`<li><div><strong>${esc(item.label)}</strong><span>${money(item.amountMinor)}${total?` · ${Math.round(item.amountMinor/total*100)}%`:''}</span></div><div class="cf-track" aria-hidden="true"><span style="width:${(item.amountMinor/max*100).toFixed(1)}%"></span></div></li>`).join('')}</ol>`:`<p class="cf-empty">${empty}</p>`;
}
function entryRow(entry:CashFlowEntry){
  const sign=entry.kind==='income'?'+':'−';
  return `<tr><td>${esc(dayLabel(entry.occurredOn))}</td><td><span class="cf-kind" data-kind="${entry.kind}">${entry.kind==='income'?'Ingreso':'Egreso'}</span></td><td>${esc(categoryLabel(entry.kind,entry.category))}${entry.description?`<small>${esc(entry.description)}</small>`:''}</td><td class="cf-amount" data-kind="${entry.kind}">${sign} ${esc(money(entry.amountMinor))}</td><td><button type="button" class="button cf-edit" data-cash-flow-edit="${entry.id}" aria-label="Editar movimiento del ${esc(dayLabel(entry.occurredOn))}">Editar</button></td></tr>`;
}
const glyph=(icon:string)=>`<span class="round-glyph" aria-hidden="true">${uiIcon(icon,20)}</span>`;
export function cashFlowHTML(data:CashFlowSummary,filter:'all'|CashFlowKind='all',visible=10){
  const totals=periodTotals(data.monthly);
  const current=data.monthly.at(-1);
  const currentTotals=current?monthTotals(current):{income:0,expense:0,net:0};
  const margin=totals.income?Math.round(totals.net/totals.income*100):null;
  const incomeSources=[
    ...(data.bookingsIncluded&&totals.bookings?[{label:bookingsCategory.label,amountMinor:totals.bookings}]:[]),
    ...data.incomeCategories.map(item=>({label:categoryLabel('income',item.category),amountMinor:Number(item.amountMinor)})),
  ].sort((a,b)=>b.amountMinor-a.amountMinor);
  const expenses=data.expenseCategories.map(item=>({label:categoryLabel('expense',item.category),amountMinor:Number(item.amountMinor)}));
  const entries=data.entries.filter(entry=>filter==='all'||entry.kind===filter);
  const period=`${monthLabel(data.from.slice(0,7),true)} a ${monthLabel(data.to.slice(0,7),true)}`;
  return `<div class="cf-layout">
  <div class="cf-primary">
    <section class="cf-card cf-main" aria-labelledby="cf-chart-title">
      <div class="cf-card-heading"><div><h2 id="cf-chart-title">Movimiento de caja</h2><p>${esc(period)}</p></div>
        <label class="cf-period"><span class="sr-only">Período</span><select id="cash-flow-period"><option value="6" ${data.months===6?'selected':''}>Últimos 6 meses</option><option value="12" ${data.months===12?'selected':''}>Últimos 12 meses</option></select></label></div>
      <div class="agenda-filters" role="tablist" aria-label="Gráfico de caja"><button type="button" role="tab" id="cash-flow-comparison-tab" aria-controls="cash-flow-comparison-panel" aria-selected="true" aria-pressed="true">Ingresos vs egresos</button><button type="button" role="tab" id="cash-flow-balance-tab" aria-controls="cash-flow-balance-panel" aria-selected="false" aria-pressed="false" tabindex="-1">Saldo acumulado</button></div>
      <div role="tabpanel" id="cash-flow-comparison-panel" aria-labelledby="cash-flow-comparison-tab">${comparison(data)}</div>
      <div role="tabpanel" id="cash-flow-balance-panel" aria-labelledby="cash-flow-balance-tab" hidden>${balance(data)}</div>
    </section>
    <section class="cf-card cf-entries" aria-labelledby="cf-entries-title">
      <div class="cf-card-heading"><div><h2 id="cf-entries-title">Movimientos</h2><p>Registrados a mano. Las atenciones pagadas se suman solas desde la agenda.</p></div>
      <div class="agenda-filters" role="group" aria-label="Filtrar movimientos">${(['all','income','expense'] as const).map(kind=>`<button type="button" data-cash-flow-filter="${kind}" aria-pressed="${filter===kind}">${kind==='all'?'Todos':kind==='income'?'Ingresos':'Egresos'}</button>`).join('')}</div></div>
      ${entries.length?`<div class="cf-table-wrap"><table class="cf-table"><thead><tr><th scope="col">Fecha</th><th scope="col">Tipo</th><th scope="col">Categoría</th><th scope="col">Monto</th><th scope="col"><span class="sr-only">Acciones</span></th></tr></thead><tbody>${entries.slice(0,visible).map(entryRow).join('')}</tbody></table></div>${entries.length>visible?`<div class="cf-more"><button type="button" class="button" data-cash-flow-more>Mostrar más (${entries.length-visible})</button></div>`:''}`:`<p class="cf-empty">${data.entries.length?'No hay movimientos de este tipo en el período.':'Aún no registras movimientos. Usa «Nuevo movimiento» para anotar un ingreso o un gasto.'}</p>`}
    </section>
  </div>
  <aside class="cf-context" aria-label="Resumen del flujo de caja">
    <section class="cf-card cf-balance">
      <p class="cf-eyebrow">${glyph('calculator')}Saldo de ${esc(current?monthLabel(current.month,true):'este mes')}</p>
      <strong class="cf-big" data-negative="${currentTotals.net<0}">${esc(money(currentTotals.net))}</strong>
      <p>${esc(money(currentTotals.income))} de ingresos y ${esc(money(currentTotals.expense))} de egresos este mes.</p>
    </section>
    <section class="cf-card cf-summary" aria-labelledby="cf-summary-title">
      ${glyph('dollar')}<h2 id="cf-summary-title">Resumen del período</h2>
      <div class="overview-metric"><span>Ingresos</span><strong>${esc(money(totals.income))}</strong></div>
      <div class="overview-metric"><span>Egresos</span><strong>${esc(money(totals.expense))}</strong></div>
      <div class="overview-metric"><span>Saldo neto</span><strong>${esc(money(totals.net))}</strong></div>
      <div class="overview-metric"><span>Margen</span><strong>${margin===null?'—':margin+'%'}</strong></div>
    </section>
    <section class="cf-card cf-expenses" aria-labelledby="cf-expenses-title">
      ${glyph('sales')}<h2 id="cf-expenses-title">Egresos por categoría</h2>
      ${ranking(expenses,'Registra tus gastos para ver en qué se va tu caja.',totals.expense)}
    </section>
    <section class="cf-card cf-income" aria-labelledby="cf-income-title">
      ${glyph('calendar')}<h2 id="cf-income-title">Ingresos por origen</h2>
      ${ranking(incomeSources,data.bookingsIncluded?'Las atenciones pagadas y otros ingresos aparecerán aquí.':'Los ingresos del período aparecerán aquí.',totals.income)}
    </section>
  </aside>
  </div>`;
}
export function entryFormHTML(entry:CashFlowEntry|null,today:string){
  const kind:CashFlowKind=entry?.kind||'expense';
  const options=(selected:CashFlowKind)=>cashFlowCategories[selected].map(category=>`<option value="${category.id}" ${entry?.category===category.id?'selected':''}>${esc(category.label)}</option>`).join('');
  return `<h2>${entry?'Editar movimiento':'Nuevo movimiento'}</h2><form id="cash-flow-form" novalidate>
    <fieldset class="cash-flow-kind-picker"><legend>Tipo</legend>
      <label><input type="radio" name="kind" value="income" ${kind==='income'?'checked':''}/> Ingreso</label>
      <label><input type="radio" name="kind" value="expense" ${kind==='expense'?'checked':''}/> Egreso</label>
    </fieldset>
    <label>Categoría<select name="category" required>${options(kind)}</select></label>
    <div class="form-grid"><label>Fecha<input name="occurredOn" type="date" required value="${esc(entry?.occurredOn||today)}"/></label>
    <label>Monto en pesos<input name="amount" inputmode="numeric" autocomplete="off" required placeholder="45.000" value="${entry?esc(entry.amountMinor.toLocaleString('es-CL')):''}"/></label></div>
    <label>Descripción <small>(opcional)</small><input name="description" maxlength="200" value="${esc(entry?.description||'')}" placeholder="Ej.: arriendo de box, marzo"/></label>
    <p class="field-hint">No anotes nombres de pacientes ni datos clínicos en la descripción.</p>
    <p class="field-hint cash-flow-error" role="alert" hidden></p>
    <div class="heading-actions cash-flow-form-actions">${entry?`<button type="button" class="button secondary" data-cash-flow-void="${entry.id}">${uiIcon('trash',16)} Anular</button>`:''}<button type="submit" class="button primary">Guardar</button></div>
  </form>`;
}
export function categoryOptions(kind:CashFlowKind){
  return cashFlowCategories[kind].map(category=>`<option value="${category.id}">${esc(category.label)}</option>`).join('');
}
