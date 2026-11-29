/**
 * JLO MAX — catálogo VOD personal + listas en vivo para Kino/Zuper TV.
 * Solo lee listas que la persona agregó en sus ajustes.
 */
function getSources() {
  const configured = kino.config.get("sources");
  if (!Array.isArray(configured)) return [];
  return configured.filter(s => s && typeof s.url === "string" && s.url.trim()).slice(0, 20)
    .map((s, index) => ({ id: index, name: String(s.name || ("Mi lista " + (index + 1))).trim(), url: s.url.trim(), epg: typeof s.epg === "string" ? s.epg.trim() : "" }));
}
function parseAttributes(header) {
  const out = {};
  const re = /([\\w-]+)\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s,]+))/g;
  let m;
  while ((m = re.exec(header)) !== null) out[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? "";
  return out;
}
function parseList(text) {
  if (typeof text !== "string" || !text.trim().startsWith("#EXTM3U")) throw new Error("La respuesta no parece una lista M3U.");
  const entries = [];
  let pending = null;
  for (const raw of text.replace(/^\\uFEFF/, "").split(/\\r?\\n/)) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith("#EXTINF:")) {
      const comma = line.indexOf(",");
      const head = comma < 0 ? line : line.slice(0, comma);
      const attrs = parseAttributes(head);
      pending = { name: comma < 0 ? (attrs["tvg-name"] || "") : line.slice(comma + 1).trim(), tvgName: attrs["tvg-name"] || "", tvgId: attrs["tvg-id"] || "", logo: attrs["tvg-logo"] || "", group: attrs["group-title"] || "", language: attrs["tvg-language"] || "", country: attrs["tvg-country"] || "" };
    } else if (!line.startsWith("#") && pending) {
      entries.push({ ...pending, url: line });
      pending = null;
    }
  }
  return entries;
}
function episodeInfo(name) {
  const value = String(name || "").replace(/\\.[a-z0-9]{2,5}$/i, "").trim();
  const patterns = [/^(.*?)\\s*[. _-]*S(\\d{1,2})[ ._-]*E(\\d{1,3})\\b/i, /^(.*?)\\s*[. _-]*(\\d{1,2})x(\\d{1,3})\\b/i, /^(.*?)\\s*[Tt]emporada\\s*(\\d{1,2}).*?[Ee]pisodio\\s*(\\d{1,3})/i];
  for (const re of patterns) { const m = value.match(re); if (m) return { title: m[1].replace(/[._-]+/g, " ").trim(), season: Number(m[2]), episode: Number(m[3]) }; }
  return null;
}
function classify(entry) {
  const group = String(entry.group || "").toLowerCase();
  const name = String(entry.name || entry.tvgName || "");
  const ep = episodeInfo(name);
  let ext = "";
  try { ext = new URL(entry.url).pathname.split(".").pop().toLowerCase(); } catch (_) {}
  const seriesGroup = /series|temporada|episodio|tv shows|shows|anime/i.test(group);
  const movieGroup = /pel[ií]culas?|movies?|films?|cine|vod movies/i.test(group);
  const liveGroup = /en vivo|live|iptv|canales?|channels?|deportes?|sports?|noticias?|radio/i.test(group);
  const file = ["mp4","mkv","avi","mov","wmv","m4v","webm"].includes(ext);
  return { kind: ep || seriesGroup ? "series" : movieGroup || (file && !liveGroup) ? "movie" : "live", episode: ep };
}
function titleKey(value) {
  return String(value || "").normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
async function loadSource(source) {
  const response = await kino.fetch(source.url, { method: "GET", timeoutMs: 20000 });
  if (!response.ok) throw new Error("HTTP " + response.status);
  return parseList(response.text());
}
async function loadAll() {
  const sources = getSources();
  const all = [];
  for (const source of sources) {
    try {
      const entries = await loadSource(source);
      entries.forEach((entry, index) => {
        const info = classify(entry);
        const parsedTitle = info.episode ? info.episode.title : (entry.name || entry.tvgName || "Sin título");
        all.push({ ...entry, sourceId: source.id, sourceName: source.name, entryIndex: index, kind: info.kind, episode: info.episode, title: parsedTitle, ref: "jlo-vod:" + source.id + ":" + index });
      });
    } catch (_) {
      // Una fuente caída no impide consultar las demás; no se registran URLs ni errores con credenciales.
    }
  }
  return all;
}
function makeMovie(item) {
  return { id: item.ref, ref: item.ref, title: item.title, kind: "movie", poster: safeImage(item.logo), lang: item.language || "es", badges: [item.sourceName || "Lista personal"] };
}
function safeImage(value) {
  return typeof value === "string" && /^https:\\/\\//i.test(value) ? value : undefined;
}
function parseRef(ref) {
  const match = String(ref || "").match(/^jlo-vod:(\\d+):(\\d+)$/);
  return match ? { sourceId: Number(match[1]), entryIndex: Number(match[2]) } : null;
}
async function getEntry(ref) {
  const parsed = parseRef(ref);
  if (!parsed) throw kino.error("not_found");
  const source = getSources().find(s => s.id === parsed.sourceId);
  if (!source) throw kino.error("not_found");
  const entries = await loadSource(source);
  const entry = entries[parsed.entryIndex];
  if (!entry) throw kino.error("not_found");
  return entry;
}
export async function home() { return []; }
export async function search(query) {
  const q = typeof query === "string" ? query : (query && query.q) || "";
  if (!String(q).trim()) return [];
  const type = query && typeof query === "object" ? query.type || "any" : "any";
  const entries = await loadAll();
  const needle = String(q).toLocaleLowerCase();
  const matches = entries.filter(item => item.kind !== "live" && (item.name + " " + item.group + " " + item.title).toLocaleLowerCase().includes(needle));
  const unique = new Map();
  for (const item of matches) {
    if (item.kind === "series") {
      const key = item.sourceId + ":" + titleKey(item.title);
      if (!unique.has(key)) unique.set(key, { id: "jlo-series:" + item.sourceId + ":" + encodeURIComponent(titleKey(item.title)), ref: "jlo-series:" + item.sourceId + ":" + encodeURIComponent(titleKey(item.title)), title: item.title, kind: "series", poster: safeImage(item.logo), lang: item.language || "es", badges: [item.sourceName || "Lista personal"] });
    } else if (type === "any" || type === "movie") unique.set(item.ref, makeMovie(item));
  }
  return Array.from(unique.values()).filter(item => type === "any" || item.kind === type).slice(0, 100);
}
export async function episodes(ref) {
  const match = String(ref || "").match(/^jlo-series:(\\d+):(.+)$/);
  if (!match) throw kino.error("not_found");
  const sourceId = Number(match[1]);
  const key = decodeURIComponent(match[2]);
  const source = getSources().find(s => s.id === sourceId);
  if (!source) throw kino.error("not_found");
  const entries = await loadSource(source);
  const found = [];
  entries.forEach((entry, index) => {
    const info = classify(entry);
    if (info.kind !== "series" || !info.episode || titleKey(info.episode.title) !== key) return;
    found.push({ season: info.episode.season, number: info.episode.episode, ref: "jlo-vod:" + sourceId + ":" + index, title: entry.name || ("Episodio " + info.episode.episode) });
  });
  if (!found.length) throw kino.error("not_found");
  return { series: { title: found[0].title.split(/[ ._-]+S\\d{1,2}[ ._-]*E\\d{1,3}/i)[0].trim() }, episodes: found.sort((a,b) => a.season - b.season || a.number - b.number) };
}
export async function resolve(ref) {
  const entry = await getEntry(ref);
  const url = entry.url;
  if (!/^https:\\/\\//i.test(url)) throw kino.error("not_found", "Solo se admiten enlaces HTTPS en esta versión.");
  const ext = url.split(/[?#]/)[0].split(".").pop().toLowerCase();
  const mime = ext === "m3u8" ? "application/x-mpegURL" : ext === "mpd" ? "application/dash+xml" : undefined;
  return { url, mime, label: entry.name || "Fuente de tu lista" };
}
export async function liveCategories() {
  return getSources().map(source => ({ playlist: { url: source.url, format: "m3u", epg: source.epg ? { url: source.epg, format: "xmltv" } : undefined, refreshHours: 12 } }));
}
export async function liveChannels() { return { items: [] }; }
export async function settingsStatus() {
  const count = getSources().length;
  return { sourceStatus: count ? count + " lista(s) configurada(s). La búsqueda VOD consulta esas listas cuando buscas." : "Agrega tus listas M3U para habilitar canales y búsqueda VOD." };
}
export async function action(key) {
  if (key !== "checkSources") return null;
  const sources = getSources();
  if (!sources.length) return { message: "Agrega al menos una URL M3U y guarda los cambios." };
  const results = [];
  for (const source of sources) {
    try {
      const response = await kino.fetch(source.url, { method: "HEAD", timeoutMs: 10000 });
      results.push(source.name + (response.ok ? ": en línea (HTTP " + response.status + ")" : ": HTTP " + response.status));
    } catch (error) {
      const code = error && error.code || "network";
      results.push(source.name + (code === "timeout" ? ": tiempo agotado" : code === "host_not_allowed" ? ": host no autorizado" : ": servidor inaccesible"));
    }
  }
  return { message: results.join(" · ") };
}
