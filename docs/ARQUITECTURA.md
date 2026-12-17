# Arquitectura actual

React/Vite sirve el frontend en modo demo o conectado. El conectado usa el SDK público para Auth y lecturas sujetas a RLS. Las mutaciones operativas pasan por la Edge Function api, que valida el JWT con Auth y toma el actor del usuario verificado. Nunca toma permisos de user_metadata ni un actor enviado por el navegador.

Las RPC app_* se exponen solo a service_role, con EXECUTE revocado a anon/authenticated/PUBLIC. Revalidan permisos del actor contra membresías actuales y, en operaciones críticas, bloquean primero la fila del evento y después la inscripción. El esquema private no está expuesto en la Data API y almacena hashes, invitaciones, referencias idempotentes, límites y outbox.

## Datos

- organizations / organization_members: propiedad de la organización de la aplicación.
- events / event_staff / ticket_types: evento, roles y cupos.
- registrations: una inscripción por usuario y email normalizado en el evento; etapa y cuatro timestamps.
- private.credentials / wristbands: hashes únicos y estado de acceso. Una pulsera activa por inscripción.
- access_logs / audit_logs: movimientos y cambios administrativos.
- mail_campaigns / private.email_outbox / webhook_receipts: campañas versionadas por operación, entregas y deduplicación de webhook.
- staff_assignments / event_tasks: puestos, turnos y tareas. Restricción de exclusión por usuario y rango [inicio,final) impide turnos solapados entre eventos.

## Inscripción y credencial

El correo procede de Auth, ya verificado. El nombre lo aporta el usuario. En una transacción se comprueban apertura, unicidad y cupos, se inserta inscripción/credencial y se añade confirmación a outbox. El frontend no incrementa contadores ni emite un token de producción por su cuenta.

El QR usa DAV1:D: seguido de un HMAC de inscripción/versión con clave privada de servidor. La DB guarda su hash, no el token original ni la clave. Puede reconstruirse para la persona propietaria y para el correo de confirmación. Las pulseras DAV1:W: usan 256 bits aleatorios; se entregan una vez y solo se guarda el hash.

## Cuatro fichajes

Etapas 0–4: pendiente → dentro antes de descanso → fuera por descanso → dentro tras descanso → salida final. Un request_id y hash de payload permiten reintentar sin duplicar movimientos. Los pasos se verifican bajo lock del evento y de la inscripción, junto con el aforo físico independiente del cupo de inscripciones. Denegaciones se registran sin consumir etapa.

Vincular invalida el QR digital para acceso. Sustituir bloquea los códigos anteriores conservando la etapa. Anular una inscripción libera su plaza y presencia si estaba dentro, manteniendo el historial. No hay reinicio ordinario después de salida final.

## Correo

La confirmación se añade a la misma transacción de inscripción. Las campañas requieren manager/owner, preview/confirmación en interfaz y una referencia idempotente para reintentos. Cada entrega tiene clave lógica única. El worker reclama con SKIP LOCKED y lease, revalida elegibilidad y usa Idempotency-Key estable en Resend. Fuera de una ventana conservadora de 23 horas, una entrega incierta pasa a revisión en lugar de reintentarse ciegamente. Aceptación API y entrega son estados distintos; el webhook verifica firma del cuerpo bruto y deduplica receipt.

El worker nunca se invoca desde el navegador con su secreto. Un programador del servidor lo llama mediante autorización de servidor. No hay cron ni envío real activado en esta entrega.
