<template>
  <v-container fluid>
    <div class="d-flex flex-wrap align-center justify-space-between ga-3 mb-4">
      <div>
        <h1 class="text-h4">Estados por tipo</h1>
        <p class="text-medium-emphasis">Administre estados de catálogo. Los estados con código del sistema están protegidos.</p>
      </div>
      <v-btn variant="outlined" prepend-icon="mdi-refresh" :loading="loading" @click="load">Actualizar</v-btn>
    </div>
    <v-alert v-if="error" type="error" variant="tonal" class="mb-4">{{ error }}</v-alert>
    <v-alert v-if="!types.length && !loading" type="info" variant="tonal" class="mb-4">No hay estados de catálogo disponibles.</v-alert>

    <v-expansion-panels v-model="openPanels" multiple>
      <v-expansion-panel v-for="type in types" :key="type">
        <v-expansion-panel-title>{{ typeLabel(type) }} <v-chip class="ml-3" size="small" variant="tonal">{{ statesByType(type).length }}</v-chip></v-expansion-panel-title>
        <v-expansion-panel-text>
          <CommonCrudTable
            :tabla="`estado-${type}`"
            :titulo="`Estados: ${typeLabel(type)}`"
            :headers="headers"
            :getrows="''"
            :filters="[]"
            :inputs="[]"
            :source-items="statesByType(type)"
            :source-loading="loading"
            :source-reload="load"
            :acciones="false"
          >
            <template #source-toolbar>
              <v-btn color="primary" variant="tonal" prepend-icon="mdi-plus" @click="openCreate(type)">Agregar estado</v-btn>
            </template>
            <template #codigo="{ item }"><code>{{ item.codigo || '—' }}</code></template>
            <template #id_estado="{ item }">
              <v-chip size="small" :color="item.id_estado === 1 ? 'success' : 'grey'" variant="tonal">{{ item.id_estado === 1 ? 'Activo' : 'Inactivo' }}</v-chip>
            </template>
            <template #actions="{ item }">
              <div class="d-flex justify-center ga-1">
                <v-btn icon="mdi-pencil" size="small" variant="tonal" :disabled="isSystemState(item)" :aria-label="`Editar estado ${item.descripcion}`" @click="openEdit(item)" />
                <v-btn icon="mdi-delete" size="small" color="error" variant="tonal" :disabled="isSystemState(item) || item.id_estado === 3" :aria-label="`Dar de baja estado ${item.descripcion}`" @click="deactivate(item)" />
              </div>
            </template>
          </CommonCrudTable>
        </v-expansion-panel-text>
      </v-expansion-panel>
    </v-expansion-panels>

    <DialogCrearEditar v-model="dialog" :datos="selectedState" tabla="estado" :titulo="dialogTitle" :inputs="inputs" :on-save="saveState" />
  </v-container>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import type { CrudRecord, Header, Inputs } from '~/interfaces/app/common';
type State = CrudRecord & { id: number; descripcion: string; tipo: string | null; codigo: string | null; id_estado: number };
const { $service } = useNuxtApp();
const loading = ref(false); const error = ref(''); const allStates = ref<State[]>([]);
const dialog = ref(false); const selectedType = ref(''); const selectedState = ref<CrudRecord>({}); const openPanels = ref<number[]>([]);
const headers: Header[] = [
  { title: 'Descripción', key: 'descripcion' }, { title: 'Código de sistema', key: 'codigo', crearColumna: true },
  { title: 'Estado', key: 'id_estado', crearColumna: true }, { title: 'Acciones', key: 'actions', sortable: false },
];
const statusOptions = [{ title: 'Activo', value: 1 }, { title: 'Inactivo', value: 2 }];
const inputs: Inputs[] = [
  { field: 'descripcion', descripcion: 'Nombre del estado', type: 'text', required: true, maxlength: 150 },
  { field: 'id_estado', descripcion: 'Estado', type: 'select', required: true, items: statusOptions },
];
const types = computed(() => [...new Set(allStates.value.map(state => state.tipo || 'SIN_TIPO'))].sort((a, b) => a.localeCompare(b, 'es')));
const dialogTitle = computed(() => `${selectedState.value.id ? 'Editar' : 'Crear'} estado: ${typeLabel(selectedType.value)}`);
function typeLabel(type: string): string { return type === 'SIN_TIPO' ? 'Sin tipo' : type.replaceAll('_', ' ').toLocaleLowerCase('es').replace(/(^|\s)\S/g, value => value.toLocaleUpperCase('es')); }
function statesByType(type: string): State[] { return allStates.value.filter(state => (state.tipo || 'SIN_TIPO') === type); }
function isSystemState(item: CrudRecord): boolean { return Boolean(item.codigo) || Number(item.id) <= 3 || ['activo', 'inactivo', 'eliminado', 'eliminada', 'baja'].some(value => `${item.descripcion ?? ''} ${item.tipo ?? ''}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().includes(value)); }
async function load(): Promise<void> {
  loading.value = true; error.value = '';
  try {
    const states: State[] = []; let page = 1; let count = 0;
    do {
      const result = await $service.graphql<{ estados: { rows: State[]; count: number } }>({ query: `query($limit: Int!, $pagina: Int!) { estados(limit: $limit, pagina: $pagina) { rows { id descripcion valor tipo codigo id_estado } count } }`, variables: { limit: 100, pagina: page } });
      states.push(...result.estados.rows); count = result.estados.count; page++;
      if (!result.estados.rows.length) break;
    } while (states.length < count);
    allStates.value = states.filter(state => state.id_estado !== 3);
  } catch (cause) { error.value = cause instanceof Error ? cause.message : 'No se pudieron cargar los estados'; }
  finally { loading.value = false; }
}
function openCreate(type: string): void { selectedType.value = type; selectedState.value = { tipo: type === 'SIN_TIPO' ? null : type, id_estado: 1 }; dialog.value = true; }
function openEdit(state: CrudRecord): void { selectedType.value = String(state.tipo || 'SIN_TIPO'); selectedState.value = { ...state }; dialog.value = true; }
async function saveState(data: CrudRecord, editing: boolean): Promise<void> {
  const tipo = selectedType.value === 'SIN_TIPO' ? null : selectedType.value;
  if (editing) {
    await $service.graphql({ query: `mutation($input: UpdateEstadoInput!) { updateEstado(updateEstadoInput: $input) { id } }`, variables: { input: { id: selectedState.value.id, valor: data.descripcion, id_estado: data.id_estado, tipo } } });
  } else {
    await $service.graphql({ query: `mutation($input: CreateEstadoInput!) { createEstado(createEstadoInput: $input) { id } }`, variables: { input: { valor: data.descripcion, id_estado: data.id_estado ?? 1, tipo } } });
  }
  useMessage().success(editing ? 'Estado actualizado' : 'Estado creado'); await load();
}
async function deactivate(item: CrudRecord): Promise<void> {
  if (isSystemState(item) || !window.confirm(`¿Dar de baja el estado “${String(item.descripcion)}”? Si está en uso, el servidor rechazará la operación.`)) return;
  try {
    await $service.graphql({ query: `mutation($id: Int!) { removeEstado(id: $id) { id id_estado } }`, variables: { id: item.id } });
    useMessage().success('Estado dado de baja'); await load();
  } catch (cause) { useMessage().error(cause instanceof Error ? cause.message : 'No se pudo dar de baja el estado'); }
}
onMounted(() => void load());
</script>
