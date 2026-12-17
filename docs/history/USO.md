> Documento histórico del prototipo. Para el estado actual ver ../ESTADO.md y ../../README.md.

# Uso

## Demostración disponible

1. Abrir la aplicación con `npm run dev` y entrar en la dirección mostrada.
2. En Eventos, buscar por nombre o crear un borrador local con nombre, lugar, fecha y aforo. El alta no publica nada.
3. Abrir Asistentes y seleccionar un evento. El primero contiene 12 registros ficticios: 11 vigentes y una inscripción anulada. Los contadores se calculan a partir de ese mismo listado.
4. Exportar vista CSV descarga las filas que coinciden con la búsqueda y el filtro de asistencia. Los demás eventos están vacíos.
5. Control de acceso muestra la estructura de la pantalla; no pide cámara ni valida códigos.
6. Configuración muestra las fases del desarrollo. Recargar restaura todos los datos de ejemplo.

## Flujo previsto para organización — aún no disponible

Crear evento en borrador, definir fechas, tipos de entrada, cupos, aforo simultáneo y política de reentrada. Asignar personal según su tarea. Revisar página pública y mensaje de acreditación, probar una inscripción y publicar con autorización. Generar y descargar lotes privados de QR de pulseras; probar muestras físicas antes de imprimir. Consultar asistentes y estado de entrega del correo, exportar CSV si es necesario y monitorizar ocupación.

## Flujo previsto para asistentes — aún no disponible

Consultar evento, elegir entrada, completar datos mínimos y aceptar el aviso de privacidad. Recibir confirmación y acreditación por correo. Presentar acreditación en el punto de entrega, donde el personal la asocia a una pulsera. La pulsera pasa a ser la credencial de acceso. Si no llega el correo, usar recuperación con respuesta genérica y comprobar la carpeta de spam.

## Flujo previsto para personal — aún no disponible

Iniciar sesión y seleccionar evento y modo. Acreditación vincula o sustituye pulseras tras comprobar identidad. Acceso escanea entradas y salidas; confirma el resultado del servidor antes de dejar pasar. Se mostrará explícitamente acceso autorizado, ya dentro, ya fuera, reentrada no permitida, aforo completo, código anulado/inválido o conexión sin confirmar. Un escaneo incorrecto no equivale a una entrada registrada. Las estadísticas deben actualizarse desde el servidor.

## Contexto del evento

La demostración se orienta a un foro de gestión y administración financiera. La ficha del primer evento muestra un programa ilustrativo con ponencia, mesa redonda y entrevista grupal a oyentes. Los horarios, nombres, sedes y fechas son ejemplos sin confirmar. El programa todavía no es editable ni admite reservas por sesión.


## Personalizar la identidad de un evento

1. Desde una tarjeta de evento, pulsar **Personalizar identidad**, o entrar en **Identidad del evento** y seleccionar el evento.
2. Editar titular y presentación; elegir color principal, fondo y tipografía. El panel DAV+ mantiene su propia apariencia.
3. Opcionalmente cargar el logotipo y la portada desde el ordenador (PNG, JPG o WebP de hasta 2 MB). Las imágenes se leen localmente y no se suben a ningún servicio.
4. Alternar **Web del evento**, **Acreditación** y **Correo** para revisar el resultado. No hay botones de inscripción o envío activos; la acreditación no incluye QR real.
5. Cambiar de evento para comprobar que conserva su propio tema. **Restablecer identidad del evento** devuelve los valores predeterminados solo para ese evento.

Los cambios no se publican ni persisten al recargar. DAV+ utiliza los logotipos originales y una interfaz de gestión de eventos con azul/cian corporativos e Inter. En ordenador la navegación es lateral; en móvil se abre con Menú.


## Navegación por evento

La pantalla general contiene el próximo evento, indicadores de ejemplo, todos los eventos y herramientas de organización. No contiene la programación de un evento concreto.

Pulsar **Abrir evento** en el destacado o en una tarjeta abre su ficha. **Resumen** ofrece accesos a asistentes, identidad y control de acceso, conservando el evento seleccionado. **Programa** muestra solo sus sesiones. También se puede entrar desde **Ver programa** en el resumen. **Todos los eventos** vuelve al listado.

El primer evento contiene tres sesiones ilustrativas. El segundo y los nuevos borradores muestran un estado vacío. La edición y publicación del programa todavía no están implementadas.


## Inicio por perfiles

Al abrir la aplicación se elige Participantes o Administración y gestión. Para el panel local usar el código de demostración **DAV-DEMO**. Se puede volver a la selección con **Cambiar recorrido**. No es autenticación real. El recorrido completo de participantes y sus límites se describen en [PARTICIPANTES.md](PARTICIPANTES.md).
