# Kaliptra Web

Versión estática independiente preparada a partir del borrador de Canva. El borrador de Canva y el sitio público no se modifican. Este repositorio contiene la versión estática de Kaliptra. Los cambios en GitHub no se publican automáticamente en Vercel desde main, y no modifican el sitio de Canva.

## Vista previa

Descomprime y abre `index.html` en Chrome, Edge o Firefox. También funciona con un servidor estático, por ejemplo `python -m http.server 8080` en esta carpeta. No requiere instalación, compilación, variables de entorno ni servidor de aplicación.

## Cambios de contenido

- `catalogo.js`: modelos, superficie de referencia, recámaras, baños, precio visible y orden de fotos.
- `assets/`: fotos locales optimizadas, sin enlaces a medios privados de Canva. La imagen de portada es la misma referencia que usa el borrador de Canva ([Pexels, foto 8134821](https://www.pexels.com/photo/8134821/)); no se presenta como una propiedad del catálogo.
- `styles.css`: línea gráfica, diseño adaptable y modal.
- `app.js`: buscador, filtros, galería y navegación con teclado.

Los seis modelos se muestran **En venta** como tipo de operación, no como confirmación de inventario. Con tope de precio se muestran solo los modelos con precio publicado que cumplan el filtro. Singapur conserva el precio del borrador; los demás quedan a consultar. Se usa el metraje de referencia de los modelos, sin copiar la hoja comercial privada. Esta versión lleva ocho fotos recuperadas de Singapur (el borrador de Canva muestra once) y las galerías preparadas de los otros cinco modelos. La marca se reproduce como texto y monograma; se puede sustituir por el archivo de logotipo definitivo.

La carpeta no contiene documentos internos ni claves.

## Formulario de contacto

Cada ficha usa su propiedad del catálogo. La función de Vercel vuelve a resolver el nombre por ID desde el catálogo antes de insertar. El registro conserva el nombre de ese momento aunque se retire la ficha. No hay endpoint de lectura ni claves en el navegador.

Para probar en Vercel, configurar solo en Preview `KALIPTRA_SUPABASE_URL` y `KALIPTRA_SUPABASE_SECRET_KEY` (clave secreta del proyecto **kaliptra-leads**, nunca en el repositorio); aplicar `supabase/permisos-contacto.sql` solo en ese proyecto. El sitio público no se actualiza en este paso. Antes de habilitar producción, revisar aviso de privacidad y límites antispam.

## Enlaces por propiedad y siguientes pasos

Cada ficha puede abrirse con `/?propiedad=<id>` (por ejemplo, `/?propiedad=singapur`). El botón «Copiar enlace de la propiedad» copia solo la ficha, sin parámetros de campaña ni datos del visitante.

Solo tras guardar una solicitud, el formulario ofrece «Agendar visita» y «Resolver dudas por WhatsApp». La API devuelve enlaces si se configuran estas variables en Vercel:

- `KALIPTRA_VISIT_BOOKING_URL`: enlace de la página de citas de Google Calendar (`calendar.app.google` o `calendar.google.com`).
- `KALIPTRA_WHATSAPP_NUMBER`: número oficial de Kaliptra con prefijo de país, solo dígitos.

Sin configuración, se muestra qué opción no está disponible; el registro sigue funcionando. WhatsApp se abre con un borrador que el visitante envía; esta fase no envía mensajes automáticamente ni crea citas por sí sola. No requiere una migración de Supabase.

## Visitas: prueba privada en Vercel Preview

Al enviar el formulario con datos ficticios aparece **Agendar visita**. Preview no guarda esos datos en la tabla de prospectos ni envía correos o WhatsApp. La cita de prueba queda en el calendario privado **Visitas Kaliptra** como «PRUEBA · Visita Kaliptra · …». La agenda real para visitantes no se habilita con esta versión.

- Vercel Preview: configurar `KALIPTRA_GOOGLE_CLIENT_ID`, `KALIPTRA_GOOGLE_CLIENT_SECRET`, `KALIPTRA_GOOGLE_REFRESH_TOKEN`, `KALIPTRA_GOOGLE_CALENDAR_ID`, además de las variables de Supabase ya descritas. Mantener la protección de Deployment en Preview.
- Aplicar `supabase/visitas-preview.sql` solo en `kaliptra-leads`. La tabla de prueba no contiene datos de contacto ni modifica el formulario público. Previene empalmes entre propiedades. Un evento «Ocupado» en el calendario también bloquea el horario.
- Para limpiar una cita de prueba, eliminar el evento «PRUEBA» de Google Calendar y luego eliminar la fila de ese folio de `kaliptra_visitas_preview`. No eliminar citas ni registros de producción.
- Pruebas automatizadas: `node --test tests/*.cjs`.

### Volver de WhatsApp a la agenda (Preview)

Aplicar `supabase/prospectos-preview.sql` solo en `kaliptra-leads`. El entorno Preview necesita `KALIPTRA_PREVIEW_GESTOR_KEY` (única, aleatoria, de 32 a 128 caracteres ASCII sin espacios) y la clave de firma `KALIPTRA_PREVIEW_INVITE_KEY` ya configurada. No hacer público el gestor ni colocar claves en el repositorio. El formulario guarda únicamente la referencia ficticia y la propiedad en la tabla de pruebas; no guarda datos de contacto reales.

El asesor abre `/gestor-visitas.html`, introduce su clave, busca la referencia que aparece en el borrador de WhatsApp y copia el enlace. El enlace caduca a las 48 horas; cada prospecto puede confirmar una sola cita de prueba aunque se genere otro enlace. La web no envía WhatsApp automáticamente ni correos para este recorrido de Preview.
