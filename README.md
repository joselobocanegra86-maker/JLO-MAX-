# JLO MAX

Plugin de entretenimiento para Kino y aplicaciones compatibles con su protocolo. La experiencia principal prioriza películas y series en español latino; canales en vivo y deportes son secciones complementarias. Las fuentes son listas que agrega la propia persona.

## Adaptación experimental para Stremio

Se inició una segunda implementación independiente en `stremio/`, basada en un Cloudflare Worker y Workers KV. Conserva el plugin Kino original y no depende de GitHub Actions. Esta adaptación es experimental: requiere crear el Worker y el binding KV en Cloudflare, y aún está pendiente de validación formal y pruebas en Android TV. Consulta `stremio/README.md` antes de desplegar.

## Versión 0.4.0

### Experiencia JLO MAX
- Pantalla propia de catálogo con navegación para Inicio, Películas, Series, En vivo y Ajustes.
- Diseño oscuro con acento azul, tarjetas, carruseles de títulos y cuadrículas de catálogo.
- Búsqueda unificada sobre el contenido detectado en las listas configuradas.
- La pantalla personalizada se ofrece mediante `enhancements["14"]`, sin elevar el `apiVersion` base. Kino 0.9.74 o posterior muestra la pantalla; versiones anteriores ignoran esa mejora y conservan las funciones compatibles del plugin.
- La pantalla reutiliza los mismos datos y funciones de reproducción del catálogo Kino.

### Fuentes y catálogo
- Hasta 20 listas M3U configurables por URL.
- Búsqueda VOD de películas y series desde las listas configuradas.
- Detección de episodios con patrones S01E02, 1x02 y "Temporada 1 Episodio 2".
- Agrupación de episodios por serie y temporada.
- Canales en vivo procesados por el plugin y entregados a Kino por categorías, con páginas de hasta 500 canales.
- Guía XMLTV por `tvg-id`, con título, descripción y horarios.
- Comprobación manual que descarga y valida cada lista e informa cuántas entradas se detectaron.

## Requisitos y límites

- La pantalla personalizada requiere Kino 0.9.74 o posterior. El plugin mantiene `apiVersion: 9` para conservar compatibilidad básica con versiones anteriores.
- `fetchHosts: "any"` requiere Kino 0.9.55 o posterior y consentimiento explícito.
- `streamHosts: "any"` y `liveStreamHosts: "any"` requieren el consentimiento correspondiente para reproducir enlaces externos.
- La clasificación depende de nombres, grupos y extensiones de cada lista. Un enlace .m3u8 puede ser un canal HLS o un VOD; no se considera película automáticamente.
- Para agrupar series, los nombres de episodios deben incluir un patrón de temporada y episodio reconocible.
- Cada fuente tiene un tiempo de espera de 10 segundos. Las listas muy grandes o lentas pueden no responder a tiempo.
- La guía depende de que el `tvg-id` de la lista coincida con el atributo `channel` del XMLTV.
- La reproducción depende de los formatos, códecs, autenticación y permisos admitidos por Kino. No se eluden DRM, geobloqueos ni controles de acceso.
- Las suscripciones Prime Video, Disney+, HBO Max, ViX y Apple TV+ todavía no tienen integración directa en este plugin.

## Privacidad

- Las URLs de listas se guardan en los ajustes de Kino; no se suben a este repositorio.
- No se escriben URLs, tokens ni credenciales en logs.
- JLO MAX no aloja ni redistribuye las listas.

## Pruebas y validación

Este proyecto no depende de GitHub Actions. El workflow automatizado fue retirado para evitar consumir minutos.

Las pruebas del parser, catálogo, pantalla, navegación, EPG XMLTV y reproducción por referencia están en `test/parser.test.js` y `test/plugin.test.js`. Se ejecutan localmente con Node.js 18 o superior:

```bash
npm test
```

Las pruebas se han ampliado en el repositorio, pero todavía no se han ejecutado en esta sesión. La validación completa del contrato y el render de la pantalla con el SDK oficial de Kino también están pendientes; no se declara validación aprobada ni reproducción confirmada hasta completar esas pruebas.

## Instalación

El repositorio es público y puede instalarse desde Kino mediante el identificador:

```
joselobocanegra86-maker/JLO-MAX-
```

Manifiesto directo:

https://raw.githubusercontent.com/joselobocanegra86-maker/JLO-MAX-/main/kino-plugin.json

Para ver la nueva pantalla, la versión de Kino incluida en la aplicación anfitriona debe ser 0.9.74 o posterior. Si la app no muestra la entrada de pantalla después de actualizar el plugin, revisa su versión de Kino; la mejora opcional no eleva el requisito base del plugin.
