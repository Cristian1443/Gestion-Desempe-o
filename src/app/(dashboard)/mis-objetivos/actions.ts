"use server";

import { revalidatePath } from "next/cache";
import { requireUsuarioAutenticado } from "@/server/auth/rbac";
import {
  ErrorAprobacion,
  actualizarLinkRepositorio,
  proponerObjetivosIndividuales,
} from "@/server/services/aprobaciones.service";
import { ErrorEvidencia, guardarEvidencia } from "@/server/services/evidencias.service";
import { proponerObjetivosSchema } from "@/server/validations/aprobacion.schema";
import { guardarEvidenciaSchema } from "@/server/validations/seguimiento.schema";

export type EstadoAccionReporte = { ok: true } | { ok: false; error: string };

export async function accionProponerObjetivos(objetivos: unknown): Promise<EstadoAccionReporte> {
  const usuario = await requireUsuarioAutenticado();

  const parsed = proponerObjetivosSchema.safeParse({ objetivos });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  try {
    await proponerObjetivosIndividuales(usuario.usuarioId, parsed.data.objetivos);
  } catch (error) {
    if (error instanceof ErrorAprobacion) {
      return { ok: false, error: error.message };
    }
    return { ok: false, error: "Ocurrió un error inesperado al enviar la propuesta." };
  }

  revalidatePath("/mis-objetivos");
  revalidatePath("/mi-equipo");
  return { ok: true };
}

// Acciones realizadas de un objetivo propio, para el próximo seguimiento (solo antes de que empiece).
export async function accionGuardarEvidencia(input: unknown): Promise<EstadoAccionReporte> {
  const usuario = await requireUsuarioAutenticado();

  const parsed = guardarEvidenciaSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  try {
    await guardarEvidencia({ usuarioId: usuario.usuarioId, ...parsed.data });
  } catch (error) {
    if (error instanceof ErrorEvidencia) return { ok: false, error: error.message };
    return { ok: false, error: "Ocurrió un error inesperado al guardar las acciones realizadas." };
  }

  revalidatePath("/mis-objetivos");
  revalidatePath("/mi-equipo");
  return { ok: true };
}

// Corregir el link del repositorio de una meta propia (o de las 4) sin volver a proponerlas.
export async function accionActualizarLink(
  input: { objetivoId: string; link: string; todas: boolean },
): Promise<EstadoAccionReporte & { link?: string }> {
  const usuario = await requireUsuarioAutenticado();
  if (!input || typeof input.objetivoId !== "string" || typeof input.link !== "string") {
    return { ok: false, error: "Datos inválidos." };
  }

  try {
    const { link } = await actualizarLinkRepositorio({
      usuarioId: usuario.usuarioId,
      objetivoId: input.objetivoId,
      link: input.link,
      todas: input.todas === true,
    });
    revalidatePath("/mis-objetivos");
    revalidatePath("/mi-equipo");
    return { ok: true, link };
  } catch (error) {
    if (error instanceof ErrorAprobacion) return { ok: false, error: error.message };
    return { ok: false, error: "Ocurrió un error inesperado al guardar el link." };
  }
}
