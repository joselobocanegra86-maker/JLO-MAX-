/**
 * JLO MAX — adaptador inicial de canales para Kino/Zuper TV.
 *
 * Kino descarga y analiza las listas declaradas como playlist.
 * Este adaptador no aloja ni redistribuye señales.
 */

const SOURCES = [
  { key: "lista1" },
  { key: "lista2" },
  { key: "lista3" },
  { key: "lista4" },
  { key: "lista5" },
  { key: "lista6" }
];

export async function home() {
  return [];
}

export async function resolve() {
  // Las entradas de las listas se reproducen directamente por Kino.
  throw kino.error("not_found");
}

export async function liveCategories() {
  const categories = [];

  for (const source of SOURCES) {
    const url = kino.config.get(source.key);
    if (!url) continue;

    categories.push({
      playlist: {
        url,
        format: "m3u",
        refreshHours: 12
      }
    });
  }

  return categories;
}

export async function liveChannels() {
  // Kino importa, agrupa y pagina las entradas de las listas M3U.
  return { items: [] };
}
