# Preparación de la demo compartible

## Estado

Publicada el 14 de diciembre de 2026 tras autorización explícita del usuario. URL pública: https://davplus-eventos-demo.vercel.app. Proyecto independiente davplus-eventos-demo del equipo mi aula (mi-aula4). No se han modificado los proyectos existentes.

## Artefacto

`npm run demo:package` compila y copia exclusivamente `dist` a `.demo-release/site`, con configuración de Vercel y robots.txt. El paquete no contiene node_modules, código fuente, documentación privada, .env ni credenciales. `.demo-release/davplus-demo-web.zip` contiene la versión estática preparada; necesita un alojamiento HTTP, no basta con abrir index.html desde el ZIP.

Los logotipos, fuentes, estilos y JavaScript se sirven desde el propio sitio. CSP bloquea conexiones de aplicación a servicios externos en esta demo. Las imágenes locales de usuario y QR se muestran mediante data/blob. Formularios solo actúan en memoria. No hay bases de datos, funciones de servidor, correo, analítica de terceros ni autenticación real.

## Publicación realizada

Crear un proyecto independiente `davplus-eventos-demo` en el equipo de Vercel `mi aula` (scope `mi-aula4`). Publicar únicamente `.demo-release/site`. El enlace de la demo debe poder abrirse sin una cuenta de Vercel; no modificar proyectos existentes, dominios propios, davplus.click, Supabase ni Resend. No promover este frontend a aplicación operativa.

El proyecto independiente de demostración puede requerir un despliegue de producción dentro de ese proyecto para ofrecer una URL pública sin la protección por defecto de previews. Eso no es producción de la plataforma definitiva, pero sigue siendo publicación externa y requiere autorización explícita previa.

Tras publicar, comprobar desde navegador sin sesión de Vercel: estado HTTP, ausencia de bloqueo por login, pantalla inicial, recorrido de participantes, código público DAV-DEMO, QR de ejemplo, tareas/estadísticas y descargas. Revisar encabezados y compartir solo la URL verificada. Si aparece cualquier coste, no aceptar pagos o mejoras de plan sin autorización.

## Contenido compartido

Cualquier persona con la URL podrá explorar ambos recorridos utilizando el código de demostración visible. No introducir datos reales. Los cambios se guardan en memoria en cada navegador y se pierden al recargar; no se comparten entre diferentes personas. Noindex reduce indexación, pero no es protección de acceso.

## Comprobaciones previas realizadas

- Compilación y 12 pruebas unitarias correctas.
- Revisión del paquete para excluir archivos de desarrollo y patrones conocidos de claves privadas (no constituye una certificación exhaustiva).
- Prueba del paquete compilado con los encabezados de seguridad propuestos en servidor local, en 320, 390, 768, 1024 y 1440 px: estadísticas, asistencia/CSV, asignaciones y tareas, historial local, ICS, materiales y alta de participante sincronizada con el panel en el mismo navegador.

Referencias: https://vercel.com/docs/cli/deploy y https://vercel.com/docs/project-configuration/vercel-json.


## Resultado de publicación

Vercel informó estado READY para `dpl_5nC3BqBhxgj1LdmDH49ExhPY1nA4` y asignó el alias público https://davplus-eventos-demo.vercel.app. Comprobación HTTP sin credenciales: 200, con CSP y encabezados de demo. Compartir el alias público, no la URL de inspección de Vercel ni la URL individual del despliegue (puede estar protegida).

El proyecto no está conectado a un repositorio: editar los archivos locales no actualiza la web automáticamente. Para una versión nueva hay que compilar el paquete y desplegar expresamente al mismo proyecto. Cualquier publicación posterior se hará conforme al alcance autorizado en la conversación.
