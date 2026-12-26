# Make Temu Usable — UI Cleaner

[![Invítame un café en Ko-fi](art/coffee-es.svg)](https://ko-fi.com/molt33n)

Vine a comprar una cama para mi perro. ¿Por qué estoy girando una ruleta?

**0.2.1 · Experimental.** Un botón limpia Temu. El mismo botón lo restaura. La limpieza pone primero el producto, su precio y sus condiciones en la portada, la búsqueda, las categorías, las fichas y el carrito. Se probó en la tienda real de México con ventana de escritorio. Otras regiones e idiomas solo se han probado sin conexión.

[English](README.md) · [Resultados](docs/testing.md) · [Privacidad](PRIVACY.md)

# [⬇ Descargar Make Temu Usable 0.2.1 (ZIP)](https://github.com/ItzMolt33n/make-temu-usable/raw/main/make-temu-usable-0.2.1.zip)

## Instalar paso a paso

Necesitas Chrome en una computadora. No funciona en la app de Temu ni en el celular. Antes, lee [qué oculta](#qué-oculta).

### 1. Descarga el ZIP

Haz clic en el enlace grande de arriba. Chrome guarda `make-temu-usable-0.2.1.zip` en tu carpeta **Descargas**.

### 2. Crea una carpeta para la extensión

1. Abre **Documentos**, u otro lugar que no vayas a limpiar después.
2. Crea una carpeta nueva y llámala `Make Temu Usable`.

Chrome usa la extensión desde esa carpeta. Si la mueves, le cambias el nombre o la borras, la extensión deja de funcionar.

### 3. Extrae el ZIP en esa carpeta

- **Windows:** haz clic derecho en el ZIP y elige **Extraer todo**. Pulsa **Examinar**, selecciona la carpeta `Make Temu Usable` y pulsa **Extraer**.
- **Mac:** haz doble clic en el ZIP y mueve los archivos extraídos a la carpeta `Make Temu Usable`.

Abre la carpeta y comprueba que hay un archivo llamado `manifest.json`. Windows puede mostrarlo como `manifest`.

### 4. Activa el Modo de desarrollador en Chrome

1. Copia `chrome://extensions`, pégalo en la barra de direcciones y pulsa Intro. GitHub no puede abrir esa página con un enlace.
2. Activa el interruptor **Modo de desarrollador**, arriba a la derecha.

Chrome pide este modo para cualquier extensión que no venga de su tienda. Puede recordarte que está activado.

### 5. Carga la extensión

1. Pulsa **Cargar descomprimida**, arriba a la izquierda.
2. Selecciona la carpeta `Make Temu Usable`, la que contiene `manifest.json`. Elige la carpeta, no el ZIP.

**Make Temu Usable** aparece ahora en la lista.

### 6. Úsala en Temu

1. Abre [temu.com](https://www.temu.com/), o recarga las pestañas que ya tenías abiertas. La limpieza viene activada.
2. Pulsa la pieza de rompecabezas, junto a la barra de direcciones, y abre **Make Temu Usable**. Pulsa el alfiler para dejarla a la vista.
3. Pulsa **Restaurar Temu** para ver la tienda original. El mismo botón la vuelve a limpiar.

### Si algo falla

| Qué ves | Qué hacer |
| --- | --- |
| Chrome dice que falta el manifiesto o que no se puede leer | Elegiste otra carpeta. Elige la que contiene `manifest.json`. |
| No aparece **Cargar descomprimida** | Activa el **Modo de desarrollador**. |
| Temu se ve igual | Recarga la pestaña de Temu. Después comprueba que el botón diga **Restaurar Temu**: significa que la limpieza está activada. |
| La extensión desapareció o muestra un error | La carpeta se movió o se borró. Repite los pasos 2 a 5. |

No se actualiza sola. Mira [cómo actualizar](#actualizar-restaurar-y-desinstalar).

## Apoyar el proyecto

MTU es gratis. Si te sirvió, puedes [invitarme un café en Ko-fi](https://ko-fi.com/molt33n). Donar no desbloquea nada. Proyecto independiente, sin afiliación con Temu.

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

## El panel

El panel toma el idioma de Chrome: español, inglés, francés, alemán, italiano o portugués. Recurre al inglés para otros idiomas. El botón nombra la acción que hará. **Restaurar Temu** significa que la limpieza está activada. **Limpiar Temu** significa que está desactivada. Indica tu ajuste, no confirma que la pestaña actual sea compatible.

**Para probar el panel con dos fichas ficticias**, carga por separado `.test-demo`. Si falta, ejecuta `node tests/dev.cjs`. En Detalles de esa extensión, abre **Opciones de extensión** y duplica la pestaña. El panel de esta copia controla las dos fichas. Cada extensión utiliza su propio almacenamiento. La copia de desarrollo no se ejecuta en sitios web. El archivo HTML independiente se maneja con su propia barra.

## Actualizar, restaurar y desinstalar

- Para actualizar, descarga el ZIP nuevo y extráelo en la misma carpeta, reemplazando los archivos. Después pulsa **Recargar** en la tarjeta de la extensión, en `chrome://extensions`. Recarga una vez las pestañas abiertas tras instalar o actualizar. Usa solo MTU para evitar que las dos extensiones intervengan a la vez. El botón funciona sin recargar.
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
