/** Explicit local bootstrap only. Never use against a production database. */
import {Pool} from 'pg';import {readFile,readdir,writeFile,mkdir,chmod} from 'node:fs/promises';import {randomBytes} from 'node:crypto';import {resolve} from 'node:path';
const url=new URL(process.env.DATABASE_URL||'');
if(process.env.LOCAL_OWNER_SETUP!=='1'||!['127.0.0.1','localhost'].includes(url.hostname)||url.pathname!=='/orbital_local')throw new Error('Requires explicit local orbital_local database.');
const email=process.env.LOCAL_OWNER_EMAIL||'';if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new Error('Set LOCAL_OWNER_EMAIL.');
const output=resolve(process.env.LOCAL_OWNER_OUTPUT||'.local-owner');await mkdir(output,{recursive:true,mode:0o700});await chmod(output,0o700);
const db=new Pool({connectionString:url.href});
try{
 const exists=(await db.query("SELECT to_regclass('public.users') AS users")).rows[0].users;
 if(!exists){for(const file of(await readdir('src/migrations')).filter(file=>/^\d.*\.ts$/.test(file)).sort()){const source=(await readFile('src/migrations/'+file,'utf8')).split('export async function down')[0];for(const match of source.matchAll(/sql`([\s\S]*?)`/g)){if(match[1].includes('${'))throw new Error('Use the official migrator for interpolated SQL.');await db.query(match[1]);}}}
 const count=(await db.query('SELECT count(*)::int AS count FROM users')).rows[0].count;
 if(count&&process.env.LOCAL_OWNER_REISSUE!=='1')throw new Error('Local database already has users. No account was modified.');
}finally{await db.end();}
process.env.NODE_ENV='production';
const {getPayload,createLocalReq}=await import('payload');const config=(await import('./src/payload.config.ts')).default;const payload=await getPayload({config});
try{
 const existing=await payload.find({collection:'users',where:{email:{equals:email}},limit:1,overrideAccess:true,depth:0});let owner=existing.docs[0];
 if(!owner){const workspace=await payload.create({collection:'workspaces',data:{name:'Mi empresa'},overrideAccess:true});owner=await payload.create({collection:'users',data:{name:'Cristian',email,password:randomBytes(48).toString('base64url'),role:'owner',workspace:workspace.id},overrideAccess:true});}
 if(owner.role!=='owner'||owner.disabled)throw new Error('Local owner identity does not match.');
 const workspace=Number(typeof owner.workspace==='object'?owner.workspace.id:owner.workspace);
 const {reservationPool}=await import('./src/features/appointments/store.ts');
 await reservationPool.query("INSERT INTO module_grants(workspace_id,module_id,workspace_key,enabled,changed_by) VALUES($1,'reservations',$2,true,'local-owner-setup') ON CONFLICT(workspace_key) DO UPDATE SET enabled=true",[workspace,workspace+':reservations']);
 process.env.SAAS_ADMIN_USER_IDS=String(owner.id);
 const req=await createLocalReq({user:owner,payload},payload);
 const token=await payload.forgotPassword({collection:'users',data:{email},disableEmail:true,expiration:3600000,req});if(!token)throw new Error('Could not prepare activation.');
 await writeFile(output+'/activation.url',(process.env.SAAS_PUBLIC_URL||'http://127.0.0.1:4360')+'/acceso/activar#token='+encodeURIComponent(token),{mode:0o600});await chmod(output+'/activation.url',0o600);
 await writeFile(output+'/owner.json',JSON.stringify({email,userId:owner.id,workspaceId:workspace}),{mode:0o600});
 console.log(JSON.stringify({local:true,email,userId:owner.id,workspaceId:workspace,activationPrepared:true}));
 await reservationPool.end();
}finally{await payload.destroy();}
