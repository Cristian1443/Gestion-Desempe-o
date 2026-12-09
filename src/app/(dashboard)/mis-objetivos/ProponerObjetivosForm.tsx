"use client";

import { useState, useTransition } from "react";
import { LINEAS_ESTRATEGICAS, CODIGOS_LINEA_ESTRATEGICA } from "@/lib/lineas-estrategicas";
import { CANTIDAD_DESARROLLO_ACTIVA, PESO_OBJETIVO_INDIVIDUAL, PESO_TOTAL_INDIVIDUALES } from "@/lib/objetivos-config";
import { CANTIDAD_OBJETIVOS_DESEMPENO } from "@/server/services/calculo-notas";
import type { ObjetivoVista } from "@/server/services/objetivos.service";
import { formatearPuntos } from "@/lib/avance";
import { LARGO_MAX } from "@/lib/largos-objetivo";
import { accionProponerObjetivos } from "./actions";

type FilaDesempeno = {
  lineaEstrategica: string;
  descripcion: string;
  acciones: string;
  nombreIndicador: string;
  indicador: string;
  meta: string;
  // Texto mientras se escribe (un número controlado no deja borrar el 0 ni escribir decimales).
  peso: string;
  linkRepositorio: string;
};

type FilaDesarrollo = {
  competencia: string;
  descripcion: string;
  acciones: string;
  indicador: string;
  linkRepositorio: string;
};

function filaDesempenoVacia(): FilaDesempeno {
  return {
    lineaEstrategica: "",
    descripcion: "",
    acciones: "",
    nombreIndicador: "",
    indicador: "",
    meta: "",
    peso: String(PESO_OBJETIVO_INDIVIDUAL),
    linkRepositorio: "",
  };
}

function filaDesarrolloVacia(): FilaDesarrollo {
  return { competencia: "", descripcion: "", acciones: "", indicador: "", linkRepositorio: "" };
}

// Cuando el jefe devuelve la propuesta, el formulario debe llegar precargado
// con lo que ya se había escrito — para que el colaborador solo corrija lo
// señalado, no que vuelva a redactar los 6 objetivos desde cero.
function desempenoDesdeAnterior(objetivos: ObjetivoVista[]): FilaDesempeno[] {
  const previos = objetivos
    .filter((o) => o.tipoIndividual === "DESEMPENO")
    .map(
      (o): FilaDesempeno => ({
        lineaEstrategica: o.lineaEstrategica ?? "",
        descripcion: o.descripcion,
        acciones: o.acciones ?? "",
        nombreIndicador: o.nombreIndicador ?? "",
        indicador: o.indicador,
        meta: o.meta ?? "",
        peso: String(o.peso),
        linkRepositorio: o.linkRepositorio ?? "",
      }),
    );
  return Array.from(
    { length: CANTIDAD_OBJETIVOS_DESEMPENO },
    (_, i) => previos[i] ?? filaDesempenoVacia(),
  );
}

function desarrolloDesdeAnterior(objetivos: ObjetivoVista[]): FilaDesarrollo[] {
  const previos = objetivos
    .filter((o) => o.tipoIndividual === "DESARROLLO")
    .map(
      (o): FilaDesarrollo => ({
        competencia: o.competencia ?? "",
        descripcion: o.descripcion,
        acciones: o.acciones ?? "",
        indicador: o.indicador,
        linkRepositorio: o.linkRepositorio ?? "",
      }),
    );
  return Array.from(
    { length: CANTIDAD_DESARROLLO_ACTIVA },
    (_, i) => previos[i] ?? filaDesarrolloVacia(),
  );
}

const estiloInput =
  "rounded-md border border-iib-border bg-iib-surface px-2.5 py-2 text-sm shadow-sm transition focus:border-iib-primary focus:outline-none focus:ring-2 focus:ring-iib-primary/15";
const estiloLabel = "text-xs font-semibold text-iib-secondary";
const estiloCampo = "flex flex-col gap-1";

function TarjetaDesempeno({
  fila,
  numero,
  disponible,
  excedido,
  onCambiar,
}: {
  fila: FilaDesempeno;
  numero: number;
  // Lo máximo que podría pesar esta meta sin que la suma pase de 100 % (100 menos lo que pesan las otras).
  disponible: number;
  // La suma de las 4 metas ya pasó de 100 %.
  excedido: boolean;
  onCambiar: (campo: keyof FilaDesempeno, valor: string) => void;
}) {
  return (
    <article className="overflow-hidden rounded-card border border-iib-border bg-iib-surface shadow-card">
      <div className="flex flex-wrap items-center gap-3 border-b border-iib-border bg-iib-primary/[0.06] px-4 py-3">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-iib-primary text-xs font-bold text-white">
          {numero}
        </span>
        <span className="shrink-0 rounded-full bg-iib-primary px-2.5 py-1 text-[0.7rem] font-bold uppercase tracking-wide text-white">
          Desempeño
        </span>
        <select
          value={fila.lineaEstrategica}
          onChange={(e) => onCambiar("lineaEstrategica", e.target.value)}
          className="min-w-[14rem] flex-1 rounded-md border border-iib-border bg-iib-surface px-2.5 py-1.5 text-sm font-medium"
        >
          <option value="">Selecciona una línea estratégica</option>
          {CODIGOS_LINEA_ESTRATEGICA.map((codigo) => (
            <option key={codigo} value={codigo}>
              {LINEAS_ESTRATEGICAS[codigo]}
            </option>
          ))}
        </select>
        <div className="ml-auto flex shrink-0 flex-col items-end gap-0.5">
          <label className="flex items-center gap-1.5 text-xs font-semibold text-iib-secondary">
            Peso
            <input
              type="number"
              min={0}
              max={100}
              step="0.01"
              value={fila.peso}
              placeholder="0"
              onChange={(e) => onCambiar("peso", e.target.value)}
              className={`w-20 rounded-md border bg-iib-surface px-2 py-1.5 text-sm font-bold tabular-nums ${
                excedido ? "border-danger text-danger" : "border-iib-border"
              }`}
            />
            %
          </label>
          <span className={`text-[0.7rem] tabular-nums ${excedido ? "font-semibold text-danger" : "text-iib-secondary"}`}>
            Máximo para esta meta: {formatearPuntos(disponible)} %
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-3.5 p-4">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div className={estiloCampo}>
            <label className={estiloLabel}>Descripción del objetivo</label>
            <textarea
              value={fila.descripcion}
              onChange={(e) => onCambiar("descripcion", e.target.value)}
              maxLength={LARGO_MAX.descripcion}
              placeholder="¿Qué se busca lograr con este objetivo?"
              rows={3}
              className={`resize-y ${estiloInput}`}
            />
          </div>
          <div className={estiloCampo}>
            <label className={estiloLabel}>Evidencias</label>
            <textarea
              value={fila.acciones}
              onChange={(e) => onCambiar("acciones", e.target.value)}
              maxLength={LARGO_MAX.evidencias}
              placeholder="¿Qué evidencias soportarán el cumplimiento? Documentos, informes, enlaces…"
              rows={3}
              className={`resize-y ${estiloInput}`}
            />
          </div>
        </div>

        <div className={estiloCampo}>
          <label className={estiloLabel}>Indicador</label>
          <input
            value={fila.nombreIndicador}
            onChange={(e) => onCambiar("nombreIndicador", e.target.value)}
            maxLength={LARGO_MAX.nombreIndicador}
            placeholder="ej. Proyectos de inversión concretados"
            className={estiloInput}
          />
          <p className="text-xs text-iib-secondary">
            Se llena desde el principio, al proponer el objetivo. Lo que vas haciendo (las acciones realizadas) lo
            registras después, antes y durante cada seguimiento.
          </p>
        </div>

        <div className={estiloCampo}>
          <label className={estiloLabel}>Fórmula del indicador</label>
          <textarea
            value={fila.indicador}
            onChange={(e) => onCambiar("indicador", e.target.value)}
            maxLength={LARGO_MAX.formula}
            placeholder="Cómo se calcula el indicador: fórmula, periodicidad…"
            rows={4}
            className={`resize-y ${estiloInput}`}
          />
        </div>

        <div className={`${estiloCampo} sm:max-w-xs`}>
          <label className={estiloLabel}>Meta</label>
          <input
            value={fila.meta}
            onChange={(e) => onCambiar("meta", e.target.value)}
            maxLength={LARGO_MAX.meta}
            placeholder="ej. 47, o N/A"
            className={estiloInput}
          />
        </div>

        <div className={estiloCampo}>
          <label className={estiloLabel}>Link del repositorio (opcional)</label>
          <input
            value={fila.linkRepositorio}
            onChange={(e) => onCambiar("linkRepositorio", e.target.value)}
            maxLength={LARGO_MAX.link}
            placeholder="https://… enlace de la carpeta donde guardarás las evidencias"
            className={estiloInput}
          />
          <p className="text-xs text-iib-secondary">
            Pega el enlace completo (empieza por https://). En SharePoint usa «Compartir» y elige «Personas de Invest in
            Bogotá»: si lo compartes solo con personas específicas o «con acceso existente», quien no esté en esa lista no
            podrá abrirlo.
          </p>
        </div>
      </div>
    </article>
  );
}

function TarjetaDesarrollo({
  fila,
  numero,
  onCambiar,
}: {
  fila: FilaDesarrollo;
  numero: number;
  onCambiar: (campo: keyof FilaDesarrollo, valor: string) => void;
}) {
  return (
    <article className="overflow-hidden rounded-card border border-iib-border bg-iib-surface shadow-card">
      <div className="flex flex-wrap items-center gap-3 border-b border-iib-border bg-blue-600/[0.06] px-4 py-3">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-blue-700 text-xs font-bold text-white">
          {numero}
        </span>
        <span className="shrink-0 rounded-full bg-blue-700 px-2.5 py-1 text-[0.7rem] font-bold uppercase tracking-wide text-white">
          Desarrollo
        </span>
        <input
          value={fila.competencia}
          onChange={(e) => onCambiar("competencia", e.target.value)}
          placeholder="Competencia a desarrollar (ej. Liderazgo, Comunicación asertiva)"
          className="min-w-[14rem] flex-1 rounded-md border border-iib-border bg-iib-surface px-2.5 py-1.5 text-sm font-medium"
        />
      </div>

      <div className="flex flex-col gap-3.5 p-4">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div className={estiloCampo}>
            <label className={estiloLabel}>Descripción del objetivo</label>
            <textarea
              value={fila.descripcion}
              onChange={(e) => onCambiar("descripcion", e.target.value)}
              placeholder="¿Qué se busca lograr con este objetivo?"
              rows={3}
              className={`resize-y ${estiloInput}`}
            />
          </div>
          <div className={estiloCampo}>
            <label className={estiloLabel}>Acciones</label>
            <textarea
              value={fila.acciones}
              onChange={(e) => onCambiar("acciones", e.target.value)}
              placeholder="¿Cómo se va a lograr? Pasos o actividades concretas"
              rows={3}
              className={`resize-y ${estiloInput}`}
            />
          </div>
        </div>

        <div className={estiloCampo}>
          <label className={estiloLabel}>Indicadores</label>
          <textarea
            value={fila.indicador}
            onChange={(e) => onCambiar("indicador", e.target.value)}
            placeholder="Cómo se mide el cumplimiento: fórmula, meta numérica, periodicidad…"
            rows={4}
            className={`resize-y ${estiloInput}`}
          />
        </div>

        <div className={estiloCampo}>
          <label className={estiloLabel}>Link del repositorio (opcional)</label>
          <input
            value={fila.linkRepositorio}
            onChange={(e) => onCambiar("linkRepositorio", e.target.value)}
            placeholder="Carpeta donde se guardarán las evidencias"
            className={estiloInput}
          />
        </div>
      </div>
    </article>
  );
}

export function ProponerObjetivosForm({
  objetivosPrevios,
}: {
  // Pasar los objetivos devueltos por el jefe precarga el formulario con sus
  // valores en vez de arrancar en blanco.
  objetivosPrevios?: ObjetivoVista[];
}) {
  const [desempeno, setDesempeno] = useState<FilaDesempeno[]>(() =>
    objetivosPrevios
      ? desempenoDesdeAnterior(objetivosPrevios)
      : Array.from({ length: CANTIDAD_OBJETIVOS_DESEMPENO }, filaDesempenoVacia),
  );
  const [desarrollo, setDesarrollo] = useState<FilaDesarrollo[]>(() =>
    objetivosPrevios
      ? desarrolloDesdeAnterior(objetivosPrevios)
      : Array.from({ length: CANTIDAD_DESARROLLO_ACTIVA }, filaDesarrolloVacia),
  );
  const [error, setError] = useState<string | null>(null);
  const [enviado, setEnviado] = useState(false);
  const [pending, startTransition] = useTransition();

  function actualizarDesempeno(indice: number, campo: keyof FilaDesempeno, valor: string) {
    setDesempeno((prev) =>
      prev.map((f, i) =>
        i === indice ? { ...f, [campo]: valor } : f,
      ),
    );
  }

  function actualizarDesarrollo(indice: number, campo: keyof FilaDesarrollo, valor: string) {
    setDesarrollo((prev) => prev.map((f, i) => (i === indice ? { ...f, [campo]: valor } : f)));
  }

  function enviar() {
    setError(null);
    startTransition(async () => {
      const objetivos = [
        ...desempeno.map((f) => ({
          descripcion: f.descripcion,
          acciones: f.acciones,
          nombreIndicador: f.nombreIndicador,
          indicador: f.indicador,
          meta: f.meta,
          peso: Number(f.peso) || 0,
          tipoIndividual: "DESEMPENO" as const,
          lineaEstrategica: f.lineaEstrategica,
          linkRepositorio: f.linkRepositorio || undefined,
        })),
        ...desarrollo.map((f) => ({
          descripcion: f.descripcion,
          acciones: f.acciones,
          indicador: f.indicador,
          tipoIndividual: "DESARROLLO" as const,
          competencia: f.competencia,
          linkRepositorio: f.linkRepositorio || undefined,
        })),
      ];

      const resultado = await accionProponerObjetivos(objetivos);
      if (!resultado.ok) {
        setError(resultado.error);
      } else {
        setEnviado(true);
      }
    });
  }

  if (enviado) {
    return (
      <div className="rounded-card bg-success-bg p-5 text-sm font-medium text-success shadow-card">
        Tus objetivos quedaron enviados a tu jefe para aprobación.
      </div>
    );
  }

  // El peso de cada meta es editable (25 % por defecto), pero entre las 4 suman exactamente 100 %.
  const sumaPesos = desempeno.reduce((acc, f) => acc + Math.round((Number(f.peso) || 0) * 100), 0) / 100;
  const sumaValida = Math.round(sumaPesos * 100) === Math.round(PESO_TOTAL_INDIVIDUALES * 100);
  const excedido = Math.round(sumaPesos * 100) > Math.round(PESO_TOTAL_INDIVIDUALES * 100);

  function repartirEquitativo() {
    setDesempeno((prev) => prev.map((f) => ({ ...f, peso: String(PESO_OBJETIVO_INDIVIDUAL) })));
  }

  const puedeEnviar = desempeno.every(
    (f) => f.lineaEstrategica && f.descripcion.trim() && f.acciones.trim() &&
      f.nombreIndicador.trim() &&
      f.indicador.trim() &&
      f.meta.trim() &&
      Number(f.peso) > 0,
  ) && sumaValida;

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-4">
        <div className="rounded-card border border-iib-border bg-iib-surface px-4 py-3.5 shadow-card">
          <h3 className="text-sm font-bold text-iib-primary">Metas individuales</h3>
          <p className="text-xs text-iib-secondary">
            {CANTIDAD_OBJETIVOS_DESEMPENO} objetivos, cada uno con su línea estratégica y su meta. Cada uno pesa{" "}
            {PESO_OBJETIVO_INDIVIDUAL} % por defecto; puedes cambiar el peso de cada uno, pero la suma siempre debe ser
            exactamente {PESO_TOTAL_INDIVIDUALES} %. Tu jefe hace el seguimiento de cada uno con un % de avance y un
            comentario, y al final del periodo marca si cumple o no cumple.
          </p>
        </div>

        {/* Barra fija: se va llenando a medida que se escriben los pesos, para no pasarse de 100 %. */}
        <div
          className="sticky top-2 z-10 rounded-card border border-iib-border bg-iib-surface px-4 py-3 shadow-card"
          role="status"
          aria-live="polite"
        >
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <span className="text-sm font-bold tabular-nums text-iib-foreground">
              Peso asignado: {formatearPuntos(sumaPesos)} % de {PESO_TOTAL_INDIVIDUALES} %
            </span>
            <span
              className={`text-sm font-semibold tabular-nums ${
                sumaValida ? "text-success" : excedido ? "text-danger" : "text-warning"
              }`}
            >
              {sumaValida
                ? "Completo: suma exactamente 100 %"
                : excedido
                  ? `Te pasas por ${formatearPuntos(sumaPesos - PESO_TOTAL_INDIVIDUALES)} %`
                  : `Te faltan ${formatearPuntos(PESO_TOTAL_INDIVIDUALES - sumaPesos)} %`}
            </span>
          </div>
          <div className="mt-2 flex h-3 w-full overflow-hidden rounded-full bg-iib-surface-sunken">
            {desempeno.map((fila, indice) => {
              const peso = Math.max(0, Number(fila.peso) || 0);
              const ancho = Math.min(peso, PESO_TOTAL_INDIVIDUALES) / PESO_TOTAL_INDIVIDUALES * 100;
              const colores = ["bg-iib-primary", "bg-amber-600", "bg-emerald-600", "bg-sky-600"];
              return (
                <div
                  key={indice}
                  className={`h-full border-r border-iib-surface ${excedido ? "bg-danger" : colores[indice % colores.length]}`}
                  style={{ width: `${ancho}%` }}
                  title={`Meta ${indice + 1}: ${formatearPuntos(peso)} %`}
                />
              );
            })}
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-iib-secondary">
              {desempeno.map((f, i) => `Meta ${i + 1}: ${formatearPuntos(Number(f.peso) || 0)} %`).join(" · ")}
            </span>
            <button
              type="button"
              onClick={repartirEquitativo}
              className="rounded-md border border-iib-border px-3 py-1 text-xs font-semibold transition hover:bg-iib-surface-sunken"
            >
              Volver a {PESO_OBJETIVO_INDIVIDUAL} % cada una
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          {desempeno.map((fila, indice) => (
            <TarjetaDesempeno
              key={indice}
              fila={fila}
              numero={indice + 1}
              disponible={Math.max(0, Math.round((PESO_TOTAL_INDIVIDUALES - (sumaPesos - (Number(fila.peso) || 0))) * 100) / 100)}
              excedido={excedido}
              onCambiar={(campo, valor) => actualizarDesempeno(indice, campo, valor)}
            />
          ))}
        </div>
      </section>

      {CANTIDAD_DESARROLLO_ACTIVA > 0 && (
        <section className="flex flex-col gap-4">
          <div className="rounded-card border border-iib-border bg-iib-surface px-4 py-3.5 shadow-card">
            <h3 className="text-sm font-bold text-blue-700">Objetivos de desarrollo</h3>
            <p className="text-xs text-iib-secondary">
              {CANTIDAD_DESARROLLO_ACTIVA} objetivos, cada uno asociado a una competencia a fortalecer. No llevan peso — al
              cierre del periodo tu jefe registra si se cumplieron o no.
            </p>
          </div>
          <div className="flex flex-col gap-4">
            {desarrollo.map((fila, indice) => (
              <TarjetaDesarrollo
                key={indice}
                fila={fila}
                numero={indice + 1}
                onCambiar={(campo, valor) => actualizarDesarrollo(indice, campo, valor)}
              />
            ))}
          </div>
        </section>
      )}

      {error && <p className="text-sm font-medium text-danger">{error}</p>}

      <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-2">
        {!puedeEnviar && (
          <p className="text-sm text-warning">
            Completa la línea estratégica, la descripción, las evidencias, el indicador, la fórmula y la meta de los {CANTIDAD_OBJETIVOS_DESEMPENO}{" "}
            objetivos, y que los pesos sumen {PESO_TOTAL_INDIVIDUALES} %, para poder enviar.
          </p>
        )}
        <button
          type="button"
          onClick={enviar}
          disabled={pending || !puedeEnviar}
          className="rounded-md bg-iib-primary px-5 py-2.5 text-sm font-semibold text-white shadow-card transition hover:bg-iib-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Enviando…" : "Enviar a mi jefe"}
        </button>
      </div>
    </div>
  );
}
