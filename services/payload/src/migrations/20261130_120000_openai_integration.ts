import {sql,type MigrateUpArgs,type MigrateDownArgs} from '@payloadcms/db-postgres';
export async function up({db}:MigrateUpArgs):Promise<void>{
 await db.execute(sql`ALTER TYPE "public"."enum_integrations_provider" ADD VALUE IF NOT EXISTS 'openai';`);
}
export async function down(_args:MigrateDownArgs):Promise<void>{
 throw new Error('La reversión debe conservar las conexiones cifradas de OpenAI existentes. Desconéctalas desde Integraciones antes de una migración manual.');
}
