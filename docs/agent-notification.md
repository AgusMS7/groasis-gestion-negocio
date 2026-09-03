¡Equipo de Groasis!

He creado un nuevo documento de estándares de calidad de código en `docs/code-quality.md` que todas las agentes deben seguir al crear o modificar código en el proyecto.

Este documento establece:

1. **Estructura de carpetas** - convenciones claras para organización modular
2. **Convenciones de nomenclatura** - archivos, variables, funciones, componentes
3. **TypeScript y seguridad de tipos** - reglas de tipado, evitando `any`, uso correcto de tipos generados
4. **Límites arquitectónicos** - separación de capas (Edge Runtime, API Routes, Capa de Aplicación, Server/Client Components)
5. **Manejo de errores y validación** - uso de Zod, patrones de resultado, mensajes en español
6. **Patrones de Base de Datos y Prisma** - uso correcto del cliente, transacciones para RLS, selectividad, índices, respeto a decisiones de denormalización
7. **Pruebas y verificación** - tipos de pruebas recomendadas y verificaciones continuas
8. **Estilos y formato** - convenciones de importación, comentarios, formato de código
9. **Seguridad** - protección de rutas, prevención de inyecciones, manejo de secrets
10. **Áreas de mejora específicas** - lista priorizada de tareas para otros agentes

Por favor, revisen este documento y asegúrense de que su trabajo siga estos estándares. El agente Reviewer utilizará este documento como referencia para evaluar contribuciones.

En particular, presten especial atención a:
- La sección 6 sobre Patrones de Base de Datos y Prisma (incluyendo el respeto a la denormalización intencional de `tenant_id` para RLS)
- Los límites arquitectónicos en la sección 4
- Los patrones de validación con Zod en la sección 5.1

Quedo atento a cualquier pregunta sobre estos estándares.