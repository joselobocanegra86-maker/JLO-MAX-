const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

(async () => {
  const m3u = [
    "#EXTM3U",
    '#EXTINF:-1 group-title="Noticias" tvg-id="news.mx" tvg-logo="https://img.example/news.png",Canal Noticias',
    "https://cdn.example/live/news.m3u8",
    '#EXTINF:-1 group-title="Peliculas",Dune 2021',
    "https://cdn.example/vod/dune.mp4",
    '#EXTINF:-1 group-title="Series",The Bear S02E03",
    "https://cdn.example/vod/the-bear-s02e03.mp4"
  ].join("\n");

  const settings = {
    sources: [{ name: "Lista de prueba", url: "https://lists.example/test.m3u", epg: "https://lists.example/guide.xml" }]
  };
  const epg = '<tv><programme channel="news.mx" start="20250101010000 +0000" stop="20250101020000 +0000"><title>Noticias de la mañana</title><desc>Resumen informativo</desc></programme></tv>';
  globalThis.kino = {
    config: { get: key => settings[key] },
    error: (code, message) => Object.assign(new Error(message || code), { code }),
    fetch: async url => ({
      ok: true,
      status: 200,
      url,
      text: () => url.endsWith(".xml") ? epg : m3u
    })
  };

  const source = fs.readFileSync(path.join(__dirname, "..", "plugin.js"), "utf8");
  const plugin = await import("data:text/javascript;base64," + Buffer.from(source).toString("base64"));

  const homeRows = await plugin.home();
  assert.equal(homeRows.length, 3);
  assert.equal(homeRows[0].title, "Películas");
  assert.equal(homeRows[1].title, "Series");
  assert.equal(homeRows[2].title, "En vivo");

  const loadingScreen = await plugin.screen({ state: { loaded: false } });
  assert.equal(loadingScreen.type, "Scaffold");
  assert.equal(loadingScreen.body.children[0].type, "Skeleton");

  const openedScreen = await plugin.screenEvent({ name: "open", state: {} });
  assert.equal(openedScreen.state.loaded, true);
  assert.equal(openedScreen.state.catalog.movies.length, 1);
  assert.equal(openedScreen.state.catalog.series.length, 1);
  assert.equal(openedScreen.state.catalog.live.length, 1);

  const renderedScreen = await plugin.screen({ state: openedScreen.state });
  assert.equal(renderedScreen.type, "Scaffold");
  assert.equal(renderedScreen.bottomNavigationBar.items.length, 5);

  const searchScreen = await plugin.screenEvent({
    name: "search",
    state: { ...openedScreen.state, inputs: { q: "Dune" } }
  });
  assert.equal(searchScreen.state.results.length, 1);
  assert.equal(searchScreen.state.results[0].title, "Dune 2021");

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

  const guide = await plugin.guide({
    channelIds: ["jlochannel-0-0"],
    from: Date.UTC(2025, 0, 1, 0, 0),
    to: Date.UTC(2025, 0, 1, 3, 0)
  });
  assert.equal(guide.length, 1);
  assert.equal(guide[0].channelId, "jlochannel-0-0");
  assert.equal(guide[0].title, "Noticias de la mañana");
  assert.equal(guide[0].description, "Resumen informativo");
  assert.equal(guide[0].start, Date.UTC(2025, 0, 1, 1, 0));

  const check = await plugin.action("checkSources");
  assert.match(check.message, /3 entradas \(1 canales, 2 VOD\)/);

  process.stdout.write("plugin.test.js: OK — canales, EPG XMLTV, búsqueda VOD, episodios, resolve y comprobación M3U\n");
})().catch(error => {
  process.stderr.write((error.stack || String(error)) + "\n");
  process.exitCode = 1;
});
