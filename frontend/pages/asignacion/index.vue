<template>
  <v-container fluid>
    <div class="d-flex flex-wrap align-center justify-space-between ga-3 mb-5">
      <div><div class="text-overline text-primary">CASOS</div><h1 class="text-h4">Asignación a practicantes</h1><p class="text-medium-emphasis mb-0">Asigna cada expediente a un practicante activo de su servicio.</p></div>
      <v-btn variant="outlined" prepend-icon="mdi-refresh" :loading="loading" @click="load">Actualizar</v-btn>
    </div>
    <v-alert v-if="error" type="error" variant="tonal" class="mb-4">{{ error }}</v-alert>
    <v-text-field v-model="search" label="Buscar paciente, CI, servicio o caso" prepend-inner-icon="mdi-magnify" clearable class="mb-4" />
    <v-card variant="outlined">
      <v-table>
        <thead><tr><th>Caso / paciente</th><th>Servicio</th><th>Practicante asignado</th><th>Asignar</th></tr></thead>
        <tbody>
          <tr v-for="item in filtered" :key="item.id">
            <td>{{ item.codigo_caso }} · {{ patientName(item) }}<div class="text-caption">CI: {{ item.persona.nro_documento || '—' }}</div></td>
            <td>{{ item.servicio.servicio }}</td>
            <td>{{ isAssignedPractitioner(item) ? staffName(item.profesional) : 'Sin asignar' }}</td>
            <td class="assignment-cell">
              <v-select v-model="chosen[item.id]" :items="candidates[item.id] ?? []" item-title="name" item-value="id"
                label="Practicante" density="compact" hide-details :loading="loadingCandidates[item.id]"
                no-data-text="No hay practicantes disponibles" @update:menu="open => open && loadCandidates(item.id)" />
              <v-btn size="small" color="primary" :loading="saving === item.id" :disabled="!chosen[item.id] || chosen[item.id] === item.id_profesional" @click="assign(item)">Guardar</v-btn>
            </td>
          </tr>
          <tr v-if="!loading && !filtered.length"><td colspan="4" class="text-center py-8">No hay casos activos que coincidan.</td></tr>
        </tbody>
      </v-table>
    </v-card>
    <v-dialog v-model="confirmReassignment" max-width="480">
      <v-card title="Confirmar reasignación">
        <v-card-text>¿Quieres reemplazar al practicante asignado a este caso?</v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn :disabled="Boolean(saving)" @click="confirmReassignment = false">Volver</v-btn>
          <v-btn color="primary" :loading="Boolean(saving)" @click="saveReassignment">Reasignar</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<script setup lang="ts">
import { $querys } from "~/utils/querys.graphql";

interface CaseRow { id: string; id_servicio: string; id_profesional: string | null; codigo_caso: string; estado_caso: string; persona: { nombres: string; primer_apellido: string | null; segundo_apellido: string | null; nro_documento: string | null }; servicio: { servicio: string }; profesional: { id: string; persona: { nombres: string; primer_apellido: string | null; segundo_apellido: string | null } } | null; }
interface Candidate { id: string; name: string; }
interface StaffAssignment { id_usuario: string; id_servicio: string; id_estado: number; fecha_inicio: string; fecha_fin: string | null; rol: { descripcion: string; id_estado: number } | null; }
const { $service } = useNuxtApp();
const cases = ref<CaseRow[]>([]); const chosen = reactive<Record<string, string>>({});
const assignments = ref<StaffAssignment[]>([]);
const candidates = reactive<Record<string, Candidate[]>>({});
const loadingCandidates = reactive<Record<string, boolean>>({});
const confirmReassignment = ref(false);
const pendingReassignment = ref<CaseRow | null>(null);
const message = useMessage();
const loading = ref(false); const saving = ref(""); const error = ref(""); const search = ref("");
const filtered = computed(() => { const term = search.value.trim().toLocaleLowerCase(); return cases.value.filter((item) => item.estado_caso === "ACTIVO" && (!term || [item.codigo_caso, patientName(item), item.persona.nro_documento, item.servicio.servicio].some((value) => value?.toLocaleLowerCase().includes(term)))); });
onMounted(() => void load());
async function load(): Promise<void> {
  loading.value = true; error.value = "";
  try {
    const caseResult = await $service.graphql<{ expedientes: CaseRow[] }>({ query: $querys.staff.expedientesAtencion });
    cases.value = caseResult.expedientes;
    const personnel = await $service.graphql<{ servicioPersonal: StaffAssignment[] }>({ query: $querys.staff.responsablesServicioAgenda });
    assignments.value = personnel.servicioPersonal;
    for (const item of cases.value) if (item.id_profesional) chosen[item.id] = item.id_profesional;
  } catch (cause) { error.value = cause instanceof Error ? cause.message : "No se pudo cargar la asignación."; }
  finally { loading.value = false; }
}
function patientName(item: CaseRow): string { return [item.persona.nombres, item.persona.primer_apellido, item.persona.segundo_apellido].filter(Boolean).join(" "); }
function staffName(user: CaseRow["profesional"]): string { return user ? [user.persona.nombres, user.persona.primer_apellido, user.persona.segundo_apellido].filter(Boolean).join(" ") : "Sin asignar"; }
function isAssignedPractitioner(item: CaseRow): boolean {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/La_Paz' }).format(new Date());
  return assignments.value.some((a) => a.id_usuario === item.id_profesional && a.id_servicio === item.id_servicio && a.id_estado === 1 && a.rol?.id_estado === 1 && a.rol.descripcion.toLocaleLowerCase().includes('practicante') && a.fecha_inicio <= today && (!a.fecha_fin || a.fecha_fin >= today));
}
/** Consulta candidatos vigentes al abrir el selector del caso. */
async function loadCandidates(id: string): Promise<void> {
  if (loadingCandidates[id]) return;
  loadingCandidates[id] = true;
  candidates[id] = [];
  try {
    const result = await $service.graphql<{ practicantesDisponiblesParaExpediente: Candidate[] }>({
      query: 'query($id: String!) { practicantesDisponiblesParaExpediente(id: $id) { id name } }',
      variables: { id },
    });
    candidates[id] = result.practicantesDisponiblesParaExpediente;
  } catch (cause) {
    message.error(cause instanceof Error ? cause.message : 'No se pudo consultar la disponibilidad.');
  } finally {
    loadingCandidates[id] = false;
  }
}

/** Solicita confirmación si el caso ya tiene un practicante. */
function assign(item: CaseRow): void {
  if (isAssignedPractitioner(item)) {
    pendingReassignment.value = item;
    confirmReassignment.value = true;
  } else {
    void saveAssignment(item);
  }
}

/** Envía la reasignación confirmada. */
async function saveReassignment(): Promise<void> {
  if (pendingReassignment.value && await saveAssignment(pendingReassignment.value)) {
    confirmReassignment.value = false;
    pendingReassignment.value = null;
  }
}

/** Guarda la selección y actualiza los casos visibles. */
async function saveAssignment(item: CaseRow): Promise<boolean> {
  const practitionerId = chosen[item.id]; if (!practitionerId || saving.value) return false;
  saving.value = item.id; error.value = "";
  try {
    await $service.graphql({ query: `mutation($input: ReasignarExpedienteInput!) { asignarExpedientePracticante(input: $input) { id id_profesional } }`, variables: { input: { id_expediente: item.id, id_profesional: practitionerId, confirmar_reasignacion: isAssignedPractitioner(item) } } });
    message.success('Asignación guardada.');
    await load();
    return true;
  } catch (cause) {
    message.error(cause instanceof Error ? cause.message : "No se pudo asignar el caso.");
    return false;
  }
  finally { saving.value = ""; }
}
</script>

<style scoped>
.assignment-cell { min-width: 300px; display: flex; align-items: center; gap: 8px; }
</style>
