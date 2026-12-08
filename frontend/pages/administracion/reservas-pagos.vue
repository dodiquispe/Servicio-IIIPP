<template>
  <main class="pa-4">
    <v-alert v-if="error" type="error" variant="tonal" class="mb-4">{{ error }}</v-alert>
    <CommonCrudTable tabla="reserva" titulo="Reservas y pagos" :headers="headers" getrows="" :filters="filters" :inputs="[]" :source-items="filteredRows" :source-loading="loading" :source-reload="load" :acciones="false" @filters-change="applied = $event">
      <template #source-toolbar>
        <v-btn variant="outlined" prepend-icon="mdi-refresh" :loading="loading" @click="load">Actualizar</v-btn>
      </template>
      <template #paciente="{ item }">{{ patientName(item) }}</template>
      <template #ci="{ item }">{{ item.persona?.nro_documento ?? '—' }}</template>
      <template #codigo="{ item }">{{ item.expediente?.codigo_caso ?? '—' }}</template>
      <template #estado_pago="{ item }">{{ paymentStatus(item) }}</template>
      <template #acciones="{ item }">
        <div class="d-flex flex-wrap ga-1">
          <v-btn size="small" variant="tonal" prepend-icon="mdi-cash-check" :disabled="isPaid(item)" @click="openDialog(item, 'pago')">Registrar pago</v-btn>
          <v-btn size="small" variant="tonal" prepend-icon="mdi-list-status" @click="openDialog(item, 'estado')">Estado</v-btn>
          <v-btn size="small" variant="text" icon="mdi-information-outline" aria-label="Ver integración externa" @click="selected = item" />
        </div>
      </template>
    </CommonCrudTable>

    <DialogCrearEditar v-model="dialog" :datos="form" tabla="reserva" :titulo="dialogTitle" :inputs="inputs" :on-save="save" />

    <v-dialog :model-value="!!selected" max-width="560" @update:model-value="selected = null">
      <v-card v-if="selected" title="Detalle de reserva y pago">
        <v-card-text>
          <PagoExternoPanel />
        </v-card-text>
        <v-card-actions><v-spacer /><v-btn variant="text" @click="selected = null">Cerrar</v-btn></v-card-actions>
      </v-card>
    </v-dialog>
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import DialogCrearEditar from '~/components/common/DialogCrearEditar.vue';
import type { CrudRecord, Filters, Header, Inputs } from '~/interfaces/app/common';
import { $querys } from '~/utils/querys.graphql';

interface Payment { fecha_inicio: string; fecha_confirmacion: string | null; monto: string; estado: { descripcion: string } }
interface Reservation extends CrudRecord {
  id: string; fecha: string; hora_inicio: string; estado_reserva: string; estado_pago: string | null; monto: string | null;
  servicio: { id: string; servicio: string; monto_base: string | null };
  persona: { nombres: string; primer_apellido: string | null; segundo_apellido: string | null; nro_documento: string | null };
  expediente: { codigo_caso: string } | null; pagos: Payment[];
}

const { $service } = useNuxtApp();
const rows = ref<Reservation[]>([]);
const applied = ref<Record<string, unknown>>({});
const loading = ref(false), saving = ref(false), dialog = ref(false), error = ref('');
const selected = ref<Reservation | null>(null);
const mode = ref<'pago' | 'estado'>('pago');
const form = ref<CrudRecord>({});
const headers: Header[] = [
  { title: 'Paciente', key: 'paciente', crearColumna: true }, { title: 'CI', key: 'ci', crearColumna: true },
  { title: 'Código', key: 'codigo', crearColumna: true }, { title: 'Servicio', key: 'servicio.servicio' },
  { title: 'Fecha', key: 'fecha' }, { title: 'Hora', key: 'hora_inicio' }, { title: 'Reserva', key: 'estado_reserva' },
  { title: 'Pago', key: 'estado_pago', crearColumna: true }, { title: 'Monto (Bs)', key: 'monto' },
  { title: 'Acciones', key: 'acciones', sortable: false },
];
const filters = computed<Filters[]>(() => [
  { field: 'servicio.servicio', label: 'Servicio', type: 'text' },
  { field: 'fecha', label: 'Fecha', type: 'date' },
  { field: 'estado_reserva', label: 'Estado de reserva', type: 'text' },
  { field: 'buscar', label: 'CI o código', type: 'text' },
]);
const filteredRows = computed(() => rows.value.filter(row => Object.entries(applied.value).every(([key, value]) => {
  if (!value) return true;
  if (key === 'buscar') return `${row.persona?.nro_documento ?? ''} ${row.expediente?.codigo_caso ?? ''} ${row.id}`.toLowerCase().includes(String(value).toLowerCase());
  if (key === 'servicio.servicio') return row.servicio.servicio.toLowerCase().includes(String(value).toLowerCase());
  return String(row[key] ?? '').toLowerCase().includes(String(value).toLowerCase());
})));
const dialogTitle = computed(() => mode.value === 'pago' ? 'Registrar pago manual' : 'Cambiar estado de reserva');
const inputs = computed<Inputs[]>(() => mode.value === 'pago' ? [
  { field: 'monto', descripcion: 'Monto (Bs)', type: 'number', required: true, min: 0.01 },
  { field: 'referencia', descripcion: 'Referencia', type: 'text', maxlength: 200 },
  { field: 'observacion', descripcion: 'Observación', type: 'textarea', maxlength: 1000 },
] : [
  { field: 'tipo_estado', descripcion: 'Tipo de estado', type: 'select', required: true, items: [
    { title: 'Reserva', value: 'ESTADO_RESERVA' }, { title: 'Pago', value: 'ESTADO_PAGO' }, { title: 'Cita', value: 'ESTADO_CITA' },
  ] },
  { field: 'codigo', descripcion: 'Estado', type: 'estado_catalogo', parametro: '$tipo_estado', required: true },
  { field: 'motivo', descripcion: 'Motivo obligatorio', type: 'textarea', required: true, maxlength: 500 },
]);

/** Obtiene las reservas y pagos del módulo administrativo. */
async function load(): Promise<void> {
  loading.value = true; error.value = '';
  try {
    const result = await $service.graphql<{ reservas: Reservation[] }>({ query: `query { reservas { id fecha hora_inicio estado_reserva estado_pago monto id_servicio persona { nombres primer_apellido segundo_apellido nro_documento } servicio { id servicio monto_base } expediente { codigo_caso } pagos { fecha_inicio fecha_confirmacion monto estado { descripcion } } } }` });
    rows.value = result.reservas;
  } catch (cause) { error.value = cause instanceof Error ? cause.message : 'No se pudieron cargar las reservas.'; }
  finally { loading.value = false; }
}

/** Abre el diálogo con el importe sugerido por el servicio o el importe actual. */
function openDialog(row: Reservation, action: 'pago' | 'estado'): void {
  selected.value = row; mode.value = action;
  form.value = action === 'pago'
    ? { monto: row.servicio.monto_base ?? row.monto ?? '', referencia: '', observacion: '' }
    : { tipo_estado: 'ESTADO_RESERVA', codigo: null, motivo: '' };
  dialog.value = true;
}

/** Ejecuta el registro manual o el cambio administrativo con auditoría. */
async function save(data: CrudRecord): Promise<void> {
  if (!selected.value || saving.value) return;
  saving.value = true; error.value = '';
  try {
    if (mode.value === 'pago') {
      await $service.graphql({ query: `mutation($input: RegistrarPagoManualInput!) { registrarPagoManual(input: $input) { id fecha_confirmacion } }`, variables: { input: { id_reserva: selected.value.id, monto: String(data.monto), referencia: data.referencia || null, observacion: data.observacion || null } } });
    } else {
      await $service.graphql({ query: `mutation($input: CambiarEstadoGestionInput!) { cambiarEstadoGestion(input: $input) { id } }`, variables: { input: { id_reserva: selected.value.id, tipo_estado: data.tipo_estado, codigo: data.codigo, motivo: data.motivo } } });
    }
    dialog.value = false; await load();
  } catch (cause) { error.value = cause instanceof Error ? cause.message : 'No se pudo guardar el cambio.'; throw cause; }
  finally { saving.value = false; }
}

/** Nombre completo del paciente asociado. */
function patientName(row: Reservation): string { return [row.persona?.nombres, row.persona?.primer_apellido, row.persona?.segundo_apellido].filter(Boolean).join(' '); }
/** Determina si ya existe pago confirmado. */
function isPaid(row: Reservation): boolean { return row.pagos?.some(payment => payment.fecha_confirmacion !== null) ?? row.estado_pago === 'Pagado'; }
/** Muestra estado pendiente o inexistente junto al estado pagado. */
function paymentStatus(row: Reservation): string { return row.pagos?.find(payment => payment.fecha_confirmacion)?.estado.descripcion ?? (row.pagos?.length ? 'Pendiente' : 'Sin pago registrado'); }

onMounted(() => void load());
</script>
