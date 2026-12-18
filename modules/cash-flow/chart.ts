import {smoothLine} from '../../src/components/ui/chart-path.ts';
/** Chart geometry for cash flow. Same canvas and interpolation as the agenda chart, but allows negative balances. */
export function niceStep(maximum:number){
  if(maximum<=0)return 1;
  const raw=maximum/2,power=10**Math.floor(Math.log10(raw)),unit=raw/power;
  return (unit<=1?1:unit<=2?2:unit<=2.5?2.5:unit<=5?5:10)*power;
}
export function balanceChart(values:readonly number[]){
  const width=610,height=210,left=64,right=594,top=18,bottom=178;
  const clean=values.map(value=>Number.isFinite(value)?value:0);
  const step=niceStep(Math.max(1,...clean.map(Math.abs)));
  const maximum=Math.max(step,Math.ceil(Math.max(0,...clean)/step)*step);
  const minimum=Math.min(0,Math.floor(Math.min(0,...clean)/step)*step);
  const y=(value:number)=>bottom-(value-minimum)/(maximum-minimum)*(bottom-top);
  const points=clean.map((value,index)=>[
    clean.length===1?(left+right)/2:left+index/Math.max(1,clean.length-1)*(right-left),
    Math.round(y(value)*100)/100,
  ]);
  const path=smoothLine(points);
  const zero=y(0);
  const area=points.length>1?`${path} L${points.at(-1)![0]},${zero} L${points[0][0]},${zero} Z`:'';
  const ticks:number[]=[];
  for(let value=minimum;value<=maximum+step/2;value+=step)ticks.push(value);
  return {width,height,left,right,top,bottom,minimum,maximum,zero,points,path,area,ticks:ticks.map(value=>({value,y:y(value)}))};
}
/** Paired bars per month (income, expense) on a shared scale. */
export function comparisonBars(pairs:readonly {income:number;expense:number}[]){
  const left=70,right=630,top=14,baseline=196;
  const slot=(right-left)/Math.max(1,pairs.length);
  const barWidth=Math.min(22,slot*.36);
  const step=niceStep(Math.max(1,...pairs.flatMap(pair=>[pair.income,pair.expense])));
  const maximum=Math.max(step,Math.ceil(Math.max(0,...pairs.flatMap(pair=>[pair.income,pair.expense]))/step)*step);
  const height=(value:number)=>Math.max(0,value)/maximum*(baseline-top);
  return {left,right,top,baseline,slot,barWidth,maximum,height,ticks:[0,maximum/2,maximum]};
}
