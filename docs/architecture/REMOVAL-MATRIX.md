# Matriz de retirada

| Grupo | Superficie y dependencias | Decisión | Datos y riesgo | Validación |
|---|---|---|---|---|
| Hoy / asistente nativo | Workspace, native-workspace, backend workspace, native_* | Conservar y dividir por responsabilidad | Preferencias, mensajes y confirmaciones se mantienen | unitarias, PostgreSQL, E2E |
| Agenda / catálogos | reservations/*, workspace-reservations, contratos y pagos | Conservar / reorganizar | Estados, extras, paquetes, imágenes, retenciones y versiones sin cambios | pruebas de dominio y DB |
| Perfil / empresa / acceso | users, workspaces, settings, invitaciones, admin | Extraer al shell activo | Mantener roles, sesiones, cifrado y membresías | auth, permisos, UI |
| Productividad | workspace.ts, canvas, tareas, notas, planificación, polls | Eliminar código y rutas | Tablas y documentos históricos se conservan inaccesibles; sin DROP | rutas 410, grafo de imports |
| Colaboración | realtime.mjs, presencia, comentarios y bóveda | Eliminar infraestructura y controladores | No eliminar cifrado compartido ni notificaciones | Compose, backend checks |
| Tienda | analytics/orders/customers/commerce, carritos de ecommerce | Retirar UI y endpoints exclusivos | Adaptadores de lectura de pedidos necesarios para pagos/fiscalidad se conservan internos | billing y reservas |
| Facturación | billing-cl, ledger, worker, stores | Conservar y desacoplar código fiscal | Integridad de XML, folios, certificados, notas e historial | pruebas fiscales sin emisión real |
| Plugin Woo | module registry, instalador, plugin WordPress | Extraer núcleo fiscal y retirar plugin | Se mantienen IDs históricos y bloqueo ante instalaciones previas; sin conversión de datos | motor PHP y contratos |
| Archivos / documentos | biblioteca workspace-files, folders, recibos históricos | Conservar | Archivos privados con autorización; no confundir con lienzo | aislamiento y uploads |
| Recordatorios / correo / Google / Meta | personal-reminders, Resend, Google endpoints, outbox | Conservar | Sin comunicaciones externas de prueba | fixtures y credenciales ausentes explícitas |
| Permisos históricos | valores almacenados en users_permissions | Conservar identificadores; bloquear capacidades retiradas | No migración destructiva ni ampliar acceso | pruebas de política |

La lista concreta de archivos eliminados/movidos se genera en FILE-MAPPING.md. La retirada de una ruta no borra sus registros. No basta con ocultar módulos mediante CSS.
