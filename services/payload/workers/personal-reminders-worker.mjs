// In-app reminders are personal. No email, WhatsApp or external delivery.
import {getPayload} from 'payload';
import config from '../src/payload.config.ts';
import {dispatchPersonalReminders} from '../src/features/reminders/delivery.ts';
const payload=await getPayload({config});
let stopped=false;
process.on('SIGTERM',()=>{stopped=true;});process.on('SIGINT',()=>{stopped=true;});
try {do{try{await dispatchPersonalReminders(payload);}catch(error){console.error('Reminder sweep failed:',error instanceof Error?error.message:'unknown error');}if(!process.argv.includes('--once')&&!stopped)await new Promise(resolve=>setTimeout(resolve,15000));else break;}while(!stopped);}finally{await payload.destroy();}
