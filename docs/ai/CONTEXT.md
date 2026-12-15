# Contexto técnico portable

BuenaHora: agendamiento y gestión de servicios, inicialmente para psicólogos independientes: un profesional por empresa. Astro + TypeScript en web; Payload/Next + PostgreSQL en backend; PHP privado para fiscalidad. No se añade React al frontend ni un monorepo de paquetes.

Puntos de entrada: `src/components/shell/AppShell.astro`, `src/components/shell/client.ts`, `src/features/today/widgets.ts`, `src/features/assistant/renderers/components.ts`, `src/features/appointments/agenda.ts`, `src/features/settings/components/Management.astro`, `services/payload/src/payload.config.ts` y `services/payload/src/features/assistant/api.ts`.

La política compartida está en `services/payload/src/access/permissions.ts`, reexportada por `src/lib/permissions`. Los contratos móviles/portables están en `src/lib/api/contracts.ts`. La autenticación web usa la cookie histórica `orbita_session`; los proxies de servidor propagan JWT. El contexto y la empresa no se aceptan libremente desde el navegador.

Lee [arquitectura](../architecture/OVERVIEW.md), [API y datos](../architecture/DATABASE-API.md), [seguridad](../security/OVERVIEW.md) o [desarrollo](../development/GETTING-STARTED.md) según la tarea. `src/features` agrupa los módulos activos y `services/payload/workers` los procesos asíncronos.

No reintroducir productividad, ecommerce ni colaboración. Los adaptadores `features/billing/legacy` y el namespace PHP anterior se conservan exclusivamente para trazabilidad, pagos y documentos existentes, no como módulos de tienda. Las tablas retiradas permanecen archivadas y no deben quedar accesibles al asistente o al API general.

Proveedores de IA: código del servidor en `features/assistant/server/providers`, credenciales desde entorno o conexión cifrada. Sin credenciales no simular respuestas. Las herramientas de escritura operativa requieren confirmación; no hay escritura tributaria desde IA. Los comandos de recordatorios preparan una operación determinista y confirmada sin fingir uso de un modelo.

El producto tiene versión web; no apps móviles todavía, fichas clínicas nuevas ni certificación normativa declarada. Las configuraciones comerciales y varias integraciones externas requieren definición/credenciales. `quality/KNOWN-ISSUES.md` y `ai/HANDOFF.md` registran lo no verificado.
