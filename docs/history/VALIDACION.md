> Documento histórico del prototipo. Para el estado actual ver ../ESTADO.md y ../../README.md.

# Validación de fase 1

Fecha: 14 de diciembre de 2026.

- Instalación de dependencias completada; package-lock.json generado.
- `npm run build`: correcto; comprobación TypeScript y compilación Vite.
- `npm test`: 3 pruebas correctas (permisos visuales mínimos, escape/neutralización CSV y cálculo acotado de ocupación).
- `npm audit --omit=dev --audit-level=moderate`: cero vulnerabilidades conocidas en dependencias de ejecución en el momento de revisión.
- Servidor local iniciado en 127.0.0.1:5173 y respuesta HTTP comprobada.

No se han realizado pruebas automatizadas de navegador, revisión visual con capturas, pruebas de cámara ni pruebas SQL/RLS/concurrencia: estas últimas requieren el backend de fases posteriores. La comprobación HTTP solo confirma que el servidor entrega la página, no la interacción del navegador. La compilación no valida seguridad del servidor ni garantiza compatibilidad con dispositivos reales.


## Actualización: marca DAV+ e identidad por evento

- Compilación TypeScript/Vite correcta.
- 6 pruebas unitarias correctas, incluyendo identidades independientes, contraste de colores y límites de imágenes.
- Prueba de navegador con Playwright sobre Chrome local: editar titular, cambiar entre eventos y comprobar aislamiento; abrir vistas de acreditación y correo; navegación móvil a 390 px sin desbordamiento horizontal ni errores JavaScript.
- Capturas de escritorio (1440 px) y móvil disponibles en artifacts/. Revisada visualmente la captura de escritorio.
- No se han probado todavía con navegador la carga de archivos ni la persistencia remota (no implementada). No se han modificado servicios externos.


## Ajuste final de estructura y adaptación

La versión final conserva la marca DAV+ con estructura de plataforma de eventos, sin navegación editorial. Se corrigió una regla flex heredada que desplazaba el contenido y generaba una franja vacía. El menú es lateral en escritorio y desplegable hasta 1000 px.

Playwright/Chrome: 25 combinaciones comprobadas (Eventos, Asistentes, Control de acceso, Identidad y Configuración en 320, 390, 768, 1024 y 1440 px), sin desbordamiento de página ni solapamiento del contenido principal con el menú. Tablas mantienen desplazamiento interno. Revisada captura móvil final. Compilación correcta y 6 pruebas unitarias correctas. Estos controles no sustituyen pruebas en todos los dispositivos físicos.

## Programa dentro de cada evento

Compilación y seis pruebas unitarias correctas. Comprobación Playwright en 320, 390, 768, 1024 y 1440 px: el panel general no contiene agenda, el destacado abre su evento, el programa del primer evento muestra tres sesiones, el segundo muestra estado vacío y no hereda sesiones; abrir asistentes desde su ficha mantiene la selección. Sin errores JavaScript ni desbordamiento de la ficha en los tamaños comprobados. Captura móvil revisada.

## Recorrido de participantes y entrada por perfiles

- Compilación TypeScript/Vite y seis pruebas unitarias correctas.
- Playwright/Chrome en 320, 390, 768, 1024 y 1440 px: entrada por perfiles, catálogo sin borradores, ficha, programa, ponentes ficticios, favoritos y sesiones en agenda, formulario, confirmación y QR cargado, networking voluntario, contactos locales y desactivación, galería vacía y navegación a gestión con código correcto/incorrecto. Sin desbordamiento de página ni errores JavaScript en las comprobaciones.
- Revisión visual de entrada, escritorio participante y acreditación móvil.
- Comprobación adicional de contraste del titular destacado, foco contenido en modal, cierre mediante Escape, restauración del foco y ausencia de segunda inscripción local al mismo evento.
- No se han probado autenticación, envíos, contactos reales, RLS o emisión/validación del servidor: no están implementados. Los QR llevan un prefijo explícito de demostración y no autorizan acceso.


## Estadísticas, asistencia, equipo y extensiones participantes

- Compilación correcta y 12 pruebas unitarias correctas: separación de asistencia/presencia/anulación, denominadores vacíos, pendientes frente a ausencias, conflictos y adyacencia de turnos, ICS de día completo con cambio de año/escape/plegado UTF-8 y protección adicional de CSV.
- Playwright/Chrome en 320, 390, 768, 1024 y 1440 px: métricas coherentes con listado, aislamiento por evento, cierre/reapertura de revisión, CSV que respeta filtro, rechazo de turnos simultáneos, asignación válida, creación y actualización de tarea, persistencia local del historial al navegar, descarga y contenido de ICS/guía, preguntas locales y preferencia de avisos.
- Inscripción de participante compartida con administración: pasa de 11 a 12 inscritos, mantiene 7 asistentes únicos y 4 dentro, aumenta pendientes de 4 a 5 y reabre revisión si estaba cerrada.
- Revisadas capturas de estadísticas en escritorio y móvil y de equipo/tareas en escritorio. Sin desbordamiento de página ni errores JavaScript en las pruebas.
- Siguen pendientes persistencia, permisos reales, concurrencia SQL, auditoría de servidor, moderación y envíos. No se han modificado servicios externos.

## Paquete de demo compartible

`npm run demo:package` genera una distribución estática sin publicar. Compilación y 12 pruebas unitarias correctas. Comprobado el paquete HTTP con CSP y encabezados de Vercel propuestos en cinco anchos, con el flujo de operaciones y participantes. ZIP preparado en .demo-release/davplus-demo-web.zip. Publicación externa pendiente de autorización del usuario; no se ha creado ni desplegado un proyecto remoto.

## Demo publicada — 14 de diciembre de 2026

Autorización explícita recibida antes de crear/publicar. Proyecto Vercel independiente: davplus-eventos-demo. Alias: https://davplus-eventos-demo.vercel.app. HTTP anónimo 200, sin login de Vercel, con encabezados CSP/noindex. Playwright/Chrome sobre ese enlace público en 320, 390, 768, 1024 y 1440 px: métricas, aislamiento por evento, filtros de asistencia, cierre/reapertura de revisión, CSV, asignaciones y conflictos, tareas y actividad local, descarga ICS y guía, pregunta de ejemplo y alta de participante reflejada en el panel. Sin errores JavaScript ni desbordamiento detectados en el recorrido comprobado. No se conectaron Supabase/Resend ni se modificaron webs o dominios existentes.

## Cuatro fichajes y correo pre/post — 15 de diciembre de 2026

- Compilación correcta y 18 pruebas unitarias correctas. Incluyen recorrido completo, orden de etapas, inscripción anulada, reintento idempotente, request_id reutilizado con otros datos, hora inválida/anterior, revisión cerrada, aforo al volver del descanso, segmentación/deduplicación de destinatarios y validación de plantillas/fechas.
- Playwright/Chrome sobre paquete estático local con encabezados de demo, en 320, 390, 768, 1024 y 1440 px: cuatro fichajes de Sara López, bloqueo de pasos posteriores, estado final, cuatro columnas en CSV y movimientos, borradores pre/post independientes, personalización de mensaje, lotes sin envío, bloqueo de ausentes sin cierre y aislamiento entre eventos. Sin errores JavaScript ni desbordamiento detectados en el recorrido.
- Revisadas capturas del control en escritorio y del editor de correo en móvil; ajustado el listado móvil de lotes.
- Paquete .demo-release/site y ZIP regenerados. No se ha actualizado Vercel, conectado Resend, programado tareas ni enviado correo. Actualización pública pendiente de autorización.
