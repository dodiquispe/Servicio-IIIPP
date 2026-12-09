<!-- CRUD de tipos de atención para Administrador. Sin props ni eventos externos.
     Usa parametros, createParametro, updateParametro y removeParametro.
     Informa errores con el snackbar común. -->
<template>
  <main>
    <CommonCrudTable
      tabla="parametro"
      titulo="Tipos de atención"
      :headers="headers"
      getrows=""
      :filters="[]"
      :inputs="inputs"
      :source-items="items"
      :source-loading="loading"
      :source-reload="loadTypes"
      :on-save="saveType"
      id-type="Int"
    >
      <template #id_estado="{ item }">
        <v-chip :color="item.id_estado === 1 ? 'success' : 'grey'" size="small">
          {{ item.id_estado === 1 ? "Activo" : "Inactivo" }}
        </v-chip>
      </template>
    </CommonCrudTable>
  </main>
</template>

<script setup lang="ts">
import type { CrudRecord, Header, Inputs } from "~/interfaces/app/common";

const TIPO_ATENCION = "tipo_atencion";
const { $service } = useNuxtApp();
const message = useMessage();
const items = ref<CrudRecord[]>([]);
const loading = ref(false);
const headers: Header[] = [
  { title: "Tipo de atención", key: "valor" },
  { title: "Estado", key: "id_estado", crearColumna: true },
  { title: "Acciones", key: "actions", sortable: false },
];
const inputs: Inputs[] = [
  { field: "valor", descripcion: "Tipo de atención", type: "text", required: true, maxlength: 200 },
  { field: "id_estado", descripcion: "Estado", type: "estado", items: [
    { title: "Activo", value: 1 }, { title: "Inactivo", value: 2 },
  ] },
];

/**
 * Carga los tipos activos e inactivos para su administración.
 * @returns Salida con la lista de tipos.
 */
async function loadTypes(): Promise<void> {
  loading.value = true;
  try {
    const result = await $service.graphql<{ parametros: Array<{ tipo: string; id_estado: number; valor: string }> }>({
      query: "query { parametros { id valor tipo id_estado } }",
    });
    items.value = result.parametros.filter((item) => item.tipo === TIPO_ATENCION && [1, 2].includes(item.id_estado))
      .sort((first, second) => first.valor.localeCompare(second.valor, "es"));
  } catch (error) {
    message.error(error instanceof Error ? error.message : "No se pudieron consultar los tipos de atención.");
  } finally {
    loading.value = false;
  }
}

/**
 * Guarda el tipo desde el diálogo común.
 * @param data Entrada con los valores del formulario.
 * @param isEditing Entrada que identifica una edición.
 * @returns Salida al confirmar la mutación.
 * @throws Propaga el error del catálogo al diálogo común.
 */
async function saveType(data: CrudRecord, isEditing: boolean): Promise<void> {
  const input = { tipo: TIPO_ATENCION, valor: String(data.valor ?? "").trim(), id_estado: Number(data.id_estado ?? 1) };
  await $service.graphql({
    query: isEditing
      ? "mutation ($input: UpdateParametroInput!) { updateParametro(updateParametroInput: $input) { id } }"
      : "mutation ($input: CreateParametroInput!) { createParametro(createParametroInput: $input) { id } }",
    variables: { input: isEditing ? { ...input, id: data.id } : input },
  });
}

onMounted(loadTypes);
</script>
