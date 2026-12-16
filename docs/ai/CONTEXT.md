# Contexto técnico portable

BuenaHora: agendamiento y gestión de servicios, inicialmente para psicólogos independientes: un profesional por empresa. Astro + TypeScript en web; Payload/Next + PostgreSQL en backend; PHP privado para fiscalidad. No se añade React al frontend ni un monorepo de paquetes.

Puntos de entrada: `src/components/shell/AppShell.astro`, `src/components/shell/client.ts`, `src/features/today/widgets.ts`, `src/features/assistant/renderers/components.ts`, `src/features/appointments/agenda.ts`, `src/features/settings/components/Management.astro`, `services/payload/src/payload.config.ts` y `services/payload/src/features/assistant/api.ts`.

La política compartida está en `services/payload/src/access/permissions.ts`, reexportada por `src/lib/permissions`. Los contratos móviles/portables están en `src/lib/api/contracts.ts`. La autenticación web usa la cookie histórica `orbita_session`; los proxies de servidor propagan JWT. El contexto y la empresa no se aceptan libremente desde el navegador.

Lee [arquitectura](../architecture/OVERVIEW.md), [API y datos](../architecture/DATABASE-API.md), [seguridad](../security/OVERVIEW.md) o [desarrollo](../development/GETTING-STARTED.md) según la tarea. `modules/registry.ts` registra los módulos activables y `modules/*/module.ts` sus definiciones; `src/features` conserva los adaptadores web y `services/payload/workers` los procesos asíncronos.

No reintroducir productividad, ecommerce ni colaboración. Los adaptadores `features/billing/legacy` y el namespace PHP anterior se conservan exclusivamente para trazabilidad, pagos y documentos existentes, no como módulos de tienda. Las tablas retiradas permanecen archivadas y no deben quedar accesibles al asistente o al API general.

Proveedores de IA: código del servidor en `features/assistant/server/providers`, credenciales desde entorno o conexión cifrada. Sin credenciales no simular respuestas. Las herramientas de escritura operativa requieren confirmación; no hay escritura tributaria desde IA. Los comandos de recordatorios preparan una operación determinista y confirmada sin fingir uso de un modelo.

El producto tiene versión web; no apps móviles todavía, fichas clínicas nuevas ni certificación normativa declarada. Las configuraciones comerciales y varias integraciones externas requieren definición/credenciales. `quality/KNOWN-ISSUES.md` y `ai/HANDOFF.md` registran lo no verificado.

## Interacción en la versión con sesión

Hoy y Próximas reservas usan navegación independiente vinculada al desplazamiento de cada lista. La agenda permite limpiar la búsqueda y los filtros sin perder la fecha ni la vista. El asistente conserva la explicación del modo guiado en un desplegable fuera del compositor. En Configuración se validan los bloques de días activos antes del envío y se permite que un bloque empiece al terminar el anterior. La validación del servidor sigue siendo necesaria.

La prueba local tests/shell-layout.e2e.mjs usa una sesión simulada para verificar acceso, navegación entre 41 reservas, limpieza de filtros y validación de horarios. Las solicitudes de guardado de esa prueba se interceptan en Chrome.

## Interfaz profesional y reserva pública

El acceso y la reserva comparten la ilustración local de amanecer y la paleta de workspace-surfaces.css. La fecha rápida del formulario público parte del día de la empresa y conserva el calendario para otras fechas. Un cambio de selección descarta las horas y respuestas anteriores. La reserva exige revisión y confirmación explícita. El enlace de gestión mantiene el flujo privado.

Para comprobar la experiencia del paciente, tests/booking-journey.e2e.mjs intercepta las solicitudes públicas en Chrome local y usa datos ficticios. Cubre 320, 390 y 1280 píxeles, días sin cupo, cambio de hora antes de confirmar y resultado simulado. No valida la entrega de avisos ni escribe en una agenda real.

### Presentación profesional
En /app/perfil cada titular o administrador con Agendamiento puede guardar su presentación, paleta y avatar. La migración 20261212_210000_practice_profiles guarda una fila por consulta y usuario. El inicio conserva el diseño de «Resumen de hoy» independientemente de la presentación. Solo una presentación puede mostrarse por consulta en /reservar/[slug], previa activación explícita y con página habilitada. Desmarcar y guardar retira la presentación. Los campos opcionales son públicos al publicar. No se infiere género ni orientación. Pruebas en public-reservations-db.test.mjs, shell-layout.e2e.mjs y booking-journey.e2e.mjs.
