# BuenaHora: contexto del producto

BuenaHora organiza las horas de atención de profesionales y centros de servicios. El foco inicial son psicólogos independientes, con un psicólogo por empresa. Permite consultar la agenda, gestionar disponibilidad y reservas y revisar información del negocio en Hoy, con una segunda pestaña Asistente.

## Para quién y cómo funciona

El psicólogo revisa sus próximas atenciones y administra sus horarios y servicios. No se muestran gestión de equipos, empresas ni profesionales en el menú. El backend conserva sus modelos generales para compatibilidad y futuros rubros. Los pacientes pueden reservar mediante una página pública habilitada por el negocio, con confirmación explícita y enlace privado para cambios o cancelación. Si la selección no tiene cupos, pueden solicitar lista de espera.

| Función | Estado real |
|---|---|
| Hoy y personalización | Implementado: reservas, disponibilidad, pendientes y datos tributarios autorizados; preferencias por usuario/empresa. El inicio muestra cuatro próximas reservas y permite recorrer los horarios libres de tres en tres. Reservas de hoy permite recorrer todas las citas de la jornada desde la tarjeta. El orden se cambia arrastrando las tarjetas con su contenido visible y se confirma con «Listo». La tarjeta de pendientes muestra las reservas por confirmar de tres en tres. Lenis suaviza el desplazamiento de la página y respeta la preferencia de movimiento reducido. Desde Mi perfil se puede elegir la ilustración del estado vacío. |
| Agenda y servicios | Implementado para un profesional por empresa, incluidos extras, paquetes, imágenes, cuotas, excepciones y retenciones de pago |
| Personas | Se conserva el catálogo de personas de la agenda y sus datos de contacto; no es un CRM clínico |
| Pacientes | Módulo opcional de directorio y contacto; requiere Agendamiento. Sin fichas clínicas nuevas |
| Fichas | Base vacía en `modules/clinical-records`, activable por negocio desde Administración; sin contenido clínico |
| Asistente | Conversaciones persistentes y herramientas autorizadas para reservas/consultas fiscales. Los resultados de reservas usan las mismas tarjetas del inicio; requiere proveedor para respuestas generadas |
| Recordatorios | Guardado personal, destinatarios de la misma empresa y notificaciones internas; preparación determinista desde el asistente |
| Reservas públicas y WhatsApp | Página, gestión privada y lista de espera implementadas; Meta requiere credenciales y plantillas aprobadas |
| Correo / Calendar / Meet | Se conservan Resend y OAuth/operaciones de Google; funcionamiento externo depende de configuración y permisos reales |
| Facturación | Motor chileno existente: historial, CAF, firma, documentos, notas y estados; pruebas locales sin emitir documentos reales |
| Pagos | Estados y reglas existentes conservados. No se incorpora una nueva pasarela ni se simula una integración de cobro |
| Apps iOS y Android | Futuras; se comparte backend y contratos, no componentes DOM |

## Facturación y asistente

Un documento tributario emitido no demuestra que se haya recibido un pago. Los importes del inicio se identifican como montos facturados. La emisión existente conserva adaptadores de pagos de origen por trazabilidad e idempotencia; su retirada completa exige una migración fiscal revisada. La emisión directa desde una reserva sin esos adaptadores no se incorpora en este refactor.

El asistente puede consultar información real autorizada y preparar cambios. Crear, cancelar o reagendar exige confirmar los parámetros exactos. No tiene herramientas de escritura tributaria ni permiso adicional respecto al usuario. Sin credenciales de IA muestra configuración pendiente.

## Alcance comercial y crecimiento

Precios, planes comerciales, política de soporte y calendario de lanzamiento están pendientes de definición por los socios. Los identificadores técnicos `starter`/`pro` heredados no constituyen una oferta comercial aprobada.

El núcleo de disponibilidad, servicios, personas, profesionales, reservas, pagos y facturación permanece general. La terminología «paciente» y los futuros datos clínicos deben resolverse en los límites del producto; no se cambian tablas para anticipar otros rubros ni se implementan nuevas industrias ahora.

Se requieren decisiones de los socios sobre tratamiento de información clínica, retención, condiciones de reserva y reembolso, pasarela de pagos y habilitación fiscal en producción. No se afirma cumplimiento normativo, clínico ni certificación sin auditoría específica.
