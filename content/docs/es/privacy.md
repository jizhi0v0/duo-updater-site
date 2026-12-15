<!-- title: Privacidad | summary: Qué datos se quedan en tu Mac y quién recibe las solicitudes de actualización. | order: 4 -->

DuoUpdater no incluye ningún SDK de análisis ni envía telemetría. Consulta las actualizaciones directamente con los desarrolladores y con servicios como Apple, GitHub, Homebrew y xcodereleases.com. Una solicitud puede revelar qué app usas y en qué versión.

## Actualizaciones de DuoUpdater

`updates.duoupdater.app` ofrece las actualizaciones y las notas de cada versión. Solo las consultas de actualizaciones del propio DuoUpdater se usan para estimar a diario el número de instalaciones activas. Incluyen la versión de la app, sin datos de cuenta, identificadores de dispositivo ni listas de apps instaladas.

El [servicio de actualizaciones de código abierto](https://github.com/jizhi0v0/duo-updater/blob/main/workers/appcast/src/index.ts) usa tu dirección IP en memoria para seleccionar uno de los 65 536 grupos que cambian a diario. Conserva las estimaciones diarias por versión y descarta los grupos. No registra tu dirección IP. Cloudflare gestiona la conexión y conserva sus propios registros de solicitudes.

## Datos de apps y cuentas

- **TestFlight.** Si activas las comprobaciones y concedes Acceso total al disco, DuoUpdater lee las compilaciones disponibles y consulta los registros locales de cuentas para saber si has iniciado sesión en la App Store. Esa información se queda en tu Mac. Si hay una beta más reciente para iPhone o iPad, puede cargar en memoria los datos de cuenta y sesión de la caché de TestFlight y las cabeceras de solicitud correspondientes. Los envía únicamente a `testflight.apple.com` para comprobar la compatibilidad de esa compilación.
- **GitHub.** El token que guardes tiene prioridad. Si no has guardado ninguno y la opción de usar otras fuentes está activada en Ajustes, DuoUpdater prueba `GITHUB_TOKEN`, `GH_TOKEN` y `gh auth token`. Solo envía el token a `api.github.com`.
- **CleanShot X.** DuoUpdater envía la clave de activación únicamente a `legit.maketheweb.io` para comprobar el canal que corresponde a tu licencia. La excluye de los registros y de la caché HTTP en disco.
- **TablePlus.** DuoUpdater lee tu preferencia sobre las versiones beta. Si existe el archivo de licencia, consulta en una copia temporal de la caché local de la app la fecha que determina si tienes derecho a las actualizaciones. Estos datos se quedan en tu Mac.
- **Xcode.** Si inicias sesión para descargar Xcode, la página de inicio de sesión de Apple se abre dentro de DuoUpdater. Apple recibe directamente tu contraseña y el código de verificación. DuoUpdater guarda las cookies de sesión en el llavero y en su almacén de datos web para las solicitudes a Apple. Comprueba la sesión cada hora y puede intentar renovarla en segundo plano. En **Ajustes → Xcode** puedes desactivar la renovación en segundo plano o elegir **Cerrar sesión y borrar**.

DuoUpdater conserva el token de GitHub que has guardado y tu licencia de Alcove en el llavero local, sin sincronizarlos con iCloud. Si has configurado la licencia de Alcove, DuoUpdater la usa junto con los datos de activación para consultar el servicio de actualizaciones de Alcove. Las páginas de los proveedores que se muestran como notas de la versión usan un almacén temporal de datos web. Los iconos de Homebrew pueden proceder de los sitios web de los proyectos o de los avatares de organizaciones en GitHub. Al descargar un icono, puede quedar al descubierto qué herramienta tienes instalada.

Los fallos de instalación se registran en tu Mac. El periodo de conservación predeterminado es de 30 días. Puedes revisar el informe en **Ajustes → Diagnóstico** y decidir si quieres compartirlo.

## Equipos remotos

Si añades un equipo Linux, DuoUpdater usa SSH para comprobar los paquetes de APT o DNF5. Guarda en las preferencias locales el equipo, el puerto y, si la indicas, la ruta del archivo de identidad. La ruta indica a SSH dónde encontrar la clave. Puedes desactivar las comprobaciones en segundo plano para cada equipo. La app te pide permiso antes de copiar la CLI para Linux. Las comprobaciones de paquetes no instalan ni actualizan paquetes del sistema.

## Este sitio web

[Vercel Web Analytics](https://vercel.com/docs/analytics/privacy-policy) mide las visitas con datos como la URL, la página de procedencia, la ubicación aproximada, el navegador y el dispositivo. Descarta el identificador del visitante después de 24 horas.

[Vercel Speed Insights](https://vercel.com/docs/speed-insights/privacy-policy) mide el rendimiento de las páginas y recoge datos como la URL, el elemento de la página afectado, el dispositivo, el tipo de conexión y el país. Ninguno de los dos scripts necesita cookies de terceros. El sitio funciona aunque bloquees ambos.
