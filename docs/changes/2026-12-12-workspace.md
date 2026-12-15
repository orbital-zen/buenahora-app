# BuenaHora · Agenda y modo guiado

En la cuenta autenticada, el asistente utiliza el proveedor configurado en el servidor. Si falta, muestra Modo guiado y reconoce consultas de agenda, disponibilidad, servicios, pendientes y facturación mediante reglas en español. El modo guiado solo despacha lecturas autorizadas. El usuario abre una reserva o selecciona servicio y horario para preparar cambios. La confirmación, validación y ejecución siguen en Payload. Cancelar conserva el historial. La conversación abierta con IA requiere un proveedor y la firma interna.

La demo sin sesión muestra ejemplos locales en Hoy y Asistente. No permite escrituras de negocio. Solo la distribución de ejemplo se guarda en el navegador. Las preferencias de usuarios autenticados siguen separadas por usuario, empresa y tamaño de pantalla.

En Personalizar inicio, arrastra el encabezado de la tarjeta hacia el borde de destino o utiliza las flechas. La línea verde marca el punto de inserción. Guardar cambios aplica la distribución. Cancelar descarta el borrador.

## Verificación local

- Ejecutar `npm test`, `npm run check:workspace`, `npm run check:modules` y `npm run build`.
- Con Chrome instalado y la aplicación local activa, ejecutar `WORKSPACE_E2E_URL=http://127.0.0.1:4360 node --test tests/demo-layout.e2e.mjs`.
- Para verificar la navegación en una compilación con una cuenta ficticia aislada, ejecutar `node --test tests/shell-layout.e2e.mjs`. Requiere el puerto local 4387 libre. Esta prueba visual usa respuestas de prueba y no valida la base de datos.
