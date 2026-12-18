import test from 'node:test';
import assert from 'node:assert/strict';
import {validateCashFlowEntry,parsePesos,cumulativeNet,periodTotals,categoryLabel,validDate,CashFlowInputError} from '../modules/cash-flow/domain.ts';
import {balanceChart,comparisonBars,niceStep} from '../modules/cash-flow/chart.ts';

const valid={kind:'expense',category:'arriendo',occurredOn:'2026-12-01',amountMinor:180000,description:'  box  '};
test('cash-flow entries accept whole pesos and known categories only',()=>{
 assert.deepEqual(validateCashFlowEntry(valid),{...valid,description:'box'});
 for(const bad of [null,[],{...valid,kind:'transfer'},{...valid,category:'talleres'},{...valid,amountMinor:0},{...valid,amountMinor:-5},{...valid,amountMinor:1.5},{...valid,amountMinor:'100'},{...valid,amountMinor:2_000_000_000},{...valid,occurredOn:'2026-02-29'},{...valid,occurredOn:'01-12-2026'},{...valid,description:'x'.repeat(201)}])
  assert.throws(()=>validateCashFlowEntry(bad),CashFlowInputError,JSON.stringify(bad));
 assert.equal(validDate('2028-02-29'),true);
});
test('peso parsing follows Chilean thousands separators without decimals',()=>{
 assert.equal(parsePesos('45.000'),45000);
 assert.equal(parsePesos('$ 1.250.000'),1250000);
 assert.equal(parsePesos('45000'),45000);
 for(const bad of ['45,5','4.50','abc','','45.000,50'])assert.ok(Number.isNaN(parsePesos(bad)),bad);
});
test('monthly totals include paid bookings as income and keep a running balance',()=>{
 const monthly=[{month:'2026-11',incomeMinor:100,bookingsMinor:400,expenseMinor:700},{month:'2026-12',incomeMinor:0,bookingsMinor:500,expenseMinor:100}];
 assert.deepEqual(cumulativeNet(monthly),[-200,200]);
 assert.deepEqual(periodTotals(monthly),{income:1000,expense:800,net:200,bookings:900});
 assert.equal(categoryLabel('income','agenda'),'Atenciones pagadas (Agenda)');
 assert.equal(categoryLabel('expense','desconocida'),'Sin categoría');
});
test('charts keep negative balances visible and use round axis steps',()=>{
 assert.equal(niceStep(900000),500000);
 const chart=balanceChart([-200000,150000,600000]);
 assert.ok(chart.minimum<=-200000&&chart.maximum>=600000);
 assert.ok(chart.zero<chart.bottom&&chart.zero>chart.top,'zero line inside the plot');
 assert.ok(chart.points.every(([x,y])=>x>=chart.left&&x<=chart.right&&y>=chart.top&&y<=chart.bottom));
 const bars=comparisonBars([{income:0,expense:0}]);
 assert.equal(bars.height(0),0);assert.ok(bars.maximum>0);
});
