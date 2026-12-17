# Estado de entrega — 0.2.0

Entrega de código y procedimientos de instalación. No es un entorno de producción ya configurado ni una certificación de seguridad. Las cuentas Supabase/Resend y el servidor/dominio finales debe configurarlos la organización y su desarrollador siguiendo las guías.

| Área | Modo conectado incluido | Comprobación / límite |
| --- | --- | --- |
| Auth | Acceso con correo verificado y permisos persistidos | Requiere configurar correo Auth y redirecciones |
| Eventos | Crear/editar, estado, fechas, aforos, descripción, color y programa | Información básica; no CMS completo de ponentes |
| Entradas | Tipos gratuitos, cupos e inscripción por usuario/email | Sin pagos ni entradas numeradas |
| QR digital | Credencial por inscripción, derivación servidor y hash en DB | No admite códigos DAVPLUS-DEMO |
| Pulseras | Lotes, CSV/hoja imprimible, vinculación, bloqueo y sustitución | Códigos originales se muestran una vez; probar impresión física |
| Fichajes | Cuatro etapas, tiempo servidor, aforo, idempotencia y auditoría | Requiere Internet; sin modo offline ni corrección administrativa de etapas |
| Asistencia | Estadísticas, paginación, cuatro horas, CSV, anulación y revisión | Cifras consultadas; no gráficos de streaming |
| Equipo | Invitaciones, retirada de acceso, tareas y puestos con turnos | Conflictos incluso entre eventos mediante exclusión PostgreSQL |
| Correo | Confirmación con QR, campañas pre/post, cola, reintentos y webhook | Verificar dominio y entrega real antes de activar timer |
| Networking, galería, materiales y preguntas | Vistas de ejemplo en demo | No persistidos ni publicados en modo conectado |
| Personalización avanzada | Demo de logos/portadas/correos | Conectado: color y contenido básico; no carga de recursos/media |

El modo demo sigue siendo útil para revisar el diseño amplio. El conectado prioriza el núcleo operativo y usa sus propias pantallas, con etiquetas de acciones reales. La entrega no promete que todos los módulos de demostración estén conectados a datos reales.

Antes de operar: completar PRUEBAS.md, revisar privacidad/retención, probar móviles y red de puerta, hacer una restauración de copia y preparar atención de incidencias. Las salidas anticipadas, fichajes olvidados y cierre de recorridos incompletos deben tener un proceso autorizado; esta versión no inventa marcas para resolverlos.
