> Documento histórico del prototipo. Para el estado actual ver ../ESTADO.md y ../../README.md.

# Arquitectura y alcance — DAV+ Eventos

## Estado y supuestos

Fase 1: análisis, diseño técnico, esqueleto React/TypeScript/Vite y demostración local. No hay backend implementado, migraciones ejecutables, autenticación, envío de correo, QR reales ni despliegue. Los datos de interfaz son ficticios, viven en memoria y se reinician al recargar. El cliente Supabase queda preparado sin usarlo. La carpeta supabase/migrations se reserva para la fase 2.

Primera versión para entradas gratuitas o invitaciones: los tipos de entrada no implican cobros. Pagos, entradas de varios días, sesiones, acompañantes, asientos y funcionamiento sin conexión requieren alcance adicional. Un asistente tiene una inscripción por evento y correo normalizado. Se almacenan fechas UTC y una zona IANA por evento. Aforo de inscripciones y aforo simultáneo son límites distintos. No se garantizará detectar dos personas que usan identidades distintas: se puede impedir duplicar un correo, no verificar una identidad física con un QR.

## Fases y criterios de aceptación

| Fase | Entregable | Validación necesaria |
| --- | --- | --- |
| 1 · Arquitectura | Este diseño, documentación, base local y demostración | Compilación TypeScript/Vite y pruebas de utilidades |
| 2 · Persistencia y personal | Migraciones, RLS, autenticación, permisos por evento y CRUD | Pruebas SQL de aislamiento, anónimo, roles y cambios de aforo |
| 3 · Inscripciones | Web pública, formulario, confirmación, QR y bandeja de correo | Concurrencia de últimas plazas, duplicados, reintentos, envío y recuperación |
| 4 · Operación en puerta | Cámara, asociación, entradas/salidas, anulación, sustitución y estadísticas | Escaneos simultáneos, reentradas, aforo, dispositivos reales y QR impresos |
| 5 · Entrega | Pruebas integrales, revisión de seguridad, staging y producción | Autorización explícita de cambios externos; aceptación en staging y restauración probada |

## Contexto del primer evento

El primer evento está dedicado a gestión y administración de finanzas, con ponencias, mesas redondas y entrevistas grupales a oyentes. La experiencia pública priorizará presentación del encuentro, programa por horarios, formatos, ponentes/moderadores e inscripción. La dirección visual será profesional, sobria y legible, orientada a un congreso financiero; no implica desarrollar contabilidad, inversiones ni gestión financiera dentro de la plataforma.

La demostración incorpora nombres y programa ilustrativos, no confirmados por la organización. La marca, fechas, sedes, títulos y participantes definitivos siguen pendientes. Se mantiene la reutilización para otros eventos.

El programa inicial será informativo: mostrar sesiones no reserva plazas ni concede permisos específicos por sesión. Para publicarlo se prevén entidades event_sessions (evento, formato, título, descripción, inicio, fin y sala), speakers y session_speakers (ponente/moderador y orden). Las entrevistas a oyentes son un formato de sesión, no un permiso de personal. Si se necesitan turnos, selección de participantes o reserva por sesión, habrá que concretar esas reglas antes de ampliar las operaciones de aforo. No se presupone grabación ni publicación de entrevistas.

## Componentes

```mermaid
flowchart TD
  A[Web pública React en Vercel] --> B[Funciones de servidor Supabase]
  C[Panel React y escáner móvil] --> D[Supabase Auth]
  C --> E[API con JWT del personal]
  B --> F[PostgreSQL: transacciones y restricciones]
  E --> F
  F --> G[Bandeja de correos transaccional]
  G --> H[Worker de servidor con reintentos]
  H --> I[Resend]
  F --> J[Realtime: proyección sin datos personales]
  J --> C
```

React gestiona presentación, formularios y cámara. Nunca decide si se permite un acceso. PostgreSQL aplica invariantes dentro de transacciones. Las Edge Functions reciben solicitudes públicas, validan esquemas, límites de abuso y verificaciones antiautomatización; las operaciones del personal conservan el JWT del usuario para comprobar auth.uid(). Los secretos Resend y las credenciales privilegiadas solo existen en el servidor. El servidor aplica una lista explícita de orígenes permitidos; CORS no sustituye autenticación ni rate limiting.

### Rutas previstas

- `/e/:slug`: presentación e inscripción, solo eventos publicados.
- `/acreditacion/:token`: acreditación privada mediante enlace portador, sin nombre ni correo en el QR. No indexable; sin scripts de terceros ni registro del token en analítica; política Referrer-Policy no-referrer.
- `/personal/entrar`: acceso por contraseña o enlace y recuperación.
- `/admin/eventos`, `/admin/eventos/:id`: gestión y configuración.
- `/admin/eventos/:id/asistentes`, `/pulseras`, `/estadisticas`, `/equipo`.
- `/acceso/:eventId`: escáner con modo entrada, salida o vinculación claramente visible.

### Modelo relacional propuesto

| Tabla | Campos y restricciones esenciales |
| --- | --- |
| organizations | id, nombre; límite de aislamiento entre organizaciones |
| organization_members | organization_id, user_id, rol owner; alta inicial controlada en servidor |
| events | id, organization_id, slug único, nombre, descripción, lugar, zona, fechas, estado, aforo_inscripciones, aforo_recinto, permitir_reentrada; límites positivos y fechas coherentes |
| event_staff | event_id, user_id, rol manager/accreditation/access; unicidad de pareja y FK a auth.users |
| ticket_types | id, event_id, nombre, cupo, ventana de inscripción; FK compuesta para impedir cruzar eventos |
| registrations | id, event_id, ticket_type_id, nombre, email_normalizado, consentimiento_version, fecha; único (event_id,email_normalizado); estado confirmed/cancelled; sin borrado operativo |
| credentials | id, event_id, registration_id, token_hash único, estado active/revoked; una activa por inscripción con índice parcial |
| wristband_batches | id, event_id, cantidad, usuario_creador, fecha; generación limitada por lote |
| wristbands | id, event_id, batch_id, token_hash único, estado unassigned/active/blocked/replaced, registration_id nullable; índice parcial de una activa por inscripción |
| attendance_state | registration_id, event_id, inside, ever_entered, version; estado único para ambos tipos de QR |
| access_logs | id, event_id, registration_id nullable, actor_id, dirección, resultado, fecha_servidor, request_id; auditoría inmutable; nunca token original |
| operation_requests | actor_id, request_id, event_id, operación, hash_payload, resultado; clave única de idempotencia |
| event_counters | event_id, confirmed_count, inside_count; escritura exclusiva mediante procedimientos |
| email_outbox | id, registration_id, tipo, versión, estado, intentos, next_attempt_at, lease_until, provider_id; único por mensaje lógico |
| audit_logs | cambios administrativos, actor, recurso, fecha, motivo, sin secretos |

El diseño definitivo se materializará en migraciones versionadas. Los tokens requieren al menos 256 bits aleatorios criptográficos y se guardan como hash para búsquedas. El QR contiene versión, tipo y token opaco; no IDs secuenciales ni datos personales. Para reenvíos y lotes imprimibles se necesita recuperar el token original: se elegirá almacenamiento cifrado de payloads en servidor con clave fuera de la base de datos, acceso mínimo y retención limitada; nunca usar el hash como si fuera el token. La rotación de claves tendrá versionado. Un QR copiado sigue siendo una credencial portadora: el estado compartido evita entradas simultáneas, pero el personal debe comprobar la identidad si el evento lo requiere.

## Matriz de permisos

| Acción | Owner organización | Manager evento | Acreditación | Acceso |
| --- | --- | --- | --- | --- |
| Gestionar equipo y roles | Sí | Solo equipo operativo de su evento | No | No |
| Configurar evento, aforo y entradas | Sí | Sí | No | No |
| Listar/exportar asistentes y gestionar anulaciones | Sí | Sí | No | No |
| Buscar persona concreta y asociar/sustituir pulsera | Sí | Sí | Sí, datos mínimos | No |
| Registrar entrada/salida | Sí | Sí | Sí | Sí |
| Ver estadísticas sin datos personales | Sí | Sí | Sí | Sí |

Los roles nunca se toman de metadatos editables por el usuario. El rol manager no puede conceder owner o manager. Toda lectura y operación verifica pertenencia al evento en servidor. La comprobación de permisos del frontend solo sirve para mostrar acciones.

## Operaciones atómicas

### register(event, ticket, identity, request_id)

1. Validar tamaño, email y consentimiento; aplicar límites de abuso y CAPTCHA verificado en servidor. No revelar si existe un correo registrado.
2. Abrir transacción, bloquear fila del evento `FOR UPDATE`, comprobar publicación, fechas y ticket del mismo evento. Bloquear cupo del tipo siempre después del evento.
3. Comprobar unicidad y capacidad; insertar inscripción, credencial, estado de asistencia y outbox, e incrementar contador de confirmados en la misma transacción.
4. Confirmar antes de responder. Una caída de Resend no pierde la inscripción. El endpoint público responde de forma genérica ante correo ya registrado y permite recuperar la acreditación mediante correo con límites de envío.
5. Reintento con mismo request_id y payload devuelve resultado previo; request_id distinto sigue protegido por unicidad. Cancelar libera plaza exactamente una vez mediante otra operación transaccional.

### scan(event, token, direction, request_id)

1. Comprobar JWT, asignación al evento y permiso antes de consultar el token. No confiar en event_id del QR.
2. Bloquear evento primero y después credencial/pulsera y attendance_state en orden fijo; todas las operaciones que mutan estos recursos siguen ese orden, incluidas sustituciones y anulaciones.
3. Resolver hash y comprobar mismo evento, inscripción vigente, token activo y asociación. En política inicial, al asociar una pulsera se revoca el QR digital para acceso; su página pasa a informar de la asociación y no permite entrar.
4. Entrada: rechazar si ya está dentro, aforo de recinto lleno o reentrada desactivada tras una primera entrada. Salida: rechazar si ya está fuera. Actualizar estado, contador y registro en una transacción.
5. Una denegación genera resultado y auditoría sin lanzar una excepción que haga rollback de ese registro. No mostrar identidad si el QR es inválido.
6. request_id generado una vez por intención y reutilizado en reintentos de red; un mismo request_id con payload distinto es rechazado. Tras timeout, el móvil consulta o repite el request_id: no asume éxito.

### bind / replace / revoke

Vinculación requiere rol de acreditación y dos lecturas: acreditación/persona y pulsera sin asignar del mismo evento. Sustitución bloquea e invalida la anterior, activa la nueva y conserva inside/ever_entered. No permite dos pulseras activas. Un token bloqueado nunca vuelve a activarse. Anular una inscripción que está dentro exige una política explícita: registrar salida administrativa y corregir ocupación en la misma transacción con motivo y auditoría. Cambiar aforo nunca permite bajarlo del número confirmado o presente correspondiente.

### Pulseras y correo

Generar lotes en servidor con límites de cantidad y autorización, descarga privada con caducidad y QR en SVG/PDF/ZIP con margen de silencio y texto identificativo no sensible. Evitar tokens en nombres de archivos o logs. Probar tamaño, contraste y lectura de muestras físicas antes de imprimir todo el lote. Resend se invoca desde un worker con lease para que dos procesos no procesen el mismo mensaje; backoff y cola de fallos visibles al manager. Usar clave de idempotencia estable del mensaje lógico y persistir provider_id. El consentimiento comercial será separado y opcional; la acreditación es correo transaccional.

## RLS y superficie del servidor

RLS en todas las tablas. Anónimo no lee asistentes, pulseras, tokens, logs ni roles. La web pública recibe una proyección explícita con campos públicos de eventos publicados, nunca SELECT general sobre events. El personal no puede modificar contadores, logs, outbox, credenciales o roles mediante escrituras directas. Las funciones privilegiadas usan nombres cualificados, search_path fijo/vacío, permisos EXECUTE revocados por defecto y concesión mínima; comprueban rol y organización aun si el llamante es autenticado. Una service key omite RLS: no se considera garantía de seguridad y cada función que la usa debe limitar lo que permite.

Realtime solo distribuye contadores/eventos operativos sin datos personales a canales autorizados; no publica tablas de tokens o asistentes. Al reconectar se obtiene una instantánea del servidor. Sin conexión se bloquean accesos reales: no es posible garantizar aforo global con móviles desconectados.

## Plan de pruebas posterior a esta fase

- SQL/pgTAP: visitante, usuario sin asignación, cada rol, eventos cruzados, escalada de privilegios y todos los caminos RPC.
- Integración con PostgreSQL real: dos solicitudes por última plaza, dos entradas del mismo asistente, última plaza del recinto, salida duplicada, dos vinculaciones, sustitución simultánea con escaneo, anulación y reducción de aforo.
- Idempotencia: respuesta perdida, payload modificado, reintento de correo y trabajador caído tras enviar.
- Playwright: inscripción → correo de prueba → acreditación → pulsera → entrada → salida → reentrada; móvil/tablet/escritorio, errores, foco y teclado.
- Dispositivos: cámara iOS Safari y Android Chrome, permisos denegados, poca luz, QR impreso y pantalla, mala conexión.
- Operación: restauración de copia, retención, alertas, conciliación de contadores y métricas de latencia de escaneo.

## Decisiones de diseño

DAV+ es la marca organizadora y la identidad fija del panel y el control de accesos. La base utiliza los logotipos reales de DAV+ y una interfaz específica de plataforma de eventos, sin estructura de periódico. Paleta principal #0B44C4, navegación #0A1740 y fondo #F5F7FB, con Inter servida localmente. El menú es lateral en escritorio y desplegable hasta 1000 px. El panel prioriza lista de eventos y estado; en puerta priorizará resultado, dirección e identidad mínima. Alineación izquierda, tablas desplazables y navegación móvil. El acento se concentra en las acciones operativas. Se evitó introducir gráficos que sugieran estadísticas reales antes de conectar el servidor.

## Referencias oficiales consultadas

- https://supabase.com/docs/guides/database/postgres/row-level-security
- https://supabase.com/docs/guides/database/functions
- https://supabase.com/docs/guides/api/securing-your-api
- https://resend.com/changelog/idempotency-keys

La arquitectura es un diseño, no una certificación de seguridad. Cada fase requiere implementación y verificación antes de usar datos reales.


## Identidad de organización y de evento

La marca de DAV+ pertenece a la organización. Las páginas públicas, acreditaciones y correos usan un tema propio por evento y mantienen la atribución «Organiza DAV+». La interfaz operativa no cambia de colores ni de navegación al cambiar de evento.

La demostración incorpora el editor «Identidad del evento» con titular, presentación, color principal, fondo de portada, tipografía predefinida, logotipo e imagen de portada. Incluye vistas ilustrativas de web, acreditación y correo. Cada evento conserva su configuración independiente en memoria; los nuevos eventos reciben valores predeterminados independientes. Recargar reinicia los cambios. No hay publicación, correo real ni QR funcional en estas vistas.

Persistencia prevista: organization_branding (organization_id, nombre, logo_asset_id, colores y versión) y event_branding (event_id único, accent, background, font_key, headline, description, logo_asset_id, cover_asset_id y version). Validar colores hexadecimales y tipografías mediante lista cerrada; no admitir CSS o HTML arbitrario. event_assets guardará metadatos de archivos asociados a organización y evento. Lectura pública solo de recursos publicados y seguros; escritura y borrado solo por owner o manager autorizado del evento, con RLS y políticas de Storage por organización/evento. Acreditación y acceso no pueden cambiar marca.

La carga local acepta PNG/JPEG/WebP de hasta 2 MB, verifica tipo declarado y decodificación del navegador; no es una validación de servidor. En producción se validarán firma, tamaño y dimensiones, se recodificarán imágenes y eliminarán metadatos, y se generarán derivados adecuados para web y correo. No se admiten SVG/HTML ni URLs arbitrarias. Los correos utilizarán una plantilla HTML compatible con clientes de correo y recursos publicados autorizados; no se enviará directamente el componente React de vista previa.

Los colores configurables se limitan a superficies de presentación. El texto se elige entre claro y oscuro para mejorar contraste. Los estados de acceso (autorizado, denegado, sin confirmar), el QR y los avisos conservan estilos operativos controlados y no personalizables. La imagen de portada aparece separada del texto para preservar legibilidad.


## Jerarquía de navegación del panel

La portada de organización reúne próximo evento, métricas agregadas de ejemplo, catálogo de eventos y herramientas de gestión. La programación no aparece en esta portada. Cada evento tiene una ficha propia con Resumen y Programa. El programa pertenece al evento (sessions en memoria en la demostración, event_sessions en la persistencia prevista). Los eventos vacíos no heredan sesiones de otros. Los accesos desde la ficha preservan event_id hacia asistentes, identidad y control de accesos. La edición de sesiones sigue pendiente de implementación.


## Recorridos de entrada y participantes

La demostración incorpora una selección inicial Participantes / Administración y gestión, sin adoptar esta selección como frontera de autorización. El código DAV-DEMO solo permite navegar por el prototipo. Para producción, staff_invitations almacenará hash de token aleatorio, rol permitido, organización/evento, caducidad, creador y fecha de consumo; su aceptación requiere usuario autenticado y transacción de consumo único. Los permisos siguen aplicándose en servidor y RLS a todas las rutas.

La experiencia pública muestra únicamente eventos publicados. El programa y las biografías son propios de la ficha. Las entidades adicionales previstas son participant_profiles (user_id y datos mínimos), event_favorites, session_bookmarks, networking_profiles (event_id, user_id, opt_in, consentimiento_version y estado), saved_contacts y gallery_assets (event_id, estado de moderación, responsable de derechos y metadatos). Las escrituras requieren identidad autenticada; favoritos y acreditaciones pertenecen solo al usuario correspondiente. El directorio networking requiere pertenencia verificada al evento, consentimiento vigente y proyecciones sin datos de contacto privados; nunca consulta directa de registrations.

Galería no permite publicar por ser participante. Personal autorizado y políticas de publicación determinan los recursos visibles. Las medidas y flujos están en PARTICIPANTES.md. Estos módulos no se han implementado en base de datos. El QR local usa un espacio de nombres de demostración separado y nunca sustituye la emisión y validación del servidor.


## Analítica y coordinación operativa

La demostración usa una muestra coherente de registros, con estados pendiente/dentro/salió/anulado. Los inscritos vigentes excluyen cancelaciones; asistentes únicos = dentro + salió, y la tasa divide esos asistentes por inscritos vigentes. La presencia actual no equivale a la asistencia acumulada. No asistió solo se calcula tras un cierre autorizado de revisión. Una alta posterior requiere revisión/reapertura para evitar falsos ausentes. Los datos agregados futuros procederán de los mismos estados y registros transaccionales que el control de acceso, nunca de cifras escritas en el frontend.

Entidades previstas: event_posts (evento, nombre y ubicación), staff_assignments (evento, personal, puesto e inicio/final UTC), event_tasks (evento, título, responsable nullable, puesto nullable, plazo y estado), event_reviews (estado de cierre, actor y corte). Los equipos operativos y sus nombres de función no sustituyen event_staff ni los roles de autorización. Solo owner/manager gestionan equipo y asignaciones; el personal operativo podrá leer sus propias tareas y turnos con datos mínimos. Los registros de asistentes siguen limitados a roles autorizados.

En producción las asignaciones tendrán restricciones de intervalo no vacío y exclusión PostgreSQL de rangos [inicio,final) por usuario para impedir solapamientos, incluyendo eventos simultáneos. Comprobar pertenencia al equipo del evento con FKs/políticas y guardar auditoría en la misma transacción. La comprobación de la demostración solo alcanza un evento en memoria y turnos del mismo día. Pruebas necesarias: asignaciones concurrentes, turnos adyacentes, eventos cruzados, cambio de responsable y aislamiento de estadísticas/registros.

Las altas de participantes y el listado administrativo se comparten en memoria en el prototipo. Esto no sustituye la persistencia, la deduplicación y la capacidad atómicas del servidor. Los registros locales de actividad no son auditoría inmutable.


## Política de cuatro fichajes y comunicación pre/post (15/12/2026)

Para el evento actual se adopta una política de cuatro movimientos en orden: entrada, salida al descanso, regreso y salida final. Esta política reemplaza aquí la reentrada genérica inicial; otros eventos podrán definir su política. La asistencia acumulada incluye personas dentro, en descanso y con salida final. El aforo simultáneo solo incluye quienes están dentro. Las etapas y actualizaciones de presencia deben validarse atómicamente en servidor con idempotencia y auditoría; el prototipo solo ofrece simulación local. CSV y registros conservan los cuatro tiempos, sin sobrescribir el descanso.

La comunicación pre/post se modela como campañas versionadas, segmentación autorizada y entregas individuales en outbox. Las campañas posteriores pueden seleccionar asistentes, ausentes tras cierre o recorridos completos; las previas se dirigen a inscritos vigentes. No mezclar comunicaciones operativas con consentimiento comercial. Fechas reales UTC, claves de Resend solo en servidor y confirmación de envío sobre un resumen concreto. El diseño detallado y los requisitos de pruebas y seguridad están en FICHAJES_Y_CORREOS.md.
