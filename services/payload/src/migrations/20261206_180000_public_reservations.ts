import {sql,type MigrateUpArgs,type MigrateDownArgs} from '@payloadcms/db-postgres';
export async function up({db}:MigrateUpArgs){await db.execute(sql`
CREATE UNIQUE INDEX reservation_booking_workspace_id_idx ON reservation_bookings(workspace_id,id);
CREATE TABLE reservation_public_profiles (
 workspace_id integer PRIMARY KEY REFERENCES workspaces(id) ON DELETE RESTRICT,
 owner_id integer NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 slug varchar(80) NOT NULL UNIQUE, enabled boolean NOT NULL DEFAULT false,
 service_ids jsonb NOT NULL DEFAULT '[]',
 name varchar(160) NOT NULL, description varchar(1000) NOT NULL DEFAULT '',
 address varchar(300) NOT NULL DEFAULT '', privacy_text varchar(2000) NOT NULL DEFAULT '',
 cancellation_hours integer NOT NULL DEFAULT 2 CHECK(cancellation_hours BETWEEN 0 AND 720),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE reservation_public_links (
 token_hash char(64) PRIMARY KEY, workspace_id integer NOT NULL REFERENCES workspaces(id),
 booking_id integer NOT NULL REFERENCES reservation_bookings(id), expires_at timestamptz NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(workspace_id,booking_id) REFERENCES reservation_bookings(workspace_id,id)
);
CREATE INDEX reservation_public_links_booking_idx ON reservation_public_links(workspace_id,booking_id);
CREATE TABLE reservation_public_rates (
 key char(64) PRIMARY KEY, hits integer NOT NULL, expires_at timestamptz NOT NULL
);
CREATE TABLE reservation_waitlist (
 id serial PRIMARY KEY, workspace_id integer NOT NULL REFERENCES workspaces(id),
 service_id integer NOT NULL, professional_id integer, location_id integer,
 day date NOT NULL, customer_name varchar(160) NOT NULL, customer_email varchar(254) NOT NULL,
 phone varchar(16), consent boolean NOT NULL DEFAULT false,
 state varchar NOT NULL DEFAULT 'waiting' CHECK(state IN ('waiting','notified','booked','removed','expired')),
 token_hash char(64) NOT NULL UNIQUE, request_key varchar(100) NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL DEFAULT now()+interval '30 days',
 UNIQUE(workspace_id,request_key),
 FOREIGN KEY(workspace_id,service_id) REFERENCES reservation_catalog(workspace_id,id),
 FOREIGN KEY(workspace_id,professional_id) REFERENCES reservation_catalog(workspace_id,id),
 FOREIGN KEY(workspace_id,location_id) REFERENCES reservation_catalog(workspace_id,id)
);
CREATE INDEX reservation_waitlist_pending_idx ON reservation_waitlist(workspace_id,day,state);
CREATE TABLE reservation_whatsapp_config (
 workspace_id integer PRIMARY KEY REFERENCES workspaces(id),
 enabled boolean NOT NULL DEFAULT false, phone_number_id varchar(30) NOT NULL UNIQUE, credentials text NOT NULL, verified_at timestamptz,
 daily_limit integer NOT NULL DEFAULT 50 CHECK(daily_limit BETWEEN 1 AND 10000),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE reservation_whatsapp_outbox (
 id bigserial PRIMARY KEY, workspace_id integer NOT NULL REFERENCES workspaces(id),
 booking_id integer REFERENCES reservation_bookings(id), waitlist_id integer REFERENCES reservation_waitlist(id),
 kind varchar NOT NULL CHECK(kind IN ('confirmation','reminder','waitlist')),
 dedupe_key varchar(160) NOT NULL, sealed_payload text NOT NULL,
 state varchar NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','sending','sent','delivered','read','failed','unknown','canceled')),
 due_at timestamptz NOT NULL, message_id varchar, error_code varchar(80),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(workspace_id,dedupe_key)
);
CREATE INDEX reservation_whatsapp_due_idx ON reservation_whatsapp_outbox(state,due_at);
`);}
export async function down({db}:MigrateDownArgs){await db.execute(sql`
DROP TABLE reservation_whatsapp_outbox;
DROP TABLE reservation_whatsapp_config;
DROP TABLE reservation_waitlist;
DROP TABLE reservation_public_rates;
DROP TABLE reservation_public_links;
DROP TABLE reservation_public_profiles;
DROP INDEX reservation_booking_workspace_id_idx;
`);}
