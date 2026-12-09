"use client";

import { useState, useTransition } from "react";
import { esEnlaceWeb, normalizarEnlace } from "@/lib/enlace";
import { LARGO_MAX } from "@/lib/largos-objetivo";
import { accionActualizarLink } from "./actions";

// Link del repositorio de evidencias de una meta propia: se puede probar y corregir cuando se
// quiera, sin volver a proponer las metas. Con «en mis 4 metas» se aplica a todas de una vez.
export function EditarLinkRepositorio({ objetivoId, linkActual }: { objetivoId: string; linkActual: string }) {
  const [link, setLink] = useState(linkActual);
  const [guardado, setGuardado] = useState(linkActual);
  const [mensaje, setMensaje] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);
  const [pending, startTransition] = useTransition();

  function guardar(todas: boolean) {
    setMensaje(null);
    startTransition(async () => {
      const r = await accionActualizarLink({ objetivoId, link, todas });
      if (!r.ok) {
        setMensaje({ tipo: "error", texto: r.error });
        return;
      }
      const nuevo = r.link ?? "";
      setLink(nuevo);
      setGuardado(nuevo);
      setMensaje({ tipo: "ok", texto: todas ? "Link guardado en tus 4 metas." : "Link guardado." });
    });
  }

  const url = normalizarEnlace(link);
  const cambios = link.trim() !== guardado.trim();

  return (
    <div className="flex flex-col gap-1.5 rounded-md border border-iib-border bg-iib-background p-3">
      <label className="text-xs font-bold uppercase tracking-wide text-iib-secondary" htmlFor={`link-${objetivoId}`}>
        Link del repositorio de evidencias
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <input
          id={`link-${objetivoId}`}
          value={link}
          onChange={(e) => {
            setLink(e.target.value);
            setMensaje(null);
          }}
          maxLength={LARGO_MAX.link}
          placeholder="Pega aquí el enlace de tu carpeta"
          className="min-w-[14rem] flex-1 rounded-md border border-iib-border bg-iib-surface px-2.5 py-1.5 text-sm"
        />
        {esEnlaceWeb(url) && (
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="rounded-md border border-iib-border px-3 py-1.5 text-xs font-semibold text-iib-primary transition hover:bg-iib-surface-sunken"
          >
            Probar enlace
          </a>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => guardar(false)}
          disabled={pending || !cambios}
          className="rounded-md bg-iib-primary px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-iib-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Guardando…" : "Guardar link"}
        </button>
        <button
          type="button"
          onClick={() => guardar(true)}
          disabled={pending || !link.trim()}
          className="rounded-md border border-iib-border px-3 py-1.5 text-xs font-semibold transition hover:bg-iib-surface-sunken disabled:cursor-not-allowed disabled:opacity-60"
        >
          Guardar en mis 4 metas
        </button>
        {mensaje && (
          <span className={`text-xs font-medium ${mensaje.tipo === "ok" ? "text-success" : "text-danger"}`}>
            {mensaje.texto}
          </span>
        )}
      </div>
      <p className="text-xs text-iib-secondary">
        Si «Probar enlace» dice que no existe, comparte la carpeta en SharePoint con «Personas de Invest in Bogotá» y
        vuelve a pegar el enlace.
      </p>
    </div>
  );
}
