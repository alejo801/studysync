# Informe final del proyecto integrador

**Proyecto:** StudySync.AI — Gestor de tareas y entregas para estudiantes con asistente de IA  
**Estudiante:** Luis Alejandro Perez Ordoñez  
**Repositorio:** https://github.com/alejo801/studysync  
**Fecha:** 2026-11-26

## 1. Resumen

Los estudiantes reciben avisos de talleres, quices y trabajos por WhatsApp, Q10 y la plataforma universitaria, lo que provoca que olviden fechas de entrega. Para solucionar esto desarrollé StudySync.AI, una aplicación que centraliza las tareas académicas. El estudiante pega el mensaje del docente y la IA extrae el título, la materia, la fecha límite, la plataforma y la urgencia. La aplicación organiza las tareas en una agenda con recordatorios para evitar olvidos. Utilicé Claude como apoyo en todas las etapas del desarrollo: requisitos, diseño, programación, pruebas y automatización. Verifiqué los resultados con una encuesta real de estudiantes y corregí errores de diseño y seguridad. Finalmente, configuré GitHub Actions para ejecutar 28 pruebas unitarias, todas aprobadas.
## 2. Problema y usuario

El usuario objetivo son estudiantes universitarios de pregrado que cursan varias asignaturas simultáneamente. Según una encuesta aplicada a 4 estudiantes reales ([Requisitos_S3.pdf](docs/Requisitos_S3.pdf)), los avisos de tareas llegan dispersos por la plataforma de la universidad (50 %), WhatsApp (25 %) y Q10 (25 %). Actualmente, la mitad de esos estudiantes anota las fechas en las notas del celular (50 %) y la otra mitad intenta acordarse de memoria sin anotar nada (50 %). Como resultado, al 75 % se le pasó al menos una entrega en el último mes (y a la mitad se le pasaron entre 2 y 3 trabajos), obteniendo malas notas porque las plataformas institucionales no envían avisos oportunos.

El estudiante necesita centralizar sus pendientes sin tener que digitar cada campo a mano, identificar qué entrega vence primero según su nivel de urgencia (`alta`, `media`, `baja`), corregir posibles fallos de interpretación antes de confirmar la tarea, recibir recordatorios previos al vencimiento y marcar las actividades que ya entregó. El detalle completo del problema se encuentra en la propuesta inicial ([propuesta_s2.pdf](docs/propuesta_s2.pdf)) y en el documento de requisitos ([Requisitos_S3.pdf](docs/Requisitos_S3.pdf)).

## 3. La IA en el ciclo de vida

| Módulo y fase | Qué hiciste con IA | Herramienta | Evidencia (enlace) | Cómo verificaste |
|---|---|---|---|---|
| 1. Fundamentos | Redactar la propuesta inicial de StudySync.AI definiendo el problema de los avisos regados en varios canales, el alcance de la IA y la meta de acierto en 20 mensajes. | Claude (Anthropic) | [docs/propuesta_s2.pdf](docs/propuesta_s2.pdf) | Revisando que el problema tuviera ejemplos reales de mensajes y definiendo una meta medible de acierto. |
| 2. Requisitos | Convertir las respuestas de la encuesta y las pantallas del prototipo en 6 necesidades con cita, 10 historias de usuario (Gherkin), 4 requisitos no funcionales y priorización MoSCoW. | Claude (Anthropic) | [docs/Requisitos_S3.pdf](docs/Requisitos_S3.pdf) | Comparando cada historia con los gráficos de la encuesta para quitar lo que la IA inventó y revisando que los *Must* no pasaran del 60 % (quedaron en 50 %). |
| 3. Diseño | Comparar 3 opciones de arquitectura, dibujar los diagramas C4 (contexto y contenedores), escribir la decisión principal (ADR-001), el modelo de base de datos y 6 rutas de API. | Claude (Anthropic) | [docs/Diseno_S4.pdf](docs/Diseno_S4.pdf) | Verificando que cada parte del diagrama saliera de una historia de usuario, revisando los pesos de la tabla y protegiendo la clave de la IA en el servidor. |
| 4. Código | Programar en TypeScript (paso a paso con TDD) las funciones que extraen los datos del mensaje (`extraerTarea.ts`) y ordenan la agenda (`gestionTareas.ts`), y revisar fallos de seguridad. | Claude / Cursor | [src/extraerTarea.ts](src/extraerTarea.ts)<br>[src/gestionTareas.ts](src/gestionTareas.ts)<br>[revision_seguridad.md](revision_seguridad.md) | Haciendo primero las pruebas que fallan y luego el código que las pasa, usando ESLint para bloquear errores de tipos (`any`) y revisando riesgos de seguridad. |
| 5. Pruebas | Crear el plan de pruebas con casos normales, casos límite, pruebas de mutación (dañando el código a propósito) y 28 pruebas automáticas en Jest. | Claude / Jest | [registro_pruebas.md](registro_pruebas.md)<br>[tests/extraerTarea.test.ts](tests/extraerTarea.test.ts)<br>[tests/gestionTareas.test.ts](tests/gestionTareas.test.ts) | Dañando el código a propósito (4 mutantes) para comprobar que las pruebas sí atraparan los errores y mejorando las pruebas que estaban muy flojas. |
| 6. Operación | Configurar un flujo automático (pipeline en GitHub Actions) para que cada vez que suba código se corran solas las revisiones de estilo y las 28 pruebas. | GitHub Actions / Claude | [.github/workflows/ci.yml](.github/workflows/ci.yml)<br>[Ejecución CI #1](https://github.com/alejo801/studysync/actions/runs/45750386479) | Revisando en GitHub que todo corriera en un servidor limpio y terminara en verde (`Success` en 59 segundos). |

## 4. Verificación: lo que la IA hizo mal y cómo lo encontraste

### Caso 1: La IA inventó reglas que nadie pidió y puso mal una fecha en Requisitos

- **Fase:** Requisitos (Módulo 2, Semana 3)
- **Qué propuso la IA:** Cuando le pedí que armara el documento de requisitos a partir de la encuesta y el prototipo, Claude escribió como requisitos confirmados una regla de urgencia fija (menos de 48 horas = alta), recordatorios de «2 horas antes» y «1 día antes», y puso en el prototipo la fecha «Jueves 24 Oct» ([Requisitos_S3.pdf](docs/Requisitos_S3.pdf), sección 7).
- **Qué estaba mal:** Ninguno de los estudiantes encuestados pidió avisos 2 horas antes ni reglas de 48 horas. Además, revisé el calendario real de 2026 y el 24 de octubre cae sábado, no jueves. Si dejaba eso así, estaría inventando requisitos que el cliente nunca dijo.
- **Cómo lo detectaste:** Revisando una por una las historias contra las respuestas reales de Google Forms y mirando el calendario del año 2026.
- **Qué hiciste:** Aclaré en el documento que esos tiempos eran supuestos míos y los pasé a la lista de preguntas para el cliente (`P-01`), dejé funciones extra como voz o Google Calendar como opcionales (*Could* en `P-07` y `P-08`) y corregí las fechas de los ejemplos al calendario real (como jueves `29/10/2026`). Evidencia en [docs/Requisitos_S3.pdf](docs/Requisitos_S3.pdf).

### Caso 2: La IA agregó un inicio de sesión que nadie pidió y dejó expuesta la clave de la API en Diseño

- **Fase:** Diseño (Módulo 3, Semana 4)
- **Qué propuso la IA:** Al armar los diagramas y el documento de arquitectura, Claude metió un panel de estadísticas que estaba en el prototipo y escribió la frase «el ingreso se delega a Google», además de plantear opciones donde el navegador web hablaba directo con los servicios externos ([Diseno_S4.pdf](docs/Diseno_S4.pdf), secciones 3 y 7).
- **Qué estaba mal:** Ninguna de las 10 historias de usuario pedía inicio de sesión con Google ni estadísticas. Además, si la página web en el celular llamaba directo al modelo de IA, cualquiera podría ver y robar nuestra clave secreta de la API.
- **Cómo lo detectaste:** Comprobando que cada caja del diagrama tuviera una historia de usuario que la respaldara y revisando dónde iba a quedar guardada la clave de la IA.
- **Qué hiciste:** Borré el panel de estadísticas y el inicio de sesión con Google, dejé definido en el `ADR-001` que solo el servidor backend se comunica con la IA, Google Calendar y notificaciones, y actualicé los diagramas C4 y el código Mermaid. Evidencia en [docs/Diseno_S4.pdf](docs/Diseno_S4.pdf).

### Caso 3: Riesgo de manipulación de mensajes, código inseguro (`any`) y pruebas flojas en Código y Pruebas

- **Fase:** Código y Pruebas (Módulos 4 y 5, Semanas 6 y 7)
- **Qué propuso la IA:** En las primeras versiones del código, el mensaje del estudiante se pegaba directo dentro de la instrucción para la IA sin protección (`H-06`), se usaba el tipo `any` al leer la respuesta sin revisar si venía dañada (`H-07`), y una prueba solo revisaba `expect(resultado).toBeDefined()`, además de contar mal las tareas urgentes porque incluía las que ya estaban entregadas (`M-02` en [registro_pruebas.md](registro_pruebas.md)).
- **Qué estaba mal:** Si alguien escribía `</mensaje>` dentro del texto, podía engañar a la IA para que obedeciera otras órdenes (*Prompt Injection*); usar `any` podía romper el programa si la IA respondía mal; y una prueba con `toBeDefined()` pasaba en verde aunque los datos estuvieran vacíos o equivocados.
- **Cómo lo detectaste:** Revisando el código con la guía de seguridad OWASP LLM Top 10 ([revision_seguridad.md](revision_seguridad.md)), activando reglas estrictas en ESLint y haciendo pruebas de mutación donde 2 de 4 errores artificiales no fueron detectados al principio ([registro_pruebas.md](registro_pruebas.md), sección 3).
- **Qué hiciste:** Limpié las

## 5. Estado final del sistema

- **Arquitectura y aplicación funcional:** Aplicación web y móvil adaptable desarrollada con **Ionic + Angular** en el frontend (`studysync-ionic`) conectada a un servidor backend y base de datos (`ADR-001` en [docs/Diseno_S4.pdf](docs/Diseno_S4.pdf)). La interfaz visual cuenta con módulo de ingreso, espacio de trabajo (`workspace`), tema claro/oscuro, centro de notificaciones, exportación de agenda a PDF, Word y Excel, y el servicio `AsistenteAiService` para interpretar mensajes y comandos. En paralelo, el núcleo lógico puro en TypeScript (`src/extraerTarea.ts` y `src/gestionTareas.ts`) está aislado en este repositorio para ejecutar pruebas automatizadas, validación de seguridad y CI/CD de forma independiente.
- **Funcionalidades terminadas (historias *Must*):**
  - `HU-01` (*Must* — **Terminada**): Leer un mensaje informal y sacar título, materia, fecha límite, plataforma y urgencia, calculando la urgencia según las horas que faltan y avisando si el mensaje no tiene ninguna tarea (`sin_tarea`) o si falla el servicio (`error_servicio`).
  - `HU-02` (*Must* — **Terminada**): Permitir corregir o editar cualquier dato de la tarjeta antes de guardarla en la agenda (`editarTarea`).
  - `HU-03` (*Must* — **Terminada**): Ordenar automáticamente las tareas desde la más urgente hasta la menos urgente (`alta`, `media`, `baja`) y por fecha más cercana (`ordenarPorUrgencia`), además de contar cuántas pendientes hay por urgencia.
  - `HU-07` (*Must* — **Terminada**): Marcar una tarea como entregada (`marcarCompletada`) y separar las pendientes de las completadas (`filtrarPorEstado`).
- **Pruebas:** 28 pruebas unitarias automáticas en Jest repartidas en tres archivos ([tests/extraerTarea.test.ts](tests/extraerTarea.test.ts) con 10 pruebas, [tests/extraerTarea.revision.test.ts](tests/extraerTarea.revision.test.ts) con 5 pruebas de seguridad y errores, y [tests/gestionTareas.test.ts](tests/gestionTareas.test.ts) con 13 pruebas de la agenda). Todas pasan al 100 % y se ejecutan solas en GitHub Actions: [CI StudySync.AI #1](https://github.com/alejo801/studysync/actions/runs/45750386479).
- **Pendientes:**
  - `HU-06` (*Must* — **Pendiente de despliegue**): El diseño de recordatorios en la base de datos (`tabla Recordatorio`) y la interfaz del centro de notificaciones ya existen, pero quedó pendiente configurar un servicio programado (cron/push) en servidor en la nube para enviar alertas automáticas cuando la app esté cerrada.
  - Historias *Should* y *Could* (`HU-04`, `HU-05`, `HU-08`, `HU-09`, `HU-10`): Dictado por voz, lectura automática de capturas de pantalla (OCR) y sincronización directa con Google Calendar, dejadas para una siguiente versión tras priorizar las funcionalidades principales.

## 6. Reflexión ética y legal

| Principio | Decisión en mi proyecto | Evidencia |
|---|---|---|
| Datos personales (Ley 1581 de 2012) | Pedí permiso antes de usar las respuestas de los 4 estudiantes encuestados y no guardé nombres reales, cédulas ni teléfonos. En las pruebas y bitácoras solo usé nombres y mensajes inventados. | [docs/Requisitos_S3.pdf](docs/Requisitos_S3.pdf) (§1)<br>[registro_pruebas.md](registro_pruebas.md) (§4) |
| Sesgo | Probé el sistema con mensajes de distintas materias y plataformas (Q10, Moodle, WhatsApp, Teams) para verificar que la IA no asumiera siempre la misma plataforma por defecto. | [tests/extraerTarea.test.ts](tests/extraerTarea.test.ts) |
| Transparencia | La IA nunca guarda una tarea por su cuenta: primero muestra los datos en una tarjeta para que el estudiante los revise y los corrija si algo quedó mal (`HU-02`). | [docs/Diseno_S4.pdf](docs/Diseno_S4.pdf) (§6)<br>[src/gestionTareas.ts](src/gestionTareas.ts) |
| Responsabilidad | Revisé todo lo que generó la IA (requisitos, diagramas, código y pruebas) y dejé registrado en Git cada fallo que encontré y cómo lo arreglé. | [bitacora_ia.md](bitacora_ia.md)<br>[revision_seguridad.md](revision_seguridad.md) |
| Propiedad intelectual y política de uso | Documenté en la bitácora los 12 bloques de prompts que usé con IA durante el proyecto y nunca envié contraseñas, claves de API ni datos privados a los chatbots. | [bitacora_ia.md](bitacora_ia.md)<br>[docs/propuesta_s2.pdf](docs/propuesta_s2.pdf) |

El dilema ético más importante del proyecto fue decidir cuánta autonomía darle a la IA cuando el mensaje del profesor viene incompleto o confuso. Si hubiera dejado que la IA guardara las tareas automáticamente sin preguntar, la aplicación parecería más rápida, pero si se inventaba una fecha o confundía la plataforma de entrega, el estudiante podía perder una nota real por confiar en el sistema. Lo resolví obligando a que el estudiante siempre tenga la última palabra: la IA solo sugiere los datos en una tarjeta editable, deja la fecha en blanco (`null`) si no la encuentra y exige confirmación antes de guardar la tarea en la agenda (`HU-02`).

## 7. Aprendizajes

Al terminar este seminario aprendí a trabajar con IA de forma ordenada y verificable: a escribir prompts claros con límites medibles, a auditar requisitos contra lo que realmente dijeron los usuarios para no dejar pasar inventos de la IA, a tomar decisiones de diseño justificadas, a programar con pruebas primero (TDD), a dañar mi propio código para comprobar si mis pruebas sirven (mutación) y a automatizar todo con GitHub Actions.

Al principio confié demasiado en lo bien escritas que se veían las respuestas de la IA: acepté requisitos que nadie pidió, fechas mal calculadas, funciones extra en los diagramas y pruebas muy básicas (`toBeDefined`) que daban la falsa impresión de que todo estaba bien. Si volviera a iniciar el proyecto, haría entrevistas más completas desde la primera semana para no tener que suponer datos, escribiría las pruebas exigentes antes de pedir código y configuraría GitHub Actions y ESLint desde el primer día.

## 8. Anexos

- **Bitácora de uso de IA completa:** [bitacora_ia.md](bitacora_ia.md)
- **Plan y registro de pruebas:** [registro_pruebas.md](registro_pruebas.md)
- **Revisión de seguridad:** [revision_seguridad.md](revision_seguridad.md)
- **Pipeline de Integración Continua (GitHub Actions):** [.github/workflows/ci.yml](.github/workflows/ci.yml) — [Última ejecución en verde](https://github.com/alejo801/studysync/actions/runs/45750386479)
- **Documentos de módulos previos:**
  - Módulo 1 (Fundamentos — Propuesta inicial del proyecto): [docs/propuesta_s2.pdf](docs/propuesta_s2.pdf)
  - Módulo 2 (Requisitos — Encuesta, historias y trazabilidad): [docs/Requisitos_S3.pdf](docs/Requisitos_S3.pdf)
  - Módulo 3 (Diseño — Alternativas, diagramas C4, ADR-001, base de datos y API): [docs/Diseno_S4.pdf](docs/Diseno_S4.pdf)