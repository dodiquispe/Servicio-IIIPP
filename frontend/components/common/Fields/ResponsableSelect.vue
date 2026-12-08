<template>
  <v-autocomplete
    :model-value="modelValue"
    :items="options"
    item-title="nombre"
    item-value="id"
    :label="label"
    :loading="loading"
    :disabled="loading || !!error"
    :rules="rules"
    :required="required"
    clearable
    density="compact"
    variant="outlined"
    hide-details="auto"
    @update:model-value="emit('update:modelValue', $event)"
  />
</template>

<script setup lang="ts">
interface Responsable {
  id: string;
  id_estado: number;
  persona: { nombres: string; primer_apellido?: string | null; segundo_apellido?: string | null; nro_documento?: string | null };
  usuario_rol: Array<{ id_estado: number; rol: { descripcion: string; id_estado: number } }>;
}
const props = withDefaults(defineProps<{
  modelValue: string | null;
  label?: string;
  required?: boolean;
  rules?: Array<(value: unknown) => boolean | string>;
}>(), { label: 'Responsable', required: false, rules: () => [] });
const emit = defineEmits<{ 'update:modelValue': [value: string | null] }>();
const { $service } = useNuxtApp();
const { opciones, loading, error } = useFieldOptions(async () => {
  const result = await $service.graphql<{ responsablesDisponibles: Responsable[] }>({
    query: `query { responsablesDisponibles { id id_estado persona { nombres primer_apellido segundo_apellido nro_documento } usuario_rol { id_estado rol { descripcion id_estado } } } }`,
  });
  const byId = new Map<string, { id: string; nombre: string }>();
  for (const user of result.responsablesDisponibles) {
    if (user.id_estado !== 1) continue;
    const hasActiveResponsibleRole = user.usuario_rol.some(link =>
      link.id_estado === 1 && link.rol.id_estado === 1 &&
      link.rol.descripcion.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().includes('responsable'),
    );
    if (!hasActiveResponsibleRole) continue;
    const nombre = [user.persona.nombres, user.persona.primer_apellido, user.persona.segundo_apellido].filter(Boolean).join(' ');
    byId.set(user.id, { id: user.id, nombre: user.persona.nro_documento ? `${nombre} · CI ${user.persona.nro_documento}` : nombre });
  }
  return [...byId.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
});
</script>
