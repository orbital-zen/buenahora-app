# Ejecución y contratos del espacio de trabajo

## Entorno

Usar Node >=24.22.1. Instalar `npm ci` en la raíz y `npm ci` en `services/payload`. Mantener PostgreSQL y las variables originales de Payload. Consultar `.env.workspace.example` y combinar sus valores con la configuración existente; no sobrescribir archivos de entorno del propietario.

Astro necesita PAYLOAD_URL y el origen público correcto. Payload necesita DATABASE_URL, PAYLOAD_SECRET y los secretos originales de integraciones. WORKSPACE_INTERNAL_SECRET debe tener al menos 32 caracteres aleatorios y ser el mismo en Astro y Payload. Es exclusivamente del servidor: firma los mensajes del asistente antes de persistirlos. Compose ya lo transmite a ambos servicios, sin configurarlo con un valor ficticio.

La IA utiliza una conexión OpenAI cifrada del negocio si existe, o las variables privadas CHATBOT_PROVIDER, CHATBOT_MODEL y la clave del proveedor. APIs compatibles utilizan CHATBOT_BASE_URL y CHATBOT_API_KEY. Sin proveedor o sin secreto interno, la interfaz informa que la configuración está pendiente y no genera respuestas simuladas.

## Migraciones

La migración `20261203_120000_workspace_native` es aditiva y no modifica reservas ni documentos existentes. También se registró la migración OpenAI que ya estaba en el árbol pero no en la lista activa.

En una base de desarrollo o staging respaldada, revisar primero el plan pendiente y ejecutar desde `services/payload`:

```sh
npm run migrate
```

No se aplicaron estas migraciones a producción durante el trabajo. El comando de arranque de Compose ya ejecutaba las migraciones pendientes: revisar el estado antes de desplegar. No se realizó despliegue alguno.

Ejecutar Payload como antes, `npm run dev` en `services/payload`, y Astro con `npm run dev` en la raíz. Inicio: `/app`; conversación: `/app/asistente`; reservas: `/app/agendamiento`; facturación: `/app/tienda/facturas-y-boletas`. El modo previo `?demo=1` sirve para inspección sin sesión, pero el nuevo inicio no incluye cifras inventadas.

## Persistencia y retención

- Preferencias: clave compuesta workspace/user, versión de contrato 1, revisión optimista y distribuciones desktop/tablet/mobile. La persistencia no depende de localStorage. Cambios concurrentes no se sobrescriben silenciosamente.
- Conversaciones: privadas por workspace/user, título editable, búsqueda, borrador, mensajes y componentes estructurados. La sesión del navegador solo conserva el identificador de conversación bajo una clave que incluye usuario y empresa; el backend vuelve a autorizarlo.
- Confirmaciones: estados prepared/running/complete/discarded/review; diez minutos para aprobar. Una repetición de una confirmación completada devuelve el resultado anterior.
- Retención: las conversaciones vencen a los 90 días y dejan de ser consultables; la eliminación manual borra en cascada mensajes y ejecuciones. La limpieza física programable está en `npm run retention:workspace`. También depura auditoría/ejecuciones antiguas y contadores; no se instaló una tarea programada en producción.
- Auditoría: identidad, empresa, nombre de operación, resultado y duración; no incluye parámetros personales ni credenciales. Los datos necesarios para confirmar una reserva sí permanecen dentro de la ejecución privada con retención acotada.

## Pruebas reproducibles

```sh
npm test
npm run check:workspace
npm run build
npm --prefix services/payload test
npm --prefix services/payload run check
npm --prefix services/payload run build
npm run test:workspace-provider
```

Las pruebas del proveedor usan un servidor de protocolo simulado local y nunca contactan una IA externa.

Para integración, usar exclusivamente una base local cuyo nombre termine en `_test`. El helper `services/payload/workspace-test-migrate.mjs` aplica los SQL existentes a una base VACÍA de prueba y rechaza hosts no locales. No usarlo en bases existentes o producción.

```sh
cd services/payload
NATIVE_TEST_DATABASE_URL='postgresql://usuario:clave@127.0.0.1:55439/orbital_native_test' node workspace-test-migrate.mjs
NATIVE_TEST_DATABASE_URL='postgresql://usuario:clave@127.0.0.1:55439/orbital_native_test' npm run test:workspace-db
RESERVATIONS_TEST_DATABASE_URL='postgresql://usuario:clave@127.0.0.1:55439/orbital_native_test' npm run test:reservations-db
```

El fixture HTTP `tests/support/native-http-fixture.mjs` usa autenticación y endpoints reales de Payload contra esa base; crea usuarios, catálogo y empresa identificados como prueba. El proveedor opcional `tests/support/provider-fixture.mjs` produce mensajes que dicen explícitamente que es una prueba; nunca habilitarlo en un entorno real. No realiza emisiones tributarias ni envíos externos.

El test `tests/native-workspace.e2e.mjs` usa Playwright Core y Chrome, con WORKSPACE_E2E_URL en localhost y WORKSPACE_TEST_EMAIL del fixture. WORKSPACE_PLAYWRIGHT_MODULE permite usar un runtime instalado aparte. No contiene credenciales reales ni admite una URL de producción.

## Arquitectura

Astro presenta el shell y las rutas. Un único controlador de interacción administra pestañas sin recarga y conserva formularios/conversación en el DOM. Las consultas de reservas y facturación se cargan independientemente; las escrituras confirmadas invalidan reservas, y el refresco periódico respeta visibilidad, edición y estado de conexión.

El registro y los contratos portables viven en `services/payload/src/workspace/contracts.ts`; Astro los reexporta desde `src/features/workspace/contracts.ts`. No contienen DOM, credenciales ni dependencias del proveedor. Esa lógica, tipos, validaciones y tokens pueden alimentar Expo; los componentes web no se presentan como reutilizables directamente en React Native.

El asistente recibe contexto del servidor y llama exclusivamente herramientas registradas y validadas. Las respuestas de herramientas producen componentes controlados. Texto de usuarios/clientes se escapa; no se aceptan HTML, React, JavaScript ni SQL generados. Las llamadas de escritura son solo preparaciones; la confirmación no está entre las herramientas del modelo.

No se agregaron contabilidad, CRM, WhatsApp, fichas clínicas, marketing ni automatizaciones comerciales. El registro de módulos futuros es declarativo y no los muestra como funciones disponibles.
