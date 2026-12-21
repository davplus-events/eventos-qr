# DAV+ · Eventos y acreditaciones QR

Repositorio de entrega de la plataforma, bajo la organización **davplus-events**. React, TypeScript y Vite para la web; Supabase para Auth/PostgreSQL/API y Resend para correo. La web puede alojarse en un servidor propio: no depende de Vercel.

## Empezar

Node.js 22.12 o posterior, hasta Node 24, y npm. Desde una copia limpia:

```sh
git clone https://github.com/davplus-events/eventos-qr.git
cd eventos-qr
npm ci
npm run dev
```

Sin variables se abre **la demostración**, con datos ficticios en memoria y código de navegación `DAV-DEMO`. No autentica personal ni envía correo. Las fotos reales no se incluyen. La demo pública anterior está en https://davplus-eventos-demo.vercel.app y puede ir por detrás del código del repositorio.

## Dos modos de ejecución

| Modo | Uso | Datos y credenciales |
| --- | --- | --- |
| Demo, predeterminado | Revisar interfaz y flujos sin servicios | Datos ficticios, memoria del navegador; `DAV-DEMO` solo navega |
| Conectado (`VITE_APP_MODE=live`) | Trabajar con Supabase propio | Supabase Auth, roles por evento, base de datos y funciones; **no admite DAV-DEMO** |

El modo conectado implementa el núcleo: eventos, entradas gratuitas, inscripción con correo verificado, credencial QR por persona/evento, pulseras físicas, cuatro fichajes, asistencia/CSV, invitaciones de personal, puestos y tareas, campañas pre/post, cola de correo y webhook firmado. Su instalación exige configurar servicios externos y verificar el funcionamiento en staging. No se han creado proyectos Supabase ni enviado correos reales durante esta entrega.

**La demo visual tiene módulos adicionales que aún no están persistidos en el modo conectado.** No confundir las vistas de networking, galería, ponentes y materiales de ejemplo con funcionalidades de producción. El alcance y las limitaciones están en [Estado de entrega](docs/ESTADO.md).

## Para quien recibe el repositorio

**Empieza por [EMPEZAR_AQUI.md](EMPEZAR_AQUI.md)**: resume qué instalar, qué accesos hacen falta y qué partes siguen siendo demo.

1. Leer [Entrega y responsabilidades](docs/ENTREGA.md).
2. Seguir [Instalación local](docs/INSTALACION.md) para arrancar Supabase y probar el modo conectado.
3. Configurar [variables y servicios](docs/CONFIGURACION.md).
4. Desplegar siguiendo [Servidor propio y dominio](docs/DESPLIEGUE.md).
5. Completar las [pruebas y aceptación](docs/PRUEBAS.md) antes de usar datos reales.

También: [Seguridad](docs/SEGURIDAD.md), [Arquitectura](docs/ARQUITECTURA.md), [Uso operativo](docs/OPERACION_ADMIN.md), [copias y recuperación](docs/BACKUPS.md) y [colaboración](CONTRIBUTING.md).

## Comandos

```sh
npm run typecheck        # TypeScript de frontend
npm test                 # Utilidades y controles compartidos de servidor
npm run test:db          # PostgreSQL 17 real y aislado; sin Docker
npm run check:edge       # Tipado de las tres funciones Deno
npx playwright install chromium
npm run test:e2e         # Navegador: demo y transporte simulado del modo conectado
npm run build:demo       # Web estática de demostración
npm run build:live       # Requiere variables públicas de Supabase y privacidad
```

Para desarrollar con la pila Supabase completa se necesita Docker o Podman. Ver [Instalación](docs/INSTALACION.md). El repositorio incluye GitHub Actions; sus comprobaciones no despliegan ni usan secretos de producción.

## Estructura

```text
src/                     Interfaz y demostración
src/live/                Aplicación conectada y lector de cámara
supabase/migrations/     Esquema, RLS, RPCs atómicos y exclusión de turnos
supabase/functions/api/   API autenticada para usuarios y personal
supabase/functions/mail-worker/    Procesamiento servidor de la cola Resend
supabase/functions/resend-webhook/ Recepción verificada de entregas/rebotes
scripts/                 Compilación, primer propietario y paquetes de entrega
deploy/                  Nginx y servicio/timer de correo para servidor propio
tests/                   Navegador, PostgreSQL y pila local completa
```

Los secretos no van en Git ni en variables `VITE_*`. Conservar `CREDENTIAL_HMAC_KEY` en un almacén seguro: se usa para reconstruir las credenciales, mientras la base de datos solo guarda sus hashes. Los códigos de pulseras se entregan una sola vez al generar el lote.
