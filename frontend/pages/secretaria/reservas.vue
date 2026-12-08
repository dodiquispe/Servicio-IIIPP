<template>
  <v-container fluid>
    <div class="d-flex align-center justify-space-between flex-wrap ga-3 mb-5">
      <div>
        <div class="text-overline text-primary">SECRETARÍA</div>
        <h1 class="text-h4">Reservas recibidas</h1>
      </div>
    </div>

    <v-alert v-if="error" type="error" variant="tonal" class="mb-4">
      {{ error }}
    </v-alert>
    <v-alert type="info" variant="tonal" class="mb-4">
      Esta vista permite consultar reservas. Los estados de pago se gestionan únicamente desde Administración.
    </v-alert>

    <CommonCrudTable
      tabla="reserva"
      titulo="Reservas recibidas"
      :headers="headers"
      getrows=""
      :filters="[]"
      :inputs="[]"
      :source-items="reservas"
      :source-loading="cargando"
      :acciones="false"
      :source-reload="cargarReservas"
    >
      <template #source-toolbar>
        <v-spacer />
        <v-btn to="/secretaria/pagos" color="primary" variant="tonal" prepend-icon="mdi-cash-check">
          Revisar pagos
        </v-btn>
        <v-btn
          variant="outlined"
          prepend-icon="mdi-refresh"
          :loading="cargando"
          @click="cargarReservas"
        >
          Actualizar
        </v-btn>
      </template>
      <template #paciente="{ item }">
        {{ nombrePaciente(item) }}
      </template>
      <template #fecha="{ item }">
        {{ formatoFecha(item.fecha) }}
      </template>
      <template #hora_inicio="{ item }">
        {{ item.hora_inicio.slice(0, 5) }}
      </template>
    </CommonCrudTable>
  </v-container>
</template>

<script setup lang="ts">
import { $querys } from "~/utils/querys.graphql";
import type { CrudRecord } from "~/interfaces/app/common";

interface Reserva extends CrudRecord {
  id: string;
  fecha: string;
  hora_inicio: string;
  canal: string;
  estado_reserva: string;
  estado_pago: string | null;
  servicio: { servicio: string };
  expediente: {
    codigo_caso: string;
    persona: {
      nombres: string;
      primer_apellido: string | null;
      segundo_apellido: string | null;
    };
  } | null;
  persona: { nombres: string; primer_apellido: string | null; segundo_apellido: string | null };
}

const { $service } = useNuxtApp();
const reservas = ref<Reserva[]>([]);
const cargando = ref(false);
const error = ref("");
const headers = [
  { title: "Paciente", key: "paciente", crearColumna: true },
  { title: "Caso", key: "expediente.codigo_caso" },
  { title: "Servicio", key: "servicio.servicio" },
  { title: "Fecha", key: "fecha", crearColumna: true },
  { title: "Hora", key: "hora_inicio", crearColumna: true },
  { title: "Estado", key: "estado_reserva", crearColumna: true },
];

onMounted(() => void cargarReservas());

async function cargarReservas() {
  cargando.value = true;
  error.value = "";
  try {
    const result = await $service.graphql<{ reservas: Reserva[] }>({
      query: $querys.staff.reservasSecretaria,
    });
    reservas.value = result.reservas;
  } catch (requestError) {
    error.value =
      requestError instanceof Error
        ? requestError.message
        : "No se pudieron cargar las reservas.";
  } finally {
    cargando.value = false;
  }
}

function nombrePaciente(reserva: Reserva) {
  const persona = reserva.persona;
  return [persona.nombres, persona.primer_apellido, persona.segundo_apellido]
    .filter(Boolean)
    .join(" ");
}

function formatoFecha(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return new Intl.DateTimeFormat("es", { dateStyle: "medium" }).format(
    new Date(year, month - 1, day),
  );
}
</script>
