# JLO MAX

Plugin experimental de entretenimiento para Zuper TV/Kino. Prioriza películas y series en español latino y permite consultar canales desde las listas M3U que agrega la persona.

## Versión 0.3.7

- Hasta 20 listas M3U configurables por URL HTTPS.
- Consulta de servidores públicos mediante `fetchHosts: "any"`, con aprobación explícita de Kino.
- Búsqueda VOD de películas y series desde las listas configuradas.
- Detección de episodios con patrones S01E02, 1x02 y "Temporada 1 Episodio 2".
- Agrupación de episodios por serie y temporada.
- Canales en vivo procesados por el plugin y entregados a Kino por categorías, con páginas de hasta 500 canales.
- Comprobación manual que descarga y valida cada lista, e informa cuántas entradas se detectaron.

## Requisitos y límites

- `fetchHosts: "any"` requiere apiVersion 9, Kino 0.9.55 o posterior y consentimiento de la persona.
- `streamHosts: "any"` y `liveStreamHosts: "any"` requieren el consentimiento correspondiente para reproducir enlaces externos.
- La clasificación depende de nombres, grupos y extensiones de cada lista. Un enlace .m3u8 puede ser un canal HLS o un VOD; no se considera película automáticamente.
- Para agrupar series, los nombres de los episodios deben incluir un patrón de temporada y episodio reconocible.
- Cada fuente tiene un tiempo de espera de 10 segundos. Las listas muy grandes o lentas pueden no responder a tiempo.
- La guía XMLTV ya se consulta por `tvg-id` y entrega título, descripción y horarios a Kino. La cobertura depende de que la lista tenga `tvg-id` coincidente con el atributo `channel` del XMLTV.
- La reproducción depende de los formatos, códecs, autenticación y permisos admitidos por Kino. No se eluden DRM, geobloqueos ni controles de acceso.
- Las suscripciones Prime Video, Disney+, HBO Max, ViX y Apple TV+ todavía no tienen integración directa en este plugin.

## Privacidad

- Las URLs de listas se guardan en los ajustes de Kino; no se suben a este repositorio.
- No se escriben URLs, tokens ni credenciales en logs.
- JLO MAX no aloja ni redistribuye las listas.

## Pruebas y validación

Este proyecto no depende de GitHub Actions. El workflow automatizado fue retirado para evitar consumir minutos.

Las pruebas del parser, el plugin y el enlace XMLTV están en `test/parser.test.js` y `test/plugin.test.js`. Se ejecutan localmente con Node.js 18 o superior:

```bash
npm test
```

La validación del contrato y las pruebas de ejecución con el SDK oficial de Kino siguen pendientes de ejecutarse localmente. No se declara validación aprobada ni reproducción confirmada hasta completar esas pruebas.

## Instalación

Kino necesita poder descargar el manifiesto y el archivo de entrada; el repositorio debe ser público para instalarlo directamente. El repositorio permanece privado por ahora: `joselobocanegra86-maker/JLO-MAX-`.
