# language: es
Característica: Reserva con comprobante
  Verifica reglas del sistema contra el backend compilado y la base local de desarrollo.

  Escenario: Conserva el pago y la reserva como operaciones del flujo administrativo
    Dado que el destino es la base PostgreSQL local de desarrollo
    Cuando evalúo "reserva_comprobante"
    Entonces la regla del flujo se cumple y el dato ficticio permanece como dato
