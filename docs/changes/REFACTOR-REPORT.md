# Refactor de BuenaHora

Se conserva el monolito Astro/TypeScript + Payload/PostgreSQL y el motor fiscal PHP. El frontend no incorpora React, Tailwind ni dependencias nuevas. La rama de trabajo es `refactor/buenahora-core-cleanup`, desde `ee8b92902da28dca8da3bac5827d50740f27debd`; existían modificaciones locales que se respaldaron y preservaron.

## Cambios implementados

- Shell y tokens comunes; Geist en todas las vistas, sin Unbounded; corrección del flex heredado que encogía el encabezado y desbordaba páginas internas.
- Foco inicial en psicólogos independientes. Menú reducido, notificaciones contextuales, configuración de horarios real y página de reservas simplificada.
- Hoy mantiene listas de personas, métricas y cupos obtenidos del backend. Fichas visible y deshabilitado; sugerencia compacta, sin encabezado duplicado.
- Organización por funcionalidades de agenda, asistente, facturación, documentos, autenticación, configuración y administración SaaS. Registro, permisos, esquemas, Local API y procesos de retención revisados.
- Retirada de lienzo, tareas, notas, votaciones, presencia, realtime y superficies exclusivas de tienda. Rutas retiradas responden 410; las tablas históricas no se borran.
- Núcleo fiscal separado del plugin WordPress; clases PHP, esquemas y dependencias conservados. Adaptadores de liquidación históricos permanecen internos.
- Documentación operativa centralizada y antecedentes archivados. Instrucciones portables para Codex, Claude, Gemini y Copilot.

## Funcionalidades reutilizadas

Motor de disponibilidad y reservas, catálogos, extras y paquetes, control de concurrencia, pagos y retenciones; autenticación Payload, políticas de acceso y tenant; preferencias y conversaciones; confirmaciones y herramientas IA; facturación, firma, CAF y estados; integraciones y recordatorios existentes. No se reconstruyeron desde cero.

## Datos y compatibilidad

Sin modificación de migraciones históricas ni schema push. Se conservan identificadores, cookies y contratos relevantes. La limpieza retira código y dependencias activas; no purga datos históricos. La cuenta local tiene 20 reservas sintéticas, tres servicios y un profesional activo; las personas llevan «prueba». Su adaptación no afectó registros reales ni envió avisos.

## Revisión y límites

Consultar el informe de validación, matriz de retirada y mapa de archivos. Compilar y probar localmente no acredita certificación SII, cumplimiento clínico/legal ni accesibilidad completa. IA, Meta, Google, correo y pagos externos requieren configuración y validación adicional. No hubo despliegue ni publicación remota.
