# language: es
Característica: Cambio de estado por Administrador
  Verifica reglas del sistema contra el backend compilado y la base local de desarrollo.

  Escenario: Solo el Administrador registra pagos y cambia estados de gestión
    Dado que el destino es la base PostgreSQL local de desarrollo
    Cuando evalúo "cambio_estado"
    Entonces la regla del flujo se cumple y el dato ficticio permanece como dato
