SISTEMA WEB PARA EL REGISTRO, RESERVA Y SEGUIMIENTO DE CASOS
CASO: IIIPP-UMSA

Proyecto de Grado para obtener el Título de Licenciatura en Informática
Mención Ingeniería de Sistemas Informáticos

POR: JUDHIT COYO QUISPE
TUTOR: M.SC. ALDO VALDEZ ALVARADO

LA PAZ – BOLIVIA
Septiembre, 2026

---

# ÍNDICE

1. INTRODUCCIÓN
2. ANTECEDENTES
   2.1. ANTECEDENTES INSTITUCIONALES
      2.1.1. MISIÓN
      2.1.2. VISIÓN
      2.1.3. ORGANIGRAMA
   2.2. ANTECEDENTES DE PROYECTOS SIMILARES
3. PLANTEAMIENTO DEL PROBLEMA
   3.1. PROBLEMA CENTRAL
   3.2. PROBLEMAS SECUNDARIOS
4. DEFINICIÓN DE OBJETIVOS
   4.1. OBJETIVO GENERAL
   4.2. OBJETIVOS ESPECÍFICOS
5. JUSTIFICACIÓN
   5.1. JUSTIFICACIÓN ECONÓMICA
   5.2. JUSTIFICACIÓN SOCIAL
   5.3. JUSTIFICACIÓN TECNOLÓGICA
6. ALCANCES Y LÍMITES
   6.1. ALCANCES
   6.2. LÍMITES
7. APORTES
   7.1. PRÁCTICO
   7.2. TEÓRICO
8. METODOLOGÍA
   8.1. METODOLOGÍA DE INVESTIGACIÓN
   8.2. METODOLOGÍA DE INGENIERÍA
9. MARCO TEÓRICO
   9.1. INGENIERÍA DE SOFTWARE
      9.1.1. LA INGENIERÍA DE SOFTWARE COMO TECNOLOGÍA MULTICAPA
      9.1.2. EL PROCESO DE SOFTWARE
      9.1.3. INGENIERÍA DE REQUERIMIENTOS
   9.2. METODOLOGÍA DE DESARROLLO DE SOFTWARE
      9.2.1. METODOLOGÍAS TRADICIONALES
      9.2.2. METODOLOGÍAS ÁGILES
   9.3. METODOLOGÍA ÁGIL SCRUM
      9.3.1. ROLES DE SCRUM
      9.3.2. EVENTOS DE SCRUM
      9.3.3. ARTEFACTOS DE SCRUM
   9.4. METODOLOGÍA UWE
   9.5. FASES DE LA METODOLOGÍA UWE
   9.6. MODELOS DE DISEÑO EN UWE
10. ÍNDICE TENTATIVO
11. CRONOGRAMA DE AVANCE
12. BIBLIOGRAFÍA
ANEXOS

---

# 1. INTRODUCCIÓN

En el ámbito universitario, la digitalización de procesos administrativos y de atención es una tendencia que se ha consolidado en los últimos años. Diversas unidades de la Universidad Mayor de San Andrés han implementado sistemas de información orientados a optimizar la gestión de casos, tal como el Sistema de Información de Registro y Seguimiento de Casos de Violencia, aplicado por el Internado Rotatorio de la Carrera de Medicina de la Facultad de Medicina, Enfermería, Nutrición y Tecnología Médica (FMENT-UMSA, 2023). Iniciativas como esta reflejan una necesidad institucional más amplia: contar con herramientas tecnológicas que garanticen eficiencia, trazabilidad y continuidad en la atención a la comunidad universitaria.

En este contexto, el Instituto de Investigación, Interacción y Posgrado de Psicología (IIIPP), dependiente de la Carrera de Psicología de la Universidad Mayor de San Andrés, ofrece múltiples servicios especializados: Psicología Clínica y Salud, Orientación Vocacional y Proyecto de Vida, Evaluación e Intervención en Psicología Educativa, Intervención y Rehabilitación Neurocognitiva, Observatorio de Cultura de Paz y Lucha Contra la Violencia, y el Programa SLIM-UMSA Psicología (IIIPP-UMSA, 2026).

Sin embargo, a diferencia de la experiencia de digitalización observada en otras unidades de la propia universidad, la gestión de la atención en los servicios del IIIPP se realiza actualmente de forma manual: el registro de las personas atendidas, la coordinación de horarios entre el responsable de cada servicio y el paciente, y el seguimiento de los casos a lo largo de las sesiones se llevan a cabo de manera independiente entre sí, sin integrarse en una base de datos única. A esto se suma que el personal responsable de cada servicio, así como los estudiantes practicantes de Trabajo Dirigido, tienen carácter eventual y no permanente, dado que su designación cambia de una gestión académica a otra, lo que genera dificultades para dar continuidad a la información de un caso cuando dicho personal es reemplazado (A. Cardozo, comunicación personal, 11 de agosto de 2026).

Por lo tanto, el presente proyecto consistirá en desarrollar una alternativa tecnológica que permita al IIIPP gestionar el registro, la reserva y el seguimiento de la atención de las personas que acuden a sus distintos servicios.

---

# 2. ANTECEDENTES

## 2.1. ANTECEDENTES INSTITUCIONALES

El Instituto de Investigación, Interacción y Posgrado de Psicología (IIIPP) surge como continuidad del Centro Integral de Servicios Psicológicos (CISP), creado en 1986 con el propósito de coordinar convenios interinstitucionales y supervisar pasantías y prácticas profesionales. A lo largo de su desarrollo, el CISP amplió sus funciones hacia la orientación vocacional, la atención psicológica y la capacitación, consolidándose como un espacio académico de servicio. En 2003, tras un foro facultativo dedicado a la investigación, se inició el proceso de jerarquización que culminó en 2013 con su reconocimiento oficial como Instituto, respaldado por reglamento y plan estratégico propios (IIIPP-UMSA, 2026).

Actualmente, el IIIPP funciona en la Casa "Dr. René Calderón Soria", ubicada en la zona de Sopocachi, y se ha convertido en un referente institucional de la Carrera de Psicología de la UMSA. Ofrece servicios de consultorio psicológico, programas de orientación vocacional, capacitación y formación continua, además de investigación aplicada y posgrados. Su atención está dirigida tanto a estudiantes de psicología como a la comunidad universitaria y al público en general, con horarios establecidos de lunes a viernes (IIIPP-UMSA, 2026).

### 2.1.1. MISIÓN

"El Instituto de Investigación, interacción y postgrado de Psicología promueve la investigación, la formación de investigadores en el tercer nivel y la formación especializada de cuarto nivel capaces de producir conocimientos científicos y estrategias de interacción social que respondan a las demandas biopsicosociales de la comunidad boliviana generando publicaciones con propuestas y soluciones innovadoras. Promoviendo una cultura de investigación dentro de la Carrera y el sistema de la educación superior." (IIIPP-UMSA, 2026)

### 2.1.2. VISIÓN

"Aspiramos llegar a ser una comunidad académica de investigación, interacción social y post grado en red que construye el pensamiento y la práctica psicológica boliviana promoviendo la interculturalidad y el desarrollo humano sostenible con incidencia en el ámbito local, nacional e internacional." (IIIPP-UMSA, 2026)

### 2.1.3. ORGANIGRAMA

El organigrama del IIIPP se representa en la Figura 1.

*Figura 1. Organigrama IIIPP*
*Fuente: A. Cardozo (comunicación personal, 11 de agosto de 2026), con base en el Reglamento Interno del IIIPP.*

> ⚠️ Nota para el autor: el organigrama proviene del Reglamento Interno del IIIPP, documento que no se tuvo a disposición de forma directa; por ello se cita como comunicación personal. Si el IIIPP proporciona posteriormente el documento oficial (nombre exacto del reglamento y número de resolución de aprobación), reemplazar esta cita por la referencia institucional correspondiente y adjuntar el reglamento como Anexo.

**Reglas de negocio identificadas** (a incorporar en el desarrollo del sistema, según A. Cardozo, comunicación personal, 11 de agosto de 2026):

1. Cada servicio cuenta con un único responsable, cuya designación cambia de gestión en gestión, y con estudiantes practicantes de Trabajo Dirigido de permanencia igualmente eventual.
2. Puede haber más de un profesional o practicante atendiendo en el mismo horario, dentro de un mismo servicio.
3. La reserva de una cita debe realizarse con una anticipación mínima de 24 horas y máxima de 30 días.
4. El reagendamiento de una cita procede únicamente cuando existe un motivo válido autorizado por la secretaria; solicitudes repetidas o sin justificación clara dificultan el control de la agenda.
5. La coordinación del horario de atención se acuerda entre el responsable del servicio y el solicitante o paciente; el pago del servicio se gestiona a través del sistema institucional de cobros de la universidad, fuera del sistema propuesto en esta primera etapa.
6. El solicitante o paciente debe recibir, por WhatsApp o correo electrónico, la confirmación de su reserva.
7. El administrador del sistema debe poder visualizar las agendas de todos los servicios, con el número de atenciones realizadas por día o por semana.
8. El practicante es el único responsable de registrar y modificar la información de las sesiones de un caso; el responsable del servicio únicamente puede visualizar dicha información, sin editarla.

## 2.2. ANTECEDENTES DE PROYECTOS SIMILARES

En la Universidad Mayor de San Andrés (UMSA) se han desarrollado proyectos de grado similares al presente trabajo, los cuales se detallan a continuación.

**Título:** Sistema web para el registro y control de la Veterinaria "Don Gato"
**Autor:** Dávila de la Riva, J. A.
**Año:** 2021
**Resumen:** El proyecto tiene como propósito automatizar el registro y control de pacientes, citas y servicios clínicos, centralizando la información de propietarios y mascotas en una plataforma segura y accesible. Se desarrolló bajo la metodología ágil Scrum, organizando el trabajo en sprints con entregas parciales y pruebas continuas; se aplicó el paradigma orientado a objetos, modelando procesos mediante diagramas UML; se emplearon herramientas como Laravel, PHP, MySQL, Visual Studio Code y DBeaver; y se utilizaron técnicas de normalización de base de datos, autenticación y encriptación de usuarios, y pruebas de caja negra.

**Título:** Sistema web de administración, control y gestión de historiales clínicos. Caso: Consultorio Dental Ortho-Braes
**Autor:** Mamani Nina, D. V.
**Año:** 2022
**Resumen:** El proyecto digitaliza y optimiza la gestión de la información clínica de los pacientes, permitiendo registrar, almacenar, consultar y actualizar historiales médicos, y controlar citas, pagos y tratamientos odontológicos. Se fundamenta en una investigación aplicada de enfoque descriptivo, con métodos inductivo-deductivo y técnicas de entrevistas y cuestionarios para el levantamiento de requisitos. Emplea la metodología ágil Scrum organizada en sprints, y la técnica de modelado **UWE** basada en UML (casos de uso, diagramas de clases, modelos navegacionales). Herramientas: Node.js, Express.js, Angular, Angular Material, PrimeNG, Bootstrap 4, Sequelize, MySQL, servidor Apache. Calidad evaluada bajo la norma ISO/IEC 9126.

**Título:** Software de historial clínico para el primer nivel de atención en salud. Caso: Centro de Salud "1ro de Mayo"
**Autor:** Fernández Vargas, R. G.
**Año:** 2023
**Resumen:** Digitaliza y optimiza la gestión de historiales médicos, garantizando acceso rápido y seguro a la información de pacientes. Desarrollado bajo metodología Scrum con sprints y retroalimentación constante, y modelado mediante la técnica **UWE**. Herramientas: XAMPP, PHP, MySQL, Laravel. Técnicas de normalización de bases de datos, autenticación de usuarios y pruebas de caja negra.

**Título:** Software de historial clínico y citas médicas. Caso: Centro de Salud Bajo San Pedro
**Autor:** Cusi Ticona, O.
**Año:** 2023
**Resumen:** Digitaliza y optimiza la gestión de pacientes, registrando información clínica y coordinando citas médicas mediante una base de datos única. Aplica la metodología ágil Kanban, la técnica de modelado **UWE**, y criterios de calidad del modelo McCall.

**Título:** Sistema Web Integrado para el control de clientes y odontólogos, citas e historial para la clínica dental Odonto Paz
**Autor:** Mamani Gutiérrez, A. C.
**Año:** 2023
**Resumen:** Optimiza el registro de pacientes, la agenda de citas y el control de historiales clínicos, antes realizados de forma manual. Aplica la metodología ágil Scrum en sprints iterativos y la técnica de modelado **UWE**. Calidad evaluada bajo el estándar ISO/IEC 25010.

**Título:** Software de control y registro de citas e historiales clínicos. Caso: Clínica Dental Cardent
**Autor:** Quisbert Mamani, L. S.
**Año:** 2023
**Resumen:** Digitaliza el registro de usuarios, la programación de citas y el acceso a historiales clínicos, organizando horarios disponibles y evitando choques de citas. Aplica la metodología Scrumban (combinación de Scrum y Kanban). Herramientas: Visual Studio Code, PHP, JavaScript, CSS, HTML, Bootstrap, MySQL, Asana. Calidad evaluada con la métrica McCall.

> Nota: cuatro de los seis antecedentes revisados (Ortho-Braes, "1ro de Mayo", Bajo San Pedro y Odonto Paz) emplean la técnica de modelado **UWE**, lo que confirma que es la técnica más utilizada en este tipo de proyectos dentro de la Carrera de Informática de la UMSA, y respalda su elección para el presente trabajo. Ninguno de los seis antecedentes, sin embargo, aborda un contexto de múltiples servicios dentro de una misma institución ni de personal con carácter eventual, condiciones propias del IIIPP.

---

# 3. PLANTEAMIENTO DEL PROBLEMA

Según lo señalado por el coordinador del instituto, el registro de pacientes se realiza de forma personal por cada responsable de servicio, sin un mecanismo único que centralice dicha información; cada servicio almacena sus datos y resultados mediante hojas de cálculo independientes. La coordinación de horarios, por su parte, se realiza directamente entre el responsable del servicio y la persona atendida a través de WhatsApp, sin que dicho acuerdo quede registrado en ningún sistema. La posibilidad de reagendar una cita está condicionada a que exista un motivo válido autorizado por la secretaria; sin embargo, cuando se solicitan cambios sin justificación clara o de manera repetida, se dificulta el control de la agenda y se generan inconsistencias en los registros, ocasionando pérdida de tiempo para el profesional y limitando la eficiencia del servicio. Asimismo, indicó que el personal responsable de cada servicio cambia anualmente, mientras que la permanencia de los estudiantes practicantes de Trabajo Dirigido no sigue un criterio definido, lo que dificulta mantener la continuidad del seguimiento de los casos cuando dicho personal es reemplazado (A. Cardozo, comunicación personal, 11 de agosto de 2026).

Se requiere, en consecuencia, el desarrollo de una alternativa tecnológica que centralice el registro actualmente disperso entre servicios, ordene la coordinación de horarios y permita dar continuidad al seguimiento de los casos atendidos en la institución.

## 3.1. PROBLEMA CENTRAL

¿De qué manera se puede controlar el registro, la reserva y el seguimiento de los casos de las personas atendidas en los servicios de Psicología Clínica, Orientación Vocacional, Psicología Educativa y Rehabilitación Neurocognitiva del IIIPP – UMSA, durante la gestión 2026?

## 3.2. PROBLEMAS SECUNDARIOS

1. La coordinación de horarios entre el responsable de cada servicio y la persona atendida se realiza mediante WhatsApp, lo que ocasiona falta de visibilidad de los tiempos disponibles.
2. Cuando una persona atendida tiene asignado un horario específico y no asiste a la cita por un imprevisto sin avisar con anticipación, ese espacio de atención se pierde, ya que no existe un control adecuado para reasignarlo a otra persona interesada, lo que genera vacíos en la programación y ocasiona pérdida de tiempo para el profesional.
3. Cada responsable registra los datos de manera independiente en hojas de cálculo, lo que dispersa la información y dificulta el acceso rápido y ordenado a los casos atendidos.
4. El personal responsable cambia cada gestión académica y los estudiantes practicantes no permanecen de forma estable, lo que ocasiona la pérdida de continuidad en el seguimiento de los casos cuando ocurren reemplazos de personal.
5. Al no existir un sistema único de registro, no se pueden generar estadísticas claras sobre la cantidad de casos atendidos por día, semana o mes, lo que limita la capacidad de evaluar la carga de trabajo de los servicios y afecta la planificación y la toma de decisiones.

---

# 4. DEFINICIÓN DE OBJETIVOS

## 4.1. OBJETIVO GENERAL

Desarrollar un sistema web para el registro, la reserva y el seguimiento de casos de los servicios de Psicología Clínica, Orientación Vocacional, Psicología Educativa y Rehabilitación Neurocognitiva del IIIPP – UMSA, que permita reducir la pérdida de continuidad en el seguimiento de los casos atendidos.

## 4.2. OBJETIVOS ESPECÍFICOS

1. Establecer un mecanismo de reserva de horarios que evidencie la disponibilidad de tiempos de atención de cada servicio, sustituyendo la coordinación informal por WhatsApp.
2. Establecer el control de reagendación de citas que permita liberar y reasignar oportunamente los espacios de atención no utilizados.
3. Centralizar el registro de los casos atendidos por cada servicio, de modo que sea consultable de forma ordenada.
4. Registrar el seguimiento de la atención brindada en cada sesión, mediante el estado del caso y el número correlativo de sesión, de forma que sea consultable independientemente del profesional o practicante a cargo.
5. Generar reportes estadísticos de los casos atendidos por periodo (día, semana, mes) que permitan evaluar la carga de trabajo de cada servicio.

---

# 5. JUSTIFICACIÓN

## 5.1. JUSTIFICACIÓN ECONÓMICA

La implementación del sistema reduce el tiempo que se pierde en la agenda de cada servicio al no contar con un control adecuado de reagendación, lo que permite un mejor aprovechamiento de las horas de atención disponibles del personal responsable y de los practicantes. Al evitar que esos espacios no se reasignen a otra persona, se busca optimizar el tiempo de atención sin necesidad de incrementar personal ni infraestructura física. Asimismo, al centralizar el registro que actualmente se dispersa en hojas de cálculo independientes, se reducen los tiempos administrativos destinados a buscar o reconstruir la información de un caso, liberando ese tiempo para la atención directa.

## 5.2. JUSTIFICACIÓN SOCIAL

El sistema beneficia directamente a las personas que solicitan y reciben atención en los servicios del IIIPP, al garantizar que el seguimiento de su caso no se pierda cuando cambia el profesional o practicante a cargo, dado que este personal no es permanente. También beneficia al personal responsable de cada servicio y a los estudiantes practicantes de Trabajo Dirigido, quienes contarán con información ordenada y disponible para dar continuidad a los casos que reciben.

## 5.3. JUSTIFICACIÓN TECNOLÓGICA

El proyecto aplica un conjunto de tecnologías orientadas al desarrollo de aplicaciones web modernas: Vue como framework para construir la interfaz, Node.js como entorno de ejecución del backend, y Docker para empaquetar y desplegar el sistema, lo que facilita su instalación, mantenimiento y crecimiento futuro. Estas tecnologías se combinan con la metodología ágil Scrum para organizar el desarrollo por sprints, y con la técnica de modelado UWE, orientada específicamente a aplicaciones web, para estructurar el diseño del sistema. Su aplicación es pertinente en la medida en que el IIIPP no dispone actualmente de una solución digital equivalente.

---

# 6. ALCANCES Y LÍMITES

## 6.1. ALCANCES

Los alcances del sistema web para el registro, la reserva y el seguimiento de casos de los servicios de Psicología Clínica, Orientación Vocacional, Psicología Educativa y Rehabilitación Neurocognitiva del IIIPP – UMSA se muestran a continuación.

- **Módulo de registro**: registro de los datos de admisión y clasificación de solicitantes y pacientes de los cuatro servicios con atención mediante citas.
- **Módulo de programación de citas**: selección de servicio, profesional y horario disponible, y reserva de la cita con una anticipación mínima de 24 horas y máxima de 30 días.
- **Módulo de reagendamiento**: liberación y reasignación de una cita ya reservada, previa autorización de la secretaria.
- **Módulo de seguimiento de casos**: registro de la atención por sesión y el estado del caso, con edición exclusiva del practicante y visualización para el responsable del servicio.
- **Módulo de notificaciones**: envío de la confirmación de la reserva al solicitante o paciente por WhatsApp o correo electrónico.
- **Módulo de administración**: visualización de las agendas de todos los servicios y el número de atenciones registradas por día o semana.

## 6.2. LÍMITES

- No se automatizará el procesamiento del pago del servicio; este se gestionará a través del sistema institucional de cobros de la universidad.
- No se incluirá al Programa SLIM ni al Observatorio de Cultura de Paz, al no generar citas individuales.
- No se incluirá una aplicación móvil nativa.
- El sistema no incluirá módulos de evaluación clínica especializada (por ejemplo, pruebas psicométricas o instrumentos de diagnóstico); únicamente el registro del seguimiento de la atención.

---

# 7. APORTES

## 7.1. PRÁCTICO

Implementación del sistema web para el IIIPP-UMSA que permite el registro, la reserva y el seguimiento de los casos atendidos en los servicios de Psicología Clínica, Orientación Vocacional, Psicología Educativa y Rehabilitación Neurocognitiva, sustituyendo el manejo manual y disperso de la información actualmente realizado mediante hojas de cálculo y coordinación por WhatsApp.

## 7.2. TEÓRICO

El proyecto adapta y combina la metodología ágil Scrum con la técnica de modelado UWE, articulando ambos enfoques en un solo proceso de trabajo: Scrum organiza el desarrollo en sprints con entregas parciales y retroalimentación continua, mientras que UWE aporta la estructura para modelar los procesos, la navegación y la arquitectura propios de una aplicación web. Esta combinación constituye el resultado de ajustar ambos enfoques a las particularidades del IIIPP.

---

# 8. METODOLOGÍA

## 8.1. METODOLOGÍA DE INVESTIGACIÓN

La presente investigación se desarrolla bajo un paradigma cualitativo, siguiendo el método científico como procedimiento general para la generación de conocimiento. El tipo de investigación es, en una primera etapa, exploratorio, dado que no existe en el IIIPP un sistema previo ni información sistematizada sobre el problema planteado; conforme se caracterizan los procesos actuales de registro, coordinación de horarios y seguimiento de casos, la investigación deviene en descriptiva, al detallar las condiciones, reglas de negocio y actores involucrados en dichos procesos. Como instrumento de investigación se emplea la entrevista semiestructurada, aplicada al personal del IIIPP.

## 8.2. METODOLOGÍA DE INGENIERÍA

Para el desarrollo del presente trabajo se aplican los métodos, técnicas y herramientas necesarias para su ejecución. Se emplea la metodología ágil Scrum para organizar el trabajo en iteraciones cortas o sprints, y la técnica UWE (UML-based Web Engineering) para el modelado de la navegación y presentación del sistema web.

Las herramientas tecnológicas utilizadas son: Vue.js, Vuetify, Node.js, NestJS, Docker, PostgreSQL, Visual Studio Code, DBeaver; y JMeter como herramienta de control de calidad.

---

# 9. MARCO TEÓRICO

## 9.1. INGENIERÍA DE SOFTWARE

Para Pressman (2010), la Ingeniería de Software se define adaptando el estándar IEEE 610.12 como "la aplicación de un enfoque sistemático, disciplinado y cuantificable al desarrollo, operación y mantenimiento del software; es decir, la aplicación de la ingeniería al software" (p. 6).

### 9.1.1. LA INGENIERÍA DE SOFTWARE COMO TECNOLOGÍA MULTICAPA

La Ingeniería de Software es una tecnología multicapa basada en un compromiso con la calidad. Según Pressman (2010), esta disciplina se compone de cuatro capas fundamentales, tal como se muestra en la Figura 3: un enfoque de calidad (*a quality focus*), que constituye la base o cimiento de todo el proceso, dado que la gestión de la calidad sostiene cualquier esfuerzo de ingeniería; el proceso (*process*), que actúa como el elemento que une todas las capas y define la guía para el desarrollo racional y oportuno del software; los métodos (*methods*), que indican cómo construir el software mediante tareas de comunicación, análisis de requerimientos, diseño, modelado, construcción de código y pruebas; y las herramientas (*tools*), que proporcionan soporte automatizado o semiautomatizado al proceso y a los métodos, tales como entornos de desarrollo, herramientas CASE y control de versiones.

*Figura 3. Capas de la ingeniería de software*
*Fuente: adaptado de Pressman (2010).*

### 9.1.2. EL PROCESO DE SOFTWARE

Pressman (2010) establece que todo proceso de desarrollo de software se compone de cinco actividades marco: la comunicación, entendida como la colaboración con los stakeholders para reunir los requisitos del sistema; la planeación, que elabora la hoja de ruta técnica; el modelado, que crea modelos conceptuales del sistema; la construcción, que combina la generación de código con las pruebas; y el despliegue, que entrega el software y recoge la retroalimentación del usuario para futuras iteraciones.

### 9.1.3. INGENIERÍA DE REQUERIMIENTOS

Para Pressman (2010), la Ingeniería de Requisitos es un proceso sistemático dividido en siete etapas: concepción, en la que se define el alcance inicial del proyecto; indagación o elicitación, mediante entrevistas y reuniones con las personas usuarias; elaboración, con el modelado formal de la información obtenida; negociación, que prioriza los requisitos según las restricciones del proyecto; especificación, que documenta formalmente los requisitos; validación, que revisa que el documento refleje fielmente las necesidades del cliente; y gestión de requisitos, que controla los cambios a lo largo del proyecto.

## 9.2. METODOLOGÍA DE DESARROLLO DE SOFTWARE

Una metodología de desarrollo de software es un conjunto estructurado de procedimientos, técnicas, herramientas y documentación que guían la construcción de un sistema informático (Pressman, 2010). Estas metodologías se clasifican principalmente en dos paradigmas: tradicionales y ágiles.

### 9.2.1. METODOLOGÍAS TRADICIONALES

También conocidas como orientadas al plan, se caracterizan por una planificación exhaustiva desde el inicio y priorizan la documentación y el seguimiento secuencial de fases (Pressman, 2010). Entre sus principales exponentes se destacan el Modelo en Cascada, propuesto originalmente por Royce (1970, como se citó en Pressman, 2010), en el que las fases de análisis, diseño, codificación y pruebas se ejecutan de manera secuencial; el Modelo Incremental, que divide el sistema en funciones independientes entregadas en incrementos sucesivos (Pressman, 2010); el Modelo en Espiral, propuesto por Boehm (1988, como se citó en Pressman, 2010), centrado en el análisis y gestión de riesgos en cada iteración; y el Proceso Unificado de Rational (RUP), descrito por Jacobson et al. (1999, como se citó en Pressman, 2010), organizado en las fases de Inicio, Elaboración, Construcción y Transición.

### 9.2.2. METODOLOGÍAS ÁGILES

Las metodologías ágiles proponen un enfoque iterativo e incremental centrado en el valor entregado, la colaboración con el cliente y la adaptación continua al cambio (Pressman, 2010). Entre sus principales marcos de trabajo se encuentran Scrum, desarrollado por Schwaber y Sutherland (2020), donde el desarrollo se divide en ciclos de tiempo fijo denominados Sprints; Extreme Programming (XP), centrada en la calidad del código y prácticas como la programación en parejas y la integración frecuente (Beck, 2000, como se citó en Pressman, 2010); Kanban, enfocado en la gestión visual del flujo de trabajo continuo (Anderson, 2010, como se citó en Pressman, 2010); y el Desarrollo Guiado por Características (FDD), centrado en construir el software mediante funciones cortas especificadas desde la perspectiva del usuario (De Luca & Coad, 1999, como se citó en Pressman, 2010).

## 9.3. METODOLOGÍA ÁGIL SCRUM

Scrum es un marco de trabajo ágil utilizado para el desarrollo de productos complejos, cuyo propósito no es entregar el producto completo desde el primer intento, sino construirlo de manera progresiva a través de ciclos cortos de trabajo en los que se revisa constantemente lo avanzado y se ajusta lo necesario (Schwaber & Sutherland, 2020). A diferencia de los enfoques tradicionales, en los que primero se planifica todo el proyecto y luego se ejecuta de principio a fin, Scrum asume que no todos los requerimientos pueden conocerse por completo desde el inicio, por lo que resulta preferible construir, probar y corregir en pequeños incrementos antes de avanzar al siguiente (Scrum.org, 2020).

### 9.3.1. ROLES DE SCRUM

El equipo Scrum está conformado por tres roles complementarios: el Product Owner, quien decide qué se construye primero y se asegura de que cada decisión aporte el mayor valor posible al negocio (Schwaber & Sutherland, 2020); el Scrum Master, quien facilita las reuniones, fomenta la colaboración y elimina los obstáculos que puedan frenar el avance del equipo (Schwaber & Sutherland, 2020); y los Developers, quienes se comprometen a construir en cada Sprint un incremento del producto que funcione y pueda usarse (Scrum.org, 2020).

### 9.3.2. EVENTOS DE SCRUM

Scrum se estructura alrededor de cinco eventos: el Sprint, un período de duración fija (normalmente de 2 a 4 semanas) durante el cual el equipo construye una parte funcional del producto (Schwaber & Sutherland, 2020); el Sprint Planning, reunión en la que el equipo decide qué se entregará en el periodo y cómo (Scrum.org, 2020); el Daily Scrum, una reunión diaria breve en la que el equipo revisa su avance y ajusta el plan (Schwaber & Sutherland, 2020); el Sprint Review, realizado al final del Sprint para mostrar lo logrado y recibir retroalimentación (Scrum.org, 2020); y la Sprint Retrospective, que cierra el Sprint con un espacio para mejorar la calidad y efectividad del trabajo del equipo en los siguientes ciclos (Schwaber & Sutherland, 2020).

### 9.3.3. ARTEFACTOS DE SCRUM

Scrum define tres artefactos: el Product Backlog, la lista ordenada de todo lo que el producto necesita (Schwaber & Sutherland, 2020); el Sprint Backlog, que contiene el objetivo del Sprint, los elementos seleccionados del Product Backlog y el plan para cumplirlos (Scrum.org, 2020); y el Incremento, el resultado usable que el equipo entrega al final de cada Sprint, el cual debe cumplir con la Definición de Terminado acordada por el equipo (Schwaber & Sutherland, 2020). Estos tres elementos —roles, eventos y artefactos— se articulan en un ciclo continuo que se repite Sprint tras Sprint, tal como se muestra en la Figura 2, permitiendo incorporar de manera progresiva las mejoras derivadas de cada incremento entregado al IIIPP.

*Figura 2. Marco de trabajo Scrum*
*Fuente: adaptado de Scrum.org (2020).*

## 9.4. METODOLOGÍA UWE

La metodología UWE (UML-based Web Engineering), desarrollada principalmente por Nora Koch y su equipo en la Universidad Ludwig-Maximilians de Múnich, es un marco de trabajo orientado a objetos y guiado por modelos, diseñado específicamente para el desarrollo de aplicaciones web complejas, personalizadas y adaptativas (Koch & Kraus, 2002). UWE extiende el estándar UML mediante el uso de perfiles UML (estereotipos, valores etiquetados y restricciones OCL) para representar la estructura, los mecanismos de navegación, la interfaz de usuario y los procesos propios de un entorno web (Koch & Kraus, 2002). Entre sus pilares fundamentales se encuentra la separación de conceptos, que distingue claramente el contenido de la aplicación, las rutas de navegación, la arquitectura de presentación y la lógica de procesos, así como su base en estándares como UML, MOF y XMI, que permiten la transformación semiautomática de modelos y la generación de código (Koch & Kraus, 2002).

## 9.5. FASES DE LA METODOLOGÍA UWE

El ciclo de desarrollo en UWE abarca desde la captura de requisitos hasta el mantenimiento posterior al despliegue del sistema web (Koch & Kraus, 2002). Comprende el análisis de requisitos, mediante diagramas de Casos de Uso Web; el diseño del sistema, dividido en el modelado conceptual, de navegación, de presentación y de procesos; la codificación e implementación, que transforma los modelos UML/UWE en tecnologías web; las pruebas, que verifican el funcionamiento, los enlaces y la usabilidad de las interfaces; el despliegue, correspondiente a la publicación del sistema en producción; y el mantenimiento, que actualiza los modelos conforme evoluciona el sistema.

## 9.6. MODELOS DE DISEÑO EN UWE

UWE aborda la complejidad de las aplicaciones web mediante cuatro modelos interrelacionados (Koch & Kraus, 2002): el Modelo Conceptual, que representa la información y los datos del dominio mediante diagramas de clases UML; el Modelo de Navegación, que define la estructura de nodos, enlaces, menús e índices de navegación; el Modelo de Presentación, que describe cómo se visualizan las clases de navegación en la interfaz gráfica; y el Modelo de Procesos, que representa la lógica de negocio y los flujos de trabajo ejecutados por las personas usuarias dentro del sistema web.

---

# 10. ÍNDICE TENTATIVO

**Capítulo 1 – Marco Introductorio**
1. Marco Introductorio
   1.1. Introducción
   1.2. Antecedentes (1.2.1. Antecedentes de la institución; 1.2.2. Proyectos similares)
   1.3. Planteamiento del Problema (1.3.1. Problema central; 1.3.2. Problemas secundarios)
   1.4. Definición de Objetivos (1.4.1. Objetivo general; 1.4.2. Objetivos específicos)
   1.5. Justificación (1.5.1. Económica; 1.5.2. Social; 1.5.3. Tecnológica)
   1.6. Alcances y Límites
   1.7. Aportes (1.7.1. Práctico; 1.7.2. Teórico)
   1.8. Metodología (1.8.1. De investigación; 1.8.2. De ingeniería)

**Capítulo 2 – Marco Teórico**
2.1. Ingeniería de Software
2.2. Metodología de Desarrollo de Software
2.3. Metodología Ágil Scrum
2.4. Metodología UWE

**Capítulo 3 – Marco Aplicativo**
3.1. Introducción
3.2. Pre-Game
   3.2.1. Asignación de Roles (Scrum)
   3.2.2. Product Backlog e Historias de Usuario (Scrum)
   3.2.3. Análisis de Requerimientos
   3.2.4. Modelo de Casos de Uso Web (UWE — modelo de requisitos)
   3.2.5. Modelo Conceptual / de Contenido (UWE — diagrama de clases)
   3.2.6. Modelo de Base de Datos
3.3. Game
   3.3.1. Sprint 1: Configuración del Entorno de Desarrollo
   3.3.2. Sprint 2: Registro de Casos (Modelo de Navegación y Presentación UWE)
   3.3.3. Sprint 3: Reserva y Coordinación de Horarios (Modelo de Procesos, Navegación y Presentación UWE)
   3.3.4. Sprint 4: Seguimiento de Sesiones (Modelo de Procesos y Presentación UWE)
   3.3.5. Sprint 5: Notificaciones y Reportes (Modelo de Procesos y Presentación UWE)
   3.3.6. Sprint 6: Integración y Ajustes Finales
3.4. Post-Game (pruebas de integración, retrospectiva final, cierre del incremento)
3.5. Pruebas (funcionales de caja negra; carga y rendimiento con JMeter)

**Capítulo 4 – Calidad y Seguridad**
4.1. Factores de Seguridad
4.2. Seguridad en Base de Datos
4.3. Copias de Seguridad
4.4. Seguridad de Autenticación de Usuarios
4.5. Seguridad del Sistema
4.6. Calidad del Software

**Capítulo 5 – Análisis Costo-Beneficio**
5.1. Introducción
5.2. Costo del Sistema (Modelo COCOMO II; Costo de desarrollo, implantación y elaboración del sistema; Costo total)
5.3. Beneficios

**Capítulo 6 – Conclusiones y Recomendaciones**
6.1. Conclusiones
6.2. Recomendaciones
7. Bibliografía
8. Anexos

---

# 11. CRONOGRAMA DE AVANCE

*Del 1 de agosto al 1 de diciembre de 2026*

| Actividad | Duración (días) | Contenido según la metodología |
|---|---|---|
| Redacción del Capítulo II – Marco Teórico | 14 | Investigación y redacción de los fundamentos de Ingeniería de Software, Scrum y UWE |
| Pre-Game (roles, historias de usuario, requerimientos, casos de uso, modelo de base de datos) | 14 | Definición del Product Backlog, historias de usuario y modelo de datos (Tablas 1 a 5) |
| **GAME – EJECUCIÓN** | | |
| Sprint 1: Configuración del entorno de desarrollo | 7 | Instalación y configuración de NestJS, Vue, Vuetify, Docker y PostgreSQL |
| Sprint 2: Registro de casos | 16 | UWE: modelo de navegación y presentación del módulo de registro. Implementación del registro de solicitantes/pacientes y clasificación por servicio |
| Sprint 3: Reserva y coordinación de horarios | 17 | UWE: modelo de procesos (ventana de reserva), navegación y presentación. Implementación del módulo de horarios y reagendamiento |
| Sprint 4: Seguimiento de sesiones | 20 | UWE: modelo de procesos y presentación de la ficha de sesión. Implementación de la bitácora de sesiones, estado del caso y roles de edición/visualización |
| Sprint 5: Notificaciones y reportes | 15 | UWE: modelo de procesos de notificación y presentación del panel de reportes. Implementación del envío por WhatsApp/correo y reportes estadísticos |
| Sprint 6: Integración y ajustes finales | 14 | Integración de los módulos de los sprints 2 a 5, corrección de observaciones |
| Post-Game | 14 | Pruebas de carga con JMeter, pruebas de usabilidad y cierre del incremento |
| Redacción del Capítulo IV – Calidad y Seguridad | 20 | Documentación de los controles de seguridad y auditoría implementados |
| Redacción del Capítulo V – Conclusiones y Recomendaciones | 7 | Cierre del documento final |

---

# 12. BIBLIOGRAFÍA

Anderson, D. J. (2010). *Kanban: Successful evolutionary change for your technology business*. Blue Hole Press. Citado en Pressman, R. S. (2010). *Ingeniería del software: Un enfoque práctico* (7.ª ed.). McGraw-Hill / Interamericana de España.

Beck, K. (2000). *Extreme programming explained: Embrace change*. Addison-Wesley Professional. Citado en Pressman, R. S. (2010). *Ingeniería del software: Un enfoque práctico* (7.ª ed.). McGraw-Hill / Interamericana de España.

Boehm, B. W. (1988). A spiral model of software development and enhancement. *IEEE Computer, 21*(5), 61–72. Citado en Pressman, R. S. (2010). *Ingeniería del software: Un enfoque práctico* (7.ª ed.). McGraw-Hill / Interamericana de España.

De Luca, J., & Coad, P. (1999). *Feature-driven development*. Prentice Hall. Citado en Pressman, R. S. (2010). *Ingeniería del software: Un enfoque práctico* (7.ª ed.). McGraw-Hill / Interamericana de España.

Facultad de Medicina, Enfermería, Nutrición y Tecnología Médica [FMENT-UMSA]. (2023). *Lanzamiento oficial del Sistema de Información Registro y Seguimiento de Casos de Violencia aplicado por el Internado Rotatorio de la Carrera de Medicina*. https://fment.umsa.bo/es/noticias/-/asset_publisher/dHISKHRPMZkC/content/lanzamiento-oficial-del-sistema-de-informacion-registro-y-seguimiento-de-casos-de-violencia-aplicado-por-el-internado-rotatorio-de-la-carrera-de-medic/339242

Instituto de Investigación, Interacción y Posgrado de Psicología [IIIPP-UMSA]. (2026). *Inicio*. https://iiipp.umsa.bo/es/inicio

Instituto de Investigación, Interacción y Posgrado de Psicología [IIIPP-UMSA]. (2026). *IIIPP - Psicología*. https://psicologia.umsa.bo/es/iiipp

Jacobson, I., Booch, G., & Rumbaugh, J. (1999). *The unified software development process*. Addison-Wesley. Citado en Pressman, R. S. (2010). *Ingeniería del software: Un enfoque práctico* (7.ª ed.). McGraw-Hill / Interamericana de España.

Kendall, K. E., & Kendall, J. E. (2011). *Análisis y diseño de sistemas* (8.ª ed.). Pearson Educación.

Koch, N., & Kraus, A. (2002). The web engineering process UWE. *Proceedings of the 2nd International Workshop on Web Oriented Software Technology (IWWOST 2002)*, 45–50. https://www.pst.ifi.lmu.de/Forschung/projekte/uwe/uwe.pdf

Pressman, R. S. (2010). *Ingeniería del software: Un enfoque práctico* (7.ª ed.). McGraw-Hill / Interamericana de España.

Royce, W. W. (1970). Managing the development of large software systems: Concepts and techniques. *Proceedings of IEEE WESCON, 26*(8), 1–9. Citado en Pressman, R. S. (2010). *Ingeniería del software: Un enfoque práctico* (7.ª ed.). McGraw-Hill / Interamericana de España.

Schwaber, K., & Sutherland, J. (2020). *La guía de Scrum: Las reglas del juego*. Scrum.org. https://scrumguides.org/

Scrum.org. (2020). *What is Scrum?*. https://www.scrum.org/resources/what-is-scrum

---

# ANEXOS

**Anexo N.° 1 — Formulario de Registro de Entrevista** (respaldo de las citas de comunicación personal a A. Cardozo, 11 de agosto de 2026).

**Anexo N.° 2 — Reglamento Interno del IIIPP** (organigrama institucional) — pendiente de incorporar una vez que la institución proporcione el documento oficial.