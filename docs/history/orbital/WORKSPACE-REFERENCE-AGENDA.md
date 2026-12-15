# Diseño compartido y nueva agenda — 3 de diciembre de 2026

La referencia visual solicitada se aplica mediante `workspace-surfaces.css`: fondo blanco, Geist Variable, superficies lavanda/amarillo, contraste carbón, controles tipo píldora y tarjetas redondeadas. La misma capa se utiliza en Hoy, Asistente y acceso. `native-legacy.css` adapta las vistas de gestión existentes sin eliminar sus controladores ni datos.

## Agenda para quien presta el servicio

`/app/agendamiento` y `/app/agendamiento/agenda` abren la nueva vista nativa, integrada con Hoy y Asistente. Incluye fecha/semana, próxima atención, reservas ordenadas, búsqueda, filtros de estado, pendientes, resumen de jornada y acceso a disponibilidad. Las operaciones utilizan las herramientas autorizadas existentes: disponibilidad real, preparación de reserva, confirmación explícita, detalle, reagendamiento y cancelación. Los profesionales conservan el alcance de sus permisos en el backend.

La gestión avanzada anterior se conserva en `/app/agendamiento/gestion`, con el diseño compartido. El menú se obtiene de un registro central (`features/workspace/navigation.ts`) y respeta permisos/módulos existentes. No se borraron funcionalidades, colecciones ni migraciones.

La navegación entre Hoy, Asistente y Agenda no recarga el documento. La fecha es enlazable mediante `?fecha=AAAA-MM-DD`; se conservan los borradores y las conversaciones. Las consultas fallidas no se convierten en ceros; la vista sin sesión muestra explícitamente que no contiene datos reales ni datos de ejemplo.

## Vista local

- Inicio: http://127.0.0.1:4360/app?demo=1
- Agenda: http://127.0.0.1:4360/app/agendamiento?demo=1
- Asistente: http://127.0.0.1:4360/app/asistente?demo=1

El proceso de vista local permanece activo a petición del usuario. Los enlaces sólo funcionan en este equipo mientras el servidor esté ejecutándose. `demo=1` permite revisar el diseño sin sesión; no simula información ni habilita operaciones.

Para iniciar nuevamente: utilizar Node 24, instalar las dependencias del lockfile y ejecutar `npm run dev -- --host 127.0.0.1 --port 4360`. La conexión real de Payload y la IA requieren las variables documentadas en `.env.workspace.example` y la documentación de la primera etapa. No se han utilizado credenciales de producción.

## Pruebas y evidencia

`tests/agenda-model.test.mjs` comprueba filtros, orden sin mutar los datos, selección de la siguiente atención y semanas que cruzan meses/años. `tests/reference-agenda.e2e.mjs` requiere un backend local de pruebas con usuario/empresa reales del fixture existente, crea una reserva de prueba con confirmación y comprueba filtros, detalle, navegación y geometría responsive. Nunca debe apuntar a producción.

Evidencia visual en `docs/evidence/*reference*.jpg`: inicio de escritorio y agenda en escritorio (1440), tablet (768) y móvil (390). Las capturas de la vista sin sesión están identificadas en la propia interfaz.

Verificación final: 128 pruebas unitarias aprobadas; prueba de navegador de la nueva agenda y vistas de gestión aprobada; Astro Check sin errores ni advertencias (12 avisos informativos existentes); compilación de producción aprobada. No se registraron errores JavaScript durante el recorrido. La compilación mantiene avisos sobre tamaño de chunks y una importación dinámica existente; no impiden ejecutar la aplicación.

## Límites

El backend de reservas y la integración tributaria se reutilizan; esta iteración cambia presentación y navegación, sin escritura tributaria ni migraciones nuevas. No se ha probado una cuenta productiva ni el SII real. Los módulos futuros permanecen fuera de alcance. Las pantallas avanzadas conservan sus formularios y operaciones específicas; comparten tipografía, superficies, controles y shell.
