# Módulos de BuenaHora

Las definiciones viven en esta carpeta. `registry.ts` es el catálogo que consume Administración; la activación es por negocio y se valida en el servidor.

- `reservations/`: Agendamiento (`reservations`). Adaptadores web en `src/features/appointments` y servidor en `services/payload/src/features/appointments`.
- `patients/`: Pacientes (`patients`). Directorio de contacto existente, sin fichas clínicas. Requiere Agendamiento.
- `billing-cl/`: Facturación (`billing-cl`). Conserva motor fiscal y adaptadores históricos de pagos.

Los adaptadores conservan sus rutas, identificadores y datos por compatibilidad. No se acepta código ejecutable arbitrario. Los módulos se activan desde `/administracion`, sin activación automática.

- `clinical-records/`: Fichas (`clinical-records`). Base vacía e independiente, activable/desactivable por negocio. Sin datos clínicos ni migraciones.
- `cash-flow/`: Flujo de caja (`cash-flow`). Ingresos y egresos manuales más atenciones pagadas de la agenda. Solo titular/administrador. Ver su README.
