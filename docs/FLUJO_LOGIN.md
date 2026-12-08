# Flujo de login (formato de documentación)

## Alcance observado

El flujo llega a `UsuarioResolver.login`, que obtiene IP/dispositivo del contexto de la petición y delega a `UsuarioService.login`. El servicio valida credenciales contra cuentas activas, registra intentos correctos/fallidos, aplica bloqueo temporal tras cinco fallos, verifica hash con scrypt y migra hash heredado al formato salino al iniciar sesión correctamente.

## Secuencia

```mermaid
sequenceDiagram
  actor U as Usuario
  participant V as Frontend (pantalla de acceso)
  participant G as GraphQL
  participant R as UsuarioResolver.login
  participant S as UsuarioService.login
  participant DB as PostgreSQL
  U->>V: usuario y contraseña
  V->>G: mutation login
  G->>R: resolver con contexto/IP
  R->>S: login(usuario, contraseña, IP, dispositivo)
  S->>DB: consultar cuenta activa
  S->>S: verificar scrypt
  alt credenciales inválidas
    S->>DB: registrar intento fallido
    S-->>V: UnauthorizedException genérica
  else credenciales válidas
    S->>DB: auditar login, roles/recursos y token revocable
    S->>S: emitir JWT HS256 con expiración 30m
    S-->>V: usuario, roles, recursos y accessToken
  end
```

## Contrato y errores

- Entrada: nombre de usuario, contraseña; IP y dispositivo desde el request.
- Éxito: usuario, roles activos, recursos de menú permitidos y token de acceso.
- Errores esperados: cuenta bloqueada temporalmente; usuario/contraseña incorrectos. El mensaje de credenciales no revela qué campo falló.
- Seguridad observada: contraseña con scrypt y sal; JWT firmado HS256, `jti` revocable, sujeto y vencimiento de 30 minutos; el nombre de usuario se bloquea en memoria del proceso después de cinco fallos durante 15 minutos.
- Pendiente: límite distribuido por IP/CI, pruebas del límite, validación del secreto y auditoría de datos sensibles en logs.

## Evidencia fuente

`ser-back/src/seguridad/usuario/usuario.resolver.ts` (`login`), `ser-back/src/seguridad/usuario/usuario.service.ts` (`login`, `hashPassword`, `recordLoginAttempt`), `ser-back/src/seguridad/auth/graphql-auth.guard.ts`.
