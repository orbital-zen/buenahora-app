import {dueReminders,reminderKey} from "./model.ts";
import {canView} from "../../access/permissions.ts";
const relationId=(value:any)=>String(typeof value==='object'&&value?value.id:value);
export async function dispatchPersonalReminders(payload:any){
  let page=1;
  do {
    const batch=await payload.find({collection:'documents',where:{and:[{key:{contains:'focus:'}},{privateOwner:{exists:true}},{deletedAt:{exists:false}}]},limit:100,page,depth:0,overrideAccess:true});
    for(const doc of batch.docs){
      const owner=String(doc.privateOwner||''),workspace=relationId(doc.workspace);
      if(doc.key!=='focus:'+owner||String(doc.value?.privateOwner)!==owner)continue;
      const due=dueReminders(doc.value?.reminders);if(!due.length)continue;
      const user=await payload.findByID({collection:'users',id:owner,depth:0,overrideAccess:true}).catch(()=>null);
      if(!user||user.disabled||user.deletedAt||relationId(user.workspace)!==workspace||!canView(user,'profile'))continue;
      for(const reminder of due){
        // Resolve recipients from stored IDs only, never a name provided by the command.
        const recipients=reminder.recipients||[owner];
        for(const recipient of recipients){
          const member=recipient===owner?user:await payload.findByID({collection:'users',id:recipient,depth:0,overrideAccess:true}).catch(()=>null);
          if(!member||member.disabled||member.deletedAt||relationId(member.workspace)!==workspace||!canView(member,'profile'))continue;
          const key=reminderKey(workspace,owner,reminder)+(reminder.recipients?':'+recipient:'');
          const existing=await payload.find({collection:'notifications',where:{key:{equals:key}},limit:1,depth:0,overrideAccess:true});if(existing.docs.length)continue;
          const latest=await payload.findByID({collection:'documents',id:doc.id,depth:0,overrideAccess:true});
          const current=dueReminders(latest.value?.reminders).find(r=>r.id===reminder.id&&r.at===reminder.at);
          if(latest.deletedAt||String(latest.privateOwner)!==owner||relationId(latest.workspace)!==workspace||!current||!(current.recipients||[owner]).includes(recipient))continue;
          try{await payload.create({collection:'notifications',data:{key,workspace:doc.workspace,recipient:member.id,authorId:owner,kind:'message',authorName:'BuenaHora · Recordatorio',text:current.title},overrideAccess:true});}
          catch(error){const winner=await payload.find({collection:'notifications',where:{key:{equals:key}},limit:1,overrideAccess:true});if(!winner.docs.length)throw error;}
        }
      }
    }
    if(!batch.hasNextPage)break;page++;
  }while(true);
}
