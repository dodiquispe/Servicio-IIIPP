# language: es
Característica: Asignación al Practicante
  Verifica reglas del sistema contra el backend compilado y la base local de desarrollo.

  Escenario: Solo el Responsable asigna el caso a un Practicante disponible
    Dado que el destino es la base PostgreSQL local de desarrollo
    Cuando evalúo "asignacion_practicante"
    Entonces la regla del flujo se cumple y el dato ficticio permanece como dato
