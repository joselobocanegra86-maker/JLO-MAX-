# JLO MAX

Plugin de entretenimiento para Zuper TV/Kino. Prioriza películas y series; también entrega canales en vivo mediante el soporte M3U nativo de Kino.

## Versión 0.3.5 — catálogo VOD experimental

- Agrega hasta 20 listas M3U por URL HTTPS.
- La búsqueda consulta las listas configuradas y separa películas, series y canales.
- Reconoce series con nombres S01E02, 1x02 y "Temporada 1 Episodio 2".
- Agrupa episodios por serie y temporada para la vista de Kino.
- Resuelve el enlace original de cada película/episodio para que Kino intente reproducirlo.
- Las listas de canales siguen usando el parser y reproductor nativos de Kino.
- Comprobación manual de conectividad de cada lista.

## Límites importantes

- No todas las listas M3U incluyen VOD. Si una lista solo contiene canales, la búsqueda de películas/series no encontrará títulos.
- La clasificación depende de los nombres, grupos y extensiones que entregue la fuente. Los enlaces .m3u8 no se consideran automáticamente películas: pueden ser HLS en vivo o VOD.
- Para series se necesita que cada capítulo tenga un patrón de temporada/episodio reconocible. En esta primera versión no se infieren episodios a partir de estructuras propietarias.
- La búsqueda consulta las listas configuradas en paralelo, con tiempos de espera breves para no bloquear Kino. Listas muy grandes o servidores lentos pueden no responder a tiempo.
- La reproducción depende de que Kino soporte el formato, host, autenticación y códecs del enlace. No se eluden DRM, geobloqueos ni controles de acceso.
- Los resultados de la búsqueda VOD se limitan a los primeros 100 títulos.
- Se requiere consentimiento de Kino para que el reproductor abra hosts de video externos (streamHosts: any).

## Privacidad

- Las URL de listas se guardan solo en los ajustes de la app; no se suben a este repositorio.
- No se escriben URLs, tokens ni credenciales en logs.
- No se alojan ni redistribuyen las listas.

## Pruebas y validación

Este proyecto no depende de GitHub Actions. El workflow automatizado fue retirado para evitar consumir minutos.

Las pruebas del parser/catalogo están en `test/parser.test.js` y se ejecutan con Node.js 18 o superior mediante:

```bash
npm test
```

La validación del contrato y la prueba de funciones del SDK oficial de Kino quedan como pasos manuales/locales. No se declara validación aprobada ni reproducción confirmada hasta ejecutar esas pruebas.

## Instalación de prueba

Kino necesita poder descargar el manifiesto y el archivo de entrada; el repositorio debe ser público para instalarlo directamente. Repositorio: `joselobocanegra86-maker/JLO-MAX-`.
