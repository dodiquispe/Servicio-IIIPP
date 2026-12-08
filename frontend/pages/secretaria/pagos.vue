<template>
  <main class="pa-4">
    <div class="d-flex align-center justify-space-between flex-wrap ga-3 mb-5">
      <div>
        <div class="text-overline text-primary">SECRETARÍA</div>
        <h1 class="text-h4">Pagos</h1>
        <p class="text-body-2 text-medium-emphasis">Consulta de pagos y reservas. La Secretaría no modifica estados.</p>
      </div>
      <v-btn variant="outlined" prepend-icon="mdi-refresh" :loading="loading" @click="load">Actualizar</v-btn>
    </div>
    <v-alert v-if="error" type="error" variant="tonal" class="mb-4">{{ error }}</v-alert>
    <CommonCrudTable tabla="reserva" titulo="Pagos" :headers="headers" getrows="" :filters="[]" :inputs="[]" :source-items="rows" :source-loading="loading" :acciones="false">
      <template #paciente="{ item }">{{ patientName(item) }}</template>
      <template #ci="{ item }">{{ item.persona?.nro_documento ?? '—' }}</template>
      <template #codigo="{ item }">{{ item.expediente?.codigo_caso ?? '—' }}</template>
      <template #fecha_pago="{ item }">{{ latestPayment(item)?.fecha_confirmacion ? formatDate(latestPayment(item)!.fecha_confirmacion!) : '—' }}</template>
      <template #monto="{ item }">{{ latestPayment(item)?.monto ?? item.monto ?? '—' }}</template>
      <template #estado_pago="{ item }">{{ paymentStatus(item) }}</template>
    </CommonCrudTable>
  </main>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import type { Header } from '~/interfaces/app/common';

interface Payment { monto: string; fecha_confirmacion: string | null; fecha_inicio: string; estado?: { descripcion: string } }
interface Row {
  id: string; fecha: string; hora_inicio: string; estado_reserva: string; estado_pago: string | null;
  monto: string | null; persona?: { nombres: string; primer_apellido: string | null; segundo_apellido: string | null; nro_documento: string | null };
  expediente?: { codigo_caso: string } | null; servicio: { servicio: string }; pagos: Payment[];
}

const { $service } = useNuxtApp();
const rows = ref<Row[]>([]);
const loading = ref(false);
const error = ref('');
const headers: Header[] = [
  { title: 'Paciente', key: 'paciente', crearColumna: true },
  { title: 'CI', key: 'ci', crearColumna: true },
  { title: 'Código', key: 'codigo', crearColumna: true },
  { title: 'Servicio', key: 'servicio.servicio' },
  { title: 'Fecha de reserva', key: 'fecha' },
  { title: 'Estado del pago', key: 'estado_pago', crearColumna: true },
  { title: 'Monto (Bs)', key: 'monto', crearColumna: true },
  { title: 'Fecha de pago', key: 'fecha_pago', crearColumna: true },
];

onMounted(() => void load());

/** Carga reservas y el resumen de pagos para consulta. */
async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const result = await $service.graphql<{ reservas: Row[] }>({ query: $querys.staff.pagosSecretaria });
    rows.value = result.reservas;
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'No se pudieron cargar los pagos.';
  } finally {
    loading.value = false;
  }
}

/** Devuelve el pago más reciente de la reserva. */
function latestPayment(row: Row): Payment | undefined {
  return [...(row.pagos ?? [])].sort((a, b) => b.fecha_inicio.localeCompare(a.fecha_inicio))[0];
}

/** Formatea la fecha de pago para mostrarla en la tabla. */
function formatDate(value: string): string {
  return new Intl.DateTimeFormat('es-BO', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/La_Paz' }).format(new Date(value));
}

/** Combina los nombres de la persona vinculada a la reserva. */
function patientName(row: Row): string {
  const person = row.persona;
  return person ? [person.nombres, person.primer_apellido, person.segundo_apellido].filter(Boolean).join(' ') : '—';
}

/** Distingue pago confirmado, pendiente y pago inexistente. */
function paymentStatus(row: Row): string {
  return latestPayment(row)?.estado?.descripcion ?? (row.estado_pago === 'Pagado' ? 'Pagado' : row.estado_pago ?? 'Sin pago registrado');
}
</script>
