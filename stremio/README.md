# JLO MAX para Stremio — primera base

Esta carpeta inicia la adaptación al protocolo de complementos de Stremio. El plugin Kino existente se conserva intacto.

## Arquitectura
- Stremio Android TV: interfaz y reproductor.
- Cloudflare Worker: entrega manifest, catálogos, metadatos y streams.
- Cloudflare Workers KV: guarda fuentes privadas por instalación y caché temporal.
- GitHub: código fuente. No utiliza GitHub Actions.
- M3U/XMLTV: únicamente fuentes aportadas por el usuario y autorizadas.

Stremio admite canales en vivo con catálogo \`tv\` y guía EPG nativa. La guía requiere horarios reales XMLTV; sin ellos se entrega únicamente el catálogo de canales.

## Despliegue
1. En Cloudflare, crea un namespace de Workers KV llamado \`JLO_CONFIGS\`.
2. Copia su ID en \`wrangler.toml\`.
3. En Workers & Pages, crea un Worker desde el repositorio público \`joselobocanegra86-maker/JLO-MAX-\`, seleccionando la carpeta \`stremio\` como raíz y usando Workers Builds de Cloudflare (no GitHub Actions), o crea el Worker desde el Dashboard.
4. Vincula el KV con binding exacto \`JLO_CONFIGS\`.
5. Despliega y abre \`https://<worker>.<cuenta>.workers.dev/configure\`.
6. Agrega listas M3U y EPG. El formulario genera una llave aleatoria de instalación y un enlace \`stremio://\`.
7. Abre ese enlace en un dispositivo con Stremio instalado.

Cloudflare Workers Free incluye 100.000 solicitudes diarias, pero solo 10 ms de CPU por invocación. Listas grandes pueden requerir Workers Paid, cuyo mínimo publicado es USD $5/mes. Revisa la facturación y los límites de tu cuenta antes de usarlo.

## Incluido en esta primera base
- [x] Manifest de Stremio por instalación.
- [x] Formulario de hasta 20 listas M3U y EPG.
- [x] Catálogos de películas, series, canales y deportes.
- [x] Metadatos básicos y resolución de enlaces directos de las listas.
- [x] EPG XMLTV básico por \`tvg-id\`.
- [ ] Validación formal con SDK/contract tests y prueba en Android TV.
- [ ] Soporte de XMLTV comprimido, caché EPG optimizada y mejores metadatos/posters.
- [ ] Revisión de seguridad y límites con listas reales.

No se declara lista para producción hasta completar pruebas. La reproducción depende de formato, códec, autenticación, derechos y capacidades del reproductor. No se eluden DRM, geobloqueos ni controles de acceso.

## Privacidad
Las URL se almacenan en KV para que Stremio pueda consultar las fuentes sin pedirlas de nuevo. El identificador aleatorio del complemento es una llave privada: no compartas el enlace generado. Evita configurar listas con credenciales que no quieras almacenar en Cloudflare.
