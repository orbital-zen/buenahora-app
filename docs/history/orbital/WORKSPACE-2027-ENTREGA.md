# Resultado y verificación

El código se integra sobre el proyecto existente; no se reemplazan su autenticación, su motor de reservas ni su libro tributario. Las capturas contienen exclusivamente datos de prueba. No son datos comerciales del propietario.

## Implementado

- Shell blanco con identidad existente/predeterminada, menú temporal y pestañas Hoy/Asistente. Sin sidebar ni launcher permanente en las rutas operativas heredadas.
- Tokens y estilos centralizados, fuente Geist Variable local con licencia, estados de foco y movimiento reducido, tipografía y cifras tabulares. Se reutilizan los iconos existentes de trazo Lucide.
- Grid de doce columnas con empaquetado que conserva el orden de lectura. Registro de siete widgets, tamaños de contenido, permisos/módulos, estados y fuentes declarados.
- Personalización con drag and drop, controles accesibles de posición, tamaños, ocultar/añadir, restaurar, guardar/cancelar y distribuciones por tres breakpoints. Revisión optimista para evitar sobrescrituras entre dispositivos.
- Reservas de hoy, próximas horas, asuntos pendientes, disponibilidad consultable, montos facturados, documentos y sugerencias basadas en información consultada. Cuando no hay fundamento, el widget de oportunidades lo dice. Los módulos no autorizados se omiten; los fallos no se convierten en ceros.
- Disponibilidad por servicio/profesional/fecha. La ocupación es la proporción de horarios ofrecibles de esa selección que están bloqueados, no una supuesta ocupación global del negocio. Los servicios con sucursales/extras/paquetes complejos conservan su gestión en la agenda original.
- Asistente con proveedor intercambiable, streaming, detener, errores, conservación de texto, borradores, historial contextual, títulos iniciales, búsqueda, renombrar y eliminar con confirmación.
- Herramientas de consulta autorizadas de agenda, catálogo, disponibilidad, facturación, documentos, contexto y pendientes. Esquemas y registro de componentes controlados; el modelo no produce HTML ejecutable.
- Creación, reagendamiento y cancelación con previsualización y confirmación exacta en el servidor, precio comprobado, vencimiento, idempotencia y auditoría. Las confirmaciones se recuperan al recargar y muestran su estado real.
- Actualización selectiva de reservas después de confirmar y carga independiente de fuentes. Refresco periódico con control de visibilidad/edición/conexión.
- Aislamiento de preferencias, mensajes, conversaciones, confirmaciones y límites por usuario y empresa. Rate limiting persistido, límite diario y máximo de herramientas por respuesta.
- Migración SQL aditiva, retención de 90 días, limpieza explícita, firma interna de respuestas y exclusión de parámetros personales de los logs de auditoría.
- Contratos sin DOM/proveedor para una futura app mobile. No se construyó una aplicación nativa ni se afirma que los componentes web se puedan usar directamente en Expo.
- Lockfiles actualizados para corregir vulnerabilidades compatibles de las dependencias. No se modificaron dependencias instaladas del repositorio original ni se usaron secretos de producción.

## Verificado

| Comprobación | Resultado |
|---|---|
| Pruebas frontend, incluidas nueve nuevas | 125 aprobadas |
| Suite existente de Payload | 87 aprobadas |
| Integración nueva con PostgreSQL real y datos de prueba | Aprobada |
| Regresión original de reservas: concurrencia, capacidad, aislamiento, idempotencia, pagos retenidos | Aprobada |
| Protocolo del proveedor: streaming, llamadas fragmentadas y cancelación | Aprobada con fixture local explícito |
| Playwright: shell, arrastre, tres resoluciones, menú/Escape, borradores, personalización/persistencia, creación confirmada y actualización del inicio | Aprobada; sin pageerror |
| Compilación Astro y comprobación de tipos | Aprobadas |
| Compilación de Payload/Next, incluido TypeScript | Aprobada |
| Revisión manual en navegador | Escritorio 1440×1000, tablet 768×1024, mobile 390×844; sin desbordamiento horizontal en el shell |
| Flujo manual de reservas | Consultar horarios, seleccionar, preparar, confirmar, ver actualización; reagendar de 09:00 a 10:00 y abrir la agenda original |
| Historial y proveedor local | Consulta real al backend de prueba mediante herramienta, streaming, recuperación tras recargar y borrador conservado entre pestañas |
| Acceso cruzado | Rechaza conversaciones, confirmaciones y documentos de otra empresa; rechaza workspace/SQL libres y mensajes de asistente falsificados |
| Agregación fiscal | Prueba con 101 documentos aceptados: total completo, independiente del límite del historial; excluye rechazados |

La suite de integración contiene múltiples aserciones dentro de un caso completo. Los documentos usados son filas sintéticas en una base `_test`: no se emitió ningún documento, se llamó al SII ni se invocó el motor tributario para crearlas.

## No comprobado / condiciones para activar

- Proveedores reales de IA: no se utilizaron credenciales reales ni se incurrió en consumo externo. La integración se verificó con protocolo y proveedor local identificado como prueba. Configurar proveedor, modelo y secreto compartido antes de habilitarlo con un negocio real.
- SII en certificación/producción, estados remotos, folios, certificados y autorizaciones fiscales: no se usaron certificados reales ni se transmitieron documentos. No se declara certificación del motor.
- Producción: no se aplicaron migraciones, no se publicaron versiones y no hubo commits o pushes. Instalar los lockfiles y revisar/aplicar la migración en un entorno autorizado antes de usar persistencia nueva.
- No se certifica WCAG 2.2 AA completa: hay revisión de teclado/foco, semántica, contraste de tokens y controles alternativos al arrastre. Falta auditoría exhaustiva con lectores de pantalla y dispositivos reales.
- Las resoluciones mobile se probaron en navegador. Falta validar teclado físico/virtual y VoiceOver/TalkBack en iOS/Android reales.
- Falta prueba de carga con volúmenes representativos y análisis de índices de una base real. El bundle heredado conserva una advertencia de tamaño y el import estático/dinámico previo del visor PDF; el shell nuevo no carga ese módulo.
- Payload conserva cinco avisos moderados heredados de Drizzle/esbuild sin corrección compatible disponible. Astro: cero avisos tras actualizar lockfile. No se ocultó ni forzó una sustitución de la herramienta de migraciones.
- El modelo existente asigna cada usuario a una empresa. La persistencia ya está aislada por ambas claves; múltiples membresías y cambio de empresa por la misma cuenta necesitan un flujo de membresías que el proyecto aún no tiene.
- Las alertas de certificados/folios solo podrán agregarse cuando exista un contrato de consulta seguro que exponga información verificable sin secretos. No se muestran alertas inventadas.

## Funcionalidades futuras fuera de esta etapa

CRM, contabilidad, tributación avanzada, marketing, Meta Ads, WhatsApp/Whaticket, fichas clínicas, pagos/suscripciones nuevos y automatizaciones comerciales. Solo se conserva la posibilidad de registrarlos; no aparecen como implementados en el menú.

## Evidencia visual

- `evidence/workspace-desktop.jpg`
- `evidence/workspace-tablet.jpg`
- `evidence/workspace-mobile.jpg`
- `evidence/assistant-mobile.jpg` (proveedor simulado explícitamente identificado)
- `evidence/menu-mobile.jpg`

Auditoría y decisiones: `WORKSPACE-2027-AUDITORIA.md`. Variables, migraciones y comandos: `WORKSPACE-2027-EJECUCION.md`. Inventario exacto: `WORKSPACE-2027-ARCHIVOS.md`.
