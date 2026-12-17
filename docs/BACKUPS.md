# Copias y recuperación

Antes de producción, acordar frecuencia, responsable y plazo de copias según el plan Supabase y las necesidades del evento. Probar una restauración aislada, no solo comprobar que exista un archivo.

Respaldar por separado:

- Base de datos, incluidas identidades Auth y relaciones que referencian sus UUID, conforme a las herramientas y plan elegidos.
- CREDENTIAL_HMAC_KEY y otros secretos en un gestor seguro fuera de Git.
- Código, versión de migraciones y compilación publicada.
- Lotes originales de pulseras descargados; en DB solo hay hashes.
- Recursos de Storage si se incorporan después: una copia SQL no equivale a copia de archivos.

No cambiar el HMAC para recuperar una copia: las credenciales dependen de su versión y clave. En un incidente de clave comprometida hay que invalidar/reemitir credenciales y comunicar el procedimiento antes de volver a operar.

Para restaurar: pausar worker y operaciones, restaurar a un entorno aislado, comprobar Auth/roles/RLS y contadores contra registros, verificar credenciales de prueba y determinar qué correos pudieron haberse enviado antes del fallo. Reconciliar accepted/review con Resend antes de reactivar el worker para evitar duplicados fuera de su ventana de idempotencia.

No automatizar una migración inversa destructiva como rollback. Publicar correcciones mediante nuevas migraciones y conservar copias antes de cambios de esquema.
