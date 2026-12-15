# Archivos reorganizados

Los movimientos principales conservan los contratos y se actualizaron sus imports. Las extracciones posteriores se encuentran por funcionalidad. Los manifiestos de integración y respaldos permiten revisar cada archivo.

| Antes | Ahora |
|---|---|
| `src/components/workspace/Workspace.astro` | `src/components/shell/AppShell.astro` |
| `src/components/workspace/Agenda.astro` | `src/features/appointments/components/Agenda.astro` |
| `src/components/workspace/PublicReservations.astro` | `src/features/appointments/components/PublicReservations.astro` |
| `src/components/saas/ReservationsPanel.astro` | `src/features/appointments/components/ManagementPanel.astro` |
| `src/components/saas/BillingPanel.astro` | `src/features/billing/components/BillingPanel.astro` |
| `src/components/saas/Auth.astro` | `src/features/auth/components/Auth.astro` |
| `src/components/saas/Icon.astro` | `src/components/ui/Icon.astro` |
| `src/components/saas/ThemeInit.astro` | `src/components/ui/ThemeInit.astro` |
| `src/scripts/native-workspace.ts` | `src/components/shell/client.ts` |
| `src/scripts/workspace-reservations.ts` | `src/features/appointments/catalog/client.ts` |
| `src/scripts/scheduling-dashboard.ts` | `src/features/appointments/agenda/dashboard.ts` |
| `src/scripts/workspace-chart-inspect.ts` | `src/features/appointments/agenda/chart-inspection.ts` |
| `src/scripts/workspace-billing.ts` | `src/features/billing/client.ts` |
| `src/scripts/workspace-files.ts` | `src/features/documents/client.ts` |
| `src/scripts/workspace-file-motion.ts` | `src/features/documents/file-motion.ts` |
| `src/scripts/platform-admin.ts` | `src/features/platform-admin/client.ts` |
| `src/features/workspace/contracts.ts` | `src/lib/api/contracts.ts` |
| `src/features/workspace/navigation.ts` | `src/components/shell/navigation.ts` |
| `src/server/workspace/ai.ts` | `src/features/assistant/server/runtime.ts` |
| `src/lib/saas/server.ts` | `src/lib/api/server.ts` |
| `src/lib/saas/permissions.ts` | `src/lib/permissions/index.ts` |
| `src/lib/saas/integrations.ts` | `src/lib/integrations/connections.ts` |
| `src/lib/saas/formats.ts` | `src/lib/utils/formats.ts` |
| `src/lib/saas/icons.ts` | `src/components/ui/icons.ts` |
| `src/lib/saas/ui-feedback.ts` | `src/components/ui/feedback.ts` |
| `src/lib/saas/chart-path.ts` | `src/components/ui/chart-path.ts` |
| `src/lib/saas/meet.ts` | `src/features/appointments/meet/model.ts` |
| `src/lib/saas/date-ranges.ts` | `src/features/appointments/calendar/model.ts` |
| `src/lib/saas/scheduling.ts` | `src/features/appointments/catalog/navigation.ts` |
| `src/lib/saas/scheduling-demo.ts` | `src/features/appointments/catalog/demo.ts` |
| `src/lib/saas/scheduling-status.ts` | `src/features/appointments/catalog/status.ts` |
| `src/lib/saas/scheduling-chart.ts` | `src/features/appointments/agenda/chart-model.ts` |
| `src/lib/saas/file-order.ts` | `src/features/documents/order.ts` |
| `src/lib/saas/file-thumbnail.ts` | `src/features/documents/thumbnail.ts` |
| `src/lib/saas/files-library.ts` | `src/features/documents/library.ts` |
| `src/lib/saas/pdf-viewer.ts` | `src/features/documents/pdf.ts` |
| `src/lib/saas/zip.ts` | `src/lib/storage/zip.ts` |
| `src/lib/chatbot/llm.ts` | `src/features/assistant/server/providers/index.ts` |
| `src/lib/chatbot/anthropic.ts` | `src/features/assistant/server/providers/anthropic.ts` |
| `src/lib/chatbot/openai-connection.ts` | `src/features/assistant/server/providers/openai-connection.ts` |
| `src/lib/chatbot/reminder-command.ts` | `src/features/assistant/reminders/command.ts` |
| `services/payload/src/platform-admin.ts` | `services/payload/src/features/platform-admin/api.ts` |
| `services/payload/src/permissions.ts` | `services/payload/src/access/permissions.ts` |
| `services/payload/src/formats.ts` | `services/payload/src/lib/formats.ts` |
| `services/payload/src/retention.ts` | `services/payload/src/lib/retention.ts` |
| `services/payload/src/profile-policy.ts` | `services/payload/src/features/profile/policy.ts` |
| `services/payload/src/account-mail.ts` | `services/payload/src/features/notifications/mail.ts` |
| `services/payload/src/personal-reminders.ts` | `services/payload/src/features/reminders/model.ts` |
| `services/payload/src/personal-reminder-delivery.ts` | `services/payload/src/features/reminders/delivery.ts` |
| `services/payload/src/notifications.ts` | `services/payload/src/features/notifications/config.ts` |
| `services/payload/src/files.ts` | `services/payload/src/features/documents/receipts.ts` |
| `services/payload/src/workspace-files.ts` | `services/payload/src/features/documents/files.ts` |
| `services/payload/src/workspace-file-policy.ts` | `services/payload/src/features/documents/policy.ts` |
| `services/payload/src/workspace-folders.ts` | `services/payload/src/features/documents/folders.ts` |
| `services/payload/src/image-optimization.ts` | `services/payload/src/features/documents/images.ts` |
| `services/payload/src/ui-settings.ts` | `services/payload/src/features/company/palette.ts` |
| `services/payload/src/invitations.ts` | `services/payload/src/features/auth/invitations.ts` |
| `services/payload/src/store-integrations.ts` | `services/payload/src/features/billing/legacy/store-policy.ts` |
| `services/payload/src/reservations/images.ts` | `services/payload/src/features/appointments/images.ts` |
| `services/payload/src/reservations/api.ts` | `services/payload/src/features/appointments/api.ts` |
| `services/payload/src/reservations/dashboard.ts` | `services/payload/src/features/appointments/dashboard.ts` |
| `services/payload/src/reservations/whatsapp.ts` | `services/payload/src/features/appointments/whatsapp.ts` |
| `services/payload/src/reservations/domain.ts` | `services/payload/src/features/appointments/domain.ts` |
| `services/payload/src/reservations/public.ts` | `services/payload/src/features/appointments/public.ts` |
| `services/payload/src/reservations/holds.ts` | `services/payload/src/features/appointments/holds.ts` |
| `services/payload/src/reservations/store.ts` | `services/payload/src/features/appointments/store.ts` |
| `services/payload/src/workspace/contracts.ts` | `services/payload/src/features/assistant/contracts.ts` |
| `services/payload/src/workspace/api.ts` | `services/payload/src/features/assistant/api.ts` |
| `services/payload/src/workspace/policy.ts` | `services/payload/src/features/assistant/policy.ts` |
| `services/payload/src/billing/workspace-summary.ts` | `services/payload/src/features/billing/workspace-summary.ts` |
| `services/payload/src/billing/api.ts` | `services/payload/src/features/billing/api.ts` |
| `services/payload/src/billing/stores.ts` | `services/payload/src/features/billing/legacy/stores.ts` |
| `services/payload/src/billing/bridge.ts` | `services/payload/src/features/billing/bridge.ts` |
| `services/payload/src/billing/ledger.ts` | `services/payload/src/features/billing/ledger.ts` |
| `services/payload/src/billing/worker.ts` | `services/payload/src/features/billing/worker.ts` |
| `services/payload/billing-worker.mjs` | `services/payload/workers/billing-worker.mjs` |
| `services/payload/reservations-worker.mjs` | `services/payload/workers/reservations-worker.mjs` |
| `services/payload/personal-reminders-worker.mjs` | `services/payload/workers/personal-reminders-worker.mjs` |
| `services/payload/public-reservations-worker.mjs` | `services/payload/workers/public-reservations-worker.mjs` |
| `services/payload/native-retention.mjs` | `services/payload/workers/native-retention.mjs` |
| `services/payload/retention.mjs` | `services/payload/workers/retention.mjs` |

## Eliminaciones físicas

Corresponden a la matriz de retirada; no incluyen DROP de tablas ni migraciones. Los documentos anteriores se archivan en `docs/history/orbital`, no se consideran funcionalidades activas.

- `docs/00-LEEME.md`
- `docs/01-vision-y-aplicaciones.md`
- `docs/02-estado-actual.md`
- `docs/03-evolucion-y-decisiones.md`
- `docs/04-accesos-notificaciones.md`
- `docs/AGENDAMIENTO-VALOR-AGREGADO-CHILE.md`
- `docs/AUDITORIA-HOY-DESDE-1500.md`
- `docs/AUDITORIA-ZIP-AGENDAMIENTO.json`
- `docs/BENTO-Y-ACCESO-LOCAL.md`
- `docs/CIERRE-ANOTACIONES-10.md`
- `docs/CIERRE-ANOTACIONES-11.md`
- `docs/CIERRE-ANOTACIONES-17.md`
- `docs/CIERRE-ANOTACIONES-26.md`
- `docs/CIERRE-ANOTACIONES-9.md`
- `docs/CIERRE-ANOTACIONES-UI.md`
- `docs/CONTINUIDAD-AGENDAMIENTO.md`
- `docs/CONTINUIDAD-UX-SISTEMA.md`
- `docs/ESTADO-MODULO-RESERVAS.md`
- `docs/GUIA-UI-PANEL.md`
- `docs/INVENTARIO-MODULO-RESERVAS.json`
- `docs/OPERACION-AGENDAMIENTO.md`
- `docs/PARIDAD-AGENDAMIENTO.json`
- `docs/PARIDAD-AGENDAMIENTO.md`
- `docs/PLAN-MODULO-RESERVAS.md`
- `docs/PLAN-SERVICE-AS-SOFTWARE.md`
- `docs/RESERVAS-PUBLICAS-WHATSAPP.md`
- `docs/VALIDACION-ANOTACIONES-10.json`
- `docs/VALIDACION-ANOTACIONES-11.json`
- `docs/VALIDACION-ANOTACIONES-17.json`
- `docs/VALIDACION-ANOTACIONES-26.json`
- `docs/VALIDACION-ANOTACIONES-9.json`
- `docs/VALIDACION-ANOTACIONES-ACUMULADAS.json`
- `docs/VALIDACION-AUDITORIA-HOY.json`
- `docs/VALIDACION-CIERRE-ANOTACIONES.json`
- `docs/VALIDACION-EXTRAS-AGENDAMIENTO.json`
- `docs/VALIDACION-F2-AGENDAMIENTO.json`
- `docs/VALIDACION-IMAGENES-AGENDAMIENTO.json`
- `docs/VALIDACION-NAVEGACION-UI.json`
- `docs/VALIDACION-PAQUETES-AGENDAMIENTO.json`
- `docs/VALIDACION-PLAZOS-AGENDAMIENTO.json`
- `docs/VALIDACION-SISTEMA-UI.json`
- `docs/VALIDACION-UI-AGENDAMIENTO.json`
- `docs/WORKSPACE-2027-ARCHIVOS.md`
- `docs/WORKSPACE-2027-AUDITORIA.md`
- `docs/WORKSPACE-2027-EJECUCION.md`
- `docs/WORKSPACE-2027-ENTREGA.md`
- `docs/WORKSPACE-OPERACION-20261206.md`
- `docs/WORKSPACE-REFERENCE-AGENDA.md`
- `docs/evidence/verification.json`
- `docs/pixi-coolify.md`
- `modules/woo-dte-chile/README.md`
- `modules/woo-dte-chile/SHA256SUMS`
- `modules/woo-dte-chile/VALIDACION.md`
- `modules/woo-dte-chile/manifest.json`
- `modules/woo-dte-chile/package.py`
- `modules/woo-dte-chile/test-capabilities.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/LICENSE`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/composer.json`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/composer.lock`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/docs/API.md`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/docs/FUENTES.json`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/docs/INSTALACION.md`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/docs/PRUEBAS.md`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/docs/SEGURIDAD.md`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/docs/VALIDACION-SII.md`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/includes/Admin.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/includes/Barcode.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/includes/Builder.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/includes/Checkout.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/includes/Crypto.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/includes/Delivery.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/includes/Domain.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/includes/Orders.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/includes/Rest.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/includes/Service.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/includes/Sii.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/includes/Store.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/readme.txt`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/schemas/boleta/EnvioBOLETA_v11.xsd`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/schemas/boleta/xmldsignature_v10.xsd`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/schemas/dte/DTE_v10.xsd`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/schemas/dte/EnvioDTE_v10.xsd`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/schemas/dte/SiiTypes_v10.xsd`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/schemas/dte/xmldsignature_v10.xsd`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/tests/fixtures.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/tests/integration.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/tests/race-worker.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/tests/unit.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/tests/verify-pdf.py`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/autoload.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/composer/ClassLoader.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/composer/InstalledVersions.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/composer/LICENSE`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/composer/autoload_classmap.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/composer/autoload_namespaces.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/composer/autoload_psr4.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/composer/autoload_real.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/composer/autoload_static.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/composer/installed.json`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/composer/installed.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/composer/platform_check.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/CHANGELOG.TXT`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/LICENSE.TXT`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/Makefile`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/README.md`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/SECURITY.md`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/VERSION`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/composer.json`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/config/tcpdf_config.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/ae_fonts_2.0/COPYING`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/ae_fonts_2.0/ChangeLog`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/ae_fonts_2.0/README`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/aealarabiya.ctg.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/aealarabiya.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/aealarabiya.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/aefurat.ctg.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/aefurat.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/aefurat.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/cid0cs.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/cid0ct.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/cid0jp.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/cid0kr.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/courier.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/courierb.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/courierbi.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/courieri.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavu-fonts-ttf-2.33/AUTHORS`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavu-fonts-ttf-2.33/BUGS`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavu-fonts-ttf-2.33/LICENSE`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavu-fonts-ttf-2.33/NEWS`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavu-fonts-ttf-2.33/README`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavu-fonts-ttf-2.33/langcover.txt`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavu-fonts-ttf-2.33/unicover.txt`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavu-fonts-ttf-2.34/AUTHORS`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavu-fonts-ttf-2.34/BUGS`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavu-fonts-ttf-2.34/LICENSE`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavu-fonts-ttf-2.34/NEWS`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavu-fonts-ttf-2.34/README`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavu-fonts-ttf-2.34/langcover.txt`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavu-fonts-ttf-2.34/unicover.txt`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavusans.ctg.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavusans.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavusans.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavusansb.ctg.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavusansb.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavusansb.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavusansbi.ctg.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavusansbi.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavusansbi.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavusanscondensed.ctg.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavusanscondensed.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavusanscondensed.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavusanscondensedb.ctg.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavusanscondensedb.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavusanscondensedb.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavusanscondensedbi.ctg.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavusanscondensedbi.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavusanscondensedbi.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavusanscondensedi.ctg.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavusanscondensedi.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavusanscondensedi.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavusansextralight.ctg.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavusansextralight.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavusansextralight.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavusansi.ctg.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavusansi.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavusansi.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavusansmono.ctg.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavusansmono.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavusansmono.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavusansmonob.ctg.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavusansmonob.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavusansmonob.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavusansmonobi.ctg.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavusansmonobi.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavusansmonobi.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavusansmonoi.ctg.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavusansmonoi.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavusansmonoi.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavuserif.ctg.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavuserif.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavuserif.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavuserifb.ctg.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavuserifb.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavuserifb.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavuserifbi.ctg.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavuserifbi.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavuserifbi.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavuserifcondensed.ctg.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavuserifcondensed.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavuserifcondensed.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavuserifcondensedb.ctg.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavuserifcondensedb.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavuserifcondensedb.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavuserifcondensedbi.ctg.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavuserifcondensedbi.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavuserifcondensedbi.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavuserifcondensedi.ctg.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavuserifcondensedi.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavuserifcondensedi.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavuserifi.ctg.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavuserifi.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/dejavuserifi.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freefont-20100919/AUTHORS`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freefont-20100919/COPYING`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freefont-20100919/CREDITS`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freefont-20100919/ChangeLog`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freefont-20100919/INSTALL`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freefont-20100919/README`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freefont-20120503/AUTHORS`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freefont-20120503/COPYING`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freefont-20120503/CREDITS`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freefont-20120503/ChangeLog`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freefont-20120503/INSTALL`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freefont-20120503/README`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freefont-20120503/TROUBLESHOOTING`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freefont-20120503/USAGE`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freemono.ctg.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freemono.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freemono.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freemonob.ctg.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freemonob.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freemonob.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freemonobi.ctg.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freemonobi.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freemonobi.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freemonoi.ctg.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freemonoi.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freemonoi.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freesans.ctg.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freesans.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freesans.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freesansb.ctg.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freesansb.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freesansb.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freesansbi.ctg.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freesansbi.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freesansbi.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freesansi.ctg.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freesansi.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freesansi.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freeserif.ctg.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freeserif.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freeserif.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freeserifb.ctg.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freeserifb.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freeserifb.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freeserifbi.ctg.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freeserifbi.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freeserifbi.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freeserifi.ctg.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freeserifi.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/freeserifi.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/helvetica.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/helveticab.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/helveticabi.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/helveticai.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/hysmyeongjostdmedium.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/kozgopromedium.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/kozminproregular.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/msungstdlight.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/pdfacourier.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/pdfacourier.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/pdfacourierb.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/pdfacourierb.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/pdfacourierbi.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/pdfacourierbi.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/pdfacourieri.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/pdfacourieri.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/pdfahelvetica.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/pdfahelvetica.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/pdfahelveticab.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/pdfahelveticab.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/pdfahelveticabi.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/pdfahelveticabi.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/pdfahelveticai.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/pdfahelveticai.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/pdfasymbol.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/pdfasymbol.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/pdfatimes.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/pdfatimes.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/pdfatimesb.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/pdfatimesb.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/pdfatimesbi.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/pdfatimesbi.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/pdfatimesi.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/pdfatimesi.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/pdfazapfdingbats.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/pdfazapfdingbats.z`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/stsongstdlight.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/symbol.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/times.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/timesb.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/timesbi.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/timesi.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/uni2cid_ac15.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/uni2cid_ag15.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/uni2cid_aj16.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/uni2cid_ak12.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/fonts/zapfdingbats.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/include/barcodes/datamatrix.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/include/barcodes/pdf417.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/include/barcodes/qrcode.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/include/sRGB.icc`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/include/tcpdf_colors.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/include/tcpdf_filters.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/include/tcpdf_font_data.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/include/tcpdf_fonts.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/include/tcpdf_images.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/include/tcpdf_static.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/tcpdf.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/tcpdf_autoconfig.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/tcpdf_barcodes_1d.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/tcpdf_barcodes_2d.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/tools/.htaccess`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/tools/convert_fonts_examples.txt`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/vendor/tecnickcom/tcpdf/tools/tcpdf_addfont.php`
- `modules/woo-dte-chile/wordpress/woo-dte-chile/woo-dte-chile.php`
- `public/images/orbita-demo/clip.mp4`
- `public/images/orbita-nav/espacios.svg`
- `public/images/orbita-nav/notas.svg`
- `public/images/orbita-nav/tareas.svg`
- `public/modules/orbital-billing-cl-0.3.0.zip`
- `public/modules/woo-dte-chile-0.2.1.zip`
- `services/payload/billing-worker.mjs`
- `services/payload/native-retention.mjs`
- `services/payload/personal-reminders-worker.mjs`
- `services/payload/public-reservations-worker.mjs`
- `services/payload/realtime.mjs`
- `services/payload/reservations-worker.mjs`
- `services/payload/retention.mjs`
- `services/payload/src/account-mail.ts`
- `services/payload/src/billing/api.ts`
- `services/payload/src/billing/bridge.ts`
- `services/payload/src/billing/ledger.ts`
- `services/payload/src/billing/stores.ts`
- `services/payload/src/billing/worker.ts`
- `services/payload/src/billing/workspace-summary.ts`
- `services/payload/src/collaboration.ts`
- `services/payload/src/directory-preferences.ts`
- `services/payload/src/ecommerce.ts`
- `services/payload/src/encrypted.ts`
- `services/payload/src/files.ts`
- `services/payload/src/formats.ts`
- `services/payload/src/image-optimization.ts`
- `services/payload/src/invitations.ts`
- `services/payload/src/modules/registry.ts`
- `services/payload/src/modules/woo.ts`
- `services/payload/src/permissions.ts`
- `services/payload/src/personal-reminder-delivery.ts`
- `services/payload/src/personal-reminders.ts`
- `services/payload/src/planning.ts`
- `services/payload/src/platform-admin.ts`
- `services/payload/src/poll-policy.ts`
- `services/payload/src/polls.ts`
- `services/payload/src/private-canvas.ts`
- `services/payload/src/reservations/api.ts`
- `services/payload/src/reservations/dashboard.ts`
- `services/payload/src/reservations/domain.ts`
- `services/payload/src/reservations/holds.ts`
- `services/payload/src/reservations/images.ts`
- `services/payload/src/reservations/public.ts`
- `services/payload/src/reservations/store.ts`
- `services/payload/src/reservations/whatsapp.ts`
- `services/payload/src/retention.ts`
- `services/payload/src/store-integrations.ts`
- `services/payload/src/ui-settings.ts`
- `services/payload/src/work-management.ts`
- `services/payload/src/workspace-file-policy.ts`
- `services/payload/src/workspace-files.ts`
- `services/payload/src/workspace-folders.ts`
- `services/payload/src/workspace/api.ts`
- `services/payload/src/workspace/contracts.ts`
- `services/payload/src/workspace/policy.ts`
- `services/payload/tests/polls.test.mjs`
- `services/payload/tests/private-canvas.test.mjs`
- `src/assets/fonts/UNBOUNDED-LICENSE.txt`
- `src/assets/fonts/unbounded-variable.ttf`
- `src/components/saas/Auth.astro`
- `src/components/saas/BillingPanel.astro`
- `src/components/saas/Icon.astro`
- `src/components/saas/LegacyWorkspace.astro`
- `src/components/saas/ReservationsPanel.astro`
- `src/components/saas/ThemeInit.astro`
- `src/components/workspace/Agenda.astro`
- `src/components/workspace/PublicReservations.astro`
- `src/components/workspace/Workspace.astro`
- `src/features/workspace/contracts.ts`
- `src/features/workspace/navigation.ts`
- `src/layouts/WorkspaceLayout.astro`
- `src/lib/chatbot/anthropic.ts`
- `src/lib/chatbot/capabilities.ts`
- `src/lib/chatbot/entity-suggestions.ts`
- `src/lib/chatbot/llm.ts`
- `src/lib/chatbot/local.ts`
- `src/lib/chatbot/openai-connection.ts`
- `src/lib/chatbot/reminder-command.ts`
- `src/lib/chatbot/sales-request.ts`
- `src/lib/saas/archive-excerpt.ts`
- `src/lib/saas/avatar.ts`
- `src/lib/saas/business-palette.ts`
- `src/lib/saas/calculations.ts`
- `src/lib/saas/canvas-image.ts`
- `src/lib/saas/canvas-layout.ts`
- `src/lib/saas/canvas-organization.ts`
- `src/lib/saas/cards.ts`
- `src/lib/saas/chart-path.ts`
- `src/lib/saas/date-ranges.ts`
- `src/lib/saas/directory.ts`
- `src/lib/saas/file-order.ts`
- `src/lib/saas/file-thumbnail.ts`
- `src/lib/saas/files-library.ts`
- `src/lib/saas/formats.ts`
- `src/lib/saas/home.ts`
- `src/lib/saas/icons.ts`
- `src/lib/saas/integrations.ts`
- `src/lib/saas/meet.ts`
- `src/lib/saas/model.ts`
- `src/lib/saas/money.ts`
- `src/lib/saas/note-markdown.ts`
- `src/lib/saas/notification-time.ts`
- `src/lib/saas/order-details.ts`
- `src/lib/saas/overflow-hints.ts`
- `src/lib/saas/payload-store.ts`
- `src/lib/saas/pdf-viewer.ts`
- `src/lib/saas/permissions.ts`
- `src/lib/saas/poll-chart.ts`
- `src/lib/saas/poll-display.ts`
- `src/lib/saas/poll-notifications.ts`
- `src/lib/saas/rich-text.ts`
- `src/lib/saas/routes.ts`
- `src/lib/saas/scheduling-chart.ts`
- `src/lib/saas/scheduling-demo.ts`
- `src/lib/saas/scheduling-status.ts`
- `src/lib/saas/scheduling.ts`
- `src/lib/saas/scrum.ts`
- `src/lib/saas/search.ts`
- `src/lib/saas/selection-keyboard.ts`
- `src/lib/saas/server.ts`
- `src/lib/saas/space-cover.ts`
- `src/lib/saas/spatial.ts`
- `src/lib/saas/store-read.ts`
- `src/lib/saas/task-presentation.ts`
- `src/lib/saas/theme.ts`
- `src/lib/saas/ui-feedback.ts`
- `src/lib/saas/vision-transform.ts`
- `src/lib/saas/work-management.ts`
- `src/lib/saas/workspace-cache.ts`
- `src/lib/saas/zip.ts`
- `src/pages/api/saas/carts.ts`
- `src/pages/api/saas/comments.ts`
- `src/pages/api/saas/commerce.ts`
- `src/pages/api/saas/customers.ts`
- `src/pages/api/saas/orders.ts`
- `src/pages/api/saas/polls.ts`
- `src/pages/api/saas/realtime.ts`
- `src/pages/api/saas/seo.ts`
- `src/pages/api/saas/vault.ts`
- `src/pages/api/workspace/chat.ts`
- `src/pages/app/tienda/pedidos/[id].astro`
- `src/scripts/chat-swipe.ts`
- `src/scripts/date-pointer.ts`
- `src/scripts/native-workspace.ts`
- `src/scripts/platform-admin.ts`
- `src/scripts/priority-calendar.ts`
- `src/scripts/scheduling-dashboard.ts`
- `src/scripts/workspace-billing.ts`
- `src/scripts/workspace-business.ts`
- `src/scripts/workspace-canvas-media.ts`
- `src/scripts/workspace-canvas-organization.ts`
- `src/scripts/workspace-chart-inspect.ts`
- `src/scripts/workspace-chart-motion.ts`
- `src/scripts/workspace-chat-cards.ts`
- `src/scripts/workspace-chat-reminders.ts`
- `src/scripts/workspace-chat.ts`
- `src/scripts/workspace-directories.ts`
- `src/scripts/workspace-features.ts`
- `src/scripts/workspace-file-motion.ts`
- `src/scripts/workspace-files.ts`
- `src/scripts/workspace-home.ts`
- `src/scripts/workspace-inline.ts`
- `src/scripts/workspace-note-editor.ts`
- `src/scripts/workspace-planning.ts`
- `src/scripts/workspace-polls.ts`
- `src/scripts/workspace-preferences.ts`
- `src/scripts/workspace-presence.ts`
- `src/scripts/workspace-project-calendar.ts`
- `src/scripts/workspace-reservations.ts`
- `src/scripts/workspace-search.ts`
- `src/scripts/workspace-spatial.ts`
- `src/scripts/workspace-trash.ts`
- `src/scripts/workspace-work.ts`
- `src/scripts/workspace.ts`
- `src/server/workspace/ai.ts`
- `src/styles/native-legacy.css`
- `src/styles/workspace-system.css`
- `src/styles/workspace-type-scale.css`
- `src/styles/workspace-ui.css`
- `src/styles/workspace.css`
- `tests/calculations.test.mjs`
- `tests/saas-canvas-image.test.mjs`
- `tests/saas-home.test.mjs`
- `tests/saas-model.test.mjs`
- `tests/saas-planning.test.mjs`
- `tests/saas-shopify.test.mjs`
- `tests/saas-work.test.mjs`
- `tests/task-presentation.test.mjs`

También se retiró `src/assets/orbita-demo/diseno.png`, sin referencias activas, tras respaldarlo.
