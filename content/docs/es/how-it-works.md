<!-- title: Cómo funciona | summary: De dónde vienen las versiones y qué ocurre al elegir Actualizar. | order: 1 -->

DuoUpdater examina las carpetas Aplicaciones del sistema y del usuario, la carpeta Utilidades y las dos carpetas de métodos de entrada. Puedes añadir otras ubicaciones en **Ajustes → Carpetas**.

## Cómo se buscan las actualizaciones

DuoUpdater comprueba la copia que tienes instalada y su canal de distribución. Dos copias de la misma app pueden tener actualizaciones distintas.

- **App Store.** Si instalaste una app de iPhone o iPad, DuoUpdater comprueba la versión de iOS y su compatibilidad con el Mac. Si instalaste una edición para Mac con actualizaciones independientes, consulta su versión en la ficha para Mac.
- **Homebrew.** DuoUpdater consulta en Homebrew los casks oficiales y de terceros, incluidos los marcados con `auto_updates`. Si Homebrew no tiene una versión más reciente, también puede consultar otras fuentes. Puedes elegir esta opción para cada app.
- **Apps gestionadas.** Setapp, TestFlight y JetBrains Toolbox suelen encargarse de sus propias actualizaciones. Para las versiones beta y candidatas al lanzamiento de Xcode, DuoUpdater sigue el canal de la versión instalada.
- **Descargas directas.** DuoUpdater consulta fuentes como Sparkle, MyGo, GitHub Releases, los sitios web de los desarrolladores y los manifiestos de actualización de Electron. Algunas fuentes indican la versión disponible sin ofrecer instalación directa.

## Cómo se instala una actualización

Para las descargas directas compatibles, la opción predeterminada es **Reemplazar siempre**, incluso si la app tiene su propio sistema de actualización. Para que una app abierta se encargue de actualizarse, elige **Ajustes → General → Apps que se actualizan solas → Aplazar mientras se ejecuta**. Algunas actualizaciones requieren el sistema de actualización de la propia app.

Las descargas completas de la App Store requieren el asistente en segundo plano. Si falta la autorización, activa el asistente y vuelve a intentarlo. Algunas apps se abren en la App Store. Si la región de la app difiere de la de tu cuenta, DuoUpdater necesita permiso de Accesibilidad para usar la lista de actualizaciones de la App Store.

Homebrew suele actualizar las apps instaladas mediante un cask. Los paquetes compatibles pueden instalarse con el asistente o abrirse en el Instalador de macOS.

## Herramientas y equipos remotos

El panel de herramientas agrupa los paquetes de Homebrew y otras herramientas de línea de comandos según cómo se instalaron. En **Ajustes → Equipos remotos**, añade un equipo Linux para consultar las actualizaciones de APT o DNF5 mediante SSH. Estas consultas dejan intactos los paquetes del sistema.
