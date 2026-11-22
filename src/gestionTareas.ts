export type Urgencia = "alta" | "media" | "baja";

export type EstadoGeneral = "sin_tareas" | "al_dia" | "en_riesgo" | "en_progreso";

export type AccionNotificacion = "enviar_ahora" | "programar" | "omitir";

export interface TareaEstado {
  id: string;
  titulo: string;
  materia: string;
  urgencia: Urgencia;
  completada: boolean;
  horasRestantes?: number | null;
  telefonoContacto?: string;
}

export interface ResumenProgreso {
  total: number;
  completadas: number;
  pendientes: number;
  urgentes: number;
  porcentaje: number;
  estadoGeneral: EstadoGeneral;
}

/** Se lanza cuando los minutos o el tiempo de entrega de un recordatorio son inválidos. */
export class RecordatorioInvalidoError extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = "RecordatorioInvalidoError";
  }
}

/** Se lanza cuando una tarea no cumple las condiciones mínimas de validez. */
export class TareaInvalidaError extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = "TareaInvalidaError";
  }
}

const MIN_RECORDATORIO_MINUTOS = 1;
const MAX_RECORDATORIO_MINUTOS = 7 * 24 * 60; // 10080 minutos (7 días)
const MINUTOS_POR_HORA = 60;
const MINUTOS_POR_DIA = 24 * 60;
const UMBRAL_URGENTES_RIESGO = 2;
const UMBRAL_PORCENTAJE_RIESGO = 50;
const HORAS_ALERTA_INMEDIATA = 24;

/**
 * Calcula los indicadores de avance (KPIs) y el estado académico general del estudiante.
 * @param tareas Lista de tareas actuales del estudiante.
 * @returns Totales, porcentaje redondeado y estado general ("sin_tareas", "al_dia", "en_riesgo" o "en_progreso").
 */
export function calcularResumenProgreso(
  tareas: readonly TareaEstado[]
): ResumenProgreso {
  const total = tareas.length;
  if (total === 0) {
    return {
      total: 0,
      completadas: 0,
      pendientes: 0,
      urgentes: 0,
      porcentaje: 0,
      estadoGeneral: "sin_tareas",
    };
  }

  let completadas = 0;
  let urgentes = 0;

  for (const tarea of tareas) {
    if (tarea.completada) {
      completadas += 1;
    } else if (tarea.urgencia === "alta") {
      urgentes += 1;
    }
  }

  const pendientes = total - completadas;
  const porcentaje = Math.round((completadas / total) * 100);

  let estadoGeneral: EstadoGeneral = "en_progreso";
  if (porcentaje === 100) {
    estadoGeneral = "al_dia";
  } else if (
    urgentes >= UMBRAL_URGENTES_RIESGO ||
    porcentaje < UMBRAL_PORCENTAJE_RIESGO
  ) {
    estadoGeneral = "en_riesgo";
  }

  return {
    total,
    completadas,
    pendientes,
    urgentes,
    porcentaje,
    estadoGeneral,
  };
}

/**
 * Valida los minutos de anticipación de un recordatorio y devuelve su etiqueta legible.
 * @param minutosAnticipacion Minutos antes de la entrega (entero entre 1 y 10080).
 * @param horasParaEntrega Horas que faltan para la entrega, o null si no tiene fecha.
 * @returns Etiqueta formateada en español (ej. "30 minutos antes", "2 horas antes", "1 día antes").
 * @throws {RecordatorioInvalidoError} Si los minutos o las horas restantes son inválidos.
 */
export function validarRecordatorio(
  minutosAnticipacion: number,
  horasParaEntrega: number | null
): string {
  if (
    !Number.isFinite(minutosAnticipacion) ||
    !Number.isInteger(minutosAnticipacion) ||
    minutosAnticipacion < MIN_RECORDATORIO_MINUTOS ||
    minutosAnticipacion > MAX_RECORDATORIO_MINUTOS
  ) {
    throw new RecordatorioInvalidoError(
      "El recordatorio debe ser un entero entre 1 y 10080 minutos"
    );
  }

  if (horasParaEntrega !== null) {
    if (!Number.isFinite(horasParaEntrega) || horasParaEntrega <= 0) {
      throw new RecordatorioInvalidoError(
        "No se puede programar recordatorio para una tarea vencida"
      );
    }
    if (minutosAnticipacion > horasParaEntrega * MINUTOS_POR_HORA) {
      throw new RecordatorioInvalidoError(
        "El recordatorio supera el tiempo restante para la entrega"
      );
    }
  }

  if (minutosAnticipacion % MINUTOS_POR_DIA === 0) {
    const dias = minutosAnticipacion / MINUTOS_POR_DIA;
    return dias === 1 ? "1 día antes" : `${dias} días antes`;
  }

  if (
    minutosAnticipacion >= MINUTOS_POR_HORA &&
    minutosAnticipacion % MINUTOS_POR_HORA === 0
  ) {
    const horas = minutosAnticipacion / MINUTOS_POR_HORA;
    return horas === 1 ? "1 hora antes" : `${horas} horas antes`;
  }

  return minutosAnticipacion === 1
    ? "1 minuto antes"
    : `${minutosAnticipacion} minutos antes`;
}

/**
 * Evalúa si se debe enviar una notificación inmediata, programarla o omitirla
 * combinando estado de la tarea, urgencia/cercanía y modo silencio.
 * @param tarea Datos de la tarea a evaluar.
 * @param modoSilencio Indica si el estudiante activó "No molestar".
 * @returns "enviar_ahora", "programar" u "omitir".
 * @throws {TareaInvalidaError} Si el título de la tarea está vacío.
 */
export function evaluarPrioridadNotificacion(
  tarea: TareaEstado,
  modoSilencio: boolean
): AccionNotificacion {
  if (tarea.titulo.trim() === "") {
    throw new TareaInvalidaError("La tarea debe tener un título válido");
  }

  // R1: Si la tarea ya está completada, nunca se notifica
  if (tarea.completada) {
    return "omitir";
  }

  const esCritica =
    tarea.urgencia === "alta" ||
    (tarea.horasRestantes !== null &&
      tarea.horasRestantes !== undefined &&
      tarea.horasRestantes < HORAS_ALERTA_INMEDIATA);

  // R2 y R3: Tarea pendiente y crítica (urgente o < 24h)
  if (esCritica) {
    return modoSilencio ? "programar" : "enviar_ahora";
  }

  // R4 y R5: Tarea pendiente y no crítica
  return modoSilencio ? "omitir" : "programar";
}