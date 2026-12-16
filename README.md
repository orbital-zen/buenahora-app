# BuenaHora

SaaS de agendamiento y gestión de servicios. WebApp Astro nativa, Payload CMS y PostgreSQL; monolito modular. Orientación inicial a psicólogos y centros psicológicos, con núcleo general de reservas y servicios.

## Comenzar

- [Contexto del producto y estado real](docs/CONTEXT.md).
- [Desarrollo, variables y pruebas](docs/development/GETTING-STARTED.md).
- [Arquitectura y mapa de funcionalidades](docs/architecture/OVERVIEW.md).
- [Validación del refactor](docs/quality/VALIDATION-REPORT.md).
- [Informe de cambios](docs/changes/REFACTOR-REPORT.md).
- Para asistentes de IA: [AGENTS.md](AGENTS.md).

No hay apps nativas iOS/Android todavía. Pacientes es un módulo opcional de directorio y contacto; las fichas clínicas no habilitadas se ocultan. Meta, Google, correo e IA requieren configuración real; no se presentan conexiones simuladas. La emisión tributaria utiliza el motor existente y adaptadores de origen documentados; no implica certificación SII ni autorización para emitir en producción.

La cuenta, cookies, tablas y volúmenes históricos conservan sus identificadores para evitar una migración destructiva. Los antecedentes de Orbital se conservan en [historia](docs/history/orbital/README-ORIGINAL.md), sin carácter de documentación operativa actual.
