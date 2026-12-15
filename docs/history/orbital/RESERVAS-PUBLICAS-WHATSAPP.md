# Reservas públicas, lista de espera y Meta WhatsApp

Implementación del 6 de diciembre de 2026. Sin despliegue ni modificación de bases productivas.

## Funciones implementadas

- Página pública `/reservar/:slug`, con marca textual, dirección y servicios elegidos expresamente por el administrador.
- Catálogo de servicios/profesionales/sucursales depurado; consulta de disponibilidad en el motor existente.
- Selección de horario, datos del cliente, aviso de privacidad, consentimiento independiente de WhatsApp, revisión y confirmación.
- Reserva real con control de capacidad, horarios, pausas, márgenes y conflictos existentes. El importe corresponde al servicio, sin inventar pagos recibidos.
- Enlace privado para consultar, reagendar y cancelar con el plazo configurado y versión exacta de la reserva. Los tokens viajan en el fragmento de URL, se almacenan como hash y vencen 30 días después de la atención.
- Lista de espera cuando no hay cupos; no crea una reserva ni bloquea automáticamente una hora. El cliente puede retirar la solicitud con su enlace privado.
- Panel `/app/agendamiento/reservas-publicas`: configuración, selección de servicios, lista de espera, conexión de Meta y conteos de entrega.
- Avisos de espera al liberarse horarios por cancelación o reagendamiento; se consulta nuevamente disponibilidad. Sólo se programan si existe consentimiento y conexión habilitada.
- Confirmación y recordatorio 24 horas antes mediante plantillas de Meta. Si faltan menos de 24 horas, no se duplica inmediatamente el aviso con un recordatorio.
- Verificación real de Phone Number ID/token contra Meta antes de habilitar envíos; guardar datos deshabilitados no afirma que exista una conexión operativa.
- Estados separados: programado, enviando, enviado, entregado, leído, fallido, por verificar y cancelado. Un resultado incierto no se reintenta automáticamente.

Fichas continúa deshabilitado, conforme a la instrucción previa.

## Reutilización y seguridad

`public.ts` es una pasarela pública limitada. Resuelve por slug un perfil habilitado, obtiene la empresa y el actor de servicio configurado por el administrador en el servidor, y sólo delega comandos permitidos al motor de reservas existente. No acepta empresa, actor, estado libre ni un comando administrativo desde el navegador. La delegación interna utiliza un símbolo privado que no puede enviarse como JSON; las rutas privadas mantienen su autenticación habitual.

Se valida que el actor siga activo, pertenezca a la empresa y sea administrador. Se mantienen la autorización del módulo y las transacciones existentes. La disponibilidad no expone listas de clientes ni reservas ajenas. Las acciones con enlace privado requieren token, empresa y reserva coincidentes; los cambios requieren versión y plazo válidos. La página de reservas se habilita de forma explícita y permite seleccionar servicios, en vez de publicar automáticamente el catálogo completo.

El proxy Astro protege escrituras con origen, limita tamaño y no expone secretos. La API pública tiene límites persistentes de solicitudes; los datos no se usan como instrucciones. La interfaz escapa los textos. El registro tributario y el SII no se modifican.

Los tokens de Meta y las cargas de avisos se cifran con el mecanismo AES-GCM existente (`INTEGRATIONS_SECRET`). Nunca se devuelven tokens de acceso en las consultas del panel. El webhook valida `X-Hub-Signature-256` sobre el cuerpo original y asocia cada aviso con su Phone Number ID/empresa. La cola tiene una clave única por evento, bloqueo de despacho y límite diario por empresa. No se reenvía automáticamente cuando no se puede confirmar el resultado de un intento. Se descartan avisos de reservas cambiadas, canceladas o pasadas. Un módulo revocado o página deshabilitada detiene el despacho.

Retención: solicitudes de espera vencen a los 30 días; el worker elimina sus datos personales al vencer, mantiene sólo el estado; las cargas cifradas de avisos se eliminan a los 90 días. No se registran teléfonos, tokens, mensajes completos ni credenciales en logs operativos. El historial original del motor conserva su política existente.

## Configuración real de Meta

1. Aplicar la migración nueva con el migrador habitual de Payload, después de revisar respaldo y entorno. Esta sesión sólo aplicó migraciones en bases locales desechables.
2. Configurar en Payload y el worker `SAAS_PUBLIC_URL`, `META_APP_SECRET`, `META_WEBHOOK_VERIFY_TOKEN`, `META_GRAPH_VERSION` y el `INTEGRATIONS_SECRET` existente. Consultar `.env.public-reservations.example`. No rotar la clave de cifrado sin plan de migración.
3. Registrar el callback HTTPS `https://tu-app/api/reservas/whatsapp` en la app de Meta, con el mismo verify token y suscripción a mensajes/estados. El acceso local por HTTP sólo sirve para probar la app; Meta necesita un callback público HTTPS.
4. Crear/aprobar tres plantillas de utilidad en Meta: confirmación, recordatorio y disponibilidad. El contrato actual usa cuatro parámetros de cuerpo: nombre, servicio, fecha/hora y enlace. El enlace lleva al formulario de gestión con confirmación; no se ejecutan cambios por el mero hecho de recibir un mensaje.
5. Ingresar Phone Number ID, token con permisos de mensajería, nombres exactos e idioma de plantillas en el panel de la empresa. Elegir el límite diario y habilitar envíos expresamente; Meta puede aplicar cargos.
6. Ejecutar `npm run reservations:messages` en `services/payload`, o el servicio `reservation-messages` de Compose. No se inició un worker de envíos reales durante esta sesión.

La implementación y pruebas del protocolo no sustituyen la autorización/aprobación de Meta. No se inventaron credenciales y no se emitieron mensajes reales.

Fuentes primarias revisadas: https://developers.facebook.com/documentation/business-messaging/whatsapp/overview/ y https://developers.facebook.com/docs/graph-api/webhooks/getting-started/ . La versión Graph es configurable; predeterminada v27.0 según la documentación revisada.

## Ejecutar y probar

Node 24 y dependencias de los lockfiles existentes; no se añadieron paquetes.

- `npm test`: pruebas unitarias existentes.
- `npm run check:workspace` y `npm --prefix services/payload run check`.
- `npm run build`.
- `NATIVE_TEST_DATABASE_URL=postgresql://.../base_test npm --prefix services/payload run test:public-reservations-db`: integración real con PostgreSQL local, validaciones, concurrencia, empresa ajena, enlaces, lista de espera, límites, cifrado y firmas. El transporte de Meta es una función de prueba explícita; nunca hace envíos reales.
- `WORKSPACE_E2E_URL=http://127.0.0.1:4362 PUBLIC_TEST_SLUG=... WORKSPACE_TEST_EMAIL=... npm run test:public-reservations`: reserva, gestión, cambio, cancelación, espera, panel de empresa y anchos 1440/768/390 en Chrome local.

El fixture `services/payload/tests/support/native-http-fixture.mjs` sólo admite PostgreSQL local cuyo nombre termine en `_test`, crea usuarios y servicios etiquetados como pruebas y una jornada ocupada para comprobar la espera. No debe usarse como servidor productivo.

## Límites comprobables

No se ha conectado una cuenta real de Meta ni un dominio HTTPS real. La página pública reutiliza el pago posterior; los servicios que exigen prepago requieren una pasarela de pago existente y no se presentan como cobrados. Los servicios que requieren extras o paquetes continúan en la gestión avanzada; la pasarela pública los rechaza explícitamente, sin omitir sus reglas. La lista de espera avisa de disponibilidad, no adjudica automáticamente el cupo. Los enlaces de gestión no sustituyen el control de identidad para datos clínicos; Fichas sigue fuera de este flujo.

No se desplegó, no se publicaron cambios remotos y no se ejecutaron migraciones en producción.
