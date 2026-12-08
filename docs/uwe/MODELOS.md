# Modelos UWE (estado observado)

Los diagramas representan rutas y entidades presentes en el repositorio, no pantallas planeadas.

## Requisitos y actores

```mermaid
flowchart LR
  Coordinador --> R[Asignar Responsable a servicio]
  Administrador --> E[Administrar catálogo de estados]
  Responsable --> A[Asignar practicante]
  Responsable --> S[Marcar asistencia]
  Responsable --> X[Registrar sesión y cerrar caso]
  Practicante --> V[Consultar casos asignados y registrar sesión]
  Secretaria --> P[Operaciones administrativas de reserva/pago]
```

## Contenido

```mermaid
erDiagram
  PERSONA ||--o{ EXPEDIENTE : tiene
  SERVICIO ||--o{ EXPEDIENTE : clasifica
  EXPEDIENTE ||--o{ RESERVA : programa
  RESERVA ||--o| CITA : sincroniza
  EXPEDIENTE ||--o{ SESION : registra
  SERVICIO ||--o{ SERVICIO_PERSONAL : asigna
  USUARIO ||--o{ SERVICIO_PERSONAL : participa
  ESTADO ||--o{ EXPEDIENTE : estado_actual
```

## Navegación

```mermaid
flowchart TD
  Login --> AgendaResponsable[Agenda de Responsable]
  Login --> AgendaPracticante[Agenda de Practicante]
  Login --> Asignacion[/asignacion]
  Login --> ResponsablesServicio[/administracion/responsables-servicio]
  Login --> Estados[/administracion/estados]
  AgendaResponsable --> Caso[Expediente y sesiones]
  AgendaPracticante --> Caso
```

## Presentación y proceso

- Presentación: páginas Nuxt existentes `frontend/pages/asignacion/index.vue`, `frontend/pages/administracion/responsables-servicio.vue`, `frontend/pages/administracion/estados.vue`, `frontend/pages/agenda/practicante.vue`; seguimiento del caso está en las vistas existentes de atención/expediente (revisar rutas vigentes antes de publicar modelos detallados).
- Proceso: asignación, asistencia, sesión y cierre se detallan en `docs/FLUJO_SEGUIMIENTO.md`.
- Limitación: los modelos de navegación/presentación son un mapa parcial; no se hizo inspección visual en navegador.
