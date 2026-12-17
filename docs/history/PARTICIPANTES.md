> Documento histórico del prototipo. Para el estado actual ver ../ESTADO.md y ../../README.md.

# Experiencia de participantes y entrada por perfiles

## Estado

Prototipo funcional de interfaz local. No requiere cuentas ni llama a servicios externos. La entrada ofrece Participantes o Administración y gestión. Los datos se mantienen en memoria y se pierden al recargar; las acreditaciones y el listado del panel se comparten en memoria durante la sesión. Favoritos, preguntas, networking y preferencias se reinician al salir del recorrido. No usar datos personales reales.

## Probar la experiencia

1. En la pantalla inicial elegir **Soy participante**.
2. Explorar eventos. Solo se muestran los publicados; los borradores del panel no aparecen. Buscar por nombre o ubicación.
3. Abrir **Descubrir evento** o **Ver evento y programa**. La ficha incluye fecha, hora inicial, ubicación/sala, información, programa y ponentes. Todos los nombres y biografías actuales son ficticios.
4. Guardar un evento con el corazón. Desde Programa, guardar una sesión con el marcador. **Mi agenda** reúne ambas selecciones; guardarlas no reserva plaza.
5. Pulsar **Inscribirme**, usar datos ficticios como Alex Demo y alex@example.test y aceptar el aviso de demostración. La confirmación abre **Mis acreditaciones** con un QR descargable. No se envían correos ni se reserva una plaza real. El alta se refleja en el listado y los contadores de ejemplo del panel, y la acreditación sigue disponible si se cambia de recorrido sin recargar.
6. El QR se genera en el navegador con un UUID aleatorio y el prefijo `DAVPLUS-DEMO:NO-VALIDO:`. No contiene nombre ni email, no se guarda en Supabase y no debe aceptarlo ningún control de acceso real. No se ofrece una segunda inscripción al mismo evento en este recorrido.
7. En **Networking**, activar un perfil local de forma explícita. Los contactos de muestra son ficticios; Guardar contacto solo cambia el estado local. No hay envío de invitaciones, mensajes ni publicación de perfiles. Desactivar el perfil borra sus contactos locales.
8. **Galería** muestra un estado vacío diseñado para recibir fotografías autorizadas. No se han inventado recuerdos ni fotografías de eventos celebrados. La carga, moderación y publicación todavía no existen.
9. **Cambiar recorrido** vuelve al inicio. Para revisar el panel, elegir Administración y gestión e introducir **DAV-DEMO**. Es una llave de navegación pública de demostración, no autenticación.

## Versión real prevista

- Participantes: web pública para descubrir; identidad verificada mediante enlace al correo u otro método de Supabase Auth para recuperar acreditaciones y acceder a funciones privadas. No recuperar QR introduciendo únicamente un email sin verificación.
- Gestores: código de invitación específico, aleatorio, con caducidad, uso único y asignación a organización/evento/rol. Verificación y consumo atómicos en servidor, vinculados a un usuario autenticado. La invitación no permite elegir roles ni usar un secreto incorporado en el frontend.
- Registro, aforos y emisión de QR siguen los procedimientos transaccionales de ARQUITECTURA.md; el QR de producción lo emite el servidor. Un QR de demostración se rechaza por formato y ausencia de credencial válida.
- Networking real requiere perfil voluntario, consentimiento versionado, inscripción verificada en el mismo evento y lectura RLS mínima. No publicar emails, teléfonos ni listados de asistentes por defecto. Desactivar el perfil revoca su visibilidad. Mensajería, solicitudes de contacto y bloqueo/reporte requieren diseño y validación adicionales; no están implementados.
- Fotos: publicación por personal autorizado, derechos de uso y tratamiento de imagen definidos, revisión antes de publicar y canal de retirada. No exponer buckets de archivos privados. No se presupone que una inscripción autoriza la publicación de imágenes.

## Calendario, avisos, preguntas y materiales

Desde la ficha se descarga un ICS de día completo mediante **Añadir fecha al calendario**. El inicio de la primera sesión figura en la descripción; no se inventa una hora de cierre. El usuario importa el archivo en su calendario; la plataforma no modifica calendarios externos.

**Avisos** muestra el estado sin avisos reales y un recordatorio identificado como ejemplo. Probar recordatorios solo cambia una preferencia local; no programa correos, push o avisos del sistema. **Preguntas** permite preparar una pregunta por sesión, que queda como pendiente de moderación simulada, sin envío ni publicación. **Materiales** permite descargar una guía TXT de preparación original de la demostración; no hay presentaciones de ponentes reales.

Pendientes para producción: publicación de avisos, programación y entrega de recordatorios, cola de moderación con permisos, documentos privados con autorización por inscripción y encuestas al terminar. Ningún correo o aviso se programa con este prototipo.
