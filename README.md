# Kaliptra Web

## Producción

La única rama de producción es `main`. Vercel publica automáticamente los cambios en [Kaliptra](https://kaliptra-web.vercel.app/). Antes de modificarla, anota el commit y el despliegue activo en [Vercel](https://vercel.com/balam8/kaliptra-web/deployments).

Aplica un ajuste por vez. Confirma que el dominio sirve el commit esperado y revisa el catálogo, los filtros, la galería y la apertura del formulario en móvil y escritorio. Evita enviar solicitudes o crear citas reales durante estas comprobaciones.

Si una actualización rompe el sitio, restaura el último despliegue funcional disponible en Vercel y corrige o revierte el cambio en Git antes de volver a publicar. Restaurar el sitio no revierte los datos de Supabase ni los eventos de Google Calendar.

## Identidad visual de Kaliptra

- Logotipo oficial con lema. Usa `assets/kaliptra-negro.png` en fondos claros y `assets/kaliptra-blanco.png` en fondos oscuros. Conserva las proporciones y el dibujo original de la K.
- Títulos y nombres de propiedades. [Cormorant Garamond](https://fontsource.org/fonts/cormorant-garamond) Semibold (600).
- Párrafos, navegación, precios y formularios. [Manrope](https://fontsource.org/fonts/manrope) Regular (400), Semibold (600) y Bold (700).
- Las fuentes variables latinas y sus licencias SIL OFL están en `assets/fonts/`. El nombre y el lema del logotipo forman parte del PNG.

## Cambios de contenido

- `catalogo.js`: modelos, superficie de referencia, recámaras, baños, precio visible y orden de fotos.
- `assets/`: fotos locales optimizadas, sin enlaces a medios privados de Canva. La imagen de portada es la misma referencia que usa el borrador de Canva ([Pexels, foto 8134821](https://www.pexels.com/photo/8134821/)); no se presenta como una propiedad del catálogo.
- `styles.css`: línea gráfica, diseño adaptable y modal.
- `app.js`: buscador, filtros, galería y navegación con teclado.

Los seis modelos se muestran **En venta** como tipo de operación, no como confirmación de inventario. Con tope de precio se muestran solo los modelos con precio publicado que cumplan el filtro. Singapur conserva el precio del borrador; los demás quedan a consultar. Se usa el metraje de referencia de los modelos, sin copiar la hoja comercial privada. Esta versión lleva ocho fotos recuperadas de Singapur (el borrador de Canva muestra once) y las galerías preparadas de los otros cinco modelos.

La carpeta no contiene documentos internos ni claves.

## Formulario de contacto

Cada ficha usa su propiedad del catálogo. La función de Vercel vuelve a resolver el nombre por ID desde el catálogo antes de insertar. El registro conserva el nombre de ese momento aunque se retire la ficha. No hay endpoint de lectura ni claves en el navegador.

## Enlaces y visitas

Cada ficha se abre con `/?propiedad=<id>`, por ejemplo [Casa Singapur](https://kaliptra-web.vercel.app/?propiedad=singapur). El formulario envía los datos a `api/contacto.js`. Tras guardar la solicitud, el visitante puede elegir entre agendar una visita y resolver dudas por WhatsApp.

La agenda usa `visitas.js`, `api/visitas.js`, `api/enlace-visita.js` y `lib/visit-*.js`. Las credenciales de Supabase y Google Calendar se gestionan en Vercel. Mantén los secretos fuera del repositorio.

Pruebas con servicios simulados desde la raíz del proyecto

```sh
node --test tests/visit-calendar.test.cjs tests/visit-slots.test.cjs tests/visitas-produccion.cjs
```
