# language: es
Característica: Registro de persona
  Verifica reglas del sistema contra el backend compilado y la base local de desarrollo.

  Escenario: Exige los campos requeridos y valida el formato de persona
    Dado que el destino es la base PostgreSQL local de desarrollo
    Cuando evalúo "registro"
    Entonces la regla del flujo se cumple y el dato ficticio permanece como dato
