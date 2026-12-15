<!-- title: El comando duo | summary: Consulta las apps, busca actualizaciones e instálalas desde Terminal. | order: 5 -->

El comando `duo` comparte con la app para Mac el motor de actualización y las listas de elementos ignorados y versiones omitidas. Para compilarlo con `make cli` desde el repositorio del código fuente, necesitas Xcode y firmar el código con Developer ID.

## Comprueba este Mac

```sh
duo list
duo check --source sparkle
duo check --json
```

`duo list` muestra las apps y herramientas instaladas sin conectarse a internet. En las comprobaciones locales, solo `duo check` acepta `--source`. Separa las fuentes con comas, como en `sparkle,github`. Ambos comandos aceptan `--include-hidden`.

La salida de `duo check --json` empieza con la versión del esquema y el comando. Cada línea posterior describe una app o herramienta. Algunas líneas indican que la comprobación quedó incompleta.

## Instala y resuelve problemas

```sh
duo install Cursor
duo doctor
duo backups
```

Sustituye `Cursor` por el nombre de una app o herramienta. Para las actualizaciones de la App Store, usa la app para Mac. Si hay otra instalación en curso que mantiene el bloqueo, espera a que termine. `duo doctor` comprueba los requisitos de instalación y `duo backups` muestra las copias guardadas.

## Comprueba un equipo Linux

`duo remote check` consulta las actualizaciones de paquetes mediante SSH. Indica `--host` y elige entre `--existing` con la ruta absoluta de la CLI en el equipo remoto o `--manifest` con el archivo de manifiesto local. Usa `--source apt` o `--source dnf5` para seleccionar el gestor de paquetes.

`duo remote sync` requiere `--host` y `--manifest` para copiar y verificar la CLI por separado. Ninguno de los dos comandos actualiza los paquetes del sistema. Ejecuta `duo help` para consultar la sintaxis completa.
