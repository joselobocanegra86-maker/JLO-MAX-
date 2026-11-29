# Arquitectura inicial

## Flujo de listas M3U

1. La persona agrega una o más fuentes en el ajuste de tipo `list` de Kino.
2. Cada fuente tiene nombre, URL M3U y EPG XMLTV opcional.
3. La acción manual de comprobación hace una petición HEAD y recurre a GET si el servidor no implementa HEAD.
4. `liveCategories()` entrega cada URL como una playlist M3U a Kino.
5. Kino descarga, interpreta, agrupa por `group-title`, integra la EPG y reproduce las entradas.
6. El parser propio de JLO MAX sirve para validación detallada, búsqueda y clasificación VOD en etapas posteriores.

## Decisiones

- Se usa el mecanismo nativo `channels` de Kino, apiVersion 3.
- El manifiesto usa apiVersion 6 para ajustes de tipo `list`, `status` y `action`.
- Una sola preferencia de tipo `list` permite registrar hasta 20 fuentes sin consumir un ajuste independiente por cada URL.
- Las listas y guías se solicitan desde los servidores escritos por la persona.
- `liveStreamHosts: "any"` permite al reproductor solicitar los hosts públicos de los canales contenidos en esas listas. Kino muestra consentimiento explícito para este permiso.
- No se intenta validar cada segmento HLS desde el plugin; eso corresponde al reproductor. La comprobación manual mide la respuesta del servidor de la lista.

## Limitaciones conocidas

- La acción de comprobación es manual y sus resultados aparecen en el mensaje de la acción; todavía no se guarda un historial por fuente.
- La pestaña En vivo de Kino organiza las entradas por los grupos originales de M3U. El nombre personalizado de cada fuente se conserva en la configuración, pero Kino no ofrece un rótulo de fuente por playlist en el contrato básico.
- La importación de archivos locales requiere una versión del host con la API de archivos (apiVersion 21); todavía no se declara como requisito para la primera versión.
- Las listas M3U tradicionales suelen representar canales. Películas y series VOD requieren interpretación adicional de los metadatos y formatos que entregue cada proveedor.

## Seguridad y privacidad

- No guardar listas en GitHub ni imprimir URLs en logs.
- No publicar fuentes privadas ni compartirlas automáticamente.
- No sortear autenticación, DRM ni restricciones geográficas.
- Un servidor accesible no implica que cada stream esté operativo ni que el uso del contenido esté autorizado.
