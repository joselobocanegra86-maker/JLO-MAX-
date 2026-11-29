const assert = require("node:assert/strict");
const { parseM3U } = require("../src/m3u/parser");
const { buildCatalog, searchCatalog, groupCatalog, parseEpisodeName, classifyEntry } = require("../src/core/catalog");

const sample = [
  "#EXTM3U",
  '#EXTINF:-1 tvg-id="mx.news" tvg-name="Noticias MX" group-title="México",Noticias MX HD',
  "https://example.org/live/news.m3u8",
  '#EXTINF:-1 group-title="Películas",Dune (2021)',
  "https://example.org/vod/dune.mp4",
  '#EXTINF:-1 group-title="Series",The Bear S02E03',
  "https://example.org/vod/bear-s02e03.mp4",
  '#EXTINF:-1 group-title="Series",The Bear S02E04',
  "https://example.org/vod/bear-s02e04.mp4"
].join("\n");

const parsed = parseM3U(sample);
assert.equal(parsed.count, 4);
assert.equal(parsed.entries[0].name, "Noticias MX HD");
assert.equal(parsed.entries[0].tvgId, "mx.news");
assert.equal(parsed.entries[0].originalGroup, "México");
assert.equal(parsed.entries[1].name, "Dune (2021)");
assert.equal(classifyEntry(parsed.entries[0]).kind, "live");
assert.equal(classifyEntry(parsed.entries[1]).kind, "movie");
assert.deepEqual(parseEpisodeName("The Bear S02E03"), { seriesTitle: "The Bear", season: 2, episode: 3 });

const catalog = buildCatalog(parsed.entries);
assert.equal(catalog[1].kind, "movie");
assert.equal(catalog[2].kind, "series");
assert.equal(catalog[2].season, 2);
assert.equal(searchCatalog(catalog, "bear").length, 2);
assert.equal(groupCatalog(catalog).Películas.length, 1);
assert.throws(() => parseM3U("not an m3u"), /#EXTM3U/);
console.log("JLO MAX parser/catalog tests: OK");
