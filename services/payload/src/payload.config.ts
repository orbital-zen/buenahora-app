import {buildConfig} from 'payload';
import {postgresAdapter} from '@payloadcms/db-postgres';
import {Users} from './collections/Users.ts';
import {Workspaces} from './collections/Workspaces.ts';
import {Documents} from './collections/Documents.ts';
import {Integrations} from './collections/Integrations.ts';
import {Deliveries} from './collections/Deliveries.ts';
import {Files} from './features/documents/receipts.ts';
import {WorkspaceFiles} from './features/documents/files.ts';
import {WorkspaceFolders} from './features/documents/folders.ts';
import {Notifications,meetingDirectoryEndpoint,notificationDirectoryEndpoint} from './features/notifications/config.ts';
import {ModuleGrants} from './modules/grants.ts';
import {ModuleInstallations,modulesEndpoints} from './modules/index.ts';
import {reservationEndpoints} from './features/appointments/api.ts';
import {publicReservationEndpoints} from './features/appointments/public.ts';
import {whatsappReservationEndpoints} from './features/appointments/whatsapp.ts';
import {nativeWorkspaceEndpoints} from './features/assistant/api.ts';
import {platformAdminEndpoints} from './features/platform-admin/api.ts';
import {cashFlowEndpoints} from './features/cash-flow/api.ts';
import {inviteMemberEndpoint,acceptInvitationEndpoint} from './features/auth/invitations.ts';
import {registrationEndpoint} from './features/auth/registration.ts';
import {brandingEndpoint} from './features/company/branding.ts';
export default buildConfig({
 secret:process.env.PAYLOAD_SECRET||'',serverURL:process.env.PAYLOAD_PUBLIC_URL||'http://localhost:3001',
 admin:{user:'users',importMap:{baseDir:process.cwd()}},
 // Schema changes require reviewed migrations. Historical tables are never dropped by dev startup.
 db:postgresAdapter({pool:{connectionString:process.env.DATABASE_URL},push:false,tablesFilter:['!billing_*','!reservation_*','!module_grant_events','!native_*','!comments','!vault','!polls','!poll_votes']}),
 collections:[ModuleInstallations,ModuleGrants,Users,Workspaces,Documents,Integrations,Deliveries,Notifications,Files,WorkspaceFiles,WorkspaceFolders],
 typescript:{outputFile:'src/payload-types.ts'},
 endpoints:[...nativeWorkspaceEndpoints,...modulesEndpoints,...reservationEndpoints,...publicReservationEndpoints,...whatsappReservationEndpoints,...platformAdminEndpoints,...cashFlowEndpoints,inviteMemberEndpoint,acceptInvitationEndpoint,brandingEndpoint,registrationEndpoint,meetingDirectoryEndpoint,notificationDirectoryEndpoint],
});
