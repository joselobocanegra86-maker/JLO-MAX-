const assert = require("node:assert/strict");
const { parseM3U } = require("../src/m3u/parser");
const { buildCatalog, searchCatalog, groupCatalog } = require("../src/core/catalog");

const sample = [
  "#EXTM3U",
  '#EXTINF:-1 tvg-id="mx.news" tvg-name="Noticias MX" group-title="México",Noticias MX HD',
  "https://example.org/live/news.m3u8",
  '#EXTINF:-1 tvg-id="movie.1" group-title="Películas",Película de prueba',
  "https://example.org/vod/movie.m3u8"
].join("\n");

const parsed = parseM3U(sample);
assert.equal(parsed.count, 2);
assert.equal(parsed.entries[0].name, "Noticias MX HD");
assert.equal(parsed.entries[0].tvgId, "mx.news");
assert.equal(parsed.entries[0].originalGroup, "México");

const catalog = buildCatalog(parsed.entries);
assert.equal(catalog[1].category, "Películas");
assert.equal(searchCatalog(catalog, "noticias").length, 1);
assert.equal(groupCatalog(catalog).Películas.length, 1);

assert.throws(() => parseM3U("not an m3u"), /#EXTM3U/);
console.log("JLO MAX parser tests: OK");
