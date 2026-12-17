> Documento histórico del prototipo. Para el estado actual ver ../ESTADO.md y ../../README.md.

# Seguridad y operación

## Estado actual

No introducir datos personales reales. La demostración no tiene autenticación, RLS ni servidor y no autoriza accesos. Los permisos de interfaz probados son una utilidad, no una barrera de seguridad. No conectar esta interfaz directamente a una base de producción.

## Requisitos para fases siguientes

- Separar entornos y credenciales. `.env*`, dependencias y dist están excluidos de Git. `VITE_*` se incluye en el navegador: solo URL y clave publicable. Service role, claves secretas de Supabase, clave Resend y cifrado de tokens viven en servidor.
- Activar RLS por defecto sin acceso, aplicar aislamiento organización/evento y revisar permisos de funciones SQL. Probar todos los roles con JWT reales y anónimos.
- Desactivar registro libre de personal, asignar roles en servidor y recomendar MFA a administradores; verificar nivel de autenticación para operaciones sensibles. Revocar sesiones ante pérdida de dispositivos o salida del equipo.
- Validar todos los campos en servidor; no renderizar HTML arbitrario de la descripción del evento. Limitar solicitudes públicas y búsquedas para evitar abuso y enumeración. CSV protegido contra interpretación como fórmula.
- QR sin información personal, tokens aleatorios con alta entropía, almacenamiento hash y recuperación cifrada donde sea necesaria. No registrar enlaces de acreditación, imágenes QR ni secretos en logs o herramientas de soporte.
- Acceso siempre online, transaccional e idempotente. Nunca incrementar ocupación solo en React. No aceptar una captura del resultado verde como comprobante de acceso actual.
- Escáner solicitará cámara solo al activarlo y detendrá el stream al salir. No necesita guardar vídeos ni fotografías.
- Definir finalidad, datos mínimos, responsables, aviso de privacidad versionado y plazo de conservación antes de abrir inscripciones. Consentimiento comercial separado. Atención a acceso, rectificación y eliminación con personal autorizado; revisar obligaciones aplicables con la persona responsable de privacidad.
- Las exportaciones CSV y lotes de pulseras tienen acceso restringido; no crear buckets públicos. Descargas temporales y auditoría de quién exporta. Evitar almacenar listados en dispositivos compartidos.
- Configurar HTTPS, CSP, Referrer-Policy, frame-ancestors y Permissions-Policy después de fijar los dominios reales. No cargar fuentes/analítica de terceros en páginas privadas de acreditación; la aplicación sirve la fuente Inter localmente mediante paquetes @fontsource, sin solicitudes a Google Fonts.
- Backups, restauración probada, rotación de secretos, alertas de outbox fallida y denegaciones anómalas. Contadores conciliables con estados y auditoría. Programar retención de datos y de copias con alcance documentado.

## Antes de producción

Todos los criterios de aceptación de las fases 2–5 deben pasar. Revisar dependencias y hallazgos del Security Advisor de Supabase, asegurar que no hay tablas privadas legibles anónimamente y comprobar que el bundle no contiene secretos. Probar recuperación de correo, incidencias en puerta y pulsera perdida con usuarios de prueba. Registrar versión desplegada y plan de rollback compatible con las migraciones.

## Incidencias previstas

Pulsera perdida: verificar identidad, sustituir mediante operación autorizada que bloquee la anterior y conserve el estado de presencia. QR duplicado: no forzar acceso; consultar estado y responsable. Pérdida de conexión: pausar validaciones, mostrar estado sin confirmar y recuperar mediante request_id. Fuga de secretos: revocar/rotar claves afectadas y revisar auditoría y sesiones. Ninguno de estos procedimientos está implementado aún.


## Recursos de identidad

El editor local no acepta SVG, HTML, CSS libre ni URLs remotas. Limita la selección a imágenes PNG/JPEG/WebP de 2 MB y comprueba su decodificación. Estas comprobaciones de navegador sirven a la demostración y no sustituyen controles en servidor. La fase de persistencia requerirá validación y recodificación de archivos, políticas Storage/RLS y aislamiento de recursos por evento. El tema no podrá modificar estados de validación ni legibilidad del QR.


## Entrada por perfiles y vista participante

El código DAV-DEMO es público y solo controla navegación local; no protege el panel. No conectarlo a datos reales como si fuera autenticación. La versión real debe comprobar Supabase Auth, roles y aceptación de invitación en servidor. Los QR del recorrido participante llevan el prefijo DAVPLUS-DEMO:NO-VALIDO y nunca deben admitirse como credenciales. La inscripción local no aplica garantías de aforo ni deduplicación del servidor.

Networking de muestra utiliza perfiles ficticios, activación voluntaria local y no comparte información. En producción, el aislamiento debe aplicarse por evento y usuario con RLS, sin publicar correo o teléfono. La galería necesita permisos de imagen, moderación y políticas de Storage antes de habilitar cargas o publicaciones.


## Analítica y coordinación de personal

Las asignaciones de puestos y tareas de la demostración no crean cuentas ni permisos. Las estadísticas y listados contienen solo datos ficticios. El control de conflictos en navegador no sustituye una restricción de rangos del servidor. Antes de usar datos reales se deben probar aislamiento por evento, acceso de cada rol, protección de CSV y auditoría con actor autenticado. No exponer estadísticas con datos identificables al recorrido de participantes.

La preferencia de recordatorios no solicita permisos del navegador ni programa notificaciones. Las preguntas locales no se envían ni publican; moderación y materiales privados requieren controles de servidor.


## Ampliación: descansos y correo pre/post

El control de cuatro fichajes actual es una simulación local, no una operación de servidor. La emisión y lectura de QR reales permanecen pendientes. La vuelta de descanso comprobará aforo y estado de credencial en la misma transacción; no debe confiar en la etapa ni hora propuestas por el cliente. La salida final bloquea nuevas entradas ordinarias. Correcciones requieren rol autorizado, motivo y auditoría sin fabricar fichajes.

Los lotes de correo preparados no envían ni programan nada. La versión real necesitará Resend en servidor, autorización por evento, fecha UTC, deduplicación, confirmación concreta del envío, revisión de elegibilidad, webhooks verificados y reintentos idempotentes. La demo pública con DAV-DEMO no es un entorno adecuado para habilitar correo real.
