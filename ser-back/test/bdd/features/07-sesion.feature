# language: es
Característica: Registro de sesión
  Verifica reglas del sistema contra el backend compilado y la base local de desarrollo.

  Escenario: Permite registrar sesión al Responsable y al Practicante
    Dado que el destino es la base PostgreSQL local de desarrollo
    Cuando evalúo "sesion"
    Entonces la regla del flujo se cumple y el dato ficticio permanece como dato
