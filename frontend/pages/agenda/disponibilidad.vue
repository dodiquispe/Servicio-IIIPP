<template>
  <v-container fluid>
    <div class="mb-4">
      <h1 class="text-h4">Mi disponibilidad</h1>
      <p class="text-medium-emphasis">
        {{ esResponsable ? 'Registra los bloques de atención de tu equipo según el horario del servicio.' : 'Consulta los bloques que registró el responsable de tu servicio.' }}
      </p>
    </div>

    <v-row class="mb-4">
      <v-col cols="12" md="5">
        <v-select
          v-if="esResponsable"
          v-model="profesional"
          :items="profesionales"
          item-title="name"
          item-value="id"
          label="Profesional"
        />
        <p class="text-body-2">{{ errorPeriodo || avisoPeriodo }}</p>
        <v-date-picker
          v-if="minDate"
          :model-value="parseAvailabilityDate(selectedDate)"
          :min="minDate"
          :allowed-dates="allowAvailabilityDate"
          title="Fecha"
          @update:model-value="selectAvailabilityDate"
        />
      </v-col>
      <v-col cols="12" md="7">
        <CommonCrudTable
          tabla="disponibilidad"
          titulo="Mi disponibilidad"
          :headers="headers"
          getrows=""
          :filters="[]"
          :inputs="esResponsable ? inputs : []"
          :can-create="permiteFecha(selectedDate) && !loading"
          :create-data="{ fecha: selectedDate }"
          :source-items="blocks"
          :source-loading="loading"
          :source-reload="loadBlocks"
          :on-save="saveBlock"
          :acciones="false"
        >
          <template v-if="esResponsable" #actions="{ item }">
            <v-btn
              icon="mdi-delete-outline"
              size="small"
              color="error"
              variant="flat"
              class="table-action-btn"
              :aria-label="`Desactivar bloque ${item.fecha} ${item.hora_inicio}`"
              @click="deactivateBlock(item.id)"
            />
          </template>
        </CommonCrudTable>
      </v-col>
    </v-row>
    <v-alert v-if="error" type="error" variant="tonal">{{ error }}</v-alert>
    <v-dialog v-model="confirmarBaja" max-width="480">
      <v-card title="Quitar disponibilidad">
        <v-card-text>¿Quieres quitar este bloque de disponibilidad?</v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn :disabled="quitando" @click="confirmarBaja = false">Volver</v-btn>
          <v-btn color="error" :loading="quitando" @click="confirmarQuitar">Quitar</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<script setup lang="ts">
import type { CrudRecord, Header, Inputs } from '~/interfaces/app/common';
import { hoyLaPaz } from '~/utils/validacion-alta-persona';
import { sessionHasRole, useUserSession } from '~/utils/session';

interface AvailabilityBlock extends CrudRecord {
  id: string;
  fecha: string;
  hora_inicio: string;
  hora_fin: string;
}

const { $service } = useNuxtApp();
const session = useUserSession();
const esResponsable = computed(() => sessionHasRole(session.roles.value, 'responsable'));
const profesional = ref('');
const profesionales = ref([{ id: '', name: 'Mi disponibilidad' }]);
const today = hoyLaPaz();
const { minDate, errorPeriodo, permiteFecha, avisoPeriodo } = usePeriodoAtencion(today);
const selectedDate = ref(today);
const blocks = ref<AvailabilityBlock[]>([]);
const loading = ref(false);
const error = ref('');
const confirmarBaja = ref(false);
const bloquePendiente = ref('');
const quitando = ref(false);
const message = useMessage();
const headers = computed<Header[]>(() => [
  { title: 'Fecha', key: 'fecha' },
  { title: 'Desde', key: 'hora_inicio' },
  { title: 'Hasta', key: 'hora_fin' },
  ...(esResponsable.value ? [{ title: 'Acciones', key: 'actions', sortable: false }] : []),
]);
const inputs: Inputs[] = [
  { field: 'fecha', descripcion: 'Fecha', type: 'date', required: true, validate: validateDate },
  { field: 'hora_inicio', descripcion: 'Hora de inicio', type: 'time', required: true },
  { field: 'hora_fin', descripcion: 'Hora final', type: 'time', required: true },
];

watch([selectedDate, profesional], () => void loadBlocks());
watch(minDate, (date) => {
  if (!permiteFecha(selectedDate.value)) selectedDate.value = date;
  else void loadBlocks();
});
onMounted(() => {
  if (esResponsable.value) void loadProfessionals();
});

/**
 * Valida el día seleccionado para registrar un bloque.
 * @param value Entrada con la fecha de disponibilidad.
 * @returns Salida válida o mensaje del periodo.
 */
function validateDate(value: unknown): true | string {
  return permiteFecha(String(value ?? '')) || errorPeriodo.value || avisoPeriodo;
}

/**
 * Convierte la fecha ISO de la vista en un día del selector.
 * @param value Entrada con la fecha ISO.
 * @returns Salida con el día local.
 */
function parseAvailabilityDate(value: string): Date {
  const [year = 1970, month = 1, day = 1] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/**
 * Comprueba el día ofrecido en el calendario.
 * @param value Entrada de Vuetify.
 * @returns Salida verdadera si el día se puede seleccionar.
 */
function allowAvailabilityDate(value: unknown): boolean {
  return value instanceof Date && permiteFecha(formatAvailabilityDate(value));
}

/**
 * Guarda la fecha seleccionada.
 * @param value Entrada del calendario.
 * @returns Salida sin valor.
 */
function selectAvailabilityDate(value: unknown): void {
  if (value instanceof Date && allowAvailabilityDate(value)) selectedDate.value = formatAvailabilityDate(value);
}

/**
 * Serializa el día local del selector.
 * @param value Entrada con el día del calendario.
 * @returns Salida ISO para GraphQL.
 */
function formatAvailabilityDate(value: Date): string {
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
}

/** Carga los practicantes vigentes del equipo del responsable. */
async function loadProfessionals(): Promise<void> {
  try {
    const result = await $service.graphql<{ profesionalesFiltroAgenda: typeof profesionales.value }>({
      query: '{ profesionalesFiltroAgenda { id name } }',
    });
    profesionales.value.push(...result.profesionalesFiltroAgenda);
  } catch {
    message.error('No se pudo cargar el equipo.');
  }
}

let requestVersion = 0;

/** Carga los bloques de la fecha y profesional seleccionados. */
async function loadBlocks(): Promise<void> {
  const version = ++requestVersion;
  blocks.value = [];
  if (!permiteFecha(selectedDate.value)) {
    loading.value = false;
    return;
  }
  loading.value = true;
  error.value = '';
  try {
    const result = await $service.graphql<{ miDisponibilidad: AvailabilityBlock[] }>({
      query: `query($desde: String, $hasta: String, $id: String) {
        miDisponibilidad(desde: $desde, hasta: $hasta, idProfesional: $id) { id fecha hora_inicio hora_fin }
      }`,
      variables: { desde: selectedDate.value, hasta: selectedDate.value, id: profesional.value || null },
    });
    if (version === requestVersion) blocks.value = result.miDisponibilidad;
  } catch (requestError) {
    if (version === requestVersion) error.value = requestError instanceof Error ? requestError.message : 'No se pudo cargar la disponibilidad.';
  } finally {
    if (version === requestVersion) loading.value = false;
  }
}

/** Guarda la disponibilidad que registra el responsable. */
async function saveBlock(data: CrudRecord): Promise<void> {
  await $service.graphql({
    query: `mutation($input: CreateDisponibilidadInput!, $id: String) {
      guardarDisponibilidad(input: $input, idProfesional: $id) { id }
    }`,
    variables: { input: data, id: profesional.value || null },
  });
}

/** Solicita confirmación antes de modificar la agenda. */
function deactivateBlock(id: string): void {
  bloquePendiente.value = id;
  confirmarBaja.value = true;
}

/** Quita el bloque seleccionado y recarga la fecha visible. */
async function confirmarQuitar(): Promise<void> {
  if (quitando.value) return;
  quitando.value = true;
  try {
    await $service.graphql({
      query: 'mutation($id: String!) { desactivarDisponibilidad(id: $id) { id } }',
      variables: { id: bloquePendiente.value },
    });
    confirmarBaja.value = false;
    message.success('Disponibilidad eliminada.');
    await loadBlocks();
  } catch (requestError) {
    message.error(requestError instanceof Error ? requestError.message : 'No se pudo desactivar el bloque.');
  } finally {
    quitando.value = false;
  }
}
</script>
