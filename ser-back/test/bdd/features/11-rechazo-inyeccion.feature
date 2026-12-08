# language: es
Característica: Rechazo de inyección
  Verifica reglas del sistema contra el backend compilado y la base local de desarrollo.

  Escenario: Trata las cadenas de ataque como datos y no como SQL ejecutable
    Dado que el destino es la base PostgreSQL local de desarrollo
    Cuando evalúo "rechazo_inyeccion"
    Entonces la regla del flujo se cumple y el dato ficticio permanece como dato
