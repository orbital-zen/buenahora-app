# Bento y acceso local · 8 de diciembre de 2026

## Cambios

- Próximas reservas: contador completo, lista limitada a 3 o 6 personas según tamaño, fecha, hora, servicio, profesional y estado. Cada persona abre el detalle autorizado.
- Reservas de hoy: métrica y hasta 3 personas incluso en tamaño compacto; 8 en expandido. Se informa cuando se muestran sólo las primeras atenciones.
- Horarios disponibles: hasta dos horas de una selección explícita de servicio, profesional y sucursal. El backend reutiliza el motor de disponibilidad y sus controles; al seleccionar se prepara una reserva y se confirma antes de escribir. No representa la disponibilidad global de la empresa.
- Sugerencias: franja compacta con título y acción, sin encabezado duplicado ni icono.
- La vista sin sesión conserva estados sin datos; no inventa clientes ni horarios.

## Acceso de dueño local

La cuenta `cristian@pixelografo.cl` pertenece a la base local `orbital_local`, separada de las bases de pruebas y de producción. El usuario 1 está autorizado como administrador del SaaS mediante variables del servidor. No se han configurado claves tributarias ni Meta.

Los secretos se mantienen fuera del repositorio, en `.orbital-local/private` del espacio de trabajo, con permisos restringidos. El enlace de activación dura una hora y permite elegir una contraseña de 12 a 128 caracteres. No se envía correo ni se registra una contraseña en documentación. El enlace no debe compartirse ni incorporarse a Git.

Para iniciar el entorno preparado, usar Node 24 y las variables de `private/backend.env` para Payload (3020) y `private/astro.env` para Astro (4360). La instancia de PostgreSQL local usa el contenedor `orbital-owner-local` y el volumen `orbital-owner-local-data`.

El script `services/payload/local-owner-setup.mjs` exige `LOCAL_OWNER_SETUP=1`, host local y base exacta `orbital_local`; se niega a modificar cuentas existentes sin `LOCAL_OWNER_REISSUE=1`. Sólo usar la opción de reemisión para renovar el enlace de activación solicitado del dueño local.

## Verificación

130 pruebas unitarias aprobadas. Prueba PostgreSQL del workspace aprobada, incluidos contador, consulta de disponibilidad y aislamiento entre empresas. Revisión Astro sin errores ni warnings (12 hints existentes). Consultar `RESERVAS-PUBLICAS-WHATSAPP.md` para las pruebas de reservas públicas y las limitaciones de Meta.
