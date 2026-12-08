<template>
  <v-autocomplete
    :model-value="modelValue"
    :items="options"
    item-title="descripcion"
    item-value="codigo"
    :label="label"
    :loading="loading"
    :disabled="loading || !!error"
    clearable
    density="compact"
    variant="outlined"
    hide-details="auto"
    @update:model-value="emit('update:modelValue', $event)"
  />
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
const props = defineProps<{ modelValue: string | null; label: string; tipo: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: string | null] }>();
const { $service } = useNuxtApp();
interface EstadoOption { id: number; codigo: string | null; descripcion: string; tipo: string; id_estado: number }
const options = ref<EstadoOption[]>([]);
const loading = ref(false);
const error = ref('');
async function load(): Promise<void> {
  loading.value = true; error.value = '';
  try {
    const result = await $service.graphql<{ estado: EstadoOption[] }>({
      query: `query($tipo: String!) { estado(tipo: $tipo) { id codigo descripcion tipo id_estado } }`,
      variables: { tipo: props.tipo },
    });
    options.value = result.estado.filter(state => state.tipo === props.tipo && state.id_estado === 1 && !!state.codigo);
  } catch (cause) { error.value = cause instanceof Error ? cause.message : 'No se pudieron cargar estados'; }
  finally { loading.value = false; }
}
onMounted(() => void load());
watch(() => props.tipo, () => { emit('update:modelValue', null); void load(); });
</script>
