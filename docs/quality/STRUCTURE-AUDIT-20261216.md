# Auditoría de estructura y regresión · 16 de diciembre de 2026

Alcance: checkout de BuenaHora en `01-saas/buenahora-app`. Comparación con el mapa original de 81 movimientos (`architecture/FILE-MAPPING.md`), la arquitectura resultante y las instrucciones de módulos en la raíz. No se modifica Orbital.

## Correspondencia con la arquitectura

| Ubicación | Responsabilidad verificada |
|---|---|
| `modules/registry.ts`, `modules/*/module.ts` | Registro canónico y definiciones de Agendamiento, Pacientes y Facturación |
| `modules/patients/client.ts` | Entrada al directorio existente; no duplica almacenamiento |
| `src/features/*` | Adaptadores y funcionalidades web Astro/TypeScript |
| `src/components/shell`, `src/components/ui` | Shell y elementos visuales compartidos |
| `src/pages` | Rutas, aliases de compatibilidad y proxies |
| `services/payload/src/features`, `collections`, `access`, `modules` | API, datos, autorización y concesiones por negocio |
| `services/payload/workers` | Trabajadores conservados; no se inician durante la auditoría |
| `modules/billing-cl/fiscal-core` | Núcleo fiscal, esquemas y dependencias PHP |
| `docs/history` | Antecedentes conservados, sin definir capacidades actuales |

Los 81 destinos del mapa están presentes y las rutas fuente sustituidas no se han reintroducido. Se revisaron 222 archivos de código/configuración, 403 importaciones locales y 558 referencias entre archivos dentro de las dos imágenes. No se detectaron imports faltantes ni enlaces simbólicos de código que dependan de otra copia del proyecto. Los nombres históricos de cookies, tablas, módulos y adaptadores fiscales se conservan por compatibilidad.

## Problemas corregidos

1. Docker no copiaba las nuevas entradas y definiciones de `modules/`. Astro ahora conserva la estructura del repositorio; Payload conserva su distribución aplanada en `/app` y resuelve el registro en `/modules`. Ambas imágenes compilan.
2. Faltaba `modules/billing-cl/tests/fixtures.php` después de extraer el motor. Se recuperó el fixture sintético del respaldo, sin recuperar el plugin WordPress ni modificar el núcleo fiscal.
3. La imagen PHP carecía de `openssl.cnf`. Se añadieron OpenSSL y certificados raíz; la validación criptográfica con certificados ficticios ya funciona en Linux con la red deshabilitada.
4. El auditor de paridad apuntaba a la ubicación antigua del inventario. Ahora utiliza `docs/history/orbital/INVENTARIO-MODULO-RESERVAS.json`.
5. La prueba fiscal de DB tenía una ruta incompleta a migraciones y no preparaba las concesiones que requiere su trabajador. Se corrigió la preparación de pruebas, sin editar migraciones.
6. La integración de reservas conservaba supuestos anteriores de índices de 15 minutos y directorio de clientes siempre visible. Ahora comprueba horarios explícitos, activación opcional de Pacientes, dependencia transaccional, cuotas y liberación efectiva del horario. No se relajan reglas ni se omiten verificaciones de concurrencia.
7. Se corrigieron referencias a carpetas retiradas y descripciones desactualizadas en la documentación operativa y fiscal.

## Evidencia de verificación

| Comprobación | Resultado |
|---|---|
| `npm run check:structure` | 81 movimientos, 403 imports y 558 referencias en imágenes; sin errores |
| Astro check | 151 archivos; 0 errores, warnings e hints |
| Tipos de módulos, backend y extensión fiscal | Correctos |
| Unitarias web | 47/47 |
| Unitarias backend, incluidas fiscalidad y Pacientes | 55/55 en host y repetidas 55/55 dentro de Linux, sin red |
| Proveedor del asistente, transporte local simulado | 1/1 |
| Integración PostgreSQL: workspace, reservas públicas y concurrencia | 3/3 |
| Integración fiscal PostgreSQL: libro, historial, folios y trabajador simulado | 9/9 |
| E2E de sesión, perfil, Pacientes y modal | Correcta; sin guardados reales |
| E2E de reserva pública | Correcta a 1280/390/320 px; solicitudes interceptadas |
| E2E de demo | Correcta a 1440/992/390 px |
| Docker Astro y Payload | Ambas imágenes compiladas localmente |
| Inicio dentro de imagen Astro, sin red externa | Acceso/demo 200; rutas retiradas 410 |
| Registro y validación fiscal dentro de imagen Payload, sin red | Correctos |
| `docker compose config --quiet` | Correcto con variables ficticias |
| Enlaces locales de documentación operativa | 47 comprobados; ninguno roto |
| `git diff --check` | Correcto |

Las migraciones existentes se aplicaron en un PostgreSQL temporal independiente, solo a bases terminadas en `_test`. El contenedor y sus datos sintéticos se retiraron al finalizar. Las pruebas fiscales usan certificados ficticios y transportes simulados. La suite en imagen de producción utiliza `SAAS_PUBLIC_URL=https://workspace.example.test` para satisfacer la configuración HTTPS de las invitaciones, sin efectuar solicitudes externas. No se enviaron documentos al SII, mensajes ni cobros; no se alteró la base del negocio, ni se activaron módulos reales, ni se hizo despliegue, commit o push.

Esta auditoría confirma la estructura y los flujos cubiertos; no garantiza ausencia absoluta de errores ni valida integraciones externas de producción. Los límites de credenciales, certificación y despliegue remoto siguen en `KNOWN-ISSUES.md`.

La comprobación estructural se puede repetir con `npm run check:structure`; su código está en `scripts/check-structure.mjs`.
