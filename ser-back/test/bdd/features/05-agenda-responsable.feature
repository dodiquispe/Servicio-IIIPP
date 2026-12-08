# language: es
Característica: Agenda del Responsable
  Verifica reglas del sistema contra el backend compilado y la base local de desarrollo.

  Escenario: Permite consulta de agenda al Responsable y rechaza roles administrativos ajenos
    Dado que el destino es la base PostgreSQL local de desarrollo
    Cuando evalúo "agenda_responsable"
    Entonces la regla del flujo se cumple y el dato ficticio permanece como dato
