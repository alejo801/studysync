# Registro de pruebas: tabla de casos y pruebas de la IA

Proyecto: StudySync.AI
Estudiante: Luis Alejandro Perez Ordoñez
Fecha: 2026-11-22

## 1. Tabla de casos

### Regla 1: `calcularResumenProgreso` — Cálculo de KPIs y estado académico general

**Regla completa (el oráculo):** Dada una lista de tareas del estudiante (cada una con `urgencia` `"alta" | "media" | "baja"` y `completada` booleano):
- `total` es la cantidad total de tareas; `completadas` es la cantidad con `completada === true`; `pendientes` es `total - completadas`.
- `urgentes` cuenta únicamente las tareas **pendientes** (`completada === false`) cuya `urgencia === "alta"`. Las tareas urgentes ya completadas no se cuentan como pendientes urgentes.
- `porcentaje` es `(completadas / total) * 100` redondeado al entero más cercano (`Math.round`), o `0` si `total === 0`.
- `estadoGeneral` es `"sin_tareas"` si `total === 0`; `"al_dia"` si `porcentaje === 100`; `"en_riesgo"` si `urgentes >= 2` o `porcentaje < 50`; y `"en_progreso"` en cualquier otro caso.

| Técnica | Partición o límite | Entrada | Esperado | Prueba que lo cubre |
|---|---|---|---|---|
| Límite inferior | Lista vacía (0 tareas) | `[]` | `{ total: 0, completadas: 0, pendientes: 0, urgentes: 0, porcentaje: 0, estadoGeneral: "sin_tareas" }` | `calcularResumenProgreso > lista vacía devuelve ceros y estado sin_tareas` |
| Partición válida | Avance < 50% con redondeo decimal (1/3 = 33.33%) | 1 completada, 2 pendientes (0 altas) | `{ total: 3, completadas: 1, pendientes: 2, urgentes: 0, porcentaje: 33, estadoGeneral: "en_riesgo" }` | `calcularResumenProgreso > 1 de 3 completadas redondea porcentaje a 33% y marca en_riesgo` |
| Límite de borde | Exactamente 50% de avance y 1 urgente pendiente (+ 1 alta completada) | 2 completadas (1 alta, 1 baja), 2 pendientes (1 alta, 1 media) | `{ total: 4, completadas: 2, pendientes: 2, urgentes: 1, porcentaje: 50, estadoGeneral: "en_progreso" }` | `calcularResumenProgreso > exactamente 50% completadas y 1 urgente pendiente devuelve en_progreso` |
| Límite de borde | Exactamente 2 urgentes pendientes con >= 50% de avance | 2 completadas, 2 pendientes ambas con urgencia `"alta"` | `{ total: 4, completadas: 2, pendientes: 2, urgentes: 2, porcentaje: 50, estadoGeneral: "en_riesgo" }` | `calcularResumenProgreso > 2 urgentes pendientes disparan en_riesgo incluso con 50% de avance` |
| Límite superior | 100% de tareas completadas | 3 tareas completadas (alta, media, baja) | `{ total: 3, completadas: 3, pendientes: 0, urgentes: 0, porcentaje: 100, estadoGeneral: "al_dia" }` | `calcularResumenProgreso > todas las tareas completadas (100%) devuelve estado al_dia` |

**Ambigüedades encontradas:** La historia original no especificaba si una tarea con urgencia `"alta"` que ya estaba marcada como completada seguía sumando al contador de urgentes del Dashboard, ni qué estado mostrar cuando `total === 0`. Se resolvió que `urgentes` representa solo alertas pendientes activas y que una lista vacía devuelve `"sin_tareas"` (no `"en_riesgo"`).

---

### Regla 2: `validarRecordatorio` — Validación de anticipación de recordatorios

**Regla completa (el oráculo):** Recibe `minutosAnticipacion` y `horasParaEntrega` (`number | null`):
- `minutosAnticipacion` debe ser un número entero finito entre `1` y `10080` (7 días). De lo contrario lanza `RecordatorioInvalidoError`.
- Si `horasParaEntrega !== null`, debe ser `> 0`; si es `<= 0` lanza `RecordatorioInvalidoError` (tarea vencida). Además, `minutosAnticipacion` no puede superar `horasParaEntrega * 60` (de lo contrario lanza `RecordatorioInvalidoError`).
- Formato de salida: múltiplos exactos de `1440` se expresan en días (`"1 día antes"`, `"7 días antes"`); múltiplos exactos de `60` se expresan en horas (`"1 hora antes"`, `"2 horas antes"`); el resto se expresa en minutos (`"1 minuto antes"`, `"59 minutos antes"`).

| Técnica | Partición o límite | Entrada | Esperado | Prueba que lo cubre |
|---|---|---|---|---|
| Límite inferior válido | Mínimo permitido (1 minuto) | `minutos = 1, horasEntrega = 2` | `"1 minuto antes"` | `validarRecordatorio > límite inferior 1 minuto devuelve '1 minuto antes'` |
| Límite de cambio de unidad | Último valor en minutos antes de horas | `minutos = 59, horasEntrega = 2` | `"59 minutos antes"` | `validarRecordatorio > 59 minutos se mantiene en minutos` |
| Límite de cambio de unidad | Primer valor en horas exactas | `minutos = 60, horasEntrega = 1` | `"1 hora antes"` | `validarRecordatorio > 60 minutos devuelve '1 hora antes'` |
| Partición válida | Minutos no múltiplos de 60 | `minutos = 90, horasEntrega = 3` | `"90 minutos antes"` | `validarRecordatorio > 90 minutos devuelve '90 minutos antes'` |
| Límite contra entrega | Recordatorio igual al tiempo restante | `minutos = 120, horasEntrega = 2` | `"2 horas antes"` | `validarRecordatorio > 120 minutos con exactamente 2 horas restantes es válido` |
| Límite de cambio de unidad | Primer valor en días exactos | `minutos = 1440, horasEntrega = 48` | `"1 día antes"` | `validarRecordatorio > 1440 minutos devuelve '1 día antes'` |
| Límite superior válido | Máximo permitido (7 días = 10080 min) | `minutos = 10080, horasEntrega = null` | `"7 días antes"` | `validarRecordatorio > límite superior 10080 minutos sin fecha devuelve '7 días antes'` |
| Partición inválida (límite) | Valor en cero (justo debajo de 1) | `minutos = 0, horasEntrega = 5` | `RecordatorioInvalidoError` | `validarRecordatorio > 0 minutos lanza RecordatorioInvalidoError` |
| Partición inválida | Valor negativo | `minutos = -15, horasEntrega = 5` | `RecordatorioInvalidoError` | `validarRecordatorio > -15 minutos lanza RecordatorioInvalidoError` |
| Partición inválida (límite) | Un minuto por encima del máximo (10081) | `minutos = 10081, horasEntrega = null` | `RecordatorioInvalidoError` | `validarRecordatorio > 10081 minutos lanza RecordatorioInvalidoError` |
| Partición inválida | Valor decimal no entero | `minutos = 15.5, horasEntrega = 4` | `RecordatorioInvalidoError` | `validarRecordatorio > minutos decimales (15.5) lanzan RecordatorioInvalidoError` |
| Partición inválida (límite) | Tarea vencida en el borde (`0` horas) | `minutos = 10, horasEntrega = 0` | `RecordatorioInvalidoError` | `validarRecordatorio > horasParaEntrega en 0 lanza RecordatorioInvalidoError por tarea vencida` |
| Partición inválida (límite) | Un minuto mayor al tiempo restante | `minutos = 121, horasEntrega = 2` | `RecordatorioInvalidoError` | `validarRecordatorio > 121 minutos cuando faltan 2 horas supera el tiempo restante` |

**Ambigüedades encontradas:** No estaba definido cómo formatear valores intermedios como `90` minutos (si `"1.5 horas antes"` o `"90 minutos antes"`). Se definió mantener enteros exactos en minutos cuando no sean múltiplos exactos de 60, evitando decimales ambiguos en la interfaz.

---

### Regla 3: `evaluarPrioridadNotificacion` — Decisión combinada de envío de alertas

**Regla completa (el oráculo):** Recibe una `TareaEstado` y `modoSilencio` (`boolean`). Si `titulo.trim() === ""` lanza `TareaInvalidaError`. Si es válida, decide la acción combinando tres condiciones:
- **C1:** Tarea pendiente (`!completada`).
- **C2:** Tarea crítica (`urgencia === "alta"` o `horasRestantes < 24`).
- **C3:** Modo silencio activo (`modoSilencio === true`).

#### Tabla de decisión (8 combinaciones simplificadas a 5 reglas)

| Regla | C1: Pendiente (`!completada`) | C2: Crítica (`alta` o `< 24h`) | C3: Modo silencio | Acción esperada | Prueba que lo cubre |
|---|---|---|---|---|---|
| **R1** | Falso | No importa (V/F) | No importa (V/F) | `"omitir"` | `evaluarPrioridadNotificacion > R1a` y `R1b` |
| **R2** | Verdadero | Verdadero | Falso | `"enviar_ahora"` | `evaluarPrioridadNotificacion > R2a` y `R2b` |
| **R3** | Verdadero | Verdadero | Verdadero | `"programar"` | `evaluarPrioridadNotificacion > R3` |
| **R4** | Verdadero | Falso | Falso | `"programar"` | `evaluarPrioridadNotificacion > R4` |
| **R5** | Verdadero | Falso | Verdadero | `"omitir"` | `evaluarPrioridadNotificacion > R5` |

| Técnica | Partición o límite | Entrada | Esperado | Prueba que lo cubre |
|---|---|---|---|---|
| Tabla de decisión (R1) | Tarea completada (crítica y no crítica) | `completada: true`, `alta` y `baja` | `"omitir"` | `evaluarPrioridadNotificacion > R1a` / `R1b` |
| Tabla de decisión (R2) | Pendiente con urgencia alta sin silencio | `completada: false, urgencia: "alta", horas: 50, silencio: false` | `"enviar_ahora"` | `evaluarPrioridadNotificacion > R2a` |
| Límite de borde (R2) | Un hora antes del límite de 24h (`23h`) | `completada: false, urgencia: "media", horas: 23, silencio: false` | `"enviar_ahora"` | `evaluarPrioridadNotificacion > R2b` |
| Tabla de decisión (R3) | Pendiente crítica con modo silencio activo | `completada: false, urgencia: "alta", horas: 5, silencio: true` | `"programar"` | `evaluarPrioridadNotificacion > R3` |
| Límite de borde (R4) | Exactamente en el borde de `24h` sin silencio | `completada: false, urgencia: "media", horas: 24, silencio: false` | `"programar"` | `evaluarPrioridadNotificacion > R4` |
| Tabla de decisión (R5) | Pendiente no crítica con modo silencio activo | `completada: false, urgencia: "baja", horas: null, silencio: true` | `"omitir"` | `evaluarPrioridadNotificacion > R5` |
| Partición inválida | Título vacío o solo espacios | `titulo: "   "` | `TareaInvalidaError` | `evaluarPrioridadNotificacion > un título vacío o solo con espacios lanza TareaInvalidaError` |

**Ambigüedades encontradas:** La regla inicial no aclaraba qué ocurría si una tarea urgente vencía dentro de poco pero el usuario tenía activo el modo silencio. Se acordó no perder la alerta sino encolarla (`"programar"`) en lugar de descartarla (`"omitir"`).

---

## 2. Pruebas de la IA descartadas o corregidas

**Prompt usado:** Prompt de generación de suite unitaria parametrizada a partir de las reglas de negocio y tablas de casos de `StudySync.AI` (ver Entradas 10 y 11 de `bitacora_ia.md`).

| Prueba generada | Decisión | Por qué | En su lugar |
|---|---|---|---|
| `expect(calcularResumenProgreso(tareas)).toBeDefined()` | Descartada | Débil: pasa incluso si la función devuelve `{}` o cálculos erróneos | `expect(resultado).toEqual({ total: 4, completadas: 2, pendientes: 2, urgentes: 1, porcentaje: 50, estadoGeneral: "en_progreso" })` |
| Prueba donde una tarea con `urgencia: "alta"` y `completada: true` esperaba `urgentes: 2` | Corregida | El esperado salió de suponer que todas las tareas altas cuentan, contradiciendo la regla (solo pendientes urgentes) | Se ajustó el esperado a `urgentes: 1` según la regla del oráculo |
| Caso duplicado `validarRecordatorio(30, 5)` junto a `validarRecordatorio(45, 5)` | Descartada | Redundante: ambos pertenecen a la misma partición válida de minutos sin tocar ningún límite | Se conservó `59` (borde inferior a `60`) y `90` (múltiplo no entero de hora) |
| Prueba con `expect(() => validarRecordatorio(0, 5)).toThrow()` sin tipo de error | Corregida | Débil: aceptaría cualquier `TypeError` o error genérico | `expect(() => validarRecordatorio(0, 5)).toThrow(RecordatorioInvalidoError)` y validación del mensaje exacto |

---

## 3. Romper el código a propósito

Se introdujeron 4 mutaciones controladas en `src/gestionTareas.ts`, ejecutando `npm test` después de cada cambio y revirtiendo con `git restore src/gestionTareas.ts`:

| Cambio introducido | Archivo y línea | ¿Alguna prueba falló? | Qué hice |
|---|---|---|---|
| Cambiar `porcentaje < UMBRAL_PORCENTAJE_RIESGO` por `porcentaje <= UMBRAL_PORCENTAJE_RIESGO` | `src/gestionTareas.ts:89` | Sí, falló `calcularResumenProgreso > exactamente 50% completadas y 1 urgente pendiente devuelve en_progreso` (devolvió `"en_riesgo"`) | Revertí con `git restore`; la suite ya protege el borde exacto del 50% |
| Cambiar `minutosAnticipacion > MAX_RECORDATORIO_MINUTOS` por `minutosAnticipacion >= MAX_RECORDATORIO_MINUTOS` | `src/gestionTareas.ts:119` | Sí, falló `validarRecordatorio > límite superior 10080 minutos sin fecha devuelve '7 días antes'` (lanzó `RecordatorioInvalidoError`) | Revertí con `git restore`; el límite superior de 7 días quedó verificado |
| Quitar `else` en `else if (tarea.urgencia === "alta")` para contar urgentes ya completadas | `src/gestionTareas.ts:76` | Sí, fallaron `exactamente 50% completadas...` y `calcula correctamente el resumen sobre el fixture sintético...` | Revertí con `git restore`; se confirmó que no cuenta tareas terminadas como urgentes |
| Cambiar `tarea.horasRestantes < HORAS_ALERTA_INMEDIATA` por `<=` | `src/gestionTareas.ts:182` | En la primera ejecución no falló porque solo probábamos `23` y `50` horas | Agregué el caso límite `R4: pendiente urgencia media con exactamente 24 horas y sin silencio -> programar`, comprobé que falló con `<=` y revertí con `git restore` |

---

## 4. Datos de prueba

**Origen:** Sintéticos generados con IA en el fixture `crearFixtureTareasSinteticas()` dentro de `tests/gestionTareas.test.ts` (ver Entrada 12 de `bitacora_ia.md`). Confirmo que no hay datos de personas reales ni números telefónicos reales (se emplearon prefijos ficticios `300 000 0101` a `310 000 0404` y contexto académico local de Neiva / Huila).

**Casos difíciles incluidos:**
- **Tildes y diéresis:** `"Cálculo Integral"`, `"Ética Profesional"`, `"Constitución Política"`, `"Física Óptica"`.
- **Letra ñ:** `"Diseño de Señales y Sistemas (Prof. Peña Muñoz)"`.
- **Apóstrofos:** `"Regla de L'Hôpital"`, `"Informe O'Connor"`.
- **Texto vacío / solo espacios:** `titulo: "   "` para verificar el lanzamiento de `TareaInvalidaError`.
- **Valores en cero:** lista vacía (`0` tareas) en `calcularResumenProgreso`, `minutos = 0` y `horasParaEntrega = 0` en `validarRecordatorio`, y `horasRestantes: 0` en el fixture sintético.