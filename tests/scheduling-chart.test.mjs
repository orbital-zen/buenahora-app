import test from 'node:test';
import assert from 'node:assert/strict';
import { schedulingChart } from '../src/features/appointments/agenda/chart-model.ts';
test('scheduling chart uses actual daily counts and keeps empty/constant/30-day series bounded', () => {
  for (const counts of [[], [0], [1,1,1,1], [0,5,1,0,8,2,0], Array.from({length:30},(_,i)=>i%6)]) {
    const plot=schedulingChart(counts.map((count,i)=>({day:'2026-11-'+String(i+1).padStart(2,'0'),count})));
    assert.equal(plot.points.length, counts.length);
    assert.ok(!/NaN|Infinity/.test(plot.path+plot.area));
    plot.points.forEach(([x,y],i)=>{
      assert.ok(x>=plot.left&&x<=plot.right);
      assert.ok(y>=plot.top&&y<=plot.baseline);
      assert.ok(Math.abs((plot.baseline-y)/(plot.baseline-plot.top)*plot.maximum-counts[i])<.00001);
    });
    if (new Set(counts).size===1) assert.equal(new Set(plot.points.map(([,y])=>y)).size,1);
  }
});
