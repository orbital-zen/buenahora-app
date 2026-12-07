import {
  sql,
  type MigrateUpArgs,
  type MigrateDownArgs,
} from "@payloadcms/db-postgres";
/** Additive only. Apply explicitly to a reviewed environment; never runs from a web request. */
export async function up({ db }: MigrateUpArgs) {
  await db.execute(sql`
 CREATE TABLE IF NOT EXISTS native_preferences (
  workspace_id integer NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  value jsonb NOT NULL, revision integer NOT NULL DEFAULT 1, updated_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(workspace_id,user_id));
 CREATE TABLE IF NOT EXISTS native_conversations (
  id uuid PRIMARY KEY,workspace_id integer NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,title varchar(120) NOT NULL,
  draft text NOT NULL DEFAULT '',created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT now()+interval '90 days');
 CREATE INDEX IF NOT EXISTS native_conversations_retention ON native_conversations(expires_at);
 CREATE INDEX IF NOT EXISTS native_conversations_owner ON native_conversations(workspace_id,user_id,updated_at DESC);
 CREATE TABLE IF NOT EXISTS native_messages (
  id uuid PRIMARY KEY,conversation_id uuid NOT NULL REFERENCES native_conversations(id) ON DELETE CASCADE,
  role varchar(12) NOT NULL CHECK(role IN ('user','assistant')),content text NOT NULL,components jsonb NOT NULL DEFAULT '[]',
  status varchar(16) NOT NULL DEFAULT 'complete',created_at timestamptz NOT NULL DEFAULT now());
 CREATE INDEX IF NOT EXISTS native_messages_conversation ON native_messages(conversation_id,created_at);
 CREATE TABLE IF NOT EXISTS native_executions (
  id uuid PRIMARY KEY,workspace_id integer NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,conversation_id uuid REFERENCES native_conversations(id) ON DELETE CASCADE,
  tool varchar(80) NOT NULL,parameters jsonb NOT NULL,state varchar(20) NOT NULL DEFAULT 'prepared',
  result jsonb,created_at timestamptz NOT NULL DEFAULT now(),expires_at timestamptz NOT NULL DEFAULT now()+interval '10 minutes',
  confirmed_at timestamptz,completed_at timestamptz);
 CREATE INDEX IF NOT EXISTS native_executions_owner ON native_executions(workspace_id,user_id,created_at);
 CREATE TABLE IF NOT EXISTS native_audit (
  id bigserial PRIMARY KEY,workspace_id integer NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,action varchar(80) NOT NULL,
  execution_id uuid,result varchar(24) NOT NULL,duration_ms integer,created_at timestamptz NOT NULL DEFAULT now());
 CREATE INDEX IF NOT EXISTS native_audit_owner ON native_audit(workspace_id,user_id,created_at);
 CREATE TABLE IF NOT EXISTS native_limits (
  workspace_id integer NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  bucket bigint NOT NULL,count integer NOT NULL DEFAULT 1,PRIMARY KEY(workspace_id,user_id,bucket));
`);
}
export async function down(_args: MigrateDownArgs) {
  throw new Error(
    "La reversión requiere exportar y revisar preferencias y conversaciones; no se eliminan datos automáticamente.",
  );
}
