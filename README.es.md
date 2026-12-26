# Make Temu Usable — UI Cleaner

Vine a comprar una cama para mi perro. ¿Por qué estoy girando una ruleta?

**0.2.1 · Experimental.** Un botón limpia Temu. El mismo botón lo restaura. La limpieza pone primero el producto, su precio y sus condiciones en la portada, la búsqueda, las categorías, las fichas y el carrito. Se probó en la tienda real de México con ventana de escritorio. Otras regiones e idiomas solo se han probado sin conexión.

**[Descargar el ZIP 0.2.1](https://github.com/ItzMolt33n/make-temu-usable/raw/main/make-temu-usable-0.2.1.zip)** · [Cómo instalar](#instalar-la-extensión)

[English](README.md) · [Resultados](docs/testing.md) · [Privacidad](PRIVACY.md)

Para probarla en Temu, [carga la extensión](#instalar-la-extensión) y abre una ficha en una pestaña nueva. La limpieza viene activada. Comprueba que el precio se agranda y el botón cambia a carbón.

## Qué oculta

Léelo antes de instalar. Con la limpieza activada, MTU oculta o pliega lo siguiente. **Restaurar Temu** lo devuelve todo.

- **Anuncios.** En búsqueda y categorías se ocultan los productos marcados como anuncio o patrocinado. Verás menos resultados.
- **Portada.** Todo salvo el encabezado y la lista de productos. Eso incluye el pie, con los enlaces legales, de privacidad y de contacto de Temu. En el carrito también se oculta.
- **Fichas.** Productos similares, insignias de vendedor y de clasificación, contadores de ventas, cuentas regresivas, ruta de navegación, franjas de beneficios y los bloques de garantía de pedidos y pagos seguros. Las reseñas, los detalles y los precios secundarios quedan plegados tras un botón. Los accesos flotantes de mensajes y comentarios se ocultan en todas las páginas limpias.
- **Carrito.** Recomendaciones, cuentas regresivas y avisos repetidos. Se conservan totales, descuentos, mínimos, existencias bajas y avisos sobre el precio.
- **Texto de botones.** «¡Ahora -18%! ¡Comprar ahora!» se lee «Comprar ahora». Los del carrito dicen «Comprar» y «Pagar con PayPal». Siguen siendo los botones de Temu, con su propia acción.
- **Ventanas emergentes.** MTU cierra una ventana promocional con el botón de cerrar de esa ventana, solo si apareció sola. No toca las que abres tú ni las que tienen campos u opciones.

MTU reconoce las promociones por su estructura y por frases conocidas. El texto que no reconoce se queda visible. Aun así puede equivocarse: antes de pagar, revisa el precio y las condiciones en la página de pago de Temu, que MTU no modifica.

## Probar sin conexión

Abre [demo/index.html](demo/index.html) en Chrome desde la **carpeta local del proyecto**. No necesitas servidor, cuenta ni dependencias. Los datos son ficticios. El archivo local funciona con la barra superior y empieza limpia cada vez que se recarga. El enlace English cambia la ficha de idioma.

1. Lee los dos mínimos del pedido. Elige la talla **M** y comprueba el cambio de precio y disponibilidad.
2. Pulsa **Restaurar Temu**. Revisa que la talla siga marcada y que vuelva la presentación de la tienda, incluidos los productos similares.
3. Pulsa **Limpiar Temu**. En **Escenarios** puedes simular agotamiento, recomendaciones tardías, otra ficha, resultados y pago. Ningún botón realiza compras.

| Original | Limpia |
| --- | --- |
| [![Original, demostración local](docs/screens/original.png)](docs/screens/original.png) | [![Limpia, demostración local](docs/screens/clean.png)](docs/screens/clean.png) |

Las dos imágenes muestran la misma ficha ficticia en talla S. En esta demo la limpieza conserva el título completo, las condiciones, el precio tachado que aparece una sola vez, los controles de la tienda ficticia y el texto íntegro del botón. Se mantienen los avisos de reseñas incentivadas y un producto patrocinado. En Temu los resultados patrocinados se ocultan. Se ocultan los productos similares y la etiqueta de descuento que el botón repite. La extensión nunca calcula totales.

## Instalar la extensión

1. Descarga [`make-temu-usable-0.2.1.zip`](https://github.com/ItzMolt33n/make-temu-usable/raw/main/make-temu-usable-0.2.1.zip) y extráelo en una carpeta vacía y permanente. Si descargaste el repositorio completo, usa su carpeta [extension](extension/).
2. En `chrome://extensions`, activa el modo desarrollador y elige **Cargar descomprimida**. Selecciona la carpeta que contiene `manifest.json`.
3. Abre **Make Temu Usable** desde Extensiones. El panel toma el idioma de Chrome: español, inglés, francés, alemán, italiano o portugués. Recurre al inglés para otros idiomas. El botón nombra la acción que hará. **Restaurar Temu** significa que la limpieza está activada. **Limpiar Temu** significa que está desactivada. Indica tu ajuste, no confirma que la pestaña actual sea compatible.

**Para probar el panel con dos fichas ficticias**, carga por separado `.test-demo`. Si falta, ejecuta `node tests/dev.cjs`. En Detalles de esa extensión, abre **Opciones de extensión** y duplica la pestaña. El panel de esta copia controla las dos fichas. Cada extensión utiliza su propio almacenamiento. La copia de desarrollo no se ejecuta en sitios web. El archivo HTML independiente se maneja con su propia barra.

## Actualizar, restaurar y desinstalar

- Para actualizar, coloca los archivos nuevos en la misma ruta y pulsa **Recargar** en la tarjeta de la extensión. Recarga una vez las pestañas abiertas tras instalar o actualizar. Usa solo MTU para evitar que las dos extensiones intervengan a la vez. El botón funciona sin recargar.
- **Restaurar Temu** retira todos los cambios visuales en las páginas abiertas. No cambia datos de la tienda.
- Se respetan los ajustes de las versiones con tres modos. Original queda desactivada. Suave y Enfoque quedan activadas.
- En `chrome://extensions`, pulsa **Quitar** para desinstalar. Si cargaste la copia de desarrollo, quítala por separado.

## Permisos y límites

- `storage` guarda localmente un único valor, activada o desactivada. Permite compartirlo entre pestañas del mismo perfil.
- El script se registra desde el inicio del documento en el marco principal de `https://www.temu.com/*` para soportar cambios de región. Solo actúa en rutas y estructuras de catálogo reconocidas. En el carrito solo cambia la presentación. Acceso, direcciones, pedidos y pago quedan fuera. No pide permisos de pestañas, historial ni cookies.
- Las condiciones de compra conservan su texto. Las excepciones están en [Qué oculta](#qué-oculta). Las reglas de idioma cubren español, inglés, francés, alemán, italiano y portugués con alcance parcial.

## Ejecutar pruebas

Usa Node.js 24, Google Chrome de escritorio y npm. Las dependencias sirven solo para desarrollo. Ejecuta desde la raíz del proyecto.

```sh
npm install
node tests/icons.cjs
node tests/run.cjs
node tests/catalog.cjs
```

El conjunto de pruebas genera y abre el ZIP, carga ambas versiones en perfiles temporales de Chrome y vuelve a crear las capturas de la demo. Para generar únicamente el paquete ejecuta `node tests/package.cjs`. Consulta [pruebas](docs/testing.md), [compatibilidad](docs/compatibility.md), [mantenimiento](docs/maintenance.md), [recursos](docs/assets.md) y [próximas versiones](docs/roadmap.md).

Proyecto independiente, sin afiliación ni respaldo de Temu. Temu es una marca de su propietario. Publicado con [licencia MIT](LICENSE).
