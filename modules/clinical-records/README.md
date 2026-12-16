# Fichas

Base vacía solicitada por el usuario. `module.ts` define `clinical-records` y `Panel.astro` es su pantalla en `/app/fichas`. El módulo se registra en `../registry.ts` y se activa o desactiva por negocio desde Administración → Módulos.

No tiene dependencias de otros módulos mientras permanece vacío. Solo el propietario o administrador del negocio con acceso al calendario puede abrirlo. La ruta y el acceso del inicio se ocultan/bloquean cuando el módulo está desactivado. Desactivarlo no elimina datos.

Esta versión no incluye campos, fichas clínicas, evoluciones, tablas, endpoints de contenido ni herramientas del asistente. No requiere migraciones. El contenido y sus permisos específicos se definirán al implementar esa funcionalidad.
