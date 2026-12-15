# Arquitectura antes del refactor

Astro sirve la WebApp. Payload/Next expone autenticación y colecciones; PostgreSQL guarda reservas y el libro tributario en tablas específicas. Motor PHP privado para firmas, CAF, XML, PDF y SII.

Hay dos shells: el workspace nativo Hoy/Asistente/Agenda y LegacyWorkspace para gestiones avanzadas. Este último carga el controlador de productividad, lienzo, tienda y colaboración aunque se acceda a servicios o configuración. El controlador nativo supera 1.300 líneas.

`documents` mezcla configuración, eventos, recordatorios y contenido de productividad. `files`, `workspace-files` y carpetas son distintos: los primeros incluyen documentos tributarios históricos; los segundos son una biblioteca de archivos que se conserva. Integraciones históricas de tiendas se comparten con emisión y pagos de reservas. El motor billing-cl requiere seis clases PHP, esquemas y vendor que hoy están dentro del plugin Woo.

Lumos aparece incorporado como CSS fuente (`base.css`, `patterns.css`, `utilities.css`, `global.css`). No existe sello verificable de versión ni biblioteca Astro original en este checkout. Se conserva su código y cascada; no se declara una versión no comprobada ni se reinstala el framework.
