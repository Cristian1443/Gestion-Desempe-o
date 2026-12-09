import { esEnlaceWeb, normalizarEnlace } from "@/lib/enlace";

// El link del repositorio de evidencias de una meta. Si es una dirección web se muestra como
// enlace (arreglando lo que se pueda, también en los datos guardados antes); si es solo texto, se
// muestra como texto, para que nunca haya un botón que no abre nada.
export function EnlaceRepositorio({ link }: { link: string }) {
  const url = normalizarEnlace(link);
  if (esEnlaceWeb(url)) {
    return (
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className="w-fit text-sm font-medium text-iib-primary underline"
        title={url}
      >
        Repositorio de evidencias
      </a>
    );
  }
  return (
    <p className="text-sm text-iib-secondary">
      Repositorio de evidencias: <span className="font-medium text-iib-foreground">{link}</span>
    </p>
  );
}
