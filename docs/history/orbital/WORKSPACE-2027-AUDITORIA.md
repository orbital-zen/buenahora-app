# Auditoría e implementación del espacio de trabajo

Fecha: 3 de diciembre de 2026. Repositorio original: `/Users/cristiandinamarca/Desktop/03. Crises/orbital`.

## Punto de partida

Se revisaron el árbol de fuentes, los manifiestos y lockfiles, middleware, autenticación, permisos, colecciones de Payload, endpoints, servicios, workers, migraciones y pruebas. El repositorio tenía 33 archivos versionados modificados y trabajo sin seguimiento en chat, recordatorios e integraciones. Se conservaron estos cambios. No se ejecutaron commits, pushes, publicaciones ni operaciones sobre producción.

Versiones efectivamente instaladas al comenzar: Astro 7.3.7, adaptador Node 11.1.6, Payload 3.92.1, Next 16.4.3, React 19.3.1, TypeScript 6.0.3 en Astro y 5.9.3 en Payload, pg 8.20.0, nanostores 1.5.4. Las versiones solicitadas en package.json no siempre coinciden con las instaladas. Se usó Node 24.22.3 del runtime local; el Node predeterminado del shell no satisface el mínimo declarado.

La autenticación existente usa JWT de Payload en una cookie HttpOnly, SameSite=Lax, Secure con HTTPS y vencimiento de dos horas. Payload limita los intentos de acceso y bloquea usuarios deshabilitados. Astro conserva su comprobación de origen para mutaciones. Los endpoints nuevos de Payload requieren Authorization JWT: no usan cookies ambientales para escribir.

Colecciones existentes conservadas: users, workspaces, documents, integrations, deliveries, comments, notifications, polls, poll-votes, vault, files, workspace-files, workspace-folders, module-installations y module-grants. Las reservas y el libro tributario ya usan tablas SQL explícitas y migraciones, fuera de la sincronización automática de colecciones.

## Funcionalidad reutilizada

- `reservations/api.ts`, `domain.ts`, `store.ts`, `holds.ts` y `dashboard.ts`: catálogo, zona horaria IANA, excepciones, capacidad, recursos, márgenes, cuotas, bloqueo transaccional, idempotencia, versiones optimistas y liberación de reservas impagas.
- `billing/api.ts`, `ledger.ts` y el motor PHP: historial tributario y estados. La integración nueva solo consulta; no inicia el motor, no transmite al SII y no emite documentos.
- `permissions.ts`, `roles.ts`, `moduleGranted`, users/me y la cookie existente: sin otro sistema de autenticación o roles paralelo.
- La capa de proveedores `src/lib/chatbot/llm.ts`: OpenAI, Anthropic, Qwen y APIs compatibles. Se conservó el chat previo del propietario; el nuevo asistente usa un endpoint distinto con contexto construido en el servidor.
- Las vistas operativas se mantienen mediante `LegacyWorkspace.astro`. Su shell deja de mostrar navegación lateral permanente. Sus selectores internos todavía son necesarios para inicializar los módulos existentes: eliminarlos sin refactorizar todos esos handlers rompería funcionalidades.

## Estado inicial de pruebas

- Frontend: 116 aprobadas, 0 fallidas.
- Payload: 86 aprobadas, 1 fallida. La expectativa del control de desconexión no incluía OpenAI, que ya había sido incorporado localmente. Se actualizó esa expectativa conservando la política existente.
- No se usaron bases, certificados ni credenciales de producción.

## Hallazgos y decisiones

1. El sistema ya es multiempresa: cada usuario tiene un workspace y todos los adaptadores nuevos derivan empresa y usuario de la sesión. No se aceptan parámetros libres para cambiar de empresa. El modelo existente no representa múltiples membresías activas por persona: no se inventó un selector de empresa sin respaldo.
2. Las operaciones con Local API que usan overrideAccess requieren filtros explícitos. Las consultas nuevas de configuración/instalaciones conservan el filtro de empresa; los nuevos datos personales se consultan con workspace y user conjuntamente.
3. El manifiesto fiscal existente declara que requiere certificación oficial del SII antes de producción. La compilación y las pruebas locales no equivalen a certificación tributaria.
4. No existe evidencia suficiente para eliminar colecciones o migraciones. Se retiró el antiguo inicio de la ruta principal y se preservó el código operativo que depende de él. No se borraron datos, integraciones o funcionalidades del propietario.
5. El shell usa Astro y TypeScript de navegador, sin agregar React al frontend ni duplicar las librerías de estado, animación y red. La lógica portable sigue el patrón existente de reexportar políticas compartidas desde Payload.
6. Las tablas native_* se excluyen del schema push de Payload. Solo la migración aditiva crea preferencias, conversaciones, mensajes, ejecuciones, auditoría y límites.
7. Las confirmaciones se guardan en el servidor durante diez minutos y se vinculan al usuario, empresa, conversación y parámetros exactos. Crear comprueba disponibilidad y precio antes de preparar; al confirmar se revisa nuevamente el precio y el backend original valida capacidad/versiones. Una operación incierta queda para revisión; no se reejecuta ciegamente.
8. Los totales facturados se agregan en SQL sobre todo el período, sin el límite de 100 documentos de la lista. Se incluyen boletas/facturas con folio; se excluyen notas de ajuste y estados rechazados, fallidos, borrador o en cola. No son ingresos percibidos.

## Seguridad de dependencias

La compilación de Next alertó de vulnerabilidades previas. Se consultó npm audit y se actualizaron lockfiles de forma compatible, además de elevar las dependencias directas Next/Sharp/ws. Resoluciones: Astro 7.4.14, adaptador Node 11.1.15, Next 16.5.0, Sharp backend 0.35.6, ws 8.23.1, Zod frontend 4.6.7 y Undici frontend 8.14.0. Payload permanece en 3.92.1.

El lockfile de Astro pasó a cero avisos. Payload mantiene cinco avisos moderados de la cadena @payloadcms/db-postgres → drizzle-kit → @esbuild-kit/esm-loader/core-utils → esbuild, sin corrección compatible ofrecida por npm. No se forzaron reemplazos de herramientas de migración. Aviso primario: https://github.com/advisories/GHSA-67mh-4wv8-2f99 . No exponer servidores de desarrollo a Internet.

Los paquetes se instalaron y comprobaron en directorios temporales aislados; para usar los lockfiles nuevos en otra copia, ejecutar npm ci con Node compatible. No se reescribió el node_modules original durante el trabajo.
