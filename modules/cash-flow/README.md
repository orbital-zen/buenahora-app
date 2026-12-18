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
- Los cobros de atenciones y demás ingresos se registran manualmente con la fecha en que se recibió el dinero. Los egresos se registran con la fecha del desembolso. El saldo se calcula hasta hoy y solo se aceptan movimientos que ya ocurrieron, según la zona horaria del negocio. La importación desde Agenda queda pendiente de una fuente que registre la fecha y el monto efectivos de cada pago.
- Los movimientos manuales se guardan en `cash_flow_entries`. Montos enteros en CLP.
- Las altas usan un UUID por envío. La migración `20261218_130000_cash_flow_request_keys` permite devolver la misma alta si se reintenta con la misma clave y los mismos datos.
- El servidor pagina y filtra los movimientos del período. El resumen conserva los totales de todo el período al cambiar el filtro o la página.
- No se eliminan movimientos: se anulan (`voided_at`, `voided_by`) y cada alta, edición y anulación queda en `cash_flow_audit`. Ediciones con control de versión (409 si cambió).
- Reintentar la última edición o anulación con el mismo usuario, versión original y datos devuelve su resultado guardado. Una versión antigua con datos distintos conserva el conflicto y cada operación genera una sola entrada de auditoría.
- Las consultas conservan la selección más reciente de período y filtro. Una consulta nueva cancela la anterior y una respuesta atrasada se descarta. Si la consulta falla, se recupera la última selección cargada correctamente.
- Desactivar el módulo bloquea el acceso sin borrar datos.
- La descripción no debe contener nombres de pacientes ni datos clínicos (aviso en el formulario).

## Fuera de alcance (trabajo futuro)

- Conciliación con boletas de honorarios de `billing-cl` y sus pagos efectivos.
- Cálculo de retención de honorarios o impuestos: el módulo solo registra lo que la persona anota.
- Exportación a Excel/PDF, saldo inicial y tarjeta en la pantalla Hoy.

## Pruebas

`npm test` (incluye `tests/cash-flow.test.mjs`) y `npm --prefix services/payload run test:cash-flow-db` con `NATIVE_TEST_DATABASE_URL` local terminada en `_test`.

`node tests/cash-flow-client.e2e.mjs` usa Chrome y una API interceptada para verificar cambios rápidos de período y filtro y la recuperación después de un error.
