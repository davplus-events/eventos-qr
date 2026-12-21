# Demostración estática

La demo anterior está en https://davplus-eventos-demo.vercel.app. Puede ir por detrás del código del repositorio; no es el entorno conectado de producción.

```sh
npm ci
npm run demo:package
```

El paquete de demostración se genera en `.demo-release/`, fuera de Git. Servir únicamente la carpeta estática indicada por el comando. No publicar el directorio de trabajo completo.

Esta demo usa datos ficticios y `DAV-DEMO` solo como navegación; no autentica personal ni reserva plazas o envía correos reales. Sus restricciones de red/cámara no sirven para el modo conectado. Para desplegar el sistema con Supabase, seguir DESPLIEGUE.md y ejecutar `npm run build:live`.

Publicar una actualización de la demo o del entorno operativo requiere autorización de DAV+. No cambiar otros proyectos, DNS ni servicios como parte de una publicación de prueba.
