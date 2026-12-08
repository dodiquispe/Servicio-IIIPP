# ESPECIFICACIÓN DE CASOS DE USO — MARCO APLICATIVO (VERSIÓN CORREGIDA, 6 SPRINTS)

## Nota de actualización — decisiones vigentes al 8 de diciembre de 2026

Esta especificación incorpora las decisiones actuales. CU-DP-01 describe el cálculo de disponibilidad que existe hoy; diferencias entre requisitos y código se registran en `docs/AUDITORIA_ESTADO.md` y `docs/FLUJO_PAGOS.md`.

---

## SPRINT 1: MÓDULO DE REGISTRO INICIAL DE ADMISIÓN

### CU-REG-01: Registrar Datos del Paciente

| Campo | Detalle |
|---|---|
| **Actor** | Paciente |
| **Precondición** | Ninguna. Corresponde al primer contacto del paciente con el sistema. |
| **Descripción** | El caso de uso comienza cuando el paciente ingresa al sistema por primera vez y debe registrar sus datos, los cuales servirán de base para el seguimiento posterior de su caso. |

**Flujo principal**

| Evento Actor | Evento Sistema |
|---|---|
| 1. El paciente quiere ingresar al módulo de admisión. | 2. El sistema solicita el número de Carnet de Identidad. |
| 3. El paciente ingresa su Carnet de Identidad. | 4. El sistema verifica si existe un registro asociado al CI. |
| | 5. Al no encontrar un registro previo, el sistema despliega el formulario inicial de admisión. |
| 6. El paciente completa los datos requeridos. | 7. El sistema valida los datos ingresados. |
| | 8. El sistema registra al paciente y genera el Código de Caso. |
| | 9. El sistema muestra un mensaje de bienvenida junto con el Código de Caso. |

**Escenarios Alternativos**

| Alternativa 1 | Si en el evento 4 el sistema encuentra un registro que corresponde al CI, omite el formulario y permite al paciente continuar directamente hacia la reserva de su cita (Sprint 4). |
|---|---|
| **Alternativa 2** | Si en el evento 7 el sistema detecta datos incompletos, inválidos o que no cumplen los requisitos, muestra un mensaje indicando los campos que deben corregirse. |

| **Postcondición** | Los datos del registro inicial de admisión quedan almacenados en la base de datos, asociados a un Código de Caso único. |
|---|---|

---

## SPRINT 2: MÓDULO DE INICIO DE SESIÓN

### CU-IS-02: Iniciar Sesión

| Campo | Detalle |
|---|---|
| **Actor** | Coordinador/Administrador, Secretaria, Responsable, Practicante |
| **Precondición** | El usuario debe contar con una cuenta creada previamente. |
| **Descripción** | El caso de uso comienza cuando alguno de los actores requiere ingresar al sistema. |

**Flujo principal**

| Evento Actor | Evento Sistema |
|---|---|
| 1. El usuario quiere ingresar al sistema. | 2. El sistema despliega el formulario de inicio de sesión. |
| 3. El usuario introduce sus datos. | 4. El sistema valida los datos introducidos. |
| | 5. El sistema da acceso, mostrando el menú correspondiente al rol del usuario. |

**Escenarios Alternativos**

| Alternativa 1 | Si en el evento 4 el sistema no encuentra los datos ingresados o son incorrectos, no permite el acceso y vuelve a mostrar el formulario de inicio de sesión. |
|---|---|

| **Postcondición** | El usuario accede al sistema y se muestra el menú correspondiente a su rol. |
|---|---|

---

## SPRINT 3: MÓDULO DE GESTIÓN DE SERVICIOS Y HORARIOS

### CU-MGS-01: Registrar Servicio

| Campo | Detalle |
|---|---|
| **Actor** | Secretaria |
| **Precondición** | El actor debe haber iniciado sesión y contar con permisos para administrar los servicios. |
| **Descripción** | En este caso de uso se registran los servicios que ofrece el IIIPP y su horario base de atención (por ejemplo, días partidos de lunes a jueves y jornada continua los viernes). |

**Flujo principal**

| Evento Actor | Evento Sistema |
|---|---|
| 1. El actor ingresa al módulo de gestión de servicios. | 2. El sistema muestra los servicios registrados y la opción "Nuevo servicio". |
| 3. Selecciona "Nuevo servicio". | 4. El sistema muestra el formulario de registro, incluida la grilla del horario base. |
| 5. Introduce los datos requeridos y marca las franjas horarias en que el servicio atiende. | 6. El sistema valida la información. |
| | 7. El sistema registra el servicio y su horario base. |
| | 8. El sistema muestra un mensaje de confirmación. |

**Escenarios Alternativos**

| Alternativa 1 | Si en el evento 6 existe un servicio con el mismo nombre, el sistema informa que el servicio ya se encuentra registrado. |
|---|---|
| **Alternativa 2** | Si en el evento 6 existen campos obligatorios sin completar, el sistema informa al actor y solicita completar la información. |

| **Postcondición** | El servicio y su horario base quedan registrados, y se emplean como referencia para el cálculo de disponibilidad en la programación de citas (Sprint 4). |
|---|---|

### CU-RPR-01: Registrar Practicante

| Campo | Detalle |
|---|---|
| **Actor** | Responsable de Servicio |
| **Precondición** | El actor debe tener su sesión iniciada y contar con el rol de Responsable. |
| **Descripción** | El caso de uso comienza cuando el responsable del servicio necesita dar de alta a un practicante. Este caso de uso registra únicamente los datos personales y el área que el practicante puede atender; no fija ningún horario, dado que la disponibilidad del practicante se actualiza por separado y de forma periódica (ver CU-DP-01), al no seguir un patrón fijo. |

**Flujo principal**

| Evento Actor | Evento Sistema |
|---|---|
| 1. El responsable accede a la vista de practicantes. | 2. El sistema lista los practicantes del servicio correspondiente. |
| 3. El responsable selecciona "Nuevo practicante". | 4. El sistema muestra el formulario del nuevo practicante. |
| 5. El responsable introduce los datos personales y el área que puede atender. | 6. El sistema valida los datos ingresados. |
| | 7. El sistema registra al nuevo practicante en estado "Activo". |
| | 8. El sistema muestra un mensaje de confirmación. |

**Escenarios Alternativos**

| Alternativa 1 | Si en el evento 6 existe un practicante con el mismo Carnet de Identidad, el sistema informa que ya se encuentra registrado. |
|---|---|
| **Alternativa 2** | Si en el evento 6 existen campos obligatorios sin completar, el sistema informa al actor y solicita completar la información. |

| **Postcondición** | El practicante queda registrado en estado "Activo", habilitado para registrar su disponibilidad (CU-DP-01) y para ser asignado a casos dentro de su área. |
|---|---|

### CU-DP-01: Actualizar Disponibilidad del Practicante

| Campo | Detalle |
|---|---|
| **Actor** | Practicante |
| **Precondición** | El practicante debe tener su sesión iniciada y haber sido registrado previamente por su Responsable (CU-RPR-01). |
| **Descripción** | El practicante registra bloques por fecha. El horario base del servicio define los turnos posibles; los bloques personales, si existen para esa fecha, restringen los turnos del practicante. El sistema conserva el fallback vigente al responsable descrito en este caso. |

**Flujo principal**

| Evento Actor | Evento Sistema |
|---|---|
| 1. El practicante accede a "Mi disponibilidad". | 2. El sistema muestra las fechas y bloques correspondientes a su servicio. |
| 3. El practicante registra uno o más bloques en una fecha. | 4. El sistema valida fecha, solapamientos y que el bloque esté dentro del horario base y no cruce un bloqueo. |
| | 5. El sistema almacena la disponibilidad registrada. |

**Escenarios Alternativos**

| Alternativa 1 | Si no hay bloques personales para la fecha, el cálculo actual conserva el horario base del servicio. En una reserva ligada a un caso cuyo profesional asignado sea un practicante sin disponibilidad ese día, la lógica puede recurrir al responsable del servicio. Esta descripción refleja el código vigente; aquí no se cambia su lógica. |
|---|---|

| **Postcondición** | La disponibilidad del practicante queda registrada por fecha y bloque horario, lista para el cálculo de horarios disponibles en la reserva de citas (CU-RC-01). |
|---|---|

### CU-VH-01: Visualizar Horarios de Todos los Servicios

| Campo | Detalle |
|---|---|
| **Actor** | Administrador/Coordinador |
| **Precondición** | El administrador debe tener su sesión iniciada. |
| **Descripción** | El caso de uso comienza cuando el administrador desea consultar, de forma consolidada, el horario base de cada servicio y la disponibilidad registrada por sus responsables y practicantes. |

**Flujo principal**

| Evento Actor | Evento Sistema |
|---|---|
| 1. El administrador accede al panel de horarios generales. | 2. El sistema muestra, para cada servicio, su horario base y la disponibilidad vigente de cada practicante. |
| 3. El administrador filtra por servicio o por profesional (opcional). | 4. El sistema actualiza la vista según el filtro seleccionado. |

**Escenarios Alternativos**

| Alternativa 1 | Si un servicio no cuenta con ningún practicante con disponibilidad registrada para el periodo consultado, el sistema lo señala visualmente. |
|---|---|

| **Postcondición** | Ninguna; el caso de uso es de solo lectura. |
|---|---|

---

## SPRINT 4: MÓDULO DE PROGRAMACIÓN DE CITAS Y REAGENDAMIENTO

### CU-RC-01: Reservar Cita

| Campo | Detalle |
|---|---|
| **Actor** | Paciente |
| **Precondición** | La persona debe estar verificada por CI y elegir un servicio activo con responsable. No se requiere expediente ni seleccionar profesional antes de crear la reserva. |
| **Descripción** | La persona verificada reserva una atención eligiendo servicio, fecha y hora libre. La cita debe iniciar al menos 60 minutos después del momento actual de La Paz; no hay límite máximo de anticipación. NIT y razón social son opcionales y se validan si se proporcionan. |

**Flujo principal**

| Evento Actor | Evento Sistema |
|---|---|
| 1. La persona selecciona servicio y fecha. | 2. El sistema muestra solo horas libres que cumplen la anticipación de 60 minutos, sin límite máximo de días. |
| 3. La persona elige una hora, indica el motivo y, opcionalmente, NIT y razón social. | 4. El sistema valida la entrada y vuelve a comprobar el cupo antes de guardar. |
| | 5. El sistema registra la reserva sin exigir expediente ni profesional elegido y muestra el comprobante con los datos de reserva y facturación. |

**Escenarios Alternativos**

| Alternativa 1 | Si el horario deja de estar libre antes de guardar, el sistema rechaza la reserva y solicita elegir otro horario. |
|---|---|

| **Postcondición** | La reserva queda registrada y el paciente recibe su comprobante. El expediente se crea idempotentemente cuando el Administrador marca el pago como pagado o cambia la reserva a Agendada. |
|---|---|

### CU-PAG-01: Consultar pagos de reservas (Secretaria)

| Campo | Detalle |
|---|---|
| **Actor** | Secretaria |
| **Precondición** | La Secretaria inició sesión y tiene acceso de lectura al recurso Pagos. |
| **Descripción** | Consulta reservas y pagos informados, incluida fecha de pago, monto y estado, con búsqueda por CI o código. No registra, verifica ni cambia pagos o estados. |

**Flujo principal**

| Evento Actor | Evento Sistema |
|---|---|
| 1. La Secretaria abre «Pagos». | 2. El sistema lista pagos con fecha, monto, estado y datos de reserva/paciente. |
| 3. Filtra por CI o código. | 4. El sistema muestra coincidencias en modo de solo lectura. |

| **Postcondición** | No se modifica la reserva ni el pago. |
|---|---|

### CU-GRP-01: Gestionar reservas y pagos (Administrador)

| Campo | Detalle |
|---|---|
| **Actor** | Administrador |
| **Precondición** | El Administrador inició sesión y tiene el recurso Reservas y pagos. |
| **Descripción** | Consulta todas las reservas y cambia estados de reserva, pago y cita. Cada transición requiere motivo y registra estado anterior/nuevo, actor y fecha. El panel externo es informativo y muestra «Sin integración» mientras no exista conexión. |

**Flujo principal**

| Evento Actor | Evento Sistema |
|---|---|
| 1. El Administrador abre «Reservas y pagos». | 2. El sistema lista reservas/pagos y permite filtrar por servicio, fecha, estado, CI o código. |
| 3. Selecciona reserva y estado del catálogo correspondiente. | 4. El sistema solicita un motivo y valida cupo, fecha no bloqueada y horario al agendar. |
| 5. Confirma el cambio. | 6. El sistema guarda la transición, auditoría y crea el expediente de forma idempotente al pagar/agendar. |

**Alternativa**

| Alternativa 1 | Si no hay cupo, la fecha está bloqueada o el turno está fuera del horario del servicio, el sistema rechaza el cambio e informa el motivo. |
|---|---|

| **Postcondición** | La transición queda auditada; las citas Agendadas se muestran en agenda según sus reglas de visibilidad. |
|---|---|

### CU-RA-01: Reagendamiento

| Campo | Detalle |
|---|---|
| **Actor** | Practicante, Secretaria |
| **Precondición** | La reserva debe encontrarse en estado "No asistió"; el paciente debe estar registrado en el sistema y la secretaria debe tener su sesión iniciada. |
| **Descripción** | El caso de uso comienza cuando una cita no se concretó y el practicante a cargo registra el motivo, para que la secretaria gestione la reprogramación. |

**Flujo principal**

| Evento Actor | Evento Sistema |
|---|---|
| 1. El practicante marca la sesión como "No asistió" e indica el motivo. | 2. El sistema registra la solicitud y la envía a la bandeja de solicitudes de la secretaria. |
| 3. La secretaria revisa el motivo indicado y selecciona la opción de reagendar. | 4. El sistema muestra los horarios disponibles del profesional correspondiente. |
| 5. La secretaria selecciona la hora y autoriza el reagendamiento. | 6. El sistema confirma la acción, libera el horario original y registra la nueva reserva. |

**Escenarios Alternativos**

| Alternativa 1 | Si en el evento 3 la secretaria considera que el motivo no es válido, rechaza la solicitud; la reserva cambia a estado "Cancelado". |
|---|---|

| **Postcondición** | La reserva original queda liberada y disponible para otra persona; se genera una nueva reserva asociada al mismo Código de Caso. |
|---|---|

---

## SPRINT 5: MÓDULO DE CONTROL Y SEGUIMIENTO DE SESIONES

### CU-RS-01: Registrar Sesión

| Campo | Detalle |
|---|---|
| **Actor** | Responsable del servicio o Practicante asignado |
| **Precondición** | El actor inició sesión, tiene acceso al caso y la cita está agendada para la fecha correspondiente. |
| **Descripción** | El caso de uso comienza cuando el Responsable o el Practicante asignado atiende una sesión y registra la atención brindada. |

**Flujo principal**

| Evento Actor | Evento Sistema |
|---|---|
| 1. El actor selecciona el caso correspondiente a la cita del día. | 2. El sistema muestra la ficha de sesión. |
| 3. El actor registra tipo de atención y acciones realizadas. | 4. El sistema valida los datos ingresados. |
| | 5. El sistema asigna correlativo único y registra la sesión. |

**Escenarios Alternativos**

| Alternativa 1 | Si en el evento 3 el practicante selecciona "No asistencia", el caso se deriva al Sprint 4 (CU-RA-01, Reagendamiento), sin registrar tipo de atención ni acciones realizadas. |
|---|---|

| **Postcondición** | Queda registrada la nueva sesión, asociada al Código de Caso, con su número correlativo generado automáticamente por el sistema. |
|---|---|

### CU-CD-01: Cerrar Caso

| Campo | Detalle |
|---|---|
| **Actor** | Responsable del servicio |
| **Precondición** | El Responsable vigente del servicio inició sesión y el caso está activo. |
| **Descripción** | El Responsable determina que el proceso concluyó o que el caso debe derivarse a otro servicio. El Practicante no puede cerrar ni derivar. |

**Flujo principal**

| Evento Actor | Evento Sistema |
|---|---|
| 1. El Responsable selecciona el caso y accede al cierre. | 2. El sistema muestra estados de cierre válidos del catálogo, excluyendo «Derivado», que se gestiona con CU-DER-01. |
| 3. Selecciona el estado final y completa conclusión/diagnóstico y los datos requeridos. | 4. El sistema valida el estado y los campos requeridos. |
| | 5. El sistema solicita confirmar el cierre. |
| 6. El Responsable confirma. | 7. El sistema registra actor, fecha y estado final. |

**Escenarios Alternativos**

| Alternativa 1 | Si no se completó la conclusión/diagnóstico requerido, el sistema no permite continuar. La derivación a otro servicio se realiza mediante CU-DER-01. |
|---|---|

| **Postcondición** | El caso queda cerrado con el estado seleccionado y fecha de cierre. Para transferirlo a otro servicio se utiliza CU-DER-01. |
|---|---|

### CU-TOM-01: Tomar o asignar caso

| Campo | Detalle |
|---|---|
| **Actor** | Responsable del servicio |
| **Precondición** | El caso tiene una reserva Agendada, expediente creado y pertenece al servicio del Responsable. |
| **Descripción** | El Responsable toma el caso para atenderlo personalmente o lo asigna a un practicante de su servicio con disponibilidad en el horario de la cita. |

**Flujo principal**

| Evento Actor | Evento Sistema |
|---|---|
| 1. El Responsable abre la bandeja «Por tomar/asignar». | 2. El sistema lista los casos agendados sin asignación de atención. |
| 3. El Responsable elige atender el caso o seleccionar un practicante. | 4. El sistema comprueba pertenencia al servicio y disponibilidad del practicante. |
| 5. Confirma la toma/asignación. | 6. El sistema registra al responsable o practicante a cargo y actualiza la bandeja. |

| **Postcondición** | El caso queda atendido por el Responsable o asignado al practicante; el historial de asignaciones se conserva. |
|---|---|

### CU-DER-01: Derivar caso a otro servicio

| Campo | Detalle |
|---|---|
| **Actor** | Responsable del servicio origen |
| **Precondición** | El Responsable está autorizado para el servicio origen y el caso está activo. |
| **Descripción** | El Responsable remite el caso a otro servicio activo con responsable. La derivación conserva el historial del servicio origen y puede repetirse; no la puede realizar un Practicante. |

**Flujo principal**

| Evento Actor | Evento Sistema |
|---|---|
| 1. El Responsable elige «Derivar caso». | 2. El sistema presenta servicios destino que tengan responsable activo. |
| 3. El Responsable selecciona destino e indica motivo/observación. | 4. El sistema registra fecha, actor del token, origen, destino y motivo; cambia el estado del caso origen a «Derivado». |
| | 5. El sistema impide nuevas sesiones en el origen y presenta el caso al Responsable destino en «Derivados recibidos / Por tomar». |
| 6. El Responsable destino toma o asigna el caso mediante CU-TOM-01. | 7. Si el paciente requiere atención en destino, se registra una reserva por el flujo habitual; la Secretaria puede crearla si corresponde. |

| **Postcondición** | La derivación queda auditada y el historial del origen se conserva. El expediente es único por persona o por servicio según el modelo confirmado; esa cardinalidad requiere verificarse antes de implementar el diseño. |
|---|---|

### CU-MON-01: Monitorear Seguimiento de Casos

| Campo | Detalle |
|---|---|
| **Actor** | Responsable de Servicio |
| **Precondición** | El responsable debe tener su sesión iniciada. |
| **Descripción** | El caso de uso comienza cuando el responsable desea supervisar el avance de los casos de su servicio, sin necesidad de modificarlos. |

**Flujo principal**

| Evento Actor | Evento Sistema |
|---|---|
| 1. El responsable accede a la lista de casos de su servicio. | 2. El sistema muestra los casos con su estado actual (Activo, Cerrado por Alta, Derivado, Abandono) y su número de sesiones. |
| 3. El responsable selecciona un caso para ver el detalle. | 4. El sistema muestra el historial de sesiones del caso, en modo de solo lectura. |

**Escenarios Alternativos**

| Alternativa 1 | Si el Responsable intenta editar una sesión desde esta vista de monitoreo, el sistema conserva la vista como lectura. El registro de sesión, cierre y derivación siguen sus casos de uso correspondientes. |
|---|---|

| **Postcondición** | Ninguna; el caso de uso es de solo lectura. |
|---|---|

---

## SPRINT 6: MÓDULO DE REPORTES

### CU-GR-01: Generar Reporte de Atención

| Campo | Detalle |
|---|---|
| **Actor** | Administrador |
| **Precondición** | El administrador debe tener su sesión iniciada. |
| **Descripción** | El caso de uso comienza cuando el administrador requiere conocer la carga de atención de uno o varios servicios en un periodo determinado. |

**Flujo principal**

| Evento Actor | Evento Sistema |
|---|---|
| 1. El administrador selecciona el servicio y el periodo a consultar. | 2. El sistema consulta las sesiones y reservas registradas dentro de ese rango de fechas. |
| | 3. El sistema calcula el total de casos atendidos, sesiones realizadas e inasistencias, y muestra el resultado agrupado por servicio. |
| 4. El administrador solicita exportar el reporte. | 5. El sistema genera un archivo con los resultados mostrados. |

**Escenarios Alternativos**

| Alternativa 1 | Si en el evento 2 no existen registros dentro del periodo seleccionado, el sistema muestra un mensaje indicando que no hay datos disponibles para ese rango. |
|---|---|

| **Postcondición** | El reporte se genera a partir de información ya existente en el sistema; no se almacena de forma permanente y puede recalcularse en cualquier momento. |
|---|---|
