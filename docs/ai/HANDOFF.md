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


## Ajustes de Asistente y tarjetas · 2026-12-15
En la nueva copia 01-saas/buenahora-app se retira el desplegable Modo guiado y su actualización de visibilidad; el funcionamiento determinista sigue activo. El compositor queda sin margin-bottom ni padding-bottom. Facturación usa #e8dfff y su contador pasa junto al título con fondo blanco sólido y padding lateral de 20 px. Sugerencias reduce el padding vertical a 20 px. No se alteran datos ni permisos.
Validación de estos ajustes: Astro check, 141 archivos sin errores, avisos ni hints. Chrome local a 1017/390/320 px verifica ausencia del aviso, margin/padding inferior del dock en 0, fondo #e8dfff, contador en encabezado con blanco opaco y padding lateral 20 px, Sugerencias con padding vertical 20 px. Sin desbordamiento ni errores de página; capturas revisadas de Facturación y Asistente.

Ajuste posterior solicitado: las transiciones de hover del workspace y el contenido de las tarjetas de reservas duran 450 ms; se conserva la curva existente y la excepción de movimiento reducido.

Facturación cambia por solicitud del usuario a fondo #4e3d78 y textos blancos, incluyendo contador y metadatos. El contador y el icono usan una superficie sólida #68568f. Abrir facturación usa fondo blanco y texto negro, con hover de 450 ms conservado.

Ajuste posterior de Facturación: se restaura la paleta previa (#e8dfff, texto oscuro, contador blanco y botón negro), se titula «Facturación de hoy», se elimina la línea redundante «Facturado hoy» y se abrevia el contador como «doc.»/«docs. hoy». La etiqueta Datos de ejemplo se conserva cuando corresponde a la vista de ejemplos.


## Scroll continuo y altura de reservas · 2026-12-15
Hoy y Próximas comparten el fondo amarillo. Las listas dejan de bloquear la propagación de scroll: se eliminan data-lenis-prevent y overscroll contain, y se utiliza el scroll anidado suave de Lenis en lugar del interceptor wheel propio. La cantidad de filas completas se calcula entre 1 y 8 según la altura de ventana, descontando cabecera, controles y pie. Se recalcula al cambiar de pestaña, contenido o tamaño sin depender del margen automático del pie. Los controles de página de Hoy actualizan su rango según la cantidad visible.
Validación: Astro check correcto (141 archivos, sin errores/avisos/hints); demo E2E correcta en 1440/992/390 px, con navegación, disponibilidad, animaciones y personalización persistente. Prueba de listas con filas ficticias a 1017 y 390 px y alturas 600/919/1200 px comprueba que crece la cantidad visible y vuelve al mismo valor al recuperar la altura. Scroll hacia abajo al final de ambas listas continúa en la página; comprobado también con movimiento reducido. Sin errores de página ni desbordamiento horizontal.


## Fechas y horarios en el modal de reservas · 2026-12-16
Se añade un selector de días con el diseño compartido de Próximas: día seleccionado oscuro, fechas completas accesibles y cantidad visible adaptable al ancho. Swipe horizontal, trackpad y flechas avanzan por grupos de exactamente esa cantidad; se conserva el calendario nativo para elegir fechas lejanas y se impiden fechas anteriores al día actual del negocio. El gesto vertical sigue permitiendo scroll. Las respuestas de disponibilidad antiguas se descartan al cambiar servicio o fecha, y se vacían los horarios anteriores.
Sólo los botones del resultado adoptan el diseño de Horarios disponibles: tres columnas, fecha y hora, radios de 12 px y hover compartido de 450 ms. Se conservan los metadatos y atributos necesarios para continuar la reserva, sin cambiar las APIs ni realizar escrituras reales.
Validación: Astro check (142 archivos sin errores/avisos/hints), build y E2E de sesión simulada correctos. La prueba cubre grupos de fechas y arrastre a 1017/390/320 px, incluyendo eventos táctiles de Chrome a 390 px, selección, consulta, formato de botones y limpieza de resultados al cambiar de fecha. Capturas de escritorio y móvil revisadas sin desbordamientos. También se conserva la verificación anterior de scroll continuo y filas adaptables de Hoy/Próximas.


## Disponibilidad según duración del servicio · 2026-12-16
Se sustituye la oferta cada 15 minutos por una separación mínima igual a la duración elegida del servicio (mínimo 30 minutos). Una función pura compartida conserva sólo inicios realmente disponibles, ordena sin mutar el origen y respeta los huecos por reservas, descansos o márgenes. El backend calcula oferta y ocupación con la misma regla; una precisión interna basada en el máximo común divisor permite duraciones personalizadas como 70 minutos sin redondearlas a 75. La validación existente de conflictos, capacidad, permisos y reservas históricas permanece activa. Crear o editar un servicio y sus duraciones alternativas exige al menos 30 minutos; no cambia el tiempo adicional de los extras ni el plazo para pagar.
Hoy y los resultados del Asistente/modal aplican también esta regla a respuestas de un backend anterior, por lo que la vista local ya deja de mostrar una cadencia de 15 minutos sin modificar el proceso de backend de la copia anterior. No se migran datos ni se modifica esa otra carpeta. El API actualizado está en esta copia y requiere su siguiente arranque/build de backend para aplicarse a clientes públicos/avanzados que consultan directamente el motor.
Validación: 16 pruebas del dominio de reservas y 45 del workspace correctas; Astro check (143 archivos sin errores/avisos/hints), build y E2E de sesión simulada correctos. Se prueban 30/45/60/75/90/120 minutos, personalizado de 70, huecos ocupados, datos inválidos y ausencia de mutaciones. El navegador recibe una cuadrícula antigua de 15 minutos para un servicio de 45 y verifica la separación resultante en el modal a 1017/390/320 px.

## Selector por teclado y gestión como Hoy · 2026-12-16
El modal deja de mostrar el rango de fechas y el calendario nativo; el día seleccionado se conserva en un campo oculto enviado por el formulario. El primer servicio queda seleccionado, con mensaje explícito cuando no hay servicios. El selector de días tiene un único punto de entrada por Tab y conserva el foco al seleccionar. Izquierda/derecha cambian un día y cruzan los grupos; arriba/abajo y PageUp/PageDown avanzan por la cantidad visible; Home/End eligen los extremos del grupo. Se conservan swipe, trackpad, botones y límite del día inicial.
La gestión /app/agendamiento/gestion sustituye la tabla por una tarjeta amarilla como Hoy, con fechas/horas a la izquierda, avatares y reservas lila/verde/durazno. Se reutilizan iniciales, estilos de tarjetas y estados. Encabezado, controles y botones usan la tipografía y paleta del inicio. Se conservan búsqueda, fecha, paginación, importes, pagos, datos de contacto, permisos y apertura del detalle mediante data-booking-manage. La presentación móvil permite saltos de línea sin desplazamiento horizontal.
Validación: Astro check (143 archivos, sin errores/avisos/hints), build y E2E de sesión simulada correctos. La prueba verifica servicio inicial, campo oculto, ausencia del rango, flechas cruzando los grupos con foco conservado, swipe, consultas, tarjetas de gestión, búsqueda, filtro por fecha y apertura del detalle. Capturas revisadas a 1017/390/320 px sin desbordamientos. No se envían guardados ni se modifican datos reales. Sólo cambios locales en buenahora-app.

## Consulta automática, enlace público y reservas por día · 2026-12-16
Disponibilidad consulta al abrir el modal y al cambiar servicio o fecha, con indicador de carga y descarte de respuestas anteriores. Se conserva un botón «Actualizar horarios» para reintentar. El slug se actualiza en el formulario al escribir el nombre, sin tildes, espacios ni símbolos, y con límite de 80 caracteres. La dirección guardada y la publicación sólo cambian al guardar explícitamente.
Facturación vuelve a incorporarse si falta en la distribución guardada y está autorizada. Para owner/admin con módulo no habilitado, la tarjeta permanece visible con explicación y botón desactivado; no consulta APIs adicionales ni inventa cifras o amplía permisos. El origen del ocultamiento era el filtro por módulos disponibles/distribución, no una eliminación del motor fiscal.
Gestión se conserva para búsqueda, historial, importes y acciones avanzadas. Agenda añade el acceso «Todas las reservas» en el encabezado. Las reservas se agrupan por fecha del negocio (zona horaria configurada), con días recientes primero y horas ascendentes dentro de cada día, manteniendo filtros, paginación y detalle. La demo amplía Próximas a 28 días con ocho reservas por día e IDs únicos, sin escribir ni mezclar simulaciones en la agenda autenticada. Al reconstruir el inicio se conservan las filas visibles calculadas para evitar saltos de tamaño en Personalizar con listas más largas.
Validación: Astro check de 143 archivos y build correctos. E2E de sesión simulada verifica consulta inicial, cambios de servicio y fecha sin submit, separaciones por duración, tarjeta fiscal bloqueada sin módulo, agrupación en dos fechas, filtros, detalle y slug con tildes/símbolos. La demo comprueba ocho reservas por día, navegación a la cuarta semana, estado vacío fuera del rango y estabilidad de Personalizar a 1440/992/390 px. Sin guardados, publicaciones ni reservas reales.

## Agenda simplificada al día seleccionado · 2026-12-16
Por nueva instrucción se retiran de Agenda ambos accesos a Todas las reservas/gestión avanzada y el selector Día/Semana. La tira semanal sólo elige fechas; lista, fecha abreviada, indicadores y próxima atención consultan el día seleccionado. Anterior/siguiente avanzan un día. Se elimina el render de siete columnas y sus estilos. Los enlaces antiguos con vista=semana conservan fecha y se normalizan a vista diaria; los contratos y la ruta de gestión existentes siguen compatibles, sin alterar reservas ni permisos.
Validación: Astro check (143 archivos, sin errores/avisos/hints), build y E2E de sesión simulada correctos. La prueba abre un enlace semanal antiguo, comprueba su normalización, ausencia de controles semanales y enlaces de gestión en Agenda, cambia de fecha y compara los IDs visibles con las reservas del día según America/Santiago. Se conservan filtros, detalle y consulta automática; comprobaciones de tarjetas y desbordamiento a 1100/390/320 px. Sin escrituras reales.

## Reserva por pasos en el modal y gestos de Agenda · 2026-12-16
Nueva reserva usa Horario → Datos → Confirmar con indicador lateral en escritorio y horizontal en móvil, paleta del inicio y estado final dentro del diálogo. Se conserva el formulario de horarios al volver y los datos de la persona al corregir. La revisión usa el snapshot del servidor, incluido importe; Confirmar reserva ejecuta su ID mediante el API existente. Se reutiliza la preparación persistida del servidor sin abrir ni navegar al Asistente ni llamar a un proveedor de IA. Volver descarta el snapshot anterior; cerrar descarta una preparación pendiente cuando no hay ejecución en curso. Botones bloqueados durante las solicitudes y confirmación idempotente existente. Los errores permanecen en el mismo paso. Tras éxito se actualizan Hoy/Agenda y se puede cerrar o abrir la fecha en Agenda.
El nuevo módulo day-navigation.ts comparte swipe y trackpad horizontal entre Agenda y Próximas. Agenda añade izquierda/derecha en la tarjeta, conserva el foco del día al reconstruir la tira y respeta los campos de texto/fecha, modificadores y desplazamiento vertical. Un swipe cambia un día y suprime el clic accidental posterior.
Validación: Astro check de 145 archivos sin errores/avisos/hints, build y 45 pruebas unitarias correctos. E2E de sesión simulada verifica teclado, foco y swipe táctil de Agenda; flujo por pasos a 1017/390/320 px; error al preparar y al confirmar; datos conservados al volver; éxito en el mismo modal sin cambio de pestaña; doble clic sin envío duplicado. Las solicitudes de preparación/confirmación se interceptan en la fixture y no crean reservas reales. Demo E2E a 1440/992/390 px correcta, incluido swipe compartido de Próximas. Se revisan capturas de horario, datos, revisión y éxito. La prueba de animación registra su invocación de 450 ms para no depender de que un fotograma siga activo bajo carga.

## Modal de reserva más compacto · 2026-12-16
El ancho máximo baja de 920 a 660 px y los tres pasos se muestran en horizontal en todos los tamaños. Se retira el botón Actualizar horarios del DOM y su dependencia en el estado de carga; se conserva la consulta automática al abrir/cambiar servicio o fecha y el envío por teclado del formulario. El selector añade un contenedor con degradados laterales: derecho permanente y izquierdo cuando hay fechas anteriores. Las flechas son círculos de 36 × 36 px superpuestos sobre el extremo derecho de la tira, una debajo de otra. El cálculo de días visibles descuenta el padding que reserva el espacio del control, conservando swipe, teclado y avance por grupos exactos.
Los horarios usan columnas automáticas de al menos 88 px: seis en escritorio, tres a 390 px y dos a 320 px. Se conservan revisión, datos al volver, confirmación idempotente y gestión de errores. Validación: Astro check de 145 archivos sin errores/avisos/hints, build y E2E completa correctos. La prueba verifica ancho máximo, alineación horizontal de los pasos, ausencia de submit manual, círculos y posición de flechas, degradado y número de columnas, además del flujo completo de reserva simulado. Capturas revisadas de horario, datos y confirmación a 1017/390/320 px, sin desbordamiento. Sin reservas reales.

## Pasos laterales y altura estable · 2026-12-16
Por nueva instrucción, los pasos vuelven a la disposición vertical en escritorio; se conserva la horizontal en móvil y el ancho máximo de 660 px. El diálogo mantiene una altura de 720 px limitada por el alto disponible de la ventana, con cabecera e indicador estables y scroll dentro del contenido. Cambiar de etapa no redimensiona ni recentra el modal. El contenido entra mediante opacidad y desplazamiento de 6 px durante 300 ms, cancelando la transición anterior al avanzar o volver; movimiento reducido omite la animación. Los horarios conservan cinco columnas en escritorio y tres/dos en móvil.
Validación: Astro check de 145 archivos sin errores/avisos/hints, build y E2E completa correctos. Se compara altura y posición del diálogo entre horario, datos, revisión, vuelta atrás y éxito con tolerancia inferior a 1 px, se registra la transición de 300 ms y se comprueba que movimiento reducido no crea otra animación. Se mantienen pruebas de foco, swipe, errores, datos conservados y confirmación sin duplicados. Capturas revisadas a 1017/390/320 px; los botones de etapas largas siguen accesibles mediante scroll interno. Sin reservas reales.


## Pacientes, profesión y catálogo en modules/ · 2026-12-16
Se retoman los cambios pendientes del resumen: «Nombre» sustituye a «Persona», todas las etiquetas del resumen de confirmación tienen peso 650 y el profesional muestra una píldora con su profesión. Perfil incorpora un selector con una única opción habilitada, «Psicólogo(a)», reutilizando el valor histórico `professional` de `jobTitle`; los valores anteriores se conservan hasta guardar una selección explícita. El guardado actualiza la profesión en la sesión de UI. Facturación se muestra solo cuando el resumen autorizado la incluye; se retiran las tarjetas de Fichas deshabilitadas y su botón conserva opacidad .45.

Por instrucción del usuario, el catálogo canónico vive en `modules/registry.ts` y las definiciones en `modules/billing-cl/`, `modules/reservations/` y `modules/patients/`. Los adaptadores web y API existentes conservan sus rutas por compatibilidad, sin trasladar tablas ni datos fiscales. Administración muestra «Facturación» y el nuevo módulo «Pacientes». Pacientes reutiliza el directorio de contacto existente en `/app/pacientes`; no incorpora fichas clínicas. Requiere Agendamiento. Activar Pacientes sin Agendamiento o desactivar Agendamiento mientras Pacientes siga activo produce 409 dentro de la transacción por negocio. El servidor verifica módulos, empresa y rol administrativo para leer/editar el directorio; la ruta antigua de clientes también respeta la activación. No se activan módulos de negocios automáticamente.

Validación: Astro check de 149 archivos sin errores, warnings ni hints; build web; TypeScript y build de backend correctos; 47 pruebas unitarias web; 2 pruebas nuevas de autorización/dependencia; E2E de sesión simulada y demo a 1440/992/390 correctas. La E2E comprueba Nombre, píldora, negrita, selector y guardado, ausencia de módulos deshabilitados, Facturación habilitada y acceso/editor de Pacientes. No se guardan pacientes ni reservas reales. Suite backend general: 52/53 correctas antes de añadir las 2 pruebas nuevas; el único fallo es el fixture fiscal preexistente `modules/billing-cl/tests/fixtures.php` ausente, no una emisión fiscal. No se ejecutan pruebas contra una base real ni migraciones.

Backend local nuevo compilado desde este checkout con dependencias de su lockfile y servido directamente con Next en `127.0.0.1:3021`, sin trabajadores. `.env.local` de este checkout apunta a ese puerto. GET `/api/users/me` devuelve 200. Se conserva el proceso anterior y no se modifica Orbital. El navegador conectado no está disponible en esta conversación; la verificación visual/interactiva se hace con las E2E locales. Sin commits, push ni despliegues.


## Auditoría de estructura completa · 2026-12-16
Se contrastan los 81 movimientos originales: destinos presentes y fuentes reemplazadas ausentes. El verificador repetible `npm run check:structure` revisa 222 archivos, 403 imports locales y 558 referencias en ambas imágenes. Se corrige Docker para copiar las definiciones y entradas de modules/; se añaden OpenSSL/CA a PHP al detectar openssl.cnf ausente dentro de Linux. Se recupera el fixture fiscal sintético de respaldo y se corrigen el default del auditor de paridad y referencias documentales retiradas. La prueba fiscal de DB corrige su ruta a migraciones y prepara concesiones; la prueba de reservas se adapta a los horarios por duración y al módulo opcional Pacientes, manteniendo cuotas, concurrencia y liberación real de horarios. No se editan migraciones ni contratos.
Validación: Astro 151 archivos limpio; tipos web/backend/extensión correctos; 47 unitarias web, 55 backend, 1 proveedor, 3 integraciones PostgreSQL y 9 comprobaciones fiscales DB aprobadas; E2E de sesión, reserva pública y demo correctas. Ambas imágenes compilan; el registro y motor fiscal funcionan sin red dentro de Payload y las rutas de la imagen Astro responden 200/410 según corresponda. Compose y diff-check correctos. El fallo fiscal anterior queda resuelto. Bases desechables _test en contenedor independiente retirado; negocio real y Orbital intactos. Informe: docs/quality/STRUCTURE-AUDIT-20261216.md. Sin commit, push ni despliegue.

Cierre de auditoría: 55/55 unitarias backend repetidas dentro de la imagen Linux con red deshabilitada y SAAS_PUBLIC_URL HTTPS ficticia. 47 enlaces documentales operativos válidos. Auditoría y diff-check finales sin errores; informe completo enlazado desde docs/README.md.

## Commits locales autorizados · 2026-12-16
El usuario autoriza guardar el trabajo en buenahora-app. Implementación, regresiones y correcciones de empaquetado: `f8cb4e8` (`feat(workspace): completa reservas por pasos y módulos por negocio`). La documentación y el informe de estructura se guardan en un segundo commit. No se hace push ni se modifica Orbital.


## Fichas vacío y búsqueda administrativa · 2026-12-16
Por aclaración explícita del usuario, Fichas es solo una base vacía: definición y Panel.astro en modules/clinical-records, id clinical-records, sin campos, tablas, API clínica ni migraciones. Se activa/desactiva por negocio en Administración con el mecanismo y auditoría transaccional existentes. El menú, la tarjeta de Hoy y /app/fichas respetan la concesión; ruta bloqueada con 403 para módulo inactivo o rol no administrativo. La demo no muestra el acceso. Ambas imágenes incluyen el módulo.
Administración busca por nombre de negocio o por nombre, apellido y correo de usuarios no eliminados; recorre páginas de coincidencias y deduplica IDs de negocio. El directorio de negocios mantiene su paginación. Se actualiza el texto del buscador.
Backend compilado en copia aislada /private/tmp/buenahora-fichas-… y servido en 3022, sin trabajadores; .env.local del frontend apunta allí y Astro en 4360 se reinicia con esa configuración. No se activa ni desactiva ningún módulo del negocio real. Las pruebas usan fixtures y PostgreSQL temporal _test.
Validación: 48 unitarias web, 56 backend; tipos backend y Astro limpios; estructura 81 movimientos, 409 imports locales y 565 referencias de imágenes sin errores; build web/backend correcto. Integración PostgreSQL confirma búsqueda por tres criterios, activación/desactivación persistida de Fichas y aislamiento entre negocios, además de reservas concurrentes. Commit/push autorizados en esta solicitud; resultados finales de E2E y GitHub se registran al cierre.

Cierre: E2E de sesión confirma los botones de Administración, abrir pantalla vacía, denegar rol member/inactivo con 403, ocultar tarjeta tras desactivar y búsqueda por nombre/correo/negocio. Demo E2E correcta en 1440/992/390 px. Astro en 4360 y backend nuevo 3022 devuelven 200; se retiró PostgreSQL temporal. Sin activaciones del negocio real. Se crean commit y push por autorización del usuario y se comprueba el SHA remoto/checks.

## CI automático · 2026-12-16
Usuario solicita checks en cada push de buenahora-app. Se añade .github/workflows/ci.yml para push, pull_request y workflow_dispatch con permisos contents:read. Cuatro jobs: web (unitarias, estructura, tipos, proveedor y build), API (PHP sintético, unitarias, tipos y build), PostgreSQL temporal (migraciones solo _test, aislamiento/concurrencia/módulos y libro fiscal con transportes simulados), navegador Chrome (fixtures de Administración y reserva pública/demo). Sin secrets ni despliegue. Se publica para ejecutar y revisar la primera corrida real en GitHub.

## Familia visual de Agendamiento · 2026-12-16
Administración agrupa la tarjeta Agendamiento con Pacientes y Fichas en un contenedor identificado «Agendamiento y sus módulos». Los dos módulos aparecen anidados bajo «Módulos de Agendamiento», con texto que aclara su activación separada. Facturación queda fuera del grupo. No se mueven carpetas ni archivos de módulos, ni se cambian concesiones, dependencias o APIs; es una organización visual. Se conservan los botones independientes, estados y auditoría de cambios.
Validación de la agrupación: Astro check 153 archivos sin errores/avisos/hints; build y E2E de sesión completos correctos. Se verifican tres módulos en el grupo, Facturación fuera, controles independientes y ausencia de desbordamiento a 1087/390 px; capturas revisadas. Cambios locales, sin mover carpetas ni hacer commit/push en esta solicitud.

## Modal según referencia y encabezado simplificado · 2026-12-16
Se retira «Abrir agenda» del encabezado de Hoy y el botón pasa a «Ordenar»; la navegación a Agenda dentro de las tarjetas permanece. Modal blanco con ancho máximo 860px, altura estable 660px limitada al viewport, rail azul, progreso en píldora, indicador azul y recorte del paso activo, cierre circular azul sobre la esquina y acciones separadas debajo del contenido. Se mantienen contenido, datos, errores, foco, vuelta atrás, actualización automática y confirmación existente. Por corrección posterior del usuario, pasos 1 y 2 tienen fondo transparente y padding cero; solo Confirmar mantiene panel amarillo con padding. Se adapta a móvil con pasos horizontales y scroll interno. El submit de Datos queda fuera del panel asociado explícitamente al formulario mediante form=booking-form.
Validación del modal: Astro check de 153 archivos sin errores/avisos/hints, build correcto, demo E2E a 1440/992/390 y sesión E2E completa correctas. Se comprueban fondo/padding por etapa, botón de cierre dentro del viewport, footer fuera del panel, altura/posición estable, transición y movimiento reducido; contenido/revisión/confirmación idempotente conservados. Capturas revisadas de Horario, Datos y Confirmar en escritorio/móvil. Se corrige en la fixture una espera ambigua de texto Activar que también coincidía con Desactivar, usando coincidencias exactas. Sin reservas reales, commit ni push.

## Altura adaptable del modal · 2026-12-16
Por nueva instrucción, se reemplaza la altura fija por medición del contenido del paso, navegación, cabecera y acciones. ResizeObserver y RAF recalculan al cambiar de etapa, cargar horarios, mostrar errores y redimensionar. La altura se limita al viewport con scroll interno; crecimiento y reducción interpolan en 450ms mientras la entrada de cada etapa conserva opacidad/desplazamiento de 300ms. Movimiento reducido omite ambas animaciones. Se desconectan observadores/listeners y se limpia la altura inline al cerrar. Pasos 1/2 siguen sin fondo/padding y Confirmar mantiene el panel amarillo. E2E verifica alturas diferentes, crecimiento, reducción, límite al viewport, animación y flujo de reserva completo sin operaciones reales.

## Apertura estable, cinco días y próximos cobros · 2026-12-16
Se prepara el catálogo y la primera disponibilidad antes de mostrar el modal; se mide inicialmente sin visibilidad y solo se habilita la transición de altura después de establecer esa geometría. Esto evita presentar el modal de carga pequeño y su crecimiento inicial. Se impiden aperturas duplicadas mientras carga. Se conserva la altura adaptable y la animación entre pasos. Ancho máximo 760px, navegación lateral 168px, selector con un máximo de cinco días (menos en pantallas estrechas), flechas circulares juntas debajo de las fechas y servicio con padding reservado para una flecha propia. El cierre usa SVG centrado. Hoy↔Asistente anima la entrada horizontal, cancela la animación anterior y respeta movimiento reducido. Se retira únicamente el icono interior del error de Facturación y el subtítulo redundante de Fichas, conservando títulos, mensajes y accesos.

Regla comercial confirmada por el usuario: el valor del nuevo plan corresponde a la próxima fecha de pago del negocio, manteniendo el período ya pagado. Administración lo explica al editar y consultar la suscripción. El registro existente guarda plan/estado/fecha manualmente; no hay catálogo de precios ni motor de cobros y esta tarea no añade cargos, prorrateos ni automatizaciones. Al integrar el cobro deberá usar el plan guardado en la próxima renovación, sin recalcular el período pagado. La asociación de módulos por plan sigue pendiente de definición; se mantienen sus controles independientes y sus carpetas originales.

Validación: Astro check de 153 archivos sin errores/avisos/hints, build web correcto y E2E de sesión completo correcto. La prueba observa los primeros frames visibles (altura ya medida, sin carga intermedia), cinco días en escritorio, flechas debajo de la tira, centrado del SVG, padding del selector, crecimiento/reducción por etapas, swipe Hoy↔Asistente y movimiento reducido. Confirma también el error de Facturación sin icono interior y con sus textos intactos, Fichas sin subtítulo y activación/acceso por negocio conservados. Revisadas capturas de escritorio y móvil. Se usaron fixtures; sin cobros, reservas reales, commit ni push.

## Disponibilidad, tarjetas y navegación de Hoy · 2026-12-16

Nueva reserva mantiene la consulta de fecha y servicio dentro del modal. Cambiar fecha conserva la capacidad de actualizar la tarjeta de horarios. Las flechas de la lista de Hoy pasan al pie izquierdo, junto al botón Nueva reserva que se alinea con Cambiar fecha en escritorio. Las flechas de Pendientes se centran y se elimina el rango visible, conservando el total en la cabecera.

Pendientes conserva las reservas cargadas durante la actualización. Si falla una fuente, el aviso identifica Reservas o Facturación. Un negocio con Facturación concedida puede leer su historial y resumen fiscal sin una instalación ni conexión de tienda, con el filtro por negocio y el permiso administrativo existentes. Las tarjetas de Facturación y Fichas comparten el pie con texto y botón de acceso.

Se agregaron 64 reservas ficticias en la base local mediante el sembrador existente, que ahora cubre los días de atención de las próximas tres semanas. La web local en 4360 apunta al backend corregido en 3023. La consulta de resumen local devolvió ambas fuentes listas, cuatro pendientes y un libro fiscal vacío. La prueba fiscal en PostgreSQL desechable verificó diez casos, incluyendo el negocio habilitado sin instalación y el control de acceso.

Las tarjetas de Hoy usan «Ver facturación» y «Ver fichas». El borde derecho del botón de Facturación se alinea con el icono de la cabecera dentro del mismo pie. Pendientes muestra dos reservas por página, con el estado en la esquina superior derecha de cada tarjeta.

El paginador de Pendientes queda al pie de la tarjeta, alineado con el borde derecho de las reservas, incluso al quedar espacio libre debajo de la lista.

El pie de Pendientes muestra el avance a la izquierda, con el formato «2 de 4 personas», y las flechas a la derecha. Al cambiar de página, las tarjetas entran con un desplazamiento corto y un fundido de 280 ms. La altura también se anima si cambia y se respeta la preferencia de movimiento reducido.

El avatar de cada reserva pendiente queda a la izquierda, con el nombre y la hora al lado. En escritorio el estado comparte la fila del nombre y pasa arriba si el nombre se cortaría. En la disposición apilada de Hoy, con al menos 480 px de ancho interior, se muestran dos tarjetas por fila. Dentro de ellas se alinean el avatar, el nombre y el estado, y el nombre puede ocupar varias líneas. En los demás casos de tablet y móvil, el estado va debajo de la información y se alinea con el borde izquierdo del avatar. En estas tarjetas se oculta la marca «· prueba» de los nombres ficticios. La paginación toma en cuenta la altura de cada fila y el pie aparece cuando la lista necesita más de una página.

Próximas reservas conserva 20 px de margen por encima y el cálculo de filas de Hoy reserva el espacio de ese pie. La tarjeta de horarios adapta su cuadrícula al ancho disponible, con hasta cuatro columnas y un máximo de tres en móvil. En el detalle de una reserva se quita el relleno de la tarjeta interna, se muestra Reagendar en negro y Cancelar reserva en blanco con borde.

El contenedor interno del detalle de reserva tiene esquinas rectas y el botón Cancelar reserva usa un borde suave. Los datos se organizan en dos columnas a partir de 26 rem de ancho interior y en una columna por debajo.

Cuando se muestran dos tarjetas de Pendientes por fila, la hora queda justo debajo del nombre y el avatar y el estado se centran respecto al bloque de texto. Ordenar queda al borde derecho de la cabecera de Hoy en todos los anchos.

## Flujo de caja pendiente de revisión

El usuario pidió pausar la integración. El [PR #1](https://github.com/orbital-zen/buenahora-app/pull/1) queda abierto contra `main`, con las correcciones adicionales de reintentos y filtros en el commit `063f257`. La copia de trabajo está en `/Users/cristiandinamarca/.codex/worktrees/cash-flow-review/buenahora-app`, rama `codex/cash-flow-review`. Los cambios se publicaron en la rama del PR.

El módulo registra ingresos y egresos por fecha efectiva, calcula el saldo hasta el día local del negocio, reintenta altas sin duplicarlas y pagina y filtra movimientos en el servidor. Pasaron las pruebas locales de tipos, compilación y PostgreSQL desechable. En Chrome se comprobó la paginación y un reintento tras perder la respuesta. La importación desde Agenda depende de contar con un registro confiable de la fecha y el importe efectivos del cobro.

Al retomar, preparar una vista previa separada con datos ficticios para revisar la pantalla y el flujo de registro. La integración queda pendiente de decisión. Si se integra, el despliegue requiere las migraciones `20261218_120000_cash_flow` y `20261218_130000_cash_flow_request_keys`. Revisar checks de GitHub solo si el usuario lo solicita.

Revisión adicional del PR de flujo de caja. Las ediciones y anulaciones recuperan su resultado ante la pérdida de una respuesta, con control de actor, versión y auditoría. Los filtros conservan el período solicitado durante cargas simultáneas, cancelan la consulta anterior y recuperan la última selección válida si ocurre un error. Los totales mensuales se agrupan una sola vez. Pasaron 53 pruebas web, tipos web/backend, Astro sin diagnósticos, compilación, estructura, PostgreSQL desechable con ambas migraciones y Chrome con solicitudes interceptadas. La integración sigue pendiente y los checks de GitHub se revisan solo cuando el usuario lo solicite.

La rama del PR incorpora el main actual y pasó la prueba completa de navegación, Hoy y Agenda. La medición de la prueba de tarjetas espera el reajuste del navegador tras cambiar el viewport para evitar leer estilos de un nodo reemplazado durante el render.
