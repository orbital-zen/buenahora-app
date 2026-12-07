/** Explicit maintenance command. Does not run at application startup. */
import {Pool} from 'pg';
if(!process.env.DATABASE_URL)throw new Error('Configura DATABASE_URL para ejecutar retención.');
const db=new Pool({connectionString:process.env.DATABASE_URL,max:1});
try{
 await db.query('BEGIN');
 await db.query('DELETE FROM native_conversations WHERE expires_at<now()');
 await db.query("DELETE FROM native_executions WHERE created_at<now()-interval '90 days'");
 await db.query("DELETE FROM native_audit WHERE created_at<now()-interval '90 days'");
 await db.query('DELETE FROM native_limits WHERE bucket<floor(extract(epoch FROM now())/60)-2880');
 await db.query('COMMIT');console.log('Retención del espacio de trabajo completada.');
}catch(error){await db.query('ROLLBACK');throw error;}finally{await db.end();}
