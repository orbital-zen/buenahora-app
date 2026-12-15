# Pixi en Coolify

Pixi usa la API externa de OpenAI desde el servicio Astro. La integración usa fetch nativo de Node y no necesita servicios adicionales ni descargar modelos.

## Variables del servicio Astro

```dotenv
CHATBOT_PROVIDER=openai
CHATBOT_MODEL=gpt-5.4-mini
OPENAI_API_KEY=
```

Agregar la clave como secreto de ejecución en Coolify y volver a desplegar. Compose ya pasa estas variables al contenedor Astro. La clave no debe llevar el prefijo PUBLIC_.

GPT-5.4 mini se configura con razonamiento bajo y un máximo de 2500 tokens de salida por respuesta. El límite de peticiones es de 12 por minuto por usuario o dirección IP, en memoria por instancia.

La conversación vive en memoria de la pestaña. Cada petición incluye hasta 12 mensajes. El envío de contexto del negocio está desactivado por defecto y se activa mediante la casilla del chat.

Las acciones propuestas abren formularios de Orbital para revisar y guardar. El chat comprueba los permisos del usuario antes de abrirlos.

La integración queda pendiente de una prueba real con la clave configurada. Las comprobaciones locales verifican compilación e interfaz.

Documentación del modelo https://developers.openai.com/api/docs/models/gpt-5.4-mini


## Comandos locales

- `@nota crear Plan de diciembre` abre un formulario con el título indicado.
- `@tarea modificar Revisar stock` muestra las coincidencias para elegir la tarea.
- `@espacio eliminar Campaña` permite elegir un espacio y confirmar su envío a la papelera.

Los comandos funcionan localmente. La modificación usa los editores existentes. Las coincidencias muestran si pertenecen al equipo o al área privada. Cada acción vuelve a comprobar permisos y disponibilidad del elemento al ejecutarse. El envío a papelera requiere confirmación y usa la recuperación habitual de Orbital.


## Recordatorios personales de Órbita

El servicio `personal-reminders` de `compose.yaml` comprueba los recordatorios cada 15 segundos y crea avisos persistentes para su dueño, incluso si el navegador está cerrado. Debe desplegarse junto con Payload y compartir DATABASE_URL, PAYLOAD_SECRET e INTEGRATIONS_SECRET. No envía correos ni mensajes externos. Las claves únicas impiden avisos duplicados; al descartar un aviso se conserva su clave como registro de entrega. Los recordatorios están dentro del documento privado focus del usuario y se validan en el servidor.

En la demo los recordatorios se guardan en el navegador, se comprueban mientras Orbital está abierto y se recuperan al volver. Los avisos del sistema requieren activación explícita en el botón del asistente y que la aplicación esté abierta; no son Web Push. El centro de notificaciones no necesita ese permiso. Las fechas se introducen con la zona horaria del dispositivo y se almacenan en UTC. Reprogramar genera una nueva clave de entrega; completar o eliminar cancela futuras entregas.

Accesos: Eventos y @evento, Recordatorios, Mi día y Pendientes. Ejemplo: «recuérdame revisar propuesta en 30 minutos», seguido de la revisión y guardado del formulario.


Los comandos de recordatorio admiten «crear @recordatorio Ajustes del negocio a las 10am de mañana, notifica a @carlos y a mi». Se prepara una revisión con título, fecha en la zona del dispositivo y destinatarios. Los nombres se resuelven en el directorio del negocio; las menciones ausentes o ambiguas requieren selección explícita. El servidor verifica los destinatarios al guardar y al entregar, y genera una notificación en la campana por destinatario (sin correo electrónico). Las claves de entrega incluyen el destinatario para evitar duplicados.


Órbita puede mantener un recordatorio pendiente durante la conversación: pregunta qué recordar, cuándo y a quién notificar si falta información. Un día sin hora no genera una hora por defecto. Puedes responder en varios mensajes, cancelar o completar un formulario. Las sugerencias al escribir `@` más parte de un nombre muestran únicamente personas activas del negocio; `@` sola y los comandos de entidades no abren un menú de comandos. Elegir una persona enlaza la mención a su ID; la validación del servidor sigue comprobando su organización y acceso.
