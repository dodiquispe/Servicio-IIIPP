# language: es
Característica: Responsable por servicio
  Verifica reglas del sistema contra el backend compilado y la base local de desarrollo.

  Escenario: Coordinador y Administrador administran responsables por servicio
    Dado que el destino es la base PostgreSQL local de desarrollo
    Cuando evalúo "responsable_servicio"
    Entonces la regla del flujo se cumple y el dato ficticio permanece como dato
