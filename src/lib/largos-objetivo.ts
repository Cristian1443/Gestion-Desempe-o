// Largos máximos (en caracteres) de los campos de texto de una meta individual. El servidor los
// valida (aprobacion.schema.ts) y el formulario no deja escribir más (ProponerObjetivosForm.tsx).
export const LARGO_MAX = {
  descripcion: 3000,
  evidencias: 3000,
  nombreIndicador: 500,
  formula: 3000,
  meta: 500,
  // Un enlace de SharePoint con la ruta codificada puede ser largo.
  link: 2000,
} as const;
