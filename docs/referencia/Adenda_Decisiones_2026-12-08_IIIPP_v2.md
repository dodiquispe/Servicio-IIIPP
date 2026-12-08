# ADENDA DE DECISIONES v2 — 8 de diciembre de 2026

> Guárdala en `docs/referencia/` y `docs/prompts/`. **Reemplaza** a `Adenda_Decisiones_2026-12-08_IIIPP.md`. **Prevalece** sobre los casos de uso de octubre, sobre `AUDITORIA_ESTADO.md` donde la contradiga y sobre las etapas E2, E3 y E4 de `Prompt_Maestro_v2_Calidad_Reservas_Seguimiento_IIIPP.md`.

## 1. Caso: el Responsable lo toma, lo cierra o lo deriva
- Cuando una reserva pasa a **Agendada** y el expediente queda creado, el caso aparece en la bandeja del **Responsable** del servicio. El Responsable **toma el caso**: puede **atenderlo él mismo** o **asignarlo a un practicante** de su servicio. Hasta que lo toma, el caso figura como «Por tomar/asignar».
- **Solo el Responsable cierra o deriva** el caso. El Practicante nunca cierra ni deriva (corrige el caso de uso antiguo).
- **Derivar** = enviar el caso a **otro servicio** (ejemplo: Neurología deriva un caso a Clínica). Datos: servicio destino (selector común de servicios con responsable activo), motivo/observación, fecha y actor (del token).
  1. **Origen:** el caso pasa a un estado del catálogo `ESTADO` (por ejemplo «Derivado», tipo expediente), no admite más sesiones del origen y conserva su historial.
  2. **Destino:** el Responsable destino lo ve en «Derivados recibidos / Por tomar» y lo **toma** o lo asigna.
  3. **Paciente:** para tener sesiones en el servicio destino sigue el flujo normal de reserva (la Secretaria puede crearla si hace falta).
  4. Un caso puede derivarse varias veces; todo queda en auditoría (quién, cuándo, de qué servicio a cuál, motivo).
- **Diseño:** primero **averigua si el expediente es único por persona o por servicio** y documéntalo. Propón el diseño mínimo reutilizando `EXPEDIENTE`, `ASIGNACION_CASO`, `ESTADO` y el campo de derivaciones del cierre. **Antes de crear tablas o columnas, muéstrame la propuesta** (migración aditiva con SQL para el SQL Editor de Neon).

## 2. Reserva (confirmado)
- La cita debe empezar **al menos 60 minutos después de ahora** (America/La_Paz, parametrizable). **No hay máximo**: elimina cualquier tope (30 días, 6 días o el que encuentres) en backend, frontend, pruebas, mensajes y documentos.
- **No se exige expediente ni profesional** para reservar (hoy el backend los pide: quítalo). La reserva la hace una persona verificada por CI; el **expediente se crea** (idempotente) al pasar a Pagado/Agendada y el responsable **toma o asigna** después.
- **Razón social / NIT:** el formulario de reserva tiene los campos **NIT** y **Razón social** donde el paciente los llena (si ya existen, mantenlos; reporta si son obligatorios u opcionales; por defecto opcionales, con validación de formato razonable: NIT solo dígitos, razón social 2–100 caracteres). Se guardan en `PAGO`/reserva según el modelo actual.
- Al terminar, el paciente ve el **comprobante** de su reserva (datos de la reserva y de facturación).

## 3. Pagos y estados: sin simulación, con un marco para el otro sistema
- **Quita «Pago simulado»** de todo el flujo (QR, mutations, pruebas, opción de la Secretaria).
- **Secretaria: solo visualiza.** Vista de **solo lectura** «Pagos» con la reserva, la **fecha de pago y el monto** (y el estado del pago), con búsqueda por CI o código. **Sin acciones**: no cambia estados ni edita datos. Quítale del backend cualquier permiso de verificar o cambiar pagos y estados (mutations con `@Roles` solo para Administrador) y de la vista el botón de «Pago simulado» y de validación.
- **Administrador: el único que cambia estados.** Vista «Reservas y pagos» completa (patrón de `servicios.vue`: `CrudTable`, `DialogCrearEditar`, `Field`): lista **todas** las reservas con filtros (servicio, fecha, estado, CI/código) y permite cambiar **todos los estados que se contemplan** con el **`Field` común de estados filtrado por tipo**:
  - **Estado de la reserva** (ciclo de la reserva: pendiente, vencida/expirada, cancelada, reagendada…),
  - **Estado del pago** (pendiente, pagado, no pagado, en verificación…),
  - **Estado de la cita ya agendada** (agendada, asistió, no asistió…).
  Verifica en el modelo cómo están guardados (`RESERVA.id_estado`, `PAGO.id_estado`) y respétalo; no inventes columnas sin mostrarme la propuesta. Cada cambio pide motivo corto y deja auditoría (anterior, nuevo, actor, fecha) y aviso estándar de las tablas.
- **Reglas del backend** (transacción con `pg_advisory_xact_lock`): pasar a **Agendada** exige cupo libre, fecha no bloqueada y turno dentro de la configuración del servicio; si no, rechaza con mensaje claro. La reserva aparece en las agendas solo mientras esté agendable (Agendada y, para historial, Asistió/No asistió).
- **Marco del sistema externo** (para integrar después): en el detalle de la reserva del Administrador, un **panel «Sistema de pagos externo»** de solo lectura (componente propio, por ejemplo `PagoExternoPanel.vue`) con los campos previstos (id de transacción, estado externo, monto, fecha, referencia) y el texto «Sin integración» mientras no exista; se alimenta de `PasarelaPagoPort` (`crearOrdenPago`, `confirmarPago`) con un adaptador **manual** por defecto y de la tabla `PAGO`. Documenta el punto de extensión en `docs/INTEGRACION_PAGOS.md` con la **lista de preguntas para el DTIC** (datos que recibe y devuelve, confirmación asíncrona, ambiente de pruebas y **quién emite la factura**).
- Recursos nuevos con ícono `mdi-*`, `ROL_RECURSO` (Secretaria: «Pagos»; Administrador: «Reservas y pagos») en el seed y en el SQL para Neon.
- **Lógica de pagos actual (primero entenderla):** antes de cambiar nada, **documenta cómo funciona hoy** (estados de la reserva y del pago, quién y qué dispara cada transición, y cómo una reserva pagada pasa a agendada) en un diagrama en `docs/FLUJO_PAGOS.md`, con las funciones involucradas. **Conserva esa regla** (al quedar Pagado, la reserva se agenda validando cupo, fecha no bloqueada y turno configurado) pero con **un único actor autorizado: el Administrador**. La Secretaria queda solo con lectura. Reporta cualquier diferencia entre lo que hace el código y lo descrito aquí.

## 4. Lo que NO cambia (mantener la lógica actual)
- **Disponibilidad del practicante y reserva:** se mantiene **la lógica que ya funciona** (incluido el uso del horario base del servicio cuando no hay disponibilidad personal). **No la cambies.** Actualiza la documentación (CU-DP-01) para que **describa lo que el código hace**.
- **Capacidad:** se mantiene la **capacidad por servicio** tal como está definida (no todos en 1; **no ejecutes ningún `UPDATE` masivo** de capacidad). Solo asegúrate de que la lógica lea siempre la capacidad del servicio y no una constante.

## 5. Qué actualizar ahora (solo documentos, sin tocar código)
1. `docs/referencia/Especificacion_Casos_de_Uso.md`: corregir cierre (responsable), reserva (60 min, sin máximo, sin expediente ni profesional, con NIT/razón social), CU-DP-01 (según el código), y agregar «Tomar caso», «Derivar caso», «Registrar pago (Secretaria)» y «Gestionar reservas y pagos (Administrador)».
2. `docs/AUDITORIA_ESTADO.md` y `docs/referencia/CONTEXTO_ACTUAL_IIIPP.md`: reflejar esta adenda.
3. Reporte corto con lo cambiado y las preguntas pendientes. **Detente.**

## 6. Orden de implementación
E1 (mejoras previas) → **E2** (reserva sin simulación, vistas «Pagos» y «Reservas y pagos», estados, marco del sistema externo) → E3 (responsables por servicio y estados por tipo) → **E4** (caso: tomar, asignar, sesiones, cierre y derivación) → E5 a E8.