# Compatibilidad de la versión 0.2.1

Chrome de escritorio en `https://www.temu.com/`. No funciona en la app ni en la versión móvil.

| Alcance | Comprobado en la tienda real | Solo sin conexión |
| --- | --- | --- |
| Región | México | Estados Unidos |
| Idioma de la tienda | Español | Inglés, francés, alemán, italiano y portugués, con cobertura parcial |
| Páginas | Portada, búsqueda, categorías, «Artículos más vendidos», «Lo nuevo», fichas y carrito | |
| Ventana | 1920 px | 1280 y 768 px, y zoom de 200 % |

[Pruebas y límites](testing.md).

## Señales que utiliza

MTU no usa las clases ofuscadas de Temu. Si falta una señal, la página conserva la presentación de la tienda.

| Página | Señal | Comportamiento |
| --- | --- | --- |
| Ficha | Ruta `-g-<número>.html` o `goods.html`, contenido principal único, `#leftContent` con galería y `#rightContent` | Exige también título, precio, cantidad, módulo de entrega y acción de compra. |
| Precio | `#goods_price` con importe accesible y moneda | Destaca el importe sin modificarlo. Pliega referencias, plazos y descuentos en «Precio y disponibilidad». |
| Acción | Botón bajo `[data-id="button"]` | Conserva el botón de Temu. Oculta el eslogan que lo rodea y el botón repetido. |
| Mínimo y envío | Avisos en `[data-id="module"]` | Quedan visibles en su sitio. |
| Similares | `#goodsRecommend` | Se oculta si está separado de la compra. |
| Búsqueda y categorías | Tarjetas `[role="group"]` con imagen, título y precio | Oculta las marcadas como anuncio y las etiquetas promocionales conocidas. |
| Portada | `#home_recommend_list` | Conserva el encabezado y los productos. Oculta los demás bloques y el pie. |
| Carrito | `shopping_cart.html` y `cart.html`, con `[data-checkout-boundary]` o `#sc_rec_title` | Cambia solo la presentación y oculta el pie. |

Quedan fuera cuenta, acceso, direcciones, pedidos y pago. Una ventana que pide contraseña, contacto, dirección o tarjeta suspende la limpieza.

## Reportar una plantilla nueva

Bastan el componente y uno o dos ancestros que muestren su relación, copiados de una página pública.

1. Conserva etiquetas, roles, relaciones ARIA, nombres de atributos y patrones estables.
2. Sustituye valores personales, rutas e identificadores por ejemplos.
3. Omite scripts, cookies, tokens, datos de sesión, mensajes, direcciones y capturas sin anonimizar. No hace falta una página completa ni un archivo HAR.
4. Indica si el elemento aparece tarde o cambia al elegir una opción.
