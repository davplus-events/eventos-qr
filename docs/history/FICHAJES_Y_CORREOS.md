> Documento histórico del prototipo. Para el estado actual ver ../ESTADO.md y ../../README.md.

# Cuatro fichajes y comunicaciones del evento

Actualización local preparada el 15 de diciembre de 2026. No publicada todavía en Vercel. No conecta cámara, QR reales, Supabase ni Resend.

## Recorrido de fichaje

1. Entrada: persona dentro del recinto.
2. Salida al descanso: fuera del recinto, sigue constando como asistente.
3. Vuelta del descanso: dentro otra vez, comprobando aforo disponible.
4. Salida final: recorrido completado, persona fuera.

En **Control de acceso**, seleccionar evento, participante y hora simulada. Solo se habilita el siguiente paso. No se pueden saltar pasos, fichar una inscripción anulada, retroceder la hora o continuar después de la salida final. Los turnos de esta demo están dentro de un mismo día. No se exige que todos hayan completado el recorrido para contar como asistentes: el primer fichaje ya indica asistencia, y cuatro fichajes es una métrica distinta.

Entrada y regreso suman presencia; salida a descanso y salida final la restan. Un descanso nunca se clasifica como ausencia. La revisión cerrada bloquea nuevos fichajes hasta reabrirla. En producción, casos como salida anticipada, olvido de fichaje o abandono durante el descanso necesitarán una corrección autorizada con motivo y auditoría; no se deben inventar fichajes intermedios para cerrar el registro.

Las cuatro horas aparecen en Asistentes, CSV y Registros. El estado actual y las estadísticas se actualizan desde el mismo listado. La muestra inicial contiene 3 personas dentro, una en descanso, tres con salida final, cuatro pendientes y una anulación: 11 inscripciones vigentes y 7 asistentes únicos.

## Prueba de correos

En **Correos del evento**, elegir evento y momento. Cada evento conserva borradores pre y post independientes en memoria.

- Antes del evento: destinatarios con inscripción vigente.
- Después del evento: inscripciones vigentes, asistentes únicos, ausentes con revisión cerrada o personas con los cuatro fichajes.
- Las inscripciones anuladas se excluyen y los correos se deduplican por dirección normalizada.
- Editar asunto y texto con {{nombre}}, {{evento}}, {{fecha}} y {{lugar}}. La vista previa se personaliza por persona y no interpreta HTML.
- La fecha prevista es opcional, futura y expresada con la zona de este dispositivo. Solo se anota; no crea una programación.
- **Preparar lote de ejemplo** guarda una instantánea del mensaje, segmento y destinatarios, marcada como No enviado. No llama a Resend ni a un calendario o automatización externa.
- Se puede descargar el mensaje personalizado como TXT.

Los avisos de participantes y el correo de confirmación con QR son flujos separados. Ningún correo sale de esta demo.

## Implementación real pendiente

### Fichajes

Extender attendance_state con etapa 0..4, estado de presencia y fechas UTC, y access_logs con tipo de fichaje. En una transacción: comprobar auth.uid() y permiso, evento/credencial activa, idempotencia (request_id + hash de payload), bloquear evento y estado de persona en orden fijo, validar etapa esperada, comprobar aforo en entrada/regreso, actualizar contador/etapa y registrar el movimiento. Reintentos idénticos devuelven el mismo resultado; un request_id reutilizado con otros datos se rechaza. Los duplicados no consumen otra etapa ni modifican aforo. El timestamp lo fija el servidor, no el móvil.

La política fija de cuatro fichajes sustituye para estos eventos la reentrada genérica descrita inicialmente en la arquitectura. Se debe modelar como política del evento para conservar reutilización. No permitir nuevas entradas después de la salida final sin una corrección autorizada. Pruebas SQL necesarias: dos escaneos simultáneos de la misma etapa, última plaza del regreso, sustitución de pulsera en descanso, anulación y corrección autorizada.

### Correo pre y post evento

Requiere backend, Supabase Auth/RLS, proveedor configurado y dominio verificado en Resend. No basta con añadir una API key al frontend ni con el código público DAV-DEMO.

Modelo previsto: event_mail_campaigns (event_id, fase, segmento, asunto, cuerpo, versión, UTC prevista, estado y actor); email_deliveries (campaña/versión, inscripción, dirección normalizada, estado, lease, intentos, Resend ID e idempotency key); consentimientos/preferencias y auditoría. Restricciones únicas para no duplicar destinatarios en el mismo mensaje lógico. Solo owner/manager pueden preparar y autorizar campañas del evento.

Al confirmar un envío, mostrar resumen y número de destinatarios y congelar la versión. Un worker de servidor resuelve variables con escape seguro y envía mensajes individuales; nunca expone las demás direcciones mediante To/CC. Verifica que inscripción, segmento y preferencias siguen siendo elegibles al despachar, aplica límites, leases y reintentos controlados con idempotencia. Si el resultado del proveedor es incierto, se concilia antes de reintentar fuera de la ventana de deduplicación. Bajas, rebotes y quejas se procesan con webhooks verificados. Las campañas informativas del evento no habilitan marketing por defecto.

Las fechas reales se guardarán como timestamptz UTC y se mostrarán con la zona IANA del evento. Las credenciales y secretos de webhooks solo van en el servidor. No se ha configurado Resend, programado tareas ni enviado correos como parte de esta actualización local.
