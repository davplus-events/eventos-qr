# Entrega al desarrollador

Repositorio: https://github.com/davplus-events/eventos-qr. La organización ya está creada. No hay automatismos de publicación ni secretos de producción en GitHub Actions.

## Orden de trabajo

1. Clonar e instalar con `npm ci`; explorar la demo sin variables.
2. Leer ESTADO.md para distinguir núcleo conectado y módulos visuales de ejemplo.
3. Ejecutar pruebas locales. Con Docker, iniciar la pila Supabase y probar la API completa.
4. Crear proyectos Supabase separados para staging y producción bajo la organización de DAV+, no bajo una cuenta personal del desarrollador sin acceso de la propietaria.
5. Aplicar las migraciones versionadas, desplegar funciones, configurar Auth/SMTP/secretos y el primer propietario.
6. Compilar la web en modo conectado y servirla con HTTPS en el dominio elegido. Nginx y Docker están preparados, pero no se han ejecutado en el servidor destinatario.
7. Configurar y probar Resend con un buzón de prueba autorizado. Instalar el timer de procesamiento solo después de verificar dominio, remitente y contenido.
8. Probar móvil físico, impresión de pulseras, cuatro fichajes, conflictos, sustitución y recuperación de copias antes de abrir un evento.

## Lo que debe proporcionar la organización

- Dominio y acceso a sus DNS, y quién administra el servidor de alojamiento.
- Proyecto Supabase y acceso mediante invitación con privilegios ajustados, nunca una contraseña compartida.
- Cuenta Resend, dominio remitente y buzones de prueba autorizados.
- Correo verificado de la persona que será propietaria inicial.
- Información de privacidad publicada, responsable y condiciones del evento. El repositorio no inventa esos datos.

El desarrollador configura despliegue, migraciones, funciones y pruebas siguiendo las guías. La propietaria solo necesita dar acceso a las cuentas/dominio y completar verificaciones personales. No hace falta que copie SQL manualmente ni pegue credenciales en el chat.

## Colaboradores de GitHub

El repositorio público se puede leer y clonar sin invitación. Para subir cambios al repositorio de DAV+ hace falta una invitación de colaborador. Se pueden añadir después. Para trabajar en este repositorio suele bastar Write. Owner administra toda la organización y no debe concederse por defecto. No se ha invitado a ninguna persona externa: falta su identificador y una instrucción concreta de invitación.

## Aceptación

Una compilación correcta no certifica por sí sola el entorno de producción. El receptor debe completar PRUEBAS.md en staging, revisar SEGURIDAD.md y documentar dominio/proyecto/versión desplegados. Los certificados de asistencia y cualquier incidencia de fichaje requieren una política aprobada; no deben generarse cuatro marcas ficticias para completar recorridos incompletos.
