# Funciones conservadas

## Agenda y reservas

La agenda nativa presenta día/semana y filtros; la gestión avanzada conserva catálogos, excepciones, disponibilidad, cuotas por profesional, extras, paquetes, imágenes, cambios de estado y retenciones. El dominio y los estados no se renombran. Los datos de personas permanecen en el catálogo `customer` de reservas, distinto de los clientes de ecommerce retirados. Fichas sigue deshabilitado.

## Asistente y recordatorios

El proveedor se resuelve sólo en el servidor. Los renderers validan componentes estructurados; no ejecutan HTML ni código generado. Las herramientas consultan datos autorizados y las escrituras operativas requieren confirmación, versión e idempotencia. Se retiran los prompts y clasificadores del asistente de productividad/ecommerce.

Los recordatorios pueden gestionarse desde su página y prepararse mediante comandos del asistente. Su preparación determinista no se presenta como una respuesta de IA: solicita los datos necesarios y confirma el contenido exacto antes de guardar. El worker conserva el control de destinatarios y evita duplicados. La fecha del formulario del asistente se interpreta en la zona de la empresa.

## Facturación y pagos

El motor existente conserva CAF, certificados, firmas, XML, PDF, folios, notas, estados y cola de procesamiento. Las seis clases fiscales, esquemas y vendor se extraen a billing-cl sin alterar su lógica. El plugin WordPress y su instalador dejan de formar parte de la aplicación.

Los adaptadores de pagos históricos siguen siendo necesarios para verificar liquidaciones, devoluciones e identidad de origen. Se conservan internamente, incluida la extensión fiscal de Payload, sin la tienda, carritos, métricas ni gestión de pedidos de ecommerce. No hay pasarela nueva ni emisión tributaria inventada. No se concilian instalaciones Woo anteriores automáticamente.

## Cuenta, archivos y comunicación

Se conservan autenticación, registro con código, invitaciones, perfil, empresa, usuarios, permisos y administración global. La biblioteca mantiene archivos, carpetas, subida, descarga, miniaturas, ZIP y papelera con autorización. Los recibos históricos conservan su colección separada.

Google Calendar/Meet, Resend y Meta permanecen sujetos a credenciales y configuración real. El refactor no envía correos, mensajes, invitaciones ni documentos reales durante las pruebas; las respuestas de transporte de prueba se identifican como fixtures.
