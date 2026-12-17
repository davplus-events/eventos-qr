# Servidor propio y dominio

La web es estática; PostgreSQL, Auth y funciones se ejecutan en vuestro proyecto Supabase. El servidor del colaborador no necesita alojar otra base de datos ni ejecutar Node de forma permanente para servir la web. El ejemplo de worker systemd sí utiliza Node para invocar periódicamente la función remota.

## Backend

Crear proyecto de staging en Supabase bajo control de DAV+. Desde la copia del repositorio:

```sh
npx supabase login
npx supabase link --project-ref TU_PROJECT_REF
npx supabase db push --remote --dry-run
npx supabase db push --remote
npx supabase functions deploy api mail-worker resend-webhook
```

Son operaciones remotas: verificar proyecto y credenciales antes de ejecutarlas. No usar `--prune`, `--no-verify-jwt` global ni reset remoto. El archivo de configuración mantiene JWT activo para api y desactivado solo para worker y webhook, que verifican respectivamente un secreto servidor y una firma.

Configurar los secretos del backend y Auth/SMTP como indica CONFIGURACION.md. Crear el propietario inicial mediante el script protegido. Repetir el proceso en un proyecto de producción separado tras aceptar staging.

## Compilación estática

Configurar `.env.live.local` con los valores públicos del proyecto y privacidad:

```sh
npm ci
npm run build:live
```

Publicar únicamente `dist/`. No subir .env, node_modules, .git ni claves. Configurar fallback SPA hacia index.html y HTTPS. El modo demo se compila aparte con `npm run build:demo`; su código DAV-DEMO no es autenticación real.

## Nginx

`deploy/nginx.conf.template` contiene headers para el modo conectado: permite cámara propia y conexiones únicamente al proyecto Supabase configurado. No copiar los headers de la demo Vercel, que bloquean cámara y red.

```sh
VITE_SUPABASE_URL=https://TU_PROJECT_REF.supabase.co node scripts/render-nginx.mjs /tmp/davplus-nginx.conf
```

Adaptar root, puerto y proxy HTTPS al servidor. El ejemplo sirve estáticos en 8080 y requiere terminación TLS delante. El administrador debe integrar el dominio sin sustituir la configuración de otras webs alojadas.

## Docker opcional

Definir las tres variables públicas de compilación en un archivo de despliegue protegido y ejecutar:

```sh
docker compose --env-file .env.deploy.local build
docker compose --env-file .env.deploy.local up -d
```

El puerto se publica solo en 127.0.0.1:8080; el proxy HTTPS del servidor debe apuntar ahí. El contenedor final no contiene herramientas de desarrollo ni credenciales de servidor. Dockerfile/Compose se entregan como configuración de despliegue; verificar sus imágenes y ejecutar la prueba en el host destinatario antes de producción.

## Worker de correo en servidor Linux

Copiar el código a /opt/davplus, comprobar la ruta de Node y crear `/etc/davplus/worker.env` a partir de `deploy/worker.env.example`, con permisos 0600 para root. Copiar el service y timer a `/etc/systemd/system/`. Tras revisar remitente, dominio, campañas y destinatarios:

```sh
sudo systemctl daemon-reload
sudo systemctl start davplus-mail-worker.service
sudo journalctl -u davplus-mail-worker.service
sudo systemctl enable --now davplus-mail-worker.timer
```

El servicio usa usuario dinámico, no acepta tráfico entrante y procesa hasta 10 mensajes por invocación. Solo activarlo cuando se pretenda enviar correo real. Para pausarlo: `sudo systemctl stop davplus-mail-worker.timer` y comprobar que no haya una ejecución en curso. La cola puede seguir recibiendo mensajes aunque el procesador esté pausado.

## Actualizaciones

Realizar copias, probar nuevas migraciones en staging, aplicar cambios compatibles y publicar después la nueva compilación. No hay despliegue automático al hacer push. Para retroceder la web se puede restaurar una compilación anterior; una base de datos no se revierte borrando migraciones ya aplicadas. Ver BACKUPS.md.
