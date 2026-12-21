# Entrega de DAV+ Events al desarrollador

## Objetivo

Alojar la web en vuestro servidor y dominio con HTTPS, usando Supabase para PostgreSQL, autenticación y funciones del servidor, y Resend para correo. Vercel no es necesario para ese despliegue. Primero preparar staging; producción requiere la autorización de DAV+.

## Primera revisión: demo

```sh
git clone https://github.com/davplus-events/eventos-qr.git
cd eventos-qr
npm ci
npm run dev
```

Usar Node 22.12–24. La demo usa `DAV-DEMO`, datos ficticios y no necesita cuentas. Para crear una demo estática: `npm run build:demo` y servir `dist/`. La demo publicada anteriormente puede estar desactualizada respecto a este código.

## Después: modo conectado

1. Leer [ESTADO](docs/ESTADO.md). La demo y el modo conectado tienen pantallas diferentes: cambiar una variable no conecta todos los módulos visuales. Conservar la imagen DAV+ al completar los módulos que se acuerden con la propietaria.
2. Seguir [INSTALACION](docs/INSTALACION.md) y ejecutar las pruebas locales. Con Docker, `npm run db:start` y `npm run test:stack` comprueban la integración real local sin enviar correos.
3. Solicitar a DAV+ un proyecto Supabase de staging, acceso a Resend, dominio/DNS y correo del propietario inicial. Crear las cuentas bajo control de DAV+, no bajo una cuenta personal sin acceso de la propietaria.
4. Aplicar las migraciones, desplegar funciones, configurar Auth/SMTP y secretos y asignar el primer propietario. Ver [CONFIGURACION](docs/CONFIGURACION.md) y [DESPLIEGUE](docs/DESPLIEGUE.md).
5. Configurar `.env.live.local` con valores públicos y ejecutar `npm run build:live`. Publicar solo `dist/`, con HTTPS, fallback SPA y permisos de cámara. El servidor no necesita una segunda base de datos.
6. Verificar los correos con buzones de prueba antes de activar el procesador. Las claves de Resend, servicio Supabase y firma de credenciales solo se configuran en servidor/funciones; nunca en `VITE_*`.
7. Completar [PRUEBAS](docs/PRUEBAS.md): dos móviles, última plaza, cuatro movimientos, pulseras impresas, sustitución y copias. Solicitar autorización antes de abrir producción.

## Qué está incluido y qué falta

El núcleo conectado incluye inscripciones, QR, pulseras, cuatro fichajes, aforos, asistencia/CSV, personal/tareas y correo pre/post. Networking, galería, materiales y personalización avanzada siguen siendo ejemplos de la demo; no deben presentarse como operativos. Los detalles están en [ESTADO](docs/ESTADO.md).

El repositorio no incluye claves privadas, proyectos Supabase/Resend configurados, una base de datos de asistentes ni permisos sobre vuestro servidor. Las pruebas automáticas no sustituyen la prueba física de cámara, impresión y entrega de correo.

## Entrega de vuelta a DAV+

Documentar dominio de staging, proyecto Supabase, versión instalada, resultados de pruebas, accesos bajo control de DAV+, copias/restauración y procedimiento para pausar correos. No compartir contraseñas en issues ni subir exportaciones o pulseras al repositorio.

El repositorio público se puede clonar sin cuenta. Para subir cambios directamente hace falta permiso Write; también se puede proponer un pull request desde una copia propia. La consulta pública no concede una licencia de reutilización de la marca.
