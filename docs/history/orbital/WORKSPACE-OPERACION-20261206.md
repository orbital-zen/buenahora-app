# Operación diaria y agenda semanal — 6 de diciembre de 2026

## Referencia y alcance

Se revisó https://teespero.cl/precios en el navegador. La página describe agenda por día/semana, horarios por profesional, pausas, días libres, margen entre clientes y acciones sobre reservas. También ofrece reservas públicas, WhatsApp y funciones comerciales; estas últimas no se presentan como implementadas en esta iteración. La página de precios describe capacidades comerciales, pero no permite verificar el comportamiento de su aplicación privada.

Se conserva el alcance autorizado del workspace interno, con fichas deshabilitadas y sin envío de mensajes ni conexiones externas nuevas. Queda pendiente definir si se amplía el alcance a reservas públicas, lista de espera, recurrencia y WhatsApp.

## Bento por uso operativo

La distribución predeterminada prioriza próximas reservas (expandida) y el resumen de hoy (compacto), seguidos por pendientes y horarios disponibles. Facturación, Fichas (no disponible) y sugerencias quedan después. Es una prioridad por tarea/rol, no una afirmación basada en analítica de uso que aún no existe. El sistema no reorganiza automáticamente distribuciones personalizadas guardadas.

Los roles de lectura/profesional priorizan disponibilidad antes de los pendientes generales. El registro conserva los documentos tributarios para compatibilidad; ya no se añaden al inicio predeterminado como una segunda tarjeta de facturación. Fichas tiene un identificador propio y se muestra según el acceso de agenda, sin depender del permiso de facturación. No existe ruta ni operación habilitada de Fichas.

## Agenda

- Día y semana, con navegación por período y fecha enlazable (`fecha`, `vista=semana`).
- Filtro de profesional consultado desde el catálogo autorizado.
- Reservas semanales agrupadas por fecha de la zona horaria de la empresa.
- Filtros de estado, búsqueda y acceso contextual al detalle.
- Creación, reagendamiento y cancelación mediante servicios existentes y confirmación explícita.
- Accesos de administrador a horarios/pausas/días libres, profesionales y duración de servicios existentes.
- Presentación semanal adaptada a escritorio, tablet y móvil, sin desbordamiento de la página.

Las consultas semanales usan SQL parametrizado sobre el endpoint existente, con aislamiento de empresa y alcance del usuario previos intactos. La semana se delimita por fechas locales y lunes a domingo; no se utiliza un offset horario fijo. Se conservan las reglas existentes sobre colisiones, capacidad, márgenes y disponibilidad. Se muestran como máximo 100 reservas por consulta, con aviso explícito cuando hay más y acceso a gestión avanzada.

## Verificación

Pruebas unitarias: orden operacional, rol y cuentas con sólo facturación; agrupación semanal en America/Santiago y cruce de medianoche local. Prueba PostgreSQL: semana y profesional, entradas inválidas y empresa ajena con módulo habilitado sin acceso a reservas de otra empresa. Prueba de navegador: creación confirmada, consulta semanal, filtro por profesional, cambio de semana, detalle, estados y resoluciones 1440/768/390.

Las reservas, personas y profesionales usados para probar se crean únicamente en una base PostgreSQL local desechable con nombre terminado en `_test`. La evidencia con registros está identificada como prueba. La vista pública local sin sesión sigue sin contener datos ficticios presentados como reales.

## Archivos principales

- `services/payload/src/workspace/contracts.ts`: distribución y registro.
- `services/payload/src/reservations/api.ts`: consultas semanales y profesional.
- `services/payload/src/workspace/api.ts`: adaptación de la herramienta autorizada.
- `src/components/workspace/Agenda.astro`, `src/features/appointments/agenda.ts`, `agenda-model.ts`: controles, presentación y lógica portable.
- `src/styles/workspace-surfaces.css`: adaptación visual.
- Pruebas en `tests/` y `services/payload/tests/`.

No se hicieron migraciones nuevas, emisiones tributarias, despliegues, commits ni pushes.

Resultado final: 130 pruebas unitarias aprobadas; prueba PostgreSQL aprobada; recorrido end-to-end de día/semana/profesional aprobado; Astro Check y TypeScript del backend sin errores. Compilación de producción aprobada, con los avisos existentes sobre tamaño de chunks e importaciones de PDF. No se comprobaron integraciones productivas ni envíos de WhatsApp.
