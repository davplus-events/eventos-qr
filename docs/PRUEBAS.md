# Pruebas y aceptación

## Automatizadas

```sh
npm run typecheck
npm test
npm run test:db
npm run check:edge
npx playwright install chromium
npm run test:e2e
npm run build:demo
```

Para build conectado, configurar variables públicas y `npm run build:live`. En Mac se puede usar Chrome instalado mediante PLAYWRIGHT_CHROME_PATH, sin modificar la configuración del proyecto para otras personas.

- Unitarias: utilidades, CSV, cuatro etapas locales, segmentos, plantillas, calendario, HMAC, límites de cuerpo/CORS y firmas de webhook.
- SQL: PostgreSQL 17 real en directorio temporal; crea stubs mínimos de auth.users/auth.uid y roles para probar migraciones, RLS/grants, cupo concurrente, aforo físico independiente, reintentos, cuatro etapas, pulseras, outbox y exclusión de turnos entre eventos. No equivale al stack completo.
- Navegador: demo completa en móvil/escritorio y catálogo/login del modo conectado con transporte simulado. No demuestra por sí solo autenticación real del servidor.
- `npm run test:stack`: API HTTP contra la pila local Supabase con Auth real, invitación, JWT, cuatro fichajes y cola. Requiere Docker; no admite proyecto remoto y no llama a Resend.

GitHub Actions ejecuta estas capas en jobs separados y compila ambos modos con valores de prueba. No tiene secretos de producción ni despliegue automático. Consultar el resultado del commit que se vaya a instalar, no el de una versión anterior.

## Comprobaciones antes de un evento real

1. Staging con proyecto/credenciales distintos de producción; cuentas separadas de participante, acceso, acreditación y manager.
2. Inscripción de última plaza desde dos dispositivos y recuperación de acreditación con la cuenta propietaria.
3. Prueba de cuatro movimientos con dos móviles; no saltar etapas ni duplicarlas al repetir una lectura o perder la respuesta.
4. Aforo físico lleno y vuelta del descanso; QR anulado, de otro evento y digital después de vincular pulsera.
5. Pérdida y sustitución de pulsera conservando etapa, y pruebas de impresión con muestras reales.
6. Cámara en iOS Safari y Android Chrome, permisos denegados, poca luz, HTTPS y mala conexión. No asumir que una prueba con vídeo simulado cubre el dispositivo físico.
7. Correos a buzones de prueba autorizados: confirmación con adjunto, campañas, fecha, personalización, deduplicación, aceptación/entrega y webhook de rebote.
8. Pausar worker, simular un fallo y comprobar reintentos/leases y estado de revisión fuera de ventana.
9. Personal: aceptación única/caducidad de invitación, retiro de acceso con JWT aún activo y turnos simultáneos en dos eventos.
10. Restauración aislada de una copia y revisión de privacidad/retención antes de abrir producción.

## Registro local de la entrega

Las comprobaciones de código, PostgreSQL, Deno y navegador se han ejecutado en el entorno de preparación. Docker/Compose y la pila Supabase completa no están disponibles en ese ordenador; el job supabase-stack de CI debe demostrar esa capa. La entrega requiere todavía pruebas físicas y configuración de servicios reales. No se han enviado correos a destinatarios reales.
