# Modelo entidad-relación observado en el código

Diagrama lógico deducido de las migraciones y entidades versionadas; no representa una introspección de una base activa. Las FK opcionales o históricas pueden diferir entre instalaciones. `ESTADO` es un catálogo compartido, aunque la reserva también conserva un enum en el esquema inicial.

```mermaid
erDiagram
  PERSONA ||--o{ USUARIO : cuenta
  PERSONA ||--o{ EXPEDIENTE : paciente
  USUARIO ||--o{ USUARIO_ROL : tiene
  ROL ||--o{ USUARIO_ROL : asignado
  ROL ||--o{ ROL_RECURSO : autoriza
  RECURSO ||--o{ ROL_RECURSO : protegido
  RECURSO o|--o{ RECURSO : padre
  ESTADO ||--o{ USUARIO : estado
  ESTADO ||--o{ SERVICIO : estado
  ESTADO ||--o{ HORARIO : estado
  ESTADO ||--o{ SERVICIO_PERSONAL : estado
  ESTADO ||--o{ CITA : estado
  ESTADO ||--o{ PAGO : estado
  ESTADO ||--o{ PARAMETRO : estado
  ESTADO ||--o{ RECURSO : estado
  SERVICIO ||--o{ HORARIO : configura
  SERVICIO ||--o{ SERVICIO_PERSONAL : asigna
  USUARIO ||--o{ SERVICIO_PERSONAL : participa
  USUARIO ||--o{ DISPONIBILIDAD : registra
  SERVICIO ||--o{ EXPEDIENTE : atiende
  USUARIO ||--o{ EXPEDIENTE : profesional
  INSTITUCION_REFERENCIA o|--o{ EXPEDIENTE : referencia
  EXPEDIENTE ||--o{ RESERVA : agenda
  SERVICIO ||--o{ RESERVA : solicitado
  USUARIO ||--o{ RESERVA : profesional
  RESERVA ||--o| CITA : registra
  EXPEDIENTE ||--o{ CITA : caso
  USUARIO ||--o{ CITA : responsable
  USUARIO o|--o{ CITA : practicante
  RESERVA ||--o{ PAGO : recibe
  EXPEDIENTE ||--o{ SESION : contiene
  RESERVA o|--o{ SESION : origina
  PARAMETRO o|--o{ SESION : tipo_atencion
  USUARIO ||--o{ SESION : registra
  RESERVA ||--o{ REAGENDAMIENTO : historial
  USUARIO ||--o{ REAGENDAMIENTO : solicita
  SERVICIO o|--o{ BLOQUE_AGENDA : bloquea
  USUARIO o|--o{ BLOQUE_AGENDA : profesional
  USUARIO ||--o{ LOGIN_ACTIVITY : acceso
  USUARIO ||--o{ ACCOUNT_ACTIVITY : actividad
  USUARIO ||--o{ SYS_TOKEN : token

  PERSONA {
    varchar id PK
    varchar nombres
    varchar nro_documento
    date fecha_nacimiento
    varchar id_institucion_referencia FK
  }
  USUARIO {
    varchar id PK
    varchar id_persona FK
    varchar nombre_usuario
    int id_estado FK
  }
  SERVICIO {
    varchar id PK
    varchar servicio
    int capacidad_simultanea
    int id_estado FK
  }
  ESTADO {
    int id PK
    varchar tipo
    varchar descripcion
    int id_estado
  }
  EXPEDIENTE {
    varchar id PK
    varchar codigo_caso UK
    varchar id_persona FK
    varchar id_servicio FK
    varchar id_profesional FK
    int id_estado_caso FK
  }
  RESERVA {
    varchar id PK
    varchar id_expediente FK
    varchar id_servicio FK
    varchar id_profesional FK
    date fecha
    time hora_inicio
    varchar estado_reserva
  }
  CITA {
    varchar id PK
    varchar id_reserva FK
    varchar id_expediente FK
    varchar id_responsable FK
    varchar id_practicante FK
    int id_estado FK
  }
  PAGO {
    varchar id PK
    varchar id_reserva FK
    int id_estado FK
    numeric monto
    text id_transaccion_proveedor
  }
  SESION {
    varchar id PK
    varchar id_expediente FK
    varchar id_reserva FK
    int id_tipo_atencion FK
    varchar id_registrado_por FK
  }
  DISPONIBILIDAD {
    varchar id PK
    varchar id_usuario FK
    date fecha
    time hora_inicio
    time hora_fin
    int id_estado
  }
```

## Límites del diagrama

- Entidades y relaciones se derivan principalmente de `ser-back/src/database/migrations/1731400000000-esquema-inicial.ts`, las migraciones posteriores y `ser-back/src/serviciosiiipp/atencion/entities/`.
- `fecha_nacimiento` aparece en la migración de fecha de nacimiento posterior, aunque no se validó la BD efectiva.
- `ASIGNACION_CASO` del resumen de contexto no aparece como tabla en las migraciones inspeccionadas; la asignación podría estar representada por `CITA.id_practicante`. Confirmar con el modelo completo antes de tratarlo como entidad independiente.
- `DISPONIBILIDAD` sí existe como tabla fechada por usuario, con índice por fecha/usuario/estado y unicidad por usuario/fecha/hora de inicio en la migración inicial.
- No es posible afirmar aquí integridad referencial completa, índices efectivos ni ausencia de tablas huérfanas sin introspección de la base.
