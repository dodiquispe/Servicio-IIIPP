# language: es
Característica: Mínimo privilegio
  Verifica reglas del sistema contra el backend compilado y la base local de desarrollo.

  Escenario: Rechaza operaciones fuera de los roles declarados
    Dado que el destino es la base PostgreSQL local de desarrollo
    Cuando evalúo "minimo_privilegio"
    Entonces la regla del flujo se cumple y el dato ficticio permanece como dato
