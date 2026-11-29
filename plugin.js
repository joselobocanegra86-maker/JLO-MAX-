/**
 * JLO MAX — catálogo VOD personal + listas en vivo para Kino/Zuper TV.
 * Solo consulta las listas que la persona agregó en sus ajustes.
 */
function getSources() {
  const configured = kino.config.get("sources");
  if (!Array.isArray(configured)) return [];
  return configured.filter(s => s && typeof s.url === "string" && s.url.trim()).slice(0, 20)
    .map((s, index) => ({
      id: index,
      name: String(s.name || ("Mi lista " + (index + 1))).trim(),
      url: s.url.trim(),
      epg: typeof s.epg === "string" ? s.epg.trim() : ""
    }));
}

function parseAttributes(header) {
  const out = {};
  const re = /([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s,]+))/g;
  let m;
  while ((m = re.exec(header)) !== null) {
    out[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? "";
  }
  return out;
}

function findExtInfComma(line) {
  let quote = "";
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (quote) { if (char === quote) quote = ""; }
    else if (char === '"' || char === "'") quote = char;
    else if (char === ",") return i;
  }
  return -1;
}

function parseList(input) {
  if (typeof input !== "string") throw new Error("La respuesta M3U no es texto.");
  const text = input.replace(/^\uFEFF/, "");
  if (!text.trim().startsWith("#EXTM3U")) throw new Error("La respuesta no parece una lista M3U.");
  const entries = [];
  let pending = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith("#EXTINF:")) {
      const comma = findExtInfComma(line);
      const head = comma < 0 ? line : line.slice(0, comma);
      const attrs = parseAttributes(head);
      pending = {
        name: comma < 0 ? (attrs["tvg-name"] || "") : line.slice(comma + 1).trim(),
        tvgName: attrs["tvg-name"] || "",
        tvgId: attrs["tvg-id"] || "",
        logo: attrs["tvg-logo"] || "",
        group: attrs["group-title"] || "",
        language: attrs["tvg-language"] || attrs["language"] || "",
        country: attrs["tvg-country"] || ""
      };
    } else if (!line.startsWith("#") && pending) {
      entries.push({ ...pending, url: line });
      pending = null;
    }
  }
  return entries;
}

function episodeInfo(name) {
  const value = String(name || "").replace(/\.[a-z0-9]{2,5}$/i, "").trim();
  const patterns = [
    /^(.*?)\s*[. _-]*S(\d{1,2})[ ._-]*E(\d{1,3})\b/i,
    /^(.*?)\s*[. _-]*(\d{1,2})x(\d{1,3})\b/i,
    /^(.*?)\s*[Tt]emporada\s*(\d{1,2}).*?[Ee]pisodio\s*(\d{1,3})/i
  ];
  for (const re of patterns) {
    const m = value.match(re);
    if (m) return {
      title: m[1].replace(/[._-]+/g, " ").trim(),
      season: Number(m[2]),
      episode: Number(m[3])
    };
  }
  return null;
}

function classify(entry) {
  const group = String(entry.group || "").toLowerCase();
  const name = String(entry.name || entry.tvgName || "");
  const episode = episodeInfo(name);
  let ext = "";
  try { ext = new URL(entry.url).pathname.split(".").pop().toLowerCase(); } catch (_) {}
  const seriesGroup = /series|temporada|episodio|tv shows|shows|anime/i.test(group);
  const movieGroup = /pel[ií]culas?|movies?|films?|cine|vod/i.test(group);
  const liveGroup = /en vivo|live|iptv|canales?|channels?|deportes?|sports?|noticias?|radio/i.test(group);
  const videoFile = ["mp4","mkv","avi","mov","wmv","m4v","webm"].includes(ext);
  if (episode || seriesGroup) return { kind: "series", episode };
  if (movieGroup || (videoFile && !liveGroup)) return { kind: "movie", episode: null };
  return { kind: "live", episode: null };
}

function titleKey(value) {
  return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

async function loadSource(source) {
  const response = await kino.fetch(source.url, { method: "GET", timeoutMs: 10000 });
  if (!response.ok) throw new Error("HTTP " + response.status);
  return parseList(response.text());
}

async function loadAll() {
  const sources = getSources();
  const loaded = await Promise.all(sources.map(async source => {
    try { return { source, entries: await loadSource(source) }; }
    catch (_) { return { source, entries: [] }; }
  }));
  const all = [];
  for (const result of loaded) {
    result.entries.forEach((entry, index) => {
      const info = classify(entry);
      // Una serie solo aparece si se puede identificar al menos un episodio reproducible.
      if (info.kind === "series" && !info.episode) return;
      const title = info.episode ? info.episode.title : (entry.name || entry.tvgName || "Sin título");
      all.push({
        ...entry,
        sourceId: result.source.id,
        sourceName: result.source.name,
        entryIndex: index,
        kind: info.kind,
        episode: info.episode,
        title,
        ref: "jlo-vod:" + result.source.id + ":" + index
      });
    });
  }
  return all;
}

function safeImage(value) {
  return typeof value === "string" && /^https?:\/\//i.test(value) ? value : undefined;
}

function parseRef(ref) {
  const match = String(ref || "").match(/^jlo-(?:vod|live):(\d+):(\d+)$/);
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

export async function home() {
  return [];
}

export async function search(query) {
  // Kino entrega un objeto { q, type, originalTitle, altTitles, ... }.
  // Se conserva compatibilidad con una llamada de texto durante pruebas locales.
  const request = typeof query === "string" ? { q: query, type: "any" } : (query || {});
  const terms = [request.q, request.originalTitle, ...(Array.isArray(request.altTitles) ? request.altTitles : [])]
    .filter(value => typeof value === "string" && value.trim())
    .map(value => titleKey(value)).filter(Boolean);
  if (!terms.length) return [];

  const entries = await loadAll();
  const unique = new Map();
  for (const item of entries) {
    if (item.kind === "live") continue;
    const haystack = titleKey([item.name, item.group, item.title].join(" "));
    if (!terms.some(term => haystack.includes(term))) continue;

    if (item.kind === "series") {
      const key = item.sourceId + ":" + titleKey(item.title);
      if (!unique.has(key)) {
        unique.set(key, {
          id: "jloseries-" + item.sourceId + "-" + item.entryIndex,
          ref: "jlo-series:" + item.sourceId + ":" + encodeURIComponent(titleKey(item.title)),
          title: item.title,
          kind: "series",
          poster: safeImage(item.logo),
          lang: item.language || "es",
          badges: [item.sourceName || "Lista personal"]
        });
      }
    } else {
      unique.set(item.ref, {
        id: "jlomovie-" + item.sourceId + "-" + item.entryIndex,
        ref: item.ref,
        title: item.title,
        kind: "movie",
        poster: safeImage(item.logo),
        lang: item.language || "es",
        badges: [item.sourceName || "Lista personal"]
      });
    }
  }

  // Kino documenta type como pista, no como filtro obligatorio.
  return Array.from(unique.values()).slice(0, 100);
}

export async function episodes(ref) {
  const match = String(ref || "").match(/^jlo-series:(\d+):(.+)$/);
  if (!match) throw kino.error("not_found");
  const sourceId = Number(match[1]);
  let key;
  try { key = decodeURIComponent(match[2]); } catch (_) { throw kino.error("not_found"); }
  const source = getSources().find(s => s.id === sourceId);
  if (!source) throw kino.error("not_found");

  const entries = await loadSource(source);
  const found = [];
  let seriesTitle = "";
  let poster;
  for (let index = 0; index < entries.length; index++) {
    const entry = entries[index];
    const info = classify(entry);
    if (!info.episode || titleKey(info.episode.title) !== key) continue;
    seriesTitle = seriesTitle || info.episode.title;
    poster = poster || safeImage(entry.logo);
    found.push({
      season: info.episode.season,
      number: info.episode.episode,
      ref: "jlo-vod:" + sourceId + ":" + index,
      title: entry.name || ("Episodio " + info.episode.episode)
    });
  }
  if (!found.length) throw kino.error("not_found");
  found.sort((a, b) => a.season - b.season || a.number - b.number);
  return {
    series: { title: seriesTitle, poster },
    episodes: found
  };
}

export async function resolve(ref) {
  const entry = await getEntry(ref);
  if (!/^https?:\/\//i.test(entry.url)) {
    throw kino.error("not_found", "El enlace de video no tiene una dirección HTTP válida.");
  }
  return { url: entry.url, label: entry.name || "Fuente de tu lista" };
}

export async function liveCategories() {
  return getSources().map(source => ({
    id: "jlo-source-" + source.id,
    title: source.name
  }));
}

export async function liveChannels({ categoryId, cursor }) {
  const match = String(categoryId || "").match(/^jlo-source-(\d+)$/);
  if (!match) return { items: [] };
  const sourceId = Number(match[1]);
  const source = getSources().find(item => item.id === sourceId);
  if (!source) return { items: [] };

  const entries = await loadSource(source);
  const channels = entries
    .map((entry, index) => ({ entry, index, kind: classify(entry).kind }))
    .filter(item => item.kind === "live");
  const offset = Math.max(0, Number.parseInt(cursor || "0", 10) || 0);
  const page = channels.slice(offset, offset + 500);
  return {
    items: page.map(({ entry, index }) => ({
      id: "jlochannel-" + sourceId + "-" + index,
      title: entry.name || entry.tvgName || "Canal sin nombre",
      ref: "jlo-live:" + sourceId + ":" + index,
      ...(safeImage(entry.logo) ? { logo: safeImage(entry.logo) } : {})
    })),
    ...(offset + page.length < channels.length ? { next: String(offset + page.length) } : {})
  };
}


function xmlText(value) {
  return String(value || "")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&#(\\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .trim();
}

function xmlTag(block, tag) {
  const match = block.match(new RegExp("<" + tag + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + tag + ">", "i"));
  return match ? xmlText(match[1].replace(/<[^>]+>/g, "")) : "";
}

function xmlAttribute(tag, name) {
  const match = tag.match(new RegExp("\\b" + name + '=["\\']([^"\\']*)["\\']', "i"));
  return match ? xmlText(match[1]) : "";
}

function xmltvTime(value) {
  const match = String(value || "").match(/^(\\d{4})(\\d{2})(\\d{2})(\\d{2})(\\d{2})(\\d{2})?\\s*([+-]\\d{4}|Z)?$/);
  if (!match) return NaN;
  const [, y, mo, d, h, mi, sec = "00", zone = "+0000"] = match;
  const local = Date.UTC(Number(y), Number(mo)-1, Number(d), Number(h), Number(mi), Number(sec));
  if (zone === "Z") return local;
  const sign = zone[0] === "-" ? -1 : 1;
  const offset = zone === "+0000" || zone === "-0000" ? 0 : sign * (Number(zone.slice(1,3))*60 + Number(zone.slice(3,5)));
  return local - offset * 60000;
}

export async function guide({ channelIds, from, to }) {
  const requested = Array.isArray(channelIds) ? channelIds.slice(0, 50) : [];
  if (!requested.length || !Number.isFinite(from) || !Number.isFinite(to) || to <= from || to - from > 86400000) return [];
  const wanted = new Set(requested);
  const sources = getSources();
  const bySource = new Map();
  for (const channelId of requested) {
    const match = String(channelId).match(/^jlochannel-(\\d+)-(\\d+)$/);
    if (!match) continue;
    const sourceId = Number(match[1]);
    const index = Number(match[2]);
    const source = sources.find(item => item.id === sourceId);
    if (!source || !source.epg) continue;
    if (!bySource.has(sourceId)) bySource.set(sourceId, { source, indexes: new Map() });
    bySource.get(sourceId).indexes.set(index, channelId);
  }

  const results = await Promise.all(Array.from(bySource.values()).map(async group => {
    try {
      const [entries, response] = await Promise.all([
        loadSource(group.source),
        kino.fetch(group.source.epg, { method: "GET", timeoutMs: 10000 })
      ]);
      if (!response.ok) return [];
      const xml = response.text();
      const programmes = [];
      const re = /<programme\\b([^>]*)>([\\s\\S]*?)<\\/programme>/gi;
      let match;
      while ((match = re.exec(xml)) !== null) {
        const tvgChannel = xmlAttribute(match[1], "channel");
        const start = xmltvTime(xmlAttribute(match[1], "start"));
        const end = xmltvTime(xmlAttribute(match[1], "stop"));
        if (!tvgChannel || !Number.isFinite(start) || !Number.isFinite(end) || end <= from || start >= to) continue;
        const entryIndex = entries.findIndex(entry => entry.tvgId && entry.tvgId === tvgChannel);
        if (entryIndex < 0) continue;
        const channelId = group.indexes.get(entryIndex);
        if (!channelId || !wanted.has(channelId)) continue;
        const title = xmlTag(match[2], "title");
        if (!title) continue;
        const description = xmlTag(match[2], "desc");
        programmes.push({ channelId, title, start, end, ...(description ? { description: description.slice(0, 1000) } : {}) });
      }
      return programmes;
    } catch (_) {
      return [];
    }
  }));
  return results.flat().sort((a, b) => a.start - b.start).slice(0, 2000);
}

export async function settingsStatus() {
  const count = getSources().length;
  return {
    sourceStatus: count
      ? count + " lista(s) configurada(s). La búsqueda VOD consulta esas listas."
      : "Agrega tus listas M3U para habilitar canales y búsqueda VOD."
  };
}

export async function action(key) {
  if (key !== "checkSources") return null;
  const sources = getSources();
  if (!sources.length) return { message: "Agrega al menos una URL M3U y guarda los cambios." };

  const results = await Promise.all(sources.map(async source => {
    try {
      const response = await kino.fetch(source.url, { method: "GET", timeoutMs: 10000 });
      if (!response.ok) return source.name + ": HTTP " + response.status;
      const entries = parseList(response.text());
      const live = entries.filter(entry => classify(entry).kind === "live").length;
      const vod = entries.length - live;
      return source.name + ": lista válida, " + entries.length + " entradas (" + live + " canales, " + vod + " VOD), HTTP " + response.status;
    } catch (error) {
      const code = error && error.code || "network";
      return source.name + (code === "timeout"
        ? ": tiempo agotado"
        : code === "host_not_allowed"
          ? ": host no autorizado (requiere permiso de conexión)"
          : ": servidor inaccesible");
    }
  }));
  return { message: results.join(" · ") };
}
