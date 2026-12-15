# Validación · 8 de diciembre de 2026

Entornos locales separados: cuenta de dueño con datos sintéticos y bases PostgreSQL `_test`. No se utilizaron credenciales de producción, ni se enviaron mensajes, cobros o documentos al SII. Node 24.22.3. Los resultados corresponden al código refactorizado; no acreditan un despliegue remoto.

| Comprobación | Resultado |
|---|---|
| Unitarias frontend | 40 aprobadas, repetidas desde el repositorio original |
| Unitarias backend, incluidos motor fiscal PHP y permisos | 52 aprobadas, repetidas desde el repositorio original |
| Tipos Astro | 0 errores, 0 warnings, 10 hints de código sin uso |
| Tipos backend y módulos compartidos | Aprobados |
| Build Astro y build Next/Payload | Aprobados; Astro final sin avisos de imports CSS |
| Streaming, tool calls fragmentados y cancelación | Aprobado con servidor de proveedor local de prueba |
| PostgreSQL: concurrencia, idempotencia, aislamiento y capacidad | Aprobado; incluye profesional único y rechazo de solapamiento entre servicios |
| PostgreSQL: workspace y reservas públicas | Aprobadas en la validación de integración previa del mismo refactor |
| Compose | Sintaxis validada con valores ficticios, sin despliegue |
| Cuenta del dueño | Acceso verificado; 12 capturas en 1440, 768 y 390 px; sin desbordamiento ni errores de consola |
| E2E final de funcionalidades | 3/3 aprobadas: personalización y reserva confirmada; flujo público completo con lista de espera; configuración, menú, notificaciones y responsive |

La prueba E2E comprende menú y cierre por Escape, notificaciones sin navegación, formularios reales de perfil y horarios, persistencia de recordatorios, catálogo, preferencias, borrador del asistente, creación confirmada, reservas públicas, enlace privado, reprogramación, cancelación, lista de espera y responsive. Los fallos intermedios de estilos, etiquetas accesibles y contratos Meta se corrigieron. El fixture final separa una jornada ocupada de las fechas de creación y cambio, con un profesional activo.

Se verificaron por hash 17 archivos de migraciones históricas: ninguno modificado. No se realizó `DROP`, schema push, purga histórica ni migración de producción. El script de muestras tiene guardas de host/base y opt-in explícito; adaptó sólo registros etiquetados como fixture.

## Medidas y límites

Dependencias directas frontend: 14 → 6; backend: 10 → 9. Sin actualizaciones intencionales de versiones retenidas ni nuevas librerías de UI. Los lockfiles conservan las versiones instaladas.

El build emite en total 685.572 bytes de JavaScript y 388.537 bytes de CSS en `dist/client`, frente a los artefactos previos inventariados de 1.620.022 y 735.511 bytes. Son sumas de todos los archivos emitidos, sin compresión: no representan descarga inicial por ruta ni una medición de Core Web Vitals. No se declara una mejora medida de latencia, concurrencia o consultas SQL sin benchmark comparable.

Código fuente activo: 29.904 líneas en `.ts`, `.astro`, `.css`, `.mjs` y `.php`, excluyendo dependencias, builds, vendor fiscal y documentación histórica. El inventario inicial usa un conjunto más amplio de archivos; no se presenta una reducción porcentual de líneas con métodos distintos.

La revisión visual utiliza capturas de Chrome automatizado. El navegador integrado de este chat no estuvo disponible para control manual. No se certifica WCAG AA: se verificaron teclado, Escape, foco básico, nombres y ancho; quedan pendientes auditoría con lector de pantalla, pruebas exhaustivas de contraste y dispositivos físicos.

## Evidencia

- [Inicio del dueño, escritorio](evidence/owner-home-desktop.png).
- [Agenda del dueño, móvil](evidence/owner-agenda-mobile.png).
- [Configuración, móvil](evidence/configuracion-mobile.png).
- [Servicios, tablet](evidence/services-tablet.png).
- [Página de reservas, escritorio](evidence/agendamiento-reservas-publicas-desktop.png).

Las personas y reservas de estas capturas son datos de prueba, no pacientes reales. Las pruebas fiscales no acreditan certificación SII; las integraciones externas y los modelos IA no configurados se muestran como pendientes, sin simular respuestas.
