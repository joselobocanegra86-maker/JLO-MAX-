/**
 * Clasificación de listas: distingue VOD y TV sin asumir que todo .m3u8 es en vivo.
 */
const EPISODE_PATTERNS = [
  /^(.*?)\\s*[. _-]*S(\\d{1,2})[ ._-]*E(\\d{1,3})\\b/i,
  /^(.*?)\\s*[. _-]*(\\d{1,2})x(\\d{1,3})\\b/i,
  /^(.*?)\\s*[Tt]emporada\\s*(\\d{1,2}).*?[Ee]pisodio\\s*(\\d{1,3})/i
];
function parseEpisodeName(name) {
  const value = String(name || "").replace(/\\.[a-z0-9]{2,5}$/i, "").trim();
  for (const pattern of EPISODE_PATTERNS) {
    const match = value.match(pattern);
    if (match) return { seriesTitle: match[1].replace(/[._-]+/g, " ").trim(), season: Number(match[2]), episode: Number(match[3]) };
  }
  return null;
}
function extensionOf(url) {
  try { return new URL(url).pathname.split(".").pop().toLowerCase(); }
  catch (_) { return String(url || "").split(/[?#]/)[0].split(".").pop().toLowerCase(); }
}
function classifyEntry(entry) {
  const group = String(entry.groupTitle || entry.extGroup || "").toLowerCase();
  const name = String(entry.name || entry.tvgName || "").trim();
  const episode = parseEpisodeName(name);
  const ext = extensionOf(entry.url);
  const seriesGroup = /series|temporada|episodio|tv shows|shows|anime/i.test(group);
  const movieGroup = /pel[ií]culas?|movies?|films?|cine|vod movies/i.test(group);
  const liveGroup = /en vivo|live|iptv|canales?|channels?|deportes?|sports?|noticias?|radio/i.test(group);
  const videoFile = ["mp4","mkv","avi","mov","wmv","m4v","webm"].includes(ext);
  if (episode || seriesGroup) return { kind: "series", episode };
  if (movieGroup || (videoFile && !liveGroup)) return { kind: "movie", episode: null };
  return { kind: "live", episode: null };
}
function normalizeTitle(value) {
  return String(value || "").normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").toLowerCase()
    .replace(/\\.(mkv|mp4|avi|mov|m4v|webm|m3u8)$/i, "")
    .replace(/[^a-z0-9]+/g, " ").trim();
}
function buildCatalog(entries, sourceIndex = 0) {
  const prepared = entries.map((entry, index) => {
    const classification = classifyEntry(entry);
    const parsed = classification.episode;
    return {
      ...entry,
      sourceIndex,
      entryIndex: index,
      kind: classification.kind,
      seriesTitle: parsed ? parsed.seriesTitle : "",
      season: parsed ? parsed.season : 0,
      episode: parsed ? parsed.episode : 0,
      title: parsed ? parsed.seriesTitle : (entry.name || entry.tvgName || "Sin título"),
      id: "jlo-" + sourceIndex + "-" + index,
      ref: "jlo-vod:" + sourceIndex + ":" + index,
      searchableText: [entry.name, entry.tvgName, entry.groupTitle, entry.country, entry.language]
        .filter(Boolean).join(" ").toLocaleLowerCase()
    };
  });
  const seriesGroups = new Map();
  for (const item of prepared) {
    if (item.kind !== "series") continue;
    const key = normalizeTitle(item.seriesTitle || item.name);
    if (!seriesGroups.has(key)) seriesGroups.set(key, []);
    seriesGroups.get(key).push(item);
  }
  for (const [key, items] of seriesGroups) {
    const display = items.find(item => item.seriesTitle)?.seriesTitle || items[0].name;
    for (const item of items) {
      item.seriesKey = key;
      item.title = display;
      item.seriesRef = "jlo-series:" + sourceIndex + ":" + encodeURIComponent(key);
    }
  }
  return prepared;
}
function searchCatalog(catalog, query, type = "any") {
  const normalized = String(query || "").trim().toLocaleLowerCase();
  if (!normalized) return [];
  return catalog.filter(item => {
    const typeMatch = type === "any" || item.kind === type;
    return typeMatch && item.searchableText.includes(normalized);
  });
}
function groupCatalog(catalog) {
  return catalog.reduce((groups, item) => {
    const key = item.kind === "movie" ? "Películas" : item.kind === "series" ? "Series" : "En vivo";
    (groups[key] ||= []).push(item);
    return groups;
  }, {});
}
module.exports = { classifyEntry, parseEpisodeName, buildCatalog, searchCatalog, groupCatalog, normalizeTitle };
