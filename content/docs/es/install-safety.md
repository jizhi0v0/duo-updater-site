<!-- title: Seguridad al instalar | summary: Qué se verifica, cuándo puede cerrarse una app y cómo guardar una copia para volver a la versión anterior. | order: 2 -->

## Guarda una copia antes de actualizar

**Las copias de seguridad están desactivadas de forma predeterminada para los nuevos usuarios.** Actívalas en **Ajustes → Copias de seguridad** antes de actualizar. Algunas actualizaciones también ofrecen la opción de hacer una copia solo esa vez. La copia de seguridad incluye únicamente la app. Tus documentos, ajustes y bases de datos necesitan sus propias copias de seguridad.

Consulta las copias guardadas en la app o con `duo backups`.

Si no haces una copia normal, las actualizaciones del App Store y Homebrew intentan crear una copia temporal para recuperar la app en caso de interrupción. Se elimina al completarse la actualización. La protección está activada por defecto. Pasa el puntero sobre el progreso de la copia para ver el tipo de copia. Para omitir las copias temporales, desactiva **Ajustes → Copias de seguridad → Protección de la instalación**.

## Qué comprueba DuoUpdater

DuoUpdater vuelve a comprobar la actualización antes de instalarla. Al sustituir la app directamente, verifica su identidad. Si puede determinar la arquitectura del ejecutable principal, comprueba si este Mac es compatible con ella.

- **Firmas de desarrollador.** DuoUpdater suele comprobar la firma del código, el identificador firmado de la app y el equipo de desarrollo. Un cambio de equipo requiere una verificación específica de la transferencia.
- **Claves de actualización y valores hash.** Algunas apps usan una clave de actualización de confianza, como una clave EdDSA de Sparkle. Para algunas apps sin firma de desarrollador, puedes permitir las actualizaciones con un clic. Para ello, el hash SHA-256 del archivo debe coincidir con el publicado por GitHub. La coincidencia confirma la integridad del archivo, pero no demuestra quién lo ha creado.
- **Paquetes de instalación.** DuoUpdater comprueba la firma del paquete PKG y el destino de la instalación. No comprueba la arquitectura de procesador de los ejecutables del paquete.

Si una actualización puede requerir una licencia nueva, DuoUpdater puede pedirte confirmación. Esto depende de la información del canal de actualizaciones y del sistema de numeración de versiones de la app.

## Cuándo se cierran las apps

Tras una actualización manual, DuoUpdater pide por defecto a la app en ejecución que se cierre y vuelve a abrirla. Nunca fuerza su cierre. Puedes desactivar la reapertura automática en **Ajustes → General** y volver a abrir la app tú mismo más tarde.

Las **actualizaciones automáticas** están desactivadas de forma predeterminada. Cuando las activas, normalmente esperan a que se cierre la app. Si además permites que una app concreta se actualice mientras está abierta, DuoUpdater puede descargar y verificar la actualización, pedirle a la app que se cierre **antes** de reemplazarla y volver a abrirla después. Esto puede ocurrir mientras trabajas. Si la app rechaza la solicitud de cierre, la actualización queda en espera.
