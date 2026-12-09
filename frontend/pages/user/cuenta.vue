<!-- Mi cuenta para Administrador, Coordinador, Secretaria, Responsable y Practicante.
     No recibe props ni emite eventos. Consulta misServicios, guarda con actualizarMiPerfil
     y cambia la contraseña con cambiarMiContrasena. Informa errores con el snackbar común. -->
<template>
  <v-container max-width="900">
    <v-card variant="outlined" class="mb-4">
      <v-card-item title="Mi cuenta" subtitle="Datos personales y de contacto">
        <template #prepend>
          <v-avatar color="primary">{{ initials }}</v-avatar>
        </template>
      </v-card-item>
      <v-card-text>
        <div class="d-flex flex-wrap ga-2">
          <v-chip v-for="role in roles" :key="role" size="small">{{ role }}</v-chip>
          <v-chip v-if="user" size="small" variant="tonal" color="success">Activo</v-chip>
        </div>
      </v-card-text>
      <v-divider />
      <v-card-text>
        <v-list density="compact" class="py-0">
          <v-row dense>
            <v-col v-for="item in details" :key="item.title" cols="12" sm="6">
              <v-list-item :prepend-icon="item.icon" :title="item.title">
                <div class="text-body-2 text-break">{{ item.value || "No registrado" }}</div>
              </v-list-item>
            </v-col>
          </v-row>
        </v-list>
      </v-card-text>
      <v-card-actions>
        <v-btn color="primary" prepend-icon="mdi-pencil" :disabled="!user" @click="editing = true">
          Editar contacto
        </v-btn>
      </v-card-actions>
    </v-card>

    <CommonDialogCrearEditar
      v-model="editing"
      tabla="Contacto"
      titulo="Editar datos de contacto"
      :datos="contactData"
      :inputs="contactFields"
      :on-save="saveProfile"
    />

    <v-card variant="outlined">
      <v-card-title>Cambiar contraseña</v-card-title>
      <v-divider />
      <v-card-text>
        <v-form @submit.prevent="changePassword">
          <v-text-field v-model="currentPassword" label="Contraseña actual" type="password" autocomplete="current-password" />
          <v-text-field v-model="newPassword" label="Nueva contraseña (mínimo 8 caracteres)" type="password" autocomplete="new-password" />
          <v-text-field v-model="confirmPassword" label="Confirmar nueva contraseña" type="password" autocomplete="new-password" />
          <v-btn color="primary" type="submit" :loading="changingPassword"
            :disabled="!currentPassword || newPassword.length < 8 || newPassword !== confirmPassword">
            Cambiar contraseña
          </v-btn>
        </v-form>
      </v-card-text>
    </v-card>
  </v-container>
</template>

<script setup lang="ts">
import type { CrudRecord, Inputs } from "~/interfaces/app/common";
import { getCurrentUserServiceAssignments, sessionHasRole, useUserSession, type ServiceAssignment } from "~/utils/session";
import { errorDatoPersona } from "~/utils/validacion-alta-persona";

const session = useUserSession();
const { $service } = useNuxtApp();
const message = useMessage();
const user = computed(() => session.usuario.value);
const fullName = computed(() => [user.value?.persona?.nombres, user.value?.persona?.primer_apellido, user.value?.persona?.segundo_apellido].filter(Boolean).join(" "));
const initials = computed(() => (fullName.value || user.value?.nombre_usuario || "Usuario").split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join("").toLocaleUpperCase());
const roles = computed(() => (session.roles.value ?? []).filter((role) => role.id_estado === 1).map((role) => role.descripcion));
const services = ref<string[]>([]);
const editing = ref(false);
const currentPassword = ref("");
const newPassword = ref("");
const confirmPassword = ref("");
const changingPassword = ref(false);
const contactData = computed(() => ({
  id: user.value?.id,
  correo: user.value?.correo || user.value?.persona?.correo_personal || "",
  movil: user.value?.persona?.movil || "",
}));
const details = computed(() => [
  { icon: "mdi-account", title: "Nombre", value: fullName.value },
  { icon: "mdi-card-account-details", title: "Carnet de identidad", value: user.value?.persona?.nro_documento },
  { icon: "mdi-account-circle", title: "Usuario", value: user.value?.nombre_usuario },
  { icon: "mdi-email", title: "Correo electrónico", value: contactData.value.correo },
  { icon: "mdi-cellphone", title: "Celular", value: contactData.value.movil },
  { icon: "mdi-badge-account", title: "Puesto", value: null },
  { icon: "mdi-briefcase", title: "Cargo", value: roles.value.join(", ") },
  { icon: "mdi-domain", title: "Unidad", value: "IIIPP – Carrera de Psicología, UMSA" },
  { icon: "mdi-format-list-bulleted", title: "Servicios asignados", value: services.value.join(", ") },
]);
const contactFields: Inputs[] = [
  { field: "correo", descripcion: "Correo electrónico", type: "text", col: 7, maxlength: 100, validate: validateEmail },
  { field: "movil", descripcion: "Celular", type: "text", col: 5, validate: validateMobile },
];

/**
 * Valida el correo opcional.
 * @param value Entrada del campo de correo.
 * @returns Salida válida o mensaje del campo.
 */
function validateEmail(value: unknown): true | string {
  const email = String(value ?? "").trim();
  return !email || errorDatoPersona("correo_personal", email) || true;
}

/**
 * Valida el celular opcional.
 * @param value Entrada del campo de celular.
 * @returns Salida válida o mensaje del campo.
 */
function validateMobile(value: unknown): true | string {
  const mobile = String(value ?? "").trim();
  return !mobile || errorDatoPersona("movil", mobile) || true;
}

/**
 * Consulta los servicios vigentes del personal asignable y avisa si falla.
 * @returns Salida sin valor.
 */
async function loadServices(): Promise<void> {
  const assignedRoles = ["responsable", "practicante"].filter((role) => sessionHasRole(session.roles.value, role));
  if (!user.value || !assignedRoles.length) return;
  try {
    const result = await $service.graphql<{ misServicios: ServiceAssignment[] }>({ query: $querys.staff.misServicios });
    const names = assignedRoles.flatMap((role) =>
      getCurrentUserServiceAssignments(result.misServicios, user.value?.id ?? "", role)
        .map((assignment) => assignment.servicio.servicio),
    );
    services.value = [...new Set(names)];
  } catch {
    message.error("No se pudieron consultar los servicios asignados.");
  }
}

/**
 * Guarda el contacto y actualiza la sesión con los datos devueltos por el servidor.
 * @param data Entrada del formulario común.
 * @returns Salida sin valor.
 * @throws Propaga los errores de actualizarMiPerfil al snackbar del diálogo.
 */
async function saveProfile(data: CrudRecord): Promise<void> {
  const result = await $service.graphql<{ actualizarMiPerfil: NonNullable<typeof user.value> }>({
    query: `mutation($correo: String, $movil: String) {
      actualizarMiPerfil(correo: $correo, movil: $movil) { id correo persona { correo_personal movil } }
    }`,
    variables: { correo: String(data.correo ?? "").trim() || null, movil: String(data.movil ?? "").trim() || null },
  });
  if (!user.value) return;
  const updated = result.actualizarMiPerfil;
  session.usuario.value = {
    ...user.value,
    correo: updated.correo,
    persona: { ...user.value.persona, ...updated.persona },
  };
}

/**
 * Cambia la contraseña de la cuenta y muestra el resultado con el snackbar común.
 * @returns Salida sin valor.
 */
async function changePassword(): Promise<void> {
  if (changingPassword.value || !currentPassword.value || newPassword.value.length < 8 || newPassword.value !== confirmPassword.value) return;
  changingPassword.value = true;
  try {
    await $service.graphql({ query: `mutation($actual: String!, $nueva: String!) { cambiarMiContrasena(actual: $actual, nueva: $nueva) }`, variables: { actual: currentPassword.value, nueva: newPassword.value } });
    currentPassword.value = "";
    newPassword.value = "";
    confirmPassword.value = "";
    message.success("La contraseña se cambió correctamente.");
  } catch (error) {
    message.error(error instanceof Error ? error.message : "No se pudo cambiar la contraseña.");
  } finally {
    changingPassword.value = false;
  }
}

onMounted(loadServices);
</script>
