/**
 * Parser M3U: conserva metadatos y no interpreta directivas de autenticación.
 */
function parseAttributes(header) {
  const attributes = {};
  const expression = /([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s,]+))/g;
  let match;
  while ((match = expression.exec(header)) !== null) {
    attributes[match[1].toLowerCase()] = match[2] ?? match[3] ?? match[4] ?? "";
  }
  return attributes;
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

function parseExtInf(line) {
  const comma = findExtInfComma(line);
  const metadata = comma >= 0 ? line.slice(0, comma) : line;
  const displayName = comma >= 0 ? line.slice(comma + 1).trim() : "";
  const durationMatch = metadata.match(/^#EXTINF:\s*(-?\d+(?:\.\d+)?)/i);
  const attributes = parseAttributes(metadata);
  return {
    duration: durationMatch ? Number(durationMatch[1]) : -1,
    name: displayName || attributes["tvg-name"] || "",
    tvgId: attributes["tvg-id"] || "",
    tvgName: attributes["tvg-name"] || "",
    tvgLogo: attributes["tvg-logo"] || "",
    groupTitle: attributes["group-title"] || "",
    language: attributes["tvg-language"] || attributes["language"] || "",
    country: attributes["tvg-country"] || "",
    rawAttributes: attributes,
    rawExtInf: line
  };
}
function parseM3U(input) {
  if (typeof input !== "string") throw new TypeError("El contenido M3U debe ser texto.");
  const lines = input.replace(/^\uFEFF/, "").split(/\r?\n/);
  const firstContentLine = lines.find(line => line.trim());
  if (!firstContentLine || !firstContentLine.trim().startsWith("#EXTM3U")) {
    throw new Error("La fuente no contiene una cabecera #EXTM3U válida.");
  }
  const entries = [];
  let pending = null;
  for (const originalLine of lines) {
    const line = originalLine.trim();
    if (!line) continue;
    if (line.startsWith("#EXTINF:")) { pending = parseExtInf(line); continue; }
    if (line.startsWith("#")) {
      if (pending && line.startsWith("#EXTGRP:")) pending.extGroup = line.slice(8).trim();
      else if (pending && line.startsWith("#EXTVLCOPT:")) pending.extVlcOptions = (pending.extVlcOptions || []).concat(line);
      else if (pending && line.startsWith("#KODIPROP:")) pending.kodiProperties = (pending.kodiProperties || []).concat(line);
      continue;
    }
    if (pending) {
      entries.push({ ...pending, url: line, originalGroup: pending.groupTitle || pending.extGroup || "" });
      pending = null;
    }
  }
  return { header: firstContentLine.trim(), entries, count: entries.length };
}
module.exports = { parseM3U, parseExtInf };
