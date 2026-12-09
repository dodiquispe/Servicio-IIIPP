<!-- Campana de los cinco roles internos. Sin props ni eventos externos.
     Consulta misNotificaciones y contarNoLeidas, llama marcarLeida y marcarTodasLeidas.
     Muestra errores de las acciones en el snackbar y permite reintentar la consulta al abrir. -->
<template>
  <v-menu v-model="open" :close-on-content-click="false" location="bottom end" max-width="min(380px, 95vw)">
    <template #activator="{ props }">
      <v-btn v-bind="props" icon aria-label="Notificaciones">
        <v-badge :model-value="unread > 0" :content="unread" color="error">
          <v-icon icon="mdi-bell" />
        </v-badge>
      </v-btn>
    </template>
    <v-card min-width="260">
      <v-card-title>Notificaciones</v-card-title>
      <v-card-subtitle v-if="newPatients">{{ newPatients }} pacientes nuevos</v-card-subtitle>
      <v-card-actions v-if="unread > 0">
        <v-btn color="primary" :disabled="busy" @click="markAll">Marcar todas como leídas</v-btn>
      </v-card-actions>
      <v-list max-height="420" class="overflow-y-auto">
        <v-list-item v-if="loadError" title="No se pudieron consultar las notificaciones" @click="refresh" />
        <v-list-item v-else-if="!items.length" :title="loading ? 'Cargando…' : 'No tienes notificaciones'" />
        <v-list-item v-for="item in items" :key="item.id" :active="!item.leidaEn"
          :prepend-icon="getIcon(item.evento)" :title="item.titulo" :disabled="busy" @click="openItem(item)">
          <div class="text-body-2 text-break">{{ item.mensaje }}</div>
          <div class="text-caption">{{ formatTime(item.fecha) }}</div>
        </v-list-item>
      </v-list>
    </v-card>
  </v-menu>
</template>

<script setup lang="ts">
interface NotificationItem {
  id: string;
  evento: string;
  titulo: string;
  mensaje: string;
  enlace: string;
  fecha: string;
  leidaEn: string | null;
}

const POLL_INTERVAL_MS = 60_000;
const ICONS: Record<string, string> = {
  caso_asignado: "mdi-account-plus",
  cita_agendada: "mdi-calendar-check",
  caso_derivado: "mdi-account-arrow-right",
  no_asistio: "mdi-calendar-alert",
  cita_reagendada: "mdi-calendar-clock",
  cita_cancelada: "mdi-calendar-remove",
  servicio_sin_responsable: "mdi-alert",
  sesion_sin_registrar: "mdi-clock-outline",
  cuenta_bloqueada: "mdi-lock",
};
const { $service } = useNuxtApp();
const message = useMessage();
const open = ref(false);
const unread = ref(0);
const newPatients = ref(0);
const items = ref<NotificationItem[]>([]);
const loading = ref(false);
const busy = ref(false);
const loadError = ref(false);
let pollTimer: ReturnType<typeof setInterval> | undefined;
let revision = 0;

/**
 * Selecciona el icono de la notificación.
 * @param event Entrada con el evento.
 * @returns Salida con el nombre del icono.
 */
function getIcon(event: string): string {
  return ICONS[event] ?? "mdi-bell";
}

/**
 * Expresa la antigüedad de la notificación en español.
 * @param date Entrada con la fecha ISO.
 * @returns Salida con el tiempo relativo.
 */
function formatTime(date: string): string {
  const minutes = Math.max(0, Math.floor((Date.now() - Date.parse(date)) / 60_000));
  if (minutes === 0) return "Ahora";
  const relative = new Intl.RelativeTimeFormat("es", { numeric: "auto" });
  if (minutes < 60) return relative.format(-minutes, "minute");
  if (minutes < 1440) return relative.format(-Math.floor(minutes / 60), "hour");
  return relative.format(-Math.floor(minutes / 1440), "day");
}

/**
 * Actualiza la bandeja y el contador sin solapar consultas.
 * @returns Salida sin valor.
 */
async function refresh(): Promise<void> {
  if (loading.value || busy.value || document.hidden) return;
  loading.value = true;
  loadError.value = false;
  const requestRevision = revision;
  try {
    const result = await $service.graphql<{ misNotificaciones: { items: NotificationItem[]; noLeidas: number; pacientesNuevos: number } }>({
      query: `query {
        misNotificaciones { noLeidas pacientesNuevos items { id evento titulo mensaje enlace fecha leidaEn } }
      }`,
    });
    if (requestRevision !== revision) return;
    items.value = result.misNotificaciones.items;
    unread.value = result.misNotificaciones.noLeidas;
    newPatients.value = result.misNotificaciones.pacientesNuevos;
  } catch {
    loadError.value = true;
  } finally {
    loading.value = false;
    if (requestRevision !== revision) void refresh();
  }
}

/**
 * Marca la notificación propia y navega dentro de la aplicación.
 * @param item Entrada seleccionada en la bandeja.
 * @returns Salida sin valor.
 */
async function openItem(item: NotificationItem): Promise<void> {
  if (busy.value || !/^\/(?![\/\\])/.test(item.enlace) || /[\\\r\n]/.test(item.enlace)) return;
  busy.value = true;
  revision++;
  try {
    if (!item.leidaEn) {
      await $service.graphql({
        query: "mutation ($id: String!) { marcarLeida(id: $id) }",
        variables: { id: item.id },
      });
      item.leidaEn = new Date().toISOString();
      unread.value = Math.max(0, unread.value - 1);
      if (["cita_agendada", "caso_derivado"].includes(item.evento)) newPatients.value = Math.max(0, newPatients.value - 1);
    }
    open.value = false;
    await navigateTo(item.enlace);
  } catch {
    message.error("No se pudo abrir la notificación.");
  } finally {
    busy.value = false;
    void refresh();
  }
}

/**
 * Marca toda la bandeja y vuelve a consultar el contador.
 * @returns Salida sin valor.
 */
async function markAll(): Promise<void> {
  if (busy.value) return;
  busy.value = true;
  revision++;
  try {
    await $service.graphql({ query: "mutation { marcarTodasLeidas }" });
    const now = new Date().toISOString();
    for (const item of items.value) item.leidaEn ??= now;
    unread.value = 0;
    newPatients.value = 0;
  } catch {
    message.error("No se pudieron marcar las notificaciones.");
  } finally {
    busy.value = false;
    void refresh();
  }
}

watch(open, (value) => { if (value) void refresh(); });
onMounted(() => {
  void refresh();
  pollTimer = setInterval(refresh, POLL_INTERVAL_MS);
  window.addEventListener("focus", refresh);
});
onBeforeUnmount(() => {
  clearInterval(pollTimer);
  window.removeEventListener("focus", refresh);
});
</script>
