# Revisión de anotaciones · 8 de diciembre de 2026

Esta revisión responde a los ocho comentarios del usuario. La validación anterior no cubría suficientemente las pantallas internas: compartir encabezado y tipografía no garantizaba una composición coherente.

| Anotación | Implementación y comprobación |
|---|---|
| 1. Menú y notificaciones | Menú sin Mi empresa, usuarios/permisos, recordatorios, archivos, documentos ni profesionales. Fichas sigue bloqueado. La campana está a la izquierda de Menú y abre un popover sin cambiar de URL; Escape restaura el foco. |
| 2. Eliminar Unbounded | Fuente y referencias de aplicación retiradas. Se comprueba Geist en los títulos de las vistas, incluida la ruta antigua de recordatorios. |
| 3. Reservas públicas fáciles de usar | Enlace, servicios y condiciones organizados por tareas. Contratos Meta corregidos y errores controlados. El formulario técnico permanece oculto para la cuenta de pruebas del psicólogo. |
| 4–5. Pestañas y encabezado iguales al inicio | Se comparan posición y tamaño de ambos elementos contra Hoy en cada vista y resolución. Se retiró la navegación adicional de módulos en Servicios. |
| 6. Acciones del asistente | La interfaz explica crear, reagendar y cancelar con confirmación. Se añadieron sugerencias operativas. Las herramientas existentes permanecen autorizadas e idempotentes; sin proveedor IA configurado no puede usarse la conversación generada. No se implementa eliminación física del historial. |
| 7. Configuración útil | Horario semanal, anticipación y reglas reales. Se aclararon las etiquetas. Ya no es un directorio de enlaces. La corrección de columnas permite presentar horario y preferencias juntos en escritorio. |
| 8. UI coherente en todo el SaaS | Perfil reorganizado en datos y acceso, sin cargos de equipo, contraseña bajo revelación progresiva, controles y tarjetas compartidos. Se corrigió el `grid-column` del widget genérico: sólo el Bento asigna columnas a sus hijos; las demás pantallas conservan su propia cuadrícula. |

`tests/annotations.e2e.mjs` comprueba estas condiciones en escritorio, tablet y móvil. Incluye la posición de las tarjetas del perfil en escritorio, nombres accesibles, ausencia de desbordamiento, tipografía, visibilidad de formularios y errores de consola. El guardado real del perfil y preferencias se conserva en la regresión general. Las pruebas se ejecutan en un entorno local separado con correos `example.test`.

Evidencia: `evidence/annotations/`. Las capturas de pruebas muestran datos sintéticos. No se modificaron datos de pacientes, permisos, credenciales ni contratos de reserva en esta revisión. Las rutas internas históricas siguen protegidas para compatibilidad; retirarlas del menú no elimina información.

## Resultado de esta revisión

Prueba específica de anotaciones y regresión de Bento/reserva contextual: 2/2 aprobadas. La regresión de guardado de perfil y preferencias también aprobó. Astro check: 0 errores, 0 warnings y 9 hints; build aprobado. Se generaron 18 capturas de prueba de seis vistas en tres resoluciones y se revisaron además capturas de la cuenta local, sin cambiar sus datos.
