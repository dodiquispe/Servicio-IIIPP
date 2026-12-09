# language: es
Característica: Registro de notificaciones sin duplicados

  Esquema del escenario: El aviso de atención llega solo al usuario destinatario
    Dado que el destino es la base PostgreSQL local de desarrollo
    Cuando registro dos veces el aviso ficticio "<evento>" para un destinatario
    Entonces el destinatario conserva un solo aviso y la otra cuenta queda excluida

    Ejemplos:
      | evento        |
      | caso_asignado |
      | caso_derivado |
      | no_asistio    |

  Escenario: El Administrador asigna un recurso al rol Practicante
    Dado que el destino es la base PostgreSQL local de desarrollo
    Entonces se puede asignar un recurso ficticio a un Practicante sin duplicar el permiso
