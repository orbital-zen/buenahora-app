import {Pool} from 'pg';
import {readdir,readFile} from 'node:fs/promises';
const url=new URL(process.env.NATIVE_TEST_DATABASE_URL||'');
if(!['127.0.0.1','localhost'].includes(url.hostname)||!url.pathname.endsWith('_test'))throw new Error('Solo base local _test.');
const db=new Pool({connectionString:url.href});
try{
 const files=(await readdir('src/migrations')).filter(f=>/^\d.*\.ts$/.test(f)).sort();
 for(const file of files){const source=await readFile('src/migrations/'+file,'utf8');const up=source.split('export async function down')[0];const matches=[...up.matchAll(/sql`([\s\S]*?)`/g)];for(const match of matches){if(match[1].includes('${'))throw new Error('Use Payload migrator for interpolated SQL.');await db.query(match[1]);}console.log('Migración test:',file);}
}finally{await db.end();}
