<!-- title: Permisos | summary: Qué permisos de macOS necesitas según las funciones que uses. | order: 3 -->

Puedes consultar tus apps y comprobar la mayoría de las versiones sin conceder permisos adicionales. Consulta el estado de los permisos en **Ajustes → Diagnóstico**.

## Acceso total al disco

Concede este permiso en **Ajustes del Sistema → Privacidad y seguridad → Acceso total al disco** si necesitas las siguientes comprobaciones.

- **TestFlight.** En **Ajustes → General**, elige cuándo buscar versiones beta. Si desactivas la búsqueda, DuoUpdater omite la comprobación. Si la activas sin conceder acceso, no podrá leer las compilaciones disponibles. Las compilaciones incompatibles tienen un aviso aparte. Para mantener los resultados al día, DuoUpdater puede abrir TestFlight en segundo plano.
- **Clash Mi, CotEditor y Open Screen Sharing.** Este permiso permite a DuoUpdater leer el canal de actualización guardado. Sin él, las comprobaciones suelen seguir el canal de versiones estables. DuoUpdater aún puede reconocer una versión preliminar de CotEditor por su número de versión.

## Instalación de apps

- **Gestión de apps** permite a DuoUpdater reemplazar apps instaladas fuera de la App Store. Si macOS bloquea el reemplazo, concede el permiso en Privacidad y seguridad y vuelve a intentarlo.
- **Asistente en segundo plano.** Autorízalo en **Ajustes del Sistema → General → Ítems de inicio y extensiones** para realizar descargas completas de la App Store. También puede instalar archivos PKG compatibles. Sin esta autorización, es posible que el paquete se abra en el Instalador.
- **Accesibilidad** permite a DuoUpdater usar la lista de actualizaciones de la App Store para las apps con restricciones regionales y cerrar las ventanas del Instalador. Las descargas completas habituales no requieren este permiso. El método incremental experimental también lo usa y está oculto de forma predeterminada.

DuoUpdater puede cerrar y volver a abrir apps sin permiso de Automatización. Homebrew puede pedirte por separado permiso para controlar una app cuando un cask solicita que se cierre.

## Notificaciones

Las notificaciones son opcionales. Pueden avisarte de actualizaciones, informarte de los resultados y pedirte que cierres o vuelvas a abrir una app. Si quieres ver el recuento en el icono del Dock, activa los globos en los ajustes de notificaciones de macOS.
