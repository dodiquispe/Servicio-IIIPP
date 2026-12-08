# language: es
Característica: Verificar CI
  Verifica reglas del sistema contra el backend compilado y la base local de desarrollo.

  Escenario: Acepta CI válido y rechaza caracteres no numéricos
    Dado que el destino es la base PostgreSQL local de desarrollo
    Cuando evalúo "verificar_ci"
    Entonces la regla del flujo se cumple y el dato ficticio permanece como dato
