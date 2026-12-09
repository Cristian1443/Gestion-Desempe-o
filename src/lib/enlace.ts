// El link del repositorio lo escribe o pega cada persona: llega con espacios, sin https://, entre
// <> o comillas, o incluso como texto suelto. En vez de rechazarlo se arregla lo que se pueda y,
// si no es un enlace, se muestra como texto (nunca como un botón que no abre nada).

// ¿Se ve como una dirección web sin protocolo? (ej. "investinbogota.sharepoint.com/sites/Oficina")
const PARECE_DOMINIO = /^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}(\/|\?|#|:\d+|$)/i;

export function normalizarEnlace(entrada: string): string {
  let t = entrada.trim().replace(/^[<"'“‘(]+|[>"'”’)]+$/g, "").trim();
  if (!t) return "";
  const conProtocolo = /^https?:\/\//i.test(t);
  if (!conProtocolo && PARECE_DOMINIO.test(t) && !/\s/.test(t.split(/[/?#]/)[0] ?? "")) t = `https://${t}`;
  if (/^https?:\/\//i.test(t)) {
    // Espacios y saltos de línea dentro de la dirección se codifican, como hace el navegador.
    t = t.replace(/\s/g, (c) => encodeURIComponent(c));
  }
  return t;
}

export function esEnlaceWeb(texto: string): boolean {
  return /^https?:\/\/\S+$/i.test(texto);
}
