# Datos, contratos y futura aplicación móvil

## Almacenamiento

- Payload conserva `users`, `workspaces`, `documents`, `integrations`, `deliveries`, `notifications`, `files`, `workspace-files`, `workspace-folders`, `module-grants` y `module-installations`.
- `documents` conserva sólo el uso activo de `settings`, `focus:<usuario>` (preferencias/recordatorios) y `events:<id>` para compatibilidad de calendarios. Las claves de tareas, lienzo, notas y objetivos no pueden leerse/escribirse desde el producto.
- Las tablas `reservation_*`, `billing_*` y `native_*` mantienen sus contratos, índices e historial. `cash_flow_entries` y `cash_flow_audit` (módulo Flujo de caja) anulan movimientos en vez de borrarlos y registran cada cambio. Las tablas retiradas de comentarios, bóveda y votaciones no se eliminan.
- Las migraciones históricas permanecen intactas. `push:false` obliga a utilizar migraciones revisadas, también en desarrollo. Ninguna inicialización debe borrar columnas obsoletas de manera automática.
- Las membresías siguen utilizando el modelo existente de usuario asociado a una empresa. No se declara soporte de cambio entre múltiples membresías si no existe en ese modelo.

## Endpoints

| Contrato | Uso | Particularidades para mobile |
|---|---|---|
| Payload `/api/users/login`, `/api/users/me` | Sesión existente | JWT; almacenamiento seguro de tokens debe diseñarse para mobile |
| Payload `/api/orbita-reservations` (alias `/orbital-reservations`) | Catálogo, agenda, disponibilidad y acciones | JWT, permisos y empresa derivados del usuario |
| Payload `/api/native-workspace` | Preferencias, conversaciones, herramientas y confirmaciones | JWT; firma interna sólo para mensajes del proveedor; no exponer el secreto a mobile |
| Payload `/api/cash-flow` | Resumen de caja y movimientos manuales por fecha efectiva. GET admite `months`, `kind` y `page`. El alta requiere `requestKey` (UUID). | JWT, solo titular/administrador con el módulo activo, montos enteros CLP |
| Payload `/api/orbita-modules` | Módulo fiscal nativo | Sólo administradores; no usar escrituras fiscales sin revisión |
| Astro `/api/reservas/publicas` | Reserva pública y gestión mediante token privado | Proxy web con control de origen; no sustituye una API mobile autenticada |
| Astro `/api/saas/*` | Perfil, empresa, usuarios, archivos, Google y notificaciones | Cookie HttpOnly y protección de origen; depende de la sesión web |
| Astro `/api/workspace/assistant` | Streaming de IA | Cookie, cancelación y proveedor del servidor; contrato adaptado requerido para cliente nativo |

Los tipos portables se exponen desde `src/lib/api/contracts.ts`, sin DOM ni credenciales. El dominio de reservas y las validaciones del backend no dependen de un rubro clínico. Los componentes Astro y los controladores DOM no se comparten directamente con React Native. No se modifica la autenticación sólo para anticipar mobile.

## Retención

Conversaciones y ejecuciones conservan la política de retención del módulo nativo; las conversaciones se recuperan por empresa y usuario. Los recordatorios personales se conservan en `focus`, con destinatarios validados en el servidor. La lista de espera y el outbox mantienen los plazos existentes de 30 y 90 días. La papelera activa sólo procesa archivos y usuarios según la política previa; no purga documentos históricos de productividad ni información fiscal.

Toda futura eliminación física de tablas archivadas necesita inventario, respaldo, SQL revisado y autorización expresa. Se puede restaurar la aplicación anterior junto a su respaldo para consultar datos archivados; no se propone perderlos para reducir tamaño.
