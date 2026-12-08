# Lineamientos de código

- Usa `camelCase` para funciones y variables, `PascalCase` para clases y componentes, y `UPPER_SNAKE_CASE` para constantes nuevas.
- Documenta las funciones nuevas o modificadas con JSDoc o TSDoc breve en español. Indica parámetros, retorno y errores cuando el contrato lo requiera.
- Conserva los nombres del esquema GraphQL y de PostgreSQL en sus límites de integración. Reutiliza validadores, componentes y notificaciones comunes.
- Cada operación de negocio tiene una sola función de servicio, un solo resolver, un solo rol autorizado y una sola acción de frontend. El único caso con dos roles es marcar asistencia: Responsable sobre citas de su servicio y Practicante solo sobre su caso asignado. Antes de eliminar duplicados, busca llamadores en código y pruebas; elimina también código sin uso asociado a la operación.
