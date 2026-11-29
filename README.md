# JLO MAX

Plugin de entretenimiento para Zuper TV, construido sobre el ecosistema compatible con Kino.

## Objetivo

Permitir que cada usuario agregue sus propias listas M3U/M3U8 (por URL o archivo), valide su disponibilidad, lea sus metadatos y organice el contenido para buscar canales, películas, series y eventos deportivos.

JLO MAX no aloja ni distribuye señales. El usuario es responsable de contar con autorización para acceder al contenido de las fuentes que agrega.

## Alcance de la primera versión

- Registrar fuentes M3U/M3U8 por URL.
- Diseñar el flujo de importación de archivos locales cuando el host lo permita.
- Validar disponibilidad HTTP y reconocer errores de acceso, formato y conectividad.
- Analizar etiquetas M3U/EXTINF y conservar los grupos originales.
- Crear categorías normalizadas sin modificar la lista original.
- Buscar y filtrar elementos por nombre, grupo y metadatos.
- Mantener estado de cada fuente: pendiente, activa, intermitente o caída.

## Módulos previstos

- `src/core/`: modelos y lógica independiente del host.
- `src/m3u/`: parser M3U y normalización de metadatos.
- `src/sources/`: registro y comprobación de fuentes.
- `src/kino/`: adaptador del plugin para Kino/Zuper TV.
- `docs/`: decisiones técnicas y pruebas manuales.

## Principios

1. Sin servidor multimedia propio.
2. No alojar, retransmitir ni redistribuir contenido.
3. No eludir DRM, autenticación ni restricciones geográficas.
4. No sobrescribir ni publicar las listas privadas del usuario.
5. Las comprobaciones de disponibilidad no garantizan que el usuario tenga derecho de reproducción.
6. Proteger URLs con credenciales y no incluirlas en logs.

## Estado

**Fase 0 — Preparación del proyecto.** La primera entrega será el parser y organizador de listas, seguido por el adaptador compatible con el host.

## Documentación

- [Kino Plugin Developer Guide](https://kinotvapp.github.io/kino-plugins/)
- [Kino Plugin Index](https://github.com/kinotvapp/kino-plugins)
