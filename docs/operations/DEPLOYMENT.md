# Operación y respaldos

Se conserva Docker Compose para VPS/Coolify. No se modifica ninguna configuración remota ni se despliega durante este refactor.

Servicios activos: Astro, Payload, PostgreSQL, worker fiscal, recordatorios personales, retenciones de reservas y mensajes de reservas. Se retira el servicio realtime exclusivo de colaboración. El streaming de IA usa HTTP y no depende de ese WebSocket.

Los volúmenes `postgres_data`, `uploads` y `workspace_uploads` mantienen sus nombres. Antes de actualizar, respaldar PostgreSQL, archivos y secretos fuera del VPS; probar restauración en staging. No aplicar la migración inicial sobre una base ya poblada sin conciliar su historial. Las tablas archivadas y los datos fiscales se conservan.

El Dockerfile mantiene PHP con las extensiones requeridas, OpenSSL y certificados raíz. Astro copia las entradas y definiciones de los módulos manteniendo `modules/` en su estructura. La imagen Payload conserva el backend aplanado en `/app` y copia el registro y las definiciones a `/modules`, junto a billing-cl y su núcleo fiscal; ya no copia el plugin WooCommerce. Las dependencias permanecen fijadas por lockfile. La eliminación de una dependencia directa no implica eliminar una dependencia interna que Payload todavía necesite.

Las variables de realtime dejan de ser necesarias. Las de correo, Google, IA, cifrado, sesiones, Meta y SII conservan su finalidad. No cambiar secretos existentes sin revisar qué datos cifran. Las rutinas de retención se mantienen según el contrato existente; no purgan productividad histórica.

Validar `docker compose config` con variables de prueba antes de construir. Las pruebas de Compose no sustituyen una validación real en Hostinger/Coolify ni autorizan una emisión SII, cobro o envío a pacientes. La imagen completa y los servicios externos deben verificarse en staging cuando existan credenciales autorizadas.
