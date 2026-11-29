const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

(async () => {
  const m3u = [
    "#EXTM3U",
    '#EXTINF:-1 group-title="Noticias" tvg-logo="https://img.example/news.png",Canal Noticias',
    "https://cdn.example/live/news.m3u8",
    '#EXTINF:-1 group-title="Peliculas",Dune 2021',
    "https://cdn.example/vod/dune.mp4",
    '#EXTINF:-1 group-title="Series",The Bear S02E03",
    "https://cdn.example/vod/the-bear-s02e03.mp4"
  ].join("\n");

  const settings = {
    sources: [{ name: "Lista de prueba", url: "https://lists.example/test.m3u", epg: "" }]
  };
  globalThis.kino = {
    config: { get: key => settings[key] },
    error: (code, message) => Object.assign(new Error(message || code), { code }),
    fetch: async url => ({
      ok: true,
      status: 200,
      url,
      text: () => m3u
    })
  };

  const source = fs.readFileSync(path.join(__dirname, "..", "plugin.js"), "utf8");
  const plugin = await import("data:text/javascript;base64," + Buffer.from(source).toString("base64"));

  const categories = await plugin.liveCategories();
  assert.equal(categories.length, 1);
  assert.equal(categories[0].id, "jlo-source-0");

  const channels = await plugin.liveChannels({ categoryId: "jlo-source-0", cursor: null });
  assert.equal(channels.items.length, 1);
  assert.equal(channels.items[0].title, "Canal Noticias");
  assert.equal(channels.items[0].ref, "jlo-live:0:0");

  const movies = await plugin.search({ q: "Dune", type: "movie" });
  assert.equal(movies.length, 1);
  assert.equal(movies[0].kind, "movie");

  const series = await plugin.search({ q: "The Bear", type: "series" });
  assert.equal(series.length, 1);
  assert.equal(series[0].kind, "series");

  const episodes = await plugin.episodes(series[0].ref);
  assert.equal(episodes.episodes.length, 1);
  assert.equal(episodes.episodes[0].season, 2);
  assert.equal(episodes.episodes[0].number, 3);

  const vod = await plugin.resolve("jlo-vod:0:1");
  assert.equal(vod.url, "https://cdn.example/vod/dune.mp4");

  const live = await plugin.resolve("jlo-live:0:0");
  assert.equal(live.url, "https://cdn.example/live/news.m3u8");

  const check = await plugin.action("checkSources");
  assert.match(check.message, /3 entradas \(1 canales, 2 VOD\)/);

  process.stdout.write("plugin.test.js: OK — canales, búsqueda VOD, episodios, resolve y comprobación M3U\n");
})().catch(error => {
  process.stderr.write((error.stack || String(error)) + "\n");
  process.exitCode = 1;
});
