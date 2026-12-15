# Traspaso · 8 de diciembre de 2026

Producto actual: psicólogo independiente, un profesional por empresa. Otros rubros se incorporarán después. El backend mantiene modelos generales y registros históricos; no se migran ni eliminan empresas reales para forzar esta presentación.

El shell común usa Geist, logo, notificaciones contextuales a la izquierda de Menú, Hoy/Asistente. No reintroducir Unbounded. El menú excluye empresa, equipo, profesionales, recordatorios, archivos y documentos; sus rutas internas conservadas mantienen permisos para compatibilidad. Fichas sigue visible y bloqueado.

Configuración ofrece horario semanal, anticipación y confirmación de reservas. La página pública se configura mediante enlace, servicios y condiciones; el formulario técnico de Meta se reserva al administrador SaaS. No inventar condiciones legales ni conectar servicios sin credenciales.

Reservas reutiliza el motor transaccional anterior: bloqueos, versiones, confirmación e idempotencia. Un servicio sin asignación utiliza el único profesional activo del negocio; si no existe, lo crea desde el único titular real de esa empresa. Las empresas históricas con varios profesionales conservan sus asignaciones explícitas. La consulta y creación resuelven en servidor el profesional único asignado al servicio.

Las consultas del asistente requieren permisos del usuario. Crear, reagendar y cancelar muestran confirmación de parámetros exactos; no hay eliminación del historial ni herramientas tributarias de escritura. Sin proveedor IA configurado no simular conversación. Los recordatorios deterministas se identifican como tales.

Consultas fiscales y motor PHP conservados, con adaptadores internos de pagos/origen históricos. Pendiente emisión directa desde reservas sin adaptadores. No emitir DTE ni enviar WhatsApp, correo o cobros durante pruebas. Los archivos de entorno privados están fuera de Git.

Lee `../quality/VALIDATION-REPORT.md` para resultados y `../quality/KNOWN-ISSUES.md` para límites. Las capturas muestran datos sintéticos etiquetados. Los respaldos de fuente e integración están fuera del repositorio. No ejecutar seed en producción. No eliminar tablas retiradas sin inventario y aprobación.

El resumen de reservas de hoy usa un contador y una barra horizontal verde suave con progreso accesible. Sustituye el semicírculo anterior y se comparte entre demo y sesión iniciada.

La navegación de Reservas de hoy está junto a Abrir agenda y omite el rango numérico. Todas las vistas internas comparten fondo #f4faff y la posición de las pestañas Hoy/Asistente del inicio.

Paleta actual: fondo blanco compartido en vistas internas, acceso y reserva pública. Tarjetas pastel con lavanda para hoy, durazno para pendientes y tonos más suaves en contenidos secundarios. Conserva el progreso horizontal y navegación inferior de hoy.

Encabezado y pestañas usan las mismas reglas de posición y dimensiones en todas las rutas internas. Las tarjetas del inicio y sus reservas usan radio de 10 px. Retirados estilos de ilustraciones orbitales de acceso, desglose de estados y barra anterior sin referencias en fuente.

Próximas reservas se presenta como agenda por día con selector semanal y horas a la izquierda. La selección inicial corresponde a la próxima reserva disponible. En sesión consulta todas las páginas del día seleccionado mediante la API existente, con carga, error y estado vacío. Demo usa sus datos ficticios existentes.

Reservas de hoy muestra la fecha local bajo el título y filas cronológicas con la hora a la izquierda, reutilizando el renderizador de la agenda por día. Abrir agenda va a la derecha del título; navegación inferior centrada. La carga de más reservas conserva este formato.

La tarjeta de atención se titula Pendientes de confirmación. La disponibilidad omite el rango visible y agrupa las flechas a la derecha del botón de cambio, manteniendo el paginado en su contenedor. Las filas de hoy reducen el espacio vertical; pendientes conserva navegación de tres personas por página.

Se declara @types/node 24 como dependencia de desarrollo para que astro check resuelva los módulos nativos y globals usados por el servidor.

Se elimina la fecha bajo Reservas de hoy. Las píldoras de las dos agendas se mantienen a la derecha del contenido. Las flechas de semana de próximas reservas se alinean con Nueva reserva al pie; en ancho reducido Ver agenda ocupa una segunda línea.

Reservas de hoy usa el amarillo existente y Montos facturados #b8ffd1. Próximas reservas admite swipe táctil horizontal de un día y desplazamiento horizontal de trackpad; el movimiento vertical permanece nativo para las horas. Se conserva el selector semanal y los controles de teclado.

La referencia aportada fija azul #ecf5fc en marca, Menú, pestañas, personalización y aviso demo; amarillo #fef1b8 en hoy. Las dos agendas comparten altura de fila por tamaño de pantalla. Ver agenda usa fondo blanco y 24 px de padding lateral.

El cambio de fecha incorpora una transición direccional de 450 ms. Las dos listas de horas suavizan la rueda vertical con interpolación de 450 ms; el tacto conserva la inercia nativa. Movimiento reducido omite las animaciones. El botón de cambio de disponibilidad usa 24 px laterales.

Reservas de hoy muestra hasta cuatro filas completas, con flechas cuando supera cuatro. Las dos agendas comparten padding de 14 px en el contenido de reserva. Aviso demo con padding de 10 px en todos los lados.

Aviso demo recupera el padding anterior de 20 px vertical y 24 px lateral, con 20 px en móvil. Su border-radius es de 10 px.

Las flechas inferiores de próximas reservas avanzan o retroceden un día, igual que el swipe. Sus nombres accesibles son Día anterior y Día siguiente.

Pendientes y agendas comparten padding interno de 14 px. Las píldoras del inicio tienen ancho uniforme de 104 px, texto de 12 px y punto visible. En tarjetas estrechas, los pendientes se apilan para conservar ese ancho y el padding sin desbordar.

Progreso de hoy en dorado suave (#cebd62 sobre #efe099), con días no seleccionados en #f8faff y seleccionado violeta #7460b9, según la referencia visual.

Próximas reservas inicia mañana según la fecha del negocio. El selector muestra bloques de siete días desde mañana, sin hoy ni fechas anteriores. Flechas y swipe conservan el paso diario; retroceder se deshabilita al llegar a mañana.

Próximas reservas ofrece cuatro rangos semanales desde mañana (28 días). El selector permite ir directamente a cada semana y las flechas/swipe mantienen el paso diario dentro del rango. Botones de acción sin borde, con foco de teclado visible.

Se retira el límite futuro de 28 días. El selector muestra una ventana móvil de cuatro semanas alrededor de la semana seleccionada y permite seguir avanzando. Se conserva mañana como inicio mínimo. Abrir agenda en hoy usa 24 px laterales.

Botón Mañana antes del icono de calendario de Próximas reservas. Restablece el día seleccionado y la ventana de semanas a mañana, mediante el mismo flujo de carga y animación.

Radio de 20 px en tarjetas del inicio, tarjetas de reservas internas y aviso de demo. El padding anterior se conserva.

Padding exterior de los ítems del bento aumentado a 36 px en escritorio y 24 px en móvil, siguiendo la referencia de espacio interior. Las tarjetas internas de reservas conservan su padding compartido.

Las cuatro tarjetas secundarias del inicio incorporan círculos y arcos suaves mediante fondos CSS, en tonos derivados de cada tarjeta. No añaden elementos interactivos ni alteran el padding; se omiten en contraste forzado.

Ornamentos sustituidos por gradientes radiales de desvanecimiento continuo. Esquinas distintas: pendientes inferior derecha, disponibilidad superior izquierda, facturación inferior izquierda y fichas superior derecha.

La ornamentación usa una silueta circular definida con gradiente vertical que se desvanece hacia abajo, conforme a la referencia ampliada. Posiciones distintas en las cuatro tarjetas, sin interacción ni cambios de contenido.

Botón de disponibilidad anclado al margen inferior de la tarjeta, como la acción de facturación. Ornamentos: pendientes superior izquierda, facturación inferior derecha reflejada horizontalmente, fichas inferior izquierda con reflejo en ambos ejes.

Diámetro de los cuatro círculos degradados ampliado de 240 a 340 px, conservando sus anclajes y orientación.

Montos facturados distribuye monto y píldora de documentos en columna izquierda y aclaración fiscal en derecha. Botón permanece abajo a la izquierda. El contenido se apila cuando la tarjeta es estrecha.

Ornamentos diferenciados: semicírculo en pendientes, elipse inclinada en disponibilidad, cuadrado redondeado girado en facturación y hoja en fichas. Se sitúan hacia los espacios libres inferiores/derechos; pendientes desplaza más la figura cuando tiene personas visibles.

Cada tarjeta secundaria tiene una composición de dos figuras degradadas de su misma familia, con tamaños, rotación y opacidad distintos. Las parejas quedan en los espacios inferiores/derechos, manteniendo el contenido por encima.

La tarjeta Facturación representa el módulo existente: resumen facturado de hoy, conteo de documentos y utilidad de consulta de boletas/facturas, estados e historial. Su acción Abrir facturación enlaza a /app/facturacion y conserva las restricciones del módulo. No se incorporan servicios externos ni se ejecutan emisiones.

Disponibilidad conserva sólo el servicio en la bajada y muestra la fecha local (DD MMM) encima de cada hora. Facturación simplifica su composición con monto principal y píldora «N documentos hoy», una frase de utilidad y acceso al módulo. Pendientes reproduce dos círculos del ejemplo en el borde derecho, con gradientes enfrentados.

### Estructura de Hoy — 14 de diciembre de 2026

Se conserva la paleta, tipografía, tarjetas, botones y ornamentos. Reservas de hoy y Próximas comparten un panel principal con pestañas accesibles y navegación por teclado. El selector de días aparece únicamente en Próximas, con navegación futura sin límite, gestos y la consulta autorizada existente. El pie de Hoy anticipa dos próximas reservas y mantiene Nueva reserva / Ver agenda. Se retira Abrir agenda del encabezado de Hoy; Ver agenda usa ese estilo de botón blanco. El margen y padding superiores del pie son ambos de 20px.

En escritorio, Pendientes y Horarios disponibles se apilan a la derecha del panel. Facturación y Fichas quedan debajo. En móvil se apilan. En Ordenar tarjetas se recuperan los módulos separados para conservar las preferencias guardadas y el arrastre; al terminar se recompone la estructura. No se modifican contratos, permisos ni datos de las reservas.

Validación local: Astro check sin errores, warnings ni hints; build correcto. Pruebas de demo en 1440, 992 y 390 px y de sesión simulada con 41 reservas, navegación de fechas, gestos, paginación, orden guardado y formularios existentes. Inspección visual de ambas pestañas y móvil. Sin emisiones, mensajes, despliegue ni cambios de datos reales.

Disponibilidad muestra todas las horas recibidas para la fecha seleccionada, en tres columnas, sin paginarlas por grupos de tres. Las flechas cambian de día mediante la herramienta autorizada getAvailability y conservan servicio, profesional y sucursal. La demo genera sólo datos ficticios por día. La navegación no permite volver antes del día actual. Se muestran estados de consulta, error con reintento y fecha sin cupos; un cambio de selección del formulario descarta la vista anterior. Las pruebas cubren varias filas, filas incompletas, avance y retroceso diario, error y reintento, día vacío y conservación de parámetros. No se modifican reglas ni APIs de disponibilidad.

La navegación diaria de Disponibilidad conserva el DOM de la grilla, tarjeta, lista y flechas. Durante la consulta mantiene visibles las horas anteriores, atenuadas y deshabilitadas; al recibir el resultado hace una salida de 110 ms, ajusta suavemente la altura y anima las horas nuevas durante 320 ms, escalonadas por 30 ms (retraso máximo 330 ms). Conserva el foco en la flecha usada. Con movimiento reducido no hay animaciones. Las pruebas de demo verifican la continuidad de los nodos, los retrasos y el modo reducido en 1440, 992 y 390 px; el fixture con sesión comprueba además una respuesta lenta sin vaciar las horas, error/reintento y día sin cupos. Astro check y build correctos.

Ver agenda se ubica una sola vez en el encabezado del panel de reservas, a la derecha de las pestañas Hoy / Próximas y visible en ambas vistas. Conserva su estilo blanco y enlace existente; se retira de los pies del panel.

En Próximas, Nueva reserva y las flechas se anclan al borde inferior interior del panel, respetando su padding también en días vacíos. Ambos títulos parten a la misma altura al cambiar de pestaña. La fecha seleccionada aparece junto a Próximas reservas en una píldora (p. ej. «15 dic 26»), conservando la fecha completa como etiqueta accesible. Se elimina el ícono del encabezado y el botón de retorno se llama Restablecer (vuelve a mañana). Check/build y ambas E2E correctos; verificación geométrica adicional en 1080, 390 y 320 px para títulos, margen inferior y ausencia de desbordamiento.

Hoy / Próximas cambia las vistas ya montadas, sin reconstruir la grilla ni las tarjetas laterales: salida de 110ms, entrada de 320ms y transición de altura/fondo. Respeta movimiento reducido y cancela transiciones anteriores si se cambia rápido de pestaña. Los días no seleccionados usan hover/foco lavanda sólido #e1dcf2. Las reservas de ambas vistas incluyen el avatar de iniciales compartido con las tarjetas existentes y padding vertical de 10px (antes 14px); las filas de escritorio son de 76px. En móvil, estado y texto se redistribuyen para evitar superposiciones.

Validación de este ajuste: Astro check/build correctos, demo E2E en 1440/992/390px y sesión simulada con 41 reservas correctas. Se verifican identidad de nodos durante la transición, avatar/iniciales, padding, hover y accesibilidad de teclado. Revisión adicional en 1100/390/320px sin superposición ni desbordamiento, con movimiento reducido y cambios rápidos de pestaña.

Personalizar conserva el panel combinado Hoy/Próximas, las tarjetas y las dimensiones de la vista normal. Añade asas de arrastre sin separar las reservas ni reemplazar los controles actuales. El panel se ordena como una unidad; las preferencias conservan los identificadores appointments/upcoming y agrupan órdenes antiguos. La distribución utiliza el mismo orden guardado dentro y fuera de la edición, también tras recargar. El indicador de destino queda dentro del borde y los ornamentos se recortan igual que en la vista normal.

El Asistente tiene ancho de 70% del contenedor en escritorio, centrado (100% en móvil), con bienvenida centrada. Sus sugerencias son píldoras blancas de 44px, como Conversaciones, sin ornamentos. Se elimina la nota estática inferior de confirmación; no se altera la revisión ni la confirmación real de operaciones. Validación: check/build y ambas E2E correctas; prueba adicional en 1100/390/320px de filas sin superposición, ancho, centrado, altura de píldoras y ausencia de ornamentos o desbordamiento.


## Colores de reservas de Hoy · 2026-12-14
Se eliminan los fondos blanco y hover exclusivos de appointments. Hoy hereda la misma secuencia lila, verde y durazno y el mismo hover que Próximas. Incluye la primera y cuarta reserva señaladas. Sin cambios de reservas, estados o controles.
Validación en Chrome local a 1100 × 919 px, demo sin datos reales. Las cuatro reservas de Hoy y las cuatro de Próximas devolvieron la misma secuencia RGB 237/233/247, 231/241/233, 255/235/220 y 237/233/247.


## Coherencia visual de Agenda con Hoy · 2026-12-14
Calendario agrupado en superficie amarilla, controles blancos en píldoras, tarjetas de 24 px y escala de texto alineada a Hoy. Reservas con colores lila, verde y durazno compartidos. Paneles de próxima atención, resumen, pendientes y disponibilidad usan los tokens existentes. Se conservan todos los IDs, controles, permisos y estados. Solo se añade un contenedor visual y estilos limitados a pane-agenda.
Validación final. Chrome local a 1100, 768 y 375 px comprobó fuente Geist, superficies, radios de 24 px y contraste del panel durazno, sin desbordamientos ni errores de página. Navegación de fecha y cambios Día/Semana operativos en los tres tamaños. Pasaron cinco pruebas de modelo de agenda y navegación. Revisión visual de captura completa de escritorio. Pruebas en demo de solo lectura, sin pacientes reales ni escrituras de reservas.


## Personalización coherente con Hoy · 2026-12-14
Se reemplaza la distribución fija por una distribución que respeta el orden guardado en ambos modos. Validación: demo E2E a 1440/992/390 px compara posiciones y dimensiones antes y después de Personalizar, comprueba arrastre en escritorio, ordenación por teclado en móvil y persistencia al guardar/recargar. Astro check/build sin errores; sesión autenticada simulada con 41 reservas y navegación del workspace correcta. Sin operaciones reales de reservas ni fiscalidad.


## Encabezado y sugerencias de Hoy · 2026-12-14
Se eliminan el título «Resumen de hoy» y el texto de resumen dinámico debajo de la fecha, incluyendo sus actualizaciones de cliente. La fecha y los controles de agenda/ordenación se conservan con alineación centrada. Sugerencias usa el mismo azul claro del aviso de demo, manteniendo su contenido y botón oscuro.
Validación: Astro check (141 archivos) y build correctos; ambas E2E (demo y sesión simulada) pasan. Revisión visual a 1100 y 390 px: fecha visible, textos eliminados, fondo RGB 236/245/252, sin desbordamiento ni errores de página.


## Unslop · 2026-12-15
Pasada de pulido solicitada por el usuario, con respaldo previo de ambas copias y manifiestos SHA-256 en `.buenahora-unslop-backup-20261215-104043` (directorio padre de la copia de desarrollo). Se conservan Geist, paleta y estructura acordadas. Se eliminan ornamentos de Facturación/Fichas, la estrella del Asistente y tracking de metadatos; se ajustan espaciados, etiquetas, cifras tabulares y hover a 160 ms. Las transiciones de datos, preferencias y confirmación real de operaciones se conservan. Check/build y E2E de demo/sesión simulada correctos; revisión de Hoy, Asistente y Agenda a 1100/390/320 px sin desbordamiento ni errores de página. Auditoría, dirección, nueve pasadas, límites y capturas en [UNSLOP-20261215.md](UNSLOP-20261215.md). Skill de Damir Sokolovsky (@heydamir), CC BY 4.0.


## Agenda como Próximas reservas · 2026-12-15
Calendario y Reservas del día se integran en una sola tarjeta azul, con selector Día/Semana arriba, fecha abreviada en píldora junto al título, días compactos de selección oscura, filtros/búsqueda y lista continua. Navegación y Hoy quedan abajo a la izquierda; Nueva reserva abajo a la derecha. Próxima atención pasa al lateral para no separar calendario y lista. Las reservas usan hora/duración fuera de la tarjeta, avatar visible, nombre/servicio y estado; toda la tarjeta abre la reserva mediante el data-booking existente. Se conservan IDs, APIs, estados, permisos y vista semanal.
Validación: Astro check (141 archivos sin errores) y build correctos; demo E2E correcta, sesión simulada con 41 reservas correcta, cinco pruebas de modelo/navegación correctas. Capturas a 1100/768/390/320 px sin desbordamiento. Prueba con datos ficticios a 1100/390/320 px verifica avatar visible de 32 px, texto con ancho útil y estado dentro de la tarjeta. La fixture de Agenda intercepta sólo consultas getAppointments/getProfessionals para probar el contrato nativo sin backend real. Captura de revisión local: /tmp/agenda-panel-cards-review.png.


## Recuperación de acceso local · 2026-12-15
El frontend de desarrollo en 4360 apuntaba a PAYLOAD_URL en 3020, pero el backend estaba detenido. La copia local profile-backend mantenía un enlace a dependencias incompletas de /tmp. Se conserva ese enlace como node_modules.before-login-repair y se reconecta node_modules a la instalación física existente en la copia principal. Se inicia el build local existente con Next start, puerto 3020 y host 127.0.0.1, cargando ../private/backend.env; sin iniciar workers ni ejecutar migraciones. Log: /tmp/bh-login-backend.log. Backend /api/users/me y acceso responden HTTP 200. Comprobación de cuenta sólo lectura: existe, activa, sin bloqueo y cero intentos fallidos. La prueba de conexión con un correo ficticio retorna credentials en vez de unavailable. No se cambia contraseña, permisos ni configuración privada. Falta la prueba de entrada con la contraseña del usuario, que no se solicitó ni se leyó.

Corrección del arranque local: el backend iniciado dentro de una sesión de ejecución volvió a detenerse. Se relanza como proceso independiente (nueva sesión de sistema, stdin nulo, log privado) y se verifica desde una segunda ejecución: proceso adoptado por PID 1, /api/users/me HTTP 200 y formulario de acceso redirige a credentials para correo ficticio. PID en .orbital-local/private/access-backend.pid y log en .orbital-local/private/access-backend.log. No se modifican claves ni cuentas.
