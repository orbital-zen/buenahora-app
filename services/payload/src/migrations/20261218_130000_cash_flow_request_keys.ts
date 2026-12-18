import {sql, type MigrateUpArgs, type MigrateDownArgs} from '@payloadcms/db-postgres';

export async function up({db}: MigrateUpArgs) {
  await db.execute(sql`
    ALTER TABLE cash_flow_entries ADD COLUMN request_key uuid, ADD COLUMN request_fingerprint text;
    CREATE UNIQUE INDEX cash_flow_entries_request_key
      ON cash_flow_entries(workspace_id, request_key) WHERE request_key IS NOT NULL;
  `);
}

export async function down({db}: MigrateDownArgs) {
  await db.execute(sql`
    DROP INDEX cash_flow_entries_request_key;
    ALTER TABLE cash_flow_entries DROP COLUMN request_key, DROP COLUMN request_fingerprint;
  `);
}
