# Arquitectura inicial

## Flujo de datos

1. El usuario registra una URL M3U/M3U8 o importa un archivo si el host expone acceso al archivo.
2. El módulo de fuentes valida que la dirección sea alcanzable y registra el resultado técnico.
3. El parser interpreta las entradas EXTINF y conserva el texto original de cada atributo.
4. El organizador crea categorías derivadas sin alterar los grupos originales.
5. El buscador filtra el catálogo local de metadatos.
6. El adaptador Kino expone las funciones que realmente soporte la versión del SDK y del host.

## Separación de responsabilidades

- Parser: transforma texto M3U en registros; no hace solicitudes de red.
- Source checker: comprueba disponibilidad; no intenta autenticarse ni evadir bloqueos.
- Catalog: normaliza nombres y grupos, manteniendo los valores originales.
- Host adapter: conecta el núcleo con Kino/Zuper TV.
- UI: administra fuentes, estados, filtros y resultados.

## Modelo de fuente

Cada fuente debe guardar:
- id estable
- nombre elegido por el usuario
- tipo (m3u, m3u8, archivo)
- referencia privada a la ubicación
- fecha de última comprobación
- estado técnico
- cantidad de entradas detectadas
- mensaje de error seguro, sin credenciales

Las URL que contengan usuario, contraseña o tokens son secretos: no deben imprimirse en logs ni subirse al repositorio.

## Estados técnicos

- pending: aún no comprobada
- online: respuesta accesible y contenido reconocible
- degraded: respuesta lenta, parcial o temporalmente fallida
- offline: no se pudo alcanzar la fuente
- invalid: respuesta accesible, pero no es una lista M3U válida

Una respuesta HTTP 200 por sí sola no demuestra que cada stream funcione ni que el contenido esté autorizado.

## Límites del host

La importación de archivos, persistencia local, solicitudes HTTP y reproducción dependen de las APIs que exponga la versión instalada de Kino/Zuper TV. No se asumirán APIs no documentadas: se implementarán en el adaptador después de validar el SDK.
