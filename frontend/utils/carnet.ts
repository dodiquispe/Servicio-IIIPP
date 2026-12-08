import { errorDatoPersona, reglasPersona } from "./validacion-alta-persona";

/** Conserva solo los d?gitos del carnet hasta la longitud admitida. */
export function filtrarCi(value: string | null): string {
  return (value ?? "").replace(/\D/g, "").slice(0, reglasPersona.nro_documento.max);
}

/** Valida el CI antes de consultar o guardar. */
export function validarCi(value: string): true | string {
  const error = errorDatoPersona("nro_documento", value);
  return error ? `El carnet de identidad ${error}` : true;
}
