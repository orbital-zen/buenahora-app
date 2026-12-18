# Flujo de caja

Módulo `cash-flow` para que el psicólogo vea ingresos, egresos y saldo de su consulta mes a mes. Pantalla en `/app/flujo-de-caja`, activable por negocio desde Administración → Módulos. No depende de otros módulos.

## Archivos

- `module.ts`: definición registrada en `../registry.ts`.
- `domain.ts`: contrato compartido web/backend (categorías, validación, totales). Sin DOM.
- `chart.ts`: geometría de los gráficos (barras mensuales y saldo acumulado con valores negativos).
- `view.ts`: HTML de la vista, con las superficies de Hoy y Agenda (`workspace-surfaces.css`).
- `client.ts` y `Panel.astro`: adaptador web y pantalla.
- Backend: `services/payload/src/features/cash-flow/api.ts` (`GET/POST /api/cash-flow`). Proxy web: `src/pages/api/saas/cash-flow.ts`.

## Reglas

- Solo el titular o un administrador del negocio, con el módulo activo. La empresa se obtiene del JWT, nunca del navegador.
- Ingresos: atenciones con `payment_status='paid'` y no canceladas de la agenda (si Agendamiento está activo), más ingresos manuales. Las reservas no se copian a la tabla del módulo.
- Egresos e ingresos manuales en `cash_flow_entries` (migración `20261218_120000_cash_flow`). Montos enteros en CLP.
- No se eliminan movimientos: se anulan (`voided_at`, `voided_by`) y cada alta, edición y anulación queda en `cash_flow_audit`. Ediciones con control de versión (409 si cambió).
- Desactivar el módulo bloquea el acceso sin borrar datos.
- La descripción no debe contener nombres de pacientes ni datos clínicos (aviso en el formulario).

## Fuera de alcance (trabajo futuro)

- Ingresos desde boletas de honorarios emitidas (`billing-cl`), cuando la emisión desde reservas esté disponible.
- Cálculo de retención de honorarios o impuestos: el módulo solo registra lo que la persona anota.
- Exportación a Excel/PDF, saldo inicial y tarjeta en la pantalla Hoy.

## Pruebas

`npm test` (incluye `tests/cash-flow.test.mjs`) y `npm --prefix services/payload run test:cash-flow-db` con `NATIVE_TEST_DATABASE_URL` local terminada en `_test`.
