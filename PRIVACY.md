# Privacy / Privacidad

## English

Make Temu Usable — UI Cleaner 0.2.0 stores a single value, `mtuEnabled` (true or false), in `chrome.storage.local`. Nothing is written until the button is used, and cleaning is on until then. Earlier builds stored `mtuPreferences` with a display mode. It is read to keep that choice and deleted the first time the button is used. Chrome storage events update other open extension contexts in the same profile. The standalone demo keeps the setting in memory. The test build has separate storage.

On Temu's home, search, category, product and cart pages the extension reads the page in memory to decide what to hide, restyle or fold. In the cart this includes visible amounts and notices. It does not act on account, login, address, order, checkout or payment pages. If a promotional dialog opens by itself, the extension presses that dialog's close button. Nothing it reads is kept after the page closes. No products, prices, page text, browsing history, URLs, searches, account data, addresses or identifiers are saved or sent by the extension. It has no server, telemetry, analytics, advertising, affiliate links, remote fonts or third-party code. Temu and Chrome may generate their own network traffic independently.

The setting remains local until changed, cleared or the extension is removed. Removing the extension removes its local storage. A voluntary bug report is separate from the extension. Redact personal and order data before sharing it.

## Español

Make Temu Usable — UI Cleaner 0.2.0 guarda un único valor, `mtuEnabled` (verdadero o falso), en `chrome.storage.local`. No escribe nada hasta que se usa el botón y mientras tanto la limpieza está activada. Las versiones anteriores guardaban `mtuPreferences` con un modo de visualización. Se lee para respetar esa elección y se borra la primera vez que se usa el botón. Los eventos de almacenamiento actualizan los demás contextos de la extensión en el mismo perfil. La demo independiente usa memoria y la copia de prueba tiene su propio almacenamiento.

En la portada, la búsqueda, las categorías, las fichas y el carrito de Temu, la extensión lee la página en memoria para decidir qué ocultar, plegar o cambiar de aspecto. En el carrito eso incluye los importes y avisos visibles. No interviene en cuenta, acceso, direcciones, pedidos ni pago. Si una ventana promocional aparece sola, pulsa el botón de cerrar de esa ventana. Nada de lo que lee se conserva al cerrar la página. La extensión no guarda ni transmite productos, precios, texto de páginas, historial, direcciones web, búsquedas, datos de cuenta, domicilios ni identificadores. No incluye servidores, telemetría, analítica, publicidad, afiliados, fuentes externas ni código de terceros. Temu y Chrome pueden generar tráfico propio.

El ajuste permanece en el dispositivo hasta cambiarlo, borrarlo o quitar la extensión. Al desinstalar se elimina el almacenamiento local de la extensión. Un reporte voluntario es independiente de ella. Oculta cualquier dato personal o de pedidos antes de compartirlo.
