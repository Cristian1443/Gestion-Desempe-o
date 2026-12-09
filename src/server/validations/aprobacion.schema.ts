import { z } from "zod";
import { CODIGOS_LINEA_ESTRATEGICA } from "@/lib/lineas-estrategicas";
import { LARGO_MAX } from "@/lib/largos-objetivo";
import { CANTIDAD_DESARROLLO_ACTIVA, PESO_TOTAL_INDIVIDUALES } from "@/lib/objetivos-config";
import { CANTIDAD_OBJETIVOS_DESEMPENO } from "@/server/services/calculo-notas";

const largoMax = (campo: string, max: number) => `${campo} no puede tener más de ${max} caracteres.`;

const camposComunesObjetivoIndividual = {
  descripcion: z
    .string()
    .min(1, "La descripción es obligatoria.")
    .max(LARGO_MAX.descripcion, largoMax("La descripción", LARGO_MAX.descripcion)),
  acciones: z
    .string()
    .min(1, "Las evidencias son obligatorias.")
    .max(LARGO_MAX.evidencias, largoMax("Las evidencias", LARGO_MAX.evidencias)),
  indicador: z
    .string()
    .min(1, "La fórmula del indicador es obligatoria.")
    .max(LARGO_MAX.formula, largoMax("La fórmula del indicador", LARGO_MAX.formula)),
  linkRepositorio: z
    .string()
    .trim()
    .max(LARGO_MAX.link, largoMax("El link del repositorio", LARGO_MAX.link))
    // Un texto suelto (o un enlace sin https://) se abriría como una ruta de la propia plataforma y
    // daría "el enlace no existe": se exige un enlace completo.
    .refine(
      (v) => v === "" || /^https?:\/\/\S+$/i.test(v),
      "El link del repositorio debe ser un enlace completo que empiece por https:// (sin espacios).",
    )
    .optional()
    .transform((v) => (v ? v : undefined)),
};

export const objetivoDesempenoSchema = z.object({
  ...camposComunesObjetivoIndividual,
  tipoIndividual: z.literal("DESEMPENO"),
  nombreIndicador: z
    .string()
    .trim()
    .min(1, "El indicador es obligatorio.")
    .max(LARGO_MAX.nombreIndicador, largoMax("El indicador", LARGO_MAX.nombreIndicador)),
  meta: z
    .string()
    .trim()
    .min(1, "La meta es obligatoria.")
    .max(LARGO_MAX.meta, largoMax("La meta", LARGO_MAX.meta)),
  // Por defecto 25 %, pero la persona lo puede cambiar; entre las 4 metas la suma debe ser 100 %.
  peso: z
    .number({ invalid_type_error: "El peso debe ser un número." })
    .min(0.01, "El peso de cada meta debe ser mayor a 0.")
    .max(100, "El peso no puede ser mayor a 100."),
  lineaEstrategica: z.enum(CODIGOS_LINEA_ESTRATEGICA, {
    errorMap: () => ({ message: "Selecciona una línea estratégica." }),
  }),
});

// Los objetivos de desarrollo no llevan peso: no compiten por porcentaje
// dentro de la nota individual, solo se registran (ver calculo-notas.ts).
export const objetivoDesarrolloSchema = z.object({
  ...camposComunesObjetivoIndividual,
  tipoIndividual: z.literal("DESARROLLO"),
  competencia: z.string().min(1, "La competencia es obligatoria.").max(300),
});

export const objetivoPropuestoSchema = z.discriminatedUnion("tipoIndividual", [
  objetivoDesempenoSchema,
  objetivoDesarrolloSchema,
]);

export const proponerObjetivosSchema = z.object({
  objetivos: z
    .array(objetivoPropuestoSchema)
    .refine(
      (objetivos) => objetivos.filter((o) => o.tipoIndividual === "DESEMPENO").length === CANTIDAD_OBJETIVOS_DESEMPENO,
      `Debes proponer exactamente ${CANTIDAD_OBJETIVOS_DESEMPENO} objetivos de desempeño.`,
    )
    .refine(
      (objetivos) => objetivos.filter((o) => o.tipoIndividual === "DESARROLLO").length === CANTIDAD_DESARROLLO_ACTIVA,
      CANTIDAD_DESARROLLO_ACTIVA === 0
        ? "Los objetivos de desarrollo no se manejan este año."
        : `Debes proponer exactamente ${CANTIDAD_DESARROLLO_ACTIVA} objetivos de desarrollo.`,
    )
    .refine((objetivos) => {
      const suma = objetivos
        .filter((o) => o.tipoIndividual === "DESEMPENO")
        .reduce((acc, o) => acc + Math.round(o.peso * 100), 0);
      return suma === Math.round(PESO_TOTAL_INDIVIDUALES * 100);
    }, `La suma de los pesos de las metas debe ser exactamente ${PESO_TOTAL_INDIVIDUALES} %, ni más ni menos.`),
});

export const aprobarObjetivosSchema = z.object({
  usuarioId: z.string().min(1),
});

export const devolverObjetivosSchema = z.object({
  usuarioId: z.string().min(1),
  comentario: z
    .string()
    .min(1, "Explica qué debe ajustar el colaborador antes de reenviar.")
    .max(2000),
});
