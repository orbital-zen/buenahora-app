import {sql, type MigrateUpArgs, type MigrateDownArgs} from '@payloadcms/db-postgres';
export async function up({db}:MigrateUpArgs) {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS reservation_practice_profiles (
      workspace_id integer NOT NULL REFERENCES workspaces(id) ON DELETE RESTRICT,
      user_id integer NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
      presentation jsonb NOT NULL,
      published boolean NOT NULL DEFAULT false,
      revision integer NOT NULL DEFAULT 1,
      PRIMARY KEY (workspace_id,user_id)
    );
    CREATE UNIQUE INDEX IF NOT EXISTS practice_public_per_workspace
      ON reservation_practice_profiles(workspace_id) WHERE published;
  `);
}
export async function down({db}:MigrateDownArgs) {
  await db.execute(sql`DROP TABLE reservation_practice_profiles;`);
}
