# Estado inicial · 8 de diciembre de 2026

Commit original: `ee8b92902da28dca8da3bac5827d50740f27debd`. Había cambios locales previos; se preservan y no se atribuyen al refactor. Rama solicitada: `refactor/buenahora-core-cleanup`.

Pruebas iniciales: frontend 130/130; Payload 87/87. Regresión de reservas/workspace con PostgreSQL aprobada en la etapa anterior. Se vuelven a comprobar los flujos conservados tras el refactor.

Métrica de código (excluye dependencias, builds, secretos y archivos binarios): {"files": 687, "sourceLines": 60909, "frontendDependencies": 14, "backendDependencies": 10}. Astro instalado 7.4.14; Payload 3.92.1; Next 16.5.0; React interno de Payload 19.x; PostgreSQL local 17. Versiones exactas adicionales en los lockfiles. No se actualizan dependencias durante este refactor.

La instancia local de dueño y las bases `_test` están separadas de producción. El análisis no lee ni registra credenciales. Los datos de muestra llevan «prueba» y correos `example.test`.
