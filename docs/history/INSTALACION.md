> Documento histórico del prototipo. Para el estado actual ver ../ESTADO.md y ../../README.md.

# Instalación y configuración

## Demostración local

En la carpeta del proyecto ejecutar `npm ci` para instalar exactamente el archivo de bloqueo. `npm run dev` inicia la aplicación en localhost. `npm run build` genera dist, y `npm run preview` permite revisar esa compilación. Detener con Ctrl+C. La aplicación no guarda datos; las altas de ejemplo desaparecen al recargar.

No se necesitan variables de entorno para esta fase. El archivo `.env.example` describe los únicos valores públicos previstos. Si se configura en fases posteriores, copiar a `.env.local` y añadir URL de Supabase y clave publicable. Nunca pegar secretos en el chat ni subirlos al repositorio.

## Configuración futura de servicios — requiere autorización

Todavía no ejecutar estos pasos sobre un servicio remoto. Se realizarán después de implementar y probar las migraciones y funciones en local.

1. Elegir proyectos separados de Supabase para desarrollo/staging y producción, región y política de copias. Crear el esquema mediante migraciones versionadas y ejecutar pruebas de RLS y concurrencia.
2. Configurar Supabase Auth con alta pública de personal desactivada, redirecciones exactas y remitente SMTP. Crear el primer owner mediante procedimiento controlado; nunca mediante un formulario público que permita elegir rol.
3. Desplegar Edge Functions y worker de outbox. Guardar credenciales de servidor en secretos del entorno y verificar que no aparecen en dist. Configurar límites de solicitudes persistentes y proveedor antiautomatización.
4. En Resend verificar un dominio remitente mediante registros DNS; configurar DKIM/SPF y política DMARC según el proveedor. Guardar RESEND_API_KEY y EMAIL_FROM solo en el servidor. Probar con destinatarios autorizados antes de habilitar envíos reales.
5. En Vercel configurar build `npm run build` y salida `dist`, variables públicas por entorno, rutas SPA y encabezados de seguridad. Usar preview antes de producción. No hay archivo de despliegue listo en esta fase: las rutas definitivas se añadirán con el router.
6. Configurar HTTPS, dominio y URLs de retorno de autenticación; probar cámara móvil y correos. Revisar costes y límites de cada proveedor antes de autorizar producción.

## Acciones manuales que se solicitarán cuando sean necesarias

La persona responsable tendrá que autorizar el proyecto y entorno de cada servicio, aprobar costes si los hay, verificar la propiedad del dominio/DNS y establecer su contraseña o MFA. Las migraciones, funciones, configuración de aplicación y verificaciones serán trabajo del desarrollo. No hace falta realizar ninguna de estas acciones ahora.

## Problemas habituales

- Pantalla vacía: ejecutar `npm run build` y revisar el error; confirmar versión de Node compatible.
- Puerto ocupado: utilizar la URL alternativa que muestre Vite.
- Cámara: no está implementada en la fase 1. Más adelante requerirá HTTPS o localhost, autorización del navegador y conexión con el servidor.
- Datos que desaparecen: es el comportamiento previsto de la demostración.
