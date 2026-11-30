import { formatearFecha } from "@/lib/fecha";
import { db } from "@/server/db";
import { obtenerContextoFranjas, type ContextoFranjas } from "@/server/services/periodos.service";

export class ErrorEvidencia extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ErrorEvidencia";
  }
}

// "Acciones realizadas": lo que el colaborador cuenta que hizo, un texto por objetivo
// individual y por seguimiento. Se escribe desde que termina el seguimiento anterior (o desde
// que se aprueba la meta) y se puede seguir escribiendo y corrigiendo MIENTRAS el seguimiento
// siga en curso, para que el jefe lo tenga a la mano. Cuando ese seguimiento termina y aún no
// empieza otro, o no quedan más seguimientos, la ventana está cerrada.
export type VentanaEvidencia =
  | {
      abierta: true;
      // true si el seguimiento ya empezó (se puede escribir hasta que termine).
      enCurso: boolean;
      seguimiento: { id: string; numero: number; fechaInicio: Date; fechaFin: Date };
    }
  | { abierta: false; motivo: string };

export function ventanaEvidencia(
  franjas: Pick<ContextoFranjas, "seguimientoEnCurso" | "proximoSeguimiento">,
): VentanaEvidencia {
  const { seguimientoEnCurso, proximoSeguimiento } = franjas;

  if (seguimientoEnCurso) return { abierta: true, enCurso: true, seguimiento: seguimientoEnCurso };
  if (!proximoSeguimiento) {
    return { abierta: false, motivo: "No quedan seguimientos programados en este periodo." };
  }
  return { abierta: true, enCurso: false, seguimiento: proximoSeguimiento };
}

export function textoVentanaCerrada(ventana: Extract<VentanaEvidencia, { abierta: false }>): string {
  return ventana.motivo;
}

export function textoVentanaAbierta(ventana: Extract<VentanaEvidencia, { abierta: true }>): string {
  const { numero, fechaInicio, fechaFin } = ventana.seguimiento;
  return ventana.enCurso
    ? `El seguimiento ${numero} está en curso: cuéntanos qué hiciste. Puedes escribir y corregir hasta el ${formatearFecha(fechaFin)}.`
    : `Cuéntanos qué hiciste antes del seguimiento ${numero} (del ${formatearFecha(fechaInicio)} al ${formatearFecha(fechaFin)}).`;
}

// Guarda (o corrige) las acciones realizadas de un objetivo propio para el seguimiento en curso o el próximo.
export async function guardarEvidencia(input: { usuarioId: string; objetivoId: string; texto: string }) {
  const objetivo = await db.objetivo.findUnique({
    where: { id: input.objetivoId },
    include: { periodo: true },
  });

  if (!objetivo || objetivo.nivel !== "INDIVIDUAL") throw new ErrorEvidencia("El objetivo no existe.");
  if (objetivo.usuarioId !== input.usuarioId) throw new ErrorEvidencia("Solo puedes registrar acciones realizadas de tus propios objetivos.");
  if (objetivo.tipoIndividual !== "DESEMPENO") throw new ErrorEvidencia("Las acciones realizadas solo aplican a los objetivos de desempeño.");
  if (objetivo.estadoAprobacion !== "APROBADO") {
    throw new ErrorEvidencia("Podrás registrar tus acciones realizadas cuando tu jefe apruebe el objetivo.");
  }
  if (objetivo.periodo.estado !== "ABIERTO") throw new ErrorEvidencia("El periodo no está abierto.");

  const ventana = ventanaEvidencia(await obtenerContextoFranjas(objetivo.periodoId));
  if (!ventana.abierta) throw new ErrorEvidencia(ventana.motivo);

  return db.evidenciaObjetivo.upsert({
    where: { objetivoId_seguimientoId: { objetivoId: objetivo.id, seguimientoId: ventana.seguimiento.id } },
    create: {
      objetivoId: objetivo.id,
      seguimientoId: ventana.seguimiento.id,
      texto: input.texto,
      registradoPor: input.usuarioId,
    },
    update: { texto: input.texto, registradoPor: input.usuarioId },
  });
}
