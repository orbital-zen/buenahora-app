import {sql, type MigrateUpArgs, type MigrateDownArgs} from '@payloadcms/db-postgres';
/** Manual cash-flow entries. Rows are voided, never deleted, so the history stays auditable. */
export async function up({db}:MigrateUpArgs) {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS cash_flow_entries (
      id serial PRIMARY KEY,
      workspace_id integer NOT NULL REFERENCES workspaces(id) ON DELETE RESTRICT,
      kind text NOT NULL CHECK (kind IN ('income','expense')),
      category text NOT NULL,
      occurred_on date NOT NULL,
      amount_minor bigint NOT NULL CHECK (amount_minor > 0),
      currency text NOT NULL DEFAULT 'CLP',
      description text NOT NULL DEFAULT '',
      created_by integer NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      voided_at timestamptz,
      voided_by integer REFERENCES users(id) ON DELETE RESTRICT,
      version integer NOT NULL DEFAULT 1
    );
    CREATE INDEX IF NOT EXISTS cash_flow_entries_period
      ON cash_flow_entries(workspace_id,occurred_on) WHERE voided_at IS NULL;
    CREATE TABLE IF NOT EXISTS cash_flow_audit (
      id bigserial PRIMARY KEY,
      workspace_id integer NOT NULL REFERENCES workspaces(id) ON DELETE RESTRICT,
      entry_id integer NOT NULL REFERENCES cash_flow_entries(id) ON DELETE RESTRICT,
      actor_id integer NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
      action text NOT NULL,
      data jsonb NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS cash_flow_audit_entry ON cash_flow_audit(workspace_id,entry_id);
  `);
}
export async function down({db}:MigrateDownArgs) {
  await db.execute(sql`DROP TABLE cash_flow_audit; DROP TABLE cash_flow_entries;`);
}
