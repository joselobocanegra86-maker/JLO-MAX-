# Arquitectura JLO MAX

## Fuentes
La persona agrega hasta 20 fuentes M3U mediante un ajuste de tipo list. Cada consulta VOD descarga las fuentes configuradas con `kino.fetch`; no se guarda una copia remota permanente ni se envían URLs a terceros.

## Canales
`liveCategories()` entrega cada lista al importador M3U nativo de Kino. Kino interpreta grupos, EPG y reproducción en vivo.

## Películas y series
`search(query)` descarga y analiza las listas, clasifica entradas VOD y devuelve ítems `movie` o `series`.
`episodes(ref)` vuelve a consultar la fuente y agrupa los episodios por serie y temporada.
`resolve(ref)` vuelve a consultar la lista y devuelve la URL HTTPS original al reproductor. No descarga ni retransmite el contenido.

### Clasificación
- Serie: nombre con patrón SxxExxx, xxXxxx o "Temporada x Episodio y", o grupo claramente identificado como series.
- Película: grupo de películas/cine o extensión de archivo de video común (mp4, mkv, avi, mov, m4v, webm) si el grupo no indica TV en vivo.
- En vivo: categoría por defecto. Una extensión .m3u8 por sí sola no decide si es VOD o live.

## Limitaciones
- No existe una estructura M3U universal para VOD. Los metadatos dependen del proveedor.
- La primera versión no admite portales Xtream, APIs privadas ni listas propietarias no-M3U.
- No infiere temporadas si los nombres no incluyen datos de episodio.
- La búsqueda vuelve a descargar las listas; la caché persistente y la paginación se dejan para una versión posterior.
- Kino puede no reproducir algunos enlaces aunque se detecten: el formato, autenticación, códecs, DRM y permisos de host condicionan la reproducción.

## Seguridad
No se ejecutan directivas M3U como comandos. No se implementa bypass de DRM, login, geobloqueo o autenticación. No se registran URLs que puedan contener tokens.
