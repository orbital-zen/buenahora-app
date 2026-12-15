# Diseño y Lumos

Se consultaron las referencias de [estructura](https://lumosframework.com/docs/project-structure/) y [componentes](https://lumosframework.com/docs/concepts/components/) de Lumos. El proyecto contiene CSS fuente integrado en `src/styles/base.css`, `patterns.css`, `utilities.css` y `global.css`, cuya cascada se mantiene. No se encontró sello de procedencia/versión ni los componentes Astro de la distribución original: no se instala ni se actualiza Lumos y no se inventa una versión.

El sistema visual aprobado usa Geist, fondo blanco, superficies suaves, botones principales negros y acciones secundarias verdes. Se conservan tokens, tipografía, iconos y proporciones del inicio. `components/ui` reutiliza Icon y helpers existentes; no es una segunda biblioteca de diseño. Los componentes de negocio permanecen en su feature.

Se extraen de los estilos históricos las reglas realmente usadas por reservas, facturación, biblioteca y autenticación. Se retiran selectores completos del shell, lienzo y productividad; no se conserva un dashboard oculto por CSS. Las reglas propias se apoyan en los tokens existentes, sin framework nuevo.

Accesibilidad: tabs con teclado, foco visible, diálogos con cierre Escape y restitución de foco, labels, estados de error y alternativa accesible al arrastre del Bento. Se respeta movimiento reducido. Las verificaciones realizadas no constituyen una certificación WCAG completa; la tabla de validación registra cobertura y límites.

La marca visible predeterminada es BuenaHora. Los logos y nombres configurados por una empresa tienen prioridad. Se conserva el símbolo gráfico existente; no se crea un logo nuevo. Los nombres técnicos históricos no se renombran.
