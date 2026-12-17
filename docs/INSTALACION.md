# Instalación local

## Requisitos

Node.js 22.12–24, npm y Git. `npm ci` instala las versiones fijadas, incluido Supabase CLI y Deno. PostgreSQL de pruebas se ejecuta mediante embedded-postgres 17 en un directorio temporal; solo se utiliza en desarrollo, nunca para alojar la base de producción.

```sh
npm ci
npm run dev
```

La demo abre en localhost y no necesita cuentas. `npm run test:db` prueba las migraciones con PostgreSQL real y roles Auth simulados, sin requerir Docker. Esta prueba no valida GoTrue, PostgREST ni el runtime Edge completo.

## Pila Supabase completa

Instalar y arrancar Docker Desktop o un runtime compatible. Comprobar que los puertos 54320–54324 estén libres. Este proyecto usa configuración JSONC del CLI 3.6.0; no mezclar sin revisión instrucciones de CLI 2 basadas en config.toml.

```sh
npm run db:start
npx supabase status
cp .env.live.example .env.live.local
cp supabase/functions/.env.example supabase/functions/.env
```

La consola mostrará la URL y las claves locales. Copiar solo URL y clave publicable/anon a `.env.live.local`. No copiar service_role al frontend. Generar secretos locales distintos con `openssl rand -hex 32` y ponerlos en CREDENTIAL_HMAC_KEY y MAIL_WORKER_SECRET del archivo de funciones. No versionar dichos archivos.

```sh
npm run functions:serve
```

En otra terminal:

```sh
npm run dev:live
```

El acceso por correo local llega al buzón SMTP de pruebas (normalmente http://127.0.0.1:54324). Las cuentas nuevas no tienen roles de personal. Iniciar sesión y verificar el correo antes de asignar el primer propietario.

`VITE_PRIVACY_URL` debe apuntar a la política real de staging o a una página de pruebas explícitamente identificada. No introducir datos reales en un entorno que aún no tenga información de privacidad válida.

## Primer propietario

Crear `.env.server.local` con SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, OWNER_EMAIL y ORGANIZATION_NAME. Usar la clave privilegiada **local** para pruebas. El propietario debe existir en Auth y tener correo verificado.

```sh
node --env-file=.env.server.local scripts/bootstrap-owner.mjs --apply
```

El script asigna propiedad a una organización de la aplicación; es independiente de la organización de GitHub. No crea usuarios ni envía invitaciones. Después, recargar la web para crear el primer evento.

## Prueba HTTP completa

Con la pila local iniciada y sus migraciones aplicadas:

```sh
npm run test:stack
```

Crea cuentas y datos ficticios en la pila local dedicada y sirve las funciones con secretos temporales. No envía correo a Resend ni admite URL de un proyecto remoto. No ejecutarla sobre una base de desarrollo compartida que contenga datos importantes.

`npx supabase db reset` borra y recrea **la base local**; utilizarlo únicamente si se pretende reiniciar sus datos. No ejecutar reset contra un proyecto remoto.
