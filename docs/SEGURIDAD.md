# Seguridad

## Límites de confianza

- El código DAV-DEMO solo existe en el modo demostración. Nunca concede permisos conectados.
- Las claves VITE_* son públicas. La service key de Supabase, el HMAC, el secreto de worker y las claves de Resend permanecen en servidor.
- Todas las tablas públicas de la aplicación tienen RLS y grants explícitos; el navegador solo tiene SELECT autorizado. Las RPC de escritura no son ejecutables por usuarios del navegador.
- La API valida JWT/correo verificado y usa el ID real de Auth. La base reconsulta roles actuales. Dar nombres de funciones como «coordinador» a una tarea no asigna permisos.
- api requiere JWT; mail-worker y resend-webhook tienen controles propios. No desplegar todas las funciones con JWT desactivado.

## Datos personales

Solicitar solo datos necesarios. Publicar aviso de privacidad y decidir responsable, finalidades y retención antes de abrir inscripciones. El repositorio no proporciona una política jurídica terminada. Los CSV requieren gestión del evento, no están disponibles para control de acceso. El directorio networking de la demo es ficticio; no hacer pública la tabla de inscripciones para imitarlo.

No registrar tokens QR, cuerpos de correo completos, claves ni listados de direcciones en logs. Los mensajes se envían individualmente. El correo operacional del evento no habilita campañas comerciales.

## QR y operación

Los QR no incluyen nombre ni email. Una copia de un código es una credencial portadora: el servidor evita estados duplicados, pero no verifica la identidad física de quien lo presenta. Si el evento exige identificación personal, hacerlo en acreditación. No mostrar un resultado autorizado hasta recibirlo del servidor; tras timeout reintentar con la misma referencia.

La cámara se solicita al pulsar el botón y se detiene tras una lectura o al salir de la vista. No se guardan fotografías ni vídeo. El lector requiere HTTPS o localhost. No hay modo offline: los fichajes necesitan consultar el estado central.

## Despliegue

Usar el header de modo conectado, no la CSP de demo. CORS permite orígenes exactos y no sustituye autenticación. Mantener HTTPS, CSP, Referrer-Policy y permisos mínimos de cámara. No poner todo el código fuente ni .env en el directorio web.

Revisar Auth/SMTP y límites, activar MFA de administradores cuando se configure la política de acceso, comprobar Security Advisor de Supabase y ejecutar pruebas de aislamiento por rol/evento. Las pruebas locales no sustituyen una revisión del entorno final ni una prueba de restauración.

## Correo e incidentes

Guardar y respaldar CREDENTIAL_HMAC_KEY antes de operar. Cambiarla sin migrar versiones/hashes rompe las acreditaciones. Pausar timer antes de revisar envíos inciertos, claves comprometidas o campañas erróneas. Webhooks requieren firma válida y reloj del servidor correcto. Una entrega con estado review necesita conciliación con el proveedor antes de autorizar otro envío.

Retirar acceso de personal en event_staff para revocar permisos operativos de inmediato; no confiar solo en que expire el JWT. Para un dispositivo perdido, revocar sesiones y revisar registros. Las operaciones de eliminación/anominización de usuarios y la política de retención requieren un procedimiento controlado: no borrar registros de auditoría directamente desde el navegador.
