/**
 * JLO MAX — listas M3U personales para Kino/Zuper TV.
 * Kino descarga, agrupa y reproduce las listas declaradas aquí.
 * El plugin solo valida disponibilidad cuando el usuario lo solicita.
 */

function getSources() {
  const configured = kino.config.get("sources");
  if (!Array.isArray(configured)) return [];
  return configured
    .filter(source => source && typeof source.url === "string" && source.url.trim())
    .slice(0, 20)
    .map((source, index) => ({
      id: "jlo-source-" + (index + 1),
      name: String(source.name || ("Mi lista " + (index + 1))).trim(),
      url: source.url.trim(),
      epg: typeof source.epg === "string" ? source.epg.trim() : ""
    }));
}

export async function home() {
  return [];
}

export async function resolve() {
  // Kino reproduce directamente cada entrada de una playlist M3U.
  throw kino.error("not_found");
}

export async function liveCategories() {
  return getSources().map(source => ({
    playlist: {
      url: source.url,
      format: "m3u",
      epg: source.epg ? { url: source.epg, format: "xmltv" } : undefined,
      refreshHours: 12
    }
  }));
}

export async function liveChannels() {
  // Kino importa, agrupa y pagina las entradas de las playlists.
  return { items: [] };
}

export async function settingsStatus() {
  const sources = getSources();
  return {
    sourceStatus: sources.length
      ? sources.length + " lista(s) configurada(s). Pulsa «Comprobar mis listas» para revisar disponibilidad."
      : "Todavía no has agregado listas."
  };
}

export async function action(key) {
  if (key !== "checkSources") return null;

  const sources = getSources();
  if (!sources.length) {
    return { message: "Agrega al menos una URL M3U y guarda los cambios antes de comprobar." };
  }

  const results = [];
  for (const source of sources) {
    try {
      let response = await kino.fetch(source.url, {
        method: "HEAD",
        timeoutMs: 10000
      });

      // Algunos proveedores no implementan HEAD; se prueba GET en esos casos.
      if (response.status === 405 || response.status === 501) {
        response = await kino.fetch(source.url, {
          method: "GET",
          timeoutMs: 15000
        });
      }

      if (response.ok) {
        results.push(source.name + ": en línea (HTTP " + response.status + ")");
      } else {
        results.push(source.name + ": respondió HTTP " + response.status);
      }
    } catch (error) {
      const code = error && error.code ? error.code : "network";
      const label = code === "timeout" ? "tiempo de espera agotado"
        : code === "host_not_allowed" ? "servidor no autorizado por la app"
        : code === "network" ? "sin conexión o servidor inaccesible"
        : "error " + code;
      results.push(source.name + ": " + label);
    }
  }

  const online = results.filter(line => line.includes(": en línea")).length;
  return {
    message: online + " de " + results.length + " listas respondieron. " + results.join(" · ")
  };
}
