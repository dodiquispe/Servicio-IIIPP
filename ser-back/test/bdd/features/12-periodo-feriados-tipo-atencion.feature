# language: es
Característica: Periodo de atención, feriados y tipos activos de E9

  Esquema del escenario: El periodo de atención se aplica a cada año
    Dado que el destino es la base PostgreSQL local de desarrollo
    Cuando verifico el día "<día>" con el periodo configurado
    Entonces la disponibilidad anual es "<resultado>"

    Ejemplos:
      | día        | resultado |
      | 2027-01-31 | cerrada   |
      | 2027-02-01 | abierta   |
      | 2027-12-15 | abierta   |
      | 2027-12-16 | cerrada   |
      | 2028-02-01 | abierta   |

  Escenario: Un feriado móvil se reconoce por nombre
    Dado que el destino es la base PostgreSQL local de desarrollo
    Entonces el día "2027-05-27" coincide con el feriado "Corpus Christi"

  Escenario: Inactivar un tipo de atención conserva la fila del catálogo
    Dado que el destino es la base PostgreSQL local de desarrollo
    Entonces un tipo de atención inactivo queda disponible como referencia histórica
