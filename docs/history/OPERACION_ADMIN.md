> Documento histórico del prototipo. Para el estado actual ver ../ESTADO.md y ../../README.md.

# Estadísticas, asistencia y organización del equipo

## Demostración

Entrar en Administración y gestión con DAV-DEMO. Todas las pantallas permiten elegir evento. También se abren desde su ficha. Los datos se mantienen durante la sesión y se reinician al recargar.

El primer evento contiene una instantánea ficticia de una jornada en curso, aunque su fecha de ejemplo sea futura: 12 registros, 11 inscripciones vigentes, 7 personas que han asistido, 3 dentro, una en descanso, 3 con salida final, 4 pendientes y una anulación. Los demás eventos empiezan vacíos. Las nuevas inscripciones de participantes se añaden al listado local como pendientes, sin crear accesos.

## Estadísticas

Muestra inscripciones vigentes, asistentes únicos, presencia actual, pendientes/ausencias, porcentaje de asistencia, tipos de entrada y primeras entradas por franja. El denominador excluye anulaciones. Haber salido no equivale a faltar. Las franjas provienen de los horarios de la muestra; no son una serie en tiempo real ni una simulación que incremente cifras automáticamente.

## Asistentes

Buscar por nombre o correo, filtrar asistencia y exportar exactamente la vista a CSV. Antes de cerrar la revisión, quienes nunca entraron aparecen como Pendiente de llegar. Cerrar revisión de ejemplo los muestra como No asistió. Reabrir devuelve la clasificación pendiente. Esto no cierra un evento real. Una nueva inscripción local reabre la revisión, para no clasificar automáticamente a una persona recién inscrita como ausente.

El CSV incluye nombre, correo, tipo de entrada, estado y horas de primera entrada/última salida de la muestra. Escapa comillas y neutraliza fórmulas.

## Equipo y tareas

El equipo ficticio incluye nombres y funciones operativas. Añadir persona de ejemplo no crea una cuenta, invitación ni permiso. Crear puestos con ubicación, hora de inicio/final del mismo día y responsable. No se permiten intervalos invertidos ni dos puestos simultáneos para una persona en este evento. Los turnos consecutivos sí están permitidos. Se puede reasignar un puesto con el selector de responsable.

Crear tareas con responsable opcional, puesto, hora límite y estado. Actualizar responsables y mover entre Pendiente, En curso y Completada. Los puestos sin responsable y tareas abiertas se muestran en el resumen. Una tarea no añade ni modifica permisos del personal.

## Registros

Entradas y salidas muestra los movimientos predefinidos de la muestra. Actividad local registra cambios de puestos, tareas, revisión de asistencia e inscripciones recibidas durante esta sesión. El historial local no es una auditoría de seguridad: no es inmutable ni identifica un usuario autenticado.

## Producción pendiente

Persistencia, permisos RLS, comprobación atómica de turnos, auditoría con actor autenticado y fecha del servidor, métricas derivadas de accesos reales y cierre de revisión autorizado. No usar para coordinar un evento real todavía.


## Cuatro movimientos y comunicaciones

Control de acceso permite probar los cuatro fichajes ordenados. Asistentes, CSV y Registros mantienen los cuatro tiempos por separado. En descanso se conserva asistencia acumulada pero no presencia física. Correos del evento permite preparar lotes pre/post y vista previa sin envío real. Ver [Fichajes y correos](FICHAJES_Y_CORREOS.md). Esta ampliación todavía no está publicada en Vercel.
