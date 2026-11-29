/**
 * JLO MAX — organización del catálogo.
 * Conserva el grupo original y crea una categoría derivada.
 */

const CATEGORY_RULES = [
  ["Películas", /pel[ií]culas?|movies?|films?/i],
  ["Series", /series|temporadas?|episodios?|shows?/i],
  ["Deportes", /deportes?|sports?|f[uú]tbol|soccer|football|f1|formula\s*1|nfl|nba/i],
  ["Noticias", /noticias?|news|informativo/i],
  ["Infantil", /infantil|ni[nñ]os?|kids|children|cartoon|dibujos/i],
  ["Música", /m[uú]sica|music|radio/i]
];

function inferCategory(entry) {
  const source = [entry.groupTitle, entry.name, entry.tvgName].filter(Boolean).join(" ");
  const match = CATEGORY_RULES.find(([, pattern]) => pattern.test(source));
  return match ? match[0] : "Otros";
}

function buildCatalog(entries) {
  return entries.map((entry, index) => ({
    ...entry,
    id: entry.tvgId || `entry-${index + 1}`,
    category: inferCategory(entry),
    searchableText: [entry.name, entry.tvgName, entry.groupTitle, entry.country, entry.language]
      .filter(Boolean)
      .join(" ")
      .toLocaleLowerCase()
  }));
}

function searchCatalog(catalog, query) {
  const normalized = String(query || "").trim().toLocaleLowerCase();
  if (!normalized) return catalog.slice();
  return catalog.filter(item => item.searchableText.includes(normalized));
}

function groupCatalog(catalog) {
  return catalog.reduce((groups, item) => {
    const key = item.category || "Otros";
    (groups[key] ||= []).push(item);
    return groups;
  }, {});
}

module.exports = { inferCategory, buildCatalog, searchCatalog, groupCatalog };
