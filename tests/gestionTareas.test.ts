import {
  AccionNotificacion,
  calcularResumenProgreso,
  EstadoGeneral,
  evaluarPrioridadNotificacion,
  RecordatorioInvalidoError,
  TareaEstado,
  TareaInvalidaError,
  Urgencia,
  validarRecordatorio,
} from "../src/gestionTareas";

/**
 * Fixture de datos sintéticos con contexto académico local (Neiva / Huila)
 * y casos difíciles (tildes, ñ, apóstrofo, texto vacío, valores en cero).
 * Ningún dato corresponde a personas reales.
 */
function crearFixtureTareasSinteticas(): TareaEstado[] {
  return [
    {
      id: "SYN-01",
      titulo: "Taller de Cálculo Integral — Regla de L'Hôpital",
      materia: "Cálculo Integral",
      urgencia: "alta",
      completada: false,
      horasRestantes: 12,
      telefonoContacto: "300 000 0101",
    },
    {
      id: "SYN-02",
      titulo: "Diseño de Señales y Sistemas (Prof. Peña Muñoz)",
      materia: "Ingeniería Electrónica",
      urgencia: "media",
      completada: false,
      horasRestantes: 48,
      telefonoContacto: "315 000 0202",
    },
    {
      id: "SYN-03",
      titulo: "Ensayo sobre Ética y Constitución Política",
      materia: "Ética Profesional",
      urgencia: "baja",
      completada: true,
      horasRestantes: 120,
      telefonoContacto: "320 000 0303",
    },
    {
      id: "SYN-04",
      titulo: "Laboratorio de Física Óptica — Informe O'Connor",
      materia: "Física II",
      urgencia: "alta",
      completada: true,
      horasRestantes: 0,
      telefonoContacto: "310 000 0404",
    },
  ];
}

function construirListaTareas(
  specs: ReadonlyArray<{ urgencia: Urgencia; completada: boolean }>
): TareaEstado[] {
  return specs.map((item, idx) => ({
    id: `T-${idx + 1}`,
    titulo: `Actividad académica #${idx + 1}`,
    materia: "Ingeniería de Software",
    urgencia: item.urgencia,
    completada: item.completada,
  }));
}

// ============================================================================
// 1. calcularResumenProgreso (Particiones de equivalencia y valores límite)
// ============================================================================
describe("calcularResumenProgreso", () => {
  test.each<{
    caso: string;
    specs: ReadonlyArray<{ urgencia: Urgencia; completada: boolean }>;
    esperado: {
      total: number;
      completadas: number;
      pendientes: number;
      urgentes: number;
      porcentaje: number;
      estadoGeneral: EstadoGeneral;
    };
  }>([
    // Límite inferior: lista vacía (0 tareas) -> 0% y estado "sin_tareas"
    {
      caso: "lista vacía devuelve ceros y estado sin_tareas",
      specs: [],
      esperado: {
        total: 0,
        completadas: 0,
        pendientes: 0,
        urgentes: 0,
        porcentaje: 0,
        estadoGeneral: "sin_tareas",
      },
    },
    // Partición con decimales (1/3 = 33.33% -> redondea a 33%) y < 50% -> "en_riesgo"
    {
      caso: "1 de 3 completadas redondea porcentaje a 33% y marca en_riesgo",
      specs: [
        { urgencia: "baja", completada: true },
        { urgencia: "media", completada: false },
        { urgencia: "baja", completada: false },
      ],
      esperado: {
        total: 3,
        completadas: 1,
        pendientes: 2,
        urgentes: 0,
        porcentaje: 33,
        estadoGeneral: "en_riesgo",
      },
    },
    // Límite exacto de porcentaje (50%) con solo 1 urgente pendiente -> "en_progreso"
    // Además comprueba que una tarea "alta" ya completada NO suma a urgentes pendientes
    {
      caso: "exactamente 50% completadas y 1 urgente pendiente devuelve en_progreso",
      specs: [
        { urgencia: "alta", completada: true },
        { urgencia: "baja", completada: true },
        { urgencia: "alta", completada: false },
        { urgencia: "media", completada: false },
      ],
      esperado: {
        total: 4,
        completadas: 2,
        pendientes: 2,
        urgentes: 1,
        porcentaje: 50,
        estadoGeneral: "en_progreso",
      },
    },
    // Límite de urgentes (exactamente 2 urgentes pendientes) aunque el porcentaje sea >= 50% -> "en_riesgo"
    {
      caso: "2 urgentes pendientes disparan en_riesgo incluso con 50% de avance",
      specs: [
        { urgencia: "baja", completada: true },
        { urgencia: "media", completada: true },
        { urgencia: "alta", completada: false },
        { urgencia: "alta", completada: false },
      ],
      esperado: {
        total: 4,
        completadas: 2,
        pendientes: 2,
        urgentes: 2,
        porcentaje: 50,
        estadoGeneral: "en_riesgo",
      },
    },
    // Límite superior (100% completadas) -> estado "al_dia" y 0 urgentes pendientes
    {
      caso: "todas las tareas completadas (100%) devuelve estado al_dia",
      specs: [
        { urgencia: "alta", completada: true },
        { urgencia: "media", completada: true },
        { urgencia: "baja", completada: true },
      ],
      esperado: {
        total: 3,
        completadas: 3,
        pendientes: 0,
        urgentes: 0,
        porcentaje: 100,
        estadoGeneral: "al_dia",
      },
    },
  ])("$caso", ({ specs, esperado }) => {
    const resultado = calcularResumenProgreso(construirListaTareas(specs));
    expect(resultado).toEqual(esperado);
  });

  test("calcula correctamente el resumen sobre el fixture sintético con caracteres especiales", () => {
    const sinteticas = crearFixtureTareasSinteticas();
    const resumen = calcularResumenProgreso(sinteticas);

    expect(resumen).toEqual({
      total: 4,
      completadas: 2,
      pendientes: 2,
      urgentes: 1, // SYN-04 es alta pero ya está completada
      porcentaje: 50,
      estadoGeneral: "en_progreso",
    });
  });
});

// ============================================================================
// 2. validarRecordatorio (Particiones válidas/inválidas y valores límite)
// ============================================================================
describe("validarRecordatorio", () => {
  test.each<{
    caso: string;
    minutos: number;
    horasEntrega: number | null;
    esperado: string;
  }>([
    // Límite inferior válido: 1 minuto
    {
      caso: "límite inferior 1 minuto devuelve '1 minuto antes'",
      minutos: 1,
      horasEntrega: 2,
      esperado: "1 minuto antes",
    },
    // Borde superior de minutos antes de cambiar a horas: 59 minutos
    {
      caso: "59 minutos se mantiene en minutos",
      minutos: 59,
      horasEntrega: 2,
      esperado: "59 minutos antes",
    },
    // Límite exacto de cambio a horas: 60 minutos -> "1 hora antes"
    {
      caso: "60 minutos devuelve '1 hora antes'",
      minutos: 60,
      horasEntrega: 1,
      esperado: "1 hora antes",
    },
    // Partición válida en minutos no múltiplos de 60: 90 minutos
    {
      caso: "90 minutos devuelve '90 minutos antes'",
      minutos: 90,
      horasEntrega: 3,
      esperado: "90 minutos antes",
    },
    // Límite exacto contra tiempo de entrega: 120 min cuando faltan exactamente 2 horas
    {
      caso: "120 minutos con exactamente 2 horas restantes es válido",
      minutos: 120,
      horasEntrega: 2,
      esperado: "2 horas antes",
    },
    // Límite exacto de cambio a días: 1440 minutos -> "1 día antes"
    {
      caso: "1440 minutos devuelve '1 día antes'",
      minutos: 1440,
      horasEntrega: 48,
      esperado: "1 día antes",
    },
    // Límite superior máximo permitido (7 días = 10080 minutos) sin fecha límite
    {
      caso: "límite superior 10080 minutos sin fecha devuelve '7 días antes'",
      minutos: 10080,
      horasEntrega: null,
      esperado: "7 días antes",
    },
  ])("$caso", ({ minutos, horasEntrega, esperado }) => {
    expect(validarRecordatorio(minutos, horasEntrega)).toBe(esperado);
  });

  test.each<{
    caso: string;
    minutos: number;
    horasEntrega: number | null;
    mensajeError: string;
  }>([
    // Partición inválida: valor en cero (justo debajo del límite 1)
    {
      caso: "0 minutos lanza RecordatorioInvalidoError",
      minutos: 0,
      horasEntrega: 5,
      mensajeError: "El recordatorio debe ser un entero entre 1 y 10080 minutos",
    },
    // Partición inválida: negativo
    {
      caso: "-15 minutos lanza RecordatorioInvalidoError",
      minutos: -15,
      horasEntrega: 5,
      mensajeError: "El recordatorio debe ser un entero entre 1 y 10080 minutos",
    },
    // Partición inválida: un minuto por encima del máximo (10081)
    {
      caso: "10081 minutos lanza RecordatorioInvalidoError",
      minutos: 10081,
      horasEntrega: null,
      mensajeError: "El recordatorio debe ser un entero entre 1 y 10080 minutos",
    },
    // Partición inválida: número decimal o NaN
    {
      caso: "minutos decimales (15.5) lanzan RecordatorioInvalidoError",
      minutos: 15.5,
      horasEntrega: 4,
      mensajeError: "El recordatorio debe ser un entero entre 1 y 10080 minutos",
    },
    // Partición inválida: tarea con 0 horas restantes (vencida en el límite)
    {
      caso: "horasParaEntrega en 0 lanza RecordatorioInvalidoError por tarea vencida",
      minutos: 10,
      horasEntrega: 0,
      mensajeError: "No se puede programar recordatorio para una tarea vencida",
    },
    // Borde inválido contra entrega: 121 minutos cuando solo faltan 2 horas (120 min)
    {
      caso: "121 minutos cuando faltan 2 horas supera el tiempo restante",
      minutos: 121,
      horasEntrega: 2,
      mensajeError: "El recordatorio supera el tiempo restante para la entrega",
    },
  ])("$caso", ({ minutos, horasEntrega, mensajeError }) => {
    expect(() => validarRecordatorio(minutos, horasEntrega)).toThrow(
      RecordatorioInvalidoError
    );
    expect(() => validarRecordatorio(minutos, horasEntrega)).toThrow(
      mensajeError
    );
  });
});

// ============================================================================
// 3. evaluarPrioridadNotificacion (Tabla de decisión y casos límite)
// ============================================================================
describe("evaluarPrioridadNotificacion", () => {
  test.each<{
    regla: string;
    completada: boolean;
    urgencia: Urgencia;
    horasRestantes: number | null;
    modoSilencio: boolean;
    esperado: AccionNotificacion;
  }>([
    // R1: C1=Falso (completada=true), C2=Verdadero, C3=Falso -> "omitir"
    {
      regla: "R1a: tarea completada aunque sea urgente y sin silencio -> omitir",
      completada: true,
      urgencia: "alta",
      horasRestantes: 2,
      modoSilencio: false,
      esperado: "omitir",
    },
    // R1: C1=Falso (completada=true), C2=Falso, C3=Verdadero -> "omitir"
    {
      regla: "R1b: tarea completada no urgente y con silencio -> omitir",
      completada: true,
      urgencia: "baja",
      horasRestantes: 72,
      modoSilencio: true,
      esperado: "omitir",
    },
    // R2: C1=Verdadero (pendiente), C2=Verdadero (urgencia alta), C3=Falso -> "enviar_ahora"
    {
      regla: "R2a: pendiente con urgencia alta y sin silencio -> enviar_ahora",
      completada: false,
      urgencia: "alta",
      horasRestantes: 50,
      modoSilencio: false,
      esperado: "enviar_ahora",
    },
    // R2 (borde < 24h): C1=Verdadero, C2=Verdadero (23 horas restantes), C3=Falso -> "enviar_ahora"
    {
      regla: "R2b: pendiente urgencia media con 23 horas (< 24h) y sin silencio -> enviar_ahora",
      completada: false,
      urgencia: "media",
      horasRestantes: 23,
      modoSilencio: false,
      esperado: "enviar_ahora",
    },
    // R3: C1=Verdadero, C2=Verdadero (urgencia alta), C3=Verdadero (modo silencio) -> "programar"
    {
      regla: "R3: pendiente crítica con modo silencio activo -> programar",
      completada: false,
      urgencia: "alta",
      horasRestantes: 5,
      modoSilencio: true,
      esperado: "programar",
    },
    // R4 (borde exacto 24h): C1=Verdadero, C2=Falso (exactamente 24h y media), C3=Falso -> "programar"
    {
      regla: "R4: pendiente urgencia media con exactamente 24 horas y sin silencio -> programar",
      completada: false,
      urgencia: "media",
      horasRestantes: 24,
      modoSilencio: false,
      esperado: "programar",
    },
    // R5: C1=Verdadero, C2=Falso (baja urgencia, sin fecha), C3=Verdadero -> "omitir"
    {
      regla: "R5: pendiente no crítica con modo silencio activo -> omitir",
      completada: false,
      urgencia: "baja",
      horasRestantes: null,
      modoSilencio: true,
      esperado: "omitir",
    },
  ])("$regla", ({ completada, urgencia, horasRestantes, modoSilencio, esperado }) => {
    const tarea: TareaEstado = {
      id: "T-DEC",
      titulo: "Parcial de Ecuaciones Diferenciales",
      materia: "Matemáticas",
      urgencia,
      completada,
      horasRestantes,
    };

    expect(evaluarPrioridadNotificacion(tarea, modoSilencio)).toBe(esperado);
  });

  test("un título vacío o solo con espacios lanza TareaInvalidaError", () => {
    const tareaVacia: TareaEstado = {
      id: "T-ERR",
      titulo: "   ",
      materia: "Sistemas Operativos",
      urgencia: "alta",
      completada: false,
      horasRestantes: 4,
    };

    expect(() => evaluarPrioridadNotificacion(tareaVacia, false)).toThrow(
      TareaInvalidaError
    );
  });
});