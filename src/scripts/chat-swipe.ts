/** Dismiss an internal drawer with a deliberate horizontal swipe; preserve vertical scrolling and form gestures. */
export const isChatBackSwipe=(dx:number,dy:number)=>dx>80&&Math.abs(dx)>Math.abs(dy)*1.6;
export function installChatSwipe(pane:HTMLElement,back:()=>void){
  let start:{x:number;y:number;id:number}|undefined;
  pane.addEventListener('pointerdown',event=>{
    if(event.button!==0||(event.target as Element).closest('input,textarea,select,button,a,summary'))return;
    start={x:event.clientX,y:event.clientY,id:event.pointerId};
  });
  pane.addEventListener('pointerup',event=>{
    if(!start||event.pointerId!==start.id)return;
    const dx=event.clientX-start.x,dy=event.clientY-start.y;start=undefined;
    if(isChatBackSwipe(dx,dy))back();
  });
  pane.addEventListener('pointercancel',()=>{start=undefined;});
  pane.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();back();}});
}
