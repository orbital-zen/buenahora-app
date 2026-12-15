# Traspaso · 8 de diciembre de 2026

Producto actual: psicólogo independiente, un profesional por empresa. Otros rubros se incorporarán después. El backend mantiene modelos generales y registros históricos; no se migran ni eliminan empresas reales para forzar esta presentación.

El shell común usa Geist, logo, notificaciones contextuales a la izquierda de Menú, Hoy/Asistente. No reintroducir Unbounded. El menú excluye empresa, equipo, profesionales, recordatorios, archivos y documentos; sus rutas internas conservadas mantienen permisos para compatibilidad. Fichas sigue visible y bloqueado.

Configuración ofrece horario semanal, anticipación y confirmación de reservas. La página pública se configura mediante enlace, servicios y condiciones; el formulario técnico de Meta se reserva al administrador SaaS. No inventar condiciones legales ni conectar servicios sin credenciales.

Reservas reutiliza el motor transaccional anterior: bloqueos, versiones, confirmación e idempotencia. Un servicio sin asignación utiliza el único profesional activo del negocio; si no existe, lo crea desde el único titular real de esa empresa. Las empresas históricas con varios profesionales conservan sus asignaciones explícitas. La consulta y creación resuelven en servidor el profesional único asignado al servicio.

Las consultas del asistente requieren permisos del usuario. Crear, reagendar y cancelar muestran confirmación de parámetros exactos; no hay eliminación del historial ni herramientas tributarias de escritura. Sin proveedor IA configurado no simular conversación. Los recordatorios deterministas se identifican como tales.

Consultas fiscales y motor PHP conservados, con adaptadores internos de pagos/origen históricos. Pendiente emisión directa desde reservas sin adaptadores. No emitir DTE ni enviar WhatsApp, correo o cobros durante pruebas. Los archivos de entorno privados están fuera de Git.

Lee `../quality/VALIDATION-REPORT.md` para resultados y `../quality/KNOWN-ISSUES.md` para límites. Las capturas muestran datos sintéticos etiquetados. Los respaldos de fuente e integración están fuera del repositorio. No ejecutar seed en producción. No eliminar tablas retiradas sin inventario y aprobación.
