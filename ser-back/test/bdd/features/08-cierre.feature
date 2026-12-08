# language: es
Característica: Cierre del expediente
  Verifica reglas del sistema contra el backend compilado y la base local de desarrollo.

  Escenario: Solo el Responsable puede cerrar un expediente
    Dado que el destino es la base PostgreSQL local de desarrollo
    Cuando evalúo "cierre"
    Entonces la regla del flujo se cumple y el dato ficticio permanece como dato
