# JLO MAX

Plugin de entretenimiento para Zuper TV, construido sobre el ecosistema compatible con Kino.

## Objetivo

Permitir que cada usuario agregue sus propias listas M3U/M3U8 por URL, las revise y las organice en la pestaña En vivo de Kino. El usuario conserva el control de sus fuentes.

## Primera versión funcional en desarrollo

- Administrar hasta 20 fuentes M3U mediante el formulario de ajustes de Kino.
- Guardar nombre, URL de lista y URL opcional de guía XMLTV por fuente.
- Comprobar manualmente si cada servidor responde.
- Entregar las listas a Kino para que descargue, agrupe y reproduzca sus canales.
- Mantener el analizador y organizador local como base para futuras funciones VOD.

## Alcance siguiente

- Importación de archivos locales, si la versión del host expone la API de archivos compatible.
- Validación del formato y lectura detallada de metadatos M3U.
- Estados persistentes por fuente e historial de comprobaciones.
- Catálogo VOD para películas y series cuando las listas contengan metadatos compatibles.
- Búsqueda unificada de canales, películas, series y eventos.

## Módulos

- `src/core/`: modelos y lógica de catálogo.
- `src/m3u/`: parser M3U y normalización de metadatos.
- `src/sources/`: lógica independiente de fuentes.
- `src/kino/`: adaptador del plugin para Kino/Zuper TV.
- `docs/`: decisiones técnicas.
- `test/`: pruebas básicas.

## Principios

1. Sin servidor multimedia propio.
2. No alojar, retransmitir ni redistribuir contenido.
3. No eludir DRM, autenticación ni restricciones geográficas.
4. No sobrescribir ni publicar las listas privadas del usuario.
5. La comprobación de servidor solo indica conectividad HTTP; no garantiza que todos los canales funcionen ni que el contenido esté autorizado.
6. No registrar URLs que contengan contraseñas o tokens.

## Instalación de prueba

El repositorio debe ser público para que Kino pueda descargar el manifiesto y el archivo de entrada. Cuando esté listo, en Kino/Zuper TV se instalará desde:

`joselobocanegra86-maker/JLO-MAX-`

La versión actual es experimental y debe probarse en la aplicación antes de considerarla estable.

## Documentación

- [Kino: Canales en vivo y listas M3U](https://kinotvapp.github.io/kino-plugins/live-channels/)
- [Kino: Formulario de ajustes](https://kinotvapp.github.io/kino-plugins/en/settings-form/)
- [Kino: API](https://kinotvapp.github.io/kino-plugins/en/kino-api/)
