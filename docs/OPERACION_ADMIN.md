# Uso del modo conectado

## Preparación

La primera persona propietaria se asigna con bootstrap-owner después de verificar su correo. Puede crear eventos, tipos de entrada y códigos de invitación. La persona invitada inicia sesión y acepta el código, que caduca a las 48 horas y solo se consume una vez.

Owner tiene gestión de todos los eventos de su organización. Manager gestiona su evento. Acreditación vincula/sustituye pulseras y ficha. Acceso solo ficha y consulta sus tareas. Las cuentas nuevas de participantes no obtienen esos permisos.

## Participantes

Consultar evento y programa, verificar correo, aceptar el aviso de privacidad e inscribirse con un tipo de entrada. La acreditación se consulta en Mis acreditaciones y el correo de confirmación se procesa desde outbox. Si se vincula una pulsera, el QR digital deja de permitir acceso.

## Puerta

Seleccionar evento y movimiento del puesto. Abrir cámara, leer un QR y confirmar Validar. El lector no avanza de etapa automáticamente al ver repetidamente el mismo código. Nueva operación reinicia la lectura. Si hay un error de red, reintentar sin cambiar código/movimiento para conservar la referencia idempotente.

La secuencia es entrada, salida al descanso, vuelta del descanso y salida final. La hora se fija en el servidor. El descanso conserva asistencia y libera presencia. La vuelta vuelve a comprobar aforo. Una salida final cierra el recorrido ordinario.

## Pulseras

Manager genera lotes de hasta 200, descarga CSV y hoja HTML imprimible, y conserva los originales en un lugar privado. La base solo conserva hashes: no puede recuperar códigos perdidos para reimprimir. Probar una muestra física antes del lote completo.

Acreditación o manager introduce/lee el QR digital y el de la pulsera para vincular. La sustitución exige ID de inscripción y una nueva pulsera sin asignar del mismo evento; la antigua queda inutilizada. La etapa de asistencia se conserva.

## Asistencia y equipo

Participantes muestra cifras agregadas del evento y hasta 200 filas por página, con cuatro tiempos y exportación completa paginada. No asistió solo se aplica al pendiente cuando se cierra revisión. No se permite cerrar si aún hay personas dentro. Las anulaciones desactivan credenciales y corrigen contadores.

Mis tareas muestra tareas y puestos accesibles según rol. Manager asigna usuarios del equipo, lugares, horarios y plazos. Los turnos consecutivos se permiten; los simultáneos para una persona no, incluso en eventos distintos.

## Correo

En Correos se elige pre/post, grupo y fecha opcional. Revisar la vista previa y el número estimado de destinatarios, confirmar y encolar. El servidor congela mensaje y grupo de destinatarios elegibles y comprueba su situación de nuevo al procesar. Enviar requiere tener operativo el worker.

Los estados pending/retry/processing indican cola/trabajo; accepted significa aceptado por Resend, delivered entrega reportada, bounced/complained requieren atención, failed/review requieren revisar causa y conciliación. No volver a crear una campaña para «probar otra vez» sin revisar si la anterior llegó.
