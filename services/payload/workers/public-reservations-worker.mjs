import {dispatchWhatsApp} from '../src/features/appointments/whatsapp.ts';
import {reservationPool} from '../src/features/appointments/store.ts';
let stopped=false,wake;
process.on('SIGTERM',()=>{stopped=true;wake?.();});process.on('SIGINT',()=>{stopped=true;wake?.();});
do{try{await dispatchWhatsApp();}catch{console.error('Reservas: no se pudo completar el ciclo de avisos.');if(process.argv.includes('--once'))process.exitCode=1;}
if(process.argv.includes('--once'))break;if(!stopped)await new Promise(resolve=>{const timer=setTimeout(resolve,15000);wake=()=>{clearTimeout(timer);resolve();};});}while(!stopped);
await reservationPool.end();
