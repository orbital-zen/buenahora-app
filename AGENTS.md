# BuenaHora

Comienza por `docs/CONTEXT.md` y `docs/ai/CONTEXT.md`; después consulta sólo los documentos de tu tarea. El código es la fuente de verdad.

- Mantén agendamiento y servicios como núcleo del producto; no reintroduzcas productividad, lienzo, tareas, notas, votaciones, colaboración ni tienda.
- Revisa y reutiliza el código existente. Conserva Lumos fuente y su cascada; no inventes una versión ni dupliques componentes UI.
- Frontend Astro nativo y TypeScript; no añadir React, Tailwind, GSAP, Nx o Turborepo. React interno de Payload se conserva.
- Organiza por funcionalidades. Comparte contratos, validaciones y tokens, no DOM para una futura app móvil.
- Conserva APIs, slugs, cookies, tablas, estados de reservas e identificadores históricos cuando afecten compatibilidad.
- La empresa y permisos se verifican en backend. No amplíes privilegios del asistente ni envíes datos clínicos adicionales a proveedores.
- No expongas secretos en frontend, pruebas, logs o documentación. Usa fixtures y bases locales `_test` para las pruebas.
- No modifiques migraciones históricas ni actives schema push automático. No borres datos históricos o fiscales sin autorización y respaldo.
- Fiscalidad y pagos conservan adaptadores documentados: no elimines fuentes de liquidación por confundirlas con la UI de tienda.
- No emitir DTE, cobrar, enviar mensajes reales, desplegar ni publicar sin autorización explícita para esa operación.
- Ejecuta los checks y pruebas relevantes; registra evidencia real, limitaciones y regresiones. No cambies expectativas para ocultar fallos.
- Actualiza la documentación correspondiente y las decisiones relevantes. Distingue implementación, configuración externa y trabajo futuro.
- Conserva cambios locales de otras personas. No hagas merge/push automático. Respeta la instrucción del usuario sobre commits.

Backend: lee además `services/payload/AGENTS.md`. Comandos y validación: `docs/development/GETTING-STARTED.md`. Estado del trabajo: `docs/ai/HANDOFF.md`.
