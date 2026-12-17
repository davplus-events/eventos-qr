# Variables y cuentas

## Navegador / compilación

| Variable | Contenido |
| --- | --- |
| VITE_APP_MODE | demo o live; demo es predeterminado |
| VITE_SUPABASE_URL | URL pública del proyecto Supabase |
| VITE_SUPABASE_PUBLISHABLE_KEY | Clave publicable; legacy anon solo por compatibilidad |
| VITE_PRIVACY_URL | URL HTTPS de información de privacidad de DAV+ |

`npm run build:live` rechaza claves secretas conocidas, JWT service_role y configuración incompleta. `VITE_*` se incorpora al navegador. No es un almacén de secretos. Cambiar estos valores exige volver a compilar.

## Funciones Supabase

| Variable | Contenido |
| --- | --- |
| APP_ORIGINS | Orígenes exactos separados por coma, sin ruta ni barra final |
| APP_URL | URL HTTPS del frontend, para enlaces del correo |
| CREDENTIAL_HMAC_KEY | Secreto aleatorio de al menos 32 caracteres, estable y respaldado |
| MAIL_WORKER_SECRET | Secreto distinto para invocar el worker |
| RESEND_API_KEY | Clave privada de envío de Resend |
| EMAIL_FROM | Remitente permitido del dominio verificado |
| RESEND_WEBHOOK_SECRET | Secreto de firma del webhook |

SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY se proporcionan en el runtime Supabase. Se admite SUPABASE_SECRET_KEY donde esté disponible. No guardar estas claves en el código ni compartir una clave de servicio con la aplicación web.

En local se usa `supabase/functions/.env`. En remoto, cargar un archivo secreto fuera del repositorio mediante el CLI o el panel. Revisar `npx supabase secrets set --help` si cambia la versión del CLI.

## Supabase Auth

Configurar Site URL y redirecciones exactas al dominio final. Mantener correos verificados y acceso anónimo desactivado. El alta de participantes por correo no les concede permisos de gestión. El personal acepta una invitación individual de 48 horas tras verificar su cuenta.

Configurar SMTP de Auth para uso real. El formulario admite enlace mágico; también admite OTP si la plantilla de correo incluye el código de Supabase. Probar el enlace de retorno en el dominio final. Los correos de Auth y los de inscripción/campaña son flujos distintos.

## Resend

Verificar un dominio remitente y completar sus registros DNS. EMAIL_FROM debe pertenecer a ese dominio. Configurar webhook hacia `/functions/v1/resend-webhook` para entregas, rebotes y quejas, con su secreto de firma. Una respuesta aceptada de la API no significa entrega al buzón.

El worker se activa mediante un programador externo (ejemplo systemd en deploy/). No incluir su secreto en frontend, URLs, query strings ni comandos que se copien a un repositorio. Antes de activar la programación, probar con destinatarios autorizados en staging.
