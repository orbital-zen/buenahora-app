# Desarrollo y validación

Usar Node compatible con los `engines` de ambos package.json (Node 24 en la verificación). Instalar desde los lockfiles, sin actualizar versiones durante un refactor.

```sh
npm ci
npm --prefix services/payload ci
npm run dev -- --host 127.0.0.1 --port 4360
npm --prefix services/payload run dev
```

Astro y Payload requieren sus variables de servidor. No copiar credenciales a `PUBLIC_*`. `.env.workspace.example` y `.env.public-reservations.example` describen la configuración; el archivo privado real debe quedar fuera de Git. El desarrollo del backend no empuja cambios de esquema: revisar y ejecutar las migraciones explícitas en una base local o staging previamente respaldada.

Variables principales: `DATABASE_URL`, `PAYLOAD_SECRET`, `PAYLOAD_URL`, `SAAS_PUBLIC_URL`, `ORBITAL_PUBLIC_ORIGIN`, `INTEGRATIONS_SECRET`, `REGISTRATION_CODE`, `SAAS_ADMIN_USER_IDS`, `WORKSPACE_INTERNAL_SECRET`. Para integraciones: Resend, Google OAuth, proveedor/modelo de IA y Meta; para fiscalidad: PHP, llaves públicas CAF y autorizaciones existentes de producción. No configurar valores de producción para las pruebas.

```sh
npm test
npm run check:workspace
npm run check:modules
npm run check:structure
npm run build
npm --prefix services/payload test
npm --prefix services/payload run check
npm --prefix services/payload run build
npm run test:workspace-provider
```

Las pruebas fiscales requieren `PHP_BINARY` y PHP con XML, OpenSSL, mbstring, curl y bcmath. No envían al SII. Las pruebas PostgreSQL exigen `NATIVE_TEST_DATABASE_URL` local terminado en `_test`, y se ejecutan mediante `test:workspace-db`, `test:public-reservations-db` y `test:reservations-db` del backend. El fixture HTTP usa exclusivamente esa base y crea cuentas `example.test`.

E2E: `tests/native-workspace.e2e.mjs`, `tests/public-reservations.e2e.mjs`, `tests/buenahora-refactor.e2e.mjs` y `tests/bento-preview.e2e.mjs`, con `WORKSPACE_E2E_URL` local y `WORKSPACE_TEST_EMAIL` de prueba. El flujo público requiere `PUBLIC_TEST_SLUG`. No ejecutar pruebas con pacientes reales.

Compilar en una copia aislada si el servidor de desarrollo está abierto. Las capturas actuales se guardan en `docs/quality/evidence`. El registro de baseline explica las pruebas retiradas con sus módulos; los fallos de capacidades conservadas se corrigen, no se ocultan.

La demo pública `/app?demo=1` permite revisar el resumen con datos ficticios, incluida Facturación. Con sesión iniciada, Facturación solo aparece cuando está habilitada para el negocio. La demo no guarda datos ni emite documentos.

Los scripts `local-owner-setup.mjs` y `seed-local-reservations.mjs` son utilidades locales con guardas de base/host y opt-in explícito. No forman parte del inicio del producto ni se usan contra producción.

`check:structure` verifica los 81 movimientos documentados, las importaciones locales y las rutas copiadas en ambas imágenes Docker. El informe de auditoría actualizado está en [STRUCTURE-AUDIT-20261216.md](../quality/STRUCTURE-AUDIT-20261216.md).

## Checks automáticos en GitHub

`.github/workflows/ci.yml` se ejecuta en cada push, pull request y ejecución manual. Comprueba unitarias y tipos web/API, estructura, proveedor simulado, compilaciones Astro/Next, PostgreSQL 17 desechable (aislamiento, concurrencia, módulos y fiscalidad con fixtures) y Chrome para los flujos simulados de Administración, demo y reserva pública. Usa Node 24 y PHP 8.2. No necesita secretos del negocio ni despliega, envía mensajes o emite documentos reales. Los pushes posteriores cancelan la ejecución anterior de la misma rama.
