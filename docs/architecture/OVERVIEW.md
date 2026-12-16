# Arquitectura resultante

Monolito modular con dos procesos web existentes: Astro para la interfaz y Payload/Next para API, autenticación y administración. PostgreSQL y el motor tributario PHP siguen siendo infraestructura compartida. No se añade framework de frontend, paquete compartido, Nx, Turborepo ni microservicio.

| Ubicación | Responsabilidad |
|---|---|
| `src/pages` | Contratos de URL y proxies autenticados; rutas públicas y administración |
| `src/components/shell` | AppShell, navegación, coordinación de pestañas y paneles |
| `src/components/ui` | Iconos, utilidades visuales, HTML escapado y feedback compartido |
| `src/features/today` | Renderizado de widgets del inicio |
| `src/features/assistant` | Renderers controlados, recordatorios, proveedor y streaming del servidor |
| `src/features/appointments` | Agenda, catálogo, servicios, profesionales, calendario y reservas públicas |
| `src/features/billing` | UI fiscal y tablas compartidas con Generative UI |
| `src/features/documents` | Biblioteca, carpetas, miniaturas, PDF y orden personal |
| `src/features/auth`, `settings`, `platform-admin` | Acceso, configuración, perfil, empresa y administración global |
| `src/lib/api`, `permissions`, `integrations`, `storage`, `utils` | Infraestructura compartida sin estado de productividad |
| `services/payload/src/collections` | Configuración de colecciones conservadas |
| `services/payload/src/features` | Negocio de reservas, fiscalidad, asistente, recordatorios, documentos y cuenta |
| `services/payload/src/access`, `lib`, `modules` | Autorización, utilidades y activación de módulos |
| `services/payload/workers` | Retenciones, notificaciones, recordatorios y cola fiscal |
| `modules/registry.ts`, `modules/*/module.ts` | Catálogo canónico de Agendamiento, Pacientes, Fichas y Facturación |
| `modules/patients/client.ts` | Entrada al directorio de contacto existente; requiere Agendamiento |
| `modules/billing-cl/fiscal-core` | Clases fiscales, esquemas y dependencias PHP extraídas del plugin anterior |

El shell web coordina eventos y conserva el estado entre Hoy/Asistente. El renderizado del Bento y de componentes generativos tiene módulos separados y reutiliza filas de reservas y tablas fiscales. Los controladores de gestión se cargan por importación dinámica según la pantalla, para no cargar el visor PDF en el perfil ni el catálogo en la facturación.

Los componentes Lumos originales que existan y los estilos base se conservan. No se afirma tener instalada una biblioteca Astro que no se encontró. Ver [Lumos](../design/LUMOS.md).

## Datos y compatibilidad

No hay migración destructiva. Se conservan slugs, cookies `orbita_session`, IDs de módulos activos, claves de almacenamiento, tablas y volúmenes. Las rutas activas de gestión mantienen sus URLs, incluido el alias fiscal `/app/tienda/facturas-y-boletas`. Las rutas de módulos retirados responden 410. Los endpoints de colecciones retiradas de Payload dejan de registrarse; sus tablas permanecen archivadas.

Los adaptadores de pagos históricos están aislados en `features/billing/legacy`. No se permiten nuevas conexiones de tiendas desde la interfaz/API general. Se conserva la lectura del origen fiscal y las protecciones que impiden cambiar de emisor sin conciliar folios e historial. El namespace PHP histórico se conserva para evitar alterar el motor tributario.
