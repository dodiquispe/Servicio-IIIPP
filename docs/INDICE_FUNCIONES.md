# Índice de funciones y módulos

Este índice inicial prioriza los flujos tocados en la continuación. Debe ampliarse por lotes al documentar el resto del backend.

| Dominio | Entrada/resolver | Servicio | Evidencia |
|---|---|---|---|
| Acceso | `UsuarioResolver.login` | `UsuarioService.login`, hash scrypt, registro de intento | `docs/FLUJO_LOGIN.md` |
| Responsable por servicio | `ServicioPersonalResolver` | `ServicioPersonalService.assignStaff`, `finalizeAssignment`, `setUserActive` | `docs/FLUJO_RESPONSABLES_ESTADOS.md` |
| Catálogo de estados | `EstadoResolver` | `EstadoService` | `docs/FLUJO_RESPONSABLES_ESTADOS.md` |
| Reserva y pagos | `CitasResolver` | `CitasService`, `AtencionService` | `docs/FLUJO_PAGOS.md` |
| Seguimiento | `AtencionResolver` | `AtencionService.closeExpediente`, `assignCaseToPractitioner`, `createSesion` | `docs/FLUJO_SEGUIMIENTO.md` |
| Asistencia | `CitasResolver.marcarAsistencia` | `CitasService.marcarAsistencia` | `docs/FLUJO_SEGUIMIENTO.md` |
| Disponibilidad | `DisponibilidadResolver` | `DisponibilidadService` | `docs/calidad/CALIDAD_ISO25010.md` |

## Mapa de capas

Vista Nuxt (`frontend/pages`, `frontend/components`) → GraphQL cliente (`frontend/utils/querys.graphql.ts` o consultas locales) → resolver NestJS (autenticación, `@Roles`) → servicio de dominio (reglas, transacciones y auditoría) → TypeORM entities/repositorios → PostgreSQL.
