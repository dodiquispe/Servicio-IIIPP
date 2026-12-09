/**
 * Consulta el periodo vigente para el selector de fechas.
 * @param today Entrada con la fecha local ISO.
 * @returns Salida con la primera fecha, validador y estado de consulta.
 */
export function usePeriodoAtencion(today: string) {
  const { $service } = useNuxtApp();
  const periodo = ref<{ inicio: string; fin: string }>();
  const errorPeriodo = ref("");
  const avisoPeriodo = "Los servicios atienden de febrero a mediados de diciembre";
  const minDate = computed(() => {
    if (!periodo.value) return "";
    const year = Number(today.slice(0, 4));
    const { inicio, fin } = periodo.value;
    if (today.slice(5) > fin) return `${year + 1}-${inicio}`;
    return today.slice(5) < inicio ? `${year}-${inicio}` : today;
  });

  /**
   * Lee los dos límites activos desde el catálogo.
   * @returns Salida con los límites cargados o el error visible.
   */
  async function loadPeriodo(): Promise<void> {
    try {
      const result = await $service.graphql<{ inicio: Array<{ valor: string }>; fin: Array<{ valor: string }> }>({
        query: `query {
          inicio: parametrosByTipo(tipo: "periodo_atencion_inicio") { valor }
          fin: parametrosByTipo(tipo: "periodo_atencion_fin") { valor }
        }`,
      });
      const inicio = result.inicio[0]?.valor.trim();
      const fin = result.fin[0]?.valor.trim();
      if (result.inicio.length !== 1 || result.fin.length !== 1 || !inicio || !fin || inicio > fin) {
        throw new Error("El periodo de atención no está configurado.");
      }
      periodo.value = { inicio, fin };
    } catch {
      errorPeriodo.value = "No se pudo consultar el periodo de atención.";
    }
  }

  /**
   * Comprueba si un día es seleccionable dentro del periodo anual.
   * @param day Entrada ISO con la fecha.
   * @returns Salida verdadera si el día puede ofrecerse.
   */
  function permiteFecha(day: string): boolean {
    return day >= minDate.value && estaEnPeriodo(day);
  }

  /**
   * Comprueba el periodo de un día sin aplicar el límite de reserva a la agenda histórica.
   * @param day Entrada ISO con el día calendario.
   * @returns Salida verdadera cuando el día pertenece al periodo.
   */
  function estaEnPeriodo(day: string): boolean {
    const monthDay = day.slice(5);
    return !!periodo.value && monthDay >= periodo.value.inicio && monthDay <= periodo.value.fin;
  }

  onMounted(loadPeriodo);
  return { minDate, errorPeriodo, permiteFecha, estaEnPeriodo, avisoPeriodo };
}
