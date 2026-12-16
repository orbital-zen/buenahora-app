/** Shared horizontal navigation; vertical scrolling and form controls remain native. */
export function installHorizontalDayNavigation(root:HTMLElement,options:{within:(target:Element)=>boolean;step:(offset:number,source:'gesture'|'keyboard')=>void;keyboard?:boolean}){
  let pointer:{id:number;x:number;y:number}|undefined;
  let suppressClickUntil=0,wheelDistance=0,wheelLast=0,wheelLock=0;
  const within=(target:EventTarget|null)=>target instanceof Element&&options.within(target)&&!target.closest('input,select,textarea,[contenteditable="true"]');
  const step=(offset:number)=>{suppressClickUntil=performance.now()+350;options.step(offset,'gesture');};
  root.addEventListener('pointerdown',event=>{
    if(event.pointerType==='mouse'||!event.isPrimary||!within(event.target))return;
    pointer={id:event.pointerId,x:event.clientX,y:event.clientY};
  },{passive:true});
  root.addEventListener('pointercancel',()=>{pointer=undefined;},{passive:true});
  root.addEventListener('pointerup',event=>{
    const start=pointer;pointer=undefined;
    if(!start||event.pointerId!==start.id)return;
    const x=event.clientX-start.x,y=event.clientY-start.y;
    if(Math.abs(x)>=48&&Math.abs(x)>Math.abs(y)*1.4)step(x<0?1:-1);
  },{passive:true});
  root.addEventListener('click',event=>{if(performance.now()<suppressClickUntil){event.preventDefault();event.stopImmediatePropagation();}},true);
  root.addEventListener('wheel',event=>{
    if(event.ctrlKey||!within(event.target)||Math.abs(event.deltaX)<=Math.abs(event.deltaY)*1.4)return;
    event.preventDefault();const now=performance.now();if(now<wheelLock)return;
    if(now-wheelLast>180)wheelDistance=0;wheelLast=now;
    wheelDistance+=event.deltaX*(event.deltaMode===1?16:event.deltaMode===2?root.clientWidth:1);
    if(Math.abs(wheelDistance)>=64){step(wheelDistance>0?1:-1);wheelDistance=0;wheelLock=now+500;}
  },{passive:false});
  if(options.keyboard)root.addEventListener('keydown',event=>{
    if(event.altKey||event.ctrlKey||event.metaKey||!within(event.target)||!['ArrowLeft','ArrowRight'].includes(event.key))return;
    event.preventDefault();options.step(event.key==='ArrowRight'?1:-1,'keyboard');
  });
}
