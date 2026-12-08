<template>
  <v-container fluid>
    <div class="d-flex flex-wrap align-center justify-space-between ga-3 mb-4">
      <div>
        <h1 class="text-h4">Responsables por servicio</h1>
        <p class="text-medium-emphasis">Asigne un responsable activo a cada servicio. Un responsable puede atender varios servicios.</p>
      </div>
      <v-btn variant="outlined" prepend-icon="mdi-refresh" :loading="loading" @click="load">Actualizar</v-btn>
    </div>

    <v-alert v-if="error" type="error" variant="tonal" class="mb-4">{{ error }}</v-alert>
    <CommonCrudTable
      tabla="servicio"
      titulo="Responsables por servicio"
      :headers="headers"
      :getrows="''"
      :filters="[]"
      :inputs="[]"
      :source-items="rows"
      :source-loading="loading"
      :source-reload="load"
      :acciones="true"
    >
      <template #source-toolbar>
        <v-btn variant="text" prepend-icon="mdi-refresh" :loading="loading" @click="load">Recargar datos</v-btn>
      </template>
      <template #servicio="{ item }"><span class="font-weight-medium">{{ item.servicio }}</span></template>
      <template #responsable="{ item }">
        <span v-if="item.responsable">{{ item.responsable.nombre }}</span>
        <v-chip v-else size="small" color="warning" variant="tonal">Sin responsable</v-chip>
      </template>
      <template #reservas_futuras="{ item }">
        <v-chip size="small" :color="item.reservas_futuras ? 'warning' : 'success'" variant="tonal">
          {{ item.reservas_futuras }} agendadas
        </v-chip>
      </template>
      <template #actions="{ item }">
        <div class="d-flex ga-1 justify-center">
          <v-btn size="small" color="primary" variant="tonal" :aria-label="`${item.responsable ? 'Cambiar' : 'Asignar'} responsable de ${item.servicio}`" @click="openAssignment(item)">
            {{ item.responsable ? 'Cambiar' : 'Asignar' }}
          </v-btn>
          <v-btn v-if="item.responsable" icon="mdi-account-off" size="small" color="error" variant="tonal" :aria-label="`Dar de baja responsable de ${item.servicio}`" @click="removeAssignment(item)" />
        </div>
      </template>
    </CommonCrudTable>

    <v-dialog v-model="dialog" max-width="560">
      <v-card>
        <v-card-title>{{ selectedRow?.responsable ? 'Cambiar responsable' : 'Asignar responsable' }}</v-card-title>
        <v-card-text>
          <p class="mb-4">Servicio: <strong>{{ selectedRow?.servicio }}</strong></p>
          <ResponsableSelect v-model="selectedUser" label="Responsable activo" required />
          <v-alert v-if="dialogError" type="error" variant="tonal" class="mt-3">{{ dialogError }}</v-alert>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="dialog = false">Cancelar</v-btn>
          <v-btn color="primary" :loading="saving" :disabled="!selectedUser" @click="saveAssignment">Guardar</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import type { CrudRecord, Header } from '~/interfaces/app/common';

type RoleLink = { id_rol: string; id_estado: number; rol: { descripcion: string; id_estado: number } };
type Candidate = { id: string; id_estado: number; persona: { nombres: string; primer_apellido: string | null; segundo_apellido: string | null; nro_documento: string | null }; usuario_rol: RoleLink[] };
type Assignment = { id: string; id_servicio: string; id_usuario: string; id_rol: string; fecha_inicio: string; fecha_fin: string | null; id_estado: number; vigencia: string; rol: { descripcion: string; id_estado: number } | null; usuario: Candidate };
type Service = { id: string; servicio: string; id_estado: number };
type Appointment = { fecha: string; id_servicio: string; estado: { codigo: string | null; descripcion: string } };
type ServiceRow = CrudRecord & { id: string; servicio: string; responsable: { id: string; nombre: string; asignacion: Assignment } | null; reservas_futuras: number };
const headers: Header[] = [
  { title: 'Servicio', key: 'servicio', crearColumna: true },
  { title: 'Responsable actual', key: 'responsable', crearColumna: true },
  { title: 'Reservas futuras agendadas', key: 'reservas_futuras', crearColumna: true },
  { title: 'Acciones', key: 'actions', sortable: false },
];
const { $service } = useNuxtApp();
const loading = ref(false); const saving = ref(false); const error = ref(''); const dialogError = ref('');
const rows = ref<ServiceRow[]>([]); const candidates = ref<Candidate[]>([]); const dialog = ref(false);
const selectedRow = ref<ServiceRow | null>(null); const selectedUser = ref<string | null>(null);
const today = computed(() => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/La_Paz' }).format(new Date()));
function normalize(value: string | null | undefined): string { return (value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
function isResponsible(assignment: Assignment): boolean { return normalize(assignment.rol?.descripcion).includes('responsable'); }
function responsibleRole(user: Candidate): RoleLink | undefined { return user.usuario_rol.find(link => link.id_estado === 1 && link.rol.id_estado === 1 && normalize(link.rol.descripcion).includes('responsable')); }
function assignmentName(assignment: Assignment): string { const p = assignment.usuario.persona; return [p.nombres, p.primer_apellido, p.segundo_apellido].filter(Boolean).join(' '); }
async function load(): Promise<void> {
  loading.value = true; error.value = '';
  try {
    const [serviceResult, assignmentResult, candidateResult, appointmentResult] = await Promise.all([
      $service.graphql<{ servicios: { rows: Service[] } }>({ query: `query { servicios(limit: 100, pagina: 1) { rows { id servicio id_estado } } }` }),
      $service.graphql<{ servicioPersonal: Assignment[] }>({ query: `query { servicioPersonal { id id_servicio id_usuario id_rol fecha_inicio fecha_fin id_estado vigencia rol { descripcion id_estado } usuario { id id_estado persona { nombres primer_apellido segundo_apellido nro_documento } usuario_rol { id_rol id_estado rol { descripcion id_estado } } } } }` }),
      $service.graphql<{ responsablesDisponibles: Candidate[] }>({ query: `query { responsablesDisponibles { id id_estado persona { nombres primer_apellido segundo_apellido nro_documento } usuario_rol { id_rol id_estado rol { descripcion id_estado } } } }` }),
      $service.graphql<{ citasAgenda: Appointment[] }>({ query: `query { citasAgenda { fecha id_servicio estado { codigo descripcion } } }` }),
    ]);
    candidates.value = candidateResult.responsablesDisponibles.filter(user => user.id_estado === 1 && !!responsibleRole(user));
    const serviceRows = serviceResult.servicios.rows.filter(service => service.id_estado === 1);
    rows.value = serviceRows.map(service => {
      const currentAssignment = assignmentResult.servicioPersonal.find(assignment => assignment.id_servicio === service.id && assignment.id_estado === 1 && assignment.vigencia === 'Vigente' && assignment.usuario.id_estado === 1 && assignment.rol?.id_estado === 1 && isResponsible(assignment));
      const agendadas = appointmentResult.citasAgenda.filter(appointment => appointment.id_servicio === service.id && appointment.fecha >= today.value && (appointment.estado.codigo === 'AGENDADA' || normalize(appointment.estado.descripcion) === 'agendada')).length;
      return { ...service, responsable: currentAssignment ? { id: currentAssignment.id_usuario, nombre: assignmentName(currentAssignment), asignacion: currentAssignment } : null, reservas_futuras: agendadas };
    });
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'No se pudieron cargar servicios y asignaciones';
  } finally { loading.value = false; }
}
function openAssignment(item: CrudRecord): void {
  const row = item as ServiceRow;
  selectedRow.value = row; selectedUser.value = row.responsable?.id ?? null; dialogError.value = ''; dialog.value = true;
}
async function saveAssignment(): Promise<void> {
  const row = selectedRow.value; const userId = selectedUser.value;
  if (saving.value || !row || !userId) return;
  if (row.responsable?.id === userId) { dialog.value = false; return; }
  const candidate = candidates.value.find(user => user.id === userId);
  const role = candidate && responsibleRole(candidate);
  if (!role) { dialogError.value = 'Seleccione una persona con rol Responsable activo'; return; }
  saving.value = true; dialogError.value = '';
  try {
    await $service.graphql({
      query: `mutation($input: AssignStaffInput!) { guardarAsignacionPersonal(input: $input) }`,
      variables: { input: { id_usuario: userId, id_rol: role.id_rol, id_servicio: row.id, id_asignacion: row.responsable?.asignacion.id, fecha_inicio: today.value, fecha_fin: null } },
    });
    useMessage().success('Responsable asignado al servicio'); dialog.value = false; await load();
  } catch (cause) { dialogError.value = cause instanceof Error ? cause.message : 'No se pudo guardar la asignación'; }
  finally { saving.value = false; }
}
async function removeAssignment(item: CrudRecord): Promise<void> {
  const row = item as ServiceRow; const assignment = row.responsable?.asignacion;
  if (!assignment || !window.confirm(`¿Dar de baja la asignación de ${row.responsable?.nombre} en ${row.servicio}? Quedarán ${row.reservas_futuras} citas futuras agendadas para reasignar.`)) return;
  try {
    await $service.graphql({ query: `mutation($id: String!) { finalizarServicioPersonal(id: $id) { id } }`, variables: { id: assignment.id } });
    useMessage().success(`Asignación dada de baja. Citas futuras agendadas por revisar: ${row.reservas_futuras}`); await load();
  } catch (cause) { useMessage().error(cause instanceof Error ? cause.message : 'No se pudo dar de baja la asignación'); }
}
onMounted(() => void load());
</script>
